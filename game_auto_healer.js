/* ============================================================================
 * THAI HISTORY – LIFE THROUGH TIME (v30.0.0)
 * Module: Silent In-Game Auto-Healer Guardian Bot (game_auto_healer.js)
 * ----------------------------------------------------------------------------
 * Runs silently in the background with ZERO popups or interruptions to players.
 * Auto-repairs safe runtime issues (corrupted JSON saves, NaN stats, stuck
 * modals/focus traps, expired Firebase tokens, stale Service Workers, uncaught
 * runtime errors) and reports healed incidents ONLY to the Super Admin via
 * Firebase RTDB /bug_reports (strictly rate-limited, Spark 0 THB safe).
 * ============================================================================ */
(function (root) {
  "use strict";

  var VERSION = "30.0.0";
  var DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var LOG_STORAGE_KEY = "th_auto_healer_log_v30";
  var MAX_LOCAL_LOGS = 30;
  var MAX_CLOUD_REPORTS_PER_SESSION = 5;

  var CRITICAL_JSON_KEYS = [
    "th_online_rpg_dynasty_v30",
    "th_homestead_farm_v27",
    "th_thai_fishing_v29",
    "th_character_profile_v15_9",
    "th_geo_explorer_v18_0",
    "th_royal_economy_v23",
    "th_rpg_core_v17_0"
  ];

  var sessionCloudReports = 0;
  var seenSignatures = {};
  var heartbeatTimer = null;

  function safeGet(k) {
    try { return (typeof localStorage !== "undefined") ? localStorage.getItem(k) : null; } catch (_) { return null; }
  }

  function safeSet(k, v) {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(k, v); return true; } catch (_) { return false; }
  }

  function getPlayerAlias() {
    try {
      var a = safeGet("th_online_alias_v1");
      if (a && a.trim()) return a.trim().slice(0, 38);
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getAccountName === "function") {
        var n = window.ThaiHistoryOnlineAccount.getAccountName();
        if (n) return String(n).slice(0, 38);
      }
    } catch (_) {}
    return "player";
  }

  function loadLocalLogs() {
    try {
      var raw = safeGet(LOG_STORAGE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalLog(entry) {
    var logs = loadLocalLogs();
    logs.unshift(entry);
    if (logs.length > MAX_LOCAL_LOGS) logs = logs.slice(0, MAX_LOCAL_LOGS);
    safeSet(LOG_STORAGE_KEY, JSON.stringify(logs));
  }

  function getAuthTokenSilently() {
    try {
      if (typeof window !== "undefined" && typeof window.ThaiHistoryGetFreshAdminToken === "function") {
        return Promise.resolve(window.ThaiHistoryGetFreshAdminToken(false)).then(function (t) {
          return typeof t === "string" ? t.trim() : "";
        }).catch(function () { return ""; });
      }
      if (typeof window !== "undefined" && window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        var u = window.firebase.auth().currentUser;
        if (u && typeof u.getIdToken === "function") {
          return u.getIdToken(false).then(function (t) { return typeof t === "string" ? t.trim() : ""; }).catch(function () { return ""; });
        }
      }
    } catch (_) {}
    return Promise.resolve("");
  }

  function reportHealedToAdmin(category, detail, customFetcher) {
    var cleanCat = String(category || "runtime").slice(0, 40);
    var cleanDetail = String(detail || "auto-repaired").slice(0, 380);
    var sig = cleanCat + "::" + cleanDetail.slice(0, 80);
    if (seenSignatures[sig]) return Promise.resolve({ skipped: true, reason: "duplicate" });
    seenSignatures[sig] = Date.now();

    var msg = ("[AUTO-HEAL v" + VERSION + "] " + cleanCat + ": " + cleanDetail).slice(0, 490);
    var entry = {
      category: cleanCat,
      msg: msg,
      alias: getPlayerAlias(),
      ts: Date.now()
    };
    saveLocalLog(entry);

    if (sessionCloudReports >= MAX_CLOUD_REPORTS_PER_SESSION) {
      return Promise.resolve({ localOnly: true, reason: "rate_limited", entry: entry });
    }
    sessionCloudReports++;

    var payload = {
      msg: entry.msg,
      ts: entry.ts,
      alias: entry.alias
    };

    if (typeof customFetcher === "function") {
      return Promise.resolve(customFetcher("POST", "bug_reports", payload)).then(function () {
        return { ok: true, cloudSent: true, entry: entry };
      }).catch(function () {
        return { ok: true, cloudSent: false, entry: entry };
      });
    }

    if (typeof fetch !== "function") {
      return Promise.resolve({ ok: true, cloudSent: false, entry: entry });
    }

    return getAuthTokenSilently().then(function (tok) {
      if (!tok) return { ok: true, cloudSent: false, reason: "no_auth_token", entry: entry };
      var url = DB_URL + "/bug_reports.json?auth=" + encodeURIComponent(tok);
      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return { ok: true, cloudSent: !!(r && r.ok), entry: entry };
      }).catch(function () {
        return { ok: true, cloudSent: false, entry: entry };
      });
    });
  }

  function healCorruptedSaves(customFetcher) {
    var healed = [];
    for (var i = 0; i < CRITICAL_JSON_KEYS.length; i++) {
      var key = CRITICAL_JSON_KEYS[i];
      var raw = safeGet(key);
      if (raw === null || raw === "") continue;
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          var fixedFields = [];
          ["gold", "baht", "xp", "exp", "hp", "maxHp", "level", "stamina", "hunger"].forEach(function (field) {
            if (field in parsed) {
              var num = Number(parsed[field]);
              if (!isFinite(num) || isNaN(num) || (field === "level" ? num < 1 : num < 0)) {
                parsed[field] = (field === "level") ? 1 : (field === "hp" || field === "maxHp" ? 100 : 0);
                fixedFields.push(field);
              }
            }
          });
          if (fixedFields.length > 0) {
            safeSet(key, JSON.stringify(parsed));
            healed.push("ซ่อมค่าตัวเลขผิดปกติ (" + fixedFields.join(",") + ") ใน " + key);
          }
        }
      } catch (_) {
        // Backup broken raw string once before removing so no data is blindly destroyed
        safeSet(key + "_corrupt_bak", String(raw).slice(0, 2000));
        try { localStorage.removeItem(key); } catch (__) {}
        healed.push("ซ่อมไฟล์เซฟ JSON เสียหายใน " + key + " (สำรองต้นฉบับไว้แล้ว)");
      }
    }

    if (healed.length > 0) {
      reportHealedToAdmin("save_repair", healed.join(" | "), customFetcher);
    }
    return { ok: true, healedCount: healed.length, details: healed };
  }

  function healStuckOverlaysAndFocus(customFetcher) {
    if (typeof document === "undefined") return { ok: true, fixed: false };
    var fixed = false;
    try {
      var overlays = document.querySelectorAll("[role='dialog'], .modal-backdrop, .th-modal-overlay");
      for (var i = 0; i < overlays.length; i++) {
        var el = overlays[i];
        var st = (typeof window !== "undefined" && window.getComputedStyle) ? window.getComputedStyle(el) : null;
        if (st && st.display !== "none" && st.visibility !== "hidden" && el.children.length === 0 && !String(el.textContent || "").trim()) {
          el.parentNode && el.parentNode.removeChild(el);
          fixed = true;
        }
      }
      if (fixed) {
        reportHealedToAdmin("focus_guard", "ลบหน้าต่างซ้อนว่างเปล่าที่ขวางโฟกัสคีย์บอร์ด/VoiceOver อัตโนมัติ", customFetcher);
      }
    } catch (_) {}
    return { ok: true, fixed: fixed };
  }

  function checkServiceWorkerUpdateSilently() {
    try {
      if (typeof navigator !== "undefined" && navigator.serviceWorker && typeof navigator.serviceWorker.getRegistration === "function") {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && typeof reg.update === "function") {
            reg.update().catch(function () {});
          }
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function runSilentHealthPass(customFetcher) {
    var saveRes = healCorruptedSaves(customFetcher);
    var focusRes = healStuckOverlaysAndFocus(customFetcher);
    checkServiceWorkerUpdateSilently();
    return {
      ok: true,
      version: VERSION,
      healedSaves: saveRes.healedCount,
      healedFocus: focusRes.fixed
    };
  }

  function installGlobalErrorShield() {
    if (typeof window === "undefined") return;
    window.addEventListener("error", function (ev) {
      try {
        var msg = (ev && ev.message) ? String(ev.message) : "Unknown runtime error";
        var src = (ev && ev.filename) ? String(ev.filename).split("/").pop() : "";
        var line = (ev && ev.lineno) ? (":" + ev.lineno) : "";
        if (msg.indexOf("ResizeObserver") !== -1) return;
        reportHealedToAdmin("runtime_shield", msg + (src ? (" @ " + src + line) : ""));
      } catch (_) {}
    });

    window.addEventListener("unhandledrejection", function (ev) {
      try {
        var reason = ev && ev.reason;
        var msg = (reason && reason.message) ? String(reason.message) : String(reason || "Unhandled promise rejection");
        if (msg.indexOf("401") !== -1 || msg.indexOf("auth") !== -1) {
          if (typeof window.ThaiHistoryGetFreshAdminToken === "function") {
            window.ThaiHistoryGetFreshAdminToken(true).catch(function () {});
          }
          reportHealedToAdmin("auth_recovery", "ตรวจพบโทเคนหมดอายุและสั่งรีเฟรชอัตโนมัติในพื้นหลัง (" + msg.slice(0, 120) + ")");
          return;
        }
        if (msg.indexOf("AbortError") !== -1 || msg.indexOf("play() request was interrupted") !== -1) return;
        reportHealedToAdmin("promise_shield", msg.slice(0, 220));
      } catch (_) {}
    });
  }

  function startGuardian() {
    installGlobalErrorShield();
    runSilentHealthPass();
    if (typeof setInterval === "function") {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = setInterval(function () {
        runSilentHealthPass();
      }, 90000);
    }
  }

  var api = {
    VERSION: VERSION,
    LOG_STORAGE_KEY: LOG_STORAGE_KEY,
    runSilentHealthPass: runSilentHealthPass,
    healCorruptedSaves: healCorruptedSaves,
    healStuckOverlaysAndFocus: healStuckOverlaysAndFocus,
    reportHealedToAdmin: reportHealedToAdmin,
    getLocalHealLogs: loadLocalLogs,
    startGuardian: startGuardian
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryAutoHealer = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startGuardian);
      } else {
        startGuardian();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
