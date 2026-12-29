import crypto from 'node:crypto';
import { URL } from 'node:url';

const ZONE_SEGMENT_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_PAYLOAD_BYTES = 16 * 1024;
const MAX_MOVE_STEP = 40;
const MOVE_COOLDOWN_MS = 50;
const BOSS_STRIKE_COOLDOWN_MS = 1000;
const BOSS_MAX_DAMAGE = 250;
const BOSS_MAX_HP = 10000;
const MAX_PARTY_SIZE = 6;
const MAX_BLOCK_LIST = 200;
const AUTH_TIMEOUT_MS = 10000;

const FORBIDDEN_TYPES = new Set([
  'set_gold',
  'add_gold',
  'cheat_gold',
  'update_gold',
  'modify_gold',
  'set_balance',
  'set_exp',
  'add_exp',
  'set_level',
  'grant_item',
  'spawn_item',
]);

const FORBIDDEN_PAYLOAD_KEYS = new Set([
  'gold',
  'setGold',
  'addGold',
  'goldDelta',
  'balance',
  'exp',
  'level',
]);

function makeRoomKey(eraId, cityId, roomId) {
  return `${eraId}::${cityId}::${roomId}`;
}

function parseRoomKey(roomKey) {
  const parts = String(roomKey || '').split('::');
  return {
    eraId: parts[0] || 'sukhothai',
    cityId: parts[1] || 'sukhothai_capital',
    roomId: parts[2] || 'town_square',
  };
}

function sanitizeChatText(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 240);
}

function clampCoord(value, fallback = 50) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1000, Math.round(num)));
}

const WS_ERROR_THAI = {
  AUTH_REQUIRED: 'กรุณายืนยันตัวตนก่อนใช้งานเซิร์ฟเวอร์ครับ',
  UNAUTHENTICATED: 'กรุณาเข้าสู่ระบบก่อนส่งคำสั่งครับ',
  FORBIDDEN_MUTATION: 'ไม่อนุญาตให้แก้ไขเหรียญทองหรือค่าประสบการณ์จากฝั่งเครื่องผู้เล่นครับ',
  RATE_LIMITED: 'ส่งคำสั่งถี่เกินไป กรุณารอสักครู่แล้วลองใหม่ครับ',
  INVALID_MOVE: 'พิกัดการเดินไม่ถูกต้องครับ',
  INVALID_ZONE: 'ข้อมูลโซนหรือห้องไม่ถูกต้องครับ',
  INVALID_CHANNEL: 'ไม่รองรับช่องแชตที่เลือกครับ',
  EMPTY_MESSAGE: 'กรุณาพิมพ์ข้อความก่อนกดส่งครับ',
  NOT_IN_PARTY: 'คุณยังไม่ได้อยู่ในปาร์ตี้ครับ',
  PARTY_NOT_FOUND: 'ไม่พบห้องปาร์ตี้นี้แล้วครับ',
  PARTY_FULL: 'ห้องปาร์ตี้นี้มีสมาชิกเต็มแล้วครับ',
  INVALID_TARGET: 'ไม่พบผู้เล่นปลายทางที่ระบุครับ',
  WHISPER_BLOCKED: 'ไม่สามารถส่งข้อความกระซิบถึงผู้เล่นนี้ได้ครับ',
  LIST_LIMIT_REACHED: 'รายชื่อบล็อกหรือปิดเสียงเต็มจำนวนสูงสุดแล้วครับ',
  INSUFFICIENT_GOLD: 'เหรียญทองของคุณไม่เพียงพอครับ',
  GIFT_FAILED: 'ไม่สามารถส่งของขวัญเหรียญทองได้ในขณะนี้ครับ',
  MARKET_LIST_FAILED: 'ไม่สามารถลงขายสินค้าในตลาดได้ กรุณาตรวจสอบข้อมูลครับ',
  MARKET_CANCEL_FAILED: 'ไม่สามารถยกเลิกรายการขายนี้ได้ครับ',
  MARKET_BUY_FAILED: 'ไม่สามารถซื้อรายการสินค้านี้ได้ (สินค้าอาจถูกซื้อไปแล้วหรือเหรียญไม่พอ)ครับ',
  LISTING_ALREADY_SOLD: 'สินค้านี้ถูกผู้เล่นอื่นซื้อไปแล้วครับ',
  BOSS_COOLDOWN: 'กำลังพักคูลดาวน์การโจมตีบอสโลก กรุณารอสักครู่แล้วตีใหม่ครับ',
  PVP_INVALID_TARGET: 'คู่ต่อสู้ไม่ได้ออนไลน์อยู่ในขณะนี้ครับ',
  PVP_BUSY: 'คุณหรือคู่ต่อสู้กำลังประลองอยู่ในรอบอื่นครับ',
  PVP_NOT_FOUND: 'ไม่พบคำท้าดวล PvP นี้แล้วครับ',
  PVP_NOT_ACTIVE: 'ยังไม่มีการประลอง PvP ที่เปิดอยู่ครับ',
  PVP_NOT_YOUR_TURN: 'ยังไม่ถึงตาของคุณ กรุณารอคู่ต่อสู้โจมตีก่อนครับ',
  ALREADY_IN_GUILD: 'คุณสังกัดกิลด์อยู่แล้ว หากต้องการย้ายกรุณาออกจากกิลด์เดิมก่อนครับ',
  INVALID_GUILD_NAME: 'ชื่อกิลด์ต้องมีความยาวอย่างน้อย 2 ตัวอักษรครับ',
  GUILD_NAME_TAKEN: 'ชื่อกิลด์นี้มีผู้ใช้งานแล้ว กรุณาตั้งชื่ออื่นครับ',
  GUILD_NOT_FOUND: 'ไม่พบกิลด์ที่คุณเลือกครับ',
  GUILD_FULL: 'กิลด์นี้มีสมาชิกเต็มจำนวนแล้วครับ',
  NOT_IN_GUILD: 'คุณยังไม่ได้สังกัดกิลด์ออนไลน์ครับ',
  PAYLOAD_TOO_LARGE: 'ข้อความหรือข้อมูลมีขนาดใหญ่เกินกำหนดครับ',
  INVALID_JSON: 'รูปแบบข้อมูลไม่ถูกต้องครับ',
  INVALID_PACKET: 'ไม่ระบุประเภทคำสั่งครับ',
  UNKNOWN_COMMAND: 'ไม่พบคำสั่งนี้บนเซิร์ฟเวอร์ครับ',
  ACCOUNT_BANNED: 'บัญชีของคุณถูกระงับการใช้งานชั่วคราวครับ',
  KICKED_BY_ADMIN: 'คุณถูกผู้ดูแลระบบเชิญออกจากห้องออนไลน์ครับ',
};

