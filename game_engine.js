/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 Modular Core Engine + Firebase Realtime) */
    (function () {
      "use strict";

      /* =========================================================
         1. GAMES FOR ALL ADAPTER & VERSIONING
         ========================================================= */
      window.GamesForAllAdapter = {
        gameId: "thai-history-life-through-time",
        devVersion: (window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.devVersion) || "14.18",
        publicVersion: "1.0",
        isPublicReleaseView: false,
        feedbackEmail: "",
        onGameStart: function (payload) {
          if (typeof window.onGames4AllStart === "function") {
            try { window.onGames4AllStart(payload); } catch (e) {}
          }
        },
        onScoreUpdate: function (payload) {
          if (typeof window.onGames4AllScore === "function") {
            try { window.onGames4AllScore(payload); } catch (e) {}
          }
        },
        onGameComplete: function (summary) {
          if (typeof window.onGames4AllComplete === "function") {
            try { window.onGames4AllComplete(summary); } catch (e) {}
          }
        },
        // จุดเชื่อมต่อเซิร์ฟเวอร์ห้องเล่นออนไลน์ของสมาคมฯ (Games for All / 1414Plus)
        joinOnlineRoom: function (roomCode, playerInfo) {
          if (typeof window.onGames4AllJoinRoom === "function") {
            try { return window.onGames4AllJoinRoom(roomCode, playerInfo); } catch (e) {}
          }
          return { connected: false, mode: "local-room-seed" };
        },
        broadcastRoomEvent: function (roomCode, eventPayload) {
          if (typeof window.onGames4AllRoomEvent === "function") {
            try { window.onGames4AllRoomEvent(roomCode, eventPayload); } catch (e) {}
          }
        },
        sendChatMessage: function (chatPayload) {
          if (typeof window.onGames4AllSendChat === "function") {
            try { return window.onGames4AllSendChat(chatPayload); } catch (e) {}
          }
          return { connected: false, mode: "local-preview" };
        },
        saveCloudSave: function (saveBundle) {
          if (typeof window.onGames4AllSaveCloud === "function") {
            try { return window.onGames4AllSaveCloud(saveBundle); } catch (e) {}
          }
          return { connected: false, mode: "local-browser" };
        },
        loadCloudSave: function () {
          if (typeof window.onGames4AllLoadCloud === "function") {
            try { return window.onGames4AllLoadCloud(); } catch (e) {}
          }
          return null;
        },
        submitLeaderboardScore: function (scorePayload) {
          if (typeof window.onGames4AllLeaderboard === "function") {
            try { return window.onGames4AllLeaderboard(scorePayload); } catch (e) {}
          }
          return { connected: false, mode: "local-only" };
        },
        receiveChatMessage: function (chatPayload) {
          if (typeof window.__receiveThaiHistoryChat === "function") {
            try { window.__receiveThaiHistoryChat(chatPayload); } catch (e) {}
          }
        }
      };

      /* =========================================================
         2. PRE-CONFIGURED 3D WEB AUDIO ENGINE (LEFT / FRONT / RIGHT)
         ========================================================= */
      var AudioEngine = window.AudioEngine;
      var WAR_SCENARIOS = window.WAR_SCENARIOS;
      var ERAS = window.ERAS;
      var buildSixLifeStages = window.buildSixLifeStages;

      /* =========================================================
         5. STATE, AUTO-SAVE, LEGACY & ARTIFACT CODEX
         ========================================================= */
      var AUTOSAVE_KEY = "th_life_autosave_v56";
      var LEGACY_KEY = "th_life_legacy_v56";
      var CODEX_KEY = "th_life_codex_v56";

      var state = {
        roomCode: "",
        roomSeed: 0,
        friendsMet: [],
        mode: "historical",
        eraIndex: 0,
        subEraIndex: 0,
        warIndex: 0,
        role: "",
        careerSkill: "ทักษะชีวิตทั่วไป",
        careerLevel: 1,
        figureName: "",
        name: "",
        gender: "หญิง",
        vision: "sighted",
        generation: 1,
        stageIndex: 0,
        health: 85,
        wealth: 25,
        wisdom: 15,
        supplies: 50,
        bond: 20,
        reputation: 10,
        bagItem: "",
        mapX: 0,
        mapY: 0,
        mapDir: 0,
        mapKeyboardOn: false,
        mapVisited: [],
        landDeeds: 1,
        restedThisStage: false,
        bankBalance: 0,
        houseLevel: 1,
        chestReserve: 0,
        married: false,
        childrenCount: 0,
        bagUsed: false,
        sessionArtifacts: [],
        missionsDone: 0,
        evidenceCheckedCount: 0,
        npcTalkedCount: 0,
        audioChallengesWon: 0,
        riftsCrossed: 0,
        diceUsedThisStage: false,
        culturalDoneThisStage: false,
        companionMetThisRun: false,
        portalRelic: "",
        traits: [],
        visitedUnesco: false,
        visitedBlindHistory: false,
        visitedLiterature: false,
        riddlesSolved: 0,
        farmedThisRun: false,
        culturedThisRun: false,
        tradedForeignThisRun: false, 
        quizScore: 0,
        historyLog: [],
        stages: [],
        legacy: [],
        codex: []
      };

      function safeStorageGet(key, fallback) {
        try {
          if (typeof localStorage === "undefined") return fallback;
          var val = localStorage.getItem(key);
          return val === null ? fallback : val;
        } catch (e) { return fallback; }
      }
      function safeStorageSet(key, value) {
        try {
          if (typeof localStorage === "undefined") return false;
          localStorage.setItem(key, value);
          return true;
        } catch (e) { return false; }
      }
      function safeStorageRemove(key) {
        try {
          if (typeof localStorage !== "undefined") localStorage.removeItem(key);
        } catch (e) {}
      }
      function safeJsonParse(raw, fallback) {
        if (!raw || typeof raw !== "string") return fallback;
        try {
          var parsed = JSON.parse(raw);
          return (parsed === null || parsed === undefined) ? fallback : parsed;
        } catch (e) { return fallback; }
      }
      function safeBind(id, eventName, handler) {
        var el = document.getElementById(id);
        if (el && typeof el.addEventListener === "function") {
          el.addEventListener(eventName, handler);
          return true;
        }
        return false;
      }
      function clampNum(v, minV, maxV, defV) {
        var n = Number(v);
        if (!isFinite(n)) return defV;
        if (n < minV) return minV;
        if (n > maxV) return maxV;
        return Math.round(n);
      }
      function sanitizeGameState() {
        if (!Array.isArray(state.legacy)) state.legacy = [];
        if (!Array.isArray(state.codex)) state.codex = [];
        if (!Array.isArray(state.stages)) state.stages = [];
        if (!Array.isArray(state.historyLog)) state.historyLog = [];
        if (!Array.isArray(state.sessionArtifacts)) state.sessionArtifacts = [];
        if (!Array.isArray(state.traits)) state.traits = [];
        if (!Array.isArray(state.visitedEventIds)) state.visitedEventIds = [];
        if (!Array.isArray(state.usedNpcs)) state.usedNpcs = [];
        if (!Array.isArray(state.animals)) state.animals = [];
        if (!Array.isArray(state.achievements)) state.achievements = [];
        state.eraIndex = clampNum(state.eraIndex, 0, Math.max(0, ERAS.length - 1), 0);
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var maxSub = (eraObj && Array.isArray(eraObj.subEras)) ? Math.max(0, eraObj.subEras.length - 1) : 0;
        state.subEraIndex = clampNum(state.subEraIndex, 0, maxSub, 0);
        state.warIndex = clampNum(state.warIndex, 0, Math.max(0, WAR_SCENARIOS.length - 1), 0);
        state.stageIndex = clampNum(state.stageIndex, 0, state.stages.length > 0 ? state.stages.length : 6, 0);
        state.health = clampNum(state.health, 0, 100, 80);
        state.wealth = clampNum(state.wealth, 0, 100, 50);
        state.wisdom = clampNum(state.wisdom, 0, 100, 50);
        state.supplies = clampNum(state.supplies, 0, 100, 60);
        state.bond = clampNum(state.bond, 0, 100, 50);
        state.reputation = clampNum(state.reputation, 0, 100, 50);
        state.careerLevel = clampNum(state.careerLevel, 1, 5, 1);
        state.generation = clampNum(state.generation, 1, 99, 1);
        state.mapX = clampNum(state.mapX, 0, 4, 0);
        state.mapY = clampNum(state.mapY, 0, 4, 0);
        state.mapDir = clampNum(state.mapDir, 0, 3, 0);
        state.landDeeds = clampNum(state.landDeeds, 0, 20, 1);
        state.bankBalance = clampNum(state.bankBalance, 0, 9999, 0);
        state.houseLevel = clampNum(state.houseLevel, 1, 3, 1);
        state.chestReserve = clampNum(state.chestReserve, 0, 9999, 0);
        state.married = !!state.married;
        state.childrenCount = clampNum(state.childrenCount, 0, 20, 0);
        if (!Array.isArray(state.mapVisited)) state.mapVisited = [];
        if (!state.name || typeof state.name !== "string") state.name = "นักเดินทาง";
        if (!state.role || typeof state.role !== "string") state.role = "ชาวบ้าน";
      }
      var VISUAL_PREFS_KEY = "thai_history_visual_prefs_v1";
      var VISUAL_THEMES = [
        { id: "dark", label: "โหมดมืดสบายตา", announceText: "โหมดมืดสบายตา พื้นกรมท่าเข้มตัวหนังสือขาวและปุ่มทอง" },
        { id: "thai-light", label: "โหมดสว่างไทยร่วมสมัย", announceText: "โหมดสว่างสไตล์ไทยร่วมสมัย พื้นครีมอ่อนตัวหนังสือเข้มเน้นสีแดงเลือดหมูและทอง เหมาะกับห้องเรียนและกลางวัน" },
        { id: "high-contrast", label: "คอนทราสต์สูงพิเศษ", announceText: "โหมดคอนทราสต์สูงพิเศษ พื้นดำสนิทตัวหนังสือขาวล้วนและขอบเหลืองสด สำหรับผู้มีสายตาเลือนราง" }
      ];
      var VISUAL_FONTS = [
        { id: "normal", label: "ปกติ", announceText: "ขนาดตัวอักษรปกติ 100 เปอร์เซ็นต์" },
        { id: "large", label: "ใหญ่", announceText: "ขนาดตัวอักษรใหญ่ 120 เปอร์เซ็นต์" },
        { id: "xlarge", label: "ใหญ่มาก", announceText: "ขนาดตัวอักษรใหญ่มาก 140 เปอร์เซ็นต์" }
      ];

      function getVisualPrefs() {
        var parsed = safeJsonParse(safeStorageGet(VISUAL_PREFS_KEY, ""), null);
        var theme = (parsed && parsed.theme) ? String(parsed.theme) : "dark";
        var fontSize = (parsed && parsed.fontSize) ? String(parsed.fontSize) : "normal";
        var validTheme = VISUAL_THEMES.some(function (t) { return t.id === theme; }) ? theme : "dark";
        var validFont = VISUAL_FONTS.some(function (f) { return f.id === fontSize; }) ? fontSize : "normal";
        return { theme: validTheme, fontSize: validFont };
      }

      function applyVisualPrefs(prefs) {
        var p = prefs || getVisualPrefs();
        if (document.documentElement) {
          document.documentElement.setAttribute("data-theme", p.theme);
          document.documentElement.setAttribute("data-font-size", p.fontSize);
        }
        var themeObj = VISUAL_THEMES[0];
        for (var i = 0; i < VISUAL_THEMES.length; i++) {
          if (VISUAL_THEMES[i].id === p.theme) { themeObj = VISUAL_THEMES[i]; break; }
        }
        var fontObj = VISUAL_FONTS[0];
        for (var j = 0; j < VISUAL_FONTS.length; j++) {
          if (VISUAL_FONTS[j].id === p.fontSize) { fontObj = VISUAL_FONTS[j]; break; }
        }
        var btnTheme = document.getElementById("btn-cycle-theme");
        if (btnTheme) {
          btnTheme.textContent = "ธีมสี: " + themeObj.label + " (แตะเปลี่ยน)";
        }
        var btnFont = document.getElementById("btn-cycle-font");
        if (btnFont) {
          btnFont.textContent = "ขนาดอักษร: " + fontObj.label + " (แตะเปลี่ยน)";
        }
        return { themeObj: themeObj, fontObj: fontObj };
      }

      function saveVisualPrefs(prefs) {
        safeStorageSet(VISUAL_PREFS_KEY, JSON.stringify({ theme: prefs.theme, fontSize: prefs.fontSize }));
        return applyVisualPrefs(prefs);
      }

      function fetchWithTimeout(url, timeoutMs) {
        if (typeof AbortController !== "undefined" && typeof fetch === "function") {
          var ctrl = new AbortController();
          var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 8000);
          return fetch(url, { signal: ctrl.signal }).then(function (res) {
            clearTimeout(timer);
            return res;
          }, function (err) {
            clearTimeout(timer);
            throw err;
          });
        }
        return fetch(url);
      }

      var rawLegacy = safeStorageGet(LEGACY_KEY, "[]");
      var parsedLegacy = safeJsonParse(rawLegacy, null);
      if (!Array.isArray(parsedLegacy)) {
        state.legacy = [];
        if (rawLegacy !== "[]") safeStorageRemove(LEGACY_KEY);
      } else {
        state.legacy = parsedLegacy;
      }

      var rawCodex = safeStorageGet(CODEX_KEY, "[]");
      var parsedCodex = safeJsonParse(rawCodex, null);
      if (!Array.isArray(parsedCodex)) {
        state.codex = [];
        if (rawCodex !== "[]") safeStorageRemove(CODEX_KEY);
      } else {
        state.codex = parsedCodex;
      }

      var elMode = document.getElementById("select-mode");
      var elEra = document.getElementById("select-era");
      var elSubEra = document.getElementById("select-subera");
      var elRole = document.getElementById("select-role");
      var elFigure = document.getElementById("select-figure");
      var elWar = document.getElementById("select-war");
      var elWarRole = document.getElementById("select-war-role");
      var elName = document.getElementById("input-name");
      var elGender = document.getElementById("select-gender");
      var elVision = document.getElementById("select-vision");
      var srLive = document.getElementById("sr-live");
      var srLiveAssertive = document.getElementById("sr-live-assertive");

      var announceTimer = null;
      var srLiveAssertiveB = document.getElementById("sr-live-assertive-b");
      var __srAssertiveToggle = false;
      window.__thLastAnnouncement = "";
      var __srLastSent = { polite: "", assertive: "", result: "", modal: "" };
      var __srLastTime = { polite: 0, assertive: 0, result: 0, modal: 0 };
      var __srClearTimers = { polite: null, assertive: null, result: null, modal: null };
      var __srResultLockUntil = 0;
      var __srLastKeyAt = 0;
      var __srIsIOS = (typeof navigator !== "undefined") && (/iPad|iPhone|iPod/i.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1));

      window.thNotifyKeyInput = function () {
        __srLastKeyAt = Date.now();
      };
      window.thClearLiveRegions = function () {
        __srResultLockUntil = 0;
        clearTimeout(announceTimer);
        ["polite", "assertive", "result", "modal"].forEach(function (k) {
          if (__srClearTimers[k]) { clearTimeout(__srClearTimers[k]); __srClearTimers[k] = null; }
        });
        [srLive, srLiveAssertive, srLiveAssertiveB, document.getElementById("sr-live-result"), document.getElementById("th-dialog-live")].forEach(function (el) {
          if (el) el.textContent = "";
        });
      };

      var __thSpeechHistory = [];
      function recordSpeechHistory(msg, prio) {
        if (!msg || msg.indexOf("ฟังซ้ำ:") === 0) return;
        if (__thSpeechHistory.length && __thSpeechHistory[__thSpeechHistory.length - 1].text === msg) return;
        __thSpeechHistory.push({ text: msg, priority: prio || "polite", ts: Date.now() });
        if (__thSpeechHistory.length > 10) __thSpeechHistory.shift();
      }
      window.announce = function (t, p) { return announce(t, p); };
      window.ThaiHistorySpeechHistory = {
        getAll: function () { return __thSpeechHistory.slice(); },
        getLast: function () { return __thSpeechHistory.length ? __thSpeechHistory[__thSpeechHistory.length - 1] : null; },
        clear: function () { __thSpeechHistory = []; return true; },
        replay: function (offsetFromEnd) {
          var idx = __thSpeechHistory.length - 1 - Math.max(0, Number(offsetFromEnd) || 0);
          var item = __thSpeechHistory[idx];
          if (!item) {
            announce("ยังไม่มีประวัติคำประกาศให้ฟังซ้ำครับ", "assertive");
            return false;
          }
          announce("ฟังซ้ำ: " + item.text, "assertive");
          return item.text;
        }
      };
      document.addEventListener("keydown", function (ev) {
        if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
        var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : "";
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        if (String(ev.key || "").toLowerCase() === "r") {
          ev.preventDefault();
          if (ev.shiftKey) {
            var recent = __thSpeechHistory.slice(-3).map(function (x, i) { return (i + 1) + ". " + x.text; }).join(" | ");
            announce(recent ? ("ฟังซ้ำ: ล่าสุด " + recent) : "ยังไม่มีประวัติคำประกาศให้ฟังซ้ำครับ", "assertive");
          } else {
            window.ThaiHistorySpeechHistory.replay(0);
          }
        }
      });

      function announce(text, priority) {
        if (!text) return;
        var msg = (typeof window.thApplyPoliteParticle === "function") ? window.thApplyPoliteParticle(String(text)) : String(text);
        if (typeof window.__thPushMessageLog === "function") { try { window.__thPushMessageLog(msg); } catch (_) {} }
        window.__thLastAnnouncement = msg;
        recordSpeechHistory(msg, priority);

        var now = Date.now();
        var prio = (priority === "result" || priority === "assertive" || priority === "emergency") ? priority : "polite";
        if (prio === "polite" && now < __srResultLockUntil) return;
        if (prio === "result") {
          __srResultLockUntil = now + 1500;
          if (window.AudioEngine && typeof window.AudioEngine.duckMusic === "function") window.AudioEngine.duckMusic(1400, 0.25);
        } else if (prio === "assertive" || prio === "emergency") {
          if (window.AudioEngine && typeof window.AudioEngine.duckMusic === "function") window.AudioEngine.duckMusic(800, 0.35);
        }

        // Consolidated 2-channel live regions (#sr-live polite + #sr-live-assertive strictly for emergencies/urgent)
        var isEmergency = (prio === "emergency") || (prio === "assertive" && /(บอสโลกกำลัง|ระวัง!|อันตราย|เตือนภัย|หลบเดี๋ยวนี้|กด\s*G|เหลือ\s*(?:15|10|5|3|2|1)\s*วินาที|ผิดพลาด|ไม่สำเร็จ|หมดเวลา|ฉุกเฉิน|พลังงานต่ำ|หิวจัด|เลือดเหลือน้อย|ฟังซ้ำ|บันทึกและออกจากเกม)/.test(msg));
        var slotKey = isEmergency ? "assertive" : "polite";
        var minGap = (slotKey === "polite") ? 220 : 80;
        if (__srLastSent[slotKey] === msg && (now - __srLastTime[slotKey]) < 2500 && !isEmergency) return;
        if ((now - __srLastTime[slotKey]) < minGap && prio === "polite") return;
        __srLastSent[slotKey] = msg;
        __srLastTime[slotKey] = now;

        var target = isEmergency ? (srLiveAssertive || srLive) : (srLive || srLiveAssertive);
        var other = (target === srLiveAssertive) ? srLive : srLiveAssertive;
        if (!target) return;
        if (other && other !== target) other.textContent = "";

        var sinceKey = now - __srLastKeyAt;
        var waitMs = (isEmergency && sinceKey < 220) ? Math.max(80, 220 - sinceKey) : (isEmergency ? 40 : 90);
        clearTimeout(announceTimer);
        announceTimer = setTimeout(function () {
          target.textContent = "";
          setTimeout(function () {
            target.textContent = msg;
            if (__srClearTimers[slotKey]) clearTimeout(__srClearTimers[slotKey]);
            var clearDelay = (__srIsIOS && slotKey === "polite") ? 450 : 1000;
            __srClearTimers[slotKey] = setTimeout(function () {
              if (target.textContent === msg) target.textContent = "";
              __srClearTimers[slotKey] = null;
            }, clearDelay);
          }, 30);
        }, waitMs);
      }
      window.announceSR = announce;
      window.repeatLastAnnouncement = function () {
        var msg = window.__thLastAnnouncement;
        if (!msg) {
          var activeHeading = document.querySelector("section.screen:not(.hidden) h2");
          msg = activeHeading ? ("หน้าปัจจุบัน: " + activeHeading.textContent.trim()) : "อยู่ในหน้าหลักของเกมประวัติศาสตร์ไทยครับ";
        }
        announce(msg, "assertive");
        return msg;
      };

      // === Central Save Manager (v12.1) - Unified registry of ALL module keys ===
      window.ThaiHistorySaveManager = (function () {
        var REGISTRY = [
          { field: "autosave", key: "th_life_autosave_v56", maxLen: 80000, type: "json_or_empty" },
          { field: "legacy", key: "th_life_legacy_v56", maxLen: 50000, type: "json" },
          { field: "codex", key: "th_life_codex_v56", maxLen: 50000, type: "json" },
          { field: "npcMemory", key: "th_history_npc_memory_v12", maxLen: 50000, type: "json" },
          { field: "social5", key: "th_social5_progress_v1", maxLen: 30000, type: "json" },
          { field: "thailang", key: "th_history_thailang_scores_v11_3", maxLen: 30000, type: "json" },
          { field: "passport", key: "th_world_passport_v10", maxLen: 50000, type: "json" },
          { field: "relics", key: "th_time_relics_v1", maxLen: 30000, type: "json" },
          { field: "endings", key: "th_unlocked_endings_v1", maxLen: 30000, type: "json" },
          { field: "coopStats", key: "th_coop_stats_v12_1", maxLen: 30000, type: "json" },
          { field: "guild", key: "th_my_guild_v1", maxLen: 40, type: "string" },
          { field: "singleKeyPref", key: "th_single_key_enabled_v70", maxLen: 2, type: "flag" },
          { field: "visualPrefs", key: "th_visual_prefs_v1", maxLen: 2000, type: "json" },
          { field: "a11yPrefs", key: "th_a11y_prefs_v12", maxLen: 2000, type: "json" },
          { field: "compactPortal", key: "th_compact_portal_v12", maxLen: 2, type: "flag" },
          { field: "hapticsEnabled", key: "th_haptics_enabled_v13_0", maxLen: 2, type: "flag" },
          { field: "voiceMode", key: "th_voice_mode_v12_2", maxLen: 8, type: "text" },
          { field: "chronicleStreak", key: "th_chronicle_streak_v12_3", maxLen: 4000, type: "json" },
          { field: "politeParticle", key: "th_polite_particle_v12_4", maxLen: 12, type: "text" },
          { field: "placeStamps", key: "th_place_stamps_v12_4", maxLen: 6000, type: "json" },
          { field: "rpgProgress", key: "th_historical_rpg_v13_3", maxLen: 10000, type: "json" },
          { field: "historicalDex", key: "th_historical_dex_v13_2", maxLen: 20000, type: "json" },
          { field: "ttsRate", key: "th_tts_rate_v13_0", maxLen: 10, type: "text" }
        ];
        function isValidJson(raw, maxLen) {
          if (typeof raw !== "string" || raw.length > maxLen) return false;
          if (!raw.trim()) return true;
          try { JSON.parse(raw); return true; } catch (e) { return false; }
        }
        function exportBundle(alias) {
          var bundle = { version: (window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.devVersion) || "19.1.0", alias: alias || "นักเดินทางนิรนาม", ts: Date.now(), modulesIncluded: [] };
          REGISTRY.forEach(function (spec) {
            var val = "";
            try { val = localStorage.getItem(spec.key) || ""; } catch (e) {}
            bundle[spec.field] = val;
            if (val) bundle.modulesIncluded.push(spec.field);
          });
          bundle.moduleCount = bundle.modulesIncluded.length;
          bundle.totalRegistryCount = REGISTRY.length;
          return bundle;
        }
        function importBundle(data) {
          var restored = [];
          if (!data || typeof data !== "object") return { ok: false, restored: restored, total: REGISTRY.length };
          REGISTRY.forEach(function (spec) {
            if (!(spec.field in data)) return;
            var val = data[spec.field];
            if (typeof val !== "string") return;
            if (spec.type === "flag") {
              if (val === "0" || val === "1") {
                try { localStorage.setItem(spec.key, val); restored.push(spec.field); } catch (e) {}
              }
            } else if (spec.type === "string" || spec.type === "text") {
              if (val.length <= spec.maxLen) {
                try { localStorage.setItem(spec.key, val); restored.push(spec.field); } catch (e) {}
              }
            } else if (isValidJson(val, spec.maxLen)) {
              if (val.trim()) {
                try { localStorage.setItem(spec.key, val); restored.push(spec.field); } catch (e) {}
              }
            }
          });
          return { ok: true, restored: restored, total: REGISTRY.length };
        }
        return {
          registry: REGISTRY,
          exportBundle: exportBundle,
          importBundle: importBundle
        };
      })();

      // === Global WAI-ARIA Tablist Controller (Roving tabindex + ArrowLeft/Right/Home/End) ===
      function initAccessibleTablists() {
        var lists = document.querySelectorAll('[role="tablist"]');
        for (var i = 0; i < lists.length; i++) {
          (function (tablist) {
            if (tablist.getAttribute("data-aria-tabs-init") === "1") return;
            tablist.setAttribute("data-aria-tabs-init", "1");
            function syncRovingTabIndex() {
              var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
              var hasSelected = false;
              tabs.forEach(function (t) {
                var sel = t.getAttribute("aria-selected") === "true";
                if (sel) hasSelected = true;
                t.setAttribute("tabindex", sel ? "0" : "-1");
              });
              if (!hasSelected && tabs.length > 0) {
                tabs[0].setAttribute("tabindex", "0");
              }
            }
            syncRovingTabIndex();
            tablist.addEventListener("click", function () {
              setTimeout(syncRovingTabIndex, 0);
            });
            tablist.addEventListener("keydown", function (ev) {
              var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
              if (!tabs.length) return;
              var idx = tabs.indexOf(document.activeElement);
              if (idx === -1) return;
              var nextIdx = idx;
              if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
                nextIdx = (idx + 1) % tabs.length;
              } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
                nextIdx = (idx - 1 + tabs.length) % tabs.length;
              } else if (ev.key === "Home") {
                nextIdx = 0;
              } else if (ev.key === "End") {
                nextIdx = tabs.length - 1;
              } else {
                return;
              }
              ev.preventDefault();
              tabs.forEach(function (t, j) { t.setAttribute("tabindex", j === nextIdx ? "0" : "-1"); });
              tabs[nextIdx].focus();
              tabs[nextIdx].click();
              setTimeout(syncRovingTabIndex, 0);
            });
          })(lists[i]);
        }
      }
      setTimeout(initAccessibleTablists, 0);

      // === TAB Games for All Portal Integration & Compact First-Screen Mode (v12.1) ===
      function initTabPortalIntegration() {
        var portalLink = document.getElementById("link-games4all-portal");
        if (portalLink) {
          var isTabHost = false;
          try {
            var host = (window.location && window.location.hostname || "").toLowerCase();
            var path = (window.location && window.location.pathname || "").toLowerCase();
            isTabHost = (host.indexOf("tabgroup.tab.or.th") !== -1) || (path.indexOf("/games4all/") !== -1);
          } catch (_) {}
          if (isTabHost) {
            portalLink.setAttribute("href", "../index.html");
            portalLink.removeAttribute("target");
            portalLink.textContent = "กลับสู่ชุมชน";
          } else {
            portalLink.setAttribute("href", "https://tabgroup.tab.or.th/games4all/");
            portalLink.setAttribute("target", "_blank");
            portalLink.setAttribute("rel", "noopener noreferrer");
            portalLink.textContent = "กลับสู่ชุมชน";
          }
        }
        var compactBtn = null;
        function applyCompactPortal(on) {
          if (document.body) document.body.classList.toggle("th-simple-menu", !!on);
          var strip = document.getElementById("online-status-strip");
          if (strip) strip.classList.toggle("hidden", !!on);
          var startSec = document.getElementById("screen-start");
          if (startSec && on) {
            var dets = startSec.querySelectorAll("details");
            for (var d = 0; d < dets.length; d++) dets[d].open = false;
          }
          if (compactBtn) {
            compactBtn.setAttribute("aria-pressed", on ? "true" : "false");
            compactBtn.textContent = on
              ? "โหมดเมนูเข้าใจง่าย: เปิดอยู่ (กดเพื่อแสดงเมนูครบทุกหมวด)"
              : "โหมดเมนูครบทุกหมวด: เปิดอยู่ (กดเพื่อย่อเป็นเมนูเข้าใจง่าย)";
          }
        }
        var savedCompact = true;
        try {
          var rawCompact = localStorage.getItem("th_compact_portal_v12");
          if (rawCompact === "0") savedCompact = false;
          else savedCompact = true;
        } catch (_) {}
        applyCompactPortal(savedCompact);
        if (compactBtn) {
          compactBtn.addEventListener("click", function () {
            savedCompact = !savedCompact;
            try { localStorage.setItem("th_compact_portal_v12", savedCompact ? "1" : "0"); } catch (_) {}
            applyCompactPortal(savedCompact);
            announce(savedCompact
              ? "เปิดโหมดเมนูเข้าใจง่ายแล้ว แสดงเฉพาะ 4 เมนูหลักเพื่อให้เริ่มเล่นได้ทันที"
              : "แสดงเมนูเสริมและคลังความรู้ครบทุกหมวดแล้วครับ", "assertive");
          });
        }
      }
      setTimeout(initTabPortalIntegration, 0);

      function saveAutoState() {
        try {
          sanitizeGameState();
          var payload = {
            mode: state.mode, eraIndex: state.eraIndex, subEraIndex: state.subEraIndex, warIndex: state.warIndex,
            role: state.role, careerSkill: state.careerSkill, careerLevel: state.careerLevel,
            figureName: state.figureName, name: state.name, gender: state.gender, vision: state.vision,
            generation: state.generation, stageIndex: state.stageIndex, health: state.health, wealth: state.wealth,
            wisdom: state.wisdom, supplies: state.supplies, bond: state.bond, reputation: state.reputation,
            bagItem: state.bagItem, bagUsed: state.bagUsed, sessionArtifacts: state.sessionArtifacts,
            missionsDone: state.missionsDone, evidenceCheckedCount: state.evidenceCheckedCount,
            npcTalkedCount: state.npcTalkedCount, audioChallengesWon: state.audioChallengesWon,
            historyLog: state.historyLog, traits: state.traits, visitedEventIds: state.visitedEventIds,
            usedNpcs: state.usedNpcs, activeCompanion: state.activeCompanion,
            animals: state.animals, riddleSolved: state.riddleSolved, achievements: state.achievements,
            mapX: state.mapX, mapY: state.mapY, mapDir: state.mapDir, mapVisited: state.mapVisited,
            landDeeds: state.landDeeds, bankBalance: state.bankBalance, houseLevel: state.houseLevel, chestReserve: state.chestReserve, married: state.married, childrenCount: state.childrenCount
          };
          if (isStartingNewGame) return false;
          return safeStorageSet(AUTOSAVE_KEY, JSON.stringify(payload));
        } catch (e) { return false; }
      }

      var isStartingNewGame = false;

      function clearAutoSave() {
        safeStorageRemove(AUTOSAVE_KEY);
      }

      function setElVisibilityA11y(el, visible) {
        if (!el) return;
        if (visible) {
          el.classList.remove("hidden");
          el.hidden = false;
          el.setAttribute("aria-hidden", "false");
        } else {
          el.classList.add("hidden");
          el.hidden = true;
          el.setAttribute("aria-hidden", "true");
        }
      }

      function inspectAutoSaveState() {
        var raw = safeStorageGet(AUTOSAVE_KEY, "");
        if (!raw) {
          return { status: "none", raw: "", saved: null, summary: "" };
        }
        var saved = safeJsonParse(raw, null);
        if (saved && typeof saved === "object" && saved.name && typeof saved.stageIndex === "number" && isFinite(saved.stageIndex)) {
          var eraLabel = "";
          try {
            var eObj = (typeof saved.eraIndex === "number" && ERAS[saved.eraIndex]) ? ERAS[saved.eraIndex] : null;
            if (eObj && eObj.name) eraLabel = "ยุค: " + eObj.name + " | ";
          } catch (_) {}
          var summary = eraLabel + "ตัวละคร: " + saved.name + " | บทบาท: " + (saved.role || "ชาวบ้าน") + " | ความก้าวหน้าช่วงที่ " + (clampNum(saved.stageIndex, 0, 5, 0) + 1);
          return { status: "valid", raw: raw, saved: saved, summary: summary };
        }
        return {
          status: "corrupt",
          raw: raw,
          saved: null,
          summary: "พบข้อมูลบันทึกเดิมที่ไม่สมบูรณ์และอาจกู้คืนไม่ได้"
        };
      }

      function checkAutoSaveBanner() {
        try {
          var info = inspectAutoSaveState();
          var descEl = document.getElementById("autosave-desc");
          var boxEl = document.getElementById("autosave-box");
          var corruptBoxEl = document.getElementById("autosave-corrupt-box");
          if (info.status === "valid") {
            if (descEl) descEl.textContent = info.summary;
            setElVisibilityA11y(boxEl, true);
            setElVisibilityA11y(corruptBoxEl, false);
          } else if (info.status === "corrupt") {
            setElVisibilityA11y(boxEl, false);
            setElVisibilityA11y(corruptBoxEl, true);
          } else {
            setElVisibilityA11y(boxEl, false);
            setElVisibilityA11y(corruptBoxEl, false);
          }
          return info;
        } catch (e) {
          return { status: "none", raw: "", saved: null, summary: "" };
        }
      }

      function populateSetupSelectors() {
        elEra.innerHTML = "";
        ERAS.forEach(function (era, idx) {
          var opt = document.createElement("option");
          opt.value = String(idx);
          opt.textContent = era.name;
          elEra.appendChild(opt);
        });
        populateSubEraOptions();

        elWar.innerHTML = "";
        WAR_SCENARIOS.forEach(function (w, idx) {
          var opt = document.createElement("option");
          opt.value = String(idx);
          opt.textContent = w.name;
          elWar.appendChild(opt);
        });
        updateWarNote();
        updateModeAndSubEraUI();
      }

      function populateSubEraOptions() {
        var eraIdx = parseInt(elEra.value, 10) || 0;
        var era = ERAS[eraIdx];
        elSubEra.innerHTML = "";
        era.subEras.forEach(function (sub, idx) {
          var opt = document.createElement("option");
          opt.value = String(idx);
          opt.textContent = sub.name;
          elSubEra.appendChild(opt);
        });
        updateModeAndSubEraUI();
      }

      function updateWarNote() {
        var w = WAR_SCENARIOS[parseInt(elWar.value, 10) || 0];
        document.getElementById("war-note").textContent = w ? (w.note + " | สกุลเงิน: " + w.currency) : "";
      }

      function updateModeAndSubEraUI() {
        var mode = elMode.value;
        var isWar = mode === "war";
        document.getElementById("life-setup-group").classList.toggle("hidden", isWar);
        document.getElementById("war-setup-group").classList.toggle("hidden", !isWar);
        if (isWar) return;

        var eraIdx = parseInt(elEra.value, 10) || 0;
        var subIdx = parseInt(elSubEra.value, 10) || 0;
        var sub = ERAS[eraIdx].subEras[subIdx] || ERAS[eraIdx].subEras[0];

        document.getElementById("era-note").textContent = sub.note + " | สกุลเงิน: " + sub.currency;

        elRole.innerHTML = "";
        sub.roles.forEach(function (r) {
          var skillName = (sub.careerMap && sub.careerMap[r]) ? " (" + sub.careerMap[r] + ")" : "";
          var opt = document.createElement("option");
          opt.value = r;
          opt.textContent = r + skillName;
          elRole.appendChild(opt);
        });

        var isFigure = mode === "figure";
        document.getElementById("figure-row").classList.toggle("hidden", !isFigure);
        document.getElementById("role-row").classList.toggle("hidden", isFigure);

        elFigure.innerHTML = "";
        if (sub.figures && sub.figures.length > 0) {
          sub.figures.forEach(function (f) {
            var opt = document.createElement("option");
            opt.value = f.name;
            opt.textContent = f.name + " (" + f.bio + ")";
            elFigure.appendChild(opt);
          });
        }
      }

      elMode.addEventListener("change", updateModeAndSubEraUI);
      function triggerSetupEraAudioPreview() {
        try {
          var mode = elMode ? elMode.value : "historical";
          if (mode === "war") {
            AudioEngine.previewEraAtmosphere("war", "");
          } else if (elEra && elSubEra) {
            var eraIdx = parseInt(elEra.value, 10) || 0;
            var subIdx = parseInt(elSubEra.value, 10) || 0;
            var subObj = (ERAS[eraIdx] && ERAS[eraIdx].subEras && ERAS[eraIdx].subEras[subIdx]) ? ERAS[eraIdx].subEras[subIdx] : null;
            var eid = subObj ? String(subObj.id || "") : "";
            var prof = eid.indexOf("present") === 0 ? "modern" : (eid.indexOf("ayutthaya") === 0 || eid === "r1-r3") ? "market" : "rural";
            AudioEngine.previewEraAtmosphere(prof, eid);
          }
        } catch (e) {}
      }
      elEra.addEventListener("change", function () { populateSubEraOptions(); triggerSetupEraAudioPreview(); });
      elSubEra.addEventListener("change", function () { updateModeAndSubEraUI(); triggerSetupEraAudioPreview(); });
      elWar.addEventListener("change", function () { updateWarNote(); triggerSetupEraAudioPreview(); });

      var screenBeforeSub = "screen-start";
      var SCREEN_TITLES_WCAG = {
        "screen-start": "หน้าแรก",
        "screen-play": "กำลังเล่น",
        "screen-summary": "สรุปผลชีวิตและการเรียนรู้",
        "screen-legacy": "ทำเนียบตระกูลและโบราณวัตถุ",
        "screen-glossary": "คลังคำศัพท์ยุคเก่า",
        "screen-help": "คู่มือการเล่นและคีย์ลัด",
        "screen-unesco": "มรดกไทยระดับโลก UNESCO",
        "screen-blind-history": "ประวัติการศึกษาคนตาบอดไทยและโลก",
        "screen-timeline": "ไทม์ไลน์ประวัติศาสตร์ไทย 12 ยุค",
        "screen-literature": "คลังวรรณคดีและภาษาไทย",
        "screen-tech": "คลังเทคโนโลยี นวัตกรรม และอุตสาหกรรมไทย",
        "screen-buddhism": "คลังพระพุทธศาสนา พระไตรปิฎก และการบวช",
        "screen-society": "คลังกฎหมาย เงินตรา การแพทย์ กีฬา-มหรสพ และพหุวัฒนธรรม 4 ภาค",
        "screen-governance": "ความปลอดภัย ข้อมูลส่วนบุคคล ลิขสิทธิ์ การใช้ AI และการสำรองข้อมูล",
        "screen-matching-game": "มินิเกมจับคู่ประวัติศาสตร์ไทยกับยุคสมัย (10 คู่)",
        "screen-world-gps": "นักสำรวจโลก GPS สังคมศึกษา ศาสนา วัฒนธรรม และประวัติการเรียนรู้",
        "screen-feedback": "ส่งข้อเสนอแนะ",
        "screen-daily-challenge": "ภารกิจท้าทายประวัติศาสตร์ประจำวัน",
        "screen-online-hub": "ศูนย์กลางออนไลน์ 30 ระบบ"
      };
      function showScreen(screenId, focusId) {
        if (window.ThaiHistoryNav && typeof window.ThaiHistoryNav.dismissBlockingOverlays === "function") {
          window.ThaiHistoryNav.dismissBlockingOverlays();
        } else {
          try {
            if (window.TH_TOWN_FLOW && typeof window.TH_TOWN_FLOW.closeTownDrawer === "function") window.TH_TOWN_FLOW.closeTownDrawer(false);
            var lwM = document.getElementById("lw-modal");
            if (lwM && lwM.style && lwM.style.display === "block" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") {
              window.ThaiHistoryLivingWorld.closeWorld();
            }
            if (window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.clearAll === "function") {
              window.ThaiHistoryModalInert.clearAll();
            }
          } catch (_) {}
        }
        document.querySelectorAll(".screen").forEach(function (s) {
          s.classList.add("hidden");
          s.hidden = true;
          s.setAttribute("aria-hidden", "true");
        });
        var target = document.getElementById(screenId);
        if (target) {
          target.classList.remove("hidden");
          target.hidden = false;
          target.setAttribute("aria-hidden", "false");
        }
        var tName = SCREEN_TITLES_WCAG[screenId] || "ประวัติศาสตร์ไทย";
        if (screenId !== "screen-play" && typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true);
        try { document.title = tName + " | THAI HISTORY – LIFE THROUGH TIME (v" + ((window.GamesForAllAdapter && window.GamesForAllAdapter.devVersion) || "34.1.0") + ")"; } catch (e) {}
        if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") {
          window.ThaiHistoryUD.refreshTouchBarVisibility();
        }
        if (focusId) {
          var fEl = document.getElementById(focusId);
          if (fEl && typeof fEl.focus === "function") fEl.focus();
        } else if (target) {
          var autoH = target.querySelector("h2, h1");
          if (autoH) {
            if (!autoH.hasAttribute("tabindex")) autoH.setAttribute("tabindex", "-1");
            try { autoH.focus(); } catch (_) {}
          }
        }
      }

      function getCurrentContextObj() {
        if (state.mode === "war") return WAR_SCENARIOS[state.warIndex] || WAR_SCENARIOS[0];
        return ERAS[state.eraIndex].subEras[state.subEraIndex];
      }

      function getHistoricalRankLabel() {
        var ctxObj = getCurrentContextObj();
        var id = ctxObj.id || "";
        var rep = state.reputation || 0;
        var wis = state.wisdom || 0;
        var scoreMix = rep + Math.floor(wis / 3);

        if (id.indexOf("sukhothai") === 0) {
          if (state.mode === "figure") return "พ่อขุน / ผู้นำเมืองสุโขทัย (ยังไม่มีระบบศักดินาไร่แบบอยุธยา)";
          if (scoreMix >= 55) return "ขุน / ผู้ใหญ่ในเมือง (ยังไม่มีระบบศักดินาไร่แบบอยุธยา)";
          return "ไพร่ฟ้าหน้าใส (สุโขทัยยังไม่มีระบบทำเนียบศักดินา)";
        }
        if (id === "r6-2540" || id === "present-2569") {
          if (scoreMix >= 65) return "ผู้ทรงคุณวุฒิ / ผู้นำสังคมยุคใหม่ (ยกเลิกบรรดาศักดิ์หลัง พ.ศ. 2475)";
          if (scoreMix >= 40) return "ข้าราชการ / ผู้เชี่ยวชาญสายอาชีพ";
          return "พลเมือง / ประชาชนเสรี";
        }
        // Ayutthaya -> Thonburi -> R1-R5 Sakdina System
        if (state.mode === "war") {
          if (scoreMix >= 65) return "พระยา / แม่ทัพใหญ่ (ศักดินา 5,000–10,000 ไร่)";
          if (scoreMix >= 45) return "หลวง / นายกองร้อย (คุม 100 คน, ศักดินา 1,000 ไร่)";
          if (scoreMix >= 30) return "ขุน / นายซาว-นายห้าสิบ (ศักดินา 400–600 ไร่)";
          return "ไพร่พล / นายสิบ (คุม 10 คน, ศักดินา 25–30 ไร่)";
        }
        if (scoreMix >= 85) return "สมเด็จเจ้าพระยา / เจ้าพระยา (ศักดินา 10,000 ไร่ - พระยานาหมื่น)";
        if (scoreMix >= 70) return "พระยา / ออกญา (ศักดินา 5,000–10,000 ไร่)";
        if (scoreMix >= 56) return "พระ (ศักดินา 3,000 ไร่)";
        if (scoreMix >= 44) return "หลวง (ศักดินา 1,200–2,000 ไร่)";
        if (scoreMix >= 32) return "ขุน (ศักดินา 600–800 ไร่)";
        if (scoreMix >= 22) return "หมื่น / พัน (ศักดินา 200–400 ไร่)";
        return "ไพร่ราบ (ศักดินา 15–25 ไร่ - กำหนดสิทธิ/ค่าปรับ ไม่ใช่โฉนดที่ดิน)";
      }

      var FARM_ANIMALS_DB = {
        "sukhothai": {
          desc: "ยุคสุโขทัย: ปลูกข้าวพื้นเมือง เผือกมัน พืชไร่ เลี้ยงควายไถนา ช้าง ม้า และพบสัตว์ป่าอุดมสมบูรณ์",
          cropMsg: "คุณทำนาปลูกข้าวพื้นเมืองและพืชไร่ริมตระพังจนเก็บเกี่ยวได้ผลดี (+10 เสบียง, +8 ทรัพย์สิน)",
          animalMsg: "คุณดูแลควายไถนา ม้า และสุนัขไทยหลังอานช่วยเฝ้าเรือนอย่างแข็งแรง (+8 ความสัมพันธ์, +6 ชื่อเสียง)",
          wildlifeName: "กระซู่และนกยูงป่าไทยยุคสุโขทัย (สัตว์ป่าหายากในปัจจุบัน)",
          wildlifeMsg: "คุณสำรวจป่าริมเขาลูกหลวงและพบกระซู่กับนกยูงป่าอาศัยอยู่อย่างอุดมสมบูรณ์ (+10 ปัญญา, บันทึกลงสมุดสะสมแล้ว)"
        },
        "ayutthaya": {
          desc: "ยุคอยุธยา: ทำนาน้ำหลาก ปลูกหม่อนเลี้ยงไหม พริกไทย เลี้ยงช้างศึก ม้าแกลบ แมวไทยโบราณ และพบสมันในทุ่งโล่ง",
          cropMsg: "คุณปลูกข้าวเจ้าลุ่มน้ำเจ้าพระยา พริกไทย และหม่อนเลี้ยงไหมเพื่อทอผ้า (+10 เสบียง, +8 ทรัพย์สิน)",
          animalMsg: "คุณเลี้ยงช้างใช้งาน ควาย และแมวไทยโบราณ (วิเชียรมาศ-ศุภลักษณ์-โคราช) ไว้ประจำเรือน (+8 ความสัมพันธ์, +6 ชื่อเสียง)",
          wildlifeName: "สมัน / เนื้อสมัน (กวางเขาสุ่มทุ่งราบภาคกลาง - สูญพันธุ์แล้วในปัจจุบัน)",
          wildlifeMsg: "คุณพบฝูง 'สมัน' กวางเขางามที่สุดในโลกวิ่งอยู่กลางทุ่งหญ้าภาคกลาง ซึ่งเป็นสัตว์เฉพาะถิ่นไทยที่ปัจจุบันสูญพันธุ์ไปแล้ว (+10 ปัญญา, บันทึกลงสมุดสะสมแล้ว)"
        },
        "thonburi-r3": {
          desc: "ยุคธนบุรี–ร.3: ฟื้นฟูนาข้าว เลี้ยงปลากัด ไก่ชน แมวไทยโบราณ สุนัขไทยหลังอาน และสำรวจสัตว์ป่าลุ่มน้ำ",
          cropMsg: "คุณปลูกข้าว อ้อย และพืชสวนริมคลองช่วยฟื้นฟูเศรษฐกิจชุมชน (+10 เสบียง, +8 ทรัพย์สิน)",
          animalMsg: "คุณเลี้ยงควาย ม้า แมวไทยโบราณ และปลากัดไทยพื้นบ้านจนมีชื่อเสียงในย่าน (+8 ความสัมพันธ์, +6 ชื่อเสียง)",
          wildlifeName: "สมันทุ่งรังสิต และกูปรีป่าชายแดน (สัตว์สูญพันธุ์ในปัจจุบัน)",
          wildlifeMsg: "คุณพบร่องรอย 'สมัน' ในทุ่งโล่งรอบพระนครและได้เรียนรู้คุณค่าการอนุรักษ์สัตว์ป่าหายาก (+10 ปัญญา, บันทึกลงสมุดสะสมแล้ว)"
        },
        "r4-r5": {
          desc: "ยุค ร.4–5: ขยายนาข้าวคลองรังสิตหลังสนธิสัญญาเบาว์ริง เลี้ยงสัตว์ใช้งาน และช่วงสุดท้ายก่อนสมันสูญพันธุ์",
          cropMsg: "คุณทำนาข้าวส่งออกในยุคการค้าเสรีและปลูกสวนผลไม้ริมคลอง (+10 เสบียง, +8 ทรัพย์สิน)",
          animalMsg: "คุณดูแลม้าลากรถ ควายไถนา และสัตว์เลี้ยงในเรือนอย่างเอาใจใส่ (+8 ความสัมพันธ์, +6 ชื่อเสียง)",
          wildlifeName: "สมันทุ่งรังสิต (ยุคสุดท้ายก่อนสูญพันธุ์ พ.ศ. 2475)",
          wildlifeMsg: "คุณพบสมันในทุ่งรังสิตซึ่งเริ่มลดจำนวนลงอย่างรวดเร็วจากการขยายนาข้าวและการล่า เป็นบทเรียนสำคัญด้านสิ่งแวดล้อม (+10 ปัญญา, บันทึกลงสมุดสะสมแล้ว)"
        },
        "modern": {
          desc: "ยุค 2475–ปัจจุบัน: เกษตรผสมผสาน เกษตรอินทรีย์ การอนุรักษ์พันธุ์แมวไทย-สุนัขไทยหลังอาน และฟื้นฟูสัตว์ป่าสงวน",
          cropMsg: "คุณปลูกข้าวอินทรีย์และพืชผักปลอดภัยตามแนวทางเกษตรยั่งยืน (+10 เสบียง, +8 ทรัพย์สิน)",
          animalMsg: "คุณอนุรักษ์และเลี้ยงดูแมวไทยพันธุ์แท้ (วิเชียรมาศ/ศุภลักษณ์/โคราช) หรือสุนัขไทยหลังอาน (+8 ความสัมพันธ์, +6 ชื่อเสียง)",
          wildlifeName: "สัตว์ป่าสงวนไทยและเรื่องราวอนุรักษ์สมัน-นกเจ้าฟ้าหญิงสิรินธร",
          wildlifeMsg: "คุณศึกษาประวัติการสูญพันธุ์ของสมันและนกเจ้าฟ้าหญิงสิรินธร เพื่อร่วมอนุรักษ์สัตว์ป่าสงวนที่เหลืออยู่ (+10 ปัญญา, บันทึกลงสมุดสะสมแล้ว)"
        }
      };

      function getReputationLabel(rep) {
        if (rep >= 40) return "เป็นที่เคารพอย่างสูง (" + rep + ")";
        if (rep >= 22) return "มีชื่อเสียงดี (" + rep + ")";
        return "คนธรรมดา (" + rep + ")";
      }

      function updateStatusUI() {
        var ctxObj = getCurrentContextObj();
        var st = state.stages[state.stageIndex];
        document.getElementById("stat-name").textContent = state.name + " (" + state.gender + (state.vision === "blind" ? ", ตัวละครตาบอด" : (state.vision === "low-vision" ? ", ตัวละครสายตาเลือนราง" : "")) + ")";
        document.getElementById("stat-age").textContent = st ? st.ageLabel : "-";
        document.getElementById("stat-role").textContent = state.role;
        document.getElementById("stat-rank").textContent = getHistoricalRankLabel();
        document.getElementById("stat-career").textContent = state.careerSkill + " (ระดับ " + state.careerLevel + "/5)";
        document.getElementById("stat-health").textContent = state.health + "/100";
        document.getElementById("stat-wealth").textContent = state.wealth + " หน่วย (" + ctxObj.currency + ")";
        document.getElementById("stat-wisdom").textContent = state.wisdom;
        document.getElementById("stat-supplies").textContent = state.supplies + "/100";
        document.getElementById("stat-bond").textContent = "สัมพันธ์ " + state.bond + " / ชื่อเสียง: " + getReputationLabel(state.reputation);
        var artTxt = state.sessionArtifacts.length > 0 ? " | โบราณวัตถุ: " + state.sessionArtifacts.join(", ") : "";
        document.getElementById("stat-bag").textContent = (state.bagUsed ? "ใช้แล้ว" : state.bagItem) + artTxt;
        document.getElementById("btn-use-bag").disabled = state.bagUsed;
        syncVisualStatBars();
      }

      function syncVisualStatBars() {
        function setBar(id, val, maxVal, colorByLevel) {
          var el = document.getElementById(id);
          if (!el) return;
          var pct = Math.max(0, Math.min(100, Math.round((Number(val || 0) / (maxVal || 100)) * 100)));
          el.style.width = pct + "%";
          if (colorByLevel) {
            el.classList.remove("level-warn", "level-err");
            if (pct < 30) el.classList.add("level-err");
            else if (pct < 60) el.classList.add("level-warn");
          }
        }
        setBar("bar-health", state.health, 100, true);
        setBar("bar-wealth", state.wealth, 100, false);
        setBar("bar-wisdom", state.wisdom, 100, false);
        setBar("bar-supplies", state.supplies, 100, true);
        setBar("bar-bond", state.bond, 100, false);
      }

      function unlockArtifact(artifactName) {
        if (!artifactName) return false;
        if (state.sessionArtifacts.indexOf(artifactName) === -1) {
          state.sessionArtifacts.push(artifactName);
        }
        if (state.codex.indexOf(artifactName) === -1) {
          state.codex.push(artifactName);
          try { localStorage.setItem(CODEX_KEY, JSON.stringify(state.codex)); } catch (e) {}
          return true;
        }
        return false;
      }

      function hashRoomCode(str) {
        var h = 2166136261;
        for (var i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return (h >>> 0);
      }

      function seededPick(arr, offset) {
        if (!arr || arr.length === 0) return null;
        if (state.roomCode) {
          var idx = (state.roomSeed + (offset || 0)) % arr.length;
          return arr[idx];
        }
        return arr[Math.floor(Math.random() * arr.length)];
      }

      function expandWarScenariosToFourStages() {
        if (!Array.isArray(WAR_SCENARIOS)) return;
        WAR_SCENARIOS.forEach(function (w) {
          if (!Array.isArray(w.stages) || w.stages.length === 0) return;
          var base = w.stages[0];
          var fact1 = (w.timelineFacts && w.timelineFacts[0]) ? w.timelineFacts[0] : (w.note || w.name);
          var fact2 = (w.timelineFacts && w.timelineFacts[1]) ? w.timelineFacts[1] : (w.note || w.name);

          if (w.stages.length < 2) {
            w.stages.push({
              ageLabel: "ระยะที่ 2: จุดเปลี่ยนกลางสมรภูมิและการส่งข่าว",
              soundProfile: "war",
              audioDesc: "เสียงกลองศึกและเสียงฝีเท้าผู้สื่อสารเร่งด่วนดังใกล้เข้ามาจากทางซ้ายและด้านหน้า",
              compass: {
                left: "ทางซ้าย: เสียงกองกำลังและผู้ส่งข่าวด่วนจากแนวหน้า",
                front: "ด้านหน้า: เสียงผู้นำชุมชนสั่งจัดแนวป้องกันและจุดหลบภัย",
                right: "ทางขวา: เสียงผู้บาดเจ็บและครอบครัวกำลังอพยพไปจุดปลอดภัย"
              },
              narrative: "สถานการณ์ทวีความตึงเครียด: " + fact1 + " คุณต้องตัดสินใจประสานงานระหว่างแนวหน้ากับผู้คนรอบข้างอย่างมีสติ",
              news: "รายงานสถานการณ์ด่วน: " + fact1,
              npc: {
                name: "ผู้ส่งข่าวประจำแนวหน้า",
                role: "ผู้ประสานข่าวสาร",
                greeting: "ข่าวจากแนวหน้ามาถึงแล้ว เราต้องส่งต่อข้อมูลที่ถูกต้องเพื่อไม่ให้ชาวบ้านแตกตื่น",
                helpReply: "คุณช่วยตรวจทานข่าวและนำทางคนรอบข้างไปยังจุดปลอดภัย (+8 ปัญญา, +6 ความสัมพันธ์)",
                bondGain: 6,
                suppliesGain: 4
              },
              choices: [
                { text: "ตรวจสอบข่าวสารให้ชัดและช่วยจัดแถวอพยพผู้สูงอายุและเด็กอย่างเป็นระบบ", health: -4, wealth: 0, wisdom: 12, supplies: -4, bond: 12, rep: 10, note: "ความมีสติของคุณช่วยให้ทุกคนปลอดภัยจากความโกลาหล" },
                { text: "เร่งลำเลียงเสบียงและ " + (w.item || "เวชภัณฑ์") + " ส่งเสริมแนวป้องกัน", health: -8, wealth: 6, wisdom: 8, supplies: -6, bond: 8, rep: 12, note: "แนวป้องกันเข้มแข็งขึ้นด้วยความร่วมมือของคุณ" }
              ],
              evidence: base.evidence || { level: "หลักฐานทางประวัติศาสตร์", source: w.name, detail: fact1 }
            });
          }

          if (w.stages.length < 3) {
            w.stages.push({
              ageLabel: "ระยะที่ 3: วิกฤตการณ์สำคัญและการเอาตัวรอด",
              soundProfile: "war",
              audioDesc: "เสียงลมแรงและเสียงสัญญาณเตือนภัยดังรอบทิศ ต้องตั้งสมาธิฟังทิศทางให้แม่นยำ",
              compass: {
                left: "ทางซ้าย: เสียงเพื่อนร่วมชะตากรรมส่งสัญญาณขอความช่วยเหลือ",
                front: "ด้านหน้า: เส้นทางลำเลียงเสบียงและน้ำสะอาด",
                right: "ทางขวา: จุดปฐมพยาบาลชั่วคราว"
              },
              narrative: "ช่วงหัวเลี้ยวหัวต่อของเหตุการณ์: " + fact2 + " เสบียงและพลังใจเริ่มร่อยหรอ ต้องเลือกว่าจะรับมืออย่างไร",
              news: "สถานการณ์วิกฤต: " + fact2,
              npc: {
                name: "หมออาสาและผู้เฒ่าประจำค่าย",
                role: "ผู้ดูแลผู้ประสบภัย",
                greeting: "หลายคนกำลังอ่อนล้าและขาดแคลนน้ำดื่ม เราต้องประคองกันให้ผ่านคืนนี้ไปให้ได้",
                helpReply: "คุณแบ่งปัน " + (w.item || "เสบียง") + " และช่วยดูแลผู้บาดเจ็บ (+10 พลังชีวิต, +10 ความสัมพันธ์)",
                bondGain: 10,
                suppliesGain: 6
              },
              choices: [
                { text: "ใช้ " + (w.item || "เสบียงสำรอง") + " และความรู้พื้นบ้านช่วยปฐมพยาบาลเพื่อนร่วมชุมชน", health: 8, wealth: -4, wisdom: 10, supplies: -6, bond: 14, rep: 12, note: "น้ำใจยามยากทำให้ชุมชนสามัคคีและเข้มแข็งขึ้นมาก" },
                { text: "วางแผนประหยัดเสบียงและลาดตระเวนเฝ้าระวังภัยรอบจุดพักพิง", health: -4, wealth: 4, wisdom: 12, supplies: 6, bond: 6, rep: 8, note: "การวางแผนรอบคอบช่วยให้กลุ่มของคุณรอดพ้นอันตราย" }
              ],
              evidence: base.evidence || { level: "หลักฐานทางประวัติศาสตร์", source: w.name, detail: fact2 }
            });
          }

          if (w.stages.length < 4) {
            w.stages.push({
              ageLabel: "ระยะที่ 4: หลังเสียงปืนสงบและการฟื้นฟูบ้านเมือง",
              soundProfile: "market",
              audioDesc: "เสียงระฆังวัดและเสียงชาวบ้านร่วมแรงซ่อมแซมเรือนดังขึ้นอย่างมีความหวัง",
              compass: {
                left: "ทางซ้าย: เสียงชาวบ้านช่วยกันเก็บกวาดและซ่อมแซมที่พัก",
                front: "ด้านหน้า: ลานรวมตัวเพื่อสำรวจผู้รอดชีวิตและแบ่งปันอาหาร",
                right: "ทางขวา: ศาลาบันทึกเหตุการณ์ประวัติศาสตร์"
              },
              narrative: "พายุสงครามเริ่มคลี่คลาย ถึงเวลาฟื้นฟูบ้านเรือน รักษาผู้บาดเจ็บ และบันทึกความทรงจำจาก " + w.name + " ไว้เป็นบทเรียนแก่คนรุ่นหลัง",
              news: "ประกาศฟื้นฟูหลังศึก: ชุมชนเริ่มกลับสู่ความสงบและเร่งเยียวยาผู้ได้รับผลกระทบ",
              npc: {
                name: "อาลักษณ์และผู้นำชุมชน",
                role: "ผู้บันทึกประวัติศาสตร์",
                greeting: "เรื่องราวการเอาตัวรอดและการช่วยเหลือกันในครั้งนี้มีคุณค่ามาก ควรค่าแก่การบันทึกไว้",
                helpReply: "คุณร่วมบันทึกคำบอกเล่าและช่วยฟื้นฟูชุมชน (+10 ปัญญา, +10 ชื่อเสียง)",
                bondGain: 8,
                suppliesGain: 10
              },
              choices: [
                { text: "ร่วมแรงฟื้นฟูเรือนพัก แบ่งปันอาหาร และส่งต่อกำลังใจให้ครอบครัวอื่น", health: 10, wealth: 6, wisdom: 8, supplies: 8, bond: 14, rep: 12, note: "คุณเป็นกำลังสำคัญในการสร้างชุมชนขึ้นมาใหม่" },
                { text: "เรียบเรียงบันทึกคำบอกเล่าและหลักฐานจากเหตุการณ์ " + w.name + " ไว้ให้คนรุ่นหลัง", health: 6, wealth: 4, wisdom: 16, supplies: 4, bond: 8, rep: 14, note: "บันทึกของคุณกลายเป็นหลักฐานล้ำค่าทางประวัติศาสตร์" }
              ],
              evidence: base.evidence || { level: "หลักฐานทางประวัติศาสตร์", source: w.name, detail: w.note || fact1 }
            });
          }
        });
      }
      expandWarScenariosToFourStages();

      function startLife(keepGeneration) {
        var bonusWisdom = 0;
        var bonusWealth = 0;
        var bonusBond = 0;
        if (!keepGeneration) {
          state.generation = 1;
        } else {
          bonusWisdom = 8;
          bonusWealth = 10;
          bonusBond = 8;
        }
        state.roomCode = (document.getElementById("input-room-code").value || "").trim().toUpperCase();
        state.roomSeed = state.roomCode ? hashRoomCode(state.roomCode) : 0;
        state.friendsMet = [];
        state.mode = elMode.value;
        state.eraIndex = parseInt(elEra.value, 10) || 0;
        state.subEraIndex = parseInt(elSubEra.value, 10) || 0;
        state.warIndex = parseInt(elWar.value, 10) || 0;
        state.gender = elGender.value;
        state.vision = elVision.value;
        state.stageIndex = 0;
        state.mapX = 0;
        state.mapY = 0;
        state.mapDir = 0;
        state.mapVisited = [];
        state.landDeeds = 1;
        state.bankBalance = 0;
        state.houseLevel = 1;
        state.chestReserve = 0;
        state.married = false;
        state.childrenCount = 0;
        state.health = 85;
        state.wealth = 25 + bonusWealth;
        state.wisdom = 15 + bonusWisdom;
        state.supplies = 50;
        state.bond = 20 + bonusBond;
        state.reputation = 10;
        state.careerLevel = 1;
        state.bagUsed = false;
        state.sessionArtifacts = [];
        state.missionsDone = 0;
        state.evidenceCheckedCount = 0;
        state.npcTalkedCount = 0;
        state.audioChallengesWon = 0;
        state.companionMetThisRun = false;
        state.chronicleIndex = 0;
        state.chronicleEraKey = "";
        state.chroniclesExperienced = [];
        state.figuresMet = [];
        var portals = ["กระจกโบราณข้ามภพ", "คัมภีร์มนต์กฤษณะกาลีจำลอง", "สมุดบันทึกคลองสระบัว", "เรือจำลองเภตรานฤมิต", "เตียงไม้สักโบราณล้านนา", "ภาพวาดโบราณลิขิตแห่งจันทร์", "สมุดบัญชี พ.ศ. 2463"]; state.traits = []; state.riddlesSolved = 0; state.farmedThisRun = false; state.culturedThisRun = false; state.tradedForeignThisRun = false;
        state.portalRelic = portals[Math.floor(Math.random() * portals.length)];
        document.getElementById("btn-meet-companion").disabled = false;
        state.quizScore = 0;
        state.historyLog = [];

        if (state.mode === "war") {
          var w = WAR_SCENARIOS[state.warIndex];
          state.stages = w.stages;
          state.role = elWarRole.value;
          state.careerSkill = "ทักษะเอาตัวรอดและประสานงานยามศึก";
          state.bagItem = w.item;
          state.name = elName.value.trim() || (state.gender === "หญิง" ? "ทับทิม" : "มั่น") + " (ผู้รอดชีวิต)";
        } else {
          var sub = ERAS[state.eraIndex].subEras[state.subEraIndex];
          state.stages = buildSixLifeStages(sub.cfg);
          state.bagItem = sub.item;
          if (state.mode === "figure" && sub.figures.length > 0) {
            state.figureName = elFigure.value;
            state.role = "บุคคลสำคัญทางประวัติศาสตร์";
            state.careerSkill = "วิสัยทัศน์ผู้นำแห่งยุค";
            state.name = state.figureName;
          } else {
            state.figureName = "";
            state.role = elRole.value || sub.roles[0];
            state.careerSkill = (sub.careerMap && sub.careerMap[state.role]) ? sub.careerMap[state.role] : "ทักษะอาชีพประจำยุค";
            state.name = elName.value.trim() || (state.gender === "หญิง" ? "บัว" : "กล้า") + " (รุ่นที่ " + state.generation + ")";
          }
        }

        saveAutoState();
        window.GamesForAllAdapter.onGameStart({ mode: state.mode, role: state.role, generation: state.generation, roomCode: state.roomCode });
        if (state.roomCode) {
          window.GamesForAllAdapter.joinOnlineRoom(state.roomCode, { name: state.name, role: state.role, eraIndex: state.eraIndex, subEraIndex: state.subEraIndex });
        }
        showScreen("screen-play", "play-heading");
        renderStage();
      }

      var currentNpcTalked = false;
      var currentMissionCompleted = false;
      var currentAudioChallengeDone = false;
      var artifactFoundThisRun = false;

      /* =========================================================
         4B. DAILY LIFE REALISM & FOREIGN RELATIONS / TREATIES DB
         ========================================================= */
      var DAILY_LIFE_DB = {
        "sukhothai-early": {
          clothingMen: "การแต่งกายชาย: นุ่งผ้าพื้นเมืองทอมือ (ผ้าซิ่น/ผ้าโจงสั้นคล่องตัว) เปลือยท่อนบนหรือพาดผ้าเวลาทำงานกลางแจ้ง",
          clothingWomen: "การแต่งกายหญิง: นุ่งผ้าซิ่นทอมือลายพื้นเมือง คาดผ้าแถบหรือห่มสไบแบบเรียบง่าย",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำตามลำน้ำยมหรือตักน้ำจากตระพัง ขัดตัวด้วยขมิ้นและมะขามเปียก",
          travel: "การเดินทาง: เดินเท้าตามทางเกวียน ใช้เกวียนเทียมวัวควาย และพายเรือขุดไม้ตามลำน้ำ",
          food: "การทำอาหาร: หุงข้าวด้วยหม้อดิน เผาปลาย่าง กินน้ำพริกผักต้มและผลไม้ป่าตามฤดูกาล",
          parenting: "การเลี้ยงลูก: นอนเปลไม้ไผ่ ฟังเพลงกล่อมเด็กพื้นบ้าน และช่วยพ่อแม่ทำนาเลี้ยงสัตว์ตั้งแต่ยังเล็ก"
        },
        "sukhothai-mid": {
          clothingMen: "การแต่งกายชาย: นุ่งผ้าทอพื้นเมืองลายสุโขทัย ชนชั้นนำสวมเสื้อแขนกระบอกผ้าเนื้อดีและเครื่องประดับทอง",
          clothingWomen: "การแต่งกายหญิง: นุ่งผ้าซิ่นตีนจกหรือผ้าทอละเอียด ห่มสไบเฉียง เกล้ามวยผม",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำในสระตระพังหรือแม่น้ำ ใช้สมุนไพรพื้นบ้านและผงขี้เถ้าทำความสะอาด",
          travel: "การเดินทาง: เดินทางค้าขายทางบกด้วยเกวียนไปยังตลาดปสาน และใช้เรือสินค้าล่องแม่น้ำเจ้าพระยา",
          food: "การทำอาหาร: ข้าวเจ้า ข้าวเหนียว ปลาช่อนย่าง แกงเลียงผักพื้นบ้าน และผลไม้ในสวนรอบเมือง",
          parenting: "การเลี้ยงลูก: เด็กบางส่วนเริ่มเรียนลายสือไทยที่วัดกับพระสงฆ์ และฝึกงานฝีมือปั้นสังคโลกในครอบครัว"
        },
        "sukhothai-late": {
          clothingMen: "การแต่งกายชาย: นุ่งผ้าโจงกระเบนหรือผ้าทอหัวเมืองเหนือ พกมีดสั้นเมื่อเดินทางไกล",
          clothingWomen: "การแต่งกายหญิง: นุ่งซิ่นยาวทอลวดลายละเอียดอ่อน สวมเสื้อหรือห่มสไบไปทำบุญที่วัด",
          bathing: "การอาบน้ำและสุขอนามัย: ตักน้ำบ่อและอาบน้ำท่าน้ำหน้าเรือน อบร่ำเสื้อผ้าด้วยเครื่องหอมธรรมชาติ",
          travel: "การเดินทาง: เดินทางเชื่อมต่อระหว่างเมืองลูกหลวง (พิษณุโลก-สุโขทัย) กับอยุธยาทั้งทางเรือและทางบก",
          food: "การทำอาหาร: อาหารพื้นเมืองลุ่มน้ำน่าน แกงอ่อม ปลาแม่น้ำ และขนมกวนงานบุญ",
          parenting: "การเลี้ยงลูก: ปลูกฝังศีลธรรมเรื่องบุญบาปจากไตรภูมิพระร่วงและส่งบุตรหลานบวชเรียน"
        },
        "ayutthaya-early": {
          clothingMen: "การแต่งกายชาย: นุ่งผ้าโจงกระเบนผ้าฝ้ายหรือผ้าลายอย่าง ไว้ผมมหาดไทยในกลุ่มไพร่และขุนนาง",
          clothingWomen: "การแต่งกายหญิง: นุ่งผ้าซิ่นหรือจีบหน้านาง ห่มสไบเฉียง ไว้ผมประบ่าหรือรวบตึง",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำที่ท่าน้ำหน้าเรือนแพริมแม่น้ำเจ้าพระยา ใช้ดินสอพองและขมิ้น",
          travel: "การเดินทาง: เรือพาย เรือแจว และเรือสำเภาเป็นพาหนะหลักแทนถนนหนทาง",
          food: "การทำอาหาร: กุ้งเผา ปลาแม่น้ำ น้ำพริกปลาร้า และเริ่มมีเครื่องเทศจากพ่อค้าต่างชาติ",
          parenting: "การเลี้ยงลูก: เด็กฝึกว่ายน้ำและพายเรือตั้งแต่อายุ 5-6 ขวบ และขึ้นทะเบียนตามสายตระกูลมูลนาย"
        },
        "ayutthaya-mid-trailok": {
          clothingMen: "การแต่งกายชาย: นุ่งโจงกระเบนและสวมเสื้อตามลำดับศักดินา ขุนนางสวมเสื้อครุยในราชพิธี",
          clothingWomen: "การแต่งกายหญิง: ห่มสไบจีบ นุ่งผ้าลายอย่างนำเข้าจากอินเดียในกลุ่มผู้มีอันจะกิน",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำคลองรอบเกาะเมืองและใช้ตุ่มน้ำฝนกรองด้วยสารส้ม",
          travel: "การเดินทาง: เรือกระแชง เรือมาด และขบวนช้างม้าสำหรับราชการหัวเมือง",
          food: "การทำอาหาร: แกงเผ็ด แกงคั่ว ต้มยำปลาแม่น้ำ และการถนอมอาหารด้วยการตากแห้งหมักดอง",
          parenting: "การเลี้ยงลูก: ลูกไพร่ฝึกอาชีพตามบิดามารดา ส่วนลูกขุนนางเข้าถวายตัวเป็นมหาดเล็กหรือนางใน"
        },
        "ayutthaya-mid-narai": {
          clothingMen: "การแต่งกายชาย: ขุนนางนุ่งโจงกระเบนผ้าลายอย่าง สวมเสื้อแขนยาวผ้ามัสลิน คาดเข็มขัดและลอมพอกในราชพิธี",
          clothingWomen: "การแต่งกายหญิง: ห่มสไบสีสด นุ่งผ้าจีบหน้านาง ประดับเครื่องทองและเครื่องหอมอบร่ำ",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำท่า ใช้หม้อกรองน้ำดินเผา (ทราย-ถ่าน-กรวด) และน้ำอบไทย",
          travel: "การเดินทาง: เรือพระที่นั่ง เรือสำเภาต่างชาติ เรือสินค้า และถนนอิฐในเมืองลพบุรี",
          food: "การทำอาหาร: หมูสร่ง มะม่วงน้ำปลาหวาน กุ้งเผาน้ำจิ้มซีฟู้ด และขนมไทยอิทธิพลโปรตุเกส (ทองหยิบ ทองหยอด ฝอยทอง)",
          parenting: "การเลี้ยงลูก: เรียนอ่านเขียนแบบเรียนจินดามณี ฝึกกิริยามารยาท และการค้าขายกับชาวต่างชาติ"
        },
        "ayutthaya-late": {
          clothingMen: "การแต่งกายชาย: นุ่งผ้าโจงกระเบนสีเรียบเข้ม พาดผ้าขาวม้าพร้อมหยิบดาบเมื่อมีเหตุศึก",
          clothingWomen: "การแต่งกายหญิง: ห่มสไบสีหม่นหรือสีธรรมชาติ นุ่งโจงกระเบนเพื่อความคล่องตัวในการทำสวนและหนีภัย",
          bathing: "การอาบน้ำและสุขอนามัย: ตักน้ำคลองสระบัวหรือขุดบ่อน้ำใช้ในเรือน ต้มน้ำสมุนไพรรักษาแผล",
          travel: "การเดินทาง: พายเรือลัดเลาะคลองเล็กคลองน้อยและเดินเท้าลัดทุ่งเพื่อหลบหลีกด่านตรวจ",
          food: "การทำอาหาร: ปลาตะเพียนต้มเค็ม แกงส้มผักริมคลอง ข้าวตากแห้งและเสบียงพกพา",
          parenting: "การเลี้ยงลูก: สอนลูกหลานให้รู้จักเอาตัวรอด ว่ายน้ำ จดจำเส้นทางอพยพ และพึ่งพากัน"
        },
        "thonburi": {
          clothingMen: "การแต่งกายชาย: แต่งกายเรียบง่ายแบบนักรบและชาวบ้าน เสื้อผ้าย้อมสีธรรมชาติที่ทนทาน",
          clothingWomen: "การแต่งกายหญิง: ห่มผ้าแถบหรือสไบเรียบง่าย นุ่งซิ่นหรือโจงกระเบนช่วยทำงานฟื้นฟูบ้านเมือง",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำแม่น้ำเจ้าพระยาฝั่งธนบุรีและใช้สมุนไพรพื้นบ้าน",
          travel: "การเดินทาง: เรือรบและเรือลำเลียงข้าวสารจากปากอ่าวเข้าสู่กรุงธนบุรี",
          food: "การทำอาหาร: ข้าวต้ม ข้าวสวยจากข้าวสารที่ซื้อจากสำเภาจีน ปลาเค็ม และผักสวนครัวเร่งด่วน",
          parenting: "การเลี้ยงลูก: สอนความอดทน ความสามัคคี และการช่วยครอบครัวปลูกข้าวฟื้นฟูแผ่นดิน"
        },
        "r1-r3": {
          clothingMen: "การแต่งกายชาย: นุ่งโจงกระเบน ไว้ผมทรงมหาดไทย สวมเสื้อกุยเฮงหรือเสื้อผ้าฝ้ายสำหรับพ่อค้า",
          clothingWomen: "การแต่งกายหญิง: ห่มสไบจีบ นุ่งโจงกระเบนหรือผ้านุ่งลายอย่าง สตรีชาววังตัดผมทรงดอกกระทุ่ม",
          bathing: "การอาบน้ำและสุขอนามัย: อาบน้ำในคลองขุดใหม่ ใช้สบู่ธรรมชาติ มะกรูดสระผม และยาสมุนไพรหมอหลวง",
          travel: "การเดินทาง: เรือแจว เรือสำเภาค้าขายข้ามทะเล และเริ่มมีถนนดินในพระนคร",
          food: "การทำอาหาร: ข้าวแช่ แกงมัสมั่น สำรับชาววัง และอาหารจีน-ไทยริมคลอง",
          parenting: "การเลี้ยงลูก: พาลูกไปดูจารึกวิชาความรู้ที่วัดโพธิ์ ฝึกวิชาแพทย์หรืออักษรศาสตร์"
        },
        "r4-r5": {
          clothingMen: "การแต่งกายชาย: เปลี่ยนจากเปลือยท่อนบนมาสวมเสื้อราชปะแตน นุ่งโจงกระเบน ใส่ถุงเท้ารองเท้า และไว้ผมรองทรง",
          clothingWomen: "การแต่งกายหญิง: สวมเสื้อแขนหมูแฮมลูกไม้แบบตะวันตกคู่กับโจงกระเบน และไว้ผมยาวประบ่าหรือม้วนมวย",
          bathing: "การอาบน้ำและสุขอนามัย: เริ่มใช้สบู่หอมนำเข้า น้ำประปาช่วงปลาย ร.5 และต้มน้ำดื่มลดอหิวาตกโรค",
          travel: "การเดินทาง: รถม้า รถลาก รถรางไฟฟ้า เรือกลไฟ และรถไฟสายแรก (กรุงเทพฯ-นครราชสีมา)",
          food: "การทำอาหาร: อาหารไทยชาววังผสานขนมปัง กาแฟ ไอศกรีม และเครื่องกระป๋องจากยุโรป",
          parenting: "การเลี้ยงลูก: ส่งลูกเข้าโรงเรียนหลวง โรงเรียนสตรี และเรียนภาษาอังกฤษ-ฝรั่งเศส"
        },
        "r6-2540": {
          clothingMen: "การแต่งกายชาย: เปลี่ยนมานุ่งกางเกงขายาวและเสื้อเชิ้ตสากล สวมหมวกตามนโยบายรัฐนิยม พ.ศ. 2482",
          clothingWomen: "การแต่งกายหญิง: นุ่งผ้าซิ่นหรือกระโปรง เสื้อสุภาพ สวมชุดไทยพระราชนิยมในงานพิธี",
          bathing: "การอาบน้ำและสุขอนามัย: ห้องน้ำระบบประปาในบ้าน ใช้สบู่ ยาสีฟัน และคลินิก/โรงพยาบาลสมัยใหม่",
          travel: "การเดินทาง: รถเมล์ รถยนต์ส่วนตัว รถไฟทางไกล และเครื่องบินพาณิชย์",
          food: "การทำอาหาร: เตาถ่านเปลี่ยนเป็นเตาแก๊สและหม้อหุงข้าวไฟฟ้า ก๋วยเตี๋ยวผัดไทย ข้าวแกง และอาหารจานด่วน",
          parenting: "การเลี้ยงลูก: การศึกษาภาคบังคับ 7 ปี และมุ่งสอบเข้ามหาวิทยาลัยในเมืองใหญ่"
        },
        "present-2569": {
          clothingMen: "การแต่งกายชาย: เสื้อยืด เชิ้ต กางเกงยีนส์หรือสแล็ค ตามกาลเทศะ และชุดไทยร่วมสมัยในวันสำคัญ",
          clothingWomen: "การแต่งกายหญิง: ชุดทำงานสากล ผ้าไทยท้องถิ่น และชุดไทยพระราชนิยม 8 แบบ (ขึ้นทะเบียนมรดกวัฒนธรรม UNESCO 2 ธ.ค. 2569)",
          bathing: "การอาบน้ำและสุขอนามัย: ฝักบัว เครื่องทำน้ำอุ่น ระบบกรองน้ำดื่มมาตรฐาน และเจลแอลกอฮอล์",
          travel: "การเดินทาง: รถไฟฟ้า BTS/MRT รถยนต์ไฟฟ้า (EV) แอปเรียกรถ และทางลาด/อักษรเบรลล์สำหรับผู้พิการ",
          food: "การทำอาหาร: หม้อทอดไร้น้ำมัน ไมโครเวฟ อาหารคลีน และสั่งอาหารผ่านแอปพลิเคชันส่งถึงหน้าบ้าน",
          parenting: "การเลี้ยงลูก: เรียนรู้ผ่านแท็บเล็ต โปรแกรมอ่านหน้าจอ (VoiceOver/TalkBack) และทักษะรู้เท่าทันสื่อดิจิทัล"
        }
      };

      var ERA_CULTURE_DEEP_DB = {
        "sukhothai": {
          ceremonies: "งานบวชเณร-บวชพระ-แต่งงาน-ศพ: บวชเณรเรียนอักษรและบวชพระที่วัดอรัญญิกในขบวนแห่ยิ่งใหญ่, แต่งงานผูกข้อมือสู่ขวัญ, งานศพทำบุญอุทิศตามฐานะ",
          loykrathong: "งานลอยกระทง: ประเพณีเผาเทียนเล่นไฟและลอยประทีปบูชาพระพุทธบาทริมน้ำตามคติศาสนาและสำนึกคุณสายน้ำ",
          religions: "มุมมองศาสนาและการอยู่ร่วมกัน: พุทธศาสนาเถรวาท (ลังกาวงศ์) ผสานความเชื่อผีบรรพบุรุษและพราหมณ์อย่างกลมกลืน ชาวมอญ-จีน-แขกอยู่ร่วมกันในย่านค้าขาย",
          vanishedJobs: "อาชีพโบราณที่ปัจจุบันไม่มีแล้ว: ช่างหลอมเบี้ยและตอกตราพดด้วงด้วยมือ, พนักงานตีฆ้องป่าวประกาศหน้าประตูเมือง, ผู้ดูแลทำนบพระร่วง",
          ancientMenu: "รายชื่ออาหารประจำยุค: ข้าวตาก, น้ำพริกปลาปิ้ง, แกงเลียงผักป่า, ปลาย่างใบตอง, กล้วยปิ้งและผลไม้พื้นบ้าน",
          overseas: "การเดินทางไปต่างประเทศและเข้าเฝ้า: คณะทูตสุโขทัยเดินทางไปเจริญสัมพันธไมตรีและค้าขายถึงราชสำนักจีน (ราชวงศ์หยวน) และนครศรีธรรมราช",
          literature: "วรรณคดีและภาษาไทย: ลายสือไทย พ.ศ. 1826, ศิลาจารึกหลักที่ 1, ไตรภูมิพระร่วง (พญาลิไทย) และสุภาษิตพระร่วง"
        },
        "ayutthaya": {
          ceremonies: "งานแต่งงาน-โกนจุก-บวช-ศพ: พิธีทำขวัญและโกนจุกในครอบครัว, งานแต่งตั้งขันหมากตามฐานะศักดินา, งานบวชนาคหลวง/นาคราษฎร์, งานศพสวดพระอภิธรรมและเผาที่วัด",
          loykrathong: "งานลอยกระทง: พระราชพิธีจองเปรียงชักโคมลอยพระประทีปทางน้ำในเดือนสิบสอง ชาวบ้านลอยกระทงใบตองตามลำคลองรอบเกาะเมือง",
          religions: "มุมมองศาสนาและการอยู่ร่วมกัน: สังคมพหุวัฒนธรรมชัดเจน ทั้งวัดพุทธ, มัสยิดของชุมชนมุสลิมเปอร์เซีย-จาม-มลายู, และโบสถ์คริสต์ของชาวโปรตุเกส-ฝรั่งเศส",
          vanishedJobs: "อาชีพโบราณที่ปัจจุบันไม่มีแล้ว: โขลน (ผู้รักษาความเรียบร้อยฝ่ายใน), คนแจวเรือจ้างข้ามคลองรอบเกาะเมือง, ช่างทำเงินพดด้วงหลวง, อาลักษณ์จารใบลาน",
          ancientMenu: "รายชื่ออาหารประจำยุค: แกงรัญจวน, แกงบวน, แสร้งว่ากุ้ง, ล่าเตียง, ม้าฮ่อ, หมูสร่ง, กุ้งเผา, ทองหยิบ-ทองหยอด-ฝอยทอง (อิทธิพลโปรตุเกส)",
          overseas: "การเดินทางไปต่างประเทศและเข้าเฝ้า: คณะทูตออกพระวิสุทธสุนทร (โกษาปาน) เดินทางทางเรือไปฝรั่งเศสเข้าเฝ้าพระเจ้าหลุยส์ที่ 14 (พ.ศ. 2228–2229) และคณะทูตไปจีน-โปรตุเกส-ฮอลันดา",
          literature: "วรรณคดีและภาษาไทย: ลิลิตโองการแช่งน้ำ, มหาชาติคำหลวง, ลิลิตยวนพ่าย, จินดามณี (แบบเรียนเล่มแรก), กำสรวลสมุทร และกาพย์เห่เรือเจ้าฟ้าธรรมธิเบศร"
        },
        "thonburi": {
          ceremonies: "งานแต่งงาน-บวช-ศพ: จัดพิธีแบบเรียบง่ายประหยัดเพื่อฟื้นฟูบ้านเมืองหลังสงคราม เน้นทำบุญอุทิศส่วนกุศลให้ผู้เสียสละ",
          loykrathong: "งานลอยกระทง: ชาวบ้านริมฝั่งธนบุรีลอยกระทงขอขมาพระแม่คงคาและอธิษฐานให้บ้านเมืองสงบสุข",
          religions: "มุมมองศาสนาและการอยู่ร่วมกัน: พุทธ อิสลาม (ชุมชนมุสลิมกุฎีใหญ่-มัสยิดต้นสน) และคริสต์ (ชุมชนกุฎีจีน วัดซางตาครูส) ร่วมแรงกันป้องกันและฟื้นฟูบ้านเมือง",
          vanishedJobs: "อาชีพโบราณที่ปัจจุบันไม่มีแล้ว: ทหารเรือกรรเชียงยามศึก, พนักงานลำเลียงข้าวสารหลวงแจกจ่ายราษฎร",
          ancientMenu: "รายชื่ออาหารประจำยุค: ข้าวต้มกุ๊ยและกับข้าวแต้จิ๋วผสมไทย, ปลาเค็มตากแห้ง, แกงส้มผักบุ้งริมน้ำ, อาหารสำเภาจีน",
          overseas: "การเดินทางไปต่างประเทศและเข้าเฝ้า: คณะทูตกรุงธนบุรีเดินทางไปเมืองจีนเพื่อเจริญสัมพันธไมตรีและจัดซื้อข้าวสารมาช่วยราษฎร",
          literature: "วรรณคดีและภาษาไทย: บทละครเรื่องรามเกียรติ์ พระราชนิพนธ์สมเด็จพระเจ้าตากสินมหาราช และโคลงยอพระเกียรติฯ (นายสวน มหาดเล็ก)"
        },
        "r1-r3": {
          ceremonies: "งานแต่งงาน-เกิด-บวช-ศพ: พิธีโกนจุกใหญ่, แห่ขันหมากทางเรือ, งานบวชแห่นาคทางคลอง, พิธีศพมีสวดและมหรสพในงานผู้ใหญ่",
          loykrathong: "งานลอยกระทง: รุ่งเรืองมากในสมัย ร.3 มีกระทงใหญ่และกาพย์เห่เรือประกอบงานประทีปริมเจ้าพระยา",
          religions: "มุมมองศาสนาและการอยู่ร่วมกัน: ชุมชนพุทธ จีน (ศาลเจ้า) มุสลิม และคริสต์ (วัดซางตาครูส/คอนเซ็ปชัญ, หมอบรัดเลย์, บาทหลวงปาลเลอกัวซ์) แลกเปลี่ยนความรู้การแพทย์และการพิมพ์",
          vanishedJobs: "อาชีพโบราณที่ปัจจุบันไม่มีแล้ว: คนตีเกราะเคาะไม้บอกยามค่ำคืน, นักพากย์สักวาบนเรือ, พนักงานโรงสินค้าห้างหันแตร, ช่างทำเงินพดด้วง",
          ancientMenu: "รายชื่ออาหารประจำยุค: ข้าวแช่ชาววัง, ปลาแห้งแตงโม, น้ำพริกลงเรือ, แกงมัสมั่น, หมี่กรอบ ร.3, ขนมเบื้องไทยโบราณ",
          overseas: "การเดินทางไปต่างประเทศและเข้าเฝ้า: แฝดสยาม อิน-จัน เข้าเฝ้า ร.3 ก่อนเดินทางไปอเมริกา พ.ศ. 2372, คณะทูตไทยไปโคชินไชน่าและจีน",
          literature: "วรรณคดีและภาษาไทย: รามเกียรติ์, สามก๊ก, อิเหนา, ขุนช้างขุนแผน, พระอภัยมณี (สุนทรภู่), จารึกวัดโพธิ์ และลิลิตตะเลงพ่าย"
        },
        "r4-r5": {
          ceremonies: "งานแต่งงาน-วันเกิด-บวช-ศพ: เริ่มจัดงานวันเกิดแบบสมัยใหม่ในหมู่เจ้านายและขุนนาง, งานแต่งจดทะเบียนหรือจัดพิธีรดน้ำสังข์, งานศพมีถ่ายภาพเป็นที่ระลึก",
          loykrathong: "งานลอยกระทง: ลอยกระทงตามคลองขุดใหม่และแม่น้ำเจ้าพระยา เริ่มมีการจุดพลุและไฟพะเนียง",
          religions: "มุมมองศาสนาและการอยู่ร่วมกัน: ร.4 และ ร.5 ทรงให้เสรีภาพทุกศาสนา (พุทธ คริสต์ อิสลาม ซิกข์ พราหมณ์) ตั้งโรงเรียนและโรงพยาบาลร่วมกัน",
          vanishedJobs: "อาชีพโบราณที่ปัจจุบันไม่มีแล้ว: คนลากรถเจ๊ก, พนักงานขายตั๋วรถรางไฟฟ้าสายแรก, พนักงานส่งโทรเลขรหัสมอร์ส, บ่าวไพร่ก่อนเลิกทาส พ.ศ. 2448",
          ancientMenu: "รายชื่ออาหารประจำยุค: แกงมัสมั่น, ขนมปังเนย-กาแฟ-ไอศกรีมฝรั่ง, ปลากะพงนึ่งมะนาว, อาหารชาววังตำรับสี่แผ่นดิน",
          overseas: "การเดินทางไปต่างประเทศและเข้าเฝ้า: คณะทูตพระยามนตรีสุริยวงศ์เข้าเฝ้าสมเด็จพระราชินีนาถวิกตอเรีย พ.ศ. 2400, ร.5 เสด็จประพาสยุโรป พ.ศ. 2440 และ 2450 เพื่อรักษาเอกราช",
          literature: "วรรณคดีและภาษาไทย: นิราศลอนดอน (หม่อมราโชทัย พ.ศ. 2400), เงาะป่า, ไกลบ้าน, พระราชพิธีสิบสองเดือน และงานร้อยแก้วสมัยใหม่"
        },
        "r6-2540": {
          ceremonies: "งานแต่งงาน-วันเกิด-บวช-ศพ: เป่าเค้กวันเกิด, จดทะเบียนสมรสตามกฎหมาย พ.ศ. 2478, งานบวชและงานศพจัดในศาลาวัดและฌาปนสถานสมัยใหม่",
          loykrathong: "งานลอยกระทง: มีประกวดนางนพมาศ จุดดอกไม้ไฟ และงานวัดมหรสพทั่วประเทศ",
          religions: "มุมมองศาสนาและการอยู่ร่วมกัน: รัฐธรรมนูญคุ้มครองเสรีภาพในการนับถือศาสนา พุทธ คริสต์ อิสลาม ฮินดู ซิกข์ ร่วมกิจกรรมวันสำคัญของชาติด้วยกัน",
          vanishedJobs: "อาชีพโบราณที่ปัจจุบันไม่มีแล้ว: ช่างเรียงพิมพ์ตัวตะกั่วโรงพิมพ์, พนักงานเก็บเงินรถเมล์แบบกระบอกตั๋ว, พนักงานสลับสายโทรศัพท์, คนปั่นสามล้อถีบในกรุงเทพฯ",
          ancientMenu: "รายชื่ออาหารประจำยุค: ผัดไทย (ยุครัฐนิยม), ก๋วยเตี๋ยวเรือ, ข้าวแกงปักษ์ใต้/ภาคกลาง, ไอศกรีมกะทิหลอด",
          overseas: "การเดินทางไปต่างประเทศและเข้าเฝ้า: พระบรมวงศานุวงศ์เสด็จฯ เยือนสหรัฐอเมริกาและยุโรป พ.ศ. 2503 (จุดกำเนิดชุดไทยพระราชนิยม 8 แบบ), นักเรียนไทยไปศึกษาต่อต่างประเทศ",
          literature: "วรรณคดีและภาษาไทย: มัทนะพาธา (ร.6), สี่แผ่นดิน (คึกฤทธิ์), ข้างหลังภาพ (ศรีบูรพา), ลูกอีสาน, คำพิพากษา และพจนานุกรมราชบัณฑิตยสถาน"
        },
        "present-2569": {
          ceremonies: "งานบวชเณร-บวชพระ-แต่งงาน-ศพ: บวชเณรภาคฤดูร้อนและบวชพระแบบรักษ์โลกงดพลาสติก, งานแต่งสวมชุดไทยมรดกโลก, งานศพเรียบง่ายและถ่ายทอดสดให้ญาติทางไกล",
          loykrathong: "งานลอยกระทง: รณรงค์ลอยกระทงออนไลน์หรือกระทงขนมปัง/ใบตองย่อยสลายได้ ลดขยะในแม่น้ำลำคลอง",
          religions: "มุมมองศาสนา สิทธิมนุษยชน และความเท่าเทียม: สังคมพหุวัฒนธรรมดิจิทัลที่ยึดหลักการออกแบบเพื่อทุกคน (Universal Design) เคารพศักดิ์ศรีความเป็นมนุษย์ สิทธิคนพิการ ความหลากหลาย และความเท่าเทียมทางการศึกษา",
          vanishedJobs: "อาชีพที่เปลี่ยนผ่านในยุคดิจิทัล: ร้านเช่าวิดีโอ/เทปคาสเซ็ต, พนักงานส่งโทรเลข (ยกเลิกแล้ว), เปลี่ยนสู่ไรเดอร์ ครีเอเตอร์ และนักพัฒนาเทคโนโลยีช่วยเข้าถึง",
          ancientMenu: "รายชื่ออาหารร่วมสมัย: ต้มยำกุ้ง (มรดกวัฒนธรรม UNESCO 2567), ส้มตำ, ข้าวเหนียวมะม่วง, อาหารฟิวชันและอาหารคลีนส่งผ่านแอป",
          overseas: "การเดินทางไปต่างประเทศและเกียรติยศระดับโลก: คณะผู้แทนไทยเข้าร่วมประชุมอาเซียนและ UNESCO ณ เมืองเซี่ยเหมิน จีน (2 ธ.ค. 2569) ผลักดันชุดไทยขึ้นทะเบียนมรดกวัฒนธรรมโลกสำเร็จ",
          literature: "วรรณคดีและภาษาไทย: วรรณกรรมร่วมสมัย รางวัลซีไรต์ นิยายออนไลน์ หนังสือเสียง 1414Plus และหนังสืออักษรเบรลล์ภาษาไทย"
        }
      };

      var FOREIGN_TREATIES_DB = {
        "sukhothai-early": {
          foreigners: "ชาวต่างชาติ: พ่อค้าชาวมอญ จีน และขอมที่เดินทางผ่านหัวเมืองเหนือ",
          treaty: "การทูตและข้อตกลง: การติดต่อแลกเปลี่ยนสินค้าและการเจรจาสงบศึกกับหัวเมืองใกล้เคียง",
          tradeMsg: "คุณแลกเปลี่ยนเครื่องสังคโลกและของป่ากับพ่อค้าต่างถิ่นโดยไม่เสียภาษีผ่านด่าน (+12 ทรัพย์สิน, +6 ปัญญา)",
          audienceMsg: "คุณร่วมต้อนรับคณะทูตจากหัวเมืองพันธมิตร เรียนรู้มารยาทการทูตโบราณ (+10 ปัญญา, +8 ชื่อเสียง)"
        },
        "sukhothai-mid": {
          foreigners: "ชาวต่างชาติ: พ่อค้าจีนราชวงศ์หยวน มอญ และอินเดียที่นำผ้าและเครื่องเทศมาขาย",
          treaty: "สนธิสัญญาและการทูต: ระบบบรรณาการ (จิ้มก้อง) กับราชสำนักจีน และนโยบายการค้าเสรีไม่เก็บจกอบ",
          tradeMsg: "คุณค้าขายที่ตลาดปสานกับพ่อค้าจีนและมอญอย่างเสรีไม่เสียจกอบ (+15 ทรัพย์สิน, +6 ชื่อเสียง)",
          audienceMsg: "คุณได้เห็นขบวนทูตสุโขทัยเตรียมเครื่องราชบรรณาการเดินทางไปเมืองจีน (+10 ปัญญา, +8 ชื่อเสียง)"
        },
        "sukhothai-late": {
          foreigners: "ชาวต่างชาติ: พระสงฆ์ลังกาวงศ์และช่างฝีมือจากล้านนา-อยุธยา",
          treaty: "การทูต: การเชื่อมสัมพันธไมตรีทางศาสนาและเครือญาติระหว่างสุโขทัยกับอยุธยา",
          tradeMsg: "คุณแลกเปลี่ยนคัมภีร์ใบลานและเครื่องสังคโลกกับพ่อค้าหัวเมืองใต้ (+12 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณร่วมพิธีต้อนรับพระเถระลังกาวงศ์และคณะทูตจากอยุธยา (+10 ปัญญา, +8 ชื่อเสียง)"
        },
        "ayutthaya-early": {
          foreigners: "ชาวต่างชาติ: พ่อค้าจีนราชวงศ์หมิง อาหรับ เปอร์เซีย และอินเดีย",
          treaty: "การทูต: ระบบบรรณาการ (จิ้มก้อง) กับจีนและการตั้งย่านค้าขายต่างชาติริมเกาะเมือง",
          tradeMsg: "คุณต่อรองแลกเปลี่ยนไม้กฤษณาและงาช้างกับพ่อค้าสำเภาจีนได้เครื่องถ้วยลายคราม (+16 ทรัพย์สิน, +6 ปัญญา)",
          audienceMsg: "คุณช่วยขุนนางกรมคลังบันทึกบัญชีสินค้าบรรณาการ (+12 ปัญญา, +8 ชื่อเสียง)"
        },
        "ayutthaya-mid-trailok": {
          foreigners: "ชาวต่างชาติ: ชาวโปรตุเกส (เข้ามาภายหลัง พ.ศ. 2054) จีน มลายู และเปอร์เซีย",
          treaty: "ข้อตกลงการค้า: สนธิสัญญาทางไมตรีและการค้ากับโปรตุเกส (ชาติตะวันตกชาติแรก) และการคุมสินค้าต้องห้ามโดยพระคลังสินค้า",
          tradeMsg: "คุณค้าขายผ่านระบบพระคลังสินค้าและต่อรองราคากับพ่อค้าต่างชาติ (+14 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณศึกษาวิธีการจัดระเบียบต้อนรับทูตและพ่อค้าต่างชาติตามกฎมณเฑียรบาล (+12 ปัญญา, +8 ชื่อเสียง)"
        },
        "ayutthaya-mid-narai": {
          foreigners: "ชาวต่างชาติ: ฝรั่งเศส ฮอลันดา (VOC) อังกฤษ เปอร์เซีย จีน และหมู่บ้านญี่ปุ่น",
          treaty: "สนธิสัญญาสำคัญ: สนธิสัญญากับฮอลันดา (พ.ศ. 2207) และสนธิสัญญาทางไมตรีและการค้ากับฝรั่งเศส (พ.ศ. 2230) พร้อมคณะทูตโกษาปาน พ.ศ. 2228–2229",
          tradeMsg: "คุณเจรจาต่อรองสินค้าผ้าลายอย่างและเครื่องเทศกับพ่อค้าฝรั่งเศสและเปอร์เซียที่กรมท่า (+18 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณได้ร่วมสังเกตการณ์พิธีรับพระราชสาส์นจากราชสำนักฝรั่งเศสอย่างสมพระเกียรติ (+14 ปัญญา, +10 ชื่อเสียง)"
        },
        "ayutthaya-late": {
          foreigners: "ชาวต่างชาติ: พ่อค้าจีน กลุ่มชาวโปรตุเกส-มลายูที่เหลืออยู่ (ลดบทบาทชาติตะวันตกหลัง พ.ศ. 2231)",
          treaty: "นโยบายต่างประเทศ: ควบคุมการค้ากับตะวันตกอย่างเข้มงวดและหันมาพึ่งพาการค้ากับจีนมากขึ้น",
          tradeMsg: "คุณต่อรองแลกเปลี่ยนข้าวและของป่ากับนายสำเภาจีนเพื่อเก็บเสบียง (+14 ทรัพย์สิน, +8 เสบียง)",
          audienceMsg: "คุณติดตามข่าวสารการทูตและสถานการณ์ชายแดนอย่างใกล้ชิด (+10 ปัญญา, +8 ชื่อเสียง)"
        },
        "thonburi": {
          foreigners: "ชาวต่างชาติ: พ่อค้าสำเภาจีนและขุนนางพ่อค้าชาวจีนที่ช่วยกอบกู้เศรษฐกิจ",
          treaty: "การทูต: การส่งทูตไปเจริญสัมพันธไมตรีกับราชวงศ์ชิงของจีนเพื่อรับรองสถานะและสั่งซื้อข้าว",
          tradeMsg: "คุณช่วยต่อรองจัดซื้อข้าวสารจากเรือสำเภาจีนมาแบ่งปันชาวบ้าน (+12 เสบียง, +10 ทรัพย์สิน)",
          audienceMsg: "คุณร่วมต้อนรับคณะพ่อค้าและทูตจากเมืองจีนที่ท่าเรือกรุงธนบุรี (+10 ปัญญา, +8 ชื่อเสียง)"
        },
        "r1-r3": {
          foreigners: "ชาวต่างชาติ: โรเบิร์ต ฮันเตอร์ (นายห้างหันแตร เจ้าของห้างแรกในสยามที่นำแฝดสยาม อิน-จัน ไปอเมริกา), จีน, อังกฤษ, สหรัฐฯ, หมอบรัดเลย์ และบาทหลวงปาลเลอกัวซ์",
          treaty: "สนธิสัญญาสำคัญ: สนธิสัญญาเบอร์นีกับอังกฤษ (พ.ศ. 2369) และสนธิสัญญาโรเบิร์ตส์กับสหรัฐอเมริกา (พ.ศ. 2376 - สนธิสัญญาแรกกับสหรัฐฯ)",
          tradeMsg: "คุณต่อรองค้าขายน้ำตาลทรายและสินค้าสำเภาหลวงกับพ่อค้าจีนและอังกฤษ (+16 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณศึกษารายละเอียดสนธิสัญญาเบอร์นีและโรเบิร์ตส์ รวมถึงการพิมพ์หนังสือไทยยุคแรก (+14 ปัญญา, +8 ชื่อเสียง)"
        },
        "r4-r5": {
          foreigners: "ชาวต่างชาติ: อังกฤษ (เซอร์จอห์น เบาว์ริง) ฝรั่งเศส สหรัฐฯ และชาติยุโรปจำนวนมากในกรุงเทพฯ",
          treaty: "สนธิสัญญาสำคัญ: สนธิสัญญาเบาว์ริง (พ.ศ. 2398) ลดภาษีเหลือ 3% และเกิดสิทธิสภาพนอกอาณาเขต รวมถึงสนธิสัญญาสยาม-ฝรั่งเศส ร.ศ. 112 (พ.ศ. 2436)",
          tradeMsg: "คุณค้าขายข้าวส่งออกในยุคการค้าเสรีหลังสนธิสัญญาเบาว์ริง (+18 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณร่วมแปลเอกสารการทูตและวิเคราะห์ผลกระทบของสนธิสัญญาเบาว์ริงและวิกฤต ร.ศ. 112 (+16 ปัญญา, +10 ชื่อเสียง)"
        },
        "r6-2540": {
          foreigners: "ชาวต่างชาติ: ชาติพันธมิตรตะวันตก ญี่ปุ่นช่วงสงครามโลกครั้งที่ 2 นักลงทุน และประเทศสมาชิกอาเซียน",
          treaty: "สนธิสัญญาสำคัญ: การเจรจายกเลิกสิทธิสภาพนอกอาณาเขตสำเร็จ (พ.ศ. 2480–2481), กติกาเสรีไทยหลังสงครามโลก, ปฏิญญากรุงเทพฯ ก่อตั้งอาเซียน (พ.ศ. 2510)",
          tradeMsg: "คุณติดต่อค้าขายและส่งออกสินค้าไทยสู่ตลาดอาเซียนและตลาดโลก (+16 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณศึกษาความสำเร็จของการทูตไทยในการยกเลิกสิทธิสภาพนอกอาณาเขตและการก่อตั้งอาเซียน (+14 ปัญญา, +8 ชื่อเสียง)"
        },
        "present-2569": {
          foreigners: "ชาวต่างชาติ: คู่ค้าอาเซียน นักท่องเที่ยวทั่วโลก และนักพัฒนาเทคโนโลยีดิจิทัลข้ามพรมแดน",
          treaty: "ข้อตกลงระหว่างประเทศ: ประชาคมอาเซียน (AEC), กรอบการค้าดิจิทัล และถ้อยแถลงร่วมหยุดยิง GBC 16 ข้อ ไทย–กัมพูชา (27 ธ.ค. 2568)",
          tradeMsg: "คุณเจรจาขายสินค้าออนไลน์และส่งออกไปยังลูกค้าต่างประเทศผ่านแพลตฟอร์มดิจิทัล (+18 ทรัพย์สิน, +8 ปัญญา)",
          audienceMsg: "คุณติดตามข่าวสารกรอบความร่วมมืออาเซียนและข้อตกลงสันติภาพชายแดนจากแหล่งทางการ (+14 ปัญญา, +10 ชื่อเสียง)"
        }
      };

      var ERA_GUARANTEED_LIFE_EVENTS = {
        "sukhothai": [
          { text: "ประเพณีงานบวชเณรและบวชพระสมัยสุโขทัย: ชุมชนร่วมขบวนแห่ไปยังวัดอรัญญิก ฟังพระสงฆ์ลังกาวงศ์เทศนาและร่วมงานบุญกฐิน", health: 2, supplies: 4, bond: 8, rep: 5 },
          { text: "เทศกาลเผาเทียนเล่นไฟและลอยประทีป: ผู้คนจุดประทีปบูชาริมตระพังและแลกเปลี่ยนข้าวตาก-น้ำอ้อยในตลาดปสาน", health: 2, supplies: 6, bond: 7, rep: 4 },
          { text: "ประเพณีลงแขกและทำขวัญข้าว: เพื่อนบ้านช่วยกันเกี่ยวข้าวและดูแลทำนบพระร่วง (สรีดภงส์) พร้อมแบ่งปันปลาปิ้งน้ำพริกหลังเลิกงาน", health: 3, supplies: 8, bond: 8, rep: 4 },
          { text: "เดินผ่านเตาทุเรียงและตลาดปสานปลอดจกอบ: ช่างปั้นเครื่องสังคโลกกำลังนำถ้วยชามลงเรือค้าขายกับพ่อค้ามอญและจีน", health: 0, supplies: 4, bond: 5, rep: 5 },
          { text: "เหตุการณ์หน้าประตูวังสุโขทัย: คุณเห็นชาวบ้านมาสั่นกระดิ่งร้องทุกข์ต่อพ่อขุน และได้เห็นความยุติธรรมแบบใกล้ชิด", health: 1, supplies: 2, bond: 6, rep: 7 },
          { text: "คณะทูตจากอาณาจักรล้านนาและตามพรลิงค์: พ่อค้าจากเชียงใหม่ของพญามังรายและเมืองท่านครศรีธรรมราชแวะมาแลกเปลี่ยนสินค้าและข่าวสาร", health: 1, supplies: 4, bond: 7, rep: 6 },
          { text: "วงอ่านลายสือไทยและฟังเทศน์ไตรภูมิพระร่วง: ผู้เฒ่าเล่าเรื่องจักรวาลและหลักศีลธรรมจากเตภูมิกถาให้เด็กและผู้ใหญ่ฟัง", health: 1, supplies: 2, bond: 6, rep: 6 }
        ],
        "ayutthaya": [
          { text: "ประเพณีบวชนาคและบวชเรียนสมัยอยุธยา: ครอบครัวจัดขบวนแห่นาคทางเรือไปอุปสมบทที่วัด เพื่อศึกษาภาษาไทย จินดามณี และพระธรรมวินัย", health: 2, supplies: 4, bond: 9, rep: 6 },
          { text: "พระราชพิธีจองเปรียงและลอยกระทง: ชาวบ้านและขุนนางทุกศักดินาร่วมลอยประทีปริมคลอง พร้อมลิ้มรสอาหารไทยโบราณอย่างแกงรัญจวนและหมูสร่ง", health: 3, supplies: 5, bond: 8, rep: 5 },
          { text: "ล่องเรือผ่านเมืองละโว้และหอดูดาวสมัยสมเด็จพระนารายณ์: คุณเห็นนักดาราศาสตร์ตั้งกล้องโทรทรรศน์ส่องดวงดาวและได้ยินข่าวคณะทูตโกษาปานเตรียมเดินทางไปฝรั่งเศส", health: 1, supplies: 3, bond: 6, rep: 8 },
          { text: "พบหมอหลวงปรุงยาตามตำราพระโอสถพระนารายณ์: ชาวบ้านได้รับความรู้เรื่องสมุนไพรไทยแก้ไข้และบำรุงธาตุอย่างถูกวิธี", health: 6, supplies: 3, bond: 6, rep: 5 },
          { text: "ลานมวยไทยและเพลงเรือริมคลอง: ผู้คนร้องเพลงเรือโต้ตอบกันอย่างสนุกสนาน และชมการฝึกแม่ไม้มวยไทยอันโด่งดังสมัยพระเจ้าเสือ", health: 4, supplies: 3, bond: 9, rep: 5 },
          { text: "เหตุการณ์ทุ่งโล่งลุ่มน้ำเจ้าพระยา: ระหว่างพายเรือผ่านทุ่งหญ้า คุณเห็นฝูง 'สมัน' กวางเขาสุ่มวิ่งผ่าน และแวะซื้อเครื่องเทศจากย่านพ่อค้าต่างชาติ", health: 0, supplies: 5, bond: 4, rep: 6 },
          { text: "วงวรรณคดีอยุธยา: ชาวบ้านฟังขับกาพย์เห่เรือของเจ้าฟ้าธรรมธิเบศร และผู้รู้สอนอ่านเขียนจากแบบเรียนจินดามณี", health: 2, supplies: 2, bond: 7, rep: 7 }
        ],
        "thonburi": [
          { text: "งานบวชและฟื้นฟูพระอารามกรุงธนบุรี: ชาวพุทธ ชาวมุสลิมกุฎีใหญ่ และชาวคริสต์กุฎีจีนต่างช่วยเหลือเกื้อกูลกันในชุมชนริมน้ำ", health: 2, supplies: 5, bond: 10, rep: 6 },
          { text: "งานบุญและแบ่งปันข้าวสารจากสำเภาจีน: ชาวบ้านร่วมกันหุงข้าวต้มและทำอาหารแบ่งปันผู้ยากไร้หลังสงคราม", health: 4, supplies: 8, bond: 9, rep: 6 },
          { text: "ข่าววีรกรรมนายขนมต้ม (พ.ศ. 2318): ชาวบ้านริมคลองเล่าขานด้วยความภาคภูมิใจถึงยอดมวยไทยที่ชกชนะนักมวยต่างแดนต่อหน้าพระที่นั่งพระเจ้ามังระ", health: 3, supplies: 2, bond: 8, rep: 8 },
          { text: "ประเพณีลอยกระทงและชมเพลงเทพทอง: ผู้คนลอยกระทงใบตองริมฝั่งธนบุรีขอพรให้บ้านเมืองพ้นภัยศึก", health: 2, supplies: 3, bond: 8, rep: 5 }
        ],
        "r1-r3": [
          { text: "ประเพณีบวชเณร-บวชพระและสักวาทางน้ำสมัย ร.1–3: ขบวนแห่นาคพายเรือลัดเลาะคลองขุดใหม่ ท่ามกลางเสียงขับเสภาและวงปี่พาทย์", health: 2, supplies: 4, bond: 9, rep: 6 },
          { text: "เดินผ่านโรงพิมพ์และคลินิกปลูกฝีของหมอบรัดเลย์ (พ.ศ. 2378–2387): คุณได้เห็นแท่นพิมพ์ภาษาไทยเครื่องแรกและชาวบ้านมารับการปลูกฝีป้องกันไข้ทรพิษอย่างคึกคัก", health: 6, supplies: 4, bond: 6, rep: 8 },
          { text: "วันสำคัญที่วัดโพธิ์และย่านกุฎีจีน: ผู้คนไปอ่านจารึกวิชาแพทย์-ฤๅษีดัดตนที่วัดพระเชตุพนฯ แวะชมสินค้าที่ห้างหันแตร และชิมข้าวแช่กับปลาแห้งแตงโม", health: 4, supplies: 5, bond: 7, rep: 6 },
          { text: "ข่าวการชำระกฎหมายตราสามดวง (พ.ศ. 2347) และสังคายนาพระไตรปิฎก: ขุนนางและชาวบ้านต่างชื่นชมความเที่ยงธรรมและการทำนุบำรุงพระศาสนา", health: 1, supplies: 3, bond: 7, rep: 8 },
          { text: "วงเสภาและกลอนสุนทรภู่: ชุมชนนั่งฟังขับเสภาขุนช้างขุนแผนและนิทานคำกลอนพระอภัยมณีริมท่าน้ำยามเย็น", health: 2, supplies: 3, bond: 8, rep: 6 }
        ],
        "r4-r5": [
          { text: "เดินผ่านโรงพยาบาลศิริราช (พ.ศ. 2431): คุณได้เห็นโรงพยาบาลหลวงแห่งแรกของไทยดูแลผู้ป่วยและหญิงคลอดบุตรด้วยวิชาการแพทย์สมัยใหม่", health: 6, supplies: 4, bond: 7, rep: 7 },
          { text: "สถานีรถไฟและที่ทำการโทรเลขสมัย ร.5: ผู้คนตื่นตาตื่นใจกับขบวนรถไฟหลวงสายแรก เสียงเคาะรหัสโทรเลข และธนบัตรสยามรุ่นแรก (พ.ศ. 2445)", health: 2, supplies: 5, bond: 6, rep: 8 },
          { text: "งานวัดและประเพณีลอยกระทงคลองผดุงกรุงเกษม: ผู้คนนั่งรถรางไฟฟ้าและเรือกลไฟมาเที่ยวงาน ชมเพลงฉ่อย ลิเก และชิมน้ำแข็งใส", health: 3, supplies: 5, bond: 8, rep: 5 },
          { text: "วิถีชีวิตหลังเลิกทาสและระบบโฉนดตราแดง (พ.ศ. 2444): เสรีชนทำนาทุ่งรังสิตถือกรรมสิทธิ์ที่ดินอย่างมั่นคง และส่งบุตรหลานเข้าโรงเรียนหลวง", health: 2, supplies: 7, bond: 7, rep: 7 },
          { text: "กระแสวรรณคดีเปิดโลกกว้างและศาลยุติธรรมใหม่: ผู้คนคุยกันถึงนิราศลอนดอนของหม่อมราโชทัย พระราชนิพนธ์ไกลบ้าน และโรงเรียนกฎหมายของกรมหลวงราชบุรีดิเรกฤทธิ์", health: 2, supplies: 3, bond: 6, rep: 8 }
        ],
        "r6-2540": [
          { text: "พบ มิสเจเนวีฟ คอล์ฟิลด์ (Miss Genevieve Caulfield) ที่ย่านศาลาแดง (พ.ศ. 2482): ระหว่างเดินผ่านถนนศาลาแดง คุณได้พบสตรีตาบอดชาวอเมริกันและ นพ.ฝน แสงสิงแก้ว กำลังเปิด 'โรงเรียนสอนคนตาบอดกรุงเทพ' แห่งแรกของไทย และทดลองสอนอักษรเบรลล์ภาษาไทยให้เด็กตาบอดด้วยความอบอุ่น", health: 3, supplies: 4, bond: 10, rep: 10 },
          { text: "ผ่านจุฬาลงกรณ์มหาวิทยาลัย (พ.ศ. 2459) และโรงเรียนประชาบาล: บรรยากาศหลังประกาศใช้ พ.ร.บ.ประถมศึกษา พ.ศ. 2464 เด็กไทยทุกฐานะได้เข้าเรียนหนังสืออย่างทั่วถึง", health: 2, supplies: 4, bond: 7, rep: 8 },
          { text: "บรรยากาศ พ.ศ. 2486–2488 ยุคสงครามโลกครั้งที่ 2 และรำวงมาตรฐาน: ชาวบ้านร่วมใจประหยัดเสบียง แอบฟังข่าวขบวนการเสรีไทยทางวิทยุ และผ่อนคลายความตึงเครียดด้วยรำวงมาตรฐาน", health: 2, supplies: 5, bond: 9, rep: 7 },
          { text: "งานบวชนาคหมู่และบรรพชาสามเณรภาคฤดูร้อน: ครอบครัวจัดงานบวชอย่างอบอุ่นในศาลาวัด พร้อมฉลองชุดไทยพระราชนิยมและอาหารงานบุญ", health: 2, supplies: 5, bond: 9, rep: 6 },
          { text: "ก้าวสำคัญสิทธิคนพิการไทย (พ.ศ. 2534): ได้รับฟังข่าวการประกาศใช้ พ.ร.บ.ฟื้นฟูสมรรถภาพคนพิการ พ.ศ. 2534 และการรวมพลังขององค์กรคนตาบอดไทยเพื่อสิทธิที่เท่าเทียม", health: 3, supplies: 4, bond: 9, rep: 9 }
        ],
        "present-2569": [
          { text: "งานบวชยุคใหม่และบวชเณรภาคฤดูร้อนยุคปัจจุบัน: จัดงานเรียบง่ายรักษ์โลก ลดขยะพลาสติก และมีพระไตรปิฎกอักษรเบรลล์/หนังสือเสียงให้ผู้พิการทางการเห็นร่วมพิธีได้เท่าเทียม", health: 3, supplies: 4, bond: 9, rep: 7 },
          { text: "กระแสสวมชุดไทยมรดกโลก UNESCO (2 ธ.ค. 2569): ชุมชนแต่งชุดไทยพระราชนิยมและผ้าทอท้องถิ่น 4 ภาคร่วมงานสงกรานต์และลอยกระทงอย่างภาคภูมิใจ", health: 3, supplies: 5, bond: 9, rep: 8 },
          { text: "กิจกรรมชุมชนยุคดิจิทัลปัจจุบัน: เพื่อนตาบอดและเพื่อนตาดีร่วมเล่นเกมบน Games for All, แข่งกีฬาโกลบอล, ฟังหนังสือเสียงผ่าน 1414Plus และใช้บริการแพทย์ทางไกล (Telemedicine)", health: 4, supplies: 5, bond: 9, rep: 8 },
          { text: "งานมหกรรมพหุวัฒนธรรม 4 ภาค: ภาคเหนือจัดยี่เป็ง ภาคอีสานแสดงหมอลำแคน ภาคใต้แสดงโนราและหนังตะลุง ทุกคนเข้าถึงได้อย่างเท่าเทียมด้วยคำบรรยายเสียง", health: 3, supplies: 4, bond: 10, rep: 7 }
        ]
      };

      var PROVERBS_RIDDLES_DB = {
        "sukhothai": {
          proverb: "สุภาษิตประจำยุค (สุภาษิตพระร่วง): 'เมื่อน้อยให้เรียนวิชา ให้หาสินเมื่อใหญ่' (วัยเด็กให้ตั้งใจเรียน โตขึ้นจึงสร้างฐานะ)",
          riddle: "ปริศนาคำทายไทยโบราณ: 'อะไรเอ่ย ต้นเท่าครก ใบปรกดิน?'",
          opts: ["ตะไคร้", "ต้นตาล", "ต้นข้าว"],
          ans: 0,
          exp: "คำตอบคือ ตะไคร้ (กอตะไคร้โคนแน่นและใบโน้มลงดิน)"
        },
        "ayutthaya": {
          proverb: "สุภาษิตประจำยุค (โคลงโลกนิติ): 'ก้านบัวบอกลึกตื้น ชลธาร มารยาทส่อสันดาน ชาติเชื้อ'",
          riddle: "ปริศนาคำทายไทยโบราณ: 'อะไรเอ่ย สูงเทียมฟ้า ต่ำกว่าหญ้านิดเดียว?'",
          opts: ["ภูเขา", "ก้อนเมฆ", "ยอดไผ่"],
          ans: 0,
          exp: "คำตอบคือ ภูเขา (ยอดสูงเทียมฟ้า แต่ตีนเขาอยู่ต่ำติดพื้นหญ้า)"
        },
        "thonburi-r3": {
          proverb: "สำนวนประจำยุค: 'กรุงศรีอยุธยาไม่สิ้นคนดี' และ 'ปลูกเรือนตามใจผู้อยู่ ผูกอู่ตามใจผู้นอน'",
          riddle: "ปริศนาคำทายไทยโบราณ: 'อะไรเอ่ย ตัวดำเหมือนถ่าน วิ่งผ่านน้ำใส?'",
          opts: ["เรือแจว/เรือพาย", "เงาเมฆ", "ปลาไหล"],
          ans: 0,
          exp: "คำตอบคือ เรือไม้ทาชันสีดำที่พายแล่นไปในลำน้ำเจ้าพระยา"
        },
        "r4-r5": {
          proverb: "คติสอนใจยุคปฏิรูป: 'ความรู้คือแสงสว่าง ปัญญาคืออาวุธรักษาบ้านเมือง'",
          riddle: "ปริศนาคำทายยุค ร.5: 'อะไรเอ่ย มีหัวมีหาง วิ่งตามรางเหล็ก ส่งเสียงหวูดดัง?'",
          opts: ["รถไฟ", "รถรางม้า", "เรือสำเภา"],
          ans: 0,
          exp: "คำตอบคือ รถไฟ (เริ่มสร้างในสมัยรัชกาลที่ 5)"
        },
        "modern": {
          proverb: "แนวคิดยุคปัจจุบัน: 'ความเท่าเทียมและการออกแบบเพื่อทุกคน (Universal Design) ทำให้สังคมเดินหน้าไปด้วยกัน'",
          riddle: "ปริศนาทบทวนยุคดิจิทัล: 'อะไรเอ่ย ไม่มีตา แต่ช่วยคนตาบอดอ่านหนังสือและเล่นเกมได้ทุกที่?'",
          opts: ["โปรแกรมอ่านหน้าจอ (VoiceOver/TalkBack/NVDA)", "แว่นขยาย", "ไฟฉาย"],
          ans: 0,
          exp: "คำตอบคือ โปรแกรมอ่านหน้าจอ (Screen Reader)"
        }
      };

      var RANDOM_EVENTS = [
        { text: "ฝนตกชุกผิดฤดู ทำให้น้ำในลำคลองเอ่อล้น ชุมชนต้องช่วยกันกั้นคันดิน", health: -2, supplies: -5, bond: 6, rep: 3 },
        { text: "มีงานบุญหรือการแบ่งปันอาหารในชุมชน ผู้คนต่างช่วยเหลือเกื้อกูลกัน", health: 4, supplies: 5, bond: 8, rep: 4 },
        { text: "เกิดข่าวลือเรื่องสินค้าขึ้นราคาในตลาด พ่อค้าแม่ค้าต่างเร่งปรับตัว", health: 0, supplies: -4, bond: 2, rep: 1 },
        { text: "อากาศเปลี่ยนแปลงฉับพลัน ทำให้มีผู้ป่วยเป็นไข้หลายคน", health: -5, supplies: 0, bond: 4, rep: 2 }
      ];

      function renderStage() {
        var ctxObj = getCurrentContextObj();
        if (state.stageIndex >= state.stages.length) {
          finishLife();
          return;
        }

        currentNpcTalked = false;
        currentMissionCompleted = false;
        currentAudioChallengeDone = false;
        state.diceUsedThisStage = false;
        state.culturalDoneThisStage = false;
        document.getElementById("btn-cultural-craft").disabled = false;
        document.getElementById("cultural-reply").textContent = "";
        document.getElementById("btn-fate-dice").disabled = false;
        document.getElementById("market-reply").textContent = "";
        document.getElementById("live-journal-panel").classList.add("hidden");
        document.getElementById("btn-toggle-journal").setAttribute("aria-expanded", "false");
        var hintPanelEl = document.getElementById("beginner-hint-panel");
        if (hintPanelEl) hintPanelEl.classList.add("hidden");
        state.__stageChoiceLocked = -1;
        if (typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true);
        var hintBtnEl = document.getElementById("btn-history-hint");
        if (hintBtnEl) hintBtnEl.setAttribute("aria-expanded", "false");

        var st = state.stages[state.stageIndex];
        var stageProgressLabel = "ฉากที่ " + (state.stageIndex + 1) + " จาก " + state.stages.length;
        document.getElementById("era-banner").textContent = stageProgressLabel + " | " + ctxObj.name + " | โหมด: " + (
          state.mode === "war" ? "เอาตัวรอดในยุคสงคราม" :
          state.mode === "historical" ? "ประวัติศาสตร์จริง" :
          state.mode === "figure" ? "บุคคลสำคัญ" :
          state.mode === "timerift" ? "ผจญภัยรอยแยกกาลเวลา (โลกสมมติ)" : "ประวัติศาสตร์ทางเลือก (โลกสมมติ)"
        );

        document.getElementById("season-text").textContent = "สภาพอากาศและบรรยากาศช่วงนี้: " + (st.season || "ภูมิอากาศตามฤดูกาลของไทย");

        var randBox = document.getElementById("random-event-box");
        var coopBox = document.getElementById("coop-box");
        if (state.roomCode) {
          coopBox.classList.remove("hidden");
          document.getElementById("coop-room-label").textContent = state.roomCode;
          document.getElementById("coop-reply").textContent = "";
        } else {
          coopBox.classList.add("hidden");
        }

        if (state.stageIndex >= 1 && state.stageIndex <= 4) {
          var poolKey = "present-2569";
          var cId = ctxObj.id || "";
          if (cId.indexOf("sukhothai") === 0) poolKey = "sukhothai";
          else if (cId.indexOf("ayutthaya") === 0 || state.mode === "war") poolKey = "ayutthaya";
          else if (cId === "thonburi") poolKey = "thonburi";
          else if (cId === "r1-r3") poolKey = "r1-r3";
          else if (cId === "r4-r5") poolKey = "r4-r5";
          else if (cId === "r6-2540") poolKey = "r6-2540";
          var eraPool = (ERA_GUARANTEED_LIFE_EVENTS[poolKey] || []).concat(RANDOM_EVENTS);
          var ev = seededPick(eraPool, (state.stageIndex * 7) + state.generation);
          state.health = Math.max(0, Math.min(100, state.health + ev.health));
          state.supplies = Math.max(0, Math.min(100, state.supplies + ev.supplies));
          state.bond = Math.max(0, state.bond + ev.bond);
          state.reputation = Math.max(0, state.reputation + ev.rep);
          document.getElementById("random-event-text").textContent = ev.text +
            " (สุขภาพ " + (ev.health >= 0 ? "+" : "") + ev.health +
            ", เสบียง " + (ev.supplies >= 0 ? "+" : "") + ev.supplies +
            ", ความสัมพันธ์ +" + ev.bond + ", ชื่อเสียง +" + ev.rep + ")";
          randBox.classList.remove("hidden");
        } else {
          randBox.classList.add("hidden");
        }

        updateStatusUI();
        document.getElementById("compass-reply").textContent = "";

        var badgesEl = document.getElementById("scene-badges");
        badgesEl.innerHTML = "";
        var bMode = document.createElement("span");
        bMode.className = "badge " + ((state.mode === "alternative" || state.mode === "timerift") ? "badge-lvl4" : state.mode === "war" ? "badge-lvl3" : "badge-lvl1");
        bMode.textContent = state.mode === "timerift" ? "รอยแยกกาลเวลา (โลกสมมติ)" : state.mode === "alternative" ? "โลกสมมติ" : state.mode === "war" ? "โหมดเอาตัวรอดในยุคสงคราม" : "แกนประวัติศาสตร์จริง";
        badgesEl.appendChild(bMode);

        var bEv = document.createElement("span");
        bEv.className = "badge badge-lvl2";
        bEv.textContent = st.evidence.level;
        badgesEl.appendChild(bEv);

        document.getElementById("scene-title").textContent = st.ageLabel;
        document.getElementById("scene-audio-desc").textContent = "เสียงบรรยากาศรอบตัว: " + st.audioDesc;

        var visionNote = state.vision === "blind"
          ? " [บริบทตัวละครตาบอด: คุณใช้ไหวพริบ การวิเคราะห์ข้อมูล การสื่อสาร และความสามารถเฉพาะตัวร่วมตัดสินใจกับชุมชนในยุคนั้นอย่างมีศักดิ์ศรี] "
          : (state.vision === "low-vision"
            ? " [บริบทตัวละครสายตาเลือนราง: คุณปรับวิธีรับรู้ข้อมูลและใช้ศักยภาพด้านการวางแผนและการสื่อสารร่วมกับผู้คนในยุคนั้น] "
            : "");
        var altNote = state.mode === "alternative"
          ? " [หมายเหตุโหมดประวัติศาสตร์ทางเลือก: เหตุการณ์นี้เปิดให้ทดลองคิดต่างจากประวัติศาสตร์จริง] "
          : "";

        var fullNarrative = st.narrative + visionNote + altNote;
        document.getElementById("scene-narrative").textContent = fullNarrative;
        document.getElementById("scene-news").textContent = st.news;

        document.getElementById("evidence-level").textContent = "ระดับความน่าเชื่อถือ: " + st.evidence.level;
        document.getElementById("evidence-facts").textContent = "ข้อเท็จจริงและหลักฐาน: " + st.evidence.facts;
        document.getElementById("evidence-debate").textContent = "ข้อถกเถียงทางประวัติศาสตร์: " + st.evidence.debate;
        document.getElementById("evidence-source").textContent = "แหล่งอ้างอิง: " + st.evidence.source;
        document.getElementById("evidence-reflection").textContent = st.evidence.reflection;
        document.getElementById("evidence-panel").classList.add("hidden");
        document.getElementById("btn-toggle-evidence").setAttribute("aria-expanded", "false");
        document.getElementById("wiki-result").classList.add("hidden");
        document.getElementById("wiki-result").innerHTML = "";

        document.getElementById("npc-title").textContent = "ผู้คนรอบตัว (NPC): " + st.npc.name;
        document.getElementById("npc-desc").textContent = "บทบาท: " + st.npc.role;
        document.getElementById("npc-reply").textContent = "";
        document.getElementById("btn-npc-talk").disabled = false;
        document.getElementById("btn-npc-help").disabled = false;
        document.getElementById("btn-npc-specialist").disabled = false;

        var mBox = document.getElementById("mission-box");
        var mControls = document.getElementById("mission-controls");
        var mResult = document.getElementById("mission-result");
        mResult.textContent = "";
        mControls.innerHTML = "";

        if (st.mission) {
          mBox.classList.remove("hidden");
          document.getElementById("mission-title").textContent = st.mission.title;
          document.getElementById("mission-desc").textContent = st.mission.desc;
          st.mission.options.forEach(function (opt) {
            var mBtn = document.createElement("button");
            mBtn.type = "button";
            mBtn.className = "btn btn-block";
            mBtn.textContent = opt.text;
            mBtn.addEventListener("click", function () {
              if (currentMissionCompleted) return;
              currentMissionCompleted = true;
              state.missionsDone++;
              state.wisdom += (opt.wisdom || 0);
              state.wealth += (opt.wealth || 0);
              state.supplies = Math.max(0, Math.min(100, state.supplies + (opt.supplies || 0)));
              state.bond = Math.max(0, state.bond + (opt.bond || 0));
              state.reputation = Math.max(0, state.reputation + (opt.rep || 0));
              if (opt.skillGain) state.careerLevel = Math.min(5, state.careerLevel + opt.skillGain);
              mResult.textContent = opt.msg;
              mControls.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
              if (opt.correct) AudioEngine.playCue("win");
              else AudioEngine.playCue("choice");
              updateStatusUI();
              saveAutoState();
              announce(opt.msg);
            });
            mControls.appendChild(mBtn);
          });
        } else {
          mBox.classList.add("hidden");
        }

        // 3D Audio Challenge System
        var acBox = document.getElementById("audio-challenge-box");
        var acOpts = document.getElementById("ac-options");
        var acRes = document.getElementById("ac-result");
        acRes.textContent = "";
        acOpts.innerHTML = "";

        if (st.audioChallenge) {
          acBox.classList.remove("hidden");
          document.getElementById("ac-title").textContent = st.audioChallenge.title;
          document.getElementById("ac-desc").textContent = st.audioChallenge.desc + " (" + st.audioChallenge.hint + ")";
          var playBtn = document.getElementById("btn-ac-play");
          playBtn.onclick = function () {
            AudioEngine.playDirectionalCue(st.audioChallenge.targetDir, st.soundProfile);
            announce("เล่นสัญญาณเสียง 3 มิติแล้ว: " + st.audioChallenge.hint);
          };
          [
            { dir: "left", label: "เสียงมาจากทางซ้าย" },
            { dir: "front", label: "เสียงมาจากด้านหน้า" },
            { dir: "right", label: "เสียงมาจากทางขวา" }
          ].forEach(function (dObj) {
            var ab = document.createElement("button");
            ab.type = "button";
            ab.className = "btn";
            ab.textContent = dObj.label;
            ab.addEventListener("click", function () {
              if (currentAudioChallengeDone) return;
              currentAudioChallengeDone = true;
              acOpts.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
              if (dObj.dir === st.audioChallenge.targetDir) {
                state.audioChallengesWon++;
                state.wisdom += 8;
                state.reputation += 4;
                AudioEngine.playCue("win");
                acRes.textContent = st.audioChallenge.rewardMsg;
                announce(st.audioChallenge.rewardMsg);
              } else {
                state.wisdom += 2;
                AudioEngine.playCue("choice");
                acRes.textContent = "ยังไม่ตรงทิศทางที่ถูกต้อง แต่คุณได้ฝึกการฟัง (+2 ปัญญา)";
                announce(acRes.textContent);
              }
              updateStatusUI();
              saveAutoState();
            });
            acOpts.appendChild(ab);
          });
        } else {
          acBox.classList.add("hidden");
        }

        var activeChoices = st.choices.slice();
        // Dynamic Role-Specific Choices in War Mode (Stages 2–3)
        if (state.mode === "war" && state.stageIndex >= 1 && state.stageIndex <= 2) {
          if (state.role.indexOf("ทหาร") !== -1) {
            activeChoices.push({
              text: "[บทบาททหารแนวหน้า] ตั้งแนวรับและคุ้มกันเส้นทางอพยพของชาวบ้าน",
              health: -6, wealth: 4, wisdom: 10, supplies: -4, bond: 10, rep: 14,
              note: "ความกล้าหาญในแนวหน้าช่วยให้พลเรือนอพยพได้ปลอดภัย"
            });
          } else if (state.role.indexOf("แพทย์") !== -1) {
            activeChoices.push({
              text: "[บทบาทแพทย์และผู้ดูแล] เปิดจุดคัดกรองและรักษาผู้บาดเจ็บอย่างเร่งด่วน",
              health: 4, wealth: 2, wisdom: 14, supplies: -4, bond: 14, rep: 12,
              note: "การปฐมพยาบาลที่ทันท่วงทีช่วยรักษาชีวิตผู้คนไว้ได้จำนวนมาก"
            });
          } else if (state.role.indexOf("อพยพ") !== -1) {
            activeChoices.push({
              text: "[บทบาทชาวบ้านผู้อพยพ] นำทางกลุ่มอพยพผ่านเส้นทางปลอดภัยและแบ่งน้ำดื่ม",
              health: 2, wealth: 0, wisdom: 10, supplies: 6, bond: 12, rep: 8,
              note: "ความสามัคคีของผู้อพยพช่วยให้ทุกคนผ่านพ้นช่วงยากลำบาก"
            });
          } else {
            activeChoices.push({
              text: "[บทบาทครอบครัวแนวหลัง] เตรียมเสบียงแห้ง เสื้อผ้า และดูแลเด็กกับผู้สูงอายุ",
              health: 4, wealth: 6, wisdom: 10, supplies: 8, bond: 12, rep: 10,
              note: "แนวหลังที่เข้มแข็งคือหลักยึดสำคัญของทุกคนในยามศึก"
            });
          }
        }
                // Dynamic Role-Specific & Blind-Specific Choices in Stages 2–4
        if (state.stageIndex >= 1 && state.stageIndex <= 3 && state.mode !== "war") {
          if (state.role.indexOf("หมอ") !== -1) {
            activeChoices.push({
              text: "[ทางเลือกเฉพาะอาชีพ] ปรุงยาสมุนไพรและตรวจรักษาชาวบ้านที่เจ็บป่วยในชุมชน",
              health: 4, wealth: 8, wisdom: 14, rep: 8, skillGain: 1, trait: "healer",
              note: "วิชาแพทย์ของคุณช่วยชีวิตผู้คนในชุมชนไว้ได้มาก"
            });
          } else if (state.role.indexOf("ปรุงอาหาร") !== -1 || state.role.indexOf("คลองสระบัว") !== -1) {
            activeChoices.push({
              text: "[ทางเลือกเฉพาะอาชีพ] คิดค้นตำรับอาหารพื้นบ้านและแบ่งปันความรู้เรื่องน้ำสะอาดให้เรือนใกล้เคียง",
              health: 4, wealth: 12, wisdom: 10, rep: 7, skillGain: 1, trait: "merchant",
              note: "ฝีมืออาหารและการจัดการของคุณเป็นที่เลื่องลือไปทั่วตลาด"
            });
          } else if (state.role.indexOf("บางระจัน") !== -1 || state.role.indexOf("ขุนศึก") !== -1 || state.role.indexOf("สาส์นลับ") !== -1 || state.role.indexOf("ทหาร") !== -1) {
            activeChoices.push({
              text: "[ทางเลือกเฉพาะอาชีพ] อาสาลาดตระเวน คุ้มกันสาส์นสำคัญ และฝึกซ้อมป้องกันชุมชน",
              health: -2, wealth: 6, wisdom: 12, rep: 10, skillGain: 1, trait: "warrior",
              note: "ความกล้าหาญและวินัยของคุณช่วยคุ้มครองผู้คนรอบข้าง"
            });
          } else if (state.role.indexOf("ภาษา") !== -1 || state.role.indexOf("ทูต") !== -1 || state.role.indexOf("อาลักษณ์") !== -1 || state.role.indexOf("นางใน") !== -1) {
            activeChoices.push({
              text: "[ทางเลือกเฉพาะอาชีพ] บันทึกเหตุการณ์สำคัญ แปลเอกสาร และเจรจาเชื่อมความเข้าใจระหว่างฝ่ายต่างๆ",
              health: 0, wealth: 10, wisdom: 16, rep: 8, skillGain: 1, trait: "diplomat",
              note: "ไหวพริบด้านภาษาและจารีตช่วยให้สถานการณ์คลี่คลาย"
            });
          }

          if (state.vision === "blind" || state.vision === "low-vision") {
            var blindRolesPool = (ctxObj.id === "present-2569")
              ? [
                "[ทางเลือกความสามารถเฉพาะตัว] ใช้เทคโนโลยีช่วยการเข้าถึง (VoiceOver/TalkBack/NVDA) วางแผนงานวิชาการและร่วมพัฒนาชุมชนอย่างเท่าเทียม",
                "[ทางเลือกความสามารถเฉพาะตัว] เป็นผู้นำเจรจาและออกแบบสื่อการเรียนรู้ที่ทุกคนเข้าถึงได้ร่วมกับเพื่อนตาดี"
              ]
              : [
                "[ทางเลือกความสามารถเฉพาะตัว] ใช้ความจำแม่นยำด้านกฎหมาย จารีต และพงศาวดารเป็นที่ปรึกษาและผู้ไกล่เกลี่ยข้อพิพาทในชุมชน",
                "[ทางเลือกความสามารถเฉพาะตัว] วางแผนกลยุทธ์การค้า การเจรจา และถ่ายทอดภูมิปัญญาประวัติศาสตร์มุขปาฐะให้คนรุ่นหลัง",
                "[ทางเลือกความสามารถเฉพาะตัว] ใช้ทักษะการสื่อสาร การสอน และการประสานงานชุมชนเพื่อสร้างบทบาทนำอย่างมีศักดิ์ศรี"
              ];
            var blindTxt = blindRolesPool[(state.stageIndex || 0) % blindRolesPool.length];
            activeChoices.push({
              text: blindTxt,
              health: 2, wealth: 12, wisdom: 16, rep: 12, skillGain: 1, trait: "diplomat",
              note: "คุณพิสูจน์ให้เห็นว่าความสามารถในการคิด วิเคราะห์ และตัดสินใจไม่ได้ถูกจำกัดด้วยสายตา และได้รับความเคารพจากชุมชน"
            });
          }
        }

        // Consequence Chain Bonus in Stage 4 & 5
        if (state.stageIndex >= 3 && state.traits && state.traits.length > 0 && activeChoices.length > 0) {
          var prevTrait = state.traits[0];
          var traitLabel = prevTrait === "healer" ? "การแพทย์" : prevTrait === "warrior" ? "ความกล้าหาญ" : prevTrait === "diplomat" ? "การเจรจา" : "ภูมิปัญญาที่สั่งสมไว้";
          activeChoices[0] = Object.assign({}, activeChoices[0], {
            wisdom: (activeChoices[0].wisdom || 0) + 5,
            rep: (activeChoices[0].rep || 0) + 4,
            note: activeChoices[0].note + " (ผลต่อเนื่องจาก" + traitLabel + "ในวัยก่อนหน้า ช่วยให้ก้าวหน้าเร็วขึ้น)"
          });
        }

        var choicesBox = document.getElementById("choices-container");
        choicesBox.innerHTML = "";
        activeChoices.forEach(function (ch, idx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn btn-block";
          btn.setAttribute("data-choice", String(idx + 1));
          btn.textContent = (idx + 1) + ". " + ch.text;
          btn.addEventListener("click", function () { selectChoice(st, ch); });
          choicesBox.appendChild(btn);
        });

        document.getElementById("choices-section").classList.remove("hidden");
        document.getElementById("outcome-section").classList.add("hidden");

        // Populate Daily Life & Foreign Relations Panels
        var dlKey = (state.mode === "war") ? "ayutthaya-late" : ctxObj.id;
        var dl = DAILY_LIFE_DB[dlKey] || DAILY_LIFE_DB["present-2569"];
        document.getElementById("dl-clothing-men").textContent = dl.clothingMen;
        document.getElementById("dl-clothing-women").textContent = dl.clothingWomen;
        document.getElementById("dl-bathing").textContent = dl.bathing;
        document.getElementById("dl-travel").textContent = dl.travel;
        document.getElementById("dl-food").textContent = dl.food;
        document.getElementById("dl-parenting").textContent = dl.parenting;
        var deepKey = "present-2569";
        if (dlKey.indexOf("sukhothai") === 0) deepKey = "sukhothai";
        else if (dlKey.indexOf("ayutthaya") === 0) deepKey = "ayutthaya";
        else if (dlKey === "thonburi") deepKey = "thonburi";
        else if (dlKey === "r1-r3") deepKey = "r1-r3";
        else if (dlKey === "r4-r5") deepKey = "r4-r5";
        else if (dlKey === "r6-2540") deepKey = "r6-2540";
        var deep = ERA_CULTURE_DEEP_DB[deepKey] || ERA_CULTURE_DEEP_DB["present-2569"];
        document.getElementById("dl-ceremonies").textContent = deep.ceremonies;
        document.getElementById("dl-loykrathong").textContent = deep.loykrathong;
        document.getElementById("dl-religions").textContent = deep.religions;
        document.getElementById("dl-vanished-jobs").textContent = deep.vanishedJobs;
        document.getElementById("dl-ancient-menu").textContent = deep.ancientMenu;
        document.getElementById("dl-overseas").textContent = deep.overseas;
        document.getElementById("dl-literature").textContent = deep.literature || "";
        document.getElementById("dailylife-panel").classList.add("hidden");
        document.getElementById("btn-toggle-dailylife").setAttribute("aria-expanded", "false");

        var fr = FOREIGN_TREATIES_DB[dlKey] || FOREIGN_TREATIES_DB["present-2569"];
        document.getElementById("foreign-summary").textContent = fr.foreigners;
        document.getElementById("treaty-summary").textContent = fr.treaty;
        document.getElementById("foreign-reply").textContent = "";
        document.getElementById("btn-foreign-trade").disabled = false;
        document.getElementById("btn-foreign-audience").disabled = false;

        var sacQuery = encodeURIComponent(ctxObj.wikiTopic || "ประวัติศาสตร์ไทย");
        document.getElementById("official-archive-links").innerHTML =
          'แหล่งตรวจสอบทางการไทยเพิ่มเติม: <a href="https://db.sac.or.th/inscriptions/" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">ฐานข้อมูลจารึก ศูนย์มานุษยวิทยาสิรินธร (SAC)</a> | ' +
          '<a href="https://www.finearts.go.th/" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">กรมศิลปากร</a> | ' +
          '<a href="https://scholar.google.com/scholar?q=' + sacQuery + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">Google Scholar</a>';

        var cMap = {
          "sukhothai": "ภูมิปัญญาชุมชน: ปั้นเตาทุเรียง ชมตลาดปสาน และเรียนรู้ลายสือไทย",
          "ayutthaya-mid-narai": "วิถีชีวิตสมัยพระนารายณ์: ปรุงหมูสร่ง-มะม่วงน้ำปลาหวาน กรองน้ำสะอาด และพบปะชาวต่างชาติที่กรมท่า",
          "ayutthaya-late": "วิถีชีวิตอยุธยาตอนปลาย: ทำสวนคลองสระบัว พายเรือค้าขาย ฝึกดาบป้องกันเมือง หรือช่วยเหลือผู้พลัดถิ่น",
          "r1-r3": "วิถีชีวิต ร.1–3: ปรุงยาสมุนไพรหมอหลวง ประชันกลอนสักวาริมน้ำ และค้าสำเภาหลวง",
          "r4-r5": "วิถีชีวิต ร.4–5: ช่วยแปลเอกสารภาษาอังกฤษ-ฝรั่งเศส และรับมือวิกฤตการณ์ ร.ศ. 112",
          "present-2569": "วิถีชีวิตยุคปัจจุบัน: พัฒนาสื่อเข้าถึงได้สำหรับคนตาบอดและตรวจสอบข่าวสารอย่างมีสติ"
        };
        var cDescText = cMap[ctxObj.id] || cMap[ERAS[state.eraIndex].id] || "ฝึกทักษะอาชีพและสานสัมพันธ์กับสหายร่วมยุค";
        if (state.mode === "timerift") {
          cDescText = "[สื่อนำทางข้ามภพของคุณ: " + state.portalRelic + "] " + cDescText;
        }
        document.getElementById("cultural-desc").textContent = cDescText;

        var faKey = "modern";
        if (dlKey.indexOf("sukhothai") === 0) faKey = "sukhothai";
        else if (dlKey.indexOf("ayutthaya") === 0) faKey = "ayutthaya";
        else if (dlKey === "thonburi" || dlKey === "r1-r3") faKey = "thonburi-r3";
        else if (dlKey === "r4-r5") faKey = "r4-r5";
        var fa = FARM_ANIMALS_DB[faKey] || FARM_ANIMALS_DB["modern"];
        document.getElementById("farm-animal-desc").textContent = fa.desc;
        document.getElementById("farm-animal-reply").textContent = "";
        document.getElementById("btn-farm-crop").disabled = false;
        document.getElementById("btn-raise-animal").disabled = false;
        document.getElementById("btn-spot-wildlife").disabled = false;
        ["btn-era-justice", "btn-era-sport-art", "btn-era-money-med", "btn-era-regions", "btn-meet-figure", "btn-live-chronicle"].forEach(function (bid) {
          var elB = document.getElementById(bid); if (elB) elB.disabled = false;
        });
        var sRep = document.getElementById("society-expansion-reply"); if (sRep) sRep.textContent = "";
        var bFig = document.getElementById("btn-meet-figure"); if (bFig) bFig.disabled = false;
        var pFig = document.getElementById("figure-dialogue-panel"); if (pFig) pFig.classList.add("hidden");
        var rFig = document.getElementById("figure-response-result"); if (rFig) rFig.textContent = "";
        if (typeof resetChronicleUIForStage === "function") resetChronicleUIForStage();

        var prKey = "modern";
        if (dlKey.indexOf("sukhothai") === 0) prKey = "sukhothai";
        else if (dlKey.indexOf("ayutthaya") === 0) prKey = "ayutthaya";
        else if (dlKey === "thonburi" || dlKey === "r1-r3") prKey = "thonburi-r3";
        else if (dlKey === "r4-r5") prKey = "r4-r5";
        var pr = PROVERBS_RIDDLES_DB[prKey] || PROVERBS_RIDDLES_DB["modern"];
        document.getElementById("era-proverb-text").textContent = pr.proverb;
        document.getElementById("riddle-question").textContent = pr.riddle;
        document.getElementById("riddle-reply").textContent = "";
        var rOptsBox = document.getElementById("riddle-options");
        rOptsBox.innerHTML = "";
        pr.opts.forEach(function (optTxt, rIdx) {
          var rb = document.createElement("button");
          rb.type = "button";
          rb.className = "btn";
          rb.textContent = optTxt;
          rb.addEventListener("click", function () {
            rOptsBox.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
            if (rIdx === pr.ans) {
              state.riddlesSolved++;
              state.wisdom += 8;
              state.reputation += 5;
              AudioEngine.playCue("win");
              document.getElementById("riddle-reply").textContent = "ทายถูก! " + pr.exp + " (+8 ปัญญา, +5 ชื่อเสียง)";
            } else {
              state.wisdom += 2;
              AudioEngine.playCue("choice");
              document.getElementById("riddle-reply").textContent = "ยังไม่ถูกครับ " + pr.exp + " (+2 ปัญญา)";
            }
            updateStatusUI();
            saveAutoState();
            announce(document.getElementById("riddle-reply").textContent);
          });
          rOptsBox.appendChild(rb);
        });

        try { if (typeof updateHouseBankUI === "function") updateHouseBankUI(); } catch (e) {}
        try { if (typeof updateMapAndLandUI === "function") updateMapAndLandUI(); } catch (e) {}
        try { if (typeof renderChatLogView === "function") renderChatLogView(); } catch (e) {}
        try { if (typeof updateFamilyStatusUI === "function") updateFamilyStatusUI(); } catch (e) {}
        try { if (typeof syncFrontLoadedButtonStates === "function") syncFrontLoadedButtonStates(); } catch (e) {}
        AudioEngine.startAmbientLoop(st.soundProfile, ctxObj.id);
        announce("เข้าสู่ " + st.ageLabel);
      }

      function selectChoice(stage, choice) {
        if (state && state.__stageChoiceLocked === state.stageIndex) return;
        if (state) state.__stageChoiceLocked = state.stageIndex;
        AudioEngine.playCue("choice");
        var relaxed = (typeof isBeginnerStoryMode === "function") && isBeginnerStoryMode();
        var dHealth = choice.health || 0;
        var dWealth = choice.wealth || 0;
        var dWisdom = choice.wisdom || 0;
        var dRep = choice.rep || 0;
        if (relaxed) {
          if (dHealth < 0) dHealth = Math.ceil(dHealth * 0.5);
          if (dWealth < 0) dWealth = Math.ceil(dWealth * 0.5);
        }
        var minHealthFloor = relaxed ? 20 : 0;
        state.health = Math.max(minHealthFloor, Math.min(100, state.health + dHealth));
        state.wealth = Math.max(0, state.wealth + dWealth);
        state.wisdom = Math.max(0, state.wisdom + dWisdom);
        state.reputation = Math.max(0, state.reputation + dRep);
        if (choice.skillGain) state.careerLevel = Math.min(5, state.careerLevel + choice.skillGain);
        if (choice.trait && state.traits.indexOf(choice.trait) === -1) state.traits.push(choice.trait);

        state.historyLog.push({ age: stage.ageLabel, decision: choice.text, result: choice.note });
        updateStatusUI();
        saveAutoState();

        document.getElementById("choices-section").classList.add("hidden");
        document.getElementById("outcome-section").classList.remove("hidden");

        var outcomeEl = document.getElementById("outcome-text");
        var relaxNote = (relaxed && ((choice.health || 0) < 0 || (choice.wealth || 0) < 0)) ? " [โหมดมือใหม่ช่วยผ่อนแรงผลกระทบให้แล้ว]" : "";
        outcomeEl.textContent = choice.note + relaxNote + " (สุขภาพ " + (dHealth >= 0 ? "+" : "") + dHealth + ", ทรัพย์สิน " + (dWealth >= 0 ? "+" : "") + dWealth + ", ปัญญา " + (dWisdom >= 0 ? "+" : "") + dWisdom + ")";
        outcomeEl.focus();

        window.GamesForAllAdapter.onScoreUpdate({ wisdom: state.wisdom, wealth: state.wealth, health: state.health, bond: state.bond, reputation: state.reputation });
      }

      function computeAchievements() {
        var list = [];
        if (state.mode === "war") list.push("ผู้รอดชีวิตจากสมรภูมิประวัติศาสตร์");
        if (state.missionsDone >= 2) list.push("นักปฏิบัติผู้พิชิตภารกิจ");
        if (state.audioChallengesWon >= 1) list.push("หูทิพย์แห่งเสียง 3 มิติ");
        if (state.careerLevel >= 4) list.push("ปรมาจารย์สายอาชีพประจำยุค");
        if (state.evidenceCheckedCount >= 1) list.push("นักสืบหลักฐานประวัติศาสตร์");
        if (state.npcTalkedCount >= 2) list.push("มิตรแท้แห่งชุมชน");
        if (state.reputation >= 35) list.push("บุคคลผู้ทรงเกียรติในสังคม");
        if (state.wealth >= 60) list.push("ผู้สร้างฐานะมั่นคงประจำยุค");
        if (state.wisdom >= 75) list.push("ปราชญ์ข้ามกาลเวลา");
        if (state.sessionArtifacts.length > 0) list.push("นักสะสมโบราณวัตถุประจำยุค");
        if (state.riddlesSolved >= 2) list.push("เจ้าปัญญาปริศนาคำทายไทย");
        if (state.farmedThisRun && state.culturedThisRun && state.tradedForeignThisRun) list.push("ผู้พิชิต 3 ภูมิปัญญา (เกษตร-วัฒนธรรม-การทูต)");
        if (state.visitedUnesco) list.push("ผู้รอบรู้มรดกโลก UNESCO");
        if (state.visitedBlindHistory) list.push("ผู้สืบสานประวัติศาสตร์การศึกษาคนตาบอด");
        if (state.visitedLiterature) list.push("กวีและผู้รอบรู้วรรณคดีไทย");
        if (getHistoricalRankLabel().indexOf("10,000") !== -1) list.push("พระยานาหมื่นผู้เกรียงไกร (ศักดินา 10,000 ไร่)");
        if (list.length === 0) list.push("ผู้เดินทางข้ามกาลเวลา");
        return list;
      }

      function computeEndingTitle(totalScore) {
        if (state.mode === "war" && state.health >= 60) return "วีรชนผู้ยืนหยัดผ่านสมรภูมิประวัติศาสตร์";
        if (state.wisdom >= 85 && state.reputation >= 35) return "ปราชญ์ผู้จารึกภูมิปัญญาแห่งยุคสมัย";
        if (state.wealth >= 75 && state.bond >= 35) return "คหบดีผู้มั่งคั่งและเกื้อกูลแผ่นดิน";
        if (totalScore >= 320) return "ตำนานแห่งตระกูลผู้ยิ่งใหญ่";
        return "พลเมืองผู้ผ่านบทเรียนชีวิตอันทรงคุณค่า";
      }

      function finishLife() {
        AudioEngine.stopAll();
        AudioEngine.playCue("end");
        clearAutoSave();

        var ctxObj = getCurrentContextObj();
        var totalScore = state.health + state.wealth + (state.wisdom * 2) + state.bond + state.reputation + (state.missionsDone * 15) + (state.careerLevel * 10);
        var achievements = computeAchievements();
        var endingTitle = computeEndingTitle(totalScore);

        var summaryRecord = {
          name: state.name,
          eraName: ctxObj.name,
          role: state.role,
          careerSkill: state.careerSkill + " (ระดับ " + state.careerLevel + "/5)",
          rankLabel: getHistoricalRankLabel(),
          endingTitle: endingTitle,
          generation: state.generation,
          score: totalScore,
          health: state.health,
          wealth: state.wealth,
          wisdom: state.wisdom,
          bond: state.bond,
          reputation: state.reputation,
          achievements: achievements,
          artifacts: state.sessionArtifacts.slice(),
          historyLog: state.historyLog.slice(),
          mode: state.mode
        };

        state.legacy.unshift(summaryRecord);
        if (state.legacy.length > 20) state.legacy.pop();
        try { localStorage.setItem(LEGACY_KEY, JSON.stringify(state.legacy)); } catch (e) {}

        window.GamesForAllAdapter.onGameComplete(summaryRecord);

        var body = document.getElementById("summary-body");
        var certTier = totalScore >= 320 ? "เกียรติบัตรระดับเหรียญทอง (ผู้เชี่ยวชาญประวัติศาสตร์)" : totalScore >= 230 ? "เกียรติบัตรระดับเหรียญเงิน (ผู้เรียนรู้ดีเด่น)" : "เกียรติบัตรระดับเหรียญทองแดง (ผู้ร่วมเดินทางข้ามกาลเวลา)";
        var html = "<p><strong>ระดับเกียรติบัตร:</strong> " + escapeHtml(certTier) + "</p>" +
                   "<p><strong>ฉากจบชีวิต:</strong> " + escapeHtml(endingTitle) + "</p>" +
                   "<p><strong>ตัวละคร:</strong> " + escapeHtml(state.name) + " (รุ่นที่ " + state.generation + ") | <strong>ยุค:</strong> " + escapeHtml(ctxObj.name) + "</p>" +
                   "<p><strong>ยศ/บรรดาศักดิ์และศักดินาสูงสุด:</strong> " + escapeHtml(summaryRecord.rankLabel) + "</p>" +
                   "<p><strong>อาชีพและความเชี่ยวชาญ:</strong> " + escapeHtml(summaryRecord.careerSkill) + "</p>" +
                   "<p><strong>คะแนนรวมชีวิต:</strong> " + totalScore + " คะแนน (สุขภาพ " + state.health + ", ทรัพย์สิน " + state.wealth + ", ปัญญา " + state.wisdom + ", ความสัมพันธ์ " + state.bond + ", ชื่อเสียง " + state.reputation + ")</p>" +
                   "<p><strong>บุคคลสำคัญทางประวัติศาสตร์ที่เข้าพบ:</strong> " + (Array.isArray(state.figuresMet) ? state.figuresMet.length : 0) + " ท่าน | <strong>เหตุการณ์ประวัติศาสตร์จริงที่สัมผัส:</strong> " + (Array.isArray(state.chroniclesExperienced) ? state.chroniclesExperienced.length : 0) + " เหตุการณ์</p><h4>บันทึกการตัดสินใจ:</h4><ul class='clean-list'>";
        state.historyLog.forEach(function (item) {
          html += "<li><strong>" + escapeHtml(item.age) + ":</strong> " + escapeHtml(item.decision) + " (" + escapeHtml(item.result) + ")</li>";
        });
        html += "</ul>";
        body.innerHTML = html;

        var achEl = document.getElementById("summary-achievements");
        achEl.innerHTML = "";
        achievements.forEach(function (a) {
          var li = document.createElement("li");
          li.textContent = a;
          achEl.appendChild(li);
        });

        var artEl = document.getElementById("summary-artifacts");
        artEl.innerHTML = "";
        if (state.sessionArtifacts.length === 0) {
          var emptyLi = document.createElement("li");
          emptyLi.textContent = "ยังไม่ได้ค้นพบโบราณวัตถุในรอบนี้ (ครั้งหน้าลองกดสำรวจทิศทาง ซ้าย/หน้า/ขวา เพื่อค้นหา)";
          artEl.appendChild(emptyLi);
        } else {
          state.sessionArtifacts.forEach(function (art) {
            var li = document.createElement("li");
            li.textContent = art;
            artEl.appendChild(li);
          });
        }

        var strandsEl = document.getElementById("summary-social-strands");
        strandsEl.innerHTML = "";
        var strands = [
          "1. สาระศาสนา ศีลธรรม จริยธรรม: เรียนรู้การอยู่ร่วมกันของพุทธ อิสลาม คริสต์ พราหมณ์ และประเพณีลอยกระทง-งานบุญประจำยุค",
          "2. สาระหน้าที่พลเมือง วัฒนธรรม และการดำเนินชีวิต: เข้าใจกฎหมาย กฎเกณฑ์สังคม สิทธิคนพิการ การออกแบบเพื่อทุกคน และบทบาทพลเมือง",
          "3. สาระเศรษฐศาสตร์: วิเคราะห์การใช้เบี้ย เงินพดด้วง เงินตรา ระบบไพร่ สนธิสัญญาการค้า (เช่น เบาว์ริง) และเศรษฐกิจดิจิทัล",
          "4. สาระประวัติศาสตร์: ฝึกตรวจสอบหลักฐาน 4 ระดับ แยกข้อเท็จจริงกับข้อสันนิษฐาน และเชื่อมโยงเหตุการณ์ตามลำดับเวลา",
          "5. สาระภูมิศาสตร์: เข้าใจอิทธิพลของแม่น้ำ คลอง เส้นทางเดินเรือ และฤดูกาลต่อการตั้งถิ่นฐานและวิถีชีวิตคนไทย"
        ];
        strands.forEach(function (sTxt) {
          var li = document.createElement("li");
          li.textContent = sTxt;
          strandsEl.appendChild(li);
        });

        var tlEl = document.getElementById("summary-timeline");
        tlEl.innerHTML = "";
        ctxObj.timelineFacts.forEach(function (fact) {
          var li = document.createElement("li");
          li.textContent = fact;
          tlEl.appendChild(li);
        });

        document.getElementById("legacy-desc").textContent =
          "หากกดสืบทอดสู่รุ่นลูกหลาน ระบบจะส่งต่อโบนัสเริ่มต้น (+8 ปัญญา, +10 ทรัพย์สิน, +8 ความสัมพันธ์) ให้รุ่นที่ " + (state.generation + 1) + " ในยุคถัดไปทันที";

        document.getElementById("quiz-active").classList.add("hidden");
        document.getElementById("btn-start-quiz").disabled = false;
        document.getElementById("btn-start-quiz").textContent = "เริ่มทำด่านทบทวนความรู้ 3 ข้อ";

        if (typeof window.__updateSummaryV716 === "function") window.__updateSummaryV716(ctxObj, totalScore, endingTitle);
        showScreen("screen-summary", "summary-heading");
        announce("จบการเดินทาง " + endingTitle + " คะแนนรวม " + totalScore + " คะแนน");
      }

      /* =========================================================
         6. POST-GAME CLASSROOM QUIZ (3 QUESTIONS)
         ========================================================= */
      var QUIZ_BANK = window.TH_LORE.QUIZ_BANK;

      var activeQuizList = [];
      var activeQuizIdx = 0;
      var activeQuizResults = [];

      function buildShuffledQuizItem(rawQ) {
        var pairs = rawQ.opts.map(function (txt, idx) {
          return { text: txt, isCorrect: idx === rawQ.ans };
        });
        for (var i = pairs.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
        }
        var newAns = 0;
        for (var k = 0; k < pairs.length; k++) {
          if (pairs[k].isCorrect) { newAns = k; break; }
        }
        return {
          q: rawQ.q,
          opts: pairs.map(function (p) { return p.text; }),
          ans: newAns,
          exp: rawQ.exp
        };
      }

      function renderQuizFinalReport(optBox, fb) {
        var total = activeQuizList.length;
        var score = state.quizScore;
        var pct = total > 0 ? Math.round((score / total) * 100) : 0;
        var wrongItems = activeQuizResults.filter(function (r) { return !r.correct; });
        var ctxObj = getCurrentContextObj();
        var eraTitle = ctxObj ? ctxObj.name : "ยุคที่เล่น";

        var lines = [];
        lines.push("สรุปผลแบบทดสอบประจำยุค (" + eraTitle + "): ได้ " + score + " จาก " + total + " ข้อ (ร้อยละ " + pct + ")");
        if (wrongItems.length === 0) {
          lines.push("ยอดเยี่ยมมาก! คุณตอบถูกครบทุกข้อ ไม่มีข้อผิดพลาดเลยครับ");
        } else {
          lines.push("รายการข้อที่ตอบผิดและจุดที่ควรทบทวน (" + wrongItems.length + " ข้อ):");
          wrongItems.forEach(function (w) {
            lines.push("ข้อที่ " + w.num + ": " + w.question + " | คุณตอบว่า: " + w.chosenText + " | คำตอบที่ถูกต้องคือ: " + w.correctText + " | คำอธิบาย: " + w.exp);
          });
          lines.push("คำแนะนำการปรับปรุง: แนะนำให้กลับไปอ่านคลังไทม์ไลน์ 12 ยุค, คลังเทคโนโลยี, คลังพระพุทธศาสนา หรือคลังกฎหมายและสังคม 4 ภาคจากหน้าแรก แล้วลองทำแบบทดสอบซ้ำเพื่อย้ำความจำครับ");
        }

        var reportBox = document.getElementById("quiz-detailed-report");
        if (!reportBox) {
          reportBox = document.createElement("div");
          reportBox.id = "quiz-detailed-report";
          reportBox.className = "box";
          reportBox.style.marginTop = "12px";
          reportBox.setAttribute("tabindex", "-1");
          var parentQ = document.getElementById("quiz-active");
          if (parentQ) parentQ.appendChild(reportBox);
        }
        reportBox.innerHTML = "";
        var h = document.createElement("h4");
        h.textContent = "รายงานคะแนนและคำแนะนำการปรับปรุง (" + score + "/" + total + " คะแนน, " + pct + "%)";
        reportBox.appendChild(h);

        var ul = document.createElement("ul");
        ul.className = "clean-list";
        activeQuizResults.forEach(function (r) {
          var li = document.createElement("li");
          li.textContent = (r.correct ? "[ตอบถูก] " : "[ตอบผิด - ควรทบทวน] ") +
            "ข้อที่ " + r.num + ": " + r.question +
            " | คุณตอบ: " + r.chosenText +
            (r.correct ? "" : (" | เฉลยที่ถูก: " + r.correctText)) +
            " | เกร็ดความรู้: " + r.exp;
          ul.appendChild(li);
        });
        reportBox.appendChild(ul);

        var adviceP = document.createElement("p");
        adviceP.className = "muted";
        adviceP.textContent = wrongItems.length === 0
          ? "ข้อเสนอแนะ: คุณเข้าใจเนื้อหาของยุค " + eraTitle + " เป็นอย่างดีแล้ว ลองท้าทายตัวเองด้วยการเปลี่ยนไปเล่นยุคอื่นหรือโหมดเอาตัวรอดในยุคสงครามดูนะครับ"
          : "ข้อเสนอแนะการปรับปรุง: คุณตอบผิด " + wrongItems.length + " ข้อ (" + wrongItems.map(function (w) { return "ข้อ " + w.num; }).join(", ") + ") ลองอ่านเฉลยด้านบนหรือเปิดคลังความรู้จากหน้าแรก แล้วกดปุ่มทำแบบทดสอบใหม่อีกครั้งได้เลยครับ";
        reportBox.appendChild(adviceP);

        var retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "btn btn-primary";
        retryBtn.textContent = "ทำแบบทดสอบยุคนี้อีกครั้งเพื่อทบทวน";
        retryBtn.addEventListener("click", function () {
          startEraQuiz();
        });
        optBox.appendChild(retryBtn);

        // Workshop 3 Integration: Save Quiz Result to Google Sheets (Apps Script mode) or Copy Summary (Offline mode)
        var sheetBox = document.createElement("div");
        sheetBox.className = "box";
        sheetBox.style.marginTop = "12px";

        var sTitle = document.createElement("h4");
        sTitle.textContent = "บันทึกผลคะแนนแบบทดสอบลง Google Sheets (สำหรับโหมดห้องเรียน / Apps Script)";
        sheetBox.appendChild(sTitle);

        var aliasLbl = document.createElement("label");
        aliasLbl.setAttribute("for", "input-quiz-sheet-alias");
        aliasLbl.textContent = "ชื่อเล่นหรือชื่อสมมติสำหรับบันทึกคะแนน (ไม่แนะนำให้ใส่ชื่อ-นามสกุลจริงตามหลัก PDPA):";
        sheetBox.appendChild(aliasLbl);

        var aliasInp = document.createElement("input");
        aliasInp.id = "input-quiz-sheet-alias";
        aliasInp.type = "text";
        aliasInp.value = (state.name || "").trim();
        aliasInp.placeholder = "เช่น ผู้เรียน 01 หรือชื่อเล่น";
        sheetBox.appendChild(aliasInp);

        var saveSheetBtn = document.createElement("button");
        saveSheetBtn.id = "btn-save-quiz-sheets";
        saveSheetBtn.type = "button";
        saveSheetBtn.className = "btn btn-primary";
        saveSheetBtn.style.marginTop = "8px";
        saveSheetBtn.textContent = "ส่งผลคะแนนบันทึกลง Google Sheets";
        sheetBox.appendChild(saveSheetBtn);

        var sheetStatus = document.createElement("p");
        sheetStatus.id = "quiz-sheet-status";
        sheetStatus.className = "muted";
        sheetStatus.style.marginTop = "8px";
        sheetBox.appendChild(sheetStatus);

        var quizAttemptSubmitted = false;
        var quizSubmissionId = "THQ-" + Date.now() + "-" + Math.floor(Math.random() * 10000);

        saveSheetBtn.addEventListener("click", function () {
          if (quizAttemptSubmitted) {
            sheetStatus.textContent = "ผลคะแนนรอบนี้ถูกบันทึกแล้ว ระบบป้องกันการบันทึกซ้ำครับ หากต้องการส่งใหม่ให้กดทำแบบทดสอบใหม่อีกครั้ง";
            announce(sheetStatus.textContent);
            return;
          }
          var aliasVal = (aliasInp.value || "").trim();
          if (!aliasVal) {
            sheetStatus.textContent = "กรุณากรอกชื่อเล่นหรือชื่อสมมติก่อนกดบันทึกคะแนนครับ";
            if (typeof aliasInp.focus === "function") aliasInp.focus();
            announce(sheetStatus.textContent);
            return;
          }
          var payload = {
            submissionId: quizSubmissionId,
            learnerName: aliasVal,
            eraName: eraTitle,
            score: score,
            total: activeQuizList.length
          };
          var hasAppsScript = (typeof google !== "undefined" && google && google.script && google.script.run);
          if (hasAppsScript) {
            saveSheetBtn.disabled = true;
            sheetStatus.textContent = "กำลังส่งผลคะแนนไปตรวจสอบและบันทึกลง Google Sheets...";
            announce(sheetStatus.textContent);
            try {
              google.script.run
                .withSuccessHandler(function (res) {
                  if (res && res.ok) {
                    quizAttemptSubmitted = true;
                    sheetStatus.textContent = "บันทึกคะแนนสำเร็จลงชีต Results แล้ว! ผู้เรียน: " + aliasVal + " | คะแนน: " + res.score + "/" + res.total + " (" + res.percent + "%)";
                    AudioEngine.playCue("win");
                  } else {
                    saveSheetBtn.disabled = false;
                    sheetStatus.textContent = "บันทึกไม่สำเร็จ: " + ((res && res.message) ? res.message : "กรุณาตรวจสอบการตั้งค่า Spreadsheet ID ใน Code.gs");
                  }
                  announce(sheetStatus.textContent);
                })
                .withFailureHandler(function (err) {
                  saveSheetBtn.disabled = false;
                  sheetStatus.textContent = "เกิดข้อผิดพลาดระหว่างบันทึกข้อมูลลง Google Sheets: " + (err && err.message ? err.message : "กรุณาลองใหม่อีกครั้ง");
                  announce(sheetStatus.textContent);
                })
                .submitQuizResult(payload);
            } catch (e) {
              saveSheetBtn.disabled = false;
              sheetStatus.textContent = "ไม่สามารถเรียกบริการบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง";
              announce(sheetStatus.textContent);
            }
          } else {
            var pctLocal = Math.round((score / Math.max(1, activeQuizList.length)) * 100);
            var summaryCopy = "ผลแบบทดสอบประวัติศาสตร์ไทย | ผู้เรียน: " + aliasVal + " | ยุค: " + eraTitle + " | คะแนน: " + score + "/" + activeQuizList.length + " (" + pctLocal + "%)";
            if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              navigator.clipboard.writeText(summaryCopy).catch(function () {});
            }
            sheetStatus.textContent = "ระบบคัดลอกข้อความสรุปคะแนนให้พร้อมส่งต่อแล้ว: " + summaryCopy;
            AudioEngine.playCue("choice");
            announce(sheetStatus.textContent);
          }
        });

        optBox.appendChild(sheetBox);

        var qBarEnd = document.getElementById("quiz-progressbar");
        var qFillEnd = document.getElementById("quiz-progressbar-fill");
        if (qBarEnd) qBarEnd.setAttribute("aria-valuenow", "100");
        if (qFillEnd) qFillEnd.style.width = "100%";

        fb.textContent = lines[0] + (wrongItems.length === 0 ? " ตอบถูกครบทุกข้อ!" : (" ตอบผิด " + wrongItems.length + " ข้อ ดูเฉลยและคำแนะนำรายข้อด้านล่างได้เลยครับ"));
        if (typeof reportBox.focus === "function") reportBox.focus();
      }

      function renderQuizQuestion() {
        var q = activeQuizList[activeQuizIdx];
        var ctxObj = getCurrentContextObj();
        var eraLabel = ctxObj ? ctxObj.name : "";
        var qPct = Math.round(((activeQuizIdx + 1) / Math.max(1, activeQuizList.length)) * 100);
        var qBar = document.getElementById("quiz-progressbar");
        var qFill = document.getElementById("quiz-progressbar-fill");
        if (qBar) qBar.setAttribute("aria-valuenow", String(qPct));
        if (qFill) qFill.style.width = qPct + "%";
        document.getElementById("quiz-progress").textContent = "แบบทดสอบประจำยุค (" + eraLabel + ") ข้อที่ " + (activeQuizIdx + 1) + " จาก " + activeQuizList.length + " (" + qPct + "%)";
        document.getElementById("quiz-question").textContent = q.q;
        var optBox = document.getElementById("quiz-options");
        var fb = document.getElementById("quiz-feedback");
        optBox.innerHTML = "";
        fb.textContent = "";

        q.opts.forEach(function (optText, idx) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn btn-block";
          b.textContent = (idx + 1) + ". " + optText;
          b.addEventListener("click", function () {
            optBox.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
            var isRight = (idx === q.ans);
            activeQuizResults.push({
              num: activeQuizIdx + 1,
              question: q.q,
              chosenText: optText,
              correctText: q.opts[q.ans],
              correct: isRight,
              exp: q.exp
            });
            if (isRight) {
              state.quizScore++;
              AudioEngine.playCue("win");
              fb.textContent = "ถูกต้อง! " + q.exp;
            } else {
              AudioEngine.playCue("choice");
              fb.textContent = "ยังไม่ถูกครับ คำตอบที่ถูกคือข้อ " + (q.ans + 1) + " (" + q.opts[q.ans] + "): " + q.exp;
            }
            if (activeQuizIdx + 1 < activeQuizList.length) {
              var nextBtn = document.createElement("button");
              nextBtn.type = "button";
              nextBtn.className = "btn btn-primary";
              nextBtn.textContent = "ไปคำถามข้อถัดไป";
              nextBtn.addEventListener("click", function () {
                activeQuizIdx++;
                renderQuizQuestion();
              });
              optBox.appendChild(nextBtn);
            } else {
              renderQuizFinalReport(optBox, fb);
            }
            announce(fb.textContent);
          });
          optBox.appendChild(b);
        });
      }

      function startEraQuiz() {
        var ctxObj = getCurrentContextObj();
        var rawList = (ctxObj && ctxObj.quiz) ? ctxObj.quiz : (QUIZ_BANK[ctxObj ? ctxObj.id : ""] || QUIZ_BANK["present-2569"]);
        activeQuizList = rawList.map(buildShuffledQuizItem);
        activeQuizIdx = 0;
        activeQuizResults = [];
        state.quizScore = 0;
        var oldRep = document.getElementById("quiz-detailed-report");
        if (oldRep) oldRep.innerHTML = "";
        document.getElementById("quiz-active").classList.remove("hidden");
        var startBtn = document.getElementById("btn-start-quiz");
        if (startBtn) startBtn.disabled = true;
        renderQuizQuestion();
      }

      document.getElementById("btn-start-quiz").addEventListener("click", startEraQuiz);

      function escapeHtml(str) {
        return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      }

      /* =========================================================
         7. 3D COMPASS + ARTIFACT DISCOVERY + BAG + WIKIPEDIA API
         ========================================================= */
      function inspectDirection(dir) {
        var st = state.stages[state.stageIndex];
        var ctxObj = getCurrentContextObj();
        if (!st || !st.compass) return;
        AudioEngine.playDirectionalCue(dir, st.soundProfile);
        var msg = st.compass[dir] || "";

        // Artifact discovery chance when exploring
        var artifactName = ctxObj.artifact || ("ของที่ระลึกจาก " + ctxObj.name);
        if (!artifactFoundThisRun && Math.random() < 0.45) {
          artifactFoundThisRun = true;
          var isNewToCodex = unlockArtifact(artifactName);
          AudioEngine.playCue("artifact");
          msg += " | คุณค้นพบโบราณวัตถุประจำยุค: " + artifactName + (isNewToCodex ? " (บันทึกลงสมุดสะสมแล้ว!)" : " (เก็บเข้ากระเป๋าแล้ว)");
          updateStatusUI();
          saveAutoState();
        }

        document.getElementById("compass-reply").textContent = msg;
        announce(msg);
      }

      document.getElementById("btn-look-left").addEventListener("click", function () { inspectDirection("left"); });
      document.getElementById("btn-look-front").addEventListener("click", function () { inspectDirection("front"); });
      document.getElementById("btn-look-right").addEventListener("click", function () { inspectDirection("right"); });

      document.getElementById("btn-use-bag").addEventListener("click", function () {
        if (state.bagUsed) return;
        state.bagUsed = true;
        state.health = Math.min(100, state.health + 15);
        state.supplies = Math.min(100, state.supplies + 15);
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        var msg = "ใช้ " + state.bagItem + " เรียบร้อยแล้ว (+15 สุขภาพ, +15 เสบียง)";
        document.getElementById("compass-reply").textContent = msg;
        announce(msg);
      });

      document.getElementById("btn-fetch-academic").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var box = document.getElementById("wiki-result");
        box.classList.remove("hidden");
        box.textContent = "กำลังค้นหางานวิจัยวิชาการที่ผ่านการตรวจทานจากฐานข้อมูล OpenAlex Academic API...";
        var qMap = {
          "sukhothai-early": "Sukhothai Kingdom inscription history Thailand",
          "sukhothai-mid": "Ram Khamhaeng inscription Sukhothai trade",
          "sukhothai-late": "Traiphum Phra Ruang Lithai Sukhothai",
          "ayutthaya-early": "Early Ayutthaya Kingdom Ming tribute trade",
          "ayutthaya-mid-trailok": "Borommatrailokkanat Ayutthaya Sakdina law",
          "ayutthaya-mid-narai": "King Narai Ayutthaya France diplomacy Kosa Pan",
          "ayutthaya-late": "Late Ayutthaya fall 1767 Ban Phlu Luang",
          "thonburi": "King Taksin Thonburi Kingdom history",
          "r1-r3": "Early Rattanakosin Rama III Burney Roberts treaty",
          "r4-r5": "Bowring Treaty 1855 Chulalongkorn Siam reform",
          "r6-2540": "Siam 1932 revolution Seri Thai economic history",
          "present-2569": "Thailand digital accessibility disability rights history"
        };
        var searchQ = qMap[ctxObj.id] || ("Thailand history " + (ctxObj.wikiTopic || ""));
        var url = "https://api.openalex.org/works?search=" + encodeURIComponent(searchQ) + "&per-page=3";

        fetchWithTimeout(url, 8000)
          .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
          .then(function (data) {
            var works = (data && data.results) ? data.results : [];
            if (works.length === 0) {
              box.textContent = "ไม่พบงานวิจัยที่ตรงกับคำค้นในขณะนี้ กรุณาตรวจสอบผ่านลิงก์กรมศิลปากรหรือศูนย์มานุษยวิทยาสิรินธรด้านบนครับ";
              return;
            }
            var htmlOut = "<p><strong>งานวิจัยวิชาการที่เกี่ยวข้อง (จาก OpenAlex Academic API):</strong></p><ul class='clean-list'>";
            works.forEach(function (w) {
              var title = w.title || "งานวิจัยประวัติศาสตร์";
              var yr = w.publication_year ? (" (" + w.publication_year + ")") : "";
              var link = w.doi || w.id || "https://openalex.org/";
              htmlOut += '<li><a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-weight:700;">' + escapeHtml(title + yr) + '</a></li>';
            });
            htmlOut += "</ul>";
            box.innerHTML = htmlOut;
            announce("โหลดรายการงานวิจัยวิชาการจำนวน " + works.length + " เรื่องสำเร็จ");
          })
          .catch(function () {
            var crossrefUrl = "https://api.crossref.org/works?query=" + encodeURIComponent(searchQ) + "&rows=3";
            fetchWithTimeout(crossrefUrl, 8000)
              .then(function (r2) { if (!r2.ok) throw new Error("HTTP " + r2.status); return r2.json(); })
              .then(function (d2) {
                var items = (d2 && d2.message && d2.message.items) ? d2.message.items : [];
                if (items.length === 0) throw new Error("Empty");
                var out2 = "<p><strong>งานวิจัยวิชาการ (จาก Crossref Academic API):</strong></p><ul class='clean-list'>";
                items.forEach(function (it) {
                  var t = (it.title && it.title[0]) ? it.title[0] : "บทความวิชาการ";
                  var link = it.URL || ("https://doi.org/" + (it.DOI || ""));
                  out2 += '<li><a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-weight:700;">' + escapeHtml(t) + '</a></li>';
                });
                out2 += "</ul>";
                box.innerHTML = out2;
                announce("โหลดข้อมูลงานวิจัยจาก Crossref สำเร็จ");
              })
              .catch(function () {
                box.textContent = "ไม่สามารถเชื่อมต่อฐานข้อมูลงานวิจัยภายนอกได้ในขณะนี้ (สัญญาณอินเทอร์เน็ตขัดข้องชั่วคราว) เกมยังคงเล่นได้ปกติจากฐานข้อมูลหลักฐานภายในไฟล์";
                announce("ไม่สามารถเชื่อมต่ออินเทอร์เน็ตได้ แต่เกมเล่นต่อได้ปกติ");
              });
          });
      });

      document.getElementById("btn-toggle-dailylife").addEventListener("click", function () {
        var panel = document.getElementById("dailylife-panel");
        var isHidden = panel.classList.contains("hidden");
        panel.classList.toggle("hidden");
        this.setAttribute("aria-expanded", String(isHidden));
        announce(isHidden ? "เปิดรายละเอียดวิถีชีวิตประจำยุคแล้ว" : "ปิดรายละเอียดวิถีชีวิตแล้ว");
      });

      document.getElementById("btn-foreign-trade").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var dlKey = (state.mode === "war") ? "ayutthaya-late" : ctxObj.id;
        state.tradedForeignThisRun = true;
        var fr = FOREIGN_TREATIES_DB[dlKey] || FOREIGN_TREATIES_DB["present-2569"];
        this.disabled = true;
        state.wealth += 15;
        state.wisdom += 6;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        document.getElementById("foreign-reply").textContent = fr.tradeMsg;
        announce(fr.tradeMsg);
      });

      document.getElementById("btn-foreign-audience").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var dlKey = (state.mode === "war") ? "ayutthaya-late" : ctxObj.id;
        var fr = FOREIGN_TREATIES_DB[dlKey] || FOREIGN_TREATIES_DB["present-2569"];
        this.disabled = true;
        state.wisdom += 12;
        state.reputation += 8;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        document.getElementById("foreign-reply").textContent = fr.audienceMsg;
        announce(fr.audienceMsg);
      });

      document.getElementById("btn-npc-talk").addEventListener("click", function () {
        var st = state.stages[state.stageIndex];
        if (!st || !st.npc) return;
        currentNpcTalked = true;
        state.npcTalkedCount++;
        AudioEngine.playCue("choice");
        document.getElementById("npc-reply").textContent = st.npc.name + " กล่าวว่า: \"" + st.npc.greeting + "\"";
        announce(document.getElementById("npc-reply").textContent);
      });

      var SPECIALIST_NPC_DB = window.TH_LORE.SPECIALIST_NPC_DB;

      document.getElementById("btn-npc-specialist").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var spKey = "present-2569";
        if (ctxObj.id.indexOf("sukhothai") === 0) spKey = "sukhothai";
        else if (ctxObj.id.indexOf("ayutthaya") === 0) spKey = "ayutthaya";
        else if (ctxObj.id === "thonburi") spKey = "thonburi";
        else if (ctxObj.id === "r1-r3") spKey = "r1-r3";
        else if (ctxObj.id === "r4-r5") spKey = "r4-r5";
        else if (ctxObj.id === "r6-2540") spKey = "r6-2540";
        var sp = SPECIALIST_NPC_DB[spKey] || SPECIALIST_NPC_DB["present-2569"];
        this.disabled = true;
        state.wisdom += 6;
        state.reputation += 4;
        state.npcTalkedCount++;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        document.getElementById("npc-reply").textContent = sp.name + " เล่าว่า: " + sp.msg;
        announce(document.getElementById("npc-reply").textContent);
      });

      document.getElementById("btn-view-unesco").addEventListener("click", function () {
        document.querySelectorAll(".screen").forEach(function (s) {
          if (!s.classList.contains("hidden")) screenBeforeSub = s.id;
        });
        state.visitedUnesco = true;
        showScreen("screen-unesco", "unesco-heading");
      });

      document.getElementById("btn-close-unesco").addEventListener("click", function () {
        showScreen(screenBeforeSub);
      });

      document.getElementById("btn-view-blind-history").addEventListener("click", function () {
        document.querySelectorAll(".screen").forEach(function (s) {
          if (!s.classList.contains("hidden")) screenBeforeSub = s.id;
        });
        state.visitedBlindHistory = true;
        showScreen("screen-blind-history", "blind-history-heading");
      });

      document.getElementById("btn-close-blind-history").addEventListener("click", function () {
        showScreen(screenBeforeSub);
      });

      document.getElementById("btn-view-timeline").addEventListener("click", function () {
        document.querySelectorAll(".screen").forEach(function (s) {
          if (!s.classList.contains("hidden")) screenBeforeSub = s.id;
        });
        var tBox = document.getElementById("timeline-browser-list");
        tBox.innerHTML = "";
        ERAS.forEach(function (era, eIdx) {
          var eraCard = document.createElement("div");
          eraCard.className = "scene-box";
          var h = document.createElement("h3");
          h.textContent = era.name;
          eraCard.appendChild(h);
          era.subEras.forEach(function (sub, sIdx) {
            var p = document.createElement("p");
            p.innerHTML = "<strong>" + escapeHtml(sub.name) + "</strong><br/>" + escapeHtml(sub.note);
            eraCard.appendChild(p);
            var playBtn = document.createElement("button");
            playBtn.type = "button";
            playBtn.className = "btn";
            playBtn.style.marginBottom = "12px";
            playBtn.textContent = "เล่นยุคนี้ทันที: " + sub.name;
            playBtn.addEventListener("click", function () {
              elMode.value = "historical";
              elEra.value = String(eIdx);
              populateSubEraOptions();
              elSubEra.value = String(sIdx);
              updateModeAndSubEraUI();
              startLife(false);
            });
            eraCard.appendChild(playBtn);
          });
          tBox.appendChild(eraCard);
        });
        showScreen("screen-timeline", "timeline-heading");
      });

      document.getElementById("btn-close-timeline").addEventListener("click", function () {
        showScreen(screenBeforeSub);
      });

      document.getElementById("btn-view-literature").addEventListener("click", function () {
        document.querySelectorAll(".screen").forEach(function (s) {
          if (!s.classList.contains("hidden")) screenBeforeSub = s.id;
        });
        state.visitedLiterature = true;
        showScreen("screen-literature", "literature-heading");
      });

      document.getElementById("btn-close-literature").addEventListener("click", function () {
        showScreen(screenBeforeSub);
      });

      document.getElementById("btn-copy-learning-summary").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var lines = [
          "สรุปผลการเรียนรู้เกม THAI HISTORY – LIFE THROUGH TIME (v9.0)",
          "ผู้เล่น/ตัวละคร: " + state.name + " | บทบาท: " + state.role,
          "ยุคสมัย: " + ctxObj.name,
          "ผลลัพธ์: สุขภาพ " + state.health + ", ทรัพย์สิน " + state.wealth + ", ปัญญา " + state.wisdom + ", ชื่อเสียง " + state.reputation,
          "คะแนนทบทวนความรู้ท้ายเกม: " + state.quizScore + "/3 ข้อ",
          "โบราณวัตถุที่ค้นพบ: " + (state.sessionArtifacts.length > 0 ? state.sessionArtifacts.join(", ") : "ไม่มี"),
          "เส้นทางการตัดสินใจ:"
        ];
        state.historyLog.forEach(function (h) {
          lines.push("- " + h.age + ": " + h.decision + " (" + h.result + ")");
        });
        var textOut = lines.join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textOut).then(function () {
            announce("คัดลอกสรุปผลการเรียนรู้เรียบร้อยแล้ว สามารถนำไปวางส่งครูหรือเก็บไว้อ่านได้ทันที");
          }).catch(function () {
            announce("ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกข้อความจากหน้าสรุปผลครับ");
          });
        } else {
          announce("เบราว์เซอร์นี้ไม่รองรับการคัดลอกอัตโนมัติ");
        }
      });

      document.getElementById("btn-npc-help").addEventListener("click", function () {
        var st = state.stages[state.stageIndex];
        if (!st || !st.npc) return;
        document.getElementById("btn-npc-help").disabled = true;
        state.bond += (st.npc.bondGain || 5);
        state.reputation += 3;
        if (st.npc.healthGain) state.health = Math.min(100, state.health + st.npc.healthGain);
        if (st.npc.wisdomGain) state.wisdom += st.npc.wisdomGain;
        if (st.npc.wealthGain) state.wealth += st.npc.wealthGain;
        if (st.npc.suppliesGain) state.supplies = Math.min(100, state.supplies + st.npc.suppliesGain);
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        document.getElementById("npc-reply").textContent = st.npc.helpReply + " (+3 ชื่อเสียง)";
        announce(st.npc.helpReply);
      });

      /* =========================================================
         8. PLAYTEST FEEDBACK & CONTROLS
         ========================================================= */
      function buildFeedbackReportText() {
        var name = document.getElementById("fb-name").value.trim() || "ไม่ระบุชื่อ";
        var dev = document.getElementById("fb-device").value;
        var rating = document.getElementById("fb-rating").value;
        var comment = document.getElementById("fb-comment").value.trim() || "ไม่มีหมายเหตุเพิ่มเติม";
        return [
          "รายงานผลการทดสอบเกม THAI HISTORY – LIFE THROUGH TIME (v9.0)",
          "ผู้ทดสอบ: " + name,
          "อุปกรณ์/โปรแกรมอ่านหน้าจอ: " + dev,
          "คะแนนความสนุกและการเข้าถึง: " + rating,
          "ข้อเสนอแนะและบั๊กที่พบ: " + comment
        ].join("\n");
      }

      document.getElementById("btn-copy-fb").addEventListener("click", function () {
        var text = buildFeedbackReportText();
        var prev = document.getElementById("fb-preview");
        var status = document.getElementById("fb-status");
        prev.textContent = text;
        prev.classList.remove("hidden");

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            status.textContent = "คัดลอกรายงานเรียบร้อยแล้ว! สามารถนำไปวางส่งใน LINE หรือแชทได้เลย";
            announce(status.textContent);
          }).catch(function () {
            status.textContent = "สร้างรายงานด้านล่างเรียบร้อยแล้ว กรุณาคัดลอกข้อความด้านล่างส่งทางแชทครับ";
          });
        } else {
          status.textContent = "สร้างรายงานด้านล่างเรียบร้อยแล้ว กรุณาคัดลอกข้อความด้านล่างส่งทางแชทครับ";
        }
      });

      document.getElementById("btn-email-fb").addEventListener("click", function () {
        var text = buildFeedbackReportText();
        var subject = encodeURIComponent("Feedback เกม THAI HISTORY v9.0");
        var body = encodeURIComponent(text);
        window.location.href = "mailto:" + (window.GamesForAllAdapter.feedbackEmail || "") + "?subject=" + subject + "&body=" + body;
      });

      safeBind("btn-resume-save", "click", function () {
        try {
          var raw = safeStorageGet(AUTOSAVE_KEY, "");
          if (!raw) return;
          var s = safeJsonParse(raw, null);
          if (!s || typeof s !== "object") {
            clearAutoSave();
            var boxEl = document.getElementById("autosave-box");
            if (boxEl) boxEl.classList.add("hidden");
            announce("ตรวจพบข้อมูลบันทึกเกมเดิมไม่สมบูรณ์ ระบบล้างข้อมูลที่เสียหายให้แล้ว เริ่มเล่นใหม่ได้ทันทีครับ");
            return;
          }
          Object.keys(s).forEach(function (k) { state[k] = s[k]; });
          sanitizeGameState();
          var eraObj = ERAS[state.eraIndex] || ERAS[0];
          var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
          state.stages = state.mode === "war"
            ? (WAR_SCENARIOS[state.warIndex] || WAR_SCENARIOS[0]).stages
            : buildSixLifeStages(subObj.cfg);
          sanitizeGameState();
          if (state.stages.length > 0 && state.stageIndex >= state.stages.length) {
            state.stageIndex = state.stages.length - 1;
          }
          showScreen("screen-play", "play-heading");
          renderStage();
          announce("กลับมาเล่นต่อจากจุดที่บันทึกไว้เรียบร้อยแล้ว");
        } catch (e) {
          clearAutoSave();
          announce("ไม่สามารถกู้คืนจุดบันทึกเดิมได้ ระบบรีเซ็ตข้อมูลที่เสียหายให้แล้วครับ");
        }
      });

      document.getElementById("btn-discard-save").addEventListener("click", function () {
        clearAutoSave();
        document.getElementById("autosave-box").classList.add("hidden");
        announce("ลบบันทึกค้างไว้แล้ว");
      });

      document.getElementById("btn-start-life").addEventListener("click", function () { startLife(false); });

      document.getElementById("btn-random-destiny").addEventListener("click", function () {
        var rCode = (document.getElementById("input-room-code").value || "").trim().toUpperCase();
        var seed = rCode ? hashRoomCode(rCode) : Math.floor(Math.random() * 100000);
        elMode.value = "historical";
        var eraIdx = seed % ERAS.length;
        elEra.value = String(eraIdx);
        populateSubEraOptions();
        var subList = ERAS[eraIdx].subEras;
        var subIdx = Math.floor(seed / 3) % subList.length;
        elSubEra.value = String(subIdx);
        updateModeAndSubEraUI();
        var roles = subList[subIdx].roles;
        if (roles && roles.length > 0) {
          elRole.value = roles[Math.floor(seed / 7) % roles.length];
        }
        elGender.value = (seed % 2 === 0) ? "หญิง" : "ชาย";
        announce("สุ่มชะตาชีวิตได้ยุค " + subList[subIdx].name + " อาชีพ " + elRole.value);
        startLife(false);
      });

      document.getElementById("btn-random-role").addEventListener("click", function () {
        if (elMode.value === "war") {
          var opts = elWarRole.options;
          elWarRole.selectedIndex = Math.floor(Math.random() * opts.length);
          announce("สุ่มบทบาทสงครามได้: " + elWarRole.value);
          return;
        }
        var eraIdx = parseInt(elEra.value, 10) || 0;
        var subIdx = parseInt(elSubEra.value, 10) || 0;
        var roles = ERAS[eraIdx].subEras[subIdx].roles;
        if (roles && roles.length > 0) {
          elRole.value = roles[Math.floor(Math.random() * roles.length)];
          announce("สุ่มอาชีพได้: " + elRole.value);
        }
      });

      document.getElementById("btn-copy-invite").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var token = "TH43|" + (state.roomCode || "SOLO") + "|" + state.name + "|" + state.role + "|" + ctxObj.id;
        window.GamesForAllAdapter.broadcastRoomEvent(state.roomCode, { type: "invite", token: token });
        var replyEl = document.getElementById("coop-reply");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(token).then(function () {
            replyEl.textContent = "คัดลอกรหัสพบปะเพื่อนแล้ว (" + token + ") ส่งให้เพื่อนทางแชทได้เลย";
            announce(replyEl.textContent);
          }).catch(function () {
            replyEl.textContent = "รหัสพบปะเพื่อนของคุณคือ: " + token;
            announce(replyEl.textContent);
          });
        } else {
          replyEl.textContent = "รหัสพบปะเพื่อนของคุณคือ: " + token;
          announce(replyEl.textContent);
        }
      });

      document.getElementById("btn-meet-friend").addEventListener("click", function () {
        var raw = (document.getElementById("input-friend-token").value || "").trim();
        var replyEl = document.getElementById("coop-reply");
        var parts = raw.split("|");
        if (parts.length < 5 || parts[0] !== "TH43") {
          replyEl.textContent = "รูปแบบรหัสเพื่อนไม่ถูกต้อง กรุณาวางรหัสที่ขึ้นต้นด้วย TH43|...";
          announce(replyEl.textContent);
          return;
        }
        var friendRoom = parts[1];
        var friendName = parts[2];
        var friendRole = parts[3];
        if (state.friendsMet.indexOf(friendName) !== -1) {
          replyEl.textContent = "คุณได้พบกับ " + friendName + " ในการเดินทางรอบนี้แล้ว";
          announce(replyEl.textContent);
          return;
        }
        state.friendsMet.push(friendName);
        state.supplies = Math.min(100, state.supplies + 10);
        state.bond += 10;
        state.reputation += 8;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        var roomNote = (friendRoom === state.roomCode) ? "ในห้องเดียวกัน" : "ข้ามห้อง";
        replyEl.textContent = "คุณได้พบ " + friendName + " (" + friendRole + ") " + roomNote + " และแลกเปลี่ยนเสบียงกัน! (+10 เสบียง, +10 ความสัมพันธ์, +8 ชื่อเสียง)";
        announce(replyEl.textContent);
      });
      document.getElementById("btn-next-stage").addEventListener("click", function () {
        state.stageIndex++;
        if (state.mode === "timerift" && state.stageIndex < state.stages.length && (state.stageIndex === 2 || state.stageIndex === 4)) {
          var targetEraIdx = Math.floor(Math.random() * ERAS.length);
          var targetSubIdx = Math.floor(Math.random() * ERAS[targetEraIdx].subEras.length);
          state.eraIndex = targetEraIdx;
          state.subEraIndex = targetSubIdx;
          var jumpedSub = ERAS[targetEraIdx].subEras[targetSubIdx];
          var rebuilt = buildSixLifeStages(jumpedSub.cfg);
          state.stages[state.stageIndex] = rebuilt[state.stageIndex];
          state.stages[state.stageIndex].narrative = "[เหตุการณ์สมมติ: รอยแยกกาลเวลาดึงคุณข้ามมาสู่ " + jumpedSub.name + "] " + state.stages[state.stageIndex].narrative;
          state.riftsCrossed++;
          AudioEngine.playCue("warp");
        }
        saveAutoState();
        renderStage();
        if (state.stageIndex < state.stages.length) {
          var stTitleEl = document.getElementById("scene-title");
          if (stTitleEl) setTimeout(function () { stTitleEl.focus(); }, 60);
        }
      });

      document.getElementById("btn-next-generation").addEventListener("click", function () {
        state.generation++;
        if (state.mode !== "war") {
          var curEra = ERAS[state.eraIndex];
          if (state.subEraIndex + 1 < curEra.subEras.length) {
            elSubEra.value = String(state.subEraIndex + 1);
          } else if (state.eraIndex + 1 < ERAS.length) {
            elEra.value = String(state.eraIndex + 1);
            populateSubEraOptions();
            elSubEra.value = "0";
          }
        }
        updateModeAndSubEraUI();
        startLife(true);
      });

      document.getElementById("btn-restart").addEventListener("click", function () {
        AudioEngine.stopAll();
        checkAutoSaveBanner();
        showScreen("screen-start", "start-heading");
        announce("กลับสู่หน้าหลักแล้ว");
      });

      document.getElementById("btn-toggle-evidence").addEventListener("click", function () {
        var panel = document.getElementById("evidence-panel");
        var isHidden = panel.classList.contains("hidden");
        panel.classList.toggle("hidden");
        this.setAttribute("aria-expanded", String(isHidden));
        if (isHidden) state.evidenceCheckedCount++;
        announce(isHidden ? "เปิดแฟ้มหลักฐานประวัติศาสตร์แล้ว" : "ปิดแฟ้มหลักฐานแล้ว");
      });

      document.getElementById("btn-audio-radar").addEventListener("click", function () {
        var st = state.stages[state.stageIndex];
        if (!st) return;
        AudioEngine.playDirectionalCue("left", st.soundProfile);
        setTimeout(function () { AudioEngine.playDirectionalCue("front", st.soundProfile); }, 350);
        setTimeout(function () { AudioEngine.playDirectionalCue("right", st.soundProfile); }, 700);
        announce("เสียงบรรยากาศรอบตัว: " + st.audioDesc);
      });

      document.getElementById("btn-read-status").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var msg = state.name + " สุขภาพ " + state.health + " ทรัพย์สิน " + state.wealth + " " + ctxObj.currency +
                  " ปัญญา " + state.wisdom + " เสบียง " + state.supplies + " ชื่อเสียง " + state.reputation +
                  " ความเชี่ยวชาญอาชีพ ระดับ " + state.careerLevel;
        announce(msg);
      });

      document.getElementById("btn-glossary").addEventListener("click", function () {
        document.querySelectorAll(".screen").forEach(function (s) {
          if (!s.classList.contains("hidden")) screenBeforeSub = s.id;
        });
        showScreen("screen-glossary", "glossary-heading");
      });
      document.getElementById("btn-close-glossary").addEventListener("click", function () { showScreen(screenBeforeSub); });

      document.getElementById("btn-help").addEventListener("click", function () {
        document.querySelectorAll(".screen").forEach(function (s) {
          if (!s.classList.contains("hidden")) screenBeforeSub = s.id;
        });
        showScreen("screen-help", "help-heading");
      });
      document.getElementById("btn-close-help").addEventListener("click", function () { showScreen(screenBeforeSub); });

      document.getElementById("btn-summary-feedback").addEventListener("click", function () {
        screenBeforeSub = "screen-summary";
        showScreen("screen-feedback", "feedback-heading");
      });
      document.getElementById("btn-close-feedback").addEventListener("click", function () { showScreen(screenBeforeSub); });

      document.getElementById("btn-view-legacy").addEventListener("click", function () {
        var totalRuns = state.legacy ? state.legacy.length : 0;
        var bestScore = 0;
        if (state.legacy && state.legacy.length > 0) {
          state.legacy.forEach(function (it) { if (it.score > bestScore) bestScore = it.score; });
        }
        document.getElementById("lifetime-stats-box").innerHTML =
          "<p><strong>สถิติสะสมตลอดกาลในเครื่องนี้:</strong> เล่นจบแล้ว " + totalRuns + " ชีวิต | คะแนนสูงสุดตลอดกาล " + bestScore + " คะแนน | สะสมโบราณวัตถุและสัตว์หายากแล้ว " + (state.codex ? state.codex.length : 0) + " รายการ</p>";

        var codexBox = document.getElementById("codex-list");
        if (!state.codex || state.codex.length === 0) {
          codexBox.innerHTML = "<p>ยังไม่มีโบราณวัตถุที่ค้นพบ (กดสำรวจ ซ้าย/หน้า/ขวา ระหว่างเล่นเพื่อสะสม)</p>";
        } else {
          codexBox.innerHTML = "<p>ค้นพบแล้ว " + state.codex.length + " ชิ้น:</p><ul class='clean-list'>" +
            state.codex.map(function (c) { return "<li>" + escapeHtml(c) + "</li>"; }).join("") + "</ul>";
        }

        var box = document.getElementById("legacy-list");
        if (!state.legacy || state.legacy.length === 0) {
          box.innerHTML = "<p>ยังไม่มีบันทึกประวัติตระกูลในเครื่องนี้</p>";
        } else {
          box.innerHTML = state.legacy.map(function (item, idx) {
            var logHtml = (item.historyLog && item.historyLog.length > 0)
              ? "<ul class='clean-list'>" + item.historyLog.map(function (h) {
                  return "<li><strong>" + escapeHtml(h.age) + ":</strong> " + escapeHtml(h.decision) + " (" + escapeHtml(h.result) + ")</li>";
                }).join("") + "</ul>"
              : "<p class='muted'>ไม่มีบันทึกรายฉาก</p>";
            var achTxt = (item.achievements && item.achievements.length > 0) ? item.achievements.join(", ") : "-";
            var artTxt = (item.artifacts && item.artifacts.length > 0) ? item.artifacts.join(", ") : "ไม่มี";
            return "<details class='evidence-panel' style='margin-bottom:10px;'>" +
              "<summary style='cursor:pointer; font-weight:700;'>ลำดับที่ " + (idx + 1) + ": " + escapeHtml(item.name) + " (รุ่นที่ " + item.generation + ") | " + escapeHtml(item.eraName) + " | คะแนน " + item.score + "</summary>" +
              "<p style='margin-top:8px;'><strong>บทบาท:</strong> " + escapeHtml(item.role) + " | <strong>ความเชี่ยวชาญ:</strong> " + escapeHtml(item.careerSkill || "-") + "</p>" +
              "<p><strong>ฉากจบ:</strong> " + escapeHtml(item.endingTitle || "-") + "</p>" +
              "<p><strong>เหรียญตรา:</strong> " + escapeHtml(achTxt) + " | <strong>โบราณวัตถุ:</strong> " + escapeHtml(artTxt) + "</p>" +
              "<p><strong>เส้นทางชีวิตที่เล่นผ่านมา:</strong></p>" + logHtml +
              "</details>";
          }).join("");
        }
        showScreen("screen-legacy", "legacy-heading");
      });

      document.getElementById("btn-clear-legacy").addEventListener("click", function () {
        state.legacy = [];
        state.codex = [];
        try {
          localStorage.removeItem(LEGACY_KEY);
          localStorage.removeItem(CODEX_KEY);
        } catch (e) {}
        document.getElementById("codex-list").innerHTML = "<p>ล้างสมุดสะสมเรียบร้อยแล้ว</p>";
        document.getElementById("legacy-list").innerHTML = "<p>ล้างบันทึกเรียบร้อยแล้ว</p>";
        announce("ล้างบันทึกในเครื่องเรียบร้อยแล้ว");
      });
      document.getElementById("btn-back-start").addEventListener("click", function () { showScreen("screen-start", "start-heading"); });

      function isInteractiveOrEditableEl(el) {
        if (!el) return false;
        if (el.isContentEditable) return true;
        var tag = el.tagName ? el.tagName.toLowerCase() : "";
        if (["input", "textarea", "select", "button", "a", "summary", "option"].indexOf(tag) !== -1) return true;
        var role = el.getAttribute ? (el.getAttribute("role") || "").toLowerCase() : "";
        if (["button", "tab", "menuitem", "textbox", "combobox", "listbox", "link", "checkbox", "radio"].indexOf(role) !== -1) return true;
        return false;
      }

      document.addEventListener("keydown", function (e) {
        if (!e || e.ctrlKey || e.altKey || e.metaKey) return;
        if (isInteractiveOrEditableEl(e.target) || isInteractiveOrEditableEl(document.activeElement)) return;
        if (window.__singleKeyShortcutsEnabled !== true) return;
        var key = e.key.toLowerCase();
        var lwOpenM = document.getElementById("lw-modal");
        if (lwOpenM && lwOpenM.style.display === "block") return;
        var audioMmoMenu = document.getElementById("th-audio-mmo-menu");
        if (audioMmoMenu && !audioMmoMenu.hidden && audioMmoMenu.style.display !== "none") return;
        var onlineTownScreen = document.getElementById("screen-online-town");
        if (onlineTownScreen && !onlineTownScreen.classList.contains("hidden") && !onlineTownScreen.hidden) return;
        var postLoginHub = document.getElementById("post-login-hub");
        if (postLoginHub && !postLoginHub.classList.contains("hidden") && !postLoginHub.hidden) return;
        if (window.TH_TOWN_FLOW && typeof window.TH_TOWN_FLOW.isTownActive === "function" && window.TH_TOWN_FLOW.isTownActive()) return;
        if (key === "m") {
          var bBgm = document.getElementById("btn-toggle-bgm");
          if (bBgm) bBgm.click();
          return;
        }

        var playVisible = !document.getElementById("screen-play").classList.contains("hidden");
        var summaryVisible = !document.getElementById("screen-summary").classList.contains("hidden");

        if (playVisible) {
          if (["1", "2", "3", "4"].indexOf(key) !== -1) {
            var choiceBtn = document.querySelector('#choices-container button[data-choice="' + key + '"]');
            if (choiceBtn && !document.getElementById("choices-section").classList.contains("hidden")) choiceBtn.click();
          } else if (key === "t") {
            document.getElementById("btn-npc-talk").click();
          } else if (key === "n") {
            var nextBtn = document.getElementById("btn-next-stage");
            if (!document.getElementById("outcome-section").classList.contains("hidden")) nextBtn.click();
          } else if (key === "v") {
            document.getElementById("btn-toggle-evidence").click();
          } else if (key === "a") {
            document.getElementById("btn-audio-radar").click();
          } else if (key === "s") {
            document.getElementById("btn-read-status").click();
          } else if (key === "l") {
            var bTts = document.getElementById("btn-read-aloud");
            if (bTts) bTts.click();
          } else if (key === "f") {
            var bFoc = document.getElementById("btn-toggle-focus-mode");
            if (bFoc) bFoc.click();
          }
        } else if (summaryVisible && key === "r") {
          document.getElementById("btn-restart").click();
        }
      });

      function rollFateDice() {
        if (state.diceUsedThisStage) return;
        state.diceUsedThisStage = true;
        document.getElementById("btn-fate-dice").disabled = true;
        AudioEngine.playCue("dice");
        var roll = Math.floor(Math.random() * 6) + 1;
        var msg = "ทอยเต๋าได้แต้ม " + roll + ": ";
        if (roll <= 2) {
          state.supplies = Math.min(100, state.supplies + 8);
          msg += "พบเสบียงตกหล่นข้างทาง (+8 เสบียง)";
        } else if (roll <= 4) {
          state.wisdom += 8;
          state.reputation += 3;
          msg += "ได้ฟังเรื่องเล่าล้ำค่าจากผู้เดินทาง (+8 ปัญญา, +3 ชื่อเสียง)";
        } else {
          state.wealth += 12;
          state.bond += 6;
          msg += "โชคดีค้าขายแลกเปลี่ยนได้กำไร (+12 ทรัพย์สิน, +6 ความสัมพันธ์)";
        }
        updateStatusUI();
        saveAutoState();
        document.getElementById("compass-reply").textContent = msg;
        announce(msg);
      }

      document.getElementById("btn-fate-dice").addEventListener("click", rollFateDice);

      function getCurrentFarmObj() {
        var ctxObj = getCurrentContextObj();
        var dlKey = (state.mode === "war") ? "ayutthaya-late" : ctxObj.id;
        if (dlKey.indexOf("sukhothai") === 0) return FARM_ANIMALS_DB["sukhothai"];
        if (dlKey.indexOf("ayutthaya") === 0) return FARM_ANIMALS_DB["ayutthaya"];
        if (dlKey === "thonburi" || dlKey === "r1-r3") return FARM_ANIMALS_DB["thonburi-r3"];
        if (dlKey === "r4-r5") return FARM_ANIMALS_DB["r4-r5"];
        return FARM_ANIMALS_DB["modern"];
      }

      document.getElementById("btn-farm-crop").addEventListener("click", function () {
        this.disabled = true;
        state.farmedThisRun = true;
        var fa = getCurrentFarmObj();
        state.supplies = Math.min(100, state.supplies + 10);
        state.wealth += 8;
        AudioEngine.playCue("choice");
        updateStatusUI();
        saveAutoState();
        document.getElementById("farm-animal-reply").textContent = fa.cropMsg;
        announce(fa.cropMsg);
      });

      document.getElementById("btn-raise-animal").addEventListener("click", function () {
        this.disabled = true;
        var fa = getCurrentFarmObj();
        state.bond += 8;
        state.reputation += 6;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        document.getElementById("farm-animal-reply").textContent = fa.animalMsg;
        announce(fa.animalMsg);
      });

      document.getElementById("btn-spot-wildlife").addEventListener("click", function () {
        this.disabled = true;
        var fa = getCurrentFarmObj();
        state.wisdom += 10;
        unlockArtifact(fa.wildlifeName);
        AudioEngine.playCue("artifact");
        updateStatusUI();
        saveAutoState();
        document.getElementById("farm-animal-reply").textContent = fa.wildlifeMsg;
        announce(fa.wildlifeMsg);
      });

      document.getElementById("btn-fetch-books").addEventListener("click", function () {
        var ctxObj = getCurrentContextObj();
        var box = document.getElementById("wiki-result");
        box.classList.remove("hidden");
        box.textContent = "กำลังค้นหาหนังสือประวัติศาสตร์อ้างอิงจาก Open Library API...";
        var bQuery = encodeURIComponent((ctxObj.wikiTopic || "Thailand history") + " Thailand history");
        fetchWithTimeout("https://openlibrary.org/search.json?q=" + bQuery + "&limit=3", 8000)
          .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
          .then(function (data) {
            var docs = (data && data.docs) ? data.docs : [];
            if (docs.length === 0) {
              box.textContent = "ไม่พบรายการหนังสือที่ตรงคำค้นในขณะนี้";
              return;
            }
            var out = "<p><strong>หนังสืออ้างอิงจากหอสมุดสากล (Open Library API):</strong></p><ul class='clean-list'>";
            docs.forEach(function (d) {
              var t = d.title || "หนังสือประวัติศาสตร์";
              var auth = (d.author_name && d.author_name[0]) ? (" โดย " + d.author_name[0]) : "";
              var yr = d.first_publish_year ? (" (" + d.first_publish_year + ")") : "";
              var link = d.key ? ("https://openlibrary.org" + d.key) : "https://openlibrary.org/";
              out += '<li><a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-weight:700;">' + escapeHtml(t + auth + yr) + '</a></li>';
            });
            out += "</ul>";
            box.innerHTML = out;
            announce("โหลดรายการหนังสืออ้างอิงจำนวน " + docs.length + " เล่มสำเร็จ");
          })
          .catch(function () {
            box.textContent = "ไม่สามารถเชื่อมต่อ Open Library API ได้ในขณะนี้ (สัญญาณอินเทอร์เน็ตขัดข้องชั่วคราว)";
            announce("ไม่สามารถเชื่อมต่อฐานข้อมูลหนังสือได้ในขณะนี้");
          });
      });

      document.getElementById("btn-cultural-craft").addEventListener("click", function () {
        if (state.culturalDoneThisStage) return;
        state.culturalDoneThisStage = true;
        state.culturedThisRun = true;
        this.disabled = true;
        var ctxObj = getCurrentContextObj();
        var msg = "";
        if (ctxObj.id === "ayutthaya-mid-narai") {
          state.wisdom += 8; state.wealth += 10; state.reputation += 6;
          msg = "คุณปรุงหมูสร่งกับมะม่วงน้ำปลาหวานและทำหม้อกรองน้ำสะอาดจนเป็นที่กล่าวขวัญในเรือน (+8 ปัญญา, +10 ทรัพย์สิน, +6 ชื่อเสียง)";
        } else if (ctxObj.id === "ayutthaya-late") {
          state.supplies = Math.min(100, state.supplies + 12); state.bond += 8; state.reputation += 6;
          msg = "คุณดูแลสวนคลองสระบัวและแบ่งปันอาหารริมน้ำให้เพื่อนบ้านยามคับขัน (+12 เสบียง, +8 ความสัมพันธ์, +6 ชื่อเสียง)";
        } else if (ctxObj.id === "r1-r3") {
          state.health = Math.min(100, state.health + 10); state.wisdom += 8; state.reputation += 6;
          msg = "คุณช่วยปรุงยาสมุนไพรตำรับหมอหลวงและร่วมวงสักวาริมน้ำ (+10 สุขภาพ, +8 ปัญญา, +6 ชื่อเสียง)";
        } else if (ctxObj.id === "r4-r5") {
          state.wisdom += 12; state.reputation += 8;
          msg = "คุณช่วยแปลเอกสารการทูตภาษาฝรั่งเศส-อังกฤษและสรุปข่าวสารบ้านเมืองได้แม่นยำ (+12 ปัญญา, +8 ชื่อเสียง)";
        } else {
          state.wisdom += 8; state.supplies = Math.min(100, state.supplies + 8); state.reputation += 5;
          msg = "คุณลงมือปฏิบัติงานภูมิปัญญาประจำยุคจนเชี่ยวชาญขึ้น (+8 ปัญญา, +8 เสบียง, +5 ชื่อเสียง)";
        }
        state.careerLevel = Math.min(5, state.careerLevel + 1);
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        document.getElementById("cultural-reply").textContent = msg;
        announce(msg);
      });

      document.getElementById("btn-meet-companion").addEventListener("click", function () {
        if (state.companionMetThisRun) return;
        state.companionMetThisRun = true;
        this.disabled = true;
        var ctxObj = getCurrentContextObj();
        var compMap = {
          "ayutthaya-mid-narai": "สหายนักปราชญ์และขุนนางกรมท่าผู้รอบรู้",
          "ayutthaya-late": "สหายชาวสวนคลองสระบัวและนักรบผู้ปกป้องพระนคร",
          "r1-r3": "สหายหมอยาแผนไทยและกวีริมน้ำ",
          "r4-r5": "สหายนักการทูตสยามผู้รักแผ่นดิน"
        };
        var compName = compMap[ctxObj.id] || "สหายร่วมอุดมการณ์ประจำยุค";
        state.bond += 8;
        state.reputation += 6;
        state.wisdom += 6;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        var msg = "คุณได้สานสัมพันธ์กับ " + compName + " คอยช่วยเหลือเกื้อกูลกันตลอดช่วงชีวิต (+8 ความสัมพันธ์, +6 ชื่อเสียง, +6 ปัญญา)";
        document.getElementById("cultural-reply").textContent = msg;
        announce(msg);
      });

      document.getElementById("btn-buy-herb").addEventListener("click", function () {
        var rEl = document.getElementById("market-reply");
        if (state.wealth < 10) {
          rEl.textContent = "ทรัพย์สินไม่พอ (ต้องใช้ 10 หน่วย)";
          announce(rEl.textContent);
          return;
        }
        state.wealth -= 10;
        state.health = Math.min(100, state.health + 12);
        AudioEngine.playCue("choice");
        updateStatusUI();
        saveAutoState();
        rEl.textContent = "ซื้อสมุนไพร/ยารักษาแล้ว (-10 ทรัพย์สิน, +12 สุขภาพ)";
        announce(rEl.textContent);
      });

      document.getElementById("btn-buy-supply").addEventListener("click", function () {
        var rEl = document.getElementById("market-reply");
        if (state.wealth < 10) {
          rEl.textContent = "ทรัพย์สินไม่พอ (ต้องใช้ 10 หน่วย)";
          announce(rEl.textContent);
          return;
        }
        state.wealth -= 10;
        state.supplies = Math.min(100, state.supplies + 15);
        AudioEngine.playCue("choice");
        updateStatusUI();
        saveAutoState();
        rEl.textContent = "ซื้อเสบียงสำรองแล้ว (-10 ทรัพย์สิน, +15 เสบียง)";
        announce(rEl.textContent);
      });

      document.getElementById("btn-buy-book").addEventListener("click", function () {
        var rEl = document.getElementById("market-reply");
        if (state.wealth < 12) {
          rEl.textContent = "ทรัพย์สินไม่พอ (ต้องใช้ 12 หน่วย)";
          announce(rEl.textContent);
          return;
        }
        state.wealth -= 12;
        state.wisdom += 10;
        AudioEngine.playCue("win");
        updateStatusUI();
        saveAutoState();
        rEl.textContent = "ซื้อตำราความรู้แล้ว (-12 ทรัพย์สิน, +10 ปัญญา)";
        announce(rEl.textContent);
      });

      document.getElementById("btn-toggle-journal").addEventListener("click", function () {
        var jp = document.getElementById("live-journal-panel");
        var isHidden = jp.classList.contains("hidden");
        if (isHidden) {
          if (state.historyLog.length === 0) {
            jp.innerHTML = "<p>ยังไม่มีบันทึกการตัดสินใจในรอบนี้</p>";
          } else {
            jp.innerHTML = "<ul class='clean-list'>" + state.historyLog.map(function (h) {
              return "<li><strong>" + escapeHtml(h.age) + ":</strong> " + escapeHtml(h.decision) + "</li>";
            }).join("") + "</ul>";
          }
          jp.classList.remove("hidden");
          this.setAttribute("aria-expanded", "true");
          announce("เปิดสมุดบันทึกการเดินทางแล้ว มี " + state.historyLog.length + " รายการ");
        } else {
          jp.classList.add("hidden");
          this.setAttribute("aria-expanded", "false");
          announce("ปิดสมุดบันทึกการเดินทางแล้ว");
        }
      });

      // Optional Mobile Motion & Shake Controls (Safe for VoiceOver/TalkBack & iOS 13+ permission)
      var motionEnabled = false;
      var lastMotionTs = 0;

      function handleOrientation(e) {
        if (!motionEnabled) return;
        var playVisible = !document.getElementById("screen-play").classList.contains("hidden");
        if (!playVisible) return;
        var now = Date.now();
        if (now - lastMotionTs < 1800) return;
        if (typeof e.gamma === "number") {
          if (e.gamma <= -28) {
            lastMotionTs = now;
            inspectDirection("left");
          } else if (e.gamma >= 28) {
            lastMotionTs = now;
            inspectDirection("right");
          }
        }
      }

      function handleMotion(e) {
        if (!motionEnabled) return;
        var playVisible = !document.getElementById("screen-play").classList.contains("hidden");
        if (!playVisible) return;
        var acc = e.accelerationIncludingGravity;
        if (!acc) return;
        var mag = Math.sqrt((acc.x || 0) * (acc.x || 0) + (acc.y || 0) * (acc.y || 0) + (acc.z || 0) * (acc.z || 0));
        var now = Date.now();
        if (mag > 22 && now - lastMotionTs > 2000) {
          lastMotionTs = now;
          rollFateDice();
        }
      }

      document.getElementById("btn-motion-toggle").addEventListener("click", function () {
        var btn = this;
        if (motionEnabled) {
          motionEnabled = false;
          window.removeEventListener("deviceorientation", handleOrientation);
          window.removeEventListener("devicemotion", handleMotion);
          btn.setAttribute("aria-pressed", "false");
          btn.textContent = "ท่าทางมือถือ (เอียง/เขย่า): ปิดอยู่";
          announce("ปิดโหมดควบคุมด้วยท่าทางมือถือแล้ว");
          return;
        }

        function activateMotion() {
          motionEnabled = true;
          window.addEventListener("deviceorientation", handleOrientation);
          window.addEventListener("devicemotion", handleMotion);
          btn.setAttribute("aria-pressed", "true");
          btn.textContent = "ท่าทางมือถือ (เอียง/เขย่า): เปิดอยู่";
          announce("เปิดท่าทางมือถือแล้ว เอียงซ้ายขวาเพื่อสำรวจทิศ และเขย่าเพื่อทอยเต๋าชะตา");
        }

        if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
          DeviceMotionEvent.requestPermission().then(function (resp) {
            if (resp === "granted") activateMotion();
            else announce("ไม่ได้รับอนุญาตให้เข้าถึงเซ็นเซอร์การเคลื่อนไหว สามารถกดปุ่มบนหน้าจอแทนได้ตามปกติ");
          }).catch(function () {
            announce("อุปกรณ์นี้ไม่รองรับการขอสิทธิ์เซ็นเซอร์ แต่กดปุ่มบนหน้าจอเล่นได้ครบทุกอย่าง");
          });
        } else if (window.DeviceOrientationEvent || window.DeviceMotionEvent) {
          activateMotion();
        } else {
          announce("อุปกรณ์นี้ไม่มีเซ็นเซอร์เอียงหรือเขย่า สามารถกดปุ่มบนหน้าจอได้ครบทุกอย่าง");
        }
      });

      populateSetupSelectors();
      // === Historical 3D Map Walk, Land Deeds, Rest, Emotes & Live Chat (v9.0) ===
      var ERA_MAPS_DB = {
        "sukhothai": [
          { x: 0, y: 0, name: "เรือนไม้สักริมน้ำ", soundFreq: 392, desc: "จุดเริ่มต้นชีวิตในเมืองพระร่วง เสียงลมพัดยอดตาลและเสียงทอผ้าใกล้เรือน" },
          { x: 2, y: 1, name: "ตลาดปสาน", soundFreq: 523, desc: "ตลาดคึกคักริมเมือง พ่อค้าแม่ค้าแลกเปลี่ยนเบี้ยหอยและเครื่องสังคโลก" },
          { x: 4, y: 1, name: "วัดมหาธาตุสุโขทัย", soundFreq: 659, desc: "เสียงระฆังวัดและบทสวดมนต์กังวาน ใจกลางพระอารามหลวงสมัยพ่อขุนรามคำแหง" },
          { x: 2, y: 4, name: "ทำนบพระร่วง (สรีดภงส์)", soundFreq: 440, desc: "เสียงน้ำไหลผ่านระบบชลประทานคันดินกักเก็บน้ำเข้าสู่เมืองสุโขทัย" }
        ],
        "ayutthaya": [
          { x: 0, y: 0, name: "เรือนไทยริมคลอง", soundFreq: 392, desc: "จุดเริ่มต้นริมน้ำ เสียงพายเรือแจวกระทบผิวน้ำยามเช้า" },
          { x: 2, y: 1, name: "ท่าน้ำตลาดหัวรอ", soundFreq: 523, desc: "เสียงพ่อค้าไทย จีน มอญ แขก ฝรั่ง ต่อรองราคาสินค้าและเครื่องเทศ" },
          { x: 4, y: 1, name: "วัดพนัญเชิงวรวิหาร", soundFreq: 659, desc: "เสียงระฆังวัดพนัญเชิงดังกังวาน ริมแม่น้ำป่าสักบรรจบเจ้าพระยา (สร้างก่อนสถาปนากรุง)" },
          { x: 2, y: 4, name: "วัดพระศรีสรรเพชญ์", soundFreq: 587, desc: "พระอารามหลวงสำคัญในเขตพระราชฐาน เสียงสวดและบรรยากาศราชสำนักกรุงศรีอยุธยา" }
        ],
        "thonburi": [
          { x: 0, y: 0, name: "เรือนแพคลองบางกอกใหญ่", soundFreq: 392, desc: "เรือนแพริมน้ำฝั่งธนบุรี เสียงเรือเสบียงล่องผ่าน" },
          { x: 2, y: 1, name: "ตลาดท่าเตียน", soundFreq: 523, desc: "ย่านค้าขายข้าวสาร เกลือ และเครื่องถ้วยชามหลังฟื้นฟูบ้านเมือง" },
          { x: 4, y: 1, name: "วัดอรุณราชวราราม (วัดแจ้ง)", soundFreq: 659, desc: "เสียงระฆังวัดริมเจ้าพระยา จุดรวมใจชาวกรุงธนบุรี" },
          { x: 2, y: 4, name: "พระราชวังเดิมและป้อมวิไชยประสิทธิ์", soundFreq: 440, desc: "เสียงกลองย่ำยามและทหารลาดตระเวนรักษาพระนคร" }
        ],
        "rattanakosin-early": [
          { x: 0, y: 0, name: "เรือนแพริมเจ้าพระยา", soundFreq: 392, desc: "จุดเริ่มต้นในยุคต้นกรุงรัตนโกสินทร์" },
          { x: 2, y: 1, name: "ห้างหันแตร (ย่านกุฎีจีน)", soundFreq: 523, desc: "ห้างสรรพสินค้าแห่งแรกของสยามโดยโรเบิร์ต ฮันเตอร์ เสียงชาวต่างชาติเจรจาการค้า" },
          { x: 4, y: 1, name: "วัดพระเชตุพนฯ (วัดโพธิ์)", soundFreq: 659, desc: "มหาวิทยาลัยแห่งแรกของไทย เต็มไปด้วยศิลาจารึกตำราแพทย์แผนไทยและวรรณคดี" },
          { x: 2, y: 4, name: "พระบรมมหาราชวัง", soundFreq: 587, desc: "ศูนย์กลางการปกครองและการทูตสมัยรัชกาลที่ 1 ถึง 3" }
        ],
        "rattanakosin-reform": [
          { x: 0, y: 0, name: "ตึกแถวถนนเจริญกรุง", soundFreq: 392, desc: "ถนนสายแรกที่ปูด้วยอิฐ เสียงรถลากและรถรางผ่านหน้าบ้าน" },
          { x: 2, y: 1, name: "ที่ว่าการโทรเลขกลาง", soundFreq: 784, desc: "เสียงรหัสมอร์สดังเป็นจังหวะ เชื่อมข่าวสารด่วนระหว่างหัวเมืองกับพระนคร" },
          { x: 4, y: 1, name: "วัดเบญจมบพิตร", soundFreq: 659, desc: "พระอารามหินอ่อนอันงดงามแห่งยุคปฏิรูปประเทศ" },
          { x: 2, y: 4, name: "สถานีรถไฟหัวลำโพง", soundFreq: 493, desc: "เสียงหวูดรถไฟไอน้ำเชื่อมการเดินทางจากกรุงสู่หัวเมือง" }
        ],
        "modern": [
          { x: 0, y: 0, name: "บ้านพักย่านพญาไท", soundFreq: 392, desc: "จุดเริ่มต้นในยุคเปลี่ยนแปลงและพัฒนาการศึกษา" },
          { x: 2, y: 1, name: "โรงเรียนสอนคนตาบอดกรุงเทพ", soundFreq: 659, desc: "เสียงพิมพ์อักษรเบรลล์และนักเรียนฝึกอ่านหนังสือเบรลล์ ก่อตั้ง พ.ศ. 2482 โดยมิสเจเนวีฟ คอล์ฟิลด์" },
          { x: 4, y: 1, name: "อนุสาวรีย์ประชาธิปไตย", soundFreq: 523, desc: "ย่านประวัติศาสตร์การเมืองและสังคมไทยบนถนนราชดำเนิน" },
          { x: 2, y: 4, name: "ศูนย์บริการหนังสือเสียงและชุมชน", soundFreq: 587, desc: "จุดแลกเปลี่ยนความรู้และกิจกรรมจิตอาสาของคนตาบอดไทย" }
        ],
        "present": [
          { x: 0, y: 0, name: "บ้าน/ที่ทำงานยุคดิจิทัล", soundFreq: 392, desc: "เปิดคอมพิวเตอร์และสมาร์ทโฟนใช้งาน NVDA และ VoiceOver ได้อิสระ" },
          { x: 2, y: 1, name: "ศูนย์เทคโนโลยี 1414Plus", soundFreq: 659, desc: "ศูนย์รวมเสียงหนังสือ ระบบสารสนเทศ และเครือข่ายพลังคนตาบอดไทย" },
          { x: 4, y: 1, name: "หอสมุดและพิพิธภัณฑ์เข้าถึงได้", soundFreq: 523, desc: "นิทรรศการสื่อสัมผัสและคำบรรยายเสียงเพื่อทุกคน (Universal Design)" },
          { x: 2, y: 4, name: "สถานีขนส่งมวลชนเข้าถึงได้", soundFreq: 493, desc: "ทางเดินเบรลล์บล็อกและเสียงประกาศสถานีที่ชัดเจน" }
        ]
      };

      var DIR_NAMES = ["ทิศเหนือ", "ทิศตะวันออก", "ทิศใต้", "ทิศตะวันตก"];
      var DIR_DX = [0, 1, 0, -1];
      var DIR_DY = [1, 0, -1, 0];

      var SUBERA_EXTRA_LANDMARK = {
        "sukhothai-late": { x: 3, y: 3, name: "วัดศรีชุม (มณฑปพระอจนะ)", soundFreq: 740, desc: "พระพุทธรูปปางมารวิชัยขนาดใหญ่และแผ่นศิลาจารึกเพดานอุโมงค์วัดศรีชุม" },
        "ayutthaya-mid-trailok": { x: 3, y: 3, name: "หอพระมณเฑียรธรรม", soundFreq: 698, desc: "ศูนย์กลางการปฏิรูประเบียบราชการจตุสดมภ์และกฎหมายศักดินา" },
        "ayutthaya-mid-narai": { x: 3, y: 3, name: "พระนารายณ์ราชนิเวศน์ (เมืองละโว้)", soundFreq: 784, desc: "ราชธานีแห่งที่สองและหอดูดาวรับคณะทูตฝรั่งเศส" },
        "ayutthaya-late": { x: 3, y: 3, name: "ค่ายบางระจันและวัดไชยวัฒนาราม", soundFreq: 440, desc: "แนวต้านทานชาวบ้านผู้กล้าและศิลปกรรมสมัยราชวงศ์บ้านพลูหลวง" }
      };

      function getCurrentMapLandmarks() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
        var sid = subObj ? subObj.id : "sukhothai";
        var base = ERA_MAPS_DB["modern"];
        if (sid.indexOf("sukhothai") === 0) base = ERA_MAPS_DB["sukhothai"];
        else if (sid.indexOf("ayutthaya") === 0) base = ERA_MAPS_DB["ayutthaya"];
        else if (sid.indexOf("thonburi") === 0) base = ERA_MAPS_DB["thonburi"];
        else if (sid.indexOf("r1-r3") !== -1 || sid.indexOf("r1-3") !== -1) base = ERA_MAPS_DB["rattanakosin-early"];
        else if (sid.indexOf("r4-r5") !== -1 || sid.indexOf("r4-5") !== -1) base = ERA_MAPS_DB["rattanakosin-reform"];
        else if (sid.indexOf("present") === 0) base = ERA_MAPS_DB["present"];
        var list = base.slice();
        if (SUBERA_EXTRA_LANDMARK[sid]) list.push(SUBERA_EXTRA_LANDMARK[sid]);
        return list;
      }

      function getLandTenureLabel() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
        var sid = subObj ? subObj.id : "";
        if (sid.indexOf("sukhothai") === 0) return "สิทธิทำกินบุกเบิก (ผู้ใดสร้างได้ ผู้นั้นถือครอง)";
        if (sid.indexOf("ayutthaya") === 0 || sid.indexOf("thonburi") === 0 || (sid.indexOf("r1-r3") !== -1 || sid.indexOf("r1-3") !== -1)) return "ที่นาตามศักดินา / ตราจอง";
        if ((sid.indexOf("r4-r5") !== -1 || sid.indexOf("r4-5") !== -1)) return "โฉนดที่ดินตราแดง (เริ่มใช้ ร.ศ. 120 / พ.ศ. 2444)";
        return "โฉนดที่ดิน (น.ส.4 จ.)";
      }

      function updateMapAndLandUI() {
        var statusEl = document.getElementById("map-status-text");
        var landmarks = getCurrentMapLandmarks();
        var here = null;
        for (var i = 0; i < landmarks.length; i++) {
          if (landmarks[i].x === state.mapX && landmarks[i].y === state.mapY) { here = landmarks[i]; break; }
        }
        if (statusEl) {
          statusEl.textContent = "พิกัด: (" + state.mapX + ", " + state.mapY + ") | หันหน้า: " + DIR_NAMES[state.mapDir] +
            (here ? (" | อยู่ ณ " + here.name) : " | ทางเดินริมย่าน");
        }
        var gridEl = document.getElementById("visual-map-grid");
        var nearbyEl = document.getElementById("map-nearby-list");
        var dirArrows = ["↑", "→", "↓", "←"];
        if (gridEl) {
          gridEl.innerHTML = "";
          for (var gy = 4; gy >= 0; gy--) {
            for (var gx = 0; gx <= 4; gx++) {
              (function (cx, cy) {
                var lmHere = null;
                for (var k = 0; k < landmarks.length; k++) {
                  if (landmarks[k].x === cx && landmarks[k].y === cy) { lmHere = landmarks[k]; break; }
                }
                var isP = (cx === state.mapX && cy === state.mapY);
                var cell = document.createElement("button");
                cell.type = "button";
                cell.className = "dual-map-cell" + (isP ? " is-player" : "") + (lmHere ? " is-landmark" : "");
                var shortTxt = isP ? (dirArrows[state.mapDir] + " คุณ") : (lmHere ? ("★ " + lmHere.name.slice(0, 8)) : (cx + "," + cy));
                cell.textContent = shortTxt;
                var distC = Math.abs(cx - state.mapX) + Math.abs(cy - state.mapY);
                cell.setAttribute("aria-label", "พิกัด " + cx + "," + cy + (isP ? " ตำแหน่งของคุณ หันหน้า" + DIR_NAMES[state.mapDir] : "") + (lmHere ? (" สถานที่สำคัญ " + lmHere.name) : " ทางเดิน") + (distC > 0 ? (" ห่าง " + distC + " ช่อง") : ""));
                cell.addEventListener("click", function () {
                  if (cx === state.mapX && cy === state.mapY) {
                    interactMapHere();
                  } else if (Math.abs(cx - state.mapX) + Math.abs(cy - state.mapY) === 1) {
                    moveMapStep(cx - state.mapX, cy - state.mapY, "เดินไปยังพิกัด (" + cx + "," + cy + ")");
                  } else {
                    var dirDesc = (cy > state.mapY ? "ทิศเหนือ " : (cy < state.mapY ? "ทิศใต้ " : "")) + (cx > state.mapX ? "ทิศตะวันออก" : (cx < state.mapX ? "ทิศตะวันตก" : ""));
                    var infoMsg = (lmHere ? ("สถานที่ " + lmHere.name) : ("ช่องพิกัด (" + cx + "," + cy + ")")) + " อยู่ทาง" + dirDesc.trim() + " ห่าง " + distC + " ช่อง";
                    var rEl = document.getElementById("map-interact-reply");
                    if (rEl) rEl.textContent = infoMsg;
                    announce(infoMsg);
                  }
                });
                gridEl.appendChild(cell);
              })(gx, gy);
            }
          }
        }
        if (nearbyEl) {
          nearbyEl.innerHTML = "";
          var fx = DIR_DX[state.mapDir], fy = DIR_DY[state.mapDir];
          var rx = DIR_DX[(state.mapDir + 1) % 4], ry = DIR_DY[(state.mapDir + 1) % 4];
          landmarks.forEach(function (lm) {
            var dx = lm.x - state.mapX, dy = lm.y - state.mapY;
            var dist = Math.abs(dx) + Math.abs(dy);
            var compass = [];
            if (dy > 0) compass.push("ทิศเหนือ");
            if (dy < 0) compass.push("ทิศใต้");
            if (dx > 0) compass.push("ทิศตะวันออก");
            if (dx < 0) compass.push("ทิศตะวันตก");
            var fDot = dx * fx + dy * fy, rDot = dx * rx + dy * ry;
            var rel = dist === 0 ? "อยู่ที่ตำแหน่งนี้แล้ว" : (Math.abs(rDot) > Math.abs(fDot) ? (rDot > 0 ? "ทางขวาของคุณ" : "ทางซ้ายของคุณ") : (fDot >= 0 ? "ด้านหน้าของคุณ" : "ด้านหลังของคุณ"));
            var li = document.createElement("li");
            li.textContent = lm.name + ": " + (dist === 0 ? "อยู่ที่นี่ (กดสำรวจสถานที่ตรงหน้าได้เลย)" : ("อยู่ทาง" + compass.join("เฉียง") + " (" + rel + ") ห่างประมาณ " + dist + " ช่อง"));
            nearbyEl.appendChild(li);
          });
          var walls = [];
          if (state.mapY >= 4) walls.push("ทิศเหนือ");
          if (state.mapY <= 0) walls.push("ทิศใต้");
          if (state.mapX >= 4) walls.push("ทิศตะวันออก");
          if (state.mapX <= 0) walls.push("ทิศตะวันตก");
          if (walls.length > 0) {
            var wLi = document.createElement("li");
            wLi.textContent = "ขอบเขตพื้นที่: ชิดขอบแผนที่ด้าน" + walls.join(" และ ");
            nearbyEl.appendChild(wLi);
          }
        }
        var landEl = document.getElementById("land-status-text");
        if (landEl) {
          if (state.mode === "war") {
            landEl.textContent = "โหมดสงคราม (" + (state.role || "ผู้ประสบภัย") + "): ดูแลเสบียงและพื้นที่ปลอดภัย (" + state.landDeeds + " แปลง)";
          } else {
            landEl.textContent = "รูปแบบกรรมสิทธิ์: " + getLandTenureLabel() + " | ถือครองอยู่: " + state.landDeeds + " แปลง";
          }
        }
      }

      function moveMapStep(dxStep, dyStep, actionLabel) {
        var nx = Math.max(0, Math.min(4, state.mapX + dxStep));
        var ny = Math.max(0, Math.min(4, state.mapY + dyStep));
        if (nx === state.mapX && ny === state.mapY) {
          AudioEngine.playSpatialTone(0, 220, 0.14);
          var msgWall = actionLabel + " ชนขอบเขตพื้นที่แล้ว (พิกัด " + state.mapX + ", " + state.mapY + ")";
          var rEl = document.getElementById("map-interact-reply");
          if (rEl) rEl.textContent = msgWall;
          announce(msgWall);
          return;
        }
        state.mapX = nx;
        state.mapY = ny;
        AudioEngine.playActivitySound("step");
        updateMapAndLandUI();
        var landmarks = getCurrentMapLandmarks();
        var found = null;
        for (var i = 0; i < landmarks.length; i++) {
          if (landmarks[i].x === nx && landmarks[i].y === ny) { found = landmarks[i]; break; }
        }
        var stepMsg = actionLabel + " มาถึงพิกัด (" + nx + ", " + ny + ")" + (found ? (" พบสถานที่: " + found.name) : "");
        var rEl2 = document.getElementById("map-interact-reply");
        if (rEl2) rEl2.textContent = stepMsg;
        announce(stepMsg);
      }

      function scanMapRadar3D() {
        var landmarks = getCurrentMapLandmarks();
        var fx = DIR_DX[state.mapDir];
        var fy = DIR_DY[state.mapDir];
        var rx = DIR_DX[(state.mapDir + 1) % 4];
        var ry = DIR_DY[(state.mapDir + 1) % 4];
        var report = [];
        var closestDist = 99;
        var closestPan = 0;
        var closestFreq = 523;
        landmarks.forEach(function (lm) {
          var dx = lm.x - state.mapX;
          var dy = lm.y - state.mapY;
          var dist = Math.abs(dx) + Math.abs(dy);
          var forwardDot = dx * fx + dy * fy;
          var rightDot = dx * rx + dy * ry;
          var rel = "";
          if (dist === 0) rel = "อยู่ที่จุดนี้";
          else if (Math.abs(rightDot) > Math.abs(forwardDot)) rel = rightDot > 0 ? "ทางขวา" : "ทางซ้าย";
          else rel = forwardDot >= 0 ? "ข้างหน้า" : "ด้านหลัง";
          report.push(lm.name + " (" + rel + " ห่าง " + dist + " ช่อง)");
          if (dist > 0 && dist < closestDist) {
            closestDist = dist;
            closestPan = rightDot === 0 ? 0 : (rightDot > 0 ? 0.75 : -0.75);
            closestFreq = lm.soundFreq || 523;
          }
        });
        AudioEngine.playSpatialTone(closestPan, closestFreq, 0.35);
        var txt = "เรดาร์ 3 มิติ (" + DIR_NAMES[state.mapDir] + "): " + report.join(" | ");
        var radarEl = document.getElementById("map-radar-text");
        if (radarEl) radarEl.textContent = txt;
        announce(txt);
      }

      function interactMapHere() {
        var landmarks = getCurrentMapLandmarks();
        var fx = DIR_DX[state.mapDir];
        var fy = DIR_DY[state.mapDir];
        var target = null;
        for (var i = 0; i < landmarks.length; i++) {
          var lm = landmarks[i];
          if ((lm.x === state.mapX && lm.y === state.mapY) || (lm.x === state.mapX + fx && lm.y === state.mapY + fy)) {
            target = lm;
            break;
          }
        }
        var replyEl = document.getElementById("map-interact-reply");
        if (!target) {
          var noMsg = "ตรงหน้าเป็นทางเดินทั่วไป ลองกดสแกนเรดาร์ (C) เพื่อหาทิศทางวัดหรือตลาดครับ";
          if (replyEl) replyEl.textContent = noMsg;
          announce(noMsg);
          return;
        }
        AudioEngine.playSpatialTone(0, target.soundFreq || 659, 0.3);
        if (!Array.isArray(state.mapVisited)) state.mapVisited = [];
        var firstTime = state.mapVisited.indexOf(target.name) === -1;
        var bonusText = "";
        if (firstTime) {
          state.mapVisited.push(target.name);
          state.wisdom = Math.min(100, state.wisdom + 6);
          state.reputation = Math.min(100, state.reputation + 4);
          updateStatusUI();
          saveAutoState();
          bonusText = " (ค้นพบครั้งแรก: +6 ปัญญา, +4 ชื่อเสียง)";
        }
        var fullMsg = "สำรวจ " + target.name + ": " + target.desc + bonusText;
        if (replyEl) replyEl.textContent = fullMsg;
        announce(fullMsg);
      }

      safeBind("btn-map-fwd", "click", function () { moveMapStep(DIR_DX[state.mapDir], DIR_DY[state.mapDir], "เดินหน้า"); });
      safeBind("btn-map-back", "click", function () { moveMapStep(-DIR_DX[state.mapDir], -DIR_DY[state.mapDir], "ถอยหลัง"); });
      safeBind("btn-map-left", "click", function () { var ld = (state.mapDir + 3) % 4; moveMapStep(DIR_DX[ld], DIR_DY[ld], "สไลด์ซ้าย"); });
      safeBind("btn-map-right", "click", function () { var rd = (state.mapDir + 1) % 4; moveMapStep(DIR_DX[rd], DIR_DY[rd], "สไลด์ขวา"); });
      safeBind("btn-map-turn-l", "click", function () {
        state.mapDir = (state.mapDir + 3) % 4;
        AudioEngine.playSpatialTone(-0.6, 440, 0.14);
        updateMapAndLandUI();
        announce("หมุนตัวทางซ้าย หันหน้าไปทาง" + DIR_NAMES[state.mapDir]);
      });
      safeBind("btn-map-turn-r", "click", function () {
        state.mapDir = (state.mapDir + 1) % 4;
        AudioEngine.playSpatialTone(0.6, 440, 0.14);
        updateMapAndLandUI();
        announce("หมุนตัวทางขวา หันหน้าไปทาง" + DIR_NAMES[state.mapDir]);
      });
      safeBind("btn-map-north", "click", function () {
        state.mapDir = 0;
        AudioEngine.playSpatialTone(0, 523, 0.15);
        updateMapAndLandUI();
        announce("ปรับทิศทางกลับสู่ทิศเหนือตรงเรียบร้อย");
      });
      safeBind("btn-map-radar", "click", scanMapRadar3D);
      safeBind("btn-map-interact", "click", interactMapHere);
      safeBind("btn-map-kbd-toggle", "click", function () {
        state.mapKeyboardOn = !state.mapKeyboardOn;
        this.textContent = "โหมดคีย์บอร์ดเดินลูกศร: " + (state.mapKeyboardOn ? "เปิด (Focus Mode)" : "ปิด");
        announce(state.mapKeyboardOn ? "เปิดใช้ปุ่มลูกศรเดินแผนที่แล้ว กดลูกศร Q E W C Enter เพื่อเดินสำรวจ" : "ปิดโหมดปุ่มลูกศรเดินแผนที่แล้ว");
      });

      // Land Deed & Sleep Rest Actions
      safeBind("btn-sleep-rest", "click", function () {
        var rEl = document.getElementById("land-rest-reply");
        if (state.supplies < 5) {
          var noSup = "เสบียงไม่พอสำหรับการพักฟื้นในตอนนี้ (ต้องใช้ 5 เสบียง)";
          if (rEl) rEl.textContent = noSup;
          announce(noSup);
          return;
        }
        state.supplies = Math.max(0, state.supplies - 5);
        state.health = Math.min(100, state.health + 15);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playSpatialTone(0, 392, 0.28);
        var okMsg = "พักผ่อนนอนหลับในเรือนเรียบร้อย ฟื้นฟู +15 พลังชีวิต (-5 เสบียง)";
        if (rEl) rEl.textContent = okMsg;
        announce(okMsg);
      });

      safeBind("btn-buy-land", "click", function () {
        var rEl = document.getElementById("land-rest-reply");
        if (state.wealth < 15) {
          var poor = "ทรัพย์สินไม่พอซื้อหรือบุกเบิกที่ดินเพิ่ม (ต้องใช้ 15 ทรัพย์สิน)";
          if (rEl) rEl.textContent = poor;
          announce(poor);
          return;
        }
        state.wealth = Math.max(0, state.wealth - 15);
        state.landDeeds += 1;
        state.supplies = Math.min(100, state.supplies + 8);
        state.reputation = Math.min(100, state.reputation + 4);
        updateStatusUI();
        updateMapAndLandUI();
        saveAutoState();
        var msg = "ถือครอง" + getLandTenureLabel() + " เพิ่มเป็น " + state.landDeeds + " แปลง (+8 เสบียง, +4 ชื่อเสียง)";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-sell-land", "click", function () {
        var rEl = document.getElementById("land-rest-reply");
        if (state.landDeeds <= 0) {
          var empty = "ไม่มีแปลงที่ดินเหลือให้จำนองหรือคืนแล้วครับ";
          if (rEl) rEl.textContent = empty;
          announce(empty);
          return;
        }
        state.landDeeds -= 1;
        state.wealth = Math.min(100, state.wealth + 22);
        updateStatusUI();
        updateMapAndLandUI();
        saveAutoState();
        var msg = "จำนอง/คืนที่ดิน 1 แปลง ได้รับ +22 ทรัพย์สิน (คงเหลือ " + state.landDeeds + " แปลง)";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-emote-sound", "click", function () {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var sigFreq = 587 + (state.eraIndex * 45);
        AudioEngine.playSpatialTone(0, sigFreq, 0.35);
        if (window.GamesForAllAdapter && typeof window.GamesForAllAdapter.broadcastRoomEvent === "function") {
          window.GamesForAllAdapter.broadcastRoomEvent("default", { type: "emote_signal", era: eraObj.name, sender: state.name });
        }
        var msg = "ส่งเสียงสัญญาณประจำยุค (" + eraObj.name + ") ให้เพื่อนในห้องแล้ว";
        var rEl = document.getElementById("land-rest-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      // Live Chat & Slash Commands Engine
      var chatLogs = [];
      var chatIgnoreList = [];
      var chatCursor = -1;

      function getFilteredChatLogs() {
        var filterSel = document.getElementById("select-chat-filter");
        var fVal = filterSel ? filterSel.value : "all";
        return chatLogs.filter(function (item) {
          if (chatIgnoreList.indexOf(item.sender) !== -1) return false;
          if (fVal === "all") return true;
          return item.channel === fVal;
        });
      }

      function renderChatLogView() {
        var view = document.getElementById("chat-log-view");
        if (!view) return;
        var list = getFilteredChatLogs();
        if (list.length === 0) {
          view.textContent = "ยังไม่มีข้อความในช่องนี้ ลองพิมพ์ข้อความหรือใช้คำสั่ง /g /m /t /p ครับ";
          return;
        }
        var recent = list.slice(-8);
        view.innerHTML = recent.map(function (c) {
          return "<div>[" + escapeHtml(c.label) + "] <strong>" + escapeHtml(c.sender) + ":</strong> " + escapeHtml(c.text) + "</div>";
        }).join("");
        chatCursor = list.length - 1;
      }

      function pushChatMessage(channel, label, sender, text) {
        chatLogs.push({ channel: channel, label: label, sender: sender, text: text, time: Date.now() });
        if (chatLogs.length > 100) chatLogs.shift();
        renderChatLogView();
        announce("[" + label + "] " + sender + ": " + text);
      }

      window.__receiveThaiHistoryChat = function (payload) {
        if (!payload || !payload.text) return;
        AudioEngine.playSpatialTone(0.3, 660, 0.14);
        pushChatMessage(payload.channel || "global", payload.label || "ออนไลน์", payload.sender || "เพื่อนร่วมห้อง", payload.text);
      };

      function handleChatSubmit() {
        var inp = document.getElementById("input-chat-msg");
        if (!inp) return;
        var raw = (inp.value || "").trim();
        if (!raw) return;
        var nowTs = Date.now();
        if (window.__lastChatSendTs && (nowTs - window.__lastChatSendTs < 1000)) {
          announce("ส่งข้อความเร็วเกินไป กรุณารอ 1 วินาทีก่อนส่งข้อความถัดไปครับ");
          return;
        }
        if (window.__lastChatText === raw && window.__lastChatDupTs && (nowTs - window.__lastChatDupTs < 3000)) {
          announce("ตรวจพบข้อความซ้ำภายใน 3 วินาที ระบบป้องกันสแปมบล็อกการส่งซ้ำให้แล้วครับ");
          return;
        }
        window.__lastChatSendTs = nowTs;
        window.__lastChatText = raw;
        window.__lastChatDupTs = nowTs;
        inp.value = "";
        var sender = state.name || "ผู้เล่น";

        if (raw.indexOf("/ignorelist") === 0 || raw.indexOf("/blocklist") === 0) {
          pushChatMessage("system", "ระบบ", "ระบบ", "รายชื่อที่บล็อก: " + (chatIgnoreList.length ? chatIgnoreList.join(", ") : "ไม่มี"));
          return;
        }
        if (raw.indexOf("/ignore ") === 0 || raw.indexOf("/block ") === 0) {
          var targetIgn = raw.split(" ").slice(1).join(" ").trim();
          if (targetIgn && chatIgnoreList.indexOf(targetIgn) === -1) chatIgnoreList.push(targetIgn);
          pushChatMessage("system", "ระบบ", "ระบบ", "บล็อกข้อความจาก " + targetIgn + " แล้ว");
          return;
        }
        if (raw.indexOf("/unignore ") === 0 || raw.indexOf("/unblock ") === 0) {
          var targetUn = raw.split(" ").slice(1).join(" ").trim();
          chatIgnoreList = chatIgnoreList.filter(function (x) { return x !== targetUn; });
          pushChatMessage("system", "ระบบ", "ระบบ", "ยกเลิกการบล็อก " + targetUn + " แล้ว");
          return;
        }
        if (raw.indexOf("/clearpm") === 0 || raw.indexOf("/clearchat") === 0) {
          chatLogs = chatLogs.filter(function (c) { return c.channel !== "pm"; });
          renderChatLogView();
          announce("ล้างประวัติแชทส่วนตัวเรียบร้อยแล้ว");
          return;
        }

        var ch = "global";
        var lbl = "โลก";
        var body = raw;
        if (raw.indexOf("/g ") === 0) { ch = "global"; lbl = "โลก"; body = raw.slice(3).trim(); }
        else if (raw.indexOf("/m ") === 0) { ch = "map"; lbl = "แผนที่"; body = raw.slice(3).trim(); }
        else if (raw.indexOf("/t ") === 0) { ch = "team"; lbl = "ทีม"; body = raw.slice(3).trim(); }
        else if (raw.indexOf("/p ") === 0 || raw.indexOf("/w ") === 0 || raw.indexOf("/pm ") === 0 || raw.indexOf("/ซิบ ") === 0) {
          ch = "pm"; lbl = "ส่วนตัว"; body = raw.replace(/^\/(p|w|pm|ซิบ)\s+/, "");
        }

        var res = window.GamesForAllAdapter.sendChatMessage({ channel: ch, label: lbl, sender: sender, text: body });
        var modeSuffix = (res && res.connected) ? "" : " (แสดงผลในเครื่อง)";
        pushChatMessage(ch, lbl + modeSuffix, sender, body);
      }

      safeBind("btn-send-chat", "click", handleChatSubmit);
      safeBind("select-chat-filter", "change", renderChatLogView);
      safeBind("btn-clear-pm", "click", function () {
        chatLogs = [];
        renderChatLogView();
        announce("ล้างประวัติแชททั้งหมดเรียบร้อย");
      });
      safeBind("btn-chat-latest", "click", function () {
        var list = getFilteredChatLogs();
        if (!list.length) { announce("ไม่มีข้อความในตัวกรองนี้"); return; }
        chatCursor = list.length - 1;
        var item = list[chatCursor];
        announce("[" + item.label + "] " + item.sender + ": " + item.text);
      });
      safeBind("btn-chat-prev", "click", function () {
        var list = getFilteredChatLogs();
        if (!list.length) return;
        chatCursor = Math.max(0, chatCursor - 1);
        var item = list[chatCursor];
        announce("[" + item.label + "] " + item.sender + ": " + item.text);
      });
      safeBind("btn-chat-next", "click", function () {
        var list = getFilteredChatLogs();
        if (!list.length) return;
        chatCursor = Math.min(list.length - 1, chatCursor + 1);
        var item = list[chatCursor];
        announce("[" + item.label + "] " + item.sender + ": " + item.text);
      });

      // Play-Screen Keyboard Shortcuts (NVDA / JAWS Focus & Browse Compatible)
      document.addEventListener("keydown", function (ev) {
        if (!ev) return;
        var playEl = document.getElementById("screen-play");
        if (!playEl || playEl.classList.contains("hidden")) return;
        var activeTag = (document.activeElement && document.activeElement.tagName) ? document.activeElement.tagName.toUpperCase() : "";
        if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
          if (ev.key === "Enter" && document.activeElement && document.activeElement.id === "input-chat-msg") {
            ev.preventDefault();
            handleChatSubmit();
          }
          return;
        }
        if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
        if (isInteractiveOrEditableEl(ev.target) || isInteractiveOrEditableEl(document.activeElement)) return;
        if (window.__singleKeyShortcutsEnabled !== true) return;
        var k = ev.key;
        var kl = k.toLowerCase();
        if (kl === "h") { var bH = document.getElementById("btn-read-status"); if (bH) bH.click(); }
        else if (kl === "c") { scanMapRadar3D(); }
        else if (kl === "r") { var bR = document.getElementById("btn-sleep-rest"); if (bR) bR.click(); }
        else if (kl === "q") { var bQ = document.getElementById("btn-map-turn-l"); if (bQ) bQ.click(); }
        else if (kl === "e") { var bE = document.getElementById("btn-map-turn-r"); if (bE) bE.click(); }
        else if (kl === "w") { var bW = document.getElementById("btn-map-north"); if (bW) bW.click(); }
        else if (kl === "i") { var dMap = document.getElementById("cat-map-explore"); if (dMap) dMap.open = true; var bI = document.getElementById("btn-use-bag"); if (bI) bI.focus(); announce("เปิดหมวดสำรวจและโฟกัสที่ปุ่มสิ่งของในย่ามแล้ว"); }
        else if (k === ";") { var bEm = document.getElementById("btn-emote-sound"); if (bEm) bEm.click(); }
        else if (k === "/") { ev.preventDefault(); var dChat = document.getElementById("cat-social-chat"); if (dChat) dChat.open = true; var inpC = document.getElementById("input-chat-msg"); if (inpC) inpC.focus(); announce("เปิดหมวดแชทและโฟกัสช่องพิมพ์ข้อความแล้ว"); }
        else if (k === "?") { var bL = document.getElementById("btn-chat-latest"); if (bL) bL.click(); }
        else if (k === ",") { var bP = document.getElementById("btn-chat-prev"); if (bP) bP.click(); }
        else if (k === ".") { var bN = document.getElementById("btn-chat-next"); if (bN) bN.click(); }
        else if (k === "[" || k === "]") {
          var sel = document.getElementById("select-chat-filter");
          if (sel && sel.options.length > 0) {
            var idx = sel.selectedIndex || 0;
            idx = (k === "]") ? (idx + 1) % sel.options.length : (idx - 1 + sel.options.length) % sel.options.length;
            sel.selectedIndex = idx;
            sel.value = sel.options[idx].value;
            renderChatLogView();
            announce("เปลี่ยนตัวกรองแชทเป็น " + sel.options[idx].textContent);
          }
        } else if (state.mapKeyboardOn) {
          if (k === "ArrowUp") { ev.preventDefault(); moveMapStep(DIR_DX[state.mapDir], DIR_DY[state.mapDir], "เดินหน้า"); }
          else if (k === "ArrowDown") { ev.preventDefault(); moveMapStep(-DIR_DX[state.mapDir], -DIR_DY[state.mapDir], "ถอยหลัง"); }
          else if (k === "ArrowLeft") { ev.preventDefault(); var ld = (state.mapDir + 3) % 4; moveMapStep(DIR_DX[ld], DIR_DY[ld], "สไลด์ซ้าย"); }
          else if (k === "ArrowRight") { ev.preventDefault(); var rd = (state.mapDir + 1) % 4; moveMapStep(DIR_DX[rd], DIR_DY[rd], "สไลด์ขวา"); }
        }
      });

      // === Era Orders, Thai House/Chest/Jukebox, River Fishing, Treasury/Bank, Herbs & Festival (v9.0) ===
      function getTreasuryLabel() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
        var sid = subObj ? subObj.id : "";
        if (sid.indexOf("sukhothai") === 0 || sid.indexOf("ayutthaya") === 0 || sid.indexOf("thonburi") === 0 || (sid.indexOf("r1-r3") !== -1 || sid.indexOf("r1-3") !== -1)) {
          return "พระคลังมหาสมบัติ";
        }
        if ((sid.indexOf("r4-r5") !== -1 || sid.indexOf("r4-5") !== -1)) return "แบงก์สยามกัมมาจล (ธนาคารไทยยุคแรก)";
        return "ธนาคารและระบบการเงินเข้าถึงได้";
      }

      function getHouseLabel() {
        if (state.houseLevel >= 3) return "เรือนไทยปั้นหยา/บ้านอัจฉริยะระดับ 3";
        if (state.houseLevel === 2) return "เรือนไทยไม้สัก/ตึกแถวระดับ 2";
        return "เรือนเครื่องผูก/เรือนเริ่มต้นระดับ 1";
      }

      function getEraOrderInfo() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var eid = eraObj.id || "sukhothai";
        if (eid === "sukhothai") return "ส่งข้าวเปลือกและเครื่องสังคโลกไปยังตลาดปสาน";
        if (eid === "ayutthaya") return "ส่งพริกไทยและไม้ฝางไปยังท่าเรือหัวรอและพระคลังสินค้า";
        if (eid === "thonburi") return "ส่งข้าวสารและเกลือสมุทรเข้าโรงเสบียงกรุงธนบุรี";
        if (eid === "rattanakosin") return "ส่งสินค้าพื้นเมือง ผ้าไหม และตำราความรู้สู่ตลาดประจำยุค";
        return "ส่งสินค้าชุมชน ผลไม้อบแห้ง และสื่อเสียงเข้าถึงได้สู่เครือข่าย";
      }

      function updateHouseBankUI() {
        var el = document.getElementById("house-bank-status");
        if (el) {
          el.textContent = "เรือนพัก: " + getHouseLabel() + " | หีบสำรอง: " + state.chestReserve + " เสบียง | เงินฝากใน" + getTreasuryLabel() + ": " + state.bankBalance + " หน่วย";
        }
      }

      safeBind("btn-era-order", "click", function () {
        var rEl = document.getElementById("economy-house-reply");
        if (state.supplies < 6) {
          var noSup = "เสบียงไม่พอจัดส่งออเดอร์ประจำยุค (ต้องใช้ 6 เสบียง)";
          if (rEl) rEl.textContent = noSup;
          announce(noSup);
          return;
        }
        state.supplies = Math.max(0, state.supplies - 6);
        state.wealth = Math.min(100, state.wealth + 16);
        state.reputation = Math.min(100, state.reputation + 8);
        state.wisdom = Math.min(100, state.wisdom + 6);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playCue("choice");
        var ok = "ส่งออเดอร์สำเร็จ: " + getEraOrderInfo() + " (+16 ทรัพย์สิน, +8 ชื่อเสียง, +6 ปัญญา)";
        if (rEl) rEl.textContent = ok;
        announce(ok);
      });

      safeBind("btn-river-fishing", "click", function () {
        var fishPool = ["ปลาตะเพียน", "ปลาช่อน", "ปลากระโห้", "กุ้งแม่น้ำ", "ปลาทูแม่กลอง"];
        var caught = fishPool[Math.floor(Math.random() * fishPool.length)];
        state.supplies = Math.min(100, state.supplies + 10);
        state.wealth = Math.min(100, state.wealth + 5);
        var extra = "";
        if (Math.random() < 0.35) {
          var relic = "เหรียญพดด้วง/เครื่องถ้วยจมน้ำ";
          if (!Array.isArray(state.sessionArtifacts)) state.sessionArtifacts = [];
          if (state.sessionArtifacts.indexOf(relic) === -1) state.sessionArtifacts.push(relic);
          state.wisdom = Math.min(100, state.wisdom + 5);
          extra = " และงมพบของโบราณ: " + relic + " (+5 ปัญญา)!";
        }
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound("fish");
        var msg = "ออกเรือหาปลาได้ " + caught + " (+10 เสบียง, +5 ทรัพย์สิน)" + extra;
        var rEl = document.getElementById("economy-house-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-bank-deposit", "click", function () {
        var rEl = document.getElementById("economy-house-reply");
        if (state.wealth < 15) {
          var poor = "ทรัพย์สินไม่พอฝาก 15 หน่วยเข้า" + getTreasuryLabel();
          if (rEl) rEl.textContent = poor;
          announce(poor);
          return;
        }
        state.wealth = Math.max(0, state.wealth - 15);
        state.bankBalance += 15;
        updateStatusUI();
        updateHouseBankUI();
        saveAutoState();
        var msg = "ฝากทรัพย์สิน 15 หน่วยเข้า" + getTreasuryLabel() + " เรียบร้อย (ยอดฝากรวม " + state.bankBalance + ")";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-bank-withdraw", "click", function () {
        var rEl = document.getElementById("economy-house-reply");
        if (state.bankBalance < 15) {
          var empty = "ยอดเงินฝากใน" + getTreasuryLabel() + " มีไม่ถึง 15 หน่วย";
          if (rEl) rEl.textContent = empty;
          announce(empty);
          return;
        }
        state.bankBalance -= 15;
        state.wealth = Math.min(100, state.wealth + 15);
        updateStatusUI();
        updateHouseBankUI();
        saveAutoState();
        var msg = "ถอนทรัพย์สิน 15 หน่วยจาก" + getTreasuryLabel() + " เรียบร้อย";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-upgrade-house", "click", function () {
        var rEl = document.getElementById("economy-house-reply");
        if (state.houseLevel >= 3) {
          var maxed = "เรือนพักของคุณพัฒนาถึงระดับสูงสุด (" + getHouseLabel() + ") แล้วครับ";
          if (rEl) rEl.textContent = maxed;
          announce(maxed);
          return;
        }
        if (state.wealth < 25) {
          var poor = "ต้องใช้ 25 ทรัพย์สินในการขยับขยายเรือนพักครับ";
          if (rEl) rEl.textContent = poor;
          announce(poor);
          return;
        }
        state.wealth = Math.max(0, state.wealth - 25);
        state.houseLevel += 1;
        state.bond = Math.min(100, state.bond + 10);
        state.reputation = Math.min(100, state.reputation + 10);
        updateStatusUI();
        updateHouseBankUI();
        saveAutoState();
        AudioEngine.playCue("win");
        var msg = "ขยับขยายเรือนพักเป็น " + getHouseLabel() + " สำเร็จ (+10 ความสัมพันธ์, +10 ชื่อเสียง)";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-house-chest", "click", function () {
        var rEl = document.getElementById("economy-house-reply");
        if (state.chestReserve >= 10 && state.supplies < 30) {
          state.chestReserve -= 10;
          state.supplies = Math.min(100, state.supplies + 10);
          updateStatusUI();
          updateHouseBankUI();
          saveAutoState();
          var takeMsg = "เบิกเสบียงสำรอง 10 หน่วยจากหีบเรือนพักมาใช้งาน";
          if (rEl) rEl.textContent = takeMsg;
          announce(takeMsg);
          return;
        }
        if (state.supplies >= 10) {
          state.supplies -= 10;
          state.chestReserve += 10;
          updateStatusUI();
          updateHouseBankUI();
          saveAutoState();
          var putMsg = "เก็บเสบียงสำรอง 10 หน่วยลงหีบสมบัติประจำเรือน (ปลอดภัยในหีบ " + state.chestReserve + " หน่วย)";
          if (rEl) rEl.textContent = putMsg;
          announce(putMsg);
        } else {
          var noMsg = "เสบียงไม่พอเก็บเข้าหีบ (ต้องมีอย่างน้อย 10 เสบียง)";
          if (rEl) rEl.textContent = noMsg;
          announce(noMsg);
        }
      });

      safeBind("btn-jukebox-play", "click", function () {
        var notes = [523.25, 587.33, 659.25, 783.99, 880.0];
        notes.forEach(function (freq, idx) {
          setTimeout(function () { AudioEngine.playSpatialTone((idx - 2) * 0.25, freq, 0.22); }, idx * 170);
        });
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var msg = "เปิดเครื่องเล่นดนตรีไทยประจำเรือน บรรเลงทำนองห้าเสียงแห่งยุค" + eraObj.name;
        var rEl = document.getElementById("economy-house-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-thai-herb-heal", "click", function () {
        var rEl = document.getElementById("economy-house-reply");
        if (state.wealth < 10) {
          var poor = "ทรัพย์สินไม่พอค่ายาสมุนไพร (ต้องใช้ 10 ทรัพย์สิน)";
          if (rEl) rEl.textContent = poor;
          announce(poor);
          return;
        }
        state.wealth = Math.max(0, state.wealth - 10);
        state.health = Math.min(100, state.health + 18);
        state.wisdom = Math.min(100, state.wisdom + 4);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound("heal");
        var msg = "ใช้ตำรับยาสมุนไพรและแพทย์แผนไทยประจำยุค ฟื้นฟู +18 พลังชีวิต, +4 ปัญญา (-10 ทรัพย์สิน)";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-join-festival", "click", function () {
        var fests = ["งานบุญลอยกระทงและจุดประทีป", "ประเพณีสงกรานต์รดน้ำดำหัว", "งานทอดกฐินและแข่งเรือยาว", "งานรื่นเริงชุมชนและดนตรีไทย"];
        var chosen = fests[(state.stageIndex + state.eraIndex) % fests.length];
        state.bond = Math.min(100, state.bond + 10);
        state.reputation = Math.min(100, state.reputation + 8);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playCue("win");
        var msg = "เข้าร่วม" + chosen + " อย่างอบอุ่น (+10 ความสัมพันธ์, +8 ชื่อเสียง)";
        var rEl = document.getElementById("economy-house-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      // Auxiliary play panels are synced directly inside renderStage (v7.9 clean architecture).

      // === Live Public API Hub (v9.0) ===
      safeBind("btn-api-weather", "click", function () {
        var out = document.getElementById("live-api-result");
        if (out) out.textContent = "กำลังเชื่อมต่อ Open-Meteo API...";
        fetchWithTimeout("https://api.open-meteo.com/v1/forecast?latitude=13.7563&longitude=100.5018&current_weather=true", 8000)
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (d) {
            var cw = d && d.current_weather ? d.current_weather : null;
            if (!cw) throw new Error("No data");
            var msg = "สภาพอากาศไทยวันนี้ (Open-Meteo): อุณหภูมิ " + cw.temperature + " องศาเซลเซียส | ความเร็วลม " + cw.windspeed + " กม./ชม.";
            if (out) out.textContent = msg;
            announce(msg);
          })
          .catch(function () {
            var fb = "ไม่สามารถเชื่อมต่อ Open-Meteo API ได้ในขณะนี้ (สัญญาณอินเทอร์เน็ตขัดข้องชั่วคราว) เกมยังเล่นได้ปกติครับ";
            if (out) out.textContent = fb;
            announce(fb);
          });
      });

      safeBind("btn-api-country", "click", function () {
        var out = document.getElementById("live-api-result");
        if (out) out.textContent = "กำลังเชื่อมต่อ World Bank Open Data API...";
        fetchWithTimeout("https://api.worldbank.org/v2/country/THA?format=json", 8000)
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (data) {
            var c = (Array.isArray(data) && Array.isArray(data[1]) && data[1][0]) ? data[1][0] : null;
            if (!c) throw new Error("No data");
            var cap = c.capitalCity || "Bangkok";
            var reg = (c.region && c.region.value) ? c.region.value : "East Asia & Pacific";
            var inc = (c.incomeLevel && c.incomeLevel.value) ? c.incomeLevel.value : "Upper middle income";
            var msg = "ข้อมูลประเทศไทย (World Bank API): เมืองหลวง " + cap + " | ภูมิภาค " + reg + " | กลุ่มรายได้ " + inc + " | พื้นที่ประมาณ 513,120 ตร.กม.";
            if (out) out.textContent = msg;
            announce(msg);
          })
          .catch(function () {
            var fb = "ไม่สามารถเชื่อมต่อ World Bank API ได้ในขณะนี้ (ข้อมูลพื้นฐาน: เมืองหลวงกรุงเทพมหานคร พื้นที่ประมาณ 513,120 ตร.กม.)";
            if (out) out.textContent = fb;
            announce(fb);
          });
      });

      safeBind("btn-api-fx", "click", function () {
        var out = document.getElementById("live-api-result");
        if (out) out.textContent = "กำลังเชื่อมต่อ Frankfurter Exchange API...";
        fetchWithTimeout("https://api.frankfurter.dev/v1/latest?from=THB&to=USD,EUR,JPY", 8000)
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (d) {
            var rates = d && d.rates ? d.rates : null;
            if (!rates) throw new Error("No data");
            var msg = "อัตราแลกเปลี่ยนเงินบาท (Frankfurter API วันที่ " + (d.date || "ล่าสุด") + "): 1 บาท = " + rates.USD + " USD | " + rates.EUR + " EUR | " + rates.JPY + " JPY";
            if (out) out.textContent = msg;
            announce(msg);
          })
          .catch(function () {
            var fb = "ไม่สามารถเชื่อมต่อ Frankfurter API ได้ในขณะนี้ (สัญญาณอินเทอร์เน็ตขัดข้องชั่วคราว)";
            if (out) out.textContent = fb;
            announce(fb);
          });
      });

      safeBind("btn-api-leaderboard", "click", function () {
        var score = state.wisdom + state.reputation + state.wealth + state.bond;
        var res = window.GamesForAllAdapter.submitLeaderboardScore({
          name: state.name,
          era: (ERAS[state.eraIndex] || ERAS[0]).name,
          score: score,
          version: "9.0"
        });
        var out = document.getElementById("live-api-result");
        var msg = (res && res.connected)
          ? ("ส่งคะแนนรวม " + score + " ขึ้นบอร์ด Games for All สำเร็จ!")
          : ("เตรียมข้อมูลคะแนนรวม " + score + " พร้อมส่งขึ้นบอร์ดแล้ว (รอเชื่อมต่อเซิร์ฟเวอร์สมาคมฯ)");
        if (out) out.textContent = msg;
        announce(msg);
      });

      // === Portable Save Code, Save-and-Home & Exit Auto-Save (v9.0) ===
      function isStorageWorking() {
        try {
          if (typeof localStorage === "undefined") return false;
          var t = "__th_test__";
          localStorage.setItem(t, "1");
          localStorage.removeItem(t);
          return true;
        } catch (e) { return false; }
      }

      if (!isStorageWorking()) {
        var stNote = document.getElementById("storage-status-note");
        if (stNote) {
          stNote.textContent = "คำเตือน: เบราว์เซอร์หรือโหมดนี้ไม่อนุญาตให้บันทึกข้อมูลถาวร (เช่น เปิดในแอปแชทหรือโหมดไม่ระบุตัวตน) กรุณาเปิดใน Safari/Chrome ปกติ หรือใช้รหัสเซฟพกพาด้านล่างก่อนปิดหน้านี้ครับ";
        }
      }

      function encodePortableSave(obj) {
        var jsonStr = JSON.stringify(obj);
        var bytes = encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, function (_, p1) {
          return String.fromCharCode(parseInt(p1, 16));
        });
        return "THSAVE1|" + btoa(bytes);
      }

      function decodePortableSave(codeStr) {
        var raw = (codeStr || "").trim();
        if (raw.indexOf("THSAVE1|") !== 0) return null;
        var b64 = raw.slice(8);
        var bin = atob(b64);
        var pct = Array.prototype.map.call(bin, function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        }).join("");
        return safeJsonParse(decodeURIComponent(pct), null);
      }

      function verifiedSaveAndReturnHome() {
        var savedOk = saveAutoState();
        if (savedOk) {
          AudioEngine.stopAll();
          checkAutoSaveBanner();
          showScreen("screen-start", "post-login-heading");
          announce("บันทึกเกมเรียบร้อยแล้ว กลับสู่หน้าเมนูหลัก", "assertive");
          return Promise.resolve({ returned: true, saved: true });
        }
        var confirmFn = typeof window.thAccessibleConfirm === "function" ? window.thAccessibleConfirm : null;
        if (confirmFn) {
          return confirmFn({
            title: "ไม่สามารถบันทึกเกมลงเครื่องได้",
            description: "เบราว์เซอร์นี้อาจมีพื้นที่เต็มหรือปิดการบันทึกข้อมูล ต้องการกลับหน้าเมนูหลักโดยไม่บันทึกหรือไม่",
            okText: "ยืนยันออกโดยไม่บันทึก",
            cancelText: "อยู่ต่อ"
          }).then(function (ok) {
            if (!ok) {
              announce("ยกเลิกการออก ยังอยู่ในหน้าเล่นเกม", "assertive");
              return { returned: false, saved: false };
            }
            AudioEngine.stopAll();
            checkAutoSaveBanner();
            showScreen("screen-start", "post-login-heading");
            announce("กลับสู่หน้าเมนูหลักโดยไม่ได้บันทึกเกม", "assertive");
            return { returned: true, saved: false };
          });
        }
        announce("ไม่สามารถบันทึกเกมลงเครื่องได้ กรุณาคัดลอกรหัสเซฟพกพาก่อนออก", "assertive");
        return Promise.resolve({ returned: false, saved: false });
      }

      safeBind("btn-save-home", "click", function () {
        verifiedSaveAndReturnHome();
      });

      safeBind("btn-export-save", "click", function () {
        try {
          var playEl = document.getElementById("screen-play");
          if (playEl && !playEl.classList.contains("hidden")) saveAutoState();
          var autoRaw = safeStorageGet(AUTOSAVE_KEY, "");
          var bundle = {
            v: "7.11",
            autosave: safeJsonParse(autoRaw, null),
            legacy: Array.isArray(state.legacy) ? state.legacy : [],
            codex: Array.isArray(state.codex) ? state.codex : []
          };
          var code = encodePortableSave(bundle);
          var inp = document.getElementById("input-portable-save");
          if (inp) inp.value = code;
          var reply = document.getElementById("portable-save-reply");
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).catch(function () {});
          }
          window.GamesForAllAdapter.saveCloudSave(bundle);
          var msg = "สร้างและคัดลอกรหัสเซฟพกพาเรียบร้อยแล้ว! เก็บข้อความในช่องไว้ใช้วางเวลาเปลี่ยนเครื่องหรือเปิดใหม่ครับ";
          if (reply) reply.textContent = msg;
          announce(msg);
        } catch (e) {
          var errMsg = "ไม่สามารถสร้างรหัสเซฟพกพาได้ในขณะนี้ครับ";
          var reply2 = document.getElementById("portable-save-reply");
          if (reply2) reply2.textContent = errMsg;
          announce(errMsg);
        }
      });

      safeBind("btn-import-save", "click", function () {
        var inp = document.getElementById("input-portable-save");
        var reply = document.getElementById("portable-save-reply");
        try {
          var code = inp ? inp.value : "";
          var bundle = decodePortableSave(code);
          if (!bundle || typeof bundle !== "object") {
            var bad = "รหัสเซฟพกพาไม่ถูกต้อง กรุณาวางรหัสที่ขึ้นต้นด้วย THSAVE1| ให้ครบถ้วนครับ";
            if (reply) reply.textContent = bad;
            announce(bad);
            return;
          }
          if (Array.isArray(bundle.legacy)) {
            state.legacy = bundle.legacy;
            safeStorageSet(LEGACY_KEY, JSON.stringify(state.legacy));
          }
          if (Array.isArray(bundle.codex)) {
            state.codex = bundle.codex;
            safeStorageSet(CODEX_KEY, JSON.stringify(state.codex));
          }
          if (bundle.autosave && typeof bundle.autosave === "object") {
            safeStorageSet(AUTOSAVE_KEY, JSON.stringify(bundle.autosave));
          }
          checkAutoSaveBanner();
          var ok = "นำเข้ารหัสเซฟพกพาสำเร็จแล้ว! กดปุ่ม เล่นต่อจากจุดที่บันทึกไว้ล่าสุด ด้านบนได้เลยครับ";
          if (reply) reply.textContent = ok;
          announce(ok);
        } catch (e) {
          var fail = "ไม่สามารถอ่านรหัสเซฟพกพาได้ กรุณาตรวจสอบว่าก๊อปปี้มาครบทั้งข้อความครับ";
          if (reply) reply.textContent = fail;
          announce(fail);
        }
      });

      function autoSaveIfPlaying() {
        try {
          if (isStartingNewGame) return false;
          var playEl = document.getElementById("screen-play");
          if (playEl && !playEl.classList.contains("hidden") && state.name) {
            return saveAutoState();
          }
        } catch (e) {}
        return false;
      }
      window.addEventListener("pagehide", autoSaveIfPlaying);
      window.addEventListener("beforeunload", autoSaveIfPlaying);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") {
          autoSaveIfPlaying();
          if (typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true);
          try { AudioEngine.stopAll(); } catch (e) {}
        } else if (document.visibilityState === "visible") {
          try { AudioEngine.ensureContext(); } catch (e) {}
          if (typeof window.__syncTeacherTimerAfterWake === "function") window.__syncTeacherTimerAfterWake();
          try {
            var playScreen = document.getElementById("screen-play");
            var bgmBtn = document.getElementById("btn-toggle-bgm");
            if (playScreen && !playScreen.classList.contains("hidden") && bgmBtn && bgmBtn.getAttribute("aria-pressed") === "true") {
              var ctxObj = (typeof getCurrentContextObj === "function") ? getCurrentContextObj() : null;
              if (ctxObj) AudioEngine.startAmbientLoop(ctxObj.audioProfile || "nature", ctxObj.id || "sukhothai");
            }
          } catch (e) {}
        }
      });

      // === Thai BGM & Ambient Toggle + Activity Sound Hooks (v9.0) ===
      function syncBgmButtonLabel(isMuted) {
        var b = document.getElementById("btn-toggle-bgm");
        if (b) {
          b.setAttribute("aria-pressed", isMuted ? "false" : "true");
          b.textContent = "เพลงไทยคลอและเสียงบรรยากาศ: " + (isMuted ? "ปิดอยู่ (M)" : "เปิด (M)");
        }
      }

      var elAudioVol = document.getElementById("select-audio-vol");
      if (elAudioVol) {
        elAudioVol.value = AudioEngine.getVolumePreset();
        elAudioVol.addEventListener("change", function () {
          var info = AudioEngine.setVolumePreset(elAudioVol.value);
          AudioEngine.playCue("choice");
          announce("ปรับระดับเสียงเกมเป็น" + info.label + "แล้วครับ");
        });
      }

      safeBind("btn-toggle-bgm", "click", function () {
        var nowMuted = AudioEngine.toggleMuteKeyboard();
        syncBgmButtonLabel(nowMuted);
        if (!nowMuted) {
          var ctxObj = getCurrentContextObj();
          var st = state.stages[state.stageIndex];
          AudioEngine.startAmbientLoop(st ? st.soundProfile : "rural", ctxObj ? ctxObj.id : "");
        }
        announce(nowMuted ? "ปิดเพลงไทยคลอและเสียงบรรยากาศชั่วคราวแล้ว" : "เปิดเพลงไทยคลอและเสียงบรรยากาศแล้ว");
      });

      safeBind("btn-farm-crop", "click", function () { AudioEngine.playActivitySound("farm"); });
      safeBind("btn-cultural-craft", "click", function () { AudioEngine.playActivitySound("craft"); });




      // === Thai Tech/Innovation/Industry Registry + Orchard, Fish Pond & Era Tech Interactive Actions (v9.0) ===
      safeBind("btn-view-tech", "click", function () {
        screenBeforeSub = document.getElementById("screen-play").classList.contains("hidden") ? "screen-start" : "screen-play";
        showScreen("screen-tech", "tech-heading");
        announce("เปิดคลังวิวัฒนาการเทคโนโลยี นวัตกรรม และอุตสาหกรรมไทย ตั้งแต่สุโขทัยถึงยุคปัจจุบัน");
      });
      safeBind("btn-close-tech", "click", function () {
        showScreen(screenBeforeSub || "screen-start");
      });

      function getEraTechDetail() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
        var sid = subObj ? subObj.id : "sukhothai";
        if (sid.indexOf("sukhothai") === 0) {
          return {
            orchard: "ทำสวนหมาก สวนมะพร้าว และตาลโตนดริมตระพัง แปรรูปน้ำตาลหม้อเก็บไว้กินและแลกเบี้ย",
            pond: "ขุดตระพังและบ่อเลี้ยงปลาหมอ ปลาดุก ควบคู่แปลงผักสวนครัว",
            tech: "ศึกษานวัตกรรมชลประทานทำนบพระร่วง (สรีดภงส์) และเตาทุเรียงเผาเครื่องสังคโลกส่งออก",
            sfx: "craft"
          };
        }
        if (sid.indexOf("ayutthaya") === 0) {
          return {
            orchard: "ทำสวนผลไม้ริมคลอง (ทุเรียน มังคุด ส้มโอ และพริกไทย) ส่งเรือพ่อค้าหัวรอ",
            pond: "ขุดร่องสวนเลี้ยงปลาตะเพียนและปลาช่อนตามแนวคลองน้ำหลาก",
            tech: (sid === "ayutthaya-mid-narai")
              ? "เยี่ยมชมหอดูดาวเมืองละโว้และศึกษาเทคโนโลยีกล้องโทรทรรศน์สมัยสมเด็จพระนารายณ์"
              : "ศึกษาวิศวกรรมคลองลัดแม่น้ำเจ้าพระยา อู่ต่อเรือสำเภา และโรงหล่อโลหะช่างสิบหมู่",
            sfx: "craft"
          };
        }
        if (sid.indexOf("thonburi") === 0 || sid.indexOf("r1-r3") !== -1) {
          return {
            orchard: "ทำสวนทุเรียนนนท์ สวนลิ้นจี่บางช้าง และสวนมะพร้าวฝั่งธนบุรี แปรรูปผลไม้กวนและน้ำตาลปึก",
            pond: "ทำร่องสวนเลี้ยงปลาน้ำจืดและเลี้ยงเป็ดไก่แบบพึ่งพาตนเอง",
            tech: "เยี่ยมชมโรงพิมพ์แท่นพิมพ์แรกของไทยและคลินิกปลูกฝีป้องกันไข้ทรพิษของหมอบรัดเลย์ (พ.ศ. 2378–2387)",
            sfx: "craft"
          };
        }
        if (sid.indexOf("r4-r5") !== -1) {
          return {
            orchard: "ทำสวนผลไม้ส่งตลาดท่าเตียนและสถานีรถไฟ แปรรูปผลไม้แช่อิ่มและผลไม้แห้ง",
            pond: "จัดการคูน้ำและบ่อเลี้ยงปลาคู่กับพื้นที่ถือครองโฉนดตราแดง",
            tech: "สำรวจโรงสีไฟ โรงเลื่อยจักร เรือกลไฟ โทรเลข และทางรถไฟหลวงสายแรกในสมัย ร.4–ร.5",
            sfx: "heal"
          };
        }
        if (sid.indexOf("present") === 0) {
          return {
            orchard: "ทำสวนผลไม้และแปรรูปเป็นผลไม้อบแห้งมาตรฐานชุมชน ขายออนไลน์ผ่านระบบพร้อมเพย์",
            pond: "เลี้ยงปลานิลและกุ้งในบ่อเกษตรอัจฉริยะ (Smart Farming) ใช้เซนเซอร์วัดคุณภาพน้ำ",
            tech: "พัฒนานวัตกรรมยุคปัจจุบัน ด้วยเทคโนโลยีช่วยการเข้าถึง (VoiceOver / TalkBack / NVDA), 1414Plus และผู้ช่วย AI",
            sfx: "heal"
          };
        }
        return {
          orchard: "ทำสวนส้ม สวนลำไย และสวนยางพาราตามแผนพัฒนาเกษตรกรรมสมัยใหม่",
          pond: "ขุดสระเลี้ยงปลาและทำเกษตรทฤษฎีใหม่ 30:30:30:10 อย่างยั่งยืน",
          tech: "ศึกษาอักษรเบรลล์ไทย (พ.ศ. 2482), เขื่อนภูมิพล, และอุตสาหกรรมส่งออกในนิคมอุตสาหกรรม",
          sfx: "craft"
        };
      }

      safeBind("btn-orchard-garden", "click", function () {
        var info = getEraTechDetail();
        state.supplies = Math.min(100, state.supplies + 8);
        state.wealth = Math.min(100, state.wealth + 12);
        state.wisdom = Math.min(100, state.wisdom + 4);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound("farm");
        var msg = info.orchard + " (+8 เสบียง, +12 ทรัพย์สิน, +4 ปัญญา)";
        var rEl = document.getElementById("farm-animal-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-fish-pond", "click", function () {
        var info = getEraTechDetail();
        state.supplies = Math.min(100, state.supplies + 12);
        state.wealth = Math.min(100, state.wealth + 8);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound("fish");
        var msg = info.pond + " (+12 เสบียง, +8 ทรัพย์สิน)";
        var rEl = document.getElementById("farm-animal-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-era-tech", "click", function () {
        var info = getEraTechDetail();
        state.wisdom = Math.min(100, state.wisdom + 12);
        state.reputation = Math.min(100, state.reputation + 8);
        state.wealth = Math.min(100, state.wealth + 6);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound(info.sfx);
        var msg = info.tech + " (+12 ปัญญา, +8 ชื่อเสียง, +6 ทรัพย์สิน)";
        var rEl = document.getElementById("farm-animal-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      // === Quick Play, Buddhism/Tripitaka & Family/Marriage/Children System (v9.0) ===
      function safeStartNewGame(customStarter) {
        var info = inspectAutoSaveState();
        var starter = typeof customStarter === "function" ? customStarter : function () {
          elMode.value = "historical";
          updateModeAndSubEraUI();
          if (typeof window.__setFocusMode === "function") window.__setFocusMode(true, true);
          startLife(false);
        };

        function executeWithRollback() {
          var prevRaw = info.raw || "";
          isStartingNewGame = true;
          try {
            starter();
            if (!state || !state.name || typeof state.stageIndex !== "number" || !isFinite(state.stageIndex)) {
              throw new Error("invalid_new_game_state");
            }
            isStartingNewGame = false;
            var wroteOk = saveAutoState();
            checkAutoSaveBanner();
            if (!wroteOk) {
              announce("เริ่มการเดินทางใหม่แล้ว แต่เบราว์เซอร์นี้ไม่สามารถบันทึกข้อมูลลงเครื่องได้", "assertive");
            }
            return { started: true, saved: wroteOk, restored: false };
          } catch (err) {
            isStartingNewGame = false;
            var restoredOk = false;
            if (prevRaw) {
              restoredOk = safeStorageSet(AUTOSAVE_KEY, prevRaw);
            }
            checkAutoSaveBanner();
            announce("ไม่สามารถเริ่มการเดินทางใหม่ได้ ระบบรักษาข้อมูลบันทึกเดิมไว้ให้แล้ว", "assertive");
            return { started: false, saved: false, restored: restoredOk, error: String(err && err.message || err) };
          }
        }

        if (info.status === "none") {
          return Promise.resolve(executeWithRollback());
        }

        var confirmFn = typeof window.thAccessibleConfirm === "function" ? window.thAccessibleConfirm : null;
        var dialogOpts = info.status === "corrupt"
          ? {
              title: "พบข้อมูลบันทึกเดิมที่ไม่สมบูรณ์",
              description: "ข้อมูลบันทึกเดิมไม่สมบูรณ์และอาจกู้คืนไม่ได้ หากเริ่มการเดินทางใหม่จะเขียนทับข้อมูลเดิม ต้องการเริ่มใหม่หรือไม่",
              okText: "ยืนยันเริ่มใหม่",
              cancelText: "ยกเลิก"
            }
          : {
              title: "ยืนยันการเริ่มการเดินทางใหม่",
              description: "คุณมีเกมที่เล่นค้างไว้อยู่ (" + info.summary + ") หากเริ่มใหม่จะเขียนทับบันทึกเดิม ต้องการเริ่มการเดินทางใหม่หรือไม่",
              okText: "ยืนยันเริ่มใหม่",
              cancelText: "ยกเลิก"
            };

        if (!confirmFn) {
          announce("ไม่พบหน้าต่างยืนยัน ยกเลิกการเริ่มเกมใหม่เพื่อรักษาบันทึกเดิม", "assertive");
          return Promise.resolve({ started: false, cancelled: true, restored: false });
        }

        return confirmFn(dialogOpts).then(function (confirmed) {
          if (!confirmed) {
            announce("ยกเลิกการเริ่มการเดินทางใหม่ ข้อมูลบันทึกเดิมยังคงอยู่ครบถ้วน", "assertive");
            return { started: false, cancelled: true, restored: false };
          }
          return executeWithRollback();
        });
      }

      safeBind("btn-quick-play", "click", function () {
        safeStartNewGame();
      });

      window.ThaiHistoryRouter = {
        version: "19.1.0",
        inspectAutoSaveState: inspectAutoSaveState,
        checkAutoSaveBanner: checkAutoSaveBanner,
        safeStartNewGame: safeStartNewGame,
        verifiedSaveAndReturnHome: verifiedSaveAndReturnHome,
        showScreen: showScreen,
        isStartingNewGame: function () { return !!isStartingNewGame; },
        confirmDialog: function (opts) {
          return typeof window.thAccessibleConfirm === "function"
            ? window.thAccessibleConfirm(opts)
            : Promise.resolve(false);
        }
      };

      safeBind("btn-view-buddhism", "click", function () {
        screenBeforeSub = document.getElementById("screen-play").classList.contains("hidden") ? "screen-start" : "screen-play";
        showScreen("screen-buddhism", "buddhism-heading");
        announce("เปิดคลังวิวัฒนาการพระพุทธศาสนา พระไตรปิฎก และการบวชในสังคมไทย");
      });
      safeBind("btn-close-buddhism", "click", function () {
        showScreen(screenBeforeSub || "screen-start");
      });

      function getEraDhammaAndFamilyInfo() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
        var sid = subObj ? subObj.id : "sukhothai";
        if (sid.indexOf("sukhothai") === 0) {
          return {
            dhamma: "ร่วมฟังธรรมและศึกษาพระไตรปิฎกฝ่ายลังกาวงศ์-ไตรภูมิพระร่วง หรือบวชเรียนตามแบบอย่างพระมหาธรรมราชาที่ 1 (ลิไทย)",
            marriage: "สร้างเรือนหอและครองชีวิตคู่แบบครอบครัวขยายสมัยสุโขทัย ช่วยกันทำนาและดูแลพ่อแม่",
            child: "ให้กำเนิดบุตรสืบตระกูลในสมัยสุโขทัย: สังคมเน้นการมีลูกหลานช่วยทำกิน ดูแลหลังคลอดด้วยการอยู่ไฟและหมอตำแยพื้นบ้าน"
          };
        }
        if (sid.indexOf("ayutthaya") === 0) {
          return {
            dhamma: "บวชเณร/บวชพระเข้าพรรษา ศึกษาพระธรรมวินัยและบาลีในพระอารามหลวงสมัยกรุงศรีอยุธยา (ยุคสยามวงศ์)",
            marriage: "จัดพิธีสู่ขอ แห่ขันหมาก และส่งตัวเข้าหอตามจารีตประเพณีและกฎหมายลักษณะผัวเมียสมัยอยุธยา",
            child: "ให้กำเนิดบุตรสืบตระกูลสมัยอยุธยา: ชีวิตคู่และเพศสัมพันธ์อยู่ภายใต้จารีตครอบครัวและการสืบแรงงานทำนา หลังคลอดนิยมอยู่ไฟและรับขวัญเดือนลูก"
          };
        }
        if (sid.indexOf("thonburi") === 0 || sid.indexOf("r1-r3") !== -1) {
          return {
            dhamma: "ร่วมบุญสืบพระศาสนาและศึกษาพระไตรปิฎกฉบับสังคายนาครั้งที่ 9 (พ.ศ. 2331 วัดมหาธาตุฯ) ที่จารลงใบลาน",
            marriage: "จัดพิธีแต่งงานรดน้ำสังข์และผูกข้อมือตามธรรมเนียมต้นกรุงรัตนโกสินทร์",
            child: "ให้กำเนิดบุตรสืบตระกูลสมัยต้นรัตนโกสินทร์: ดูแลสุขภาพแม่และเด็กด้วยตำรายาต้มแผนไทย หมอตำแย และการอบสมุนไพรอยู่ไฟ"
          };
        }
        if (sid.indexOf("r4-r5") !== -1) {
          return {
            dhamma: "ศึกษาพระไตรปิฎกฉบับพิมพ์อักษรไทย ร.ศ. 112 (พ.ศ. 2436) ครั้งแรกของโลก และหลักสูตรนักธรรม",
            marriage: "สร้างครอบครัวในยุคเปลี่ยนผ่าน ร.4–ร.5 ที่เริ่มเน้นคู่ครองเสมอภาคและจดบันทึกครอบครัว",
            child: "ให้กำเนิดบุตรสืบตระกูลสมัย ร.4–ร.5: เริ่มมีการผดุงครรภ์สมัยใหม่และโรงพยาบาลศิริราช (พ.ศ. 2431) ช่วยลดความเสี่ยงในการคลอดบุตร"
          };
        }
        if (sid.indexOf("present") === 0) {
          return {
            dhamma: "ศึกษาพระไตรปิฎกอักษรเบรลล์และหนังสือเสียงธรรมะดิจิทัลผ่าน VoiceOver / NVDA และ 1414Plus หรือร่วมบวชเนกขัมมะ",
            marriage: "จดทะเบียนสมรสอย่างเท่าเทียมตามกฎหมายยุคปัจจุบัน วางแผนชีวิตคู่ด้วยความเคารพและความยินยอมร่วมกัน",
            child: "วางแผนมีบุตรสืบตระกูลยุคปัจจุบัน: เข้าถึงสิทธิอนามัยเจริญพันธุ์ การคุมกำเนิดปลอดภัย การฝากครรภ์ในโรงพยาบาล และการเลี้ยงดูบุตรอย่างมีคุณภาพ"
          };
        }
        return {
          dhamma: "ศึกษาพระไตรปิฎกฉบับแปลภาษาไทย (25 พุทธศตวรรษ) หรือบวชเณรภาคฤดูร้อน/บวชชีเพื่อฝึกสติ",
          marriage: "จดทะเบียนสมรสตามกฎหมายผัวเดียวเมียเดียว (พ.ศ. 2478) สร้างครอบครัวอบอุ่นและวางแผนอนาคตร่วมกัน",
          child: "ให้กำเนิดบุตรสืบตระกูลยุคพัฒนาประเทศ: เรียนรู้การวางแผนครอบครัว สุขศึกษาเจริญพันธุ์ และการคลอดบุตรกับแพทย์และพยาบาลในโรงพยาบาล"
        };
      }

      function updateFamilyStatusUI() {
        var el = document.getElementById("family-status-text");
        if (el) {
          el.textContent = "สถานะครอบครัว: " + (state.married ? "สมรส/มีคู่ชีวิตแล้ว" : "โสด") + " | บุตรสืบตระกูล: " + (state.childrenCount || 0) + " คน";
        }
      }

      safeBind("btn-era-dhamma", "click", function () {
        var info = getEraDhammaAndFamilyInfo();
        state.wisdom = Math.min(100, state.wisdom + 12);
        state.reputation = Math.min(100, state.reputation + 8);
        state.bond = Math.min(100, state.bond + 6);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound("fest");
        var msg = info.dhamma + " (+12 ปัญญา, +8 ชื่อเสียง, +6 ความสัมพันธ์)";
        var rEl = document.getElementById("dhamma-family-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-family-marriage", "click", function () {
        var info = getEraDhammaAndFamilyInfo();
        var rEl = document.getElementById("dhamma-family-reply");
        if (state.married) {
          var already = "คุณมีคู่ชีวิตและสร้างครอบครัวเรียบร้อยแล้ว สามารถกดวางแผนมีบุตรสืบตระกูลได้เลยครับ";
          if (rEl) rEl.textContent = already;
          announce(already);
          return;
        }
        state.married = true;
        state.bond = Math.min(100, state.bond + 12);
        state.reputation = Math.min(100, state.reputation + 6);
        updateStatusUI();
        updateFamilyStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound("fest");
        var msg = info.marriage + " (+12 ความสัมพันธ์, +6 ชื่อเสียง)";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });

      safeBind("btn-have-child", "click", function () {
        var info = getEraDhammaAndFamilyInfo();
        var rEl = document.getElementById("dhamma-family-reply");
        if (!state.married) {
          var needMarry = "แนะนำให้กดปุ่ม 'แต่งงานและสร้างชีวิตคู่' ก่อน เพื่อสร้างครอบครัวและเตรียมความพร้อมในการมีบุตรสืบตระกูลครับ";
          if (rEl) rEl.textContent = needMarry;
          announce(needMarry);
          return;
        }
        state.childrenCount = (state.childrenCount || 0) + 1;
        state.bond = Math.min(100, state.bond + 10);
        state.wisdom = Math.min(100, state.wisdom + 6);
        updateStatusUI();
        updateFamilyStatusUI();
        saveAutoState();
        AudioEngine.playCue("win");
        var msg = info.child + " (ปัจจุบันมีบุตรสืบตระกูล " + state.childrenCount + " คน, +10 ความสัมพันธ์, +6 ปัญญา)";
        if (rEl) rEl.textContent = msg;
        announce(msg);
      });



      // === WCAG 2.1 / 2.2 SC 2.1.4 (Single-Key Toggle) & SC 2.4.2 (Dynamic Title) (v9.0) ===
      var SHORTCUTS_KEY = "th_single_key_enabled_v70";
      window.__singleKeyShortcutsEnabled = safeStorageGet(SHORTCUTS_KEY, "0") === "1";

      function syncShortcutButtonUI() {
        var b = document.getElementById("btn-toggle-shortcuts");
        if (b) {
          var on = window.__singleKeyShortcutsEnabled !== false;
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.textContent = "คีย์ลัดปุ่มเดียวบนคีย์บอร์ด: " + (on ? "เปิดอยู่" : "ปิดอยู่ (ค่าเริ่มต้นปลอดภัยสำหรับโปรแกรมอ่านหน้าจอ)");
        }
      }
      syncShortcutButtonUI();

      safeBind("btn-toggle-shortcuts", "click", function () {
        window.__singleKeyShortcutsEnabled = !window.__singleKeyShortcutsEnabled;
        safeStorageSet(SHORTCUTS_KEY, window.__singleKeyShortcutsEnabled ? "1" : "0");
        syncShortcutButtonUI();
        announce(window.__singleKeyShortcutsEnabled ? "เปิดใช้งานคีย์ลัดปุ่มเดียวบนคีย์บอร์ดแล้ว" : "ปิดคีย์ลัดปุ่มเดียวบนคีย์บอร์ดแล้ว (เหมาะสำหรับผู้สั่งงานด้วยเสียง)");
      });



      // === Group Six Seven 'World Explorer' Integration: Blind-First GPS World Explorer & Learning History (v9.0) ===
      var LEARNING_HISTORY_KEY = "th_learning_history_v79";

      var WORLD_GPS_COUNTRIES = window.TH_WORLD.WORLD_GPS_COUNTRIES;

      function getLearningHistory() {
        var arr = safeJsonParse(safeStorageGet(LEARNING_HISTORY_KEY, "[]"), []);
        return Array.isArray(arr) ? arr : [];
      }

      function recordLearningHistory(activity, detail) {
        var list = getLearningHistory();
        var now = new Date();
        var stamp = now.toLocaleString ? now.toLocaleString("th-TH") : now.toISOString();
        list.unshift({ time: stamp, activity: activity, detail: detail });
        if (list.length > 30) list = list.slice(0, 30);
        safeStorageSet(LEARNING_HISTORY_KEY, JSON.stringify(list));
      }

      function renderLearningHistoryUI() {
        var sumEl = document.getElementById("learning-history-summary");
        var ul = document.getElementById("learning-history-list");
        var list = getLearningHistory();
        if (sumEl) {
          sumEl.textContent = list.length === 0
            ? "ยังไม่มีประวัติการสำรวจหรือคะแนนกิจกรรมในเครื่องนี้ ลองปักหมุด GPS หรือเล่นมินิเกมจับคู่ดูนะครับ"
            : "บันทึกประวัติการเรียนรู้แล้วทั้งหมด " + list.length + " รายการ (เก็บเฉพาะในเครื่องของคุณตามหลัก PDPA):";
        }
        if (ul) {
          ul.innerHTML = "";
          list.slice(0, 10).forEach(function (item) {
            var li = document.createElement("li");
            li.textContent = "[" + item.time + "] " + item.activity + ": " + item.detail;
            ul.appendChild(li);
          });
        }
      }

      function populateGpsCountrySelector() {
        var sel = document.getElementById("select-gps-country");
        if (!sel) return;
        if (sel.options && sel.options.length === WORLD_GPS_COUNTRIES.length) return;
        sel.innerHTML = "";
        WORLD_GPS_COUNTRIES.forEach(function (c, idx) {
          var opt = document.createElement("option");
          opt.value = String(idx);
          opt.textContent = c.name + " | ภูมิภาค: " + c.region;
          sel.appendChild(opt);
        });
      }
      populateGpsCountrySelector();

      function showGpsCountry(countryObj) {
        if (!countryObj) return;
        var panel = document.getElementById("gps-country-panel");
        var titleEl = document.getElementById("gps-country-title");
        var coordsEl = document.getElementById("gps-country-coords");
        var relEl = document.getElementById("gps-country-religion");
        var culEl = document.getElementById("gps-country-culture");
        var linkEl = document.getElementById("gps-country-thai-link");
        var sceneEl = document.getElementById("gps-country-audio-scene");
        var ytEl = document.getElementById("gps-video-link");

        if (titleEl) titleEl.textContent = "พิกัด GPS ปลายทาง: " + countryObj.name + " (" + countryObj.region + ")";
        if (coordsEl) coordsEl.textContent = "พิกัดภูมิศาสตร์: " + countryObj.coords;
        if (relEl) relEl.textContent = "ศาสนาและความเชื่อ: " + countryObj.religion;
        if (culEl) culEl.textContent = "สังคมและวัฒนธรรมเด่น: " + countryObj.culture;
        if (linkEl) linkEl.textContent = "ความเชื่อมโยงทางประวัติศาสตร์กับไทย: " + countryObj.thaiLink;
        if (sceneEl) sceneEl.textContent = countryObj.audioScene;
        if (ytEl) {
          ytEl.href = "https://www.youtube.com/results?search_query=" + encodeURIComponent(countryObj.ytQuery);
          ytEl.textContent = "ค้นหาวิดีโอสารคดีเกี่ยวกับ " + countryObj.name + " บน YouTube (เปิดหน้าต่างใหม่เมื่อกด)";
        }
        if (panel) {
          panel.classList.remove("hidden");
          if (typeof panel.focus === "function") panel.focus();
        }
        recordLearningHistory("สำรวจโลก GPS", countryObj.name + " (" + countryObj.region + ")");
        renderLearningHistoryUI();
        AudioEngine.playCue("warp");
        announce("ปักหมุด GPS ถึง " + countryObj.name + " แล้วครับ " + countryObj.coords + " ปัดลงเพื่ออ่านข้อมูลศาสนา วัฒนธรรม และคำบรรยายภาพสถานที่สำคัญครับ");
      }

      safeBind("btn-view-world-gps", "click", function () {
        populateGpsCountrySelector();
        renderLearningHistoryUI();
        showScreen("screen-world-gps", "world-gps-heading");
        announce("เข้าสู่โหมดนักสำรวจโลก GPS สังคมศึกษา ศาสนา และวัฒนธรรมแล้วครับ");
      });

      safeBind("btn-gps-go", "click", function () {
        populateGpsCountrySelector();
        var sel = document.getElementById("select-gps-country");
        var idx = sel ? (parseInt(sel.value, 10) || 0) : 0;
        showGpsCountry(WORLD_GPS_COUNTRIES[idx] || WORLD_GPS_COUNTRIES[0]);
      });

      safeBind("btn-gps-search", "click", function () {
        var inp = document.getElementById("input-gps-search");
        var q = (inp ? inp.value : "").trim().toLowerCase();
        if (!q) {
          announce("กรุณาพิมพ์ชื่อประเทศที่ต้องการค้นหา เช่น ไทย จีน อินเดีย ฝรั่งเศส อังกฤษ หรือญี่ปุ่นครับ");
          return;
        }
        var foundIdx = -1;
        for (var i = 0; i < WORLD_GPS_COUNTRIES.length; i++) {
          var c = WORLD_GPS_COUNTRIES[i];
          var hay = (c.name + " " + c.region + " " + c.religion + " " + c.culture + " " + c.thaiLink).toLowerCase();
          if (hay.indexOf(q) !== -1) { foundIdx = i; break; }
        }
        if (foundIdx === -1) {
          announce("ไม่พบประเทศที่ตรงกับคำว่า " + q + " ในฐานข้อมูล GPS 12 ประเทศ ลองเลือกจากรายการประเทศด้านล่างได้ครับ");
          return;
        }
        var sel = document.getElementById("select-gps-country");
        if (sel) sel.value = String(foundIdx);
        showGpsCountry(WORLD_GPS_COUNTRIES[foundIdx]);
      });

      safeBind("btn-gps-random", "click", function () {
        populateGpsCountrySelector();
        var rIdx = Math.floor(Math.random() * WORLD_GPS_COUNTRIES.length);
        var sel = document.getElementById("select-gps-country");
        if (sel) sel.value = String(rIdx);
        showGpsCountry(WORLD_GPS_COUNTRIES[rIdx]);
      });

      safeBind("btn-close-world-gps", "click", function () {
        showScreen("screen-start", "start-heading");
        announce("กลับสู่หน้าแรกแล้วครับ");
      });

      // === Workshop 2 Integration: Blind-First Historical Matching Mini-Game (10 Pairs, Accessible Progress Bar) ===
      var HISTORICAL_MATCHING_PAIRS = [
        { item: "การประดิษฐ์ลายสือไทย พ.ศ. 1826 และกระดิ่งร้องทุกข์หน้าประตูวัง", era: "สมัยกรุงสุโขทัย", exp: "พ่อขุนรามคำแหงมหาราชทรงประดิษฐ์ลายสือไทยเมื่อ พ.ศ. 1826 และวางระบบพ่อปกครองลูกตามศิลาจารึกหลักที่ 1" },
        { item: "การปฏิรูปจตุสดมภ์และระบบศักดินาของสมเด็จพระบรมไตรโลกนาถ", era: "สมัยกรุงศรีอยุธยา", exp: "สมเด็จพระบรมไตรโลกนาถทรงแยกฝ่ายทหารและพลเรือนและตรากฎหมายศักดินาในสมัยกรุงศรีอยุธยาตอนต้น (พ.ศ. 1991–2031)" },
        { item: "คณะทูตออกพระวิสุทธสุนทร (โกษาปาน) เยือนฝรั่งเศส และตำราพระโอสถพระนารายณ์", era: "สมัยกรุงศรีอยุธยา", exp: "เป็นความรุ่งเรืองด้านการทูตและการแพทย์สมัยสมเด็จพระนารายณ์มหาราช แห่งกรุงศรีอยุธยา" },
        { item: "การกอบกู้เอกราชที่ค่ายโพธิ์สามต้น และศึกอะแซหวุ่นกี้เมืองพิษณุโลก พ.ศ. 2318", era: "สมัยกรุงธนบุรี", exp: "เกิดขึ้นในรัชสมัยสมเด็จพระเจ้าตากสินมหาราช แห่งกรุงธนบุรี (พ.ศ. 2310–2325)" },
        { item: "สงครามเก้าทัพ พ.ศ. 2328 และการชำระกฎหมายตราสามดวง พ.ศ. 2347", era: "รัตนโกสินทร์ตอนต้น (ร.1–ร.3)", exp: "เป็นพระราชกรณียกิจสำคัญในรัชกาลที่ 1 แห่งกรุงรัตนโกสินทร์" },
        { item: "การค้าสำเภาหลวงเงินถุงแดง และการปลูกฝีป้องกันไข้ทรพิษของหมอบรัดเลย์", era: "รัตนโกสินทร์ตอนต้น (ร.1–ร.3)", exp: "เกิดขึ้นในรัชกาลที่ 3 โดยหมอบรัดเลย์เริ่มปลูกฝี พ.ศ. 2378 และพิมพ์ตำราปลูกฝีโค พ.ศ. 2387" },
        { item: "การคำนวณสุริยุปราคาเต็มดวง ณ ตำบลหว้ากอ และ พ.ร.บ. เลิกทาส พ.ศ. 2448", era: "ยุคปฏิรูปประเทศ (ร.4–ร.5)", exp: "สุริยุปราคาหว้ากอเกิดสมัยรัชกาลที่ 4 (พ.ศ. 2411) และการเลิกทาสสำเร็จสมบูรณ์สมัยรัชกาลที่ 5 (พ.ศ. 2448)" },
        { item: "พ.ร.บ. ประถมศึกษา พ.ศ. 2464 และการเปลี่ยนแปลงการปกครอง 24 มิถุนายน พ.ศ. 2475", era: "ยุคประชาธิปไตยและสมัยใหม่ (ร.6–2540)", exp: "พ.ร.บ. ประถมศึกษาตราขึ้นสมัยรัชกาลที่ 6 และการเปลี่ยนแปลงการปกครองเกิดสมัยรัชกาลที่ 7" },
        { item: "การก่อตั้งโรงเรียนสอนคนตาบอดกรุงเทพ พ.ศ. 2482 และ พ.ร.บ. ฟื้นฟูสมรรถภาพคนพิการ พ.ศ. 2534", era: "ยุคประชาธิปไตยและสมัยใหม่ (ร.6–2540)", exp: "มิสเจเนวีฟ คอล์ฟิลด์ก่อตั้งโรงเรียนสอนคนตาบอดกรุงเทพในสมัย ร.8 และมีกฎหมายสิทธิคนพิการฉบับแรกในสมัย ร.9" },
        { item: "ยูเนสโกขึ้นทะเบียนชุดไทยเป็นมรดกวัฒนธรรม (2 ธ.ค. 2569) และโครงการ Games for All", era: "ยุคปัจจุบัน", exp: "เป็นความก้าวหน้าทางวัฒนธรรมและสังคมดิจิทัลเพื่อทุกคนในยุคปัจจุบัน" }
      ];
      var MATCHING_ERA_POOL = [
        "สมัยกรุงสุโขทัย",
        "สมัยกรุงศรีอยุธยา",
        "สมัยกรุงธนบุรี",
        "รัตนโกสินทร์ตอนต้น (ร.1–ร.3)",
        "ยุคปฏิรูปประเทศ (ร.4–ร.5)",
        "ยุคประชาธิปไตยและสมัยใหม่ (ร.6–2540)",
        "ยุคปัจจุบัน"
      ];

      var matchDeck = [];
      var matchIdx = 0;
      var matchScore = 0;

      function shuffleCopy(arr) {
        var copy = arr.slice();
        for (var i = copy.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
        }
        return copy;
      }

      function startMatchingGame() {
        matchDeck = shuffleCopy(HISTORICAL_MATCHING_PAIRS);
        matchIdx = 0;
        matchScore = 0;
        renderMatchingQuestion();
      }

      function renderMatchingQuestion() {
        var total = matchDeck.length;
        var progBar = document.getElementById("matching-progressbar");
        var progFill = document.getElementById("matching-progressbar-fill");
        var progText = document.getElementById("matching-progress-text");
        var promptEl = document.getElementById("matching-prompt");
        var choiceBox = document.getElementById("matching-choices");
        var fbEl = document.getElementById("matching-feedback");
        var nextBtn = document.getElementById("btn-matching-next");

        if (nextBtn) nextBtn.classList.add("hidden");
        if (fbEl) fbEl.textContent = "";

        if (matchIdx >= total) {
          var finalPct = Math.round((matchScore / Math.max(1, total)) * 100);
          if (progBar) progBar.setAttribute("aria-valuenow", "100");
          if (progFill) progFill.style.width = "100%";
          if (progText) progText.textContent = "จบเกมจับคู่ครบทั้ง " + total + " ข้อแล้ว (100%) | คะแนนรวม: " + matchScore + " จาก " + total + " คะแนน (" + finalPct + "%)";
          if (promptEl) promptEl.textContent = "สรุปผลมินิเกมจับคู่ประวัติศาสตร์ไทย: คุณจับคู่ถูกต้อง " + matchScore + " จาก " + total + " คู่ (" + finalPct + "%)";
          if (choiceBox) choiceBox.innerHTML = "";
          if (fbEl) fbEl.textContent = finalPct >= 80
            ? "ยอดเยี่ยมมากครับ คุณแม่นยำลำดับเหตุการณ์ประวัติศาสตร์ไทยทุกยุคเลย กดปุ่มเริ่มเล่นใหม่เพื่อฝึกทบทวนอีกได้ตลอดครับ"
            : "ทำได้ดีครับ ลองกดปุ่มเริ่มเล่นเกมจับคู่ใหม่เพื่อฝึกทบทวนคู่ที่ยังพลาดได้เลยครับ";
          if (typeof recordLearningHistory === "function") {
            recordLearningHistory("มินิเกมจับคู่ประวัติศาสตร์ไทย", "ได้ " + matchScore + "/" + total + " คะแนน (" + finalPct + "%)");
          }
          AudioEngine.playCue("win");
          announce(promptEl ? promptEl.textContent : "จบเกมจับคู่แล้วครับ");
          return;
        }

        var itemObj = matchDeck[matchIdx];
        var pct = Math.round(((matchIdx + 1) / total) * 100);
        if (progBar) progBar.setAttribute("aria-valuenow", String(pct));
        if (progFill) progFill.style.width = pct + "%";
        if (progText) progText.textContent = "ข้อที่ " + (matchIdx + 1) + " จาก " + total + " (" + pct + "%) | คะแนนสะสม: " + matchScore;
        if (promptEl) promptEl.textContent = "จับคู่เหตุการณ์นี้กับยุคสมัยที่ถูกต้อง: " + itemObj.item;

        var distractors = shuffleCopy(MATCHING_ERA_POOL.filter(function (e) { return e !== itemObj.era; })).slice(0, 3);
        var opts = shuffleCopy([itemObj.era].concat(distractors));

        if (choiceBox) {
          choiceBox.innerHTML = "";
          opts.forEach(function (eraOpt) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "btn btn-block";
            b.textContent = eraOpt;
            b.addEventListener("click", function () {
              choiceBox.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
              var isRight = (eraOpt === itemObj.era);
              if (isRight) {
                matchScore++;
                AudioEngine.playCue("win");
                if (fbEl) fbEl.textContent = "ถูกต้องครับ! คู่ที่ถูกคือ " + itemObj.era + " | เกร็ดความรู้: " + itemObj.exp;
              } else {
                AudioEngine.playCue("choice");
                if (fbEl) fbEl.textContent = "ยังไม่ตรงครับ คุณเลือก " + eraOpt + " แต่คู่ที่ถูกต้องคือ " + itemObj.era + " | เกร็ดความรู้: " + itemObj.exp;
              }
              if (nextBtn) {
                nextBtn.textContent = (matchIdx + 1 < total) ? "ไปข้อถัดไป (ข้อที่ " + (matchIdx + 2) + "/" + total + ")" : "ดูสรุปคะแนนเกมจับคู่";
                nextBtn.classList.remove("hidden");
                nextBtn.disabled = false;
                if (typeof nextBtn.focus === "function") nextBtn.focus();
              }
              announce(fbEl ? fbEl.textContent : "");
            });
            choiceBox.appendChild(b);
          });
        }
      }

      safeBind("btn-view-matching-game", "click", function () {
        startMatchingGame();
        showScreen("screen-matching-game", "matching-heading");
        announce("เข้าสู่มินิเกมจับคู่ประวัติศาสตร์ไทยกับยุคสมัย 10 คู่แล้วครับ");
      });

      safeBind("btn-matching-next", "click", function () {
        matchIdx++;
        renderMatchingQuestion();
      });

      safeBind("btn-matching-restart", "click", function () {
        startMatchingGame();
        announce("เริ่มเกมจับคู่ประวัติศาสตร์ไทยรอบใหม่และสลับลำดับข้อแล้วครับ");
      });

      safeBind("btn-close-matching", "click", function () {
        showScreen("screen-start", "start-heading");
        announce("กลับสู่หน้าแรกแล้วครับ");
      });

      // === Governance, Security, PDPA, Offline-Only Toggle, Full JSON Backup & 2-Step Wipe (v9.0) ===
      var wipeConfirmPending = false;



      safeBind("btn-view-governance", "click", function () {
        wipeConfirmPending = false;
        var dataSt = document.getElementById("governance-data-status");
        if (dataSt) dataSt.textContent = "";
        showScreen("screen-governance", "governance-heading");
        announce("เปิดหน้าความปลอดภัย ข้อมูลส่วนบุคคล ลิขสิทธิ์ การใช้ AI และการสำรองข้อมูลแล้วครับ");
      });

      safeBind("btn-close-governance", "click", function () {
        wipeConfirmPending = false;
        showScreen("screen-start", "start-heading");
        announce("กลับสู่หน้าแรกแล้วครับ");
      });


      safeBind("btn-download-json-backup", "click", function () {
        var st = document.getElementById("governance-data-status");
        try {
          var backupPayload = {
            app: "THAI HISTORY - LIFE THROUGH TIME",
            version: "9.0",
            exportedAt: new Date().toISOString(),
            autoSave: safeJsonParse(safeStorageGet(AUTOSAVE_KEY, "null"), null),
            legacy: safeJsonParse(safeStorageGet(LEGACY_KEY, "[]"), []),
            codex: safeJsonParse(safeStorageGet(CODEX_KEY, "[]"), []),
            visualPrefs: getVisualPrefs(),
            learningHistory: safeJsonParse(safeStorageGet(LEARNING_HISTORY_KEY, "[]"), [])
          };
          var jsonStr = JSON.stringify(backupPayload, null, 2);
          if (typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
            var blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
            var url = URL.createObjectURL(blob);
            var a = document.createElement("a");
            a.href = url;
            a.download = "thai_history_backup_v712.json";
            if (document.body && typeof document.body.appendChild === "function") {
              document.body.appendChild(a);
              a.click();
              if (typeof document.body.removeChild === "function") document.body.removeChild(a);
            }
            setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
          }
          AudioEngine.playCue("win");
          if (st) st.textContent = "สร้างไฟล์สำรองข้อมูล thai_history_backup_v712.json เรียบร้อยแล้ว (รวมเซฟปัจจุบัน ประวัติตระกูล และสมุดโบราณวัตถุ)";
          announce("ดาวน์โหลดไฟล์สำรองข้อมูลเกมทั้งหมดเป็นไฟล์เจสันเรียบร้อยแล้วครับ");
        } catch (err) {
          if (st) st.textContent = "ไม่สามารถดาวน์โหลดไฟล์ได้บนเบราว์เซอร์นี้ สามารถใช้ปุ่มคัดลอกรหัสเซฟพกพาแทนได้ครับ";
          announce("ไม่สามารถดาวน์โหลดไฟล์สำรองได้ กรุณาใช้ปุ่มคัดลอกรหัสเซฟพกพาแทนครับ");
        }
      });

      safeBind("btn-wipe-all-data", "click", function () {
        var btn = document.getElementById("btn-wipe-all-data");
        var st = document.getElementById("governance-data-status");
        if (!wipeConfirmPending) {
          wipeConfirmPending = true;
          if (btn) btn.textContent = "ยืนยันอีกครั้ง: กดปุ่มนี้ซ้ำเพื่อลบข้อมูลเกมทั้งหมดออกจากเครื่องนี้ถาวร";
          if (st) st.textContent = "คำเตือน: การลบข้อมูลนี้จะล้างเซฟเกม ประวัติตระกูล และสมุดสะสมทั้งหมดในเครื่องนี้ กดปุ่มเดิมซ้ำอีกครั้งเพื่อยืนยัน";
          AudioEngine.playCue("choice");
          announce("กรุณากดปุ่มลบข้อมูลซ้ำอีกครั้งเพื่อยืนยันการลบข้อมูลเกมทั้งหมดออกจากเครื่องนี้ถาวรครับ");
          return;
        }
        wipeConfirmPending = false;
        try {
          safeStorageRemove(AUTOSAVE_KEY);
          safeStorageRemove(SHORTCUTS_KEY);
          safeStorageRemove(LEGACY_KEY);
          safeStorageRemove(CODEX_KEY);
          safeStorageRemove(VISUAL_PREFS_KEY);
          safeStorageRemove(LEARNING_HISTORY_KEY);
        } catch (e) {}
        state.legacy = [];
        state.codex = [];
        if (btn) btn.textContent = "ลบข้อมูลเกมทั้งหมดออกจากเครื่องนี้ถาวร (ต้องกดยืนยัน 2 ครั้ง)";
        applyVisualPrefs({ theme: "dark", fontSize: "normal" });
        AudioEngine.playCue("end");
        if (st) st.textContent = "ลบข้อมูลเกมทั้งหมดออกจากเบราว์เซอร์เครื่องนี้เรียบร้อยแล้วครับ";
        announce("ลบข้อมูลเกมทั้งหมดออกจากเครื่องนี้เรียบร้อยแล้วครับ");
      });

      // === Live Historical Turning-Point Chronicle (v7.9: Blind-First Sensory Immersion Across Every Reign) ===
      var REAL_HISTORICAL_CHRONICLES = window.TH_LORE.REAL_HISTORICAL_CHRONICLES;

      function getChronicleEraKey() {
        var ctxObj = getCurrentContextObj();
        var sid = ctxObj ? (ctxObj.id || "") : "sukhothai";
        if (sid.indexOf("sukhothai") === 0 || sid === "war-khun-samchon") return "sukhothai";
        if (sid === "ayutthaya-mid-narai") return "ayutthaya-narai";
        if (sid === "ayutthaya-early" || sid === "ayutthaya-mid-trailok" || sid === "ayutthaya" || sid === "war-ayutthaya-1" || sid === "war-yutthahatthi") return "ayutthaya-early-mid";
        if (sid === "ayutthaya-late" || sid === "war-ayutthaya-2") return "ayutthaya-late";
        if (sid === "thonburi" || sid === "war-asaewunki") return "thonburi";
        if (sid === "r1-r3" || sid === "war-nine-armies" || sid === "war-anam-siam") return "r1-r3";
        if (sid === "r4-r5" || sid === "war-rs112") return "r4-r5";
        if (sid === "r6-2540" || sid === "war-ww2") return "r6-2540";
        return "present-2569";
      }

      function ensureChronicleState() {
        var key = getChronicleEraKey();
        var list = REAL_HISTORICAL_CHRONICLES[key] || REAL_HISTORICAL_CHRONICLES["present-2569"];
        if (state.chronicleEraKey !== key || typeof state.chronicleIndex !== "number") {
          state.chronicleEraKey = key;
          state.chronicleIndex = 0;
        }
        if (!Array.isArray(state.chroniclesExperienced)) state.chroniclesExperienced = [];
        return { key: key, list: list };
      }

      function resetChronicleUIForStage() {
        var info = ensureChronicleState();
        var list = info.list;
        var idx = Math.min(state.chronicleIndex, list.length - 1);
        var progEl = document.getElementById("chronicle-progress");
        var btnOpen = document.getElementById("btn-live-chronicle");
        var btnNext = document.getElementById("btn-next-chronicle");
        var panel = document.getElementById("chronicle-panel");
        var resEl = document.getElementById("chronicle-result");
        if (progEl) {
          progEl.textContent = "เหตุการณ์จริงที่ " + (idx + 1) + " จาก " + list.length + " ของยุคนี้: " + list[idx].title + " (" + list[idx].year + ")";
        }
        if (btnOpen) {
          var lbl = "เข้าสู่เหตุการณ์ประวัติศาสตร์จริงประจำยุค (เหตุการณ์ที่ " + (idx + 1) + "/" + list.length + ")";
          btnOpen.disabled = false;
          btnOpen.setAttribute("data-base-label", lbl);
          btnOpen.textContent = lbl;
          if (typeof syncFrontLoadedButtonStates === "function") syncFrontLoadedButtonStates();
        }
        if (btnNext) btnNext.classList.add("hidden");
        if (panel) panel.classList.add("hidden");
        if (resEl) resEl.textContent = "";
      }

      function openCurrentChronicleEvent() {
        var info = ensureChronicleState();
        var list = info.list;
        if (state.chronicleIndex >= list.length) state.chronicleIndex = 0;
        var idx = state.chronicleIndex;
        var ev = list[idx];

        var progEl = document.getElementById("chronicle-progress");
        var btnOpen = document.getElementById("btn-live-chronicle");
        var btnNext = document.getElementById("btn-next-chronicle");
        var panel = document.getElementById("chronicle-panel");
        var titleEl = document.getElementById("chronicle-title");
        var sensoryEl = document.getElementById("chronicle-sensory");
        var ctxEl = document.getElementById("chronicle-context");
        var choiceBox = document.getElementById("chronicle-choices");
        var resEl = document.getElementById("chronicle-result");

        if (btnOpen) btnOpen.disabled = true;
        if (btnNext) btnNext.classList.add("hidden");
        if (progEl) progEl.textContent = "กำลังอยู่ในเหตุการณ์จริงที่ " + (idx + 1) + " จาก " + list.length + " ของยุคนี้";
        if (titleEl) titleEl.textContent = "เหตุการณ์จริง (" + ev.year + "): " + ev.title;
        if (sensoryEl) sensoryEl.textContent = "บรรยากาศรอบตัว (สัมผัสด้วยเสียง กลิ่น และอุณหภูมิ): " + ev.sensory;
        if (ctxEl) ctxEl.textContent = "ข้อมูลประวัติศาสตร์จริง: " + ev.context;
        if (resEl) resEl.textContent = "";

        if (choiceBox) {
          choiceBox.innerHTML = "";
          ev.choices.forEach(function (ch) {
            var cb = document.createElement("button");
            cb.type = "button";
            cb.className = "btn btn-block";
            cb.textContent = ch.label;
            cb.addEventListener("click", function () {
              choiceBox.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
              if (ch.health) state.health = Math.max(0, Math.min(100, state.health + ch.health));
              if (ch.wealth) state.wealth = Math.max(0, state.wealth + ch.wealth);
              if (ch.wisdom) state.wisdom = Math.max(0, state.wisdom + ch.wisdom);
              if (ch.rep) state.reputation = Math.max(0, state.reputation + ch.rep);
              if (ch.bond) state.bond = Math.max(0, state.bond + ch.bond);
              if (!Array.isArray(state.chroniclesExperienced)) state.chroniclesExperienced = [];
              var recordName = ev.year + " - " + ev.title;
              if (state.chroniclesExperienced.indexOf(recordName) === -1) {
                state.chroniclesExperienced.push(recordName);
              }
              updateStatusUI();
              saveAutoState();
              AudioEngine.playCue("win");
              var hasMore = (idx + 1) < list.length;
              if (hasMore) {
                state.chronicleIndex = idx + 1;
                if (btnNext) {
                  btnNext.textContent = "ไปเหตุการณ์ประวัติศาสตร์จริงถัดไปในยุคนี้ (เหตุการณ์ที่ " + (idx + 2) + "/" + list.length + ")";
                  btnNext.classList.remove("hidden");
                  btnNext.disabled = false;
                }
                if (resEl) resEl.textContent = ch.msg + " (บันทึกเหตุการณ์นี้แล้ว กดปุ่มไปเหตุการณ์ประวัติศาสตร์จริงถัดไปเพื่อสัมผัสเหตุการณ์ต่อไปได้เลยครับ)";
              } else {
                state.chronicleIndex = 0;
                if (resEl) resEl.textContent = ch.msg + " (ยอดเยี่ยมมาก คุณได้สัมผัสเหตุการณ์ประวัติศาสตร์จริงครบทั้ง " + list.length + " เหตุการณ์ของยุคนี้แล้วครับ)";
              }
              announce(resEl ? resEl.textContent : ch.msg);
            });
            choiceBox.appendChild(cb);
          });
        }

        if (panel) {
          panel.classList.remove("hidden");
          if (typeof panel.focus === "function") panel.focus();
        }
        AudioEngine.playActivitySound(ev.sound || "fest");
        announce("เข้าสู่เหตุการณ์ประวัติศาสตร์จริง: " + ev.title + " ปี " + ev.year + " ปัดอ่านบรรยากาศรอบตัวและเลือกการตัดสินใจของคุณด้านล่างครับ");
      }

      safeBind("btn-live-chronicle", "click", function () {
        var btn = document.getElementById("btn-live-chronicle");
        if (btn && btn.disabled) return;
        openCurrentChronicleEvent();
      });

      safeBind("btn-next-chronicle", "click", function () {
        openCurrentChronicleEvent();
      });

      // === Authentic Historical Figure Encounters (v7.9: 100% Primary-Source Verified Quotes, Bilingual) ===
      var AUTHENTIC_HISTORICAL_ENCOUNTERS = window.TH_LORE.AUTHENTIC_HISTORICAL_ENCOUNTERS;

      function getEraHistoricalEncounter() {
        var ctxObj = getCurrentContextObj();
        var sid = ctxObj ? (ctxObj.id || "") : "sukhothai";
        if (sid.indexOf("sukhothai") === 0) return AUTHENTIC_HISTORICAL_ENCOUNTERS["sukhothai"];
        if (sid === "ayutthaya-mid-narai") return AUTHENTIC_HISTORICAL_ENCOUNTERS["ayutthaya-narai"];
        if (sid === "ayutthaya-early" || sid === "ayutthaya-mid-trailok") return AUTHENTIC_HISTORICAL_ENCOUNTERS["ayutthaya-early-mid"];
        if (sid === "ayutthaya-late" || sid === "thonburi" || state.mode === "war") return AUTHENTIC_HISTORICAL_ENCOUNTERS["ayutthaya-thonburi"];
        if (sid === "r1-r3") return AUTHENTIC_HISTORICAL_ENCOUNTERS["r1-r3"];
        if (sid === "r4-r5") return AUTHENTIC_HISTORICAL_ENCOUNTERS["r4-r5"];
        if (sid === "r6-2540") return AUTHENTIC_HISTORICAL_ENCOUNTERS["r6-2540"];
        return AUTHENTIC_HISTORICAL_ENCOUNTERS["present-2569"];
      }

      safeBind("btn-meet-figure", "click", function () {
        var btn = document.getElementById("btn-meet-figure");
        if (btn && btn.disabled) return;
        if (btn) btn.disabled = true;
        var enc = getEraHistoricalEncounter();
        var panel = document.getElementById("figure-dialogue-panel");
        var nameEl = document.getElementById("figure-name-role");
        var quoteEl = document.getElementById("figure-original-quote");
        var transEl = document.getElementById("figure-thai-translation");
        var citeEl = document.getElementById("figure-source-cite");
        var choiceBox = document.getElementById("figure-response-choices");
        var resEl = document.getElementById("figure-response-result");

        if (nameEl) nameEl.textContent = "บุคคลสำคัญที่พบ: " + enc.name + " (" + enc.langLabel + ")";
        if (quoteEl) {
          quoteEl.setAttribute("lang", enc.lang || "th");
          quoteEl.textContent = "ถ้อยคำ/บันทึกต้นฉบับจริง: " + enc.originalQuote;
        }
        if (transEl) transEl.textContent = enc.thaiTranslation;
        if (citeEl) citeEl.textContent = enc.source;
        if (resEl) resEl.textContent = "";
        if (choiceBox) {
          choiceBox.innerHTML = "";
          enc.responses.forEach(function (resp) {
            var rb = document.createElement("button");
            rb.type = "button";
            rb.className = "btn btn-block";
            rb.textContent = resp.label;
            rb.addEventListener("click", function () {
              choiceBox.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
              if (resp.health) state.health = Math.max(0, Math.min(100, state.health + resp.health));
              if (resp.wealth) state.wealth = Math.max(0, state.wealth + resp.wealth);
              if (resp.wisdom) state.wisdom = Math.max(0, state.wisdom + resp.wisdom);
              if (resp.rep) state.reputation = Math.max(0, state.reputation + resp.rep);
              if (resp.bond) state.bond = Math.max(0, state.bond + resp.bond);
              if (!Array.isArray(state.figuresMet)) state.figuresMet = [];
              if (state.figuresMet.indexOf(enc.name) === -1) state.figuresMet.push(enc.name);
              updateStatusUI();
              saveAutoState();
              AudioEngine.playCue("win");
              if (resEl) resEl.textContent = resp.msg + " (บันทึกการพบปะ " + enc.name + " ลงในประวัติการเดินทางแล้ว)";
              announce(resEl ? resEl.textContent : resp.msg);
            });
            choiceBox.appendChild(rb);
          });
        }
        if (panel) {
          panel.classList.remove("hidden");
          if (typeof panel.focus === "function") panel.focus();
        }
        AudioEngine.playCue("warp");
        announce("พบปะบุคคลสำคัญทางประวัติศาสตร์: " + enc.name + " กดปัดอ่านถ้อยคำจริงตามหลักฐานและเลือกคำตอบด้านล่างได้เลยครับ");
      });

      // === Multi-Dimensional Thai Society Expansion: Justice, Sport/Art, Money/Medicine & 4 Regions (v9.0) ===
      safeBind("btn-view-society", "click", function () {
        screenBeforeSub = document.getElementById("screen-play").classList.contains("hidden") ? "screen-start" : "screen-play";
        showScreen("screen-society", "society-heading");
        announce("เปิดคลังกฎหมาย เงินตรา การแพทย์ กีฬา มหรสพ การศึกษา และพหุวัฒนธรรม 4 ภาค ตั้งแต่สุโขทัยถึงยุคปัจจุบัน");
      });
      safeBind("btn-close-society", "click", function () {
        showScreen(screenBeforeSub || "screen-start");
      });

      function getEraSocietyDimensions() {
        var eraObj = ERAS[state.eraIndex] || ERAS[0];
        var subObj = (eraObj.subEras && eraObj.subEras[state.subEraIndex]) ? eraObj.subEras[state.subEraIndex] : eraObj.subEras[0];
        var sid = subObj ? subObj.id : "sukhothai";
        if (sid.indexOf("sukhothai") === 0) {
          return {
            justice: "สั่นกระดิ่งร้องทุกข์หน้าประตูวังสมัยสุโขทัย (จารึกหลักที่ 1) พ่อขุนไต่สวนความด้วยความเป็นธรรม",
            sport: "ร่วมการละเล่นงานบุญสมัยสุโขทัย ('ใครใคร่จักมักเล่น เล่น') ฟังเสียงพิณ ซอ และกลองอย่างครึกครื้น",
            moneyMed: "แลกเปลี่ยนสินค้าด้วยหอยเบี้ยและเงินพดด้วงสุโขทัย พร้อมเรียนรู้สมุนไพรพื้นบ้านและน้ำผึ้งป่า",
            regions: "ส่งทูตและพ่อค้าเชื่อมไมตรีกับอาณาจักรล้านนาของพญามังราย และเมืองท่านครศรีธรรมราช (ตามพรลิงค์) ทางภาคใต้"
          };
        }
        if (sid.indexOf("ayutthaya") === 0) {
          return {
            justice: "เข้าฟังการพิจารณาคดีในศาลกรุงศรีอยุธยา เรียนรู้กฎหมายลักษณะโจรและพระไอยการลักษณะพิสูจน์ 7 ประการ (เช่น ดำน้ำ ลุยเพลิง ตามเทียนแข่งกัน)",
            sport: "ล่องเรือร้องเพลงเรือโต้ตอบกลางน้ำ ชมแม่ไม้มวยไทยสมัยพระเจ้าเสือ และร่วมเล่าขานตำนานนายขนมต้ม (พ.ศ. 2318)",
            moneyMed: "ใช้เงินพดด้วงตราจักรอยุธยาค้าขาย พร้อมศึกษาตำรับยาจาก 'ตำราพระโอสถพระนารายณ์' ของหมอหลวง",
            regions: "แลกเปลี่ยนวัฒนธรรม 4 ภาค: ผ้าทอล้านนา หมอลำล้านช้าง-อีสาน โนรา-หนังตะลุงภาคใต้ และชุมชนต่างชาติในกรุงศรีอยุธยา"
          };
        }
        if (sid.indexOf("thonburi") === 0 || sid.indexOf("r1-r3") !== -1) {
          return {
            justice: "ศึกษากฎหมายตราสามดวง (ชำระ พ.ศ. 2347 สมัย ร.1 ประทับตราพระราชสีห์ พระคชสีห์ และบัวแก้ว) เพื่อผดุงความยุติธรรม",
            sport: "ชมเพลงเทพทอง เพลงปรบไก่ สักวาลอยกระทง เล่นว่าวจุฬา-ปักเป้า และเตะตะกร้อวงริมลานวัด",
            moneyMed: "ใช้พดด้วงตราครุฑ-ปราสาท และศึกษาจารึกตำรายาแผนไทยกับท่าฤๅษีดัดตนที่วัดพระเชตุพนฯ (วัดโพธิ์)",
            regions: "เชื่อมสายสัมพันธ์หัวเมืองเหนือ (ล้านนา) หัวเมืองอีสาน (ฮีตสิบสองคองสิบสี่) และหัวเมืองปักษ์ใต้-ปัตตานีอย่างอบอุ่น"
          };
        }
        if (sid.indexOf("r4-r5") !== -1) {
          return {
            justice: "ร่วมยุคปฏิรูปศาลไทย ก่อตั้งกระทรวงยุติธรรม (พ.ศ. 2434), โรงเรียนกฎหมายของกรมหลวงราชบุรีดิเรกฤทธิ์ และประมวลกฎหมายลักษณะอาญา ร.ศ. 127",
            sport: "ชมเพลงฉ่อย เพลงทรงเครื่อง ลิเก และมวยไทยหน้าพลับพลาสมัย ร.5 (พ.ศ. 2452)",
            moneyMed: "เปลี่ยนจากพดด้วงมาใช้เหรียญกษาปณ์กลมแบน (ร.4) และธนบัตรสยามรุ่นแรก (พ.ศ. 2445) พร้อมรับบริการโรงพยาบาลศิริราช (พ.ศ. 2431)",
            regions: "เดินทางด้วยทางรถไฟและเรือกลไฟ เชื่อมการค้าและการศึกษาหลวงสู่หัวเมืองเหนือ อีสาน ใต้ และชุมชนพหุวัฒนธรรมทั่วสยาม"
          };
        }
        if (sid.indexOf("present") === 0) {
          return {
            justice: "ใช้สิทธิ พ.ร.บ.ส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ, กฎหมาย PDPA คุ้มครองข้อมูลส่วนบุคคล และรู้ทันภัยมิจฉาชีพออนไลน์ยุคปัจจุบัน",
            sport: "ร่วมแข่งกีฬาคนตาบอดและกีฬาทุกกลุ่ม (โกลบอล, หมากรุกสากล, เกมเสียง 3 มิติ) พร้อมเชียร์มวยไทย-โขน-โนราในเวทีโลก",
            moneyMed: "จับจ่ายผ่านระบบพร้อมเพย์และกระเป๋าเงินดิจิทัลที่เข้าถึงได้ พร้อมพบแพทย์ผ่านการแพทย์ทางไกล (Telemedicine) และสิทธิสุขภาพถ้วนหน้า",
            regions: "แลกเปลี่ยนวัฒนธรรม 4 ภาคยุคปัจจุบัน: ยี่เป็งล้านนา หมอลำแคนอีสาน โนราและวิถีพหุวัฒนธรรมภาคใต้ พร้อมการศึกษาเรียนรวมที่เท่าเทียม"
          };
        }
        return {
          justice: "เรียนรู้รัฐธรรมนูญไทย พ.ศ. 2475, ระบบศาลสมัยใหม่ และ พ.ร.บ.ฟื้นฟูสมรรถภาพคนพิการ พ.ศ. 2534",
          sport: "ร่วมรำวงมาตรฐาน (พ.ศ. 2486) ฟังเพลงจากวิทยุกระจายเสียง และเชียร์นักกีฬาไทยในซีเกมส์และเวทีมวยโลก",
          moneyMed: "ใช้ธนบัตรและเหรียญบาทไทยสมัยใหม่ พร้อมเข้าถึงวัคซีน โรงพยาบาลประจำจังหวัด และโรงเรียนสอนคนตาบอดกรุงเทพ (พ.ศ. 2482)",
          regions: "เชื่อมถนนมิตรภาพและเส้นทางคมนาคมทั่ว 4 ภาค แลกเปลี่ยนภาษาถิ่น อาหารพื้นบ้าน และศิลปวัฒนธรรมร่วมสมัย"
        };
      }

      function runSocietyExpansionAction(btnId, field, delta, sfxKind) {
        var b = document.getElementById(btnId);
        if (b && b.disabled) return;
        if (b) b.disabled = true;
        var info = getEraSocietyDimensions();
        if (delta.health) state.health = Math.max(0, Math.min(100, state.health + delta.health));
        if (delta.wealth) state.wealth = Math.max(0, state.wealth + delta.wealth);
        if (delta.wisdom) state.wisdom = Math.max(0, state.wisdom + delta.wisdom);
        if (delta.reputation) state.reputation = Math.max(0, state.reputation + delta.reputation);
        if (delta.bond) state.bond = Math.max(0, state.bond + delta.bond);
        updateStatusUI();
        saveAutoState();
        AudioEngine.playActivitySound(sfxKind);
        var msg = info[field] + " (" + delta.label + ")";
        var rEl = document.getElementById("society-expansion-reply");
        if (rEl) rEl.textContent = msg;
        announce(msg);
      }

      safeBind("btn-era-justice", "click", function () {
        runSocietyExpansionAction("btn-era-justice", "justice", { wisdom: 10, reputation: 8, label: "+10 ปัญญา, +8 ชื่อเสียง" }, "heal");
      });
      safeBind("btn-era-sport-art", "click", function () {
        runSocietyExpansionAction("btn-era-sport-art", "sport", { health: 8, bond: 10, label: "+8 สุขภาพ, +10 ความสัมพันธ์" }, "fest");
      });
      safeBind("btn-era-money-med", "click", function () {
        runSocietyExpansionAction("btn-era-money-med", "moneyMed", { health: 10, wealth: 10, label: "+10 สุขภาพ, +10 ทรัพย์สิน" }, "craft");
      });
      safeBind("btn-era-regions", "click", function () {
        runSocietyExpansionAction("btn-era-regions", "regions", { wisdom: 10, bond: 8, label: "+10 ปัญญา, +8 ความสัมพันธ์" }, "fest");
      });

      // === Front-Loaded Screen-Reader Status Labels & Instant Soft-Refresh (v9.0) ===
      var FRONT_LOAD_STAGE_BTNS = [
        "btn-npc-talk", "btn-npc-help", "btn-npc-specialist",
        "btn-cultural-craft", "btn-fate-dice",
        "btn-foreign-trade", "btn-foreign-audience",
        "btn-farm-crop", "btn-raise-animal", "btn-spot-wildlife",
        "btn-era-justice", "btn-era-sport-art", "btn-era-money-med", "btn-era-regions", "btn-meet-figure", "btn-live-chronicle"
      ];

      function stripStatusPrefix(txt) {
        return String(txt || "").replace(/^\[(พร้อมทำ|ทำแล้ว|ล็อก:[^\]]*|แต่งงานแล้ว)\]\s*/, "");
      }

      function syncFrontLoadedButtonStates() {
        try {
          FRONT_LOAD_STAGE_BTNS.forEach(function (id) {
            var b = document.getElementById(id);
            if (!b) return;
            var base = b.getAttribute("data-base-label");
            if (!base) {
              base = stripStatusPrefix(b.textContent);
              b.setAttribute("data-base-label", base);
            }
            var prefix = b.disabled ? "[ทำแล้ว] " : "[พร้อมทำ] ";
            if (b.textContent !== prefix + base) {
              b.textContent = prefix + base;
            }
          });

          var bMarry = document.getElementById("btn-family-marriage");
          if (bMarry) {
            bMarry.textContent = state.married
              ? "[แต่งงานแล้ว] สร้างครอบครัวและมีคู่ชีวิตเรียบร้อยแล้ว"
              : "[พร้อมทำ] แต่งงานและสร้างชีวิตคู่ตามประเพณีประจำยุค (+12 ความสัมพันธ์)";
          }

          var bChild = document.getElementById("btn-have-child");
          if (bChild) {
            var cnt = state.childrenCount || 0;
            bChild.textContent = state.married
              ? ("[พร้อมทำ] วางแผนครอบครัวและมีบุตรสืบตระกูล (ปัจจุบันมีบุตร " + cnt + " คน)")
              : "[ล็อก: ต้องแต่งงานก่อน] วางแผนครอบครัวและมีบุตรสืบตระกูล";
          }

          ["mission-controls", "ac-options", "riddle-options"].forEach(function (boxId) {
            var box = document.getElementById(boxId);
            if (!box) return;
            var btns = box.querySelectorAll("button");
            for (var i = 0; i < btns.length; i++) {
              var btn = btns[i];
              var base = btn.getAttribute("data-base-label");
              if (!base) {
                base = stripStatusPrefix(btn.textContent);
                btn.setAttribute("data-base-label", base);
              }
              if (btn.disabled) {
                if (btn.textContent.indexOf("[ทำแล้ว] ") !== 0) {
                  btn.textContent = "[ทำแล้ว] " + base;
                }
              }
            }
          });

          var mTitle = document.getElementById("mission-title");
          if (mTitle && currentMissionCompleted && mTitle.textContent.indexOf("[ภารกิจสำเร็จแล้ว] ") !== 0) {
            mTitle.textContent = "[ภารกิจสำเร็จแล้ว] " + mTitle.textContent;
          }
          var acTitle = document.getElementById("ac-title");
          if (acTitle && currentAudioChallengeDone && acTitle.textContent.indexOf("[ฟังเสียงแล้ว] ") !== 0) {
            acTitle.textContent = "[ฟังเสียงแล้ว] " + acTitle.textContent;
          }
        } catch (e) {}
      }

      var playScreenEl = document.getElementById("screen-play");
      if (playScreenEl) {
        playScreenEl.addEventListener("click", function () {
          setTimeout(syncFrontLoadedButtonStates, 0);
        });
      }

      safeBind("btn-soft-refresh", "click", function () {
        try {
          saveAutoState();
          AudioEngine.stopAll();
          sanitizeGameState();
          updateStatusUI();
          try { if (typeof updateHouseBankUI === "function") updateHouseBankUI(); } catch (e) {}
          try { if (typeof updateMapAndLandUI === "function") updateMapAndLandUI(); } catch (e) {}
          try { if (typeof renderChatLogView === "function") renderChatLogView(); } catch (e) {}
          try { if (typeof updateFamilyStatusUI === "function") updateFamilyStatusUI(); } catch (e) {}
          syncFrontLoadedButtonStates();
          var ctxObj = getCurrentContextObj();
          var st = state.stages[state.stageIndex];
          if (st && ctxObj) {
            AudioEngine.startAmbientLoop(st.soundProfile, ctxObj.id);
          }
          var titleEl = document.getElementById("scene-title");
          if (titleEl && typeof titleEl.focus === "function") titleEl.focus();
          announce("รีเฟรชหน้าเกมและล้างเสียงค้างเรียบร้อยแล้ว ข้อมูลปัจจุบันยังอยู่ครบครับ");
        } catch (e) {}
      });

      // === Global Stability & Silent Auto-Recovery Guard (v9.0) ===
      var guardBanner = null;
      var guardMsg = null;
      var lastGuardTime = 0;
      var guardErrorLog = [];

      function isBenignBrowserNoise(msg) {
        var s = String(msg || "").toLowerCase();
        return !s ||
          s.indexOf("script error") !== -1 ||
          s.indexOf("resizeobserver") !== -1 ||
          s.indexOf("aborterror") !== -1 ||
          s.indexOf("notallowederror") !== -1 ||
          s.indexOf("load failed") !== -1 ||
          s.indexOf("failed to fetch") !== -1 ||
          s.indexOf("networkerror") !== -1;
      }

      function triggerAutoRecovery(reasonText) {
        try {
          var cleanReason = String(reasonText || "RuntimeError").slice(0, 120);
          guardErrorLog.push({ time: new Date().toISOString(), reason: cleanReason });
          if (guardErrorLog.length > 20) guardErrorLog = guardErrorLog.slice(-20);
          sanitizeGameState();
          if (isBenignBrowserNoise(cleanReason)) return;
          var now = Date.now();
          if (now - lastGuardTime < 4000) return;
          lastGuardTime = now;
          if (guardMsg) {
            guardMsg.textContent = "ระบบซ่อมแซมข้อมูลเกมชั่วคราวให้เรียบร้อยแล้ว สามารถเล่นต่อหรือกดกลับหน้าหลักได้ครับ";
          }
          // Silent auto-recovery: logged to Admin console only
        } catch (e) {}
      }

      safeBind("__disabled_guard__", "click", function () {
        sanitizeGameState();
        if (guardBanner) { guardBanner.hidden = true; guardBanner.classList.add("hidden"); }
        showScreen("screen-start", "start-heading");
        announce("กู้คืนและกลับสู่หน้าหลักเรียบร้อยแล้ว");
      });

      safeBind("__disabled_guard__", "click", function () {
        if (guardBanner) { guardBanner.hidden = true; guardBanner.classList.add("hidden"); }
        announce("ปิดข้อความแจ้งเตือนแล้ว");
      });

      var BUG_LOG_STORAGE_KEY = "th_history_bug_logs_v1";
      try {
        var savedLogs = safeJsonParse(safeStorageGet(BUG_LOG_STORAGE_KEY, "[]"), []);
        if (Array.isArray(savedLogs) && savedLogs.length) {
          guardErrorLog = savedLogs.slice(-30);
        }
      } catch (e) {}

      function recordDetailedBug(info) {
        try {
          var ctxObj = (typeof getCurrentContextObj === "function") ? getCurrentContextObj() : null;
          var activeScreen = "unknown";
          var screens = document.querySelectorAll("section.screen");
          for (var si = 0; si < screens.length; si++) {
            if (!screens[si].classList.contains("hidden")) { activeScreen = screens[si].id; break; }
          }
          var entry = {
            time: new Date().toISOString(),
            reason: String(info.message || "UnknownError").slice(0, 220),
            source: String(info.source || "index.html").slice(0, 140),
            line: info.line || 0,
            col: info.col || 0,
            stack: String(info.stack || "").slice(0, 420),
            screen: activeScreen,
            era: ctxObj ? (ctxObj.id || ctxObj.name || "") : "",
            stage: state ? state.stageIndex : -1
          };
          guardErrorLog.push(entry);
          if (guardErrorLog.length > 30) guardErrorLog = guardErrorLog.slice(-30);
          safeStorageSet(BUG_LOG_STORAGE_KEY, JSON.stringify(guardErrorLog));
          if (!isBenignBrowserNoise(entry.reason)) {
            if (guardMsg) {
              guardMsg.textContent = "ตรวจพบข้อผิดพลาดที่บรรทัด " + (entry.line || "ไม่ระบุ") + ": " + entry.reason + " (กดเปิดห้องควบคุมผู้พัฒนาเพื่อก๊อปปี้รายงานส่งผู้ช่วย AI ได้ทันที)";
            }
            // Silent auto-recovery: logged to Admin console only
            announce("ระบบตรวจพบข้อผิดพลาดที่บรรทัด " + (entry.line || "ไม่ระบุ") + " และบันทึกไว้ในห้องควบคุมผู้พัฒนาแล้วครับ");
          }
        } catch (e) {}
      }

      window.addEventListener("error", function (ev) {
        var msg = (ev && ev.message) ? String(ev.message) : "";
        var st = (ev && ev.error && ev.error.stack) ? String(ev.error.stack) : "";
        recordDetailedBug({
          message: msg,
          source: (ev && ev.filename) ? ev.filename : "index.html",
          line: (ev && ev.lineno) ? ev.lineno : 0,
          col: (ev && ev.colno) ? ev.colno : 0,
          stack: st
        });
        triggerAutoRecovery(msg);
      });

      window.addEventListener("unhandledrejection", function (ev) {
        var reason = ev ? ev.reason : null;
        var r = (reason && reason.message) ? String(reason.message) : String(reason || "");
        var st = (reason && reason.stack) ? String(reason.stack) : "";
        recordDetailedBug({
          message: "UnhandledPromise: " + r,
          source: "Promise",
          line: 0,
          col: 0,
          stack: st
        });
        triggerAutoRecovery(r);
      });

      document.addEventListener("keydown", function (ev) {
        if (ev && ev.key === "Escape") {
          var lwM = document.getElementById("lw-modal");
          if (lwM && lwM.style.display === "block") return;
          if (typeof window !== "undefined" && window.__thEscConsumedAt && (Date.now() - window.__thEscConsumedAt) < 120) return;
          var subScreens = [
            "screen-glossary", "screen-help", "screen-unesco",
            "screen-blind-history", "screen-timeline", "screen-literature", "screen-tech", "screen-buddhism", "screen-society",
            "screen-feedback", "screen-legacy", "screen-admin", "screen-teacher-mode", "screen-pdpa-license", "screen-admin-pin", "screen-minigames", "screen-social5", "screen-thai-lang", "screen-story-npc", "screen-online-hub", "screen-portfolio"
          ];
          for (var i = 0; i < subScreens.length; i++) {
            var el = document.getElementById(subScreens[i]);
            if (el && !el.classList.contains("hidden")) {
              showScreen(screenBeforeSub || "screen-start");
              announce("ปิดหน้าต่างย่อย กลับสู่หน้าเดิมแล้ว");
              break;
            }
          }
        }
      });

      // Overlay dismissal is handled centrally by showScreen() and ThaiHistoryNav.dismissBlockingOverlays()

      safeBind("btn-cycle-theme", "click", function () {
        var cur = getVisualPrefs();
        var idx = 0;
        for (var i = 0; i < VISUAL_THEMES.length; i++) {
          if (VISUAL_THEMES[i].id === cur.theme) { idx = i; break; }
        }
        var nextTheme = VISUAL_THEMES[(idx + 1) % VISUAL_THEMES.length];
        saveVisualPrefs({ theme: nextTheme.id, fontSize: cur.fontSize });
        AudioEngine.playCue("choice");
        announce("เปลี่ยนธีมสีเป็น" + nextTheme.announceText + "เรียบร้อยแล้วครับ");
      });

      safeBind("btn-cycle-font", "click", function () {
        var cur = getVisualPrefs();
        var idx = 0;
        for (var i = 0; i < VISUAL_FONTS.length; i++) {
          if (VISUAL_FONTS[i].id === cur.fontSize) { idx = i; break; }
        }
        var nextFont = VISUAL_FONTS[(idx + 1) % VISUAL_FONTS.length];
        saveVisualPrefs({ theme: cur.theme, fontSize: nextFont.id });
        AudioEngine.playCue("choice");
        announce("เปลี่ยนเป็น" + nextFont.announceText + "เรียบร้อยแล้วครับ");
      });

      window.ThaiHistoryGuard = {
        version: "9.0",
        lastErrors: guardErrorLog,
        sanitizeGameState: sanitizeGameState,
        triggerAutoRecovery: triggerAutoRecovery,
        getVisualPrefs: getVisualPrefs,
        applyVisualPrefs: applyVisualPrefs
      };


      // === v9.0 Beginner Hint, Daily Fun Slice-of-Life Events & Admin Diagnostics Panel ===
      var BEGINNER_ERA_HINTS = {
        "sukhothai": "สมัยสุโขทัยเป็นยุคเริ่มต้นอาณาจักรไทย ชีวิตผูกพันกับสายน้ำ การเกษตร ทำเครื่องสังคโลก และพุทธศาสนาเถรวาท การตัดสินใจที่เน้นความสามัคคีและพึ่งพาชุมชนมักช่วยให้ผ่านเหตุการณ์ได้ดีครับ",
        "ayutthaya": "สมัยอยุธยาเป็นเมืองท่าการค้านานาชาติที่มีระบบมูลนาย-ไพร่ และเรือสำเภาต่างชาติแวะเวียนมามาก การรอบคอบเรื่องการค้า กฎหมายบ้านเมือง และการผูกมิตรกับชุมชนจะช่วยชีวิตคุณได้มากครับ",
        "thonburi": "สมัยธนบุรีเป็นช่วงกอบกู้และฟื้นฟูบ้านเมืองหลังสงคราม เสบียงอาหารและความมั่นคงสำคัญที่สุด การช่วยเหลือกันในยามขาดแคลนและเตรียมเสบียงไว้ล่วงหน้าคือหัวใจของยุคนี้ครับ",
        "r1-r3": "สมัยรัตนโกสินทร์ตอนต้น (ร.1-ร.3) เป็นยุคสร้างพระนคร ขุดคลอง ค้าขายสำเภา และฟื้นฟูวรรณคดีศิลปวัฒนธรรม การเรียนรู้วิชาความรู้และขยันทำมาหากินจะเปิดโอกาสให้ก้าวหน้าครับ",
        "r4-r5": "สมัย ร.4-ร.5 เป็นยุคปฏิรูปประเทศให้ทันสมัย มีรถไฟ โทรเลข ไปรษณีย์ และการเลิกทาส การเปิดรับความรู้สมัยใหม่ควบคู่กับรักษารากเหง้าไทยจะช่วยให้ปรับตัวได้เร็วครับ",
        "r6-2540": "ช่วง ร.6 ถึง พ.ศ. 2540 เป็นยุคเปลี่ยนแปลงการปกครอง การศึกษาแผนใหม่ และเศรษฐกิจที่ผันผวน การวางแผนการเงินและติดตามข่าวสารบ้านเมืองจะช่วยประคองครอบครัวได้ดีครับ",
        "present-2569": "ยุคปัจจุบัน เป็นยุคดิจิทัลและสังคมข้อมูลข่าวสาร การตรวจสอบข้อเท็จจริง ดูแลสุขภาพ และใช้เทคโนโลยีอย่างเท่าทันจะช่วยให้ชีวิตสมดุลครับ"
      };

      var DAILY_FUN_EVENTS = [
        { eraPrefix: "sukhothai", sfx: "fest", text: "คุณแวะเดินตลาดปสานยามเช้า ได้กลิ่นข้าวต้มมัดร้อนๆ และลองเลือกซื้อถ้วยชามสังคโลกจากช่างปั้นฝีมือดี ชาวบ้านยิ้มแย้มทักทายอย่างเป็นกันเอง (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "sukhothai", sfx: "craft", text: "คุณนั่งชมช่างเผาเครื่องสังคโลกที่เตาทุเรียง ได้เรียนรู้วิธีเคลือบสีเขียวไข่กาและคัดแยกดินเหนียวริมแม่น้ำยมอย่างใกล้ชิด (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "sukhothai", sfx: "solemn", text: "ช่วงเย็นคุณเดินริมตระพังน้ำใส ฟังเสียงระฆังวัดและบทสนทนาของพระสงฆ์กับชาวบ้านเรื่องการเก็บกักน้ำไว้ใช้หน้าแล้ง (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "ayutthaya", sfx: "fish", text: "คุณพายเรือเลียบคลองรอบเกาะเมืองอยุธยา ผ่านเรือสำเภาต่างชาติที่ส่งกลิ่นเครื่องเทศหอมฟุ้ง และได้แลกเปลี่ยนขนมพื้นบ้านกับพ่อค้าริมน้ำอย่างสนุกสนาน (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "ayutthaya", sfx: "fest", text: "คุณแวะตลาดน้ำวัดพนัญเชิง ฟังพ่อค้าชาวจีนและโปรตุเกสเจรจาแลกเปลี่ยนผ้าไหมกับเครื่องลายคราม พร้อมชิมขนมฝอยทองสูตรใหม่ (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "ayutthaya", sfx: "craft", text: "คุณชมช่างตีเหล็กและช่างต่อเรือที่ย่านคลองสวนพลู ได้ฟังเพลงเรือโต้ตอบของชาวบ้านที่พายเรือขนข้าวเปลือกผ่านไปมา (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "thonburi", sfx: "farm", text: "คุณช่วยเพื่อนบ้านริมฝั่งแม่น้ำเจ้าพระยาตากปลาและทำสวนผลไม้ ช่วงเย็นนั่งล้อมวงฟังผู้เฒ่าเล่านิทานพื้นบ้านคลายความเหนื่อยล้า (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "thonburi", sfx: "fish", text: "คุณเดินตลาดริมคลองบางกอกใหญ่ เห็นผู้คนหลากหลายเชื้อชาติช่วยกันฟื้นฟูบ้านเมืองและแลกเปลี่ยนข้าวสารอาหารแห้งอย่างเอื้อเฟื้อ (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "thonburi", sfx: "craft", text: "คุณช่วยชาวบ้านซ่อมแซมท่าน้ำและศาลาวัดริมคลอง ได้เรียนรู้ภูมิปัญญาการผูกไม้ไผ่และการใช้ปูนหมักแบบโบราณ (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "r1-r3", sfx: "craft", text: "คุณเดินชมโรงละครและแวะชิมขนมไทยโบราณริมคลองรอบกรุง พร้อมฟังบทกลอนไพเราะจากนักเล่านิทานในตลาด (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "r1-r3", sfx: "solemn", text: "คุณแวะวัดพระเชตุพนฯ ฟังผู้รู้ช่วยอ่านจารึกตำรายาและโคลงโลกนิติที่ติดไว้ตามศาลารายอย่างเพลิดเพลิน (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "r1-r3", sfx: "fest", text: "ยามบ่ายคุณเดินย่านสำเพ็ง ได้กลิ่นชาจีนหอมกรุ่นและเห็นเรือสำเภาสินค้าเข้าเทียบท่าริมเจ้าพระยาอย่างคึกคัก (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "r4-r5", sfx: "telegraph", text: "คุณได้ลองนั่งรถรางและยืนฟังเสียงเคาะโทรเลขที่สถานีด้วยความตื่นตาตื่นใจ ผู้คนพูดคุยกันเรื่องหนังสือพิมพ์ฉบับใหม่กันอย่างคึกคัก (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "r4-r5", sfx: "fest", text: "คุณเดินถนนเจริญกรุงที่เพิ่งตัดใหม่ เห็นร้านถ่ายรูป โรงพิมพ์ และร้านขายยาสมัยใหม่เปิดเรียงรายควบคู่กับร้านขนมไทย (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "r4-r5", sfx: "choice", text: "คุณไปยืนรอรับจดหมายที่ไปรษณีย์กลางริมแม่น้ำ เห็นตราไปรษณียากรชุดแรกและได้คุยกับเสมียนเรื่องเส้นทางรถไฟสายใหม่ (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "r6-2540", sfx: "fest", text: "คุณแวะร้านกาแฟโบราณฟังละครวิทยุกับเพื่อนบ้าน แลกเปลี่ยนเรื่องเพลงลูกกรุงและข่าวกีฬาอย่างออกรส (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "r6-2540", sfx: "choice", text: "คุณเดินตลาดนัดสนามหลวงในวันหยุด ลองเลือกซื้อหนังสือมือสองและชิมน้ำแข็งไสหวานเย็นคลายร้อน (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "r6-2540", sfx: "telegraph", text: "คุณแวะห้องสมุดประชาชนใกล้บ้าน เปิดฟังแผ่นเสียงและอ่านข่าวเศรษฐกิจในหนังสือพิมพ์รายวันกับเพื่อนร่วมชุมชน (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "present", sfx: "choice", text: "คุณแวะคาเฟ่ชุมชนใกล้บ้าน ใช้แอปแผนที่นำทางคุยกับเพื่อนเรื่องหนังสือเสียงและประวัติศาสตร์ท้องถิ่นอย่างเพลิดเพลิน (สุขภาพ +3, ความรู้ +2)" },
        { eraPrefix: "present", sfx: "fest", text: "คุณร่วมงานนิทรรศการพิพิธภัณฑ์แบบสัมผัสได้ ลองฟังคำบรรยายเสียงและจับแบบจำลองโบราณวัตถุ 3 มิติร่วมกับเพื่อนๆ (สุขภาพ +2, ความรู้ +3)" },
        { eraPrefix: "present", sfx: "heal", text: "ช่วงเย็นคุณเดินออกกำลังกายในสวนสาธารณะชุมชน พร้อมฟังพอดแคสต์เรื่องประวัติศาสตร์ไทยและนวัตกรรมเพื่อการเข้าถึง (สุขภาพ +3, ความรู้ +2)" }
      ];
      var __dailyEventDeckIdx = {};

      function isBeginnerStoryMode() {
        var chk = document.getElementById("chk-beginner-story");
        return !chk || chk.checked;
      }

      safeBind("btn-history-hint", "click", function () {
        var panel = document.getElementById("beginner-hint-panel");
        var txt = document.getElementById("beginner-hint-text");
        var btn = document.getElementById("btn-history-hint");
        if (!panel || !txt) return;
        var ctxObj = (typeof getCurrentContextObj === "function") ? getCurrentContextObj() : null;
        var eid = ctxObj ? String(ctxObj.id || "") : "";
        var hint = "ในฉากนี้ไม่มีคำตอบที่บังคับเหมือนข้อสอบครับ ลองเลือกทางที่ตรงกับนิสัยตัวละครของคุณได้เลย แล้วเกมจะเล่าผลลัพธ์พร้อมเกร็ดความรู้สนุกๆ ให้ฟังครับ";
        if (state && state.mode === "war") {
          hint = "ในโหมดสงคราม สิ่งสำคัญคือรักษาความปลอดภัย เสบียง และดูแลคนรอบข้าง ลองฟังเสียงบรรยากาศและเลือกทางที่ลดความเสี่ยงให้มากที่สุดครับ";
        } else {
          for (var k in BEGINNER_ERA_HINTS) {
            if (eid.indexOf(k) === 0) { hint = BEGINNER_ERA_HINTS[k]; break; }
          }
        }
        var st = (state && state.stages) ? state.stages[state.stageIndex] : null;
        if (st && st.title) {
          hint = "ฉากปัจจุบัน: " + st.title + " — " + hint;
        }
        txt.textContent = hint;
        panel.classList.remove("hidden");
        if (btn) btn.setAttribute("aria-expanded", "true");
        AudioEngine.playCue("choice");
        announce("คำใบ้สำหรับมือใหม่: " + hint);
      });

      safeBind("btn-daily-fun-event", "click", function () {
        var ctxObj = (typeof getCurrentContextObj === "function") ? getCurrentContextObj() : null;
        var eid = ctxObj ? String(ctxObj.id || "") : "";
        var eraMatches = [];
        for (var i = 0; i < DAILY_FUN_EVENTS.length; i++) {
          if (eid.indexOf(DAILY_FUN_EVENTS[i].eraPrefix) === 0) eraMatches.push(DAILY_FUN_EVENTS[i]);
        }
        if (eraMatches.length === 0) eraMatches = DAILY_FUN_EVENTS;
        var deckKey = eraMatches[0].eraPrefix || "all";
        var curIdx = __dailyEventDeckIdx[deckKey] || 0;
        var picked = eraMatches[curIdx % eraMatches.length];
        __dailyEventDeckIdx[deckKey] = (curIdx + 1) % eraMatches.length;
        if (state) {
          state.health = Math.min(100, (state.health || 50) + 3);
          state.wisdom = (state.wisdom || 0) + 2;
          if (typeof updateStatusUI === "function") updateStatusUI();
          if (typeof saveAutoState === "function") saveAutoState();
        }
        var box = document.getElementById("random-event-box");
        var txt = document.getElementById("random-event-text");
        if (box && txt) {
          txt.textContent = picked.text;
          box.classList.remove("hidden");
        }
        AudioEngine.playActivitySound(picked.sfx || "fest");
        announce("เกร็ดชีวิตประจำวัน: " + picked.text);
      });

      var ALL_MP3_FILES = [
        "amb-sukhothai.mp3", "amb-ayutthaya.mp3", "amb-thonburi.mp3",
        "amb-rattanakosin-early.mp3", "amb-rattanakosin-modern.mp3",
        "amb-present.mp3", "amb-war.mp3", "amb-market.mp3",
        "sfx-choice.mp3", "sfx-win.mp3", "sfx-end.mp3", "sfx-artifact.mp3",
        "sfx-dice.mp3", "sfx-warp.mp3", "sfx-step.mp3", "sfx-farm.mp3",
        "sfx-fish.mp3", "sfx-craft.mp3", "sfx-heal.mp3", "sfx-fest.mp3",
        "sfx-war.mp3", "sfx-telegraph.mp3", "sfx-solemn.mp3", "sfx-era-select.mp3"
      ];

      function buildAdminDiagnosticReport(healthSummary) {
        var lines = [];
        lines.push("=== รายงานตรวจสุขภาพและบั๊กเกม THAI HISTORY v9.0 ===");
        lines.push("เวลาตรวจ: " + new Date().toLocaleString("th-TH"));
        lines.push("ลิงก์เว็บ: " + (typeof location !== "undefined" ? location.href : "unknown"));
        lines.push("อุปกรณ์/เบราว์เซอร์: " + (typeof navigator !== "undefined" ? navigator.userAgent : "unknown"));
        lines.push("สถานะอินเทอร์เน็ต: " + (typeof navigator !== "undefined" && navigator.onLine ? "ออนไลน์" : "ออฟไลน์"));
        lines.push("ระดับเสียงเกม: " + (AudioEngine && AudioEngine.getVolumePreset ? AudioEngine.getVolumePreset() : "low"));
        lines.push("โหมดมือใหม่ผ่อนคลาย: " + (isBeginnerStoryMode() ? "เปิด" : "ปิด"));
        if (healthSummary) lines.push("ผลตรวจสุขภาพล่าสุด: " + healthSummary);
        lines.push("");
        lines.push("--- บันทึกข้อผิดพลาด (Error Log: " + guardErrorLog.length + " รายการ) ---");
        if (!guardErrorLog.length) {
          lines.push("ไม่พบข้อผิดพลาดหรือบั๊กในระบบครับ (0 รายการ)");
        } else {
          for (var i = guardErrorLog.length - 1; i >= 0; i--) {
            var e = guardErrorLog[i];
            lines.push((guardErrorLog.length - i) + ". [" + (e.time || "") + "] บรรทัด " + (e.line || 0) + " คอลัมน์ " + (e.col || 0) + " | ไฟล์: " + (e.source || "index.html"));
            lines.push("   สาเหตุ: " + (e.reason || ""));
            if (e.screen || e.era) lines.push("   ตำแหน่งในเกม: หน้า " + (e.screen || "-") + " / ยุค " + (e.era || "-") + " / ฉากที่ " + (e.stage != null ? e.stage : "-"));
            if (e.stack) lines.push("   โค้ด/Stack: " + String(e.stack).replace(/\s+/g, " ").slice(0, 260));
          }
        }
        return lines.join("\n");
      }

      var lastHealthSummary = "";
      function refreshAdminReportBox() {
        var ta = document.getElementById("admin-report-text");
        if (ta) ta.value = buildAdminDiagnosticReport(lastHealthSummary);
      }

      function populateAdminJumpSelect() {
        var sel = document.getElementById("select-admin-jump-era");
        if (!sel || sel.options.length > 0) return;
        for (var ei = 0; ei < ERAS.length; ei++) {
          var era = ERAS[ei];
          for (var si = 0; si < era.subEras.length; si++) {
            var sub = era.subEras[si];
            var opt = document.createElement("option");
            opt.value = ei + ":" + si;
            opt.textContent = era.name + " - " + sub.name;
            sel.appendChild(opt);
          }
        }
      }

      function openAdminPanel() {
        var playEl = document.getElementById("screen-play");
        screenBeforeSub = (playEl && !playEl.classList.contains("hidden")) ? "screen-play" : "screen-start";
        populateAdminJumpSelect();
        refreshAdminReportBox();
        showScreen("screen-admin", "admin-heading");
        announce("เปิดศูนย์ผู้ดูแลระบบแล้ว");
      }

      var ADMIN_PIN_KEY = "th_history_admin_pin_v1";
      var ADMIN_PIN_HASH_KEY = "th_history_admin_pin_hash_v2";
      var ADMIN_IDLE_MS = 15 * 60 * 1000;
      var __adminUnlockedSession = false;
      var __adminLastActiveTs = 0;
      var __pinFailCount = 0;
      var __pinLockUntil = 0;

      function normalizeAdminPinDigits(raw) {
        return String(raw || "").trim().replace(/[๐-๙]/g, function (ch) {
          return String(ch.charCodeAt(0) - 0x0e50);
        });
      }

      function hashAdminPin(pinStr) {
        var s = "TH_HIST_SALT_v11_8::" + String(pinStr || "");
        var h1 = 0x811c9dc5;
        var h2 = 0x01000193;
        for (var i = 0; i < s.length; i++) {
          var ch = s.charCodeAt(i);
          h1 ^= ch;
          h1 = Math.imul(h1, 0x01000193);
          h2 ^= (ch + i * 31);
          h2 = Math.imul(h2, 0x85ebca6b);
        }
        return ((h1 >>> 0).toString(16).padStart(8, "0")) + ((h2 >>> 0).toString(16).padStart(8, "0"));
      }
      var DEFAULT_ADMIN_PIN_HASH = hashAdminPin("2569");

      function getAdminPinHash() {
        try {
          var storedHash = localStorage.getItem(ADMIN_PIN_HASH_KEY);
          if (storedHash && /^[0-9a-f]{16}$/.test(storedHash)) return storedHash;
          var legacy = localStorage.getItem(ADMIN_PIN_KEY);
          if (legacy && /^[0-9]{4}$/.test(legacy)) {
            var migrated = hashAdminPin(legacy);
            localStorage.setItem(ADMIN_PIN_HASH_KEY, migrated);
            localStorage.removeItem(ADMIN_PIN_KEY);
            return migrated;
          }
        } catch (e) {}
        return DEFAULT_ADMIN_PIN_HASH;
      }

      function isAdminSessionValid() {
        if (!__adminUnlockedSession) return false;
        if (__adminLastActiveTs && (Date.now() - __adminLastActiveTs > ADMIN_IDLE_MS)) {
          __adminUnlockedSession = false;
          return false;
        }
        __adminLastActiveTs = Date.now();
        return true;
      }

      function isAuthenticatedSuperAdmin() {
        try {
          if (typeof window.ThaiHistoryGetAdminSessionInfo === "function") {
            var info = window.ThaiHistoryGetAdminSessionInfo();
            if (info && info.isSuperAdmin) return true;
          }
        } catch (_) {}
        return false;
      }

      function requestOpenAdmin() {
        var playEl = document.getElementById("screen-play");
        screenBeforeSub = (playEl && !playEl.classList.contains("hidden")) ? "screen-play" : "screen-start";
        if (isAdminSessionValid() || isAuthenticatedSuperAdmin()) {
          __adminUnlockedSession = true;
          __adminLastActiveTs = Date.now();
          openAdminPanel();
          return;
        }
        var inp = document.getElementById("input-admin-pin");
        var err = document.getElementById("admin-pin-error");
        if (inp) inp.value = "";
        if (err) err.textContent = "";
        showScreen("screen-admin-pin", "admin-pin-heading");
        announce("กรุณาใส่รหัส PIN 4 หลัก แล้วกด Enter หรือปุ่มปลดล็อกเพื่อเข้าศูนย์ผู้ดูแลระบบครับ");
      }

      function returnFromAdminScreen(announceMsg) {
        var dest = screenBeforeSub || "screen-start";
        if (dest === "screen-start" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.closeHubSubPanel === "function") {
          showScreen("screen-start");
          var mainRoot = document.getElementById("main-menu-root");
          var hubStaff = document.getElementById("hub-sub-staff");
          if (hubStaff && !hubStaff.hidden && mainRoot && mainRoot.hidden) {
            window.ThaiHistoryNav.closeHubSubPanel(false);
          }
        } else {
          showScreen(dest);
        }
        if (announceMsg) announce(announceMsg);
      }

      window.ThaiHistoryOpenAdmin = requestOpenAdmin;
      window.__isAdminUnlocked = isAdminSessionValid;
      window.__setAdminPinHash = function (newPin4) {
        var cleanPin = normalizeAdminPinDigits(newPin4);
        if (!/^[0-9]{4}$/.test(cleanPin)) return false;
        try {
          localStorage.setItem(ADMIN_PIN_HASH_KEY, hashAdminPin(cleanPin));
          localStorage.removeItem(ADMIN_PIN_KEY);
          return true;
        } catch (e) { return false; }
      };

      function submitAdminPin() {
        var inp = document.getElementById("input-admin-pin");
        var err = document.getElementById("admin-pin-error");
        var now = Date.now();
        if (__pinLockUntil && now < __pinLockUntil) {
          var rem = Math.ceil((__pinLockUntil - now) / 1000);
          var lockMsg = "ใส่รหัสผิดเกินกำหนด ระบบล็อกชั่วคราวอีก " + rem + " วินาทีครับ";
          if (err) err.textContent = lockMsg;
          announce(lockMsg);
          return;
        }
        var typed = inp ? normalizeAdminPinDigits(inp.value) : "";
        if (/^[0-9]{4}$/.test(typed) && hashAdminPin(typed) === getAdminPinHash()) {
          __adminUnlockedSession = true;
          __adminLastActiveTs = Date.now();
          __pinFailCount = 0;
          __pinLockUntil = 0;
          if (err) err.textContent = "";
          if (inp) inp.value = "";
          openAdminPanel();
        } else {
          __pinFailCount++;
          if (__pinFailCount >= 5) {
            __pinLockUntil = Date.now() + 60000;
            __pinFailCount = 0;
            var msgLock = "ใส่รหัส PIN ผิดครบ 5 ครั้ง ระบบล็อกการเข้าสู่ระบบ 60 วินาทีเพื่อความปลอดภัยครับ";
            if (err) err.textContent = msgLock;
            announce(msgLock);
          } else {
            var left = 5 - __pinFailCount;
            var msgFail = "รหัส PIN ไม่ถูกต้องครับ (เหลือโอกาสลองอีก " + left + " ครั้ง)";
            if (err) err.textContent = msgFail;
            announce(msgFail);
          }
        }
      }

      safeBind("btn-admin-lock", "click", function () {
        __adminUnlockedSession = false;
        if (typeof window.__clearAdminAuthToken === "function") window.__clearAdminAuthToken();
        __adminLastActiveTs = 0;
        try { sessionStorage.removeItem("th_admin_secret_session"); } catch (e) {}
        returnFromAdminScreen("ล็อกและออกจากโหมดผู้ดูแลระบบเรียบร้อยแล้ว");
      });
      safeBind("btn-open-admin", "click", requestOpenAdmin);
      safeBind("btn-pin-back", "click", function () {
        returnFromAdminScreen("ปิดหน้ากรอกรหัสผู้ดูแลระบบ กลับสู่หน้าเดิมแล้ว");
      });
      safeBind("btn-pin-submit", "click", submitAdminPin);
      safeBind("input-admin-pin", "keydown", function (ev) {
        if (ev && ev.key === "Enter") {
          ev.preventDefault();
          submitAdminPin();
        }
      });
      safeBind("btn-admin-back", "click", function () {
        returnFromAdminScreen("กลับสู่หน้าเกมเรียบร้อยแล้ว");
      });

      document.addEventListener("keydown", function (ev) {
        if (ev && ev.altKey && ev.shiftKey && (ev.key === "D" || ev.key === "d")) {
          ev.preventDefault();
          requestOpenAdmin();
        }
      });

      safeBind("btn-admin-refresh-report", "click", function () {
        refreshAdminReportBox();
        announce("อัปเดตรายงานบั๊กล่าสุดแล้ว พบข้อผิดพลาด " + guardErrorLog.length + " รายการ");
      });

      safeBind("btn-admin-copy-report", "click", function () {
        refreshAdminReportBox();
        var ta = document.getElementById("admin-report-text");
        var text = ta ? ta.value : buildAdminDiagnosticReport(lastHealthSummary);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(text).then(function () {
            announce("คัดลอกรายงานบั๊กและสุขภาพระบบลงคลิปบอร์ดแล้ว นำไปวางส่งให้ผู้ช่วย AI ได้เลยครับ");
          }, function () {
            if (ta) { ta.focus(); ta.select(); }
            announce("กรุณากด Ctrl+C หรือแตะคัดลอกข้อความในช่องรายงานครับ");
          });
        } else {
          if (ta) { ta.focus(); ta.select(); }
          announce("เลือกข้อความรายงานให้แล้ว กดคัดลอกส่งให้ผู้ช่วย AI ได้เลยครับ");
        }
      });

      safeBind("btn-admin-clear-logs", "click", function () {
        try { var ra = window.THRealAudio || window.ThaiHistoryRealAudio; if (ra && typeof ra.playRealSfx === "function") ra.playRealSfx("garbage", { volume: 0.8 }); } catch (_) {}
        guardErrorLog = [];
        safeStorageRemove(BUG_LOG_STORAGE_KEY);
        refreshAdminReportBox();
        announce("ล้างบันทึกบั๊กเก่าเรียบร้อยแล้วครับ");
      });

      safeBind("btn-admin-test-amb", "click", function () {
        AudioEngine.startAmbientLoop("rural", "sukhothai-early");
        announce("กำลังทดสอบเสียงบรรยากาศ MP3 สมัยสุโขทัยครับ");
      });

      safeBind("btn-admin-test-sfx", "click", function () {
        AudioEngine.playCue("win");
        announce("กำลังทดสอบเสียงเอฟเฟกต์ MP3 ครับ");
      });

      safeBind("btn-admin-demo-boost", "click", function () {
        if (state) {
          state.health = 100;
          state.wealth = 100;
          state.wisdom = 100;
          state.reputation = 100;
          if (typeof updateStatusUI === "function") updateStatusUI();
          if (typeof saveAutoState === "function") saveAutoState();
          announce("เติมพลังและค่าสถานะเป็น 100 เต็มสำหรับโหมดสาธิตแล้วครับ");
        }
      });

      safeBind("btn-admin-jump-era", "click", function () {
        var sel = document.getElementById("select-admin-jump-era");
        if (!sel || !sel.value) return;
        var parts = sel.value.split(":");
        var ei = parseInt(parts[0], 10) || 0;
        var si = parseInt(parts[1], 10) || 0;
        if (elMode) elMode.value = "historical";
        if (elEra) { elEra.value = String(ei); populateSubEraOptions(); }
        if (elSubEra) { elSubEra.value = String(si); updateModeAndSubEraUI(); }
        var btnStart = document.getElementById("btn-start-life");
        if (btnStart) btnStart.click();
        announce("กระโดดเข้าสู่ยุคที่เลือกเรียบร้อยแล้วครับ");
      });

      safeBind("btn-admin-health", "click", function () {
        var out = document.getElementById("admin-health-output");
        if (out) out.textContent = "กำลังตรวจเช็กไฟล์เสียง 24 ไฟล์และระบบทั้งหมด กรุณารอสักครู่ครับ...";
        announce("กำลังตรวจสุขภาพระบบทั้งหมดครับ");
        var storageOk = false;
        try { localStorage.setItem("_th_hc", "1"); localStorage.removeItem("_th_hc"); storageOk = true; } catch (e) {}
        var loadMs = (typeof performance !== "undefined" && performance.now) ? Math.round(performance.now()) : 0;
        var checks = ALL_MP3_FILES.map(function (f) {
          if (typeof fetch !== "function") return Promise.resolve({ f: f, ok: false, skipped: true });
          return fetch("sounds/" + f, { method: "HEAD" }).then(function (r) {
            return { f: f, ok: r.ok };
          }, function () {
            return { f: f, ok: false };
          });
        });
        Promise.all(checks).then(function (results) {
          var okCount = 0;
          var missing = [];
          var skipped = results.some(function (x) { return x.skipped; });
          results.forEach(function (x) { if (x.ok) okCount++; else missing.push(x.f); });
          var soundMsg = skipped ? "ใช้เสียงสังเคราะห์สำรองอัตโนมัติ" : ("ไฟล์เสียง MP3 พร้อมใช้งาน " + okCount + "/" + ALL_MP3_FILES.length + " ไฟล์" + (missing.length ? " (ขาด: " + missing.slice(0, 5).join(", ") + ")" : " ครบ 100%"));
          lastHealthSummary = soundMsg + " | ความจำเบราว์เซอร์: " + (storageOk ? "ปกติ" : "ถูกจำกัด") + " | Error สะสม: " + guardErrorLog.length + " รายการ | เวลาเปิดหน้า: " + loadMs + " ms";
          if (out) out.textContent = lastHealthSummary;
          refreshAdminReportBox();
          announce("ตรวจสุขภาพเสร็จแล้ว: " + lastHealthSummary);
        });
      });

      window.ThaiHistoryGuard.openAdminPanel = openAdminPanel;
      window.ThaiHistoryGuard.buildAdminDiagnosticReport = buildAdminDiagnosticReport;
      window.ThaiHistoryGuard.recordDetailedBug = recordDetailedBug;

      applyVisualPrefs();
      checkAutoSaveBanner();

      // =========================================================================
      // v9.0 MAJOR CLASSROOM & EXECUTIVE UPGRADE ENGINE
      // 1) Clean Focus Mode  2) Teacher 50-Min Mode & Era Guide
      // 3) OBEC 4-Tier Rubric & Anonymized AAR  4) Built-in Thai TTS Narrator
      // 5) PDPA & Audio Copyright Screen  6) 12-Era Mastery Tracker
      // =========================================================================

      // --- 1. Clean Focus Mode ---
      var FOCUS_MODE_KEY = "th_history_focus_mode_v1";
      window.__setFocusMode = function (enabled, silent) {
        var playEl = document.getElementById("screen-play");
        var btn = document.getElementById("btn-toggle-focus-mode");
        var isOn = !!enabled;
        if (playEl) {
          if (isOn) playEl.classList.add("focus-mode-active");
          else playEl.classList.remove("focus-mode-active");
        }
        if (btn) {
          btn.setAttribute("aria-pressed", isOn ? "true" : "false");
          btn.textContent = isOn ? "แสดงเมนูเสริม (F)" : "ซ่อนเมนูเสริม (F)";
        }
        try { localStorage.setItem(FOCUS_MODE_KEY, isOn ? "1" : "0"); } catch (e) {}
        if (!silent) {
          announce(isOn
            ? "ซ่อนเมนูเสริมแล้ว เล่นเนื้อเรื่องได้กระชับขึ้น"
            : "แสดงเมนูเสริมครบทั้ง 5 หมวดแล้ว");
        }
      };

      (function initFocusModeFromStorage() {
        try {
          var saved = localStorage.getItem(FOCUS_MODE_KEY);
          window.__setFocusMode(saved !== "0", true);
        } catch (e) {
          window.__setFocusMode(true, true);
        }
      })();

      safeBind("btn-toggle-focus-mode", "click", function () {
        var playEl = document.getElementById("screen-play");
        var currentlyOn = playEl && playEl.classList.contains("focus-mode-active");
        window.__setFocusMode(!currentlyOn, false);
      });

      // --- 2. Built-in Thai TTS Narrator (Opt-in, VoiceOver/NVDA safe) ---
      var __ttsSpeaking = false;
      function updateTtsButtonUI(speaking) {
        __ttsSpeaking = !!speaking;
        var btn = document.getElementById("btn-read-aloud");
        if (btn) {
          btn.setAttribute("aria-pressed", __ttsSpeaking ? "true" : "false");
          btn.textContent = __ttsSpeaking ? "หยุดอ่านออกเสียง (L)" : "อ่านเนื้อเรื่องออกเสียง (L)";
        }
      }

      window.__stopThaiNarrator = function (silent) {
        try {
          if (typeof window !== "undefined" && window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") {
            window.speechSynthesis.cancel();
          }
        } catch (e) {}
        var wasSpeaking = __ttsSpeaking;
        updateTtsButtonUI(false);
        if (!silent && wasSpeaking) announce("หยุดอ่านเนื้อเรื่องออกเสียงแล้ว");
      };

      safeBind("btn-read-aloud", "click", function () {
        if (__ttsSpeaking) {
          window.__stopThaiNarrator(false);
          return;
        }
        if (typeof window === "undefined" || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
          announce("เบราว์เซอร์นี้ไม่รองรับเสียงสังเคราะห์อ่านอัตโนมัติ คุณสามารถใช้ VoiceOver หรือ NVDA อ่านเนื้อเรื่องได้ตามปกติครับ");
          return;
        }
        var titleTxt = (document.getElementById("scene-title") || {}).textContent || "";
        var narTxt = (document.getElementById("scene-narrative") || {}).textContent || "";
        var newsTxt = (document.getElementById("scene-news") || {}).textContent || "";
        var fullText = [titleTxt, narTxt, newsTxt].filter(function (s) { return s && s.trim(); }).join(" ... ");
        if (!fullText) {
          announce("ยังไม่มีเนื้อเรื่องในฉากนี้ให้อ่านครับ");
          return;
        }
        try {
          window.speechSynthesis.cancel();
          var utt = new SpeechSynthesisUtterance(fullText);
          utt.lang = "th-TH";
          var syncedRate = (typeof window.thGetTtsRate === "function") ? Number(window.thGetTtsRate()) : 1.0;
          if (!isFinite(syncedRate) || syncedRate < 0.5 || syncedRate > 2.0) syncedRate = 1.0;
          utt.rate = syncedRate;
          if (window.AudioEngine && typeof window.AudioEngine.duckMusic === "function") {
            window.AudioEngine.duckMusic(2200, 0.25);
          }
          utt.onend = function () { updateTtsButtonUI(false); };
          utt.onerror = function () { updateTtsButtonUI(false); };
          updateTtsButtonUI(true);
          window.speechSynthesis.speak(utt);
        } catch (e) {
          updateTtsButtonUI(false);
          announce("ไม่สามารถเริ่มเสียงอ่านอัตโนมัติได้ในขณะนี้");
        }
      });

      // --- 3. Teacher Social Studies 50-Minute Classroom Mode & 12-Era Guide ---
      var TEACHER_ERA_GUIDES = window.TH_LORE.TEACHER_ERA_GUIDES;

      function renderTeacherEraGuide(eraId) {
        var box = document.getElementById("teacher-guide-content");
        if (!box) return;
        var g = TEACHER_ERA_GUIDES[eraId] || TEACHER_ERA_GUIDES["sukhothai-early"];
        box.innerHTML =
          "<p><strong>ยุคสมัย:</strong> " + g.name + "</p>" +
          "<p><strong>ตัวชี้วัดหลักสูตร:</strong> " + g.standard + "</p>" +
          "<p><strong>คำถาม Active Learning:</strong></p>" +
          "<ul class='clean-list'><li>" + g.questions[0] + "</li><li>" + g.questions[1] + "</li></ul>" +
          "<p><strong>แนวทางห้องเรียนรวม (UDL 3.0):</strong> " + g.udl + "</p>" +
          "<p><strong>สคริปต์กล่าวนำสำหรับครู:</strong> " + g.script + "</p>";
      }

      var teacherTimerSeconds = 50 * 60;
      var teacherTimerEndTs = null;
      var teacherTimerInterval = null;
      var teacherAlerted10 = false;
      var teacherAlerted5 = false;

      function formatTimerMMSS(sec) {
        var s = Math.max(0, sec);
        var mm = Math.floor(s / 60);
        var ss = s % 60;
        return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
      }

      function updateTeacherTimerUI(phaseText) {
        var disp = document.getElementById("teacher-timer-display");
        var ph = document.getElementById("teacher-timer-phase");
        if (disp) disp.textContent = formatTimerMMSS(teacherTimerSeconds);
        if (ph && phaseText) ph.textContent = phaseText;
      }

      function stopTeacherTimer() {
        if (teacherTimerInterval) {
          clearInterval(teacherTimerInterval);
          teacherTimerInterval = null;
        }
      }

      function tickTeacherTimer() {
        if (!teacherTimerEndTs) return;
        teacherTimerSeconds = Math.max(0, Math.ceil((teacherTimerEndTs - Date.now()) / 1000));
        var phase = "สถานะ: กำลังจับเวลาคาบเรียน 50 นาที";
        if (teacherTimerSeconds <= 0) {
          stopTeacherTimer();
          teacherTimerEndTs = null;
          phase = "หมดเวลาคาบเรียน 50 นาทีเรียบร้อยแล้ว";
          AudioEngine.playCue("end");
          announce("หมดเวลาคาบเรียน 50 นาทีเรียบร้อยแล้วครับ");
        } else if (teacherTimerSeconds <= 300 && !teacherAlerted5) {
          teacherAlerted5 = true;
          teacherAlerted10 = true;
          phase = "แจ้งเตือน (เหลือ 5 นาที): ให้นักเรียนทำแบบทดสอบท้ายเกมและคัดลอกใบประเมิน OBEC Rubric";
          AudioEngine.playCue("win");
          announce("เหลือเวลาคาบเรียน 5 นาทีสุดท้ายครับ ให้นักเรียนทำแบบทดสอบท้ายเกมและส่งรหัสสรุปผล");
        } else if (teacherTimerSeconds <= 600 && !teacherAlerted10) {
          teacherAlerted10 = true;
          phase = "แจ้งเตือน (เหลือ 10 นาที): เข้าสู่ช่วงสรุปและอภิปราย Active Learning";
          AudioEngine.playCue("win");
          announce("เหลือเวลาคาบเรียน 10 นาทีครับ แนะนำเข้าสู่ช่วงสรุปและอภิปรายร่วมกัน");
        }
        updateTeacherTimerUI(phase);
      }
      window.__syncTeacherTimerAfterWake = tickTeacherTimer;

      safeBind("btn-timer-start", "click", function () {
        if (teacherTimerInterval) return;
        if (teacherTimerSeconds <= 0) {
          teacherTimerSeconds = 50 * 60;
          teacherAlerted10 = false;
          teacherAlerted5 = false;
        }
        teacherTimerEndTs = Date.now() + (teacherTimerSeconds * 1000);
        updateTeacherTimerUI("สถานะ: กำลังจับเวลาคาบเรียน 50 นาที");
        announce("เริ่มจับเวลาคาบเรียน 50 นาทีแล้ว ระบบจะแจ้งเตือนเมื่อเหลือ 10 นาที และ 5 นาทีสุดท้าย");
        AudioEngine.playCue("choice");
        teacherTimerInterval = setInterval(tickTeacherTimer, 1000);
      });

      safeBind("btn-timer-pause", "click", function () {
        if (teacherTimerEndTs) teacherTimerSeconds = Math.max(0, Math.ceil((teacherTimerEndTs - Date.now()) / 1000));
        teacherTimerEndTs = null;
        stopTeacherTimer();
        updateTeacherTimerUI("สถานะ: พักเวลาชั่วคราวที่ " + formatTimerMMSS(teacherTimerSeconds));
        announce("พักตัวจับเวลาคาบเรียนที่ " + formatTimerMMSS(teacherTimerSeconds));
      });

      safeBind("btn-timer-reset", "click", function () {
        teacherTimerEndTs = null;
        stopTeacherTimer();
        teacherTimerSeconds = 50 * 60;
        teacherAlerted10 = false;
        teacherAlerted5 = false;
        updateTeacherTimerUI("สถานะ: รีเซ็ตพร้อมเริ่มคาบเรียน 50 นาทีใหม่");
        announce("รีเซ็ตตัวจับเวลาคาบเรียนกลับเป็น 50 นาทีแล้ว");
      });

      safeBind("btn-timer-test-alert", "click", function () {
        AudioEngine.playCue("win");
        updateTeacherTimerUI("ทดสอบแจ้งเตือน: เหลือ 5 นาทีสุดท้าย (Exit Ticket & OBEC Rubric)");
        announce("ทดสอบเสียงแจ้งเตือน 5 นาทีสุดท้าย ให้นักเรียนทำแบบทดสอบท้ายเกมและคัดลอกใบประเมินส่งครูครับ");
      });

      safeBind("select-teacher-era", "change", function () {
        renderTeacherEraGuide(this.value);
        announce("เปลี่ยนคู่มือครูเป็นยุค " + (TEACHER_ERA_GUIDES[this.value] ? TEACHER_ERA_GUIDES[this.value].name : this.value));
      });

      safeBind("btn-copy-teacher-guide", "click", function () {
        var sel = document.getElementById("select-teacher-era");
        var g = TEACHER_ERA_GUIDES[sel ? sel.value : "sukhothai-early"] || TEACHER_ERA_GUIDES["sukhothai-early"];
        var txt = [
          "คู่มือครูสังคมศึกษา (เกม THAI HISTORY – LIFE THROUGH TIME v9.0)",
          "ยุคสมัย: " + g.name,
          "ตัวชี้วัดหลักสูตร: " + g.standard,
          "คำถาม Active Learning:",
          g.questions[0],
          g.questions[1],
          "แนวทางห้องเรียนรวม UDL 3.0: " + g.udl,
          "สคริปต์กล่าวนำ: " + g.script
        ].join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            announce("คัดลอกคู่มือครูประจำยุคนี้ลงคลิปบอร์ดเรียบร้อยแล้ว");
          }).catch(function () {
            announce("ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกข้อความจากหน้าจอนี้");
          });
        } else {
          announce("เตรียมข้อความคู่มือครูเรียบร้อยแล้ว");
        }
      });

      function openTeacherModeScreen() {
        screenBeforeSub = document.getElementById("screen-play").classList.contains("hidden") ? "screen-start" : "screen-play";
        var sel = document.getElementById("select-teacher-era");
        renderTeacherEraGuide(sel ? sel.value : "sukhothai-early");
        showScreen("screen-teacher-mode", "teacher-heading");
        announce("เปิดโหมดครูสังคมศึกษา แผนสอน 50 นาที และตัวจับเวลาคาบเรียนแล้ว");
      }
      safeBind("btn-open-teacher-mode", "click", openTeacherModeScreen);
      safeBind("btn-open-teacher-drawer", "click", openTeacherModeScreen);
      safeBind("btn-teacher-back", "click", function () {
        showScreen(screenBeforeSub || "screen-start");
      });

      // --- 4. PDPA Privacy & Audio Copyright Screen ---
      safeBind("btn-open-pdpa", "click", function () {
        screenBeforeSub = document.getElementById("screen-play").classList.contains("hidden") ? "screen-start" : "screen-play";
        showScreen("screen-pdpa-license", "pdpa-heading");
        announce("เปิดหน้านโยบายความเป็นส่วนตัว PDPA และลิขสิทธิ์เสียงแล้ว");
      });
      safeBind("btn-pdpa-back", "click", function () {
        showScreen(screenBeforeSub || "screen-start");
      });

      // --- 5. 12-Era Mastery Tracker & Automatic 4-Tier OBEC Rubric ---
      var MASTERY_STORAGE_KEY = "th_history_mastery_v1";
      var ALL_12_SUB_ERAS = [
        "sukhothai-early", "sukhothai-mid", "sukhothai-late",
        "ayutthaya-early", "ayutthaya-mid-trailok", "ayutthaya-mid-narai", "ayutthaya-late",
        "thonburi", "r1-r3", "r4-r5", "r6-2540", "present-2569"
      ];

      function loadMasteryList() {
        try {
          var raw = localStorage.getItem(MASTERY_STORAGE_KEY);
          var arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
      }

      function saveMasteryEra(subEraId) {
        var list = loadMasteryList();
        if (ALL_12_SUB_ERAS.indexOf(subEraId) !== -1 && list.indexOf(subEraId) === -1) {
          list.push(subEraId);
          try { localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
        }
        return list;
      }

      function updateMasteryStartUI() {
        var list = loadMasteryList();
        var count = list.length;
        var pct = Math.round((count / ALL_12_SUB_ERAS.length) * 100);
        var txtEl = document.getElementById("mastery-progress-text");
        var fillEl = document.getElementById("mastery-bar-fill");
        if (txtEl) {
          txtEl.textContent = "ความก้าวหน้าการพิชิตประวัติศาสตร์ไทย: พิชิตแล้ว " + count + " จาก 12 ยุคสมัย (" + pct + "%)";
        }
        if (fillEl) fillEl.style.width = pct + "%";
      }
      updateMasteryStartUI();

      function calcObecTier(scoreVal) {
        if (scoreVal >= 80) return "ดีเยี่ยม (ระดับ 4)";
        if (scoreVal >= 65) return "ดี (ระดับ 3)";
        if (scoreVal >= 50) return "พอใช้ (ระดับ 2)";
        return "ปรับปรุง (ระดับ 1)";
      }

      var __lastObecReport = null;
      window.__updateSummaryV716 = function (ctxObj, totalScore, endingTitle) {
        var subId = ctxObj && ctxObj.id ? String(ctxObj.id) : "";
        var masteryList = saveMasteryEra(subId);
        updateMasteryStartUI();

        var kScore = Math.min(100, Math.round((state.wisdom || 0) * 1.1 + (state.evidenceCheckedCount || 0) * 8));
        var pScore = Math.min(100, Math.round(((state.health || 0) + Math.min(100, state.wealth || 0) + (state.supplies || 0)) / 3 + (state.missionsDone || 0) * 6));
        var aScore = Math.min(100, Math.round(((state.reputation || 0) + (state.bond || 0)) / 2 + (state.npcTalkedCount || 0) * 6));

        var kTier = calcObecTier(kScore);
        var pTier = calcObecTier(pScore);
        var aTier = calcObecTier(aScore);

        var mastEl = document.getElementById("summary-mastery-text");
        if (mastEl) {
          mastEl.textContent = "สถิติสะสมของคุณ: พิชิตประวัติศาสตร์ไทยแล้ว " + masteryList.length + " จาก 12 ยุคสมัย";
        }

        var listEl = document.getElementById("obec-rubric-list");
        if (listEl) {
          listEl.innerHTML =
            "<li><strong>ด้านความรู้ (K - Knowledge):</strong> " + kTier + " (คะแนนประเมิน " + kScore + "/100 จากปัญญาและการตรวจแฟ้มหลักฐาน)</li>" +
            "<li><strong>ด้านทักษะกระบวนการคิดและตัดสินใจ (P - Process):</strong> " + pTier + " (คะแนนประเมิน " + pScore + "/100 จากการบริหารชีวิตและภารกิจ)</li>" +
            "<li><strong>ด้านคุณลักษณะและจิตสาธารณะ (A - Attitude):</strong> " + aTier + " (คะแนนประเมิน " + aScore + "/100 จากชื่อเสียง ความสัมพันธ์ และการสื่อสาร)</li>";
        }

        __lastObecReport = {
          eraName: (ctxObj && ctxObj.name) ? ctxObj.name : "ประวัติศาสตร์ไทย",
          endingTitle: endingTitle || "-",
          totalScore: totalScore || 0,
          kTier: kTier, kScore: kScore,
          pTier: pTier, pScore: pScore,
          aTier: aTier, aScore: aScore,
          masteryCount: masteryList.length
        };
      };

      safeBind("btn-copy-obec-aar", "click", function () {
        var codeInput = document.getElementById("input-student-code");
        var stCode = (codeInput && codeInput.value.trim()) ? codeInput.value.trim() : "ไม่ระบุรหัส (ผู้เรียนทั่วไป)";
        var rep = __lastObecReport || {
          eraName: "ประวัติศาสตร์ไทย", endingTitle: "-", totalScore: 0,
          kTier: "พอใช้ (ระดับ 2)", kScore: 50, pTier: "พอใช้ (ระดับ 2)", pScore: 50,
          aTier: "พอใช้ (ระดับ 2)", aScore: 50, masteryCount: loadMasteryList().length
        };
        var outText = [
          "ใบสรุปผลการเรียนรู้และประเมิน OBEC Rubric (PDPA Safe)",
          "เกม: THAI HISTORY – LIFE THROUGH TIME (v9.0)",
          "รหัสผู้เรียน (ไม่ระบุชื่อจริง): " + stCode,
          "ยุคสมัยที่เล่น: " + rep.eraName,
          "ฉากจบที่ได้: " + rep.endingTitle + " (คะแนนรวม " + rep.totalScore + ")",
          "ประเมินด้านความรู้ (K): " + rep.kTier + " (" + rep.kScore + "/100)",
          "ประเมินด้านกระบวนการคิด (P): " + rep.pTier + " (" + rep.pScore + "/100)",
          "ประเมินด้านเจตคติและพลเมือง (A): " + rep.aTier + " (" + rep.aScore + "/100)",
          "ความก้าวหน้าสะสม: พิชิตแล้ว " + rep.masteryCount + " จาก 12 ยุคสมัย"
        ].join("\n");
        var statusEl = document.getElementById("obec-copy-status");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(outText).then(function () {
            if (statusEl) statusEl.textContent = "คัดลอกใบประเมิน OBEC Rubric สำหรับ " + stCode + " เรียบร้อยแล้ว";
            announce("คัดลอกใบประเมิน OBEC Rubric และ AAR สำหรับ " + stCode + " เรียบร้อยแล้ว");
          }).catch(function () {
            if (statusEl) statusEl.textContent = "พร้อมส่งข้อมูล (เบราว์เซอร์จำกัดการคัดลอกอัตโนมัติ)";
            announce("เตรียมใบประเมิน OBEC Rubric เรียบร้อยแล้ว");
          });
        } else {
          if (statusEl) statusEl.textContent = "เตรียมใบประเมิน OBEC Rubric สำหรับ " + stCode + " เรียบร้อยแล้ว";
          announce("เตรียมใบประเมิน OBEC Rubric เรียบร้อยแล้ว");
        }
      });

      // =========================================================================
      // v19.1.0 PRIVACY-SAFE LOCAL USAGE STATS ENGINE (Zero external trackers)
      // =========================================================================
      var ANALYTICS_LOCAL_KEY = "th_history_analytics_local_v1";

      function loadLocalStats() {
        var base = {
          page_visit: 0,
          play_quick: 0,
          play_custom: 0,
          open_teacher_mode: 0,
          use_hint: 0,
          use_tts: 0,
          finish_game: 0,
          copy_obec_aar: 0
        };
        try {
          var raw = localStorage.getItem(ANALYTICS_LOCAL_KEY);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
              for (var k in base) {
                if (typeof parsed[k] === "number" && parsed[k] >= 0) base[k] = parsed[k];
              }
            }
          }
        } catch (e) {}
        return base;
      }

      function saveLocalStats(obj) {
        try { localStorage.setItem(ANALYTICS_LOCAL_KEY, JSON.stringify(obj)); } catch (e) {}
      }

      function trackEvent(eventName) {
        var stats = loadLocalStats();
        if (typeof stats[eventName] === "number") {
          stats[eventName] += 1;
          saveLocalStats(stats);
        }
        renderAdminAnalyticsUI();
      }

      function buildAdminStatsText() {
        var st = loadLocalStats();
        return [
          "สถิติการใช้งานบนเครื่องนี้ (v30.0.0):",
          "เปิดหน้าเกม: " + st.page_visit + " ครั้ง | เริ่มเล่นทันที: " + st.play_quick + " ครั้ง | เล่นแบบตั้งค่าเอง: " + st.play_custom + " ครั้ง",
          "เปิดโหมดครู 50 นาที: " + st.open_teacher_mode + " ครั้ง | ขอคำใบ้: " + st.use_hint + " ครั้ง | อ่านออกเสียง: " + st.use_tts + " ครั้ง",
          "เล่นจบถึงหน้าสรุป: " + st.finish_game + " รอบ | คัดลอกใบประเมิน OBEC: " + st.copy_obec_aar + " ครั้ง"
        ].join("\n");
      }

      function renderAdminAnalyticsUI() {
        var sumEl = document.getElementById("admin-stats-summary");
        if (sumEl) sumEl.textContent = buildAdminStatsText().replace(/\n/g, " | ");
      }

      window.ThaiHistoryAnalytics = {
        track: trackEvent,
        getLocalStats: loadLocalStats
      };

      setTimeout(function () {
        trackEvent("page_visit");
      }, 150);

      safeBind("btn-quick-play", "click", function () { trackEvent("play_quick"); });
      safeBind("btn-start-life", "click", function () { trackEvent("play_custom"); });
      safeBind("btn-open-teacher-mode", "click", function () { trackEvent("open_teacher_mode"); });
      safeBind("btn-history-hint", "click", function () { trackEvent("use_hint"); });
      safeBind("btn-read-aloud", "click", function () { trackEvent("use_tts"); });
      safeBind("btn-copy-obec-aar", "click", function () { trackEvent("copy_obec_aar"); });

      var __origUpdateSummaryV716 = window.__updateSummaryV716;
      window.__updateSummaryV716 = function (ctxObj, totalScore, endingTitle) {
        if (typeof __origUpdateSummaryV716 === "function") __origUpdateSummaryV716(ctxObj, totalScore, endingTitle);
        trackEvent("finish_game");
      };

      safeBind("btn-admin-copy-stats", "click", function () {
        var txt = buildAdminStatsText();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            announce("คัดลอกสรุปสถิติผู้เล่นและคลิกเรียบร้อยแล้ว");
          }).catch(function () {
            announce("ไม่สามารถคัดลอกอัตโนมัติได้");
          });
        } else {
          announce("เตรียมข้อความสรุปสถิติเรียบร้อยแล้ว");
        }
      });

      safeBind("btn-admin-reset-stats", "click", function () {
        try { var ra = window.THRealAudio || window.ThaiHistoryRealAudio; if (ra && typeof ra.playRealSfx === "function") ra.playRealSfx("garbage", { volume: 0.8 }); } catch (_) {}
        try { localStorage.removeItem(ANALYTICS_LOCAL_KEY); } catch (e) {}
        renderAdminAnalyticsUI();
        announce("ล้างสถิติการใช้งานบนเครื่องนี้เรียบร้อยแล้ว");
      });

      // --- Online / Offline Resilience Guard ---
      function updateNetworkBanner(isOnline) {
        var banner = document.getElementById("network-status-banner");
        if (!banner) return;
        if (isOnline) {
          banner.classList.add("hidden");
          banner.hidden = true;
          banner.setAttribute("aria-hidden", "true");
          banner.textContent = "";
        } else {
          banner.textContent = "ขาดการเชื่อมต่ออินเทอร์เน็ตชั่วคราว กรุณาตรวจสอบสัญญาณเน็ตเพื่อซิงก์ข้อมูลกับเซิร์ฟเวอร์ออนไลน์ครับ";
          banner.hidden = false;
          banner.removeAttribute("aria-hidden");
          banner.classList.remove("hidden");
        }
      }
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("offline", function () {
          updateNetworkBanner(false);
          announce("ขาดการเชื่อมต่ออินเทอร์เน็ตชั่วคราว เมื่อสัญญาณกลับมาเกมจะซิงก์ข้อมูลขึ้นเซิร์ฟเวอร์ให้อัตโนมัติครับ");
        });
        window.addEventListener("online", function () {
          updateNetworkBanner(true);
          announce("กลับมาเชื่อมต่ออินเทอร์เน็ตเรียบร้อยแล้ว");
        });
      }

      // === v9.0 Modular Boot Complete, Live Speed Meter & AR Seminar 1-Tap Demo ===
      var bootBanner = document.getElementById("v8-boot-status");
      if (bootBanner) bootBanner.classList.add("hidden");

      var bootMs = (typeof performance !== "undefined" && performance.now) ? Math.round(performance.now()) : 0;
      var speedEl = document.getElementById("admin-v8-speed");
      if (speedEl) {
        speedEl.textContent = "ระบบโหลดเร็ว v30.0.0 (แยก 5 ส่วนทำงานอิสระ) | เวลาบูตเครื่องยนต์: " + bootMs + " ms | แคช CSS/JS อิสระบนมือถือและคอม";
      }

      safeBind("btn-admin-ar-demo", "click", function () {
        elMode.value = "historical";
        updateModeAndSubEraUI();
        if (typeof window.__setFocusMode === "function") window.__setFocusMode(true, true);
        startLife(false);
        if (state) {
          state.health = 100;
          state.wealth = 100;
          state.wisdom = 100;
          state.reputation = 100;
          if (typeof updateStatusUI === "function") updateStatusUI();
          if (typeof saveAutoState === "function") saveAutoState();
        }
        announce("เปิดโหมดสาธิตนำเสนออาจารย์พร้อมเล่นแล้ว");
      });

      // =========================================================================
      // v9.0 GAME OPERATIONS (RESTART, CLEAR CACHE/JUNK, FACTORY RESET, PIN)
      // AND 3 GAMES-FOR-ALL STYLE THAI HISTORY MINI-GAMES
      // =========================================================================

      function restartCurrentGameClean(goHome) {
        if (typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true);
        try { AudioEngine.stopAll(); } catch (e) {}
        try { localStorage.removeItem("th_life_autosave_v56"); } catch (e) {}
        if (goHome) {
          checkAutoSaveBanner();
          showScreen("screen-start", "start-heading");
          announce("รีสตาร์ทเกมกลับหน้าหลักเรียบร้อยแล้ว");
        } else {
          startLife(false);
          announce("เริ่มรอบใหม่เรียบร้อยแล้ว");
        }
      }

      function clearCacheAndJunkOnly() {
        try { var ra = window.THRealAudio || window.ThaiHistoryRealAudio; if (ra && typeof ra.playRealSfx === "function") ra.playRealSfx("garbage", { volume: 0.85 }); } catch (_) {}
        if (typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true);
        try { AudioEngine.stopAll(); } catch (e) {}
        try { localStorage.removeItem("th_history_bug_logs_v1"); } catch (e) {}
        try { localStorage.removeItem("th_life_autosave_v56"); } catch (e) {}
        if (Array.isArray(guardErrorLog)) guardErrorLog.length = 0;
        refreshAdminReportBox();
        checkAutoSaveBanner();
        var ops = document.getElementById("admin-ops-status");
        if (ops) ops.textContent = "ล้างแคช บันทึก Error และเซฟค้างเรียบร้อยแล้ว (ข้อมูลพิชิต 12 ยุคและรหัส PIN ยังอยู่ครบ)";
        announce("ล้างแคชและขยะระบบเรียบร้อยแล้วครับ");
      }

      safeBind("btn-restart-run", "click", function () {
        restartCurrentGameClean(false);
      });
      safeBind("btn-quick-clear-cache", "click", function () {
        clearCacheAndJunkOnly();
      });
      safeBind("btn-admin-restart-game", "click", function () {
        try { var ra = window.THRealAudio || window.ThaiHistoryRealAudio; if (ra && typeof ra.playRealSfx === "function") ra.playRealSfx("restart", { volume: 0.85 }); } catch (_) {}
        restartCurrentGameClean(true);
      });
      safeBind("btn-admin-clear-junk", "click", clearCacheAndJunkOnly);

      var __factoryResetArmed = false;
      safeBind("btn-admin-factory-reset", "click", function () {
        try { var ra = window.THRealAudio || window.ThaiHistoryRealAudio; if (ra && typeof ra.playRealSfx === "function") ra.playRealSfx("garbage", { volume: 0.85 }); } catch (_) {}
        var btn = document.getElementById("btn-admin-factory-reset");
        var ops = document.getElementById("admin-ops-status");
        if (!__factoryResetArmed) {
          __factoryResetArmed = true;
          if (btn) btn.textContent = "กดอีกครั้งเพื่อยืนยันลบข้อมูลทั้งหมด";
          if (ops) ops.textContent = "คำเตือน: กดปุ่มรีเซ็ตซ้ำอีกครั้งภายใน 10 วินาทีเพื่อยืนยันการล้างข้อมูลทั้งหมด";
          announce("กดปุ่มรีเซ็ตซ้ำอีกครั้งเพื่อยืนยันการล้างข้อมูลทั้งหมด");
          setTimeout(function () {
            __factoryResetArmed = false;
            if (btn) btn.textContent = "รีเซ็ตข้อมูลทั้งหมด (กดยืนยัน 2 ครั้ง)";
          }, 10000);
          return;
        }
        __factoryResetArmed = false;
        try { localStorage.clear(); } catch (e) {}
        updateMasteryStartUI();
        checkAutoSaveBanner();
        if (btn) btn.textContent = "รีเซ็ตข้อมูลทั้งหมด (กดยืนยัน 2 ครั้ง)";
        if (ops) ops.textContent = "รีเซ็ตข้อมูลทั้งหมดเรียบร้อยแล้ว กลับสู่ค่าเริ่มต้น";
        announce("รีเซ็ตข้อมูลทั้งหมดกลับสู่ค่าเริ่มต้นเรียบร้อยแล้ว");
      });

      safeBind("btn-admin-save-pin", "click", function () {
        var inp = document.getElementById("input-admin-new-pin");
        var ops = document.getElementById("admin-ops-status");
        var val = inp ? String(inp.value || "").trim() : "";
        if (!/^[0-9]{4}$/.test(val)) {
          if (ops) ops.textContent = "กรุณาใส่ตัวเลข 4 หลักเท่านั้นครับ";
          announce("กรุณาใส่รหัส PIN เป็นตัวเลข 4 หลักเท่านั้นครับ");
          return;
        }
        try { window.__setAdminPinHash(val); } catch (e) {}
        if (inp) inp.value = "";
        if (ops) ops.textContent = "เปลี่ยนรหัส PIN ผู้ดูแลระบบเรียบร้อยแล้ว";
        announce("บันทึกรหัส PIN ใหม่เรียบร้อยแล้ว");
      });

      // --- 3 GAMES-FOR-ALL STYLE THAI HISTORY MINI-GAMES ---
      var MG_BEST_KEY = "th_history_minigame_best_v1";
      function getMgBest() {
        try { return parseInt(localStorage.getItem(MG_BEST_KEY) || "0", 10) || 0; } catch (e) { return 0; }
      }
      function updateMgBest(scoreVal) {
        var cur = getMgBest();
        if (scoreVal > cur) {
          cur = scoreVal;
          try { localStorage.setItem(MG_BEST_KEY, String(cur)); } catch (e) {}
        }
        var el = document.getElementById("minigames-best-score");
        if (el) el.textContent = "คะแนนสูงสุดสะสม: " + cur + " คะแนน | เล่นง่ายใน 1 นาที รองรับ VoiceOver และ NVDA";
      }

      // Mini-Game 1: Sound Time-Machine (ใช้เสียงจริงจาก 24 ไฟล์ใน sounds/)
      var MG_SOUND_BANK = window.TH_WORLD.MG_SOUND_BANK;
      var mgSoundIdx = 0, mgSoundScore = 0, mgSoundAnswered = false;

      function renderMgSound() {
        mgSoundAnswered = false;
        var item = MG_SOUND_BANK[mgSoundIdx % MG_SOUND_BANK.length];
        var st = document.getElementById("mg-sound-status");
        var fb = document.getElementById("mg-sound-feedback");
        var nxt = document.getElementById("btn-mg-sound-next");
        var box = document.getElementById("mg-sound-choices");
        if (st) st.textContent = "ข้อที่ " + (mgSoundIdx + 1) + " | คะแนน: " + mgSoundScore;
        if (fb) fb.textContent = "กดปุ่ม ฟังเสียงปริศนา แล้วเลือกคำตอบครับ";
        if (nxt) nxt.classList.add("hidden");
        if (box) {
          box.innerHTML = "";
          item.opts.forEach(function (optText, idx) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "btn";
            b.textContent = (idx + 1) + ". " + optText;
            b.addEventListener("click", function () {
              if (mgSoundAnswered) return;
              mgSoundAnswered = true;
              if (idx === item.ans) {
                mgSoundScore += 10;
                updateMgBest(mgSoundScore);
                AudioEngine.playCue("win");
                if (fb) fb.textContent = "ถูกต้องครับ! " + item.exp;
                announce("ถูกต้องครับ " + item.exp);
              } else {
                AudioEngine.playCue("end");
                if (fb) fb.textContent = "ยังไม่ถูกครับ เฉลยคือ " + item.opts[item.ans] + " (" + item.exp + ")";
                announce("ยังไม่ถูกครับ เฉลยคือ " + item.opts[item.ans]);
              }
              if (st) st.textContent = "ข้อที่ " + (mgSoundIdx + 1) + " | คะแนน: " + mgSoundScore;
              if (nxt) nxt.classList.remove("hidden");
            });
            box.appendChild(b);
          });
        }
      }

      safeBind("btn-mg-sound-play", "click", function () {
        var item = MG_SOUND_BANK[mgSoundIdx % MG_SOUND_BANK.length];
        AudioEngine.playActivitySound(item.sfx);
        announce("กำลังเล่นเสียงปริศนาครับ");
      });
      safeBind("btn-mg-sound-next", "click", function () {
        mgSoundIdx = (mgSoundIdx + 1) % MG_SOUND_BANK.length;
        renderMgSound();
        announce("เข้าสู่ข้อที่ " + (mgSoundIdx + 1) + " กดฟังเสียงปริศนาได้เลยครับ");
      });

      // Mini-Game 2: จริงหรือเอ๊ะ? (True or Myth — สไตล์ Games for All)
      var MG_MYTH_BANK = window.TH_WORLD.MG_MYTH_BANK;
      var mgMythIdx = 0, mgMythScore = 0, mgMythStreak = 0, mgMythAnswered = false;

      function renderMgMyth() {
        mgMythAnswered = false;
        var item = MG_MYTH_BANK[mgMythIdx % MG_MYTH_BANK.length];
        var st = document.getElementById("mg-myth-status");
        var qEl = document.getElementById("mg-myth-question");
        var fb = document.getElementById("mg-myth-feedback");
        var nxt = document.getElementById("btn-mg-myth-next");
        if (st) st.textContent = "ข้อที่ " + (mgMythIdx + 1) + " | คะแนน: " + mgMythScore + " | ชนะติดกัน: " + mgMythStreak;
        if (qEl) qEl.textContent = item.q;
        if (fb) fb.textContent = "";
        if (nxt) nxt.classList.add("hidden");
      }

      function answerMgMyth(choiceBool) {
        if (mgMythAnswered) return;
        mgMythAnswered = true;
        var item = MG_MYTH_BANK[mgMythIdx % MG_MYTH_BANK.length];
        var fb = document.getElementById("mg-myth-feedback");
        var st = document.getElementById("mg-myth-status");
        var nxt = document.getElementById("btn-mg-myth-next");
        if (choiceBool === item.ans) {
          mgMythScore += 10;
          mgMythStreak += 1;
          updateMgBest(mgMythScore);
          AudioEngine.playCue("win");
          if (fb) fb.textContent = "ตอบถูกครับ! " + item.exp;
          announce("ตอบถูกครับ " + item.exp);
        } else {
          mgMythStreak = 0;
          AudioEngine.playCue("end");
          if (fb) fb.textContent = "พลาดนิดเดียวครับ " + item.exp;
          announce("ยังไม่ถูกครับ " + item.exp);
        }
        if (st) st.textContent = "ข้อที่ " + (mgMythIdx + 1) + " | คะแนน: " + mgMythScore + " | ชนะติดกัน: " + mgMythStreak;
        if (nxt) nxt.classList.remove("hidden");
      }

      safeBind("btn-mg-myth-true", "click", function () { answerMgMyth(true); });
      safeBind("btn-mg-myth-false", "click", function () { answerMgMyth(false); });
      safeBind("btn-mg-myth-next", "click", function () {
        mgMythIdx = (mgMythIdx + 1) % MG_MYTH_BANK.length;
        renderMgMyth();
        var item = MG_MYTH_BANK[mgMythIdx];
        announce("ข้อที่ " + (mgMythIdx + 1) + ": " + item.q);
      });

      // Mini-Game 3: อะไรเกิดก่อน? (Timeline Sprint)
      var MG_TL_BANK = window.TH_WORLD.MG_TL_BANK;
      var mgTlIdx = 0, mgTlScore = 0, mgTlStreak = 0, mgTlAnswered = false;

      function renderMgTimeline() {
        mgTlAnswered = false;
        var item = MG_TL_BANK[mgTlIdx % MG_TL_BANK.length];
        var st = document.getElementById("mg-tl-status");
        var bA = document.getElementById("btn-mg-tl-a");
        var bB = document.getElementById("btn-mg-tl-b");
        var fb = document.getElementById("mg-tl-feedback");
        var nxt = document.getElementById("btn-mg-tl-next");
        if (st) st.textContent = "ข้อที่ " + (mgTlIdx + 1) + " | คะแนน: " + mgTlScore + " | ชนะติดกัน: " + mgTlStreak;
        if (bA) bA.textContent = "ก. " + item.a.replace(/\s*\(พ\.ศ\.[^)]+\)/, "");
        if (bB) bB.textContent = "ข. " + item.b.replace(/\s*\(พ\.ศ\.[^)]+\)/, "");
        if (fb) fb.textContent = "";
        if (nxt) nxt.classList.add("hidden");
      }

      function answerMgTimeline(pick) {
        if (mgTlAnswered) return;
        mgTlAnswered = true;
        var item = MG_TL_BANK[mgTlIdx % MG_TL_BANK.length];
        var fb = document.getElementById("mg-tl-feedback");
        var st = document.getElementById("mg-tl-status");
        var nxt = document.getElementById("btn-mg-tl-next");
        if (pick === item.earlier) {
          mgTlScore += 10;
          mgTlStreak += 1;
          updateMgBest(mgTlScore);
          AudioEngine.playCue("win");
          if (fb) fb.textContent = "ถูกต้องครับ! " + item.a + " เทียบกับ " + item.b + " (" + item.exp + ")";
          announce("ถูกต้องครับ " + item.exp);
        } else {
          mgTlStreak = 0;
          AudioEngine.playCue("end");
          if (fb) fb.textContent = "ยังไม่ถูกครับ " + item.a + " เทียบกับ " + item.b + " (" + item.exp + ")";
          announce("ยังไม่ถูกครับ " + item.exp);
        }
        if (st) st.textContent = "ข้อที่ " + (mgTlIdx + 1) + " | คะแนน: " + mgTlScore + " | ชนะติดกัน: " + mgTlStreak;
        if (nxt) nxt.classList.remove("hidden");
      }

      safeBind("btn-mg-tl-a", "click", function () { answerMgTimeline("a"); });
      safeBind("btn-mg-tl-b", "click", function () { answerMgTimeline("b"); });
      safeBind("btn-mg-tl-next", "click", function () {
        mgTlIdx = (mgTlIdx + 1) % MG_TL_BANK.length;
        renderMgTimeline();
        announce("ข้อที่ " + (mgTlIdx + 1) + " เลือกเหตุการณ์ที่เกิดก่อนได้เลยครับ");
      });

      function switchMiniGameTab(tabName) {
        var panels = { sound: "mg-panel-sound", myth: "mg-panel-myth", timeline: "mg-panel-timeline" };
        var tabs = { sound: "btn-mg-tab-sound", myth: "btn-mg-tab-myth", timeline: "btn-mg-tab-timeline" };
        for (var k in panels) {
          var p = document.getElementById(panels[k]);
          var t = document.getElementById(tabs[k]);
          if (p) p.classList.toggle("hidden", k !== tabName);
          if (t) t.classList.toggle("btn-primary", k === tabName);
        }
        if (tabName === "sound") { renderMgSound(); announce("เปิดมินิเกม ทายเสียงย้อนยุค"); }
        if (tabName === "myth") { renderMgMyth(); announce("เปิดมินิเกม จริงหรือเอ๊ะ " + MG_MYTH_BANK[mgMythIdx % MG_MYTH_BANK.length].q); }
        if (tabName === "timeline") { renderMgTimeline(); announce("เปิดมินิเกม อะไรเกิดก่อน"); }
      }

      safeBind("btn-mg-tab-sound", "click", function () { switchMiniGameTab("sound"); });
      safeBind("btn-mg-tab-myth", "click", function () { switchMiniGameTab("myth"); });
      safeBind("btn-mg-tab-timeline", "click", function () { switchMiniGameTab("timeline"); });

      safeBind("btn-open-minigames", "click", function () {
        updateMgBest(0);
        switchMiniGameTab("sound");
        showScreen("screen-minigames", "minigames-heading");
        if (window.ThaiHistoryAnalytics) window.ThaiHistoryAnalytics.track("open_minigames", "เปิดมินิเกมประวัติศาสตร์");
      });
      safeBind("btn-minigames-back", "click", function () {
        showScreen("screen-start", "start-heading");
      });
    
      // =========================================================================
      // v10.0 UPGRADE:
      // 1. LIVE COUNTDOWN & GLOBAL BROADCAST BANNER (3/5/10s + Cancel + VoiceOver)
      // 2. EPIC INTERACTIVE 12-COUNTRY GPS TIME-TRAVEL VOYAGE SIMULATOR
      // 3. 4TH MINI-GAME (WORLD MYSTERY DASH) + RANK TITLES + PLAY EVENT ROULETTE
      // =========================================================================

      var V10_APP_VERSION = "19.1.0";
      var countdownTimerId = null;

      function showGlobalBroadcast(message, showCancelBtn) {
        var banner = document.getElementById("global-broadcast-banner");
        var txt = document.getElementById("global-broadcast-text");
        var cancelBtn = document.getElementById("btn-cancel-countdown");
        if (txt) txt.textContent = message;
        if (cancelBtn) {
          cancelBtn.classList.toggle("hidden", !showCancelBtn);
          cancelBtn.hidden = !showCancelBtn;
        }
        if (banner) {
          banner.hidden = false;
          banner.removeAttribute("aria-hidden");
          banner.classList.remove("hidden");
          banner.hidden = false;
        }
      }

      function hideGlobalBroadcast() {
        var banner = document.getElementById("global-broadcast-banner");
        var cancelBtn = document.getElementById("btn-cancel-countdown");
        if (cancelBtn) {
          cancelBtn.classList.add("hidden");
          cancelBtn.hidden = true;
        }
        if (banner) {
          banner.classList.add("hidden");
          banner.hidden = true;
        }
      }

      function cancelActiveCountdown(silent) {
        if (countdownTimerId) {
          clearInterval(countdownTimerId);
          countdownTimerId = null;
        }
        hideGlobalBroadcast();
        if (!silent) announce("ยกเลิกการนับถอยหลังแล้วครับ");
      }

      function startAdminCountdown(actionLabel, seconds, onComplete) {
        cancelActiveCountdown(true);
        var totalSec = parseInt(seconds, 10) || 10;
        var rem = totalSec;
        var msg0 = "แจ้งเตือนจากผู้ดูแลระบบ: " + actionLabel + " ในอีก " + rem + " วินาที หากต้องการยกเลิกให้กดปุ่มยกเลิกการนับถอยหลัง";
        showGlobalBroadcast("แจ้งเตือนจากผู้ดูแลระบบ: " + actionLabel + " ในอีก " + rem + " วินาที", true);
        announce(msg0);
        try { AudioEngine.playCue("choice"); } catch (e) {}

        countdownTimerId = setInterval(function () {
          rem -= 1;
          if (rem > 0) {
            var msg = "แจ้งเตือนจากผู้ดูแลระบบ: " + actionLabel + " ในอีก " + rem + " วินาที";
            showGlobalBroadcast(msg, true);
            // Announce once at 5s (if total > 5) to avoid spamming VoiceOver/NVDA every second
            if (rem === 5 && totalSec > 5) {
              announce("เหลืออีก 5 วินาที");
              try { AudioEngine.playCue("choice"); } catch (e) {}
            }
          } else {
            clearInterval(countdownTimerId);
            countdownTimerId = null;
            showGlobalBroadcast("กำลังดำเนินการ: " + actionLabel + "...", false);
            announce("กำลังดำเนินการ " + actionLabel);
            try { AudioEngine.playCue("win"); } catch (e) {}
            if (typeof onComplete === "function") onComplete();
          }
        }, 1000);
      }

      safeBind("btn-cancel-countdown", "click", function () {
        cancelActiveCountdown(false);
        var st = document.getElementById("admin-ops-status");
        if (st) st.textContent = "ยกเลิกคำสั่งนับถอยหลังเรียบร้อยแล้วครับ";
      });
      safeBind("btn-dismiss-broadcast", "click", function () {
        hideGlobalBroadcast();
      });

      // Stale v10.1 auto-banner removed in v13.5 for clean VoiceOver boot

      // Override Admin Restart & Clear Junk buttons to use real live countdown
      function rebindClean(id, handler) {
        var el = document.getElementById(id);
        if (!el || !el.parentNode) return;
        var clone = el.cloneNode(true);
        el.parentNode.replaceChild(clone, el);
        clone.addEventListener("click", handler);
      }

      function getSelectedCountdownSec() {
        var sel = document.getElementById("select-admin-countdown");
        return sel ? (parseInt(sel.value, 10) || 10) : 10;
      }

      function forceUpdateAndReloadFromServer() {
        try {
          if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.pushCloudSaveNow === "function") {
            window.ThaiHistoryOnlineAccount.pushCloudSaveNow(true);
          }
        } catch (e) {}
        try { clearCacheAndJunkOnly(); } catch (e) {}
        var cleanCaches = Promise.resolve();
        try {
          if (typeof caches !== "undefined" && typeof caches.keys === "function") {
            cleanCaches = caches.keys().then(function (keys) {
              return Promise.all(keys.map(function (k) {
                if (String(k).indexOf("thai-history-life-through-time-") === 0) return caches.delete(k);
                return Promise.resolve();
              }));
            }).catch(function () {});
          }
        } catch (e) {}
        try {
          if (typeof navigator !== "undefined" && navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
            navigator.serviceWorker.getRegistrations().then(function (regs) {
              regs.forEach(function (r) { try { r.update(); } catch (_) {} });
            }).catch(function () {});
          }
        } catch (e) {}
        cleanCaches.finally(function () {
          try {
            setTimeout(function () {
              if (typeof window !== "undefined" && window.location) {
                window.location.reload();
              }
            }, 450);
          } catch (e) {}
        });
      }

      function playAdminRealSfx(id, vol) {
        try {
          var ra = window.THRealAudio || window.ThaiHistoryRealAudio;
          if (ra && typeof ra.playRealSfx === "function") {
            ra.playRealSfx(id, { volume: typeof vol === "number" ? vol : 0.85 });
          }
        } catch (_) {}
      }

      function ensureAdminGoogleSignedInBeforeBroadcast(options) {
        var st = document.getElementById("admin-ops-status");
        if (typeof window.ThaiHistoryEnsureSuperAdminSession === "function") {
          return window.ThaiHistoryEnsureSuperAdminSession(options || { interactive: true }).then(function (sess) {
            if (sess && sess.ok) return sess;
            if (sess && sess.pendingRedirect) {
              if (st) st.textContent = sess.message || "กำลังเปลี่ยนหน้าไปยืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุด...";
              announce(st ? st.textContent : "กำลังเปลี่ยนหน้าไปยืนยันตัวตนบัญชี Google ครับ", "polite");
              return sess;
            }
            var msg = (sess && sess.message) || "กรุณากดปุ่ม เข้าสู่ระบบผู้ดูแลด้วยบัญชี Google ด้านบนก่อนนะครับ เพื่อยืนยันสิทธิ์ส่งคำสั่งไปทุกเครื่อง";
            if (st) st.textContent = msg;
            announce(msg, "assertive");
            var gBtn = document.getElementById("btn-admin-google-signin");
            if (gBtn && typeof gBtn.focus === "function") { try { gBtn.focus(); } catch (_) {} }
            return sess || { ok: false, message: msg };
          }).catch(function (err) {
            var errMsg = "ยืนยันตัวตนผู้ดูแลระบบไม่สำเร็จ: " + ((err && err.message) || "กรุณาลองใหม่อีกครั้งครับ");
            if (st) st.textContent = errMsg;
            announce(errMsg, "assertive");
            return { ok: false, message: errMsg };
          });
        }
        var tok = (typeof window.ThaiHistoryGetAdminToken === "function") ? window.ThaiHistoryGetAdminToken() : "";
        if (tok) return Promise.resolve({ ok: true, token: tok });
        var fallbackMsg = "กรุณากดปุ่ม เข้าสู่ระบบผู้ดูแลด้วยบัญชี Google ด้านบนก่อนนะครับ เพื่อยืนยันสิทธิ์ส่งคำสั่งไปทุกเครื่อง";
        if (st) st.textContent = fallbackMsg;
        announce(fallbackMsg, "assertive");
        return Promise.resolve({ ok: false, message: fallbackMsg });
      }

      rebindClean("btn-admin-force-update-all", function () {
        playAdminRealSfx("restart", 0.85);
        var sec = getSelectedCountdownSec();
        var st = document.getElementById("admin-ops-status");
        if (st) st.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและส่งคำสั่งอัปเดตทุกเครื่อง...";
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          if (st) st.textContent = "กำลังส่งคำสั่งอัปเดตและรีสตาร์ททุกเครื่องพร้อมนับถอยหลัง " + sec + " วินาที...";
          return sendFirebaseBroadcast("force_update", sec, "ผู้ดูแลระบบสั่งอัปเดตและรีสตาร์ทเกมทุกเครื่องเป็นรุ่นล่าสุด").then(function (ok) {
            if (!ok) {
              if (st) st.textContent = "ส่งคำสั่งขึ้นเซิร์ฟเวอร์ไม่สำเร็จ กรุณาเข้าสู่ระบบบัญชี Google แอดมินใหม่อีกครั้งครับ";
              announce("ส่งคำสั่งขึ้นเซิร์ฟเวอร์ไม่สำเร็จ กรุณาล็อกอินบัญชี Google แอดมินใหม่อีกครั้งครับ", "assertive");
              return;
            }
            startAdminCountdown("กำลังบันทึกเซฟขึ้นเซิร์ฟเวอร์และรีสตาร์ทเกมเป็นรุ่นล่าสุดทุกเครื่อง", sec, function () {
              hideGlobalBroadcast();
              forceUpdateAndReloadFromServer();
            });
          });
        });
      });

      rebindClean("btn-admin-restart-game", function () {
        playAdminRealSfx("restart", 0.85);
        var sec = getSelectedCountdownSec();
        var st = document.getElementById("admin-ops-status");
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          if (st) st.textContent = "เริ่มนับถอยหลัง " + sec + " วินาทีเพื่อรีสตาร์ทเกมกลับหน้าหลัก...";
          startAdminCountdown("เกมกำลังจะรีสตาร์ทระบบใหม่กลับหน้าหลัก", sec, function () {
            hideGlobalBroadcast();
            restartCurrentGameClean(true);
          });
        });
      });

      rebindClean("btn-admin-clear-junk", function () {
        playAdminRealSfx("garbage", 0.85);
        var sec = getSelectedCountdownSec();
        var st = document.getElementById("admin-ops-status");
        if (st) st.textContent = "เริ่มนับถอยหลัง " + sec + " วินาทีเพื่อล้างแคชและข้อมูลขยะระบบ...";
        startAdminCountdown("ระบบกำลังจะล้างแคชและข้อมูลขยะเพื่อเพิ่มความเร็ว", sec, function () {
          hideGlobalBroadcast();
          clearCacheAndJunkOnly();
        });
      });

      rebindClean("btn-admin-purge-temp-data", function () {
        playAdminRealSfx("garbage", 0.85);
        var btn = document.getElementById("btn-admin-purge-temp-data");
        var st = document.getElementById("admin-ops-status");
        var nowMs = Date.now();
        var armedUntil = btn ? Number(btn.getAttribute("data-confirm-until") || 0) : 0;
        if (btn && armedUntil < nowMs) {
          var origLabel = btn.getAttribute("data-orig-label") || btn.textContent || "ล้างข้อมูลชั่วคราวทั้งหมด";
          btn.setAttribute("data-orig-label", origLabel);
          btn.setAttribute("data-confirm-until", String(nowMs + 15000));
          btn.textContent = "ยืนยันอีกครั้ง: ลบข้อความเสียงและห้องสืบคดีทั้งหมด (ภายใน 15 วินาที)";
          var warnMsg = "คำเตือนผู้ดูแลสูงสุด: การกดอีกครั้งจะลบข้อมูลชั่วคราวใน voice_messages และ detective_rooms ทั้งหมดถาวร กดปุ่มนี้อีกครั้งภายใน 15 วินาทีเพื่อยืนยันครับ";
          if (st) st.textContent = warnMsg;
          announce(warnMsg, "assertive");
          try { btn.focus(); } catch (_) {}
          setTimeout(function () {
            if (!btn) return;
            var curUntil = Number(btn.getAttribute("data-confirm-until") || 0);
            if (curUntil && curUntil <= Date.now()) {
              btn.removeAttribute("data-confirm-until");
              btn.textContent = btn.getAttribute("data-orig-label") || origLabel;
            }
          }, 15200);
          return;
        }
        if (btn) {
          btn.removeAttribute("data-confirm-until");
          if (btn.getAttribute("data-orig-label")) btn.textContent = btn.getAttribute("data-orig-label");
        }
        if (st) st.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและล้างข้อมูลชั่วคราว (voice_messages & detective_rooms)...";
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          var purgeP;
          if (window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.purgeTempVoiceAndDetectiveData === "function") {
            purgeP = window.ThaiHistoryCharAndOps.purgeTempVoiceAndDetectiveData();
          } else {
            var base = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
            var qs = sess.token ? ("?auth=" + encodeURIComponent(sess.token)) : "";
            purgeP = Promise.all([
              fetch(base + "/voice_messages.json" + qs, { method: "DELETE" }),
              fetch(base + "/detective_rooms.json" + qs, { method: "DELETE" })
            ]).then(function (resList) {
              if (!resList[0].ok || !resList[1].ok) throw new Error("HTTP " + (!resList[0].ok ? resList[0].status : resList[1].status));
              return { ok: true, summary: "ล้างข้อมูลชั่วคราวใน voice_messages และ detective_rooms ทั้งหมดบนเซิร์ฟเวอร์เรียบร้อยแล้วครับ" };
            });
          }
          return purgeP.then(function (res) {
            var okMsg = (res && res.summary) || "ล้างข้อมูลชั่วคราวใน voice_messages และ detective_rooms ทั้งหมดเรียบร้อยแล้วครับ";
            if (st) st.textContent = okMsg;
            announce(okMsg, "assertive");
            if (btn && typeof btn.focus === "function" && document.activeElement === document.body) {
              try { btn.focus(); } catch (_) {}
            }
          });
        }).catch(function (err) {
          var failMsg = "ล้างข้อมูลชั่วคราวไม่สำเร็จ: " + ((err && err.message) || "กรุณาตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและกฎ Firebase Rules ครับ");
          if (st) st.textContent = failMsg;
          announce(failMsg, "assertive");
          if (btn && typeof btn.focus === "function" && document.activeElement === document.body) {
            try { btn.focus(); } catch (_) {}
          }
        });
      });

      // =========================================================================
      // 2. EPIC 12-COUNTRY GPS TIME-TRAVEL VOYAGE ENGINE
      // =========================================================================
      var PASSPORT_KEY = "th_world_passport_v10";

      var ERA_VEHICLES = window.TH_WORLD.ERA_VEHICLES;

      var COUNTRY_VOYAGE_DATA = window.TH_WORLD.COUNTRY_VOYAGE_DATA;

      function getPassportState() {
        var raw = safeJsonParse(safeStorageGet(PASSPORT_KEY, "{}"), {});
        if (!raw || typeof raw !== "object") raw = {};
        if (!Array.isArray(raw.stamped)) raw.stamped = [];
        if (!Array.isArray(raw.souvenirs)) raw.souvenirs = [];
        if (typeof raw.points !== "number") raw.points = 0;
        return raw;
      }

      function savePassportState(p) {
        safeStorageSet(PASSPORT_KEY, JSON.stringify(p));
      }

      function renderPassportHeader() {
        var p = getPassportState();
        var el = document.getElementById("gps-passport-status");
        if (el) {
          el.textContent = "สมุดพาสปอร์ตนักสำรวจโลก: " + p.stamped.length + "/12 ประเทศ | คะแนนนักสำรวจ: " + p.points + " | ของฝากที่สะสม: " + p.souvenirs.length + " ชิ้น";
        }
      }

      var activeVoyage = null;

      function formatEraTravelTime(vData, eraObj) {
        if (eraObj.timeUnit === "ชั่วโมง") {
          var hrs = Math.max(1, Math.round(vData.hoursNow * eraObj.speedFactor * 10) / 10);
          return "ประมาณ " + hrs + " ชั่วโมง";
        }
        var days = Math.max(3, Math.round((vData.km / 1000) * (eraObj.speedFactor / 10)));
        if (days >= 60) {
          return "ประมาณ " + Math.round(days / 30) + " เดือน (" + days + " วัน)";
        }
        return "ประมาณ " + days + " วัน";
      }

      function renderVoyageStep() {
        if (!activeVoyage) return;
        var c = activeVoyage.country;
        var v = activeVoyage.vData;
        var era = activeVoyage.era;
        var vehicle = (v.mode === "sea") ? era.seaVehicle : era.landVehicle;
        var transits = (activeVoyage.eraKey === "present" || activeVoyage.eraKey === "modern-mid") ? v.transitModern : v.transitAncient;
        var durationTxt = formatEraTravelTime(v, era);

        var box = document.getElementById("gps-voyage-box");
        var titleEl = document.getElementById("voyage-title");
        var metaEl = document.getElementById("voyage-meta");
        var narrEl = document.getElementById("voyage-narration");
        var chRow = document.getElementById("voyage-choices-row");
        var btnA = document.getElementById("btn-voyage-choice-a");
        var btnB = document.getElementById("btn-voyage-choice-b");
        var outEl = document.getElementById("voyage-outcome");
        var nextBtn = document.getElementById("btn-voyage-next");
        var quizBox = document.getElementById("gps-bonus-quiz-box");

        if (box) box.classList.remove("hidden");
        if (metaEl) metaEl.textContent = "ยุค: " + era.eraName + " | ยานพาหนะ: " + vehicle + " | ระยะทาง: " + v.km + " กม. | ใช้เวลา: " + durationTxt;

        if (activeVoyage.step === 1) {
          if (titleEl) titleEl.textContent = "ช่วงที่ 1/3: ออกเดินทางจากกรุงเทพฯ มุ่งหน้าสู่ " + c.name;
          var txt1 = "คุณขึ้น" + vehicle + " ออกเดินทางแล้ว! " + era.soundDesc + " ตอนนี้ GPS กำลังนำทางผ่าน: " + transits[0] + " และกำลังมุ่งหน้าต่อไปยัง " + transits[1];
          if (narrEl) narrEl.textContent = txt1;
          if (chRow) chRow.classList.add("hidden");
          if (outEl) outEl.textContent = "";
          if (quizBox) quizBox.classList.add("hidden");
          if (nextBtn) {
            nextBtn.textContent = "เดินทางต่อไปยังจุดผ่านแดนที่ 2";
            nextBtn.classList.remove("hidden");
          }
          try { AudioEngine.playCue(era.sfx || "choice"); } catch (e) {}
          announce(txt1);
        } else if (activeVoyage.step === 2) {
          if (titleEl) titleEl.textContent = "ช่วงที่ 2/3: เหตุการณ์กลางทางบริเวณ " + transits[1];
          var txt2 = "GPS รายงานพิกัดปัจจุบัน: กำลังผ่าน " + transits[1] + " เพื่อเข้าสู่ " + transits[2] + " แต่เกิดเหตุการณ์กลางทาง! " + v.event.text;
          if (narrEl) narrEl.textContent = txt2;
          if (btnA) btnA.textContent = "1. " + v.event.a.label;
          if (btnB) btnB.textContent = "2. " + v.event.b.label;
          if (chRow) chRow.classList.remove("hidden");
          if (outEl) outEl.textContent = "";
          if (nextBtn) nextBtn.classList.add("hidden");
          try { AudioEngine.playCue("choice"); } catch (e) {}
          announce(txt2 + " เลือกการตัดสินใจ 1 หรือ 2 ได้เลยครับ");
        } else if (activeVoyage.step === 3) {
          if (titleEl) titleEl.textContent = "ช่วงที่ 3/3: เดินทางถึง " + c.name + " เรียบร้อยแล้ว!";
          var txt3 = "ยินดีต้อนรับสู่ " + c.name + "! คุณเดินทางผ่าน " + transits.join(" -> ") + " ด้วย" + vehicle + " สำเร็จแล้ว ได้รับตราประทับพาสปอร์ตและของฝาก: " + v.souvenir;
          if (narrEl) narrEl.textContent = txt3;
          if (chRow) chRow.classList.add("hidden");
          if (nextBtn) nextBtn.classList.add("hidden");

          // Stamp passport & souvenir
          var p = getPassportState();
          var isNew = p.stamped.indexOf(c.id) === -1;
          if (isNew) {
            p.stamped.push(c.id);
            p.points += 15;
          }
          if (p.souvenirs.indexOf(v.souvenir) === -1) {
            p.souvenirs.push(v.souvenir);
          }
          savePassportState(p);
          renderPassportHeader();

          var souvEl = document.getElementById("gps-country-souvenir");
          if (souvEl) souvEl.textContent = "ของฝากประจำประเทศที่คุณได้รับ: " + v.souvenir + (isNew ? " (ประทับตราประเทศใหม่! +15 คะแนน)" : " (เคยประทับตราแล้ว)");

          // Show destination info panel & bonus quiz
          showGpsCountry(c);
          renderGpsBonusQuiz(v.quiz);
          try { AudioEngine.playCue("win"); } catch (e) {}
          announce(txt3 + " ด้านล่างมีคำถามโบนัส 1 ข้อและข้อมูลวัฒนธรรมของประเทศนี้ครับ");
        }
      }

      var gpsQuizAnswered = false;
      function renderGpsBonusQuiz(quizObj) {
        gpsQuizAnswered = false;
        var qBox = document.getElementById("gps-bonus-quiz-box");
        var qEl = document.getElementById("gps-quiz-q");
        var b0 = document.getElementById("btn-gps-quiz-0");
        var b1 = document.getElementById("btn-gps-quiz-1");
        var fb = document.getElementById("gps-quiz-fb");
        if (!qBox || !quizObj) return;
        qBox.classList.remove("hidden");
        if (qEl) qEl.textContent = quizObj.q;
        if (b0) b0.textContent = "ก. " + quizObj.opts[0];
        if (b1) b1.textContent = "ข. " + quizObj.opts[1];
        if (fb) fb.textContent = "";
      }

      function answerGpsBonusQuiz(idx) {
        if (!activeVoyage || gpsQuizAnswered) return;
        gpsQuizAnswered = true;
        var q = activeVoyage.vData.quiz;
        var fb = document.getElementById("gps-quiz-fb");
        if (idx === q.ans) {
          var p = getPassportState();
          p.points += 20;
          savePassportState(p);
          renderPassportHeader();
          try { AudioEngine.playCue("win"); } catch (e) {}
          if (fb) fb.textContent = "ตอบถูก! รับโบนัส +20 คะแนนนักสำรวจ " + q.exp;
          announce("ตอบถูก รับโบนัส 20 คะแนน " + q.exp);
        } else {
          try { AudioEngine.playCue("end"); } catch (e) {}
          if (fb) fb.textContent = "ยังไม่ถูกครับ แต่ได้ความรู้เพิ่ม: " + q.exp;
          announce("ยังไม่ถูกครับ " + q.exp);
        }
      }

      safeBind("btn-gps-quiz-0", "click", function () { answerGpsBonusQuiz(0); });
      safeBind("btn-gps-quiz-1", "click", function () { answerGpsBonusQuiz(1); });

      function startCountryVoyage(countryObj) {
        if (!countryObj) return;
        var eraSel = document.getElementById("select-gps-era");
        var eraKey = (eraSel && ERA_VEHICLES[eraSel.value]) ? eraSel.value : "present";
        var vData = COUNTRY_VOYAGE_DATA[countryObj.id] || COUNTRY_VOYAGE_DATA["thailand"];
        activeVoyage = {
          country: countryObj,
          vData: vData,
          eraKey: eraKey,
          era: ERA_VEHICLES[eraKey],
          step: 1
        };
        var panel = document.getElementById("gps-country-panel");
        if (panel) panel.classList.add("hidden");
        renderVoyageStep();
        var vbox = document.getElementById("gps-voyage-box");
        if (vbox) { try { vbox.focus(); } catch (e) {} }
      }

      safeBind("btn-voyage-next", "click", function () {
        if (!activeVoyage) return;
        activeVoyage.step += 1;
        renderVoyageStep();
      });

      function pickVoyageChoice(which) {
        if (!activeVoyage || activeVoyage.step !== 2) return;
        var opt = which === "a" ? activeVoyage.vData.event.a : activeVoyage.vData.event.b;
        var p = getPassportState();
        p.points += opt.pts;
        savePassportState(p);
        renderPassportHeader();

        var chRow = document.getElementById("voyage-choices-row");
        var outEl = document.getElementById("voyage-outcome");
        var nextBtn = document.getElementById("btn-voyage-next");
        if (chRow) chRow.classList.add("hidden");
        if (outEl) outEl.textContent = opt.msg;
        if (nextBtn) {
          nextBtn.textContent = "เข้าเทียบท่าและลงจอดที่ " + activeVoyage.country.name;
          nextBtn.classList.remove("hidden");
        }
        try { AudioEngine.playCue("win"); } catch (e) {}
        announce(opt.msg + " กดปุ่มเข้าเทียบท่าเพื่อรับตราประทับพาสปอร์ตได้เลยครับ");
      }

      safeBind("btn-voyage-choice-a", "click", function () { pickVoyageChoice("a"); });
      safeBind("btn-voyage-choice-b", "click", function () { pickVoyageChoice("b"); });

      // Rebind GPS buttons so they launch the interactive voyage!
      rebindClean("btn-gps-go", function () {
        var sel = document.getElementById("select-gps-country");
        var idx = sel ? parseInt(sel.value, 10) : 0;
        startCountryVoyage(WORLD_GPS_COUNTRIES[idx] || WORLD_GPS_COUNTRIES[0]);
      });

      rebindClean("btn-gps-random", function () {
        var rIdx = Math.floor(Math.random() * WORLD_GPS_COUNTRIES.length);
        var sel = document.getElementById("select-gps-country");
        if (sel) sel.value = String(rIdx);
        startCountryVoyage(WORLD_GPS_COUNTRIES[rIdx]);
      });

      rebindClean("btn-gps-search", function () {
        var inp = document.getElementById("input-gps-search");
        var q = inp ? inp.value.trim().toLowerCase() : "";
        if (!q) { announce("พิมพ์ชื่อประเทศที่อยากไปก่อนนะครับ เช่น จีน ฝรั่งเศส ญี่ปุ่น"); return; }
        var foundIdx = -1;
        for (var i = 0; i < WORLD_GPS_COUNTRIES.length; i++) {
          var c = WORLD_GPS_COUNTRIES[i];
          if ((c.name + " " + c.region + " " + c.thaiLink).toLowerCase().indexOf(q) !== -1) {
            foundIdx = i; break;
          }
        }
        if (foundIdx === -1) {
          announce("ไม่พบประเทศที่ตรงกับคำว่า " + q + " ลองเลือกจากรายการ 12 ประเทศด้านบนได้เลยครับ");
          return;
        }
        var sel = document.getElementById("select-gps-country");
        if (sel) sel.value = String(foundIdx);
        startCountryVoyage(WORLD_GPS_COUNTRIES[foundIdx]);
      });

      renderPassportHeader();

      // =========================================================================
      // 3. 4TH MINI-GAME: WORLD MYSTERY DASH + RANK TITLES
      // =========================================================================
      var MG_WORLD_BANK = window.TH_WORLD.MG_WORLD_BANK;
      var mgWorldIdx = 0, mgWorldScore = 0, mgWorldAnswered = false;

      function getExplorerRankTitle(score) {
        if (score >= 50) return "ตำนานจอมปราชญ์ข้ามเวลา";
        if (score >= 30) return "นักสืบประวัติศาสตร์มือโปร";
        if (score >= 10) return "นักเดินทางผู้รอบรู้";
        return "มือใหม่";
      }

      function renderMgWorld() {
        mgWorldAnswered = false;
        var item = MG_WORLD_BANK[mgWorldIdx % MG_WORLD_BANK.length];
        var st = document.getElementById("mg-world-status");
        var cl = document.getElementById("mg-world-clue");
        var fb = document.getElementById("mg-world-feedback");
        var nxt = document.getElementById("btn-mg-world-next");
        if (st) st.textContent = "ข้อที่ " + (mgWorldIdx + 1) + " | คะแนน: " + mgWorldScore + " | ยศ: " + getExplorerRankTitle(mgWorldScore);
        if (cl) cl.textContent = "คำใบ้: " + item.clue;
        for (var i = 0; i < 3; i++) {
          var b = document.getElementById("btn-mg-world-" + i);
          if (b) b.textContent = (i + 1) + ". " + item.opts[i];
        }
        if (fb) fb.textContent = "";
        if (nxt) nxt.classList.add("hidden");
      }

      function answerMgWorld(pickIdx) {
        if (mgWorldAnswered) return;
        mgWorldAnswered = true;
        var item = MG_WORLD_BANK[mgWorldIdx % MG_WORLD_BANK.length];
        var fb = document.getElementById("mg-world-feedback");
        var st = document.getElementById("mg-world-status");
        var nxt = document.getElementById("btn-mg-world-next");
        if (pickIdx === item.ans) {
          mgWorldScore += 10;
          updateMgBest(mgWorldScore);
          try { AudioEngine.playCue("win"); } catch (e) {}
          if (fb) fb.textContent = "ถูกต้องครับ! " + item.exp;
          announce("ถูกต้องครับ " + item.exp);
        } else {
          try { AudioEngine.playCue("end"); } catch (e) {}
          if (fb) fb.textContent = "ยังไม่ถูกครับ " + item.exp;
          announce("ยังไม่ถูกครับ " + item.exp);
        }
        if (st) st.textContent = "ข้อที่ " + (mgWorldIdx + 1) + " | คะแนน: " + mgWorldScore + " | ยศ: " + getExplorerRankTitle(mgWorldScore);
        if (nxt) nxt.classList.remove("hidden");
      }

      safeBind("btn-mg-world-0", "click", function () { answerMgWorld(0); });
      safeBind("btn-mg-world-1", "click", function () { answerMgWorld(1); });
      safeBind("btn-mg-world-2", "click", function () { answerMgWorld(2); });
      safeBind("btn-mg-world-next", "click", function () {
        mgWorldIdx = (mgWorldIdx + 1) % MG_WORLD_BANK.length;
        renderMgWorld();
        announce("ข้อที่ " + (mgWorldIdx + 1) + " " + MG_WORLD_BANK[mgWorldIdx].clue);
      });

      function switchMiniGameTabV10(tabName) {
        var panels = { sound: "mg-panel-sound", myth: "mg-panel-myth", timeline: "mg-panel-timeline", world: "mg-panel-world" };
        var tabs = { sound: "btn-mg-tab-sound", myth: "btn-mg-tab-myth", timeline: "btn-mg-tab-timeline", world: "btn-mg-tab-world" };
        for (var k in panels) {
          var p = document.getElementById(panels[k]);
          var t = document.getElementById(tabs[k]);
          if (p) p.classList.toggle("hidden", k !== tabName);
          if (t) t.classList.toggle("btn-primary", k === tabName);
        }
        if (tabName === "sound") { renderMgSound(); announce("เปิดมินิเกม ทายเสียงย้อนยุค"); }
        if (tabName === "myth") { renderMgMyth(); announce("เปิดมินิเกม จริงหรือเอ๊ะ " + MG_MYTH_BANK[mgMythIdx % MG_MYTH_BANK.length].q); }
        if (tabName === "timeline") { renderMgTimeline(); announce("เปิดมินิเกม อะไรเกิดก่อน"); }
        if (tabName === "world") { renderMgWorld(); announce("เปิดมินิเกม ทายประเทศปริศนา " + MG_WORLD_BANK[mgWorldIdx % MG_WORLD_BANK.length].clue); }
      }

      rebindClean("btn-mg-tab-sound", function () { switchMiniGameTabV10("sound"); });
      rebindClean("btn-mg-tab-myth", function () { switchMiniGameTabV10("myth"); });
      rebindClean("btn-mg-tab-timeline", function () { switchMiniGameTabV10("timeline"); });
      safeBind("btn-mg-tab-world", "click", function () { switchMiniGameTabV10("world"); });

      // =========================================================================
      // 4. IN-GAME 1-TAP SURPRISE EVENT ROULETTE (ANTI-BOREDOM)
      // =========================================================================
      var SURPRISE_ROULETTE = [
        { msg: "เหตุการณ์ด่วน: คุณช่วยคนเฒ่าคนแก่ข้ามท่าเรือ ท่านเลยมอบยาสมุนไพรชั้นดีให้ (+8 สุขภาพ, +5 ชื่อเสียง)", h: 8, w: 0, wis: 0, rep: 5 },
        { msg: "เหตุการณ์ด่วน: พ่อค้าต่างชาติหลงทาง คุณช่วยบอกทิศทางด้วยเสียงจนถึงตลาด ได้รับค่าตอบแทนอย่างงาม (+12 เงิน, +4 ปัญญา)", h: 0, w: 12, wis: 4, rep: 2 },
        { msg: "เหตุการณ์ด่วน: เจอกลุ่มนักดนตรีพื้นบ้านกำลังซ้อม คุณช่วยเคาะจังหวะจนคนดูปรบมือลั่น (+6 สุขภาพ, +8 ชื่อเสียง)", h: 6, w: 4, wis: 2, rep: 8 },
        { msg: "เหตุการณ์ด่วน: มีคนปล่อยข่าวลือป่วนตลาด คุณช่วยเช็กข้อเท็จจริงจนชาวบ้านหายตื่นตระหนก (+10 ปัญญา, +6 ชื่อเสียง)", h: 0, w: 0, wis: 10, rep: 6 },
        { msg: "เหตุการณ์ด่วน: ฝนตกหนักกะทันหัน คุณรีบช่วยชาวบ้านเก็บข้าวตากเข้ายุ้งฉางทันเวลา (-2 สุขภาพ แต่ +10 ชื่อเสียง และ +8 เงิน)", h: -2, w: 8, wis: 2, rep: 10 }
      ];

      safeBind("btn-quick-fun-event", "click", function () {
        if (!state) return;
        var ev = SURPRISE_ROULETTE[Math.floor(Math.random() * SURPRISE_ROULETTE.length)];
        state.health = Math.max(1, Math.min(100, (state.health || 50) + ev.h));
        state.wealth = Math.max(0, (state.wealth || 0) + ev.w);
        state.wisdom = Math.max(0, (state.wisdom || 0) + ev.wis);
        state.reputation = Math.max(0, Math.min(100, (state.reputation || 50) + ev.rep));
        if (typeof updateStatusUI === "function") updateStatusUI();
        if (typeof saveAutoState === "function") saveAutoState();
        var compEl = document.getElementById("compass-reply");
        if (compEl) compEl.textContent = ev.msg;
        try { AudioEngine.playCue("win"); } catch (e) {}
        announce(ev.msg);
      });

    
      // =========================================================================
      // v12.0 FIREBASE REAL-TIME CENTRAL SERVER (REST + SSE EventSource)
      // Database: https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app
      // =========================================================================
      var FIREBASE_DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
      var SERVER_KEY_STORAGE = "th_firebase_admin_key_v10";
      var LAST_CMD_STORAGE = "th_firebase_last_cmd_id_v10";
      var PLAYER_UID_STORAGE = "th_player_anon_uid_v10";
      var firebaseConnected = false;
      var firebaseEventSource = null;

      function getAnonPlayerUid() {
        var uid = safeStorageGet(PLAYER_UID_STORAGE, "");
        if (!uid) {
          uid = "p_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
          safeStorageSet(PLAYER_UID_STORAGE, uid);
        }
        return uid;
      }

      function getServerAdminKey() {
        var inp = null;
        if (inp && inp.value.trim()) {
          safeStorageSet(SERVER_KEY_STORAGE, inp.value.trim());
          return inp.value.trim();
        }
        return safeStorageGet(SERVER_KEY_STORAGE, "");
      }

      (function restoreServerKeyInput() {
        var inp = null;
        var saved = safeStorageGet(SERVER_KEY_STORAGE, "");
        if (inp && saved) inp.value = saved;
      })();

      function updateFirebaseStatusUI(ok, detail) {
        firebaseConnected = ok;
        var el = document.getElementById("admin-firebase-status");
        if (el) {
          el.textContent = ok
            ? "สถานะเซิร์ฟเวอร์กลาง Firebase (สิงคโปร์): เชื่อมต่อสดเรียบร้อยแล้ว (" + (detail || "พร้อมสั่งการข้ามเครื่อง") + ")"
            : "สถานะเซิร์ฟเวอร์กลาง Firebase: ยังไม่เชื่อมต่อ (" + (detail || "รอสัญญาณอินเทอร์เน็ต") + ")";
        }
      }

      function handleRemoteBroadcastPayload(data) {
        if (!data || typeof data !== "object") return;
        var cmdId = String(data.cmdId || "");
        if (!cmdId) return;

        // Ignore commands older than 2 minutes or already executed on this device
        var ageMs = Date.now() - (Number(data.issuedAt) || 0);
        if (ageMs > 120000) return;

        var lastSeen = safeStorageGet(LAST_CMD_STORAGE, "");
        if (lastSeen === cmdId) return;
        safeStorageSet(LAST_CMD_STORAGE, cmdId);

        var action = data.action || "announce";
        var sec = parseInt(data.seconds, 10) || 10;
        var msg = String(data.message || "");

        if (action === "cancel") {
          cancelActiveCountdown(false);
          return;
        }
        if (action === "dismiss") {
          cancelActiveCountdown(true);
          hideGlobalBroadcast();
          return;
        }
        if (action === "announce" && msg) {
          showGlobalBroadcast("ประกาศจากผู้ดูแลระบบ: " + msg, false);
          announce("ประกาศจากผู้ดูแลระบบ: " + msg);
          try { AudioEngine.playCue("choice"); } catch (e) {}
          return;
        }
        if (action === "restart") {
          startAdminCountdown(msg || "ผู้ดูแลระบบสั่งรีสตาร์ทเกมใหม่", sec, function () {
            hideGlobalBroadcast();
            restartCurrentGameClean(true);
          });
          return;
        }
        if (action === "force_update") {
          startAdminCountdown(msg || "ผู้ดูแลระบบสั่งอัปเดตเกมเป็นรุ่นล่าสุด กำลังบันทึกเซฟขึ้นเซิร์ฟเวอร์และรีสตาร์ททุกเครื่อง", sec, function () {
            hideGlobalBroadcast();
            forceUpdateAndReloadFromServer();
          });
          return;
        }
        if (action === "clear_cache") {
          startAdminCountdown(msg || "ผู้ดูแลระบบสั่งล้างแคชและรีเฟรชหน้าเกม", sec, function () {
            hideGlobalBroadcast();
            forceUpdateAndReloadFromServer();
          });
        }
      }


      var firebaseBroadcastPollTimer = null;

      function stopFirebaseRealtimeListener() {
        if (firebaseEventSource) {
          try { firebaseEventSource.close(); } catch (_) {}
          firebaseEventSource = null;
        }
        if (firebaseBroadcastPollTimer) {
          try { clearInterval(firebaseBroadcastPollTimer); } catch (_) {}
          firebaseBroadcastPollTimer = null;
        }
        firebaseConnected = false;
      }

      window.__thStopBroadcastListener = stopFirebaseRealtimeListener;

      function fetchFirebaseBroadcastOnce() {
        if (typeof fetch !== "function") return Promise.resolve(null);
        return fetch(FIREBASE_DB_URL + "/admin_broadcast.json?t=" + Date.now())
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          })
          .then(function (data) {
            updateFirebaseStatusUI(true, "ซิงค์ล่าสุดปกติ");
            handleRemoteBroadcastPayload(data);
            return data;
          })
          .catch(function (err) {
            updateFirebaseStatusUI(false, err && err.message ? err.message : "เชื่อมต่อไม่ได้");
            return null;
          });
      }

      function startFirebaseRealtimeListener() {
        fetchFirebaseBroadcastOnce();
        if (!firebaseBroadcastPollTimer && typeof setInterval === "function") {
          firebaseBroadcastPollTimer = setInterval(function () {
            if (typeof document !== "undefined" && document.hidden) return;
            fetchFirebaseBroadcastOnce();
          }, 60000);
        }
      }

      function sendFirebaseBroadcast(action, seconds, message, isRetry) {
        if (typeof fetch !== "function") return Promise.resolve(false);
        var cmdId = "cmd_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
        safeStorageSet(LAST_CMD_STORAGE, cmdId);
        var payload = {
          cmdId: cmdId,
          action: String(action || "announce"),
          seconds: Number(seconds) || 10,
          message: String(message || "").slice(0, 220),
          version: "30.0.0",
          ts: Date.now(),
          issuedAt: Date.now()
        };
        var tokP = (typeof window.ThaiHistoryGetFreshAdminToken === "function")
          ? window.ThaiHistoryGetFreshAdminToken(!!isRetry)
          : Promise.resolve((typeof window.ThaiHistoryGetAdminToken === "function") ? window.ThaiHistoryGetAdminToken() : "");
        return Promise.resolve(tokP).then(function (adminTok) {
          adminTok = typeof adminTok === "string" ? adminTok.trim() : "";
          var fbUrl = FIREBASE_DB_URL + "/admin_broadcast.json" + (adminTok ? ("?auth=" + encodeURIComponent(adminTok)) : "");
          return fetch(fbUrl, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }).then(function (r) {
            if (!r.ok) {
              return r.json().catch(function () { return null; }).then(function (eb) {
                if (!isRetry && (r.status === 400 || r.status === 401)) {
                  return sendFirebaseBroadcast(action, seconds, message, true).then(function (okRetry) {
                    if (okRetry) return true;
                    if (window.firebase && window.firebase.database && window.firebase.apps && window.firebase.apps.length) {
                      return window.firebase.database().ref("admin_broadcast").set(payload).then(function () {
                        updateFirebaseStatusUI(true, "ส่งคำสั่งขึ้นเซิร์ฟเวอร์แล้ว (ผ่าน SDK)");
                        return true;
                      }).catch(function () { return false; });
                    }
                    return false;
                  });
                }
                var detail = (eb && eb.error) ? (" (" + eb.error + ")") : "";
                throw new Error(r.status === 401 ? "กรุณาเข้าสู่ระบบผู้ดูแลด้วยบัญชี Google ก่อนส่งคำสั่งข้ามเครื่อง" : ("HTTP " + r.status + detail));
              });
            }
            updateFirebaseStatusUI(true, "ส่งคำสั่งขึ้นเซิร์ฟเวอร์แล้ว");
            return true;
          });
        }).catch(function (err) {
          updateFirebaseStatusUI(false, err && err.message ? err.message : "ส่งไม่สำเร็จ");
          return false;
        });
      }

      // Wire Admin Remote Broadcast Buttons to Firebase
      safeBind("btn-admin-send-broadcast", "click", function () {
        playAdminRealSfx("newmotd", 0.85);
        var inp = document.getElementById("input-admin-broadcast-msg");
        var msg = inp ? inp.value.trim() : "";
        if (!msg) { announce("พิมพ์ข้อความประกาศก่อนนะครับ"); return; }
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          showGlobalBroadcast("ประกาศจากผู้ดูแลระบบ: " + msg, false);
          return sendFirebaseBroadcast("announce", 0, msg).then(function (ok) {
            var st = document.getElementById("admin-ops-status");
            if (st) st.textContent = ok
              ? "ส่งประกาศถึงผู้เล่นทุกคนบนทุกเครื่องเรียบร้อยแล้วครับ!"
              : "ส่งขึ้นเซิร์ฟเวอร์ไม่สำเร็จ (แสดงเฉพาะเครื่องนี้ชั่วคราว)";
            announce(ok ? "ส่งประกาศถึงผู้เล่นทุกคนเรียบร้อยแล้ว" : "ส่งประกาศไม่สำเร็จ");
          });
        });
      });

      safeBind("btn-admin-clear-broadcast", "click", function () {
        playAdminRealSfx("newmotd", 0.75);
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          hideGlobalBroadcast();
          return sendFirebaseBroadcast("dismiss", 0, "").then(function (ok) {
            var st = document.getElementById("admin-ops-status");
            if (st) st.textContent = ok ? "ปิดประกาศกลางบนทุกเครื่องเรียบร้อยแล้วครับ" : "ปิดประกาศเฉพาะเครื่องนี้แล้ว";
            announce("ปิดประกาศกลางเรียบร้อยแล้ว");
          });
        });
      });

      rebindClean("btn-admin-restart-game", function () {
        playAdminRealSfx("restart", 0.85);
        var sec = getSelectedCountdownSec();
        var st = document.getElementById("admin-ops-status");
        if (st) st.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดเพื่อรีสตาร์ทเกม...";
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          if (st) st.textContent = "กำลังส่งคำสั่งรีสตาร์ทพร้อมนับถอยหลัง " + sec + " วินาทีไปยังทุกเครื่อง...";
          return sendFirebaseBroadcast("restart", sec, "ผู้ดูแลระบบกำลังรีสตาร์ทเกมใหม่").then(function (ok) {
            if (!ok) {
              if (st) st.textContent = "ส่งคำสั่งรีสตาร์ทขึ้นเซิร์ฟเวอร์ไม่สำเร็จ กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุดอีกครั้งครับ";
              announce("ส่งคำสั่งรีสตาร์ทขึ้นเซิร์ฟเวอร์ไม่สำเร็จ กรุณายืนยันตัวตนผู้ดูแลอีกครั้งครับ", "assertive");
              return;
            }
            startAdminCountdown("เกมกำลังจะรีสตาร์ทระบบใหม่กลับหน้าหลัก", sec, function () {
              hideGlobalBroadcast();
              restartCurrentGameClean(true);
            });
          });
        });
      });

      rebindClean("btn-admin-clear-junk", function () {
        playAdminRealSfx("garbage", 0.85);
        var sec = getSelectedCountdownSec();
        var st = document.getElementById("admin-ops-status");
        if (st) st.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดเพื่อล้างแคชและขยะระบบ...";
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: true }).then(function (sess) {
          if (!sess || !sess.ok) return;
          if (st) st.textContent = "กำลังส่งคำสั่งล้างแคชพร้อมนับถอยหลัง " + sec + " วินาทีไปยังทุกเครื่อง...";
          return sendFirebaseBroadcast("clear_cache", sec, "ผู้ดูแลระบบกำลังล้างแคชและเพิ่มความเร็วเกม").then(function (ok) {
            if (!ok) {
              if (st) st.textContent = "ส่งคำสั่งขึ้นเซิร์ฟเวอร์ไม่สำเร็จ กำลังล้างแคชเฉพาะเครื่องนี้แทนครับ";
            }
            startAdminCountdown("ระบบกำลังจะล้างแคชและข้อมูลขยะเพื่อเพิ่มความเร็ว", sec, function () {
              hideGlobalBroadcast();
              clearCacheAndJunkOnly();
            });
          });
        });
      });

      rebindClean("btn-cancel-countdown", function () {
        playAdminRealSfx("newmotd", 0.75);
        cancelActiveCountdown(false);
        ensureAdminGoogleSignedInBeforeBroadcast({ interactive: false }).then(function (sess) {
          if (sess && sess.ok) sendFirebaseBroadcast("cancel", 0, "");
        });
        var st = document.getElementById("admin-ops-status");
        if (st) st.textContent = "ยกเลิกคำสั่งนับถอยหลังบนทุกเครื่องเรียบร้อยแล้วครับ";
      });

      // Global Leaderboard (12-Country World Explorer)
      function refreshGlobalLeaderboard() {
        var st = document.getElementById("gps-leaderboard-status");
        var ul = document.getElementById("gps-leaderboard-list");
        if (typeof fetch !== "function") return;
        fetch(FIREBASE_DB_URL + "/leaderboard.json?t=" + Date.now())
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (!ul) return;
            ul.innerHTML = "";
            if (!data || typeof data !== "object") {
              if (st) st.textContent = "ยังไม่มีผู้เล่นส่งคะแนนขึ้นกระดานรวม เป็นคนแรกเลยครับ!";
              return;
            }
            var rows = [];
            for (var k in data) {
              if (data[k] && typeof data[k].points === "number") rows.push(data[k]);
            }
            rows.sort(function (a, b) { return b.points - a.points; });
            rows = rows.slice(0, 10);
            if (st) st.textContent = "อันดับนักสำรวจโลกสูงสุด 10 อันดับแรก (อัปเดตสดจาก Firebase):";
            rows.forEach(function (row, idx) {
              var li = document.createElement("li");
              li.textContent = "อันดับ " + (idx + 1) + ": " + (row.alias || "นักเดินทาง") + " | " + row.points + " คะแนน | พาสปอร์ต " + (row.countries || 0) + "/12 ประเทศ";
              ul.appendChild(li);
            });
          })
          .catch(function () {
            if (st) st.textContent = "โหลดอันดับออนไลน์ไม่สำเร็จชั่วคราวครับ";
          });
      }

      safeBind("btn-refresh-leaderboard", "click", function () {
        refreshGlobalLeaderboard();
        announce("กำลังอัปเดตอันดับคะแนนล่าสุดครับ");
      });

      safeBind("btn-sync-leaderboard", "click", function () {
        var st = document.getElementById("gps-leaderboard-status");
        var inp = document.getElementById("input-leaderboard-name");
        var alias = inp ? inp.value.trim() : "";
        if (!alias) alias = "นักเดินทางไทย";
        var p = getPassportState();
        if (typeof fetch !== "function") return;
        var authP = (window.ThaiHistoryFirebaseAuth && typeof window.ThaiHistoryFirebaseAuth.ensureAnonAuth === "function")
          ? window.ThaiHistoryFirebaseAuth.ensureAnonAuth()
          : Promise.resolve(null);
        authP.then(function (sess) {
          var uid = (sess && sess.localId) ? sess.localId : getAnonPlayerUid();
          var tok = (sess && sess.idToken) ? ("?auth=" + encodeURIComponent(sess.idToken)) : "";
          return fetch(FIREBASE_DB_URL + "/leaderboard/" + encodeURIComponent(uid) + ".json" + tok, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              alias: alias.slice(0, 24),
              points: p.points || 0,
              countries: (p.stamped && p.stamped.length) || 0,
              updatedAt: Date.now()
            })
          });
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          try { AudioEngine.playCue("win"); } catch (e) {}
          if (st) st.textContent = "บันทึกคะแนนของ " + alias + " (" + p.points + " คะแนน) ขึ้นกระดานรวมเรียบร้อยแล้ว!";
          announce("ส่งคะแนนขึ้นกระดานรวมเรียบร้อยแล้วครับ");
          refreshGlobalLeaderboard();
        }).catch(function () {
          if (st) st.textContent = "ส่งคะแนนไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ตนะครับ";
        });
      });

      rebindClean("btn-view-world-gps", function () {
        populateGpsCountrySelector();
        renderPassportHeader();
        refreshGlobalLeaderboard();
        renderLearningHistoryUI();
        showScreen("screen-world-gps", "world-gps-heading");
        announce("เข้าสู่โหมดออกเดินทางข้ามยุค 12 ประเทศและกระดานคะแนนออนไลน์แล้วครับ");
      });

      window.__thStartBroadcastIfConsented = startFirebaseRealtimeListener;
      startFirebaseRealtimeListener();

    
      // =========================================================================
      // v12.0 BATCH SYSTEMS: SFX-Only, Companion, Time Relics, Multiple Endings, Daily Challenge
      // =========================================================================

      function syncSfxOnlyBtn() {
        var btn = document.getElementById("btn-toggle-sfx-only");
        if (!btn || !window.AudioEngine || typeof AudioEngine.isSfxOnly !== "function") return;
        var active = AudioEngine.isSfxOnly();
        btn.setAttribute("aria-pressed", active ? "true" : "false");
        btn.textContent = active ? "โหมดเฉพาะเสียงเอฟเฟกต์ (ปิดเพลงวนลูป): เปิด" : "โหมดเฉพาะเสียงเอฟเฟกต์ (ปิดเพลงวนลูป): ปิด";
      }
      safeBind("btn-toggle-sfx-only", "click", function () {
        if (!window.AudioEngine || typeof AudioEngine.setSfxOnly !== "function") return;
        var next = !AudioEngine.isSfxOnly();
        AudioEngine.setSfxOnly(next);
        syncSfxOnlyBtn();
        try { AudioEngine.playCue("choice"); } catch (e) {}
        announce(next ? "เปิดโหมดเฉพาะเสียงเอฟเฟกต์แล้ว ปิดเพลงวนลูปเพื่อไม่ให้รบกวนเสียงอ่านหน้าจอ" : "เปิดเสียงเพลงบรรยากาศประจำยุคแล้วครับ");
      });
      syncSfxOnlyBtn();

      var TIME_RELICS = [
        { id: "relic-bailan", name: "คัมภีร์ใบลานสุโขทัย", eraPrefix: "sukhothai", bonusText: "ใช้ภูมิปัญญาโบราณช่วยเจรจาอย่างสันติ (+15 ปัญญา, +10 ชื่อเสียง)" },
        { id: "relic-podduang", name: "เหรียญพดด้วงอยุธยา", eraPrefix: "ayutthaya", bonusText: "ใช้ทุนสำรองและเครือข่ายการค้า (+15 ฐานะ, +10 ปัญญา)" },
        { id: "relic-namphi", name: "ดาบเหล็กน้ำพี้ธนบุรี", eraPrefix: "thonburi", bonusText: "ปลุกใจและความกล้าหาญฝ่าวิกฤต (+15 ชื่อเสียง, +10 สุขภาพ)" },
        { id: "relic-compass", name: "เข็มทิศเรือสำเภา ร.3", eraPrefix: "r1-r3", bonusText: "อ่านทิศทางลมและเส้นทางเดินเรือแม่นยำ (+15 ปัญญา, +10 ฐานะ)" },
        { id: "relic-telegraph", name: "รหัสโทรเลขปฏิรูป ร.5", eraPrefix: "r4-r5", bonusText: "ส่งข่าวสารทันท่วงทีและใช้กฎหมายสมัยใหม่ (+15 ปัญญา, +10 ชื่อเสียง)" },
        { id: "relic-radio", name: "วิทยุทรานซิสเตอร์ 2475", eraPrefix: "r6-2540", bonusText: "เชื่อมข่าวสารประชาชนและชุมชน (+15 ความสุข, +10 ปัญญา)" }
      ];

      function getCollectedRelics() {
        try {
          var raw = localStorage.getItem("th_time_relics_v1");
          var arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
      }

      function addCollectedRelic(relicId) {
        var list = getCollectedRelics();
        if (list.indexOf(relicId) === -1) {
          list.push(relicId);
          try { localStorage.setItem("th_time_relics_v1", JSON.stringify(list)); } catch (e) {}
          return true;
        }
        return false;
      }

      function renderActiveRelicsBanner() {
        var box = document.getElementById("active-relics-box");
        if (!box) return;
        var owned = getCollectedRelics();
        if (!owned.length) {
          box.textContent = "มรดกข้ามยุคที่พกติดตัว: ยังไม่มี (เล่นจบ 1 ชีวิตเพื่อรับไอเทมมรดกข้ามยุคชิ้นแรก!)";
          return;
        }
        var names = owned.map(function (id) {
          var found = TIME_RELICS.filter(function (r) { return r.id === id; })[0];
          return found ? found.name : id;
        });
        box.textContent = "มรดกข้ามยุคที่พกติดตัว (" + names.length + "/6): " + names.join(", ");
      }

      var ERA_COMPANIONS = window.TH_WORLD.ERA_COMPANIONS;

      function updateCompanionHint(eraId) {
        var box = document.getElementById("companion-hint-box");
        var txt = document.getElementById("companion-hint-text");
        if (!box || !txt) return;
        var eid = String(eraId || "");
        var key = "present";
        if (eid.indexOf("sukhothai") === 0) key = "sukhothai";
        else if (eid.indexOf("ayutthaya") === 0) key = "ayutthaya";
        else if (eid === "thonburi") key = "thonburi";
        else if (eid === "r1-r3") key = "r1-r3";
        else if (eid === "r4-r5") key = "r4-r5";
        else if (eid === "r6-2540") key = "r6-2540";
        var comp = ERA_COMPANIONS[key] || ERA_COMPANIONS.present;
        var tip = comp.tips[Math.floor(Math.random() * comp.tips.length)];
        box.classList.remove("hidden");
        txt.textContent = "คู่หูประจำยุค — " + comp.name + ": \"" + tip + "\"";
      }

      var choicesObsTarget = document.getElementById("choices-container");
      if (choicesObsTarget && typeof MutationObserver === "function") {
        var obs = new MutationObserver(function () {
          renderActiveRelicsBanner();
          var eraSel = document.getElementById("select-era");
          var curEra = (typeof state !== "undefined" && state && state.eraId) ? state.eraId : (eraSel ? eraSel.value : "present");
          updateCompanionHint(curEra);

          var existingRelicBtn = choicesObsTarget.querySelector("[data-relic-bonus='1']");
          var existingChoices = choicesObsTarget.querySelectorAll("button[data-choice]");
          var owned = getCollectedRelics();
          if (!existingRelicBtn && existingChoices.length > 0 && existingChoices.length < 4 && owned.length > 0 && typeof state !== "undefined" && state && !state.ended) {
            var relicId = owned[Math.floor(Math.random() * owned.length)];
            var relicObj = TIME_RELICS.filter(function (r) { return r.id === relicId; })[0];
            if (relicObj) {
              var nextIdx = existingChoices.length + 1;
              var rBtn = document.createElement("button");
              rBtn.type = "button";
              rBtn.className = "btn btn-block";
              rBtn.setAttribute("data-choice", String(nextIdx));
              rBtn.setAttribute("data-relic-bonus", "1");
              rBtn.textContent = nextIdx + ". [มรดกข้ามยุค: ใช้ " + relicObj.name + "] " + relicObj.bonusText;
              rBtn.addEventListener("click", function () {
                try { AudioEngine.playCue("artifact"); } catch (e) {}
                if (state.stats) {
                  state.stats.knowledge = Math.min(100, (state.stats.knowledge || 50) + 15);
                  state.stats.reputation = Math.min(100, (state.stats.reputation || 50) + 10);
                  state.stats.wealth = Math.min(100, (state.stats.wealth || 50) + 10);
                }
                var outBox = null;
                var outText = document.getElementById("outcome-text");
                if (outBox && outText) {
                  outBox.classList.remove("hidden");
                  outText.textContent = "พลังแห่งมรดกข้ามยุค (" + relicObj.name + ") ช่วยเปิดทางสำเร็จ! " + relicObj.bonusText;
                }
                announce("ใช้มรดกข้ามยุค " + relicObj.name + " สำเร็จ ได้รับโบนัสค่าสถานะแล้วครับ");
                rBtn.disabled = true;
              });
              choicesObsTarget.appendChild(rBtn);
            }
          }
        });
        obs.observe(choicesObsTarget, { childList: true });
      }

      var summaryObsTarget = document.getElementById("summary-body");
      if (summaryObsTarget && typeof MutationObserver === "function") {
        var obsSum = new MutationObserver(function () {
          if (summaryObsTarget.querySelector("#life-ending-badge")) return;
          var st = (typeof state !== "undefined" && state && state.stats) ? state.stats : { wealth: 50, health: 50, happiness: 50, reputation: 50, knowledge: 50 };
          var endingTitle = "นักเดินทางข้ามกาลเวลา";
          var endingDesc = "คุณผ่านบททดสอบประวัติศาสตร์มาได้ด้วยความสมดุล";
          if ((st.knowledge || 0) >= 80 && (st.reputation || 0) >= 70) {
            endingTitle = "จอมปราชญ์ผู้หยั่งรู้";
            endingDesc = "ปัญญาและความซื่อสัตย์ของคุณถูกจารึกไว้เป็นแบบอย่างแก่คนรุ่นหลัง";
          } else if ((st.wealth || 0) >= 80) {
            endingTitle = "คหบดีสำเภาทองคำ";
            endingDesc = "ความเฉียบแหลมทางการค้าสร้างความมั่งคั่งและช่วยอุปถัมภ์ชุมชนได้กว้างขวาง";
          } else if ((st.reputation || 0) >= 80) {
            endingTitle = "ขุนนางตงฉินขวัญใจราษฎร";
            endingDesc = "ผู้คนต่างกล่าวขานถึงความยุติธรรมและความเสียสละของคุณ";
          } else if ((st.happiness || 0) >= 80 && (st.health || 0) >= 75) {
            endingTitle = "ผู้ครองชีวิตอันเป็นสุข";
            endingDesc = "คุณรักษาสมดุลกายใจและครอบครัวได้อย่างงดงามท่ามกลางความเปลี่ยนแปลง";
          } else if ((st.health || 0) < 40) {
            endingTitle = "วีรชนผู้ฝ่ามรสุมชีวิต";
            endingDesc = "แม้ต้องเผชิญความยากลำบากและบททดสอบหนัก แต่จิตใจของคุณไม่เคยยอมแพ้";
          }

          var unlocked = [];
          try {
            unlocked = JSON.parse(localStorage.getItem("th_unlocked_endings_v1") || "[]");
            if (!Array.isArray(unlocked)) unlocked = [];
          } catch (e) { unlocked = []; }
          if (unlocked.indexOf(endingTitle) === -1) {
            unlocked.push(endingTitle);
            try { localStorage.setItem("th_unlocked_endings_v1", JSON.stringify(unlocked)); } catch (e) {}
          }

          var curEra = (typeof state !== "undefined" && state && state.eraId) ? String(state.eraId) : "sukhothai";
          var matchedRelic = TIME_RELICS.filter(function (r) { return curEra.indexOf(r.eraPrefix) === 0; })[0] || TIME_RELICS[0];
          var isNewRelic = addCollectedRelic(matchedRelic.id);

          var div = document.createElement("div");
          div.id = "life-ending-badge";
          div.className = "mission-box";
          div.style.marginTop = "12px";
          div.innerHTML =
            "<p><strong>ฉายาชีวิต (Multiple Ending):</strong> " + escapeHtml(endingTitle) + " (ปลดล็อกฉากจบแล้ว " + unlocked.length + " แบบ)</p>" +
            "<p>" + escapeHtml(endingDesc) + "</p>" +
            "<p><strong>มรดกข้ามยุคที่ได้รับ:</strong> " + escapeHtml(matchedRelic.name) + (isNewRelic ? " (ปลดล็อกใหม่! นำไปใช้ในรอบหน้าได้)" : " (มีในคลังแล้ว)") + "</p>";
          summaryObsTarget.appendChild(div);
        });
        obsSum.observe(summaryObsTarget, { childList: true });
      }

      var DAILY_CHALLENGES = window.TH_WORLD.DAILY_CHALLENGES;

      function getTodayKey() {
        var d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      }

      function getDailyChallengeIndex() {
        var key = getTodayKey();
        var sum = 0;
        for (var i = 0; i < key.length; i++) sum += key.charCodeAt(i);
        return sum % DAILY_CHALLENGES.length;
      }

      function openDailyChallenge() {
        var todayKey = getTodayKey();
        var ch = DAILY_CHALLENGES[getDailyChallengeIndex()];
        var dateLbl = document.getElementById("daily-date-label");
        var eraTag = document.getElementById("daily-era-tag");
        var qEl = document.getElementById("daily-question");
        var choicesEl = document.getElementById("daily-choices");
        var resBox = document.getElementById("daily-result-box");
        var resText = document.getElementById("daily-result-text");
        var factText = document.getElementById("daily-fact-text");

        if (dateLbl) dateLbl.textContent = "ประจำวันที่ " + todayKey + " (ตอบได้วันละ 1 โจทย์)";
        if (eraTag) eraTag.textContent = "ยุคสมัย: " + ch.era;
        if (qEl) qEl.textContent = ch.q;
        if (resBox) resBox.classList.add("hidden");
        if (choicesEl) {
          choicesEl.innerHTML = "";
          ch.opts.forEach(function (opt, idx) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-block";
            btn.textContent = (idx + 1) + ". " + opt.text;
            btn.addEventListener("click", function () {
              try { AudioEngine.playCue(opt.pts >= 30 ? "win" : "choice"); } catch (e) {}
              var alreadyDone = false;
              try { alreadyDone = localStorage.getItem("th_daily_challenge_done_v1") === todayKey; } catch (e) {}
              if (!alreadyDone) {
                try { localStorage.setItem("th_daily_challenge_done_v1", todayKey); } catch (e) {}
                try { if (window.ThaiHistoryChronicle) window.ThaiHistoryChronicle.markTask("dailyQuiz"); } catch (_) {}
                var p = getPassportState();
                p.points += opt.pts;
                savePassportState(p);
              }
              if (resBox) resBox.classList.remove("hidden");
              if (resText) resText.textContent = opt.msg + (alreadyDone ? " (วันนี้คุณรับคะแนนประจำวันไปแล้ว รอบนี้เป็นการทบทวนครับ)" : "");
              if (factText) factText.textContent = "เกร็ดประวัติศาสตร์: " + opt.fact;
              announce(opt.msg + " " + opt.fact);
            });
            choicesEl.appendChild(btn);
          });
        }
        showScreen("screen-daily-challenge", "daily-heading");
        announce("เข้าสู่ภารกิจท้าทายประวัติศาสตร์ประจำวัน " + ch.era);
      }

      safeBind("btn-daily-challenge", "click", openDailyChallenge);
      safeBind("btn-close-daily", "click", function () {
        showScreen("screen-start", "start-heading");
        announce("กลับสู่หน้าแรกแล้วครับ");
      });


      /* =========================================================
         v12.2 STABILITY, VOICE MODE, QUICK PAD, DIALOG & ERROR GUARD
         ========================================================= */
      (function initV122StabilitySuite() {
        // 1. Voice Mode Selector (Screen Reader vs Browser TTS)
        var btnVoiceSR = document.getElementById("btn-voice-mode-sr");
        var btnVoiceTTS = document.getElementById("btn-voice-mode-tts");
        var voiceDesc = document.getElementById("voice-mode-desc");
        var currentVoiceMode = "sr";
        try {
          var savedVM = localStorage.getItem("th_voice_mode_v12_2");
          if (savedVM === "tts" || savedVM === "sr") currentVoiceMode = savedVM;
        } catch (_) {}

        function applyVoiceMode(mode, shouldAnnounce) {
          currentVoiceMode = (mode === "tts") ? "tts" : "sr";
          window.__thVoiceMode = currentVoiceMode;
          try { localStorage.setItem("th_voice_mode_v12_2", currentVoiceMode); } catch (_) {}
          if (btnVoiceSR) btnVoiceSR.setAttribute("aria-pressed", currentVoiceMode === "sr" ? "true" : "false");
          if (btnVoiceTTS) btnVoiceTTS.setAttribute("aria-pressed", currentVoiceMode === "tts" ? "true" : "false");
          if (currentVoiceMode === "sr") {
            if (typeof window.__stopThaiNarrator === "function") {
              try { window.__stopThaiNarrator(true); } catch (_) {}
            }
            if (voiceDesc) voiceDesc.textContent = "กำลังใช้โหมดโปรแกรมอ่านหน้าจอ (ปิดเสียงอ่านเบราว์เซอร์เพื่อไม่ให้พูดตีกัน)";
          } else {
            if (voiceDesc) voiceDesc.textContent = "กำลังใช้โหมดเสียงพูดของเบราว์เซอร์ (เหมาะกับผู้ที่ไม่ได้เปิดโปรแกรมอ่านหน้าจอ)";
          }
          if (shouldAnnounce) {
            announce(currentVoiceMode === "sr"
              ? "ตั้งค่าเป็นโหมดโปรแกรมอ่านหน้าจอแล้ว ปิดเสียงอ่านของเบราว์เซอร์เพื่อไม่ให้พูดตีกันครับ"
              : "ตั้งค่าเป็นโหมดเสียงพูดของเบราว์เซอร์แล้วครับ", "assertive");
          }
        }
        applyVoiceMode(currentVoiceMode, false);
        if (btnVoiceSR) btnVoiceSR.addEventListener("click", function () { applyVoiceMode("sr", true); });
        if (btnVoiceTTS) btnVoiceTTS.addEventListener("click", function () { applyVoiceMode("tts", true); });

        // 2. Persistent Mobile Quick-Access Utility Bar
        var btnQBack = document.getElementById("btn-quick-back");
        var btnQRepeat = document.getElementById("btn-quick-repeat");
        var btnQVolDown = document.getElementById("btn-quick-vol-down");
        var btnQVolUp = document.getElementById("btn-quick-vol-up");
        var btnQExit = document.getElementById("btn-quick-safe-exit");
        var btnSafeReturn = document.getElementById("btn-safe-exit-return");

        if (btnQBack) {
          btnQBack.addEventListener("click", function () {
            try { if (typeof saveAutoState === "function") saveAutoState(); } catch (_) {}
            if (typeof showScreen === "function") showScreen("screen-start", "start-heading");
            announce("บันทึกสถานะและกลับสู่หน้าแรกแล้วครับ", "assertive");
          });
        }
        if (btnQRepeat) {
          btnQRepeat.addEventListener("click", function () {
            if (typeof window.repeatLastAnnouncement === "function") window.repeatLastAnnouncement();
          });
        }
        if (btnQVolDown) {
          btnQVolDown.addEventListener("click", function () {
            if (window.AudioEngine && typeof window.AudioEngine.stepVolume === "function") {
              var res = window.AudioEngine.stepVolume(-1);
              announce("ระดับเสียงเกม: " + (res ? res.label : "ลดเสียงแล้ว"), "assertive");
            }
          });
        }
        if (btnQVolUp) {
          btnQVolUp.addEventListener("click", function () {
            if (window.AudioEngine && typeof window.AudioEngine.stepVolume === "function") {
              var res = window.AudioEngine.stepVolume(1);
              announce("ระดับเสียงเกม: " + (res ? res.label : "เพิ่มเสียงแล้ว"), "assertive");
            }
          });
        }
        if (btnQExit) {
          btnQExit.addEventListener("click", function () {
            try { if (typeof saveAutoState === "function") saveAutoState(); } catch (_) {}
            try { if (window.AudioEngine && typeof window.AudioEngine.stopAll === "function") window.AudioEngine.stopAll(); } catch (_) {}
            try { if (typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true); } catch (_) {}
            if (typeof showScreen === "function") showScreen("screen-safe-exit", "safe-exit-heading");
            announce("บันทึกความก้าวหน้าและออกจากเกมอย่างปลอดภัยแล้วครับ สามารถปิดแท็บนี้ได้ทันที", "assertive");
          });
        }
        if (btnSafeReturn) {
          btnSafeReturn.addEventListener("click", function () {
            if (typeof showScreen === "function") showScreen("screen-start", "start-heading");
            announce("กลับเข้าสู่หน้าแรกของเกมแล้วครับ", "assertive");
          });
        }

        // Alt+R keyboard shortcut to repeat last announcement safely without colliding with inputs
        /* Alt+R handled once by ThaiHistorySpeechHistory above to prevent double-speaking */

        // 3. Accessible Modal Dialog (replaces browser prompt/confirm safely for VoiceOver/NVDA)
        var dlg = document.getElementById("th-accessible-dialog");
        var dlgTitle = document.getElementById("th-dialog-title");
        var dlgDesc = document.getElementById("th-dialog-desc");
        var dlgLabel = document.getElementById("th-dialog-label");
        var dlgInput = document.getElementById("th-dialog-input");
        var dlgForm = document.getElementById("th-dialog-form");
        var dlgCancel = document.getElementById("th-dialog-cancel");
        var dlgOk = document.getElementById("th-dialog-ok");
        var dlgResolve = null;
        var dlgPrevFocus = null;
        var dlgMode = "prompt";

        function setBackgroundInert(isInert) {
          if (window.ThaiHistoryModalInert && dlg) {
            if (isInert) window.ThaiHistoryModalInert.acquire(dlg);
            else window.ThaiHistoryModalInert.release(dlg);
            return;
          }
          var shell = document.getElementById("app-shell");
          if (!shell) return;
          if (isInert) {
            shell.setAttribute("aria-hidden", "true");
            try { shell.inert = true; } catch (_) {}
          } else {
            shell.removeAttribute("aria-hidden");
            try { shell.inert = false; } catch (_) {}
          }
        }

        function closeAccessibleDialog(result) {
          if (!dlg) return;
          dlg.classList.add("hidden");
          dlg.hidden = true;
          var mLive = document.getElementById("th-dialog-live");
          if (mLive) mLive.textContent = "";
          setBackgroundInert(false);
          var resFn = dlgResolve;
          dlgResolve = null;
          if (dlgPrevFocus && typeof dlgPrevFocus.focus === "function") {
            try { dlgPrevFocus.focus(); } catch (_) {}
          }
          dlgPrevFocus = null;
          if (typeof resFn === "function") resFn(result);
        }

        if (dlg && dlgForm) {
          dlgForm.addEventListener("submit", function (ev) {
            ev.preventDefault();
            if (dlgMode === "confirm") closeAccessibleDialog(true);
            else closeAccessibleDialog(dlgInput ? dlgInput.value : "");
          });
          if (dlgCancel) {
            dlgCancel.addEventListener("click", function () {
              closeAccessibleDialog(dlgMode === "confirm" ? false : null);
            });
          }
          dlg.addEventListener("keydown", function (ev) {
            if (ev.key === "Escape") {
              ev.preventDefault();
              closeAccessibleDialog(dlgMode === "confirm" ? false : null);
              return;
            }
            if (ev.key === "Tab") {
              var focusables = Array.prototype.slice.call(
                dlg.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
              ).filter(function (el) {
                return !el.hidden && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden" && el.getClientRects().length > 0;
              });
              if (!focusables.length) return;
              var firstEl = focusables[0];
              var lastEl = focusables[focusables.length - 1];
              if (ev.shiftKey) {
                if (document.activeElement === firstEl || !dlg.contains(document.activeElement)) {
                  ev.preventDefault();
                  lastEl.focus();
                }
              } else {
                if (document.activeElement === lastEl || !dlg.contains(document.activeElement)) {
                  ev.preventDefault();
                  firstEl.focus();
                }
              }
            }
          });
        }

        window.thAccessiblePrompt = function (opts) {
          opts = opts || {};
          if (!dlg || !dlgInput) return Promise.resolve(null);
          dlgMode = "prompt";
          dlgPrevFocus = document.activeElement;
          if (dlgTitle) dlgTitle.textContent = opts.title || "กรอกข้อมูล";
          if (dlgDesc) dlgDesc.textContent = opts.description || "";
          if (dlgLabel) { dlgLabel.textContent = opts.label || "ข้อความ"; dlgLabel.style.display = "block"; }
          dlgInput.style.display = "block";
          dlgInput.value = opts.defaultValue || "";
          dlgInput.placeholder = opts.placeholder || "";
          if (dlgOk) dlgOk.textContent = opts.okText || "ตกลง";
          if (dlgCancel) dlgCancel.textContent = opts.cancelText || "ยกเลิก";
          setBackgroundInert(true);
          dlg.hidden = false;
          dlg.classList.remove("hidden");
          setTimeout(function () { try { dlgInput.focus(); } catch (_) {} }, 40);
          announce((opts.title || "กรอกข้อมูล") + " " + (opts.description || ""), "assertive");
          return new Promise(function (resolve) { dlgResolve = resolve; });
        };

        window.thAccessibleConfirm = function (opts) {
          opts = opts || {};
          if (!dlg || !dlgInput) return Promise.resolve(false);
          dlgMode = "confirm";
          dlgPrevFocus = document.activeElement;
          if (dlgTitle) dlgTitle.textContent = opts.title || "ยืนยันการทำรายการ";
          if (dlgDesc) dlgDesc.textContent = opts.description || "";
          if (dlgLabel) dlgLabel.style.display = "none";
          dlgInput.style.display = "none";
          if (dlgOk) dlgOk.textContent = opts.okText || "ยืนยัน";
          if (dlgCancel) dlgCancel.textContent = opts.cancelText || "ยกเลิก";
          setBackgroundInert(true);
          dlg.hidden = false;
          dlg.classList.remove("hidden");
          setTimeout(function () { try { if (dlgOk) dlgOk.focus(); } catch (_) {} }, 40);
          announce((opts.title || "ยืนยันการทำรายการ") + " " + (opts.description || ""), "assertive");
          return new Promise(function (resolve) { dlgResolve = resolve; });
        };

        // 4. Global Runtime Error Guard & Self-Recovery
        var errorLogs = [];
        var guardBanner = null;
        var guardMsg = null;
        var btnGuardRecover = null;
        var btnGuardCopy = null;
        var btnGuardDismiss = null;

        function recordRuntimeError(source, detail, silentOnly) {
          var entry = {
            ts: new Date().toISOString(),
            source: String(source || "runtime").slice(0, 40),
            detail: String(detail || "ไม่ทราบสาเหตุ").slice(0, 220)
          };
          errorLogs.push(entry);
          if (errorLogs.length > 10) errorLogs.shift();
          if (silentOnly) return;
          if (guardMsg) {
            guardMsg.textContent = "ตรวจพบอาการขัดข้องชั่วคราว (" + entry.source + ") ระบบป้องกันไม่ให้เกมค้างแล้ว คุณสามารถกดกู้คืนกลับหน้าหลักได้ทันที";
          }
          // Silent logging only (no popup banner)
          announce("ตรวจพบอาการขัดข้องชั่วคราว ระบบได้ป้องกันไม่ให้เกมค้างแล้ว สามารถกดปุ่มกู้คืนกลับสู่หน้าหลักได้ครับ", "assertive");
        }

        window.ThaiHistoryErrorGuard = {
          getLogs: function () { return errorLogs.slice(); },
          report: recordRuntimeError,
          clear: function () {
            errorLogs = [];
            if (guardBanner) {
              guardBanner.hidden = true;
              guardBanner.classList.add("hidden");
            }
          }
        };

        window.addEventListener("error", function (ev) {
          if (ev && ev.message) recordRuntimeError("script", ev.message, true);
        });
        window.addEventListener("unhandledrejection", function (ev) {
          var reason = ev && ev.reason ? (ev.reason.message || String(ev.reason)) : "network_or_async";
          recordRuntimeError("async", reason, true);
        });

        if (btnGuardRecover) {
          btnGuardRecover.addEventListener("click", function () {
            if (guardBanner) { guardBanner.hidden = true; guardBanner.classList.add("hidden"); }
            if (typeof showScreen === "function") showScreen("screen-start", "start-heading");
            announce("กู้คืนกลับสู่หน้าหลักอย่างปลอดภัยแล้วครับ", "assertive");
          });
        }
        if (btnGuardDismiss) {
          btnGuardDismiss.addEventListener("click", function () {
            if (guardBanner) { guardBanner.hidden = true; guardBanner.classList.add("hidden"); }
            announce("ปิดแถบแจ้งเตือนอาการขัดข้องแล้วครับ");
          });
        }
        if (btnGuardCopy) {
          btnGuardCopy.addEventListener("click", function () {
            var reportText = "THAI HISTORY v30.0.0 Diagnostic Log:\n" + errorLogs.map(function (e) {
              return "[" + e.ts + "] " + e.source + ": " + e.detail;
            }).join("\n");
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(reportText).then(function () {
                announce("คัดลอกข้อความอาการขัดข้องเรียบร้อยแล้ว สามารถส่งให้ผู้พัฒนาได้เลยครับ", "assertive");
              }).catch(function () {
                announce("ไม่สามารถคัดลอกอัตโนมัติได้ครับ", "assertive");
              });
            } else {
              announce("เบราว์เซอร์นี้ไม่รองรับการคัดลอกอัตโนมัติครับ", "assertive");
            }
          });
        }
      })();


      /* =========================================================
         v12.3 THAI SEASONAL CALENDAR & DAILY CHRONICLE STREAK
         ========================================================= */
      (function initV123SeasonalChronicle() {
        var STORAGE_KEY = "th_chronicle_streak_v12_3";
        var SEASONS = [
          {
            id: "summer",
            name: "ฤดูร้อน (มีนาคม ถึง พฤษภาคม)",
            festival: "เทศกาลสงกรานต์และตลาดน้ำแลกเปลี่ยนสินค้า",
            bonus: "โบนัสประจำฤดูกาล: การค้าและมิตรไมตรีในชุมชนเพิ่มขึ้น 15 เปอร์เซ็นต์",
            lore: "ในสังคมไทยโบราณ ช่วงหลังฤดูเก็บเกี่ยวและก่อนลงมือทำนารอบใหม่ ผู้คนจะร่วมทำบุญสงกรานต์ ซ่อมแซมเหมืองฝาย และแลกเปลี่ยนผลผลิตตามตลาดน้ำประจำท้องถิ่น"
          },
          {
            id: "rainy",
            name: "ฤดูฝน (มิถุนายน ถึง สิงหาคม)",
            festival: "ฤดูแรกนาขวัญและเทศกาลเข้าพรรษา",
            bonus: "โบนัสประจำฤดูกาล: แต้มภูมิปัญญาและคุณธรรมเพิ่มขึ้น 15 เปอร์เซ็นต์",
            lore: "เมื่อฝนต้นฤดูตกลงมา ชุมชนไทยจะเริ่มไถหว่านและปักดำข้าว ควบคู่กับประเพณีเข้าพรรษาที่เป็นศูนย์รวมการศึกษาธรรมะ ภาษา และศิลปวัฒนธรรมในวัดประจำหมู่บ้าน"
          },
          {
            id: "flood",
            name: "ฤดูน้ำหลาก (กันยายน ถึง พฤศจิกายน)",
            festival: "เทศกาลลอยกระทงและฤดูเดินเรือสำเภาค้าขาย",
            bonus: "โบนัสประจำฤดูกาล: การสำรวจเส้นทางน้ำและทรัพยากรเพิ่มขึ้น 15 เปอร์เซ็นต์",
            lore: "น้ำหลากจากภาคเหนือพัดพาตะกอนดินอันอุดมสมบูรณ์สู่ที่ราบลุ่มเจ้าพระยา เกิดวิถีชีวิตเรือนแพ การคมนาคมทางน้ำ และเทศกาลลอยกระทงเพื่อขอขมาและขอบคุณสายน้ำ"
          },
          {
            id: "cool",
            name: "ฤดูหนาว (ธันวาคม ถึง กุมภาพันธ์)",
            festival: "ฤดูเก็บเกี่ยว งานบุญข้าวใหม่ และการป้องกันบ้านเมือง",
            bonus: "โบนัสประจำฤดูกาล: ความสามัคคีและเกียรติยศเพิ่มขึ้น 15 เปอร์เซ็นต์",
            lore: "เมื่อน้ำลดและลมหนาวมาเยือน ชาวบ้านจะร่วมลงแขกเกี่ยวข้าว ทำบุญข้าวใหม่ และในเชิงประวัติศาสตร์การเมือง ฤดูแล้งยังเป็นช่วงสำคัญของการจัดทัพและดูแลความมั่นคงของหัวเมือง"
          }
        ];

        var DAILY_BULLETINS = [
          "จดหมายเหตุวันนี้: การลงแขกเกี่ยวข้าวสะท้อนหลักเศรษฐกิจพอพึ่งพาและความร่วมมือในชุมชนไทยตั้งแต่อดีต",
          "จดหมายเหตุวันนี้: เส้นทางการค้าทางน้ำในสมัยอยุธยาเชื่อมโยงสินค้าจากหัวเมืองในประเทศสู่เรือสำเภาต่างชาติ",
          "จดหมายเหตุวันนี้: ศิลาจารึกและสมุดไทยขาว-ดำ คือหลักฐานชั้นต้นที่ช่วยให้เราเข้าใจชีวิตคนธรรมดาในอดีต",
          "จดหมายเหตุวันนี้: วัดในชุมชนไทยโบราณทำหน้าที่ทั้งศูนย์กลางศาสนา โรงเรียน โรงพยาบาล และคลังศิลปะ",
          "จดหมายเหตุวันนี้: ภูมิปัญญาการสร้างเหมืองฝายของล้านนาเป็นต้นแบบการจัดการทรัพยากรน้ำอย่างมีส่วนร่วม"
        ];

        function getTodayStr() {
          var d = new Date();
          return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        }

        function getYesterdayStr() {
          var d = new Date(Date.now() - 86400000);
          return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        }

        function getRealSeasonIndex() {
          var m = new Date().getMonth() + 1;
          if (m >= 3 && m <= 5) return 0;
          if (m >= 6 && m <= 8) return 1;
          if (m >= 9 && m <= 11) return 2;
          return 3;
        }

        var viewedSeasonIdx = getRealSeasonIndex();

        function loadChronicle() {
          var today = getTodayStr();
          var def = {
            streak: 0,
            bestStreak: 0,
            totalMedals: 0,
            lastCompletedDay: "",
            today: today,
            tasks: { dailyQuiz: false, readSeason: false, playRound: false },
            medalAwardedToday: false
          };
          try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
              var parsed = JSON.parse(raw);
              if (parsed && typeof parsed === "object") {
                def.streak = Number(parsed.streak) || 0;
                def.bestStreak = Number(parsed.bestStreak) || 0;
                def.totalMedals = Number(parsed.totalMedals) || 0;
                def.lastCompletedDay = String(parsed.lastCompletedDay || "");
                if (parsed.today === today && parsed.tasks) {
                  def.tasks.dailyQuiz = !!parsed.tasks.dailyQuiz;
                  def.tasks.readSeason = !!parsed.tasks.readSeason;
                  def.tasks.playRound = !!parsed.tasks.playRound;
                  def.medalAwardedToday = !!parsed.medalAwardedToday;
                }
              }
            }
          } catch (_) {}
          return def;
        }

        function saveChronicle(st) {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (_) {}
        }

        function renderChronicleUI() {
          var st = loadChronicle();
          var s = SEASONS[viewedSeasonIdx] || SEASONS[0];
          var realSeason = SEASONS[getRealSeasonIndex()];
          var today = getTodayStr();
          var bIdx = 0;
          for (var i = 0; i < today.length; i++) bIdx += today.charCodeAt(i);
          var bulletin = DAILY_BULLETINS[bIdx % DAILY_BULLETINS.length];

          var startStrip = document.getElementById("start-season-streak-line");
          if (startStrip) {
            startStrip.textContent = "ปฏิทินฤดูกาลไทย: " + realSeason.name + " (" + realSeason.festival + ") | สถิติจดหมายเหตุต่อเนื่อง: " + st.streak + " วัน";
          }

          var sTitle = document.getElementById("season-current-title");
          var sBonus = document.getElementById("season-current-bonus");
          var sLore = document.getElementById("season-current-lore");
          if (sTitle) sTitle.textContent = s.name + " : " + s.festival;
          if (sBonus) sBonus.textContent = s.bonus;
          if (sLore) sLore.textContent = s.lore;

          var streakSum = document.getElementById("chronicle-streak-summary");
          if (streakSum) {
            streakSum.textContent = "สถิติเข้าเล่นต่อเนื่อง: " + st.streak + " วัน (สูงสุด " + st.bestStreak + " วัน | เหรียญตราจดหมายเหตุสะสม " + st.totalMedals + " เหรียญ)";
          }
          var bulEl = document.getElementById("chronicle-daily-bulletin");
          if (bulEl) bulEl.textContent = bulletin;

          var t1 = document.getElementById("cm-task-1");
          var t2 = document.getElementById("cm-task-2");
          var t3 = document.getElementById("cm-task-3");
          if (t1) t1.textContent = "ภารกิจที่ 1: ตอบโจทย์ท้าทายประวัติศาสตร์ประจำวันด้านล่าง (" + (st.tasks.dailyQuiz ? "สำเร็จแล้ว" : "ยังไม่สำเร็จ") + ")";
          if (t2) t2.textContent = "ภารกิจที่ 2: อ่านเกร็ดปฏิทินฤดูกาลไทยประจำวันนี้ (" + (st.tasks.readSeason ? "สำเร็จแล้ว" : "ยังไม่สำเร็จ") + ")";
          if (t3) t3.textContent = "ภารกิจที่ 3: เริ่มเล่นหรือสำรวจประวัติศาสตร์อย่างน้อย 1 รอบในวันนี้ (" + (st.tasks.playRound ? "สำเร็จแล้ว" : "ยังไม่สำเร็จ") + ")";

          var doneCount = (st.tasks.dailyQuiz ? 1 : 0) + (st.tasks.readSeason ? 1 : 0) + (st.tasks.playRound ? 1 : 0);
          var rewEl = document.getElementById("chronicle-reward-status");
          if (rewEl) {
            rewEl.textContent = st.medalAwardedToday
              ? "ยินดีด้วยครับ คุณทำภารกิจจดหมายเหตุครบทั้ง 3 ข้อและรับเหรียญตราประจำวันนี้แล้ว"
              : "ความคืบหน้าวันนี้: สำเร็จแล้ว " + doneCount + " จาก 3 ภารกิจ (ทำครบ 3 ข้อเพื่อรับเหรียญตราจดหมายเหตุและเพิ่มสถิติต่อเนื่อง)";
          }

          var safeNote = document.getElementById("safe-exit-chronicle-note");
          if (safeNote) {
            safeNote.textContent = "สรุปล่าสุด: " + realSeason.name + " | ภารกิจจดหมายเหตุวันนี้ " + doneCount + "/3 ข้อ | สถิติต่อเนื่อง " + st.streak + " วัน";
          }
        }

        function markTask(taskName) {
          var st = loadChronicle();
          if (!st.tasks.hasOwnProperty(taskName)) return st;
          var already = st.tasks[taskName];
          st.tasks[taskName] = true;
          var allDone = st.tasks.dailyQuiz && st.tasks.readSeason && st.tasks.playRound;
          if (allDone && !st.medalAwardedToday) {
            var yest = getYesterdayStr();
            st.streak = (st.lastCompletedDay === yest) ? (st.streak + 1) : Math.max(1, st.streak === 0 ? 1 : st.streak + 1);
            if (st.streak > st.bestStreak) st.bestStreak = st.streak;
            st.totalMedals += 1;
            st.lastCompletedDay = st.today;
            st.medalAwardedToday = true;
            try {
              var p = getPassportState();
              p.points = (p.points || 0) + 50;
              savePassportState(p);
            } catch (_) {}
          }
          saveChronicle(st);
          renderChronicleUI();
          if (!already && st.medalAwardedToday) {
            announce("ยินดีด้วยครับ ทำภารกิจจดหมายเหตุครบทั้ง 3 ข้อแล้ว ได้รับเหรียญตราจดหมายเหตุและโบนัส 50 แต้ม สถิติต่อเนื่อง " + st.streak + " วัน", "assertive");
          }
          return st;
        }

        window.ThaiHistoryChronicle = {
          getCurrentSeason: function () { return SEASONS[getRealSeasonIndex()]; },
          getState: loadChronicle,
          markTask: markTask,
          render: renderChronicleUI
        };

        var btnPrev = document.getElementById("btn-season-prev");
        var btnNext = document.getElementById("btn-season-next");
        var btnReadDone = document.getElementById("btn-season-read-done");

        if (btnPrev) {
          btnPrev.addEventListener("click", function () {
            viewedSeasonIdx = (viewedSeasonIdx + SEASONS.length - 1) % SEASONS.length;
            renderChronicleUI();
            var s = SEASONS[viewedSeasonIdx];
            announce(s.name + " " + s.festival + " " + s.bonus, "assertive");
          });
        }
        if (btnNext) {
          btnNext.addEventListener("click", function () {
            viewedSeasonIdx = (viewedSeasonIdx + 1) % SEASONS.length;
            renderChronicleUI();
            var s = SEASONS[viewedSeasonIdx];
            announce(s.name + " " + s.festival + " " + s.bonus, "assertive");
          });
        }
        if (btnReadDone) {
          btnReadDone.addEventListener("click", function () {
            var before = loadChronicle().tasks.readSeason;
            if (!before) {
              try {
                var p = getPassportState();
                p.points = (p.points || 0) + 20;
                savePassportState(p);
              } catch (_) {}
            }
            markTask("readSeason");
            if (!before) {
              announce("บันทึกการอ่านเกร็ดปฏิทินฤดูกาลวันนี้เรียบร้อยแล้ว ได้รับ 20 แต้มครับ", "assertive");
            } else {
              announce("วันนี้คุณบันทึกการอ่านเกร็ดฤดูกาลไปแล้วครับ", "assertive");
            }
          });
        }

        // Automatically mark Task 3 when player starts a game round or opens daily challenge
        ["btn-quick-play", "btn-start-life", "btn-random-destiny"].forEach(function (bid) {
          var el = document.getElementById(bid);
          if (el) {
            el.addEventListener("click", function () {
              markTask("playRound");
            });
          }
        });

        var btnDailyOpen = document.getElementById("btn-daily-challenge");
        if (btnDailyOpen) {
          btnDailyOpen.addEventListener("click", function () {
            renderChronicleUI();
          });
        }
        var btnSafeExit = document.getElementById("btn-quick-safe-exit");
        if (btnSafeExit) {
          btnSafeExit.addEventListener("click", function () {
            renderChronicleUI();
          });
        }

        renderChronicleUI();
      })();


      /* =========================================================
         v12.4 WHERE-AM-I, PAST LOG, POLITE PARTICLE, STAMPS & QUICK FEEDBACK
         ========================================================= */
      (function initV124ExplorerSuite() {
        // 1. Polite Particle Personalization (ครับ / ค่ะ / ไม่ระบุ)
        var PARTICLE_KEY = "th_polite_particle_v12_4";
        var particleMode = "khrap";
        try {
          var savedP = localStorage.getItem(PARTICLE_KEY);
          if (savedP === "khrap" || savedP === "kha" || savedP === "neutral") particleMode = savedP;
        } catch (_) {}

        window.thParticle = function () {
          if (particleMode === "kha") return "ค่ะ";
          if (particleMode === "neutral") return "";
          return "ครับ";
        };
        window.thApplyPoliteParticle = function (text) {
          var s = String(text || "");
          if (particleMode === "khrap") return s;
          if (particleMode === "kha") {
            return s.replace(/ครับ(?=$|[\s.!?,)»"'])/g, "ค่ะ");
          }
          return s.replace(/\s*ครับ(?=$|[\s.!?,)»"'])/g, "");
        };

        var bKhrap = document.getElementById("btn-particle-khrap");
        var bKha = document.getElementById("btn-particle-kha");
        var bNeutral = document.getElementById("btn-particle-neutral");
        function applyParticleUI(mode, doAnnounce) {
          particleMode = (mode === "kha" || mode === "neutral") ? mode : "khrap";
          try { localStorage.setItem(PARTICLE_KEY, particleMode); } catch (_) {}
          if (bKhrap) bKhrap.setAttribute("aria-pressed", particleMode === "khrap" ? "true" : "false");
          if (bKha) bKha.setAttribute("aria-pressed", particleMode === "kha" ? "true" : "false");
          if (bNeutral) bNeutral.setAttribute("aria-pressed", particleMode === "neutral" ? "true" : "false");
          if (doAnnounce) {
            if (particleMode === "khrap") announce("ตั้งค่าคำลงท้ายเป็น ครับ เรียบร้อยแล้วครับ", "assertive");
            else if (particleMode === "kha") announce("ตั้งค่าคำลงท้ายเป็น ค่ะ เรียบร้อยแล้วค่ะ", "assertive");
            else announce("ตั้งค่าคำลงท้ายเป็นแบบกลางๆ ไม่ระบุเพศเรียบร้อยแล้ว", "assertive");
          }
        }
        applyParticleUI(particleMode, false);
        if (bKhrap) bKhrap.addEventListener("click", function () { applyParticleUI("khrap", true); });
        if (bKha) bKha.addEventListener("click", function () { applyParticleUI("kha", true); });
        if (bNeutral) bNeutral.addEventListener("click", function () { applyParticleUI("neutral", true); });

        // 2. Past Messages Log (<ol reversed>, latest 15 items)
        var historyItems = [];
        var logEl = document.getElementById("th-message-history-log");
        window.__thPushMessageLog = function (msg) {
          if (!msg) return;
          var d = new Date();
          var hh = String(d.getHours()).padStart(2, "0");
          var mm = String(d.getMinutes()).padStart(2, "0");
          var entry = "[" + hh + ":" + mm + "] " + String(msg).slice(0, 260);
          if (historyItems.length > 0 && historyItems[0] === entry) return;
          historyItems.unshift(entry);
          if (historyItems.length > 15) historyItems.pop();
          if (logEl) {
            logEl.textContent = "";
            if (!historyItems.length) {
              var emptyLi = document.createElement("li");
              emptyLi.textContent = "ยังไม่มีประวัติข้อความในรอบนี้";
              logEl.appendChild(emptyLi);
            } else {
              historyItems.forEach(function (item) {
                var li = document.createElement("li");
                li.textContent = item;
                logEl.appendChild(li);
              });
            }
          }
        };
        window.getPastMessagesLog = function () { return historyItems.slice(); };

        // 3. "ฉันอยู่ที่ไหน" (Where Am I? Instant Status Summary + Alt+W)
        window.announceWhereAmI = function () {
          var activeSec = document.querySelector("section.screen:not(.hidden)");
          var secId = activeSec ? activeSec.id : "screen-start";
          var headingEl = activeSec ? activeSec.querySelector("h2") : null;
          var pageName = headingEl ? headingEl.textContent.trim() : "หน้าแรก";
          var parts = ["ตอนนี้คุณอยู่ที่หน้า: " + pageName];
          if (secId === "screen-play" && typeof state !== "undefined" && state) {
            var eraName = (typeof ERAS !== "undefined" && ERAS[state.eraIndex]) ? ERAS[state.eraIndex].name : "";
            if (eraName) parts.push("ยุคสมัย: " + eraName);
            if (typeof state.turn === "number") parts.push("รอบที่ " + (state.turn + 1));
            if (typeof state.hp === "number") parts.push("พลังกาย " + state.hp);
            if (typeof state.morale === "number") parts.push("ขวัญกำลังใจ " + state.morale);
          } else {
            if (window.ThaiHistoryChronicle) {
              var curSeason = window.ThaiHistoryChronicle.getCurrentSeason();
              var cst = window.ThaiHistoryChronicle.getState();
              if (curSeason) parts.push("ฤดูกาลปัจจุบัน: " + curSeason.name);
              if (cst) parts.push("สถิติจดหมายเหตุต่อเนื่อง " + cst.streak + " วัน");
            }
            if (window.ThaiHistoryStamps) {
              var count = window.ThaiHistoryStamps.getCount();
              parts.push("สะสมตราประทับประวัติศาสตร์แล้ว " + count + " จาก 8 แห่ง");
            }
          }
          var summary = parts.join(" | ") + " ครับ";
          announce(summary, "assertive");
          return window.thApplyPoliteParticle(summary);
        };

        var btnWhere = document.getElementById("btn-quick-where");
        if (btnWhere) btnWhere.addEventListener("click", function () { window.announceWhereAmI(); });
        document.addEventListener("keydown", function (ev) {
          if (ev.altKey && !ev.ctrlKey && !ev.metaKey && (ev.key === "w" || ev.key === "W")) {
            ev.preventDefault();
            window.announceWhereAmI();
          }
        });

        // 4. Thai Historical Place Stamps Passport (8 places across 4 regions)
        var STAMPS_KEY = "th_place_stamps_v12_4";
        var PLACES = [
          { id: "sukhothai", name: "สุโขทัย", region: "ภาคเหนือตอนล่าง", desc: "ราชธานีแห่งศิลาจารึกและชลประทานสรีดภงส์" },
          { id: "sisatchanalai", name: "ศรีสัชนาลัย", region: "ภาคเหนือตอนล่าง", desc: "ศูนย์กลางเตาเผาเครื่องสังคโลกส่งออกทั่วเอเชีย" },
          { id: "ayutthaya", name: "พระนครศรีอยุธยา", region: "ภาคกลาง", desc: "ศูนย์กลางการค้าทางน้ำและนานาชาติกว่า 417 ปี" },
          { id: "thonburi", name: "กรุงธนบุรี", region: "ภาคกลาง", desc: "ราชธานีแห่งการกอบกู้เอกราชและฟื้นฟูบ้านเมือง" },
          { id: "rattanakosin", name: "กรุงรัตนโกสินทร์", region: "ภาคกลาง", desc: "ศูนย์กลางศิลปวัฒนธรรม การปฏิรูป และการศึกษาไทย" },
          { id: "chiangmai", name: "เชียงใหม่ (ล้านนา)", region: "ภาคเหนือ", desc: "เมืองหลวงล้านนา ต้นแบบระบบเหมืองฝายและอักษรธรรม" },
          { id: "phimai", name: "พิมาย", region: "ภาคตะวันออกเฉียงเหนือ", desc: "ปราสาทหินทรายโบราณบนเส้นทางวัฒนธรรมที่ราบสูงโคราช" },
          { id: "chaiya", name: "ไชยา (ศรีวิชัย)", region: "ภาคใต้", desc: "เมืองท่าโบราณและศูนย์กลางพระพุทธศาสนาแห่งคาบสมุทรภาคใต้" }
        ];

        function loadStamps() {
          try {
            var raw = localStorage.getItem(STAMPS_KEY);
            if (raw) {
              var obj = JSON.parse(raw);
              if (obj && typeof obj === "object") return obj;
            }
          } catch (_) {}
          return {};
        }
        function saveStamps(map) {
          try { localStorage.setItem(STAMPS_KEY, JSON.stringify(map)); } catch (_) {}
        }
        function renderStampsUI() {
          var map = loadStamps();
          var listEl = document.getElementById("place-stamps-list");
          var sumEl = document.getElementById("place-stamps-summary");
          var collected = Object.keys(map).length;
          if (sumEl) sumEl.textContent = "สะสมตราประทับแล้ว " + collected + " จาก " + PLACES.length + " แห่ง";
          if (!listEl) return;
          listEl.innerHTML = "";
          PLACES.forEach(function (pl) {
            var has = !!map[pl.id];
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = has ? "btn btn-primary" : "btn";
            btn.setAttribute("aria-pressed", has ? "true" : "false");
            btn.textContent = pl.name + " (" + (has ? "ประทับตราแล้ว " + map[pl.id] : "กดเพื่อเรียนรู้และรับตราประทับ") + ")";
            btn.addEventListener("click", function () {
              var cur = loadStamps();
              var isNew = !cur[pl.id];
              if (isNew) {
                var d = new Date();
                cur[pl.id] = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
                saveStamps(cur);
                try { if (window.AudioEngine && AudioEngine.playCue) AudioEngine.playCue("win"); } catch (_) {}
                try {
                  var p = getPassportState();
                  p.points = (p.points || 0) + 15;
                  savePassportState(p);
                } catch (_) {}
              }
              var detEl = document.getElementById("place-stamps-detail");
              var infoMsg = pl.name + " (" + pl.region + "): " + pl.desc + (isNew ? " ได้รับตราประทับใหม่และ 15 แต้มครับ" : " ประทับตราแล้วเมื่อวันที่ " + cur[pl.id] + " ครับ");
              if (detEl) detEl.textContent = window.thApplyPoliteParticle(infoMsg);
              renderStampsUI();
              announce(infoMsg, "assertive");
            });
            listEl.appendChild(btn);
          });
        }
        window.ThaiHistoryStamps = {
          getCount: function () { return Object.keys(loadStamps()).length; },
          stamp: function (placeId) {
            var cur = loadStamps();
            if (!cur[placeId]) {
              var d = new Date();
              cur[placeId] = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
              saveStamps(cur);
              renderStampsUI();
            }
          },
          render: renderStampsUI
        };
        renderStampsUI();

        // 5. Quick In-Game Feedback Box -> Firebase bug_reports (admin-only read)
        var fbForm = document.getElementById("th-quick-feedback-form");
        var fbInput = document.getElementById("th-quick-feedback-input");
        var fbStatus = document.getElementById("th-quick-feedback-status");
        var fbSendBtn = document.getElementById("btn-quick-feedback-send");
        var fbSending = false;
        if (fbForm && fbInput) {
          fbInput.addEventListener("input", function () {
            if (fbInput.getAttribute("aria-invalid") === "true" && String(fbInput.value || "").trim().length >= 3) {
              fbInput.removeAttribute("aria-invalid");
            }
          });
          fbForm.addEventListener("submit", function (ev) {
            ev.preventDefault();
            if (fbSending) return;
            var txt = String(fbInput.value || "").trim();
            if (txt.length < 3) {
              var errM = "กรุณาพิมพ์ความคิดเห็นอย่างน้อย 3 ตัวอักษรก่อนส่งครับ";
              fbInput.setAttribute("aria-invalid", "true");
              if (fbStatus) fbStatus.textContent = window.thApplyPoliteParticle(errM);
              announce(errM, "assertive");
              try { fbInput.focus(); } catch (_) {}
              return;
            }
            fbInput.removeAttribute("aria-invalid");
            fbSending = true;
            if (fbSendBtn) {
              fbSendBtn.setAttribute("aria-busy", "true");
              fbSendBtn.setAttribute("aria-disabled", "true");
            }
            var payload = {
              alias: (function () { try { return localStorage.getItem("th_online_alias_v1") || "ผู้เล่น"; } catch (_) { return "ผู้เล่น"; } })(),
              msg: txt.slice(0, 500),
              text: txt.slice(0, 500),
              version: (window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.devVersion) || "30.0.0",
              type: "quick_feedback",
              ts: Date.now()
            };
            // Online-only v30.0.0: allow authenticated anonymous feedback directly
            if (fbStatus) fbStatus.textContent = "กำลังส่งความคิดเห็น...";
            var authP = (window.ThaiHistoryFirebaseAuth && typeof window.ThaiHistoryFirebaseAuth.ensureAnonAuth === "function")
              ? window.ThaiHistoryFirebaseAuth.ensureAnonAuth()
              : Promise.resolve(null);
            authP.then(function (sess) {
              if (sess && sess.localId) payload.uid = sess.localId;
              var tok = (sess && sess.idToken) ? ("?auth=" + encodeURIComponent(sess.idToken)) : "";
              var url = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app/bug_reports.json" + tok;
              return fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
              });
            }).then(function (r) {
              if (!r.ok) throw new Error("HTTP " + r.status);
              fbInput.value = "";
              var okM = "ส่งความคิดเห็นถึงผู้พัฒนาเรียบร้อยแล้ว ขอบคุณมากครับ";
              if (fbStatus) fbStatus.textContent = window.thApplyPoliteParticle(okM);
              announce(okM, "assertive");
            }).catch(function () {
              var offM = "ยังส่งออนไลน์ไม่สำเร็จในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้งครับ";
              if (fbStatus) fbStatus.textContent = window.thApplyPoliteParticle(offM);
              announce(offM, "assertive");
            }).finally(function () {
              fbSending = false;
              if (fbSendBtn) {
                fbSendBtn.removeAttribute("aria-busy");
                fbSendBtn.removeAttribute("aria-disabled");
                if (document.activeElement === document.body) {
                  try { fbSendBtn.focus(); } catch (_) {}
                }
              }
            });
          });
        }
      })();


      // =========================================================================
      // v13.0 BLIND-FIRST MILESTONE UPGRADE
      // 1. Haptic Tactile Feedback Engine (ThaiHistoryHaptics)
      // 2. TTS Speech Speed Control + Instant Stop Speech (Alt+S)
      // 3. Unified Keyboard Shortcut Cheat-Sheet Modal (Alt+H)
      // 4. Auto-Checkpoint Crash Recovery (ThaiHistoryAutoRecovery)
      // 5. 12-Era Academic & Thesis Citation Explorer (APA Copy)
      // =========================================================================
      (function initV13MilestoneSystems() {
        var HAPTICS_KEY = "th_haptics_enabled_v13_0";
        var TTS_RATE_KEY = "th_tts_rate_v13_0";
        var CHECKPOINT_KEY = "th_v13_recovery_checkpoint";

        // 1. Haptic Tactile Feedback Engine
        function isHapticsEnabled() {
          try {
            var v = localStorage.getItem(HAPTICS_KEY);
            return v === null ? true : v === "1";
          } catch (_) { return true; }
        }
        function vibrateSafe(pattern) {
          if (!isHapticsEnabled()) return false;
          try {
            if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
              return navigator.vibrate(pattern);
            }
          } catch (_) {}
          return false;
        }
        window.ThaiHistoryHaptics = {
          isEnabled: isHapticsEnabled,
          setEnabled: function (flag) {
            try { localStorage.setItem(HAPTICS_KEY, flag ? "1" : "0"); } catch (_) {}
            syncHapticsUI();
          },
          tap: function () { return vibrateSafe([25]); },
          success: function () { return vibrateSafe([60, 40, 60]); },
          milestone: function () { return vibrateSafe([90, 50, 140, 50, 200]); },
          warn: function () { return vibrateSafe([140, 60, 140]); }
        };

        function syncHapticsUI() {
          var btn = document.getElementById("btn-haptics-toggle");
          if (!btn) return;
          var on = isHapticsEnabled();
          btn.setAttribute("aria-pressed", on ? "true" : "false");
          btn.textContent = on ? "ระบบสั่นนำทางมือถือ: เปิดอยู่" : "ระบบสั่นนำทางมือถือ: ปิดอยู่";
        }

        var btnHap = document.getElementById("btn-haptics-toggle");
        if (btnHap) {
          syncHapticsUI();
          btnHap.addEventListener("click", function () {
            var next = !isHapticsEnabled();
            window.ThaiHistoryHaptics.setEnabled(next);
            if (next) window.ThaiHistoryHaptics.tap();
            announce(next ? "เปิดระบบสั่นนำทางมือถือแล้วครับ" : "ปิดระบบสั่นนำทางมือถือแล้วครับ", "assertive");
          });
        }

        // 2. TTS Speech Speed Control + Instant Stop Speech (Alt+S)
        function getTtsRate() {
          try {
            var v = parseFloat(localStorage.getItem(TTS_RATE_KEY) || "1.0");
            if (isFinite(v) && v >= 0.5 && v <= 2.0) return v;
          } catch (_) {}
          return 1.0;
        }
        function setTtsRate(rate) {
          var r = Math.max(0.5, Math.min(2.0, Number(rate) || 1.0));
          try { localStorage.setItem(TTS_RATE_KEY, String(r)); } catch (_) {}
          syncTtsRateUI();
          return r;
        }
        window.thGetTtsRate = getTtsRate;
        window.thSetTtsRate = setTtsRate;
        window.thStopAllSpeech = function () {
          try {
            if (typeof window.speechSynthesis !== "undefined" && typeof window.speechSynthesis.cancel === "function") {
              window.speechSynthesis.cancel();
            }
          } catch (_) {}
          window.ThaiHistoryHaptics.tap();
          return true;
        };

        var rateMap = [
          { id: "btn-tts-rate-08", rate: 0.8, label: "ช้า 0.8 เท่า" },
          { id: "btn-tts-rate-10", rate: 1.0, label: "ปกติ 1.0 เท่า" },
          { id: "btn-tts-rate-125", rate: 1.25, label: "เร็ว 1.25 เท่า" },
          { id: "btn-tts-rate-15", rate: 1.5, label: "เร็วมาก 1.5 เท่า" }
        ];
        function syncTtsRateUI() {
          var cur = getTtsRate();
          rateMap.forEach(function (item) {
            var b = document.getElementById(item.id);
            if (b) b.setAttribute("aria-pressed", Math.abs(cur - item.rate) < 0.05 ? "true" : "false");
          });
        }
        rateMap.forEach(function (item) {
          var b = document.getElementById(item.id);
          if (b) {
            b.addEventListener("click", function () {
              setTtsRate(item.rate);
              window.ThaiHistoryHaptics.tap();
              announce("ปรับความเร็วเสียงบรรยายเป็น " + item.label + " แล้วครับ", "assertive");
            });
          }
        });
        syncTtsRateUI();

        var btnStopSpeech = document.getElementById("btn-quick-stop-speech");
        if (btnStopSpeech) {
          btnStopSpeech.addEventListener("click", function () {
            window.thStopAllSpeech();
            if (window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
              window.ThaiHistoryAnnouncer.announce("หยุดเสียงอ่านแล้ว", "polite");
            } else if (typeof window.announce === "function") {
              window.announce("หยุดเสียงอ่านแล้ว", "polite");
            }
          });
        }

        // 3. Unified Keyboard Shortcut Cheat-Sheet (Alt+H)
        function openShortcutsCheatSheet() {
          var text = "คีย์ลัดหลักของเกม: กด Alt+W เพื่อถามว่าฉันอยู่ที่ไหน, กด Alt+R เพื่อฟังข้อความล่าสุดซ้ำ, กด Alt+S เพื่อหยุดเสียงอ่านทันที, กด Alt+H เพื่อเปิดดูคีย์ลัดทั้งหมด และกด Escape เพื่อปิดหน้าต่างโต้ตอบครับ";
          if (typeof window.thAccessibleConfirm === "function") {
            window.thAccessibleConfirm({
              title: "คีย์ลัดทั้งหมดของเกมประวัติศาสตร์ไทย (v30.0.0)",
              description: text,
              okText: "รับทราบ",
              cancelText: "ปิด"
            });
          } else {
            announce(text, "assertive");
          }
        }
        window.thOpenShortcutsHelp = openShortcutsCheatSheet;

        var btnShort = document.getElementById("btn-quick-shortcuts");
        if (btnShort) {
          btnShort.addEventListener("click", function () {
            window.ThaiHistoryHaptics.tap();
            openShortcutsCheatSheet();
          });
        }

        function announceFullStatusSummary() {
          var active = document.querySelector("section.screen:not(.hidden)");
          var h = active ? active.querySelector("h2") : null;
          var screenName = h ? h.textContent.trim() : "หน้าหลัก";
          var parts = ["หน้าปัจจุบัน: " + screenName];
          try {
            if (typeof state !== "undefined" && state) {
              var eraObj = (typeof ERAS !== "undefined" && ERAS[state.eraIndex]) ? ERAS[state.eraIndex] : null;
              if (eraObj && eraObj.name) parts.push("ยุค: " + eraObj.name);
              if (typeof state.wisdom === "number") parts.push("ปัญญา " + state.wisdom);
              if (typeof state.reputation === "number") parts.push("ชื่อเสียง " + state.reputation);
            }
          } catch (_) {}
          parts.push("ความเร็วเสียงอ่าน " + getTtsRate() + " เท่า");
          parts.push("ระบบสั่น " + (window.ThaiHistoryHaptics && window.ThaiHistoryHaptics.isEnabled() ? "เปิด" : "ปิด"));
          var summary = parts.join(" | ");
          if (typeof announce === "function") announce(summary, "result");
          return summary;
        }
        window.thAnnounceFullStatusSummary = announceFullStatusSummary;

        var btnQuickStatusRead = document.getElementById("btn-quick-status-read");
        if (btnQuickStatusRead) {
          btnQuickStatusRead.addEventListener("click", function () {
            if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.tap();
            announceFullStatusSummary();
          });
        }

        document.addEventListener("keydown", function (ev) {
          if (typeof window.thNotifyKeyInput === "function") window.thNotifyKeyInput();
          if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
            var k = String(ev.key || "").toLowerCase();
            if (k === "s") {
              ev.preventDefault();
              window.thStopAllSpeech();
            } else if (k === "i") {
              ev.preventDefault();
              announceFullStatusSummary();
            } else if (k === "h") {
              ev.preventDefault();
              openShortcutsCheatSheet();
            }
          }
        });

        // 4. Auto-Checkpoint Crash Recovery (ThaiHistoryAutoRecovery v14.3)
        function captureCheckpoint(reason) {
          try {
            var why = reason || "auto";
            // v14.3: ห้ามเขียนทับจุดเซฟฉุกเฉินเดิมตอนเปิดหน้าเกมใหม่ (boot)
            if (why === "boot") {
              var existingRaw = sessionStorage.getItem(CHECKPOINT_KEY);
              if (existingRaw) {
                try {
                  var prev = JSON.parse(existingRaw);
                  if (prev && prev.screenId && prev.reason !== "boot") return prev;
                } catch (_) {}
              }
            }
            var active = document.querySelector(".screen:not(.hidden)");
            var screenId = active && active.id ? active.id : "screen-start";
            var gameplaySnap = null;
            try {
              if (typeof state === "object" && state) {
                gameplaySnap = {
                  mode: state.mode,
                  eraIndex: state.eraIndex,
                  subEraIndex: state.subEraIndex,
                  stageIndex: state.stageIndex,
                  role: state.role,
                  careerSkill: state.careerSkill,
                  careerLevel: state.careerLevel,
                  name: state.name,
                  generation: state.generation,
                  health: state.health,
                  wealth: state.wealth,
                  wisdom: state.wisdom,
                  supplies: state.supplies,
                  bond: state.bond,
                  reputation: state.reputation,
                  mapX: state.mapX,
                  mapY: state.mapY,
                  mapDir: state.mapDir,
                  mapVisited: Array.isArray(state.mapVisited) ? state.mapVisited.slice(0, 60) : [],
                  bagItem: state.bagItem,
                  bagUsed: !!state.bagUsed,
                  missionsDone: state.missionsDone,
                  landDeeds: state.landDeeds,
                  bankBalance: state.bankBalance,
                  houseLevel: state.houseLevel,
                  sessionArtifacts: Array.isArray(state.sessionArtifacts) ? state.sessionArtifacts.slice(0, 40) : []
                };
              }
            } catch (_) {}
            var rpgSnap = null;
            try {
              if (window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.getState === "function") {
                rpgSnap = window.ThaiHistoryRPG.getState();
              }
            } catch (_) {}
            var snap = {
              screenId: screenId,
              reason: why,
              ts: Date.now(),
              version: (window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.devVersion) ? window.THAI_HISTORY_VERSION.devVersion : "19.1.0",
              gameplay: gameplaySnap,
              rpg: rpgSnap
            };
            sessionStorage.setItem(CHECKPOINT_KEY, JSON.stringify(snap));
            return snap;
          } catch (_) { return null; }
        }
        function restoreLastCheckpoint() {
          try {
            var raw = sessionStorage.getItem(CHECKPOINT_KEY);
            if (!raw) return false;
            var snap = JSON.parse(raw);
            if (!snap || !snap.screenId) return false;
            var target = document.getElementById(snap.screenId);
            if (!target) return false;
            // กู้คืนสถานะการเล่นและค่าพลัง RPG ก่อนสลับหน้าจอ
            if (snap.gameplay && typeof state === "object" && state) {
              for (var k in snap.gameplay) {
                if (Object.prototype.hasOwnProperty.call(snap.gameplay, k) && snap.gameplay[k] !== undefined) {
                  state[k] = snap.gameplay[k];
                }
              }
            }
            if (snap.rpg && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.restoreState === "function") {
              try { window.ThaiHistoryRPG.restoreState(snap.rpg); } catch (_) {}
            }
            if (typeof showScreen === "function") {
              showScreen(snap.screenId);
            } else {
              var screens = document.querySelectorAll(".screen");
              for (var i = 0; i < screens.length; i++) {
                var hide = screens[i].id !== snap.screenId;
                screens[i].classList.toggle("hidden", hide);
                screens[i].hidden = hide;
              }
            }
            if (snap.screenId === "screen-play" && typeof renderScene === "function") {
              try { renderScene(); } catch (_) {}
            }
            var banner = null;
            if (banner) { banner.classList.add("hidden"); banner.hidden = true; }
            window.ThaiHistoryHaptics.success();
            announce("กู้คืนจุดเล่นและสถานะล่าสุดกลับมาเรียบร้อยแล้วครับ", "assertive");
            return true;
          } catch (_) { return false; }
        }
        window.ThaiHistoryAutoRecovery = {
          capture: captureCheckpoint,
          restore: restoreLastCheckpoint,
          getLast: function () {
            try { return JSON.parse(sessionStorage.getItem(CHECKPOINT_KEY) || "null"); } catch (_) { return null; }
          }
        };
        captureCheckpoint("boot");
        document.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("button")) {
            setTimeout(function () { captureCheckpoint("interaction"); }, 120);
          }
        }, true);

        var btnRestoreCp = null;
        if (btnRestoreCp) {
          btnRestoreCp.addEventListener("click", function () {
            if (!restoreLastCheckpoint()) {
              var rec = null;
              if (rec) rec.click();
            }
          });
        }

        // 5. 12-Era Academic & Thesis Citation Explorer (APA Copy)
        var ERA_CITATIONS = [
          { id: "era1", era: "1. ยุคก่อนประวัติศาสตร์และทวารวดี", org: "กรมศิลปากร และศูนย์มานุษยวิทยาสิรินธร (องค์การมหาชน)", apa: "กรมศิลปากร. (2564). โบราณคดีสมัยก่อนประวัติศาสตร์และวัฒนธรรมทวารวดีในประเทศไทย. กรุงเทพฯ: สำนักโบราณคดี กรมศิลปากร." },
          { id: "era2", era: "2. อาณาจักรสุโขทัย", org: "กรมศิลปากร และ UNESCO World Heritage Centre", apa: "กรมศิลปากร. (2563). อุทยานประวัติศาสตร์สุโขทัย ศรีสัชนาลัย และกำแพงเพชร มรดกโลก. กรุงเทพฯ: กรมศิลปากร." },
          { id: "era3", era: "3. อาณาจักรล้านนาและหัวเมืองเหนือ", org: "สถาบันวิจัยสังคม มหาวิทยาลัยเชียงใหม่ และกรมศิลปากร", apa: "กรมศิลปากร. (2562). ประวัติศาสตร์และจารึกล้านนา. กรุงเทพฯ: สำนักหอสมุดแห่งชาติ." },
          { id: "era4", era: "4. กรุงศรีอยุธยาตอนต้นและตอนกลาง", org: "กรมศิลปากร และสำนักหอสมุดแห่งชาติ", apa: "กรมศิลปากร. (2561). พระราชพงศาวดารกรุงศรีอยุธยา ฉบับพันจันทนุมาศ (เจิม). กรุงเทพฯ: สำนักวรรณกรรมและประวัติศาสตร์." },
          { id: "era5", era: "5. กรุงศรีอยุธยาตอนปลาย", org: "กรมศิลปากร และศูนย์มานุษยวิทยาสิรินธร", apa: "กรมศิลปากร. (2562). ประวัติศาสตร์เศรษฐกิจ สังคม และการทูตสมัยอยุธยาตอนปลาย. กรุงเทพฯ: กรมศิลปากร." },
          { id: "era6", era: "6. กรุงธนบุรี", org: "สำนักวรรณกรรมและประวัติศาสตร์ กรมศิลปากร", apa: "กรมศิลปากร. (2560). ประวัติศาสตร์กรุงธนบุรีและการฟื้นฟูบ้านเมือง. กรุงเทพฯ: กรมศิลปากร." },
          { id: "era7", era: "7. รัตนโกสินทร์ตอนต้น (ร.1 ถึง ร.3)", org: "สำนักหอจดหมายเหตุแห่งชาติ กรมศิลปากร", apa: "กรมศิลปากร. (2561). จดหมายเหตุและพระราชพงศาวดารกรุงรัตนโกสินทร์ตอนต้น. กรุงเทพฯ: สำนักหอจดหมายเหตุแห่งชาติ." },
          { id: "era8", era: "8. การปฏิรูปประเทศสู่สมัยใหม่ (ร.4 ถึง ร.5)", org: "สำนักหอจดหมายเหตุแห่งชาติ และราชบัณฑิตยสภา", apa: "สำนักหอจดหมายเหตุแห่งชาติ. (2563). เอกสารจดหมายเหตุการปฏิรูปการปกครองและการศึกษาในสมัยรัชกาลที่ 5. กรุงเทพฯ: กรมศิลปากร." },
          { id: "era9", era: "9. สมัยรัชกาลที่ 6 ถึง พ.ศ. 2475", org: "สถาบันพระปกเกล้า และสำนักหอจดหมายเหตุแห่งชาติ", apa: "สถาบันพระปกเกล้า. (2564). วิวัฒนาการการเมืองการปกครองไทย พ.ศ. 2475. กรุงเทพฯ: พิพิธภัณฑ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว." },
          { id: "era10", era: "10. ช่วงสงครามโลกครั้งที่ 2 และหลังสงคราม", org: "สำนักหอจดหมายเหตุแห่งชาติ กรมศิลปากร", apa: "สำนักหอจดหมายเหตุแห่งชาติ. (2562). บันทึกเหตุการณ์ประเทศไทยในสมัยสงครามโลกครั้งที่ 2. กรุงเทพฯ: กรมศิลปากร." },
          { id: "era11", era: "11. ยุคพัฒนาเศรษฐกิจและสังคม (พ.ศ. 2500 ถึง 2540)", org: "สำนักงานสภาพัฒนาการเศรษฐกิจและสังคมแห่งชาติ และสถาบันพระปกเกล้า", apa: "สถาบันพระปกเกล้า. (2563). ประวัติศาสตร์สังคมและการพัฒนาประชาธิปไตยไทยร่วมสมัย. กรุงเทพฯ: สถาบันพระปกเกล้า." },
          { id: "era12", era: "12. ประเทศไทยยุคดิจิทัลและสังคมพหุวัฒนธรรม (พ.ศ. 2541 ถึงปัจจุบัน)", org: "ศูนย์มานุษยวิทยาสิรินธร (องค์การมหาชน) และกระทรวงศึกษาธิการ", apa: "ศูนย์มานุษยวิทยาสิรินธร (องค์การมหาชน). (2567). ฐานข้อมูลกลุ่มชาติพันธุ์และประวัติศาสตร์ท้องถิ่นร่วมสมัยในประเทศไทย. กรุงเทพฯ: ศูนย์มานุษยวิทยาสิรินธร." }
        ];

        var selectedEraCitation = ERA_CITATIONS[0];
        var listEl = document.getElementById("era-citations-list");
        var detailEl = document.getElementById("era-citation-detail");
        var copyBtn = document.getElementById("btn-copy-era-citation");

        function renderEraCitationDetail(item, shouldAnnounce) {
          selectedEraCitation = item;
          if (detailEl) {
            detailEl.textContent = item.era + " | หน่วยงานวิชาการต้นทาง: " + item.org + " | บรรณานุกรม APA: " + item.apa;
          }
          if (listEl) {
            var btns = listEl.querySelectorAll("button");
            for (var i = 0; i < btns.length; i++) {
              btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-era-id") === item.id ? "true" : "false");
            }
          }
          if (shouldAnnounce) {
            window.ThaiHistoryHaptics.tap();
            announce(item.era + " อ้างอิงจาก " + item.org, "polite");
          }
        }

        if (listEl) {
          listEl.innerHTML = "";
          ERA_CITATIONS.forEach(function (item) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "btn";
            b.setAttribute("data-era-id", item.id);
            b.setAttribute("aria-pressed", item.id === selectedEraCitation.id ? "true" : "false");
            b.textContent = item.era;
            b.addEventListener("click", function () { renderEraCitationDetail(item, true); });
            listEl.appendChild(b);
          });
          renderEraCitationDetail(selectedEraCitation, false);
        }

        if (copyBtn) {
          copyBtn.addEventListener("click", function () {
            var txt = selectedEraCitation.apa;
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              navigator.clipboard.writeText(txt).then(function () {
                window.ThaiHistoryHaptics.success();
                announce("คัดลอกบรรณานุกรม APA ของ" + selectedEraCitation.era + " เรียบร้อยแล้วครับ", "assertive");
              }).catch(function () {
                announce("บรรณานุกรม APA: " + txt, "assertive");
              });
            } else {
              announce("บรรณานุกรม APA: " + txt, "assertive");
            }
          });
        }

        window.ThaiHistoryAcademicCitations = {
          getAll: function () { return ERA_CITATIONS.slice(); },
          getSelected: function () { return selectedEraCitation; }
        };
      })();


      /* =========================================================
         v13.2 GAMES4ALL COMPLETE STABILITY & IMMERSIVE MODULE
         (SR Status Overlay Sync, Action Lockout Guard, Visibility Pause/Save,
          Historical Dex 12 Eras / 24 Items, Stereo Directional Radar, Social Queue)
         ========================================================= */
      (function initV132Games4AllComplete() {
        // 1. Action Lockout Guard (prevents accidental double-taps on VoiceOver/TalkBack)
        var __lockUntil = 0;
        window.ThaiHistoryActionGuard = {
          lock: function (ms) {
            var dur = Math.max(100, Math.min(2000, Number(ms) || 380));
            __lockUntil = Date.now() + dur;
          },
          isLocked: function () {
            return Date.now() < __lockUntil;
          },
          reset: function () { __lockUntil = 0; }
        };

        document.addEventListener("click", function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest("#choices button, #quiz-choices button") : null;
          if (!btn) return;
          if (ev.isTrusted && window.ThaiHistoryActionGuard.isLocked()) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            return;
          }
          window.ThaiHistoryActionGuard.lock(380);
        }, true);

        // 2. SR Status Overlay 1-Line Sync (#play-sr-status-summary)
        function syncPlayStatusOverlay() {
          var el = document.getElementById("play-sr-status-summary");
          var list = document.querySelector("#screen-play ul.status-list");
          if (!el || !list) return;
          var eraText = (document.getElementById("era-banner") && document.getElementById("era-banner").textContent || "").trim();
          var items = Array.prototype.slice.call(list.querySelectorAll("li")).map(function (li) {
            return (li.textContent || "").replace(/\s+/g, " ").trim();
          }).filter(Boolean);
          var summary = (eraText ? (eraText + " | ") : "") + items.join(" | ");
          if (summary && el.textContent !== summary) {
            el.textContent = summary;
          }
        }
        window.thSyncPlayStatusOverlay = syncPlayStatusOverlay;

        try {
          var statusUl = document.querySelector("#screen-play ul.status-list");
          if (statusUl && typeof MutationObserver === "function") {
            var mo = new MutationObserver(syncPlayStatusOverlay);
            mo.observe(statusUl, { childList: true, subtree: true, characterData: true });
          }
          syncPlayStatusOverlay();
        } catch (_) {}

        // 3. Page Visibility & Background Guard (Auto-Pause Audio + Auto-Save Checkpoint)
        function handleBackgroundPause(reason) {
          try {
            if (typeof window.thStopAllSpeech === "function") {
              try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
            }
            if (window.AudioEngine && typeof window.AudioEngine.pauseForBackground === "function") {
              window.AudioEngine.pauseForBackground();
            }
            if (window.ThaiHistoryAutoRecovery && typeof window.ThaiHistoryAutoRecovery.capture === "function") {
              window.ThaiHistoryAutoRecovery.capture(reason || "background-pause");
            }
          } catch (_) {}
        }
        window.thHandleBackgroundPause = handleBackgroundPause;

        document.addEventListener("visibilitychange", function () {
          if (document.hidden) {
            handleBackgroundPause("visibilitychange-hidden");
          } else {
            if (window.AudioEngine && typeof window.AudioEngine.resumeFromBackground === "function") {
              window.AudioEngine.resumeFromBackground();
            }
          }
        });
        window.addEventListener("pagehide", function () {
          handleBackgroundPause("pagehide");
        });

        // 4. Stereo Directional Audio Radar enhancement on #btn-audio-radar
        function playHistoricalStereoRadar() {
          var eraIdx = (typeof state !== "undefined" && state && typeof state.eraIndex === "number") ? state.eraIndex : 0;
          var landmarks = [
            { pan: -0.75, freq: 440, label: "ทางซ้าย: ศาสนสถานและวัดสำคัญประจำยุค" },
            { pan: 0.0, freq: 554, label: "ด้านหน้า: ย่านตลาดและวิถีชีวิตชุมชน" },
            { pan: 0.75, freq: 659, label: "ทางขวา: กำแพงเมือง ป้อมปราการ และเส้นทางคมนาคม" }
          ];
          if (eraIdx >= 9) {
            landmarks = [
              { pan: -0.75, freq: 440, label: "ทางซ้าย: สถานศึกษาและสถาบันทางสังคม" },
              { pan: 0.0, freq: 554, label: "ด้านหน้า: ชุมชนเมืองและศูนย์กลางเศรษฐกิจ" },
              { pan: 0.75, freq: 659, label: "ทางขวา: สถานีคมนาคมและเครือข่ายสื่อสารร่วมสมัย" }
            ];
          }
          if (window.AudioEngine && typeof window.AudioEngine.playStereoBeacon === "function") {
            landmarks.forEach(function (lm, i) {
              setTimeout(function () {
                window.AudioEngine.playStereoBeacon(lm.pan, lm.freq, 0.2);
              }, i * 240);
            });
          }
          var desc = "เรดาร์เสียงรอบทิศทาง: " + landmarks.map(function (l) { return l.label; }).join(" | ");
          if (typeof announce === "function") announce(desc, "result");
          return desc;
        }
        window.thPlayHistoricalStereoRadar = playHistoricalStereoRadar;

        var radarBtn = document.getElementById("btn-audio-radar");
        if (radarBtn) {
          radarBtn.addEventListener("click", function () {
            playHistoricalStereoRadar();
          });
        }

        // 5. Non-Interrupting Social Queue (holds social/classroom alerts during active play/quiz)
        var __socialQueue = [];
        var __socialTimer = null;
        var __socialForceBusy = false;

        function isGameplayBusy() {
          if (__socialForceBusy) return true;
          var dlg = document.getElementById("th-accessible-dialog");
          if (dlg && !dlg.hidden && !dlg.classList.contains("hidden")) return true;
          var playScr = document.getElementById("screen-play");
          if (playScr && !playScr.hidden && !playScr.classList.contains("hidden")) return true;
          return false;
        }

        function processSocialQueue() {
          __socialTimer = null;
          if (!__socialQueue.length) return;
          if (isGameplayBusy()) {
            __socialTimer = setTimeout(processSocialQueue, 1200);
            return;
          }
          var msg = __socialQueue.shift();
          if (msg && typeof announce === "function") {
            announce("ข่าวชุมชน: " + msg, "polite");
          }
          if (__socialQueue.length) {
            __socialTimer = setTimeout(processSocialQueue, 950);
          }
        }

        window.ThaiHistorySocialQueue = {
          enqueue: function (text) {
            var clean = String(text || "").trim();
            if (!clean) return 0;
            if (__socialQueue.length >= 6) __socialQueue.shift();
            __socialQueue.push(clean);
            if (!__socialTimer) {
              __socialTimer = setTimeout(processSocialQueue, 120);
            }
            return __socialQueue.length;
          },
          setBusy: function (val) {
            __socialForceBusy = !!val;
            if (!__socialForceBusy && __socialQueue.length && !__socialTimer) {
              __socialTimer = setTimeout(processSocialQueue, 200);
            }
          },
          flushNow: function () {
            __socialForceBusy = false;
            if (__socialTimer) { clearTimeout(__socialTimer); __socialTimer = null; }
            processSocialQueue();
          },
          getPendingCount: function () { return __socialQueue.length; }
        };

        // 6. Historical Dex (สมุดสะสมบุคคลสำคัญและโบราณวัตถุ 12 ยุค — 24 รายการ)
        var DEX_KEY = "th_historical_dex_v13_2";
        var DEX_CATALOG = [
          { id: "era1_fig", era: 1, type: "บุคคลสำคัญ", name: "พ่อขุนรามคำแหงมหาราช", strand: "ประวัติศาสตร์และหน้าที่พลเมือง", desc: "ทรงประดิษฐ์ลายสือไทยและวางรากฐานการปกครองแบบพ่อปกครองลูกในสมัยสุโขทัย" },
          { id: "era1_art", era: 1, type: "โบราณวัตถุ", name: "ศิลาจารึกหลักที่ 1", strand: "ประวัติศาสตร์และภาษาไทย", desc: "หลักฐานชั้นต้นบันทึกวิถีชีวิต เศรษฐกิจการค้าเสรี และตัวอักษรไทยยุคเริ่มต้น" },
          { id: "era2_fig", era: 2, type: "บุคคลสำคัญ", name: "สมเด็จพระรามาธิบดีที่ 1 (พระเจ้าอู่ทอง)", strand: "หน้าที่พลเมืองและประวัติศาสตร์", desc: "ผู้สถาปนากรุงศรีอยุธยาและวางระบบจตุสดมภ์ เวียง วัง คลัง นา" },
          { id: "era2_art", era: 2, type: "โบราณวัตถุ", name: "เครื่องสังคโลกและตราประทับการค้า", strand: "เศรษฐศาสตร์และภูมิศาสตร์", desc: "สะท้อนบทบาทเมืองท่าลุ่มน้ำเจ้าพระยาที่เชื่อมการค้ากับจีนและเอเชียตะวันออกเฉียงใต้" },
          { id: "era3_fig", era: 3, type: "บุคคลสำคัญ", name: "สมเด็จพระบรมไตรโลกนาถ", strand: "หน้าที่พลเมืองและกฎหมาย", desc: "ปฏิรูปการปกครองรวมศูนย์ แยกฝ่ายทหารและพลเรือน และตรากฎหมายศักดินา" },
          { id: "era3_art", era: 3, type: "โบราณวัตถุ", name: "พระราชพงศาวดารและกฎมณเฑียรบาล", strand: "ประวัติศาสตร์", desc: "เอกสารหลักฐานการจัดระเบียบราชสำนักและโครงสร้างสังคมอยุธยาตอนกลาง" },
          { id: "era4_fig", era: 4, type: "บุคคลสำคัญ", name: "สมเด็จพระนารายณ์มหาราช", strand: "ประวัติศาสตร์และความสัมพันธ์ระหว่างประเทศ", desc: "ยุคทองแห่งการทูตอยุธยา ส่งคณะทูตไปฝรั่งเศสและส่งเสริมวรรณคดีไทย" },
          { id: "era4_art", era: 4, type: "โบราณวัตถุ", name: "หนังสือจินดามณี", strand: "ภาษาไทยและประวัติศาสตร์", desc: "ตำราเรียนภาษาไทยเล่มแรกที่รวบรวมอักขรวิธีและฉันทลักษณ์สมัยอยุธยา" },
          { id: "era5_fig", era: 5, type: "บุคคลสำคัญ", name: "สมเด็จพระเจ้าตากสินมหาราช", strand: "ประวัติศาสตร์และภูมิศาสตร์", desc: "ทรงกอบกู้เอกราชและสถาปนากรุงธนบุรีเป็นราชธานีริมแม่น้ำเจ้าพระยา" },
          { id: "era5_art", era: 5, type: "โบราณวัตถุ", name: "สมุดภาพไตรภูมิสมัยกรุงธนบุรี", strand: "ศาสนาและศิลปวัฒนธรรม", desc: "งานจิตรกรรมพุทธศิลป์ที่ฟื้นฟูภูมิปัญญาและศรัทธาหลังสงคราม" },
          { id: "era6_fig", era: 6, type: "บุคคลสำคัญ", name: "พระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช", strand: "ประวัติศาสตร์และกฎหมาย", desc: "ทรงสถาปนากรุงรัตนโกสินทร์และโปรดเกล้าฯ ชำระกฎหมายตราสามดวง" },
          { id: "era6_art", era: 6, type: "โบราณวัตถุ", name: "กฎหมายตราสามดวง", strand: "หน้าที่พลเมืองและประวัติศาสตร์", desc: "ประมวลกฎหมายหลักของราชอาณาจักรที่ประทับตราพระราชสีห์ คชสีห์ และบัวแก้ว" },
          { id: "era7_fig", era: 7, type: "บุคคลสำคัญ", name: "พระบาทสมเด็จพระจอมเกล้าเจ้าอยู่หัว", strand: "วิทยาศาสตร์ ประวัติศาสตร์ และการทูต", desc: "ทรงเปิดประเทศทำสนธิสัญญาเบาว์ริงและทรงคำนวณสุริยุปราคาเต็มดวงที่หว้ากอ" },
          { id: "era7_art", era: 7, type: "โบราณวัตถุ", name: "เหรียญกษาปณ์แปแบบสากลยุคแรก", strand: "เศรษฐศาสตร์", desc: "สัญลักษณ์การเปลี่ยนผ่านจากเงินพดด้วงสู่ระบบเงินตราสากลเพื่อการค้าโลก" },
          { id: "era8_fig", era: 8, type: "บุคคลสำคัญ", name: "พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว", strand: "หน้าที่พลเมือง เศรษฐศาสตร์ และประวัติศาสตร์", desc: "ทรงปฏิรูปการปกครอง เลิกทาส เลิกไพร่ และวางรากฐานรถไฟ ประปา การศึกษาสมัยใหม่" },
          { id: "era8_art", era: 8, type: "โบราณวัตถุ", name: "พระราชบัญญัติเลิกทาสและตั๋วรถไฟสายแรก", strand: "เศรษฐศาสตร์และภูมิศาสตร์", desc: "หลักฐานการยกระดับสิทธิมนุษยชนและการเชื่อมโยงภูมิภาคด้วยระบบราง" },
          { id: "era9_fig", era: 9, type: "บุคคลสำคัญ", name: "คณะราษฎรและผู้นำการเปลี่ยนแปลง พ.ศ. 2475", strand: "หน้าที่พลเมืองและการเมืองการปกครอง", desc: "จุดเปลี่ยนสำคัญสู่ระบอบประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข" },
          { id: "era9_art", era: 9, type: "โบราณวัตถุ", name: "รัฐธรรมนูญแห่งราชอาณาจักรไทย ฉบับ พ.ศ. 2475", strand: "หน้าที่พลเมือง", desc: "กฎหมายสูงสุดฉบับถาวรฉบับแรกที่วางโครงสร้างอำนาจอธิปไตยของปวงชนชาวไทย" },
          { id: "era10_fig", era: 10, type: "บุคคลสำคัญ", name: "ศาสตราจารย์ ดร.ป๋วย อึ๊งภากรณ์", strand: "เศรษฐศาสตร์และธรรมาภิบาล", desc: "ผู้วางรากฐานนโยบายการคลัง ธนาคารแห่งประเทศไทย และแนวคิดคุณภาพชีวิตจากครรภ์มารดาถึงเชิงตะกอน" },
          { id: "era10_art", era: 10, type: "โบราณวัตถุ", name: "แผนพัฒนาเศรษฐกิจและสังคมแห่งชาติ ฉบับที่ 1", strand: "เศรษฐศาสตร์และภูมิศาสตร์", desc: "เอกสารกำหนดทิศทางโครงสร้างพื้นฐาน ไฟฟ้า ชลประทาน และคมนาคมของประเทศ" },
          { id: "era11_fig", era: 11, type: "บุคคลสำคัญ", name: "ภาคประชาชนและนักวิชาการปฏิรูป พ.ศ. 2540", strand: "หน้าที่พลเมืองและสิทธิมนุษยชน", desc: "ผลักดันการมีส่วนร่วมของประชาชน สิทธิชุมชน และองค์กรอิสระตามรัฐธรรมนูญ" },
          { id: "era11_art", era: 11, type: "โบราณวัตถุ", name: "บันทึกการปฏิรูปการศึกษาและสิทธิคนพิการไทย", strand: "หน้าที่พลเมืองและสังคมศึกษา", desc: "หมุดหมายสำคัญด้านความเสมอภาคทางการศึกษาและการเข้าถึงสิทธิของคนทุกกลุ่ม" },
          { id: "era12_fig", era: 12, type: "บุคคลสำคัญ", name: "พลเมืองดิจิทัลและนวัตกรเพื่อความเท่าเทียมยุคปัจจุบัน", strand: "สังคมศึกษาและเทคโนโลยี", desc: "คนรุ่นใหม่ที่ผสานความรู้ประวัติศาสตร์ สิทธิพลเมือง และเทคโนโลยีเข้าถึงได้เพื่อทุกคน" },
          { id: "era12_art", era: 12, type: "โบราณวัตถุ", name: "คลังข้อมูลดิจิทัลและสื่อการเรียนรู้เข้าถึงได้", strand: "ประวัติศาสตร์และภาษาไทย", desc: "สื่อความรู้ยุคใหม่ที่เชื่อมคนตาบอดและคนตาดีให้เรียนรู้ประวัติศาสตร์ไทยร่วมกัน" }
        ];

        function loadUnlockedDex() {
          try {
            var raw = localStorage.getItem(DEX_KEY);
            var arr = raw ? JSON.parse(raw) : null;
            if (Array.isArray(arr) && arr.length) return arr;
          } catch (_) {}
          return ["era1_fig", "era1_art"];
        }
        function saveUnlockedDex(arr) {
          try { localStorage.setItem(DEX_KEY, JSON.stringify(arr)); } catch (_) {}
        }

        function unlockDexItem(id) {
          var list = loadUnlockedDex();
          if (list.indexOf(id) === -1 && DEX_CATALOG.some(function (x) { return x.id === id; })) {
            list.push(id);
            saveUnlockedDex(list);
            renderHistoricalDex();
            return true;
          }
          return false;
        }

        function renderHistoricalDex() {
          var progEl = document.getElementById("th-dex-progress");
          var listEl = document.getElementById("th-dex-list");
          var detailEl = document.getElementById("th-dex-detail");
          if (!progEl || !listEl) return;
          var unlocked = loadUnlockedDex();
          progEl.textContent = "สะสมแล้ว " + unlocked.length + " จาก " + DEX_CATALOG.length + " รายการ (ครบ 12 ยุคประวัติศาสตร์ไทย)";
          listEl.innerHTML = "";
          DEX_CATALOG.forEach(function (item) {
            var isOpen = unlocked.indexOf(item.id) !== -1;
            var b = document.createElement("button");
            b.type = "button";
            b.className = isOpen ? "btn btn-primary" : "btn";
            b.setAttribute("data-dex-id", item.id);
            b.textContent = "ยุค " + item.era + " " + item.type + ": " + item.name + (isOpen ? " (ปลดล็อกแล้ว)" : " (แตะเพื่อเรียนรู้และปลดล็อก)");
            b.addEventListener("click", function () {
              if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.tap();
              var newly = unlockDexItem(item.id);
              var text = "ยุคที่ " + item.era + " | " + item.type + ": " + item.name + " | สาระ: " + item.strand + " | " + item.desc;
              if (detailEl) detailEl.textContent = text;
              if (newly && window.AudioEngine && typeof window.AudioEngine.playAlertQueued === "function") {
                window.AudioEngine.playAlertQueued("win", { duck: true });
              }
              if (typeof announce === "function") announce((newly ? "ปลดล็อกรายการใหม่ในสมุดสะสม! " : "") + text, "result");
            });
            listEl.appendChild(b);
          });
        }

        var copyDexBtn = document.getElementById("btn-dex-copy-summary");
        if (copyDexBtn) {
          copyDexBtn.addEventListener("click", function () {
            var unlocked = loadUnlockedDex();
            var txt = "รายงานสมุดสะสมประวัติศาสตร์ไทย (THAI HISTORY – LIFE THROUGH TIME v30.0.0): สะสมแล้ว " + unlocked.length + "/" + DEX_CATALOG.length + " รายการ (" + Math.round((unlocked.length / DEX_CATALOG.length) * 100) + "%)";
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              navigator.clipboard.writeText(txt).catch(function () {});
            }
            if (typeof announce === "function") announce("คัดลอกสถิติสมุดสะสมเรียบร้อยแล้ว: " + txt, "result");
          });
        }

        window.ThaiHistoryDex = {
          getAll: function () { return DEX_CATALOG.slice(); },
          getUnlocked: loadUnlockedDex,
          unlock: unlockDexItem,
          getProgress: function () {
            var u = loadUnlockedDex();
            return { unlocked: u.length, total: DEX_CATALOG.length, percent: Math.round((u.length / DEX_CATALOG.length) * 100) };
          },
          render: renderHistoricalDex
        };

        renderHistoricalDex();
      })();


      /* =========================================================
         v13.3 RPG FUN, CLASS/SKILL/XP/COMBO, ERA CRISIS BATTLE & SECURITY GUARD
         (Inspired by Dark Horizon: Blind Odyssey, tailored 100% to Thai History)
         ========================================================= */
      (function initV133RpgAndSecurity() {
        // 1. Client-Side Security Guard (Sanitization, Nickname Validation, Anti-Spam Rate Limiter)
        var __rateMap = {};
        window.ThaiHistorySecurityGuard = {
          sanitizeText: function (input, maxLen) {
            var s = String(input == null ? "" : input);
            s = s.replace(/<[^>]*>/g, "");
            s = s.replace(/javascript:/gi, "");
            s = s.replace(/on\w+\s*=/gi, "");
            s = s.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
            var limit = Math.max(1, Number(maxLen) || 300);
            return s.length > limit ? s.slice(0, limit) : s;
          },
          validateNickname: function (nick) {
            var clean = this.sanitizeText(nick, 16);
            if (clean.length < 2) return { ok: false, clean: clean, reason: "ชื่อเล่นต้องมีอย่างน้อย 2 ตัวอักษรครับ" };
            if (clean.length > 16) return { ok: false, clean: clean.slice(0, 16), reason: "ชื่อเล่นต้องไม่เกิน 16 ตัวอักษรครับ" };
            return { ok: true, clean: clean, reason: "" };
          },
          checkRateLimit: function (actionKey, cooldownMs) {
            var key = String(actionKey || "default");
            var cd = Math.max(200, Number(cooldownMs) || 1500);
            var now = Date.now();
            var last = __rateMap[key] || 0;
            if (now - last < cd) {
              return { allowed: false, waitMs: cd - (now - last) };
            }
            __rateMap[key] = now;
            return { allowed: true, waitMs: 0 };
          }
        };

        // Auto-sanitize quick feedback input on submit
        var qfForm = document.getElementById("th-quick-feedback-form");
        if (qfForm) {
          qfForm.addEventListener("submit", function (ev) {
            var inp = document.getElementById("th-quick-feedback-input");
            var stEl = document.getElementById("th-quick-feedback-status");
            var sendBtn = document.getElementById("btn-quick-feedback-send");
            if (inp) inp.value = window.ThaiHistorySecurityGuard.sanitizeText(inp.value, 500);
            var rl = window.ThaiHistorySecurityGuard.checkRateLimit("quick_feedback", 3000);
            if (!rl.allowed) {
              ev.preventDefault();
              ev.stopImmediatePropagation();
              var waitMsg = "กรุณารอสักครู่ก่อนส่งความคิดเห็นอีกครั้งครับ";
              if (stEl) stEl.textContent = waitMsg;
              if (typeof announce === "function") announce(waitMsg, "assertive");
              if (sendBtn && typeof sendBtn.focus === "function") { try { sendBtn.focus(); } catch (_) {} }
            }
          }, true);
        }

        // 2. Historical RPG Class, XP, Level, Title & Combo System
        var RPG_KEY = "th_historical_rpg_v13_3";
        var CLASSES = {
          farmer: {
            id: "farmer", category: "เกษตรกรรมและวิถีไพร่", minEra: 1,
            name: "ชาวนาลุ่มน้ำและระบบเหมืองฝาย (ไพร่สามัญ)",
            strand: "ภูมิศาสตร์ เศรษฐศาสตร์ และประวัติศาสตร์",
            bonusDesc: "เข้าใจฤดูกาลน้ำหลากและเสบียงชุมชน",
            skillName: "บริหารน้ำเหมืองฝาย",
            skillDesc: "จัดสรรน้ำเข้าผืนนาอย่างเป็นธรรม เพิ่มเสบียงและความมั่นคงชุมชน",
            eraContext: "วิถีชีวิตหลักของไพร่สามัญไทยตั้งแต่สุโขทัยถึงรัตนโกสินทร์ ดำรงชีพด้วยการทำนาอาศัยน้ำฝนและน้ำหลากลุ่มน้ำเจ้าพระยา-ยม-ปิง ต้องแบ่งเวลาไปเข้าเดือนออกเดือนรับใช้มูลนายในระบบไพร่ และหลังสนธิสัญญาเบาว์ริง พ.ศ. 2398 ข้าวกลายเป็นสินค้าส่งออกหลักของประเทศ",
            obstacle: "ปีนี้น้ำหลากมาช้ากว่าฤดูกาลแถมถึงกำหนดเกณฑ์แรงงานเข้าเดือนพอดี หากจัดการไม่ดีข้าวจะเสียหายและครอบครัวจะขาดเสบียง",
            choices: [
              { label: "ร่วมแรงลงแขกกับเพื่อนบ้านซ่อมฝายทดน้ำและแบ่งเวรดูแลแปลงนาสลับกับเวรเข้าเดือน", outcome: "ชุมชนร่วมใจกันรักษาต้นข้าวไว้ได้ครบ ผลผลิตพอเลี้ยงครอบครัวและส่งส่วยตามกำหนด สะท้อนหลักเศรษฐกิจพึ่งพาอาศัยของสังคมเกษตรไทย", xp: 40, success: true },
              { label: "ยืมข้าวเปลือกจากพ่อค้านายทุนดอกเบี้ยสูงเพื่อแก้ปัญหาเฉพาะหน้า", outcome: "รอดพ้นฤดูกาลนี้ไปได้ แต่เกิดภาระหนี้สินผูกพันในฤดูถัดไป ซึ่งเป็นปัญหาจริงของชาวนาหลังเข้าสู่ระบบเศรษฐกิจเงินตรา", xp: 25, success: false }
            ],
            achievement: "ผลผลิตข้าวอุดมสมบูรณ์ ครอบครัวมั่นคง และได้เรียนรู้ความเชื่อมโยงระหว่างภูมิศาสตร์ลุ่มน้ำ ระบบไพร่ และเศรษฐกิจข้าวไทย"
          },
          fisherman: {
            id: "fisherman", category: "เกษตรกรรมและวิถีไพร่", minEra: 1,
            name: "ชาวประมงพื้นบ้านและคนเรือลำเลียง",
            strand: "ภูมิศาสตร์และเศรษฐศาสตร์",
            bonusDesc: "เชี่ยวชาญเส้นทางแม่น้ำลำคลองและลมมรสุม",
            skillName: "อ่านทิศทางน้ำและลมมรสุม",
            skillDesc: "นำเรือลำเลียงผ่านช่วงน้ำเชี่ยวได้อย่างปลอดภัย",
            eraContext: "ในอดีตถนนหนทางยังมีน้อย แม่น้ำเจ้าพระยา แม่น้ำท่าจีน และลำคลองคือเส้นทางคมนาคมหลัก ชาวประมงและคนเรือเอี้ยมจุ๊นทำหน้าที่จับสัตว์น้ำและลำเลียงข้าว เกลือ และสินค้าเกษตรจากหัวเมืองเข้าสู่พระนคร",
            obstacle: "เกิดพายุลมมรสุมตะวันตกเฉียงใต้พัดแรงกลางลำน้ำ ขณะกำลังลำเลียงข้าวเปลือกและปลาแห้งไปส่งตลาดเมืองท่า",
            choices: [
              { label: "นำเรือเข้าจอดหลบคลื่นลมในคุ้งน้ำที่ปลอดภัย ตรวจผูกเชือกและคลุมสินค้าด้วยใบจากกันฝน", outcome: "สินค้าปลอดภัยไม่เปียกเสียหาย แม้ถึงตลาดช้ากว่ากำหนดครึ่งวันแต่ได้ราคาดีเพราะคุณภาพสินค้าครบถ้วน", xp: 40, success: true },
              { label: "ฝืนพายเรือฝ่ากระแสน้ำเชี่ยวเพื่อรีบไปให้ทันตลาดเช้า", outcome: "เรือโคลงเคลงจนสินค้าบางส่วนเปียกน้ำและเสียหาย ต้องขายลดราคา ได้บทเรียนเรื่องการประเมินความเสี่ยงตามธรรมชาติ", xp: 25, success: false }
            ],
            achievement: "สร้างเครือข่ายการค้าทางน้ำที่เชื่อถือได้ และเข้าใจบทบาทของภูมิศาสตร์แม่น้ำต่อการตั้งถิ่นฐานของชุมชนไทย"
          },
          orchard: {
            id: "orchard", category: "เกษตรกรรมและวิถีไพร่", minEra: 4,
            name: "ชาวสวนเศรษฐกิจและเกษตรกรสหกรณ์",
            strand: "เศรษฐศาสตร์และภูมิศาสตร์",
            bonusDesc: "เชี่ยวชาญการยกร่องสวนและรวมกลุ่มสหกรณ์",
            skillName: "ยกร่องสวนและรวมกลุ่มสหกรณ์",
            skillDesc: "ลดความเสี่ยงราคาผลผลิตตกต่ำและสร้างมูลค่าเพิ่ม",
            eraContext: "ตั้งแต่สมัยอยุธยาตอนปลาย-ธนบุรี ชาวสวนแถบธนบุรี นนทบุรี และบางช้างพัฒนาภูมิปัญญายกร่องสวนปลูกทุเรียน มะพร้าว หมาก พลู จนถึงยุคปัจจุบันที่รวมกลุ่มเป็นสหกรณ์การเกษตรและแปรรูปผลไม้เพื่อเพิ่มรายได้",
            obstacle: "ผลผลิตออกสู่ตลาดพร้อมกันจำนวนมากในฤดูกาล ทำให้พ่อค้าคนกลางกดราคารับซื้อต่ำกว่าต้นทุน",
            choices: [
              { label: "รวมกลุ่มชาวสวนตั้งสหกรณ์ คัดเกรดผลผลิต และแปรรูปผลไม้อบแห้งเก็บไว้ขายได้นานขึ้น", outcome: "สามารถควบคุมคุณภาพและเพิ่มอำนาจต่อรองราคาได้จริง สอดคล้องกับหลักเศรษฐศาสตร์เรื่องการสร้างมูลค่าเพิ่มและสหกรณ์", xp: 45, success: true },
              { label: "รีบขายเหมาสวนในราคาถูกทั้งหมดเพื่อตัดความกังวล", outcome: "ได้เงินสดเร็วแต่ขาดทุนแรงงานและต้นทุนดูแลสวนตลอดทั้งปี", xp: 25, success: false }
            ],
            achievement: "ยกระดับสินค้าเกษตรชุมชนให้มั่นคงด้วยภูมิปัญญาท้องถิ่นและหลักเศรษฐศาสตร์สหกรณ์"
          },
          potter: {
            id: "potter", category: "หัตถกรรม ช่างสิบหมู่ และการค้า", minEra: 1,
            name: "ช่างปั้นสังคโลกและช่างหัตถกรรมพื้นบ้าน",
            strand: "ประวัติศาสตร์ เศรษฐศาสตร์ และศิลปวัฒนธรรม",
            bonusDesc: "สร้างงานฝีมือมาตรฐานส่งออกทางทะเล",
            skillName: "คุมอุณหภูมิเตาทุเรียง",
            skillDesc: "เผาเครื่องสังคโลกเคลือบเขียวไข่กาได้สมบูรณ์ไม่แตกร้าว",
            eraContext: "สมัยสุโขทัยและศรีสัชนาลัยมีแหล่งเตาเผาทุเรียงริมแม่น้ำยม ผลิตเครื่องสังคโลกส่งออกไปยังอินโดนีเซีย ฟิลิปปินส์ และญี่ปุ่น รวมถึงงานทอผ้าและจักสานที่เป็นอาชีพเสริมสำคัญของครัวเรือนไทยทุกยุค",
            obstacle: "ดินเหนียวล็อตใหม่มีความชื้นสูง หากเร่งเผาไฟแรงทันทีเครื่องปั้นจะแตกร้าวเสียหายทั้งเตา",
            choices: [
              { label: "ตากดินให้แห้งสนิท นวดไล่ฟองอากาศ และค่อยๆ ไต่ระดับความร้อนในเตาตามตำราช่างโบราณ", outcome: "ได้เครื่องสังคโลกเคลือบเงางามเกรดส่งออก เรือสำเภาต่างชาติรับซื้อในราคาสูง", xp: 40, success: true },
              { label: "เร่งเผาไฟแรงทันทีเพื่อให้ทันกำหนดเรือสำเภาออกจากท่า", outcome: "ภาชนะเกินครึ่งแตกร้าว ต้องคัดทิ้งและสูญเสียฟืนกับวัตถุดิบจำนวนมาก", xp: 25, success: false }
            ],
            achievement: "สืบสานหัตถกรรมไทยสู่การค้าระหว่างประเทศ และเข้าใจหลักฐานทางโบราณคดีจากแหล่งเตาเผาโบราณ"
          },
          artisan: {
            id: "artisan", category: "หัตถกรรม ช่างสิบหมู่ และการค้า", minEra: 2,
            name: "ช่างสิบหมู่และช่างศิลป์ราชสำนัก",
            strand: "ศาสนา ศิลปวัฒนธรรม และประวัติศาสตร์",
            bonusDesc: "อนุรักษ์งานประณีตศิลป์ไทยชั้นสูง",
            skillName: "ลายไทยประณีตศิลป์",
            skillDesc: "สร้างสรรค์งานจิตรกรรมและแกะสลักอันทรงคุณค่าทางวัฒนธรรม",
            eraContext: "กรมช่างสิบหมู่ก่อตั้งขึ้นอย่างเป็นระบบตั้งแต่สมัยอยุธยาและสืบต่อถึงรัตนโกสินทร์ รวมช่างฝีมือ 10 แขนง เช่น ช่างเขียน ช่างแกะ ช่างสลัก ช่างปั้น ช่างรัก เพื่อสร้างสรรค์พระอุโบสถ พระเมรุมาศ และงานพุทธศิลป์",
            obstacle: "ได้รับมอบหมายให้บูรณะหน้าบันไม้สักและภาพจิตรกรรมฝาผนังวัดสำคัญที่ชำรุดจากความชื้นในเวลาจำกัด",
            choices: [
              { label: "ศึกษาสัดส่วนลวดลายดั้งเดิม คัดเลือกไม้และสีฝุ่นธรรมชาติที่ได้มาตรฐาน แล้วถ่ายทอดงานให้ลูกศิษย์ช่วยกันทำ", outcome: "งานบูรณะงดงามตรงตามขนบศิลปกรรมดั้งเดิมและยังได้สร้างช่างรุ่นใหม่สืบต่อภูมิปัญญา", xp: 45, success: true },
              { label: "ใช้วัสดุราคาถูกและลดทอนรายละเอียดลวดลายเพื่อให้งานเสร็จเร็วที่สุด", outcome: "งานเสร็จไวแต่สีหลุดลอกเร็วและสูญเสียคุณค่าทางประวัติศาสตร์ศิลป์", xp: 25, success: false }
            ],
            achievement: "ฝากผลงานพุทธศิลป์และสถาปัตยกรรมไทยไว้เป็นมรดกวัฒนธรรมของชาติ"
          },
          merchant: {
            id: "merchant", category: "หัตถกรรม ช่างสิบหมู่ และการค้า", minEra: 1,
            name: "พ่อค้าสำเภาหลวงและนายอากร (พระคลังสินค้า)",
            strand: "เศรษฐศาสตร์และประวัติศาสตร์",
            bonusDesc: "โบนัสทรัพยากรและ XP +15% จากการค้า",
            skillName: "เจรจาการค้าสำเภาหลวง",
            skillDesc: "บริหารสินค้าต้องห้ามและเส้นทางเดินเรือให้ได้กำไรเป็นธรรม",
            eraContext: "ตั้งแต่การค้าเสรีสมัยสุโขทัย ระบบผูกขาดพระคลังสินค้าสมัยอยุธยา-รัตนโกสินทร์ตอนต้น (ค้าไม้ฝาง ดีบุก งาช้าง พริกไทยกับจีน ญี่ปุ่น เปอร์เซีย และยุโรป) จนถึงระบบการค้าเสรีหลังสนธิสัญญาเบาว์ริง พ.ศ. 2398",
            obstacle: "เรือสำเภาต่างชาติเข้ามาเสนอแลกเปลี่ยนผ้าพิมพ์และอาวุธกับสินค้าหายากของสยาม โดยพยายามกดราคาสินค้าท้องถิ่น",
            choices: [
              { label: "ตรวจสอบราคาตลาดกลางในเมืองท่าอื่น เจรจาแลกเปลี่ยนตามพิกัดอัตราอากรอย่างโปร่งใส และสร้างพันธมิตรระยะยาว", outcome: "ปิดการค้าได้กำไรยุติธรรมทั้งสองฝ่าย ท้องพระคลังมีรายได้เพิ่มและเมืองท่าได้รับความไว้วางใจ", xp: 45, success: true },
              { label: "รีบตกลงขายตัดราคาโดยไม่ตรวจคุณภาพสินค้าแลกเปลี่ยน", outcome: "ได้สินค้าแลกเปลี่ยนที่ชำรุดบางส่วน ทำให้ขาดทุนเมื่อนำไปจำหน่ายต่อในตลาดในเมือง", xp: 25, success: false }
            ],
            achievement: "เชื่อมเศรษฐกิจสยามเข้าสู่เครือข่ายการค้าโลกอย่างมั่นคงและโปร่งใส"
          },
          smith: {
            id: "smith", category: "หัตถกรรม ช่างสิบหมู่ และการค้า", minEra: 1,
            name: "ช่างตีเหล็กและช่างต่อเรือโบราณ",
            strand: "ประวัติศาสตร์ ภูมิศาสตร์ และเทคโนโลยีพื้นบ้าน",
            bonusDesc: "ผลิตเครื่องมือเกษตรและยุทธภัณฑ์คุณภาพสูง",
            skillName: "ตีเหล็กกล้าและต่อเรือ",
            skillDesc: "ซ่อมบำรุงเครื่องมือทำกินและเรือลาดตระเวนได้อย่างรวดเร็ว",
            eraContext: "หมู่บ้านช่างตีเหล็ก (เช่น บ้านอรัญญิก) และอู่ต่อเรือริมแม่น้ำมีบทบาทสำคัญทั้งยามสงบ (ผลิตผาลไถ มีด พร้า เรือค้าขาย) และยามศึกสงคราม (ผลิตดาบ หอก และเรือรบป้องกันพระนคร)",
            obstacle: "ชุมชนต้องการทั้งผาลไถนาสำหรับฤดูเพาะปลูกและอาวุธซ่อมแซมสำหรับกองลาดตระเวนพร้อมกัน ขณะที่ถ่านไม้เนื้อแข็งมีจำกัด",
            choices: [
              { label: "จัดลำดับงานตามความเร่งด่วน ใช้เทคนิคชุบเหล็กให้คมทนทาน และนำเศษเหล็กเก่ามาหลอมใช้ซ้ำอย่างคุ้มค่า", outcome: "ส่งมอบทั้งเครื่องมือเกษตรและอุปกรณ์ป้องกันชุมชนได้ทันเวลาโดยไม่สิ้นเปลืองทรัพยากร", xp: 40, success: true },
              { label: "เร่งผลิตให้ได้จำนวนมากที่สุดโดยลดขั้นตอนการชุบแข็ง", outcome: "อุปกรณ์บิ่นและหักง่ายเมื่อใช้งานจริง ต้องเสียเวลากลับมาซ่อมใหม่ทั้งหมด", xp: 25, success: false }
            ],
            achievement: "เป็นกำลังสำคัญด้านเทคโนโลยีการผลิตและการป้องกันชุมชนไทยในทุกยุคสมัย"
          },
          warrior: {
            id: "warrior", category: "การปกครอง กฎหมาย การทูต และการทหาร", minEra: 1,
            name: "ไพร่ทหารและขุนศึกป้องกันพระนคร",
            strand: "ประวัติศาสตร์ หน้าที่พลเมือง และภูมิศาสตร์",
            bonusDesc: "ชื่อเสียง +15% และโบนัสพลังป้องกันในด่านวิกฤต",
            skillName: "ปลุกขวัญกำลังใจกองทัพ",
            skillDesc: "เพิ่มชื่อเสียง +10 และฟื้นพลังความมั่นคง +20 ในด่านวิกฤต",
            eraContext: "ตั้งแต่ระบบเกณฑ์ไพร่พลยามศึกและกรมพระสุรัสวดีในสมัยอยุธยา การกอบกู้เอกราชสมัยกรุงธนบุรี จนถึงการปฏิรูปกองทัพสมัยใหม่ในสมัยรัชกาลที่ 5 ที่เปลี่ยนจากระบบไพร่มาเป็นทหารประจำการและโรงเรียนนายร้อย",
            obstacle: "ได้รับรายงานข่าวกรองว่าฝ่ายตรงข้ามกำลังเคลื่อนทัพใกล้ชายแดน ขณะที่กำลังพลในพื้นที่ยังมีน้อยและชาวบ้านกำลังตื่นตระหนก",
            choices: [
              { label: "อพยพชาวบ้านและเสบียงเข้าพื้นที่ปลอดภัยก่อน วางแนวป้องกันตามชัยภูมิแม่น้ำ และส่งม้าเร็วประสานหัวเมืองข้างเคียง", outcome: "ลดความสูญเสียของพลเรือนได้เกือบทั้งหมด และต้านทานแนวรบไว้ได้จนทัพหนุนมาถึง", xp: 45, success: true },
              { label: "นำกำลังส่วนน้อยออกปะทะในที่โล่งทันทีโดยไม่รอข่าวกรองและทัพหนุน", outcome: "เสียเปรียบด้านชัยภูมิและกำลังพล ทำให้แนวป้องกันอ่อนแอลง", xp: 25, success: false }
            ],
            achievement: "ปกป้องเอกราชและความปลอดภัยของราษฎรด้วยยุทธศาสตร์และความเสียสละ"
          },
          scholar: {
            id: "scholar", category: "การปกครอง กฎหมาย การทูต และการทหาร", minEra: 1,
            name: "อาลักษณ์และเสมียนจดหมายเหตุราชสำนัก",
            strand: "ประวัติศาสตร์ ภาษาไทย และหน้าที่พลเมือง",
            bonusDesc: "ปัญญา +15% จากการบันทึกและวิเคราะห์หลักฐาน",
            skillName: "ค้นหอสมุดหลวงและจดหมายเหตุ",
            skillDesc: "เพิ่มปัญญา +10 และลดระดับวิกฤตด้วยหลักฐานทางประวัติศาสตร์",
            eraContext: "อาลักษณ์คือผู้เชี่ยวชาญอักษรศาสตร์และงานสารบรรณของแผ่นดิน ทำหน้าที่จารึกศิลา เขียนสมุดไทยดำ-สมุดไทยขาว ร่างพระราชสาสน์ บันทึกพระราชพงศาวดาร และตรวจสอบความถูกต้องของเอกสารราชการ",
            obstacle: "พบเอกสารบันทึกเหตุการณ์ 2 ฉบับที่มีรายละเอียดปีศักราชและข้อเท็จจริงขัดแย้งกัน ก่อนจะต้องจัดทำรายงานเสนอผู้ปกครอง",
            choices: [
              { label: "ใช้วิธีการทางประวัติศาสตร์ ตรวจสอบเทียบเคียงหลักฐานชั้นต้น จดหมายเหตุต่างชาติ และปฏิทินจันทรคติอย่างรอบคอบ", outcome: "พบข้อเท็จจริงที่แม่นยำและจัดทำเอกสารได้ถูกต้องน่าเชื่อถือ เป็นต้นแบบงานวิชาการประวัติศาสตร์", xp: 45, success: true },
              { label: "เลือกคัดลอกฉบับที่เขียนสั้นกว่าโดยไม่ได้ตรวจทานหลักฐานอื่นประกอบ", outcome: "เกิดความคลาดเคลื่อนในเอกสารราชการจนต้องเรียกแก้ไขภายหลัง", xp: 25, success: false }
            ],
            achievement: "รักษามรดกอักษรศาสตร์และความเที่ยงตรงของหลักฐานประวัติศาสตร์ไทย"
          },
          judge: {
            id: "judge", category: "การปกครอง กฎหมาย การทูต และการทหาร", minEra: 2,
            name: "ตระลาการและนักกฎหมาย (กฎหมายตราสามดวงถึงศาลยุติธรรม)",
            strand: "หน้าที่พลเมือง กฎหมาย และประวัติศาสตร์",
            bonusDesc: "เชี่ยวชาญหลักนิติธรรมและการไกล่เกลี่ยข้อพิพาท",
            skillName: "วินิจฉัยด้วยหลักนิติธรรม",
            skillDesc: "คลี่คลายข้อพิพาทอย่างเป็นธรรมโดยอิงพยานหลักฐาน",
            eraContext: "วิวัฒนาการระบบยุติธรรมไทยจากกฎหมายลักษณะพยานและกฎหมายตราสามดวงสมัยรัชกาลที่ 1 สู่การปฏิรูปศาลยุติธรรมและประมวลกฎหมายสมัยใหม่ในรัชกาลที่ 5 เพื่อยกเลิกสิทธิสภาพนอกอาณาเขตและคุ้มครองสิทธิพลเมือง",
            obstacle: "เกิดข้อพิพาทเรื่องกรรมสิทธิ์ที่ดินทำกินระหว่างชาวบ้านยากจนกับผู้มีอิทธิพลในท้องถิ่น โดยฝ่ายผู้มีอิทธิพลพยายามเข้ามาขอให้ตัดสินเข้าข้างตน",
            choices: [
              { label: "รับฟังพยานหลักฐานทั้งสองฝ่ายอย่างเท่าเทียม ตรวจรังวัดแนวเขตที่ดินจริง และตัดสินตามตัวบทกฎหมายอย่างตรงไปตรงมา", outcome: "ความยุติธรรมได้รับความเชื่อมั่นจากประชาชน สะท้อนหลักธรรมาภิบาลและต่อต้านการทุจริต", xp: 45, success: true },
              { label: "เลื่อนการพิจารณาคดีออกไปเรื่อยๆ เพื่อหลีกเลี่ยงความขัดแย้งกับผู้มีอิทธิพล", outcome: "ชาวบ้านได้รับความเดือดร้อนยืดเยื้อและความเชื่อมั่นต่อกระบวนการยุติธรรมลดลง", xp: 25, success: false }
            ],
            achievement: "ผดุงความยุติธรรมและหลักนิติธรรมที่เป็นรากฐานความสงบสุขของสังคมไทย"
          },
          diplomat: {
            id: "diplomat", category: "การปกครอง กฎหมาย การทูต และการทหาร", minEra: 4,
            name: "ล่ามหลวงและนักการทูตแห่งสยาม",
            strand: "ประวัติศาสตร์ หน้าที่พลเมือง และความสัมพันธ์ระหว่างประเทศ",
            bonusDesc: "เชี่ยวชาญการเจรจาและรักษาอธิปไตยด้วยสันติวิธี",
            skillName: "เจรจาการทูตสันติวิธี",
            skillDesc: "ลดความตึงเครียดและสร้างพันธมิตรทางการทูต",
            eraContext: "ตั้งแต่คณะราชทูตโกษาปานสมัยสมเด็จพระนารายณ์มหาราช จนถึงนักการทูตสมัยรัชกาลที่ 4 และรัชกาลที่ 5 ที่ใช้ไหวพริบด้านภาษา กฎหมายระหว่างประเทศ และดุลอำนาจเพื่อรักษาเอกราชของไทยในยุคล่าอาณานิคม",
            obstacle: "คณะทูตมหาอำนาจต่างชาติยื่นข้อเรียกร้องทางการค้าและเขตแดนที่ไม่เป็นธรรม พร้อมขู่จะใช้กำลังทางเรือหากไม่ยินยอม",
            choices: [
              { label: "ศึกษากฎหมายระหว่างประเทศอย่างละเอียด เจรจาถ่วงดุลอำนาจกับชาติอื่น และใช้ถ้อยคำทางการทูตที่สุขุมแต่หนักแน่น", outcome: "รักษาอธิปไตยหลักของประเทศไว้ได้และเปิดช่องเจรจาแก้ไขสนธิสัญญาที่ไม่เป็นธรรมในอนาคต", xp: 45, success: true },
              { label: "ปฏิเสธการเจรจาทุกรูปแบบโดยไม่เตรียมแผนรองรับด้านการทูตและความมั่นคง", outcome: "สถานการณ์ตึงเครียดขึ้นอย่างรวดเร็วและเสี่ยงต่อการเผชิญหน้าทางทหารที่เสียเปรียบ", xp: 25, success: false }
            ],
            achievement: "สืบสานศิลปะการทูตไทยที่นำพาบ้านเมืองผ่านวิกฤตระดับโลกมาได้ด้วยปัญญา"
          },
          healer: {
            id: "healer", category: "ศาสนา การแพทย์ การศึกษา และพลเมืองยุคใหม่", minEra: 1,
            name: "หมอยาแผนไทยและแพทย์หลวง (กรมหมอ)",
            strand: "ประวัติศาสตร์ วิทยาศาสตร์สุขภาพ และศาสนา",
            bonusDesc: "ลดผลกระทบความเสียหายในด่านวิกฤตลงครึ่งหนึ่ง",
            skillName: "โอสถโบราณและสาธารณสุข",
            skillDesc: "ฟื้นฟูความมั่นคง +30 และปกป้องชุมชนจากโรคระบาด",
            eraContext: "ภูมิปัญญาการแพทย์แผนไทยจากตำราโอสถพระนารายณ์ จารึกตำรายาวัดโพธิ์สมัยรัชกาลที่ 3 จนถึงการก่อตั้งโรงพยาบาลศิริราช (พ.ศ. 2431) และการสาธารณสุขสมัยใหม่ที่ช่วยเหลือผู้คนโดยไม่เลือกชนชั้น",
            obstacle: "เกิดโรคระบาดทางเดินอาหาร (เช่น อหิวาตกโรคในอดีต) แพร่กระจายในชุมชนริมคลอง ชาวบ้านส่วนหนึ่งตื่นตระหนกและเชื่อข่าวลือ",
            choices: [
              { label: "จัดตั้งจุดจ่ายยาสมุนไพรและน้ำสะอาดต้มสุก แนะนำสุขอนามัยด้วยภาษาที่เข้าใจง่าย และแยกพื้นที่ดูแลผู้ป่วยอย่างเป็นระบบ", outcome: "ควบคุมการแพร่ระบาดได้เร็ว ลดอัตราการสูญเสีย และสร้างความเข้าใจด้านสาธารณสุขให้ชุมชน", xp: 45, success: true },
              { label: "รักษาเฉพาะผู้ป่วยที่มาหาถึงบ้านโดยไม่ได้ออกไปให้ความรู้เรื่องน้ำสะอาดแก่ชุมชน", outcome: "จำนวนผู้ป่วยใหม่ยังคงเพิ่มขึ้นต่อเนื่องเพราะต้นตอของโรคยังไม่ได้รับการแก้ไข", xp: 25, success: false }
            ],
            achievement: "ผสานภูมิปัญญาแพทย์แผนไทยกับหลักสาธารณสุขเพื่อรักษาชีวิตผู้คนในสังคม"
          },
          teacher: {
            id: "teacher", category: "ศาสนา การแพทย์ การศึกษา และพลเมืองยุคใหม่", minEra: 1,
            name: "ครูวัด ครูโรงเรียนหลวง และนักการศึกษา",
            strand: "ศาสนา สังคมศึกษา และภาษาไทย",
            bonusDesc: "ถ่ายทอดความรู้และออกแบบสื่อเข้าถึงได้สำหรับผู้เรียนทุกคน",
            skillName: "ออกแบบการเรียนรู้เพื่อทุกคน (UDL)",
            skillDesc: "ช่วยให้ผู้เรียนทั้งคนตาบอดและคนตาดีเข้าใจบทเรียนอย่างเท่าเทียม",
            eraContext: "การศึกษาไทยเริ่มจากวัดและวังที่ใช้ตำราจินดามณี ขยายสู่โรงเรียนหลวงในสมัยรัชกาลที่ 5 การประกาศใช้ พ.ร.บ.ประถมศึกษา พ.ศ. 2464 จนถึงการก่อตั้งโรงเรียนสอนคนตาบอดกรุงเทพ (พ.ศ. 2482) และการจัดการศึกษาแบบเรียนรวมในปัจจุบัน",
            obstacle: "ในห้องเรียนมีผู้เรียนที่หลากหลาย ทั้งนักเรียนตาบอด นักเรียนสายตาเลือนราง และนักเรียนทั่วไป แต่สื่อการสอนเดิมมีเพียงแผนที่ภาพและตัวหนังสือเล็ก",
            choices: [
              { label: "ปรับสื่อเป็นแผนที่นูน เสียงบรรยายชัดเจน และกิจกรรมกลุ่มที่ให้ทุกคนมีส่วนร่วมเท่าเทียมตามหลัก UDL", outcome: "ผู้เรียนทุกคนเข้าใจประวัติศาสตร์และทำงานร่วมกันได้อย่างสนุกและภาคภูมิใจ ไม่มีใครถูกทิ้งไว้ข้างหลัง", xp: 50, success: true },
              { label: "สอนตามหนังสือเรียนเดิมต่อไปแล้วให้นักเรียนที่มองไม่เห็นนั่งฟังเฉยๆ", outcome: "ผู้เรียนขาดโอกาสลงมือปฏิบัติและเกิดช่องว่างทางการเรียนรู้ในชั้นเรียน", xp: 25, success: false }
            ],
            achievement: "สร้างห้องเรียนที่เปิดกว้างและเป็นธรรม สืบสานอุดมการณ์ครูผู้สร้างคนในทุกยุคสมัย"
          },
          journalist: {
            id: "journalist", category: "ศาสนา การแพทย์ การศึกษา และพลเมืองยุคใหม่", minEra: 7,
            name: "นักหนังสือพิมพ์และปัญญาชนสื่อสารมวลชน",
            strand: "หน้าที่พลเมือง ประวัติศาสตร์ และภาษาไทย",
            bonusDesc: "ตรวจสอบข้อเท็จจริงและสื่อสารประเด็นสาธารณะอย่างรอบด้าน",
            skillName: "ตรวจสอบข้อเท็จจริง (Fact-Check)",
            skillDesc: "แยกแยะข่าวลือออกจากข้อเท็จจริงเพื่อปกป้องสังคม",
            eraContext: "เริ่มจากการออกหนังสือพิมพ์บางกอกรีคอเดอร์ (พ.ศ. 2387) โดยหมอบรัดเลย์และหนังสือพิมพ์ดรุโณวาทในสมัยรัชกาลที่ 5 จนถึงสื่อมวลชนยุคประชาธิปไตยและยุคดิจิทัลที่ทำหน้าที่ตรวจสอบสังคมและให้ความรู้ประชาชน",
            obstacle: "มีข่าวลือแพร่สะพัดอย่างรวดเร็วในเมืองเรื่องการปรับขึ้นภาษีและราคาข้าว ทำให้ประชาชนแห่กักตุนสินค้าจนตลาดปั่นป่วน",
            choices: [
              { label: "ลงพื้นที่ตรวจสอบข้อมูลจากแหล่งข่าวทางการและพ่อค้าหลายตลาด แล้วรายงานข้อเท็จจริงที่ยืนยันแล้วอย่างชัดเจน", outcome: "สังคมคลายความตื่นตระหนก ตลาดกลับสู่ภาวะปกติ และประชาชนเชื่อมั่นในจรรยาบรรณสื่อ", xp: 45, success: true },
              { label: "รีบตีพิมพ์พาดหัวข่าวตามข่าวลือเพื่อให้ขายดีที่สุดก่อนตรวจสอบ", outcome: "สร้างความแตกตื่นในวงกว้างและทำลายความน่าเชื่อถือของสื่อในระยะยาว", xp: 25, success: false }
            ],
            achievement: "ยึดมั่นจรรยาบรรณสื่อและพลังการตรวจสอบข้อเท็จจริงเพื่อประโยชน์ส่วนรวม"
          },
          engineer: {
            id: "engineer", category: "ศาสนา การแพทย์ การศึกษา และพลเมืองยุคใหม่", minEra: 8,
            name: "วิศวกรรถไฟ ชลประทาน และโครงสร้างพื้นฐาน",
            strand: "ภูมิศาสตร์ เศรษฐศาสตร์ และประวัติศาสตร์สมัยใหม่",
            bonusDesc: "วางโครงสร้างคมนาคมและระบบน้ำเชื่อมภูมิภาค",
            skillName: "วางโครงข่ายคมนาคมและชลประทาน",
            skillDesc: "ลดต้นทุนการขนส่งและพัฒนาคุณภาพชีวิตประชาชน",
            eraContext: "ตั้งแต่การสร้างทางรถไฟหลวงสายกรุงเทพ-นครราชสีมา (เปิดเดินรถ พ.ศ. 2439) การขุดคลองรังสิต การสร้างระบบประปา ไฟฟ้า จนถึงแผนพัฒนาเศรษฐกิจและสังคมแห่งชาติฉบับที่ 1 พ.ศ. 2504 ที่พลิกโฉมการคมนาคมไทย",
            obstacle: "เส้นทางวางรางรถไฟและคลองชลประทานต้องผ่านพื้นที่ป่าเขาสลับที่ราบลุ่มน้ำท่วมถึง ซึ่งเสี่ยงต่อดินทรุดตัวและกระทบพื้นที่ทำกินของชาวบ้าน",
            choices: [
              { label: "สำรวจภูมิประเทศอย่างละเอียด รับฟังความคิดเห็นชุมชนในพื้นที่ และออกแบบสะพานกับทางระบายน้ำที่ปลอดภัยต่อสิ่งแวดล้อม", outcome: "โครงสร้างพื้นฐานแข็งแรงใช้งานได้ยาวนาน เชื่อมเศรษฐกิจหัวเมืองเข้ากับเมืองหลวงได้สำเร็จ", xp: 45, success: true },
              { label: "ตัดเส้นทางตรงโดยไม่สำรวจชั้นดินและไม่ปรึกษาชุมชนท้องถิ่น", outcome: "เกิดปัญหาน้ำท่วมขังและต้องใช้งบประมาณซ่อมแซมรางซ้ำซ้อนในฤดูฝน", xp: 25, success: false }
            ],
            achievement: "วางรากฐานโครงสร้างพื้นฐานที่เชื่อมโยงเศรษฐกิจและสังคมไทยเข้าด้วยกัน"
          },
          digital_citizen: {
            id: "digital_citizen", category: "ศาสนา การแพทย์ การศึกษา และพลเมืองยุคใหม่", minEra: 11,
            name: "นักนวัตกรรมและพลเมืองดิจิทัลเพื่อความเท่าเทียม",
            strand: "หน้าที่พลเมือง เศรษฐศาสตร์ และเทคโนโลยี",
            bonusDesc: "สร้างนวัตกรรมเข้าถึงได้และเคารพสิทธิข้อมูลส่วนบุคคล (PDPA)",
            skillName: "นวัตกรรมเข้าถึงได้เพื่อทุกคน (Accessibility First)",
            skillDesc: "พัฒนาบริการดิจิทัลที่คนตาบอดและคนตาดีใช้งานร่วมกันได้จริง",
            eraContext: "ยุคประเทศไทยร่วมสมัย (พ.ศ. 2540–ปัจจุบัน) ที่เทคโนโลยีดิจิทัล AI โปรแกรมอ่านหน้าจอ (VoiceOver, NVDA, TalkBack) และ พ.ร.บ.ส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ เปิดโอกาสให้ทุกคนสร้างสรรค์งานและมีส่วนร่วมทางสังคมอย่างเท่าเทียม",
            obstacle: "ได้รับโจทย์ให้พัฒนาสื่อการเรียนรู้หรือบริการออนไลน์ของชุมชน แต่ต้นแบบเดิมมีปุ่มที่ไม่มีป้ายกำกับและเก็บข้อมูลส่วนตัวผู้ใช้เกินจำเป็น",
            choices: [
              { label: "ออกแบบใหม่ตามมาตรฐานการเข้าถึงเว็บ WCAG ใส่ป้ายกำกับเสียงครบทุกปุ่ม ทดสอบจริงกับคนตาบอด และไม่เก็บข้อมูลส่วนตัวเกินจำเป็นตามหลัก PDPA", outcome: "ผลงานใช้งานได้จริงทั้งคนตาบอดและคนตาดี ได้รับการยอมรับจากชุมชนและต่อยอดเป็นนวัตกรรมเพื่อสังคม", xp: 50, success: true },
              { label: "เน้นเฉพาะภาพกราฟิกสวยงามแล้วค่อยหาทางแก้เรื่องการเข้าถึงทีหลัง", outcome: "ผู้พิการทางสายตาไม่สามารถเข้าใช้งานได้จริงและต้องรื้อโครงสร้างใหม่ทั้งหมด", xp: 25, success: false }
            ],
            achievement: "พิสูจน์ว่าเทคโนโลยีที่ออกแบบด้วยหัวใจแห่งความเท่าเทียมช่วยยกระดับคุณภาพชีวิตคนทั้งสังคมได้จริง"
          }
        };

        var TITLES = [
          { minLv: 1, title: "ผู้เริ่มต้นท่องกาลเวลา" },
          { minLv: 2, title: "นักสำรวจพงศาวดาร" },
          { minLv: 4, title: "ราชบัณฑิตฝึกหัด" },
          { minLv: 6, title: "ผู้พิทักษ์ภูมิปัญญาไทย" },
          { minLv: 9, title: "มหาปราชญ์แห่งแผ่นดิน" }
        ];

        function loadRpg() {
          try {
            var raw = localStorage.getItem(RPG_KEY);
            var obj = raw ? JSON.parse(raw) : null;
            if (obj && typeof obj === "object") {
              return {
                classId: CLASSES[obj.classId] ? obj.classId : "scholar",
                xp: Math.max(0, Number(obj.xp) || 0),
                combo: Math.max(0, Number(obj.combo) || 0),
                crisisWins: Math.max(0, Number(obj.crisisWins) || 0),
                skillUsedInEra: false
              };
            }
          } catch (_) {}
          return { classId: "scholar", xp: 0, combo: 0, crisisWins: 0, skillUsedInEra: false };
        }
        var rpg = loadRpg();
        function saveRpg() {
          try {
            localStorage.setItem(RPG_KEY, JSON.stringify({
              classId: rpg.classId,
              xp: rpg.xp,
              combo: rpg.combo,
              crisisWins: rpg.crisisWins
            }));
          } catch (_) {}
        }

        function getLevel(xp) {
          return Math.floor((xp || 0) / 100) + 1;
        }
        function getTitle(lv) {
          var t = TITLES[0].title;
          TITLES.forEach(function (item) { if (lv >= item.minLv) t = item.title; });
          return t;
        }

        function renderRpgBar() {
          var line = document.getElementById("th-rpg-status-line");
          var sel = document.getElementById("select-historical-class");
          var lv = getLevel(rpg.xp);
          var cls = CLASSES[rpg.classId] || CLASSES.scholar;
          if (sel && sel.value !== rpg.classId) sel.value = rpg.classId;
          if (line) {
            line.textContent = "เลเวล " + lv + " (" + rpg.xp + " XP) | ฉายา: " + getTitle(lv) + " | สายอาชีพ: " + cls.name + " | คอมโบต่อเนื่อง: " + rpg.combo + " | ชนะวิกฤตการณ์: " + rpg.crisisWins + " ครั้ง";
          }
        }

        // v14.3 Distinct Mechanical Bonuses for ALL 16 Historical Careers
        var CAREER_MECHANICS = {
          farmer:          { stateBuff: { supplies: 14, health: 6 },      crisisHp: 18, crisisDmg: 12, xpMult: 1.0,  favoredTags: ["drought", "flood"],       turnDmgBonus: 4, selfDmgReduce: 3, summary: "เสบียง +14 สุขภาพ +6 และลดความเสียหายวิกฤตภัยแล้งหรือน้ำหลาก" },
          fisherman:       { stateBuff: { supplies: 10, wealth: 8 },      crisisHp: 12, crisisDmg: 18, xpMult: 1.0,  favoredTags: ["flood", "trade"],         turnDmgBonus: 5, selfDmgReduce: 2, summary: "เสบียง +10 ทรัพย์สิน +8 และลดวิกฤตทางน้ำหรือการค้าได้แรงขึ้น" },
          orchard:         { stateBuff: { wealth: 14, bond: 8 },          crisisHp: 16, crisisDmg: 14, xpMult: 1.10, favoredTags: ["trade", "drought"],       turnDmgBonus: 4, selfDmgReduce: 2, summary: "ทรัพย์สิน +14 ความสัมพันธ์ +8 และโบนัส XP +10%" },
          potter:          { stateBuff: { wealth: 12, reputation: 8 },    crisisHp: 10, crisisDmg: 20, xpMult: 1.05, favoredTags: ["trade"],                  turnDmgBonus: 5, selfDmgReduce: 1, summary: "ทรัพย์สิน +12 ชื่อเสียง +8 และลดวิกฤตเศรษฐกิจการค้า -20" },
          artisan:         { stateBuff: { reputation: 14, bond: 8 },      crisisHp: 15, crisisDmg: 16, xpMult: 1.05, favoredTags: ["diplomacy", "reform"],    turnDmgBonus: 4, selfDmgReduce: 2, summary: "ชื่อเสียง +14 ความสัมพันธ์ +8 และเสริมขวัญกำลังใจบ้านเมือง" },
          merchant:        { stateBuff: { wealth: 16, supplies: 8 },      crisisHp: 15, crisisDmg: 15, xpMult: 1.15, favoredTags: ["trade"],                  turnDmgBonus: 5, selfDmgReduce: 2, summary: "ทรัพย์สิน +16 เสบียง +8 และโบนัส XP +15% ทุกกิจกรรม" },
          smith:           { stateBuff: { supplies: 12, reputation: 10 }, crisisHp: 14, crisisDmg: 22, xpMult: 1.0,  favoredTags: ["flood", "drought"],       turnDmgBonus: 6, selfDmgReduce: 2, summary: "เสบียง +12 ชื่อเสียง +10 และลดวิกฤตแนวป้องกัน -22" },
          warrior:         { stateBuff: { reputation: 12, health: 6 },    crisisHp: 20, crisisDmg: 12, xpMult: 1.0,  favoredTags: ["flood", "diplomacy"],     turnDmgBonus: 6, selfDmgReduce: 2, summary: "ชื่อเสียง +12 ฟื้นความมั่นคง +20 และเพิ่มพลังคลี่คลายทุกเทิร์น +6" },
          scholar:         { stateBuff: { wisdom: 14 },                   crisisHp: 8,  crisisDmg: 26, xpMult: 1.08, favoredTags: ["diplomacy", "reform"],    turnDmgBonus: 5, selfDmgReduce: 1, summary: "ปัญญา +14 และใช้หลักฐานประวัติศาสตร์ลดวิกฤตทันที -26" },
          judge:           { stateBuff: { wisdom: 10, reputation: 12 },   crisisHp: 14, crisisDmg: 20, xpMult: 1.05, favoredTags: ["reform", "diplomacy"],    turnDmgBonus: 5, selfDmgReduce: 3, summary: "ปัญญา +10 ชื่อเสียง +12 และลดความเสียหายวิกฤตกฎหมายและการทูต" },
          diplomat:        { stateBuff: { bond: 14, reputation: 10 },     crisisHp: 16, crisisDmg: 22, xpMult: 1.08, favoredTags: ["diplomacy", "trade"],     turnDmgBonus: 6, selfDmgReduce: 4, summary: "ความสัมพันธ์ +14 ชื่อเสียง +10 และเชี่ยวชาญวิกฤตการทูตและอธิปไตย" },
          healer:          { stateBuff: { health: 16, bond: 6 },          crisisHp: 30, crisisDmg: 8,  xpMult: 1.0,  favoredTags: ["epidemic"],               turnDmgBonus: 4, selfDmgReduce: 0, halveSelfDmg: true, summary: "สุขภาพ +16 ฟื้นความมั่นคง +30 และลดความเสียหายทุกเทิร์นลงครึ่งหนึ่ง" },
          teacher:         { stateBuff: { wisdom: 12, bond: 12 },         crisisHp: 18, crisisDmg: 18, xpMult: 1.12, favoredTags: ["reform", "epidemic"],     turnDmgBonus: 5, selfDmgReduce: 2, summary: "ปัญญา +12 ความสัมพันธ์ +12 โบนัส XP +12% และฟื้นความมั่นคง +18" },
          journalist:      { stateBuff: { wisdom: 12, reputation: 10 },   crisisHp: 10, crisisDmg: 24, xpMult: 1.08, favoredTags: ["reform", "epidemic"],     turnDmgBonus: 6, selfDmgReduce: 2, summary: "ปัญญา +12 ชื่อเสียง +10 และสยบข่าวลือลดวิกฤตทันที -24" },
          engineer:        { stateBuff: { supplies: 14, wisdom: 10 },     crisisHp: 22, crisisDmg: 18, xpMult: 1.05, favoredTags: ["drought", "flood"],       turnDmgBonus: 6, selfDmgReduce: 4, summary: "เสบียง +14 ปัญญา +10 และฟื้นโครงสร้างความมั่นคง +22" },
          digital_citizen: { stateBuff: { wisdom: 12, bond: 10, reputation: 8 }, crisisHp: 16, crisisDmg: 24, xpMult: 1.10, favoredTags: ["reform", "epidemic", "trade"], turnDmgBonus: 5, selfDmgReduce: 2, summary: "ปัญญา +12 ความสัมพันธ์ +10 ชื่อเสียง +8 โบนัส XP +10% และลดวิกฤต -24" }
        };

        function getCareerMechanic(classId) {
          return CAREER_MECHANICS[classId] || CAREER_MECHANICS.scholar;
        }

        function awardXp(amount, reason, incrementCombo) {
          var prevLv = getLevel(rpg.xp);
          var gain = Math.max(5, Number(amount) || 15);
          if (incrementCombo) {
            rpg.combo += 1;
            if (rpg.combo >= 3) gain += 10;
          }
          var mech = getCareerMechanic(rpg.classId);
          if (mech && mech.xpMult > 1) gain = Math.round(gain * mech.xpMult);
          rpg.xp += gain;
          saveRpg();
          renderRpgBar();
          var newLv = getLevel(rpg.xp);
          if (newLv > prevLv) {
            if (window.AudioEngine && typeof window.AudioEngine.playAlertQueued === "function") {
              window.AudioEngine.playAlertQueued("win", { duck: true });
            }
            if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.milestone();
            if (typeof announce === "function") {
              announce("เลื่อนระดับเป็นเลเวล " + newLv + "! ได้รับฉายาใหม่: " + getTitle(newLv), "result");
            }
          }
          return { gain: gain, level: newLv, leveledUp: newLv > prevLv, combo: rpg.combo };
        }

        function useClassSkill() {
          var cls = CLASSES[rpg.classId] || CLASSES.scholar;
          var mech = getCareerMechanic(rpg.classId);
          if (rpg.skillUsedInEra) {
            if (typeof announce === "function") announce("คุณใช้สกิล " + cls.skillName + " ไปแล้วในรอบนี้ กรุณาเล่นต่อหรือเริ่มด่านวิกฤตใหม่เพื่อรีเซ็ตครับ", "assertive");
            return false;
          }
          rpg.skillUsedInEra = true;
          try {
            if (typeof state !== "undefined" && state && mech.stateBuff) {
              for (var bk in mech.stateBuff) {
                if (Object.prototype.hasOwnProperty.call(mech.stateBuff, bk)) {
                  state[bk] = (state[bk] || 0) + mech.stateBuff[bk];
                }
              }
            }
          } catch (_) {}
          if (crisisState && crisisState.active) {
            if (mech.crisisHp) crisisState.hp = Math.min(100, crisisState.hp + mech.crisisHp);
            if (mech.crisisDmg) crisisState.crisis = Math.max(0, crisisState.crisis - mech.crisisDmg);
            renderCrisisBattle();
          }
          awardXp(25, cls.skillName, false);
          if (window.AudioEngine && typeof window.AudioEngine.playAlertQueued === "function") {
            window.AudioEngine.playAlertQueued("win", { duck: true });
          }
          if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.success();
          if (typeof announce === "function") {
            announce("เปิดใช้สกิลประจำสายอาชีพ: " + cls.skillName + "! " + mech.summary, "result");
          }
          return true;
        }

        // 3. Era Crisis 3-Round Turn-Based RPG Battle (v14.3: 6 Authentic Scenarios + Source Citations + Clear Victory Distinction)
        var CRISIS_SCENARIOS = [
          {
            id: "sukhothai_drought",
            tag: "drought",
            minEra: 1, maxEra: 3,
            title: "วิกฤตการณ์ภัยแล้งและการจัดการน้ำเหมืองฝาย (สุโขทัย-ล้านนา)",
            sourceNote: "ฐานอ้างอิงประวัติศาสตร์: ระบบทำนบพระร่วง (สรีดภงส์) และกฎหมายมังรายศาสตร์ว่าด้วยการแบ่งน้ำเหมืองฝาย (กรมศิลปากร) ส่วนตัวเลขพลังความมั่นคงเป็นการจำลองเพื่อการเรียนรู้",
            rounds: [
              {
                text: "รอบที่ 1: ฝนทิ้งช่วงนานกว่าปกติ น้ำในคลองส่งน้ำลดระดับลงอย่างรวดเร็ว ชาวบ้านหลายหมู่บ้านเริ่มกังวลเรื่องต้นข้าว คุณจะตัดสินใจอย่างไร?",
                options: [
                  { label: "ระดมชุมชนซ่อมทำนบสรีดภงส์และจัดตารางแบ่งน้ำตามกฎเหมืองฝายอย่างเป็นธรรม", dmg: 38, selfDmg: 8, note: "ชุมชนร่วมใจกันซ่อมทำนบสำเร็จ น้ำไหลเข้าถึงแปลงนาหลักอย่างทั่วถึง" },
                  { label: "ขุดสระกักเก็บน้ำสำรองประจำหมู่บ้านและส่งเสริมพืชใช้น้ำน้อยเสริม", dmg: 34, selfDmg: 7, note: "ช่วยยืดระยะเวลาเสบียงอาหารและลดแรงกดดันเรื่องน้ำได้มาก" },
                  { label: "ปล่อยให้แต่ละครัวเรือนสูบน้ำเข้าแปลงของตนตามกำลัง", dmg: 22, selfDmg: 20, note: "เกิดความขัดแย้งระหว่างต้นน้ำกับปลายน้ำ ความสามัคคีลดลง" }
                ]
              },
              {
                text: "รอบที่ 2: มีข้อพิพาทระหว่างหมู่บ้านต้นน้ำกับปลายน้ำเรื่องปริมาณน้ำที่ได้รับ หากไม่รีบคลี่คลายอาจบานปลาย",
                options: [
                  { label: "ตั้งคณะกรรมการแก่เหมืองจากทุกหมู่บ้านร่วมตรวจวัดระดับน้ำอย่างโปร่งใส", dmg: 36, selfDmg: 6, note: "ความโปร่งใสทำให้ทุกฝ่ายยอมรับกติกาและกลับมาช่วยกันดูแลคลอง" },
                  { label: "จัดสรรเสบียงข้าวจากคลังกลางช่วยเหลือหมู่บ้านปลายน้ำที่เสียหายบางส่วน", dmg: 32, selfDmg: 8, note: "บรรเทาความเดือดร้อนเฉพาะหน้าและรักษาขวัญกำลังใจชาวบ้านไว้ได้" },
                  { label: "สั่งปรับเงินผู้ร้องเรียนเพื่อยุติเสียงวิจารณ์โดยเร็ว", dmg: 20, selfDmg: 18, note: "ความไม่พอใจยิ่งสะสมและชาวบ้านไม่ให้ความร่วมมือในการซ่อมฝาย" }
                ]
              },
              {
                text: "รอบที่ 3 (รอบตัดสิน): ปลายฤดูฝนมีน้ำป่าไหลหลากลงมาจากภูเขา หากรับมือดีจะเก็บน้ำไว้ใช้ได้ตลอดปี",
                options: [
                  { label: "เปิดประตูระบายน้ำเข้าสู่ตระพังและแก้มลิงธรรมชาติอย่างเป็นระบบ", dmg: 42, selfDmg: 5, note: "กักเก็บน้ำไว้ได้เต็มความจุ ป้องกันน้ำท่วมฉับพลันและผ่านวิกฤตภัยแล้งได้สมบูรณ์" },
                  { label: "เสริมคันดินริมคลองหลักและแจ้งเตือนทุกครัวเรือนให้เฝ้าระวัง", dmg: 34, selfDmg: 7, note: "ลดความเสียหายจากน้ำป่าและรักษาพื้นที่เพาะปลูกส่วนใหญ่ไว้ได้" },
                  { label: "ปิดทำนบทั้งหมดไว้แน่นหนาเพื่อกักน้ำทุกหยด", dmg: 24, selfDmg: 19, note: "แรงดันน้ำทำให้คันดินชำรุดบางส่วน ต้องเร่งซ่อมแซมภายหลัง" }
                ]
              }
            ]
          },
          {
            id: "ayutthaya_flood_defense",
            tag: "flood",
            minEra: 4, maxEra: 6,
            title: "ศึกป้องกันกำแพงเมืองและยุทธศาสตร์ฤดูน้ำหลาก (อยุธยา-ธนบุรี)",
            sourceNote: "ฐานอ้างอิงประวัติศาสตร์: พระราชพงศาวดารกรุงศรีอยุธยา ฉบับพันจันทนุมาศ (เจิม) กรมศิลปากร เกี่ยวกับภูมิศาสตร์เกาะเมืองและฤดูน้ำหลาก ส่วนตัวเลขความมั่นคงเป็นการจำลองเพื่อการเรียนรู้",
            rounds: [
              {
                text: "รอบที่ 1: ข้าศึกตั้งค่ายประชิดแนวแม่น้ำทางทิศตะวันออก เสบียงในคลังหลวงเหลือจำกัด คุณจะสั่งการอย่างไร?",
                options: [
                  { label: "จัดตั้งกองลำเลียงทางน้ำตอนกลางคืนและเสริมป้อมปืนใหญ่", dmg: 38, selfDmg: 10, note: "แผนลำเลียงสำเร็จ ขวัญทหารเพิ่มขึ้นมาก" },
                  { label: "ส่งทูตเจรจาถ่วงเวลาพร้อมระดมชาวบ้านขุดคูเมืองเพิ่ม", dmg: 34, selfDmg: 8, note: "การทูตช่วยซื้อเวลาและลดความสูญเสียได้ดีเยี่ยม" },
                  { label: "ส่งกองม้าเร็วตีโอบด้านข้างทันทีโดยไม่รอเสบียง", dmg: 42, selfDmg: 22, note: "โจมตีหนักหน่วงแต่ฝ่ายเราเสียกำลังพลไปไม่น้อย" }
                ]
              },
              {
                text: "รอบที่ 2: ฤดูน้ำหลากกำลังมาถึง ระดับน้ำเริ่มเอ่อท่วมทุ่งนาหน้าเมือง นี่คือจุดพลิกผันของสถานการณ์",
                options: [
                  { label: "ใช้ภูมิศาสตร์น้ำหลากเป็นแนวป้องกันธรรมชาติและใช้เรือเร็วลาดตระเวน", dmg: 40, selfDmg: 6, note: "ใช้ภูมิปัญญาภูมิศาสตร์ไทยได้อย่างเฉียบขาด ฝ่ายตรงข้ามต้องถอยร่น" },
                  { label: "เร่งเก็บเกี่ยวข้าวที่เหลือเข้าคลังและแจกจ่ายราษฎรอย่างเป็นธรรม", dmg: 32, selfDmg: 5, note: "ราษฎรมีกำลังใจและร่วมแรงร่วมใจป้องกันเมืองเต็มที่" },
                  { label: "ปิดประตูเมืองทั้งหมดและตั้งรับอยู่ภายในอย่างเดียว", dmg: 24, selfDmg: 16, note: "ตั้งรับปลอดภัยระดับหนึ่งแต่เปิดช่องให้ฝ่ายตรงข้ามปิดล้อม" }
                ]
              },
              {
                text: "รอบที่ 3 (รอบตัดสิน): ฝ่ายตรงข้ามเริ่มขาดเสบียงและขวัญเสีย คุณจะปิดเกมวิกฤตการณ์นี้อย่างไร?",
                options: [
                  { label: "เปิดแนวรบประสานเสียงกลองศึกพร้อมประกาศเงื่อนไขสันติภาพที่เป็นธรรม", dmg: 45, selfDmg: 5, note: "ยุติวิกฤตการณ์ได้อย่างสง่างาม ทั้งมั่นคงและรักษาเกียรติภูมิบ้านเมือง" },
                  { label: "ใช้เครือข่ายการค้าและพันธมิตรหัวเมืองกดดันจนต้องถอนทัพ", dmg: 38, selfDmg: 6, note: "พลังความร่วมมือทางเศรษฐกิจและการทูตนำมาซึ่งชัยชนะ" },
                  { label: "ระดมสรรพกำลังทั้งหมดตีโต้ครั้งสุดท้าย", dmg: 40, selfDmg: 18, note: "ขับไล่ภัยคุกคามสำเร็จแม้ฝ่ายเราจะเหน็ดเหนื่อยอย่างหนัก" }
                ]
              }
            ]
          },
          {
            id: "rattanakosin_trade",
            tag: "trade",
            minEra: 7, maxEra: 7,
            title: "วิกฤตการณ์การค้าสำเภาและท้องพระคลัง (รัตนโกสินทร์ตอนต้น ร.1-ร.3)",
            sourceNote: "ฐานอ้างอิงประวัติศาสตร์: จดหมายเหตุกรุงรัตนโกสินทร์ตอนต้นและระบบการค้าสำเภาหลวง สำนักหอจดหมายเหตุแห่งชาติ ส่วนตัวเลขความมั่นคงเป็นการจำลองเพื่อการเรียนรู้",
            rounds: [
              {
                text: "รอบที่ 1: เงินคงคลังลดลงหลังการสร้างบ้านเมือง ขณะที่สินค้าส่งออกอย่างน้ำตาลทรายและพริกไทยเผชิญการแข่งขันจากเมืองท่าใกล้เคียง",
                options: [
                  { label: "ปรับปรุงมาตรฐานสินค้าส่งออกและส่งเรือสำเภาหลวงเปิดตลาดโดยตรงกับกวางตุ้งและสิงคโปร์", dmg: 38, selfDmg: 8, note: "สินค้าไทยได้ราคาสูงขึ้นและมีเงินตราไหลเข้าท้องพระคลังอย่างมั่นคง" },
                  { label: "จัดระบบเจ้าภาษีนายอากรให้โปร่งใสและลดการรั่วไหลของรายได้", dmg: 34, selfDmg: 7, note: "รายได้แผ่นดินเพิ่มขึ้นโดยไม่สร้างภาระเกินควรแก่ราษฎร" },
                  { label: "ขึ้นภาษีสินค้าจำเป็นในชีวิตประจำวันทันทีทุกชนิด", dmg: 22, selfDmg: 20, note: "ค่าครองชีพพุ่งสูงและตลาดภายในซบเซาลง" }
                ]
              },
              {
                text: "รอบที่ 2: เกิดพายุมรสุมทำให้เรือสินค้าบางลำล่าช้าและราคาข้าวในตลาดพระนครผันผวน",
                options: [
                  { label: "เปิดฉางข้าวสำรองหลวงรักษาเสถียรภาพราคาและคุมไม่ให้กักตุนสินค้า", dmg: 38, selfDmg: 6, note: "ราคาข้าวสงบลงและประชาชนเชื่อมั่นในการบริหารเศรษฐกิจ" },
                  { label: "เจรจาผ่อนผันกำหนดส่งมอบสินค้ากับพ่อค้าต่างชาติด้วยหลักฐานสภาพอากาศจริง", dmg: 32, selfDmg: 8, note: "รักษาความน่าเชื่อถือทางการค้าและไม่เสียค่าปรับสัญญา" },
                  { label: "ปล่อยให้ราคาตลาดพุ่งขึ้นตามกลไกโดยไม่แทรกแซงใดๆ", dmg: 20, selfDmg: 18, note: "ราษฎรรายได้น้อยเดือดร้อนหนักจากราคาอาหารแพง" }
                ]
              },
              {
                text: "รอบที่ 3 (รอบตัดสิน): พ่อค้าต่างชาติเสนอทำข้อตกลงเปิดการค้าระยะยาว คุณจะวางเงื่อนไขอย่างไร?",
                options: [
                  { label: "กำหนดพิกัดอากรที่เป็นธรรม ชั่งตวงวัดมาตรฐานเดียวกัน และคุ้มครองผู้ผลิตท้องถิ่น", dmg: 42, selfDmg: 5, note: "เศรษฐกิจเมืองท่าเติบโตยั่งยืนและท้องพระคลังกลับมาแข็งแกร่ง" },
                  { label: "เปิดเจรจาแลกเปลี่ยนเทคโนโลยีการต่อเรือและตำราการเดินเรือควบคู่การค้า", dmg: 36, selfDmg: 7, note: "ได้ทั้งรายได้และองค์ความรู้ใหม่มาพัฒนาประเทศ" },
                  { label: "ยอมลดอัตราอากรลงเกือบทั้งหมดเพื่อแลกเงินสดก้อนเดียว", dmg: 26, selfDmg: 17, note: "ได้เงินระยะสั้นแต่เสียเปรียบดุลการค้าในระยะยาว" }
                ]
              }
            ]
          },
          {
            id: "siam_epidemic",
            tag: "epidemic",
            minEra: 8, maxEra: 8,
            title: "วิกฤตการณ์โรคระบาดและการสาธารณสุขในพระนคร (สมัย ร.3-ร.5)",
            sourceNote: "ฐานอ้างอิงประวัติศาสตร์: บันทึกการแพทย์แผนไทย จารึกวัดโพธิ์ และการก่อตั้งโรงพยาบาลศิริราช พ.ศ. 2431 ส่วนตัวเลขความมั่นคงเป็นการจำลองเพื่อการเรียนรู้",
            rounds: [
              {
                text: "รอบที่ 1: เกิดโรคระบาดทางเดินอาหารแพร่กระจายตามชุมชนริมคลอง ผู้คนตื่นตระหนกและเริ่มมีข่าวลือไม่ตรงความจริง",
                options: [
                  { label: "ตั้งโรงทานน้ำสะอาดต้มสุก จุดจ่ายยาสมุนไพรและโอสถแผนใหม่ พร้อมประกาศวิธีป้องกันที่เข้าใจง่าย", dmg: 40, selfDmg: 7, note: "ผู้ติดเชื้อรายใหม่เริ่มชะลอตัวและชุมชนคลายความตื่นตระหนก" },
                  { label: "ส่งหมอหลวงและอาสาสมัครลงพื้นที่คัดกรองแยกผู้ป่วยอย่างเป็นระบบ", dmg: 35, selfDmg: 8, note: "ควบคุมจุดระบาดหลักได้ทันท่วงที" },
                  { label: "ปิดข่าวไม่ให้ชาวบ้านรู้เพราะเกรงว่าจะเสียบรรยากาศการค้า", dmg: 18, selfDmg: 22, note: "โรคแพร่กระจายกว้างขึ้นเพราะชาวบ้านไม่รู้วิธีป้องกันตัว" }
                ]
              },
              {
                text: "รอบที่ 2: ยาและเวชภัณฑ์เริ่มไม่เพียงพอ ขณะที่ชุมชนห่างไกลต้องการคำแนะนำการดูแลผู้ป่วย",
                options: [
                  { label: "ประสานหมอแผนไทยและแพทย์สมัยใหม่ร่วมปรุงยาและอบรมอาสาสมัครประจำตำบล", dmg: 38, selfDmg: 6, note: "ผสานภูมิปัญญาสองแขนงช่วยรักษาชีวิตผู้คนได้ทั่วถึงยิ่งขึ้น" },
                  { label: "จัดลำดับความเร่งด่วนส่งเวชภัณฑ์ไปยังพื้นที่ระบาดหนักก่อนอย่างโปร่งใส", dmg: 33, selfDmg: 8, note: "ลดอัตราการเสียชีวิตในพื้นที่วิกฤตได้อย่างชัดเจน" },
                  { label: "เก็บเวชภัณฑ์ทั้งหมดไว้เฉพาะในเขตชั้นในเท่านั้น", dmg: 20, selfDmg: 19, note: "พื้นที่รอบนอกระบาดซ้ำและย้อนกลับมาสู่เขตเมือง" }
                ]
              },
              {
                text: "รอบที่ 3 (รอบตัดสิน): การระบาดเริ่มคลี่คลาย คุณจะวางรากฐานป้องกันไม่ให้เกิดซ้ำอย่างไร?",
                options: [
                  { label: "วางระบบสุขาภิบาลน้ำดื่มสะอาดและจัดตั้งสถานพยาบาลถาวรให้ประชาชนเข้าถึงได้ทุกคน", dmg: 42, selfDmg: 5, note: "ยกระดับสาธารณสุขของแผ่นดินและยุติวิกฤตโรคระบาดได้ยั่งยืน" },
                  { label: "จัดพิมพ์คู่มือสุขอนามัยและรณรงค์ความสะอาดตามตลาดและชุมชน", dmg: 35, selfDmg: 7, note: "ประชาชนมีความรู้ดูแลสุขภาพตนเองได้ดีขึ้นมาก" },
                  { label: "ยุบศูนย์ดูแลผู้ป่วยทันทีที่ยอดลดลงโดยไม่ติดตามผล", dmg: 24, selfDmg: 16, note: "ยังมีผู้ป่วยหลงเหลือประปราย ต้องกลับมารับมือซ้ำ" }
                ]
              }
            ]
          },
          {
            id: "siam_diplomacy",
            tag: "diplomacy",
            minEra: 8, maxEra: 9,
            title: "วิกฤตการณ์การทูตและอธิปไตยยุคล่าอาณานิคม (สมัย ร.4-ร.5)",
            sourceNote: "ฐานอ้างอิงประวัติศาสตร์: เอกสารจดหมายเหตุการทูตและการปฏิรูปประเทศสู่สมัยใหม่ สำนักหอจดหมายเหตุแห่งชาติ และราชบัณฑิตยสภา ส่วนตัวเลขความมั่นคงเป็นการจำลองเพื่อการเรียนรู้",
            rounds: [
              {
                text: "รอบที่ 1: มหาอำนาจต่างชาติยื่นข้อเรียกร้องด้านเขตแดนและสิทธิสภาพนอกอาณาเขตด้วยท่าทีแข็งกร้าว",
                options: [
                  { label: "ใช้กฎหมายระหว่างประเทศเจรจาอย่างสุขุม พร้อมส่งคณะทูตสร้างดุลอำนาจกับชาติยุโรปอื่น", dmg: 40, selfDmg: 8, note: "ลดแรงกดดันทางทหารและเปิดโต๊ะเจรจาอย่างมีศักดิ์ศรีได้สำเร็จ" },
                  { label: "เร่งจัดทำแผนที่สมัยใหม่และรวบรวมหลักฐานการปกครองท้องถิ่นมายืนยัน", dmg: 36, selfDmg: 7, note: "หลักฐานชัดเจนทำให้ฝ่ายตรงข้ามไม่สามารถอ้างสิทธิ์ลอยๆ ได้" },
                  { label: "ตัดความสัมพันธ์ทางการทูตทันทีโดยไม่มีพันธมิตรรองรับ", dmg: 22, selfDmg: 22, note: "สถานการณ์ตึงเครียดถึงขีดสุดและเสี่ยงต่อการถูกปิดล้อมทางทะเล" }
                ]
              },
              {
                text: "รอบที่ 2: ฝ่ายต่างชาติอ้างว่าระบบกฎหมายและศาลของสยามยังไม่สอดคล้องกับมาตรฐานสากล",
                options: [
                  { label: "ปฏิรูปศาลยุติธรรมและจัดทำประมวลกฎหมายสมัยใหม่ที่คุ้มครองสิทธิทุกคนอย่างเท่าเทียม", dmg: 40, selfDmg: 6, note: "นานาชาติยอมรับความก้าวหน้าของสยาม ปูทางสู่การยกเลิกสิทธิสภาพนอกอาณาเขต" },
                  { label: "เชิญที่ปรึกษากฎหมายจากหลายประเทศที่เป็นกลางมาร่วมตรวจสอบและพัฒนาระบบ", dmg: 34, selfDmg: 8, note: "ช่วยถ่วงดุลอิทธิพลและยกระดับมาตรฐานราชการไทยได้เร็วขึ้น" },
                  { label: "เลื่อนการปฏิรูปออกไปก่อนเพราะเกรงว่าจะกระทบระบบเดิม", dmg: 20, selfDmg: 18, note: "ข้ออ้างของมหาอำนาจยังคงอยู่และกดดันการเจรจาต่อไป" }
                ]
              },
              {
                text: "รอบที่ 3 (รอบตัดสิน): ถึงช่วงลงนามข้อตกลงทางการทูตครั้งสำคัญเพื่อรักษาเอกราชของชาติ",
                options: [
                  { label: "เจรจาข้อตกลงที่รักษาอธิปไตยหลักไว้ได้ พร้อมวางเงื่อนไขทบทวนสนธิสัญญาในอนาคต", dmg: 44, selfDmg: 5, note: "รักษาเอกราชและเกียรติภูมิของชาติไว้ได้ท่ามกลางพายุอาณานิคม" },
                  { label: "สร้างความร่วมมือด้านการค้าและการศึกษากับนานาชาติเพื่อเป็นหลักประกันสันติภาพ", dmg: 36, selfDmg: 7, note: "ประเทศไทยได้รับการยอมรับในเวทีโลกมากขึ้น" },
                  { label: "ยอมลงนามโดยไม่ตรวจสอบข้อผูกพันทางเศรษฐกิจและการศาล", dmg: 24, selfDmg: 19, note: "ประเทศเสียเปรียบในหลายเงื่อนไขและต้องใช้เวลาหลายสิบปีแก้ไข" }
                ]
              }
            ]
          },
          {
            id: "modern_civic_reform",
            tag: "reform",
            minEra: 10, maxEra: 12,
            title: "วิกฤตการณ์ข่าวลือ สิทธิพลเมือง และการเข้าถึงอย่างเท่าเทียม (ยุคประชาธิปไตยถึงดิจิทัล)",
            sourceNote: "ฐานอ้างอิงประวัติศาสตร์: พัฒนาการสิทธิพลเมือง รัฐธรรมนูญ สื่อมวลชน และกฎหมายส่งเสริมคุณภาพชีวิตคนพิการ (สถาบันพระปกเกล้า และศูนย์มานุษยวิทยาสิรินธร) ส่วนตัวเลขความมั่นคงเป็นการจำลองเพื่อการเรียนรู้",
            rounds: [
              {
                text: "รอบที่ 1: เกิดข่าวลือและข้อมูลบิดเบือนเรื่องนโยบายสาธารณะแพร่สะพัดอย่างรวดเร็ว ทำให้ชุมชนแตกแยกและกังวลเรื่องสิทธิของตน",
                options: [
                  { label: "ตรวจสอบข้อเท็จจริงจากแหล่งข้อมูลปฐมภูมิแล้วสื่อสารด้วยภาษาเข้าใจง่ายและเข้าถึงได้ทุกคน", dmg: 40, selfDmg: 6, note: "ข้อเท็จจริงที่โปร่งใสช่วยลดความตื่นตระหนกและดึงสังคมกลับมาคุยกันด้วยเหตุผล" },
                  { label: "เปิดเวทีรับฟังความคิดเห็นสาธารณะที่รวมตัวแทนทุกกลุ่มรวมถึงคนพิการและผู้สูงอายุ", dmg: 36, selfDmg: 7, note: "ทุกเสียงได้รับการรับฟัง ทำให้เห็นทางออกที่รอบด้านขึ้นมาก" },
                  { label: "แชร์ข้อมูลต่อทันทีตามอารมณ์โดยไม่ตรวจสอบแหล่งที่มา", dmg: 18, selfDmg: 20, note: "ความเข้าใจผิดขยายวงกว้างและทำให้ความเชื่อมั่นในชุมชนลดลง" }
                ]
              },
              {
                text: "รอบที่ 2: บริการสาธารณะและระบบสื่อการเรียนรู้ใหม่ถูกออกแบบโดยลืมคำนึงถึงผู้พิการทางสายตาและกลุ่มเปราะบาง",
                options: [
                  { label: "ร่วมออกแบบใหม่ตามหลัก Universal Design และมาตรฐานการเข้าถึง WCAG พร้อมทดสอบกับผู้ใช้จริง", dmg: 40, selfDmg: 6, note: "บริการใหม่ใช้งานได้จริงทั้งคนตาบอดและคนตาดี กลายเป็นต้นแบบของสังคมเท่าเทียม" },
                  { label: "จัดทำคู่มือเสียงและช่องทางช่วยเหลือฉุกเฉินควบคู่การปรับปรุงระบบหลัก", dmg: 34, selfDmg: 8, note: "บรรเทาอุปสรรคเฉพาะหน้าและเปิดทางให้ทุกคนเข้าถึงสิทธิได้ทันเวลา" },
                  { label: "ปล่อยให้ใช้งานเฉพาะกลุ่มคนส่วนใหญ่ไปก่อนแล้วค่อยคิดทีหลัง", dmg: 20, selfDmg: 18, note: "เกิดความเหลื่อมล้ำและมีผู้ถูกทิ้งไว้ข้างหลังจำนวนมาก" }
                ]
              },
              {
                text: "รอบที่ 3 (รอบตัดสิน): ชุมชนกำลังจัดทำธรรมนูญความร่วมมือระยะยาวเพื่อป้องกันวิกฤตข้อมูลและการกีดกันในอนาคต",
                options: [
                  { label: "กำหนดหลักธรรมาภิบาล การคุ้มครองข้อมูลส่วนบุคคล (PDPA) และการมีส่วนร่วมอย่างเท่าเทียมเป็นกติการ่วม", dmg: 44, selfDmg: 5, note: "สร้างสังคมประชาธิปไตยและสังคมดิจิทัลที่เข้มแข็ง ยุติธรรม และไม่ทิ้งใครไว้ข้างหลัง" },
                  { label: "จัดตั้งเครือข่ายพลเมืองรู้เท่าทันสื่อและอาสาสมัครตรวจสอบข้อมูลประจำท้องถิ่น", dmg: 36, selfDmg: 6, note: "ชุมชนมีภูมิคุ้มกันต่อข่าวลือและร่วมมือกันได้ดีขึ้นอย่างต่อเนื่อง" },
                  { label: "เขียนกติกาไว้เพียงบนกระดาษโดยไม่มีกลไกติดตามและเปิดให้ตรวจสอบ", dmg: 24, selfDmg: 17, note: "ปัญหาเดิมกลับมาเกิดซ้ำเพราะขาดการบังคับใช้จริง" }
                ]
              }
            ]
          }
        ];

        var crisisState = { active: false, scenarioIdx: 0, round: 0, hp: 100, crisis: 100, lastOutcome: "" };

        function pickCrisisScenarioIndex() {
          var eraNum = getCurrentEraNumber();
          var matches = [];
          for (var i = 0; i < CRISIS_SCENARIOS.length; i++) {
            var sc = CRISIS_SCENARIOS[i];
            if (eraNum >= sc.minEra && eraNum <= sc.maxEra) matches.push(i);
          }
          if (matches.length === 1) return matches[0];
          if (matches.length > 1) return matches[rpg.crisisWins % matches.length];
          return rpg.crisisWins % CRISIS_SCENARIOS.length;
        }

        function renderCrisisBattle() {
          var box = document.getElementById("th-crisis-battle-box");
          var titleEl = document.getElementById("th-crisis-title");
          var statsEl = document.getElementById("th-crisis-stats");
          var narEl = document.getElementById("th-crisis-narrative");
          var actEl = document.getElementById("th-crisis-actions");
          if (!box || !statsEl || !narEl || !actEl) return;
          if (!crisisState.active) {
            box.hidden = true;
            box.classList.add("hidden");
            return;
          }
          box.hidden = false;
          box.classList.remove("hidden");
          var sc = CRISIS_SCENARIOS[crisisState.scenarioIdx] || CRISIS_SCENARIOS[0];
          if (titleEl) titleEl.textContent = "บททดสอบวิกฤตการณ์: " + sc.title;
          statsEl.textContent = "ความมั่นคงบ้านเมือง: " + crisisState.hp + "/100 | ระดับวิกฤตที่เหลือ: " + crisisState.crisis + "/100 | รอบที่ " + (crisisState.round + 1) + " จาก " + sc.rounds.length;
          var rObj = sc.rounds[crisisState.round];
          narEl.textContent = (rObj ? rObj.text : "") + (sc.sourceNote ? (" (" + sc.sourceNote + ")") : "");
          actEl.innerHTML = "";
          if (!rObj) return;
          rObj.options.forEach(function (opt, idx) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = idx === 0 ? "btn btn-primary" : "btn";
            b.textContent = (idx + 1) + ". " + opt.label;
            b.addEventListener("click", function () {
              executeCrisisTurn(opt);
            });
            actEl.appendChild(b);
          });
        }

        function startCrisisBattle(forcedIdx) {
          var idx = (typeof forcedIdx === "number" && CRISIS_SCENARIOS[forcedIdx]) ? forcedIdx : pickCrisisScenarioIndex();
          crisisState = { active: true, scenarioIdx: idx, round: 0, hp: 100, crisis: 100, lastOutcome: "" };
          rpg.skillUsedInEra = false;
          renderCrisisBattle();
          var sc = CRISIS_SCENARIOS[idx] || CRISIS_SCENARIOS[0];
          if (window.AudioEngine && typeof window.AudioEngine.playStereoBeacon === "function") {
            window.AudioEngine.playStereoBeacon(0, 480, 0.25);
          }
          if (typeof announce === "function") {
            announce("เริ่มด่านท้าทายวิกฤตการณ์: " + sc.title + " ความมั่นคงบ้านเมือง 100 และระดับวิกฤต 100 เลือกกลยุทธ์รอบที่ 1 ได้เลยครับ", "result");
          }
        }

        function executeCrisisTurn(opt) {
          if (!crisisState.active) return;
          var sc = CRISIS_SCENARIOS[crisisState.scenarioIdx] || CRISIS_SCENARIOS[0];
          var mech = getCareerMechanic(rpg.classId);
          var isFavored = mech.favoredTags && mech.favoredTags.indexOf(sc.tag) !== -1;
          var dmg = opt.dmg + (isFavored ? (mech.turnDmgBonus || 4) : (rpg.classId === "warrior" ? 6 : 0));
          var selfDmg = opt.selfDmg;
          if (mech.halveSelfDmg) {
            selfDmg = Math.ceil(selfDmg / 2);
          } else if (isFavored && mech.selfDmgReduce) {
            selfDmg = Math.max(2, selfDmg - mech.selfDmgReduce);
          }
          crisisState.crisis = Math.max(0, crisisState.crisis - dmg);
          crisisState.hp = Math.max(0, crisisState.hp - selfDmg);

          var isDefeat = crisisState.hp <= 0;
          var isFullVictory = !isDefeat && crisisState.crisis <= 0;
          var isSurvivalClear = !isDefeat && !isFullVictory && (crisisState.round + 1 >= sc.rounds.length);

          if (isDefeat) {
            crisisState.active = false;
            crisisState.lastOutcome = "defeat";
            rpg.combo = 0;
            saveRpg();
            renderRpgBar();
            renderCrisisBattle();
            if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.warn();
            if (typeof announce === "function") announce("บ้านเมืองเผชิญความเสียหายหนักในรอบนี้ สามารถกดเริ่มด่านวิกฤตการณ์เพื่อลองวางแผนใหม่ได้ครับ", "result");
            return;
          }

          if (isFullVictory) {
            crisisState.active = false;
            crisisState.lastOutcome = "full_victory";
            rpg.crisisWins += 1;
            var xpFull = awardXp(70, "คลี่คลายวิกฤตการณ์ได้สำเร็จสมบูรณ์", true);
            renderCrisisBattle();
            if (window.AudioEngine && typeof window.AudioEngine.playAlertQueued === "function") {
              window.AudioEngine.playAlertQueued("win", { duck: true });
            }
            if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.milestone();
            if (typeof announce === "function") {
              announce("คลี่คลายวิกฤตการณ์ได้สำเร็จสมบูรณ์! " + opt.note + " ระดับวิกฤตลดเหลือ 0 รับ " + xpFull.gain + " XP (คอมโบ " + xpFull.combo + ")", "result");
            }
            return;
          }

          if (isSurvivalClear) {
            crisisState.active = false;
            crisisState.lastOutcome = "survived";
            rpg.crisisWins += 1;
            var xpSurv = awardXp(45, "ประคองสถานการณ์ผ่านพ้นวิกฤตการณ์", true);
            renderCrisisBattle();
            if (window.AudioEngine && typeof window.AudioEngine.playAlertQueued === "function") {
              window.AudioEngine.playAlertQueued("win", { duck: true });
            }
            if (window.ThaiHistoryHaptics) window.ThaiHistoryHaptics.success();
            if (typeof announce === "function") {
              announce("ประคองสถานการณ์จนผ่านพ้นวิกฤต! " + opt.note + " ความมั่นคงคงเหลือ " + crisisState.hp + " (ระดับวิกฤตคงค้าง " + crisisState.crisis + ") รับ " + xpSurv.gain + " XP", "result");
            }
            return;
          }

          crisisState.round += 1;
          awardXp(20, "ผ่านรอบวิกฤตการณ์", true);
          renderCrisisBattle();
          if (window.AudioEngine && typeof window.AudioEngine.playStereoBeacon === "function") {
            window.AudioEngine.playStereoBeacon(0.35, 587, 0.18);
          }
          if (typeof announce === "function") {
            announce(opt.note + " | ความมั่นคง " + crisisState.hp + " | วิกฤตคงเหลือ " + crisisState.crisis + " | เข้าสู่รอบที่ " + (crisisState.round + 1), "result");
          }
        }

        var selCls = document.getElementById("select-historical-class");
        if (selCls) {
          selCls.addEventListener("change", function () {
            if (CLASSES[selCls.value]) {
              rpg.classId = selCls.value;
              rpg.skillUsedInEra = false;
              saveRpg();
              renderRpgBar();
              var c = CLASSES[rpg.classId];
              if (typeof announce === "function") {
                announce("เปลี่ยนสายอาชีพเป็น " + c.name + " (" + c.bonusDesc + " และสกิล " + c.skillName + ")", "result");
              }
            }
          });
        }
        var btnSkill = document.getElementById("btn-use-class-skill");
        if (btnSkill) btnSkill.addEventListener("click", useClassSkill);
        // 3B. Living Career Simulation (3-Stage Authentic Historical Experience for Blind & Sighted Players)
        var careerSimState = { active: false, careerId: "scholar", stage: 0, lastChoice: null };

        function getCurrentEraNumber() {
          try {
            if (typeof state !== "undefined" && state && typeof state.eraIndex === "number") {
              return state.eraIndex + 1;
            }
          } catch (_) {}
          return 1;
        }
        function getCurrentEraName() {
          try {
            if (typeof ERAS !== "undefined" && typeof state !== "undefined" && state && ERAS[state.eraIndex]) {
              return ERAS[state.eraIndex].name || ("ยุคที่ " + (state.eraIndex + 1));
            }
          } catch (_) {}
          return "ยุคที่ 1 สมัยสุโขทัย";
        }

        function renderCareerSimulation() {
          var box = document.getElementById("th-career-sim-box");
          var titleEl = document.getElementById("th-career-sim-title");
          var metaEl = document.getElementById("th-career-sim-meta");
          var bodyEl = document.getElementById("th-career-sim-body");
          var actEl = document.getElementById("th-career-sim-actions");
          if (!box || !bodyEl || !actEl) return;
          if (!careerSimState.active) {
            box.hidden = true;
            box.classList.add("hidden");
            return;
          }
          box.hidden = false;
          box.classList.remove("hidden");
          var cls = CLASSES[careerSimState.careerId] || CLASSES.scholar;
          var eraNum = getCurrentEraNumber();
          var eraName = getCurrentEraName();
          var eraNote = (cls.minEra && eraNum < cls.minEra)
            ? ("หมายเหตุทางประวัติศาสตร์: อาชีพนี้เกิดขึ้นชัดเจนตั้งแต่ยุคที่ " + cls.minEra + " เป็นต้นไป ใน" + eraName + " จึงจำลองรากฐานและบทบาทดั้งเดิมที่เทียบเคียงกันจริงในประวัติศาสตร์")
            : ("สอดคล้องกับบริบทจริงของ" + eraName);

          if (titleEl) titleEl.textContent = "จำลองชีวิตจริง: " + cls.name;
          if (metaEl) metaEl.textContent = "หมวด: " + cls.category + " | สาระสังคมศึกษา: " + cls.strand + " | " + eraNote;
          actEl.innerHTML = "";

          if (careerSimState.stage === 1) {
            bodyEl.textContent = "ขั้นที่ 1 จาก 3 (บริบทชีวิตจริงในประวัติศาสตร์): " + cls.eraContext;
            var btnNext = document.createElement("button");
            btnNext.type = "button";
            btnNext.className = "btn btn-primary";
            btnNext.textContent = "เผชิญอุปสรรคจริงของอาชีพนี้ (ขั้นที่ 2)";
            btnNext.addEventListener("click", function () {
              careerSimState.stage = 2;
              renderCareerSimulation();
              if (window.AudioEngine && typeof window.AudioEngine.playStereoBeacon === "function") {
                window.AudioEngine.playStereoBeacon(-0.4, 490, 0.2);
              }
              if (typeof announce === "function") {
                announce("ขั้นที่ 2 อุปสรรคจริงในประวัติศาสตร์: " + cls.obstacle + " เลือกแนวทางรับมือด้านล่างได้เลยครับ", "result");
              }
            });
            actEl.appendChild(btnNext);
          } else if (careerSimState.stage === 2) {
            bodyEl.textContent = "ขั้นที่ 2 จาก 3 (อุปสรรคและวิกฤตจริงในประวัติศาสตร์): " + cls.obstacle;
            (cls.choices || []).forEach(function (ch, idx) {
              var b = document.createElement("button");
              b.type = "button";
              b.className = idx === 0 ? "btn btn-primary" : "btn";
              b.textContent = "ทางเลือกที่ " + (idx + 1) + ": " + ch.label;
              b.addEventListener("click", function () {
                careerSimState.lastChoice = ch;
                careerSimState.stage = 3;
                var xpRes = awardXp(ch.xp || 35, "จำลองอาชีพ " + cls.name, !!ch.success);
                if (window.AudioEngine && typeof window.AudioEngine.playAlertQueued === "function") {
                  window.AudioEngine.playAlertQueued(ch.success ? "win" : "choice", { duck: true });
                }
                if (window.ThaiHistoryHaptics) {
                  if (ch.success) window.ThaiHistoryHaptics.milestone();
                  else window.ThaiHistoryHaptics.tap();
                }
                renderCareerSimulation();
                if (typeof announce === "function") {
                  announce("ขั้นที่ 3 ผลลัพธ์และบทเรียน: " + ch.outcome + " | ความสำเร็จของอาชีพ: " + cls.achievement + " (ได้รับ " + xpRes.gain + " XP)", "result");
                }
              });
              actEl.appendChild(b);
            });
          } else {
            var chObj = careerSimState.lastChoice || { outcome: cls.achievement, success: true };
            bodyEl.textContent = "ขั้นที่ 3 จาก 3 (ผลลัพธ์และความสำเร็จจริง): " + chObj.outcome + " | บทสรุปความสำเร็จของอาชีพนี้: " + cls.achievement;
            var btnDone = document.createElement("button");
            btnDone.type = "button";
            btnDone.className = "btn btn-primary";
            btnDone.textContent = "ปิดหน้าต่างจำลองอาชีพและเล่นต่อ";
            btnDone.addEventListener("click", function () {
              careerSimState.active = false;
              renderCareerSimulation();
              if (typeof announce === "function") announce("บันทึกประสบการณ์อาชีพ " + cls.name + " เรียบร้อยแล้วครับ", "polite");
            });
            actEl.appendChild(btnDone);
          }
        }

        function startCareerSimulation(careerId) {
          var id = (careerId && CLASSES[careerId]) ? careerId : rpg.classId;
          if (CLASSES[id]) rpg.classId = id;
          saveRpg();
          renderRpgBar();
          careerSimState = { active: true, careerId: rpg.classId, stage: 1, lastChoice: null };
          renderCareerSimulation();
          var cls = CLASSES[rpg.classId] || CLASSES.scholar;
          if (window.AudioEngine && typeof window.AudioEngine.playStereoBeacon === "function") {
            window.AudioEngine.playStereoBeacon(0, 520, 0.22);
          }
          if (typeof announce === "function") {
            announce("เริ่มจำลองชีวิตจริงอาชีพ " + cls.name + " ใน" + getCurrentEraName() + " ขั้นที่ 1: " + cls.eraContext, "result");
          }
          return true;
        }

        var btnCareerSim = document.getElementById("btn-start-career-sim");
        if (btnCareerSim) {
          btnCareerSim.addEventListener("click", function () {
            startCareerSimulation(rpg.classId);
          });
        }

        var btnCrisis = document.getElementById("btn-start-era-crisis");
        if (btnCrisis) btnCrisis.addEventListener("click", startCrisisBattle);

        window.ThaiHistoryRPG = {
          getState: function () { return Object.assign({}, rpg, { level: getLevel(rpg.xp), title: getTitle(getLevel(rpg.xp)) }); },
          setClass: function (id) {
            if (!CLASSES[id]) return false;
            rpg.classId = id;
            rpg.skillUsedInEra = false;
            saveRpg();
            renderRpgBar();
            return true;
          },
          awardXp: awardXp,
          useSkill: useClassSkill,
          startCrisis: startCrisisBattle,
          getCrisisState: function () { return Object.assign({}, crisisState); },
          getClasses: function () { return Object.keys(CLASSES); },
          getClassDetail: function (id) { return CLASSES[id] ? Object.assign({}, CLASSES[id]) : null; },
          startCareerSim: startCareerSimulation,
          getCareerSimState: function () { return Object.assign({}, careerSimState); },
          getCareerMechanics: function (id) { return id ? Object.assign({}, getCareerMechanic(id)) : Object.assign({}, CAREER_MECHANICS); },
          getCrisisScenarios: function () { return CRISIS_SCENARIOS.map(function (s) { return { id: s.id, tag: s.tag, title: s.title, sourceNote: s.sourceNote, roundCount: s.rounds.length }; }); },
          restoreState: function (saved) {
            if (!saved || typeof saved !== "object") return false;
            if (saved.classId && CLASSES[saved.classId]) rpg.classId = saved.classId;
            if (typeof saved.xp === "number" && saved.xp >= 0) rpg.xp = saved.xp;
            if (typeof saved.combo === "number" && saved.combo >= 0) rpg.combo = saved.combo;
            if (typeof saved.crisisWins === "number" && saved.crisisWins >= 0) rpg.crisisWins = saved.crisisWins;
            saveRpg();
            renderRpgBar();
            return true;
          }
        };

        renderRpgBar();
      })();

})();