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

  var VERSION = "34.0.0";
  var DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var BACKUP_KEY = "th_rolling_backup_v22";
  var AMBIENCE_PREF_KEY = "th_spatial_ambience_v22";
  var SPEECH_MODE_KEY = "th_speech_mode_v23";
  var VOLUME_PREF_KEY = "th_master_volume_v23";
  var REDEEM_WARDROBE_KEY = "th_redeemed_rewards_v31";
  var speechMode = (function () { try { return (typeof localStorage !== "undefined" && localStorage.getItem(SPEECH_MODE_KEY) === "tts") ? "tts" : "aria"; } catch (_) { return "aria"; } })();
  var masterVolume = (function () { try { var v = typeof localStorage !== "undefined" ? parseFloat(localStorage.getItem(VOLUME_PREF_KEY)) : NaN; return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.8; } catch (_) { return 0.8; } })();
  var assertiveSlotToggle = false;
  var lastSpokenText = "";
  var BRIEF_MODE_KEY = "th_veteran_brief_v24";
  var FAST_COMBAT_AUDIO_KEY = "th_fast_combat_audio_v33";
  var FRIENDS_KEY = "th_friends_v24";
  var MUTED_KEY = "th_muted_players_v24";
  var BLOCKED_KEY = "th_blocked_players_v31";
  var CHAT_SOUND_KEY = "th_chat_sound_v30";
  var HIDE_LOCATION_KEY = "th_hide_location_v30";
  var veteranBriefMode = (function () { try { return typeof localStorage !== "undefined" && localStorage.getItem(BRIEF_MODE_KEY) === "1"; } catch (_) { return false; } })();
  var fastCombatAudioMode = (function () { try { return typeof localStorage !== "undefined" && localStorage.getItem(FAST_COMBAT_AUDIO_KEY) === "1"; } catch (_) { return false; } })();
  var chatSoundEnabled = (function () { try { return typeof localStorage === "undefined" || localStorage.getItem(CHAT_SOUND_KEY) !== "0"; } catch (_) { return true; } })();
  var hideLocationEnabled = (function () { try { return typeof localStorage !== "undefined" && localStorage.getItem(HIDE_LOCATION_KEY) === "1"; } catch (_) { return false; } })();
  var friendList = (function () { try { var a = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(FRIENDS_KEY)) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } })();
  var mutedPlayers = (function () { try { var a = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(MUTED_KEY)) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } })();
  var blockedPlayers = (function () { try { var a = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(BLOCKED_KEY)) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } })();
  var knownOnlineNames = Object.create(null);
  var rateBuckets = Object.create(null);
  var skillCooldowns = { crit: 0, rally: 0 };
  var runtimeErrors = [];
  var vpsBridgeUnsub = null;

  function getVpsClient() {
    try {
      return (typeof window !== "undefined" && window.ThaiHistoryVpsClient) ? window.ThaiHistoryVpsClient : null;
    } catch (_) {
      return null;
    }
  }

  function isVpsLive() {
    var c = getVpsClient();
    return Boolean(c && typeof c.isConnected === "function" && c.isConnected());
  }

  function isVpsConfirmedFallback() {
    var c = getVpsClient();
    if (!c || typeof c.getState !== "function") return false;
    var st = c.getState();
    return Boolean(st && (st.status === "fallback" || st.status === "disabled"));
  }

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

  function isPlayerMuted(nameOrUid, optionalUid) {
    var n1 = String(nameOrUid || "").trim().toLowerCase();
    var n2 = String(optionalUid || "").trim().toLowerCase();
    if (n1 && (mutedPlayers.indexOf(n1) >= 0 || blockedPlayers.indexOf(n1) >= 0)) return true;
    if (n2 && (mutedPlayers.indexOf(n2) >= 0 || blockedPlayers.indexOf(n2) >= 0)) return true;
    return false;
  }

  function resolveUidForModeration(name, optionalUid) {
    var uidClean = sanitizeInput(optionalUid || "", 64);
    if (uidClean) return uidClean;
    var clean = sanitizeInput(name, 40).toLowerCase();
    if (clean && rt && Array.isArray(rt.players)) {
      var foundP = rt.players.find(function (p) { return p && (String(p.uid || "").toLowerCase() === clean || String(p.alias || "").trim().toLowerCase() === clean) && p.uid; });
      if (foundP && foundP.uid) return String(foundP.uid).trim();
    }
    return sanitizeInput(name, 64);
  }

  function mutePlayer(name, optionalUid) {
    var clean = sanitizeInput(name, 40).toLowerCase();
    var uidRaw = resolveUidForModeration(name, optionalUid);
    var uidClean = uidRaw.toLowerCase();
    if (!clean && !uidClean) return { ok: false, message: "ระบุชื่อผู้เล่นที่ต้องการปิดเสียง" };
    if (clean && mutedPlayers.indexOf(clean) < 0) mutedPlayers.push(clean);
    if (uidClean && mutedPlayers.indexOf(uidClean) < 0) mutedPlayers.push(uidClean);
    try { if (typeof localStorage !== "undefined") localStorage.setItem(MUTED_KEY, JSON.stringify(mutedPlayers)); } catch (_) {}
    if (isVpsLive() && uidRaw) {
      getVpsClient().muteUser(uidRaw);
    }
    sfx.menuSelect();
    var msg = "ปิดเสียงผู้เล่น " + (clean || uidClean) + " แล้ว จะไม่ได้ยินแชตหรือกระซิบจากคนนี้";
    speak(msg, "polite");
    return { ok: true, muted: mutedPlayers.slice(), vps: isVpsLive(), message: msg };
  }

  function unmutePlayer(name, optionalUid) {
    var clean = sanitizeInput(name, 40).toLowerCase();
    var uidRaw = resolveUidForModeration(name, optionalUid);
    var uidClean = uidRaw.toLowerCase();
    if (clean) {
      var idx = mutedPlayers.indexOf(clean);
      if (idx >= 0) mutedPlayers.splice(idx, 1);
    }
    if (uidClean) {
      var uidIdx = mutedPlayers.indexOf(uidClean);
      if (uidIdx >= 0) mutedPlayers.splice(uidIdx, 1);
    }
    try { if (typeof localStorage !== "undefined") localStorage.setItem(MUTED_KEY, JSON.stringify(mutedPlayers)); } catch (_) {}
    if (isVpsLive() && uidRaw) {
      getVpsClient().unmuteUser(uidRaw);
    }
    sfx.menuSelect();
    var msg = "ยกเลิกปิดเสียงผู้เล่น " + (clean || uidClean) + " แล้ว";
    speak(msg, "polite");
    return { ok: true, muted: mutedPlayers.slice(), vps: isVpsLive(), message: msg };
  }

  function blockPlayer(name, optionalUid) {
    var clean = sanitizeInput(name, 40).toLowerCase();
    var uidRaw = resolveUidForModeration(name, optionalUid);
    var uidClean = uidRaw.toLowerCase();
    if (!clean && !uidClean) return { ok: false, message: "ระบุชื่อผู้เล่นที่ต้องการบล็อก" };
    if (clean && blockedPlayers.indexOf(clean) < 0) blockedPlayers.push(clean);
    if (uidClean && blockedPlayers.indexOf(uidClean) < 0) blockedPlayers.push(uidClean);
    try { if (typeof localStorage !== "undefined") localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedPlayers)); } catch (_) {}
    if (isVpsLive() && uidRaw) {
      getVpsClient().blockUser(uidRaw);
    }
    sfx.menuSelect();
    var msg = "บล็อกผู้เล่น " + (clean || uidClean) + " แล้ว จะไม่รับแชต คำท้า หรือคำชวนจากคนนี้";
    speak(msg, "polite");
    return { ok: true, blocked: blockedPlayers.slice(), vps: isVpsLive(), message: msg };
  }

  function unblockPlayer(name, optionalUid) {
    var clean = sanitizeInput(name, 40).toLowerCase();
    var uidRaw = resolveUidForModeration(name, optionalUid);
    var uidClean = uidRaw.toLowerCase();
    if (clean) {
      var idx = blockedPlayers.indexOf(clean);
      if (idx >= 0) blockedPlayers.splice(idx, 1);
    }
    if (uidClean) {
      var uidIdx = blockedPlayers.indexOf(uidClean);
      if (uidIdx >= 0) blockedPlayers.splice(uidIdx, 1);
    }
    try { if (typeof localStorage !== "undefined") localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedPlayers)); } catch (_) {}
    if (isVpsLive() && uidRaw) {
      getVpsClient().unblockUser(uidRaw);
    }
    sfx.menuSelect();
    var msg = "ปลดบล็อกผู้เล่น " + (clean || uidClean) + " แล้ว";
    speak(msg, "polite");
    return { ok: true, blocked: blockedPlayers.slice(), vps: isVpsLive(), message: msg };
  }

  var PRESENCE_TTL_MS = 90000; // 90 วินาที ตามแผนประหยัดโควตา Spark 0 บาท
  var WALK_SYNC_DEBOUNCE_MS = 1200; // หน่วง 1.2 วินาทีหลังหยุดเดินด้วยลูกศร
  var FRIEND_UID_MAP_KEY = "th_friend_uids_v30";
  var friendUidMap = {};
  try {
    if (typeof localStorage !== "undefined") {
      var parsedFm = JSON.parse(localStorage.getItem(FRIEND_UID_MAP_KEY) || "{}");
      if (parsedFm && typeof parsedFm === "object") friendUidMap = parsedFm;
    }
  } catch (_) {}

  function saveFriendListStorage() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(FRIENDS_KEY, JSON.stringify(friendList));
        localStorage.setItem(FRIEND_UID_MAP_KEY, JSON.stringify(friendUidMap));
      }
    } catch (_) {}
  }

  function addFriend(name, uid) {
    var clean = sanitizeInput(name, 40);
    if (!clean) return { ok: false, message: "ระบุชื่อเพื่อนที่ต้องการเพิ่ม" };
    if (friendList.indexOf(clean) < 0) {
      friendList.push(clean);
    }
    var resolvedUid = (uid && typeof uid === "string") ? String(uid).slice(0, 128) : "";
    if (!resolvedUid && rt && Array.isArray(rt.players)) {
      var match = rt.players.find(function (p) { return p && p.uid && String(p.alias || "").trim().toLowerCase() === clean.toLowerCase(); });
      if (match && match.uid) resolvedUid = String(match.uid).slice(0, 128);
    }
    if (resolvedUid) {
      friendUidMap[clean.toLowerCase()] = resolvedUid;
    }
    saveFriendListStorage();
    if (isVpsLive()) {
      getVpsClient().addFriend(resolvedUid || clean, clean);
    }
    sfx.menuSelect();
    var msg = "เพิ่ม " + clean + " ในรายชื่อเพื่อนแล้ว" + (isVpsLive() ? " (บันทึกบนเซิร์ฟเวอร์ออนไลน์)" : "");
    speak(msg, "polite");
    return { ok: true, friends: friendList.slice(), vps: isVpsLive(), message: msg };
  }

  function removeFriend(name) {
    var clean = sanitizeInput(name, 40);
    var idx = friendList.indexOf(clean);
    if (idx < 0) {
      var low = clean.toLowerCase();
      for (var fi = 0; fi < friendList.length; fi++) {
        if (String(friendList[fi] || "").toLowerCase() === low) { idx = fi; break; }
      }
    }
    var targetUid = friendUidMap[clean.toLowerCase()] || "";
    if (idx >= 0) {
      var removed = friendList.splice(idx, 1)[0];
      if (removed) {
        targetUid = targetUid || friendUidMap[String(removed).toLowerCase()] || "";
        delete friendUidMap[String(removed).toLowerCase()];
      }
      saveFriendListStorage();
    }
    if (isVpsLive() && targetUid) {
      getVpsClient().removeFriend(targetUid);
    }
    sfx.menuSelect();
    var msg = "ลบ " + clean + " ออกจากรายชื่อเพื่อนแล้ว";
    speak(msg, "polite");
    return { ok: true, friends: friendList.slice(), vps: isVpsLive(), message: msg };
  }

  function toggleVeteranBriefMode() {
    veteranBriefMode = !veteranBriefMode;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(BRIEF_MODE_KEY, veteranBriefMode ? "1" : "0"); } catch (_) {}
    sfx.menuSelect();
    var msg = veteranBriefMode ? "โหมดเซียน 10 ปี: เปิด (พูดสั้นกระชับ ตัดคำฟุ่มเฟือย)" : "โหมดเซียน 10 ปี: ปิด (อธิบายเต็ม)";
    speak(msg, "assertive");
    return { ok: true, enabled: veteranBriefMode, message: msg };
  }

  function toggleFastCombatAudioMode() {
    fastCombatAudioMode = !fastCombatAudioMode;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(FAST_COMBAT_AUDIO_KEY, fastCombatAudioMode ? "1" : "0"); } catch (_) {}
    sfx.menuSelect();
    var msg = fastCombatAudioMode
      ? "โหมดเสียงต่อสู้เร็วสำหรับผู้เล่นชำนาญ: เปิดแล้ว (ลดคำอธิบายยาว เน้นเสียงทิศทางและตัวเลขสำคัญ)"
      : "โหมดเสียงต่อสู้เร็วสำหรับผู้เล่นชำนาญ: ปิดแล้ว (อ่านคำบรรยายการต่อสู้ครบถ้วน)";
    speak(msg, "assertive");
    emitUiEvent("settings", { fastCombatAudioMode: fastCombatAudioMode });
    return { ok: true, enabled: fastCombatAudioMode, message: msg };
  }

  function isFastCombatAudioMode() {
    return Boolean(fastCombatAudioMode);
  }

  function toggleChatSound() {
    chatSoundEnabled = !chatSoundEnabled;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(CHAT_SOUND_KEY, chatSoundEnabled ? "1" : "0"); } catch (_) {}
    if (chatSoundEnabled) sfx.chatPing();
    else sfx.menuBack();
    var msg = chatSoundEnabled ? "เสียงแจ้งเตือนแชต: เปิดแล้ว" : "เสียงแจ้งเตือนแชต: ปิดแล้ว (ยังอ่านข้อความผ่านตัวอ่านหน้าจอปกติ)";
    speak(msg, "polite");
    emitUiEvent("settings", { chatSoundEnabled: chatSoundEnabled });
    return { ok: true, enabled: chatSoundEnabled, message: msg };
  }

  function toggleHideLocation() {
    hideLocationEnabled = !hideLocationEnabled;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(HIDE_LOCATION_KEY, hideLocationEnabled ? "1" : "0"); } catch (_) {}
    if (isVpsLive()) {
      getVpsClient().setPrivacy(hideLocationEnabled);
    }
    sfx.menuSelect();
    var msg = hideLocationEnabled
      ? "ความเป็นส่วนตัวตำแหน่ง: ซ่อนเมืองและห้องปัจจุบันจากผู้อื่นแล้ว"
      : "ความเป็นส่วนตัวตำแหน่ง: แสดงเมืองและห้องปัจจุบันให้ผู้เล่นอื่นเห็นแล้ว";
    speak(msg, "polite");
    try { syncMyPresenceNow(true); } catch (_) {}
    emitUiEvent("settings", { hideLocationEnabled: hideLocationEnabled });
    return { ok: true, hidden: hideLocationEnabled, vps: isVpsLive(), message: msg };
  }

  function describePanDirectionThai(pan) {
    var p = Number(pan) || 0;
    if (p <= -0.22) return "ทางซ้าย";
    if (p >= 0.22) return "ทางขวา";
    return "ด้านหน้าใกล้คุณ";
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

  var audioMuted = false;

  function playTone(freq, durSec, type, vol, pan, endFreq) {
    if (audioMuted || masterVolume <= 0.001) return;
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
    if (audioMuted || masterVolume <= 0.001) return;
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
    },
    bossTelegraph: function (pan) {
      var p = Math.max(-0.95, Math.min(0.95, Number(pan || 0)));
      playTone(220, 0.16, "sawtooth", 0.22, p, 330);
      setTimeout(function () { playTone(330, 0.20, "sawtooth", 0.24, p, 440); }, 150);
    },
    dodgeWhoosh: function () {
      playNoiseBurst(0.16, 1200, 0.14, -0.3);
      playTone(620, 0.11, "triangle", 0.15, 0.25, 980);
    },
    raidHorn: function () {
      playTone(261, 0.18, "sawtooth", 0.15, -0.25, 293);
      setTimeout(function () { playTone(392, 0.26, "triangle", 0.17, 0.25, 523); }, 160);
    },
    tradeLock: function () {
      playTone(784, 0.07, "triangle", 0.13, -0.15, 1046);
      setTimeout(function () { playTone(1046, 0.09, "sine", 0.14, 0.15, 1318); }, 70);
    }
  };

  // v33.0.0 Live Stereo Spatial Audio Presence Cue (StereoPannerNode + distance attenuation)
  var lastSpatialCueAt = Object.create(null);
  function playSpatialPresenceCue(dx, dy, cueType, throttleKey) {
    var now = Date.now();
    var key = String(throttleKey || cueType || "step");
    if (lastSpatialCueAt[key] && (now - lastSpatialCueAt[key]) < 550) {
      return { ok: false, throttled: true };
    }
    lastSpatialCueAt[key] = now;
    var numDx = Number(dx || 0);
    var numDy = Number(dy || 0);
    var dist = Math.sqrt(numDx * numDx + numDy * numDy);
    if (dist > 60) return { ok: false, outOfRange: true, dist: dist };
    var pan = Math.max(-0.95, Math.min(0.95, numDx / 20));
    var atten = Math.max(0.15, Math.min(1, 1 - (dist / 65)));
    if (cueType === "player_step") {
      playNoiseBurst(0.065, 520 + (numDy > 0 ? 80 : -40), 0.085 * atten, pan);
    } else if (cueType === "entity_step") {
      playTone(135, 0.08, "triangle", 0.11 * atten, pan, 95);
    } else if (cueType === "entity_hit") {
      playTone(210, 0.11, "sawtooth", 0.16 * atten, pan, 110);
    } else if (cueType === "boss_telegraph") {
      sfx.bossTelegraph(pan);
    } else if (cueType === "raid_enemy") {
      playTone(150, 0.15, "sawtooth", 0.18 * atten, pan, 85);
    } else {
      playTone(540, 0.09, "sine", 0.12 * atten, pan, 680);
    }
    return { ok: true, pan: pan, volumeScale: atten, dist: Math.round(dist) };
  }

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
      ambienceState.timer = setInterval(function () {
        if (typeof document !== "undefined" && document.hidden) return;
        emitZoneAmbiencePulse();
      }, 4200);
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
      var dispatched = false;
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
          window.ThaiHistoryAnnouncer.announce(txt, mode, mode === "polite" ? 200 : 0);
          dispatched = true;
        }
      } catch (_) {}
      if (!dispatched) {
        try {
          if (typeof window !== "undefined" && typeof window.thAnnounce === "function") {
            window.thAnnounce(txt, mode);
            dispatched = true;
          }
        } catch (_) {}
      }
      if (!dispatched) {
        try {
          if (typeof document !== "undefined" && mode === "assertive") {
            var a1 = document.getElementById("sr-live-assertive");
            var a2 = document.getElementById("sr-live-assertive-b");
            if (a1) {
              if (a2) a2.textContent = "";
              a1.textContent = txt;
            }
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
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.setVolume === "function") {
        window.THRealAudio.setVolume(masterVolume);
      }
      if (typeof window !== "undefined" && window.ThaiHistoryRealAudio && typeof window.ThaiHistoryRealAudio.setVolume === "function") {
        window.ThaiHistoryRealAudio.setVolume(masterVolume);
      }
      if (typeof window !== "undefined" && window.AudioEngine && typeof window.AudioEngine.setMasterGain === "function") {
        window.AudioEngine.setMasterGain(masterVolume);
      }
      if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.setMasterVolume === "function") {
        window.ThaiHistoryV34AudioStudio.setMasterVolume(masterVolume);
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
    var prev = historyState.cursorByCat[c.id];
    var cur = prev;
    var hitEdge = false;
    if (typeof cur !== "number" || cur < 0 || cur >= list.length) {
      cur = list.length - 1;
    } else {
      var targetIdx = cur + (delta || 0);
      if (targetIdx < 0) {
        cur = 0;
        hitEdge = (prev === 0);
      } else if (targetIdx >= list.length) {
        cur = list.length - 1;
        hitEdge = (prev === list.length - 1);
      } else {
        cur = targetIdx;
      }
    }
    historyState.cursorByCat[c.id] = cur;
    var item = list[cur];
    if (hitEdge) sfx.menuEdge();
    else sfx.menuTick(delta < 0 ? -0.25 : 0.25);
    var edgePrefix = hitEdge ? (cur === 0 ? "ต้นสุดแล้ว: " : "ล่าสุดแล้ว: ") : "";
    var out = edgePrefix + item.text + " (" + formatAgo(item.ts) + ")";
    speak(out, "polite");
    return { ok: true, index: cur, total: list.length, hitEdge: hitEdge, message: out };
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
  // 3. REAL-TIME FIREBASE WEBSOCKET ENGINE (UNIFIED WORLD, SOCIAL, HARDENED)
  // =========================================================================
  var rt = {
    started: false,
    mode: "idle",
    activeChannel: "world", // world | city | party | whisper | (legacy: era | help)
    whisperTarget: "",
    players: [],
    knownCityUids: {},
    worldBoss: null,
    marketListings: [],
    parties: [],
    myPartyCode: "",
    myPartyData: null,
    duels: [],
    guildScores: {},
    incomingFriendRequests: [],
    incomingMeetInvites: [],
    incomingPartyInvites: [],
    chatLogs: { world: [], city: [], party: [], whisper: [] },
    latestChatText: "",
    lastBroadcastTs: 0,
    unsubs: [],
    chatRef: null,
    chatCb: null,
    partyRef: null,
    partyCb: null,
    partyChatRef: null,
    partyChatCb: null,
    walkSyncTimer: null,
    pruneTimer: null,
    heartbeatTimer: null,
    lastPresencePushTs: 0,
    cachedIdToken: "",
    pendingMarketTx: {},
    pendingDuelTx: false,
    uiListeners: [],
    startedAt: Date.now()
  };

  function emitUiEvent(eventType, detail) {
    for (var i = 0; i < rt.uiListeners.length; i++) {
      try { rt.uiListeners[i](eventType, detail || {}); } catch (_) {}
    }
  }

  function subscribeUiEvents(fn) {
    if (typeof fn !== "function") return function () {};
    rt.uiListeners.push(fn);
    return function () {
      rt.uiListeners = rt.uiListeners.filter(function (f) { return f !== fn; });
    };
  }

  function playSpatialPlayerCue(kind, pan) {
    var safePan = Math.max(-0.9, Math.min(0.9, Number(pan) || 0));
    try {
      if (kind === "join") sfx.playerJoin(safePan);
      else sfx.playerLeave(safePan);
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(kind === "join" ? "online" : "offline", { volume: 0.45, pan: safePan });
      }
    } catch (_) {}
  }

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

  function refreshCachedToken() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getIdToken === "function") {
        Promise.resolve(window.ThaiHistoryOnlineAccount.getIdToken()).then(function (t) {
          if (t) rt.cachedIdToken = String(t);
        }).catch(function () {});
        return;
      }
      if (typeof window !== "undefined" && window.firebase && typeof window.firebase.auth === "function" && window.firebase.auth().currentUser) {
        window.firebase.auth().currentUser.getIdToken().then(function (t) {
          if (t) rt.cachedIdToken = String(t);
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function getWorldSnapshot() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.get === "function") {
        var ws = window.ThaiHistoryWorldState.get();
        return {
          eraId: ws.eraId || "sukhothai",
          eraName: ws.eraName || "ยุคสุโขทัย",
          cityId: ws.cityId || "sukhothai_capital",
          cityName: ws.cityName || "กรุงสุโขทัย",
          roomId: ws.roomId || "square",
          roomName: ws.roomName || "จัตุรัสกลางเมือง",
          posX: Number(ws.x || 50),
          posY: Number(ws.y || 50),
          x: Number(ws.x || 50),
          y: Number(ws.y || 50),
          level: Number(ws.level || 1),
          activity: ws.activity || "exploring"
        };
      }
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
        var lw = window.ThaiHistoryLivingWorld.getState();
        return {
          eraId: lw.eraId || "sukhothai",
          eraName: lw.eraId || "ยุคสุโขทัย",
          cityId: lw.cityId || "sukhothai_capital",
          cityName: lw.cityId || "กรุงสุโขทัย",
          roomId: lw.indoorRoom || lw.districtId || "square",
          roomName: lw.indoorRoom || lw.districtId || "จัตุรัสกลางเมือง",
          posX: Number(lw.posX || 50),
          posY: Number(lw.posY || 50),
          x: Number(lw.posX || 50),
          y: Number(lw.posY || 50),
          level: Number(lw.level || 1),
          activity: "exploring"
        };
      }
    } catch (_) {}
    return { eraId: "sukhothai", eraName: "ยุคสุโขทัย", cityId: "sukhothai_capital", cityName: "กรุงสุโขทัย", roomId: "square", roomName: "จัตุรัสกลางเมือง", posX: 50, posY: 50, x: 50, y: 50, level: 1, activity: "exploring" };
  }

  function formatPlayerLocation(p) {
    if (!p || typeof p !== "object") return "กรุงสุโขทัย";
    if (p.locationHidden === true || p.cityId === "hidden") return "ซ่อนตำแหน่ง (ส่วนตัว)";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.formatLocation === "function") {
        return window.ThaiHistoryWorldState.formatLocation(p);
      }
    } catch (_) {}
    var c = p.cityName || p.cityId || "กรุงสุโขทัย";
    var r = p.roomName || p.roomId || "";
    return r ? (c + " — " + r) : c;
  }

  function isSamePlayerLocation(other, mine) {
    if (!other || other.locationHidden === true || other.cityId === "hidden") return false;
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.isSameLocation === "function") {
        return window.ThaiHistoryWorldState.isSameLocation(other, mine);
      }
    } catch (_) {}
    return Boolean(other && mine && other.cityId && mine.cityId && other.cityId === mine.cityId);
  }

  function getChannelPath(explicitCh) {
    var ch = explicitCh || rt.activeChannel;
    var st = getWorldSnapshot();
    if (ch === "city") {
      var cid = String(st.cityId || st.eraId || "sukhothai").toLowerCase().replace(/[^a-z0-9_]/g, "");
      return "chat_channels/room_" + (cid || "sukhothai_capital");
    }
    if (ch === "era") {
      var eid = String(st.eraId || "sukhothai").toLowerCase().replace(/[^a-z0-9_]/g, "");
      return "chat_channels/era_" + (eid || "sukhothai");
    }
    if (ch === "party") {
      return rt.myPartyCode ? ("parties/" + rt.myPartyCode + "/chat") : "";
    }
    if (ch === "help") return "chat_channels/help";
    return "chat_channels/world";
  }

  function getChannelLabel(explicitCh) {
    var ch = explicitCh || rt.activeChannel;
    if (ch === "city") {
      var st = getWorldSnapshot();
      return "เมืองนี้ (" + (st.cityName || "เมืองปัจจุบัน") + ")";
    }
    if (ch === "party") return "ปาร์ตี้";
    if (ch === "whisper") return rt.whisperTarget ? ("กระซิบถึง " + rt.whisperTarget) : "ส่วนตัว/กระซิบ";
    if (ch === "era") return "ยุคนี้";
    if (ch === "help") return "ช่วยเหลือ";
    return "โลก";
  }

  function recordChatMessage(channelKey, entry) {
    var bucket = (channelKey === "city" || channelKey === "party" || channelKey === "whisper") ? channelKey : "world";
    var arr = rt.chatLogs[bucket];
    if (!Array.isArray(arr)) arr = rt.chatLogs[bucket] = [];
    arr.push(entry);
    if (arr.length > 30) arr.shift();
    rt.latestChatText = entry.formatted || (entry.alias + ": " + entry.text);
    emitUiEvent("chat", { channel: bucket, entry: entry });
  }

  function getChatLog(channelKey) {
    var bucket = (channelKey === "city" || channelKey === "party" || channelKey === "whisper") ? channelKey : "world";
    return (rt.chatLogs[bucket] || []).slice();
  }

  function repeatLatestChatMessage() {
    var msg = rt.latestChatText || lastSpokenText;
    if (!msg) {
      speak("ยังไม่มีข้อความแชตล่าสุดครับ", "polite");
      return { ok: false, message: "ยังไม่มีข้อความแชตล่าสุดครับ" };
    }
    speak("ข้อความล่าสุด: " + msg, "polite");
    return { ok: true, message: msg };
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
    rt.chatPath = "";
  }

  function attachChatListener() {
    detachChatListener();
    if (rt.activeChannel === "party" || rt.activeChannel === "whisper") return;
    var db = getDb();
    if (!db) return;
    var path = getChannelPath();
    if (!path) return;
    var myUid = getAuthContext().uid;
    var chSnap = rt.activeChannel === "city" ? "city" : "world";
    var listenStart = Date.now();
    var ref = db.ref(path).limitToLast(50);
    var cb = function (snap) {
      var m = snap.val();
      if (!m || !m.text || typeof m.ts !== "number") return;
      if (isPlayerMuted(m.alias, m.uid)) return;
      var safeAlias = sanitizeInput(m.alias || "ผู้เล่น", 40);
      var safeText = sanitizeInput(m.text, 240);
      var line = "[" + getChannelLabel(chSnap) + "] " + safeAlias + ": " + safeText;
      var isLiveNew = m.ts >= listenStart - 3000;
      recordChatMessage(chSnap, { alias: safeAlias, text: safeText, ts: m.ts, uid: m.uid || "", formatted: line });
      if (!isLiveNew) return;
      if (m.uid && m.uid === myUid) return;
      if (chatSoundEnabled) sfx.chatPing();
      pushHistory("chat", line);
      speak(line, "polite");
    };
    ref.on("child_added", cb);
    rt.chatRef = ref;
    rt.chatCb = cb;
    rt.chatPath = path;
  }

  function detachPartyListeners() {
    if (rt.partyRef && rt.partyCb) {
      try { rt.partyRef.off("value", rt.partyCb); } catch (_) {}
    }
    if (rt.partyChatRef && rt.partyChatCb) {
      try { rt.partyChatRef.off("child_added", rt.partyChatCb); } catch (_) {}
    }
    rt.partyRef = null;
    rt.partyCb = null;
    rt.partyChatRef = null;
    rt.partyChatCb = null;
  }

  function handlePartyDisbandedNotice(reasonText) {
    if (!rt.myPartyCode) return;
    var wasPartyChannel = (rt.activeChannel === "party");
    detachPartyListeners();
    rt.myPartyCode = "";
    rt.myPartyData = null;
    if (wasPartyChannel) {
      rt.activeChannel = "world";
      attachChatListener();
    }
    if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
      window.ThaiHistoryWorldState.update({ partyCode: "" }, { source: "audio_mmo", reason: "party" });
    }
    syncMyPresenceNow(true);
    updateOnlineBadge();
    var msg = reasonText || "หัวหน้าปาร์ตี้หลุดการเชื่อมต่อหรือยุบปาร์ตี้แล้ว ระบบพาคุณออกจากห้องปาร์ตี้อัตโนมัติเพื่อไม่ให้ค้างครับ";
    sfx.menuBack();
    pushHistory("system", msg);
    speak(msg, "assertive");
    emitUiEvent("party", { party: null, disbanded: true });
  }

  function attachPartyListeners(partyCode) {
    detachPartyListeners();
    var db = getDb();
    if (!db || !partyCode) return;
    var myUid = getAuthContext().uid;
    var pRef = db.ref("parties/" + partyCode);
    var seenValidParty = false;
    var pCb = function (snap) {
      var val = snap.val();
      if (!val) {
        if (rt.myPartyCode === partyCode && (seenValidParty || rt.myPartyData)) {
          handlePartyDisbandedNotice("หัวหน้าปาร์ตี้หลุดการเชื่อมต่อหรือปิดห้องปาร์ตี้แล้ว ระบบนำคุณออกจากห้องปาร์ตี้อัตโนมัติครับ");
        }
        return;
      }
      seenValidParty = true;
      rt.myPartyData = val;
      emitUiEvent("party", { party: val });
    };
    pRef.on("value", pCb);
    rt.partyRef = pRef;
    rt.partyCb = pCb;

    var listenStart = Date.now();
    var pcRef = db.ref("parties/" + partyCode + "/chat").limitToLast(50);
    var pcCb = function (snap) {
      var m = snap.val();
      if (!m || !m.text || typeof m.ts !== "number") return;
      if (isPlayerMuted(m.alias, m.uid)) return;
      var safeAlias = sanitizeInput(m.alias || "สมาชิกปาร์ตี้", 40);
      var safeText = sanitizeInput(m.text, 240);
      var line = "[ปาร์ตี้] " + safeAlias + ": " + safeText;
      recordChatMessage("party", { alias: safeAlias, text: safeText, ts: m.ts, uid: m.uid || "", formatted: line });
      if (m.ts < listenStart - 3000) return;
      if (m.uid && m.uid === myUid) return;
      if (chatSoundEnabled) sfx.chatPing();
      pushHistory("chat", line);
      speak(line, "polite");
    };
    pcRef.on("child_added", pcCb);
    rt.partyChatRef = pcRef;
    rt.partyChatCb = pcCb;
  }

  function updateOnlineBadge() {
    try {
      var el = typeof document !== "undefined" ? document.getElementById("lw-online-count") : null;
      if (el) el.textContent = "ออนไลน์สด " + Math.max(1, rt.players.length) + " คน" + (rt.myPartyCode ? " (ในปาร์ตี้)" : "");
    } catch (_) {}
    emitUiEvent("presence", { players: rt.players.slice() });
  }

  function getCentralPresenceManager() {
    if (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.presence) {
      return window.ThaiHistoryWorldState.presence;
    }
    return null;
  }

  function syncMyPresenceNow(forceImmediate) {
    if (rt.walkSyncTimer && typeof clearTimeout === "function") {
      clearTimeout(rt.walkSyncTimer);
      rt.walkSyncTimer = null;
    }
    var auth = getAuthContext();
    if (!auth.uid) return { ok: false, reason: "no_auth" };
    var now = Date.now();
    if (!forceImmediate && (now - rt.lastPresencePushTs) < 400) return { ok: true, throttled: true };
    rt.lastPresencePushTs = now;
    refreshCachedToken();
    var st = getWorldSnapshot();
    var overrides = {
      alias: auth.alias,
      eraId: st.eraId || "sukhothai",
      eraName: st.eraName || "ยุคสุโขทัย",
      cityId: st.cityId || "skt_capital",
      cityName: st.cityName || "กรุงสุโขทัย",
      roomId: st.roomId || "square",
      roomName: st.roomName || "จัตุรัสกลางเมือง",
      x: Number(st.posX || st.x || 0),
      y: Number(st.posY || st.y || 0),
      level: Number(st.level || 1),
      party: rt.myPartyCode || "",
      activity: st.activity || "exploring",
      locationHidden: Boolean(hideLocationEnabled),
      ts: now
    };
    if (isVpsLive()) {
      var vpsC = getVpsClient();
      vpsC.changeZone({
        eraId: overrides.eraId,
        cityId: overrides.cityId,
        roomId: overrides.roomId,
        x: overrides.x,
        y: overrides.y
      });
      return { ok: true, mode: "vps", payload: overrides };
    }
    var pm = getCentralPresenceManager();
    if (pm && typeof pm.writeNow === "function") {
      return pm.writeNow(overrides, forceImmediate);
    }
    var payload = (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.buildPresencePayload === "function")
      ? window.ThaiHistoryWorldState.buildPresencePayload(overrides)
      : {
          alias: auth.alias,
          eraId: hideLocationEnabled ? "hidden" : overrides.eraId,
          eraName: hideLocationEnabled ? "ซ่อนตำแหน่ง" : overrides.eraName,
          cityId: hideLocationEnabled ? "hidden" : overrides.cityId,
          cityName: hideLocationEnabled ? "ซ่อนตำแหน่ง" : overrides.cityName,
          roomId: hideLocationEnabled ? "hidden" : overrides.roomId,
          roomName: hideLocationEnabled ? "" : overrides.roomName,
          locationHidden: Boolean(hideLocationEnabled),
          x: hideLocationEnabled ? 0 : Math.max(0, Math.min(1000, overrides.x || 0)),
          y: hideLocationEnabled ? 0 : Math.max(0, Math.min(1000, overrides.y || 0)),
          level: Math.max(1, Math.min(999, overrides.level || 1)),
          party: overrides.party,
          activity: overrides.activity,
          ts: now
        };
    var db = getDb();
    if (db) {
      try {
        var connId = (pm && typeof pm.getConnectionId === "function") ? pm.getConnectionId() : "conn_default01";
        var myRef = db.ref("presence/" + auth.uid + "/" + connId);
        myRef.onDisconnect().remove().catch(function () {});
        myRef.set(payload).catch(function () {});
        return { ok: true, mode: "ws", payload: payload, connectionId: connId };
      } catch (_) {}
    }
    return { ok: false, mode: "offline", payload: payload };
  }

  function scheduleWalkPresenceSync(delayMs) {
    var ms = typeof delayMs === "number" ? Math.max(200, delayMs) : WALK_SYNC_DEBOUNCE_MS;
    if (rt.walkSyncTimer && typeof clearTimeout === "function") {
      clearTimeout(rt.walkSyncTimer);
    }
    if (typeof setTimeout === "function") {
      rt.walkSyncTimer = setTimeout(function () {
        rt.walkSyncTimer = null;
        syncMyPresenceNow(true);
      }, ms);
    }
  }

  function applyAggregatedPresenceList(activePlayers) {
    var list = Array.isArray(activePlayers) ? activePlayers : [];
    var now = Date.now();
    var st = getWorldSnapshot();
    var auth = getAuthContext();
    var nextCityUids = {};
    var onlineUidMap = {};
    list.forEach(function (p) {
      if (!p || !p.uid) return;
      onlineUidMap[p.uid] = true;
      var pAlias = sanitizeInput(p.alias || "ผู้เล่น", 40);
      if (p.uid !== auth.uid && friendList.indexOf(pAlias) >= 0 && !knownOnlineNames[pAlias]) {
        knownOnlineNames[pAlias] = true;
        sfx.friendOnline();
        speak("เพื่อนของคุณ " + pAlias + " ออนไลน์ที่ " + formatPlayerLocation(p), "polite");
      }
      if (p.uid !== auth.uid && !p.locationHidden && isSamePlayerLocation(p, st)) {
        nextCityUids[p.uid] = pAlias;
        if (!rt.knownCityUids[p.uid] && (now - rt.startedAt) > 2000) {
          var dx = Number(p.x || 0) - Number(st.posX || st.x || 0);
          var pan = Math.max(-0.9, Math.min(0.9, dx / 25));
          var dirThai = describePanDirectionThai(pan);
          playSpatialPlayerCue("join", pan);
          var jMsg = pAlias + " เข้ามาที่" + (st.cityName || "เมืองนี้") + " (" + dirThai + ") แล้ว";
          pushHistory("system", jMsg);
          speak(jMsg, "polite");
        }
      }
    });
    Object.keys(rt.knownCityUids).forEach(function (oldUid) {
      if (!nextCityUids[oldUid] && (now - rt.startedAt) > 2000) {
        playSpatialPlayerCue("leave", 0);
        var lMsg = rt.knownCityUids[oldUid] + " ออกจาก" + (st.cityName || "เมืองนี้") + "แล้ว";
        pushHistory("system", lMsg);
        speak(lMsg, "polite");
      }
    });
    rt.players = list;
    rt.knownCityUids = nextCityUids;
    updateOnlineBadge();

    // Detect if our current party's host disappeared from presence without removing party node
    if (rt.myPartyCode && rt.myPartyData && rt.myPartyData.hostUid && rt.myPartyData.hostUid !== auth.uid && (now - rt.startedAt) > 10000) {
      if (!onlineUidMap[rt.myPartyData.hostUid]) {
        if (!rt.partyHostMissingSince) {
          rt.partyHostMissingSince = now;
        } else if ((now - rt.partyHostMissingSince) > 20000) {
          rt.partyHostMissingSince = 0;
          handlePartyDisbandedNotice("หัวหน้าปาร์ตี้ออฟไลน์เกินกำหนด ระบบนำคุณออกจากห้องปาร์ตี้อัตโนมัติเพื่อไม่ให้ค้างครับ");
        }
      } else {
        rt.partyHostMissingSince = 0;
      }
    } else {
      rt.partyHostMissingSince = 0;
    }
  }

  function pruneStalePresenceLocal() {
    var pm = getCentralPresenceManager();
    if (pm && typeof pm.getPlayers === "function") {
      applyAggregatedPresenceList(pm.getPlayers());
      return;
    }
    var now = Date.now();
    var kept = rt.players.filter(function (p) { return p && typeof p.ts === "number" && (now - p.ts) <= PRESENCE_TTL_MS; });
    applyAggregatedPresenceList(kept);
  }

  function cleanupPresenceOnPageHide() {
    var pm = getCentralPresenceManager();
    if (pm && typeof pm.cleanupOnPageHide === "function") {
      pm.cleanupOnPageHide(rt.cachedIdToken);
      return;
    }
    var auth = getAuthContext();
    if (!auth.uid) return;
    try {
      var db = getDb();
      if (db) db.ref("presence/" + auth.uid + "/conn_default01").remove().catch(function () {});
    } catch (_) {}
  }

  // Subscribe to Single Source of Truth (ThaiHistoryWorldState)
  function bindWorldStateBridge() {
    if (typeof window === "undefined" || !window.ThaiHistoryWorldState || typeof window.ThaiHistoryWorldState.subscribe !== "function") return;
    window.ThaiHistoryWorldState.subscribe(function (snap, meta) {
      if (!meta) return;
      if (meta.reason === "walk") {
        scheduleWalkPresenceSync(WALK_SYNC_DEBOUNCE_MS);
      } else if (meta.reason === "city" || meta.reason === "room" || meta.reason === "greeting" || meta.reason === "party" || meta.reason === "activity") {
        // Cancel pending pre-travel walk debounce so old coordinates never overwrite the new zone
        if (rt.walkSyncTimer) {
          clearTimeout(rt.walkSyncTimer);
          rt.walkSyncTimer = null;
        }
        syncMyPresenceNow(true);
        if (meta.reason === "city" || meta.reason === "room") {
          if (rt.activeChannel === "city") {
            detachChatListener();
            attachChatListener();
          }
          try {
            var ra = window.ThaiHistoryRealAudio || window.THRealAudio;
            if (ra && typeof ra.transitionZoneAmbience === "function" && snap) {
              ra.transitionZoneAmbience({
                eraId: snap.eraId,
                cityId: snap.cityId,
                roomId: snap.roomId,
                indoor: snap.activity === "indoor"
              });
            }
          } catch (_) {}
        }
      }
    });
  }
  bindWorldStateBridge();

  function make35CharCode() {
    var bytes = new Uint8Array(16);
    var filled = false;
    try {
      var cryptoObj = (typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function")
        ? crypto
        : (typeof globalThis !== "undefined" && globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function" ? globalThis.crypto : null);
      if (cryptoObj) {
        cryptoObj.getRandomValues(bytes);
        filled = true;
      }
    } catch (_) {}
    if (!filled) {
      for (var i = 0; i < 16; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    var hex = "";
    for (var j = 0; j < 16; j++) {
      var h = bytes[j].toString(16).toUpperCase();
      hex += (h.length < 2 ? "0" + h : h);
    }
    return "GRP" + hex.slice(0, 32);
  }

  // --- PLAYER GOLD BRIDGE (FOR HARDENED MARKET & REWARDS) ---
  function getPlayerGold() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
        var lw = window.ThaiHistoryLivingWorld.getState();
        if (lw && typeof lw.gold === "number") return lw.gold;
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.gameState && typeof window.gameState.money === "number") {
        return window.gameState.money;
      }
    } catch (_) {}
    return 500; // Fallback in isolated unit tests without LivingWorld mounted
  }

  function adjustPlayerGold(delta) {
    var d = Math.round(Number(delta) || 0);
    if (!d) return getPlayerGold();
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.adjustGold === "function") {
        return window.ThaiHistoryLivingWorld.adjustGold(d);
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.gameState && typeof window.gameState.money === "number") {
        window.gameState.money = Math.max(0, window.gameState.money + d);
        return window.gameState.money;
      }
    } catch (_) {}
    return Math.max(0, getPlayerGold() + d);
  }

  function findOnlinePlayer(targetNameOrUid) {
    var q = String(targetNameOrUid || "").trim();
    if (!q) return null;
    var low = q.toLowerCase();
    return rt.players.find(function (p) {
      return (p.uid && p.uid === q) || (p.alias && String(p.alias).toLowerCase() === low);
    }) || null;
  }

  // --- PHASE 3.1: FRIENDS SYSTEM (REQUEST, ACCEPT/DECLINE, ONLINE STATUS, TRAVEL, MEET INVITE) ---
  function sendFriendRequest(targetNameOrUid) {
    var rl = checkRateLimit("friend_req", 1500);
    if (!rl.ok) return { ok: false, message: "ส่งคำขอเร็วเกินไป รอสักครู่" };
    var auth = getAuthContext();
    var target = findOnlinePlayer(targetNameOrUid);
    var targetUid = target ? target.uid : (friendUidMap[String(targetNameOrUid || "").trim().toLowerCase()] || "");
    var targetAlias = target ? sanitizeInput(target.alias, 40) : sanitizeInput(targetNameOrUid, 40);
    if (!targetAlias) {
      speak("กรุณาระบุชื่อผู้เล่นที่ต้องการส่งคำขอเป็นเพื่อน", "polite");
      return { ok: false, message: "ไม่พบชื่อผู้เล่น" };
    }
    if (targetUid && targetUid === auth.uid) {
      speak("ไม่สามารถส่งคำขอเป็นเพื่อนถึงตัวเองได้ครับ", "polite");
      return { ok: false, message: "ส่งถึงตัวเองไม่ได้" };
    }
    var db = getDb();
    if (db && auth.uid && targetUid) {
      var now = Date.now();
      db.ref("friend_requests/" + targetUid + "/" + auth.uid).set({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        ts: now
      }).catch(function () {});
      db.ref("player_inbox/" + targetUid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "friend_invite",
        text: "ส่งคำขอเป็นเพื่อนกับคุณ (กดรับคำขอในแท็บเพื่อนได้เลย)",
        ts: now
      }).catch(function () {});
    }
    sfx.menuSelect();
    var msg = targetUid
      ? ("ส่งคำขอเป็นเพื่อนไปยัง " + targetAlias + " แล้ว")
      : ("บันทึกคำขอถึง " + targetAlias + " (ผู้เล่นต้องออนไลน์เพื่อให้ระบบส่งคำขอแบบสด)");
    pushHistory("system", msg);
    speak(msg, "polite");
    return { ok: true, targetUid: targetUid, targetAlias: targetAlias, message: msg };
  }

  function acceptFriendRequest(fromUidOrAlias) {
    var q = String(fromUidOrAlias || "").trim();
    var req = rt.incomingFriendRequests.find(function (r) {
      return r.fromUid === q || (r.fromAlias && r.fromAlias.toLowerCase() === q.toLowerCase());
    });
    if (!req) {
      speak("ไม่พบคำขอเป็นเพื่อนรายการนี้แล้ว", "polite");
      return { ok: false, message: "ไม่พบคำขอ" };
    }
    addFriend(req.fromAlias, req.fromUid);
    rt.incomingFriendRequests = rt.incomingFriendRequests.filter(function (r) { return r.fromUid !== req.fromUid; });
    var auth = getAuthContext();
    var db = getDb();
    if (db && auth.uid) {
      db.ref("friend_requests/" + auth.uid + "/" + req.fromUid).remove().catch(function () {});
      if (req.fromUid) {
        db.ref("player_inbox/" + req.fromUid).push({
          fromUid: auth.uid,
          fromAlias: auth.alias,
          kind: "friend_invite",
          subkind: "friend_accept",
          text: "ตอบรับคำขอเป็นเพื่อนของคุณแล้ว!",
          ts: Date.now()
        }).catch(function () {});
      }
    }
    sfx.friendOnline();
    var msg = "ตอบรับ " + req.fromAlias + " เป็นเพื่อนเรียบร้อยแล้ว";
    pushHistory("system", msg);
    speak(msg, "assertive");
    emitUiEvent("friends", {});
    return { ok: true, friend: req.fromAlias, message: msg };
  }

  function declineFriendRequest(fromUidOrAlias) {
    var q = String(fromUidOrAlias || "").trim();
    var req = rt.incomingFriendRequests.find(function (r) {
      return r.fromUid === q || (r.fromAlias && r.fromAlias.toLowerCase() === q.toLowerCase());
    });
    if (!req) return { ok: false, message: "ไม่พบคำขอ" };
    rt.incomingFriendRequests = rt.incomingFriendRequests.filter(function (r) { return r.fromUid !== req.fromUid; });
    var auth = getAuthContext();
    var db = getDb();
    if (db && auth.uid && req.fromUid) {
      db.ref("friend_requests/" + auth.uid + "/" + req.fromUid).remove().catch(function () {});
    }
    sfx.menuBack();
    var msg = "ปฏิเสธคำขอเป็นเพื่อนจาก " + req.fromAlias + " แล้ว";
    speak(msg, "polite");
    emitUiEvent("friends", {});
    return { ok: true, message: msg };
  }

  function getFriendsWithStatus() {
    var now = Date.now();
    return friendList.map(function (alias) {
      var low = String(alias || "").toLowerCase();
      var mappedUid = friendUidMap[low] || "";
      var live = rt.players.find(function (p) {
        if (!p || (typeof p.ts === "number" && (now - p.ts) > PRESENCE_TTL_MS)) return false;
        return (mappedUid && p.uid === mappedUid) || (p.alias && String(p.alias).toLowerCase() === low);
      });
      if (live) {
        if (live.uid && !mappedUid) {
          friendUidMap[low] = live.uid;
          saveFriendListStorage();
        }
        var locLabel = formatPlayerLocation(live);
        return {
          alias: alias,
          name: alias,
          uid: live.uid || mappedUid,
          online: true,
          eraId: live.eraId || "sukhothai",
          eraName: live.eraName || "",
          cityId: live.cityId || "skt_capital",
          cityName: live.cityName || live.cityId || "เมืองสุโขทัย",
          roomId: live.roomId || "square",
          roomName: live.roomName || "ลานกลางเมือง",
          locationLabel: locLabel,
          locationText: locLabel,
          x: Number(live.x || 70),
          y: Number(live.y || 70)
        };
      }
      return {
        alias: alias,
        name: alias,
        uid: mappedUid,
        online: false,
        eraId: "",
        eraName: "",
        cityId: "",
        cityName: "",
        roomId: "",
        roomName: "",
        locationLabel: "ออฟไลน์",
        locationText: "ออฟไลน์",
        x: 0,
        y: 0
      };
    });
  }

  function travelToLocationDirect(loc, labelPrefix) {
    if (!loc || typeof loc !== "object") return { ok: false, message: "ไม่พบข้อมูลปลายทาง" };
    if (loc.locationHidden === true || loc.cityId === "hidden") {
      sfx.errorBuzz();
      var hidMsg = "ผู้เล่นคนนี้ตั้งค่าซ่อนตำแหน่งปัจจุบันไว้ ไม่สามารถเดินทางตามไปได้";
      speak(hidMsg, "polite");
      return { ok: false, locationHidden: true, message: hidMsg };
    }
    var targetEra = loc.eraId || "sukhothai";
    var targetCity = loc.cityId || "";
    var targetRoom = loc.roomId || "square";
    var tx = typeof loc.x === "number" ? loc.x : 50;
    var ty = typeof loc.y === "number" ? loc.y : 50;

    if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
      window.ThaiHistoryWorldState.update({
        eraId: targetEra,
        eraName: loc.eraName || undefined,
        cityId: targetCity || undefined,
        cityName: loc.cityName || undefined,
        roomId: targetRoom,
        roomName: loc.roomName || undefined,
        x: tx,
        y: ty,
        activity: "meeting_friend"
      }, { source: "audio_mmo", reason: "city" });
    }
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.syncToCanonicalLocation === "function") {
        window.ThaiHistoryLivingWorld.syncToCanonicalLocation({ eraId: targetEra, cityId: targetCity, roomId: targetRoom, x: tx, y: ty });
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.syncToCanonicalLocation === "function") {
        window.ThaiHistoryOnlineRPG.syncToCanonicalLocation({ eraId: targetEra, roomId: targetRoom });
      }
    } catch (_) {}
    syncMyPresenceNow(true);
    sfx.partyFanfare();
    var destText = formatPlayerLocation(loc);
    var msg = (labelPrefix || "เดินทางมาพบเพื่อนที่ ") + destText + " เรียบร้อยแล้ว!";
    pushHistory("system", msg);
    speak(msg, "assertive");
    return { ok: true, location: destText, message: msg };
  }

  function travelToFriend(friendNameOrUid) {
    var list = getFriendsWithStatus();
    var q = String(friendNameOrUid || "").trim().toLowerCase();
    var f = list.find(function (x) { return (x.uid && x.uid.toLowerCase() === q) || x.alias.toLowerCase() === q; });
    if (!f) {
      var liveP = findOnlinePlayer(friendNameOrUid);
      if (liveP) return travelToLocationDirect(liveP, "เดินทางไปหา " + liveP.alias + " ที่ ");
      speak("ไม่พบเพื่อนชื่อนี้", "polite");
      return { ok: false, message: "ไม่พบเพื่อน" };
    }
    if (!f.online) {
      speak(f.alias + " ออฟไลน์อยู่ในขณะนี้", "polite");
      return { ok: false, message: "เพื่อนออฟไลน์อยู่" };
    }
    if (f.locationHidden || f.cityId === "hidden") {
      var hMsg = f.alias + " ตั้งค่าซ่อนตำแหน่งปัจจุบันไว้";
      speak(hMsg, "polite");
      return { ok: false, locationHidden: true, message: hMsg };
    }
    return travelToLocationDirect(f, "เดินทางไปหาเพื่อน " + f.alias + " ที่ ");
  }

  function greetPlayer(targetNameOrUid) {
    var rl = checkRateLimit("greet_player", 1200);
    if (!rl.ok) return { ok: false, message: "ทักทายเร็วเกินไป รอสักครู่" };
    var target = findOnlinePlayer(targetNameOrUid);
    var targetAlias = target ? sanitizeInput(target.alias, 40) : sanitizeInput(targetNameOrUid, 40);
    if (!targetAlias) return { ok: false, message: "ไม่พบชื่อผู้เล่น" };
    var auth = getAuthContext();
    var st = getWorldSnapshot();
    var db = getDb();
    if (db && auth.uid && target && target.uid) {
      db.ref("player_inbox/" + target.uid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "greeting",
        text: "ยกมือไหว้ทักทายคุณจาก " + (hideLocationEnabled ? "ในโลกประวัติศาสตร์ไทย" : formatPlayerLocation(st)) + "!",
        ts: Date.now()
      }).catch(function () {});
    }
    sfx.friendOnline();
    var msg = "ส่งคำทักทายถึง " + targetAlias + " เรียบร้อยแล้ว";
    pushHistory("system", msg);
    speak(msg, "polite");
    return { ok: true, targetAlias: targetAlias, message: msg };
  }

  function challengePlayerToDuel(targetNameOrUid) {
    var rl = checkRateLimit("duel_challenge", 2000);
    if (!rl.ok) return { ok: false, message: "ส่งคำท้าดวลเร็วเกินไป รอสักครู่" };
    var target = findOnlinePlayer(targetNameOrUid);
    var targetUid = target && target.uid ? target.uid : sanitizeInput(targetNameOrUid, 64);
    var targetAlias = target ? sanitizeInput(target.alias, 40) : sanitizeInput(targetNameOrUid, 40);
    if (!targetAlias) return { ok: false, message: "ไม่พบชื่อผู้เล่น" };
    if (isVpsLive() && targetUid) {
      getVpsClient().challengePvp(targetUid);
      sfx.bossRoar();
      var vMsg = "ส่งคำท้าดวล PvP แบบเรียลไทม์ถึง " + targetAlias + " บนเซิร์ฟเวอร์หลักแล้ว";
      pushHistory("combat", vMsg);
      speak(vMsg, "assertive");
      return { ok: true, vps: true, targetUid: targetUid, targetAlias: targetAlias, message: vMsg };
    }
    var duelRes = createOrJoinPvpDuel();
    var auth = getAuthContext();
    var db = getDb();
    if (db && auth.uid && target && target.uid) {
      db.ref("player_inbox/" + target.uid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "greeting",
        subkind: "duel_invite",
        duelId: (duelRes && duelRes.duelId) || "",
        text: "ท้าคุณประลองฝีมือ PvP สดในลานประลอง! กดปุ่มลานประลอง PvP เพื่อรับคำท้าได้เลย",
        ts: Date.now()
      }).catch(function () {});
    }
    var msg = "ส่งคำท้าดวล PvP ถึง " + targetAlias + " แล้ว" + (duelRes && duelRes.message ? (" (" + duelRes.message + ")") : "");
    pushHistory("combat", msg);
    speak(msg, "assertive");
    return Object.assign({ ok: true, targetAlias: targetAlias, message: msg }, duelRes || {});
  }

  function acceptPvpDuel(duelId) {
    if (isVpsLive()) {
      var vps = getVpsClient();
      var pending = vps.getPendingDuel();
      var id = duelId || (pending && pending.duelId) || "";
      vps.acceptPvp(id);
      sfx.partyFanfare();
      var msg = "ส่งคำตอบรับการประลอง PvP บนเซิร์ฟเวอร์หลักแล้ว!";
      pushHistory("combat", msg);
      speak(msg, "assertive");
      return { ok: true, vps: true, duelId: id, message: msg };
    }
    return createOrJoinPvpDuel();
  }

  function strikePvpDuel() {
    if (isVpsLive()) {
      var vps = getVpsClient();
      var sent = vps.strikePvp();
      if (sent) {
        sfx.bossHit();
        return { ok: true, vps: true, message: "ออกอาวุธโจมตีคู่ประลอง PvP แล้ว" };
      }
    }
    var noMsg = "ยังไม่ได้อยู่ในการประลอง PvP บนเซิร์ฟเวอร์หลักครับ";
    speak(noMsg, "polite");
    return { ok: false, message: noMsg };
  }

  function inviteFriendToMeet(friendNameOrUid) {
    var rl = checkRateLimit("meet_invite", 2000);
    if (!rl.ok) return { ok: false, message: "ส่งคำชวนเร็วเกินไป รอสักครู่" };
    var target = findOnlinePlayer(friendNameOrUid);
    if (!target || !target.uid) {
      speak("ไม่พบเพื่อนออนไลน์ชื่อ " + sanitizeInput(friendNameOrUid, 40), "polite");
      return { ok: false, message: "เพื่อนไม่ได้ออนไลน์" };
    }
    var auth = getAuthContext();
    var st = getWorldSnapshot();
    var locText = formatPlayerLocation(st);
    var db = getDb();
    if (db && auth.uid) {
      db.ref("player_inbox/" + target.uid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "meet_invite",
        eraId: st.eraId,
        eraName: st.eraName,
        cityId: st.cityId,
        cityName: st.cityName,
        roomId: st.roomId,
        roomName: st.roomName,
        x: st.posX,
        y: st.posY,
        text: "ชวนคุณมาพบกันที่ " + locText,
        ts: Date.now()
      }).catch(function () {});
    }
    sfx.menuSelect();
    var msg = "ส่งคำชวนให้ " + target.alias + " มาพบกันที่ " + locText + " แล้ว";
    pushHistory("system", msg);
    speak(msg, "polite");
    return { ok: true, message: msg };
  }

  function acceptMeetInvite(inviteId) {
    var inv = rt.incomingMeetInvites.find(function (i) { return i.id === inviteId; }) || rt.incomingMeetInvites[0];
    if (!inv) { speak("ไม่พบคำชวนพบปะแล้ว", "polite"); return { ok: false }; }
    rt.incomingMeetInvites = rt.incomingMeetInvites.filter(function (i) { return i.id !== inv.id; });
    emitUiEvent("friends", {});
    return travelToLocationDirect(inv, "ตอบรับคำชวนของ " + inv.fromAlias + " เดินทางมาที่ ");
  }

  // --- PHASE 3.2: LIVE CO-OP PARTY (VPS PRIMARY, FIREBASE RTDB FALLBACK) ---
  function createBossParty(partyName) {
    if (isVpsLive()) {
      getVpsClient().createParty();
      sfx.partyFanfare();
      var vMsg = "กำลังสร้างปาร์ตี้แบบเรียลไทม์บนเซิร์ฟเวอร์หลัก...";
      pushHistory("system", vMsg);
      speak(vMsg, "assertive");
      return { ok: true, vps: true, message: vMsg };
    }
    var auth = getAuthContext();
    var name = sanitizeInput(partyName || ("ปาร์ตี้พิชิตบอสของ " + auth.alias), 80);
    var code = make35CharCode();
    var roomKey = "GRP_" + code;
    var hostUid = auth.uid || "local_host";
    var now = Date.now();
    var payload = {
      code: code,
      name: name,
      hostUid: hostUid,
      hostAlias: auth.alias,
      members: [auth.alias],
      ts: now
    };
    var partyDoc = {
      code: code,
      roomKey: roomKey,
      name: name,
      hostUid: hostUid,
      hostAlias: auth.alias,
      visibility: "public",
      missionId: "",
      members: {},
      ts: now,
      updatedAt: now
    };
    partyDoc.members[hostUid] = { uid: hostUid, alias: auth.alias, joinedAt: now };

    function commitCreatedParty(onlineDb) {
      rt.myPartyCode = roomKey;
      rt.myPartyData = partyDoc;
      if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
        window.ThaiHistoryWorldState.update({ partyCode: roomKey }, { source: "audio_mmo", reason: "party" });
      }
      if (onlineDb && auth.uid) {
        try { onlineDb.ref("public_rooms/" + roomKey).onDisconnect().remove().catch(function () {}); } catch (_) {}
        try { onlineDb.ref("parties/" + roomKey).onDisconnect().remove().catch(function () {}); } catch (_) {}
        attachPartyListeners(roomKey);
        syncMyPresenceNow(true);
      }
      sfx.partyFanfare();
      var msg = "ตั้งปาร์ตี้ \"" + name + "\" สำเร็จ! ชวนเพื่อนออนไลน์และรับโบนัส EXP +25% เมื่อตีบอสโลก";
      pushHistory("system", msg);
      speak(msg, "assertive");
      updateOnlineBadge();
      emitUiEvent("party", { party: partyDoc });
      return { ok: true, code: roomKey, name: name, message: msg };
    }

    var db = getDb();
    if (db && auth.uid) {
      var updates = {};
      updates["public_rooms/" + roomKey] = payload;
      updates["parties/" + roomKey] = partyDoc;
      var rootRef = db.ref();
      var writePromise = (rootRef && typeof rootRef.update === "function")
        ? rootRef.update(updates)
        : Promise.all([
            db.ref("public_rooms/" + roomKey).set(payload),
            db.ref("parties/" + roomKey).set(partyDoc)
          ]);
      return Promise.resolve(writePromise).then(function () {
        return commitCreatedParty(db);
      }).catch(function (err) {
        sfx.errorBuzz();
        var errCode = String((err && (err.code || err.message)) || "network_or_rules");
        var failMsg = "สร้างปาร์ตี้ไม่สำเร็จ ไม่สามารถบันทึกห้องขึ้นเซิร์ฟเวอร์ได้ (" + errCode + ") กรุณาลองใหม่อีกครั้ง";
        pushHistory("system", failMsg);
        speak(failMsg, "assertive");
        emitUiEvent("party", { party: rt.myPartyData || null, error: errCode });
        return { ok: false, error: errCode, message: failMsg };
      });
    }
    return commitCreatedParty(null);
  }

  function joinBossParty(roomKey, fallbackName) {
    if (isVpsLive() && roomKey) {
      getVpsClient().joinParty(roomKey);
      sfx.partyFanfare();
      var vMsg = "ส่งคำขอเข้าร่วมปาร์ตี้ " + sanitizeInput(roomKey, 40) + " บนเซิร์ฟเวอร์หลักแล้ว";
      pushHistory("system", vMsg);
      speak(vMsg, "assertive");
      return { ok: true, vps: true, code: roomKey, message: vMsg };
    }
    var found = rt.parties.find(function (p) { return p._key === roomKey; });
    if (!found && !fallbackName) { speak("ไม่พบปาร์ตี้นี้แล้ว", "polite"); return { ok: false }; }
    var auth = getAuthContext();
    var myUid = auth.uid || "local_member";
    rt.myPartyCode = roomKey;
    var pName = found ? found.name : sanitizeInput(fallbackName, 80);
    var hostAlias = found ? (found.hostAlias || "หัวหน้าทีม") : "หัวหน้าทีม";
    var db = getDb();
    if (db && auth.uid) {
      db.ref("parties/" + roomKey + "/members/" + auth.uid).set({
        uid: auth.uid,
        alias: auth.alias,
        joinedAt: Date.now()
      }).catch(function () {});
      attachPartyListeners(roomKey);
    } else {
      if (!rt.myPartyData) rt.myPartyData = { roomKey: roomKey, name: pName, hostAlias: hostAlias, members: {} };
      rt.myPartyData.members[myUid] = { uid: myUid, alias: auth.alias, joinedAt: Date.now() };
    }
    if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
      window.ThaiHistoryWorldState.update({ partyCode: roomKey }, { source: "audio_mmo", reason: "party" });
    }
    syncMyPresenceNow(true);
    sfx.partyFanfare();
    var msg = "เข้าร่วมปาร์ตี้ \"" + pName + "\" ของ " + hostAlias + " แล้ว (รับโบนัสตีบอส +25% EXP และคุยช่องปาร์ตี้ได้ทันที)";
    pushHistory("system", msg);
    speak(msg, "assertive");
    updateOnlineBadge();
    emitUiEvent("party", { party: rt.myPartyData });
    return { ok: true, code: roomKey, message: msg };
  }

  function leaveBossParty() {
    if (isVpsLive()) {
      getVpsClient().leaveParty();
      rt.myPartyCode = "";
      rt.myPartyData = null;
      if (rt.activeChannel === "party") {
        rt.activeChannel = "world";
      }
      sfx.menuBack();
      speak("ออกจากปาร์ตี้บนเซิร์ฟเวอร์หลักแล้ว", "polite");
      updateOnlineBadge();
      emitUiEvent("party", { party: null });
      return { ok: true, vps: true };
    }
    if (!rt.myPartyCode) { speak("คุณยังไม่ได้อยู่ในปาร์ตี้", "polite"); return { ok: false }; }
    var db = getDb();
    var auth = getAuthContext();
    var oldCode = rt.myPartyCode;
    var isHost = (rt.myPartyData && rt.myPartyData.hostUid === auth.uid) || rt.parties.some(function (p) { return p._key === oldCode && p.hostUid === auth.uid; });
    if (db && auth.uid) {
      if (isHost) {
        db.ref("public_rooms/" + oldCode).remove().catch(function () {});
        db.ref("parties/" + oldCode).remove().catch(function () {});
      } else {
        db.ref("parties/" + oldCode + "/members/" + auth.uid).remove().catch(function () {});
      }
    }
    detachPartyListeners();
    rt.myPartyCode = "";
    rt.myPartyData = null;
    if (rt.activeChannel === "party") {
      rt.activeChannel = "world";
      attachChatListener();
    }
    if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
      window.ThaiHistoryWorldState.update({ partyCode: "" }, { source: "audio_mmo", reason: "party" });
    }
    syncMyPresenceNow(true);
    sfx.menuBack();
    speak("ออกจากปาร์ตี้แล้ว", "polite");
    updateOnlineBadge();
    emitUiEvent("party", { party: null });
    return { ok: true };
  }

  function inviteFriendToParty(targetNameOrUid) {
    var rl = checkRateLimit("party_inv", 1500);
    if (!rl.ok) return { ok: false, message: "ส่งคำเชิญเร็วเกินไป รอสักครู่" };
    var target = findOnlinePlayer(targetNameOrUid);
    if (!target || !target.uid) {
      speak("ไม่พบเพื่อนออนไลน์ชื่อ " + sanitizeInput(targetNameOrUid, 40), "polite");
      return { ok: false, message: "ไม่พบเพื่อนออนไลน์" };
    }
    function sendInviteNow() {
      if (!rt.myPartyCode) {
        return { ok: false, message: "ไม่สามารถส่งคำเชิญได้ เนื่องจากยังสร้างปาร์ตี้ไม่สำเร็จ" };
      }
      var auth = getAuthContext();
      var pName = (rt.myPartyData && rt.myPartyData.name) || ("ปาร์ตี้ของ " + auth.alias);
      var db = getDb();
      if (db && auth.uid) {
        db.ref("player_inbox/" + target.uid).push({
          fromUid: auth.uid,
          fromAlias: auth.alias,
          kind: "party_invite",
          partyCode: rt.myPartyCode,
          partyName: pName,
          text: ("เชิญคุณเข้าร่วมปาร์ตี้ \"" + pName + "\"").slice(0, 240),
          ts: Date.now()
        }).catch(function () {});
      }
      sfx.menuSelect();
      var msg = "ส่งคำเชิญเข้าปาร์ตี้ให้ " + target.alias + " แล้ว";
      pushHistory("system", msg);
      speak(msg, "polite");
      return { ok: true, partyCode: rt.myPartyCode, message: msg };
    }
    if (!rt.myPartyCode) {
      var created = createBossParty();
      if (created && typeof created.then === "function") {
        return created.then(function (res) {
          if (!res || !res.ok) return res || { ok: false, message: "สร้างปาร์ตี้ไม่สำเร็จ" };
          return sendInviteNow();
        });
      }
    }
    return sendInviteNow();
  }

  function acceptPartyInvite(inviteId) {
    var inv = rt.incomingPartyInvites.find(function (i) { return i.id === inviteId; }) || rt.incomingPartyInvites[0];
    if (!inv || !inv.partyCode) { speak("ไม่พบคำเชิญปาร์ตี้แล้ว", "polite"); return { ok: false }; }
    rt.incomingPartyInvites = rt.incomingPartyInvites.filter(function (i) { return i.id !== inv.id; });
    emitUiEvent("party", {});
    return joinBossParty(inv.partyCode, inv.partyName || ("ปาร์ตี้ของ " + inv.fromAlias));
  }

  function declinePartyInvite(inviteId) {
    var inv = rt.incomingPartyInvites.find(function (i) { return i.id === inviteId; }) || rt.incomingPartyInvites[0];
    if (!inv) return { ok: false };
    rt.incomingPartyInvites = rt.incomingPartyInvites.filter(function (i) { return i.id !== inv.id; });
    sfx.menuBack();
    speak("ปฏิเสธคำเชิญเข้าปาร์ตี้ของ " + inv.fromAlias + " แล้ว", "polite");
    emitUiEvent("party", {});
    return { ok: true };
  }

  function getPartyMembers() {
    if (!rt.myPartyCode) return [];
    var now = Date.now();
    var hostUid = (rt.myPartyData && rt.myPartyData.hostUid) || "";
    var raw = [];
    var map = (rt.myPartyData && rt.myPartyData.members && typeof rt.myPartyData.members === "object") ? rt.myPartyData.members : null;
    if (map && !Array.isArray(map)) {
      raw = Object.keys(map).map(function (uid) { return map[uid]; }).filter(function (m) { return m && m.alias; });
    } else {
      raw = rt.players.filter(function (p) { return p.party === rt.myPartyCode; }).map(function (p) { return { uid: p.uid, alias: p.alias }; });
    }
    if (!raw.length) {
      var auth = getAuthContext();
      raw = [{ uid: auth.uid || "local", alias: auth.alias }];
    }
    return raw.map(function (m) {
      var live = rt.players.find(function (p) {
        return p && p.uid === m.uid && (typeof p.ts !== "number" || (now - p.ts) <= PRESENCE_TTL_MS);
      });
      var loc = live ? formatPlayerLocation(live) : "ออฟไลน์";
      return {
        uid: m.uid,
        alias: m.alias,
        isHost: !!(hostUid && m.uid === hostUid),
        online: !!live,
        locationLabel: loc,
        locationText: loc
      };
    });
  }

  function openPartyCoopDetective(explicitCode) {
    function openNow() {
      var code = String(explicitCode || (rt.myPartyData && rt.myPartyData.detectiveCode) || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (code.length !== 6) {
        if (typeof window !== "undefined" && window.ThaiHistoryDetective && typeof window.ThaiHistoryDetective.generateCode === "function") {
          code = window.ThaiHistoryDetective.generateCode();
        } else {
          var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          code = "";
          for (var i = 0; i < 6; i++) code += abc[Math.floor(Math.random() * abc.length)];
        }
      }
      if (rt.myPartyData) rt.myPartyData.detectiveCode = code;
      var db = getDb();
      var auth = getAuthContext();
      if (db && auth.uid && rt.myPartyCode) {
        db.ref("parties/" + rt.myPartyCode + "/detectiveCode").set(code).catch(function () {});
      }
      sendPartyChat("เปิดห้องสืบคดีประวัติศาสตร์ร่วมกัน รหัสห้อง " + code + " กดปุ่มเข้าห้องสืบคดีปาร์ตี้ได้เลย!");
      if (typeof window !== "undefined" && window.ThaiHistoryDetective && typeof window.ThaiHistoryDetective.openWithCode === "function") {
        try {
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") {
            window.ThaiHistoryLivingWorld.closeWorld();
          }
        } catch (_) {}
        window.ThaiHistoryDetective.openWithCode(code, true);
      }
      var msg = "เชื่อมห้องสืบคดีประวัติศาสตร์ปาร์ตี้ รหัส " + code + " เรียบร้อยแล้ว";
      speak(msg, "assertive");
      return { ok: true, code: code, message: msg };
    }
    if (!rt.myPartyCode) {
      var created = createBossParty();
      if (created && typeof created.then === "function") {
        return created.then(function (res) {
          if (!res || !res.ok) return res || { ok: false, message: "สร้างปาร์ตี้ไม่สำเร็จ" };
          return openNow();
        });
      }
    }
    return openNow();
  }

  // --- PHASE 4.1: LIVE CROSS-PLAYER MARKET (VPS SQLITE ESCROW PRIMARY, FIREBASE FALLBACK) ---
  function browseMarket(limit) {
    if (isVpsLive()) {
      getVpsClient().browseMarket(limit || 40);
      return { ok: true, vps: true, listings: rt.marketListings.slice() };
    }
    return { ok: true, vps: false, listings: rt.marketListings.slice() };
  }

  function listItemOnMarket(itemId, itemName, price, qty) {
    var p = Math.max(5, Math.min(500000, Math.floor(Number(price || 100))));
    var q = Math.max(1, Math.min(99, Math.floor(Number(qty || 1))));
    var cleanItemId = sanitizeInput(itemId || "relic_jade", 40);
    var cleanItemName = sanitizeInput(itemName || "ของดีประจำยุค", 60);
    if (isVpsLive()) {
      getVpsClient().listMarketItem(cleanItemId, cleanItemName, q, p);
      sfx.coins();
      var vMsg = "ส่งคำสั่งลงขาย " + cleanItemName + " จำนวน " + q + " ชิ้น ราคา " + p + " เหรียญ บนตลาดเซิร์ฟเวอร์หลักแล้ว";
      pushHistory("system", vMsg);
      speak(vMsg, "assertive");
      return { ok: true, vps: true, message: vMsg };
    }
    var auth = getAuthContext();
    var id = "mkt_" + Date.now() + "_" + Math.floor(Math.random() * 999);
    var payload = {
      sellerAlias: auth.alias,
      sellerUid: auth.uid || "local",
      sellerAcctKey: auth.acctKey,
      itemId: cleanItemId,
      itemName: cleanItemName,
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

  function cancelMarketListing(listingId) {
    var cleanId = String(listingId || "").trim();
    if (!cleanId) return { ok: false, message: "ไม่พบรหัสรายการสินค้า" };
    if (isVpsLive()) {
      getVpsClient().cancelMarketListing(cleanId);
      sfx.menuBack();
      var vMsg = "ส่งคำสั่งยกเลิกรายการขายบนเซิร์ฟเวอร์หลักแล้ว";
      pushHistory("system", vMsg);
      speak(vMsg, "polite");
      return { ok: true, vps: true, cancelled: true, message: vMsg };
    }
    return buyMarketListing(cleanId);
  }

  function buyMarketListing(listingId) {
    var auth = getAuthContext();
    if (isVpsLive()) {
      var vpsItem = rt.marketListings.find(function (x) { return x && (x._id === listingId || x.id === listingId); });
      if (vpsItem && vpsItem.sellerUid && auth.uid && vpsItem.sellerUid === auth.uid) {
        return cancelMarketListing(listingId);
      }
      getVpsClient().buyMarketListing(listingId);
      sfx.coins();
      var vBuyMsg = "ส่งคำสั่งซื้อสินค้าบนตลาดเซิร์ฟเวอร์หลักแล้ว กรุณารอการยืนยันยอดทอง...";
      pushHistory("system", vBuyMsg);
      speak(vBuyMsg, "assertive");
      return { ok: true, vps: true, listingId: listingId, message: vBuyMsg };
    }
    var item = rt.marketListings.find(function (x) { return x._id === listingId; });
    if (!item || item.status !== "open") {
      speak("สินค้านี้ถูกซื้อไปแล้วหรือไม่พร้อมขาย", "polite");
      return { ok: false, alreadySold: true, message: "สินค้านี้ถูกซื้อไปแล้ว" };
    }
    if (rt.pendingMarketTx[listingId]) {
      speak("กำลังตรวจสอบรายการซื้อนี้อยู่ กรุณารอสักครู่", "polite");
      return { ok: false, pending: true, message: "กำลังทำรายการอยู่" };
    }
    if (item.sellerUid === auth.uid) {
      var dbC = getDb();
      if (dbC && auth.uid) dbC.ref("online_market/" + listingId).remove().catch(function () {});
      rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== listingId; });
      sfx.menuBack();
      speak("ยกเลิกรายการขาย " + item.itemName + " ของคุณแล้ว", "polite");
      return { ok: true, cancelled: true };
    }
    var price = Math.max(0, Number(item.price || 0));
    var myGold = getPlayerGold();
    if (myGold < price) {
      sfx.errorBuzz();
      var lowGold = "เหรียญไม่พอซื้อ " + item.itemName + " (ต้องการ " + price + " เหรียญ แต่คุณมี " + myGold + " เหรียญ)";
      speak(lowGold, "assertive");
      return { ok: false, insufficientGold: true, message: lowGold };
    }
    var db = getDb();
    if (db && auth.uid) {
      rt.pendingMarketTx[listingId] = true;
      var ref = db.ref("online_market/" + listingId);
      if (typeof ref.transaction === "function") {
        ref.transaction(function (current) {
          if (!current) return current;
          if (current.status !== "open" || current.buyerUid || current.sellerUid === auth.uid) {
            return; // Abort transaction: already sold or invalid!
          }
          return Object.assign({}, current, {
            status: "sold",
            buyerUid: auth.uid,
            buyerAlias: auth.alias,
            soldAt: Date.now()
          });
        }, function (err, committed) {
          delete rt.pendingMarketTx[listingId];
          if (err || !committed) {
            sfx.errorBuzz();
            var failMsg = "ขออภัย สินค้า " + item.itemName + " มีผู้เล่นอื่นซื้อตัดหน้าไปแล้ว ระบบไม่หักเหรียญของคุณ";
            pushHistory("system", failMsg);
            speak(failMsg, "assertive");
            return;
          }
          adjustPlayerGold(-price);
          rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== listingId; });
          sfx.coins();
          var okMsg = "บันทึกรายการซื้อ " + item.itemName + " จาก " + item.sellerAlias + " ราคา " + price + " เหรียญเรียบร้อยแล้ว (โหมดฝึกซ้อม: ระบบโอนเงินให้ผู้ขายข้ามบัญชีถูกพักไว้ชั่วคราวระหว่างรอตัวกลางตรวจสอบธุรกรรมฝั่งเซิร์ฟเวอร์)";
          pushHistory("system", okMsg);
          speak(okMsg, "assertive");
        });
        return { ok: true, pendingTransaction: true, message: "กำลังยืนยันการซื้อ " + item.itemName + " แบบป้องกันซื้อซ้ำ..." };
      }
      delete rt.pendingMarketTx[listingId];
    }
    // Offline / unit-test atomic lock
    item.status = "sold";
    item.buyerUid = auth.uid || "local_buyer";
    adjustPlayerGold(-price);
    rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== listingId; });
    sfx.coins();
    var msg = "บันทึกรายการซื้อ " + item.itemName + " จาก " + item.sellerAlias + " ราคา " + price + " เหรียญในโหมดฝึกซ้อมแล้ว (ระบบโอนเงินข้ามผู้เล่นถูกพักไว้ชั่วคราวระหว่างรอตัวกลางตรวจสอบธุรกรรมฝั่งเซิร์ฟเวอร์)";
    pushHistory("system", msg);
    speak(msg, "assertive");
    return { ok: true, message: msg };
  }

  // --- PHASE 4.1: HARDENED LIVE PVP DUEL ARENA (/pvp_duels with Anti-Double-Duel & Atomic Transaction) ---
  function findMyActiveDuel(uid) {
    var myId = uid || "local";
    return rt.duels.find(function (d) {
      if (!d || (d.status !== "waiting" && d.status !== "active")) return false;
      return d.hostUid === myId || d.guestUid === myId;
    }) || null;
  }

  function isHostCurrentlyOnline(hostUid) {
    if (!hostUid || hostUid === "local") return true;
    var db = getDb();
    if (!db && rt.players.length === 0) return true; // Isolated offline test mode
    var now = Date.now();
    return rt.players.some(function (p) {
      return p && p.uid === hostUid && (!p.ts || (now - p.ts) <= PRESENCE_TTL_MS);
    });
  }

  function cancelOrLeavePvpDuel() {
    var auth = getAuthContext();
    var myDuel = findMyActiveDuel(auth.uid);
    if (!myDuel) { speak("คุณยังไม่ได้อยู่ในห้องดวล PvP", "polite"); return { ok: false }; }
    var db = getDb();
    if (db && auth.uid && myDuel.hostUid === auth.uid && myDuel.status === "waiting") {
      db.ref("pvp_duels/" + myDuel._id).remove().catch(function () {});
    }
    rt.duels = rt.duels.filter(function (d) { return d._id !== myDuel._id; });
    sfx.menuBack();
    var msg = "ยกเลิกห้องดวล PvP แล้ว";
    speak(msg, "polite");
    return { ok: true, message: msg };
  }

  function createOrJoinPvpDuel() {
    var auth = getAuthContext();
    var myId = auth.uid || "local";
    var existingMine = findMyActiveDuel(myId);
    if (existingMine) {
      sfx.errorBuzz();
      var busyMsg = "คุณมีห้องดวล PvP ค้างอยู่แล้ว (" + (existingMine.status === "active" ? "กำลังดวลอยู่" : "รอผู้ท้าชิง") + ") ไม่สามารถเปิดหรือรับคำท้าซ้อนได้";
      speak(busyMsg, "assertive");
      return { ok: false, alreadyInDuel: true, duelId: existingMine._id, message: busyMsg };
    }
    if (rt.pendingDuelTx) {
      return { ok: false, pending: true, message: "กำลังเชื่อมต่อห้องดวลอยู่ กรุณารอสักครู่" };
    }
    var db = getDb();
    var openDuel = rt.duels.find(function (d) {
      return d && d.status === "waiting" && d.hostUid !== myId && !d.guestUid && isHostCurrentlyOnline(d.hostUid);
    });
    if (openDuel) {
      if (db && auth.uid) {
        var dRef = db.ref("pvp_duels/" + openDuel._id);
        if (typeof dRef.transaction === "function") {
          rt.pendingDuelTx = true;
          dRef.transaction(function (cur) {
            if (!cur) return cur;
            if (cur.status !== "waiting" || cur.guestUid || cur.hostUid === auth.uid) {
              return; // Abort: someone else already joined!
            }
            return Object.assign({}, cur, {
              status: "active",
              guestUid: auth.uid,
              guestAlias: auth.alias,
              guestHp: 200,
              turnUid: cur.hostUid,
              updatedAt: Math.max(Date.now(), Number(cur.updatedAt || 0) + 10)
            });
          }, function (err, committed) {
            rt.pendingDuelTx = false;
            if (err || !committed) {
              sfx.errorBuzz();
              speak("ห้องดวลนี้มีผู้เล่นอื่นเข้าร่วมตัดหน้าไปแล้ว กรุณากดลองใหม่อีกครั้ง", "assertive");
              return;
            }
            sfx.bossRoar();
            var jOk = "เข้าร่วมดวลสด PvP กับ " + (openDuel.hostAlias || "คู่ต่อสู้") + " สำเร็จ!";
            pushHistory("combat", jOk);
            speak(jOk, "assertive");
          });
          return { ok: true, joined: true, pendingTransaction: true, duelId: openDuel._id, message: "กำลังยืนยันเข้าดวล PvP แบบป้องกันดวลซ้อน..." };
        }
      }
      openDuel.status = "active";
      openDuel.guestUid = myId;
      openDuel.guestAlias = auth.alias;
      openDuel.guestHp = 200;
      sfx.bossRoar();
      var jMsg = "เข้าร่วมดวลสด PvP กับ " + (openDuel.hostAlias || "คู่ต่อสู้") + " แล้ว!";
      pushHistory("combat", jMsg);
      speak(jMsg, "assertive");
      return { ok: true, joined: true, duelId: openDuel._id, message: jMsg };
    }
    var duelId = "duel_" + Date.now();
    var payload = {
      id: duelId,
      hostUid: myId,
      hostAlias: auth.alias,
      hostHp: 200,
      turnUid: myId,
      status: "waiting",
      updatedAt: Date.now()
    };
    if (db && auth.uid) {
      var newRef = db.ref("pvp_duels/" + duelId);
      try { newRef.onDisconnect().remove().catch(function () {}); } catch (_) {}
      newRef.set(payload).catch(function () {});
    }
    rt.duels.unshift(Object.assign({ _id: duelId }, payload));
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

  // --- LIVE GIFT SENDING (VPS SERVER-AUTHORITATIVE SQLITE ESCROW, PAUSED IN OFFLINE/SPARK FALLBACK) ---
  function sendGiftToPlayer(targetName, amount, note) {
    if (isVpsLive()) {
      var target = findOnlinePlayer(targetName);
      var targetUid = target && target.uid ? target.uid : sanitizeInput(targetName, 64);
      var targetLabel = target && target.alias ? target.alias : sanitizeInput(targetName, 40);
      var amt = Math.max(1, Math.min(100000, Math.floor(Number(amount || 10))));
      if (!targetUid) {
        var noTarget = "กรุณาระบุชื่อหรือรหัสผู้รับของขวัญครับ";
        speak(noTarget, "polite");
        return { ok: false, message: noTarget };
      }
      getVpsClient().giftGold(targetUid, amt, sanitizeInput(note || "ของขวัญมิตรภาพ", 120));
      sfx.coins();
      var vMsg = "ส่งคำสั่งโอนของขวัญ " + amt + " เหรียญ ให้ " + targetLabel + " ผ่านเซิร์ฟเวอร์หลักแล้ว";
      pushHistory("system", vMsg);
      speak(vMsg, "assertive");
      return { ok: true, vps: true, targetUid: targetUid, amount: amt, message: vMsg };
    }
    var msg = "ระบบโอนเงินหรือส่งของขวัญข้ามผู้เล่นถูกพักไว้ชั่วคราวระหว่างรอตัวกลางตรวจสอบธุรกรรมฝั่งเซิร์ฟเวอร์ จึงยังไม่มีการหักหรือโอนเหรียญครับ";
    sfx.errorBuzz();
    pushHistory("system", msg);
    speak(msg, "assertive");
    return { ok: false, paused: true, reason: "server_escrow_pending", message: msg };
  }

  function normalizeVpsPlayer(p) {
    if (!p || !p.uid) return null;
    return {
      uid: String(p.uid),
      alias: sanitizeInput(p.displayName || p.alias || "นักเดินทาง", 40),
      eraId: String(p.eraId || "sukhothai"),
      cityId: String(p.cityId || "sukhothai_city"),
      roomId: String(p.roomId || "town_square"),
      x: Number(p.x || 0),
      y: Number(p.y || 0),
      level: Number(p.level || 1),
      locationHidden: Boolean(p.locationHidden),
      ts: Date.now(),
      source: "vps"
    };
  }

  function normalizeVpsListing(it) {
    if (!it) return null;
    var lid = String(it.id || it._id || "");
    if (!lid) return null;
    return {
      _id: lid,
      id: lid,
      itemId: String(it.itemId || ""),
      itemName: sanitizeInput(it.itemName || "ไอเทมประวัติศาสตร์", 80),
      qty: Number(it.qty || 1),
      price: Number(it.priceGold || it.price || 0),
      priceGold: Number(it.priceGold || it.price || 0),
      sellerUid: String(it.sellerUid || ""),
      sellerAlias: sanitizeInput(it.sellerName || it.sellerAlias || "ผู้ขาย", 40),
      status: String(it.status || "open"),
      ts: Number(it.createdAt || it.ts || Date.now()),
      source: "vps"
    };
  }

  var recentZoneCueTs = Object.create(null);
  function shouldAnnounceZoneCue(key) {
    var now = Date.now();
    var prev = recentZoneCueTs[key] || 0;
    if (now - prev < 1500) return false;
    recentZoneCueTs[key] = now;
    return true;
  }

  function showLiveAdminBroadcastBanner(message, severity) {
    var clean = sanitizeInput(message || "", 320);
    if (!clean) return;
    if (typeof document !== "undefined") {
      var banner = document.getElementById("global-broadcast-banner");
      var textEl = document.getElementById("global-broadcast-text");
      var prefix = severity === "warning" ? "[แจ้งเตือนด่วนจากผู้ดูแล] " : (severity === "event" ? "[ประกาศกิจกรรมพิเศษ] " : "[ประกาศจากผู้ดูแลเซิร์ฟเวอร์] ");
      if (textEl) {
        textEl.textContent = prefix + clean;
      } else if (banner) {
        banner.textContent = prefix + clean;
      }
      if (banner) {
        banner.classList.remove("hidden");
        banner.removeAttribute("hidden");
      }
    }
  }

  function bindVpsBridge() {
    var vps = getVpsClient();
    if (!vps || typeof vps.subscribe !== "function" || vpsBridgeUnsub) return;
    vpsBridgeUnsub = vps.subscribe(function (evType, payload, snap) {
      var auth = getAuthContext();
      var myUid = (snap && snap.player && snap.player.uid) || auth.uid || "";

      if (evType === "auth_ok" || evType === "zone_changed") {
        if (snap && Array.isArray(snap.roomPlayers)) {
          rt.players = snap.roomPlayers.map(normalizeVpsPlayer).filter(Boolean);
          updateOnlineBadge();
        }
        if (snap && snap.boss) {
          rt.worldBoss = Object.assign({}, snap.boss);
          emitUiEvent("boss", { boss: rt.worldBoss });
        }
        if (snap && snap.party) {
          rt.myPartyCode = snap.party.id || "";
          rt.myPartyData = snap.party;
          emitUiEvent("party", { party: snap.party });
        }
        if (snap && snap.guild) {
          rt.myGuild = snap.guild;
          emitUiEvent("guild", { guild: snap.guild });
        }
        if (evType === "auth_ok") {
          rt.mode = "vps";
          sfx.friendOnline();
          var unreadCount = Number((payload && payload.unreadMailCount) || (snap && snap.unreadMailCount) || 0);
          var cMsg = "เชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักสำเร็จ พร้อมเล่นร่วมกับผู้เล่นจริงแบบเรียลไทม์แล้ว" +
            (unreadCount > 0 ? (" คุณมีจดหมายยังไม่ได้อ่าน " + unreadCount + " ฉบับ") : "");
          pushHistory("system", cMsg);
          speak(cMsg, "polite");
        }
        return;
      }

      if ((evType === "player_joined" || evType === "player_joined_zone") && payload && payload.player) {
        var np = normalizeVpsPlayer(payload.player);
        if (np) {
          rt.players = rt.players.filter(function (x) { return x.uid !== np.uid; });
          rt.players.push(np);
          updateOnlineBadge();
          if (np.uid !== myUid && shouldAnnounceZoneCue("join:" + np.uid)) {
            var stJ = getWorldSnapshot();
            var dx = Number(np.x || 0) - Number(stJ.posX || stJ.x || 0);
            var pan = Math.max(-0.9, Math.min(0.9, dx / 25));
            playSpatialPlayerCue("join", pan);
            var jLine = np.alias + " เดินเข้ามาในโซนเดียวกับคุณแล้ว (" + describePanDirectionThai(pan) + ")";
            pushHistory("system", jLine);
            speak(jLine, "polite");
            emitUiEvent("zone_presence", { action: "joined", player: np });
          }
        }
        return;
      }

      if ((evType === "player_left" || evType === "player_left_zone") && payload && payload.uid) {
        var leftName = payload.displayName || (payload.player && payload.player.displayName) || "ผู้เล่น";
        rt.players = rt.players.filter(function (x) { return x.uid !== payload.uid; });
        updateOnlineBadge();
        if (payload.uid !== myUid && shouldAnnounceZoneCue("leave:" + payload.uid)) {
          playSpatialPlayerCue("leave", 0);
          var lLine = sanitizeInput(leftName, 40) + " เดินออกจากโซนนี้แล้ว";
          pushHistory("system", lLine);
          speak(lLine, "polite");
          emitUiEvent("zone_presence", { action: "left", uid: payload.uid, displayName: leftName });
        }
        return;
      }

      if (evType === "player_moved" && payload && payload.uid) {
        for (var mi = 0; mi < rt.players.length; mi++) {
          if (rt.players[mi].uid === payload.uid) {
            rt.players[mi].x = Number(payload.x || 0);
            rt.players[mi].y = Number(payload.y || 0);
            break;
          }
        }
        if (payload.uid !== myUid) {
          var mySt = getWorldSnapshot();
          var mvDx = Number(payload.x || 0) - Number(mySt.posX || mySt.x || 0);
          var mvDy = Number(payload.y || 0) - Number(mySt.posY || mySt.y || 0);
          playSpatialPresenceCue(mvDx, mvDy, "player_step", "pm:" + payload.uid);
        }
        return;
      }

      if (evType === "chat_message" && payload) {
        var fromName = sanitizeInput(payload.displayName || "นักเดินทาง", 40);
        if (isPlayerMuted(fromName, payload.fromUid)) return;
        var safeMsg = sanitizeInput(payload.message || "", 240);
        var ch = payload.channel || "world";
        var line = "[" + getChannelLabel(ch) + "] " + fromName + ": " + safeMsg;
        recordChatMessage(ch, { alias: fromName, text: safeMsg, ts: Number(payload.ts || Date.now()), uid: payload.fromUid || "", formatted: line });
        pushHistory(ch === "whisper" ? "whisper" : "chat", line);
        if (!myUid || payload.fromUid !== myUid) {
          if (chatSoundEnabled) {
            if (ch === "whisper") sfx.whisperPing();
            else sfx.chatPing();
          }
          speak(line, "polite");
        }
        return;
      }

      if (evType === "moderation_updated" && payload) {
        if (Array.isArray(payload.muted)) mutedPlayers = payload.muted.map(function (x) { return String(x).toLowerCase(); });
        if (Array.isArray(payload.blocked)) blockedPlayers = payload.blocked.map(function (x) { return String(x).toLowerCase(); });
        emitUiEvent("settings", { muted: mutedPlayers.slice(), blocked: blockedPlayers.slice() });
        return;
      }

      if (evType === "economy_update" && payload) {
        var delta = Number(payload.delta != null ? payload.delta : (payload.deltaGold || 0));
        var goldNow = Number(payload.gold || 0);
        var eMsg = "";
        if (payload.reason === "gift_received") {
          sfx.coins();
          eMsg = "ได้รับของขวัญทองคำ +" + Math.abs(delta) + " เหรียญ! ยอดทองปัจจุบัน " + goldNow + " เหรียญ";
        } else if (payload.reason === "gift_sent") {
          sfx.coins();
          eMsg = "โอนของขวัญทองคำ " + Math.abs(delta) + " เหรียญสำเร็จ คงเหลือ " + goldNow + " เหรียญ";
        } else if (payload.reason === "market_sale") {
          sfx.coins();
          eMsg = "ขายสินค้าในตลาดได้แล้ว! รับ +" + Math.abs(delta) + " เหรียญ ยอดทองปัจจุบัน " + goldNow + " เหรียญ";
        } else if (payload.reason === "world_boss_reward") {
          sfx.partyFanfare();
          eMsg = "พิชิตบอสโลกสำเร็จ! รับรางวัล +" + Math.abs(delta) + " เหรียญ ยอดทองปัจจุบัน " + goldNow + " เหรียญ";
        } else if (payload.reason === "pvp_victory") {
          sfx.partyFanfare();
          eMsg = "ชนะการประลอง PvP! รับรางวัล +" + Math.abs(delta) + " เหรียญ ยอดทองปัจจุบัน " + goldNow + " เหรียญ";
        }
        if (eMsg) {
          pushHistory("system", eMsg);
          speak(eMsg, "assertive");
        }
        emitUiEvent("economy", payload);
        return;
      }

      if (evType === "market_listings" && payload && Array.isArray(payload.listings)) {
        rt.marketListings = payload.listings.map(normalizeVpsListing).filter(Boolean);
        emitUiEvent("market", { listings: rt.marketListings.slice() });
        return;
      }

      if (evType === "market_listed" && payload && payload.listing) {
        var normL = normalizeVpsListing(payload.listing);
        if (normL) {
          rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== normL._id; });
          rt.marketListings.unshift(normL);
        }
        emitUiEvent("market", { listings: rt.marketListings.slice() });
        return;
      }

      if (evType === "market_cancelled" && payload) {
        var cId = (payload.listing && payload.listing.id) || payload.listingId || "";
        if (cId) rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== cId; });
        sfx.menuBack();
        speak("ยกเลิกรายการขายในตลาดเรียบร้อยแล้ว", "polite");
        emitUiEvent("market", { listings: rt.marketListings.slice() });
        return;
      }

      if (evType === "market_purchased" && payload) {
        var bId = (payload.receipt && payload.receipt.listingId) || payload.listingId || "";
        if (bId) rt.marketListings = rt.marketListings.filter(function (x) { return x._id !== bId; });
        sfx.coins();
        var boughtName = sanitizeInput((payload.receipt && payload.receipt.itemName) || payload.itemName || "สินค้า", 60);
        var pMsg = "ซื้อ " + boughtName + " จากตลาดสำเร็จ! ยอดทองคงเหลือ " + Number(payload.gold || 0) + " เหรียญ";
        pushHistory("system", pMsg);
        speak(pMsg, "assertive");
        emitUiEvent("market", { listings: rt.marketListings.slice() });
        return;
      }

      if (evType === "party_update" && payload && payload.party) {
        rt.myPartyCode = payload.party.id || "";
        rt.myPartyData = payload.party;
        sfx.partyFanfare();
        var memCount = Array.isArray(payload.party.members) ? payload.party.members.length : 1;
        var pLine = payload.reason === "created"
          ? ("สร้างปาร์ตี้รหัส " + rt.myPartyCode + " สำเร็จแล้ว (สมาชิก " + memCount + " คน)")
          : ("อัปเดตปาร์ตี้ " + rt.myPartyCode + " ตอนนี้มีสมาชิก " + memCount + " คน");
        pushHistory("system", pLine);
        speak(pLine, "assertive");
        updateOnlineBadge();
        emitUiEvent("party", { party: payload.party });
        return;
      }

      if (evType === "party_left") {
        rt.myPartyCode = "";
        rt.myPartyData = null;
        if (rt.activeChannel === "party") rt.activeChannel = "world";
        updateOnlineBadge();
        emitUiEvent("party", { party: null });
        return;
      }

      if (evType === "boss_damaged" && payload) {
        if (snap && snap.boss) rt.worldBoss = Object.assign({}, snap.boss);
        var atkName = sanitizeInput(payload.attackerName || "นักรบ", 40);
        var bLine = atkName + " โจมตีบอสโลก " + Number(payload.damage || 0) + " หน่วย (เหลือพลัง " + Number(payload.hp || 0) + "/" + Number(payload.maxHp || 0) + ")";
        if (payload.attackerUid === myUid) sfx.bossHit();
        pushHistory("combat", bLine);
        speak(bLine, payload.attackerUid === myUid ? "assertive" : "polite");
        emitUiEvent("boss", { boss: rt.worldBoss });
        return;
      }

      if (evType === "boss_respawned" && payload && payload.boss) {
        rt.worldBoss = Object.assign({}, payload.boss);
        sfx.bossRoar();
        var rLine = "บอสโลกตัวใหม่ " + sanitizeInput(payload.boss.name || "บอสโลก", 60) + " ปรากฏตัวแล้ว พลัง " + Number(payload.boss.hp || 0) + "/" + Number(payload.boss.maxHp || 0);
        pushHistory("combat", rLine);
        speak(rLine, "assertive");
        emitUiEvent("boss", { boss: rt.worldBoss });
        return;
      }

      if (evType === "pvp_challenged" && payload) {
        sfx.bossRoar();
        var chLine = sanitizeInput(payload.challengerName || "นักรบ", 40) + " ท้าประลอง PvP กับคุณ! กดรับคำท้าได้เลย";
        pushHistory("combat", chLine);
        speak(chLine, "assertive");
        emitUiEvent("pvp", { pendingDuel: payload });
        return;
      }

      if (evType === "pvp_started" && payload) {
        sfx.partyFanfare();
        var myTurn = Boolean(myUid && payload.turnUid === myUid);
        var sLine = "เริ่มการประลอง PvP สดแล้ว! " + (myTurn ? "ถึงตาคุณ กดปุ่ม A เพื่อโจมตี!" : "รอคู่ต่อสู้ออกอาวุธ");
        pushHistory("combat", sLine);
        speak(sLine, "assertive");
        emitUiEvent("pvp", { activeDuel: payload });
        return;
      }

      if (evType === "pvp_strike_result" && payload) {
        sfx.bossHit();
        var nextIsMe = Boolean(myUid && payload.nextTurnUid === myUid);
        var atkLabel = vps.getPlayerNameByUid(payload.attackerUid);
        var srLine = atkLabel + " โจมตี PvP สร้างความเสียหาย " + Number(payload.damage || 0) + " หน่วย " + (nextIsMe ? "ถึงตาคุณโจมตีแล้ว!" : "รอคู่ต่อสู้");
        pushHistory("combat", srLine);
        speak(srLine, "assertive");
        emitUiEvent("pvp", { strike: payload });
        return;
      }

      if (evType === "pvp_ended" && payload) {
        var won = Boolean(myUid && payload.winnerUid === myUid);
        if (won) sfx.partyFanfare();
        else sfx.menuBack();
        var endLine = won ? "ยินดีด้วย! คุณชนะการประลอง PvP บนเซิร์ฟเวอร์หลักแล้ว!" : "จบการประลอง PvP คู่ต่อสู้เป็นฝ่ายชนะในรอบนี้";
        pushHistory("combat", endLine);
        speak(endLine, "assertive");
        emitUiEvent("pvp", { ended: payload });
        return;
      }

      if (evType === "guild_updated" && payload && payload.guild) {
        rt.myGuild = payload.guild;
        sfx.partyFanfare();
        var gName = sanitizeInput(payload.guild.name || "กิลด์ออนไลน์", 48);
        var gCount = Number(payload.guild.memberCount || (Array.isArray(payload.guild.members) ? payload.guild.members.length : 1));
        var gLine = payload.reason === "created"
          ? ("ก่อตั้งกิลด์ออนไลน์ " + gName + " สำเร็จแล้ว! สมาชิกปัจจุบัน " + gCount + " คน")
          : (payload.reason === "joined"
              ? ("กิลด์ " + gName + " มีสมาชิกเข้าร่วมใหม่ ตอนนี้มีสมาชิก " + gCount + " คน")
              : ("อัปเดตสถานะกิลด์ " + gName + " สมาชิกปัจจุบัน " + gCount + " คน"));
        pushHistory("system", gLine);
        speak(gLine, "assertive");
        emitUiEvent("guild", { guild: payload.guild, reason: payload.reason || "updated" });
        return;
      }

      if (evType === "guild_left") {
        rt.myGuild = null;
        sfx.menuBack();
        var glLine = (payload && payload.disbanded)
          ? "คุณออกจากกิลด์แล้ว และกิลด์ถูกยุบเนื่องจากไม่มีสมาชิกเหลือ"
          : "คุณออกจากกิลด์ออนไลน์เรียบร้อยแล้ว";
        pushHistory("system", glLine);
        speak(glLine, "assertive");
        emitUiEvent("guild", { guild: null, reason: "left" });
        return;
      }

      if (evType === "guild_chat_message" && payload) {
        var gSender = sanitizeInput(payload.displayName || "สมาชิกกิลด์", 40);
        if (isPlayerMuted(gSender, payload.fromUid)) return;
        var gMsg = sanitizeInput(payload.message || "", 240);
        var gcLine = "[กิลด์] " + gSender + ": " + gMsg;
        pushHistory("chat", gcLine);
        if (!myUid || payload.fromUid !== myUid) {
          if (chatSoundEnabled) sfx.chatPing();
          speak(gcLine, "polite");
        }
        emitUiEvent("guild_chat", payload);
        return;
      }

      if (evType === "guild_list_result" && payload) {
        rt.guildsList = Array.isArray(payload.guilds) ? payload.guilds.slice() : [];
        emitUiEvent("guild_list", { guilds: rt.guildsList.slice() });
        return;
      }

      if (evType === "mail_received" && payload) {
        sfx.whisperPing();
        var sender = sanitizeInput((payload.mail && payload.mail.fromName) || "เพื่อนร่วมเดินทาง", 40);
        var subj = sanitizeInput((payload.mail && payload.mail.subject) || "จดหมายใหม่", 80);
        var mLine = "คุณได้รับจดหมายใหม่จาก " + sender + " เรื่อง " + subj + " (ยังไม่ได้อ่าน " + Number(payload.unreadCount || 1) + " ฉบับ)";
        pushHistory("whisper", mLine);
        speak(mLine, "assertive");
        emitUiEvent("mail", payload);
        return;
      }

      if (evType === "admin_broadcast" && payload && payload.message) {
        sfx.partyFanfare();
        var bcText = sanitizeInput(payload.message, 320);
        showLiveAdminBroadcastBanner(bcText, payload.severity || "info");
        var bcLine = "ประกาศด่วนจากผู้ดูแลเซิร์ฟเวอร์: " + bcText;
        pushHistory("system", bcLine);
        speak(bcLine, "assertive");
        emitUiEvent("broadcast", payload);
        return;
      }

      // v33.0.0 Living Real-Time World Entities, Boss AI Telegraph/Dodge, Co-op Raids, Escrow Trade, Friends, Guild Quests & World Events
      if (evType === "entity_moved" && payload) {
        var stEm = getWorldSnapshot();
        var eDx = Number(payload.x || 0) - Number(stEm.posX || stEm.x || 0);
        var eDy = Number(payload.y || 0) - Number(stEm.posY || stEm.y || 0);
        playSpatialPresenceCue(eDx, eDy, "entity_step", "em:" + String(payload.entityId || ""));
        emitUiEvent("room_entities", { entities: vps.getRoomEntities ? vps.getRoomEntities() : [] });
        return;
      }

      if (evType === "entity_damaged" && payload) {
        playSpatialPresenceCue(0, 0, "entity_hit", "eh:" + String(payload.entityId || ""));
        var entName = sanitizeInput(payload.entityName || "ศัตรูในพื้นที่", 48);
        var edLine = fastCombatAudioMode
          ? (entName + " -" + Number(payload.damage || 0) + " เหลือ " + Number(payload.hp || 0))
          : (sanitizeInput(payload.attackerName || "นักรบ", 32) + " โจมตี " + entName + " " + Number(payload.damage || 0) + " หน่วย (เหลือพลัง " + Number(payload.hp || 0) + "/" + Number(payload.maxHp || 0) + ")");
        pushHistory("combat", edLine);
        if (payload.attackerUid === myUid) speak(edLine, "assertive");
        emitUiEvent("room_entities", { entities: vps.getRoomEntities ? vps.getRoomEntities() : [], damaged: payload });
        return;
      }

      if (evType === "entity_defeated" && payload) {
        sfx.partyFanfare();
        var defName = sanitizeInput(payload.entityName || "ศัตรูในพื้นที่", 48);
        var defLine = "ปราบ " + defName + " สำเร็จ! แบ่งรางวัล +" + Number(payload.rewardGold || 0) + " เหรียญ และ +" + Number(payload.rewardExp || 0) + " EXP";
        pushHistory("combat", defLine);
        speak(defLine, "assertive");
        emitUiEvent("room_entities", { entities: vps.getRoomEntities ? vps.getRoomEntities() : [], defeated: payload });
        return;
      }

      if (evType === "entity_respawned" && payload && payload.entity) {
        var rEnt = payload.entity;
        var stEr = getWorldSnapshot();
        var erDx = Number(rEnt.x || 0) - Number(stEr.posX || stEr.x || 0);
        playSpatialPresenceCue(erDx, 0, "entity_step", "er:" + String(rEnt.id || ""));
        var erLine = sanitizeInput(rEnt.name || "ศัตรูในพื้นที่", 48) + " ปรากฏตัวในพื้นที่แล้ว (" + describePanDirectionThai(erDx / 20) + ")";
        pushHistory("combat", erLine);
        if (!fastCombatAudioMode) speak(erLine, "polite");
        emitUiEvent("room_entities", { entities: vps.getRoomEntities ? vps.getRoomEntities() : [] });
        return;
      }

      if (evType === "boss_telegraph" && payload) {
        sfx.bossTelegraph(payload.pan || 0);
        var dirTh = payload.direction === "left" ? "ทางซ้าย" : (payload.direction === "right" ? "ทางขวา" : "ด้านหน้า");
        var btLine = fastCombatAudioMode
          ? ("เตือนบอส! " + dirTh + " กด G หลบใน 3 วิ!")
          : ("คำเตือนบอสโลก! " + sanitizeInput(payload.bossName || "บอสโลก", 48) + " กำลังเตรียมท่า " + sanitizeInput(payload.attackName || "โจมตีหนัก", 48) + " จาก" + dirTh + " กดปุ่ม G เพื่อหลบภายใน 3 วินาที!");
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryUD) {
            window.ThaiHistoryUD.showSoundCaption("เตือนภัยบอสโลก!", "บอสโจมตีจาก" + dirTh + " — กดหลบบอส (G) ภายใน 3 วินาที!", "danger");
            window.ThaiHistoryUD.vibrate("boss");
          }
        } catch (_) {}
        pushHistory("combat", btLine);
        speak(btLine, "assertive");
        emitUiEvent("boss_telegraph", payload);
        return;
      }

      if (evType === "boss_dodge_ok" && payload) {
        sfx.dodgeWhoosh();
        var bdLine = fastCombatAudioMode
          ? "หลบสำเร็จ! +20 โบนัสโต้กลับ"
          : "หลบการโจมตีบอสโลกได้ทันเวลา! ได้รับโบนัสโจมตีโต้กลับ +20 หน่วยในครั้งถัดไป";
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryUD) {
            window.ThaiHistoryUD.showSoundCaption("หลบบอสสำเร็จ", "หลบการโจมตีทันเวลา! รับโบนัสโต้กลับ +20", "success");
            window.ThaiHistoryUD.vibrate("correct");
          }
        } catch (_) {}
        pushHistory("combat", bdLine);
        speak(bdLine, "assertive");
        emitUiEvent("boss_dodge", payload);
        return;
      }

      if (evType === "boss_attack_resolved" && payload) {
        var didDodge = Array.isArray(payload.dodgedUids) && myUid && payload.dodgedUids.indexOf(myUid) >= 0;
        var gotHit = Array.isArray(payload.hitUids) && myUid && payload.hitUids.indexOf(myUid) >= 0;
        if (gotHit) {
          sfx.bossHit();
          var hitLine = fastCombatAudioMode
            ? ("โดนบอสโจมตี -" + Number(payload.damage || 18) + " HP")
            : ("คุณหลบไม่ทัน! โดนท่าโจมตีของบอสโลก เสียพลังชีวิต " + Number(payload.damage || 18) + " หน่วย");
          try {
            if (typeof window !== "undefined" && window.ThaiHistoryUD) {
              window.ThaiHistoryUD.showSoundCaption("โดนบอสโจมตี", "เสียพลังชีวิต " + Number(payload.damage || 18) + " หน่วย", "danger");
              window.ThaiHistoryUD.vibrate("wrong");
            }
          } catch (_) {}
          pushHistory("combat", hitLine);
          speak(hitLine, "assertive");
        } else if (didDodge && !fastCombatAudioMode) {
          pushHistory("combat", "การโจมตีบอสโลกผ่านไปอย่างปลอดภัย");
        }
        emitUiEvent("boss_telegraph", null);
        return;
      }

      if (evType === "raid_update" && payload && payload.raid) {
        sfx.raidHorn();
        var rd = payload.raid;
        var rMsg = "ศึก Co-op " + sanitizeInput(rd.title || rd.scenarioId, 52) + " เวฟ " + Number(rd.wave || 1) + "/" + Number(rd.maxWaves || 3) + " ศัตรู: " + sanitizeInput(rd.enemyName || "ข้าศึก", 40) + " (" + Number(rd.enemyHp || 0) + "/" + Number(rd.enemyMaxHp || 0) + ")";
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryUD) {
            window.ThaiHistoryUD.showSoundCaption("แตรศึก Co-op", "เวฟ " + Number(rd.wave || 1) + "/" + Number(rd.maxWaves || 3) + " — " + sanitizeInput(rd.enemyName || "ข้าศึก", 40), "warn");
            window.ThaiHistoryUD.vibrate("warn");
          }
        } catch (_) {}
        pushHistory("combat", rMsg);
        speak(rMsg, "assertive");
        emitUiEvent("raid", { raid: rd, reason: payload.reason || "update" });
        return;
      }

      if (evType === "raid_action_result" && payload) {
        if (payload.action === "heal") sfx.friendOnline();
        else if (payload.action === "guard") sfx.tradeLock();
        else sfx.bossHit();
        var raLine = sanitizeInput(payload.message || "ดำเนินการในศึก Co-op แล้ว", 120);
        pushHistory("combat", raLine);
        speak(raLine, "assertive");
        emitUiEvent("raid", payload);
        return;
      }

      if (evType === "raid_wave_cleared" && payload) {
        sfx.partyFanfare();
        var rwLine = "ผ่านเวฟศึก Co-op แล้ว! เตรียมรับมือศัตรูระลอกถัดไป: " + sanitizeInput(payload.nextEnemyName || "กองทัพหลัก", 48);
        pushHistory("combat", rwLine);
        speak(rwLine, "assertive");
        emitUiEvent("raid", payload);
        return;
      }

      if (evType === "raid_enemy_attack" && payload) {
        playSpatialPresenceCue(0, 0, "raid_enemy", "raid_atk");
        var reLine = fastCombatAudioMode
          ? ("ศัตรู Co-op โต้กลับ -" + Number(payload.damage || 12) + " HP")
          : (sanitizeInput(payload.enemyName || "ศัตรู", 40) + " โจมตีสวนกลับสมาชิกทีม " + Number(payload.damage || 12) + " หน่วย");
        pushHistory("combat", reLine);
        speak(reLine, "polite");
        emitUiEvent("raid", payload);
        return;
      }

      if (evType === "raid_victory" && payload) {
        sfx.partyFanfare();
        var rvLine = "ชัยชนะศึกประวัติศาสตร์ Co-op! ทุกคนรับรางวัล +" + Number(payload.rewardGold || 0) + " เหรียญ และ +" + Number(payload.rewardExp || 0) + " EXP";
        pushHistory("combat", rvLine);
        speak(rvLine, "assertive");
        emitUiEvent("raid", { victory: payload, raid: null });
        return;
      }

      if (evType === "raid_left") {
        sfx.menuBack();
        speak("ออกจากห้องศึก Co-op เรียบร้อยแล้ว", "polite");
        emitUiEvent("raid", { raid: null });
        return;
      }

      if (evType === "trade_updated" && payload && payload.trade) {
        sfx.tradeLock();
        var tr = payload.trade;
        var tLine = sanitizeInput(payload.message || ("อัปเดตสถานะการแลกเปลี่ยนปลอดภัย (รหัส " + (tr.id || "") + ")"), 140);
        pushHistory("system", tLine);
        speak(tLine, "assertive");
        emitUiEvent("trade", { trade: tr });
        return;
      }

      if (evType === "trade_completed" && payload) {
        sfx.coins();
        var tcLine = "แลกเปลี่ยนปลอดภัย 2 ขั้นตอนสำเร็จครบถ้วน! ยอดเหรียญปัจจุบัน " + Number(payload.gold || 0) + " เหรียญ";
        pushHistory("system", tcLine);
        speak(tcLine, "assertive");
        emitUiEvent("trade", { completed: payload, trade: null });
        return;
      }

      if (evType === "trade_cancelled" && payload) {
        sfx.menuBack();
        var txLine = "ยกเลิกการแลกเปลี่ยนแล้ว ไม่มีเหรียญหรือไอเทมสูญหาย";
        pushHistory("system", txLine);
        speak(txLine, "assertive");
        emitUiEvent("trade", { cancelled: payload, trade: null });
        return;
      }

      if (evType === "friends_list_result" && payload && Array.isArray(payload.friends)) {
        payload.friends.forEach(function (f) {
          if (f && f.friendName) {
            var fnClean = sanitizeInput(f.friendName, 40);
            if (fnClean && friendList.indexOf(fnClean) < 0) friendList.push(fnClean);
            if (f.friendUid) friendUidMap[fnClean.toLowerCase()] = String(f.friendUid);
          }
        });
        saveFriendListStorage();
        emitUiEvent("friends", { friends: payload.friends.slice() });
        return;
      }

      if (evType === "friend_online" && payload) {
        sfx.friendOnline();
        var foName = sanitizeInput(payload.displayName || "เพื่อนของคุณ", 40);
        var foLine = "เพื่อนออนไลน์แล้ว: " + foName + " เพิ่งเข้าสู่เกม!";
        pushHistory("system", foLine);
        speak(foLine, "polite");
        emitUiEvent("friend_online", payload);
        return;
      }

      if (evType === "guild_quest_update" && payload && payload.quest) {
        var gq = payload.quest;
        var gqLine = "ภารกิจกิลด์รายสัปดาห์: " + sanitizeInput(gq.title || "ร่วมแรงร่วมใจ", 52) + " (" + Number(gq.progress || 0) + "/" + Number(gq.target || 20) + ")";
        pushHistory("system", gqLine);
        emitUiEvent("guild_quest", gq);
        return;
      }

      if (evType === "guild_quest_completed" && payload && payload.quest) {
        sfx.partyFanfare();
        var gqcLine = "ภารกิจกิลด์รายสัปดาห์สำเร็จแล้ว! สมาชิกทุกคนรับรางวัล +" + Number(payload.rewardGold || 200) + " เหรียญ";
        pushHistory("system", gqcLine);
        speak(gqcLine, "assertive");
        emitUiEvent("guild_quest", payload.quest);
        return;
      }

      if (evType === "world_event_started" && payload && payload.event) {
        sfx.raidHorn();
        var we = payload.event;
        var weLine = "กิจกรรมประวัติศาสตร์ไทยเริ่มขึ้นแล้ว! " + sanitizeInput(we.title || "กิจกรรมโลก", 64) + " — " + sanitizeInput(we.description || "เปิดเมนู F2 เพื่อเข้าร่วมรับรางวัลทันที", 120);
        pushHistory("system", weLine);
        speak(weLine, "assertive");
        emitUiEvent("world_event", we);
        return;
      }

      if (evType === "world_event_joined" && payload) {
        sfx.coins();
        var wejLine = "เข้าร่วมกิจกรรมโลก " + sanitizeInput((payload.event && payload.event.title) || "", 52) + " สำเร็จ! รับ +" + Number(payload.rewardGold || 0) + " เหรียญ และบารมีพลเมือง +" + Number(payload.rewardCivicRep || 0);
        pushHistory("system", wejLine);
        speak(wejLine, "assertive");
        emitUiEvent("world_event", payload.event || null);
        return;
      }

      if (evType === "error" && payload && payload.message) {
        sfx.errorBuzz();
        var errLine = "เซิร์ฟเวอร์แจ้งเตือน: " + sanitizeInput(payload.message, 160);
        pushHistory("system", errLine);
        speak(errLine, "assertive");
      }
    });
  }

  // --- v33.0.0 LIVING ROOM COMBAT, BOSS DODGE, CO-OP RAIDS, ESCROW TRADE & WORLD EVENT HELPERS ---
  function strikeNearestRoomEntity(entityId) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักเพื่อต่อสู้กับศัตรูในพื้นที่ครับ", "assertive");
      return { ok: false };
    }
    var ents = vps.getRoomEntities ? vps.getRoomEntities() : [];
    var targetId = entityId || (ents[0] && ents[0].id) || "";
    var sent = vps.strikeRoomEntity(targetId);
    if (!sent) speak("ยังไม่พบศัตรูในพื้นที่ตอนนี้ครับ", "polite");
    return { ok: Boolean(sent), entityId: targetId };
  }

  function dodgeWorldBoss() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      sfx.dodgeWhoosh();
      speak("ตั้งท่าหลบหลีกแล้ว", "polite");
      return { ok: false, offline: true };
    }
    var sent = vps.dodgeWorldBoss();
    if (sent) sfx.dodgeWhoosh();
    return { ok: Boolean(sent) };
  }

  function joinActiveWorldEvent() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักก่อนเข้าร่วมกิจกรรมโลกครับ", "assertive");
      return { ok: false };
    }
    var sent = vps.joinWorldEvent();
    return { ok: Boolean(sent) };
  }

  function createCoopRaid(scenarioId, role) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักก่อนเปิดศึก Co-op ครับ", "assertive");
      return { ok: false };
    }
    return { ok: Boolean(vps.createCoopRaid(scenarioId || "ayutthaya_wall", role || "warrior")) };
  }

  function joinCoopRaid(raidId, role) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    return { ok: Boolean(vps.joinCoopRaid(raidId, role || "warrior")) };
  }

  function performRaidAction(action) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    return { ok: Boolean(vps.performRaidAction(action || "strike")) };
  }

  function leaveCoopRaid() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    return { ok: Boolean(vps.leaveCoopRaid()) };
  }

  function proposeTradeWithPlayer(targetUid) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักก่อนเริ่มแลกเปลี่ยนปลอดภัยครับ", "assertive");
      return { ok: false };
    }
    return { ok: Boolean(vps.proposeTrade(targetUid)) };
  }

  function setTradeGoldOffer(offerGold) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    var tr = vps.getActiveTrade ? vps.getActiveTrade() : null;
    return { ok: Boolean(vps.setTradeOffer(offerGold, [], tr ? tr.id : undefined)) };
  }

  function lockActiveTrade() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    var tr = vps.getActiveTrade ? vps.getActiveTrade() : null;
    return { ok: Boolean(vps.lockTrade(tr ? tr.id : undefined)) };
  }

  function confirmActiveTrade() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    var tr = vps.getActiveTrade ? vps.getActiveTrade() : null;
    return { ok: Boolean(vps.confirmTrade(tr ? tr.id : undefined)) };
  }

  function cancelActiveTrade() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false };
    var tr = vps.getActiveTrade ? vps.getActiveTrade() : null;
    return { ok: Boolean(vps.cancelTrade(tr ? tr.id : undefined)) };
  }

  function checkGuildQuestStatus() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักเพื่อดูภารกิจกิลด์ครับ", "polite");
      return { ok: false };
    }
    return { ok: Boolean(vps.getGuildQuestStatus()) };
  }

  // --- v31.1.0 REAL ONLINE GUILDS, PLAYER MAIL, LEADERBOARD & REDEEM HELPERS ---
  function createOnlineGuild(name, tag, description) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักก่อนสร้างกิลด์ครับ", "assertive");
      return { ok: false, reason: "vps_offline" };
    }
    var ok = vps.createGuild(name, tag, description);
    return { ok: Boolean(ok) };
  }

  function joinOnlineGuild(guildId) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) {
      speak("กรุณาเชื่อมต่อเซิร์ฟเวอร์ออนไลน์หลักก่อนเข้าร่วมกิลด์ครับ", "assertive");
      return { ok: false, reason: "vps_offline" };
    }
    return { ok: Boolean(vps.joinGuild(guildId)) };
  }

  function leaveOnlineGuild() {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false, reason: "vps_offline" };
    return { ok: Boolean(vps.leaveGuild()) };
  }

  function sendOnlineGuildChat(message) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false, reason: "vps_offline" };
    return { ok: Boolean(vps.sendGuildChat(message)) };
  }

  function listOnlineGuilds(limit) {
    var vps = getVpsClient();
    if (!vps || !isVpsLive()) return { ok: false, reason: "vps_offline" };
    return { ok: Boolean(vps.listGuilds(limit)) };
  }

  function fetchVpsLeaderboard(sortBy, limit) {
    var vps = getVpsClient();
    if (!vps || typeof vps.getLeaderboard !== "function") {
      return Promise.resolve({ ok: false, error: "VPS_UNAVAILABLE", data: null });
    }
    return vps.getLeaderboard(sortBy || "level", limit || 20);
  }

  function fetchPlayerMail(limit) {
    var vps = getVpsClient();
    if (!vps || typeof vps.getMail !== "function") {
      return Promise.resolve({ ok: false, error: "VPS_UNAVAILABLE", data: null });
    }
    return vps.getMail(limit || 30);
  }

  function sendPlayerMail(payload) {
    var vps = getVpsClient();
    if (!vps || typeof vps.sendMail !== "function") {
      return Promise.resolve({ ok: false, error: "VPS_UNAVAILABLE", data: null });
    }
    return vps.sendMail(payload);
  }

  function markPlayerMailRead(mailId) {
    var vps = getVpsClient();
    if (!vps || typeof vps.markMailRead !== "function") {
      return Promise.resolve({ ok: false, error: "VPS_UNAVAILABLE", data: null });
    }
    return vps.markMailRead(mailId);
  }

  function loadRedeemWardrobe() {
    var empty = { equippedCode: "", equippedTitle: "", items: [] };
    try {
      if (typeof localStorage === "undefined") return empty;
      var raw = localStorage.getItem(REDEEM_WARDROBE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return empty;
      var items = Array.isArray(parsed.items)
        ? parsed.items.filter(function (x) { return x && typeof x === "object" && (x.code || x.title); }).slice(0, 60)
        : [];
      return {
        equippedCode: String(parsed.equippedCode || "").trim().toUpperCase().slice(0, 32),
        equippedTitle: sanitizeInput(parsed.equippedTitle || "", 80),
        items: items
      };
    } catch (_) {
      return empty;
    }
  }

  function saveRedeemWardrobe(wardrobe) {
    var safe = {
      equippedCode: String((wardrobe && wardrobe.equippedCode) || "").trim().toUpperCase().slice(0, 32),
      equippedTitle: sanitizeInput((wardrobe && wardrobe.equippedTitle) || "", 80),
      items: Array.isArray(wardrobe && wardrobe.items) ? wardrobe.items.slice(0, 60) : []
    };
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(REDEEM_WARDROBE_KEY, JSON.stringify(safe));
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount) {
        if (typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
          window.ThaiHistoryOnlineAccount.scheduleAutoSync();
        }
        if (typeof window.ThaiHistoryOnlineAccount.saveToVpsSave === "function" && window.ThaiHistoryOnlineAccount.isLoggedIn && window.ThaiHistoryOnlineAccount.isLoggedIn()) {
          window.ThaiHistoryOnlineAccount.saveToVpsSave().catch(function () {});
        }
      }
    } catch (_) {}
    return safe;
  }

  function getRedeemedCollection() {
    var w = loadRedeemWardrobe();
    return {
      equippedCode: w.equippedCode,
      equippedTitle: w.equippedTitle,
      items: w.items.map(function (it) { return Object.assign({}, it); })
    };
  }

  function getEquippedTitle() {
    return loadRedeemWardrobe().equippedTitle || "";
  }

  function recordRedeemedReward(reward) {
    if (!reward || typeof reward !== "object") return getRedeemedCollection();
    var w = loadRedeemWardrobe();
    var codeClean = String(reward.code || ("CODE_" + Date.now())).trim().toUpperCase().slice(0, 32);
    var titleClean = sanitizeInput(reward.title || reward.itemName || ("รางวัลโค้ด " + codeClean), 80);
    var rType = String(reward.rewardType || "title").trim().toLowerCase().slice(0, 24);
    var entry = {
      code: codeClean,
      title: titleClean,
      rewardType: rType,
      rewardValue: Number(reward.rewardValue || 0),
      itemId: sanitizeInput(reward.itemId || "", 48),
      itemName: sanitizeInput(reward.itemName || titleClean, 80),
      claimedAt: Number(reward.claimedAt || Date.now())
    };
    var existingIdx = w.items.findIndex(function (x) { return x && String(x.code || "").toUpperCase() === codeClean; });
    if (existingIdx >= 0) {
      w.items[existingIdx] = Object.assign({}, w.items[existingIdx], entry);
    } else {
      w.items.unshift(entry);
    }
    if (!w.equippedCode && (rType === "title" || rType === "cosmetic" || rType === "item" || entry.title)) {
      w.equippedCode = entry.code;
      w.equippedTitle = entry.title;
    }
    var saved = saveRedeemWardrobe(w);
    emitUiEvent("redeem", { action: "recorded", item: entry, wardrobe: saved });
    return saved;
  }

  function equipRedeemedTitle(codeOrTitle) {
    var query = String(codeOrTitle || "").trim();
    if (!query) {
      return { ok: false, message: "กรุณาระบุรหัสหรือชื่อฉายาที่ต้องการสวมใส่" };
    }
    var w = loadRedeemWardrobe();
    var qUpper = query.toUpperCase();
    var qLow = query.toLowerCase();
    var found = w.items.find(function (x) {
      return x && (
        String(x.code || "").toUpperCase() === qUpper ||
        String(x.title || "").toLowerCase() === qLow ||
        String(x.itemName || "").toLowerCase() === qLow
      );
    });
    if (!found) {
      sfx.errorBuzz();
      var notFoundMsg = "ไม่พบฉายาหรือของแต่งกาย \"" + sanitizeInput(query, 48) + "\" ในคลังที่ปลดล็อกแล้ว";
      speak(notFoundMsg, "assertive");
      return { ok: false, message: notFoundMsg };
    }
    w.equippedCode = String(found.code || "").toUpperCase();
    w.equippedTitle = sanitizeInput(found.title || found.itemName || found.code, 80);
    var saved = saveRedeemWardrobe(w);
    sfx.menuSelect();
    var okMsg = "สวมใส่ฉายาและของแต่งกาย \"" + saved.equippedTitle + "\" เรียบร้อยแล้ว และบันทึกซิงก์ข้ามเครื่องให้อัตโนมัติ";
    pushHistory("system", okMsg);
    speak(okMsg, "assertive");
    emitUiEvent("redeem", { action: "equip", item: found, wardrobe: saved });
    return { ok: true, equippedCode: saved.equippedCode, equippedTitle: saved.equippedTitle, item: found, message: okMsg };
  }

  function unequipRedeemedTitle() {
    var w = loadRedeemWardrobe();
    if (!w.equippedCode && !w.equippedTitle) {
      var noneMsg = "คุณยังไม่ได้สวมใส่ฉายาหรือของแต่งกายใดอยู่ในตอนนี้";
      speak(noneMsg, "polite");
      return { ok: true, changed: false, message: noneMsg };
    }
    w.equippedCode = "";
    w.equippedTitle = "";
    var saved = saveRedeemWardrobe(w);
    sfx.menuBack();
    var msg = "ถอดฉายาและของแต่งกายที่สวมใส่อยู่ออกเรียบร้อยแล้ว";
    pushHistory("system", msg);
    speak(msg, "assertive");
    emitUiEvent("redeem", { action: "unequip", wardrobe: saved });
    return { ok: true, changed: true, wardrobe: saved, message: msg };
  }

  function claimRedeemCode(code) {
    var vps = getVpsClient();
    if (!vps || typeof vps.redeemCode !== "function") {
      return Promise.resolve({ ok: false, error: "VPS_UNAVAILABLE", message: "ไม่สามารถติดต่อเซิร์ฟเวอร์หลักได้ในขณะนี้", data: null });
    }
    var cleanCode = String(code || "").trim().toUpperCase().slice(0, 32);
    return vps.redeemCode(cleanCode).then(function (res) {
      if (res && res.ok && res.data) {
        sfx.partyFanfare();
        var rewardObj = Object.assign({ code: cleanCode }, (res.data.reward && typeof res.data.reward === "object") ? res.data.reward : {});
        var title = sanitizeInput(rewardObj.title || "ของรางวัลโค้ดกิจกรรม", 80);
        rewardObj.title = title;
        var wardrobe = recordRedeemedReward(rewardObj);
        var msg = (res.data && res.data.message)
          ? sanitizeInput(res.data.message, 160)
          : ("แลกรับโค้ดสำเร็จ! ได้รับ " + title + " และบันทึกลงคลังฉายาข้ามเครื่องแล้ว");
        pushHistory("system", msg);
        speak(msg, "assertive");
        emitUiEvent("redeem", { action: "claimed", reward: rewardObj, wardrobe: wardrobe });
        return Object.assign({}, res, { wardrobe: wardrobe, message: msg });
      }
      sfx.errorBuzz();
      var errThai = sanitizeInput((res && (res.message || (res.data && res.data.message))) || "ไม่สามารถแลกรับโค้ดกิจกรรมนี้ได้", 160);
      speak(errThai, "assertive");
      return Object.assign({}, res || { ok: false }, { message: errThai });
    });
  }
  bindVpsBridge();

  function startRealtime() {
    bindVpsBridge();
    startSpatialAmbience();
    saveRollingBackup();
    var fest = detectThaiFestivalToday();
    if (fest && !rt.started) {
      pushHistory("system", fest);
    }
    if (isVpsLive()) {
      rt.started = true;
      rt.mode = "vps";
      syncMyPresenceNow(true);
      return { ok: true, mode: "vps" };
    }
    if (rt.started) {
      syncMyPresenceNow(true);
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

    // 1. Central Multi-Tab Presence Manager (child_added / child_changed / child_removed + /.info/connected)
    var pm = getCentralPresenceManager();
    if (pm && typeof pm.start === "function") {
      pm.start({
        db: db,
        getAuth: getAuthContext,
        getPayloadOverrides: function () {
          var stNow = getWorldSnapshot();
          return {
            alias: getAuthContext().alias,
            eraId: stNow.eraId || "sukhothai",
            eraName: stNow.eraName || "ยุคสุโขทัย",
            cityId: stNow.cityId || "skt_capital",
            cityName: stNow.cityName || "กรุงสุโขทัย",
            roomId: stNow.roomId || "square",
            roomName: stNow.roomName || "จัตุรัสกลางเมือง",
            x: Number(stNow.posX || stNow.x || 0),
            y: Number(stNow.posY || stNow.y || 0),
            level: Number(stNow.level || 1),
            party: rt.myPartyCode || "",
            activity: stNow.activity || "exploring",
            locationHidden: Boolean(hideLocationEnabled)
          };
        }
      });
      var unsubPresence = pm.subscribe(function (players) {
        applyAggregatedPresenceList(players);
      });
      rt.unsubs.push(unsubPresence);
    } else {
      syncMyPresenceNow(true);
    }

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

    // 5. Live Social Inbox (Greetings, Friend / Party / Meet Invites only; never trusts client-sent gold)
    if (auth.uid) {
      var inboxRef = db.ref("player_inbox/" + auth.uid).limitToLast(50);
      var inboxStart = Date.now();
      var inboxCb = function (snap) {
        var msg = snap.val();
        if (!msg || typeof msg.ts !== "number" || msg.ts < inboxStart - 5000) return;
        var from = sanitizeInput(msg.fromAlias || msg.from || "เพื่อน", 40);
        if (isPlayerMuted(from, msg.fromUid)) return;
        var txt = sanitizeInput(msg.text || msg.title || "ส่งข้อความถึงคุณ", 240);
        if (msg.kind === "friend_invite" && msg.subkind === "friend_accept") {
          addFriend(from, msg.fromUid || "");
          sfx.friendOnline();
          var faLine = from + " ตอบรับเป็นเพื่อนกับคุณแล้ว!";
          pushHistory("system", faLine);
          speak(faLine, "polite");
          emitUiEvent("friends", {});
          return;
        }
        if (msg.kind === "friend_invite") {
          sfx.friendOnline();
          var fiLine = "คำขอเป็นเพื่อนจาก " + from + ": " + txt;
          pushHistory("system", fiLine);
          speak(fiLine, "polite");
          emitUiEvent("friends", {});
          return;
        }
        if (msg.kind === "meet_invite") {
          rt.incomingMeetInvites.unshift({
            id: snap.key || ("mi_" + msg.ts),
            fromUid: msg.fromUid || "",
            fromAlias: from,
            eraId: msg.eraId || "sukhothai",
            eraName: msg.eraName || "",
            cityId: msg.cityId || "sukhothai_capital",
            cityName: msg.cityName || "",
            roomId: msg.roomId || "square",
            roomName: msg.roomName || "",
            x: Number(msg.x || 50),
            y: Number(msg.y || 50),
            ts: msg.ts
          });
          if (rt.incomingMeetInvites.length > 5) rt.incomingMeetInvites.length = 5;
          sfx.friendOnline();
          var miLine = "คำชวนพบปะจาก " + from + ": " + txt;
          pushHistory("whisper", miLine);
          speak(miLine, "polite");
          emitUiEvent("friends", {});
          return;
        }
        if (msg.kind === "party_invite" && msg.partyCode) {
          rt.incomingPartyInvites.unshift({
            id: snap.key || ("pi_" + msg.ts),
            fromUid: msg.fromUid || "",
            fromAlias: from,
            partyCode: msg.partyCode,
            partyName: sanitizeInput(msg.partyName || ("ปาร์ตี้ของ " + from), 80),
            ts: msg.ts
          });
          if (rt.incomingPartyInvites.length > 5) rt.incomingPartyInvites.length = 5;
          sfx.partyFanfare();
          var piLine = "คำเชิญเข้าปาร์ตี้จาก " + from + ": " + txt;
          pushHistory("whisper", piLine);
          speak(piLine, "polite");
          emitUiEvent("party", {});
          return;
        }
        if (msg.kind === "greeting" && msg.subkind === "duel_invite") {
          sfx.bossRoar();
          var dLine = from + " ท้าดวล PvP กับคุณ: " + txt;
          pushHistory("combat", dLine);
          speak(dLine, "assertive");
          return;
        }
        if (msg.kind === "greeting" && msg.subkind !== "whisper") {
          if (chatSoundEnabled) sfx.friendOnline();
          var gLine = from + " ทักทายคุณ: " + txt;
          pushHistory("system", gLine);
          speak(gLine, "polite");
          return;
        }
        if (msg.kind !== "greeting") {
          // Ignore non-social / unverified financial inbox kinds
          return;
        }
        var line = "กระซิบจาก " + from + ": " + txt;
        if (chatSoundEnabled) sfx.whisperPing();
        recordChatMessage("whisper", { alias: from, text: txt, ts: msg.ts, uid: msg.fromUid || "", formatted: line });
        pushHistory("whisper", line);
        speak(line, "polite");
      };
      inboxRef.on("child_added", inboxCb);
      rt.unsubs.push(function () { inboxRef.off("child_added", inboxCb); });

      // 5b. Live Friend Requests (/friend_requests/$uid)
      var frRef = db.ref("friend_requests/" + auth.uid);
      var frCb = function (snap) {
        var data = snap.val() || {};
        var reqs = [];
        Object.keys(data).forEach(function (fromUid) {
          var r = data[fromUid];
          if (r && r.fromAlias && !isPlayerMuted(r.fromAlias, fromUid)) {
            reqs.push({ fromUid: fromUid, fromAlias: sanitizeInput(r.fromAlias, 40), ts: Number(r.ts || Date.now()) });
          }
        });
        var prevCount = rt.incomingFriendRequests.length;
        rt.incomingFriendRequests = reqs;
        if (reqs.length > prevCount && (Date.now() - rt.startedAt) > 2000) {
          sfx.friendOnline();
          speak("มีคำขอเป็นเพื่อนใหม่จาก " + reqs[reqs.length - 1].fromAlias, "polite");
        }
        emitUiEvent("friends", { requests: reqs });
      };
      frRef.on("value", frCb);
      rt.unsubs.push(function () { frRef.off("value", frCb); });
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
      emitUiEvent("party", { parties: arr });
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
    detachPartyListeners();
    if (rt.walkSyncTimer && typeof clearTimeout === "function") { clearTimeout(rt.walkSyncTimer); rt.walkSyncTimer = null; }
    if (rt.pruneTimer && typeof clearInterval === "function") { clearInterval(rt.pruneTimer); rt.pruneTimer = null; }
    if (rt.heartbeatTimer && typeof clearInterval === "function") { clearInterval(rt.heartbeatTimer); rt.heartbeatTimer = null; }
    rt.unsubs.forEach(function (fn) { try { fn(); } catch (_) {} });
    rt.unsubs = [];
    var pm = getCentralPresenceManager();
    if (pm && typeof pm.stop === "function") {
      pm.stop(true);
    }
    rt.started = false;
    rt.mode = "idle";
  }

  function pushRateLimitedChat(db, path, authUid, payloadObj) {
    var serverTs = (typeof window !== "undefined" && window.firebase && window.firebase.database && window.firebase.database.ServerValue && window.firebase.database.ServerValue.TIMESTAMP)
      ? window.firebase.database.ServerValue.TIMESTAMP
      : { ".sv": "timestamp" };
    var rootRef = db.ref();
    var targetRef = db.ref(path);
    if (rootRef && typeof rootRef.update === "function" && targetRef && typeof targetRef.push === "function") {
      var pushed = targetRef.push();
      var msgKey = pushed && pushed.key ? pushed.key : ("m_" + Date.now() + "_" + Math.floor(Math.random() * 100000));
      var updates = {};
      updates[path + "/" + msgKey] = Object.assign({}, payloadObj, { ts: serverTs });
      updates["chat_rate_limit/" + authUid] = serverTs;
      return Promise.resolve(rootRef.update(updates));
    }
    return Promise.resolve(targetRef.push(payloadObj));
  }

  function sendPartyChat(text) {
    var msg = sanitizeInput(text, 180);
    if (!msg) return { ok: false, message: "ข้อความปาร์ตี้ว่าง" };
    if (isVpsLive()) {
      var sentP = getVpsClient().sendChat("party", msg);
      if (sentP) {
        var authP = getAuthContext();
        var lineP = "[ปาร์ตี้] " + authP.alias + ": " + msg;
        sfx.menuTick(0.25);
        speak(lineP, "polite");
        return { ok: true, vps: true, message: lineP };
      }
    }
    if (!rt.myPartyCode) {
      sfx.errorBuzz();
      speak("คุณยังไม่ได้อยู่ในปาร์ตี้ กรุณาสร้างหรือเข้าร่วมปาร์ตี้ก่อน", "polite");
      return { ok: false, message: "ไม่ได้อยู่ในปาร์ตี้" };
    }
    var rl = checkRateLimit("party_chat", 2000);
    if (!rl.ok) { sfx.errorBuzz(); speak("ส่งข้อความถี่เกินไป รอสัก 2 วินาทีครับ", "polite"); return { ok: false, message: "พิมพ์เร็วเกินไป รอสักครู่" }; }
    var auth = getAuthContext();
    var db = getDb();
    var now = Date.now();
    if (db && auth.uid) {
      try {
        pushRateLimitedChat(db, "parties/" + rt.myPartyCode + "/chat", auth.uid, {
          uid: auth.uid, alias: sanitizeInput(auth.alias, 40), text: msg, ts: now
        }).catch(function () {
          sfx.errorBuzz();
          speak("เซิร์ฟเวอร์จำกัดความถี่การแชตหรือห้องปาร์ตี้ถูกปิดแล้ว กรุณารอสักครู่แล้วลองใหม่ครับ", "polite");
        });
      } catch (_) {}
    }
    var line = "[ปาร์ตี้] " + auth.alias + ": " + msg;
    recordChatMessage("party", { alias: auth.alias, text: msg, ts: now, uid: auth.uid, formatted: line });
    pushHistory("chat", line);
    sfx.menuTick(0.25);
    speak(line, "polite");
    return { ok: true, message: line };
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

  function sendChat(text, explicitChannel) {
    var ch = explicitChannel || rt.activeChannel;
    if (ch === "party") return sendPartyChat(text);
    if (ch === "whisper") {
      if (!rt.whisperTarget) {
        speak("กรุณาเลือกเพื่อนที่จะกระซิบก่อน หรือพิมพ์ /w ชื่อ ข้อความ", "polite");
        return { ok: false, message: "ยังไม่ได้เลือกผู้รับกระซิบ" };
      }
      return sendWhisper(rt.whisperTarget, text);
    }
    var clean = sanitizeInput(text, 240);
    if (!clean) return { ok: false, message: "พิมพ์ข้อความก่อนส่ง" };
    var rl = checkRateLimit("chat", 2000);
    if (!rl.ok) { sfx.errorBuzz(); speak("ส่งแชตถี่เกินไป รอสัก 2 วินาทีครับ", "polite"); return { ok: false, message: "ส่งแชตถี่เกินไป" }; }
    var auth = getAuthContext();
    var now = Date.now();
    var vpsCh = (ch === "city") ? "city" : "world";
    var line = "[" + getChannelLabel(ch) + "] " + auth.alias + ": " + clean;
    if (isVpsLive()) {
      getVpsClient().sendChat(vpsCh, clean);
      pushHistory("chat", line);
      speak(line, "polite");
      return { ok: true, vps: true, channel: vpsCh, message: line };
    }
    recordChatMessage(ch === "city" ? "city" : "world", { alias: auth.alias, text: clean, ts: now, uid: auth.uid, formatted: line });
    pushHistory("chat", line);
    speak(line, "polite");
    var db = getDb();
    var path = getChannelPath(ch);
    if (db && auth.uid && path) {
      pushRateLimitedChat(db, path, auth.uid, {
        alias: auth.alias,
        text: clean,
        ts: now,
        uid: auth.uid
      }).catch(function () {
        sfx.errorBuzz();
        speak("เซิร์ฟเวอร์จำกัดความถี่การส่งแชต (1 ข้อความต่อ 2 วินาที) กรุณารอสักครู่แล้วลองใหม่ครับ", "polite");
      });
    }
    return { ok: true, channel: ch, message: line };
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
    var target = findOnlinePlayer(tName);
    if (isVpsLive()) {
      var targetUidV = target && target.uid ? target.uid : tName;
      var targetLabelV = target && target.alias ? target.alias : tName;
      rt.whisperTarget = targetLabelV;
      getVpsClient().sendChat("whisper", clean, targetUidV);
      var outV = "กระซิบถึง " + targetLabelV + ": " + clean;
      sfx.whisperPing();
      recordChatMessage("whisper", { alias: auth.alias, to: targetLabelV, text: clean, ts: Date.now(), uid: auth.uid, formatted: outV });
      pushHistory("whisper", outV);
      speak(outV, "polite");
      return { ok: true, vps: true, message: outV };
    }
    if (!target || !target.uid) { speak("ไม่พบผู้เล่นออนไลน์ชื่อ " + tName, "polite"); return { ok: false }; }
    rt.whisperTarget = target.alias;
    var db = getDb();
    var now = Date.now();
    if (db && auth.uid) {
      db.ref("player_inbox/" + target.uid).push({
        fromUid: auth.uid,
        fromAlias: auth.alias,
        kind: "greeting",
        subkind: "whisper",
        text: clean,
        ts: now
      }).catch(function () {});
    }
    var out = "กระซิบถึง " + target.alias + ": " + clean;
    sfx.whisperPing();
    recordChatMessage("whisper", { alias: auth.alias, to: target.alias, text: clean, ts: now, uid: auth.uid, formatted: out });
    pushHistory("whisper", out);
    speak(out, "polite");
    return { ok: true, message: out };
  }

  function strikeWorldBoss(customDmg) {
    var rlB = checkRateLimit("boss_strike", 1100);
    if (!rlB.ok && !customDmg) { sfx.errorBuzz(); speak("รอจังหวะโจมตีสักครู่", "polite"); return { ok: false }; }
    if (isVpsLive()) {
      getVpsClient().strikeWorldBoss();
      sfx.bossHit();
      return { ok: true, vps: true, message: "ออกอาวุธโจมตีบอสโลกบนเซิร์ฟเวอร์หลักแล้ว" };
    }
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
    var dmg = (typeof customDmg === "number" && isFinite(customDmg))
      ? Math.max(10, Math.min(250, Math.floor(customDmg)))
      : (90 + Math.floor(Math.random() * 140)); // Strictly <= 250 per firebase_rules_v15_8.json!
    if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerDamageNumber === "function") {
      try { window.ThaiHistoryVisualStage.triggerDamageNumber(dmg, { crit: dmg >= 180 }); } catch (_) {}
    }
    var computeNextBossState = function (baseBoss) {
      var b = (baseBoss && typeof baseBoss === "object" && typeof baseBoss.hp === "number")
        ? baseBoss
        : {
            bossIndex: 0,
            name: BOSS_ROSTER[0].name,
            hp: BOSS_ROSTER[0].maxHp,
            maxHp: BOSS_ROSTER[0].maxHp,
            updatedAt: Date.now() - 1000,
            lastAttackerUid: auth.uid || "guest"
          };
      var nHp = Math.max(0, Number(b.hp || 0) - dmg);
      var isDefeated = nHp <= 0;
      var stamp = Math.max(Date.now(), Number(b.updatedAt || 0) + 10);
      if (isDefeated) {
        var nIdx = (Number(b.bossIndex || 0) + 1) % BOSS_ROSTER.length;
        var nbInfo = BOSS_ROSTER[nIdx];
        return {
          defeated: true,
          nextHp: 0,
          prevName: b.name,
          prevMaxHp: Number(b.maxHp || 3500),
          payload: {
            bossIndex: nbInfo.index,
            name: nbInfo.name,
            hp: nbInfo.maxHp,
            maxHp: nbInfo.maxHp,
            updatedAt: stamp,
            lastAttackerUid: auth.uid || "guest"
          }
        };
      }
      return {
        defeated: false,
        nextHp: nHp,
        prevName: b.name,
        prevMaxHp: Number(b.maxHp || 3500),
        payload: {
          bossIndex: Number(b.bossIndex || 0),
          name: b.name,
          hp: nHp,
          maxHp: Number(b.maxHp || 3500),
          updatedAt: stamp,
          lastAttackerUid: auth.uid || "guest"
        }
      };
    };
    var computed = computeNextBossState(cur);
    var nextHp = computed.nextHp;
    var defeated = computed.defeated;
    var nextPayload = computed.payload;
    rt.worldBoss = nextPayload;
    if (inParty) sfx.partyFanfare();
    else sfx.bossHit();
    if (db && auth.uid) {
      var wbRef = db.ref("world_boss");
      if (typeof wbRef.transaction === "function") {
        wbRef.transaction(function (liveCur) {
          return computeNextBossState(liveCur).payload;
        }).catch(function () {});
      } else {
        wbRef.set(nextPayload).catch(function () {});
      }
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
  var lastMenuTriggerEl = null;

  function openHubSubPanel(panelId) {
    closeAudioMenu(true);
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openHubSubPanel === "function") {
        window.ThaiHistoryNav.openHubSubPanel(panelId);
        return;
      }
      if (typeof window !== "undefined" && window.TH_NAV_HUB && typeof window.TH_NAV_HUB.openSub === "function") {
        window.TH_NAV_HUB.openSub(panelId);
        return;
      }
      var btnMap = {
        "hub-sub-modes": "btn-menu-modes",
        "hub-sub-archives": "btn-menu-archives",
        "hub-sub-settings": "btn-menu-settings",
        "hub-sub-staff": "btn-menu-staff"
      };
      var fallbackId = btnMap[panelId] || "";
      var btn = (typeof document !== "undefined" && fallbackId) ? document.getElementById(fallbackId) : null;
      if (btn && typeof btn.click === "function") btn.click();
    } catch (_) {}
  }

  function openTownDrawerFromMenu(drawerId) {
    closeAudioMenu(true);
    try {
      var lwModal = typeof document !== "undefined" ? document.getElementById("lw-modal") : null;
      if (lwModal && lwModal.style && lwModal.style.display === "block" && typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") {
        window.ThaiHistoryLivingWorld.closeWorld();
      }
      if (typeof window !== "undefined" && window.TH_TOWN_FLOW && typeof window.TH_TOWN_FLOW.openTownDrawer === "function") {
        window.TH_TOWN_FLOW.openTownDrawer(drawerId, lastMenuTriggerEl);
      }
    } catch (_) {}
  }

  function buildRootMenu() {
    var vpsLive = isVpsLive();
    var fallbackConfirmed = isVpsConfirmedFallback();
    var bossStatusTag = vpsLive ? "ออนไลน์" : (fallbackConfirmed ? "ระบบสำรอง" : "ออนไลน์");
    var pvpStatusTag = fallbackConfirmed ? "ระบบสำรอง" : "ออนไลน์";
    var vps = getVpsClient();
    var unreadMail = (vps && typeof vps.getUnreadMailCount === "function") ? Number(vps.getUnreadMailCount() || 0) : 0;
    return {
      title: "เมนูหลักเกม (v" + VERSION + " · 8 หมวดหลัก กด 1-8 หรือลูกศรขึ้นลง ขวาเข้า ซ้ายกลับ)",
      items: [
        {
          label: "การต่อสู้และล่าศัตรู — ศัตรูในพื้นที่และกิจกรรมโลก · บอสโลก" + bossStatusTag + " · ศึกประวัติศาสตร์ Co-op · PvP " + pvpStatusTag,
          run: function () { openCombatHubSubmenu(); }
        },
        {
          label: "กระเป๋า เก็บเกี่ยว แลกเปลี่ยนปลอดภัย 2 ขั้นตอน และตลาดสด (" + rt.marketListings.length + " รายการ)",
          run: function () { openGatherCraftHubSubmenu(); }
        },
        {
          label: "เดินทางและผจญภัย — ข้ามยุค 4 ยุค 21 เมือง · โลกมีชีวิต · โหมดเนื้อเรื่อง",
          run: function () { openTravelWorldHubSubmenu(); }
        },
        {
          label: "สังคมออนไลน์ — ผู้เล่น (" + Math.max(1, rt.players.length) + ") · เพื่อน · ปาร์ตี้ · กิลด์ออนไลน์ · กล่องจดหมายข้ามเครื่อง" + (unreadMail > 0 ? (" (ใหม่ " + unreadMail + ")") : ""),
          run: function () { openSocialCommunityHubSubmenu(); }
        },
        {
          label: "อันดับและรางวัล — กระดานอันดับผู้เล่นเรียลไทม์ · แลกโค้ดกิจกรรม · คลังฉายา และของขวัญปีใหม่",
          run: function () { openRankingsRewardsHubSubmenu(); }
        },
        {
          label: "ศูนย์การเรียนรู้ประวัติศาสตร์ — สนามประลองข้อสอบ · ท้าทายประวัติศาสตร์รายวัน · พิพิธภัณฑ์เสียง",
          run: function () { openV34AcademySubmenu(); }
        },
        {
          label: "ห้องเรียนและคู่หู — ภารกิจคู่หูต่างสาย · ห้องเรียนสดสำหรับครู · เกียรติบัตรดิจิทัล",
          run: function () { openCoopClassroomHubSubmenu(); }
        },
        {
          label: "ตั้งค่าและคู่มือ — ฟังคู่มือ 60 วินาที · Universal Design (/ud) · เกี่ยวกับเกมและผู้พัฒนา · ระบบและแอดมิน",
          run: function () { openSettingsAndGuideSubmenu(); }
        }
      ]
    };
  }

  function openCombatHubSubmenu() {
    var vpsLive = isVpsLive();
    var fallbackConfirmed = isVpsConfirmedFallback();
    var bossStatusTag = vpsLive ? "ออนไลน์" : (fallbackConfirmed ? "ระบบสำรอง" : "ออนไลน์");
    var pvpStatusTag = fallbackConfirmed ? "ระบบสำรอง" : "ออนไลน์";
    var vps = getVpsClient();
    var roomEnts = (vps && typeof vps.getRoomEntities === "function") ? vps.getRoomEntities() : [];
    var liveEvt = (vps && typeof vps.getActiveWorldEvent === "function") ? vps.getActiveWorldEvent() : null;
    var activeRaid = (vps && typeof vps.getActiveRaid === "function") ? vps.getActiveRaid() : null;
    var bossLabel = rt.worldBoss
      ? ("บอสโลก" + bossStatusTag + ": " + rt.worldBoss.name + " (" + rt.worldBoss.hp + "/" + rt.worldBoss.maxHp + ")")
      : ("บอสโลก" + bossStatusTag);
    var raidLabel = activeRaid
      ? ("ศึกประวัติศาสตร์ Co-op (กำลังรบเวฟ " + Number(activeRaid.wave || 1) + "/" + Number(activeRaid.maxWaves || 3) + ")")
      : "ศึกประวัติศาสตร์ Co-op ปาร์ตี้ (3 สมรภูมิ)";
    pushSubmenu("หมวด 1: การต่อสู้และล่าศัตรู (กด 1-8)", [
      { label: "ล่าศัตรูประวัติศาสตร์ใกล้ตัวทันที (ปุ่ม F หรือเลข 1)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.huntOrAttackNearest === "function") window.ThaiHistoryLivingWorld.huntOrAttackNearest(1); } },
      { label: "ใช้ท่าไม้ตายประจำยุค โจมตีรุนแรง (ปุ่มเลข 2)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.useCombatSkill === "function") window.ThaiHistoryLivingWorld.useCombatSkill(2); } },
      { label: "ตั้งรับและฟื้นพลังชีวิต +22 HP (ปุ่มเลข 3)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.useCombatSkill === "function") window.ThaiHistoryLivingWorld.useCombatSkill(3); } },
      { label: "ดื่มยาหรือกินเสบียงฟื้นเลือดด่วน (ปุ่มเลข 4)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.useCombatSkill === "function") window.ThaiHistoryLivingWorld.useCombatSkill(4); } },
      { label: "ศัตรูในพื้นที่และกิจกรรมโลก (" + roomEnts.length + " ตัว" + (liveEvt ? (" · กิจกรรม: " + sanitizeInput(liveEvt.title || "กำลังเปิด", 32)) : "") + ")", run: function () { openLivingWorldCombatSubmenu(); } },
      { label: bossLabel, run: function () { openWorldBossSubmenu(); } },
      { label: raidLabel, run: function () { openCoopRaidSubmenu(); } },
      { label: "ลานประลอง PvP " + pvpStatusTag + " (" + rt.duels.length + " ห้อง)", run: function () { openPvpSubmenu(); } }
    ]);
  }

  function openGatherCraftHubSubmenu() {
    var vps = getVpsClient();
    var activeTrade = (vps && typeof vps.getActiveTrade === "function") ? vps.getActiveTrade() : null;
    pushSubmenu("หมวด 2: กระเป๋า เก็บเกี่ยว แลกเปลี่ยน และเศรษฐกิจ", [
      { label: "เก็บเกี่ยววัตถุดิบและเก็บของบริเวณนี้ทันที (ปุ่ม E หรือเลข 5)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.gatherResourceHere === "function") window.ThaiHistoryLivingWorld.gatherResourceHere(); } },
      { label: "เปิดกระเป๋าไอเทมและอุปกรณ์ (ปุ่ม D หรือ I)", run: function () { closeAudioMenu(true); var bagBtn = (typeof document !== "undefined") ? document.getElementById("btn-town-bag") : null; if (bagBtn) bagBtn.click(); else if (window.ThaiHistoryLivingWorld) window.ThaiHistoryLivingWorld.openWorld(); } },
      { label: activeTrade ? "แลกเปลี่ยนปลอดภัย 2 ขั้นตอน (กำลังดำเนินการ)" : "แลกเปลี่ยนปลอดภัย 2 ขั้นตอน (Escrow Trade)", run: function () { openEscrowTradeSubmenu(); } },
      { label: "ตลาดประมูลสดข้ามผู้เล่น (" + rt.marketListings.length + " รายการ)", run: function () { openMarketSubmenu(); } },
      { label: "บ้าน ที่ดิน ฟาร์มเกษตร และความหิว (Shift+F)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryHomestead) window.ThaiHistoryHomestead.openPanel(); } },
      { label: "ตกปลาลุ่มน้ำประวัติศาสตร์และสมุดสะสมปลา (Shift+L)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryFishing) window.ThaiHistoryFishing.openPanel(); } },
      { label: "บ้านเมือง เศรษฐกิจ คลังหลวง และชีวิตประจำวัน", run: function () { openRoyalEconomySubmenu(); } }
    ]);
  }

  function openTravelWorldHubSubmenu() {
    pushSubmenu("หมวด 3: เดินทาง ข้ามยุค และผจญภัย", [
      { label: "เดินทางเปลี่ยนเมืองและยุคสมัย (4 ยุค 21 เมือง)", run: function () { openTownDrawerFromMenu("town-sec-travel"); } },
      { label: "โลกมีชีวิตเต็มรูปแบบ (แผนที่ ภารกิจ NPC กระเป๋า - Alt+J)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryLivingWorld) window.ThaiHistoryLivingWorld.openWorld(); } },
      { label: "โลกเกมออนไลน์ RPG แฟนตาซี (ครู NPC แต่งงาน ทายาท - Alt+O)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryOnlineRPG) window.ThaiHistoryOnlineRPG.openPanel(); } },
      { label: "สำนักประวัติศาสตร์ 4 ยุค", run: function () { openEraGuildSubmenu(); } },
      { label: "โหมดเนื้อเรื่อง ด่านต่อสู้ มินิเกม และคลังความรู้ 5 สาระ", run: function () { openQuickModesSubmenu(); } }
    ]);
  }

  function openSocialCommunityHubSubmenu() {
    var vps = getVpsClient();
    var reqBadge = rt.incomingFriendRequests.length + rt.incomingMeetInvites.length;
    var myGuildNow = (vps && typeof vps.getGuild === "function") ? vps.getGuild() : (rt.myGuild || null);
    var guildsListNow = (vps && typeof vps.getGuildsList === "function") ? vps.getGuildsList() : (rt.guildsList || []);
    var onlineGuildLabel = myGuildNow
      ? ("กิลด์ออนไลน์: " + sanitizeInput(myGuildNow.name || "กิลด์", 40) + " [" + sanitizeInput(myGuildNow.tag || "GLD", 8) + "] สมาชิก " + Number(myGuildNow.memberCount || (Array.isArray(myGuildNow.members) ? myGuildNow.members.length : 1)) + " คน")
      : ("กิลด์ออนไลน์ (" + guildsListNow.length + " กิลด์เปิดรับ)");
    var unreadMail = (vps && typeof vps.getUnreadMailCount === "function") ? Number(vps.getUnreadMailCount() || 0) : 0;
    var partyLabel = rt.myPartyCode ? ("ปาร์ตี้และภารกิจร่วมทีม (สมาชิก " + getPartyMembers().length + " คน)") : ("ปาร์ตี้และภารกิจร่วมทีม (" + rt.parties.length + " ทีมเปิดรับ)");
    pushSubmenu("หมวด 4: สังคมออนไลน์ กิลด์ ปาร์ตี้ และจดหมาย", [
      { label: "ผู้เล่นออนไลน์และส่องโปรไฟล์ (" + Math.max(1, rt.players.length) + " คน)", run: function () { openOnlinePlayersSubmenu(); } },
      { label: "เพื่อนออนไลน์และคำขอเป็นเพื่อน (" + friendList.length + " คน" + (reqBadge ? (", รอตอบรับ " + reqBadge) : "") + ")", run: function () { openFriendsSubmenu(); } },
      { label: partyLabel, run: function () { openPartySubmenu(); } },
      { label: onlineGuildLabel, run: function () { openOnlineGuildSubmenu(); } },
      { label: "กล่องจดหมายข้ามเครื่อง" + (unreadMail > 0 ? (" (ใหม่ " + unreadMail + " ฉบับ)") : ""), run: function () { openPlayerMailSubmenu(); } },
      { label: "สลับช่องแชต 4 ช่อง (ตอนนี้: " + getChannelLabel() + ")", run: function () {
        var order = ["world", "city", "party", "whisper"];
        var nextIdx = (order.indexOf(rt.activeChannel) + 1) % order.length;
        api.setChannel(order[nextIdx]);
        sfx.menuSelect();
        speak("ช่องแชต" + getChannelLabel(), "polite");
        if (menuStack.length > 1) menuStack.pop();
        openSocialCommunityHubSubmenu();
      } },
      { label: "หน้าต่างชุมชน กิลด์ จดหมาย และแลกโค้ดแบบเต็ม", run: function () { openTownDrawerFromMenu("town-sec-v311"); } }
    ]);
  }

  function openRankingsRewardsHubSubmenu() {
    var wd = getRedeemedCollection();
    pushSubmenu("หมวด 5: อันดับ ฉายา และของขวัญปีใหม่", [
      { label: "กระดานอันดับผู้เล่นเรียลไทม์", run: function () { openLeaderboardSubmenu(); } },
      { label: "แลกโค้ดกิจกรรมและคลังฉายา (" + wd.items.length + " ชิ้น" + (wd.equippedTitle ? (" · สวมใส่: " + wd.equippedTitle) : "") + ")", run: function () { openRedeemWardrobeSubmenu(); } },
      { label: "ของขวัญปีใหม่: ระฆังพรข้ามกาลเวลาและคำอวยพรจากปราชญ์ไทย (/blessing)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openBlessingDrawer(lastMenuTriggerEl); } },
      { label: "ของขวัญปีใหม่: สมุดบันทึกเกียรติยศการเดินทางของฉัน (/chronicle)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openChronicleDrawer(lastMenuTriggerEl); } }
    ]);
  }

  function openCoopClassroomHubSubmenu() {
    pushSubmenu("หมวด 7: ห้องเรียนสด คู่หูต่างสาย และเกียรติบัตร", [
      { label: "ภารกิจคู่หูต่างสาย ตาบอดและตาดีเล่นด้วยกัน (Co-op Chronicle)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openCoopChronicleDrawer(lastMenuTriggerEl); } },
      { label: "ห้องเรียนสดสำหรับครู รหัส 6 หลักและส่งออกคะแนน CSV", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openClassroomDrawer(lastMenuTriggerEl); } },
      { label: "คลังเกียรติบัตรดิจิทัล (ดาวน์โหลดภาพ PNG และคัดลอกข้อความ)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openCertificatesDrawer(lastMenuTriggerEl); } },
      { label: "ศูนย์การเรียนรู้และคลังข้อสอบ v34 ครบชุด", run: function () { openV34AcademySubmenu(); } }
    ]);
  }

  function openSettingsAndGuideSubmenu() {
    pushSubmenu("หมวด 8: ตั้งค่า คู่มือ และระบบแอดมิน", [
      { label: "ฟังคู่มือเล่นเกม 60 วินาที (เสียงบรรยาย + ข้อความเต็ม)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openOnboardingGuideDrawer(lastMenuTriggerEl); } },
      { label: "ศูนย์ตั้งค่า Universal Design (สี 7:1 · อักษร 200% · คำบรรยายเสียงสด · ฉากภาพ 2 มิติ /ud)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openUniversalDesignDrawer === "function") window.ThaiHistoryV34Academy.openUniversalDesignDrawer(lastMenuTriggerEl); } },
      { label: "เกี่ยวกับเกมและผู้พัฒนา (โปรไฟล์ผู้สร้าง · WCAG 2.2 AA · ลิขสิทธิ์เสียง)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openAboutCreatorDrawer(lastMenuTriggerEl); } },
      { label: "ตั้งค่าเสียง คู่มือปุ่มลัด ทำเนียบทีมงาน และผู้ดูแลระบบ", run: function () { openSystemSubmenu(); } }
    ]);
  }

  function openV34AcademySubmenu() {
    pushSubmenu("ศูนย์การเรียนรู้และคลังข้อสอบ v34 (8 ระบบ)", [
      { label: "1. สนามประลองข้อสอบสังคมศึกษาและประวัติศาสตร์ (6 สนามสอบ 96 ข้อ)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openExamArenaDrawer(lastMenuTriggerEl); } },
      { label: "2. ภารกิจท้าทายประวัติศาสตร์รายวัน (Daily Challenge 5 ข้อ/วัน)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openDailyChallengeDrawer(lastMenuTriggerEl); } },
      { label: "3. พิพิธภัณฑ์เสียงประวัติศาสตร์ไทย 3 มิติ (4 ยุค 12 โบราณวัตถุ)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openAudioMuseumDrawer(lastMenuTriggerEl); } },
      { label: "4. ภารกิจคู่หูต่างสาย ตาบอดและตาดีเล่นด้วยกัน (Co-op Chronicle)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openCoopChronicleDrawer(lastMenuTriggerEl); } },
      { label: "5. ห้องเรียนสดสำหรับครู รหัส 6 หลักและส่งออกคะแนน CSV", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openClassroomDrawer(lastMenuTriggerEl); } },
      { label: "6. คลังเกียรติบัตรดิจิทัล (ดาวน์โหลดภาพ PNG และคัดลอกข้อความ)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openCertificatesDrawer(lastMenuTriggerEl); } },
      { label: "7. ฟังคู่มือเล่นเกม 60 วินาที (เสียงบรรยาย + ข้อความเต็ม)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openOnboardingGuideDrawer(lastMenuTriggerEl); } },
      { label: "8. เกี่ยวกับเกมและผู้พัฒนา (พลเทพ เทพูปถัมภ์ · WCAG 2.2 AA · ลิขสิทธิ์เสียง CC0)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openAboutCreatorDrawer(lastMenuTriggerEl); } },
      { label: "9. ของขวัญปีใหม่: ระฆังพรข้ามกาลเวลาและคำอวยพรจากปราชญ์ไทย", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openBlessingDrawer(lastMenuTriggerEl); } },
      { label: "10. ของขวัญปีใหม่: สมุดบันทึกเกียรติยศการเดินทางของฉัน (Audio Recap)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openChronicleDrawer(lastMenuTriggerEl); } }
    ]);
  }

  function openOnlinePlayersSubmenu() {
    var items = rt.players.length > 0 ? rt.players.map(function (p) {
      return {
        label: (p.alias || "ผู้เล่น") + " Lv." + (p.level || 1) + " — " + formatPlayerLocation(p) + (p.party ? " [มีปาร์ตี้]" : ""),
        run: function () {
          sfx.menuSelect();
          pushSubmenu("โปรไฟล์ของ " + (p.alias || "ผู้เล่น"), [
            { label: "เดินทางไปหา " + (p.alias || "ผู้เล่น") + " ที่ " + formatPlayerLocation(p), run: function () { travelToFriend(p.uid || p.alias); closeAudioMenu(true); } },
            { label: "ทักทาย " + (p.alias || "ผู้เล่น"), run: function () { greetPlayer(p.uid || p.alias); } },
            { label: "ส่งคำขอเป็นเพื่อนกับ " + (p.alias || "ผู้เล่น"), run: function () { sendFriendRequest(p.uid || p.alias); } },
            { label: "เชิญ " + (p.alias || "ผู้เล่น") + " เข้าปาร์ตี้", run: function () { inviteFriendToParty(p.uid || p.alias); } },
            { label: "ส่งของขวัญทองคำ 20 เหรียญให้ " + (p.alias || "ผู้เล่น"), run: function () { sendGiftToPlayer(p.uid || p.alias, 20, "ของขวัญจากสหาย"); } },
            { label: "ชวนแลกเปลี่ยนปลอดภัย 2 ขั้นตอนกับ " + (p.alias || "ผู้เล่น"), run: function () { proposeTradeWithPlayer(p.uid || p.alias); } },
            { label: "แชตส่วนตัว (กระซิบ) ถึง " + (p.alias || "ผู้เล่น"), run: function () { rt.whisperTarget = p.alias || ""; api.setChannel("whisper"); speak("ตั้งช่องแชตส่วนตัวถึง " + rt.whisperTarget + " แล้ว", "polite"); } },
            { label: "ชวน " + (p.alias || "ผู้เล่น") + " ดวล PvP สด", run: function () { challengePlayerToDuel(p.uid || p.alias); } },
            { label: "ชวน " + (p.alias || "ผู้เล่น") + " มาพบที่เมืองนี้", run: function () { inviteFriendToMeet(p.uid || p.alias); } },
            { label: "ปิดเสียง (Mute) " + (p.alias || "ผู้เล่น"), run: function () { mutePlayer(p.alias, p.uid); } },
            { label: "บล็อก (Block) " + (p.alias || "ผู้เล่น"), run: function () { blockPlayer(p.alias, p.uid); } }
          ]);
        }
      };
    }) : [{ label: "ตอนนี้มีคุณออนไลน์อยู่คนเดียว", run: function () { sfx.menuBack(); } }];
    pushSubmenu("ผู้เล่นออนไลน์ตอนนี้", items);
  }

  function openOnlinePlayersMenu() {
    openAudioMenu();
    openOnlinePlayersSubmenu();
  }

  function openFriendsSubmenu() {
    var items = [];
    rt.incomingFriendRequests.forEach(function (req) {
      items.push({
        label: "[คำขอเพื่อนใหม่] ตอบรับ " + req.fromAlias + " เป็นเพื่อน",
        run: function () { acceptFriendRequest(req.fromUid); stepBackMenu(); }
      });
      items.push({
        label: "[ปฏิเสธ] คำขอเป็นเพื่อนจาก " + req.fromAlias,
        run: function () { declineFriendRequest(req.fromUid); stepBackMenu(); }
      });
    });
    rt.incomingMeetInvites.forEach(function (inv) {
      items.push({
        label: "[คำชวนพบปะ] ไปพบ " + inv.fromAlias + " ที่ " + formatPlayerLocation(inv),
        run: function () { acceptMeetInvite(inv.id); closeAudioMenu(true); }
      });
    });
    var friends = getFriendsWithStatus();
    if (friends.length === 0) {
      items.push({ label: "ยังไม่มีเพื่อนในรายชื่อ (เลือกผู้เล่นออนไลน์เพื่อส่งคำขอเป็นเพื่อนได้)", run: function () { sfx.menuBack(); } });
    } else {
      friends.forEach(function (f) {
        items.push({
          label: f.alias + " — " + (f.online ? ("ออนไลน์ที่ " + f.locationLabel) : "ออฟไลน์"),
          run: function () {
            pushSubmenu("เพื่อน: " + f.alias, [
              { label: "เดินทางไปเมือง/ห้องของ " + f.alias, run: function () { travelToFriend(f.alias); closeAudioMenu(true); } },
              { label: "ชวน " + f.alias + " มาพบที่เมืองนี้", run: function () { inviteFriendToMeet(f.alias); } },
              { label: "เชิญ " + f.alias + " เข้าปาร์ตี้", run: function () { inviteFriendToParty(f.alias); } },
              { label: "คุยแชตส่วนตัว (กระซิบ) กับ " + f.alias, run: function () { rt.whisperTarget = f.alias; api.setChannel("whisper"); speak("สลับเป็นช่องกระซิบถึง " + f.alias + " แล้ว", "polite"); } },
              { label: "ลบ " + f.alias + " ออกจากรายชื่อเพื่อน", run: function () { removeFriend(f.alias); stepBackMenu(); } }
            ]);
          }
        });
      });
    }
    pushSubmenu("เพื่อนออนไลน์และคำชวน", items);
  }

  function openPartySubmenu() {
    var items = [];
    rt.incomingPartyInvites.forEach(function (inv) {
      items.push({
        label: "[คำเชิญเข้าปาร์ตี้] ตอบรับปาร์ตี้ \"" + inv.partyName + "\" ของ " + inv.fromAlias,
        run: function () { acceptPartyInvite(inv.id); stepBackMenu(); }
      });
      items.push({
        label: "[ปฏิเสธ] คำเชิญปาร์ตี้ของ " + inv.fromAlias,
        run: function () { declinePartyInvite(inv.id); stepBackMenu(); }
      });
    });
    if (rt.myPartyCode) {
      var mems = getPartyMembers();
      items.push({ label: "สมาชิกในปาร์ตี้ (" + mems.length + " คน): " + mems.map(function (m) { return m.alias; }).join(", "), run: function () { speak("สมาชิกปาร์ตี้ตอนนี้: " + mems.map(function (m) { return m.alias; }).join(", "), "polite"); } });
      items.push({ label: "เปิด/เข้าร่วมห้องสืบคดีประวัติศาสตร์ร่วมกับปาร์ตี้ (Co-op)", run: function () { closeAudioMenu(true); openPartyCoopDetective(); } });
      items.push({ label: "สลับเป็นช่องแชตปาร์ตี้", run: function () { api.setChannel("party"); speak("สลับเป็นช่องแชตปาร์ตี้แล้ว", "polite"); closeAudioMenu(true); } });
      items.push({ label: "ออกจากปาร์ตี้ปัจจุบัน", run: function () { leaveBossParty(); stepBackMenu(); } });
    } else {
      items.push({ label: "สร้างปาร์ตี้ใหม่ (รับโบนัส EXP +25% และเล่นสืบคดีร่วมกัน)", run: function () { createBossParty(); stepBackMenu(); } });
    }
    rt.parties.forEach(function (rm) {
      items.push({
        label: "เข้าร่วมทีม: " + rm.name + " (หัวหน้า: " + (rm.hostAlias || "ผู้เล่น") + ")",
        run: function () { joinBossParty(rm._key); stepBackMenu(); }
      });
    });
    pushSubmenu("ปาร์ตี้และภารกิจร่วมทีม", items);
  }

  function openWorldBossSubmenu() {
    var wb = rt.worldBoss || { name: BOSS_ROSTER[0].name, hp: BOSS_ROSTER[0].maxHp, maxHp: BOSS_ROSTER[0].maxHp };
    var liveTag = isVpsConfirmedFallback() ? "ระบบสำรอง" : "ออนไลน์เรียลไทม์";
    pushSubmenu("บอสโลก — " + liveTag, [
      { label: "โจมตี " + wb.name + " ทันที (เหลือเลือด " + wb.hp + "/" + wb.maxHp + ")", run: function () {
          strikeWorldBoss();
          var cur = rt.worldBoss || wb;
          menuStack[menuStack.length - 1].items[0].label = "โจมตี " + cur.name + " ทันที (เหลือเลือด " + cur.hp + "/" + cur.maxHp + ")";
          renderAudioMenu();
      } },
      { label: "หลบการโจมตีบอสโลก (กดปุ่ม G เมื่อมีเสียงเตือน รับโบนัสโต้กลับ +20)", run: function () { dodgeWorldBoss(); } },
      { label: "ท่าไม้ตายคริติคอล (ดาเมจแรง คูลดาวน์ 12 วิ)", run: function () { strikeWorldBossSkill("crit"); } },
      { label: "ตั้งโล่และปลุกใจปาร์ตี้ (ฟื้น HP +35 คูลดาวน์ 15 วิ)", run: function () { strikeWorldBossSkill("rally"); } },
      { label: "ฟังสถานะบอสโลกและโบนัสปาร์ตี้", run: function () {
          var cur = rt.worldBoss || wb;
          speak(cur.name + " เหลือเลือด " + cur.hp + "/" + cur.maxHp + (rt.myPartyCode ? " · โบนัสปาร์ตี้ +25% EXP" : ""), "polite");
      } }
    ]);
  }

  function openLivingWorldCombatSubmenu() {
    var vps = getVpsClient();
    var ents = (vps && typeof vps.getRoomEntities === "function") ? vps.getRoomEntities() : [];
    var liveEvt = (vps && typeof vps.getActiveWorldEvent === "function") ? vps.getActiveWorldEvent() : null;
    var items = [];
    if (liveEvt) {
      items.push({
        label: "[กิจกรรมโลกกำลังเปิด] เข้าร่วม " + sanitizeInput(liveEvt.title || "กิจกรรมประวัติศาสตร์ไทย", 56) + " รับเหรียญและบารมี",
        run: function () { joinActiveWorldEvent(); }
      });
    } else {
      items.push({
        label: "ตรวจสอบกิจกรรมประวัติศาสตร์ไทยประจำชั่วโมง",
        run: function () {
          if (vps && typeof vps.getWorldState === "function") {
            vps.getWorldState().then(function (r) {
              var ev = r && r.ok && r.data && r.data.activeWorldEvent;
              speak(ev ? ("กิจกรรมที่เปิดอยู่ตอนนี้: " + ev.title) : "ขณะนี้กำลังรอกิจกรรมประวัติศาสตร์ไทยรอบถัดไปครับ", "polite");
            });
          } else {
            speak("กิจกรรมประวัติศาสตร์ไทยจะหมุนเวียนอัตโนมัติบนเซิร์ฟเวอร์ออนไลน์ครับ", "polite");
          }
        }
      });
    }
    if (ents.length > 0) {
      ents.forEach(function (e) {
        items.push({
          label: "[โจมตี] " + sanitizeInput(e.name || "ศัตรูในพื้นที่", 48) + " (พลัง " + Number(e.hp || 0) + "/" + Number(e.maxHp || 100) + ")",
          run: function () { strikeNearestRoomEntity(e.id); }
        });
      });
    } else {
      items.push({
        label: "โจมตีศัตรูที่อยู่ใกล้ที่สุดในโซนนี้",
        run: function () { strikeNearestRoomEntity(); }
      });
    }
    items.push({
      label: "โหมดเสียงต่อสู้เร็วสำหรับผู้เล่นชำนาญ: " + (fastCombatAudioMode ? "เปิดอยู่" : "ปิดอยู่"),
      run: function () {
        toggleFastCombatAudioMode();
        menuStack.pop();
        openLivingWorldCombatSubmenu();
      }
    });
    pushSubmenu("ศัตรูในพื้นที่และกิจกรรมโลกออนไลน์", items);
  }

  function openCoopRaidSubmenu() {
    var vps = getVpsClient();
    var raid = (vps && typeof vps.getActiveRaid === "function") ? vps.getActiveRaid() : null;
    var openRaids = (vps && typeof vps.getOpenRaids === "function") ? vps.getOpenRaids() : [];
    var items = [];
    if (raid) {
      items.push({
        label: "สถานะศึก: " + sanitizeInput(raid.title || raid.scenarioId, 52) + " เวฟ " + Number(raid.wave || 1) + "/" + Number(raid.maxWaves || 3) + " — " + sanitizeInput(raid.enemyName || "ข้าศึก", 36) + " (" + Number(raid.enemyHp || 0) + "/" + Number(raid.enemyMaxHp || 0) + ")",
        run: function () { speak("ศึก Co-op เวฟ " + raid.wave + " ศัตรูเหลือพลัง " + raid.enemyHp + " หน่วย", "assertive"); }
      });
      items.push({ label: "ออกอาวุธโจมตีข้าศึก (Strike)", run: function () { performRaidAction("strike"); } });
      items.push({ label: "ตั้งโล่ป้องกันให้ทีม (Guard)", run: function () { performRaidAction("guard"); } });
      items.push({ label: "รักษาฟื้นพลังทั้งปาร์ตี้ (Heal)", run: function () { performRaidAction("heal"); } });
      items.push({ label: "ออกจากห้องศึก Co-op", run: function () { leaveCoopRaid(); stepBackMenu(); } });
    } else {
      items.push({ label: "เปิดศึก: ป้องกันกำแพงพระนครศรีอยุธยา (บทบาทนักรบ)", run: function () { createCoopRaid("ayutthaya_wall", "warrior"); stepBackMenu(); } });
      items.push({ label: "เปิดศึก: กองหน้ายุทธหัตถีหนองสาหร่าย (บทบาทองครักษ์)", run: function () { createCoopRaid("yutthahatthi_vanguard", "guardian"); stepBackMenu(); } });
      items.push({ label: "เปิดศึก: ปราบโจรสลัดอ่าวสยาม (บทบาทหมอหลวง)", run: function () { createCoopRaid("gulf_pirates", "healer"); stepBackMenu(); } });
      items.push({
        label: "รีเฟรชรายชื่อห้องศึก Co-op ที่เปิดรับสมาชิก",
        run: function () {
          if (vps && typeof vps.listCoopRaids === "function") vps.listCoopRaids();
          speak("กำลังค้นหาห้องศึกประวัติศาสตร์ Co-op ที่เปิดรับอยู่ครับ", "polite");
        }
      });
      openRaids.slice(0, 10).forEach(function (r) {
        items.push({
          label: "[เข้าร่วม] " + sanitizeInput(r.title || r.scenarioId, 44) + " (สมาชิก " + Number(r.memberCount || 1) + "/4)",
          run: function () { joinCoopRaid(r.id, "warrior"); stepBackMenu(); }
        });
      });
    }
    pushSubmenu("ศึกประวัติศาสตร์ Co-op ปาร์ตี้ (VPS)", items);
  }

  function openEscrowTradeSubmenu() {
    var vps = getVpsClient();
    var tr = (vps && typeof vps.getActiveTrade === "function") ? vps.getActiveTrade() : null;
    var items = [];
    if (tr) {
      items.push({
        label: "สถานะการแลกเปลี่ยน: รหัส " + sanitizeInput(tr.id, 32) + " (ระบบล็อก 2 ขั้นตอนป้องกันการสลับของ)",
        run: function () { speak("กำลังอยู่ในห้องแลกเปลี่ยนปลอดภัย หากฝ่ายใดแก้ข้อเสนอ ระบบจะปลดล็อกให้ตรวจใหม่ทันทีครับ", "polite"); }
      });
      items.push({ label: "ใส่ข้อเสนอเหรียญทอง 50 เหรียญ", run: function () { setTradeGoldOffer(50); } });
      items.push({ label: "ใส่ข้อเสนอเหรียญทอง 100 เหรียญ", run: function () { setTradeGoldOffer(100); } });
      items.push({ label: "ขั้นที่ 1: ล็อกข้อเสนอของฉัน (Lock)", run: function () { lockActiveTrade(); } });
      items.push({ label: "ขั้นที่ 2: ยืนยันแลกเปลี่ยนทันที (Confirm)", run: function () { confirmActiveTrade(); stepBackMenu(); } });
      items.push({ label: "ยกเลิกการแลกเปลี่ยน (Cancel)", run: function () { cancelActiveTrade(); stepBackMenu(); } });
    } else {
      items.push({
        label: "เลือกผู้เล่นออนไลน์จากเมนูรายชื่อผู้เล่นเพื่อเริ่มแลกเปลี่ยนปลอดภัย 2 ขั้นตอน",
        run: function () { openOnlinePlayersSubmenu(); }
      });
    }
    pushSubmenu("แลกเปลี่ยนปลอดภัย 2 ขั้นตอน (Escrow Trade)", items);
  }

  function openMarketSubmenu() {
    var auth = getAuthContext();
    var items = [
      { label: "รีเฟรชรายการสินค้าตลาดออนไลน์ล่าสุด", run: function () { browseMarket(40); speak("กำลังโหลดรายการสินค้าตลาดล่าสุด", "polite"); } },
      { label: "ลงขาย เครื่องสังคโลกโบราณ (ราคา 120 เหรียญ)", run: function () { listItemOnMarket("celadon_vase", "เครื่องสังคโลกโบราณ", 120, 1); stepBackMenu(); } },
      { label: "ลงขาย เหล็กน้ำพี้บริสุทธิ์ (ราคา 250 เหรียญ)", run: function () { listItemOnMarket("ore_namphi", "เหล็กน้ำพี้บริสุทธิ์", 250, 1); stepBackMenu(); } }
    ];
    rt.marketListings.slice(0, 15).forEach(function (it) {
      var mine = it.sellerUid === auth.uid;
      items.push({
        label: (mine ? "[ยกเลิกขาย] " : "[ซื้อทันที] ") + it.itemName + " ราคา " + it.price + " เหรียญ โดย " + it.sellerAlias,
        run: function () { if (mine) cancelMarketListing(it._id); else buyMarketListing(it._id); stepBackMenu(); }
      });
    });
    pushSubmenu("ตลาดประมูลสดข้ามผู้เล่น" + (isVpsLive() ? " (เซิร์ฟเวอร์หลัก)" : " (ระบบสำรอง)"), items);
  }

  function openPvpSubmenu() {
    var items = [];
    var vps = getVpsClient();
    var pending = vps ? vps.getPendingDuel() : null;
    var active = vps ? vps.getActiveDuel() : null;
    if (active) {
      items.push({ label: "ออกอาวุธโจมตีคู่ต่อสู้ PvP ทันที (หรือกดปุ่ม A)", run: function () { strikePvpDuel(); } });
    }
    if (pending && pending.direction === "incoming") {
      items.push({ label: "ตอบรับคำท้า PvP จาก " + pending.challengerName, run: function () { acceptPvpDuel(pending.duelId); stepBackMenu(); } });
    }
    items.push({ label: "จับคู่หรือเปิดห้องดวลสด PvP (" + rt.duels.length + " ห้องออนไลน์)", run: function () { createOrJoinPvpDuel(); } });
    pushSubmenu("ลานประลอง PvP สด" + (isVpsLive() ? " (เซิร์ฟเวอร์หลัก)" : " (ระบบสำรอง)"), items);
  }

  function openOnlineGuildSubmenu() {
    var vps = getVpsClient();
    var myGuild = (vps && typeof vps.getGuild === "function") ? vps.getGuild() : (rt.myGuild || null);
    var guilds = (vps && typeof vps.getGuildsList === "function") ? vps.getGuildsList() : (rt.guildsList || []);
    var items = [];
    if (myGuild) {
      var mems = Array.isArray(myGuild.members) ? myGuild.members : [];
      var memText = mems.length
        ? mems.map(function (m) { return sanitizeInput(m.displayName || m.alias || m.uid || "สมาชิก", 32); }).join(", ")
        : (Number(myGuild.memberCount || 1) + " คน");
      items.push({
        label: "ข้อมูลกิลด์ปัจจุบัน: " + sanitizeInput(myGuild.name || "กิลด์", 48) + " [" + sanitizeInput(myGuild.tag || "GLD", 8) + "] — ฟังรายชื่อสมาชิก",
        run: function () {
          speak("คุณอยู่ในกิลด์ " + (myGuild.name || "") + " แท็ก " + (myGuild.tag || "") + " สมาชิก: " + memText + " พิมพ์ /g ตามด้วยข้อความในแชตเพื่อคุยกับกิลด์ได้ทันที", "assertive");
        }
      });
      items.push({
        label: "วิธีส่งข้อความแชตกิลด์: พิมพ์ /g ข้อความ ในช่องแชต",
        run: function () { speak("วิธีแชตกิลด์: พิมพ์ /g เว้นวรรค ตามด้วยข้อความ ในช่องแชตโลกเดินจริงครับ", "polite"); }
      });
      items.push({
        label: "ตรวจสอบภารกิจกิลด์รายสัปดาห์ (Co-op Guild Quest)",
        run: function () {
          var gq = (vps && typeof vps.getGuildQuest === "function") ? vps.getGuildQuest() : null;
          checkGuildQuestStatus();
          if (gq) {
            speak("ภารกิจกิลด์สัปดาห์นี้: " + (gq.title || "ร่วมแรงร่วมใจ") + " คืบหน้า " + Number(gq.progress || 0) + " จาก " + Number(gq.target || 20) + (gq.completed ? " (สำเร็จแล้ว!)" : ""), "assertive");
          } else {
            speak("กำลังดึงข้อมูลภารกิจกิลด์รายสัปดาห์จากเซิร์ฟเวอร์ครับ", "polite");
          }
        }
      });
      items.push({
        label: "ออกจากกิลด์ออนไลน์ปัจจุบัน",
        run: function () {
          leaveOnlineGuild();
          stepBackMenu();
        }
      });
    } else {
      items.push({
        label: "รีเฟรชรายชื่อกิลด์ออนไลน์ทั้งหมดจาก VPS",
        run: function () {
          listOnlineGuilds(30);
          speak("กำลังดึงรายชื่อกิลด์ออนไลน์ล่าสุดจากเซิร์ฟเวอร์หลักครับ", "polite");
        }
      });
      items.push({
        label: "วิธีสร้างกิลด์ใหม่: พิมพ์ /guild create ชื่อกิลด์ แท็ก ในช่องแชต",
        run: function () { speak("วิธีสร้างกิลด์ใหม่: พิมพ์ /guild create ชื่อกิลด์ แท็ก ในช่องแชต หรือสร้างจากหน้าเมืองออนไลน์ครับ", "polite"); }
      });
      if (guilds.length > 0) {
        guilds.slice(0, 15).forEach(function (g) {
          items.push({
            label: "[เข้าร่วมกิลด์] " + sanitizeInput(g.name || "กิลด์", 40) + " [" + sanitizeInput(g.tag || "GLD", 8) + "] (สมาชิก " + Number(g.memberCount || 1) + " คน)",
            run: function () {
              joinOnlineGuild(g.id);
              stepBackMenu();
            }
          });
        });
      } else {
        items.push({
          label: "ยังไม่มีรายชื่อกิลด์ที่โหลดมา (กดรีเฟรชด้านบน หรือสร้างกิลด์แรกของเซิร์ฟเวอร์)",
          run: function () {
            listOnlineGuilds(30);
            speak("ส่งคำขอดึงรายชื่อกิลด์แล้ว หากยังไม่มีกิลด์สามารถพิมพ์ /guild create ชื่อกิลด์ แท็ก ได้เลยครับ", "polite");
          }
        });
      }
    }
    pushSubmenu("กิลด์ออนไลน์จริง (VPS)", items);
  }

  function openPlayerMailSubmenu() {
    var buildMailItems = function (inbox) {
      var list = Array.isArray(inbox) ? inbox : [];
      var items = [
        {
          label: "รีเฟรชกล่องจดหมายจากเซิร์ฟเวอร์หลัก VPS",
          run: function () {
            fetchPlayerMail(20).then(function (res) {
              var fresh = (res && res.ok && res.data && Array.isArray(res.data.inbox)) ? res.data.inbox : [];
              if (menuOpen && menuStack.length && menuStack[menuStack.length - 1].title.indexOf("กล่องจดหมาย") === 0) {
                menuStack[menuStack.length - 1].items = buildMailItems(fresh);
                menuIndex = 0;
                renderAudioMenu(true);
              }
              speak("โหลดกล่องจดหมายล่าสุดแล้ว มีทั้งหมด " + fresh.length + " ฉบับ", "polite");
            });
          }
        },
        {
          label: "วิธีส่งจดหมายผ่านแชต: พิมพ์ /mail ชื่อผู้รับ | หัวข้อ | ข้อความ",
          run: function () { speak("วิธีส่งจดหมายข้ามเครื่อง: พิมพ์ /mail ชื่อผู้รับ | หัวข้อ | ข้อความ ในช่องแชต หรือส่งจากหน้าเมืองออนไลน์ครับ", "polite"); }
        }
      ];
      if (!list.length) {
        items.push({
          label: "ยังไม่มีจดหมายในกล่องขาเข้าตอนนี้",
          run: function () { speak("กล่องจดหมายว่างอยู่ครับ", "polite"); }
        });
      } else {
        list.slice(0, 15).forEach(function (m) {
          var badge = m.isRead ? "[อ่านแล้ว] " : "[ยังไม่อ่าน] ";
          var fromName = sanitizeInput(m.fromName || "ผู้เล่น", 40);
          var subj = sanitizeInput(m.subject || "(ไม่มีหัวข้อ)", 80);
          var bodyText = sanitizeInput(m.body || "", 400);
          items.push({
            label: badge + "จาก " + fromName + ": " + subj,
            run: function () {
              speak("จดหมายจาก " + fromName + " เรื่อง " + subj + " เนื้อหา: " + bodyText, "assertive");
              if (!m.isRead && m.id) {
                m.isRead = true;
                markPlayerMailRead(m.id).then(function () {
                  if (menuOpen && menuStack.length && menuStack[menuStack.length - 1].title.indexOf("กล่องจดหมาย") === 0) {
                    menuStack[menuStack.length - 1].items = buildMailItems(list);
                    renderAudioMenu(false);
                  }
                });
              }
            }
          });
        });
      }
      return items;
    };
    pushSubmenu("กล่องจดหมายข้ามเครื่อง (กำลังโหลด...)", buildMailItems([]));
    fetchPlayerMail(20).then(function (res) {
      var fresh = (res && res.ok && res.data && Array.isArray(res.data.inbox)) ? res.data.inbox : [];
      var unread = (res && res.ok && res.data) ? Number(res.data.unreadCount || 0) : 0;
      if (menuOpen && menuStack.length && menuStack[menuStack.length - 1].title.indexOf("กล่องจดหมาย") === 0) {
        menuStack[menuStack.length - 1].title = "กล่องจดหมายข้ามเครื่อง (ยังไม่อ่าน " + unread + " ฉบับ)";
        menuStack[menuStack.length - 1].items = buildMailItems(fresh);
        menuIndex = 0;
        renderAudioMenu(true);
      }
    });
  }

  function openLeaderboardSubmenu() {
    var openCategory = function (sortBy, labelThai) {
      pushSubmenu("กระดานอันดับ: " + labelThai + " (กำลังโหลด...)", [
        { label: "กำลังดึงข้อมูลอันดับล่าสุดจาก VPS...", run: function () {} }
      ]);
      fetchVpsLeaderboard(sortBy, 15).then(function (res) {
        var entries = (res && res.ok && res.data && Array.isArray(res.data.entries)) ? res.data.entries : [];
        var items = entries.length
          ? entries.map(function (e, idx) {
              var rankNum = Number(e.rank || (idx + 1));
              var line = "อันดับ " + rankNum + ": " + sanitizeInput(e.displayName || "นักเดินทาง", 40) +
                " | เลเวล " + Number(e.level || 1) +
                " | เหรียญ " + Number(e.gold || 0) +
                " | บารมี " + Number(e.civicRep || 0) +
                " | ความรู้ 5 สาระ " + Number(e.encyclopediaScore || 0);
              return {
                label: line,
                run: function () { speak(line, "assertive"); }
              };
            })
          : [{ label: "ยังไม่มีข้อมูลอันดับในหมวดนี้ หรือเซิร์ฟเวอร์ยังไม่พร้อม", run: function () { speak("ยังไม่มีข้อมูลอันดับในหมวดนี้ครับ", "polite"); } }];
        if (menuOpen && menuStack.length && menuStack[menuStack.length - 1].title.indexOf("กระดานอันดับ: " + labelThai) === 0) {
          menuStack[menuStack.length - 1].title = "กระดานอันดับ: " + labelThai + " (" + entries.length + " อันดับ)";
          menuStack[menuStack.length - 1].items = items;
          menuIndex = 0;
          renderAudioMenu(true);
        }
      });
    };
    pushSubmenu("กระดานอันดับผู้เล่นเรียลไทม์ (VPS)", [
      { label: "อันดับเลเวลสูงสุด (Level)", run: function () { openCategory("level", "เลเวลสูงสุด"); } },
      { label: "อันดับเหรียญทองสูงสุด (Gold)", run: function () { openCategory("gold", "เหรียญทองสูงสุด"); } },
      { label: "อันดับบารมีพลเมืองสูงสุด (Civic Reputation)", run: function () { openCategory("civic_rep", "บารมีพลเมือง"); } },
      { label: "อันดับคลังความรู้ 5 สาระสูงสุด (Encyclopedia)", run: function () { openCategory("encyclopedia_score", "คลังความรู้ 5 สาระ"); } }
    ]);
  }

  function openRedeemWardrobeSubmenu() {
    var wd = getRedeemedCollection();
    var items = [
      {
        label: wd.equippedTitle
          ? ("ฉายาและของแต่งกายที่กำลังสวมใส่: " + wd.equippedTitle)
          : "ยังไม่ได้สวมใส่ฉายาหรือของแต่งกายจาก Redeem Code",
        run: function () {
          speak(wd.equippedTitle ? ("คุณกำลังสวมใส่ " + wd.equippedTitle + " อยู่ครับ") : "คุณยังไม่ได้สวมใส่ฉายาใดครับ", "polite");
        }
      }
    ];
    if (wd.equippedTitle) {
      items.push({
        label: "ถอดฉายาและของแต่งกายที่สวมใส่อยู่",
        run: function () {
          unequipRedeemedTitle();
          menuStack.pop();
          openRedeemWardrobeSubmenu();
        }
      });
    }
    if (wd.items.length > 0) {
      wd.items.forEach(function (it) {
        var isEq = wd.equippedCode && String(it.code || "").toUpperCase() === wd.equippedCode;
        items.push({
          label: (isEq ? "[กำลังสวมใส่อยู่] " : "[กด Enter เพื่อสวมใส่] ") + sanitizeInput(it.title || it.itemName || it.code, 72) + " (รหัส: " + sanitizeInput(it.code, 24) + ")",
          run: function () {
            if (isEq) {
              speak("คุณกำลังสวมใส่ " + (it.title || it.code) + " อยู่แล้วครับ", "polite");
            } else {
              equipRedeemedTitle(it.code);
              menuStack.pop();
              openRedeemWardrobeSubmenu();
            }
          }
        });
      });
    } else {
      items.push({
        label: "ยังไม่มีฉายาหรือของแต่งกายที่ปลดล็อก — พิมพ์ /redeem รหัสโค้ด ในช่องแชตเพื่อแลกรับ",
        run: function () { speak("พิมพ์ /redeem เว้นวรรค ตามด้วยรหัสโค้ดกิจกรรมในช่องแชต หรือกรอกในหน้าเมืองออนไลน์เพื่อปลดล็อกฉายาและของแต่งกายครับ", "polite"); }
      });
    }
    items.push({
      label: "วิธีแลกโค้ดใหม่ในแชต: พิมพ์ /redeem รหัสโค้ด",
      run: function () { speak("วิธีแลกโค้ดกิจกรรม: พิมพ์ /redeem ตามด้วยรหัสโค้ดในช่องแชต แล้วฉายาหรือของแต่งกายจะถูกบันทึกซิงก์ข้ามเครื่องให้อัตโนมัติครับ", "polite"); }
    });
    pushSubmenu("แลกโค้ดกิจกรรมและคลังฉายา (" + wd.items.length + " ชิ้น)", items);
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
    pushSubmenu("โหมดการเล่น มินิเกม และคลังความรู้", [
      { label: "โหมดเนื้อเรื่องหลัก 4 ยุคและโหมดการเล่นทั้งหมด", run: function () { openHubSubPanel("hub-sub-modes"); } },
      { label: "คลังประวัติศาสตร์ พิพิธภัณฑ์ และหอเกียรติยศ", run: function () { openHubSubPanel("hub-sub-archives"); } },
      { label: "สารานุกรม 5 สาระ ภูมิภาค และวัฒนธรรมไทย (K)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryCultureHeritage) window.ThaiHistoryCultureHeritage.openEncyclopediaModal("encyclopedia"); } },
      { label: "กิจกรรมเมือง มินิเกม และเครื่องมือเสริม", run: function () { openTownDrawerFromMenu("town-sec-e"); } },
      { label: "ด่านต่อสู้และสกิล (RPG)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryRPG) window.ThaiHistoryRPG.openRpgModal("combat"); } },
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
    var modeLabel = speechMode === "tts" ? "เสียงพูดเบราว์เซอร์ (TTS)" : "โปรแกรมอ่านหน้าจอ (ARIA)";
    var volPct = Math.round(masterVolume * 100);
    pushSubmenu("ตั้งค่า ระบบ และผู้ดูแล", [
      { label: "ศูนย์ตั้งค่า Universal Design (WCAG 2.2 AA · สี 7:1 · อักษร 200% · คำบรรยายเสียงสด · แถบสัมผัส)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openUniversalDesignDrawer === "function") window.ThaiHistoryV34Academy.openUniversalDesignDrawer(lastMenuTriggerEl); } },
      { label: "เปิดหน้าตั้งค่าระบบ เสียง ภาษา และตรวจเซิร์ฟเวอร์", run: function () { openHubSubPanel("hub-sub-settings"); } },
      { label: "ฟังคู่มือเล่นเกม 60 วินาที (เสียงบรรยาย + ข้อความเต็ม)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openOnboardingGuideDrawer(lastMenuTriggerEl); } },
      { label: "เกี่ยวกับเกมและผู้พัฒนา (พลเทพ เทพูปถัมภ์ · WCAG 2.2 AA · เครดิตเสียง CC0)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryV34Academy) window.ThaiHistoryV34Academy.openAboutCreatorDrawer(lastMenuTriggerEl); } },
      { label: "คู่มือการเล่นและปุ่มลัดคีย์บอร์ดทั้งหมด", run: function () { closeAudioMenu(true); var hb = document.getElementById("btn-help"); if (hb) hb.click(); } },
      { label: "ทำเนียบทีมงาน 5 แรงค์ (/stafflist)", run: function () { closeAudioMenu(true); if (window.ThaiHistoryStaffRanks) window.ThaiHistoryStaffRanks.openPublicDirectoryModal(); } },
      { label: "ศูนย์ควบคุมผู้ดูแลระบบ (Super Admin Dashboard · Alt+Shift+D)", run: function () {
          closeAudioMenu(true);
          if (typeof window !== "undefined" && typeof window.ThaiHistoryOpenAdmin === "function") {
            window.ThaiHistoryOpenAdmin();
          } else {
            openHubSubPanel("hub-sub-staff");
          }
      } },
      { label: "หน้าต่างผู้ดูแลและสิทธิ์ทีมงาน (GameMaster)", run: function () { openHubSubPanel("hub-sub-staff"); } },
      { label: "โหมดเสียงพูด: " + modeLabel, run: function () { toggleSpeechMode(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "เสียงสภาพแวดล้อมเฉพาะจุด: " + (ambienceState.enabled ? "เปิด" : "ปิด"), run: function () { toggleSpatialAmbience(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "อ่านข้อความล่าสุดซ้ำ (Shift+R)", run: function () { repeatLastSpoken(); } },
      { label: "อ่านข้อความแชตล่าสุดซ้ำ", run: function () { repeatLatestChatMessage(); } },
      { label: "ลดเสียงเกมลง 10% (ตอนนี้ " + volPct + "%)", run: function () { adjustMasterVolume(-0.1); menuStack.pop(); openSystemSubmenu(); } },
      { label: "เพิ่มเสียงเกมขึ้น 10% (ตอนนี้ " + volPct + "%)", run: function () { adjustMasterVolume(0.1); menuStack.pop(); openSystemSubmenu(); } },
      { label: "โหมดพูดสั้นกระชับ: " + (veteranBriefMode ? "เปิด" : "ปิด") + " (Shift+T)", run: function () { toggleVeteranBriefMode(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "โหมดเสียงต่อสู้เร็วสำหรับผู้เล่นชำนาญ: " + (fastCombatAudioMode ? "เปิด" : "ปิด"), run: function () { toggleFastCombatAudioMode(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "เสียงแจ้งเตือนแชต: " + (chatSoundEnabled ? "เปิด" : "ปิด"), run: function () { toggleChatSound(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "ความเป็นส่วนตัวตำแหน่ง: " + (hideLocationEnabled ? "ซ่อนอยู่" : "แสดงอยู่"), run: function () { toggleHideLocation(); menuStack.pop(); openSystemSubmenu(); } },
      { label: "สำรองเซฟฉุกเฉิน 3 ช่องทันที", run: function () { saveRollingBackup(); sfx.menuSelect(); speak("สำรองเซฟเรียบร้อย", "polite"); } },
      { label: "กู้คืนเซฟจากช่องสำรองล่าสุด", run: function () { restoreRollingBackup(0); } },
      { label: "เทศกาลประจำวัน: " + fest, run: function () { speak(fest, "polite"); } },
      { label: "ออกจากระบบกลับหน้าเข้าสู่ระบบ", run: function () {
          closeAudioMenu(true);
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") window.ThaiHistoryLivingWorld.closeWorld();
          if (window.TH_TOWN_FLOW && typeof window.TH_TOWN_FLOW.showAuthScreen === "function") window.TH_TOWN_FLOW.showAuthScreen();
      } }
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
    var depthNote = menuStack.length > 1
      ? ("เมนูหลัก › ชั้นที่ " + menuStack.length + " (" + cur.items.length + " รายการ · ลูกศรซ้ายหรือ Esc ย้อนกลับ)")
      : ("เมนูหลัก 8 หมวด · กดเลข 1-" + cur.items.length + " หรือลูกศรขึ้นลง ขวาเข้า ซ้ายกลับ");
    var rows = cur.items.map(function (it, idx) {
      var act = idx === menuIndex;
      return '<button type="button" data-am-idx="' + idx + '" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:48px;margin-bottom:8px;padding:10px 14px;border-radius:10px;border:2px solid ' + (act ? "#d4af37" : "rgba(212,175,55,0.28)") + ';background:' + (act ? "linear-gradient(90deg, rgba(212,175,55,0.24), rgba(15,35,66,0.96))" : "rgba(10,22,40,0.92)") + ';color:#f8fafc;font-size:1rem;font-weight:' + (act ? "700" : "500") + ';cursor:pointer;box-shadow:' + (act ? "0 0 0 2px rgba(244,211,94,0.3)" : "none") + ';"><span style="display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;border-radius:6px;background:' + (act ? "#d4af37" : "rgba(212,175,55,0.16)") + ';color:' + (act ? "#0a1628" : "#f4d35e") + ';font-weight:800;font-size:0.9rem;">' + (idx + 1) + '</span><span>' + escHtml(it.label) + "</span></button>";
    }).join("");
    el.innerHTML =
      '<div style="max-width:680px;margin:0 auto;padding:14px;border-radius:16px;border:2px solid #d4af37;background:linear-gradient(180deg,#0f2342,#0a1628);box-shadow:0 16px 40px rgba(0,0,0,0.55);">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;border-bottom:1px solid rgba(212,175,55,0.3);padding-bottom:10px;">' +
      '<div><h2 style="margin:0 0 4px 0;color:#f4d35e;font-size:1.2rem;">' + escHtml(cur.title) + '</h2>' +
      '<p style="margin:0;color:#cbd5e1;font-size:0.86rem;">' + escHtml(depthNote) + "</p></div>" +
      '<button type="button" id="th-am-back" style="min-height:44px;padding:6px 14px;border-radius:8px;background:#7f1d1d;color:#fff;border:1px solid #f87171;font-weight:700;cursor:pointer;white-space:nowrap;">' + (menuStack.length > 1 ? "ย้อนกลับ (ซ้าย/Esc)" : "ปิดเมนู (Esc)") + "</button>" +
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

  function openAudioMenu(triggerEl) {
    try {
      lastMenuTriggerEl = triggerEl || (typeof document !== "undefined" ? document.activeElement : null);
    } catch (_) {
      lastMenuTriggerEl = null;
    }
    menuStack = [buildRootMenu()];
    menuIndex = 0;
    menuOpen = true;
    var el = ensureMenuEl();
    if (!el) return;
    el.style.display = "block";
    if (typeof window !== "undefined" && window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.acquire === "function") {
      window.ThaiHistoryModalInert.acquire(el);
    }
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
    if (menuEl) {
      menuEl.style.display = "none";
      if (typeof window !== "undefined" && window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.release === "function") {
        window.ThaiHistoryModalInert.release(menuEl);
      }
    }
    if (!silent) {
      sfx.menuBack();
      speak("ปิดเมนู", "polite");
    }
    if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
    try {
      if (typeof document === "undefined") return;
      var lwModal = document.getElementById("lw-modal");
      var stg = document.getElementById("lw-walk-stage");
      if (lwModal && lwModal.style.display === "block" && stg && typeof stg.focus === "function") {
        stg.focus();
        return;
      }
      if (lastMenuTriggerEl && document.contains(lastMenuTriggerEl) && !lastMenuTriggerEl.hasAttribute("hidden") && typeof lastMenuTriggerEl.focus === "function") {
        lastMenuTriggerEl.focus();
        return;
      }
      var townHeading = document.getElementById("post-login-heading") || document.getElementById("btn-town-open-f2");
      if (townHeading && typeof townHeading.focus === "function") {
        townHeading.focus();
      }
    } catch (_) {}
  }

  function handleMenuKeydown(ev) {
    if (!menuOpen || !menuStack.length) return;
    var cur = menuStack[menuStack.length - 1];
    if (ev.key === "Control" && !ev.altKey && !ev.shiftKey && !ev.metaKey) {
      try { if (typeof window !== "undefined" && window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") window.speechSynthesis.cancel(); } catch (_) {}
      try { if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.stopNpcSpeech === "function") window.ThaiHistoryV34AudioStudio.stopNpcSpeech(); } catch (_) {}
      return;
    }
    if (ev.key === "Escape" || ev.key === "ArrowLeft" || ev.key === "Backspace") {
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
    if (ev.key === "Home") {
      ev.preventDefault();
      ev.stopPropagation();
      menuIndex = 0;
      sfx.menuEdge();
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    if (ev.key === "End") {
      ev.preventDefault();
      ev.stopPropagation();
      menuIndex = Math.max(0, cur.items.length - 1);
      sfx.menuEdge();
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    if (ev.key === "PageDown") {
      ev.preventDefault();
      ev.stopPropagation();
      menuIndex = Math.min(Math.max(0, cur.items.length - 1), menuIndex + 5);
      sfx.menuTick(0.25);
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    if (ev.key === "PageUp") {
      ev.preventDefault();
      ev.stopPropagation();
      menuIndex = Math.max(0, menuIndex - 5);
      sfx.menuTick(-0.25);
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    // Quick numeric jump 1-9 (works even if Thai keyboard layout is active via ev.code)
    var digitMatch = /^Digit([1-9])$/.exec(String(ev.code || ""));
    var digitNum = digitMatch ? Number(digitMatch[1]) : (/^[1-9]$/.test(String(ev.key || "")) ? Number(ev.key) : 0);
    if (digitNum >= 1 && digitNum <= cur.items.length && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      ev.preventDefault();
      ev.stopPropagation();
      menuIndex = digitNum - 1;
      sfx.menuTick(0.1);
      renderAudioMenu(false);
      announceCurrentMenuItem(false);
      return;
    }
    var nk = (typeof window !== "undefined" && window.ThaiHistoryPlatform) ? window.ThaiHistoryPlatform.normalizeKey(ev) : String(ev.key || "").toLowerCase();
    if (nk === "r" || ev.code === "KeyR" || ev.key === "r" || ev.key === "R") {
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
    if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight") {
      ev.preventDefault();
      ev.stopPropagation();
      var chosen = cur.items[menuIndex];
      if (chosen && typeof chosen.run === "function") chosen.run();
      return;
    }
    // NVGT / BGT Dynamic Menu First-Letter Jump (Thai & English characters)
    var rawChar = String(ev.key || "");
    if (!ev.ctrlKey && !ev.altKey && !ev.metaKey && rawChar.length === 1 && /[\u0E00-\u0E7FA-Za-z]/.test(rawChar)) {
      var needle = rawChar.toLowerCase();
      var totalItems = cur.items.length;
      for (var step = 1; step <= totalItems; step++) {
        var idx = (menuIndex + step) % totalItems;
        var lbl = String((cur.items[idx] && cur.items[idx].label) || "").trim().toLowerCase();
        // Strip leading numbering like "1. " or "หมวด 1: " so letter jump matches the meaningful title cleanly
        var stripped = lbl.replace(/^(?:หมวด\s*\d+\s*[:.]?\s*|\d+\s*[.)]\s*)/, "");
        if (lbl.indexOf(needle) === 0 || stripped.indexOf(needle) === 0) {
          ev.preventDefault();
          ev.stopPropagation();
          menuIndex = idx;
          sfx.menuTick(0.12);
          renderAudioMenu(false);
          announceCurrentMenuItem(false);
          return;
        }
      }
    }
  }

  var api = {
    VERSION: VERSION,
    DB_URL: DB_URL,
    CATEGORIES: CATEGORIES,
    ERA_GUILDS: ERA_GUILDS,
    sfx: sfx,
    setMuted: function (muted) {
      audioMuted = !!muted;
      if (audioMuted) stopSpatialAmbience();
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.setMuted === "function") {
          window.ThaiHistoryV34AudioStudio.setMuted(audioMuted);
        }
      } catch (_) {}
      return audioMuted;
    },
    isMuted: function () { return audioMuted; },
    getMasterVolume: function () { return masterVolume; },
    setMasterVolume: function (vol) {
      var v = Math.max(0, Math.min(1, Number(vol)));
      if (!isFinite(v)) return masterVolume;
      masterVolume = v;
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.setMasterVolume === "function") {
          window.ThaiHistoryV34AudioStudio.setMasterVolume(masterVolume);
        }
      } catch (_) {}
      return masterVolume;
    },
    startRealtime: startRealtime,
    stopRealtime: stopRealtime,
    syncMyPresenceNow: syncMyPresenceNow,
    scheduleWalkPresenceSync: scheduleWalkPresenceSync,
    pruneStalePresenceLocal: pruneStalePresenceLocal,
    formatPlayerLocation: formatPlayerLocation,
    sendChat: sendChat,
    sendWhisper: sendWhisper,
    sendGiftToPlayer: sendGiftToPlayer,
    strikeWorldBoss: strikeWorldBoss,
    createBossParty: createBossParty,
    joinBossParty: joinBossParty,
    leaveBossParty: leaveBossParty,
    inviteFriendToParty: inviteFriendToParty,
    acceptPartyInvite: acceptPartyInvite,
    declinePartyInvite: declinePartyInvite,
    getPartyMembers: getPartyMembers,
    getMyPartyCode: function () { return rt.myPartyCode; },
    getMyPartyData: function () { return rt.myPartyData; },
    openPartyCoopDetective: openPartyCoopDetective,
    sendFriendRequest: sendFriendRequest,
    acceptFriendRequest: acceptFriendRequest,
    declineFriendRequest: declineFriendRequest,
    getPendingFriendRequests: function () { return rt.incomingFriendRequests.slice(); },
    getPendingMeetInvites: function () { return rt.incomingMeetInvites.slice(); },
    getPendingPartyInvites: function () { return rt.incomingPartyInvites.slice(); },
    getFriendsWithStatus: getFriendsWithStatus,
    travelToFriend: travelToFriend,
    inviteFriendToMeet: inviteFriendToMeet,
    acceptMeetInvite: acceptMeetInvite,
    browseMarket: browseMarket,
    listItemOnMarket: listItemOnMarket,
    cancelMarketListing: cancelMarketListing,
    buyMarketListing: buyMarketListing,
    createOrJoinPvpDuel: createOrJoinPvpDuel,
    cancelOrLeavePvpDuel: cancelOrLeavePvpDuel,
    acceptPvpDuel: acceptPvpDuel,
    strikePvpDuel: strikePvpDuel,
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
    getChatLog: getChatLog,
    repeatLatestChatMessage: repeatLatestChatMessage,
    getWhisperTarget: function () { return rt.whisperTarget; },
    setWhisperTarget: function (name) { rt.whisperTarget = sanitizeInput(name, 40); emitUiEvent("chat", {}); return rt.whisperTarget; },
    subscribeUiEvents: subscribeUiEvents,
    strikeWorldBossSkill: strikeWorldBossSkill,
    isPlayerMuted: isPlayerMuted,
    mutePlayer: mutePlayer,
    unmutePlayer: unmutePlayer,
    blockPlayer: blockPlayer,
    unblockPlayer: unblockPlayer,
    getMutedPlayers: function () { return mutedPlayers.slice(); },
    getBlockedPlayers: function () { return blockedPlayers.slice(); },
    isVpsConnected: isVpsLive,
    bindVpsBridge: bindVpsBridge,
    createGuild: createOnlineGuild,
    joinGuild: joinOnlineGuild,
    leaveGuild: leaveOnlineGuild,
    sendGuildChat: sendOnlineGuildChat,
    listGuilds: listOnlineGuilds,
    getMyGuild: function () { return (getVpsClient() && getVpsClient().getGuild) ? getVpsClient().getGuild() : (rt.myGuild || null); },
    getGuildsList: function () { return (getVpsClient() && getVpsClient().getGuildsList) ? getVpsClient().getGuildsList() : (rt.guildsList || []); },
    fetchVpsLeaderboard: fetchVpsLeaderboard,
    fetchPlayerMail: fetchPlayerMail,
    sendPlayerMail: sendPlayerMail,
    markPlayerMailRead: markPlayerMailRead,
    claimRedeemCode: claimRedeemCode,
    getRedeemedCollection: getRedeemedCollection,
    recordRedeemedReward: recordRedeemedReward,
    equipRedeemedTitle: equipRedeemedTitle,
    unequipRedeemedTitle: unequipRedeemedTitle,
    getEquippedTitle: getEquippedTitle,
    addFriend: addFriend,
    removeFriend: removeFriend,
    getFriends: function () { return friendList.slice(); },
    toggleVeteranBriefMode: toggleVeteranBriefMode,
    isVeteranBriefMode: function () { return veteranBriefMode; },
    toggleFastCombatAudioMode: toggleFastCombatAudioMode,
    isFastCombatAudioMode: isFastCombatAudioMode,
    playSpatialPresenceCue: playSpatialPresenceCue,
    strikeNearestRoomEntity: strikeNearestRoomEntity,
    dodgeWorldBoss: dodgeWorldBoss,
    joinActiveWorldEvent: joinActiveWorldEvent,
    createCoopRaid: createCoopRaid,
    joinCoopRaid: joinCoopRaid,
    performRaidAction: performRaidAction,
    leaveCoopRaid: leaveCoopRaid,
    proposeTradeWithPlayer: proposeTradeWithPlayer,
    setTradeGoldOffer: setTradeGoldOffer,
    lockActiveTrade: lockActiveTrade,
    confirmActiveTrade: confirmActiveTrade,
    cancelActiveTrade: cancelActiveTrade,
    checkGuildQuestStatus: checkGuildQuestStatus,
    toggleChatSound: toggleChatSound,
    isChatSoundEnabled: function () { return chatSoundEnabled; },
    toggleHideLocation: toggleHideLocation,
    isLocationHidden: function () { return hideLocationEnabled; },
    greetPlayer: greetPlayer,
    challengePlayerToDuel: challengePlayerToDuel,
    openOnlinePlayersMenu: openOnlinePlayersMenu,
    describePanDirectionThai: describePanDirectionThai,
    getRuntimeErrors: function () { return runtimeErrors.slice(); },
    detectThaiFestivalToday: detectThaiFestivalToday,
    getOnlinePlayers: function () {
      if (isVpsLive()) {
        var vpsPlayers = getVpsClient().getRoomPlayers().map(normalizeVpsPlayer).filter(Boolean);
        if (vpsPlayers.length > 0) return vpsPlayers;
      }
      return rt.players.slice();
    },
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
    buildRootMenu: buildRootMenu,
    openAudioMenu: openAudioMenu,
    openLivingWorldCombatMenu: function () { openAudioMenu(); openLivingWorldCombatSubmenu(); },
    openCoopRaidMenu: function () { openAudioMenu(); openCoopRaidSubmenu(); },
    openEscrowTradeMenu: function () { openAudioMenu(); openEscrowTradeSubmenu(); },
    openOnlineGuildMenu: function () { openAudioMenu(); openOnlineGuildSubmenu(); },
    openPlayerMailMenu: function () { openAudioMenu(); openPlayerMailSubmenu(); },
    openLeaderboardMenu: function () { openAudioMenu(); openLeaderboardSubmenu(); },
    openRedeemWardrobeMenu: function () { openAudioMenu(); openRedeemWardrobeSubmenu(); },
    openMarketMenu: function () { openAudioMenu(); openMarketSubmenu(); },
    openWorldBossMenu: function () { openAudioMenu(); openWorldBossSubmenu(); },
    openRoyalEconomyMenu: openRoyalEconomyMenu,
    closeAudioMenu: closeAudioMenu,
    isMenuOpen: function () { return menuOpen; },
    getActiveChannel: function () { return rt.activeChannel; },
    getChannelLabel: getChannelLabel,
    setChannel: function (ch) {
      if (ch === "world" || ch === "city" || ch === "party" || ch === "whisper" || ch === "era" || ch === "help") {
        rt.activeChannel = ch;
        attachChatListener();
        emitUiEvent("chat", { channel: ch });
      }
      return getChannelLabel();
    }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryAudioMMO = api;
    try {
      window.addEventListener("pagehide", cleanupPresenceOnPageHide);
      window.addEventListener("beforeunload", cleanupPresenceOnPageHide);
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
