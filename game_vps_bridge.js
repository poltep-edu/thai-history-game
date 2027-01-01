/* ============================================================================
 * THAI HISTORY - LIFE THROUGH TIME (v34.6.0)
 * game_vps_bridge.js — Single-Source VPS Bridge & Anti-Split-Brain Guard
 * ----------------------------------------------------------------------------
 * Central frontend bridge routing all community & online actions through the
 * VPS game server (https://119-59-110-39.sslip.io).
 *
 * - Strictly forbids fallback writes of game/community state into Firebase
 *   Realtime Database when VPS is temporarily unreachable (zero split-brain).
 * - Runs a gentle 3-6 second auto-reconnect watchdog (paused when tab hidden)
 *   while keeping local offline story gameplay 100% playable.
 * - Exposes community overview, polls, voting, bug reports, health status,
 *   and cloud save helpers with Bearer token auth (zero secrets in storage).
 * - Zero dynamic live regions, zero alert/prompt/confirm, 100% original code.
 * ============================================================================ */

(function initThaiHistoryVpsBridge(global) {
  "use strict";

  var DEFAULT_API_BASE = "https://119-59-110-39.sslip.io";
  var RETRY_MIN_MS = 3000;
  var RETRY_MAX_MS = 6000;
  var REQUEST_TIMEOUT_MS = 5500;

  var state = {
    primarySource: "vps",
    allowFirebaseGameWrite: false,
    vpsReachable: false,
    lastHealthAt: 0,
    lastHealth: null,
    retryCount: 0,
    watchdogActive: false,
    blockedFirebaseWrites: 0,
    lastError: "",
  };

  var retryTimer = null;
  var listeners = new Set();
  var visibilityBound = false;

  function resolveApiBase() {
    var cfg = global.THAI_HISTORY_VPS_CONFIG || {};
    var raw = String(cfg.apiBase || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
    return raw || DEFAULT_API_BASE;
  }

  function isVpsPrimaryEnabled() {
    var cfg = global.THAI_HISTORY_VPS_CONFIG;
    if (cfg && cfg.enabled === false) {
      return false;
    }
    if (cfg && cfg.allowFirebaseGameWrite === true) {
      return false;
    }
    return true;
  }

  function computeRetryDelayMs() {
    var span = RETRY_MAX_MS - RETRY_MIN_MS;
    return RETRY_MIN_MS + Math.floor(Math.random() * (span + 1));
  }

  function emitState(eventName, detail) {
    var snapshot = getState();
    listeners.forEach(function (fn) {
      try {
        fn(eventName, detail || null, snapshot);
      } catch (_) {}
    });
  }

  function announcePolite(text) {
    if (!text) return;
    try {
      if (global.ThaiHistoryAnnouncer && typeof global.ThaiHistoryAnnouncer.announce === "function") {
        global.ThaiHistoryAnnouncer.announce(String(text), "polite");
      } else if (typeof global.announce === "function") {
        global.announce(String(text), "polite");
      }
    } catch (_) {}
  }

  function resolveIdToken() {
    try {
      if (
        global.ThaiHistoryVpsClient &&
        typeof global.ThaiHistoryVpsClient.getFreshIdToken === "function"
      ) {
        return Promise.resolve(global.ThaiHistoryVpsClient.getFreshIdToken());
      }
    } catch (_) {}
    try {
      if (global.firebase && typeof global.firebase.auth === "function") {
        var user = global.firebase.auth().currentUser;
        if (user && typeof user.getIdToken === "function") {
          return user.getIdToken(false).catch(function () {
            return "";
          });
        }
      }
    } catch (_) {}
    return Promise.resolve("");
  }

  function vpsFetch(path, options) {
    var opts = options || {};
    var url = resolveApiBase() + path;
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timeoutId = null;
    if (controller) {
      timeoutId = setTimeout(function () {
        try {
          controller.abort();
        } catch (_) {}
      }, Number(opts.timeoutMs || REQUEST_TIMEOUT_MS));
    }

    var headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
    var prepare = opts.requireAuth || opts.optionalAuth
      ? resolveIdToken().then(function (tok) {
          if (tok) {
            headers.Authorization = "Bearer " + tok;
          } else if (opts.requireAuth) {
            var authErr = new Error("VPS_AUTH_REQUIRED");
            authErr.code = "VPS_AUTH_REQUIRED";
            throw authErr;
          }
        })
      : Promise.resolve();

    return prepare
      .then(function () {
        var fetchOpts = {
          method: opts.method || "GET",
          headers: headers,
          mode: "cors",
        };
        if (controller) {
          fetchOpts.signal = controller.signal;
        }
        if (opts.body !== undefined) {
          headers["Content-Type"] = "application/json";
          fetchOpts.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
        }
        return fetch(url, fetchOpts);
      })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return { ok: false, error: "INVALID_JSON" };
          })
          .then(function (body) {
            if (!res.ok) {
              var httpErr = new Error((body && (body.code || body.error)) || ("HTTP_" + res.status));
              httpErr.status = res.status;
              httpErr.code = (body && (body.code || body.error)) || ("HTTP_" + res.status);
              httpErr.body = body;
              throw httpErr;
            }
            return body;
          });
      })
      .finally(function () {
        if (timeoutId) clearTimeout(timeoutId);
      });
  }

  function clearRetryTimer() {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function isTabHidden() {
    try {
      return typeof document !== "undefined" && Boolean(document.hidden);
    } catch (_) {
      return false;
    }
  }

  function probeHealth() {
    return vpsFetch("/health", { method: "GET", timeoutMs: 4000 })
      .then(function (data) {
        var wasDown = !state.vpsReachable && state.retryCount > 0;
        state.vpsReachable = Boolean(data && data.status === "ok");
        state.lastHealth = data || null;
        state.lastHealthAt = Date.now();
        state.lastError = "";
        if (state.vpsReachable) {
          state.retryCount = 0;
          if (wasDown) {
            announcePolite("เชื่อมต่อเซิร์ฟเวอร์กลาง VPS กลับมาสำเร็จแล้วครับ");
            try {
              if (
                global.ThaiHistoryVpsClient &&
                typeof global.ThaiHistoryVpsClient.connect === "function"
              ) {
                global.ThaiHistoryVpsClient.connect();
              }
            } catch (_) {}
          }
          emitState("vps_online", data);
        }
        return data;
      })
      .catch(function (err) {
        state.vpsReachable = false;
        state.retryCount += 1;
        state.lastError = String((err && err.message) || "VPS_UNREACHABLE");
        if (state.retryCount === 1) {
          announcePolite(
            "เซิร์ฟเวอร์ออนไลน์ขัดข้องชั่วคราว ระบบจะเชื่อมต่อใหม่อัตโนมัติทุก 3 ถึง 6 วินาที โดยคุณยังเล่นโหมดเนื้อเรื่องออฟไลน์ต่อได้ตามปกติครับ"
          );
        }
        emitState("vps_retrying", { retryCount: state.retryCount, error: state.lastError });
        return null;
      });
  }

  function scheduleNextProbe() {
    clearRetryTimer();
    if (!state.watchdogActive || isTabHidden()) {
      return;
    }
    var delayMs = state.vpsReachable ? 30000 : computeRetryDelayMs();
    retryTimer = setTimeout(function () {
      retryTimer = null;
      if (!state.watchdogActive || isTabHidden()) return;
      probeHealth().finally(function () {
        if (state.watchdogActive && !isTabHidden()) {
          scheduleNextProbe();
        }
      });
    }, delayMs);
  }

  function bindLifecycleOnce() {
    if (visibilityBound || typeof document === "undefined") return;
    visibilityBound = true;
    try {
      document.addEventListener("visibilitychange", function () {
        if (!state.watchdogActive) return;
        if (document.hidden) {
          clearRetryTimer();
        } else {
          probeHealth().finally(scheduleNextProbe);
        }
      });
      if (typeof global.addEventListener === "function") {
        global.addEventListener("online", function () {
          if (!state.watchdogActive || isTabHidden()) return;
          probeHealth().finally(scheduleNextProbe);
        });
      }
    } catch (_) {}
  }

  function startWatchdog() {
    if (!isVpsPrimaryEnabled()) return false;
    bindLifecycleOnce();
    state.watchdogActive = true;
    if (!isTabHidden()) {
      probeHealth().finally(scheduleNextProbe);
    }
    return true;
  }

  function stopWatchdog() {
    state.watchdogActive = false;
    clearRetryTimer();
  }

  function notifyTransientOutage() {
    state.vpsReachable = false;
    if (state.watchdogActive && !isTabHidden()) {
      scheduleNextProbe();
    }
  }

  function shouldBlockFirebaseWrite(fbPath) {
    if (!isVpsPrimaryEnabled()) {
      return false;
    }
    var cleanPath = String(fbPath || "").trim().replace(/^\/+/, "");
    // Strictly block all Firebase RTDB writes for game state, saves, presence, chat, community, market & guilds
    // so split-brain writes can never occur when VPS is temporarily unreachable.
    if (!cleanPath) return true;
    state.blockedFirebaseWrites += 1;
    notifyTransientOutage();
    emitState("firebase_write_blocked", { path: cleanPath });
    return true;
  }

  function getCommunityOverview() {
    return vpsFetch("/api/community/overview", {
      method: "GET",
      optionalAuth: true,
    });
  }

  function voteCommunityPoll(pollId, optionIndex) {
    var safePollId = encodeURIComponent(String(pollId || "").trim());
    return vpsFetch("/api/community/polls/" + safePollId + "/vote", {
      method: "POST",
      requireAuth: true,
      body: { optionIndex: Number(optionIndex) },
    });
  }

  function submitBugReport(payload) {
    var body = payload && typeof payload === "object" ? payload : {};
    return vpsFetch("/api/community/bug-report", {
      method: "POST",
      requireAuth: true,
      body: {
        category: String(body.category || "general"),
        summary: String(body.summary || ""),
        details: String(body.details || ""),
        appVersion: String(body.appVersion || "34.6.0"),
      },
    });
  }

  function getLeaderboard(sortBy, limit) {
    var q =
      "?sortBy=" +
      encodeURIComponent(String(sortBy || "level")) +
      "&limit=" +
      encodeURIComponent(String(Number(limit) || 30));
    return vpsFetch("/api/leaderboard" + q, { method: "GET" });
  }

  function loadCloudState() {
    if (
      global.ThaiHistoryVpsClient &&
      typeof global.ThaiHistoryVpsClient.loadCloudSave === "function"
    ) {
      return global.ThaiHistoryVpsClient.loadCloudSave();
    }
    return vpsFetch("/api/save", { method: "GET", requireAuth: true });
  }

  function saveCloudState(payload) {
    if (
      global.ThaiHistoryVpsClient &&
      typeof global.ThaiHistoryVpsClient.pushCloudSave === "function"
    ) {
      return global.ThaiHistoryVpsClient.pushCloudSave(payload);
    }
    return vpsFetch("/api/save", {
      method: "POST",
      requireAuth: true,
      body: payload || {},
    });
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return function () {};
    listeners.add(fn);
    return function () {
      listeners.delete(fn);
    };
  }

  function getState() {
    return {
      primarySource: state.primarySource,
      vpsPrimaryEnabled: isVpsPrimaryEnabled(),
      allowFirebaseGameWrite: !isVpsPrimaryEnabled(),
      vpsReachable: state.vpsReachable,
      apiBase: resolveApiBase(),
      lastHealthAt: state.lastHealthAt,
      lastHealth: state.lastHealth,
      retryCount: state.retryCount,
      retryMinMs: RETRY_MIN_MS,
      retryMaxMs: RETRY_MAX_MS,
      watchdogActive: state.watchdogActive,
      blockedFirebaseWrites: state.blockedFirebaseWrites,
      lastError: state.lastError,
      localStoryPlayableOffline: true,
    };
  }

  var api = {
    version: "34.6.0",
    resolveApiBase: resolveApiBase,
    isVpsPrimaryEnabled: isVpsPrimaryEnabled,
    shouldBlockFirebaseWrite: shouldBlockFirebaseWrite,
    canWriteToFirebaseGameState: function () {
      return !isVpsPrimaryEnabled();
    },
    computeRetryDelayMs: computeRetryDelayMs,
    probeHealth: probeHealth,
    startWatchdog: startWatchdog,
    stopWatchdog: stopWatchdog,
    notifyTransientOutage: notifyTransientOutage,
    getCommunityOverview: getCommunityOverview,
    voteCommunityPoll: voteCommunityPoll,
    submitBugReport: submitBugReport,
    getLeaderboard: getLeaderboard,
    loadCloudState: loadCloudState,
    saveCloudState: saveCloudState,
    subscribe: subscribe,
    getState: getState,
  };

  global.ThaiHistoryVpsBridge = api;
  global.TH_VPS_BRIDGE = api;
})(typeof window !== "undefined" ? window : globalThis);