function safeSend(ws, payload) {
  if (!ws || ws.readyState !== 1) return;
  try {
    let out = payload;
    if (payload && payload.type === 'error' && payload.code && WS_ERROR_THAI[payload.code]) {
      const customMsg = payload.code === 'ACCOUNT_BANNED' && payload.reason
        ? `${WS_ERROR_THAI.ACCOUNT_BANNED} เหตุผล: ${payload.reason}`
        : WS_ERROR_THAI[payload.code];
      out = { ...payload, message: customMsg };
    }
    ws.send(JSON.stringify(out));
  } catch {
    // Ignore transient send errors on closing sockets.
  }
}

function publicPlayerView(player) {
  if (player.locationHidden) {
    return {
      uid: player.uid,
      displayName: player.displayName,
      level: player.level,
      locationHidden: true,
      eraId: 'hidden',
      cityId: 'hidden',
      roomId: 'hidden',
      x: 0,
      y: 0,
    };
  }
  return {
    uid: player.uid,
    displayName: player.displayName,
    level: player.level,
    locationHidden: false,
    eraId: player.eraId,
    cityId: player.cityId,
    roomId: player.roomId,
    x: player.x,
    y: player.y,
  };
}

export function createGameLoop({ db, config, auth }) {
  const connectionsById = new Map(); // connectionId -> session
  const connectionsByUid = new Map(); // uid -> Set<connectionId>
  const rooms = new Map(); // roomKey -> Set<connectionId>

  const lastChatAtByUid = new Map(); // uid -> timestamp ms
  const lastMoveAtByUid = new Map(); // uid -> timestamp ms
  const lastBossHitAtByUid = new Map(); // uid -> timestamp ms
  const blockedByUid = new Map(); // uid -> Set<blockedUid>
  const mutedByUid = new Map(); // uid -> Set<mutedUid>

  const partiesById = new Map(); // partyId -> { id, hostUid, members: Set<uid>, createdAt }
  const partyIdByUid = new Map(); // uid -> partyId

  const duelsById = new Map(); // duelId -> { id, challengerUid, opponentUid, status, hp: Map<uid, number>, turnUid, createdAt }
  const duelIdByUid = new Map(); // uid -> duelId

  let bossGeneration = 1;
  let worldBoss = {
    id: `boss_${bossGeneration}`,
    name: 'พญามารแห่งกาลเวลา',
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    contributors: new Map(), // uid -> totalDamage
  };

  let rejectedMutations = 0;
  let rateLimitedMessages = 0;

  function getOrCreateSet(map, key) {
    let set = map.get(key);
    if (!set) {
      set = new Set();
      map.set(key, set);
    }
    return set;
  }

  function isBlockedOrMuted(recipientUid, senderUid) {
    if (recipientUid === senderUid) return false;
    const blocked = blockedByUid.get(recipientUid);
    if (blocked && blocked.has(senderUid)) return true;
    const muted = mutedByUid.get(recipientUid);
    if (muted && muted.has(senderUid)) return true;
    return false;
  }

  function sendToUid(uid, payload) {
    const connIds = connectionsByUid.get(uid);
    if (!connIds) return;
    for (const id of connIds) {
      const session = connectionsById.get(id);
      if (session?.authenticated) {
        safeSend(session.ws, payload);
      }
    }
  }

  function broadcastToRoom(roomKey, payload, { excludeUid = null, filterSenderUid = null } = {}) {
    const connIds = rooms.get(roomKey);
    if (!connIds) return;
    for (const id of connIds) {
      const session = connectionsById.get(id);
      if (!session?.authenticated) continue;
      if (excludeUid && session.uid === excludeUid) continue;
      if (filterSenderUid && isBlockedOrMuted(session.uid, filterSenderUid)) continue;
      safeSend(session.ws, payload);
    }
  }

  function broadcastWorld(payload, { filterSenderUid = null } = {}) {
    for (const session of connectionsById.values()) {
      if (!session.authenticated) continue;
      if (filterSenderUid && isBlockedOrMuted(session.uid, filterSenderUid)) continue;
      safeSend(session.ws, payload);
    }
  }

  function broadcastToParty(partyId, payload, { filterSenderUid = null } = {}) {
    const party = partiesById.get(partyId);
    if (!party) return;
    for (const memberUid of party.members) {
      if (filterSenderUid && isBlockedOrMuted(memberUid, filterSenderUid)) continue;
      sendToUid(memberUid, payload);
    }
  }

  function getRoomSnapshot(roomKey) {
    const connIds = rooms.get(roomKey);
    if (!connIds) return [];
    const seenUids = new Set();
    const list = [];
    for (const id of connIds) {
      const session = connectionsById.get(id);
      if (!session?.authenticated || seenUids.has(session.uid)) continue;
      seenUids.add(session.uid);
      if (!session.player.locationHidden) {
        list.push(publicPlayerView(session.player));
      }
    }
    return list;
  }

  function joinRoom(session, nextRoomKey) {
    if (session.roomKey && session.roomKey !== nextRoomKey) {
      leaveRoom(session);
    }
    session.roomKey = nextRoomKey;
    const roomSet = getOrCreateSet(rooms, nextRoomKey);
    roomSet.add(session.connectionId);
  }

  function leaveRoom(session) {
    const oldRoomKey = session.roomKey;
    if (!oldRoomKey) return;
    const roomSet = rooms.get(oldRoomKey);
    if (roomSet) {
      roomSet.delete(session.connectionId);
      if (roomSet.size === 0) {
        rooms.delete(oldRoomKey);
      }
    }
    session.roomKey = null;

    // Only notify room if this user has no other connections still in the old room.
    const userConns = connectionsByUid.get(session.uid);
    let stillInOldRoom = false;
    if (userConns) {
      for (const id of userConns) {
        const other = connectionsById.get(id);
        if (other && other.roomKey === oldRoomKey) {
          stillInOldRoom = true;
          break;
        }
      }
    }
    if (!stillInOldRoom && !session.player?.locationHidden) {
      const zone = parseRoomKey(oldRoomKey);
      broadcastToRoom(oldRoomKey, {
        type: 'player_left',
        uid: session.uid,
        displayName: session.player?.displayName || 'ผู้เล่น',
      });
      broadcastToRoom(oldRoomKey, {
        type: 'player_left_zone',
        uid: session.uid,
        displayName: session.player?.displayName || 'ผู้เล่น',
        eraId: zone.eraId,
        cityId: zone.cityId,
        roomId: zone.roomId,
      });
    }
  }

  function syncPlayerAcrossTabs(player) {
    const connIds = connectionsByUid.get(player.uid);
    if (!connIds) return;
    const nextRoomKey = makeRoomKey(player.eraId, player.cityId, player.roomId);
    for (const id of connIds) {
      const s = connectionsById.get(id);
      if (!s) continue;
      s.player = player;
      if (s.roomKey !== nextRoomKey) {
        joinRoom(s, nextRoomKey);
      }
    }
  }

  function serializeParty(party) {
    const members = [];
    for (const memberUid of party.members) {
      const p = db.getPlayer(memberUid);
      if (p) {
        members.push(publicPlayerView(p));
      }
    }
    return {
      id: party.id,
      hostUid: party.hostUid,
      members,
    };
  }

  function removePlayerFromParty(uid, reason = 'left') {
    const partyId = partyIdByUid.get(uid);
    if (!partyId) return;
    partyIdByUid.delete(uid);

    const party = partiesById.get(partyId);
    if (!party) return;
    party.members.delete(uid);

    if (party.members.size === 0) {
      partiesById.delete(partyId);
      return;
    }

    if (party.hostUid === uid) {
      party.hostUid = party.members.values().next().value;
    }

    broadcastToParty(partyId, {
      type: 'party_update',
      reason,
      party: serializeParty(party),
    });
  }

  function cleanupDuelOnDisconnect(uid) {
    const duelId = duelIdByUid.get(uid);
    if (!duelId) return;
    const duel = duelsById.get(duelId);
    duelsById.delete(duelId);
    if (!duel) {
      duelIdByUid.delete(uid);
      return;
    }
    duelIdByUid.delete(duel.challengerUid);
    duelIdByUid.delete(duel.opponentUid);

    const winnerUid = duel.challengerUid === uid ? duel.opponentUid : duel.challengerUid;
    sendToUid(winnerUid, {
      type: 'pvp_ended',
      duelId,
      winnerUid,
      reason: 'opponent_disconnected',
    });
  }

  async function authenticateSession(session, rawToken) {
    if (session.authenticated) return;
    try {
      const verified = await auth.verifyIdToken(rawToken);
      if (verified.uid !== config.superAdminUid && typeof db.getBan === 'function') {
        const ban = db.getBan(verified.uid);
        if (ban) {
          if (session.authTimer) {
            clearTimeout(session.authTimer);
            session.authTimer = null;
          }
          safeSend(session.ws, {
            type: 'error',
            code: 'ACCOUNT_BANNED',
            reason: ban.reason,
            message: `บัญชีของคุณถูกระงับการใช้งาน: ${ban.reason}`,
          });
          try {
            session.ws.close(4003, 'Account banned');
          } catch {
            // ignore
          }
          return;
        }
      }
      const player = db.getOrCreatePlayer(verified.uid, verified.displayName);

      if (session.authTimer) {
        clearTimeout(session.authTimer);
        session.authTimer = null;
      }

      session.authenticated = true;
      session.uid = player.uid;
      session.player = player;

      const userConns = getOrCreateSet(connectionsByUid, player.uid);
      const wasOffline = userConns.size === 0;
      userConns.add(session.connectionId);

      const roomKey = makeRoomKey(player.eraId, player.cityId, player.roomId);
      joinRoom(session, roomKey);

      const mailSummary = db.getPlayerMail(player.uid, 1);
      safeSend(session.ws, {
        type: 'auth_ok',
        connectionId: session.connectionId,
        player,
        inventory: db.getInventory(player.uid),
        guild: db.getPlayerGuild(player.uid),
        unreadMailCount: mailSummary.unreadCount,
        roomPlayers: getRoomSnapshot(roomKey),
        boss: {
          id: worldBoss.id,
          name: worldBoss.name,
          hp: worldBoss.hp,
          maxHp: worldBoss.maxHp,
        },
        activeConnectionsForAccount: userConns.size,
      });

      if (wasOffline && !player.locationHidden) {
        const pub = publicPlayerView(player);
        broadcastToRoom(
          roomKey,
          {
            type: 'player_joined',
            player: pub,
          },
          { excludeUid: player.uid }
        );
        broadcastToRoom(
          roomKey,
          {
            type: 'player_joined_zone',
            player: pub,
            eraId: player.eraId,
            cityId: player.cityId,
            roomId: player.roomId,
          },
          { excludeUid: player.uid }
        );
      }
    } catch (err) {
      safeSend(session.ws, {
        type: 'error',
        code: 'AUTH_FAILED',
        message: 'Authentication failed',
      });
      try {
        session.ws.close(4001, 'Authentication failed');
      } catch {
        // ignore
      }
    }
  }

  function hasForbiddenMutationKeys(msg) {
    if (!msg || typeof msg !== 'object') return false;
    if (FORBIDDEN_TYPES.has(String(msg.type || ''))) return true;
    const exemptTypes = new Set(['gift_gold', 'market_list', 'market_buy']);
    if (!exemptTypes.has(msg.type)) {
      for (const key of Object.keys(msg)) {
        if (FORBIDDEN_PAYLOAD_KEYS.has(key)) return true;
      }
    }
    return false;
  }

  function handleMove(session, msg) {
    const now = Date.now();
    const lastMove = lastMoveAtByUid.get(session.uid) || 0;
    if (now - lastMove < MOVE_COOLDOWN_MS) {
      return;
    }
    lastMoveAtByUid.set(session.uid, now);

    const current = session.player;
    let nextX = current.x;
    let nextY = current.y;

    if (Number.isFinite(Number(msg.dx)) || Number.isFinite(Number(msg.dy))) {
      const dx = Math.max(-MAX_MOVE_STEP, Math.min(MAX_MOVE_STEP, Math.round(Number(msg.dx) || 0)));
      const dy = Math.max(-MAX_MOVE_STEP, Math.min(MAX_MOVE_STEP, Math.round(Number(msg.dy) || 0)));
      nextX = clampCoord(current.x + dx, current.x);
      nextY = clampCoord(current.y + dy, current.y);
    } else if (Number.isFinite(Number(msg.x)) && Number.isFinite(Number(msg.y))) {
      const targetX = clampCoord(msg.x, current.x);
      const targetY = clampCoord(msg.y, current.y);
      const dx = Math.max(-MAX_MOVE_STEP, Math.min(MAX_MOVE_STEP, targetX - current.x));
      const dy = Math.max(-MAX_MOVE_STEP, Math.min(MAX_MOVE_STEP, targetY - current.y));
      nextX = clampCoord(current.x + dx, current.x);
      nextY = clampCoord(current.y + dy, current.y);
    } else {
      safeSend(session.ws, { type: 'error', code: 'INVALID_MOVE', message: 'Invalid movement coordinates' });
      return;
    }

    const updated = db.updatePlayerPosition(session.uid, {
      eraId: current.eraId,
      cityId: current.cityId,
      roomId: current.roomId,
      x: nextX,
      y: nextY,
      locationHidden: current.locationHidden,
    });
    syncPlayerAcrossTabs(updated);

    sendToUid(session.uid, {
      type: 'self_moved',
      x: updated.x,
      y: updated.y,
    });

    if (!updated.locationHidden) {
      broadcastToRoom(
        session.roomKey,
        {
          type: 'player_moved',
          uid: updated.uid,
          x: updated.x,
          y: updated.y,
        },
        { excludeUid: updated.uid }
      );
    }
  }

  function handleChangeZone(session, msg) {
    const eraId = String(msg.eraId || '').trim();
    const cityId = String(msg.cityId || '').trim();
    const roomId = String(msg.roomId || '').trim();

    if (!ZONE_SEGMENT_RE.test(eraId) || !ZONE_SEGMENT_RE.test(cityId) || !ZONE_SEGMENT_RE.test(roomId)) {
      safeSend(session.ws, { type: 'error', code: 'INVALID_ZONE', message: 'Invalid zone identifiers' });
      return;
    }

    const x = msg.x !== undefined ? clampCoord(msg.x, 50) : 50;
    const y = msg.y !== undefined ? clampCoord(msg.y, 50) : 50;

    const updated = db.updatePlayerPosition(session.uid, {
      eraId,
      cityId,
      roomId,
      x,
      y,
      locationHidden: session.player.locationHidden,
    });

    const nextRoomKey = makeRoomKey(updated.eraId, updated.cityId, updated.roomId);
    syncPlayerAcrossTabs(updated);

    sendToUid(session.uid, {
      type: 'zone_changed',
      player: updated,
      roomPlayers: getRoomSnapshot(nextRoomKey),
    });

    if (!updated.locationHidden) {
      const pub = publicPlayerView(updated);
      broadcastToRoom(
        nextRoomKey,
        {
          type: 'player_joined',
          player: pub,
        },
        { excludeUid: updated.uid }
      );
      broadcastToRoom(
        nextRoomKey,
        {
          type: 'player_joined_zone',
          player: pub,
          eraId: updated.eraId,
          cityId: updated.cityId,
          roomId: updated.roomId,
        },
        { excludeUid: updated.uid }
      );
    }
  }

  function handleSetPrivacy(session, msg) {
    const locationHidden = Boolean(msg.locationHidden);
    const wasHidden = session.player.locationHidden;
    const updated = db.updatePlayerPosition(session.uid, {
      eraId: session.player.eraId,
      cityId: session.player.cityId,
      roomId: session.player.roomId,
      x: session.player.x,
      y: session.player.y,
      locationHidden,
    });
    syncPlayerAcrossTabs(updated);

    sendToUid(session.uid, {
      type: 'privacy_updated',
      locationHidden: updated.locationHidden,
    });

    if (!wasHidden && locationHidden) {
      broadcastToRoom(session.roomKey, { type: 'player_left', uid: updated.uid, displayName: updated.displayName }, { excludeUid: updated.uid });
      broadcastToRoom(
        session.roomKey,
        {
          type: 'player_left_zone',
          uid: updated.uid,
          displayName: updated.displayName,
          eraId: updated.eraId,
          cityId: updated.cityId,
          roomId: updated.roomId,
        },
        { excludeUid: updated.uid }
      );
    } else if (wasHidden && !locationHidden) {
      const pub = publicPlayerView(updated);
      broadcastToRoom(
        session.roomKey,
        { type: 'player_joined', player: pub },
        { excludeUid: updated.uid }
      );
      broadcastToRoom(
        session.roomKey,
        {
          type: 'player_joined_zone',
          player: pub,
          eraId: updated.eraId,
          cityId: updated.cityId,
          roomId: updated.roomId,
        },
        { excludeUid: updated.uid }
      );
    }
  }

  function handleChat(session, msg) {
    const now = Date.now();
    const lastChatAt = lastChatAtByUid.get(session.uid) || 0;
    if (now - lastChatAt < config.rateLimitMsgMs) {
      rateLimitedMessages += 1;
      safeSend(session.ws, {
        type: 'error',
        code: 'RATE_LIMITED',
        retryAfterMs: config.rateLimitMsgMs - (now - lastChatAt),
        message: 'Please wait before sending another message',
      });
      return;
    }

    const rawChannel = String(msg.channel || 'world').trim().toLowerCase();
    const channel = rawChannel === 'room' ? 'city' : rawChannel;
    if (!['world', 'city', 'party', 'whisper'].includes(channel)) {
      safeSend(session.ws, { type: 'error', code: 'INVALID_CHANNEL', message: 'Unsupported chat channel' });
      return;
    }

    const text = sanitizeChatText(msg.message);
    if (!text) {
      safeSend(session.ws, { type: 'error', code: 'EMPTY_MESSAGE', message: 'Message cannot be empty' });
      return;
    }

    lastChatAtByUid.set(session.uid, now);

    const chatEvent = {
      type: 'chat_message',
      channel,
      fromUid: session.uid,
      displayName: session.player.displayName,
      message: text,
      ts: now,
    };

    if (channel === 'world') {
      db.logChatMessage({
        channel: 'world',
        roomKey: null,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
      });
      broadcastWorld(chatEvent, { filterSenderUid: session.uid });
      return;
    }

    if (channel === 'city') {
      db.logChatMessage({
        channel: 'city',
        roomKey: session.roomKey,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
      });
      broadcastToRoom(session.roomKey, chatEvent, { filterSenderUid: session.uid });
      return;
    }

    if (channel === 'party') {
      const partyId = partyIdByUid.get(session.uid);
      if (!partyId) {
        safeSend(session.ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'You are not in a party' });
        return;
      }
      db.logChatMessage({
        channel: 'party',
        roomKey: partyId,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
      });
      broadcastToParty(partyId, chatEvent, { filterSenderUid: session.uid });
      return;
    }

    if (channel === 'whisper') {
      const targetUid = String(msg.targetUid || '').trim();
      if (!targetUid || targetUid === session.uid) {
        safeSend(session.ws, { type: 'error', code: 'INVALID_TARGET', message: 'Invalid whisper recipient' });
        return;
      }
      if (isBlockedOrMuted(targetUid, session.uid)) {
        safeSend(session.ws, { type: 'error', code: 'WHISPER_BLOCKED', message: 'Recipient cannot receive your whisper' });
        return;
      }
      db.logChatMessage({
        channel: 'whisper',
        roomKey: null,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
      });
      const whisperEvent = { ...chatEvent, targetUid };
      sendToUid(session.uid, whisperEvent);
      sendToUid(targetUid, whisperEvent);
    }
  }

  function handleModerationList(session, msg, map, add) {
    const targetUid = String(msg.targetUid || '').trim();
    if (!targetUid || targetUid === session.uid) {
      safeSend(session.ws, { type: 'error', code: 'INVALID_TARGET', message: 'Invalid target user' });
      return;
    }
    const list = getOrCreateSet(map, session.uid);
    if (add) {
      if (list.size >= MAX_BLOCK_LIST) {
        safeSend(session.ws, { type: 'error', code: 'LIST_LIMIT_REACHED', message: 'Moderation list is full' });
        return;
      }
      list.add(targetUid);
    } else {
      list.delete(targetUid);
    }
    sendToUid(session.uid, {
      type: 'moderation_updated',
      blocked: Array.from(blockedByUid.get(session.uid) || []),
      muted: Array.from(mutedByUid.get(session.uid) || []),
    });
  }

  function handleGiftGold(session, msg) {
    const targetUid = String(msg.targetUid || '').trim();
    const amount = Number(msg.amount);
    const note = String(msg.note || '');
    try {
      const result = db.transferGiftTx(session.uid, targetUid, amount, note);
      const updatedSender = db.getPlayer(session.uid);
      const updatedReceiver = db.getPlayer(targetUid);
      syncPlayerAcrossTabs(updatedSender);
      if (updatedReceiver) syncPlayerAcrossTabs(updatedReceiver);

      sendToUid(session.uid, {
        type: 'economy_update',
        reason: 'gift_sent',
        gold: result.senderGold,
        delta: -result.amount,
        counterpartyUid: targetUid,
      });
      sendToUid(targetUid, {
        type: 'economy_update',
        reason: 'gift_received',
        gold: result.receiverGold,
        delta: result.amount,
        counterpartyUid: session.uid,
      });
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'GIFT_FAILED', message: 'Gift transfer rejected' });
    }
  }

  function handleMarketList(session, msg) {
    const itemId = String(msg.itemId || '').trim();
    const itemName = String(msg.itemName || '').trim();
    const qty = Number(msg.qty);
    const priceGold = Number(msg.priceGold);
    try {
      const listing = db.createMarketListingTx(session.uid, itemId, itemName, qty, priceGold);
      sendToUid(session.uid, {
        type: 'market_listed',
        listing,
        inventory: db.getInventory(session.uid),
      });
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'MARKET_LIST_FAILED', message: 'Could not create listing' });
    }
  }

  function handleMarketCancel(session, msg) {
    const listingId = Number(msg.listingId);
    try {
      const cancelled = db.cancelMarketListingTx(session.uid, listingId);
      sendToUid(session.uid, {
        type: 'market_cancelled',
        listing: cancelled,
        inventory: db.getInventory(session.uid),
      });
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'MARKET_CANCEL_FAILED', message: 'Could not cancel listing' });
    }
  }

  function handleMarketBuy(session, msg) {
    const listingId = Number(msg.listingId);
    try {
      const receipt = db.buyMarketListingTx(session.uid, listingId);
      const buyer = db.getPlayer(receipt.buyerUid);
      const seller = db.getPlayer(receipt.sellerUid);
      if (buyer) syncPlayerAcrossTabs(buyer);
      if (seller) syncPlayerAcrossTabs(seller);

      sendToUid(receipt.buyerUid, {
        type: 'market_purchased',
        receipt,
        gold: receipt.buyerGold,
        inventory: db.getInventory(receipt.buyerUid),
      });
      sendToUid(receipt.sellerUid, {
        type: 'economy_update',
        reason: 'market_sale',
        gold: receipt.sellerGold,
        delta: receipt.priceGold,
        listingId: receipt.listingId,
      });
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'MARKET_BUY_FAILED', message: 'Market purchase rejected' });
    }
  }

  function handlePartyCreate(session) {
    if (partyIdByUid.has(session.uid)) {
      removePlayerFromParty(session.uid, 'switched');
    }
    const partyId = `party_${crypto.randomBytes(6).toString('hex')}`;
    const party = {
      id: partyId,
      hostUid: session.uid,
      members: new Set([session.uid]),
      createdAt: Date.now(),
    };
    partiesById.set(partyId, party);
    partyIdByUid.set(session.uid, partyId);

    sendToUid(session.uid, {
      type: 'party_update',
      reason: 'created',
      party: serializeParty(party),
    });
  }

  function handlePartyJoin(session, msg) {
    const partyId = String(msg.partyId || '').trim();
    const party = partiesById.get(partyId);
    if (!party) {
      safeSend(session.ws, { type: 'error', code: 'PARTY_NOT_FOUND', message: 'Party does not exist' });
      return;
    }
    if (party.members.size >= MAX_PARTY_SIZE && !party.members.has(session.uid)) {
      safeSend(session.ws, { type: 'error', code: 'PARTY_FULL', message: 'Party is full' });
      return;
    }
    if (partyIdByUid.get(session.uid) && partyIdByUid.get(session.uid) !== partyId) {
      removePlayerFromParty(session.uid, 'switched');
    }
    party.members.add(session.uid);
    partyIdByUid.set(session.uid, partyId);

    broadcastToParty(partyId, {
      type: 'party_update',
      reason: 'joined',
      party: serializeParty(party),
    });
  }

  function handleBossStrike(session) {
    const now = Date.now();
    const lastHit = lastBossHitAtByUid.get(session.uid) || 0;
    if (now - lastHit < BOSS_STRIKE_COOLDOWN_MS) {
      safeSend(session.ws, { type: 'error', code: 'BOSS_COOLDOWN', message: 'Attack on cooldown' });
      return;
    }
    lastBossHitAtByUid.set(session.uid, now);

    // Server computes damage deterministically from player level (ignoring any client damage field).
    const baseDamage = 25 + Math.min(200, session.player.level * 5);
    const variance = crypto.randomInt(0, 26);
    const damage = Math.min(BOSS_MAX_DAMAGE, baseDamage + variance);

    worldBoss.hp = Math.max(0, worldBoss.hp - damage);
    worldBoss.contributors.set(session.uid, (worldBoss.contributors.get(session.uid) || 0) + damage);

    broadcastWorld({
      type: 'boss_damaged',
      bossId: worldBoss.id,
      attackerUid: session.uid,
      attackerName: session.player.displayName,
      damage,
      hp: worldBoss.hp,
      maxHp: worldBoss.maxHp,
    });

    if (worldBoss.hp === 0) {
      const defeatedId = worldBoss.id;
      for (const [uid, totalDamage] of worldBoss.contributors.entries()) {
        const share = Math.min(1, totalDamage / BOSS_MAX_HP);
        const goldReward = Math.max(20, Math.round(20 + share * 200));
        const expReward = Math.max(30, Math.round(30 + share * 250));
        try {
          const progress = db.addExpAndGoldTx(uid, {
            expDelta: expReward,
            goldDelta: goldReward,
            reason: 'world_boss_reward',
            refId: defeatedId,
          });
          const updated = db.getPlayer(uid);
          if (updated) syncPlayerAcrossTabs(updated);
          sendToUid(uid, {
            type: 'economy_update',
            reason: 'world_boss_reward',
            gold: progress.gold,
            delta: progress.goldDelta,
            level: progress.level,
            exp: progress.exp,
          });
        } catch {
          // Continue awarding remaining contributors.
        }
      }

      bossGeneration += 1;
      worldBoss = {
        id: `boss_${bossGeneration}`,
        name: 'พญามารแห่งกาลเวลา',
        hp: BOSS_MAX_HP,
        maxHp: BOSS_MAX_HP,
        contributors: new Map(),
      };

      broadcastWorld({
        type: 'boss_respawned',
        defeatedBossId: defeatedId,
        boss: {
          id: worldBoss.id,
          name: worldBoss.name,
          hp: worldBoss.hp,
          maxHp: worldBoss.maxHp,
        },
      });
    }
  }

  function handlePvpChallenge(session, msg) {
    const targetUid = String(msg.targetUid || '').trim();
    if (!targetUid || targetUid === session.uid || !connectionsByUid.has(targetUid)) {
      safeSend(session.ws, { type: 'error', code: 'PVP_INVALID_TARGET', message: 'Opponent is not online' });
      return;
    }
    if (duelIdByUid.has(session.uid) || duelIdByUid.has(targetUid)) {
      safeSend(session.ws, { type: 'error', code: 'PVP_BUSY', message: 'Player is already in a duel' });
      return;
    }

    const duelId = `duel_${crypto.randomBytes(6).toString('hex')}`;
    const duel = {
      id: duelId,
      challengerUid: session.uid,
      opponentUid: targetUid,
      status: 'pending',
      hp: new Map([
        [session.uid, 100],
        [targetUid, 100],
      ]),
      turnUid: session.uid,
      createdAt: Date.now(),
    };
    duelsById.set(duelId, duel);
    duelIdByUid.set(session.uid, duelId);
    duelIdByUid.set(targetUid, duelId);

    sendToUid(targetUid, {
      type: 'pvp_challenged',
      duelId,
      challengerUid: session.uid,
      challengerName: session.player.displayName,
    });
    sendToUid(session.uid, {
      type: 'pvp_challenge_sent',
      duelId,
      opponentUid: targetUid,
    });
  }

  function handlePvpAccept(session, msg) {
    const duelId = String(msg.duelId || duelIdByUid.get(session.uid) || '').trim();
    const duel = duelsById.get(duelId);
    if (!duel || duel.status !== 'pending' || duel.opponentUid !== session.uid) {
      safeSend(session.ws, { type: 'error', code: 'PVP_NOT_FOUND', message: 'No pending duel found' });
      return;
    }
    duel.status = 'active';
    const payload = {
      type: 'pvp_started',
      duelId,
      challengerUid: duel.challengerUid,
      opponentUid: duel.opponentUid,
      turnUid: duel.turnUid,
      hp: Object.fromEntries(duel.hp.entries()),
    };
    sendToUid(duel.challengerUid, payload);
    sendToUid(duel.opponentUid, payload);
  }

  function handlePvpStrike(session) {
    const duelId = duelIdByUid.get(session.uid);
    const duel = duelId ? duelsById.get(duelId) : null;
    if (!duel || duel.status !== 'active') {
      safeSend(session.ws, { type: 'error', code: 'PVP_NOT_ACTIVE', message: 'No active duel' });
      return;
    }
    if (duel.turnUid !== session.uid) {
      safeSend(session.ws, { type: 'error', code: 'PVP_NOT_YOUR_TURN', message: 'Wait for your turn' });
      return;
    }

    const defenderUid = duel.challengerUid === session.uid ? duel.opponentUid : duel.challengerUid;
    const damage = crypto.randomInt(12, 26);
    const nextHp = Math.max(0, (duel.hp.get(defenderUid) || 0) - damage);
    duel.hp.set(defenderUid, nextHp);
    duel.turnUid = defenderUid;

    const hitPayload = {
      type: 'pvp_strike_result',
      duelId,
      attackerUid: session.uid,
      defenderUid,
      damage,
      hp: Object.fromEntries(duel.hp.entries()),
      nextTurnUid: nextHp > 0 ? defenderUid : null,
    };
    sendToUid(duel.challengerUid, hitPayload);
    sendToUid(duel.opponentUid, hitPayload);

    if (nextHp === 0) {
      duelsById.delete(duelId);
      duelIdByUid.delete(duel.challengerUid);
      duelIdByUid.delete(duel.opponentUid);

      try {
        const reward = db.addExpAndGoldTx(session.uid, {
          expDelta: 25,
          goldDelta: 15,
          reason: 'pvp_victory',
          refId: duelId,
        });
        const winnerPlayer = db.getPlayer(session.uid);
        if (winnerPlayer) syncPlayerAcrossTabs(winnerPlayer);
        sendToUid(session.uid, {
          type: 'economy_update',
          reason: 'pvp_victory',
          gold: reward.gold,
          delta: reward.goldDelta,
          level: reward.level,
          exp: reward.exp,
        });
      } catch {
        // Ignore reward failure if player was removed.
      }

      const endPayload = {
        type: 'pvp_ended',
        duelId,
        winnerUid: session.uid,
        loserUid: defenderUid,
        reason: 'ko',
      };
      sendToUid(duel.challengerUid, endPayload);
      sendToUid(duel.opponentUid, endPayload);
    }
  }

  // ===== REAL ONLINE GUILDS (guild_create, guild_join, guild_leave, guild_chat, guild_list) =====
  function broadcastToGuild(guild, payload, { filterSenderUid = null } = {}) {
    if (!guild || !Array.isArray(guild.members)) return;
    for (const m of guild.members) {
      if (filterSenderUid && isBlockedOrMuted(m.uid, filterSenderUid)) continue;
      sendToUid(m.uid, payload);
    }
  }

  function handleGuildCreate(session, msg) {
    try {
      const guild = db.createGuildTx(session.uid, {
        name: msg.name,
        tag: msg.tag,
        description: msg.description,
        eraId: msg.eraId || session.player.eraId,
      });
      sendToUid(session.uid, {
        type: 'guild_updated',
        reason: 'created',
        guild,
      });
    } catch (err) {
      safeSend(session.ws, {
        type: 'error',
        code: err.message || 'GUILD_CREATE_FAILED',
        message: 'Could not create guild',
      });
    }
  }

  function handleGuildJoin(session, msg) {
    try {
      const guild = db.joinGuildTx(session.uid, msg.guildId);
      broadcastToGuild(guild, {
        type: 'guild_updated',
        reason: 'joined',
        actorUid: session.uid,
        actorName: session.player.displayName,
        guild,
      });
    } catch (err) {
      safeSend(session.ws, {
        type: 'error',
        code: err.message || 'GUILD_JOIN_FAILED',
        message: 'Could not join guild',
      });
    }
  }

  function handleGuildLeave(session) {
    try {
      const res = db.leaveGuildTx(session.uid);
      sendToUid(session.uid, {
        type: 'guild_left',
        guildId: res.guildId,
        disbanded: res.disbanded,
      });
      if (!res.disbanded && res.guild) {
        broadcastToGuild(res.guild, {
          type: 'guild_updated',
          reason: 'left',
          actorUid: session.uid,
          actorName: session.player.displayName,
          guild: res.guild,
        });
      }
    } catch (err) {
      safeSend(session.ws, {
        type: 'error',
        code: err.message || 'GUILD_LEAVE_FAILED',
        message: 'Could not leave guild',
      });
    }
  }

  function handleGuildChat(session, msg) {
    const now = Date.now();
    const lastChatAt = lastChatAtByUid.get(session.uid) || 0;
    if (now - lastChatAt < config.rateLimitMsgMs) {
      rateLimitedMessages += 1;
      safeSend(session.ws, {
        type: 'error',
        code: 'RATE_LIMITED',
        retryAfterMs: config.rateLimitMsgMs - (now - lastChatAt),
        message: 'Please wait before sending another guild message',
      });
      return;
    }

    const guild = db.getPlayerGuild(session.uid);
    if (!guild) {
      safeSend(session.ws, { type: 'error', code: 'NOT_IN_GUILD', message: 'You are not in a guild' });
      return;
    }

    const text = sanitizeChatText(msg.message);
    if (!text) {
      safeSend(session.ws, { type: 'error', code: 'EMPTY_MESSAGE', message: 'Message cannot be empty' });
      return;
    }

    lastChatAtByUid.set(session.uid, now);
    db.logChatMessage({
      channel: 'guild',
      roomKey: guild.id,
      uid: session.uid,
      displayName: session.player.displayName,
      message: text,
    });

    broadcastToGuild(
      guild,
      {
        type: 'guild_chat_message',
        channel: 'guild',
        guildId: guild.id,
        guildName: guild.name,
        fromUid: session.uid,
        displayName: session.player.displayName,
        message: text,
        ts: now,
      },
      { filterSenderUid: session.uid }
    );
  }

  function handleGuildList(session, msg) {
    safeSend(session.ws, {
      type: 'guild_list_result',
      guilds: db.listGuilds(msg.limit),
      myGuild: db.getPlayerGuild(session.uid),
    });
  }

  function handleMessage(session, rawData) {
    const rawStr = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
    if (Buffer.byteLength(rawStr, 'utf8') > MAX_PAYLOAD_BYTES) {
      safeSend(session.ws, { type: 'error', code: 'PAYLOAD_TOO_LARGE', message: 'Message too large' });
      return;
    }

    let msg;
    try {
      msg = JSON.parse(rawStr);
    } catch {
      safeSend(session.ws, { type: 'error', code: 'INVALID_JSON', message: 'Malformed JSON payload' });
      return;
    }

    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
      safeSend(session.ws, { type: 'error', code: 'INVALID_PACKET', message: 'Missing packet type' });
      return;
    }

    if (msg.type === 'ping') {
      safeSend(session.ws, { type: 'pong', ts: Date.now() });
      return;
    }

    if (!session.authenticated) {
      if (msg.type === 'auth' && typeof msg.token === 'string') {
        void authenticateSession(session, msg.token);
      } else {
        safeSend(session.ws, { type: 'error', code: 'UNAUTHENTICATED', message: 'Authenticate first' });
      }
      return;
    }

    if (hasForbiddenMutationKeys(msg)) {
      rejectedMutations += 1;
      safeSend(session.ws, {
        type: 'error',
        code: 'FORBIDDEN_CLIENT_MUTATION',
        message: 'Economy and progression values are strictly server-authoritative',
      });
      return;
    }

    switch (msg.type) {
      case 'move':
        handleMove(session, msg);
        break;
      case 'change_zone':
        handleChangeZone(session, msg);
        break;
      case 'set_privacy':
        handleSetPrivacy(session, msg);
        break;
      case 'chat':
        handleChat(session, msg);
        break;
      case 'block_user':
        handleModerationList(session, msg, blockedByUid, true);
        break;
      case 'unblock_user':
        handleModerationList(session, msg, blockedByUid, false);
        break;
      case 'mute_user':
        handleModerationList(session, msg, mutedByUid, true);
        break;
      case 'unmute_user':
        handleModerationList(session, msg, mutedByUid, false);
        break;
      case 'gift_gold':
        handleGiftGold(session, msg);
        break;
      case 'market_browse':
        safeSend(session.ws, { type: 'market_listings', listings: db.listOpenMarket(msg.limit) });
        break;
      case 'market_list':
        handleMarketList(session, msg);
        break;
      case 'market_cancel':
        handleMarketCancel(session, msg);
        break;
      case 'market_buy':
        handleMarketBuy(session, msg);
        break;
      case 'party_create':
        handlePartyCreate(session);
        break;
      case 'party_join':
        handlePartyJoin(session, msg);
        break;
      case 'party_leave':
        removePlayerFromParty(session.uid, 'left');
        sendToUid(session.uid, { type: 'party_left' });
        break;
      case 'boss_strike':
        handleBossStrike(session);
        break;
      case 'pvp_challenge':
        handlePvpChallenge(session, msg);
        break;
      case 'pvp_accept':
        handlePvpAccept(session, msg);
        break;
      case 'pvp_strike':
        handlePvpStrike(session);
        break;
      case 'guild_create':
        handleGuildCreate(session, msg);
        break;
      case 'guild_join':
        handleGuildJoin(session, msg);
        break;
      case 'guild_leave':
        handleGuildLeave(session);
        break;
      case 'guild_chat':
        handleGuildChat(session, msg);
        break;
      case 'guild_list':
        handleGuildList(session, msg);
        break;
      default:
        safeSend(session.ws, { type: 'error', code: 'UNKNOWN_COMMAND', message: 'Unknown command type' });
        break;
    }
  }

  function handleDisconnect(session) {
    if (session.authTimer) {
      clearTimeout(session.authTimer);
      session.authTimer = null;
    }

    connectionsById.delete(session.connectionId);

    if (!session.authenticated || !session.uid) {
      return;
    }

    const userConns = connectionsByUid.get(session.uid);
    if (userConns) {
      userConns.delete(session.connectionId);
      if (userConns.size === 0) {
        connectionsByUid.delete(session.uid);
        removePlayerFromParty(session.uid, 'disconnected');
        cleanupDuelOnDisconnect(session.uid);
      }
    }

    leaveRoom(session);
  }

  function handleConnection(ws, req) {
    const connectionId = crypto.randomUUID();
    const session = {
      connectionId,
      ws,
      authenticated: false,
      uid: null,
      player: null,
      roomKey: null,
      isAlive: true,
      authTimer: null,
    };

    connectionsById.set(connectionId, session);

    ws.on('pong', () => {
      session.isAlive = true;
    });

    ws.on('message', (data) => {
      session.isAlive = true;
      handleMessage(session, data);
    });

    ws.on('close', () => {
      handleDisconnect(session);
    });

    ws.on('error', () => {
      handleDisconnect(session);
    });

    let initialToken = auth.extractBearerToken(req);
    if (!initialToken && req?.url) {
      try {
        const parsedUrl = new URL(req.url, 'http://localhost');
        initialToken = parsedUrl.searchParams.get('token') || '';
      } catch {
        initialToken = '';
      }
    }

    if (initialToken) {
      void authenticateSession(session, initialToken);
    } else {
      session.authTimer = setTimeout(() => {
        if (!session.authenticated) {
          safeSend(ws, { type: 'error', code: 'AUTH_TIMEOUT', message: 'Authentication timeout' });
          try {
            ws.close(4001, 'Authentication timeout');
          } catch {
            // ignore
          }
        }
      }, AUTH_TIMEOUT_MS);
      if (typeof session.authTimer.unref === 'function') {
        session.authTimer.unref();
      }
    }
  }

  const heartbeatInterval = setInterval(() => {
    for (const session of connectionsById.values()) {
      if (!session.isAlive) {
        try {
          session.ws.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      session.isAlive = false;
      try {
        session.ws.ping();
      } catch {
        // ignore
      }
    }
  }, config.wsHeartbeatMs);

  if (typeof heartbeatInterval.unref === 'function') {
    heartbeatInterval.unref();
  }

  function shutdown() {
    clearInterval(heartbeatInterval);
    for (const session of connectionsById.values()) {
      if (session.authTimer) {
        clearTimeout(session.authTimer);
        session.authTimer = null;
      }
      try {
        session.ws.close(1001, 'Server shutting down');
      } catch {
        // ignore
      }
    }
    connectionsById.clear();
    connectionsByUid.clear();
    rooms.clear();
    partiesById.clear();
    partyIdByUid.clear();
    duelsById.clear();
    duelIdByUid.clear();
  }

  function broadcastAdminAnnouncement({ message, severity = 'info', adminUid = '' }) {
    const cleanMessage = sanitizeChatText(message);
    if (!cleanMessage) throw new Error('EMPTY_BROADCAST');
    const safeSeverity = ['info', 'warning', 'event'].includes(String(severity || '').toLowerCase())
      ? String(severity).toLowerCase()
      : 'info';
    const payload = {
      type: 'admin_broadcast',
      message: cleanMessage,
      severity: safeSeverity,
      fromAdmin: true,
      ts: Date.now(),
    };
    let recipients = 0;
    for (const session of connectionsById.values()) {
      if (!session.authenticated) continue;
      safeSend(session.ws, payload);
      recipients += 1;
    }
    db.logChatMessage({
      channel: 'admin_broadcast',
      roomKey: null,
      uid: adminUid || 'super_admin',
      displayName: 'ผู้ดูแลระบบ',
      message: cleanMessage,
    });
    return { recipients, broadcast: payload };
  }

  function notifyMailReceived(toUid, mail) {
    if (!toUid || !mail) return;
    sendToUid(toUid, {
      type: 'mail_received',
      mail,
    });
  }

  function syncPlayerState(uid) {
    const player = db.getPlayer(uid);
    if (player) {
      syncPlayerAcrossTabs(player);
    }
    return player;
  }

  function getOnlinePlayersDetailed() {
    const list = [];
    for (const [uid, connSet] of connectionsByUid.entries()) {
      let latest = null;
      for (const cid of connSet) {
        const s = connectionsById.get(cid);
        if (s && s.authenticated && s.player) {
          latest = s.player;
          break;
        }
      }
      if (!latest) continue;
      list.push({
        uid: latest.uid,
        displayName: latest.displayName,
        level: latest.level,
        gold: latest.gold,
        eraId: latest.eraId,
        cityId: latest.cityId,
        roomId: latest.roomId,
        locationHidden: Boolean(latest.locationHidden),
        connections: connSet.size,
      });
    }
    list.sort((a, b) => b.level - a.level || a.displayName.localeCompare(b.displayName));
    return list;
  }

  function isPlayerOnline(uid) {
    const connSet = connectionsByUid.get(String(uid || ''));
    return Boolean(connSet && connSet.size > 0);
  }

  function kickPlayer(uid, reason = 'ถูกผู้ดูแลระบบเชิญออกจากห้องออนไลน์') {
    const cleanUid = String(uid || '').trim();
    const connSet = connectionsByUid.get(cleanUid);
    if (!connSet || connSet.size === 0) {
      return { kickedConnections: 0, wasOnline: false };
    }
    const cleanReason = sanitizeChatText(reason) || 'ถูกผู้ดูแลระบบเชิญออกจากห้องออนไลน์';
    const connIds = Array.from(connSet);
    let kickedConnections = 0;
    for (const cid of connIds) {
      const session = connectionsById.get(cid);
      if (!session) continue;
      safeSend(session.ws, {
        type: 'kicked',
        code: 'KICKED_BY_ADMIN',
        reason: cleanReason,
        message: `คุณถูกผู้ดูแลระบบเชิญออกจากห้องออนไลน์: ${cleanReason}`,
      });
      try {
        session.ws.close(4002, 'Kicked by administrator');
      } catch {
        // ignore
      }
      handleDisconnect(session);
      kickedConnections += 1;
    }
    return { kickedConnections, wasOnline: kickedConnections > 0 };
  }

  return {
    handleConnection,
    sendToUid,
    broadcastAdminAnnouncement,
    notifyMailReceived,
    syncPlayerState,
    getOnlinePlayersDetailed,
    isPlayerOnline,
    kickPlayer,
    getTotalConnections() {
      return connectionsById.size;
    },
    getHealthMetrics() {
      return {
        onlinePlayers: connectionsByUid.size,
        totalConnections: connectionsById.size,
        activeRooms: rooms.size,
        activeParties: partiesById.size,
        bossHp: worldBoss.hp,
        bossMaxHp: worldBoss.maxHp,
        rejectedMutations,
        rateLimitedMessages,
      };
    },
    shutdown,
  };
}

export default createGameLoop;
