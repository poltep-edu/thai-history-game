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

  const CLIENT_VERSION = "31.3.0";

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
    "guild_list"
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
  const BASE_RECONNECT_DELAY_MS = 2000;
  const MAX_CHAT_HISTORY = 80;

  let ws = null;
  let pingTimer = null;
  let reconnectTimer = null;
  let connectPromise = null;
  let shouldStayConnected = false;
  let boundOnlineListener = false;

  const listeners = new Set();
  const roomPlayersMap = new Map();
  const knownPlayersMap = new Map();

  const state = {
    status: "idle", // idle | connecting | connected | reconnecting | fallback | disconnected | disabled
    wsAuthed: false,
    fallbackMode: false,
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
    lastError: null,
    lastEventAt: 0,
    reconnectAttempts: 0,
    desiredZone: null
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
      return "โหมดเซิร์ฟเวอร์สำรอง Firebase (ปิดใช้งาน VPS ชั่วคราว)";
    }
    if (isConnected()) {
      return "เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ (ออนไลน์เรียลไทม์)";
    }
    if (state.status === "connecting") {
      return "กำลังเชื่อมต่อเซิร์ฟเวอร์หลัก...";
    }
    if (state.status === "reconnecting") {
      return "กำลังเชื่อมต่อเซิร์ฟเวอร์หลักใหม่... (ใช้ระบบสำรอง Firebase ชั่วคราว)";
    }
    if (state.status === "fallback" || state.fallbackMode) {
      return "เซิร์ฟเวอร์หลักขัดข้อง กำลังใช้ระบบสำรอง Firebase อัตโนมัติ";
    }
    if (state.status === "disconnected") {
      return "ตัดการเชื่อมต่อเซิร์ฟเวอร์หลักแล้ว";
    }
    return "พร้อมเชื่อมต่อเซิร์ฟเวอร์หลักหลังเข้าสู่ระบบ";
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

    state.status = "reconnecting";
    state.fallbackMode = true;
    emit("status", { status: state.status, fallbackMode: true, retryInMs: delay });

    const waitSec = Math.max(1, Math.round(delay / 1000));
    if (state.reconnectAttempts === 1) {
      announceVpsStatus(
        `การเชื่อมต่อเซิร์ฟเวอร์หลักขัดข้องชั่วคราว กำลังสลับใช้ระบบสำรองและพยายามเชื่อมต่อใหม่อัตโนมัติใน ${waitSec} วินาทีครับ`,
        "assertive"
      );
    } else if (state.reconnectAttempts % 3 === 0) {
      announceVpsStatus(
        `กำลังพยายามเชื่อมต่อเซิร์ฟเวอร์หลักใหม่อัตโนมัติครั้งที่ ${state.reconnectAttempts} (รอ ${waitSec} วินาที) คุณยังเล่นต่อได้ตามปกติครับ`,
        "polite"
      );
    }

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (!shouldStayConnected) return;
      connect({ forceReconnect: true }).catch(() => {});
    }, delay);
  }

  function bindBrowserOnlineEvent() {
    if (boundOnlineListener || typeof global.addEventListener !== "function") return;
    boundOnlineListener = true;
    global.addEventListener("online", () => {
      if (shouldStayConnected && !isConnected()) {
        state.reconnectAttempts = 0;
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        connect({ forceReconnect: true }).catch(() => {});
      }
    });
  }

  async function resolveIdToken(forceRefresh) {
    try {
      if (global && global.firebase && typeof global.firebase.auth === "function") {
        const auth = global.firebase.auth();
        const user = auth && auth.currentUser;
        if (user && typeof user.getIdToken === "function") {
          const token = await user.getIdToken(Boolean(forceRefresh));
          if (token && typeof token === "string") return token;
        }
      }
    } catch (_err) {
      // Fall through to null
    }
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
    return authedRestRequest("GET", "/api/save", null, idToken);
  }

  async function saveCloudSave(payload, idToken, opts) {
    const p = payload && typeof payload === "object" ? payload : {};
    const keepalive = Boolean(opts && opts.keepalive);
    return authedRestRequest("POST", "/api/save", p, idToken, { keepalive });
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
        state.reconnectAttempts = 0;
        state.lastError = null;
        if (msg.player) syncAuthoritativePlayerToLocal(msg.player);
        if (Array.isArray(msg.roomPlayers)) setRoomPlayersList(msg.roomPlayers);
        if (msg.boss) state.boss = { ...msg.boss };
        if (msg.party !== undefined) state.party = msg.party || null;
        if (msg.guild !== undefined) state.guild = msg.guild || null;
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
        emit("status", { status: "connected", fallbackMode: false });
        announceVpsStatus(
          wasReconnecting
            ? "กลับมาเชื่อมต่อเซิร์ฟเวอร์หลักออนไลน์สำเร็จแล้วครับ"
            : "เชื่อมต่อเซิร์ฟเวอร์เกมหลักออนไลน์เรียบร้อยแล้ว พร้อมเล่นร่วมกับเพื่อนแบบเรียลไทม์ครับ",
          wasReconnecting ? "assertive" : "polite"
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
      emit("status", { status: "disabled", fallbackMode: true });
      return { ok: false, reason: "VPS_DISABLED", fallbackMode: true };
    }

    if (isConnected() && !opts.forceReconnect) {
      return { ok: true, alreadyConnected: true, state: getState() };
    }

    if (connectPromise && !opts.forceReconnect) {
      return connectPromise;
    }

    shouldStayConnected = true;
    state.status = state.reconnectAttempts > 0 ? "reconnecting" : "connecting";
    emit("status", { status: state.status, fallbackMode: state.fallbackMode });

    connectPromise = (async () => {
      try {
        const health = await fetchHealth();
        if (!health.ok) {
          state.status = "fallback";
          state.fallbackMode = true;
          emit("status", { status: "fallback", fallbackMode: true, error: health.error });
          scheduleReconnect();
          return { ok: false, reason: "HEALTH_FAILED", fallbackMode: true };
        }

        const idToken = opts.idToken || (await resolveIdToken(false));
        if (!idToken) {
          // User not signed in with Firebase yet; keep ready state without error spam
          state.status = "fallback";
          state.fallbackMode = true;
          emit("status", { status: "fallback", fallbackMode: true, reason: "NO_ID_TOKEN" });
          return { ok: false, reason: "NO_ID_TOKEN", fallbackMode: true };
        }

        const sessionRes = await createSession(idToken);
        if (!sessionRes.ok) {
          state.status = "fallback";
          state.fallbackMode = true;
          const isBanned = sessionRes.status === 403 && sessionRes.error === "ACCOUNT_BANNED";
          const sessionMsg = (sessionRes.data && sessionRes.data.message)
            ? String(sessionRes.data.message)
            : "ไม่สามารถเปิดเซสชันกับเซิร์ฟเวอร์หลักได้ชั่วคราว กำลังใช้ระบบสำรองครับ";
          emit("status", { status: "fallback", fallbackMode: true, error: sessionRes.error, message: sessionMsg });
          if (isBanned) {
            shouldStayConnected = false;
            announceVpsStatus(sessionMsg, "assertive");
          } else {
            scheduleReconnect();
          }
          return { ok: false, reason: sessionRes.error || "SESSION_FAILED", fallbackMode: true };
        }

        const WsCtor = typeof global.WebSocket === "function" ? global.WebSocket : null;
        if (!WsCtor) {
          state.status = "fallback";
          state.fallbackMode = true;
          emit("status", { status: "fallback", fallbackMode: true, reason: "WS_UNAVAILABLE" });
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
              state.status = "fallback";
              state.fallbackMode = true;
              emit("status", { status: "fallback", fallbackMode: true, error: "WS_AUTH_TIMEOUT" });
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
            state.status = "fallback";
            state.fallbackMode = true;
            emit("status", { status: "fallback", fallbackMode: true, error: err && err.message ? err.message : "WS_INIT_ERROR" });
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
              finish({ ok: false, reason: "WS_AUTH_SEND_FAILED", fallbackMode: true });
            }
          };

          socket.onmessage = (ev) => {
            if (ws !== socket) return;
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
              state.status = "fallback";
              state.fallbackMode = true;
              finish({ ok: false, reason: parsed.code || "AUTH_ERROR", fallbackMode: true });
            }
          };

          socket.onerror = () => {
            if (ws !== socket) return;
            state.fallbackMode = true;
            if (!state.wsAuthed) {
              clearTimeout(authTimeout);
              state.status = "fallback";
              emit("status", { status: "fallback", fallbackMode: true, error: "WS_ERROR" });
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
              state.fallbackMode = true;
              scheduleReconnect();
            } else {
              state.status = "disconnected";
              emit("status", { status: "disconnected", fallbackMode: false });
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
    state.reconnectAttempts = 0;
    state.activeDuel = null;
    state.pendingDuel = null;
    state.party = null;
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
    emit("status", { status: "disconnected", fallbackMode: false });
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
    // All 25 WS commands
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
    // v31.1.0 - v31.3.0 REST APIs
    getCloudSave,
    saveCloudSave,
    getLeaderboard,
    getMail,
    sendMail,
    markMailRead,
    requestEmailOtp,
    verifyEmailOtp,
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
