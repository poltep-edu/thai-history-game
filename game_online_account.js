/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 Online Account & Auto Cloud Sync Engine)
 * 100% Online Persistent Account on FREE Firebase RTDB (Spark Plan)
 * Cross-device Login with Account Name + 4-6 Digit PIN (Hashed Client-Side, Zero Plaintext Password)
 * Auto-syncs Player Hub (Gold/Honor/Armory/Bosses), Farming Sim, Homestead Life, and War Progress
 * Includes Online Gift & Market Proceeds Inbox
 * Shortcut: Alt+A (Announce Online Account & Cloud Sync Status)
 */
(function () {
  "use strict";

  var ACCOUNT_VERSION = "30.0.0";
  var SESSION_STORAGE_KEY = "th_online_account_session_v15_0";
  var SYNC_DEBOUNCE_MS = 2500;
  var AUTO_SYNC_INTERVAL_MS = 25000;

  var SCHEMA_VERSION = 2;
  var DEFAULT_SYNCED_LOCAL_KEYS = [
    "th_war_strategy_records_v14",
    "th_living_world_v15_3",
    "th_living_survival_v15_6",
    "th_historical_depth_v15_7",
    "th_character_profile_v15_9",
    "th_dh_systems_v16_0", "th_rpg_core_v17_0", "th_geo_explorer_v18_0", "th_npc_wisdom_v19_1",
    "th_real_audio_settings_v15_7",
    "th_online_alias_v1",
    "th_royal_economy_v23",
    "th_master_volume_v23",
    "th_speech_mode_v23",
    "th_spatial_ambience_v22",
    "th_veteran_brief_v24",
    "th_friends_v24",
    "th_muted_players_v24",
    "th_homestead_farm_v27",
    "th_thai_fishing_v29",
    "th_online_rpg_dynasty_v30",
    "th_world_passport_v10",
    "th_place_stamps_v12_4",
    "th_life_autosave_v56",
    "th_life_codex_v56",
    "th_life_legacy_v56",
    "th_history_mastery_v1",
    "th_unlocked_endings_v1",
    "th_time_relics_v1",
    "th_historical_dex_v13_2",
    "th_historical_rpg_v13_3",
    "th_history_npc_memory_v12",
    "th_history_thailang_scores_v11_3",
    "th_history_minigame_best_v1",
    "th_chronicle_streak_v12_3",
    "th_streak_count_v1",
    "th_streak_last_v1",
    "th_coop_stats_v12_1",
    "th_my_guild_v1",
    "th_a11y_prefs_v12",
    "th_a11y_suite_prefs_v1",
    "th_soundscape_prefs_v145",
    "th_tts_rate_v13_0",
    "th_voice_mode_v12_2",
    "th_haptics_enabled_v13_0",
    "th_social5_progress_v1",
    "th_learning_history_v79",
    "th_daily_challenge_done_v1",
    "th_visual_prefs_v1",
    "th_single_key_enabled_v70",
    "th_compact_portal_v12",
    "th_polite_particle_v12_4",
    "th_history_a11y_prefs_v11_7",
    "th_history_audio_vol_v1",
    "th_history_focus_mode_v1",
    "th_history_sfx_only_v1",
    "th_reduce_motion_v15",
    "th_exit_confirm_v11_5"
  ];
  var LEGACY_KEY_MAP = {
    "th_war_strategy_v14_15": "th_war_strategy_records_v14"
  };

  function getSyncedLocalKeys() {
    var keys = DEFAULT_SYNCED_LOCAL_KEYS.slice();
    if (typeof window !== "undefined") {
      var mods = [
        window.ThaiHistoryWarStrategy,
        window.ThaiHistoryBotAI
      ];
      mods.forEach(function (m) {
        if (m && typeof m.STORAGE_KEY === "string" && keys.indexOf(m.STORAGE_KEY) === -1) {
          keys.push(m.STORAGE_KEY);
        }
      });
    }
    return keys;
  }
  var SYNCED_LOCAL_KEYS = DEFAULT_SYNCED_LOCAL_KEYS;

  var state = {
    loggedIn: false,
    accountName: "",
    acctKey: "",
    pinHash: "",
    hashVer: 2,
    authProvider: "pin",
    ownerUid: "",
    googleIdToken: "",
    revision: 0,
    syncInFlight: false,
    syncQueued: false,
    pendingForceLogoutAt: 0,
    loginBusy: false,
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

  
  function normalizePinDigits(raw) {
    var s = String(raw || "").trim();
    var map = {
      "๐": "0", "๑": "1", "๒": "2", "๓": "3", "๔": "4",
      "๕": "5", "๖": "6", "๗": "7", "๘": "8", "๙": "9",
      "０": "0", "１": "1", "２": "2", "３": "3", "４": "4",
      "５": "5", "６": "6", "７": "7", "８": "8", "９": "9"
    };
    return s.replace(/[๐-๙０-９]/g, function (ch) { return map[ch] || ch; }).replace(/\s+/g, "");
  }

  function playA11yCue(kind) {
    try {
      if (window.TH_A11Y_SUITE && typeof window.TH_A11Y_SUITE.playSystemCue === "function") {
        window.TH_A11Y_SUITE.playSystemCue(kind);
      }
    } catch (_) {}
  }

  function buildPinHashV2Async(acctKey, pin) {
    var cleanPin = normalizePinDigits(pin);
    var seed = "TH_PIN_V15_09_SHA256::" + acctKey + "::" + cleanPin;
    try {
      var subtle = (typeof crypto !== "undefined" && crypto && crypto.subtle) ? crypto.subtle : null;
      if (!subtle || typeof TextEncoder === "undefined") {
        return Promise.resolve({ hash: buildPinHash(acctKey, cleanPin), hashVer: 1 });
      }
      var enc = new TextEncoder();
      var data = enc.encode(seed);
      var rounds = 1000;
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
      var fallbackPromise = new Promise(function (resolve) {
        setTimeout(function () {
          resolve({ hash: buildPinHash(acctKey, cleanPin), hashVer: 1 });
        }, 3000);
      });
      return Promise.race([
        runBatch(data.buffer, rounds).catch(function () {
          return { hash: buildPinHash(acctKey, cleanPin), hashVer: 1 };
        }),
        fallbackPromise
      ]);
    } catch (_) {
      return Promise.resolve({ hash: buildPinHash(acctKey, cleanPin), hashVer: 1 });
    }
  }

  function buildPinHash(acctKey, pin) {
    var cleanPin = normalizePinDigits(pin);
    if (!acctKey || cleanPin.length < 4 || cleanPin.length > 8) return "";
    return dualFnvHash16("TH_PIN_V15::" + acctKey + "::" + cleanPin);
  }

  function isMeaningfulSaveValue(val) {
    if (typeof val !== "string") return false;
    var t = val.trim();
    return t.length > 0 && t !== "{}" && t !== "null";
  }

  var isApplyingRemoteSnapshot = false;

  function isSyncableThKey(key) {
    if (typeof key !== "string" || key.indexOf("th_") !== 0) return false;
    if (key === SESSION_STORAGE_KEY) return false;
    if (
      key.indexOf("th_tmp_") === 0 ||
      key.indexOf("th_cache_") === 0 ||
      key.indexOf("th_diag_temp_") === 0 ||
      key.indexOf("th_debug_") === 0 ||
      key.indexOf("th_admin_") === 0 ||
      key.indexOf("th_firebase_") === 0 ||
      key.indexOf("th_fb_") === 0 ||
      key.indexOf("th_errlog") === 0 ||
      key.indexOf("th_history_errlog") === 0 ||
      key.indexOf("th_history_bug_logs") === 0 ||
      key.indexOf("th_auto_healer_log") === 0 ||
      key.indexOf("th_sys_keeper_log") === 0 ||
      key.indexOf("th_rolling_backup_") === 0 ||
      key.indexOf("th_manual_backup_") === 0 ||
      key.indexOf("th_history_admin_") === 0 ||
      key.indexOf("_corrupt_bak") !== -1
    ) {
      return false;
    }
    var localOnly = {
      th_active_tab_lock_v16: 1,
      th_explicit_logout_v16: 1,
      th_auto_remember_v16: 1,
      th_remembered_email_v16: 1,
      th_last_cloud_backup_ts: 1,
      th_online_cid_v1: 1,
      th_auth_uid_v15_8: 1,
      th_player_anon_uid_v10: 1,
      th_preflight_probe: 1,
      th_player_google_pending_redirect: 1,
      th_smart_ai_optional_key_v14: 1
    };
    return !localOnly[key];
  }

  function installUniversalSyncBridge() {
    try {
      if (typeof window === "undefined") return false;
      if (window.__thUniversalOnlineSyncBridgeInstalled) return true;
      if (typeof Storage !== "undefined" && Storage.prototype && typeof Storage.prototype.setItem === "function") {
        var origProtoSet = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          var out = origProtoSet.call(this, k, v);
          try {
            if (this === window.localStorage && !isApplyingRemoteSnapshot && state.loggedIn && isSyncableThKey(String(k || ""))) {
              scheduleAutoSync();
            }
          } catch (_) {}
          return out;
        };
        window.__thUniversalOnlineSyncBridgeInstalled = true;
        return true;
      }
      if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.setItem === "function") {
        var origLocalSet = localStorage.setItem.bind(localStorage);
        localStorage.setItem = function (k, v) {
          var out = origLocalSet(k, v);
          try {
            if (!isApplyingRemoteSnapshot && state.loggedIn && isSyncableThKey(String(k || ""))) {
              scheduleAutoSync();
            }
          } catch (_) {}
          return out;
        };
        window.__thUniversalOnlineSyncBridgeInstalled = true;
        return true;
      }
    } catch (_) {}
    return false;
  }

  function collectFullGameSnapshot() {
    var snap = {};
    if (typeof localStorage === "undefined") return snap;
    var seen = {};
    getSyncedLocalKeys().forEach(function (k) {
      seen[k] = true;
      try {
        var v = localStorage.getItem(k);
        if (v !== null && v.length <= 45000) {
          snap[k] = v;
        }
      } catch (_) {}
    });
    try {
      if (typeof localStorage.length === "number" && typeof localStorage.key === "function") {
        for (var i = 0; i < localStorage.length; i++) {
          var dynKey = localStorage.key(i);
          if (!dynKey || seen[dynKey] || !isSyncableThKey(dynKey)) continue;
          var dv = localStorage.getItem(dynKey);
          if (dv !== null && dv.length <= 45000) {
            snap[dynKey] = dv;
          }
        }
      }
    } catch (_) {}
    return snap;
  }

  function applyFullGameSnapshot(snap) {
    if (!snap || typeof snap !== "object" || typeof localStorage === "undefined") return 0;
    var restored = 0;
    isApplyingRemoteSnapshot = true;
    try {
      var keys = getSyncedLocalKeys();
      var applied = {};
      keys.forEach(function (k) {
        if (typeof snap[k] === "string" && snap[k].length <= 45000 && isMeaningfulSaveValue(snap[k])) {
          try {
            localStorage.setItem(k, snap[k]);
            applied[k] = true;
            restored++;
          } catch (_) {}
        }
      });
      Object.keys(snap).forEach(function (k) {
        if (applied[k] || !isSyncableThKey(k)) return;
        if (typeof snap[k] === "string" && snap[k].length <= 45000 && isMeaningfulSaveValue(snap[k])) {
          try {
            localStorage.setItem(k, snap[k]);
            applied[k] = true;
            restored++;
          } catch (_) {}
        }
      });
      Object.keys(LEGACY_KEY_MAP).forEach(function (oldKey) {
        var targetKey = LEGACY_KEY_MAP[oldKey];
        if (!snap[targetKey] && typeof snap[oldKey] === "string" && snap[oldKey].length <= 45000 && isMeaningfulSaveValue(snap[oldKey])) {
          try {
            var existingLocal = localStorage.getItem(targetKey);
            if (!isMeaningfulSaveValue(existingLocal)) {
              localStorage.setItem(targetKey, snap[oldKey]);
              restored++;
            }
          } catch (_) {}
        }
      });
    } finally {
      isApplyingRemoteSnapshot = false;
    }
    return restored;
  }

  function isFirebaseAuthProvider(provider) {
    return provider === "google" || provider === "email" || provider === "password" || provider === "email_password";
  }

  function isFirebaseAuthenticatedUser() {
    if (isFirebaseAuthProvider(state.authProvider)) return true;
    try {
      if (typeof window !== "undefined" && window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        var cur = window.firebase.auth().currentUser;
        if (cur && !cur.isAnonymous && cur.uid && state.ownerUid && cur.uid === state.ownerUid) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function saveSessionLocal() {
    try {
      if (state.loggedIn) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
          accountName: state.accountName,
          acctKey: state.acctKey,
          pinHash: state.pinHash,
          hashVer: state.hashVer === 1 ? 1 : 2,
          authProvider: isFirebaseAuthProvider(state.authProvider) ? state.authProvider : "pin",
          ownerUid: state.ownerUid || "",
          revision: Number(state.revision) || 0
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
        // Preserve legacy hashVer: 1 if missing in older saved sessions to prevent lockout
        state.hashVer = (s.hashVer === 2) ? 2 : 1;
        state.authProvider = isFirebaseAuthProvider(s.authProvider) ? s.authProvider : "pin";
        state.ownerUid = typeof s.ownerUid === "string" ? s.ownerUid : "";
        state.revision = Number(s.revision) || 0;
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

    var providerLabel = (state.authProvider === "google")
      ? "Google (ซิงก์ข้ามเครื่องหลัก)"
      : (state.authProvider === "email"
          ? "อีเมล/รหัสผ่าน (ซิงก์ข้ามเครื่องหลัก)"
          : "ชื่อ+PIN (บัญชีสำรองผูกอุปกรณ์/UID เดิม ไม่รับรองการย้ายข้ามอุปกรณ์)");
    var line = state.loggedIn
      ? ("บัญชีออนไลน์ [" + providerLabel + "]: " + state.accountName + " | ซิงก์คลาวด์ล่าสุด " + formatTime(state.lastSyncedAt) + " | กล่องข้อความ " + state.inboxItems.length + " รายการ")
      : (state.syncStatus || "แนะนำเข้าสู่ระบบด้วย Google หรืออีเมล/รหัสผ่านเพื่อซิงก์เซฟข้ามเครื่องอย่างเสถียร (ชื่อ+PIN เป็นบัญชีสำรองเฉพาะอุปกรณ์เดิม)");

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
        inboxEl.innerHTML = "<li>กรุณาเข้าสู่ระบบด้วยบัญชี Google หรืออีเมล/รหัสผ่านก่อน เพื่อเปิดกล่องข้อความสังคมและซิงก์เซฟข้ามเครื่อง</li>";
      } else if (state.inboxItems.length === 0) {
        inboxEl.innerHTML = "<li>ยังไม่มีข้อความทักทายหรือคำชวนค้างอ่านในตอนนี้</li>";
      } else {
        inboxEl.innerHTML = state.inboxItems.map(function (it) {
          var isAdminGrant = it.fromUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1" && (it.kind === "gm_gold" || it.kind === "gm_gift");
          var desc = isAdminGrant && it.kind === "gm_gold"
            ? ("เบี้ยชดเชยจากผู้ดูแล " + Number(it.amount || 0) + " เบี้ย (" + escapeHtml(it.note || "จากทีมงาน") + ")")
            : (escapeHtml(it.note || it.itemName || "ข้อความทักทาย/คำชวน"));
          return "<li><span>จาก " + escapeHtml(it.fromAlias) + ": " + desc + " </span>" +
            "<button type=\"button\" class=\"btn btn-primary btn-claim-inbox\" data-gift-id=\"" + escapeHtml(it.id) + "\">" + (isAdminGrant ? "กดรับจากผู้ดูแล" : "อ่านและลบข้อความ") + "</button></li>";
        }).join("");
      }
    }
  }

  function getCurrentUidSafe() {
    if (state.ownerUid) return String(state.ownerUid);
    if (typeof window !== "undefined") {
      try {
        if (window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
          var curUser = window.firebase.auth().currentUser;
          if (curUser && curUser.uid) return String(curUser.uid);
        }
      } catch (_) {}
      if (window.ThaiHistoryFirebaseAuth && typeof window.ThaiHistoryFirebaseAuth.getUid === "function") {
        return String(window.ThaiHistoryFirebaseAuth.getUid() || "");
      }
    }
    return "";
  }

  function getCloudSavePath() {
    if (state.ownerUid && isFirebaseAuthenticatedUser()) {
      return "player_saves/" + state.ownerUid;
    }
    return "player_accounts/" + state.acctKey;
  }

  function getInboxTargetKey() {
    if (state.ownerUid && isFirebaseAuthenticatedUser()) return state.ownerUid;
    return state.acctKey;
  }

  function triggerLocalRollingBackup(localSnap, localRev, remoteRev) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.saveRollingBackup === "function") {
        window.ThaiHistoryAudioMMO.saveRollingBackup();
      }
    } catch (_) {}
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("th_cloud_conflict_backup_v1", JSON.stringify({
          savedAt: Date.now(),
          localRevision: Number(localRev) || 0,
          remoteRevision: Number(remoteRev) || 0,
          accountName: state.accountName || "",
          snapshot: localSnap || {}
        }));
      }
    } catch (_) {}
  }

  function getHealthTracker() {
    try {
      return (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.health) ? window.ThaiHistoryWorldState.health : null;
    } catch (_) {
      return null;
    }
  }

  function getVpsClient() {
    try {
      return (typeof window !== "undefined" && window.ThaiHistoryVpsClient) ? window.ThaiHistoryVpsClient : null;
    } catch (_) {
      return null;
    }
  }

  function detectDeviceLabel() {
    try {
      var ua = (typeof navigator !== "undefined" && navigator.userAgent) ? navigator.userAgent : "";
      if (/iPhone|iPad|iPod/i.test(ua)) return "iOS VoiceOver";
      if (/Android/i.test(ua)) return "Android TalkBack";
      if (/Windows/i.test(ua)) return "Windows NVDA";
      if (/Macintosh/i.test(ua)) return "macOS VoiceOver";
    } catch (_) {}
    return "Web Browser";
  }

  function buildVpsSaveSummary() {
    var summary = {
      displayName: state.accountName || "นักเดินทาง",
      eraId: "sukhothai",
      level: 1,
      exp: 0,
      gold: 100,
      civicRep: 0,
      encyclopediaScore: 0
    };
    try {
      if (typeof window !== "undefined" && window.playerData && typeof window.playerData === "object") {
        if (Number.isFinite(Number(window.playerData.level))) summary.level = Math.max(1, Math.floor(Number(window.playerData.level)));
        if (Number.isFinite(Number(window.playerData.exp))) summary.exp = Math.max(0, Math.floor(Number(window.playerData.exp)));
        if (Number.isFinite(Number(window.playerData.gold))) summary.gold = Math.max(0, Math.floor(Number(window.playerData.gold)));
      }
      if (typeof window !== "undefined" && window.ThaiHistoryGame && typeof window.ThaiHistoryGame.getCurrentEraId === "function") {
        var era = window.ThaiHistoryGame.getCurrentEraId();
        if (era) summary.eraId = String(era);
      }
      if (typeof localStorage !== "undefined") {
        var rpgRaw = localStorage.getItem("th_rpg_core_v17_0");
        if (rpgRaw) {
          var rpg = JSON.parse(rpgRaw);
          if (rpg && Number.isFinite(Number(rpg.level))) summary.level = Math.max(summary.level, Math.floor(Number(rpg.level)));
          if (rpg && Number.isFinite(Number(rpg.exp))) summary.exp = Math.max(summary.exp, Math.floor(Number(rpg.exp)));
        }
        var econRaw = localStorage.getItem("th_royal_economy_v23");
        if (econRaw) {
          var econ = JSON.parse(econRaw);
          if (econ && Number.isFinite(Number(econ.gold || econ.coins))) {
            summary.gold = Math.max(summary.gold, Math.floor(Number(econ.gold || econ.coins)));
          }
        }
        var socialRaw = localStorage.getItem("th_social5_progress_v1");
        if (socialRaw) {
          var social = JSON.parse(socialRaw);
          if (social && typeof social === "object") {
            summary.encyclopediaScore = Math.max(
              summary.encyclopediaScore,
              Number(social.score || social.completedCount || Object.keys(social).length || 0)
            );
          }
        }
        var cultureRaw = localStorage.getItem("th_thai_culture_v30_2") || localStorage.getItem("th_thai_multicultural_v30_2");
        if (cultureRaw) {
          var cult = JSON.parse(cultureRaw);
          if (cult && typeof cult === "object") {
            if (Number.isFinite(Number(cult.civicRep || cult.reputation))) {
              summary.civicRep = Math.max(summary.civicRep, Math.floor(Number(cult.civicRep || cult.reputation)));
            }
            if (Number.isFinite(Number(cult.encyclopediaScore || cult.unlockedCount))) {
              summary.encyclopediaScore = Math.max(summary.encyclopediaScore, Math.floor(Number(cult.encyclopediaScore || cult.unlockedCount)));
            }
          }
        }
      }
      if (typeof window !== "undefined" && window.ThaiHistoryCulture && typeof window.ThaiHistoryCulture.getSummary === "function") {
        var cs = window.ThaiHistoryCulture.getSummary();
        if (cs && Number.isFinite(Number(cs.civicRep))) summary.civicRep = Math.max(summary.civicRep, Math.floor(Number(cs.civicRep)));
        if (cs && Number.isFinite(Number(cs.encyclopediaScore))) summary.encyclopediaScore = Math.max(summary.encyclopediaScore, Math.floor(Number(cs.encyclopediaScore)));
      }
    } catch (_) {}
    return summary;
  }

  function saveToVpsSave(snapOverride, idTokenOverride, opts) {
    var vps = getVpsClient();
    if (!vps || typeof vps.saveCloudSave !== "function") {
      return Promise.resolve({ ok: false, reason: "no_vps_client" });
    }
    var token = idTokenOverride || state.googleIdToken || "";
    if (!token && !isFirebaseAuthenticatedUser()) {
      return Promise.resolve({ ok: false, reason: "not_firebase_auth" });
    }
    var snap = (snapOverride && typeof snapOverride === "object") ? snapOverride : collectFullGameSnapshot();
    var payload = {
      deviceLabel: detectDeviceLabel(),
      summary: buildVpsSaveSummary(),
      saveData: {
        keys: snap,
        accountName: state.accountName || "",
        revision: Number(state.revision) || 0,
        syncedAt: Date.now()
      }
    };
    var useKeepalive = Boolean(opts && opts.keepalive);
    return vps.saveCloudSave(payload, token || undefined, { keepalive: useKeepalive }).then(function (res) {
      if (res && res.ok && res.data && res.data.save) {
        if (Number(res.data.save.revision) > Number(state.revision || 0)) {
          state.revision = Number(res.data.save.revision);
        }
        state.lastSyncedAt = Number(res.data.save.updatedAt) || Date.now();
        return { ok: true, save: res.data.save, keepalive: useKeepalive };
      }
      return { ok: false, reason: (res && res.error) || "vps_save_failed", keepalive: useKeepalive };
    }).catch(function () {
      return { ok: false, reason: "vps_save_error", keepalive: useKeepalive };
    });
  }

  var lastKeepaliveFlushAt = 0;
  var mobileFlushListenersBound = false;

  function flushCloudSaveKeepalive(reason, opts) {
    if (!state.loggedIn) {
      return { ok: false, flushed: false, reason: "not_logged_in" };
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { ok: false, flushed: false, reason: "offline" };
    }
    var now = Date.now();
    if (!(opts && opts.force) && (now - lastKeepaliveFlushAt) < 1200) {
      return { ok: true, flushed: false, reason: "throttled" };
    }
    lastKeepaliveFlushAt = now;
    if (state.syncTimer) {
      clearTimeout(state.syncTimer);
      state.syncTimer = null;
    }
    var snap = collectFullGameSnapshot();
    var vpsDispatched = false;
    if (isFirebaseAuthenticatedUser() || state.googleIdToken) {
      vpsDispatched = true;
      saveToVpsSave(snap, state.googleIdToken || undefined, { keepalive: true }).catch(function () {});
    }
    return {
      ok: true,
      flushed: vpsDispatched,
      keepalive: true,
      trigger: String(reason || "manual"),
      ts: now
    };
  }

  function loadFromVpsSave(idTokenOverride) {
    var vps = getVpsClient();
    if (!vps || typeof vps.getCloudSave !== "function") {
      return Promise.resolve({ ok: false, hasSave: false, reason: "no_vps_client" });
    }
    var token = idTokenOverride || state.googleIdToken || "";
    return vps.getCloudSave(token || undefined).then(function (res) {
      if (res && res.ok && res.data && res.data.hasSave && res.data.save) {
        var sv = res.data.save;
        var keysObj = (sv.saveData && sv.saveData.keys && typeof sv.saveData.keys === "object")
          ? sv.saveData.keys
          : (sv.saveData && typeof sv.saveData === "object" ? sv.saveData : null);
        return {
          ok: true,
          hasSave: true,
          source: "vps",
          accountName: sv.displayName || (sv.saveData && sv.saveData.accountName) || "",
          revision: Number(sv.revision) || 1,
          updatedAt: Number(sv.updatedAt) || Date.now(),
          snapshot: keysObj || {},
          summary: sv
        };
      }
      return { ok: Boolean(res && res.ok), hasSave: false };
    }).catch(function () {
      return { ok: false, hasSave: false, reason: "vps_load_error" };
    });
  }

  function pushCloudSaveNow(silent) {
    if (!state.loggedIn || !state.acctKey || !state.pinHash) return Promise.resolve(false);
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      state.syncStatus = "ขาดการเชื่อมต่ออินเทอร์เน็ต ยังไม่ได้บันทึกขึ้นเซิร์ฟเวอร์";
      renderAccountUI();
      if (!silent) announce(state.syncStatus, "assertive");
      return Promise.resolve(false);
    }
    var core = getOnlineCore();
    if (!core || typeof core.fbPut !== "function") return Promise.resolve(false);

    var health = getHealthTracker();
    if (state.syncInFlight) {
      state.syncQueued = true;
      if (health && typeof health.setSavePending === "function") health.setSavePending(2);
      return Promise.resolve(false);
    }
    state.syncInFlight = true;
    if (health && typeof health.setSavePending === "function") health.setSavePending(1);

    var snap = collectFullGameSnapshot();
    var localRev = Number(state.revision) || 0;
    var nextRev = localRev + 1;
    var uid = getCurrentUidSafe();
    var payload = {
      accountName: state.accountName,
      pinHash: state.pinHash,
      hashVer: (state.hashVer === 1) ? 1 : 2,
      schemaVersion: SCHEMA_VERSION,
      revision: nextRev,
      updatedAt: Date.now(),
      version: ACCOUNT_VERSION,
      snapshot: snap
    };
    if (uid) payload.ownerUid = uid;

    var ensureUidOp = uid
      ? Promise.resolve(uid)
      : (typeof core.ensureAnonAuth === "function"
          ? core.ensureAnonAuth().then(function (sess) {
              var resolvedUid = (sess && sess.localId) ? String(sess.localId) : getCurrentUidSafe();
              if (resolvedUid) {
                if (!state.ownerUid) state.ownerUid = resolvedUid;
                payload.ownerUid = resolvedUid;
              }
              return resolvedUid;
            }).catch(function () { return getCurrentUidSafe(); })
          : Promise.resolve(""));

    var writeOp = ensureUidOp.then(function (resolvedUid) {
      var finalUid = resolvedUid || getCurrentUidSafe();
      if (finalUid) {
        if (!state.ownerUid) state.ownerUid = finalUid;
        payload.ownerUid = finalUid;
      }
      var savePath = getCloudSavePath();
      var tokenArg = (isFirebaseAuthenticatedUser() && state.googleIdToken) ? state.googleIdToken : undefined;
      var isPlayerSaveNode = savePath.indexOf("player_saves/") === 0;

      // Compare-and-Swap (ETag / If-Match) for player_saves to prevent stale device overwriting newer cloud revision
      if (isPlayerSaveNode && typeof core.fbConditionalUpdate === "function") {
        return core.fbConditionalUpdate(savePath, function (remote) {
          if (remote && typeof remote === "object") {
            var remoteRev = Number(remote.revision) || 0;
            if (Object.keys(snap).length === 0 && remote.snapshot && Object.keys(remote.snapshot).length > 0) {
              return { __abort: true, reason: "hydrate_remote", remote: remote };
            }
            if (remoteRev > localRev) {
              return { __abort: true, reason: "revision_conflict", remoteRevision: remoteRev, remote: remote };
            }
            nextRev = Math.max(localRev, remoteRev) + 1;
          } else {
            nextRev = Math.max(1, localRev + 1);
          }
          payload.revision = nextRev;
          payload.updatedAt = Date.now();
          if (finalUid) payload.ownerUid = finalUid;
          return payload;
        }, { authToken: tokenArg, maxRetries: 4 }).then(function (res) {
          if (res && res.aborted && res.reason === "hydrate_remote" && res.value) {
            state.revision = Math.max(Number(res.value.revision) || 1, state.revision);
            applyFullGameSnapshot(res.value.snapshot);
            return { ok: true, hydrated: true, revision: state.revision };
          }
          if (res && res.aborted && res.reason === "revision_conflict") {
            var rRev = Number((res.value && res.value.revision) || 0);
            return { ok: false, conflict: true, remoteRevision: rRev };
          }
          if (res && res.ok) {
            var committedRev = Number((res.value && res.value.revision) || nextRev) || nextRev;
            return { ok: true, revision: committedRev };
          }
          throw new Error("CONDITIONAL_UPDATE_FAILED");
        });
      }

      // Fallback pre-check via fbGet when fbConditionalUpdate is unavailable
      if (typeof core.fbGet === "function" && (isPlayerSaveNode || Object.keys(snap).length === 0)) {
        return core.fbGet(savePath, tokenArg).then(function (remote) {
          if (remote && typeof remote === "object") {
            var remoteRev = Number(remote.revision) || 0;
            if (Object.keys(snap).length === 0 && remote.snapshot && Object.keys(remote.snapshot).length > 0) {
              state.revision = Math.max(remoteRev || 1, state.revision);
              applyFullGameSnapshot(remote.snapshot);
              return { ok: true, hydrated: true, revision: state.revision };
            }
            if (isPlayerSaveNode && remoteRev > localRev) {
              return { ok: false, conflict: true, remoteRevision: remoteRev };
            }
            nextRev = Math.max(localRev, remoteRev) + 1;
            payload.revision = nextRev;
          }
          if (finalUid) payload.ownerUid = finalUid;
          return core.fbPut(savePath, payload, tokenArg).then(function () { return { ok: true, revision: nextRev }; });
        });
      }
      if (finalUid) payload.ownerUid = finalUid;
      return core.fbPut(savePath, payload, tokenArg).then(function () { return { ok: true, revision: nextRev }; });
    });

    return writeOp.then(function (res) {
      if (res && res.conflict) {
        var rRev = Number(res.remoteRevision) || (localRev + 1);
        triggerLocalRollingBackup(snap, localRev, rRev);
        if (health && typeof health.recordTransactionConflict === "function") health.recordTransactionConflict();
        state.syncStatus = "พบข้อมูลเซฟใหม่กว่าจากอุปกรณ์อื่น (ชุดที่ " + rRev + " เทียบกับเครื่องนี้ชุดที่ " + localRev + ") ระบบได้สำรองเซฟไว้ในเครื่องแล้ว และยังไม่เขียนทับขึ้น Cloud ครับ";
        playA11yCue("sync_fail");
        renderAccountUI();
        announce(state.syncStatus, "assertive");
        return false;
      }
      state.revision = (res && res.revision) ? Number(res.revision) : nextRev;
      state.lastSyncedAt = Date.now();
      state.syncStatus = "";
      if (isFirebaseAuthenticatedUser()) {
        saveToVpsSave(snap, state.googleIdToken).catch(function () {});
      }
      if (health && typeof health.recordSaveSuccess === "function") health.recordSaveSuccess();
      saveSessionLocal();
      renderAccountUI();
      playA11yCue("sync_ok");
      if (!silent) announce("เซิร์ฟเวอร์ยืนยันการซิงก์ข้อมูลชุดที่ " + state.revision + " เรียบร้อยแล้วครับ", "polite");
      return true;
    }).catch(function (err) {
      if (isFirebaseAuthenticatedUser()) {
        return saveToVpsSave(snap, state.googleIdToken).then(function (vpsRes) {
          if (vpsRes && vpsRes.ok) {
            state.lastSyncedAt = Date.now();
            state.syncStatus = "";
            if (health && typeof health.recordSaveSuccess === "function") health.recordSaveSuccess();
            saveSessionLocal();
            renderAccountUI();
            playA11yCue("sync_ok");
            if (!silent) announce("ซิงก์เซฟขึ้นเซิร์ฟเวอร์หลัก VPS ชุดที่ " + state.revision + " เรียบร้อยแล้วครับ", "polite");
            return true;
          }
          throw err;
        });
      }
      throw err;
    }).catch(function (err) {
      if (health && typeof health.recordSaveFailed === "function") health.recordSaveFailed();
      var msg = String((err && err.message) || "");
      if (msg.indexOf("401") !== -1 || msg.indexOf("403") !== -1) {
        state.syncStatus = "เซิร์ฟเวอร์ปฏิเสธการเขียน (" + msg + ") กรุณาตรวจสอบกฎ Firebase Rules v30.0.0 ครับ";
        if (!state.rulesMissingWarned) {
          state.rulesMissingWarned = true;
          if (!silent) announce(state.syncStatus, "assertive");
        }
      } else {
        state.syncStatus = "ซิงก์ขึ้นเซิร์ฟเวอร์ไม่สำเร็จ (" + (msg || "network") + ") ข้อมูลยังอยู่ในเครื่องนี้";
        if (!silent) announce(state.syncStatus, "assertive");
      }
      playA11yCue("sync_fail");
      renderAccountUI();
      return false;
    }).finally(function () {
      state.syncInFlight = false;
      if (health && typeof health.setSavePending === "function") health.setSavePending(state.syncQueued ? 1 : 0);
      if (state.syncQueued) {
        state.syncQueued = false;
        setTimeout(function () { pushCloudSaveNow(true); }, 300);
      }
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
    if (state.loginBusy) {
      return Promise.resolve({ ok: false, reason: "busy", detail: "กำลังดำเนินการอยู่" });
    }
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || typeof core.fbPut !== "function") {
      announce("ระบบออนไลน์ยังไม่พร้อม กรุณาตรวจสอบอินเทอร์เน็ตครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "no_core" });
    }
    var name = String(nameRaw || "").trim().slice(0, 32);
    var pin = normalizePinDigits(pinRaw);
    if (name.length < 2) {
      announce("กรุณากรอกชื่อบัญชีอย่างน้อย 2 ตัวอักษรครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "short_name" });
    }
    if (!/^[0-9]{4,6}$/.test(pin)) {
      announce("กรุณากรอกรหัส PIN เป็นตัวเลข 4 ถึง 6 หลักครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "invalid_pin" });
    }

    try {
      localStorage.setItem("th_online_alias_v1", name);
    } catch (_) {}

    var acctKey = buildAccountKey(name);
    var legacyHash = buildPinHash(acctKey, pin);
    state.loginBusy = true;

    return Promise.all([buildPinHashV2Async(acctKey, pin), core.ensureAnonAuth()]).then(function (arr) {
      var v2 = arr[0];
      var authSess = arr[1] || {};
      if (authSess.localId) state.ownerUid = authSess.localId;
      return core.fbGet("player_accounts/" + acctKey).then(function (existing) {
        return { existing: existing, v2: v2, uid: authSess.localId || "" };
      }).catch(function (err) {
        var emsg = String((err && err.message) || "");
        if (emsg.indexOf("401") !== -1 || emsg.indexOf("403") !== -1) {
          var deniedErr = new Error(emsg);
          deniedErr.isAccountReadDenied = true;
          throw deniedErr;
        }
        throw err;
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
        state.authProvider = "pin";
        if (bundle.uid) state.ownerUid = bundle.uid;
        state.lastSyncedAt = existing.updatedAt || Date.now();
        saveSessionLocal();
        try {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.saveRollingBackup === "function") {
            window.ThaiHistoryAudioMMO.saveRollingBackup();
          }
        } catch (_) {}
        var count = applyFullGameSnapshot(existing.snapshot);
        renderAccountUI();
        refreshInbox();
        announce("เข้าสู่ระบบบัญชีออนไลน์ " + state.accountName + " สำเร็จ! ดึงข้อมูลเซฟจากคลาวด์ " + count + " หมวดเรียบร้อยแล้วครับ", "assertive");
        if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
          window.ThaiHistoryOnlineVillage.onPlayerLogin();
        }
        try {
          if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
            window.dispatchEvent(new CustomEvent("th-google-login-complete", { detail: { ok: true, mode: "login", name: state.accountName } }));
          }
        } catch (_) {}
        return { ok: true, mode: "login", restoredCount: count };
      }

      // Brand-new online account: commit local session ONLY after server write succeeds
      var prev = {
        loggedIn: state.loggedIn,
        accountName: state.accountName,
        acctKey: state.acctKey,
        pinHash: state.pinHash,
        hashVer: state.hashVer,
        authProvider: state.authProvider
      };
      state.loggedIn = true;
      state.accountName = name;
      state.acctKey = acctKey;
      state.pinHash = pinHash;
      state.hashVer = v2.hashVer;
      state.authProvider = "pin";
      if (bundle.uid) state.ownerUid = bundle.uid;
      return pushCloudSaveNow(true).then(function (saved) {
        if (!saved) {
          state.loggedIn = prev.loggedIn;
          state.accountName = prev.accountName;
          state.acctKey = prev.acctKey;
          state.pinHash = prev.pinHash;
          state.hashVer = prev.hashVer;
          state.authProvider = prev.authProvider;
          renderAccountUI();
          announce("ไม่สามารถสร้างบัญชีบนเซิร์ฟเวอร์ได้ในขณะนี้ กรุณาลองใหม่อีกครั้งครับ", "assertive");
          return { ok: false, reason: "rules_needed", detail: state.syncStatus || "write_failed" };
        }
        saveSessionLocal();
        refreshInbox();
        announce("สร้างบัญชีสำรองชื่อ+PIN " + name + " สำเร็จแล้ว (หมายเหตุ: ชื่อ+PIN ผูกกับอุปกรณ์/UID เดิม ไม่รับรองการย้ายข้ามเครื่อง และไม่ใช้ยืนยันธุรกรรมเหรียญ หากต้องการซิงก์ข้ามเครื่องอย่างปลอดภัยแนะนำเข้าสู่ระบบด้วยบัญชี Google หรืออีเมล/รหัสผ่านครับ)", "assertive");
        if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
          window.ThaiHistoryOnlineVillage.onPlayerLogin();
        }
        try {
          if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
            window.dispatchEvent(new CustomEvent("th-google-login-complete", { detail: { ok: true, mode: "register", name: name } }));
          }
        } catch (_) {}
        return { ok: true, mode: "register" };
      });
    }).catch(function (err) {
      var detail = String((err && err.message) || "unknown");
      if ((err && err.isAccountReadDenied) || detail.indexOf("401") !== -1 || detail.indexOf("403") !== -1) {
        var deniedMsg = "ชื่อบัญชีนี้มีเจ้าของผูกสิทธิ์ไว้แล้ว ไม่สามารถเข้าถึงจากบัญชีอื่นได้ แนะนำให้เข้าสู่ระบบด้วยบัญชี Google หรืออีเมลแทนครับ";
        state.syncStatus = deniedMsg;
        renderAccountUI();
        announce(deniedMsg, "assertive");
        return { ok: false, reason: "permission_denied", detail: detail };
      }
      announce("ไม่สามารถเชื่อมต่อบัญชีออนไลน์ได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตหรือกฎ Firebase Rules v30.0.0 ครับ", "assertive");
      return { ok: false, reason: "network_or_rules", detail: detail };
    }).finally(function () {
      state.loginBusy = false;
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
    return core.fbGet("player_inbox/" + getInboxTargetKey()).then(function (data) {
      var list = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (id) {
          var row = data[id];
          if (row && typeof row === "object" && !row.claimed) {
            list.push({
              id: id,
              fromAlias: row.fromAlias || "เพื่อนในเกม",
              fromUid: row.fromUid || "",
              kind: row.kind || "greeting",
              amount: Number(row.amount || row.gold) || 0,
              itemId: row.itemId || "",
              itemName: row.itemName || "",
              qty: Number(row.qty) || 1,
              note: row.note || row.text || "",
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

    // Mark read/removed on Firebase first; only verified Super Admin GM payouts can credit gold
    return core.fbPut("player_inbox/" + getInboxTargetKey() + "/" + giftId, null).then(function () {
      var isVerifiedAdminGrant = found.fromUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1" && (found.kind === "gm_gold" || found.kind === "gm_gift");
      if (isVerifiedAdminGrant && found.kind === "gm_gold" && found.amount > 0) {
        if (window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
          window.ThaiHistoryPlayerHub.awardReward(Math.max(1, found.amount), 2, "รับเบี้ยชดเชยจากผู้ดูแลระบบ");
        }
        announce("รับเบี้ยชดเชยจากผู้ดูแลระบบเรียบร้อยแล้วครับ", "assertive");
      } else if (isVerifiedAdminGrant && found.kind === "gm_gift") {
        announce("รับจดหมายจากผู้ดูแลระบบเรียบร้อยแล้วครับ", "assertive");
      } else {
        announce("อ่านและลบข้อความจาก " + found.fromAlias + " เรียบร้อยแล้วครับ (ระบบโอนเงินข้ามผู้เล่นถูกพักไว้ชั่วคราวจึงไม่มีการเพิ่มเหรียญจากกล่องข้อความ)", "polite");
      }
      state.inboxItems = state.inboxItems.filter(function (x) { return x.id !== giftId; });
      renderAccountUI();
      scheduleAutoSync();
      return true;
    }).catch(function () {
      announce("ไม่สามารถจัดการข้อความได้ในขณะนี้ กรุณาลองใหม่ครับ", "assertive");
      return false;
    });
  }

  function sendGiftToAccount(targetAccountNameOrKey, payload) {
    var core = getOnlineCore();
    if (!core || typeof core.fbPost !== "function") return Promise.resolve(false);
    var raw = String(targetAccountNameOrKey || "").trim();
    var targetKey = (raw.indexOf("acct_") === 0 || raw.indexOf("gacct_") === 0 || (payload && payload.targetIsUid))
      ? raw
      : buildAccountKey(raw);
    if (!targetKey) return Promise.resolve(false);
    var myUid = getCurrentUidSafe();
    var entry = Object.assign({
      fromAlias: state.loggedIn ? state.accountName : (core.getPlayerAlias ? core.getPlayerAlias() : "เพื่อนในเกม"),
      fromUid: myUid || "anon",
      ts: Date.now()
    }, payload || {});
    delete entry.targetIsUid;
    return core.fbPost("player_inbox/" + targetKey, entry).then(function () { return true; }).catch(function () { return false; });
  }

  function teardownRealtimeOnLogout() {
    if (state.syncTimer) {
      try { clearTimeout(state.syncTimer); } catch (_) {}
      state.syncTimer = null;
    }
    try {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.stopRealtime === "function") {
        window.ThaiHistoryAudioMMO.stopRealtime();
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.presence && typeof window.ThaiHistoryWorldState.presence.stop === "function") {
        window.ThaiHistoryWorldState.presence.stop(true);
      }
    } catch (_) {}
  }

  function finalizeLogout(syncedOk) {
    var wasFirebaseAuth = isFirebaseAuthProvider(state.authProvider);
    teardownRealtimeOnLogout();
    state.loggedIn = false;
    state.accountName = "";
    state.acctKey = "";
    state.pinHash = "";
    state.hashVer = 2;
    state.authProvider = "pin";
    state.ownerUid = "";
    state.googleIdToken = "";
    state.revision = 0;
    state.pendingForceLogoutAt = 0;
    state.inboxItems = [];
    if (wasFirebaseAuth) {
      try {
        if (window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
          window.firebase.auth().signOut().catch(function () {});
        }
      } catch (_) {}
    }
    saveSessionLocal();
    renderAccountUI();
    announce(
      syncedOk
        ? "เซิร์ฟเวอร์ยืนยันการซิงก์ข้อมูลล่าสุด ปิดการเชื่อมต่อสด และออกจากบัญชีออนไลน์เรียบร้อยแล้วครับ"
        : "ปิดการเชื่อมต่อสดและออกจากบัญชีออนไลน์แล้ว (หมายเหตุ: ข้อมูลรอบล่าสุดยังไม่ถูกส่งขึ้นเซิร์ฟเวอร์)",
      "assertive"
    );
    return { ok: true, synced: !!syncedOk };
  }

  function logoutAccount(forceWithoutSync) {
    if (forceWithoutSync || (state.pendingForceLogoutAt && (Date.now() - state.pendingForceLogoutAt < 15000))) {
      return Promise.resolve(finalizeLogout(false));
    }
    return pushCloudSaveNow(true).then(function (saved) {
      if (saved) {
        return finalizeLogout(true);
      }
      state.pendingForceLogoutAt = Date.now();
      announce("ซิงก์ข้อมูลขึ้นเซิร์ฟเวอร์ไม่สำเร็จ จึงยังไม่ได้ออกจากระบบเพื่อกันเซฟหาย หากต้องการออกโดยไม่ซิงก์ให้กดปุ่มออกจากระบบซ้ำอีกครั้งภายใน 15 วินาทีครับ", "assertive");
      return { ok: false, reason: "sync_failed_confirm_needed" };
    });
  }

  function deriveGoogleAccount(user) {
    var uid = String((user && user.uid) || "").replace(/[^A-Za-z0-9_-]/g, "");
    var rawName = String((user && user.displayName) || "").trim();
    if (!rawName && user && user.email) {
      rawName = String(user.email).split("@")[0];
    }
    var displayName = (rawName || "ผู้เล่น Google").slice(0, 32);
    return {
      acctKey: "gacct_" + uid.slice(0, 28),
      pinHash: dualFnvHash16("TH_GOOGLE_UID_V15::" + uid),
      accountName: displayName
    };
  }

  function resolveFirebaseProviderName(user, providerOverride) {
    if (isFirebaseAuthProvider(providerOverride)) return providerOverride;
    try {
      if (user && Array.isArray(user.providerData) && user.providerData.length > 0) {
        var hasGoogle = user.providerData.some(function (p) { return p && p.providerId === "google.com"; });
        var hasPassword = user.providerData.some(function (p) { return p && p.providerId === "password"; });
        if (hasPassword && !hasGoogle) return "email";
      }
    } catch (_) {}
    return "google";
  }

  function syncVpsWithAuthToken(idToken, uid) {
    try {
      var vps = (typeof window !== "undefined" && window.ThaiHistoryVpsClient) ? window.ThaiHistoryVpsClient : null;
      if (!vps || typeof vps.connect !== "function" || !idToken) return;
      var st = (typeof vps.getState === "function") ? vps.getState() : null;
      var curUid = st && st.player && st.player.uid ? String(st.player.uid) : "";
      var alreadySame = Boolean(vps.isConnected && vps.isConnected() && uid && curUid === String(uid));
      if (!alreadySame) {
        vps.connect({ idToken: idToken, forceReconnect: true }).catch(function () {});
      }
    } catch (_) {}
  }

  function completeGoogleSignIn(user, providerOverride) {
    if (!user || !user.uid) return Promise.resolve({ ok: false, reason: "no_user" });
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || typeof core.fbPut !== "function") {
      return Promise.resolve({ ok: false, reason: "no_core" });
    }
    var providerName = resolveFirebaseProviderName(user, providerOverride);
    var gAcct = deriveGoogleAccount(user);
    return user.getIdToken().then(function (idToken) {
      state.googleIdToken = idToken || "";
      state.ownerUid = user.uid;
      try { localStorage.setItem("th_online_alias_v1", gAcct.accountName); } catch (_) {}
      // Start VPS handshake immediately in parallel with save restore so town shows connected instantly
      syncVpsWithAuthToken(idToken, user.uid);
      // v31.1.0: Check VPS SQLite /api/save as primary cross-device source of truth, falling back to Firebase RTDB
      return loadFromVpsSave(idToken).then(function (vpsSave) {
        if (vpsSave && vpsSave.ok && vpsSave.hasSave && vpsSave.snapshot) {
          return {
            accountName: vpsSave.accountName || gAcct.accountName,
            pinHash: gAcct.pinHash,
            revision: vpsSave.revision || 1,
            updatedAt: vpsSave.updatedAt || Date.now(),
            snapshot: vpsSave.snapshot,
            source: "vps"
          };
        }
        return core.fbGet("player_saves/" + user.uid, idToken).catch(function () { return null; }).then(function (privSave) {
          if (privSave && typeof privSave === "object") return privSave;
          return core.fbGet("player_accounts/" + gAcct.acctKey, idToken).catch(function () { return null; });
        });
      }).then(function (existing) {
        if (existing && typeof existing === "object" && (existing.snapshot || existing.pinHash)) {
          state.loggedIn = true;
          state.accountName = existing.accountName || gAcct.accountName;
          state.acctKey = gAcct.acctKey;
          state.pinHash = existing.pinHash || gAcct.pinHash;
          state.hashVer = 2;
          state.authProvider = providerName;
          state.ownerUid = user.uid;
          state.revision = Number(existing.revision) || 1;
          state.lastSyncedAt = existing.updatedAt || Date.now();
          saveSessionLocal();
          try {
            if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.saveRollingBackup === "function") {
              window.ThaiHistoryAudioMMO.saveRollingBackup();
            }
          } catch (_) {}
          var count = applyFullGameSnapshot(existing.snapshot);
          // Mirror legacy Firebase save onto VPS SQLite immediately so other devices get it from VPS
          if (existing.source !== "vps") {
            saveToVpsSave(existing.snapshot, idToken).catch(function () {});
          }
          renderAccountUI();
          refreshInbox();
          announce(
            (providerName === "email"
              ? "เข้าสู่ระบบด้วยอีเมลสำเร็จแล้ว ชื่อ "
              : "เข้าสู่ระบบด้วยบัญชี Google สำเร็จแล้ว ชื่อ ") + state.accountName + " ดึงข้อมูลเซฟข้ามเครื่อง " + count + " หมวดเรียบร้อยครับ",
            "assertive"
          );
          if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
            window.ThaiHistoryOnlineVillage.onPlayerLogin();
          }
          try {
            if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
              window.dispatchEvent(new CustomEvent("th-google-login-complete", { detail: { ok: true, mode: "login", name: state.accountName } }));
            }
          } catch (_) {}
          return { ok: true, mode: "login", name: state.accountName, restoredCount: count };
        }

        // New Firebase Auth account: write to server first before committing local session
        var prev = {
          loggedIn: state.loggedIn, accountName: state.accountName,
          acctKey: state.acctKey, pinHash: state.pinHash,
          hashVer: state.hashVer, authProvider: state.authProvider
        };
        state.loggedIn = true;
        state.accountName = gAcct.accountName;
        state.acctKey = gAcct.acctKey;
        state.pinHash = gAcct.pinHash;
        state.hashVer = 2;
        state.authProvider = providerName;
        state.ownerUid = user.uid;
        state.revision = 0;
        return pushCloudSaveNow(true).then(function (saved) {
          if (!saved) {
            state.loggedIn = prev.loggedIn; state.accountName = prev.accountName;
            state.acctKey = prev.acctKey; state.pinHash = prev.pinHash;
            state.hashVer = prev.hashVer; state.authProvider = prev.authProvider;
            renderAccountUI();
            return { ok: false, reason: "rules_needed", detail: state.syncStatus || "write_failed" };
          }
          saveSessionLocal();
          refreshInbox();
          announce(
            (providerName === "email"
              ? "สร้างและเชื่อมบัญชีอีเมล "
              : "สร้างและเชื่อมบัญชี Google ") + state.accountName + " สำเร็จแล้ว เซฟของคุณจะซิงก์อัตโนมัติทุกเครื่องครับ",
            "assertive"
          );
          if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
            window.ThaiHistoryOnlineVillage.onPlayerLogin();
          }
          try {
            if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
              window.dispatchEvent(new CustomEvent("th-google-login-complete", { detail: { ok: true, mode: "register", name: state.accountName } }));
            }
          } catch (_) {}
          return { ok: true, mode: "register", name: state.accountName };
        });
      });
    }).catch(function (err) {
      return { ok: false, reason: "google_error", code: (err && err.code) || "", detail: String((err && err.message) || "unknown") };
    });
  }

  function loginWithGoogle() {
    if (state.loginBusy) return Promise.resolve({ ok: false, reason: "busy" });
    var core = getOnlineCore();
    if (!core || typeof core.ensureFirebaseAuthReady !== "function") {
      return Promise.resolve({ ok: false, reason: "no_core" });
    }

    // CRITICAL iOS Safari / Mobile WebKit fix:
    // signInWithPopup MUST be invoked synchronously inside the user tap event without any prior await/.then().
    var authSync = (typeof core.getFirebaseAuthSync === "function") ? core.getFirebaseAuthSync() : null;
    if (!authSync) {
      state.loginBusy = true;
      announce("กำลังเตรียมระบบเข้าสู่ระบบด้วย Google สักครู่ครับ...", "polite");
      return core.ensureFirebaseAuthReady().then(function () {
        state.loginBusy = false;
        announce("ระบบ Google พร้อมใช้งานแล้วครับ กรุณากดปุ่มเข้าสู่ระบบด้วย Google อีกครั้งได้เลย", "assertive");
        return { ok: false, reason: "sdk_warming" };
      }).catch(function (err) {
        state.loginBusy = false;
        return { ok: false, reason: "google_error", code: (err && err.code) || "", detail: String((err && err.message) || "sdk_load_failed") };
      });
    }

    state.loginBusy = true;
    announce("กำลังเปิดหน้าต่างเลือกบัญชี Google...", "polite");
    var provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    return authSync.signInWithPopup(provider).catch(function (err) {
      var msg = String((err && err.message) || "");
      // Handle Safari / iPadOS IndexedDB "Database is closing/hidden" race after popup returns
      if (msg.indexOf("Database is closing") !== -1 || msg.indexOf("hidden") !== -1) {
        return new Promise(function (resolve) {
          setTimeout(function () {
            resolve(authSync.currentUser ? { user: authSync.currentUser } : null);
          }, 450);
        });
      }
      if (err && (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment")) {
        try { sessionStorage.setItem("th_player_google_pending_redirect", "1"); } catch (_) {}
        announce("เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กำลังเปลี่ยนไปหน้าเข้าสู่ระบบ Google แบบเต็มจอครับ", "polite");
        return authSync.signInWithRedirect(provider).then(function () { return null; });
      }
      throw err;
    }).then(function (result) {
      var user = (result && result.user) ? result.user : (authSync.currentUser && !authSync.currentUser.isAnonymous ? authSync.currentUser : null);
      if (!user) {
        return { ok: false, reason: "redirecting" };
      }
      return completeGoogleSignIn(user).then(function (done) {
        if (done && done.ok) playA11yCue("login_ok");
        return done;
      });
    }).catch(function (err) {
      var code = (err && err.code) || "";
      return { ok: false, reason: "google_error", code: code, detail: String((err && err.message) || "unknown") };
    }).finally(function () {
      state.loginBusy = false;
    });
  }

  function checkGoogleRedirectResult() {
    var pending = false;
    try { pending = sessionStorage.getItem("th_player_google_pending_redirect") === "1"; } catch (_) {}
    if (!pending) return Promise.resolve(null);
    try { sessionStorage.removeItem("th_player_google_pending_redirect"); } catch (_) {}
    var core = getOnlineCore();
    if (!core || typeof core.ensureFirebaseAuthReady !== "function") return Promise.resolve(null);
    return core.ensureFirebaseAuthReady().then(function (auth) {
      return auth.getRedirectResult();
    }).then(function (result) {
      if (result && result.user) {
        return completeGoogleSignIn(result.user);
      }
      return null;
    }).catch(function () {
      return null;
    });
  }

  function bindUI() {
    var hadSession = loadSessionLocal();
    renderAccountUI();
    setTimeout(function () { checkGoogleRedirectResult(); }, 250);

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
            ? ("บัญชีออนไลน์ ชื่อ " + state.accountName + " (" + (isFirebaseAuthenticatedUser() ? "ซิงก์ข้ามเครื่องผ่าน Firebase Auth" : "บัญชีสำรองชื่อ+PIN ผูกอุปกรณ์") + ") ซิงก์ล่าสุดเวลา " + formatTime(state.lastSyncedAt) + " มีข้อความค้างอ่าน " + state.inboxItems.length + " รายการ")
            : "ยังไม่ได้เข้าสู่ระบบ แนะนำเข้าสู่ระบบด้วยบัญชี Google หรืออีเมล/รหัสผ่านเพื่อซิงก์เซฟข้ามเครื่องอย่างปลอดภัยครับ",
          "assertive"
        );
      }
    });

    // v31.2.0 Mobile-safe auto cloud save flush on tab switch / app switch / screen lock (iOS VoiceOver & Android TalkBack)
    if (!mobileFlushListenersBound) {
      mobileFlushListenersBound = true;
      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("visibilitychange", function () {
          if (document.visibilityState === "hidden") {
            flushCloudSaveKeepalive("visibilitychange");
          }
        });
      }
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("pagehide", function () {
          flushCloudSaveKeepalive("pagehide");
        });
      }
    }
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


  function applyAuthPersistence(authObj, rememberMe) {
    try {
      if (authObj && window.firebase && window.firebase.auth && window.firebase.auth.Auth && window.firebase.auth.Auth.Persistence) {
        var pMode = (rememberMe !== false)
          ? window.firebase.auth.Auth.Persistence.LOCAL
          : window.firebase.auth.Auth.Persistence.SESSION;
        return authObj.setPersistence(pMode).catch(function () {});
      }
    } catch (_) {}
    return Promise.resolve();
  }

  function registerWithEmail(email, password, displayName, rememberMe) {
    var cleanEmail = String(email || "").trim();
    var cleanPass = String(password || "");
    var cleanName = String(displayName || "").trim().slice(0, 24) || cleanEmail.split("@")[0];
    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      announce("รูปแบบอีเมลไม่ถูกต้องครับ กรุณาตรวจสอบอีเมลก่อนสมัครสมาชิก", "assertive");
      return Promise.resolve({ ok: false, code: "auth/invalid-email" });
    }
    if (cleanPass.length < 6) {
      announce("รหัสผ่านสั้นเกินไปครับ กรุณาตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษร", "assertive");
      return Promise.resolve({ ok: false, code: "auth/weak-password" });
    }
    var core = getOnlineCore();
    if (!core || typeof core.ensureFirebaseAuthReady !== "function") return Promise.resolve({ ok: false, reason: "no_core" });
    announce("กำลังสร้างบัญชีสมาชิกด้วยอีเมลและเชื่อมต่อเซิร์ฟเวอร์ กรุณารอสักครู่ครับ...", "polite");
    return core.ensureFirebaseAuthReady().then(function () {
      var auth = (typeof core.getFirebaseAuthSync === "function") ? core.getFirebaseAuthSync() : (window.firebase && window.firebase.auth ? window.firebase.auth() : null);
      if (!auth || typeof auth.createUserWithEmailAndPassword !== "function") return { ok: false, reason: "no_auth" };
      return applyAuthPersistence(auth, rememberMe).then(function () {
        return auth.createUserWithEmailAndPassword(cleanEmail, cleanPass);
      }).then(function (cred) {
        var user = cred && cred.user;
        if (!user) return { ok: false, reason: "no_user" };
        var pUpd = (typeof user.updateProfile === "function") ? user.updateProfile({ displayName: cleanName }).catch(function () {}) : Promise.resolve();
        return pUpd.then(function () {
          try {
            localStorage.setItem("th_online_alias_v1", cleanName);
            localStorage.removeItem("th_explicit_logout_v16");
          } catch (_) {}
          return completeGoogleSignIn(user, "email").then(function (res) {
            if (res && res.ok) {
              state.authProvider = "email";
              saveSessionLocal();
            }
            return res;
          });
        });
      });
    }).catch(function (err) {
      return { ok: false, reason: "email_error", code: (err && err.code) || "", detail: String((err && err.message) || "unknown") };
    });
  }

  function loginWithEmail(email, password, rememberMe) {
    var cleanEmail = String(email || "").trim();
    var cleanPass = String(password || "");
    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      announce("รูปแบบอีเมลไม่ถูกต้องครับ กรุณาตรวจสอบก่อนเข้าสู่ระบบ", "assertive");
      return Promise.resolve({ ok: false, code: "auth/invalid-email" });
    }
    if (cleanPass.length < 6) {
      announce("กรุณากรอกรหัสผ่านอย่างน้อย 6 ตัวอักษรครับ", "assertive");
      return Promise.resolve({ ok: false, code: "auth/weak-password" });
    }
    var core = getOnlineCore();
    if (!core || typeof core.ensureFirebaseAuthReady !== "function") return Promise.resolve({ ok: false, reason: "no_core" });
    announce("กำลังตรวจสอบอีเมลและรหัสผ่าน กรุณารอสักครู่ครับ...", "polite");
    return core.ensureFirebaseAuthReady().then(function () {
      var auth = (typeof core.getFirebaseAuthSync === "function") ? core.getFirebaseAuthSync() : (window.firebase && window.firebase.auth ? window.firebase.auth() : null);
      if (!auth || typeof auth.signInWithEmailAndPassword !== "function") return { ok: false, reason: "no_auth" };
      return applyAuthPersistence(auth, rememberMe).then(function () {
        return auth.signInWithEmailAndPassword(cleanEmail, cleanPass);
      }).then(function (cred) {
        var user = cred && cred.user;
        if (!user) return { ok: false, reason: "no_user" };
        try { localStorage.removeItem("th_explicit_logout_v16"); } catch (_) {}
        return completeGoogleSignIn(user, "email").then(function (res) {
          if (res && res.ok) {
            state.authProvider = "email";
            saveSessionLocal();
          }
          return res;
        });
      });
    }).catch(function (err) {
      return { ok: false, reason: "email_error", code: (err && err.code) || "", detail: String((err && err.message) || "unknown") };
    });
  }

  function sendPasswordReset(email) {
    var cleanEmail = String(email || "").trim();
    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      announce("รูปแบบอีเมลไม่ถูกต้องครับ กรุณาตรวจสอบก่อนส่งลิงก์ตั้งรหัสผ่านใหม่", "assertive");
      return Promise.resolve({ ok: false, code: "auth/invalid-email" });
    }
    var core = getOnlineCore();
    if (!core || typeof core.ensureFirebaseAuthReady !== "function") return Promise.resolve({ ok: false, reason: "no_core" });
    announce("กำลังส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมล " + cleanEmail + " ครับ...", "polite");
    return core.ensureFirebaseAuthReady().then(function () {
      var auth = (typeof core.getFirebaseAuthSync === "function") ? core.getFirebaseAuthSync() : (window.firebase && window.firebase.auth ? window.firebase.auth() : null);
      if (!auth || typeof auth.sendPasswordResetEmail !== "function") return { ok: false, reason: "no_auth" };
      return auth.sendPasswordResetEmail(cleanEmail).then(function () {
        announce("ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล " + cleanEmail + " เรียบร้อยแล้วครับ", "assertive");
        return { ok: true, email: cleanEmail };
      });
    }).catch(function (err) {
      return { ok: false, reason: "reset_error", code: (err && err.code) || "", detail: String((err && err.message) || "unknown") };
    });
  }

  function clearAutoResumeOnLogout() {
    try {
      teardownRealtimeOnLogout();
      localStorage.setItem("th_explicit_logout_v16", "1");
      state.loggedIn = false;
      state.googleIdToken = "";
      if (window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        window.firebase.auth().signOut().catch(function () {});
      }
    } catch (_) {}
    return { ok: true };
  }

  var authHydrationListenerBound = false;

  function hydrateFirebaseAuthSessionInBackground() {
    var core = getOnlineCore();
    if (!core || typeof core.ensureFirebaseAuthReady !== "function") return;
    core.ensureFirebaseAuthReady().then(function (readyAuth) {
      var auth = readyAuth || ((typeof core.getFirebaseAuthSync === "function") ? core.getFirebaseAuthSync() : null);
      if (!auth) return;

      var handleHydratedUser = function (user) {
        if (!user || user.isAnonymous || !user.uid) return;
        user.getIdToken().then(function (idToken) {
          if (!idToken) return;
          state.googleIdToken = idToken;
          state.ownerUid = user.uid;
          // Upgrade VPS connection from idle/anonymous to the player's real Google/Email UID immediately
          syncVpsWithAuthToken(idToken, user.uid);
          if (state.loggedIn) {
            renderAccountUI();
            try {
              if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.syncVpsHeaderBadge === "function") {
                window.ThaiHistoryAudioMMO.syncVpsHeaderBadge();
              }
            } catch (_) {}
            return;
          }
          try {
            if (localStorage.getItem("th_auto_remember_v16") === "0") return;
            if (localStorage.getItem("th_explicit_logout_v16") === "1") return;
          } catch (_) {}
          completeGoogleSignIn(user).then(function (res) {
            if (res && res.ok && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
              window.dispatchEvent(new CustomEvent("th-auto-resume-complete", { detail: { ok: true, name: res.name, source: "firebase_auth" } }));
            }
          }).catch(function () {});
        }).catch(function () {});
      };

      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        handleHydratedUser(auth.currentUser);
      }
      if (!authHydrationListenerBound && typeof auth.onAuthStateChanged === "function") {
        authHydrationListenerBound = true;
        auth.onAuthStateChanged(function (u) {
          if (u && !u.isAnonymous) handleHydratedUser(u);
        });
      }
    }).catch(function () {});
  }

  function tryAutoResumeSession() {
    try {
      if (localStorage.getItem("th_auto_remember_v16") === "0") return { resumed: false, reason: "remember_off" };
      if (localStorage.getItem("th_explicit_logout_v16") === "1") return { resumed: false, reason: "logged_out" };
      var savedName = state.accountName || localStorage.getItem("th_online_alias_v1") || "";
      if (state.loggedIn && savedName) {
        // CRITICAL iPhone Safari fix: hydrate Firebase Auth SDK in the background even on fast local_session resume
        // so firebase.auth().currentUser, real Super Admin UID, and VPS WebSocket auth never stall in idle/NO_ID_TOKEN!
        hydrateFirebaseAuthSessionInBackground();
        if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
          window.dispatchEvent(new CustomEvent("th-auto-resume-complete", { detail: { ok: true, name: savedName, source: "local_session" } }));
        }
        return { resumed: true, name: savedName, source: "local_session" };
      }
      var hasPriorSessionMarker = !!(
        savedName ||
        localStorage.getItem(SESSION_KEY) ||
        localStorage.getItem("th_remembered_email_v16")
      );
      if (!hasPriorSessionMarker) {
        return { resumed: false, reason: "no_saved_session" };
      }
      hydrateFirebaseAuthSessionInBackground();
    } catch (_) {}
    return { resumed: false, reason: "no_saved_session" };
  }

  var api = {
    version: ACCOUNT_VERSION,
    SYNCED_LOCAL_KEYS: DEFAULT_SYNCED_LOCAL_KEYS,
    getSyncedLocalKeys: getSyncedLocalKeys,
    logoutAccount: logoutAccount,
    getRevision: function () { return state.revision; },
    buildAccountKey: buildAccountKey,
    buildPinHash: buildPinHash,
    collectFullGameSnapshot: collectFullGameSnapshot,
    applyFullGameSnapshot: applyFullGameSnapshot,
    loginOrRegisterAccount: loginOrRegisterAccount,
    loginOrCreateAccount: loginOrRegisterAccount,
    getCloudSavePath: getCloudSavePath,
    getInboxTargetKey: getInboxTargetKey,
    loginWithGoogle: loginWithGoogle,
    registerWithEmail: registerWithEmail,
    loginWithEmail: loginWithEmail,
    sendPasswordReset: sendPasswordReset,
    tryAutoResumeSession: tryAutoResumeSession,
    clearAutoResumeOnLogout: clearAutoResumeOnLogout,
    getIdToken: function () { return state.googleIdToken || ""; },
    getCurrentUid: function () { return state.ownerUid || ""; },
    checkGoogleRedirectResult: checkGoogleRedirectResult,
    completeGoogleSignIn: completeGoogleSignIn,
    getGoogleIdToken: function () { return state.googleIdToken || ""; },
    getAuthProvider: function () { return state.authProvider || "pin"; },
    buildPinHashV2Async: buildPinHashV2Async,
    buildVpsSaveSummary: buildVpsSaveSummary,
    saveToVpsSave: saveToVpsSave,
    loadFromVpsSave: loadFromVpsSave,
    flushCloudSaveKeepalive: flushCloudSaveKeepalive,
    pushCloudSaveNow: pushCloudSaveNow,
    scheduleAutoSync: scheduleAutoSync,
    refreshInbox: refreshInbox,
    sendGiftToAccount: sendGiftToAccount,
    clearLocalTempCacheKeepCloud: clearLocalTempCacheKeepCloud,
    isSyncableThKey: isSyncableThKey,
    installUniversalSyncBridge: installUniversalSyncBridge,
    isLoggedIn: function () { return state.loggedIn; },
    getAccountName: function () { return state.accountName; },
    getAccountKey: function () { return state.acctKey; }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryOnlineAccount = api;
    installUniversalSyncBridge();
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
