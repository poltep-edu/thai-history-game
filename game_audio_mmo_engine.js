/* ============================================================================
 * THAI HISTORY - LIFE THROUGH TIME :: Audio MMORPG Real-Time Engine (v30.0.0)
 * 100% Original Clean-Room Architecture for Blind-First & Sighted-Friendly Play
 * Systems:
 *  1. True Real-Time Firebase RTDB WebSocket Sync (onValue / onChildAdded / onDisconnect)
 *     - /presence/$uid, /chat_channels/*, /admin_broadcast, /world_boss,
 *       /player_inbox/$uid, /online_market, /public_rooms (Co-op Boss Party),
 *       /pvp_duels (Live Turn-Based PvP), /guilds (Era Guild Contribution)
 *  2. Live Co-op Boss Raid Party (+25% Party Synergy EXP/Gold on World Boss)
 *  3. Live Cross-Player Market & Instant Auction Buyout / Listing / Cancellation
 *  4. Zone-Specific 3D Spatial Ambience Engine (River, Temple, Market, Forge, Ruins)
 *  5. Player Inspection Cards, Live Gifts (/gift), Live Whispers (/w), Era Guilds
 *  6. Categorized BGT/NVGT History Buffer + Rolling 3-Slot Save Auto-Backup
 *  7. Unified Arrow-Key Audio-Menu (F2) with Stereo Feedback & Mobile Touch Parity
 * ============================================================================ */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var BACKUP_KEY = "th_rolling_backup_v22";
  var AMBIENCE_PREF_KEY = "th_spatial_ambience_v22";
  var SPEECH_MODE_KEY = "th_speech_mode_v23";
  var VOLUME_PREF_KEY = "th_master_volume_v23";
  var speechMode = (function () { try { return (typeof localStorage !== "undefined" && localStorage.getItem(SPEECH_MODE_KEY) === "tts") ? "tts" : "aria"; } catch (_) { return "aria"; } })();
  var masterVolume = (function () { try { var v = typeof localStorage !== "undefined" ? parseFloat(localStorage.getItem(VOLUME_PREF_KEY)) : NaN; return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.8; } catch (_) { return 0.8; } })();
  var assertiveSlotToggle = false;
  var lastSpokenText = "";
  var BRIEF_MODE_KEY = "th_veteran_brief_v24";
  var FRIENDS_KEY = "th_friends_v24";
  var MUTED_KEY = "th_muted_players_v24";
  var veteranBriefMode = (function () { try { return typeof localStorage !== "undefined" && localStorage.getItem(BRIEF_MODE_KEY) === "1"; } catch (_) { return false; } })();
  var friendList = (function () { try { var a = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(FRIENDS_KEY)) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } })();
  var mutedPlayers = (function () { try { var a = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(MUTED_KEY)) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } })();
  var knownOnlineNames = Object.create(null);
  var rateBuckets = Object.create(null);
  var skillCooldowns = { crit: 0, rally: 0 };
  var runtimeErrors = [];

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeInput(str, maxLen) {
    var s = String(str == null ? "" : str)
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/[<>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return s.slice(0, maxLen || 180);
  }

  function checkRateLimit(bucket, cooldownMs) {
    var now = Date.now();
    var last = rateBuckets[bucket] || 0;
    if (now - last < cooldownMs) {
      return { ok: false, waitMs: cooldownMs - (now - last) };
    }
    rateBuckets[bucket] = now;
    return { ok: true, waitMs: 0 };
  }

  function computeChecksum(str) {
    var h = 2166136261;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function isPlayerMuted(name) {
    var n = String(name || "").trim().toLowerCase();
    if (!n) return false;
    return mutedPlayers.indexOf(n) >= 0;
  }

  function mutePlayer(name) {
    var clean = sanitizeInput(name, 40).toLowerCase();
    if (!clean) return { ok: false, message: "ระบุชื่อผู้เล่นที่ต้องการปิดเสียง" };
    if (mutedPlayers.indexOf(clean) < 0) {
      mutedPlayers.push(clean);
      try { if (typeof localStorage !== "undefined") localStorage.setItem(MUTED_KEY, JSON.stringify(mutedPlayers)); } catch (_) {}
    }
    sfx.menuSelect();
    var msg = "ปิดเสียงผู้เล่น " + clean + " แล้ว จะไม่ได้ยินแชตหรือกระซิบจากคนนี้";
    speak(msg, "polite");
    return { ok: true, muted: mutedPlayers.slice(), message: msg };
  }

  function unmutePlayer(name) {
    var clean = sanitizeInput(name, 40).toLowerCase();
    var idx = mutedPlayers.indexOf(clean);
    if (idx >= 0) {
      mutedPlayers.splice(idx, 1);
      try { if (typeof localStorage !== "undefined") localStorage.setItem(MUTED_KEY, JSON.stringify(mutedPlayers)); } catch (_) {}
    }
    sfx.menuSelect();
    var msg = "ยกเลิกปิดเสียงผู้เล่น " + clean + " แล้ว";
    speak(msg, "polite");
    return { ok: true, muted: mutedPlayers.slice(), message: msg };
  }

  function addFriend(name) {
    var clean = sanitizeInput(name, 40);
    if (!clean) return { ok: false, message: "ระบุชื่อเพื่อนที่ต้องการเพิ่ม" };
    if (friendList.indexOf(clean) < 0) {
      friendList.push(clean);
      try { if (typeof localStorage !== "undefined") localStorage.setItem(FRIENDS_KEY, JSON.stringify(friendList)); } catch (_) {}
    }
    sfx.menuSelect();
    var msg = "เพิ่ม " + clean + " ในรายชื่อเพื่อนแล้ว";
    speak(msg, "polite");
    return { ok: true, friends: friendList.slice(), message: msg };
  }

  function removeFriend(name) {
    var clean = sanitizeInput(name, 40);
    var idx = friendList.indexOf(clean);
    if (idx >= 0) {
      friendList.splice(idx, 1);
      try { if (typeof localStorage !== "undefined") localStorage.setItem(FRIENDS_KEY, JSON.stringify(friendList)); } catch (_) {}
    }
    sfx.menuSelect();
    var msg = "ลบ " + clean + " ออกจากรายชื่อเพื่อนแล้ว";
    speak(msg, "polite");
    return { ok: true, friends: friendList.slice(), message: msg };
  }

  function toggleVeteranBriefMode() {
    veteranBriefMode = !veteranBriefMode;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(BRIEF_MODE_KEY, veteranBriefMode ? "1" : "0"); } catch (_) {}
    sfx.menuSelect();
    var msg = veteranBriefMode ? "โหมดเซียน 10 ปี: เปิด (พูดสั้นกระชับ ตัดคำฟุ่มเฟือย)" : "โหมดเซียน 10 ปี: ปิด (อธิบายเต็ม)";
    speak(msg, "assertive");
    return { ok: true, enabled: veteranBriefMode, message: msg };
  }

  var BOSS_ROSTER = [
    { index: 0, name: "พญาคชสารศึกหงสาวดี", maxHp: 3500 },
    { index: 1, name: "กองเรือโจรสลัดอ่าวสยาม", maxHp: 4200 },
    { index: 2, name: "แม่ทัพม้าศึกชายแดนเหนือ", maxHp: 5000 },
    { index: 3, name: "อสุราผู้พิทักษ์ปราสาทหิน", maxHp: 6000 }
  ];

  var ERA_GUILDS = [
    { id: "sukhothai", name: "สำนักสุโขทัย (รุ่งอรุณแห่งความสุข)" },
    { id: "ayutthaya", name: "สำนักกรุงศรีอยุธยา (ราชธานีแห่งสายน้ำ)" },
    { id: "thonburi", name: "สำนักกรุงธนบุรี (นักรบผู้กอบกู้)" },
    { id: "rattanakosin", name: "สำนักรัตนโกสินทร์ (สยามอารยะ)" }
  ];

  // =========================================================================
  // 1. WEB AUDIO SPATIAL STEREO UI, BEACON & ZONE-SPECIFIC AMBIENCE ENGINE
  // =========================================================================
  var audioCtx = null;
  function getAudioCtx() {
    if (typeof window === "undefined") return null;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
        if (typeof window !== "undefined" && window.ThaiHistoryPlatform) window.ThaiHistoryPlatform.registerAudioContext(audioCtx);
      } catch (_) { return null; }
    }
    if (audioCtx && (audioCtx.state === "suspended" || audioCtx.state === "interrupted")) {
      try { audioCtx.resume(); } catch (_) {}
    }
    return audioCtx;
  }

  function playTone(freq, durSec, type, vol, pan, endFreq) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durSec);
      }
      if (masterVolume <= 0.001) return;
      var v = Math.max(0.004, Math.min(0.45, (typeof vol === "number" ? vol : 0.14) * masterVolume));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(v, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

      var dest = ctx.destination;
      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, Number(pan || 0))), now);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(dest);
      } else {
        osc.connect(gain);
        gain.connect(dest);
      }
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    } catch (_) {}
  }

  function playNoiseBurst(durSec, filterFreq, vol, pan) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var sr = ctx.sampleRate || 44100;
      var len = Math.max(1, Math.floor(sr * durSec));
      var buf = ctx.createBuffer(1, len, sr);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.value = filterFreq || 600;
      flt.Q.value = 1.6;
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      if (masterVolume <= 0.001) return;
      var v = Math.max(0.003, Math.min(0.18, (vol || 0.05) * masterVolume));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(v, now + durSec * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
      src.connect(flt);
      flt.connect(gain);
      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, Number(pan || 0))), now);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      src.start(now);
      src.stop(now + durSec + 0.02);
    } catch (_) {}
  }

  var sfx = {
    menuTick: function (pan) { playTone(680, 0.045, "triangle", 0.10, pan || 0, 740); },
    menuEdge: function () { playTone(165, 0.055, "triangle", 0.14, 0, 120); },
    errorBuzz: function () { playTone(150, 0.09, "sawtooth", 0.12, 0, 110); },
    friendOnline: function () { playTone(660, 0.08, "sine", 0.14, -0.35, 880); setTimeout(function () { playTone(990, 0.12, "sine", 0.14, 0.35, 1180); }, 85); },
    heartbeat: function () { playTone(68, 0.09, "sine", 0.18, 0, 52); setTimeout(function () { playTone(62, 0.11, "sine", 0.14, 0, 48); }, 140); },
    critStrike: function () { playTone(520, 0.07, "sawtooth", 0.2, -0.5, 980); playTone(740, 0.14, "square", 0.16, 0.5, 220); },
    menuSelect: function () {
      playTone(540, 0.07, "sine", 0.12, 0, 720);
      setTimeout(function () { playTone(820, 0.09, "sine", 0.12, 0, 960); }, 55);
    },
    menuBack: function () { playTone(480, 0.09, "sine", 0.11, 0, 310); },
    chatPing: function () { playTone(880, 0.09, "sine", 0.11, 0.15, 1046); },
    whisperPing: function () {
      playTone(987, 0.08, "sine", 0.13, -0.25, 1175);
      setTimeout(function () { playTone(1318, 0.12, "sine", 0.13, 0.25, 1568); }, 90);
    },
    playerJoin: function (pan) {
      playTone(523, 0.09, "sine", 0.11, pan || 0, 659);
      setTimeout(function () { playTone(784, 0.12, "sine", 0.11, pan || 0, 1046); }, 75);
    },
    playerLeave: function (pan) { playTone(520, 0.12, "sine", 0.08, pan || 0, 330); },
    bossHit: function () {
      playTone(170, 0.15, "sawtooth", 0.18, 0, 75);
      setTimeout(function () { playTone(320, 0.10, "triangle", 0.13, 0, 180); }, 50);
    },
    bossRoar: function () { playTone(115, 0.35, "sawtooth", 0.20, 0, 65); },
    partyFanfare: function () {
      playTone(523, 0.08, "triangle", 0.12, -0.2, 659);
      setTimeout(function () { playTone(659, 0.08, "triangle", 0.12, 0.2, 784); }, 80);
      setTimeout(function () { playTone(1046, 0.14, "sine", 0.14, 0, 1046); }, 160);
    },
    coins: function () {
      playTone(1318, 0.07, "sine", 0.12, -0.1, 1568);
      setTimeout(function () { playTone(1760, 0.11, "sine", 0.12, 0.1, 2093); }, 65);
    },
    beaconPing: function (pan, steps) {
      var dist = Math.max(0, Number(steps || 0));
      var vol = Math.max(0.05, Math.min(0.24, 0.24 - dist * 0.004));
      var freq = Math.max(420, Math.min(1150, 1050 - dist * 12));
      playTone(freq, 0.12, "sine", vol, pan || 0, freq * 1.12);
    }
  };

  // Zone-Specific 3D Spatial Ambience Loop (River, Temple, Market, Forge, Ruins)
  var ambienceState = {
    enabled: true,
    timer: null
  };
  try {
    if (typeof localStorage !== "undefined" && localStorage.getItem(AMBIENCE_PREF_KEY) === "0") {
      ambienceState.enabled = false;
    }
  } catch (_) {}

  function toggleSpatialAmbience() {
    ambienceState.enabled = !ambienceState.enabled;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(AMBIENCE_PREF_KEY, ambienceState.enabled ? "1" : "0"); } catch (_) {}
    if (!ambienceState.enabled) stopSpatialAmbience();
    else startSpatialAmbience();
    speak("เสียงสภาพแวดล้อมเฉพาะจุด: " + (ambienceState.enabled ? "เปิด" : "ปิด"), "polite");
    return ambienceState.enabled;
  }

  function emitZoneAmbiencePulse() {
    if (!ambienceState.enabled) return;
    if (typeof document !== "undefined") {
      var lwM = document.getElementById("lw-modal");
      if (!lwM || lwM.style.display !== "block") return;
    }
    var st = getWorldSnapshot();
    var lms = [];
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getCityLandmarks === "function") {
        lms = window.ThaiHistoryLivingWorld.getCityLandmarks() || [];
      }
    } catch (_) {}
    if (!lms.length) return;
    var best = null;
    var bestDist = 9999;
    lms.forEach(function (lm) {
      var dx = Number(lm.x || 0) - Number(st.posX || 0);
      var dy = Number(lm.y || 0) - Number(st.posY || 0);
      var d = Math.abs(dx) + Math.abs(dy);
      if (d < bestDist) { bestDist = d; best = { lm: lm, dx: dx, d: d }; }
    });
    if (!best || best.d > 28) {
      // Gentle open-road breeze
      playNoiseBurst(0.45, 380, 0.025, (Math.random() - 0.5) * 0.6);
      return;
    }
    var pan = Math.max(-0.95, Math.min(0.95, best.dx / 18));
    var vol = Math.max(0.018, Math.min(0.11, 0.11 - best.d * 0.003));
    var id = String(best.lm.id || "").toLowerCase();
    if (id.indexOf("river") !== -1 || id.indexOf("port") !== -1) {
      playNoiseBurst(0.55, 720, vol, pan); // River water shimmer
    } else if (id.indexOf("temple") !== -1) {
      playTone(432, 0.65, "sine", vol * 0.9, pan, 428); // Distant temple bell
    } else if (id.indexOf("forge") !== -1 || id.indexOf("craft") !== -1) {
      playTone(920, 0.14, "triangle", vol * 0.9, pan, 880); // Anvil clink
    } else if (id.indexOf("market") !== -1) {
      playNoiseBurst(0.28, 1100, vol * 0.75, pan); // Market chatter pulse
    } else {
      playNoiseBurst(0.40, 450, vol * 0.65, pan); // Ruins / forest wind
    }
  }

  function startSpatialAmbience() {
    stopSpatialAmbience();
    if (!ambienceState.enabled) return;
    if (typeof setInterval === "function") {
      ambienceState.timer = setInterval(emitZoneAmbiencePulse, 4200);
    }
  }

  function stopSpatialAmbience() {
    if (ambienceState.timer && typeof clearInterval === "function") {
      clearInterval(ambienceState.timer);
      ambienceState.timer = null;
    }
  }

  // =========================================================================
  // 2. CATEGORIZED BGT/NVGT HISTORY BUFFER & ROLLING 3-SLOT AUTO-BACKUP
  // =========================================================================
  var CATEGORIES = [
    { id: "all", label: "ทั้งหมด" },
    { id: "chat", label: "แชต" },
    { id: "whisper", label: "กระซิบ" },
    { id: "combat", label: "ต่อสู้" },
    { id: "system", label: "ระบบ" }
  ];

  var historyState = {
    entries: [],
    catIdx: 0,
    cursorByCat: { all: -1, chat: -1, whisper: -1, combat: -1, system: -1 }
  };

  function formatAgo(ts) {
    var sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (sec < 5) return "เมื่อสักครู่";
    if (sec < 60) return "เมื่อ " + sec + " วินาทีก่อน";
    var min = Math.floor(sec / 60);
    if (min < 60) return "เมื่อ " + min + " นาทีก่อน";
    return "เมื่อ " + Math.floor(min / 60) + " ชั่วโมงก่อน";
  }

  function pushHistory(cat, text) {
    var clean = String(text || "").trim();
    if (!clean) return;
    var c = (cat === "chat" || cat === "whisper" || cat === "combat" || cat === "system") ? cat : "system";
    historyState.entries.push({ cat: c, text: clean, ts: Date.now() });
    if (historyState.entries.length > 150) historyState.entries.shift();
    historyState.cursorByCat.all = getFilteredHistory("all").length - 1;
    historyState.cursorByCat[c] = getFilteredHistory(c).length - 1;
  }

  function getFilteredHistory(catId) {
    if (!catId || catId === "all") return historyState.entries;
    return historyState.entries.filter(function (e) { return e.cat === catId; });
  }

  function speakViaBrowserTTS(txt) {
    try {
      if (typeof window === "undefined" || !window.speechSynthesis) return false;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = "th-TH";
      u.rate = 1.05;
      u.volume = Math.max(0.1, masterVolume);
      var cachedV = (window.ThaiHistoryPlatform && typeof window.ThaiHistoryPlatform.getThaiVoice === "function") ? window.ThaiHistoryPlatform.getThaiVoice() : null;
      if (cachedV) { u.voice = cachedV; }
      else {
        var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        for (var i = 0; i < voices.length; i++) {
          if (voices[i] && /^th/i.test(voices[i].lang || "")) { u.voice = voices[i]; break; }
        }
      }
      window.speechSynthesis.speak(u);
      return true;
    } catch (_) {
      return false;
    }
  }

  function speak(msg, prio) {
    var txt = String(msg || "").trim();
    if (!txt) return;
    lastSpokenText = txt;
    var mode = prio || "polite";
    if (speechMode === "tts") {
      speakViaBrowserTTS(txt);
    } else {
      var usedDirectSlot = false;
      try {
        if (typeof document !== "undefined" && mode === "assertive") {
          var a1 = document.getElementById("sr-live-assertive");
          var a2 = document.getElementById("sr-live-assertive-b");
          if (a1 && a2) {
            assertiveSlotToggle = !assertiveSlotToggle;
            var active = assertiveSlotToggle ? a1 : a2;
            var idle = assertiveSlotToggle ? a2 : a1;
            idle.textContent = "";
            active.textContent = txt;
            usedDirectSlot = true;
          }
        }
      } catch (_) {}
      if (!usedDirectSlot) {
        try {
          if (typeof window !== "undefined" && typeof window.thAnnounce === "function") {
            window.thAnnounce(txt, mode);
          }
        } catch (_) {}
      }
    }
    try {
      var el = typeof document !== "undefined" ? document.getElementById("lw-live-region") : null;
      if (el) el.textContent = txt;
    } catch (_) {}
  }

  function repeatLastSpoken() {
    if (!lastSpokenText) {
      speak("ยังไม่มีข้อความล่าสุดให้อ่านซ้ำ", "assertive");
      return { ok: false, text: "" };
    }
    speak(lastSpokenText, "assertive");
    return { ok: true, text: lastSpokenText };
  }

  function toggleSpeechMode() {
    speechMode = speechMode === "aria" ? "tts" : "aria";
    try { if (typeof localStorage !== "undefined") localStorage.setItem(SPEECH_MODE_KEY, speechMode); } catch (_) {}
    var label = speechMode === "tts" ? "เสียงพูดของเบราว์เซอร์ (Browser TTS)" : "โปรแกรมอ่านหน้าจอ (Screen Reader ARIA)";
    sfx.menuSelect();
    speak("เปลี่ยนโหมดเสียงพูดเป็น " + label, "assertive");
    return { ok: true, mode: speechMode, label: label };
  }

  function adjustMasterVolume(delta) {
    masterVolume = Math.max(0, Math.min(1, Math.round((masterVolume + (Number(delta) || 0)) * 10) / 10));
    try { if (typeof localStorage !== "undefined") localStorage.setItem(VOLUME_PREF_KEY, String(masterVolume)); } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAudio && typeof window.ThaiHistoryAudio.setVolume === "function") {
        window.ThaiHistoryAudio.setVolume(masterVolume);
      }
      if (typeof window !== "undefined" && window.ThaiHistoryRealAudio && typeof window.ThaiHistoryRealAudio.setVolume === "function") {
        window.ThaiHistoryRealAudio.setVolume(masterVolume);
      }
    } catch (_) {}
    var pct = Math.round(masterVolume * 100);
    if (pct > 0) sfx.menuTick(delta < 0 ? -0.3 : 0.3);
    speak("ระดับเสียงเกม " + pct + " เปอร์เซ็นต์", "assertive");
    return { ok: true, volume: masterVolume, percent: pct };
  }

  function switchHistoryCategory(delta) {
    historyState.catIdx = (historyState.catIdx + (delta || 1) + CATEGORIES.length) % CATEGORIES.length;
    var c = CATEGORIES[historyState.catIdx];
    var list = getFilteredHistory(c.id);
    sfx.menuTick(delta < 0 ? -0.35 : 0.35);
    speak("หมวดประวัติ " + c.label + " (" + list.length + " รายการ)", "polite");
    return { ok: true, category: c.id, count: list.length };
  }

  function stepHistory(delta) {
    var c = CATEGORIES[historyState.catIdx];
    var list = getFilteredHistory(c.id);
    if (list.length === 0) {
      sfx.menuBack();
      speak("หมวด" + c.label + "ยังไม่มีข้อความ", "polite");
      return { ok: false };
    }
    var cur = historyState.cursorByCat[c.id];
    if (typeof cur !== "number" || cur < 0 || cur >= list.length) cur = list.length - 1;
    else cur = Math.max(0, Math.min(list.length - 1, cur + (delta || 0)));
    historyState.cursorByCat[c.id] = cur;
    var item = list[cur];
    sfx.menuTick(delta < 0 ? -0.25 : 0.25);
    var out = item.text + " (" + formatAgo(item.ts) + ")";
    speak(out, "polite");
    return { ok: true, index: cur, total: list.length, message: out };
  }

  function copyCurrentHistory() {
    var c = CATEGORIES[historyState.catIdx];
    var list = getFilteredHistory(c.id);
    if (list.length === 0) { speak("ไม่มีข้อความให้คัดลอก", "polite"); return false; }
    var cur = historyState.cursorByCat[c.id];
    if (typeof cur !== "number" || cur < 0 || cur >= list.length) cur = list.length - 1;
    var text = list[cur].text;
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryPlatform && window.ThaiHistoryPlatform.copyTextCrossPlatform(text)) {
        sfx.menuSelect();
        speak("คัดลอกข้อความแล้ว", "polite");
        return true;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text);
        sfx.menuSelect();
        speak("คัดลอกข้อความแล้ว", "polite");
        return true;
      }
    } catch (_) {}
    speak("คัดลอกไม่ได้บนเบราว์เซอร์นี้", "polite");
    return false;
  }

  function saveRollingBackup() {
    try {
      if (typeof localStorage === "undefined") return false;
      var payload = {
        ts: Date.now(),
        ver: VERSION,
        lw: localStorage.getItem("th_living_world_v15_3") || "",
        rpg: localStorage.getItem("th_rpg_core_v17_0") || "",
        wis: localStorage.getItem("th_npc_wisdom_v19_1") || "",
        econ: localStorage.getItem("th_royal_economy_v23") || ""
      };
      payload.checksum = computeChecksum(payload.lw + "|" + payload.rpg + "|" + payload.wis + "|" + payload.econ);
      var arr = [];
      try { arr = JSON.parse(localStorage.getItem(BACKUP_KEY) || "[]"); } catch (_) { arr = []; }
      if (!Array.isArray(arr)) arr = [];
      arr.unshift(payload);
      if (arr.length > 3) arr = arr.slice(0, 3);
      localStorage.setItem(BACKUP_KEY, JSON.stringify(arr));
      return true;
    } catch (_) { return false; }
  }

  function restoreRollingBackup(slotIdx) {
    try {
      if (typeof localStorage === "undefined") return { ok: false, message: "ไม่พบพื้นที่จัดเก็บในเครื่อง" };
      var arr = JSON.parse(localStorage.getItem(BACKUP_KEY) || "[]");
      var idx = Math.max(0, Number(slotIdx) || 0);
      if (!Array.isArray(arr) || !arr[idx]) {
        var none = "ยังไม่มีข้อมูลสำรองในช่องที่ " + (idx + 1);
        speak(none, "polite");
        return { ok: false, message: none };
      }
      var snap = arr[idx];
      if (snap.checksum) {
        var expect = computeChecksum((snap.lw || "") + "|" + (snap.rpg || "") + "|" + (snap.wis || "") + "|" + (snap.econ || ""));
        if (expect !== snap.checksum) {
          sfx.errorBuzz();
          var bad = "ไฟล์สำรองช่องที่ " + (idx + 1) + " เสียหาย (Checksum ไม่ตรง) ยกเลิกการกู้คืนเพื่อความปลอดภัย";
          speak(bad, "assertive");
          return { ok: false, message: bad };
        }
      }
      if (snap.lw) localStorage.setItem("th_living_world_v15_3", snap.lw);
      if (snap.rpg) localStorage.setItem("th_rpg_core_v17_0", snap.rpg);
      if (snap.wis) localStorage.setItem("th_npc_wisdom_v19_1", snap.wis);
      if (snap.econ) localStorage.setItem("th_royal_economy_v23", snap.econ);
      sfx.menuSelect();
      var okMsg = "กู้คืนเซฟจากช่องสำรองที่ " + (idx + 1) + " สำเร็จ (บันทึกเมื่อ " + formatAgo(snap.ts) + ")";
      speak(okMsg, "assertive");
      return { ok: true, message: okMsg };
    } catch (_) {
      return { ok: false, message: "กู้คืนเซฟไม่สำเร็จ" };
    }
  }

  function detectThaiFestivalToday() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    if ((m === 12 && day >= 28) || (m === 1 && day <= 3)) return "เทศกาลส่งท้ายปีเก่าต้อนรับปีใหม่ (+15% EXP)";
    if (m === 4 && day >= 12 && day <= 16) return "เทศกาลมหาสงกรานต์ (+20% EXP และเหรียญ)";
    if (m === 11 && day >= 10 && day <= 25) return "เทศกาลลอยกระทง (+15% EXP และโชคลาภ)";
    if (m === 12 && day >= 23 && day <= 27) return "เทศกาลปลายปีแห่งมิตรภาพ (+15% EXP)";
    return "";
  }

  // =========================================================================
  // 3. REAL-TIME FIREBASE WEBSOCKET ENGINE (ALL LIVE MULTIPLAYER SYSTEMS)
  // =========================================================================
  var rt = {
    started: false,
    mode: "idle",
    activeChannel: "world",
    players: [],
    knownCityUids: {},
    worldBoss: null,
    marketListings: [],
    parties: [],
    myPartyCode: "",
    duels: [],
    guildScores: {},
    lastBroadcastTs: 0,
    unsubs: [],
    chatRef: null,
    chatCb: null,
    startedAt: Date.now()
  };

  function getAuthContext() {
    var uid = "", alias = "ผู้เดินทาง", acctKey = "guest";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount) {
        if (typeof window.ThaiHistoryOnlineAccount.getCurrentUid === "function") uid = window.ThaiHistoryOnlineAccount.getCurrentUid() || "";
        if (typeof window.ThaiHistoryOnlineAccount.getAccountName === "function") alias = window.ThaiHistoryOnlineAccount.getAccountName() || alias;
      }
      if (!uid && typeof window !== "undefined" && window.firebase && typeof window.firebase.auth === "function" && window.firebase.auth().currentUser) {
        uid = window.firebase.auth().currentUser.uid || "";
      }
      if (typeof window !== "undefined" && window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.loadCharacterProfile === "function") {
        var cp = window.ThaiHistoryCharAndOps.loadCharacterProfile();
        if (cp && cp.name) alias = cp.name;
      }
      acctKey = uid ? ("u_" + uid.slice(0, 12)) : "guest";
    } catch (_) {}
    return { uid: String(uid || ""), alias: String(alias || "ผู้เดินทาง").slice(0, 40), acctKey: acctKey };
  }

  function getWorldSnapshot() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
        return window.ThaiHistoryLivingWorld.getState();
      }
    } catch (_) {}
    return { eraId: "sukhothai", cityId: "sukhothai_capital", posX: 50, posY: 50, level: 1, gold: 100, inventory: {} };
  }

  function getChannelPath() {
    if (rt.activeChannel === "era") {
      var st = getWorldSnapshot();
      var eid = String(st.eraId || "sukhothai").toLowerCase().replace(/[^a-z_]/g, "");
      return "chat_channels/era_" + (eid || "sukhothai");
    }
    if (rt.activeChannel === "help") return "chat_channels/help";
    return "chat_channels/world";
  }

  function getChannelLabel() {
    if (rt.activeChannel === "era") return "ยุคนี้";
    if (rt.activeChannel === "help") return "ช่วยเหลือ";
    return "โลก";
  }

  function getDb() {
    try {
      if (typeof window !== "undefined" && window.firebase && typeof window.firebase.database === "function" && window.firebase.apps && window.firebase.apps.length) {
        return window.firebase.database();
      }
    } catch (_) {}
    return null;
  }

  function detachChatListener() {
    if (rt.chatRef && rt.chatCb) {
      try { rt.chatRef.off("child_added", rt.chatCb); } catch (_) {}
    }
    rt.chatRef = null;
    rt.chatCb = null;
  }

  function attachChatListener() {
    detachChatListener();
    var db = getDb();
    if (!db) return;
    var path = getChannelPath();
    var myUid = getAuthContext().uid;
    var listenStart = Date.now();
    var ref = db.ref(path).limitToLast(1);
    var cb = function (snap) {
      var m = snap.val();
      if (!m || !m.text || typeof m.ts !== "number") return;
      if (m.ts < listenStart - 3000) return;
      if (m.uid && m.uid === myUid) return;
      if (isPlayerMuted(m.alias)) return;
      var line = "[" + getChannelLabel() + "] " + sanitizeInput(m.alias || "ผู้เล่น", 40) + ": " + sanitizeInput(m.text, 240);
      sfx.chatPing();
      pushHistory("chat", line);
      speak(line, "polite");
    };
    ref.on("child_added", cb);
    rt.chatRef = ref;
    rt.chatCb = cb;
  }

  function updateOnlineBadge() {
    try {
      var el = typeof document !== "undefined" ? document.getElementById("lw-online-count") : null;
      if (el) el.textContent = "ออนไลน์สด " + Math.max(1, rt.players.length) + " คน" + (rt.myPartyCode ? " (ในปาร์ตี้)" : "");
    } catch (_) {}
  }

  function syncMyPresenceNow() {
    var db = getDb();
    var auth = getAuthContext();
    if (!db || !auth.uid) return;
    var st = getWorldSnapshot();
    var payload = {
      alias: auth.alias,
      eraId: st.eraId || "sukhothai",
      cityId: st.cityId || "sukhothai_capital",
      x: Number(st.posX || 0),
      y: Number(st.posY || 0),
      level: Number(st.level || 1),
      party: rt.myPartyCode || "",
      ts: Date.now()
    };
    try {
      var myRef = db.ref("presence/" + auth.uid);
      myRef.onDisconnect().remove().catch(function () {});
      myRef.set(payload).catch(function () {});
    } catch (_) {}
  }

  function make35CharCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = "PTY";
    while (out.length < 35) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out.slice(0, 35);
  }

  // --- LIVE CO-OP BOSS PARTY (/public_rooms/GRP_<35-char>) ---
  function createBossParty(partyName) {
    var auth = getAuthContext();
    var name = String(partyName || ("ปาร์ตี้พิชิตบอสของ " + auth.alias)).trim().slice(0, 80);
    var code = make35CharCode();
    var roomKey = "GRP_" + code;
    var payload = {
      code: code,
      name: name,
      hostUid: auth.uid || "local_host",
      hostAlias: auth.alias,
      members: [auth.alias],
      ts: Date.now()
    };
    rt.myPartyCode = roomKey;
    var db = getDb();
    if (db && auth.uid) {
      db.ref("public_rooms/" + roomKey).set(payload).catch(function () {});
      try { db.ref("public_rooms/" + roomKey).onDisconnect().remove().catch(function () {}); } catch (_) {}
      syncMyPresenceNow();
    }
    sfx.partyFanfare();
    var msg = "ตั้งปาร์ตี้สู้บอส \"" + name + "\" สำเร็จ! สมาชิกในปาร์ตี้รับโบนัส EXP +25% เมื่อตีบอสโลก";
    pushHistory("system", msg);
    speak(msg, "assertive");
    updateOnlineBadge();
    return { ok: true, code: roomKey, name: name, message: msg };
  }

  function joinBossParty(roomKey) {
    var found = rt.parties.find(function (p) { return p._key === roomKey; });
    if (!found) { speak("ไม่พบปาร์ตี้นี้แล้ว", "polite"); return { ok: false }; }
    rt.myPartyCode = roomKey;
    syncMyPresenceNow();
    sfx.partyFanfare();
    var msg = "เข้าร่วมปาร์ตี้ \"" + found.name + "\" ของ " + (found.hostAlias || "หัวหน้าทีม") + " แล้ว (รับโบนัสตีบอส +25% EXP)";
    pushHistory("system", msg);
    speak(msg, "assertive");
    updateOnlineBadge();
    return { ok: true, code: roomKey, message: msg };
  }

  function leaveBossParty() {
    if (!rt.myPartyCode) { speak("คุณยังไม่ได้อยู่ในปาร์ตี้", "polite"); return { ok: false }; }
    var db = getDb();
    var auth = getAuthContext();
    var mine = rt.parties.find(function (p) { return p._key === rt.myPartyCode && p.hostUid === auth.uid; });
    if (db && mine) {
      db.ref("public_rooms/" + rt.myPartyCode).remove().catch(function () {});
    }
    rt.myPartyCode = "";
    syncMyPresenceNow();
    sfx.menuBack();
    speak("ออกจากปาร์ตี้สู้บอสแล้ว", "polite");
    updateOnlineBadge();
    return { ok: true };
  }

  // --- LIVE CROSS-PLAYER MARKET & AUCTION (/online_market) ---
  function listItemOnMarket(itemId, itemName, price) {
    var auth = getAuthContext();
    var p = Math.max(10, Math.min(500000, Math.floor(Number(price || 100))));
    var id = "mkt_" + Date.now() + "_" + Math.floor(Math.random() * 999);
    var payload = {
      sellerAlias: auth.alias,
      sellerUid: auth.uid || "local",
      sellerAcctKey: auth.acctKey,
      itemId: String(itemId || "relic_jade").slice(0, 40),
      itemName: String(itemName || "ของดีประจำยุค").slice(0, 60),
      price: p,
      status: "open",
      ts: Date.now()
    };
    var db = getDb();
    if (db && auth.uid) {
      db.ref("online_market/" + id).set(payload).catch(function () {});
    }
    rt.marketListings.unshift(Object.assign({ _id: id }, payload));
    sfx.coins();
    var msg = "ลงขาย " + payload.itemName + " ในตลาดประมูลสด ราคา " + p + " เหรียญแล้ว";
    pushHistory("system", msg);
    speak(msg, "assertive");
    return { ok: true, id: id, message: msg };
  }

  function buyMarketListing(listingId) {
    var auth = getAuthContext();
    var item = rt.marketListings.find(function (x) { return x._id === listingId; });
    if (!item || item.status !== "open") { speak("สินค้านี้ถูกซื้อไปแล้ว", "polite"); return { ok: false }; }
    if (item.sellerUid === auth.uid) {
      // Cancel own listing
      var dbC = getDb();
      if (dbC && auth.uid) dbC.ref("online_market/" + listingId).remove().catch(function () {});
      rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== listingId; });
      sfx.menuBack();
      speak("ยกเลิกรายการขาย " + item.itemName + " ของคุณแล้ว", "polite");
      return { ok: true, cancelled: true };
    }
    var db = getDb();
    if (db && auth.uid) {
      db.ref("online_market/" + listingId).update({
        status: "sold",
        buyerUid: auth.uid,
        buyerAlias: auth.alias,
        soldAt: Date.now()
      }).catch(function () {});
      if (item.sellerUid) {
        db.ref("player_inbox/" + item.sellerUid).push({
          fromUid: auth.uid,
          fromAlias: auth.alias,
          kind: "market_sale",
          text: "ซื้อ " + item.itemName + " ของคุณในราคา " + item.price + " เหรียญแล้ว!",
          ts: Date.now()
        }).catch(function () {});
      }
    }
    rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== listingId; });
    sfx.coins();
    var msg = "ซื้อ " + item.itemName + " จาก " + item.sellerAlias + " ราคา " + item.price + " เหรียญสำเร็จ!";
    pushHistory("system", msg);
    speak(msg, "assertive");
    return { ok: true, message: msg };
  }

  // --- LIVE TURN-BASED PVP DUEL ARENA (/pvp_duels) ---
  function createOrJoinPvpDuel() {
    var auth = getAuthContext();
    var db = getDb();
    var openDuel = rt.duels.find(function (d) { return d.status === "waiting" && d.hostUid !== auth.uid; });
    if (openDuel) {
      if (db && auth.uid) {
        db.ref("pvp_duels/" + openDuel._id).update({
          status: "active",
          guestUid: auth.uid,
          guestAlias: auth.alias,
          guestHp: 200,
          updatedAt: Math.max(Date.now(), Number(openDuel.updatedAt || 0) + 10)
        }).catch(function () {});
      }
      sfx.bossRoar();
      var jMsg = "เข้าร่วมดวลสด PvP กับ " + (openDuel.hostAlias || "คู่ต่อสู้") + " แล้ว!";
      pushHistory("combat", jMsg);
      speak(jMsg, "assertive");
      return { ok: true, joined: true, duelId: openDuel._id, message: jMsg };
    }
    var duelId = "duel_" + Date.now();
    var payload = {
      id: duelId,
      hostUid: auth.uid || "local",
      hostAlias: auth.alias,
      hostHp: 200,
      turnUid: auth.uid || "local",
      status: "waiting",
      updatedAt: Date.now()
    };
    if (db && auth.uid) {
      db.ref("pvp_duels/" + duelId).set(payload).catch(function () {});
    }
    sfx.partyFanfare();
    var cMsg = "เปิดลานประลอง PvP สดรอผู้ท้าชิงแล้ว (ห้อง " + duelId.slice(-4) + ")";
    pushHistory("combat", cMsg);
    speak(cMsg, "assertive");
    return { ok: true, created: true, duelId: duelId, message: cMsg };
  }

  // --- LIVE ERA GUILD CONTRIBUTION (/guilds/<era>) ---
  function contributeEraGuild(guildId) {
    var valid = ["sukhothai", "ayutthaya", "thonburi", "rattanakosin"];
    var gid = valid.indexOf(guildId) !== -1 ? guildId : "sukhothai";
    var cur = Number(rt.guildScores[gid] || 0);
    var next = Math.min(100000000, cur + 25);
    rt.guildScores[gid] = next;
    var db = getDb();
    var auth = getAuthContext();
    if (db && auth.uid) {
      db.ref("guilds/" + gid).set(next).catch(function () {});
    }
    sfx.coins();
    var gInfo = ERA_GUILDS.find(function (g) { return g.id === gid; });
    var msg = "ร่วมสมทบคะแนน +25 ให้" + (gInfo ? gInfo.name : gid) + " (คะแนนรวม " + next + ")";
    pushHistory("system", msg);
    speak(msg, "assertive");
    return { ok: true, guildId: gid, score: next, message: msg };
  }

  // --- LIVE GIFT SENDING (/gift ชื่อ เหรียญ) ---
  function sendGiftToPlayer(targetName, amount) {
    var tName = String(targetName || "").trim();
    var amt = Math.max(10, Math.min(10000, Math.floor(Number(amount || 50))));
    var auth = getAuthContext();
    var target = rt.players.find(function (p) { return p.alias && p.alias.toLowerCase() === tName.toLowerCase(); });
    if (!target || !target.uid) { speak("ไม่พบผู้เล่นออนไลน์ชื่อ " + tName, "polite"); return { ok: false }; }
    var db = getDb();
    if (db && auth.uid) {
      db.ref("player_inbox/" + target.uid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "gift",
        gold: amt,
        text: "มอบของขวัญ " + amt + " เหรียญให้คุณ!",
        ts: Date.now()
      }).catch(function () {});
    }
    sfx.coins();
    var msg = "ส่งของขวัญ " + amt + " เหรียญให้ " + target.alias + " แล้ว";
    pushHistory("whisper", msg);
    speak(msg, "assertive");
    return { ok: true, message: msg };
  }

  function startRealtime() {
    startSpatialAmbience();
    saveRollingBackup();
    var fest = detectThaiFestivalToday();
    if (fest && !rt.started) {
      pushHistory("system", fest);
    }
    if (rt.started) {
      syncMyPresenceNow();
      return { ok: true, mode: rt.mode };
    }
    var db = getDb();
    if (!db) {
      if (typeof window !== "undefined" && window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.ensureFirebaseReady === "function") {
        window.ThaiHistoryOnline.ensureFirebaseReady().then(function () { startRealtime(); }).catch(function () {});
      }
      return { ok: false, mode: "pending" };
    }
    rt.started = true;
    rt.mode = "ws";
    rt.startedAt = Date.now();
    var auth = getAuthContext();

    // 1. Live Presence + onDisconnect()
    syncMyPresenceNow();
    var presRef = db.ref("presence");
    var presCb = function (snap) {
      var data = snap.val() || {};
      var now = Date.now();
      var st = getWorldSnapshot();
      var active = [];
      var nextCityUids = {};
      Object.keys(data).forEach(function (uid) {
        var p = data[uid];
        if (!p || typeof p.ts !== "number" || (now - p.ts) > 120000) return;
        p.uid = uid;
        active.push(p);
        var pAlias = sanitizeInput(p.alias || "ผู้เล่น", 40);
        if (uid !== auth.uid && friendList.indexOf(pAlias) >= 0 && !knownOnlineNames[pAlias]) {
          knownOnlineNames[pAlias] = true;
          sfx.friendOnline();
          speak("เพื่อนของคุณ " + pAlias + " ออนไลน์แล้ว", "polite");
        }
        if (uid !== auth.uid && p.cityId === st.cityId) {
          nextCityUids[uid] = p.alias || "ผู้เล่น";
          if (!rt.knownCityUids[uid] && (now - rt.startedAt) > 2500) {
            var dx = Number(p.x || 0) - Number(st.posX || 0);
            sfx.playerJoin(Math.max(-0.9, Math.min(0.9, dx / 25)));
            var jMsg = (p.alias || "ผู้เล่น") + " เข้าเมืองนี้แล้ว";
            pushHistory("system", jMsg);
            speak(jMsg, "polite");
          }
        }
      });
      Object.keys(rt.knownCityUids).forEach(function (oldUid) {
        if (!nextCityUids[oldUid] && (now - rt.startedAt) > 2500) {
          sfx.playerLeave(0);
          var lMsg = rt.knownCityUids[oldUid] + " ออกจากเมืองนี้แล้ว";
          pushHistory("system", lMsg);
          speak(lMsg, "polite");
        }
      });
      rt.players = active;
      rt.knownCityUids = nextCityUids;
      updateOnlineBadge();
    };
    presRef.on("value", presCb);
    rt.unsubs.push(function () { presRef.off("value", presCb); });

    // 2. Live Chat
    attachChatListener();

    // 3. Live Admin Broadcast
    var bRef = db.ref("admin_broadcast");
    var bCb = function (snap) {
      var b = snap.val();
      if (!b || !b.message || typeof b.ts !== "number" || b.ts <= rt.lastBroadcastTs) return;
      var first = rt.lastBroadcastTs === 0;
      rt.lastBroadcastTs = b.ts;
      if (!first && (Date.now() - b.ts) < 300000) {
        sfx.bossRoar();
        var bm = "ประกาศจากผู้ดูแล: " + b.message;
        pushHistory("system", bm);
        speak(bm, "assertive");
      }
    };
    bRef.on("value", bCb);
    rt.unsubs.push(function () { bRef.off("value", bCb); });

    // 4. Live Shared World Boss
    var wbRef = db.ref("world_boss");
    var wbCb = function (snap) { var wb = snap.val(); if (wb && wb.name) rt.worldBoss = wb; };
    wbRef.on("value", wbCb);
    rt.unsubs.push(function () { wbRef.off("value", wbCb); });

    // 5. Live Private Whispers / Gifts / Sales Inbox
    if (auth.uid) {
      var inboxRef = db.ref("player_inbox/" + auth.uid).limitToLast(1);
      var inboxStart = Date.now();
      var inboxCb = function (snap) {
        var msg = snap.val();
        if (!msg || typeof msg.ts !== "number" || msg.ts < inboxStart - 3000) return;
        var from = sanitizeInput(msg.fromAlias || msg.from || "เพื่อน", 40);
        if (msg.kind !== "market_sale" && isPlayerMuted(from)) return;
        var txt = sanitizeInput(msg.text || msg.title || "ส่งของขวัญให้คุณ", 200);
        var line = (msg.kind === "market_sale" ? "ขายของสำเร็จ! " : "กระซิบจาก ") + from + ": " + txt;
        if (msg.kind === "market_sale" || msg.kind === "gift") sfx.coins();
        else sfx.whisperPing();
        pushHistory("whisper", line);
        speak(line, "assertive");
      };
      inboxRef.on("child_added", inboxCb);
      rt.unsubs.push(function () { inboxRef.off("child_added", inboxCb); });
    }

    // 6. Live Online Market
    var mktRef = db.ref("online_market").limitToLast(30);
    var mktCb = function (snap) {
      var data = snap.val() || {};
      var arr = [];
      Object.keys(data).forEach(function (id) {
        var item = data[id];
        if (item && item.status === "open") { item._id = id; arr.push(item); }
      });
      rt.marketListings = arr;
    };
    mktRef.on("value", mktCb);
    rt.unsubs.push(function () { mktRef.off("value", mktCb); });

    // 7. Live Co-op Boss Parties (/public_rooms)
    var prRef = db.ref("public_rooms").limitToLast(20);
    var prCb = function (snap) {
      var data = snap.val() || {};
      var arr = [];
      Object.keys(data).forEach(function (k) {
        var rm = data[k];
        if (rm && rm.name && rm.code) { rm._key = k; arr.push(rm); }
      });
      rt.parties = arr;
    };
    prRef.on("value", prCb);
    rt.unsubs.push(function () { prRef.off("value", prCb); });

    // 8. Live PvP Duels (/pvp_duels)
    var pvpRef = db.ref("pvp_duels").limitToLast(15);
    var pvpCb = function (snap) {
      var data = snap.val() || {};
      var arr = [];
      Object.keys(data).forEach(function (k) {
        var dl = data[k];
        if (dl && dl.status) { dl._id = k; arr.push(dl); }
      });
      rt.duels = arr;
    };
    pvpRef.on("value", pvpCb);
    rt.unsubs.push(function () { pvpRef.off("value", pvpCb); });

    // 9. Live Era Guild Scores (/guilds)
    var gRef = db.ref("guilds");
    var gCb = function (snap) { rt.guildScores = snap.val() || {}; };
    gRef.on("value", gCb);
    rt.unsubs.push(function () { gRef.off("value", gCb); });

    return { ok: true, mode: "ws" };
  }

  function stopRealtime() {
    stopSpatialAmbience();
    detachChatListener();
    rt.unsubs.forEach(function (fn) { try { fn(); } catch (_) {} });
    rt.unsubs = [];
    var db = getDb();
    var auth = getAuthContext();
    if (db && auth.uid) {
      try { db.ref("presence/" + auth.uid).remove().catch(function () {}); } catch (_) {}
    }
    rt.started = false;
    rt.mode = "idle";
  }

  function sendPartyChat(text) {
    var msg = sanitizeInput(text, 180);
    if (!msg) return { ok: false, message: "ข้อความปาร์ตี้ว่าง" };
    if (!rt.myPartyCode) {
      sfx.errorBuzz();
      speak("คุณยังไม่ได้อยู่ในปาร์ตี้สู้บอส", "polite");
      return { ok: false, message: "ไม่ได้อยู่ในปาร์ตี้" };
    }
    var rl = checkRateLimit("party_chat", 1000);
    if (!rl.ok) { sfx.errorBuzz(); return { ok: false, message: "พิมพ์เร็วเกินไป รอสักครู่" }; }
    var auth = getAuthContext();
    var db = getDb();
    if (db) {
      try {
        db.ref("public_rooms/" + rt.myPartyCode + "/chat").push({
          uid: auth.uid, alias: sanitizeInput(auth.alias, 40), text: msg, ts: Date.now()
        });
      } catch (_) {}
    }
    pushHistory("chat", "[ปาร์ตี้] " + auth.alias + ": " + msg);
    sfx.menuTick(0.25);
    speak("[ปาร์ตี้] " + auth.alias + ": " + msg, "polite");
    return { ok: true };
  }

  function strikeWorldBossSkill(skillType) {
    var now = Date.now();
    if (skillType === "crit") {
      if (now < skillCooldowns.crit) {
        var leftC = Math.ceil((skillCooldowns.crit - now) / 1000);
        sfx.errorBuzz();
        speak("ท่าไม้ตายคริติคอลติดคูลดาวน์อีก " + leftC + " วินาที", "polite");
        return { ok: false, cooldownSec: leftC };
      }
      skillCooldowns.crit = now + 12000;
      var dmg = Math.min(250, 165 + Math.floor(Math.random() * 86));
      sfx.critStrike();
      var res = strikeWorldBoss(dmg);
      return Object.assign({ skill: "crit", damage: dmg }, res || { ok: true });
    }
    if (skillType === "rally") {
      if (now < skillCooldowns.rally) {
        var leftR = Math.ceil((skillCooldowns.rally - now) / 1000);
        sfx.errorBuzz();
        speak("ท่าตั้งโล่ปลุกใจติดคูลดาวน์อีก " + leftR + " วินาที", "polite");
        return { ok: false, cooldownSec: leftR };
      }
      skillCooldowns.rally = now + 15000;
      if (typeof window !== "undefined" && window.gameState && typeof window.gameState.hp === "number") {
        var mhp = typeof window.gameState.maxHp === "number" ? window.gameState.maxHp : 100;
        window.gameState.hp = Math.min(mhp, window.gameState.hp + 35);
      }
      sfx.menuSelect();
      var rMsg = "ตั้งโล่และปลุกใจปาร์ตี้ ฟื้นพลังชีวิต 35 หน่วย และเสริมขวัญทีมสู้บอส";
      pushHistory("combat", rMsg);
      speak(rMsg, "assertive");
      return { ok: true, skill: "rally", heal: 35, message: rMsg };
    }
    return strikeWorldBoss();
  }

  function sendChat(text) {
    var clean = sanitizeInput(text, 240);
    if (!clean) return { ok: false, message: "พิมพ์ข้อความก่อนส่ง" };
    var rl = checkRateLimit("chat", 1200);
    if (!rl.ok) { sfx.errorBuzz(); speak("ส่งแชตถี่เกินไป รอสักครู่", "polite"); return { ok: false, message: "ส่งแชตถี่เกินไป" }; }
    var auth = getAuthContext();
    var line = "[" + getChannelLabel() + "] " + auth.alias + ": " + clean;
    pushHistory("chat", line);
    speak(line, "polite");
    var db = getDb();
    if (db && auth.uid) {
      db.ref(getChannelPath()).push({
        alias: auth.alias,
        text: clean,
        ts: Date.now(),
        uid: auth.uid
      }).catch(function () {});
    }
    return { ok: true, message: line };
  }

  function sendWhisper(targetName, text) {
    targetName = sanitizeInput(targetName, 40);
    text = sanitizeInput(text, 180);
    var rlW = checkRateLimit("whisper", 1000);
    if (!rlW.ok) { sfx.errorBuzz(); speak("ส่งกระซิบถี่เกินไป รอสักครู่", "polite"); return { ok: false, message: "ส่งกระซิบถี่เกินไป" }; }
    var tName = String(targetName || "").trim();
    var clean = String(text || "").trim().slice(0, 200);
    if (!tName || !clean) { speak("วิธีใช้: /w ชื่อผู้เล่น ข้อความ", "polite"); return { ok: false }; }
    var auth = getAuthContext();
    var target = rt.players.find(function (p) { return p.alias && p.alias.toLowerCase() === tName.toLowerCase(); });
    if (!target || !target.uid) { speak("ไม่พบผู้เล่นออนไลน์ชื่อ " + tName, "polite"); return { ok: false }; }
    var db = getDb();
    if (db && auth.uid) {
      db.ref("player_inbox/" + target.uid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "whisper",
        text: clean,
        ts: Date.now()
      }).catch(function () {});
    }
    var out = "กระซิบถึง " + target.alias + ": " + clean;
    sfx.whisperPing();
    pushHistory("whisper", out);
    speak(out, "polite");
    return { ok: true, message: out };
  }

  function strikeWorldBoss(customDmg) {
    var rlB = checkRateLimit("boss_strike", 1500);
    if (!rlB.ok && !customDmg) { sfx.errorBuzz(); speak("รอจังหวะโจมตีสักครู่", "polite"); return { ok: false }; }
    try {
      if (typeof window !== "undefined" && window.gameState && typeof window.gameState.hp === "number" && typeof window.gameState.maxHp === "number" && window.gameState.hp > 0 && window.gameState.hp < window.gameState.maxHp * 0.25) {
        sfx.heartbeat();
      }
    } catch (_) {}
    var auth = getAuthContext();
    var db = getDb();
    var cur = rt.worldBoss || {
      bossIndex: 0,
      name: BOSS_ROSTER[0].name,
      hp: BOSS_ROSTER[0].maxHp,
      maxHp: BOSS_ROSTER[0].maxHp,
      updatedAt: Date.now() - 1000,
      lastAttackerUid: auth.uid || "guest"
    };
    var inParty = Boolean(rt.myPartyCode);
    var dmg = 90 + Math.floor(Math.random() * 140); // Strictly <= 250 per firebase_rules_v15_8.json!
    var nextHp = Math.max(0, Number(cur.hp || 0) - dmg);
    var defeated = nextHp <= 0;
    var nextPayload;
    if (defeated) {
      var nextIdx = (Number(cur.bossIndex || 0) + 1) % BOSS_ROSTER.length;
      var nb = BOSS_ROSTER[nextIdx];
      nextPayload = {
        bossIndex: nb.index,
        name: nb.name,
        hp: nb.maxHp,
        maxHp: nb.maxHp,
        updatedAt: Math.max(Date.now(), Number(cur.updatedAt || 0) + 10),
        lastAttackerUid: auth.uid || "guest"
      };
    } else {
      nextPayload = {
        bossIndex: Number(cur.bossIndex || 0),
        name: cur.name,
        hp: nextHp,
        maxHp: Number(cur.maxHp || 3500),
        updatedAt: Math.max(Date.now(), Number(cur.updatedAt || 0) + 10),
        lastAttackerUid: auth.uid || "guest"
      };
    }
    rt.worldBoss = nextPayload;
    if (inParty) sfx.partyFanfare();
    else sfx.bossHit();
    if (db && auth.uid) {
      db.ref("world_boss").set(nextPayload).catch(function () {});
    }
    var baseExp = defeated ? 350 : 65;
    var finalExp = inParty ? Math.round(baseExp * 1.25) : baseExp;
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.addExp === "function") {
        window.ThaiHistoryRPG.addExp(finalExp);
      }
    } catch (_) {}
    var partyTag = inParty ? " (โบนัสปาร์ตี้ +25%)" : "";
    var msg = defeated
      ? ("พิชิต " + cur.name + " สำเร็จ!" + partyTag + " รับ " + finalExp + " EXP บอสใหม่ " + nextPayload.name + " ปรากฏตัวแล้ว")
      : ("โจมตี " + cur.name + " " + dmg + " หน่วย" + partyTag + " (เหลือเลือด " + nextHp + "/" + cur.maxHp + ") รับ " + finalExp + " EXP");
    pushHistory("combat", msg);
    speak(msg, "assertive");
    return { ok: true, dmg: dmg, defeated: defeated, partyBonus: inParty, exp: finalExp, message: msg };
  }

  // =========================================================================
  // 4. UNIFIED ARROW-KEY AUDIO-MENU SYSTEM (F2) - ALL SYSTEMS IN ONE PLACE!
  // =========================================================================
  var menuEl = null;
  var menuStack = [];
  var menuIndex = 0;
  var menuOpen = false;

  function buildRootMenu() {
    var bossLabel = rt.worldBoss ? ("บอสโลก: " + rt.worldBoss.name + " (" + rt.worldBoss.hp + "/" + rt.worldBoss.maxHp + ")") : "บอสโลกร่วมเซิร์ฟเวอร์ (โจมตีสด)";
    var partyLabel = rt.myPartyCode ? ("ปาร์ตี้สู้บอส (อยู่ในทีมแล้ว | เปิดดู " + rt.parties.length + " ทีม)") : ("ปาร์ตี้สู้บอสด้วยกัน (" + rt.parties.length + " ทีมเปิดรับ)");
    return {
      title: "เมนูเกมออนไลน์ (v" + VERSION + ")",
      items: [
        { label: "คนออนไลน์และส่องโปรไฟล์ (" + Math.max(1, rt.players.length) + " คน)", run: function () { openOnlinePlayersSubmenu(); } },
        { label: partyLabel, run: function () { openPartySubmenu(); } },
        { label: bossLabel, run: function () { openWorldBossSubmenu(); } },
        { label: "ตลาดประมูลสดข้ามผู้เล่น (" + rt.marketListings.length + " รายการ)", run: function () { openMarketSubmenu(); } },
        { label: "ลานประลอง PvP สด (" + rt.duels.length + " ห้อง)", run: function () { openPvpSubmenu(); } },
        { label: "สำนักประวัติศาสตร์ 4 ยุค (ร่วมสมทบคะแนน)", run: function () { openEraGuildSubmenu(); } },
        { label: "บ้านเมือง เศรษฐกิจ และชีวิตประจำวัน (ข่าว/ใบสั่งซื้อ/ผู้ช่วย/คลังหลวง/ทำบุญ/ประชัน/ตำนาน)", run: function () { openRoyalEconomySubmenu(); } },
        { label: "บ้าน ที่ดิน ไร่นา ปลูกผัก ใส่ปุ๋ย ความหิว และขายของทุกชนิด (Shift+F)", run: function () { closeAudioMenu(); if (window.ThaiHistoryHomestead) window.ThaiHistoryHomestead.openPanel(); } },
        { label: "โลกเกมออนไลน์ RPG แฟนตาซีประวัติศาสตร์ไทย (เดินเมือง ครู NPC แต่งงาน ทายาท - Alt+O)", run: function () { closeAudioMenu(); if (window.ThaiHistoryOnlineRPG) window.ThaiHistoryOnlineRPG.openPanel(); } },
        { label: "ตกปลาลุ่มน้ำประวัติศาสตร์ไทยและสมุดสะสมปลา (Shift+L)", run: function () { closeAudioMenu(); if (window.ThaiHistoryFishing) window.ThaiHistoryFishing.openPanel(); } },
        { label: "ทำเนียบทีมงาน 5 แรงค์ (ตรวจสอบผู้ดูแลอย่างโปร่งใส /stafflist)", run: function () { closeAudioMenu(); if (window.ThaiHistoryStaffRanks) window.ThaiHistoryStaffRanks.openPublicDirectoryModal(); } },
        { label: "สลับช่องแชต (ตอนนี้: " + getChannelLabel() + ")", run: function () {
            var order = ["world", "era", "help"];
            rt.activeChannel = order[(order.indexOf(rt.activeChannel) + 1) % order.length];
            attachChatListener();
            sfx.menuSelect();
            speak("เปลี่ยนเป็นช่องแชต " + getChannelLabel(), "polite");
            menuStack[menuStack.length - 1] = buildRootMenu();
            renderAudioMenu();
        } },
        { label: "เสียงสภาพแวดล้อมเฉพาะจุด: " + (ambienceState.enabled ? "เปิด" : "ปิด"), run: function () {
            toggleSpatialAmbience();
            menuStack[menuStack.length - 1] = buildRootMenu();
            renderAudioMenu();
        } },
        { label: "ด่านต่อสู้และสกิล (K) / ปราชญ์ 5 สาระ (Q) / แผนที่จริง (L)", run: function () { openQuickModesSubmenu(); } },
        { label: "สำรองเซฟฉุกเฉินตอนนี้ และออกจากโลกออนไลน์", run: function () { openSystemSubmenu(); } }
      ]
    };
  }

  function openOnlinePlayersSubmenu() {
    var items = rt.players.length > 0 ? rt.players.map(function (p) {
      return {
        label: (p.alias || "ผู้เล่น") + " Lv." + (p.level || 1) + " (" + (p.cityId || "เมืองหลัก") + " " + (p.x || 0) + "," + (p.y || 0) + ")" + (p.party ? " [มีปาร์ตี้]" : ""),
        run: function () {
          sfx.menuSelect();
          pushSubmenu("โปรไฟล์ของ " + (p.alias || "ผู้เล่น"), [
            { label: "ส่งของขวัญ 50 เหรียญให้ " + (p.alias || "ผู้เล่น"), run: function () { sendGiftToPlayer(p.alias, 50); } },
            { label: "วิธีกระซิบส่วนตัว (พิมพ์ /w " + (p.alias || "") + " ข้อความ)", run: function () { speak("กดปุ่มทับแล้วพิมพ์ /w " + (p.alias || "") + " ตามด้วยข้อความ", "polite"); } }
          ]);
        }
      };
    }) : [{ label: "ตอนนี้มีคุณออนไลน์อยู่คนเดียว", run: function () { sfx.menuBack(); } }];
    pushSubmenu("ผู้เล่นออนไลน์ตอนนี้", items);
  }

  function openPartySubmenu() {
    var items = [
      { label: "สร้างปาร์ตี้สู้บอสใหม่ (รับโบนัส EXP +25%)", run: function () { createBossParty(); stepBackMenu(); } }
    ];
    if (rt.myPartyCode) {
      items.push({ label: "ออกจากปาร์ตี้ปัจจุบัน", run: function () { leaveBossParty(); stepBackMenu(); } });
    }
    rt.parties.forEach(function (rm) {
      items.push({
        label: "เข้าร่วมทีม: " + rm.name + " (หัวหน้า: " + (rm.hostAlias || "ผู้เล่น") + ")",
        run: function () { joinBossParty(rm._key); stepBackMenu(); }
      });
    });
    pushSubmenu("ปาร์ตี้สู้บอสด้วยกัน", items);
  }

  function openWorldBossSubmenu() {
    var wb = rt.worldBoss || { name: BOSS_ROSTER[0].name, hp: BOSS_ROSTER[0].maxHp, maxHp: BOSS_ROSTER[0].maxHp };
    pushSubmenu("บอสโลกร่วมเซิร์ฟเวอร์", [
      { label: "ท่าไม้ตายคริติคอล (ดาเมจแรง คูลดาวน์ 12 วิ)", run: function () { strikeWorldBossSkill("crit"); } },
      { label: "ตั้งโล่และปลุกใจปาร์ตี้ (ฟื้น HP +35 คูลดาวน์ 15 วิ)", run: function () { strikeWorldBossSkill("rally"); } },
      { label: "โจมตี " + wb.name + " ทันที (เหลือเลือด " + wb.hp + "/" + wb.maxHp + ")", run: function () {
          strikeWorldBoss();
          var cur = rt.worldBoss || wb;
          menuStack[menuStack.length - 1].items[0].label = "โจมตี " + cur.name + " ทันที (เหลือเลือด " + cur.hp + "/" + cur.maxHp + ")";
          renderAudioMenu();
      } },
      { label: "ฟังสถานะบอสโลกและโบนัสปาร์ตี้", run: function () {
          var cur = rt.worldBoss || wb;
          speak(cur.name + " เหลือเลือด " + cur.hp + "/" + cur.maxHp + (rt.myPartyCode ? " คุณอยู่ในปาร์ตี้รับโบนัส +25% EXP" : ""), "polite");
      } }
    ]);
  }

  function openMarketSubmenu() {
    var auth = getAuthContext();
    var items = [
      { label: "ลงขาย เครื่องสังคโลกโบราณ (ราคา 120 เหรียญ)", run: function () { listItemOnMarket("celadon_vase", "เครื่องสังคโลกโบราณ", 120); stepBackMenu(); } },
      { label: "ลงขาย เหล็กน้ำพี้บริสุทธิ์ (ราคา 250 เหรียญ)", run: function () { listItemOnMarket("ore_namphi", "เหล็กน้ำพี้บริสุทธิ์", 250); stepBackMenu(); } }
    ];
    rt.marketListings.slice(0, 15).forEach(function (it) {
      var mine = it.sellerUid === auth.uid;
      items.push({
        label: (mine ? "[ยกเลิกขาย] " : "[ซื้อทันที] ") + it.itemName + " ราคา " + it.price + " เหรียญ โดย " + it.sellerAlias,
        run: function () { buyMarketListing(it._id); stepBackMenu(); }
      });
    });
    pushSubmenu("ตลาดประมูลสดข้ามผู้เล่น", items);
  }

  function openPvpSubmenu() {
    pushSubmenu("ลานประลอง PvP สด", [
      { label: "จับคู่หรือเปิดห้องดวลสด PvP ทันที (" + rt.duels.length + " ห้องออนไลน์)", run: function () { createOrJoinPvpDuel(); } }
    ]);
  }

  function openEraGuildSubmenu() {
    var items = ERA_GUILDS.map(function (g) {
      var sc = Number(rt.guildScores[g.id] || 0);
      return {
        label: g.name + " (คะแนนรวม " + sc + ") - กดเพื่อสมทบ +25",
        run: function () { contributeEraGuild(g.id); stepBackMenu(); }
      };
    });
    pushSubmenu("สำนักประวัติศาสตร์ 4 ยุค", items);
  }

  function openQuickModesSubmenu() {
    pushSubmenu("โหมดหลักทั้งหมด", [
      { label: "ด่านต่อสู้และสกิล (K)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryRPG) window.ThaiHistoryRPG.openRpgModal("combat"); } },
      { label: "ปราชญ์ 5 สาระ นักสืบ และมินิเกม (Q)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryNpcWisdom) window.ThaiHistoryNpcWisdom.openPanel("temple_monk"); } },
      { label: "ตัวละคร ขุดแร่ และตีบวก +15 (P)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryRPG) window.ThaiHistoryRPG.openRpgModal("status"); } },
      { label: "แผนที่จริงประเทศไทย 16 แห่ง (L)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryGeoExplorer) window.ThaiHistoryGeoExplorer.openGeoPanel("map"); } },
      { label: "เอาชีวิตรอดและเครื่องแต่งกาย (E)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingSurvival) window.ThaiHistoryLivingSurvival.openModal(); } }
    ]);
  }

  function openRoyalEconomySubmenu() {
    var econ = typeof window !== "undefined" ? window.ThaiHistoryRoyalEconomy : null;
    if (!econ) { speak("ระบบบ้านเมืองและเศรษฐกิจยังไม่พร้อมใช้งาน", "polite"); return; }
    var st = econ.getState();
    var dp = econ.getDaypart();
    var decree = econ.getTodayDecree();
    var rank = econ.getLegendRank();
    var openOrders = st.activeOrders.filter(function (o) { return !o.done; });
    pushSubmenu("บ้านเมืองและเศรษฐกิจ (วันที่ " + st.day + " " + dp.label + " | " + rank.title + ")", [
      { label: "ฟังสรุปบ้านเมือง ข่าวสาร และกติกาประจำวัน (" + decree.title + ")", run: function () {
          speak(econ.getOverviewSummary() + " | ข่าววันนี้: " + econ.getTodayNews() + " | กติกาพิเศษ: " + decree.effect, "assertive");
      } },
      { label: "เลื่อนช่วงเวลาถัดไป (รับรายได้ผู้ช่วยและดำเนินวันใหม่)", run: function () {
          econ.advanceDaypart();
          menuStack.pop();
          openRoyalEconomySubmenu();
      } },
      { label: "ใบสั่งซื้อท้องพระคลัง (" + openOrders.length + " ใบที่รอส่งมอบ)", run: function () {
          var items = st.activeOrders.map(function (o) {
            return {
              label: (o.done ? "[ส่งแล้ว] " : "[ส่งมอบ] ") + o.title + " (ลงทุน " + o.costCoins + " ได้ " + o.rewardCoins + " เหรียญ)",
              run: function () { econ.fulfillOrder(o.uid); menuStack.pop(); openRoyalEconomySubmenu(); }
            };
          });
          pushSubmenu("ใบสั่งซื้อท้องพระคลังและขุนนาง", items);
      } },
      { label: "จ้างและจัดการผู้ช่วยประจำยุค (" + st.hiredAssistants.length + "/4 คน)", run: function () {
          var items = econ.ASSISTANTS_CATALOG.map(function (a) {
            var hired = st.hiredAssistants.indexOf(a.id) >= 0;
            return {
              label: (hired ? "[จ้างอยู่ - กดเพื่อเลิกจ้าง] " : "[จ้าง " + a.hireCost + " เหรียญ] ") + a.name + " (" + a.role + " | รายได้ช่วงละ " + a.incomePerPart + ")",
              run: function () {
                if (hired) econ.dismissAssistant(a.id); else econ.hireAssistant(a.id);
                menuStack.pop();
                openRoyalEconomySubmenu();
              }
            };
          });
          pushSubmenu("ผู้ช่วยและลูกจ้างประจำยุค", items);
      } },
      { label: "คลังหลวงฝากออมและกู้ทุนการค้า (ฝาก " + st.bankDeposit + " | หนี้ " + st.bankLoan + ")", run: function () {
          pushSubmenu("คลังหลวงฝากออมและกู้ยืม", [
            { label: "ฝากเหรียญทอง 100 เหรียญ (ดอกเบี้ย 5% ต่อวัน)", run: function () { econ.bankDeposit(100); menuStack.pop(); openRoyalEconomySubmenu(); } },
            { label: "ถอนเงินฝาก 100 เหรียญ", run: function () { econ.bankWithdraw(100); menuStack.pop(); openRoyalEconomySubmenu(); } },
            { label: "กู้ทุนการค้า 200 เหรียญ (คืน 220 เหรียญ)", run: function () { econ.takeTradeLoan(200); menuStack.pop(); openRoyalEconomySubmenu(); } },
            { label: "ชำระหนี้คลังหลวงทั้งหมดหรือเท่าที่มี", run: function () { econ.repayTradeLoan(st.bankLoan); menuStack.pop(); openRoyalEconomySubmenu(); } }
          ]);
      } },
      { label: "ทำบุญสร้างสาธารณประโยชน์ (บารมี " + st.merit + ")", run: function () {
          var items = econ.CHARITY_PROJECTS.map(function (p) {
            return {
              label: p.name + " (บริจาค " + p.cost + " เหรียญ ได้บารมี +" + p.meritGain + ")",
              run: function () { econ.donateCharity(p.id); menuStack.pop(); openRoyalEconomySubmenu(); }
            };
          });
          pushSubmenu("ทำบุญและสาธารณประโยชน์", items);
      } },
      { label: "เข้าร่วมงานประชันฝีมือประจำยุค (ถ้วยเกียรติยศ " + st.trophies + " ใบ)", run: function () {
          econ.enterContest();
          menuStack.pop();
          openRoyalEconomySubmenu();
      } },
      { label: "ผู้ดูแลเสบียงอัตโนมัติ: " + (st.autoResupply ? "เปิดอยู่" : "ปิดอยู่"), run: function () {
          econ.toggleAutoResupply();
          menuStack.pop();
          openRoyalEconomySubmenu();
      } },
      { label: "ทำเนียบความสำเร็จและตำนาน (" + st.unlockedAchievements.length + "/" + econ.ACHIEVEMENTS.length + " ขั้น)", run: function () {
          var items = econ.ACHIEVEMENTS.map(function (a) {
            var ok = st.unlockedAchievements.indexOf(a.id) >= 0;
            return {
              label: (ok ? "[ปลดล็อกแล้ว] " : "[ยังไม่ปลดล็อก] ") + a.title + " - " + a.desc,
              run: function () { speak((ok ? "ปลดล็อกแล้ว: " : "ยังไม่ปลดล็อก: ") + a.title + " " + a.desc, "polite"); }
            };
          });
          pushSubmenu("ทำเนียบความสำเร็จ 12 ขั้น (ยศ: " + rank.title + ")", items);
      } }
    ]);
  }

  function openRoyalEconomyMenu() {
    openAudioMenu();
    openRoyalEconomySubmenu();
  }

  function openSystemSubmenu() {
    var fest = detectThaiFestivalToday() || "ไม่มีเทศกาลพิเศษวันนี้";
    var modeLabel = speechMode === "tts" ? "เสียงพูดเบราว์เซอร์ (Browser TTS)" : "โปรแกรมอ่านหน้าจอ (Screen Reader ARIA)";
    var volPct = Math.round(masterVolume * 100);
    pushSubmenu("ตั้งค่าเสียง การเข้าถึง และสำรองเซฟ", [
      { label: "โหมดเสียงพูด: " + modeLabel + " (กด Enter เพื่อสลับ)", run: function () { toggleSpeechMode(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "อ่านข้อความล่าสุดซ้ำ (Shift+R)", run: function () { repeatLastSpoken(); } },
      { label: "ลดระดับเสียงเกมลง 10% (ตอนนี้ " + volPct + "%)", run: function () { adjustMasterVolume(-0.1); menuStack.pop(); openSystemSubmenu(); } },
      { label: "เพิ่มระดับเสียงเกมขึ้น 10% (ตอนนี้ " + volPct + "%)", run: function () { adjustMasterVolume(0.1); menuStack.pop(); openSystemSubmenu(); } },
      { label: "โหมดเซียน 10 ปี (พูดสั้นกระชับ): " + (veteranBriefMode ? "เปิด" : "ปิด") + " (Shift+T)", run: function () { toggleVeteranBriefMode(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "รายชื่อเพื่อน (" + friendList.length + " คน) และผู้ถูกปิดเสียง (" + mutedPlayers.length + " คน)", run: function () {
          var fl = friendList.length ? friendList.join(", ") : "ยังไม่มีเพื่อน";
          var ml = mutedPlayers.length ? mutedPlayers.join(", ") : "ไม่มี";
          speak("เพื่อน: " + fl + " | ปิดเสียง: " + ml + " (ใช้คำสั่ง /friend ชื่อ หรือ /mute ชื่อ ในช่องแชต)", "polite");
      } },
      { label: "บันทึกสำรองเซฟฉุกเฉิน 3 ช่องทันที (พร้อม Checksum)", run: function () { saveRollingBackup(); sfx.menuSelect(); speak("สำรองเซฟลงเครื่องพร้อมตรวจความสมบูรณ์แล้ว", "polite"); } },
      { label: "กู้คืนเซฟจากช่องสำรองล่าสุด (ช่อง 1)", run: function () { restoreRollingBackup(0); } },
      { label: "เทศกาลประจำวัน: " + fest, run: function () { speak(fest, "polite"); } },
      { label: "ตรวจสอบความเข้ากันได้อุปกรณ์และเบราว์เซอร์", run: function () {
          var diag = (typeof window !== "undefined" && window.ThaiHistoryPlatform) ? window.ThaiHistoryPlatform.getDiagnosticSummary() : "เบราว์เซอร์มาตรฐาน";
          speak(diag, "assertive");
      } },
      { label: "ตรวจสอบบันทึกข้อผิดพลาดระบบ", run: function () {
          var errs = (typeof window !== "undefined" && window.ThaiHistoryErrLog && typeof window.ThaiHistoryErrLog.getRecent === "function") ? window.ThaiHistoryErrLog.getRecent() : [];
          speak(errs.length ? ("พบข้อผิดพลาดล่าสุด " + errs.length + " รายการ: " + errs[errs.length - 1].msg) : "ระบบทำงานปกติ ไม่พบข้อผิดพลาด", "polite");
      } },
      { label: "ออกจากโลกออนไลน์กลับหน้าแรก", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") window.ThaiHistoryLivingWorld.closeWorld(); } }
    ]);
  }

  function pushSubmenu(title, items) {
    menuStack.push({ title: title, items: items });
    menuIndex = 0;
    sfx.menuSelect();
    renderAudioMenu(true);
  }

  function ensureMenuEl() {
    if (typeof document === "undefined") return null;
    if (menuEl && document.body.contains(menuEl)) return menuEl;
    menuEl = document.createElement("div");
    menuEl.id = "th-audio-mmo-menu";
    menuEl.setAttribute("role", "dialog");
    menuEl.setAttribute("aria-modal", "true");
    menuEl.setAttribute("aria-label", "เมนูเกมเสียง");
    menuEl.setAttribute("tabindex", "-1");
    menuEl.style.cssText = "position:fixed;inset:0;z-index:100120;background:rgba(2,6,23,0.95);color:#f8fafc;padding:20px;overflow-y:auto;display:none;";
    menuEl.addEventListener("keydown", handleMenuKeydown);
    document.body.appendChild(menuEl);
    return menuEl;
  }

  function announceCurrentMenuItem(includeTitle) {
    var cur = menuStack[menuStack.length - 1];
    if (!cur || !cur.items.length) return;
    var item = cur.items[menuIndex];
    var prefix = includeTitle ? (cur.title + ": ") : "";
    var lbl = veteranBriefMode ? String(item.label || "").replace(/\s*\([^)]{18,}\)/g, "") : item.label;
    speak(prefix + lbl + (veteranBriefMode ? "" : (" (" + (menuIndex + 1) + "/" + cur.items.length + ")")), "assertive");
  }

  function renderAudioMenu(announceTitle) {
    var el = ensureMenuEl();
    if (!el || !menuStack.length) return;
    var cur = menuStack[menuStack.length - 1];
    var rows = cur.items.map(function (it, idx) {
      var act = idx === menuIndex;
      return '<button type="button" data-am-idx="' + idx + '" style="display:block;width:100%;text-align:left;min-height:48px;margin-bottom:6px;padding:10px 14px;border-radius:10px;border:2px solid ' + (act ? "#f59e0b" : "#334155") + ';background:' + (act ? "#451a03" : "#0f172a") + ';color:#f8fafc;font-size:1rem;font-weight:' + (act ? "700" : "500") + ';cursor:pointer;">' + (idx + 1) + ". " + escHtml(it.label) + "</button>";
    }).join("");
    el.innerHTML =
      '<div style="max-width:640px;margin:0 auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
      '<h2 style="margin:0;color:#fbbf24;font-size:1.25rem;">' + escHtml(cur.title) + "</h2>" +
      '<button type="button" id="th-am-back" style="min-height:42px;padding:6px 14px;border-radius:8px;background:#7f1d1d;color:#fff;border:none;font-weight:700;cursor:pointer;">ย้อนกลับ (Esc)</button>' +
      "</div>" +
      '<div role="menu">' + rows + "</div>" +
      "</div>";
    el.querySelectorAll("[data-am-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        menuIndex = Number(btn.getAttribute("data-am-idx"));
        var chosen = cur.items[menuIndex];
        if (chosen && typeof chosen.run === "function") chosen.run();
      });
    });
    var backBtn = el.querySelector("#th-am-back");
    if (backBtn) backBtn.addEventListener("click", stepBackMenu);
    var activeBtn = el.querySelector('[data-am-idx="' + menuIndex + '"]');
    if (activeBtn) { try { activeBtn.focus(); } catch (_) {} }
    if (announceTitle) announceCurrentMenuItem(true);
  }

  function openAudioMenu() {
    menuStack = [buildRootMenu()];
    menuIndex = 0;
    menuOpen = true;
    var el = ensureMenuEl();
    if (!el) return;
    el.style.display = "block";
    sfx.menuSelect();
    renderAudioMenu(true);
  }

  function stepBackMenu() {
    if (menuStack.length > 1) {
      menuStack.pop();
      menuIndex = 0;
      sfx.menuBack();
      renderAudioMenu(true);
    } else {
      closeAudioMenu(false);
    }
  }

  function closeAudioMenu(silent) {
    menuOpen = false;
    menuStack = [];
    if (menuEl) menuEl.style.display = "none";
    if (!silent) sfx.menuBack();
    if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
    try {
      var stg = typeof document !== "undefined" ? document.getElementById("lw-walk-stage") : null;
      if (stg) stg.focus();
    } catch (_) {}
  }

  function handleMenuKeydown(ev) {
    if (!menuOpen || !menuStack.length) return;
    var cur = menuStack[menuStack.length - 1];
    if (ev.key === "Escape" || ev.key === "ArrowLeft") {
      ev.preventDefault();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      ev.stopPropagation();
      if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
      stepBackMenu();
      return;
    }
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      ev.stopPropagation();
      var wrappedD = (menuIndex + 1 >= cur.items.length);
      menuIndex = (menuIndex + 1) % cur.items.length;
      if (wrappedD) sfx.menuEdge(); else sfx.menuTick(0.15);
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    if (ev.key === "ArrowUp") {
      ev.preventDefault();
      ev.stopPropagation();
      var wrappedU = (menuIndex - 1 < 0);
      menuIndex = (menuIndex - 1 + cur.items.length) % cur.items.length;
      if (wrappedU) sfx.menuEdge(); else sfx.menuTick(-0.15);
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    var nk = (typeof window !== "undefined" && window.ThaiHistoryPlatform) ? window.ThaiHistoryPlatform.normalizeKey(ev) : String(ev.key || "").toLowerCase();
    if (nk === "r" || ev.key === "r" || ev.key === "R") {
      ev.preventDefault();
      ev.stopPropagation();
      announceCurrentMenuItem(false);
      return;
    }
    if (nk === "-" || ev.key === "-" || ev.key === "_") {
      ev.preventDefault();
      ev.stopPropagation();
      adjustMasterVolume(-0.1);
      return;
    }
    if (nk === "=" || ev.key === "=" || ev.key === "+") {
      ev.preventDefault();
      ev.stopPropagation();
      adjustMasterVolume(0.1);
      return;
    }
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      var chosen = cur.items[menuIndex];
      if (chosen && typeof chosen.run === "function") chosen.run();
      return;
    }
  }

  var api = {
    VERSION: VERSION,
    DB_URL: DB_URL,
    CATEGORIES: CATEGORIES,
    ERA_GUILDS: ERA_GUILDS,
    sfx: sfx,
    startRealtime: startRealtime,
    stopRealtime: stopRealtime,
    syncMyPresenceNow: syncMyPresenceNow,
    sendChat: sendChat,
    sendWhisper: sendWhisper,
    sendGiftToPlayer: sendGiftToPlayer,
    strikeWorldBoss: strikeWorldBoss,
    createBossParty: createBossParty,
    joinBossParty: joinBossParty,
    leaveBossParty: leaveBossParty,
    listItemOnMarket: listItemOnMarket,
    buyMarketListing: buyMarketListing,
    createOrJoinPvpDuel: createOrJoinPvpDuel,
    contributeEraGuild: contributeEraGuild,
    toggleSpatialAmbience: toggleSpatialAmbience,
    emitZoneAmbiencePulse: emitZoneAmbiencePulse,
    escHtml: escHtml,
    sanitizeInput: sanitizeInput,
    checkRateLimit: checkRateLimit,
    computeChecksum: computeChecksum,
    saveRollingBackup: saveRollingBackup,
    restoreRollingBackup: restoreRollingBackup,
    sendPartyChat: sendPartyChat,
    strikeWorldBossSkill: strikeWorldBossSkill,
    isPlayerMuted: isPlayerMuted,
    mutePlayer: mutePlayer,
    unmutePlayer: unmutePlayer,
    getMutedPlayers: function () { return mutedPlayers.slice(); },
    addFriend: addFriend,
    removeFriend: removeFriend,
    getFriends: function () { return friendList.slice(); },
    toggleVeteranBriefMode: toggleVeteranBriefMode,
    isVeteranBriefMode: function () { return veteranBriefMode; },
    getRuntimeErrors: function () { return runtimeErrors.slice(); },
    detectThaiFestivalToday: detectThaiFestivalToday,
    getOnlinePlayers: function () { return rt.players.slice(); },
    getWorldBoss: function () { return rt.worldBoss; },
    getMarketListings: function () { return rt.marketListings.slice(); },
    getParties: function () { return rt.parties.slice(); },
    getDuels: function () { return rt.duels.slice(); },
    pushHistory: pushHistory,
    switchHistoryCategory: switchHistoryCategory,
    stepHistory: stepHistory,
    copyCurrentHistory: copyCurrentHistory,
    speak: speak,
    repeatLastSpoken: repeatLastSpoken,
    toggleSpeechMode: toggleSpeechMode,
    getSpeechMode: function () { return speechMode; },
    adjustMasterVolume: adjustMasterVolume,
    getMasterVolume: function () { return masterVolume; },
    openAudioMenu: openAudioMenu,
    openRoyalEconomyMenu: openRoyalEconomyMenu,
    closeAudioMenu: closeAudioMenu,
    isMenuOpen: function () { return menuOpen; },
    setChannel: function (ch) {
      if (ch === "world" || ch === "era" || ch === "help") {
        rt.activeChannel = ch;
        attachChatListener();
      }
      return getChannelLabel();
    }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryAudioMMO = api;
    try {
      window.addEventListener("offline", function () {
        sfx.errorBuzz();
        speak("สัญญาณอินเทอร์เน็ตขาดชั่วคราว เกมจะสลับดูแลเซฟในเครื่องและเชื่อมต่อให้อัตโนมัติเมื่อเน็ตกลับมา", "assertive");
      });
      window.addEventListener("online", function () {
        sfx.friendOnline();
        speak("เชื่อมต่ออินเทอร์เน็ตกลับมาแล้ว กำลังซิงค์โลกออนไลน์ให้ทันที", "assertive");
        try { startRealtime(); } catch (_) {}
      });
      window.addEventListener("error", function (ev) {
        runtimeErrors.push({ ts: Date.now(), msg: String((ev && ev.message) || "Runtime error").slice(0, 140) });
        if (runtimeErrors.length > 10) runtimeErrors.shift();
      });
      window.addEventListener("unhandledrejection", function (ev) {
        runtimeErrors.push({ ts: Date.now(), msg: String((ev && ev.reason && (ev.reason.message || ev.reason)) || "Promise rejection").slice(0, 140) });
        if (runtimeErrors.length > 10) runtimeErrors.shift();
      });
    } catch (_) {}
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
