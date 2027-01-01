/* ============================================================================
 * THAI HISTORY – LIFE THROUGH TIME (v31.3.0)
 * game_vps_client.js — Central Shared Real-Time VPS Client
 * ----------------------------------------------------------------------------
 * Single shared WebSocket + REST client for https://119-59-110-39.sslip.io
 * and wss://119-59-110-39.sslip.io/ws.
 *
 * - Supports all 25 server-authoritative WebSocket commands from game_loop.js
 * - Supports v31.3.0 REST APIs: Cloud Saves (with mobile keepalive flush), Live Leaderboard, Player Mail,
 *   6-Digit Email OTP, Redeem Codes, and Zero-Friction Super Admin Ops (Self-Check, Backup, Logs, Players, SMTP Test)
 * - Auto-connects immediately after login, auto-reconnects on drop with plain-Thai ARIA live announcements
 * - Gracefully falls back to Firebase RTDB / localStorage only when VPS is unavailable
 * - Never sends Firebase ID token in query string or stores it in localStorage
 * - Zero external dependencies, 100% original client code
 * ============================================================================ */

(function initThaiHistoryVpsClient(global) {
  "use strict";

  const DEFAULT_API_BASE = "https://119-59-110-39.sslip.io";
  const DEFAULT_WS_URL = "wss://119-59-110-39.sslip.io/ws";

  const CLIENT_VERSION = "34.0.0";

  const ALL_WS_COMMANDS = Object.freeze([
    "move",
    "change_zone",
    "set_privacy",
    "chat",
    "block_user",
    "unblock_user",
    "mute_user",
    "unmute_user",
    "gift_gold",
    "market_browse",
    "market_list",
    "market_cancel",
    "market_buy",
    "party_create",
    "party_join",
    "party_leave",
    "boss_strike",
    "pvp_challenge",
    "pvp_accept",
    "pvp_strike",
    "guild_create",
    "guild_join",
    "guild_leave",
    "guild_chat",
    "guild_list",
    // v33.0.0 Living Real-Time World, Boss AI, Co-op Raids, Atomic Escrow Trade, Friends, Guild Quests & World Events
    "npc_strike",
    "boss_dodge",
    "raid_create",
    "raid_join",
    "raid_action",
    "raid_leave",
    "raid_list",
    "trade_propose",
    "trade_offer",
    "trade_lock",
    "trade_confirm",
    "trade_cancel",
    "friend_add",
    "friend_remove",
    "friend_list",
    "guild_quest_status",
    "world_event_join"
  ]);

  const FORBIDDEN_MUTATION_KEYS = new Set([
    "gold",
    "setGold",
    "addGold",
    "goldDelta",
    "balance",
    "exp",
    "level"
  ]);

  const VALID_CHAT_CHANNELS = new Set(["world", "city", "party", "whisper"]);
  const PING_INTERVAL_MS = 25000;
  const FETCH_TIMEOUT_MS = 5500;
  const MAX_RECONNECT_DELAY_MS = 30000;
  const BASE_RECONNECT_DELAY_MS = 1600;
  const MAX_RETRIES_BEFORE_FALLBACK = 3;
  const MAX_CHAT_HISTORY = 80;

  let ws = null;
  let pingTimer = null;
  let reconnectTimer = null;
  let authRetryTimer = null;
  let livenessWatchdogTimer = null;
  let connectPromise = null;
  let shouldStayConnected = false;
  let boundOnlineListener = false;
  let boundAuthStateReconnect = false;
  let authHydrationChecked = false;
  let authWaitAttempts = 0;
  let lastServerActivityAt = 0;

  const listeners = new Set();
  const roomPlayersMap = new Map();
  const knownPlayersMap = new Map();

  const state = {
    status: "idle", // idle | connecting | connected | reconnecting | fallback | disconnected | disabled
    wsAuthed: false,
    fallbackMode: false,
    fallbackConfirmed: false,
    apiBase: DEFAULT_API_BASE,
    wsUrl: DEFAULT_WS_URL,
    enabled: true,
    health: null,
    healthAt: 0,
    session: null,
    player: null,
    boss: null,
    party: null,
    guild: null,
    guildsList: [],
    unreadMailCount: 0,
    mailInbox: [],
    leaderboard: [],
    lastAdminBroadcast: null,
    marketListings: [],
    activeDuel: null,
    pendingDuel: null,
    moderation: { blocked: [], muted: [] },
    chatHistory: [],
    // v33.0.0 Living Real-Time World State
    roomEntities: [],
    bossTelegraph: null,
    activeWorldEvent: null,
    activeRaid: null,
    openRaids: [],
    activeTrade: null,
    friends: [],
    guildQuest: null,
    lastError: null,
    lastEventAt: 0,
    reconnectAttempts: 0,
    desiredZone: null,
    cloudSaveRevision: null,
    lastCloudSave: null
  };

  function getConfig() {
    const raw = (global && global.THAI_HISTORY_VPS_CONFIG) || {};
    const apiBaseRaw = typeof raw.apiBase === "string" ? raw.apiBase.trim().replace(/\/+$/, "") : DEFAULT_API_BASE;
    const wsUrlRaw = typeof raw.wsUrl === "string" ? raw.wsUrl.trim() : DEFAULT_WS_URL;
    const apiBase = /^https:\/\//i.test(apiBaseRaw) ? apiBaseRaw : DEFAULT_API_BASE;
    const wsUrl = /^wss:\/\//i.test(wsUrlRaw) ? wsUrlRaw : DEFAULT_WS_URL;
    const enabled = raw.enabled !== false;
    state.apiBase = apiBase;
    state.wsUrl = wsUrl;
    state.enabled = enabled;
    return { apiBase, wsUrl, enabled };
  }

  function sanitizeZoneId(val, fallback) {
    const raw = String(val || "").trim();
    const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64);
    if (cleaned && /^[A-Za-z0-9_-]{1,64}$/.test(cleaned)) {
      return cleaned;
    }
    return fallback || "town_square";
  }

  function sanitizeUid(val) {
    return String(val || "").trim().slice(0, 128);
  }

  function clampNumber(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function clonePlayer(p) {
    if (!p || typeof p !== "object") return null;
    return {
      uid: String(p.uid || ""),
      displayName: String(p.displayName || p.name || "นักเดินทาง"),
      eraId: String(p.eraId || "sukhothai"),
      cityId: String(p.cityId || "sukhothai_city"),
      roomId: String(p.roomId || "town_square"),
      x: Number.isFinite(Number(p.x)) ? Math.round(Number(p.x)) : 0,
      y: Number.isFinite(Number(p.y)) ? Math.round(Number(p.y)) : 0,
      level: Number.isFinite(Number(p.level)) ? Number(p.level) : 1,
      gold: Number.isFinite(Number(p.gold)) ? Number(p.gold) : undefined,
      exp: Number.isFinite(Number(p.exp)) ? Number(p.exp) : undefined,
      hp: Number.isFinite(Number(p.hp)) ? Number(p.hp) : undefined,
      maxHp: Number.isFinite(Number(p.maxHp)) ? Number(p.maxHp) : undefined,
      locationHidden: Boolean(p.locationHidden),
      inventory: Array.isArray(p.inventory) ? p.inventory.slice() : undefined,
      source: "vps"
    };
  }

  function isConnected() {
    return Boolean(
      state.wsAuthed &&
      ws &&
      ws.readyState === 1
    );
  }

  function getStatusLabel() {
    if (!state.enabled) {
      return "กำลังใช้ระบบสำรอง Firebase (ปิดใช้งาน VPS ชั่วคราว)";
    }
    if (isConnected()) {
      return "ออนไลน์ · เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ";
    }
    if (state.status === "connecting" || state.status === "idle") {
      return "กำลังเชื่อมต่อเซิร์ฟเวอร์...";
    }
    if (state.status === "reconnecting" && !state.fallbackConfirmed) {
      return "กำลังเชื่อมต่อเซิร์ฟเวอร์...";
    }
    if (state.status === "fallback" || state.fallbackConfirmed) {
      return "กำลังใช้ระบบสำรอง Firebase ชั่วคราว (กำลังเชื่อมต่อเซิร์ฟเวอร์หลักใหม่)";
    }
    if (state.status === "disconnected") {
      return "ตัดการเชื่อมต่อเซิร์ฟเวอร์แล้ว";
    }
    return "กำลังเชื่อมต่อเซิร์ฟเวอร์...";
  }

  let lastAnnouncedMsg = "";
  let lastAnnouncedAt = 0;
  let hadConnectedOnce = false;

  function announceVpsStatus(msg, priority) {
    const text = String(msg || "").trim();
    if (!text) return;
    const now = Date.now();
    if (text === lastAnnouncedMsg && (now - lastAnnouncedAt) < 2000) return;
    lastAnnouncedMsg = text;
    lastAnnouncedAt = now;
    const prio = priority === "assertive" ? "assertive" : "polite";
    try {
      if (global && global.ThaiHistoryAnnouncer && typeof global.ThaiHistoryAnnouncer.announce === "function") {
        global.ThaiHistoryAnnouncer.announce(text, prio);
        return;
      }
      if (global && typeof global.announce === "function") {
        global.announce(text, prio);
        return;
      }
      if (typeof document !== "undefined") {
        const liveId = prio === "assertive" ? "sr-live-assertive" : "sr-live";
        const liveEl = document.getElementById(liveId) || document.getElementById("sr-live");
        if (liveEl) {
          liveEl.textContent = "";
          setTimeout(() => {
            if (liveEl) liveEl.textContent = text;
          }, 25);
        }
      }
    } catch (_err) {
      // Non-fatal in headless tests
    }
  }

  function syncStatusDom() {
    if (typeof document === "undefined") return;
    const label = getStatusLabel();
    const ids = ["town-vps-status", "th-rpg-vps-status", "lw-vps-status"];
    for (let i = 0; i < ids.length; i++) {
      const el = document.getElementById(ids[i]);
      if (el) {
        el.textContent = label;
        el.setAttribute("data-vps-status", isConnected() ? "connected" : state.status);
      }
    }
  }

  function getRoomPlayers() {
    const out = [];
    roomPlayersMap.forEach((p) => {
      if (p && p.uid) out.push({ ...p });
    });
    return out;
  }

  function getState() {
    return {
      status: isConnected() ? "connected" : state.status,
      connected: isConnected(),
      wsAuthed: state.wsAuthed,
      fallbackMode: state.fallbackMode,
      fallbackConfirmed: state.fallbackConfirmed,
      apiBase: state.apiBase,
      wsUrl: state.wsUrl,
      enabled: state.enabled,
      health: state.health ? { ...state.health } : null,
      healthAt: state.healthAt,
      session: state.session ? { ...state.session } : null,
      player: state.player ? { ...state.player } : null,
      roomPlayers: getRoomPlayers(),
      boss: state.boss ? { ...state.boss } : null,
      party: state.party ? { ...state.party, members: Array.isArray(state.party.members) ? state.party.members.slice() : [] } : null,
      guild: state.guild ? { ...state.guild, members: Array.isArray(state.guild.members) ? state.guild.members.slice() : [] } : null,
      guildsList: state.guildsList.slice(),
      unreadMailCount: Number(state.unreadMailCount || 0),
      lastAdminBroadcast: state.lastAdminBroadcast ? { ...state.lastAdminBroadcast } : null,
      marketListings: state.marketListings.slice(),
      activeDuel: state.activeDuel ? { ...state.activeDuel } : null,
      pendingDuel: state.pendingDuel ? { ...state.pendingDuel } : null,
      moderation: {
        blocked: state.moderation.blocked.slice(),
        muted: state.moderation.muted.slice()
      },
      chatHistory: state.chatHistory.slice(),
      roomEntities: state.roomEntities.map((e) => ({ ...e })),
      bossTelegraph: state.bossTelegraph ? { ...state.bossTelegraph } : null,
      activeWorldEvent: state.activeWorldEvent ? { ...state.activeWorldEvent } : null,
      activeRaid: state.activeRaid ? { ...state.activeRaid, members: Array.isArray(state.activeRaid.members) ? state.activeRaid.members.slice() : [] } : null,
      openRaids: state.openRaids.slice(),
      activeTrade: state.activeTrade ? { ...state.activeTrade } : null,
      friends: state.friends.slice(),
      guildQuest: state.guildQuest ? { ...state.guildQuest } : null,
      lastError: state.lastError ? { ...state.lastError } : null,
      reconnectAttempts: state.reconnectAttempts,
      label: getStatusLabel(),
      version: CLIENT_VERSION
    };
  }

  function emit(eventType, payload) {
    state.lastEventAt = Date.now();
    syncStatusDom();
    const snapshot = getState();
    listeners.forEach((fn) => {
      try {
        fn(eventType, payload, snapshot);
      } catch (_err) {
        // Keep listener errors isolated
      }
    });
  }

  function subscribe(listener) {
    if (typeof listener !== "function") {
      return function noop() {};
    }
    listeners.add(listener);
    return function unsubscribe() {
      listeners.delete(listener);
    };
  }

  function syncAuthoritativePlayerToLocal(playerObj) {
    if (!playerObj || typeof playerObj !== "object") return;
    const prev = state.player || {};
    state.player = {
      ...prev,
      ...clonePlayer(playerObj)
    };
    if (global && global.playerData && typeof global.playerData === "object") {
      if (Number.isFinite(Number(playerObj.gold))) {
        global.playerData.gold = Number(playerObj.gold);
      }
      if (Number.isFinite(Number(playerObj.level))) {
        global.playerData.level = Number(playerObj.level);
      }
      if (Number.isFinite(Number(playerObj.exp))) {
        global.playerData.exp = Number(playerObj.exp);
      }
    }
  }

  function setRoomPlayersList(list) {
    roomPlayersMap.clear();
    if (!Array.isArray(list)) return;
    for (let i = 0; i < list.length; i++) {
      const p = clonePlayer(list[i]);
      if (p && p.uid) {
        roomPlayersMap.set(p.uid, p);
        knownPlayersMap.set(p.uid, { ...p, lastSeen: Date.now() });
      }
    }
  }

  function clearTimers() {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (authRetryTimer) {
      clearTimeout(authRetryTimer);
      authRetryTimer = null;
    }
    if (livenessWatchdogTimer) {
      clearTimeout(livenessWatchdogTimer);
      livenessWatchdogTimer = null;
    }
  }

  function startPingLoop() {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = setInterval(() => {
      if (isConnected()) {
        try {
          ws.send(JSON.stringify({ type: "ping" }));
        } catch (_err) {
          // Close event will trigger reconnect
        }
      }
    }, PING_INTERVAL_MS);
  }

  function scheduleReconnect() {
    if (!shouldStayConnected) return;
    const cfg = getConfig();
    if (!cfg.enabled) return;
    if (reconnectTimer) return;

    state.reconnectAttempts += 1;
    const expDelay = Math.min(
      MAX_RECONNECT_DELAY_MS,
      BASE_RECONNECT_DELAY_MS * Math.pow(2, Math.min(state.reconnectAttempts - 1, 4))
    );
    const jitter = Math.floor(Math.random() * 450);
    const delay = expDelay + jitter;

    const exhaustedRetries = state.reconnectAttempts >= MAX_RETRIES_BEFORE_FALLBACK;
    state.fallbackMode = true;
    state.fallbackConfirmed = exhaustedRetries;
    state.status = exhaustedRetries ? "fallback" : "reconnecting";
    emit("status", {
      status: state.status,
      fallbackMode: true,
      fallbackConfirmed: state.fallbackConfirmed,
      retryInMs: delay,
      attempt: state.reconnectAttempts
    });

    // Stay calm during initial transient retries (attempts 1..2); only announce fallback after retries fail
    if (state.reconnectAttempts === MAX_RETRIES_BEFORE_FALLBACK) {
      announceVpsStatus(
        "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์หลักได้ชั่วคราว กำลังใช้ระบบสำรอง Firebase อัตโนมัติครับ",
        "polite"
      );
    }

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (!shouldStayConnected) return;
      connect({ forceReconnect: true }).catch(() => {});
    }, delay);
  }

  function triggerFastForegroundRecovery() {
    if (!shouldStayConnected) return;
    if (!isConnected()) {
      state.reconnectAttempts = 0;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (authRetryTimer) {
        clearTimeout(authRetryTimer);
        authRetryTimer = null;
      }
      connect({ forceReconnect: true }).catch(() => {});
      return;
    }
    // iOS Safari can silently freeze WebSockets when returning from lock screen or background apps.
    if (lastServerActivityAt > 0 && (Date.now() - lastServerActivityAt > 20000)) {
      const checkStamp = lastServerActivityAt;
      try {
        ws.send(JSON.stringify({ type: "ping" }));
      } catch (_err) {
        connect({ forceReconnect: true }).catch(() => {});
        return;
      }
      if (livenessWatchdogTimer) clearTimeout(livenessWatchdogTimer);
      livenessWatchdogTimer = setTimeout(() => {
        livenessWatchdogTimer = null;
        if (!shouldStayConnected) return;
        if (lastServerActivityAt === checkStamp) {
          state.reconnectAttempts = 0;
          connect({ forceReconnect: true }).catch(() => {});
        }
      }, 3500);
    }
  }

  function bindBrowserOnlineEvent() {
    if (boundOnlineListener || typeof global.addEventListener !== "function") return;
    boundOnlineListener = true;
    global.addEventListener("online", () => {
      triggerFastForegroundRecovery();
    });
    global.addEventListener("pageshow", () => {
      triggerFastForegroundRecovery();
    });
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          triggerFastForegroundRecovery();
        }
      });
    }
  }

  function bindAuthStateReconnect() {
    if (boundAuthStateReconnect) return;
    try {
      if (global && global.firebase && typeof global.firebase.auth === "function") {
        const auth = global.firebase.auth();
        if (auth && typeof auth.onAuthStateChanged === "function") {
          boundAuthStateReconnect = true;
          auth.onAuthStateChanged((user) => {
            if (!user || !shouldStayConnected) return;
            if (!isConnected()) {
              state.reconnectAttempts = 0;
              if (authRetryTimer) {
                clearTimeout(authRetryTimer);
                authRetryTimer = null;
              }
              connect({ forceReconnect: true }).catch(() => {});
            }
          });
        }
      }
    } catch (_err) {
      // Non-fatal
    }
  }

  function isJwtExpired(token) {
    if (typeof token !== "string") return true;
    const parts = token.split(".");
    if (parts.length !== 3) return false; // Non-JWT mock token in tests
    try {
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const jsonStr = typeof global.atob === "function"
        ? global.atob(b64)
        : (typeof Buffer !== "undefined" ? Buffer.from(b64, "base64").toString("utf8") : "");
      if (!jsonStr) return false;
      const payload = JSON.parse(jsonStr);
      if (payload && typeof payload.exp === "number") {
        return (payload.exp * 1000) <= (Date.now() + 15000);
      }
    } catch (_err) {
      return false;
    }
    return false;
  }

  async function resolveIdToken(forceRefresh) {
    try {
      if (global && global.firebase && typeof global.firebase.auth === "function") {
        const auth = global.firebase.auth();
        bindAuthStateReconnect();
        let user = auth && auth.currentUser;
        // On iPhone Safari / mobile browsers, Firebase Auth restores IndexedDB user asynchronously.
        if (!user && auth && typeof auth.onAuthStateChanged === "function" && !authHydrationChecked) {
          authHydrationChecked = true;
          user = await new Promise((resolve) => {
            let done = false;
            let unsub = null;
            const finish = (u) => {
              if (done) return;
              done = true;
              if (timer) clearTimeout(timer);
              try { if (typeof unsub === "function") unsub(); } catch (_e) {}
              resolve(u || null);
            };
            const timer = setTimeout(() => finish(auth.currentUser || null), 900);
            try {
              unsub = auth.onAuthStateChanged((u) => finish(u));
            } catch (_e) {
              finish(auth.currentUser || null);
            }
          });
        }
        if (user && typeof user.getIdToken === "function") {
          const token = await user.getIdToken(Boolean(forceRefresh));
          if (token && typeof token === "string") return token;
        }
      }
    } catch (_err) {
      // Fall through to secondary token providers
    }

    // Tier 2: Cached Google/Email ID token from ThaiHistoryOnlineAccount (if valid & not forced refresh)
    if (!forceRefresh) {
      try {
        if (global && global.ThaiHistoryOnlineAccount && typeof global.ThaiHistoryOnlineAccount.getIdToken === "function") {
          const acctTok = global.ThaiHistoryOnlineAccount.getIdToken();
          if (acctTok && typeof acctTok === "string" && !isJwtExpired(acctTok)) {
            return acctTok;
          }
        }
      } catch (_err) {}
    }

    // Tier 3: Firebase REST Auth token (fast fallback while Firebase Compat SDK hydrates on iPhone Safari)
    try {
      if (global && global.ThaiHistoryFirebaseAuth) {
        if (!forceRefresh && typeof global.ThaiHistoryFirebaseAuth.getToken === "function") {
          const restTok = global.ThaiHistoryFirebaseAuth.getToken();
          if (restTok && typeof restTok === "string" && !isJwtExpired(restTok)) {
            return restTok;
          }
        }
        if (typeof global.ThaiHistoryFirebaseAuth.ensureAnonAuth === "function") {
          const sess = await global.ThaiHistoryFirebaseAuth.ensureAnonAuth();
          const anonTok = sess && typeof sess.idToken === "string" ? sess.idToken : "";
          if (anonTok) return anonTok;
        }
      }
    } catch (_err) {}

    return null;
  }

  async function fetchJsonWithTimeout(url, options) {
    const fetchFn = typeof global.fetch === "function" ? global.fetch.bind(global) : null;
    if (!fetchFn) {
      throw new Error("FETCH_UNAVAILABLE");
    }
    const opts = options ? { ...options } : {};
    const useKeepalive = Boolean(opts.keepalive);
    let controller = null;
    let timer = null;
    // Skip AbortController when keepalive=true so iOS Safari / Android Chrome can flush on pagehide/visibilitychange
    if (!useKeepalive && typeof AbortController === "function") {
      controller = new AbortController();
      timer = setTimeout(() => {
        try { controller.abort(); } catch (_e) {}
      }, FETCH_TIMEOUT_MS);
    }
    try {
      if (useKeepalive) {
        opts.keepalive = true;
      }
      if (controller) {
        opts.signal = controller.signal;
      }
      const res = await fetchFn(url, opts);
      const data = await res.json().catch(() => ({}));
      return { ok: Boolean(res.ok), status: Number(res.status || 0), data };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function fetchHealth() {
    const cfg = getConfig();
    if (!cfg.enabled) {
      return { ok: false, error: "VPS_DISABLED", data: null };
    }
    try {
      const res = await fetchJsonWithTimeout(`${cfg.apiBase}/health`, {
        method: "GET",
        headers: { Accept: "application/json" }
      });
      if (res.ok && res.data && res.data.status === "ok") {
        state.health = {
          status: String(res.data.status || "ok"),
          version: String(res.data.version || CLIENT_VERSION),
          service: String(res.data.service || "thai-history-game-server"),
          uptimeSec: Number(res.data.uptimeSec || 0),
          onlinePlayers: Number(res.data.onlinePlayers || 0),
          totalConnections: Number(res.data.totalConnections || 0),
          activeRooms: Number(res.data.activeRooms || 0),
          activeParties: Number(res.data.activeParties || 0),
          totalRegisteredPlayers: Number(res.data.totalRegisteredPlayers || 0),
          openMarketListings: Number(res.data.openMarketListings || 0),
          totalSaves: Number(res.data.totalSaves || 0),
          totalGuilds: Number(res.data.totalGuilds || 0),
          activeRaids: Number(res.data.activeRaids || 0),
          activeTrades: Number(res.data.activeTrades || 0),
          livingEntities: Number(res.data.livingEntities || 0),
          activeWorldEventTitle: res.data.activeWorldEventTitle ? String(res.data.activeWorldEventTitle) : null,
          smtpConfigured: Boolean(res.data.smtpConfigured)
        };
        state.healthAt = Date.now();
        emit("health", state.health);
        return { ok: true, status: res.status, data: { ...state.health } };
      }
      return { ok: false, status: res.status, error: "HEALTH_FAILED", data: res.data || null };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        error: err && err.message ? String(err.message) : "HEALTH_NETWORK_ERROR",
        data: null
      };
    }
  }

  async function createSession(idToken) {
    const cfg = getConfig();
    if (!cfg.enabled) return { ok: false, error: "VPS_DISABLED" };
    const token = idToken || (await resolveIdToken(false));
    if (!token) return { ok: false, error: "NO_ID_TOKEN" };

    try {
      const res = await fetchJsonWithTimeout(`${cfg.apiBase}/api/session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({})
      });
      if (res.ok && res.data) {
        state.session = res.data;
        if (res.data.player) {
          syncAuthoritativePlayerToLocal(res.data.player);
        }
        return { ok: true, status: res.status, data: res.data };
      }
      return { ok: false, status: res.status, error: (res.data && res.data.error) || "SESSION_FAILED", data: res.data };
    } catch (err) {
      return { ok: false, status: 0, error: err && err.message ? String(err.message) : "SESSION_NETWORK_ERROR" };
    }
  }

  async function authedRestRequest(method, path, body, idToken, reqOpts) {
    const cfg = getConfig();
    if (!cfg.enabled) return { ok: false, status: 0, error: "VPS_DISABLED", message: "ระบบเซิร์ฟเวอร์หลัก VPS ถูกปิดใช้งานชั่วคราว", data: null };
    // Avoid awaiting resolveIdToken when idToken is already supplied so keepalive fetches dispatch synchronously on pagehide
    const token = idToken ? String(idToken) : (await resolveIdToken(false));
    if (!token) return { ok: false, status: 401, error: "NO_ID_TOKEN", message: "กรุณาเข้าสู่ระบบด้วยบัญชี Google หรืออีเมลก่อนใช้งาน", data: null };
    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`
    };
    const fetchOpts = { method, headers };
    if (reqOpts && reqOpts.keepalive) {
      fetchOpts.keepalive = true;
    }
    if (body !== undefined && body !== null && method !== "GET") {
      headers["Content-Type"] = "application/json";
      fetchOpts.body = JSON.stringify(body);
    }
    try {
      const res = await fetchJsonWithTimeout(`${cfg.apiBase}${path}`, fetchOpts);
      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          message: (res.data && typeof res.data.message === "string") ? res.data.message : "",
          data: res.data
        };
      }
      return {
        ok: false,
        status: res.status,
        error: (res.data && (res.data.error || res.data.message)) || "REQUEST_FAILED",
        message: (res.data && typeof res.data.message === "string") ? res.data.message : "",
        data: res.data || null
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        error: err && err.message ? String(err.message) : "NETWORK_ERROR",
        message: "ไม่สามารถติดต่อเซิร์ฟเวอร์หลักได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่",
        data: null
      };
    }
  }

  async function publicRestRequest(method, path, body, reqOpts) {
    const cfg = getConfig();
    if (!cfg.enabled) return { ok: false, status: 0, error: "VPS_DISABLED", message: "ระบบเซิร์ฟเวอร์หลัก VPS ถูกปิดใช้งานชั่วคราว", data: null };
    const headers = { Accept: "application/json" };
    const fetchOpts = { method, headers };
    if (reqOpts && reqOpts.keepalive) {
      fetchOpts.keepalive = true;
    }
    if (body !== undefined && body !== null && method !== "GET") {
      headers["Content-Type"] = "application/json";
      fetchOpts.body = JSON.stringify(body);
    }
    try {
      const res = await fetchJsonWithTimeout(`${cfg.apiBase}${path}`, fetchOpts);
      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          message: (res.data && typeof res.data.message === "string") ? res.data.message : "",
          data: res.data
        };
      }
      return {
        ok: false,
        status: res.status,
        error: (res.data && (res.data.error || res.data.message)) || "REQUEST_FAILED",
        message: (res.data && typeof res.data.message === "string") ? res.data.message : "",
        data: res.data || null
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        error: err && err.message ? String(err.message) : "NETWORK_ERROR",
        message: "ไม่สามารถติดต่อเซิร์ฟเวอร์หลักได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่",
        data: null
      };
    }
  }

  async function getCloudSave(idToken) {
    const res = await authedRestRequest("GET", "/api/save", null, idToken);
    if (res.ok && res.data) {
      if (res.data.hasSave && res.data.save) {
        const rev = Number(res.data.save.revision);
        if (Number.isInteger(rev) && rev >= 0) {
          state.cloudSaveRevision = rev;
        }
        state.lastCloudSave = res.data.save;
      } else if (res.data.hasSave === false) {
        state.cloudSaveRevision = 0;
        state.lastCloudSave = null;
      }
      if (res.data.player && typeof res.data.player === "object") {
        state.player = { ...(state.player || {}), ...res.data.player };
      }
      emit("cloud_save_loaded", {
        hasSave: Boolean(res.data.hasSave),
        revision: state.cloudSaveRevision,
        save: state.lastCloudSave,
        player: state.player
      });
    }
    return res;
  }

  async function saveCloudSave(payload, idToken, opts) {
    const p = payload && typeof payload === "object" ? { ...payload } : {};
    const keepalive = Boolean(opts && opts.keepalive);

    // Send expectedRevision for multi-device optimistic concurrency protection
    if (p.expectedRevision === undefined || p.expectedRevision === null) {
      if (opts && opts.expectedRevision !== undefined && opts.expectedRevision !== null) {
        p.expectedRevision = Number(opts.expectedRevision);
      } else if (Number.isInteger(state.cloudSaveRevision) && state.cloudSaveRevision >= 0) {
        p.expectedRevision = state.cloudSaveRevision;
      }
    }

    const res = await authedRestRequest("POST", "/api/save", p, idToken, { keepalive });

    if (res.ok && res.data) {
      if (res.data.save) {
        const nextRev = Number(res.data.save.revision);
        if (Number.isInteger(nextRev) && nextRev >= 0) {
          state.cloudSaveRevision = nextRev;
        }
        state.lastCloudSave = res.data.save;
      }
      if (res.data.player && typeof res.data.player === "object") {
        state.player = { ...(state.player || {}), ...res.data.player };
      }
      emit("cloud_save_synced", {
        revision: state.cloudSaveRevision,
        save: state.lastCloudSave,
        player: state.player
      });
      return res;
    }

    // Graceful HTTP 409 conflict recovery: adopt authoritative serverSave & revision
    if (!res.ok && res.status === 409 && res.data && res.data.error === "SAVE_REVISION_CONFLICT") {
      let serverSave = res.data.serverSave || null;
      let serverPlayer = res.data.player || null;
      let serverRevision = Number(res.data.serverRevision);

      if (!serverSave && !keepalive) {
        const reloaded = await getCloudSave(idToken);
        if (reloaded && reloaded.ok && reloaded.data) {
          serverSave = reloaded.data.save || null;
          serverPlayer = reloaded.data.player || serverPlayer;
          if (serverSave && Number.isInteger(Number(serverSave.revision))) {
            serverRevision = Number(serverSave.revision);
          }
        }
      }

      if (Number.isInteger(serverRevision) && serverRevision >= 0) {
        state.cloudSaveRevision = serverRevision;
      } else if (serverSave && Number.isInteger(Number(serverSave.revision))) {
        state.cloudSaveRevision = Number(serverSave.revision);
      }
      if (serverSave) {
        state.lastCloudSave = serverSave;
      }
      if (serverPlayer && typeof serverPlayer === "object") {
        state.player = { ...(state.player || {}), ...serverPlayer };
      }

      emit("cloud_save_conflict", {
        serverRevision: state.cloudSaveRevision,
        serverSave: state.lastCloudSave,
        player: state.player
      });
      announceVpsStatus(
        "พบข้อมูลเซฟรุ่นใหม่กว่าจากอุปกรณ์อื่น ระบบโหลดข้อมูลล่าสุดจากเซิร์ฟเวอร์เรียบร้อยแล้วครับ",
        "polite"
      );

      return {
        ...res,
        conflict: true,
        reloaded: Boolean(state.lastCloudSave),
        serverRevision: state.cloudSaveRevision,
        serverSave: state.lastCloudSave,
        player: state.player
      };
    }

    return res;
  }

  function getCloudSaveRevision() {
    return state.cloudSaveRevision;
  }

  async function getLeaderboard(sortBy, limit) {
    const allowed = { level: 1, gold: 1, civic_rep: 1, encyclopedia_score: 1 };
    const key = allowed[String(sortBy || "level")] ? String(sortBy) : "level";
    const lim = Math.floor(clampNumber(limit, 1, 50, 20));
    const res = await publicRestRequest("GET", `/api/leaderboard?sortBy=${encodeURIComponent(key)}&limit=${lim}`, null);
    if (res.ok && res.data && Array.isArray(res.data.entries)) {
      state.leaderboard = res.data.entries.slice();
      emit("leaderboard_updated", { sortBy: key, entries: state.leaderboard.slice() });
    }
    return res;
  }

  async function getMail(limit, idToken) {
    const lim = Math.floor(clampNumber(limit, 1, 50, 30));
    const res = await authedRestRequest("GET", `/api/mail?limit=${lim}`, null, idToken);
    if (res.ok && res.data) {
      state.mailInbox = Array.isArray(res.data.inbox) ? res.data.inbox.slice() : [];
      state.unreadMailCount = Number(res.data.unreadCount || 0);
      emit("mail_inbox_updated", {
        inbox: state.mailInbox.slice(),
        unreadCount: state.unreadMailCount
      });
    }
    return res;
  }

  async function sendMail(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    return authedRestRequest(
      "POST",
      "/api/mail/send",
      {
        toUid: p.toUid ? sanitizeUid(p.toUid) : undefined,
        toName: p.toName ? String(p.toName).trim().slice(0, 64) : undefined,
        subject: String(p.subject || "").trim().slice(0, 100),
        body: String(p.body || "").trim().slice(0, 1000)
      },
      idToken
    );
  }

  async function markMailRead(mailId, idToken) {
    const id = String(mailId || "").trim().slice(0, 80);
    if (!id) return { ok: false, status: 400, error: "INVALID_MAIL_ID", data: null };
    const res = await authedRestRequest("POST", "/api/mail/read", { mailId: id }, idToken);
    if (res.ok) {
      state.mailInbox = state.mailInbox.map((m) => (m && m.id === id ? { ...m, isRead: true } : m));
      state.unreadMailCount = state.mailInbox.filter((m) => m && !m.isRead).length;
      emit("mail_read", { mailId: id, unreadCount: state.unreadMailCount });
    }
    return res;
  }

  async function requestEmailOtp(email) {
    const clean = String(email || "").trim().toLowerCase().slice(0, 120);
    if (!clean || clean.indexOf("@") === -1) {
      return { ok: false, status: 400, error: "INVALID_EMAIL", data: null };
    }
    return publicRestRequest("POST", "/api/otp/request", { email: clean });
  }

  async function verifyEmailOtp(email, code) {
    const clean = String(email || "").trim().toLowerCase().slice(0, 120);
    const digits = String(code || "").replace(/\D+/g, "").slice(0, 6);
    if (!clean || digits.length !== 6) {
      return { ok: false, status: 400, error: "INVALID_OTP", data: null };
    }
    return publicRestRequest("POST", "/api/otp/verify", { email: clean, code: digits });
  }

  async function redeemCode(code, idToken) {
    const clean = String(code || "").trim().toUpperCase().slice(0, 32);
    if (!clean) return { ok: false, status: 400, error: "INVALID_CODE", data: null };
    const res = await authedRestRequest("POST", "/api/redeem", { code: clean }, idToken);
    if (res.ok && res.data && res.data.player) {
      syncAuthoritativePlayerToLocal(res.data.player);
      if (Array.isArray(res.data.inventory) && state.player) {
        state.player.inventory = res.data.inventory.slice();
      }
      emit("redeem_claimed", res.data);
    }
    return res;
  }

  async function getAdminOverview(idToken) {
    return authedRestRequest("GET", "/api/admin/overview", null, idToken);
  }

  async function sendAdminBroadcast(message, severity, idToken) {
    const msg = String(message || "").trim().slice(0, 320);
    if (!msg) return { ok: false, status: 400, error: "EMPTY_MESSAGE", data: null };
    const sev = ["info", "event", "warning"].includes(String(severity || "")) ? String(severity) : "info";
    return authedRestRequest("POST", "/api/admin/broadcast", { message: msg, severity: sev }, idToken);
  }

  async function createAdminRedeemCode(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    return authedRestRequest("POST", "/api/admin/redeem/create", p, idToken);
  }

  // v31.3.0 Zero-Friction Super Admin Ops REST Helpers
  async function getAdminSelfCheck(idToken) {
    return authedRestRequest("GET", "/api/admin/self-check", null, idToken);
  }

  async function triggerAdminBackup(idToken) {
    return authedRestRequest("POST", "/api/admin/backup", {}, idToken);
  }

  async function getAdminLogs(limit, idToken) {
    const lim = Math.floor(clampNumber(limit, 1, 50, 50));
    return authedRestRequest("GET", `/api/admin/logs?limit=${lim}`, null, idToken);
  }

  async function getAdminPlayers(query, limit, idToken) {
    const q = String(query || "").trim().slice(0, 64);
    const lim = Math.floor(clampNumber(limit, 1, 100, 50));
    const qs = q ? `?q=${encodeURIComponent(q)}&limit=${lim}` : `?limit=${lim}`;
    return authedRestRequest("GET", `/api/admin/players${qs}`, null, idToken);
  }

  async function runAdminPlayerAction(uid, action, reason, idToken) {
    const cleanUid = sanitizeUid(uid);
    const act = String(action || "").trim().toLowerCase();
    if (!cleanUid || !["kick", "ban", "unban"].includes(act)) {
      return { ok: false, status: 400, error: "INVALID_ACTION", message: "คำสั่งจัดการผู้เล่นไม่ถูกต้อง", data: null };
    }
    return authedRestRequest(
      "POST",
      "/api/admin/player/action",
      {
        uid: cleanUid,
        action: act,
        reason: String(reason || "").trim().slice(0, 160)
      },
      idToken
    );
  }

  async function testAdminSmtp(toEmail, idToken) {
    const clean = String(toEmail || "").trim().toLowerCase().slice(0, 120);
    return authedRestRequest("POST", "/api/admin/smtp/test", clean ? { toEmail: clean } : {}, idToken);
  }

  // v33.0.0 Forgot Password via 6-Digit Email OTP & Living World REST APIs
  async function requestPasswordResetOtp(email) {
    const clean = String(email || "").trim().toLowerCase().slice(0, 120);
    if (!clean || clean.indexOf("@") === -1) {
      return { ok: false, status: 400, error: "INVALID_EMAIL", message: "กรุณากรอกอีเมลให้ถูกต้อง", data: null };
    }
    return publicRestRequest("POST", "/api/auth/reset-password-otp/request", { email: clean });
  }

  async function confirmPasswordResetOtp(email, code, newPassword) {
    const clean = String(email || "").trim().toLowerCase().slice(0, 120);
    const digits = String(code || "").replace(/\D+/g, "").slice(0, 6);
    const pwd = String(newPassword || "");
    if (!clean || clean.indexOf("@") === -1) {
      return { ok: false, status: 400, error: "INVALID_EMAIL", message: "กรุณากรอกอีเมลให้ถูกต้อง", data: null };
    }
    if (digits.length !== 6) {
      return { ok: false, status: 400, error: "INVALID_OTP", message: "กรุณากรอกรหัส OTP ตัวเลข 6 หลัก", data: null };
    }
    if (pwd.length < 6) {
      return { ok: false, status: 400, error: "WEAK_PASSWORD", message: "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร", data: null };
    }
    return publicRestRequest("POST", "/api/auth/reset-password-otp/confirm", {
      email: clean,
      code: digits,
      newPassword: pwd
    });
  }

  async function getWorldState() {
    const res = await publicRestRequest("GET", "/api/world/state", null);
    if (res.ok && res.data) {
      if (res.data.boss) state.boss = { ...res.data.boss };
      if (res.data.activeWorldEvent !== undefined) state.activeWorldEvent = res.data.activeWorldEvent || null;
      if (Array.isArray(res.data.openRaids)) state.openRaids = res.data.openRaids.slice();
      emit("world_state_updated", res.data);
    }
    return res;
  }

  async function getFriendsRest(idToken) {
    const res = await authedRestRequest("GET", "/api/friends", null, idToken);
    if (res.ok && res.data && Array.isArray(res.data.friends)) {
      state.friends = res.data.friends.slice();
      emit("friends_list_result", { friends: state.friends.slice() });
    }
    return res;
  }

  async function addFriendRest(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    return authedRestRequest(
      "POST",
      "/api/friends/add",
      {
        friendUid: p.friendUid ? sanitizeUid(p.friendUid) : undefined,
        friendName: p.friendName ? String(p.friendName).trim().slice(0, 64) : undefined
      },
      idToken
    );
  }

  async function removeFriendRest(friendUid, idToken) {
    const uid = sanitizeUid(friendUid);
    if (!uid) return { ok: false, status: 400, error: "INVALID_TARGET", data: null };
    return authedRestRequest("POST", "/api/friends/remove", { friendUid: uid }, idToken);
  }

  async function triggerAdminWorldEvent(eventKey, idToken) {
    return authedRestRequest("POST", "/api/admin/world-event/trigger", {
      eventKey: eventKey ? String(eventKey).trim().slice(0, 48) : undefined
    }, idToken);
  }

  // v34.0.0 Educational Academy REST APIs (Daily Challenge, Live Teacher Classroom, Blind-Sighted Co-op Chronicle)
  async function optionalAuthedRestRequest(method, path, body, idToken) {
    const token = idToken ? String(idToken) : (await resolveIdToken(false));
    if (token) {
      return authedRestRequest(method, path, body, token);
    }
    return publicRestRequest(method, path, body);
  }

  async function getDailyChallenge(idToken) {
    return authedRestRequest("GET", "/api/daily-challenge", null, idToken);
  }

  async function submitDailyChallenge(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    const rawAnswers = Array.isArray(p.answers) ? p.answers : [];
    const answers = [];
    for (let i = 0; i < rawAnswers.length && answers.length < 20; i += 1) {
      const item = rawAnswers[i];
      if (!item || typeof item !== "object") continue;
      const questionId = String(item.questionId || item.id || "").trim().slice(0, 48);
      if (!questionId) continue;
      const rawChoice = item.choiceIndex;
      const choiceIndex =
        rawChoice === null || rawChoice === undefined || rawChoice === ""
          ? -1
          : Math.floor(Number(rawChoice));
      answers.push({
        questionId,
        choiceIndex: Number.isFinite(choiceIndex) && choiceIndex >= 0 && choiceIndex <= 10 ? choiceIndex : -1
      });
    }
    return authedRestRequest("POST", "/api/daily-challenge/submit", {
      dateKey: p.dateKey ? String(p.dateKey).trim().slice(0, 16) : undefined,
      answers
    }, idToken);
  }

  async function createClassroom(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    return authedRestRequest("POST", "/api/classroom/create", {
      arenaId: String(p.arenaId || "onet").trim().slice(0, 40),
      questionCount: Math.max(1, Math.min(30, Math.floor(Number(p.questionCount || 5)))),
      questionIds: Array.isArray(p.questionIds) ? p.questionIds.slice(0, 30) : [],
      hostName: p.hostName ? String(p.hostName).trim().slice(0, 48) : undefined
    }, idToken);
  }

  async function joinClassroom(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    const code = String(p.code || "").replace(/\D+/g, "").slice(0, 6);
    if (code.length !== 6) {
      return { ok: false, status: 400, error: "INVALID_ROOM_CODE", message: "กรุณากรอกรหัสห้องเรียนตัวเลข 6 หลัก", data: null };
    }
    return optionalAuthedRestRequest("POST", "/api/classroom/join", {
      code,
      nickname: String(p.nickname || "นักเรียน").trim().slice(0, 48)
    }, idToken);
  }

  async function getClassroomState(code) {
    const clean = String(code || "").replace(/\D+/g, "").slice(0, 6);
    if (clean.length !== 6) {
      return { ok: false, status: 400, error: "INVALID_ROOM_CODE", message: "กรุณากรอกรหัสห้องเรียนตัวเลข 6 หลัก", data: null };
    }
    return publicRestRequest("GET", `/api/classroom/state?code=${encodeURIComponent(clean)}`, null);
  }

  async function submitClassroomAnswer(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    const roomCode = String(p.roomCode || p.code || "").replace(/\D+/g, "").slice(0, 6);
    if (roomCode.length !== 6) {
      return { ok: false, status: 400, error: "INVALID_ROOM_CODE", message: "รหัสห้องเรียนไม่ถูกต้อง", data: null };
    }
    const questionId = String(p.questionId || p.id || "").trim().slice(0, 48);
    if (!questionId) {
      return { ok: false, status: 400, error: "QUESTION_NOT_FOUND", message: "ไม่พบรหัสข้อสอบที่ต้องการส่งคำตอบ", data: null };
    }
    const rawChoice = p.choiceIndex;
    const choiceIndex = Number(rawChoice);
    if (
      rawChoice === null ||
      rawChoice === undefined ||
      rawChoice === "" ||
      !Number.isInteger(choiceIndex) ||
      choiceIndex < 0 ||
      choiceIndex > 10
    ) {
      return { ok: false, status: 400, error: "INVALID_CHOICE_INDEX", message: "ตัวเลือกคำตอบไม่ถูกต้อง", data: null };
    }
    return optionalAuthedRestRequest("POST", "/api/classroom/answer", {
      roomCode,
      code: roomCode,
      nickname: p.nickname ? String(p.nickname).trim().slice(0, 48) : undefined,
      questionId,
      choiceIndex
    }, idToken);
  }

  async function exportClassroomCsv(code, idToken) {
    const cfg = getConfig();
    if (!cfg.enabled) return { ok: false, status: 0, error: "VPS_DISABLED", csv: "" };
    const clean = String(code || "").replace(/\D+/g, "").slice(0, 6);
    if (clean.length !== 6) return { ok: false, status: 400, error: "INVALID_ROOM_CODE", csv: "" };
    const token = idToken ? String(idToken) : (await resolveIdToken(false));
    if (!token) return { ok: false, status: 401, error: "NO_ID_TOKEN", csv: "" };
    try {
      const fetchFn = typeof global.fetch === "function" ? global.fetch.bind(global) : null;
      if (!fetchFn) return { ok: false, status: 0, error: "FETCH_UNAVAILABLE", csv: "" };
      const res = await fetchFn(`${cfg.apiBase}/api/classroom/export?code=${encodeURIComponent(clean)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}`, Accept: "text/csv" }
      });
      const csv = await res.text().catch(() => "");
      return { ok: Boolean(res.ok), status: Number(res.status || 0), csv };
    } catch (err) {
      return { ok: false, status: 0, error: err && err.message ? String(err.message) : "NETWORK_ERROR", csv: "" };
    }
  }

  async function createCoopParty(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    return authedRestRequest("POST", "/api/coop-chronicle/create", {
      missionId: String(p.missionId || "coop_sukhothai").trim().slice(0, 48),
      role: p.role === "archivist" ? "archivist" : "scout",
      displayName: p.displayName ? String(p.displayName).trim().slice(0, 48) : undefined
    }, idToken);
  }

  async function joinCoopParty(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    const code = String(p.code || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    if (code.length < 4) {
      return { ok: false, status: 400, error: "INVALID_PARTY_CODE", message: "กรุณากรอกรหัสห้องคู่หูให้ถูกต้อง", data: null };
    }
    return authedRestRequest("POST", "/api/coop-chronicle/join", {
      code,
      displayName: p.displayName ? String(p.displayName).trim().slice(0, 48) : undefined
    }, idToken);
  }

  async function getCoopState(code, idToken) {
    const clean = String(code || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    if (clean.length < 4) {
      return { ok: false, status: 400, error: "INVALID_PARTY_CODE", message: "รหัสห้องคู่หูไม่ถูกต้อง", data: null };
    }
    return authedRestRequest("GET", `/api/coop-chronicle/state?code=${encodeURIComponent(clean)}`, null, idToken);
  }

  async function sendCoopAction(payload, idToken) {
    const p = payload && typeof payload === "object" ? payload : {};
    const code = String(p.code || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    if (code.length < 4) {
      return { ok: false, status: 400, error: "INVALID_PARTY_CODE", message: "รหัสห้องคู่หูไม่ถูกต้อง", data: null };
    }
    const role = p.role === "archivist" ? "archivist" : (p.role === "scout" ? "scout" : undefined);
    const body = {
      code,
      stageIndex: Math.max(0, Math.min(10, Math.floor(Number(p.stageIndex || 0))))
    };
    if (role) body.role = role;
    const rawDir = p.direction !== undefined ? p.direction : (p.action && p.action.direction);
    if (rawDir !== undefined && rawDir !== null && rawDir !== "") {
      body.direction = String(rawDir).trim().toLowerCase().slice(0, 16);
    }
    const rawChoice = p.choiceIndex !== undefined ? p.choiceIndex : (p.action && p.action.choiceIndex);
    if (rawChoice !== undefined && rawChoice !== null && rawChoice !== "") {
      const parsedChoice = Number(rawChoice);
      if (Number.isInteger(parsedChoice)) {
        body.choiceIndex = parsedChoice;
      }
    }
    return authedRestRequest("POST", "/api/coop-chronicle/action", body, idToken);
  }

  // End v34.0.0 Educational Academy REST APIs

  function handleServerMessage(msg) {
    if (!msg || typeof msg !== "object" || !msg.type) return;
    const type = String(msg.type);

    switch (type) {
      case "pong":
        return;

      case "auth_ok": {
        const wasReconnecting = hadConnectedOnce || state.reconnectAttempts > 0;
        hadConnectedOnce = true;
        state.wsAuthed = true;
        state.status = "connected";
        state.fallbackMode = false;
        state.fallbackConfirmed = false;
        state.reconnectAttempts = 0;
        state.lastError = null;
        if (msg.player) syncAuthoritativePlayerToLocal(msg.player);
        if (Array.isArray(msg.roomPlayers)) setRoomPlayersList(msg.roomPlayers);
        if (msg.boss) {
          state.boss = { ...msg.boss };
          state.bossTelegraph = msg.boss.activeTelegraph ? { ...msg.boss.activeTelegraph } : null;
        }
        if (msg.party !== undefined) state.party = msg.party || null;
        if (msg.guild !== undefined) state.guild = msg.guild || null;
        if (Array.isArray(msg.roomEntities)) state.roomEntities = msg.roomEntities.map((e) => ({ ...e }));
        if (msg.activeWorldEvent !== undefined) state.activeWorldEvent = msg.activeWorldEvent || null;
        if (msg.guildQuest !== undefined) state.guildQuest = msg.guildQuest || null;
        if (Array.isArray(msg.friends)) state.friends = msg.friends.slice();
        if (Number.isFinite(Number(msg.unreadMailCount))) {
          state.unreadMailCount = Math.max(0, Number(msg.unreadMailCount));
        }
        if (msg.moderation && typeof msg.moderation === "object") {
          state.moderation = {
            blocked: Array.isArray(msg.moderation.blocked) ? msg.moderation.blocked.slice() : [],
            muted: Array.isArray(msg.moderation.muted) ? msg.moderation.muted.slice() : []
          };
        }
        startPingLoop();
        emit("auth_ok", msg);
        emit("status", { status: "connected", fallbackMode: false, fallbackConfirmed: false });
        announceVpsStatus(
          wasReconnecting
            ? "กลับมาออนไลน์แล้ว"
            : "เชื่อมต่อเซิร์ฟเวอร์สำเร็จ",
          "polite"
        );

        // Sync desired zone if player moved before socket finished auth
        if (state.desiredZone) {
          const z = state.desiredZone;
          send({
            type: "change_zone",
            eraId: z.eraId,
            cityId: z.cityId,
            roomId: z.roomId,
            x: z.x,
            y: z.y
          });
        }
        // Load open market listings and guild list immediately so UI is always fresh
        send({ type: "market_browse", limit: 40 });
        send({ type: "guild_list", limit: 30 });
        return;
      }

      case "self_moved": {
        if (state.player) {
          state.player.x = Number(msg.x || 0);
          state.player.y = Number(msg.y || 0);
          if (state.player.uid && roomPlayersMap.has(state.player.uid)) {
            const selfEntry = roomPlayersMap.get(state.player.uid);
            selfEntry.x = state.player.x;
            selfEntry.y = state.player.y;
          }
        }
        emit("self_moved", msg);
        return;
      }

      case "player_moved": {
        const uid = sanitizeUid(msg.uid);
        if (uid) {
          const existing = roomPlayersMap.get(uid) || knownPlayersMap.get(uid);
          if (existing) {
            existing.x = Number(msg.x || 0);
            existing.y = Number(msg.y || 0);
            roomPlayersMap.set(uid, existing);
            knownPlayersMap.set(uid, { ...existing, lastSeen: Date.now() });
          }
        }
        emit("player_moved", msg);
        return;
      }

      case "zone_changed": {
        if (msg.player) syncAuthoritativePlayerToLocal(msg.player);
        if (Array.isArray(msg.roomPlayers)) setRoomPlayersList(msg.roomPlayers);
        if (Array.isArray(msg.roomEntities)) state.roomEntities = msg.roomEntities.map((e) => ({ ...e }));
        if (msg.activeWorldEvent !== undefined) state.activeWorldEvent = msg.activeWorldEvent || null;
        emit("zone_changed", msg);
        return;
      }

      case "player_joined": {
        const p = clonePlayer(msg.player);
        if (p && p.uid) {
          roomPlayersMap.set(p.uid, p);
          knownPlayersMap.set(p.uid, { ...p, lastSeen: Date.now() });
        }
        emit("player_joined", { player: p });
        return;
      }

      case "player_joined_zone": {
        const p = clonePlayer(msg.player);
        if (p && p.uid) {
          roomPlayersMap.set(p.uid, p);
          knownPlayersMap.set(p.uid, { ...p, lastSeen: Date.now() });
        }
        emit("player_joined_zone", {
          player: p,
          eraId: String(msg.eraId || (p && p.eraId) || ""),
          cityId: String(msg.cityId || (p && p.cityId) || ""),
          roomId: String(msg.roomId || (p && p.roomId) || ""),
          ts: Number(msg.ts || Date.now())
        });
        return;
      }

      case "player_left": {
        const uid = sanitizeUid(msg.uid);
        const departed = uid ? (roomPlayersMap.get(uid) || knownPlayersMap.get(uid) || null) : null;
        if (uid) roomPlayersMap.delete(uid);
        emit("player_left", { uid, player: departed ? { ...departed } : null });
        return;
      }

      case "player_left_zone": {
        const uid = sanitizeUid(msg.uid);
        const departed = uid ? (roomPlayersMap.get(uid) || knownPlayersMap.get(uid) || null) : null;
        if (uid) roomPlayersMap.delete(uid);
        emit("player_left_zone", {
          uid,
          displayName: String(msg.displayName || (departed && departed.displayName) || "นักเดินทาง"),
          eraId: String(msg.eraId || (departed && departed.eraId) || ""),
          cityId: String(msg.cityId || (departed && departed.cityId) || ""),
          roomId: String(msg.roomId || (departed && departed.roomId) || ""),
          player: departed ? { ...departed } : null,
          ts: Number(msg.ts || Date.now())
        });
        return;
      }

      case "privacy_updated": {
        if (state.player) {
          state.player.locationHidden = Boolean(msg.locationHidden);
        }
        emit("privacy_updated", { locationHidden: Boolean(msg.locationHidden) });
        return;
      }

      case "chat_message": {
        const item = {
          channel: String(msg.channel || "world"),
          fromUid: sanitizeUid(msg.fromUid),
          displayName: String(msg.displayName || "นักเดินทาง"),
          message: String(msg.message || ""),
          targetUid: msg.targetUid ? sanitizeUid(msg.targetUid) : null,
          ts: Number(msg.ts || Date.now()),
          source: "vps"
        };
        state.chatHistory.push(item);
        if (state.chatHistory.length > MAX_CHAT_HISTORY) {
          state.chatHistory.splice(0, state.chatHistory.length - MAX_CHAT_HISTORY);
        }
        emit("chat_message", item);
        return;
      }

      case "moderation_updated": {
        state.moderation = {
          blocked: Array.isArray(msg.blocked) ? msg.blocked.slice() : [],
          muted: Array.isArray(msg.muted) ? msg.muted.slice() : []
        };
        emit("moderation_updated", { ...state.moderation });
        return;
      }

      case "economy_update": {
        if (state.player) {
          if (Number.isFinite(Number(msg.gold))) state.player.gold = Number(msg.gold);
          if (Number.isFinite(Number(msg.level))) state.player.level = Number(msg.level);
          if (Number.isFinite(Number(msg.exp))) state.player.exp = Number(msg.exp);
        }
        if (global && global.playerData && typeof global.playerData === "object") {
          if (Number.isFinite(Number(msg.gold))) global.playerData.gold = Number(msg.gold);
          if (Number.isFinite(Number(msg.level))) global.playerData.level = Number(msg.level);
          if (Number.isFinite(Number(msg.exp))) global.playerData.exp = Number(msg.exp);
        }
        emit("economy_update", msg);
        return;
      }

      case "market_listings": {
        state.marketListings = Array.isArray(msg.listings) ? msg.listings.slice() : [];
        emit("market_listings", { listings: state.marketListings.slice() });
        return;
      }

      case "market_listed": {
        if (msg.listing && msg.listing.id) {
          const filtered = state.marketListings.filter((x) => x && x.id !== msg.listing.id);
          filtered.unshift(msg.listing);
          state.marketListings = filtered;
        }
        if (Array.isArray(msg.inventory) && state.player) {
          state.player.inventory = msg.inventory.slice();
        }
        emit("market_listed", msg);
        return;
      }

      case "market_cancelled": {
        const cancelId = msg.listing && msg.listing.id ? msg.listing.id : msg.listingId;
        if (cancelId) {
          state.marketListings = state.marketListings.filter((x) => x && x.id !== cancelId);
        }
        if (Array.isArray(msg.inventory) && state.player) {
          state.player.inventory = msg.inventory.slice();
        }
        emit("market_cancelled", msg);
        return;
      }

      case "market_purchased": {
        const boughtId = msg.receipt && msg.receipt.listingId ? msg.receipt.listingId : msg.listingId;
        if (boughtId) {
          state.marketListings = state.marketListings.filter((x) => x && x.id !== boughtId);
        }
        if (state.player) {
          if (Number.isFinite(Number(msg.gold))) state.player.gold = Number(msg.gold);
          if (Array.isArray(msg.inventory)) state.player.inventory = msg.inventory.slice();
        }
        if (global && global.playerData && Number.isFinite(Number(msg.gold))) {
          global.playerData.gold = Number(msg.gold);
        }
        emit("market_purchased", msg);
        return;
      }

      case "party_update": {
        state.party = msg.party || null;
        emit("party_update", msg);
        return;
      }

      case "party_left": {
        state.party = null;
        emit("party_left", msg);
        return;
      }

      case "boss_damaged": {
        if (!state.boss) {
          state.boss = {
            id: msg.bossId || "world_boss",
            name: msg.bossName || "ขุนศึกเงาแห่งประวัติศาสตร์",
            hp: Number(msg.hp || 0),
            maxHp: Number(msg.maxHp || 1000)
          };
        } else {
          state.boss.id = msg.bossId || state.boss.id;
          state.boss.hp = Number(msg.hp || 0);
          if (Number.isFinite(Number(msg.maxHp))) state.boss.maxHp = Number(msg.maxHp);
        }
        emit("boss_damaged", msg);
        return;
      }

      case "boss_respawned": {
        if (msg.boss) {
          state.boss = { ...msg.boss };
        }
        emit("boss_respawned", msg);
        return;
      }

      case "pvp_challenged": {
        state.pendingDuel = {
          duelId: String(msg.duelId || ""),
          challengerUid: sanitizeUid(msg.challengerUid),
          challengerName: String(msg.challengerName || "นักรบปริศนา"),
          opponentUid: state.player ? state.player.uid : "",
          direction: "incoming"
        };
        emit("pvp_challenged", { ...state.pendingDuel });
        return;
      }

      case "pvp_challenge_sent": {
        state.pendingDuel = {
          duelId: String(msg.duelId || ""),
          challengerUid: state.player ? state.player.uid : "",
          challengerName: state.player ? state.player.displayName : "คุณ",
          opponentUid: sanitizeUid(msg.opponentUid),
          direction: "outgoing"
        };
        emit("pvp_challenge_sent", { ...state.pendingDuel });
        return;
      }

      case "pvp_started": {
        state.pendingDuel = null;
        state.activeDuel = {
          duelId: String(msg.duelId || ""),
          challengerUid: sanitizeUid(msg.challengerUid),
          opponentUid: sanitizeUid(msg.opponentUid),
          turnUid: sanitizeUid(msg.turnUid),
          hp: msg.hp && typeof msg.hp === "object" ? { ...msg.hp } : {},
          status: "active"
        };
        emit("pvp_started", { ...state.activeDuel });
        return;
      }

      case "pvp_strike_result": {
        if (state.activeDuel && (!msg.duelId || state.activeDuel.duelId === msg.duelId)) {
          state.activeDuel.hp = msg.hp && typeof msg.hp === "object" ? { ...msg.hp } : state.activeDuel.hp;
          state.activeDuel.turnUid = sanitizeUid(msg.nextTurnUid || state.activeDuel.turnUid);
        }
        emit("pvp_strike_result", msg);
        return;
      }

      case "pvp_ended": {
        state.activeDuel = null;
        state.pendingDuel = null;
        emit("pvp_ended", msg);
        return;
      }

      case "guild_updated": {
        state.guild = msg.guild || null;
        emit("guild_updated", msg);
        return;
      }

      case "guild_left": {
        state.guild = null;
        emit("guild_left", msg);
        return;
      }

      case "guild_chat_message": {
        const item = {
          channel: "guild",
          guildId: String(msg.guildId || ""),
          guildName: String(msg.guildName || ""),
          fromUid: sanitizeUid(msg.fromUid),
          displayName: String(msg.displayName || "สมาชิกกิลด์"),
          message: String(msg.message || ""),
          ts: Number(msg.ts || Date.now()),
          source: "vps"
        };
        state.chatHistory.push(item);
        if (state.chatHistory.length > MAX_CHAT_HISTORY) {
          state.chatHistory.splice(0, state.chatHistory.length - MAX_CHAT_HISTORY);
        }
        emit("guild_chat_message", item);
        return;
      }

      case "guild_list_result": {
        state.guildsList = Array.isArray(msg.guilds) ? msg.guilds.slice() : [];
        emit("guild_list_result", { guilds: state.guildsList.slice() });
        return;
      }

      case "mail_received": {
        if (msg.mail && typeof msg.mail === "object") {
          state.mailInbox = [msg.mail].concat(state.mailInbox.filter((m) => m && m.id !== msg.mail.id));
        }
        state.unreadMailCount = Number.isFinite(Number(msg.unreadCount))
          ? Math.max(0, Number(msg.unreadCount))
          : (state.unreadMailCount + 1);
        emit("mail_received", {
          mail: msg.mail || null,
          unreadCount: state.unreadMailCount
        });
        return;
      }

      case "admin_broadcast": {
        state.lastAdminBroadcast = {
          message: String(msg.message || ""),
          severity: String(msg.severity || "info"),
          fromAdmin: Boolean(msg.fromAdmin !== false),
          ts: Number(msg.ts || Date.now())
        };
        emit("admin_broadcast", { ...state.lastAdminBroadcast });
        return;
      }

      case "kicked": {
        shouldStayConnected = false;
        clearTimers();
        const kickMsg = String(msg.message || "คุณถูกผู้ดูแลระบบเชิญออกจากเซิร์ฟเวอร์");
        state.lastError = {
          code: "KICKED_BY_ADMIN",
          message: kickMsg,
          ts: Date.now()
        };
        emit("kicked", state.lastError);
        announceVpsStatus(kickMsg, "assertive");
        return;
      }

      case "error": {
        const errCode = String(msg.code || "SERVER_ERROR");
        const errMsg = String(msg.message || "เซิร์ฟเวอร์ไม่สามารถดำเนินการได้");
        if (errCode === "ACCOUNT_BANNED" || errCode === "KICKED_BY_ADMIN") {
          shouldStayConnected = false;
          clearTimers();
        }
        state.lastError = {
          code: errCode,
          message: errMsg,
          ts: Date.now()
        };
        emit("error", state.lastError);
        announceVpsStatus(errMsg, "assertive");
        return;
      }

      // v33.0.0 Living Real-Time World Entities, Boss AI, Co-op Raids, Escrow Trade, Friends, Guild Quests & World Events
      case "entity_moved": {
        const eid = String(msg.entityId || "");
        if (eid) {
          const idx = state.roomEntities.findIndex((e) => e && e.id === eid);
          if (idx >= 0) {
            state.roomEntities[idx] = {
              ...state.roomEntities[idx],
              x: Number(msg.x || 0),
              y: Number(msg.y || 0),
              hp: Number.isFinite(Number(msg.hp)) ? Number(msg.hp) : state.roomEntities[idx].hp,
              maxHp: Number.isFinite(Number(msg.maxHp)) ? Number(msg.maxHp) : state.roomEntities[idx].maxHp
            };
          } else {
            state.roomEntities.push({
              id: eid,
              name: String(msg.name || "ศัตรูในพื้นที่"),
              x: Number(msg.x || 0),
              y: Number(msg.y || 0),
              hp: Number(msg.hp || 100),
              maxHp: Number(msg.maxHp || 100),
              alive: true
            });
          }
        }
        emit("entity_moved", msg);
        return;
      }

      case "entity_damaged": {
        const eid = String(msg.entityId || "");
        if (eid) {
          const idx = state.roomEntities.findIndex((e) => e && e.id === eid);
          if (idx >= 0) {
            state.roomEntities[idx] = {
              ...state.roomEntities[idx],
              hp: Number(msg.hp || 0),
              maxHp: Number.isFinite(Number(msg.maxHp)) ? Number(msg.maxHp) : state.roomEntities[idx].maxHp,
              alive: Number(msg.hp || 0) > 0
            };
          }
        }
        emit("entity_damaged", msg);
        return;
      }

      case "entity_defeated": {
        const eid = String(msg.entityId || "");
        if (eid) {
          state.roomEntities = state.roomEntities.filter((e) => e && e.id !== eid);
        }
        emit("entity_defeated", msg);
        return;
      }

      case "entity_respawned": {
        if (msg.entity && msg.entity.id) {
          const filtered = state.roomEntities.filter((e) => e && e.id !== msg.entity.id);
          filtered.push({ ...msg.entity });
          state.roomEntities = filtered;
        }
        emit("entity_respawned", msg);
        return;
      }

      case "boss_telegraph": {
        state.bossTelegraph = {
          id: String(msg.telegraphId || ""),
          bossId: String(msg.bossId || ""),
          bossName: String(msg.bossName || (state.boss && state.boss.name) || "บอสโลก"),
          attackName: String(msg.attackName || "ท่าโจมตีหนัก"),
          direction: String(msg.direction || "center"),
          pan: Number(msg.pan || 0),
          resolveAt: Number(msg.resolveAt || (Date.now() + 3000)),
          dodgeWindowMs: Number(msg.dodgeWindowMs || 3000),
          dodged: false
        };
        emit("boss_telegraph", { ...state.bossTelegraph });
        return;
      }

      case "boss_dodge_ok": {
        if (state.bossTelegraph) state.bossTelegraph.dodged = true;
        emit("boss_dodge_ok", msg);
        return;
      }

      case "boss_attack_resolved": {
        state.bossTelegraph = null;
        emit("boss_attack_resolved", msg);
        return;
      }

      case "raid_update": {
        state.activeRaid = msg.raid ? { ...msg.raid } : null;
        emit("raid_update", msg);
        return;
      }

      case "raid_action_result":
      case "raid_wave_cleared":
      case "raid_enemy_attack": {
        if (msg.raid) state.activeRaid = { ...msg.raid };
        emit(type, msg);
        return;
      }

      case "raid_victory": {
        if (msg.raid) state.activeRaid = { ...msg.raid };
        emit("raid_victory", msg);
        state.activeRaid = null;
        return;
      }

      case "raid_left": {
        state.activeRaid = null;
        emit("raid_left", msg);
        return;
      }

      case "raid_list_result": {
        state.openRaids = Array.isArray(msg.raids) ? msg.raids.slice() : [];
        emit("raid_list_result", { raids: state.openRaids.slice() });
        return;
      }

      case "trade_updated": {
        state.activeTrade = msg.trade ? { ...msg.trade } : null;
        emit("trade_updated", msg);
        return;
      }

      case "trade_completed": {
        state.activeTrade = null;
        if (state.player && Number.isFinite(Number(msg.gold))) {
          state.player.gold = Number(msg.gold);
        }
        if (state.player && Array.isArray(msg.inventory)) {
          state.player.inventory = msg.inventory.slice();
        }
        if (global && global.playerData && Number.isFinite(Number(msg.gold))) {
          global.playerData.gold = Number(msg.gold);
        }
        emit("trade_completed", msg);
        return;
      }

      case "trade_cancelled": {
        state.activeTrade = null;
        emit("trade_cancelled", msg);
        return;
      }

      case "friends_list_result": {
        state.friends = Array.isArray(msg.friends) ? msg.friends.slice() : [];
        emit("friends_list_result", { friends: state.friends.slice(), reason: msg.reason || "list" });
        return;
      }

      case "friend_online": {
        const fUid = sanitizeUid(msg.uid);
        if (fUid && Array.isArray(state.friends)) {
          state.friends = state.friends.map((f) => (f && f.friendUid === fUid
            ? { ...f, online: true, eraId: msg.eraId || f.eraId, cityId: msg.cityId || f.cityId, roomId: msg.roomId || f.roomId }
            : f));
        }
        emit("friend_online", msg);
        return;
      }

      case "guild_quest_update":
      case "guild_quest_completed": {
        if (msg.quest) state.guildQuest = { ...msg.quest };
        emit(type, msg);
        return;
      }

      case "world_event_started": {
        state.activeWorldEvent = msg.event ? { ...msg.event } : null;
        emit("world_event_started", msg);
        return;
      }

      case "world_event_joined": {
        if (msg.event) state.activeWorldEvent = { ...msg.event };
        emit("world_event_joined", msg);
        return;
      }

      case "classroom_update": {
        emit("classroom_update", msg);
        return;
      }

      case "coop_chronicle_update": {
        emit("coop_chronicle_update", msg);
        return;
      }

      default:
        emit(type, msg);
    }
  }

  async function connect(options) {
    const opts = options || {};
    const cfg = getConfig();
    bindBrowserOnlineEvent();

    if (!cfg.enabled) {
      state.status = "disabled";
      state.fallbackMode = true;
      state.fallbackConfirmed = true;
      emit("status", { status: "disabled", fallbackMode: true, fallbackConfirmed: true });
      return { ok: false, reason: "VPS_DISABLED", fallbackMode: true };
    }

    if (isConnected() && !opts.forceReconnect) {
      return { ok: true, alreadyConnected: true, state: getState() };
    }

    if (connectPromise && !opts.forceReconnect) {
      return connectPromise;
    }

    shouldStayConnected = true;
    state.status = state.reconnectAttempts > 0 ? (state.fallbackConfirmed ? "fallback" : "reconnecting") : "connecting";
    emit("status", { status: state.status, fallbackMode: state.fallbackMode, fallbackConfirmed: state.fallbackConfirmed });

    connectPromise = (async () => {
      try {
        // Run health check and Firebase ID token resolution in parallel to cut mobile handshake latency in half
        const [health, resolvedToken] = await Promise.all([
          fetchHealth(),
          opts.idToken ? Promise.resolve(opts.idToken) : resolveIdToken(false)
        ]);
        if (!health.ok) {
          scheduleReconnect();
          return { ok: false, reason: "HEALTH_FAILED", fallbackMode: true };
        }

        let idToken = resolvedToken;
        if (!idToken) {
          // User not signed in with Firebase yet; keep calm idle state and retry calmly if auth providers are warming up
          state.status = "idle";
          state.fallbackMode = false;
          state.fallbackConfirmed = false;
          emit("status", { status: "idle", fallbackMode: false, fallbackConfirmed: false, reason: "NO_ID_TOKEN" });
          bindAuthStateReconnect();
          const hasAuthProvider = Boolean(
            global && (global.firebase || global.ThaiHistoryOnlineAccount || global.ThaiHistoryFirebaseAuth)
          );
          if (shouldStayConnected && hasAuthProvider && authWaitAttempts < 3 && !authRetryTimer) {
            authWaitAttempts += 1;
            authRetryTimer = setTimeout(() => {
              authRetryTimer = null;
              if (shouldStayConnected && !isConnected()) {
                connect({ forceReconnect: true }).catch(() => {});
              }
            }, 1200);
          }
          return { ok: false, reason: "NO_ID_TOKEN", fallbackMode: false };
        }
        authWaitAttempts = 0;

        let sessionRes = await createSession(idToken);
        // If iPhone woke up with a stale/expired token (HTTP 401), force-refresh once immediately before backing off
        if (!sessionRes.ok && sessionRes.status === 401 && !opts.idToken) {
          const freshToken = await resolveIdToken(true);
          if (freshToken && freshToken !== idToken) {
            idToken = freshToken;
            sessionRes = await createSession(idToken);
          }
        }
        if (!sessionRes.ok) {
          const isBanned = sessionRes.status === 403 && sessionRes.error === "ACCOUNT_BANNED";
          const sessionMsg = (sessionRes.data && sessionRes.data.message)
            ? String(sessionRes.data.message)
            : "ไม่สามารถเปิดเซสชันได้ในขณะนี้";
          if (isBanned) {
            shouldStayConnected = false;
            state.status = "disconnected";
            state.fallbackMode = false;
            state.fallbackConfirmed = false;
            emit("status", { status: "disconnected", fallbackMode: false, error: sessionRes.error, message: sessionMsg });
            announceVpsStatus(sessionMsg, "assertive");
          } else {
            scheduleReconnect();
          }
          return { ok: false, reason: sessionRes.error || "SESSION_FAILED", fallbackMode: !isBanned };
        }

        const WsCtor = typeof global.WebSocket === "function" ? global.WebSocket : null;
        if (!WsCtor) {
          state.status = "fallback";
          state.fallbackMode = true;
          state.fallbackConfirmed = true;
          emit("status", { status: "fallback", fallbackMode: true, fallbackConfirmed: true, reason: "WS_UNAVAILABLE" });
          return { ok: false, reason: "WS_UNAVAILABLE", fallbackMode: true };
        }

        // Close any stale socket before opening a new one
        if (ws) {
          try {
            ws.onopen = null;
            ws.onmessage = null;
            ws.onerror = null;
            ws.onclose = null;
            ws.close();
          } catch (_e) {}
          ws = null;
        }
        state.wsAuthed = false;

        return await new Promise((resolve) => {
          let settled = false;
          const finish = (result) => {
            if (settled) return;
            settled = true;
            resolve(result);
          };

          const authTimeout = setTimeout(() => {
            if (!state.wsAuthed) {
              try { if (ws) ws.close(); } catch (_e) {}
              scheduleReconnect();
              finish({ ok: false, reason: "WS_AUTH_TIMEOUT", fallbackMode: true });
            }
          }, 8000);

          let socket;
          try {
            socket = new WsCtor(cfg.wsUrl);
          } catch (err) {
            clearTimeout(authTimeout);
            scheduleReconnect();
            finish({ ok: false, reason: "WS_INIT_ERROR", fallbackMode: true });
            return;
          }

          ws = socket;

          socket.onopen = () => {
            if (ws !== socket) return;
            try {
              // Security: send Firebase ID token ONLY as first encrypted wss:// JSON frame
              socket.send(JSON.stringify({ type: "auth", token: idToken }));
            } catch (_err) {
              clearTimeout(authTimeout);
              scheduleReconnect();
              finish({ ok: false, reason: "WS_AUTH_SEND_FAILED", fallbackMode: true });
            }
          };

          socket.onmessage = (ev) => {
            if (ws !== socket) return;
            lastServerActivityAt = Date.now();
            if (livenessWatchdogTimer) {
              clearTimeout(livenessWatchdogTimer);
              livenessWatchdogTimer = null;
            }
            let parsed = null;
            try {
              parsed = JSON.parse(String(ev && ev.data ? ev.data : ""));
            } catch (_err) {
              return;
            }
            if (!parsed || typeof parsed !== "object") return;
            handleServerMessage(parsed);
            if (parsed.type === "auth_ok") {
              clearTimeout(authTimeout);
              finish({ ok: true, connected: true, state: getState() });
            } else if (parsed.type === "error" && !state.wsAuthed) {
              clearTimeout(authTimeout);
              scheduleReconnect();
              finish({ ok: false, reason: parsed.code || "AUTH_ERROR", fallbackMode: true });
            }
          };

          socket.onerror = () => {
            if (ws !== socket) return;
            if (!state.wsAuthed) {
              clearTimeout(authTimeout);
              scheduleReconnect();
              finish({ ok: false, reason: "WS_ERROR", fallbackMode: true });
            }
          };

          socket.onclose = () => {
            if (ws !== socket) return;
            clearTimeout(authTimeout);
            if (pingTimer) {
              clearInterval(pingTimer);
              pingTimer = null;
            }
            ws = null;
            state.wsAuthed = false;
            if (shouldStayConnected) {
              scheduleReconnect();
            } else {
              state.status = "disconnected";
              state.fallbackConfirmed = false;
              emit("status", { status: "disconnected", fallbackMode: false, fallbackConfirmed: false });
            }
            finish({ ok: false, reason: "WS_CLOSED", fallbackMode: shouldStayConnected });
          };
        });
      } finally {
        connectPromise = null;
      }
    })();

    return connectPromise;
  }

  function disconnect() {
    shouldStayConnected = false;
    clearTimers();
    state.wsAuthed = false;
    state.fallbackMode = false;
    state.fallbackConfirmed = false;
    state.reconnectAttempts = 0;
    state.activeDuel = null;
    state.pendingDuel = null;
    state.party = null;
    state.roomEntities = [];
    state.bossTelegraph = null;
    state.activeRaid = null;
    state.activeTrade = null;
    roomPlayersMap.clear();
    if (ws) {
      const s = ws;
      ws = null;
      try {
        s.onopen = null;
        s.onmessage = null;
        s.onerror = null;
        s.onclose = null;
        s.close();
      } catch (_e) {}
    }
    state.status = "disconnected";
    emit("status", { status: "disconnected", fallbackMode: false, fallbackConfirmed: false });
  }

  function sanitizeOutboundPacket(packet) {
    if (!packet || typeof packet !== "object" || typeof packet.type !== "string") {
      return null;
    }
    const clean = {};
    const keys = Object.keys(packet);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_MUTATION_KEYS.has(k)) continue;
      if (packet[k] !== undefined) clean[k] = packet[k];
    }
    return clean;
  }

  function send(packet) {
    const clean = sanitizeOutboundPacket(packet);
    if (!clean) return false;
    if (!isConnected()) return false;
    try {
      ws.send(JSON.stringify(clean));
      return true;
    } catch (_err) {
      return false;
    }
  }

  // ==========================================================================
  // ALL 20 SERVER-AUTHORITATIVE WEBSOCKET COMMAND HELPERS
  // ==========================================================================

  // 1. move
  function move(payload) {
    const p = payload || {};
    const msg = { type: "move" };
    if (Number.isFinite(Number(p.dx)) || Number.isFinite(Number(p.dy))) {
      msg.dx = clampNumber(p.dx, -40, 40, 0);
      msg.dy = clampNumber(p.dy, -40, 40, 0);
    } else {
      msg.x = Math.round(clampNumber(p.x, 0, 1000, 0));
      msg.y = Math.round(clampNumber(p.y, 0, 1000, 0));
    }
    return send(msg);
  }

  // 2. change_zone
  function changeZone(payload) {
    const p = payload || {};
    const zone = {
      eraId: sanitizeZoneId(p.eraId, "sukhothai"),
      cityId: sanitizeZoneId(p.cityId, "sukhothai_city"),
      roomId: sanitizeZoneId(p.roomId, "town_square"),
      x: Math.round(clampNumber(p.x, 0, 1000, 0)),
      y: Math.round(clampNumber(p.y, 0, 1000, 0))
    };
    state.desiredZone = zone;
    return send({
      type: "change_zone",
      eraId: zone.eraId,
      cityId: zone.cityId,
      roomId: zone.roomId,
      x: zone.x,
      y: zone.y
    });
  }

  // 3. set_privacy
  function setPrivacy(locationHidden) {
    return send({
      type: "set_privacy",
      locationHidden: Boolean(locationHidden)
    });
  }

  // 4. chat
  function sendChat(channel, message, targetUid) {
    const ch = VALID_CHAT_CHANNELS.has(String(channel || "").trim())
      ? String(channel).trim()
      : "world";
    const text = String(message || "").trim().slice(0, 300);
    if (!text) return false;
    const pkt = { type: "chat", channel: ch, message: text };
    if (ch === "whisper") {
      const target = sanitizeUid(targetUid);
      if (!target) return false;
      pkt.targetUid = target;
    }
    return send(pkt);
  }

  // 5. block_user
  function blockUser(targetUid) {
    const uid = sanitizeUid(targetUid);
    if (!uid) return false;
    return send({ type: "block_user", targetUid: uid });
  }

  // 6. unblock_user
  function unblockUser(targetUid) {
    const uid = sanitizeUid(targetUid);
    if (!uid) return false;
    return send({ type: "unblock_user", targetUid: uid });
  }

  // 7. mute_user
  function muteUser(targetUid) {
    const uid = sanitizeUid(targetUid);
    if (!uid) return false;
    return send({ type: "mute_user", targetUid: uid });
  }

  // 8. unmute_user
  function unmuteUser(targetUid) {
    const uid = sanitizeUid(targetUid);
    if (!uid) return false;
    return send({ type: "unmute_user", targetUid: uid });
  }

  // 9. gift_gold
  function giftGold(targetUid, amount, note) {
    const uid = sanitizeUid(targetUid);
    const amt = Math.floor(clampNumber(amount, 1, 100000, 0));
    if (!uid || amt <= 0) return false;
    return send({
      type: "gift_gold",
      targetUid: uid,
      amount: amt,
      note: String(note || "").trim().slice(0, 120)
    });
  }

  // 10. market_browse
  function browseMarket(limit) {
    const lim = Math.floor(clampNumber(limit, 1, 100, 40));
    return send({ type: "market_browse", limit: lim });
  }

  // 11. market_list
  function listMarketItem(itemId, itemName, qty, priceGold) {
    const id = sanitizeZoneId(itemId, "");
    const name = String(itemName || id || "").trim().slice(0, 80);
    const q = Math.floor(clampNumber(qty, 1, 99, 1));
    const price = Math.floor(clampNumber(priceGold, 1, 1000000, 0));
    if (!id || !name || price <= 0) return false;
    return send({
      type: "market_list",
      itemId: id,
      itemName: name,
      qty: q,
      priceGold: price
    });
  }

  // 12. market_cancel
  function cancelMarketListing(listingId) {
    const id = String(listingId || "").trim().slice(0, 80);
    if (!id) return false;
    return send({ type: "market_cancel", listingId: id });
  }

  // 13. market_buy
  function buyMarketListing(listingId) {
    const id = String(listingId || "").trim().slice(0, 80);
    if (!id) return false;
    return send({ type: "market_buy", listingId: id });
  }

  // 14. party_create
  function createParty() {
    return send({ type: "party_create" });
  }

  // 15. party_join
  function joinParty(partyId) {
    const id = String(partyId || "").trim().slice(0, 80);
    if (!id) return false;
    return send({ type: "party_join", partyId: id });
  }

  // 16. party_leave
  function leaveParty() {
    return send({ type: "party_leave" });
  }

  // 17. boss_strike
  function strikeWorldBoss() {
    return send({ type: "boss_strike" });
  }

  // 18. pvp_challenge
  function challengePvp(targetUid) {
    const uid = sanitizeUid(targetUid);
    if (!uid) return false;
    return send({ type: "pvp_challenge", targetUid: uid });
  }

  // 19. pvp_accept
  function acceptPvp(duelId) {
    const id = String(duelId || (state.pendingDuel && state.pendingDuel.duelId) || "").trim().slice(0, 80);
    const pkt = { type: "pvp_accept" };
    if (id) pkt.duelId = id;
    return send(pkt);
  }

  // 20. pvp_strike
  function strikePvp() {
    return send({ type: "pvp_strike" });
  }

  // 21. guild_create
  function createGuild(name, tag, description) {
    const cleanName = String(name || "").trim().slice(0, 48);
    if (cleanName.length < 2) return false;
    return send({
      type: "guild_create",
      name: cleanName,
      tag: String(tag || "").trim().toUpperCase().slice(0, 8),
      description: String(description || "").trim().slice(0, 160)
    });
  }

  // 22. guild_join
  function joinGuild(guildId) {
    const id = String(guildId || "").trim().slice(0, 80);
    if (!id) return false;
    return send({ type: "guild_join", guildId: id });
  }

  // 23. guild_leave
  function leaveGuild() {
    return send({ type: "guild_leave" });
  }

  // 24. guild_chat
  function sendGuildChat(message) {
    const text = String(message || "").trim().slice(0, 300);
    if (!text) return false;
    return send({ type: "guild_chat", message: text });
  }

  // 25. guild_list
  function listGuilds(limit) {
    const lim = Math.floor(clampNumber(limit, 1, 50, 30));
    return send({ type: "guild_list", limit: lim });
  }

  // 26. npc_strike — attack a living server-spawned historical enemy in current room
  function strikeRoomEntity(entityId) {
    const eid = String(entityId || "").trim().slice(0, 80);
    const pkt = { type: "npc_strike" };
    if (eid) pkt.entityId = eid;
    return send(pkt);
  }

  // 27. boss_dodge — dodge an incoming 3-second telegraphed World Boss attack (G key)
  function dodgeWorldBoss() {
    return send({ type: "boss_dodge" });
  }

  // 28. raid_create — create a synchronized party co-op historical raid
  function createCoopRaid(scenarioId, role) {
    const sc = String(scenarioId || "ayutthaya_wall").trim().slice(0, 48);
    const r = ["warrior", "guardian", "healer"].includes(String(role || "").toLowerCase())
      ? String(role).toLowerCase()
      : "warrior";
    return send({ type: "raid_create", scenarioId: sc, role: r });
  }

  // 29. raid_join — join an open party co-op raid
  function joinCoopRaid(raidId, role) {
    const id = String(raidId || "").trim().slice(0, 80);
    if (!id) return false;
    const r = ["warrior", "guardian", "healer"].includes(String(role || "").toLowerCase())
      ? String(role).toLowerCase()
      : "warrior";
    return send({ type: "raid_join", raidId: id, role: r });
  }

  // 30. raid_action — execute strike | guard | heal inside an active raid
  function performRaidAction(action) {
    const act = ["strike", "guard", "heal"].includes(String(action || "").toLowerCase())
      ? String(action).toLowerCase()
      : "strike";
    return send({ type: "raid_action", action: act });
  }

  // 31. raid_leave
  function leaveCoopRaid() {
    return send({ type: "raid_leave" });
  }

  // 32. raid_list
  function listCoopRaids() {
    return send({ type: "raid_list" });
  }

  // 33. trade_propose — initiate 2-step atomic P2P escrow trade
  function proposeTrade(targetUid) {
    const uid = sanitizeUid(targetUid);
    if (!uid) return false;
    return send({ type: "trade_propose", targetUid: uid });
  }

  // 34. trade_offer — uses offerGold (never 'gold') to strictly uphold zero-forbidden-keys contract
  function setTradeOffer(offerGold, items, tradeId) {
    const amt = Math.floor(clampNumber(offerGold, 0, 500000, 0));
    const safeItems = Array.isArray(items)
      ? items.slice(0, 5).map((it) => ({
          id: sanitizeZoneId(it && it.id, "item"),
          qty: Math.floor(clampNumber(it && it.qty, 1, 20, 1))
        }))
      : [];
    const pkt = { type: "trade_offer", offerGold: amt, items: safeItems };
    if (tradeId) pkt.tradeId = String(tradeId).trim().slice(0, 80);
    return send(pkt);
  }

  // 35. trade_lock
  function lockTrade(tradeId) {
    const pkt = { type: "trade_lock" };
    if (tradeId) pkt.tradeId = String(tradeId).trim().slice(0, 80);
    return send(pkt);
  }

  // 36. trade_confirm
  function confirmTrade(tradeId) {
    const pkt = { type: "trade_confirm" };
    if (tradeId) pkt.tradeId = String(tradeId).trim().slice(0, 80);
    return send(pkt);
  }

  // 37. trade_cancel
  function cancelTrade(tradeId) {
    const pkt = { type: "trade_cancel" };
    if (tradeId) pkt.tradeId = String(tradeId).trim().slice(0, 80);
    return send(pkt);
  }

  // 38. friend_add
  function addFriend(friendUidOrName, friendName) {
    const val = String(friendUidOrName || "").trim();
    if (!val) return false;
    if (friendName) {
      return send({ type: "friend_add", friendUid: sanitizeUid(val), friendName: String(friendName).trim().slice(0, 64) });
    }
    return send({ type: "friend_add", friendName: val.slice(0, 64), friendUid: sanitizeUid(val) });
  }

  // 39. friend_remove
  function removeFriend(friendUid) {
    const uid = sanitizeUid(friendUid);
    if (!uid) return false;
    return send({ type: "friend_remove", friendUid: uid });
  }

  // 40. friend_list
  function listFriends() {
    return send({ type: "friend_list" });
  }

  // 41. guild_quest_status
  function getGuildQuestStatus() {
    return send({ type: "guild_quest_status" });
  }

  // 42. world_event_join
  function joinWorldEvent() {
    return send({ type: "world_event_join" });
  }

  function getRoomEntities() {
    return state.roomEntities.map((e) => ({ ...e }));
  }

  function getBossTelegraph() {
    return state.bossTelegraph ? { ...state.bossTelegraph } : null;
  }

  function getActiveWorldEvent() {
    return state.activeWorldEvent ? { ...state.activeWorldEvent } : null;
  }

  function getActiveRaid() {
    return state.activeRaid ? { ...state.activeRaid, members: Array.isArray(state.activeRaid.members) ? state.activeRaid.members.slice() : [] } : null;
  }

  function getOpenRaids() {
    return state.openRaids.slice();
  }

  function getActiveTrade() {
    return state.activeTrade ? { ...state.activeTrade } : null;
  }

  function getFriends() {
    return state.friends.slice();
  }

  function getGuildQuest() {
    return state.guildQuest ? { ...state.guildQuest } : null;
  }

  function getBoss() {
    return state.boss ? { ...state.boss } : null;
  }

  function getParty() {
    return state.party
      ? { ...state.party, members: Array.isArray(state.party.members) ? state.party.members.slice() : [] }
      : null;
  }

  function getGuild() {
    return state.guild
      ? { ...state.guild, members: Array.isArray(state.guild.members) ? state.guild.members.slice() : [] }
      : null;
  }

  function getGuildsList() {
    return state.guildsList.slice();
  }

  function getUnreadMailCount() {
    return Number(state.unreadMailCount || 0);
  }

  function getLastAdminBroadcast() {
    return state.lastAdminBroadcast ? { ...state.lastAdminBroadcast } : null;
  }

  function getMarketListings() {
    return state.marketListings.slice();
  }

  function getActiveDuel() {
    return state.activeDuel ? { ...state.activeDuel } : null;
  }

  function getPendingDuel() {
    return state.pendingDuel ? { ...state.pendingDuel } : null;
  }

  function getModeration() {
    return {
      blocked: state.moderation.blocked.slice(),
      muted: state.moderation.muted.slice()
    };
  }

  function getChatHistory(channel) {
    if (!channel) return state.chatHistory.slice();
    return state.chatHistory.filter((c) => c.channel === channel);
  }

  function getPlayerNameByUid(uid) {
    const clean = sanitizeUid(uid);
    if (!clean) return "นักเดินทาง";
    if (state.player && state.player.uid === clean) return state.player.displayName || "คุณ";
    const r = roomPlayersMap.get(clean) || knownPlayersMap.get(clean);
    if (r && r.displayName) return r.displayName;
    if (state.party && Array.isArray(state.party.members)) {
      const m = state.party.members.find((x) => x && (x.uid === clean || x === clean));
      if (m && typeof m === "object" && m.displayName) return m.displayName;
    }
    if (state.guild && Array.isArray(state.guild.members)) {
      const gm = state.guild.members.find((x) => x && x.uid === clean);
      if (gm && gm.displayName) return gm.displayName;
    }
    return "นักเดินทาง";
  }

  // Initialize config right away
  getConfig();

  const api = Object.freeze({
    VERSION: CLIENT_VERSION,
    COMMANDS: ALL_WS_COMMANDS,
    connect,
    disconnect,
    send,
    isConnected,
    fetchHealth,
    createSession,
    getState,
    getStatusLabel,
    syncStatusDom,
    subscribe,
    sanitizeZoneId,
    getRoomPlayers,
    getBoss,
    getParty,
    getGuild,
    getGuildsList,
    getUnreadMailCount,
    getLastAdminBroadcast,
    getMarketListings,
    getActiveDuel,
    getPendingDuel,
    getModeration,
    getChatHistory,
    getPlayerNameByUid,
    getRoomEntities,
    getBossTelegraph,
    getActiveWorldEvent,
    getActiveRaid,
    getOpenRaids,
    getActiveTrade,
    getFriends,
    getGuildQuest,
    // All 42 WS commands
    move,
    changeZone,
    setPrivacy,
    sendChat,
    blockUser,
    unblockUser,
    muteUser,
    unmuteUser,
    giftGold,
    browseMarket,
    listMarketItem,
    cancelMarketListing,
    buyMarketListing,
    createParty,
    joinParty,
    leaveParty,
    strikeWorldBoss,
    challengePvp,
    acceptPvp,
    strikePvp,
    createGuild,
    joinGuild,
    leaveGuild,
    sendGuildChat,
    listGuilds,
    // v33.0.0 17 new WS commands
    strikeRoomEntity,
    dodgeWorldBoss,
    createCoopRaid,
    joinCoopRaid,
    performRaidAction,
    leaveCoopRaid,
    listCoopRaids,
    proposeTrade,
    setTradeOffer,
    lockTrade,
    confirmTrade,
    cancelTrade,
    addFriend,
    removeFriend,
    listFriends,
    getGuildQuestStatus,
    joinWorldEvent,
    // v31.1.0 - v34.4.0 REST APIs
    getCloudSave,
    saveCloudSave,
    getCloudSaveRevision,
    getLeaderboard,
    getMail,
    sendMail,
    markMailRead,
    requestEmailOtp,
    verifyEmailOtp,
    requestPasswordResetOtp,
    confirmPasswordResetOtp,
    getWorldState,
    getFriendsRest,
    addFriendRest,
    removeFriendRest,
    triggerAdminWorldEvent,
    getDailyChallenge,
    submitDailyChallenge,
    createClassroom,
    joinClassroom,
    getClassroomState,
    submitClassroomAnswer,
    exportClassroomCsv,
    createCoopParty,
    joinCoopParty,
    getCoopState,
    sendCoopAction,
    redeemCode,
    getAdminOverview,
    sendAdminBroadcast,
    createAdminRedeemCode,
    getAdminSelfCheck,
    triggerAdminBackup,
    getAdminLogs,
    getAdminPlayers,
    runAdminPlayerAction,
    testAdminSmtp,
    announceVpsStatus
  });

  if (global) {
    global.ThaiHistoryVpsClient = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
