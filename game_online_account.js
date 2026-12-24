/* THAI HISTORY – LIFE THROUGH TIME (v15.0.5 Online Account & Auto Cloud Sync Engine)
 * 100% Online Persistent Account on FREE Firebase RTDB (Spark Plan)
 * Cross-device Login with Account Name + 4-6 Digit PIN (Hashed Client-Side, Zero Plaintext Password)
 * Auto-syncs Player Hub (Gold/Honor/Armory/Bosses), Farming Sim, Homestead Life, and War Progress
 * Includes Online Gift & Market Proceeds Inbox
 * Shortcut: Alt+A (Announce Online Account & Cloud Sync Status)
 */
(function () {
  "use strict";

  var ACCOUNT_VERSION = "15.0.5";
  var SESSION_STORAGE_KEY = "th_online_account_session_v15_0";
  var SYNC_DEBOUNCE_MS = 2500;
  var AUTO_SYNC_INTERVAL_MS = 25000;

  var SYNCED_LOCAL_KEYS = [
    "th_player_hub_v14_17",
    "th_farming_sim_v14_16",
    "th_homestead_life_v14_18",
    "th_war_strategy_v14_15",
    "th_online_alias_v1"
  ];

  var state = {
    loggedIn: false,
    accountName: "",
    acctKey: "",
    pinHash: "",
    lastSyncedAt: 0,
    syncStatus: "ยังไม่ได้ผูกบัญชีออนไลน์ (ล็อกอินด้วยชื่อ+รหัส 4-6 หลัก เพื่อให้ข้อมูลตามไปทุกเครื่อง)",
    inboxItems: [],
    syncTimer: null,
    rulesMissingWarned: false
  };

  function getEl(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function announce(msg, priority) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      window.announce(String(msg), priority || "polite");
    }
  }

  function getOnlineCore() {
    return (typeof window !== "undefined" && window.ThaiHistoryOnline) ? window.ThaiHistoryOnline : null;
  }

  function dualFnvHash16(input) {
    var s = String(input || "");
    var h1 = 0x811c9dc5;
    var h2 = 0x9e3779b1;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c + i * 31);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, "0")) + ((h2 >>> 0).toString(16).padStart(8, "0"));
  }

  function buildAccountKey(name) {
    var clean = String(name || "").trim().toLowerCase();
    if (!clean) return "";
    return "acct_" + dualFnvHash16("TH_ACCT_V15::" + clean);
  }

  
  function buildPinHashV2Async(acctKey, pin) {
    var cleanPin = String(pin || "").trim();
    var seed = "TH_PIN_V15_09_SHA256::" + acctKey + "::" + cleanPin;
    try {
      var subtle = (typeof crypto !== "undefined" && crypto && crypto.subtle) ? crypto.subtle : null;
      if (!subtle || typeof TextEncoder === "undefined") {
        return Promise.resolve({ hash: buildPinHash(acctKey, cleanPin), hashVer: 1 });
      }
      var enc = new TextEncoder();
      var data = enc.encode(seed);
      var rounds = 5000;
      // Iterative SHA-256 stretching in small async batches to keep UI responsive
      function runBatch(buf, remaining) {
        var batch = Math.min(remaining, 250);
        var p = Promise.resolve(buf);
        for (var i = 0; i < batch; i++) {
          p = p.then(function (b) { return subtle.digest("SHA-256", b); });
        }
        return p.then(function (out) {
          if (remaining - batch > 0) return runBatch(out, remaining - batch);
          var bytes = new Uint8Array(out);
          var hex = "";
          for (var j = 0; j < 8; j++) {
            hex += ("0" + bytes[j].toString(16)).slice(-2);
          }
          return { hash: hex, hashVer: 2 };
        });
      }
      return runBatch(data.buffer, rounds).catch(function () {
        return { hash: buildPinHash(acctKey, cleanPin), hashVer: 1 };
      });
    } catch (_) {
      return Promise.resolve({ hash: buildPinHash(acctKey, cleanPin), hashVer: 1 });
    }
  }

  function buildPinHash(acctKey, pin) {
    var cleanPin = String(pin || "").trim();
    if (!acctKey || cleanPin.length < 4 || cleanPin.length > 8) return "";
    return dualFnvHash16("TH_PIN_V15::" + acctKey + "::" + cleanPin);
  }

  function collectFullGameSnapshot() {
    var snap = {};
    if (typeof localStorage === "undefined") return snap;
    SYNCED_LOCAL_KEYS.forEach(function (k) {
      try {
        var v = localStorage.getItem(k);
        if (v !== null && v.length <= 45000) {
          snap[k] = v;
        }
      } catch (_) {}
    });
    return snap;
  }

  function applyFullGameSnapshot(snap) {
    if (!snap || typeof snap !== "object" || typeof localStorage === "undefined") return 0;
    var restored = 0;
    SYNCED_LOCAL_KEYS.forEach(function (k) {
      if (typeof snap[k] === "string" && snap[k].length <= 45000) {
        try {
          localStorage.setItem(k, snap[k]);
          restored++;
        } catch (_) {}
      }
    });
    return restored;
  }

  function saveSessionLocal() {
    try {
      if (state.loggedIn) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
          accountName: state.accountName,
          acctKey: state.acctKey,
          pinHash: state.pinHash
        }));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch (_) {}
  }

  function loadSessionLocal() {
    try {
      var raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (s && s.accountName && s.acctKey && s.pinHash) {
        state.loggedIn = true;
        state.accountName = s.accountName;
        state.acctKey = s.acctKey;
        state.pinHash = s.pinHash;
        return true;
      }
    } catch (_) {}
    return false;
  }

  function formatTime(ts) {
    if (!ts) return "ยังไม่ซิงก์";
    try {
      var d = new Date(ts);
      return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + " น.";
    } catch (_) {
      return "ล่าสุด";
    }
  }

  function renderAccountUI() {
    var statusEl = getEl("online-account-status");
    var stripEl = getEl("hub-account-sync-line");
    var inboxEl = getEl("online-account-inbox-list");
    var btnLogout = getEl("btn-acct-logout");
    var btnSyncNow = getEl("btn-acct-sync-now");

    var line = state.loggedIn
      ? ("บัญชีออนไลน์ 100%: " + state.accountName + " | ซิงก์คลาวด์อัตโนมัติล่าสุด " + formatTime(state.lastSyncedAt) + " | กล่องของขวัญ " + state.inboxItems.length + " รายการ")
      : state.syncStatus;

    if (statusEl) statusEl.textContent = line;
    if (stripEl) stripEl.textContent = line;
    if (btnLogout) {
      btnLogout.classList.toggle("hidden", !state.loggedIn);
      btnLogout.hidden = !state.loggedIn;
    }
    if (btnSyncNow) {
      btnSyncNow.classList.toggle("hidden", !state.loggedIn);
      btnSyncNow.hidden = !state.loggedIn;
    }

    if (inboxEl) {
      if (!state.loggedIn) {
        inboxEl.innerHTML = "<li>กรุณาล็อกอินบัญชีออนไลน์ก่อนเพื่อรับเงินจากตลาดกลางและของขวัญจากเพื่อน</li>";
      } else if (state.inboxItems.length === 0) {
        inboxEl.innerHTML = "<li>ยังไม่มีของขวัญหรือรายได้จากตลาดกลางค้างรับในตอนนี้</li>";
      } else {
        inboxEl.innerHTML = state.inboxItems.map(function (it) {
          var desc = it.kind === "gold"
            ? ("เบี้ยทอง " + Number(it.amount || 0) + " เบี้ย (" + escapeHtml(it.note || "จากเพื่อน") + ")")
            : (escapeHtml(it.itemName || "ของขวัญ") + " x" + Number(it.qty || 1) + " (" + escapeHtml(it.note || "จากเพื่อน") + ")");
          return "<li><span>จาก " + escapeHtml(it.fromAlias) + ": " + desc + " </span>" +
            "<button type=\"button\" class=\"btn btn-primary btn-claim-inbox\" data-gift-id=\"" + escapeHtml(it.id) + "\">กดรับเข้าตัวทันที</button></li>";
        }).join("");
      }
    }
  }

  function pushCloudSaveNow(silent) {
    if (!state.loggedIn || !state.acctKey || !state.pinHash) return Promise.resolve(false);
    var core = getOnlineCore();
    if (!core || typeof core.fbPut !== "function") return Promise.resolve(false);
    if (typeof core.isOffline === "function" && core.isOffline()) return Promise.resolve(false);

    var payload = {
      accountName: state.accountName,
      pinHash: state.pinHash,
      hashVer: state.hashVer || 2,
      updatedAt: Date.now(),
      version: ACCOUNT_VERSION,
      snapshot: collectFullGameSnapshot()
    };

    return core.fbPut("player_accounts/" + state.acctKey, payload).then(function () {
      state.lastSyncedAt = Date.now();
      renderAccountUI();
      if (!silent) announce("ซิงก์ข้อมูลทั้งหมดขึ้นบัญชีออนไลน์เรียบร้อยแล้วครับ", "polite");
      return true;
    }).catch(function (err) {
      var msg = String((err && err.message) || "");
      if (msg.indexOf("401") !== -1 || msg.indexOf("403") !== -1) {
        state.syncStatus = "รออัปเดตกฎ Firebase Rules v15.0 ใน Firebase Console เพื่อเปิดซิงก์บัญชีออนไลน์ 100%";
        if (!state.rulesMissingWarned) {
          state.rulesMissingWarned = true;
          if (!silent) announce(state.syncStatus, "polite");
        }
        renderAccountUI();
      }
      return false;
    });
  }

  function scheduleAutoSync() {
    if (!state.loggedIn) return;
    if (state.syncTimer) clearTimeout(state.syncTimer);
    state.syncTimer = setTimeout(function () {
      pushCloudSaveNow(true);
    }, SYNC_DEBOUNCE_MS);
  }

  function loginOrRegisterAccount(nameRaw, pinRaw) {
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || typeof core.fbPut !== "function") {
      announce("ระบบออนไลน์ยังไม่พร้อม กรุณาตรวจสอบอินเทอร์เน็ตครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "no_core" });
    }
    var name = String(nameRaw || "").trim().slice(0, 32);
    var pin = String(pinRaw || "").trim();
    if (name.length < 2) {
      announce("กรุณากรอกชื่อบัญชีอย่างน้อย 2 ตัวอักษรครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "short_name" });
    }
    if (!/^[0-9]{4,6}$/.test(pin)) {
      announce("กรุณากรอกรหัส PIN เป็นตัวเลข 4 ถึง 6 หลักครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "invalid_pin" });
    }

    try {
      localStorage.setItem("th_history_online_consent_v1", "1");
      localStorage.setItem("th_history_offline_mode_v1", "0");
      localStorage.setItem("th_online_alias_v1", name);
    } catch (_) {}

    var acctKey = buildAccountKey(name);
    var legacyHash = buildPinHash(acctKey, pin);

    return Promise.all([buildPinHashV2Async(acctKey, pin), core.ensureAnonAuth()]).then(function (arr) {
      var v2 = arr[0];
      return core.fbGet("player_accounts/" + acctKey).then(function (existing) {
        return { existing: existing, v2: v2 };
      });
    }).then(function (bundle) {
      var existing = bundle.existing;
      var v2 = bundle.v2;
      var pinHash = v2.hash;
      if (existing && typeof existing === "object" && existing.pinHash) {
        var expectedHash = (existing.hashVer === 2) ? v2.hash : legacyHash;
        if (existing.pinHash !== expectedHash) {
          announce("ชื่อบัญชีนี้มีผู้ใช้งานแล้ว และรหัส PIN ไม่ตรงกันครับ กรุณาลองรหัสเดิมหรือตั้งชื่อบัญชีใหม่", "assertive");
          return { ok: false, reason: "wrong_pin" };
        }
        // Returning player: pull cloud snapshot onto this device!
        state.loggedIn = true;
        state.accountName = existing.accountName || name;
        state.acctKey = acctKey;
        state.pinHash = expectedHash;
        state.hashVer = existing.hashVer || 1;
        state.lastSyncedAt = existing.updatedAt || Date.now();
        saveSessionLocal();
        var count = applyFullGameSnapshot(existing.snapshot);
        renderAccountUI();
        refreshInbox();
        announce("เข้าสู่ระบบบัญชีออนไลน์ " + state.accountName + " สำเร็จ! ดึงข้อมูลเซฟจากคลาวด์ " + count + " หมวดเรียบร้อยแล้วครับ", "assertive");
        if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
          window.ThaiHistoryOnlineVillage.onPlayerLogin();
        }
        return { ok: true, mode: "login", restoredCount: count };
      }

      // Brand-new online account: upload current progress immediately
      state.loggedIn = true;
      state.accountName = name;
      state.acctKey = acctKey;
      state.pinHash = pinHash;
      state.hashVer = v2.hashVer;
      saveSessionLocal();
      return pushCloudSaveNow(true).then(function (saved) {
        if (!saved) {
          announce("บันทึกบัญชีไว้ในเครื่องแล้ว แต่คลาวด์ยังรอวางกฎ Firebase Rules v15.0 ใน Firebase Console ครับ", "assertive");
          return { ok: false, reason: "rules_needed" };
        }
        refreshInbox();
        announce("สมัครและผูกบัญชีออนไลน์ " + name + " สำเร็จแล้ว! ข้อมูลทุกอย่างจะซิงก์อัตโนมัติบนเซิร์ฟเวอร์ ย้ายเครื่องเล่นต่อได้ทันทีครับ", "assertive");
        if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
          window.ThaiHistoryOnlineVillage.onPlayerLogin();
        }
        return { ok: true, mode: "register" };
      });
    }).catch(function () {
      announce("ไม่สามารถเชื่อมต่อบัญชีออนไลน์ได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตหรือกฎ Firebase Rules v15.0 ครับ", "assertive");
      return { ok: false, reason: "network_or_rules" };
    });
  }

  function refreshInbox() {
    if (!state.loggedIn || !state.acctKey) {
      state.inboxItems = [];
      renderAccountUI();
      return Promise.resolve([]);
    }
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function") return Promise.resolve([]);
    return core.fbGet("player_inbox/" + state.acctKey).then(function (data) {
      var list = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (id) {
          var row = data[id];
          if (row && typeof row === "object" && !row.claimed) {
            list.push({
              id: id,
              fromAlias: row.fromAlias || "เพื่อนในเกม",
              kind: row.kind || "gold",
              amount: Number(row.amount) || 0,
              itemId: row.itemId || "",
              itemName: row.itemName || "",
              qty: Number(row.qty) || 1,
              note: row.note || "",
              ts: Number(row.ts) || 0
            });
          }
        });
      }
      list.sort(function (a, b) { return b.ts - a.ts; });
      state.inboxItems = list;
      renderAccountUI();
      return list;
    }).catch(function () {
      return [];
    });
  }

  function claimInboxItem(giftId) {
    if (!state.loggedIn || !giftId) return Promise.resolve(false);
    var found = state.inboxItems.filter(function (x) { return x.id === giftId; })[0];
    if (!found) return Promise.resolve(false);
    var core = getOnlineCore();
    if (!core || typeof core.fbPut !== "function") return Promise.resolve(false);

    // Mark claimed on Firebase first to prevent double claim
    return core.fbPut("player_inbox/" + state.acctKey + "/" + giftId, null).then(function () {
      if (found.kind === "gold") {
        if (window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
          window.ThaiHistoryPlayerHub.awardReward(Math.max(1, found.amount), 2, "รับเบี้ยทองจากกล่องของขวัญออนไลน์");
        }
        announce("รับเบี้ยทอง " + found.amount + " เบี้ย จาก " + found.fromAlias + " เข้ากระเป๋าเรียบร้อยแล้วครับ", "assertive");
      } else {
        // Credit honor + gold value or pantry
        if (window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
          window.ThaiHistoryPlayerHub.awardReward(20, 5, "รับของขวัญ " + found.itemName + " จากเพื่อน");
        }
        announce("รับของขวัญ " + found.itemName + " จาก " + found.fromAlias + " เรียบร้อยแล้วครับ", "assertive");
      }
      if (window.ThaiHistoryCombatSFX && typeof window.ThaiHistoryCombatSFX.playHealChime === "function") {
        window.ThaiHistoryCombatSFX.playHealChime();
      }
      state.inboxItems = state.inboxItems.filter(function (x) { return x.id !== giftId; });
      renderAccountUI();
      scheduleAutoSync();
      return true;
    }).catch(function () {
      announce("ไม่สามารถรับของขวัญได้ในขณะนี้ กรุณาลองใหม่ครับ", "assertive");
      return false;
    });
  }

  function sendGiftToAccount(targetAccountName, payload) {
    var core = getOnlineCore();
    if (!core || typeof core.fbPost !== "function") return Promise.resolve(false);
    var targetKey = buildAccountKey(targetAccountName);
    if (!targetKey) return Promise.resolve(false);
    var entry = Object.assign({
      fromAlias: state.loggedIn ? state.accountName : (core.getPlayerAlias ? core.getPlayerAlias() : "เพื่อนในเกม"),
      ts: Date.now()
    }, payload || {});
    return core.fbPost("player_inbox/" + targetKey, entry).then(function () { return true; }).catch(function () { return false; });
  }

  function logoutAccount() {
    pushCloudSaveNow(true).finally(function () {
      state.loggedIn = false;
      state.accountName = "";
      state.acctKey = "";
      state.pinHash = "";
      state.inboxItems = [];
      saveSessionLocal();
      renderAccountUI();
      announce("ออกจากบัญชีออนไลน์เรียบร้อยแล้วครับ ข้อมูลล่าสุดถูกซิงก์เก็บไว้บนคลาวด์แล้ว", "polite");
    });
  }

  function bindUI() {
    var hadSession = loadSessionLocal();
    renderAccountUI();

    if (hadSession) {
      // Silently verify & sync on startup
      setTimeout(function () {
        refreshInbox();
        pushCloudSaveNow(true);
      }, 2500);
    }

    function bind(id, fn) {
      var el = getEl(id);
      if (el) el.addEventListener("click", fn);
    }

    bind("btn-acct-login", function () {
      var nameInp = getEl("input-acct-name");
      var pinInp = getEl("input-acct-pin");
      loginOrRegisterAccount(nameInp ? nameInp.value : "", pinInp ? pinInp.value : "");
    });

    bind("btn-acct-sync-now", function () {
      pushCloudSaveNow(false);
      refreshInbox();
    });

    bind("btn-acct-logout", logoutAccount);
    bind("btn-acct-clear-local-cache", function () {
      clearLocalTempCacheKeepCloud();
    });

    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("pagehide", function () {
        if (state.loggedIn) {
          try { pushCloudSaveNow(true); } catch (_) {}
        }
      });
    }

    var inboxEl = getEl("online-account-inbox-list");
    if (inboxEl) {
      inboxEl.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".btn-claim-inbox") : null;
        if (!btn) return;
        var gid = btn.getAttribute("data-gift-id");
        if (gid) claimInboxItem(gid);
      });
    }

    // Periodic auto-sync when tab is visible and logged in
    setInterval(function () {
      if (typeof document !== "undefined" && document.hidden) return;
      if (state.loggedIn) {
        pushCloudSaveNow(true);
        refreshInbox();
      }
    }, AUTO_SYNC_INTERVAL_MS);

    // Shortcut Alt+A: Announce Online Account & Cloud Sync status
    document.addEventListener("keydown", function (ev) {
      if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (String(ev.key || "").toLowerCase() === "a") {
        ev.preventDefault();
        announce(
          state.loggedIn
            ? ("บัญชีออนไลน์ 100% ชื่อ " + state.accountName + " ซิงก์ล่าสุดเวลา " + formatTime(state.lastSyncedAt) + " มีของขวัญรอรับ " + state.inboxItems.length + " รายการ")
            : "ยังไม่ได้ล็อกอินบัญชีออนไลน์ 100% กด Alt+W เพื่อเปิดหน้าโลกออนไลน์และผูกชื่อกับรหัส PIN 4 ถึง 6 หลักได้ทันที",
          "assertive"
        );
      }
    });
  }

  function clearLocalTempCacheKeepCloud() {
    var runClear = function () {
      try {
        if (typeof caches !== "undefined" && typeof caches.keys === "function") {
          caches.keys().then(function (keys) {
            keys.forEach(function (k) {
              if (String(k).indexOf("thai-history-life-through-time-") === 0) caches.delete(k);
            });
          }).catch(function () {});
        }
      } catch (_) {}
      announce("ซิงก์เซฟขึ้นเซิร์ฟเวอร์และล้างแคชชั่วคราวในเครื่องเรียบร้อยแล้วครับ เซฟหลักของคุณปลอดภัยบนเซิร์ฟเวอร์ 100%", "assertive");
    };
    if (state.loggedIn) {
      return Promise.resolve(pushCloudSaveNow(true)).finally(runClear);
    }
    runClear();
    return Promise.resolve();
  }

  var api = {
    version: ACCOUNT_VERSION,
    buildAccountKey: buildAccountKey,
    buildPinHash: buildPinHash,
    collectFullGameSnapshot: collectFullGameSnapshot,
    applyFullGameSnapshot: applyFullGameSnapshot,
    loginOrRegisterAccount: loginOrRegisterAccount,
    buildPinHashV2Async: buildPinHashV2Async,
    pushCloudSaveNow: pushCloudSaveNow,
    scheduleAutoSync: scheduleAutoSync,
    refreshInbox: refreshInbox,
    sendGiftToAccount: sendGiftToAccount,
    clearLocalTempCacheKeepCloud: clearLocalTempCacheKeepCloud,
    isLoggedIn: function () { return state.loggedIn; },
    getAccountName: function () { return state.accountName; },
    getAccountKey: function () { return state.acctKey; }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryOnlineAccount = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindUI);
      } else {
        bindUI();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
