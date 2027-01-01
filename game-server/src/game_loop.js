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
  ENTITY_NOT_FOUND: 'ไม่พบศัตรูหรือเป้าหมายที่ยังมีชีวิตในพื้นที่นี้ครับ',
  ATTACK_COOLDOWN: 'กำลังพักจังหวะการโจมตี กรุณารอสักครู่ครับ',
  NO_ACTIVE_TELEGRAPH: 'บอสโลกยังไม่ได้ชาร์จท่าโจมตีในขณะนี้ครับ',
  RAID_NOT_FOUND: 'ไม่พบห้องศึกประวัติศาสตร์นี้แล้วครับ',
  RAID_FULL: 'ห้องศึกประวัติศาสตร์นี้มีสมาชิกครบแล้วครับ',
  NOT_IN_RAID: 'คุณยังไม่ได้เข้าร่วมห้องศึกประวัติศาสตร์ครับ',
  ALREADY_IN_RAID: 'คุณกำลังอยู่ในห้องศึกประวัติศาสตร์แล้วครับ',
  TRADE_NOT_FOUND: 'ไม่พบหน้าต่างแลกเปลี่ยนนี้แล้วครับ',
  TRADE_BUSY: 'คุณหรือคู่แลกเปลี่ยนกำลังเปิดหน้าต่างแลกเปลี่ยนอื่นอยู่ครับ',
  TRADE_NOT_LOCKED: 'ต้องรอให้ทั้งสองฝ่ายกดล็อกรายการก่อนจึงจะยืนยันการแลกเปลี่ยนได้ครับ',
  INSUFFICIENT_ITEM: 'ไอเทมในกระเป๋าของคุณไม่เพียงพอสำหรับการแลกเปลี่ยนนี้ครับ',
  EMPTY_TRADE_OFFER: 'กรุณาใส่เหรียญทองหรือไอเทมอย่างน้อย 1 รายการก่อนยืนยันครับ',
  FRIEND_NOT_FOUND: 'ไม่พบชื่อตัวละครผู้เล่นที่ต้องการเพิ่มเพื่อนครับ',
  CANNOT_FRIEND_SELF: 'ไม่สามารถเพิ่มตัวเองเป็นเพื่อนได้ครับ',
  FRIEND_LIST_FULL: 'รายชื่อเพื่อนเต็มจำนวนสูงสุด 100 คนแล้วครับ',
  WORLD_EVENT_INACTIVE: 'ขณะนี้ยังไม่มีกิจกรรมโลกเปิดอยู่ครับ',
  WORLD_EVENT_ALREADY_CLAIMED: 'คุณเข้าร่วมและรับรางวัลกิจกรรมโลกรอบนี้ไปแล้วครับ',
};

const WS_COMPRESS_THRESHOLD_BYTES = 512;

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
    const serialized = JSON.stringify(out);
    const shouldCompress = Boolean(ws._useCompression && serialized.length >= WS_COMPRESS_THRESHOLD_BYTES);
    ws.send(serialized, { compress: shouldCompress });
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
  const BOSS_ROSTER = [
    { name: 'พญามารสุโขทัยแห่งกาลเวลา', attackName: 'อัสนีบาตศิลาจารึก' },
    { name: 'อสุราแห่งลำน้ำเจ้าพระยา', attackName: 'คลื่นยักษ์กวาดกรุง' },
    { name: 'จอมทัพเงาอาคมรัตติกาล', attackName: 'พายุหอกเงามืด' },
  ];
  let worldBoss = {
    id: `boss_${bossGeneration}`,
    name: BOSS_ROSTER[0].name,
    attackName: BOSS_ROSTER[0].attackName,
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    contributors: new Map(), // uid -> totalDamage
    lastCombatAt: 0,
    lastTelegraphAt: 0,
    activeTelegraph: null, // { id, attackName, startedAt, expiresAt, dodgedUids: Set<uid> }
    counterBuffUids: new Set(),
  };

  // v33.0.0 Living Room Entities, Synchronized Co-op Raids, P2P Trade Escrow & Scheduled World Events
  const ERA_ENTITY_TEMPLATES = {
    sukhothai: [
      { tplId: 'bandit_dong', name: 'โจรป่าดงพญาเย็น', maxHp: 180, expReward: 22, goldReward: 18, soundCue: 'footstep_forest' },
      { tplId: 'sukhothai_tiger', name: 'เสือโคร่งป่าสุโขทัย', maxHp: 220, expReward: 28, goldReward: 22, soundCue: 'wild_growl' },
    ],
    ayutthaya: [
      { tplId: 'siam_pirate', name: 'โจรสลัดอ่าวสยาม', maxHp: 240, expReward: 30, goldReward: 26, soundCue: 'water_splash' },
      { tplId: 'river_croc', name: 'จระเข้ใหญ่เจ้าพระยา', maxHp: 260, expReward: 32, goldReward: 25, soundCue: 'wild_growl' },
    ],
    thonburi: [
      { tplId: 'raider_phosamton', name: 'กองโจรค่ายโพธิ์สามต้น', maxHp: 250, expReward: 32, goldReward: 28, soundCue: 'steel_clash' },
      { tplId: 'enemy_scout', name: 'ทหารลาดตระเวนข้าศึก', maxHp: 210, expReward: 26, goldReward: 22, soundCue: 'footstep_stone' },
    ],
    rattanakosin: [
      { tplId: 'relic_thief', name: 'หัวขโมยโบราณวัตถุ', maxHp: 260, expReward: 34, goldReward: 30, soundCue: 'footstep_stone' },
      { tplId: 'shadow_smuggler', name: 'พ่อค้าเถื่อนท่าเรือ', maxHp: 240, expReward: 30, goldReward: 28, soundCue: 'water_splash' },
    ],
    modern: [
      { tplId: 'cyber_phantom', name: 'เงาอสูรขโมยข้อมูล', maxHp: 280, expReward: 36, goldReward: 32, soundCue: 'alert_ping' },
      { tplId: 'relic_forger', name: 'แก๊งปลอมแปลงโบราณวัตถุ', maxHp: 250, expReward: 32, goldReward: 30, soundCue: 'footstep_stone' },
    ],
  };

  const RAID_SCENARIOS = {
    ayutthaya_wall: {
      id: 'ayutthaya_wall',
      name: 'ศึกป้องกันกำแพงกรุงศรีอยุธยา',
      eraId: 'ayutthaya',
      waves: [
        { name: 'กองหน้าลาดตระเวนข้าศึก', maxHp: 320, atk: 12 },
        { name: 'หน่วยปืนใหญ่สนาม', maxHp: 440, atk: 16 },
        { name: 'แม่ทัพใหญ่ฝ่ายรุกราน', maxHp: 620, atk: 20 },
      ],
      rewardGold: 120,
      rewardExp: 140,
      relicId: 'relic_ayutthaya_shield',
      relicName: 'ตราเกียรติยศผู้พิทักษ์กรุงศรีอยุธยา',
    },
    yutthahatthi_vanguard: {
      id: 'yutthahatthi_vanguard',
      name: 'ศึกร่วมทัพยุทธหัตถี',
      eraId: 'ayutthaya',
      waves: [
        { name: 'กองช้างหน้าฝ่าแนวรบ', maxHp: 360, atk: 14 },
        { name: 'ทหารองครักษ์หอกยาว', maxHp: 480, atk: 17 },
        { name: 'แม่ทัพช้างศึกคู่ปรับ', maxHp: 680, atk: 22 },
      ],
      rewardGold: 140,
      rewardExp: 160,
      relicId: 'relic_yutthahatthi_crest',
      relicName: 'เหรียญกล้าหาญทัพยุทธหัตถี',
    },
    gulf_pirates: {
      id: 'gulf_pirates',
      name: 'ปราบโจรสลัดอ่าวสยาม',
      eraId: 'rattanakosin',
      waves: [
        { name: 'เรือเร็วโจรสลัดอ่าวไทย', maxHp: 300, atk: 11 },
        { name: 'มือปืนดาดฟ้าเรือสำเภา', maxHp: 420, atk: 15 },
        { name: 'กัปตันสลัดทะเลใต้', maxHp: 580, atk: 19 },
      ],
      rewardGold: 110,
      rewardExp: 130,
      relicId: 'relic_siam_navigator',
      relicName: 'เข็มทิศราชนาวีอ่าวสยาม',
    },
  };

  const WORLD_EVENTS_ROTATION = [
    {
      key: 'siam_junk_ship',
      title: 'เรือสำเภาทองคำเทียบท่ากรุงศรีอยุธยา',
      description: 'ขบวนเรือสำเภาการค้าจากนานาชาติเทียบท่าแล้ว เข้าร่วมรับโบนัสการค้าและประวัติศาสตร์เศรษฐกิจไทย',
      expDelta: 55,
      goldDelta: 75,
      civicRepDelta: 15,
    },
    {
      key: 'loy_krathong_live',
      title: 'เทศกาลลอยกระทงและโคมยี่เป็งออนไลน์ทั่วแผ่นดิน',
      description: 'ร่วมลอยกระทงขอขมาพระแม่คงคาพร้อมผู้เล่นทั้งเซิร์ฟเวอร์ รับบารมีพลเมืองและค่าประสบการณ์พิเศษ',
      expDelta: 65,
      goldDelta: 50,
      civicRepDelta: 25,
    },
    {
      key: 'city_wall_defense',
      title: 'สัญญาณกลองศึก! รวมพลังป้องกันกำแพงเมืองประวัติศาสตร์',
      description: 'เสียงกลองศึกดังกึกก้องทั่ว 4 ยุค ผู้เล่นทุกคนร่วมรายงานตัวปกป้องแผ่นดินรับรางวัลเกียรติยศ',
      expDelta: 75,
      goldDelta: 65,
      civicRepDelta: 20,
    },
  ];

  const roomEntitiesByKey = new Map(); // roomKey -> Array<entity>
  const lastEntityHitAtByUid = new Map(); // uid -> ms
  const raidsById = new Map(); // raidId -> raidObj
  const raidIdByUid = new Map(); // uid -> raidId
  const tradesById = new Map(); // tradeId -> tradeObj
  const tradeIdByUid = new Map(); // uid -> tradeId
  let activeWorldEvent = null;

  // v34.6.0 Ephemeral RAM Tier (live movement, live chat buffer, Delta Sync snapshots)
  const MAX_RAM_CHAT_HISTORY = 200;
  const ephemeralPositionsByUid = new Map(); // uid -> { eraId, cityId, roomId, x, y, locationHidden, dirty, updatedAt }
  const ramChatBuffer = []; // rolling live chat history kept strictly in RAM (zero per-message SQLite write)
  const roomDeltaStateByKey = new Map(); // roomKey -> { seq, players: Map<uid, string>, entities: Map<id, string> }
  let deltaPacketsSent = 0;
  let deltaTicksSkipped = 0;
  let ramMoveUpdates = 0;

  let rejectedMutations = 0;
  let rateLimitedMessages = 0;
  let heartbeatTimeouts = 0;
  const maxConnectionsPerUid = Math.max(1, Math.min(20, Number(config.maxConnectionsPerUid || 5)));

  function pushRamChat(entry) {
    ramChatBuffer.push(entry);
    if (ramChatBuffer.length > MAX_RAM_CHAT_HISTORY) {
      ramChatBuffer.splice(0, ramChatBuffer.length - MAX_RAM_CHAT_HISTORY);
    }
  }

  function flushEphemeralPositionToDb(uid) {
    const pos = ephemeralPositionsByUid.get(uid);
    if (!pos || !pos.dirty) return;
    pos.dirty = false;
    try {
      db.updatePlayerPosition(uid, {
        eraId: pos.eraId,
        cityId: pos.cityId,
        roomId: pos.roomId,
        x: pos.x,
        y: pos.y,
        locationHidden: pos.locationHidden,
      });
    } catch {
      // Non-fatal on shutdown/disconnect
    }
  }

  function computeRoomDelta(roomKey) {
    const prev = roomDeltaStateByKey.get(roomKey) || {
      seq: 0,
      players: new Map(),
      entities: new Map(),
    };

    const currentPlayers = getRoomSnapshot(roomKey);
    const nextPlayersMap = new Map();
    const playersChanged = [];
    const playersRemoved = [];

    for (const p of currentPlayers) {
      const sig = `${p.x}|${p.y}|${p.level}|${p.displayName}`;
      nextPlayersMap.set(p.uid, sig);
      if (prev.players.get(p.uid) !== sig) {
        playersChanged.push({ uid: p.uid, x: p.x, y: p.y, level: p.level, displayName: p.displayName });
      }
    }
    for (const oldUid of prev.players.keys()) {
      if (!nextPlayersMap.has(oldUid)) {
        playersRemoved.push(oldUid);
      }
    }

    const currentEntities = ensureRoomEntities(roomKey);
    const nextEntitiesMap = new Map();
    const entitiesChanged = [];
    for (const ent of currentEntities) {
      const pub = publicEntityView(ent);
      const sig = `${pub.x}|${pub.y}|${pub.hp}|${pub.alive ? 1 : 0}`;
      nextEntitiesMap.set(pub.id, sig);
      if (prev.entities.get(pub.id) !== sig) {
        entitiesChanged.push({
          id: pub.id,
          x: pub.x,
          y: pub.y,
          hp: pub.hp,
          maxHp: pub.maxHp,
          alive: pub.alive,
        });
      }
    }

    const hasChanges =
      playersChanged.length > 0 || playersRemoved.length > 0 || entitiesChanged.length > 0;
    const nextSeq = hasChanges ? prev.seq + 1 : prev.seq;
    roomDeltaStateByKey.set(roomKey, {
      seq: nextSeq,
      players: nextPlayersMap,
      entities: nextEntitiesMap,
    });

    if (!hasChanges) {
      deltaTicksSkipped += 1;
      return null;
    }

    deltaPacketsSent += 1;
    const delta = {
      type: 'room_delta',
      roomKey,
      seq: nextSeq,
      ts: Date.now(),
    };
    if (playersChanged.length > 0) delta.playersChanged = playersChanged;
    if (playersRemoved.length > 0) delta.playersRemoved = playersRemoved;
    if (entitiesChanged.length > 0) delta.entitiesChanged = entitiesChanged;
    return delta;
  }

  function pruneStaleConnectionsForUid(uid) {
    const connSet = connectionsByUid.get(uid);
    if (!connSet) return;
    for (const cid of Array.from(connSet)) {
      const s = connectionsById.get(cid);
      if (!s || s.disconnected || !s.ws || s.ws.readyState >= 2) {
        if (s && !s.disconnected) {
          handleDisconnect(s);
        } else {
          connSet.delete(cid);
          connectionsById.delete(cid);
        }
      }
    }
    if (connSet.size === 0) {
      connectionsByUid.delete(uid);
    }
  }

  function pruneClosedConnections() {
    for (const session of Array.from(connectionsById.values())) {
      if (session.disconnected || !session.ws || session.ws.readyState >= 2) {
        handleDisconnect(session);
      }
    }
  }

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

  function leaveRoom(session, { suppressBroadcast = false } = {}) {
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

    if (suppressBroadcast) {
      return;
    }

    // Only notify room if this user has no other live connections still in the old room.
    const userConns = connectionsByUid.get(session.uid);
    let stillInOldRoom = false;
    if (userConns) {
      for (const id of userConns) {
        const other = connectionsById.get(id);
        if (other && !other.disconnected && other.roomKey === oldRoomKey) {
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
    pruneStaleConnectionsForUid(player.uid);
    const connIds = connectionsByUid.get(player.uid);
    if (!connIds) return;
    const nextRoomKey = makeRoomKey(player.eraId, player.cityId, player.roomId);
    for (const id of Array.from(connIds)) {
      const s = connectionsById.get(id);
      if (!s || s.disconnected || !s.ws || s.ws.readyState !== 1) continue;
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
      // Guard against race condition where socket disconnected while auth token was verifying
      if (session.disconnected || !session.ws || session.ws.readyState !== 1) {
        return;
      }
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

      // Prune any dead/closing sockets for this UID before evaluating online state
      pruneStaleConnectionsForUid(player.uid);
      const userConns = getOrCreateSet(connectionsByUid, player.uid);
      const wasOffline = userConns.size === 0;

      // Enforce per-UID concurrent device cap (evict oldest session cleanly on reconnect storms)
      while (userConns.size >= maxConnectionsPerUid) {
        const oldestId = userConns.values().next().value;
        if (!oldestId) break;
        const oldestSession = connectionsById.get(oldestId);
        if (oldestSession && oldestSession !== session) {
          safeSend(oldestSession.ws, {
            type: 'session_replaced',
            code: 'MAX_DEVICE_SESSIONS',
            message: 'มีการเชื่อมต่ออุปกรณ์ใหม่เข้ามา จึงสลับเซสชันจากอุปกรณ์เดิมออกโดยอัตโนมัติครับ',
          });
          handleDisconnect(oldestSession);
          try {
            oldestSession.ws.close(4009, 'Replaced by newer device session');
          } catch {
            // ignore
          }
        } else {
          userConns.delete(oldestId);
        }
      }

      session.authenticated = true;
      session.uid = player.uid;
      session.player = player;
      session.isAlive = true;
      session.lastSeenAt = Date.now();
      userConns.add(session.connectionId);

      const roomKey = makeRoomKey(player.eraId, player.cityId, player.roomId);
      joinRoom(session, roomKey);

      const mailSummary = db.getPlayerMail(player.uid, 1);
      const myGuild = db.getPlayerGuild(player.uid);
      const guildQuest = myGuild && typeof db.getOrCreateWeeklyGuildQuest === 'function'
        ? db.getOrCreateWeeklyGuildQuest(myGuild.id)
        : null;
      const roomEntities = ensureRoomEntities(roomKey);
      const currentEvent = ensureActiveWorldEvent();

      safeSend(session.ws, {
        type: 'auth_ok',
        connectionId: session.connectionId,
        player,
        inventory: db.getInventory(player.uid),
        guild: myGuild,
        guildQuest,
        friends: getEnrichedFriends(player.uid),
        unreadMailCount: mailSummary.unreadCount,
        roomPlayers: getRoomSnapshot(roomKey),
        roomEntities: roomEntities.map(publicEntityView),
        activeWorldEvent: currentEvent,
        boss: {
          id: worldBoss.id,
          name: worldBoss.name,
          hp: worldBoss.hp,
          maxHp: worldBoss.maxHp,
          activeTelegraph: worldBoss.activeTelegraph
            ? {
                id: worldBoss.activeTelegraph.id,
                attackName: worldBoss.activeTelegraph.attackName,
                expiresAt: worldBoss.activeTelegraph.expiresAt,
              }
            : null,
        },
        activeConnectionsForAccount: userConns.size,
      });

      if (wasOffline) {
        if (!player.locationHidden) {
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
        // Notify online friends in real time
        if (typeof db.getFriendFollowerUids === 'function') {
          const followers = db.getFriendFollowerUids(player.uid);
          const pubFriend = publicPlayerView(player);
          for (const followerUid of followers) {
            if (followerUid === player.uid) continue;
            sendToUid(followerUid, {
              type: 'friend_online',
              friend: pubFriend,
              message: `เพื่อนของคุณ ${player.displayName} เข้าสู่โลกประวัติศาสตร์ออนไลน์แล้ว`,
              ts: Date.now(),
            });
          }
        }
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

    // Ephemeral RAM Tier: update live coordinates in RAM without hitting SQLite per walk step
    const updated = {
      ...current,
      x: nextX,
      y: nextY,
      updatedAt: now,
    };
    ephemeralPositionsByUid.set(session.uid, {
      eraId: updated.eraId,
      cityId: updated.cityId,
      roomId: updated.roomId,
      x: nextX,
      y: nextY,
      locationHidden: Boolean(updated.locationHidden),
      dirty: true,
      updatedAt: now,
    });
    ramMoveUpdates += 1;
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
      roomEntities: ensureRoomEntities(nextRoomKey).map(publicEntityView),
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
      pushRamChat({
        channel: 'world',
        roomKey: null,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
        ts: now,
      });
      broadcastWorld(chatEvent, { filterSenderUid: session.uid });
      return;
    }

    if (channel === 'city') {
      pushRamChat({
        channel: 'city',
        roomKey: session.roomKey,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
        ts: now,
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
      pushRamChat({
        channel: 'party',
        roomKey: partyId,
        uid: session.uid,
        displayName: session.player.displayName,
        message: text,
        ts: now,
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

    // Server computes damage deterministically from player level + dodge counter bonus (ignoring any client damage field).
    const baseDamage = 25 + Math.min(200, session.player.level * 5);
    const variance = crypto.randomInt(0, 26);
    const hasCounterBuff = worldBoss.counterBuffUids.has(session.uid);
    if (hasCounterBuff) worldBoss.counterBuffUids.delete(session.uid);
    const damage = Math.min(BOSS_MAX_DAMAGE, baseDamage + variance + (hasCounterBuff ? 20 : 0));

    worldBoss.hp = Math.max(0, worldBoss.hp - damage);
    worldBoss.lastCombatAt = now;
    worldBoss.contributors.set(session.uid, (worldBoss.contributors.get(session.uid) || 0) + damage);

    broadcastWorld({
      type: 'boss_damaged',
      bossId: worldBoss.id,
      bossName: worldBoss.name,
      attackerUid: session.uid,
      attackerName: session.player.displayName,
      damage,
      counterStrike: hasCounterBuff,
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
          maybeAdvancePlayerGuildQuest(uid, 2);
        } catch {
          // Continue awarding remaining contributors.
        }
      }

      bossGeneration += 1;
      const nextBossTpl = BOSS_ROSTER[(bossGeneration - 1) % BOSS_ROSTER.length];
      worldBoss = {
        id: `boss_${bossGeneration}`,
        name: nextBossTpl.name,
        attackName: nextBossTpl.attackName,
        hp: BOSS_MAX_HP,
        maxHp: BOSS_MAX_HP,
        contributors: new Map(),
        lastCombatAt: 0,
        lastTelegraphAt: 0,
        activeTelegraph: null,
        counterBuffUids: new Set(),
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
    const myGuild = db.getPlayerGuild(session.uid);
    const guildQuest = myGuild && typeof db.getOrCreateWeeklyGuildQuest === 'function'
      ? db.getOrCreateWeeklyGuildQuest(myGuild.id)
      : null;
    safeSend(session.ws, {
      type: 'guild_list_result',
      guilds: db.listGuilds(msg.limit),
      myGuild,
      guildQuest,
    });
  }

  // ===== v33.0.0 REAL-TIME LIVING WORLD, CO-OP RAIDS, P2P TRADE ESCROW, FRIENDS & WORLD EVENTS =====
  function publicEntityView(ent) {
    return {
      id: ent.id,
      tplId: ent.tplId,
      name: ent.name,
      x: ent.x,
      y: ent.y,
      hp: ent.hp,
      maxHp: ent.maxHp,
      alive: ent.alive,
      soundCue: ent.soundCue,
      respawnAt: ent.respawnAt || 0,
    };
  }

  function ensureRoomEntities(roomKey) {
    let list = roomEntitiesByKey.get(roomKey);
    if (list && list.length > 0) return list;
    const zone = parseRoomKey(roomKey);
    const templates = ERA_ENTITY_TEMPLATES[zone.eraId] || ERA_ENTITY_TEMPLATES.sukhothai;
    list = templates.map((tpl, idx) => ({
      id: `${zone.eraId}_${tpl.tplId}_${idx + 1}`,
      tplId: tpl.tplId,
      name: tpl.name,
      x: idx === 0 ? 38 : 64,
      y: idx === 0 ? 46 : 56,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      expReward: tpl.expReward,
      goldReward: tpl.goldReward,
      soundCue: tpl.soundCue,
      alive: true,
      respawnAt: 0,
      contributors: new Map(),
    }));
    roomEntitiesByKey.set(roomKey, list);
    return list;
  }

  function ensureActiveWorldEvent(forceKey = '') {
    const now = Date.now();
    const hourSlot = Math.floor(now / (60 * 60 * 1000));
    if (!forceKey && activeWorldEvent && activeWorldEvent.hourSlot === hourSlot) {
      return activeWorldEvent;
    }
    const chosen = forceKey
      ? (WORLD_EVENTS_ROTATION.find((e) => e.key === forceKey) || WORLD_EVENTS_ROTATION[0])
      : WORLD_EVENTS_ROTATION[hourSlot % WORLD_EVENTS_ROTATION.length];
    const cycleId = forceKey ? `${chosen.key}:manual:${now}` : `${chosen.key}:h${hourSlot}`;
    activeWorldEvent = {
      cycleId,
      hourSlot,
      key: chosen.key,
      title: chosen.title,
      description: chosen.description,
      expDelta: chosen.expDelta,
      goldDelta: chosen.goldDelta,
      civicRepDelta: chosen.civicRepDelta,
      startedAt: now,
    };
    return activeWorldEvent;
  }

  function triggerWorldEvent(eventKey = '') {
    const ev = ensureActiveWorldEvent(eventKey || WORLD_EVENTS_ROTATION[0].key);
    broadcastWorld({
      type: 'world_event_started',
      event: ev,
      message: `กิจกรรมโลกประวัติศาสตร์เริ่มแล้ว: ${ev.title}`,
    });
    return ev;
  }

  function maybeAdvancePlayerGuildQuest(uid, delta = 1) {
    if (typeof db.advanceGuildQuestTx !== 'function') return;
    try {
      const guild = db.getPlayerGuild(uid);
      if (!guild) return;
      const res = db.advanceGuildQuestTx(guild.id, delta);
      if (res && res.quest) {
        broadcastToGuild(guild, {
          type: res.justCompleted ? 'guild_quest_completed' : 'guild_quest_update',
          guildId: guild.id,
          quest: res.quest,
          message: res.justCompleted
            ? `ภารกิจกิลด์ประจำสัปดาห์ "${res.quest.title}" สำเร็จแล้ว! สมาชิกทุกคนได้รับ +${res.quest.rewardGold} เหรียญ และ +${res.quest.rewardCivicRep} บารมีพลเมือง`
            : `ความคืบหน้าภารกิจกิลด์ "${res.quest.title}": ${res.quest.progressCount}/${res.quest.targetCount}`,
        });
        if (res.justCompleted && Array.isArray(res.rewardedUids)) {
          for (const memberUid of res.rewardedUids) {
            const updated = db.getPlayer(memberUid);
            if (updated) {
              syncPlayerAcrossTabs(updated);
              sendToUid(memberUid, {
                type: 'economy_update',
                reason: 'guild_weekly_quest',
                gold: updated.gold,
                delta: res.quest.rewardGold,
                civicRep: updated.civicRep,
              });
            }
          }
        }
      }
    } catch {
      // Non-fatal
    }
  }

  function handleNpcStrike(session, msg) {
    const now = Date.now();
    const lastHit = lastEntityHitAtByUid.get(session.uid) || 0;
    if (now - lastHit < 450) {
      safeSend(session.ws, { type: 'error', code: 'ATTACK_COOLDOWN', message: 'Attack on cooldown' });
      return;
    }
    lastEntityHitAtByUid.set(session.uid, now);

    const roomKey = session.roomKey;
    const entities = ensureRoomEntities(roomKey);
    const reqId = String(msg.entityId || '').trim();
    let target = reqId ? entities.find((e) => e.id === reqId && e.alive) : null;
    if (!target) {
      // Auto-select nearest alive living entity in the same room
      let bestDist = Infinity;
      for (const ent of entities) {
        if (!ent.alive) continue;
        const d = Math.hypot(ent.x - session.player.x, ent.y - session.player.y);
        if (d < bestDist) {
          bestDist = d;
          target = ent;
        }
      }
    }
    if (!target) {
      safeSend(session.ws, { type: 'error', code: 'ENTITY_NOT_FOUND', message: 'No alive entity in room' });
      return;
    }

    const damage = Math.min(180, 28 + Math.min(120, session.player.level * 6) + crypto.randomInt(0, 18));
    target.hp = Math.max(0, target.hp - damage);
    target.contributors.set(session.uid, (target.contributors.get(session.uid) || 0) + damage);

    broadcastToRoom(roomKey, {
      type: 'entity_damaged',
      entity: publicEntityView(target),
      attackerUid: session.uid,
      attackerName: session.player.displayName,
      damage,
    });

    if (target.hp === 0) {
      target.alive = false;
      target.respawnAt = now + 15000;
      const totalDmg = Array.from(target.contributors.values()).reduce((a, b) => a + b, 0) || 1;
      const rewarded = [];
      for (const [uid, contribDmg] of target.contributors.entries()) {
        const ratio = Math.max(0.35, Math.min(1, contribDmg / totalDmg));
        const expDelta = Math.max(10, Math.round(target.expReward * ratio));
        const goldDelta = Math.max(8, Math.round(target.goldReward * ratio));
        try {
          const prog = db.addExpAndGoldTx(uid, {
            expDelta,
            goldDelta,
            reason: 'room_entity_defeat',
            refId: target.id,
          });
          const updated = db.getPlayer(uid);
          if (updated) syncPlayerAcrossTabs(updated);
          sendToUid(uid, {
            type: 'economy_update',
            reason: 'room_entity_defeat',
            gold: prog.gold,
            delta: prog.goldDelta,
            level: prog.level,
            exp: prog.exp,
          });
          rewarded.push({ uid, expDelta, goldDelta: prog.goldDelta });
          maybeAdvancePlayerGuildQuest(uid, 1);
        } catch {
          // Continue awarding others
        }
      }
      target.contributors.clear();

      broadcastToRoom(roomKey, {
        type: 'entity_defeated',
        entity: publicEntityView(target),
        killerUid: session.uid,
        killerName: session.player.displayName,
        rewarded,
      });
    }
  }

  function handleBossDodge(session) {
    const tg = worldBoss.activeTelegraph;
    if (!tg || Date.now() > tg.expiresAt) {
      safeSend(session.ws, { type: 'error', code: 'NO_ACTIVE_TELEGRAPH', message: 'No active boss telegraph' });
      return;
    }
    tg.dodgedUids.add(session.uid);
    worldBoss.counterBuffUids.add(session.uid);
    sendToUid(session.uid, {
      type: 'boss_dodge_ok',
      bossId: worldBoss.id,
      telegraphId: tg.id,
      counterBonus: 20,
      message: `หลบการโจมตี "${tg.attackName}" ของ ${worldBoss.name} พ้น! การโจมตีครั้งถัดไปแรงขึ้น +20`,
    });
  }

  // ----- Synchronized Thai Historical Co-op Raids -----
  function serializeRaid(raid) {
    const wave = raid.waves[raid.waveIndex] || raid.waves[raid.waves.length - 1];
    return {
      id: raid.id,
      scenarioId: raid.scenarioId,
      name: raid.name,
      eraId: raid.eraId,
      hostUid: raid.hostUid,
      status: raid.status,
      waveIndex: raid.waveIndex,
      totalWaves: raid.waves.length,
      enemyName: wave.name,
      enemyHp: raid.enemyHp,
      enemyMaxHp: wave.maxHp,
      partyGuardUntil: raid.partyGuardUntil,
      members: Array.from(raid.members.values()).map((m) => ({
        uid: m.uid,
        displayName: m.displayName,
        role: m.role,
        hp: m.hp,
        maxHp: m.maxHp,
      })),
    };
  }

  function broadcastToRaid(raid, payload) {
    for (const m of raid.members.values()) {
      sendToUid(m.uid, payload);
    }
  }

  function removePlayerFromRaid(uid, reason = 'left') {
    const raidId = raidIdByUid.get(uid);
    if (!raidId) return;
    raidIdByUid.delete(uid);
    const raid = raidsById.get(raidId);
    if (!raid) return;
    raid.members.delete(uid);
    if (raid.members.size === 0) {
      raidsById.delete(raidId);
      return;
    }
    if (raid.hostUid === uid) {
      raid.hostUid = raid.members.keys().next().value;
    }
    broadcastToRaid(raid, {
      type: 'raid_update',
      reason,
      raid: serializeRaid(raid),
    });
  }

  function sanitizeRaidRole(rawRole) {
    const r = String(rawRole || '').trim().toLowerCase();
    return ['warrior', 'guardian', 'healer'].includes(r) ? r : 'warrior';
  }

  function handleRaidCreate(session, msg) {
    if (raidIdByUid.has(session.uid)) {
      removePlayerFromRaid(session.uid, 'switched');
    }
    const scenarioKey = String(msg.scenarioId || 'ayutthaya_wall').trim();
    const tpl = RAID_SCENARIOS[scenarioKey] || RAID_SCENARIOS.ayutthaya_wall;
    const role = sanitizeRaidRole(msg.role);
    const raidId = `raid_${crypto.randomBytes(4).toString('hex')}`;
    const members = new Map();
    members.set(session.uid, {
      uid: session.uid,
      displayName: session.player.displayName,
      role,
      hp: 120,
      maxHp: 120,
    });
    const raid = {
      id: raidId,
      scenarioId: tpl.id,
      name: tpl.name,
      eraId: tpl.eraId,
      hostUid: session.uid,
      status: 'active',
      waves: tpl.waves,
      waveIndex: 0,
      enemyHp: tpl.waves[0].maxHp,
      rewardGold: tpl.rewardGold,
      rewardExp: tpl.rewardExp,
      relicId: tpl.relicId,
      relicName: tpl.relicName,
      partyGuardUntil: 0,
      lastEnemyAttackAt: Date.now(),
      members,
      createdAt: Date.now(),
    };
    raidsById.set(raidId, raid);
    raidIdByUid.set(session.uid, raidId);
    broadcastToRaid(raid, {
      type: 'raid_update',
      reason: 'created',
      raid: serializeRaid(raid),
      message: `เปิดห้องศึกประวัติศาสตร์ "${raid.name}" แล้ว (คลื่น 1/${raid.waves.length}: ${raid.waves[0].name})`,
    });
  }

  function handleRaidJoin(session, msg) {
    const raidId = String(msg.raidId || '').trim();
    const raid = raidsById.get(raidId);
    if (!raid || raid.status !== 'active') {
      safeSend(session.ws, { type: 'error', code: 'RAID_NOT_FOUND', message: 'Raid not found' });
      return;
    }
    if (raid.members.size >= MAX_PARTY_SIZE && !raid.members.has(session.uid)) {
      safeSend(session.ws, { type: 'error', code: 'RAID_FULL', message: 'Raid is full' });
      return;
    }
    if (raidIdByUid.get(session.uid) && raidIdByUid.get(session.uid) !== raidId) {
      removePlayerFromRaid(session.uid, 'switched');
    }
    const role = sanitizeRaidRole(msg.role);
    raid.members.set(session.uid, {
      uid: session.uid,
      displayName: session.player.displayName,
      role,
      hp: 120,
      maxHp: 120,
    });
    raidIdByUid.set(session.uid, raidId);
    broadcastToRaid(raid, {
      type: 'raid_update',
      reason: 'joined',
      actorName: session.player.displayName,
      raid: serializeRaid(raid),
      message: `${session.player.displayName} เข้าร่วมศึก "${raid.name}" ในบทบาท ${role}`,
    });
  }

  function handleRaidAction(session, msg) {
    const raidId = raidIdByUid.get(session.uid);
    const raid = raidId ? raidsById.get(raidId) : null;
    if (!raid || raid.status !== 'active') {
      safeSend(session.ws, { type: 'error', code: 'NOT_IN_RAID', message: 'Not in active raid' });
      return;
    }
    const actor = raid.members.get(session.uid);
    if (!actor) return;

    const action = String(msg.action || 'strike').trim().toLowerCase();
    const now = Date.now();

    if (action === 'guard') {
      raid.partyGuardUntil = now + 5000;
      broadcastToRaid(raid, {
        type: 'raid_action_result',
        action: 'guard',
        actorUid: session.uid,
        actorName: actor.displayName,
        raid: serializeRaid(raid),
        message: `${actor.displayName} ตั้งโล่ป้องกันทั้งปาร์ตี้ ลดความเสียหายข้าศึก 50% เป็นเวลา 5 วินาที`,
      });
      return;
    }

    if (action === 'heal') {
      const healAmt = actor.role === 'healer' ? 40 : 22;
      for (const m of raid.members.values()) {
        m.hp = Math.min(m.maxHp, m.hp + healAmt);
      }
      broadcastToRaid(raid, {
        type: 'raid_action_result',
        action: 'heal',
        actorUid: session.uid,
        actorName: actor.displayName,
        healAmt,
        raid: serializeRaid(raid),
        message: `${actor.displayName} ใช้สมุนไพรหมอหลวงฟื้นฟูเลือดทั้งปาร์ตี้ +${healAmt}`,
      });
      return;
    }

    // Default: strike
    const roleBonus = actor.role === 'warrior' ? 28 : 10;
    const damage = Math.min(220, 45 + roleBonus + Math.min(80, session.player.level * 4) + crypto.randomInt(0, 16));
    raid.enemyHp = Math.max(0, raid.enemyHp - damage);

    if (raid.enemyHp === 0) {
      if (raid.waveIndex + 1 < raid.waves.length) {
        raid.waveIndex += 1;
        raid.enemyHp = raid.waves[raid.waveIndex].maxHp;
        broadcastToRaid(raid, {
          type: 'raid_wave_cleared',
          actorUid: session.uid,
          actorName: actor.displayName,
          damage,
          raid: serializeRaid(raid),
          message: `ตีแตกคลื่นที่ ${raid.waveIndex}! ศัตรูชุดใหม่ปรากฏตัว: ${raid.waves[raid.waveIndex].name}`,
        });
        return;
      }

      // Raid Victory!
      raid.status = 'completed';
      const winners = [];
      for (const m of raid.members.values()) {
        raidIdByUid.delete(m.uid);
        try {
          const prog = db.addExpAndGoldTx(m.uid, {
            expDelta: raid.rewardExp,
            goldDelta: raid.rewardGold,
            reason: 'coop_raid_victory',
            refId: raid.id,
          });
          db.addInventoryItemTx(m.uid, raid.relicId, raid.relicName, 1, { raidId: raid.id, scenarioId: raid.scenarioId });
          const updated = db.getPlayer(m.uid);
          if (updated) syncPlayerAcrossTabs(updated);
          sendToUid(m.uid, {
            type: 'economy_update',
            reason: 'coop_raid_victory',
            gold: prog.gold,
            delta: prog.goldDelta,
            level: prog.level,
            exp: prog.exp,
            inventory: db.getInventory(m.uid),
          });
          winners.push(m.displayName);
          maybeAdvancePlayerGuildQuest(m.uid, 2);
        } catch {
          // Continue awarding team
        }
      }
      broadcastToRaid(raid, {
        type: 'raid_victory',
        raidId: raid.id,
        scenarioId: raid.scenarioId,
        name: raid.name,
        rewardGold: raid.rewardGold,
        rewardExp: raid.rewardExp,
        relicName: raid.relicName,
        winners,
        message: `ชัยชนะศึกประวัติศาสตร์ "${raid.name}"! สมาชิกทุกคนได้รับ +${raid.rewardExp} EXP, +${raid.rewardGold} เหรียญ และ ${raid.relicName}`,
      });
      raidsById.delete(raid.id);
      return;
    }

    broadcastToRaid(raid, {
      type: 'raid_action_result',
      action: 'strike',
      actorUid: session.uid,
      actorName: actor.displayName,
      damage,
      raid: serializeRaid(raid),
      message: `${actor.displayName} โจมตี ${raid.waves[raid.waveIndex].name} สร้างความเสียหาย ${damage} (เลือดศัตรูเหลือ ${raid.enemyHp}/${raid.waves[raid.waveIndex].maxHp})`,
    });
  }

  function handleRaidList(session) {
    const activeRaids = [];
    for (const r of raidsById.values()) {
      if (r.status === 'active') activeRaids.push(serializeRaid(r));
    }
    safeSend(session.ws, {
      type: 'raid_list_result',
      raids: activeRaids,
      scenarios: Object.values(RAID_SCENARIOS).map((s) => ({
        id: s.id,
        name: s.name,
        eraId: s.eraId,
        rewardGold: s.rewardGold,
        rewardExp: s.rewardExp,
        relicName: s.relicName,
      })),
    });
  }

  // ----- 2-Step Atomic P2P Trade Escrow -----
  function serializeTrade(trade) {
    return {
      id: trade.id,
      uidA: trade.uidA,
      nameA: trade.nameA,
      uidB: trade.uidB,
      nameB: trade.nameB,
      offerA: trade.offerA,
      offerB: trade.offerB,
      lockedA: trade.lockedA,
      lockedB: trade.lockedB,
      confirmedA: trade.confirmedA,
      confirmedB: trade.confirmedB,
      status: trade.status,
    };
  }

  function broadcastTrade(trade, type, extra = {}) {
    const payload = { type, trade: serializeTrade(trade), ...extra };
    sendToUid(trade.uidA, payload);
    sendToUid(trade.uidB, payload);
  }

  function cleanupTradeOnDisconnect(uid) {
    const tradeId = tradeIdByUid.get(uid);
    if (!tradeId) return;
    const trade = tradesById.get(tradeId);
    tradesById.delete(tradeId);
    if (!trade) {
      tradeIdByUid.delete(uid);
      return;
    }
    tradeIdByUid.delete(trade.uidA);
    tradeIdByUid.delete(trade.uidB);
    trade.status = 'cancelled';
    broadcastTrade(trade, 'trade_cancelled', { reason: 'disconnected', message: 'ยกเลิกการแลกเปลี่ยนเนื่องจากคู่แลกเปลี่ยนออกจากระบบ' });
  }

  function handleTradePropose(session, msg) {
    const targetUidRaw = String(msg.targetUid || '').trim();
    const targetNameRaw = String(msg.targetName || '').trim().toLowerCase();
    let targetPlayer = null;
    if (targetUidRaw && isPlayerOnline(targetUidRaw)) {
      targetPlayer = db.getPlayer(targetUidRaw);
    } else if (targetNameRaw) {
      for (const s of connectionsById.values()) {
        if (s.authenticated && s.player && s.player.displayName.toLowerCase() === targetNameRaw) {
          targetPlayer = s.player;
          break;
        }
      }
    }
    if (!targetPlayer || targetPlayer.uid === session.uid || !isPlayerOnline(targetPlayer.uid)) {
      safeSend(session.ws, { type: 'error', code: 'INVALID_TARGET', message: 'Target player is not online' });
      return;
    }
    if (tradeIdByUid.has(session.uid) || tradeIdByUid.has(targetPlayer.uid)) {
      safeSend(session.ws, { type: 'error', code: 'TRADE_BUSY', message: 'Trade already active' });
      return;
    }
    const tradeId = `trade_${crypto.randomBytes(5).toString('hex')}`;
    const trade = {
      id: tradeId,
      uidA: session.uid,
      nameA: session.player.displayName,
      uidB: targetPlayer.uid,
      nameB: targetPlayer.displayName,
      offerA: { gold: 0, items: [] },
      offerB: { gold: 0, items: [] },
      lockedA: false,
      lockedB: false,
      confirmedA: false,
      confirmedB: false,
      status: 'open',
      createdAt: Date.now(),
    };
    tradesById.set(tradeId, trade);
    tradeIdByUid.set(trade.uidA, tradeId);
    tradeIdByUid.set(trade.uidB, tradeId);
    broadcastTrade(trade, 'trade_updated', {
      reason: 'proposed',
      message: `${trade.nameA} เปิดหน้าต่างแลกเปลี่ยนปลอดภัยกับ ${trade.nameB} (ต้องล็อกและยืนยันพร้อมกันทั้ง 2 ฝ่าย)`,
    });
  }

  function handleTradeOffer(session, msg) {
    const tradeId = tradeIdByUid.get(session.uid);
    const trade = tradeId ? tradesById.get(tradeId) : null;
    if (!trade) {
      safeSend(session.ws, { type: 'error', code: 'TRADE_NOT_FOUND', message: 'Trade not found' });
      return;
    }
    const offerGold = Number.isFinite(Number(msg.offerGold)) ? Math.max(0, Math.floor(Number(msg.offerGold))) : 0;
    const rawItems = Array.isArray(msg.items) ? msg.items : [];
    const currentPlayer = db.getPlayer(session.uid);
    if (!currentPlayer || currentPlayer.gold < offerGold) {
      safeSend(session.ws, { type: 'error', code: 'INSUFFICIENT_GOLD', message: 'Insufficient gold for trade offer' });
      return;
    }
    const inv = db.getInventory(session.uid);
    const invById = new Map(inv.map((i) => [i.itemId, i]));
    const cleanItems = [];
    for (const reqIt of rawItems.slice(0, 8)) {
      const itemId = String(reqIt?.itemId || '').trim();
      const qty = Math.floor(Number(reqIt?.qty || 0));
      const owned = invById.get(itemId);
      if (!itemId || qty <= 0 || !owned || owned.qty < qty) {
        safeSend(session.ws, { type: 'error', code: 'INSUFFICIENT_ITEM', message: 'Insufficient item for trade offer' });
        return;
      }
      cleanItems.push({ itemId, itemName: owned.itemName, qty });
    }
    if (trade.uidA === session.uid) {
      trade.offerA = { gold: offerGold, items: cleanItems };
    } else {
      trade.offerB = { gold: offerGold, items: cleanItems };
    }
    // Anti-scam rule: any offer modification resets BOTH sides' lock and confirm flags!
    trade.lockedA = false;
    trade.lockedB = false;
    trade.confirmedA = false;
    trade.confirmedB = false;
    broadcastTrade(trade, 'trade_updated', {
      reason: 'offer_changed',
      actorUid: session.uid,
      message: `${session.player.displayName} ปรับรายการแลกเปลี่ยนแล้ว ระบบปลดล็อกทั้งสองฝ่ายเพื่อความปลอดภัย`,
    });
  }

  function handleTradeLock(session) {
    const tradeId = tradeIdByUid.get(session.uid);
    const trade = tradeId ? tradesById.get(tradeId) : null;
    if (!trade) {
      safeSend(session.ws, { type: 'error', code: 'TRADE_NOT_FOUND', message: 'Trade not found' });
      return;
    }
    if (trade.uidA === session.uid) trade.lockedA = true;
    else trade.lockedB = true;
    broadcastTrade(trade, 'trade_updated', {
      reason: 'locked',
      actorUid: session.uid,
      message: `${session.player.displayName} ล็อกรายการแลกเปลี่ยนแล้ว${trade.lockedA && trade.lockedB ? ' (ทั้งสองฝ่ายล็อกครบแล้ว กดยืนยันเพื่อแลกเปลี่ยน)' : ''}`,
    });
  }

  function handleTradeConfirm(session) {
    const tradeId = tradeIdByUid.get(session.uid);
    const trade = tradeId ? tradesById.get(tradeId) : null;
    if (!trade) {
      safeSend(session.ws, { type: 'error', code: 'TRADE_NOT_FOUND', message: 'Trade not found' });
      return;
    }
    if (!trade.lockedA || !trade.lockedB) {
      safeSend(session.ws, { type: 'error', code: 'TRADE_NOT_LOCKED', message: 'Both parties must lock offers first' });
      return;
    }
    if (trade.uidA === session.uid) trade.confirmedA = true;
    else trade.confirmedB = true;

    if (!trade.confirmedA || !trade.confirmedB) {
      broadcastTrade(trade, 'trade_updated', {
        reason: 'confirmed_one',
        actorUid: session.uid,
        message: `${session.player.displayName} กดยืนยันแล้ว รออีกฝ่ายยืนยันเพื่อเสร็จสิ้นการแลกเปลี่ยน`,
      });
      return;
    }

    // Both confirmed -> execute atomic SQLite escrow swap!
    tradesById.delete(trade.id);
    tradeIdByUid.delete(trade.uidA);
    tradeIdByUid.delete(trade.uidB);
    try {
      const receipt = db.executeTradeEscrowTx(trade.uidA, trade.offerA, trade.uidB, trade.offerB, trade.id);
      syncPlayerAcrossTabs(receipt.playerA);
      syncPlayerAcrossTabs(receipt.playerB);
      trade.status = 'completed';
      sendToUid(trade.uidA, {
        type: 'trade_completed',
        trade: serializeTrade(trade),
        receipt,
        player: receipt.playerA,
        inventory: db.getInventory(trade.uidA),
        message: `แลกเปลี่ยนกับ ${trade.nameB} สำเร็จเรียบร้อยแล้ว!`,
      });
      sendToUid(trade.uidB, {
        type: 'trade_completed',
        trade: serializeTrade(trade),
        receipt,
        player: receipt.playerB,
        inventory: db.getInventory(trade.uidB),
        message: `แลกเปลี่ยนกับ ${trade.nameA} สำเร็จเรียบร้อยแล้ว!`,
      });
    } catch (err) {
      trade.status = 'failed';
      broadcastTrade(trade, 'trade_cancelled', {
        reason: err.message || 'TRADE_FAILED',
        message: 'การแลกเปลี่ยนไม่สำเร็จเนื่องจากเหรียญหรือไอเทมไม่ครบตามที่เสนอ',
      });
    }
  }

  function handleTradeCancel(session) {
    const tradeId = tradeIdByUid.get(session.uid);
    const trade = tradeId ? tradesById.get(tradeId) : null;
    if (!trade) {
      safeSend(session.ws, { type: 'error', code: 'TRADE_NOT_FOUND', message: 'Trade not found' });
      return;
    }
    tradesById.delete(trade.id);
    tradeIdByUid.delete(trade.uidA);
    tradeIdByUid.delete(trade.uidB);
    trade.status = 'cancelled';
    broadcastTrade(trade, 'trade_cancelled', {
      actorUid: session.uid,
      reason: 'cancelled_by_user',
      message: `${session.player.displayName} ยกเลิกหน้าต่างแลกเปลี่ยนแล้ว`,
    });
  }

  // ----- Online Friends System -----
  function getEnrichedFriends(uid) {
    if (typeof db.listFriends !== 'function') return [];
    return db.listFriends(uid).map((f) => ({
      ...f,
      online: isPlayerOnline(f.uid),
    }));
  }

  function handleFriendAdd(session, msg) {
    try {
      const target = msg.targetUid || msg.targetName || msg.identifier || '';
      const res = db.addFriendTx(session.uid, target);
      const friends = getEnrichedFriends(session.uid);
      sendToUid(session.uid, {
        type: 'friends_list_result',
        action: 'added',
        addedFriend: { ...res.friend, online: isPlayerOnline(res.friend.uid) },
        friends,
        message: `เพิ่ม ${res.friend.displayName} เป็นเพื่อนออนไลน์เรียบร้อยแล้ว`,
      });
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'FRIEND_NOT_FOUND', message: 'Could not add friend' });
    }
  }

  function handleFriendRemove(session, msg) {
    try {
      const targetUid = msg.friendUid || msg.targetUid || '';
      db.removeFriendTx(session.uid, targetUid);
      sendToUid(session.uid, {
        type: 'friends_list_result',
        action: 'removed',
        removedUid: targetUid,
        friends: getEnrichedFriends(session.uid),
        message: 'ลบออกจากรายชื่อเพื่อนแล้ว',
      });
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'FRIEND_NOT_FOUND', message: 'Could not remove friend' });
    }
  }

  function handleFriendList(session) {
    sendToUid(session.uid, {
      type: 'friends_list_result',
      friends: getEnrichedFriends(session.uid),
    });
  }

  function handleGuildQuestStatus(session) {
    const guild = db.getPlayerGuild(session.uid);
    if (!guild) {
      safeSend(session.ws, { type: 'error', code: 'NOT_IN_GUILD', message: 'You are not in a guild' });
      return;
    }
    const quest = db.getOrCreateWeeklyGuildQuest(guild.id);
    sendToUid(session.uid, {
      type: 'guild_quest_update',
      guildId: guild.id,
      quest,
    });
  }

  function handleWorldEventJoin(session) {
    const ev = ensureActiveWorldEvent();
    if (!ev) {
      safeSend(session.ws, { type: 'error', code: 'WORLD_EVENT_INACTIVE', message: 'No active world event' });
      return;
    }
    try {
      const res = db.claimWorldEventRewardTx(session.uid, ev.cycleId, {
        expDelta: ev.expDelta,
        goldDelta: ev.goldDelta,
        civicRepDelta: ev.civicRepDelta,
        reason: `world_event:${ev.key}`,
      });
      if (res.player) syncPlayerAcrossTabs(res.player);
      sendToUid(session.uid, {
        type: 'world_event_joined',
        event: ev,
        expDelta: res.expDelta,
        goldDelta: res.goldDelta,
        civicRepDelta: res.civicRepDelta,
        player: res.player,
        message: `เข้าร่วมกิจกรรม "${ev.title}" สำเร็จ! ได้รับ +${res.expDelta} EXP, +${res.goldDelta} เหรียญ และ +${res.civicRepDelta} บารมีพลเมือง`,
      });
      maybeAdvancePlayerGuildQuest(session.uid, 1);
    } catch (err) {
      safeSend(session.ws, { type: 'error', code: err.message || 'WORLD_EVENT_ALREADY_CLAIMED', message: 'Already joined this world event' });
    }
  }

  // ----- Real-Time Server World Tick Engine -----
  const bossTelegraphIntervalMs = Math.max(800, Number(config.bossTelegraphIntervalMs || 12000));
  const bossTelegraphChargeMs = Math.max(250, Number(config.bossTelegraphChargeMs || 3000));
  const raidEnemyAttackIntervalMs = Math.max(600, Number(config.raidEnemyAttackIntervalMs || 4000));

  function runWorldTick() {
    const now = Date.now();

    // 1. Hourly Thai Historical World Event rotation check
    const prevCycle = activeWorldEvent ? activeWorldEvent.cycleId : '';
    const curEv = ensureActiveWorldEvent();
    if (prevCycle && curEv.cycleId !== prevCycle) {
      broadcastWorld({
        type: 'world_event_started',
        event: curEv,
        message: `กิจกรรมโลกประวัติศาสตร์รอบใหม่เริ่มแล้ว: ${curEv.title}`,
      });
    }

    // 2. Living Room Entities patrol & respawn for active rooms
    for (const [roomKey, connSet] of rooms.entries()) {
      if (!connSet || connSet.size === 0) continue;
      const entities = ensureRoomEntities(roomKey);
      for (const ent of entities) {
        if (!ent.alive) {
          if (ent.respawnAt && now >= ent.respawnAt) {
            ent.alive = true;
            ent.hp = ent.maxHp;
            ent.respawnAt = 0;
            broadcastToRoom(roomKey, {
              type: 'entity_respawned',
              entity: publicEntityView(ent),
            });
          }
          continue;
        }
        // Patrol step inside safe room bounds [10..90]
        const dx = crypto.randomInt(-3, 4);
        const dy = crypto.randomInt(-3, 4);
        if (dx !== 0 || dy !== 0) {
          ent.x = Math.max(10, Math.min(90, ent.x + dx));
          ent.y = Math.max(10, Math.min(90, ent.y + dy));
          broadcastToRoom(roomKey, {
            type: 'entity_moved',
            entity: publicEntityView(ent),
          });
        }
      }
      // Delta Sync: emit compact room_delta only when players or entities actually changed
      const deltaPacket = computeRoomDelta(roomKey);
      if (deltaPacket) {
        broadcastToRoom(roomKey, deltaPacket);
      }
    }

    // 3. Living World Boss AI: telegraphed audio attacks & retaliation resolution
    if (worldBoss.activeTelegraph) {
      if (now >= worldBoss.activeTelegraph.expiresAt) {
        const tg = worldBoss.activeTelegraph;
        worldBoss.activeTelegraph = null;
        const dodgedUids = Array.from(tg.dodgedUids);
        const hitUids = [];
        for (const uid of worldBoss.contributors.keys()) {
          if (!isPlayerOnline(uid)) continue;
          if (!tg.dodgedUids.has(uid)) {
            hitUids.push(uid);
          }
        }
        broadcastWorld({
          type: 'boss_attack_resolved',
          bossId: worldBoss.id,
          bossName: worldBoss.name,
          telegraphId: tg.id,
          attackName: tg.attackName,
          dodgedUids,
          hitUids,
          retaliationDamage: 18,
          message: `${worldBoss.name} ปล่อยท่า "${tg.attackName}" แล้ว! หลบพ้น ${dodgedUids.length} คน`,
        });
      }
    } else if (
      worldBoss.contributors.size > 0 &&
      now - worldBoss.lastCombatAt < 25000 &&
      now - worldBoss.lastTelegraphAt >= bossTelegraphIntervalMs
    ) {
      const telegraphId = `tg_${crypto.randomBytes(4).toString('hex')}`;
      worldBoss.lastTelegraphAt = now;
      worldBoss.activeTelegraph = {
        id: telegraphId,
        attackName: worldBoss.attackName || 'อัสนีบาตศิลาจารึก',
        startedAt: now,
        expiresAt: now + bossTelegraphChargeMs,
        dodgedUids: new Set(),
      };
      broadcastWorld({
        type: 'boss_telegraph',
        bossId: worldBoss.id,
        bossName: worldBoss.name,
        telegraphId,
        attackName: worldBoss.activeTelegraph.attackName,
        chargeMs: bossTelegraphChargeMs,
        message: `คำเตือน! ${worldBoss.name} กำลังรวบรวมพลัง "${worldBoss.activeTelegraph.attackName}" 3 วินาที กดปุ่ม G เพื่อหลบหรือป้องกันทันที!`,
      });
    }

    // 4. Synchronized Co-op Raid enemy retaliation tick
    for (const raid of raidsById.values()) {
      if (raid.status !== 'active' || raid.members.size === 0) continue;
      if (now - raid.lastEnemyAttackAt < raidEnemyAttackIntervalMs) continue;
      raid.lastEnemyAttackAt = now;
      const wave = raid.waves[raid.waveIndex];
      const guarded = now < raid.partyGuardUntil;
      const dmg = Math.max(4, Math.round(wave.atk * (guarded ? 0.5 : 1)));
      for (const m of raid.members.values()) {
        // Never KO into grief lock — keep minimum 10 HP so healers can recover in real time
        m.hp = Math.max(10, m.hp - dmg);
      }
      broadcastToRaid(raid, {
        type: 'raid_enemy_attack',
        enemyName: wave.name,
        damage: dmg,
        guarded,
        raid: serializeRaid(raid),
        message: `${wave.name} โจมตีสวนกลับทั้งปาร์ตี้ ${dmg} หน่วย${guarded ? ' (ลดพลังด้วยโล่ป้องกันแล้ว!)' : ''}`,
      });
    }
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
      session.isAlive = true;
      session.lastSeenAt = Date.now();
      safeSend(session.ws, { type: 'pong', ts: Date.now() });
      return;
    }
    if (msg.type === 'pong') {
      session.isAlive = true;
      session.lastSeenAt = Date.now();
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
      case 'npc_strike':
        handleNpcStrike(session, msg);
        break;
      case 'boss_dodge':
        handleBossDodge(session);
        break;
      case 'raid_create':
        handleRaidCreate(session, msg);
        break;
      case 'raid_join':
        handleRaidJoin(session, msg);
        break;
      case 'raid_action':
        handleRaidAction(session, msg);
        break;
      case 'raid_leave':
        removePlayerFromRaid(session.uid, 'left');
        sendToUid(session.uid, { type: 'raid_left' });
        break;
      case 'raid_list':
        handleRaidList(session);
        break;
      case 'trade_propose':
        handleTradePropose(session, msg);
        break;
      case 'trade_offer':
        handleTradeOffer(session, msg);
        break;
      case 'trade_lock':
        handleTradeLock(session);
        break;
      case 'trade_confirm':
        handleTradeConfirm(session);
        break;
      case 'trade_cancel':
        handleTradeCancel(session);
        break;
      case 'friend_add':
        handleFriendAdd(session, msg);
        break;
      case 'friend_remove':
        handleFriendRemove(session, msg);
        break;
      case 'friend_list':
        handleFriendList(session);
        break;
      case 'guild_quest_status':
        handleGuildQuestStatus(session);
        break;
      case 'world_event_join':
        handleWorldEventJoin(session);
        break;
      case 'request_room_delta': {
        if (session.roomKey) {
          const delta = computeRoomDelta(session.roomKey);
          safeSend(
            session.ws,
            delta || { type: 'room_delta', roomKey: session.roomKey, unchanged: true, ts: Date.now() }
          );
        }
        break;
      }
      default:
        safeSend(session.ws, { type: 'error', code: 'UNKNOWN_COMMAND', message: 'Unknown command type' });
        break;
    }
  }

  function handleDisconnect(session, { suppressLeaveBroadcast = false } = {}) {
    if (!session || session.disconnected) {
      return;
    }
    session.disconnected = true;

    if (session.authTimer) {
      clearTimeout(session.authTimer);
      session.authTimer = null;
    }

    connectionsById.delete(session.connectionId);

    if (!session.authenticated || !session.uid) {
      return;
    }

    const uid = session.uid;
    const userConns = connectionsByUid.get(uid);
    let remainingLive = 0;
    if (userConns) {
      userConns.delete(session.connectionId);
      // Drop any other already-closed sockets for this UID so stale sockets cannot keep ghost presence alive
      for (const otherId of Array.from(userConns)) {
        const other = connectionsById.get(otherId);
        if (!other || other.disconnected || !other.ws || other.ws.readyState >= 2) {
          userConns.delete(otherId);
          if (other && !other.disconnected) {
            handleDisconnect(other, { suppressLeaveBroadcast: true });
          } else {
            connectionsById.delete(otherId);
          }
        }
      }
      remainingLive = userConns.size;
      if (remainingLive === 0) {
        connectionsByUid.delete(uid);
        flushEphemeralPositionToDb(uid);
        ephemeralPositionsByUid.delete(uid);
        removePlayerFromParty(uid, 'disconnected');
        cleanupDuelOnDisconnect(uid);
        removePlayerFromRaid(uid, 'disconnected');
        cleanupTradeOnDisconnect(uid);
      } else {
        sendToUid(uid, {
          type: 'session_count_updated',
          activeConnectionsForAccount: remainingLive,
          ts: Date.now(),
        });
      }
    }

    leaveRoom(session, { suppressBroadcast: suppressLeaveBroadcast });
  }

  function handleConnection(ws, req) {
    const connectionId = crypto.randomUUID();
    const now = Date.now();
    const session = {
      connectionId,
      ws,
      authenticated: false,
      uid: null,
      player: null,
      roomKey: null,
      isAlive: true,
      disconnected: false,
      connectedAt: now,
      lastSeenAt: now,
      authTimer: null,
    };

    connectionsById.set(connectionId, session);

    ws.on('pong', () => {
      session.isAlive = true;
      session.lastSeenAt = Date.now();
    });

    ws.on('ping', () => {
      session.isAlive = true;
      session.lastSeenAt = Date.now();
    });

    ws.on('message', (data) => {
      session.isAlive = true;
      session.lastSeenAt = Date.now();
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
        if (!session.authenticated && !session.disconnected) {
          safeSend(ws, { type: 'error', code: 'AUTH_TIMEOUT', message: 'Authentication timeout' });
          handleDisconnect(session);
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

  const heartbeatMs = Math.max(40, Number(config.wsHeartbeatMs || 30000));
  const heartbeatTimeoutMs = Math.max(
    heartbeatMs * 2,
    Number(config.wsHeartbeatTimeoutMs || heartbeatMs * 2 + 50)
  );

  function sweepStaleConnections() {
    const now = Date.now();
    for (const session of Array.from(connectionsById.values())) {
      if (session.disconnected || !session.ws || session.ws.readyState >= 2) {
        handleDisconnect(session);
        continue;
      }
      if (!session.isAlive || now - session.lastSeenAt > heartbeatTimeoutMs) {
        heartbeatTimeouts += 1;
        handleDisconnect(session);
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
        heartbeatTimeouts += 1;
        handleDisconnect(session);
        try {
          session.ws.terminate();
        } catch {
          // ignore
        }
      }
    }
  }

  const heartbeatInterval = setInterval(() => {
    sweepStaleConnections();
  }, heartbeatMs);

  if (typeof heartbeatInterval.unref === 'function') {
    heartbeatInterval.unref();
  }

  const worldTickMs = Math.max(150, Number(config.worldTickMs || 1500));
  const worldTickInterval = setInterval(() => {
    try {
      runWorldTick();
    } catch {
      // Isolate world tick errors
    }
  }, worldTickMs);
  if (typeof worldTickInterval.unref === 'function') {
    worldTickInterval.unref();
  }

  function shutdown() {
    clearInterval(heartbeatInterval);
    clearInterval(worldTickInterval);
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
    for (const uid of Array.from(ephemeralPositionsByUid.keys())) {
      flushEphemeralPositionToDb(uid);
    }
    ephemeralPositionsByUid.clear();
    ramChatBuffer.length = 0;
    roomDeltaStateByKey.clear();
    connectionsById.clear();
    connectionsByUid.clear();
    rooms.clear();
    partiesById.clear();
    partyIdByUid.clear();
    duelsById.clear();
    duelIdByUid.clear();
    roomEntitiesByKey.clear();
    raidsById.clear();
    raidIdByUid.clear();
    tradesById.clear();
    tradeIdByUid.clear();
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
    triggerWorldEvent,
    getActiveWorldEvent() {
      return ensureActiveWorldEvent();
    },
    getEnrichedFriends,
    runWorldTick,
    pruneClosedConnections,
    sweepStaleConnections,
    getActiveConnectionsForUid(uid) {
      pruneStaleConnectionsForUid(String(uid || ''));
      const set = connectionsByUid.get(String(uid || ''));
      return set ? set.size : 0;
    },
    getTotalConnections() {
      return connectionsById.size;
    },
    computeRoomDelta,
    getEphemeralStats() {
      return {
        tier: 'RAM',
        onlinePlayers: connectionsByUid.size,
        totalConnections: connectionsById.size,
        activeRooms: rooms.size,
        ramPositionsTracked: ephemeralPositionsByUid.size,
        ramMoveUpdates,
        ramChatMessagesBuffered: ramChatBuffer.length,
        deltaPacketsSent,
        deltaTicksSkipped,
      };
    },
    getHealthMetrics() {
      let livingEntities = 0;
      for (const list of roomEntitiesByKey.values()) {
        for (const e of list) {
          if (e.alive) livingEntities += 1;
        }
      }
      return {
        onlinePlayers: connectionsByUid.size,
        totalConnections: connectionsById.size,
        activeRooms: rooms.size,
        activeParties: partiesById.size,
        activeRaids: raidsById.size,
        activeTrades: tradesById.size,
        livingEntities,
        bossHp: worldBoss.hp,
        bossMaxHp: worldBoss.maxHp,
        rejectedMutations,
        rateLimitedMessages,
        heartbeatTimeouts,
        deltaPacketsSent,
        deltaTicksSkipped,
        ramMoveUpdates,
        ramChatMessagesBuffered: ramChatBuffer.length,
      };
    },
    shutdown,
  };
}

export default createGameLoop;
