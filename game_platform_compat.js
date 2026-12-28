/* THAI HISTORY - LIFE THROUGH TIME
 * game_platform_compat.js (v30.0.0)
 * 100% Original Universal Cross-Platform Compatibility & Accessibility Shim
 * Supports:
 *  - OS: iOS (iPhone/iPad), Android, Windows, macOS, Linux
 *  - Browsers: Safari, Chrome, Edge, Firefox, Android WebView / PWA
 *  - Screen Readers: VoiceOver (iOS/macOS), TalkBack (Android), NVDA/JAWS (Windows), Orca (Linux)
 * Key Fixes:
 *  1. Physical Keyboard Normalization (ev.code -> ASCII) so ALL letter/symbol hotkeys work
 *     even when keyboard is in Thai layout (ก-ฮ) or macOS Option/Alt dead-key mode!
 *  2. iOS Safari & WebKit AudioContext Gesture Unlock + "interrupted"/"suspended" auto-resume
 *     on visibilitychange, pageshow, touchstart, pointerdown, keydown, click.
 *  3. Safe-area-inset CSS (notch/Dynamic Island/Home Indicator), 100dvh, high-contrast focus-visible,
 *     and prefers-reduced-motion support.
 *  4. Cross-browser SpeechSynthesis voiceschanged Thai voice cache (Chrome/Safari/Edge/Firefox/Linux).
 *  5. Cross-platform Clipboard copy with textarea execCommand fallback.
 *  6. Safe localStorage wrapper with in-memory fallback for iOS Private Mode / QuotaExceededError.
 */
(function (root) {
  "use strict";

  var VERSION = "30.0.0";
  var memFallback = Object.create(null);
  var trackedAudioContexts = [];
  var cachedThaiVoice = null;
  var audioUnlocked = false;

  function detectEnv() {
    var ua = (typeof navigator !== "undefined" && navigator.userAgent) ? navigator.userAgent : "";
    var plat = (typeof navigator !== "undefined" && navigator.platform) ? navigator.platform : "";
    var maxTouch = (typeof navigator !== "undefined" && typeof navigator.maxTouchPoints === "number") ? navigator.maxTouchPoints : 0;

    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (plat === "MacIntel" && maxTouch > 1);
    var isAndroid = /Android/i.test(ua);
    var isMac = !isIOS && (/Mac/i.test(plat) || /Macintosh|Mac OS X/i.test(ua));
    var isWindows = /Win/i.test(plat) || /Windows/i.test(ua);
    var isLinux = !isAndroid && (/Linux/i.test(plat) || /Linux/i.test(ua));

    var isEdge = /Edg\//i.test(ua);
    var isFirefox = /Firefox|FxiOS/i.test(ua);
    var isChrome = !isEdge && /Chrome|CriOS/i.test(ua);
    var isSafari = !isChrome && !isEdge && !isFirefox && /Safari/i.test(ua);
    var isWebView = /wv\)|Line\/|FBAN|FBAV|Instagram/i.test(ua);
    var isTouch = isIOS || isAndroid || maxTouch > 0;

    return {
      os: isIOS ? "ios" : isAndroid ? "android" : isMac ? "macos" : isWindows ? "windows" : isLinux ? "linux" : "other",
      browser: isEdge ? "edge" : isFirefox ? "firefox" : isChrome ? "chrome" : isSafari ? "safari" : isWebView ? "webview" : "other",
      isIOS: isIOS,
      isAndroid: isAndroid,
      isMac: isMac,
      isWindows: isWindows,
      isLinux: isLinux,
      isSafari: isSafari,
      isChrome: isChrome,
      isEdge: isEdge,
      isFirefox: isFirefox,
      isWebView: isWebView,
      isTouch: isTouch
    };
  }

  var env = detectEnv();

  // Physical ev.code -> canonical lowercase ASCII key (fixes Thai ก-ฮ keyboard + macOS Option-key)
  var CODE_MAP = {
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Comma: ",",
    Period: ".",
    Slash: "/",
    Backquote: "`"
  };

  function normalizeKey(ev) {
    if (!ev) return "";
    var code = String(ev.code || "");
    if (/^Key[A-Z]$/.test(code)) {
      return code.charAt(3).toLowerCase();
    }
    if (/^Digit[0-9]$/.test(code)) {
      return code.charAt(5);
    }
    if (CODE_MAP[code]) {
      return CODE_MAP[code];
    }
    return String(ev.key || "").toLowerCase();
  }

  function registerAudioContext(ctx) {
    if (!ctx) return ctx;
    if (trackedAudioContexts.indexOf(ctx) < 0) {
      trackedAudioContexts.push(ctx);
    }
    return ctx;
  }

  function resumeAudioContextSafe(ctx) {
    if (!ctx) return;
    try {
      if (ctx.state === "suspended" || ctx.state === "interrupted") {
        var p = ctx.resume();
        if (p && typeof p.catch === "function") p.catch(function () {});
      }
    } catch (_) {}
  }

  function unlockAllAudio() {
    for (var i = 0; i < trackedAudioContexts.length; i++) {
      var ctx = trackedAudioContexts[i];
      resumeAudioContextSafe(ctx);
      if (!audioUnlocked && ctx && typeof ctx.createBuffer === "function") {
        try {
          var buf = ctx.createBuffer(1, 1, 22050);
          var src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          if (typeof src.start === "function") src.start(0);
          audioUnlocked = true;
        } catch (_) {}
      }
    }
  }

  function safeConnectPanner(ctx, sourceNode, panVal) {
    if (!ctx || !sourceNode) return;
    try {
      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, Number(panVal) || 0));
        sourceNode.connect(panner);
        panner.connect(ctx.destination);
        return panner;
      }
    } catch (_) {}
    try { sourceNode.connect(ctx.destination); } catch (_) {}
    return null;
  }

  function refreshThaiVoiceCache() {
    try {
      if (typeof root.speechSynthesis === "undefined" || typeof root.speechSynthesis.getVoices !== "function") return null;
      var voices = root.speechSynthesis.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if (voices[i] && /^th/i.test(voices[i].lang || "")) {
          cachedThaiVoice = voices[i];
          return cachedThaiVoice;
        }
      }
    } catch (_) {}
    return cachedThaiVoice;
  }

  function getThaiVoice() {
    return cachedThaiVoice || refreshThaiVoiceCache();
  }

  function copyTextCrossPlatform(text) {
    var str = String(text || "");
    if (!str) return false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(str).catch(function () {});
        return true;
      }
    } catch (_) {}
    try {
      if (typeof document !== "undefined" && document.body) {
        var ta = document.createElement("textarea");
        ta.value = str;
        ta.setAttribute("readonly", "readonly");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, str.length);
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
        document.body.removeChild(ta);
        return ok;
      }
    } catch (_) {}
    return false;
  }

  function safeStorageGet(key) {
    try {
      if (typeof localStorage !== "undefined") {
        var v = localStorage.getItem(key);
        if (v !== null) return v;
      }
    } catch (_) {}
    return Object.prototype.hasOwnProperty.call(memFallback, key) ? memFallback[key] : null;
  }

  function safeStorageSet(key, val) {
    var s = String(val);
    memFallback[key] = s;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, s);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function injectCrossPlatformStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("th-platform-compat-css")) return;
    var style = document.createElement("style");
    style.id = "th-platform-compat-css";
    style.textContent = [
      "html, body { min-height: 100dvh; overscroll-behavior-y: contain; -webkit-text-size-adjust: 100%; }",
      "body { padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); padding-left: env(safe-area-inset-left, 0px); padding-right: env(safe-area-inset-right, 0px); }",
      "#th-audio-mmo-menu, #lw-modal { padding-top: max(16px, env(safe-area-inset-top, 16px)) !important; padding-bottom: max(20px, env(safe-area-inset-bottom, 20px)) !important; }",
      "button, [role='button'], [tabindex='0'] { touch-action: manipulation; -webkit-tap-highlight-color: rgba(245, 158, 11, 0.25); }",
      "button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible, [tabindex]:focus-visible { outline: 3px solid #f59e0b !important; outline-offset: 2px !important; }",
      "@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function bindGlobalCompatListeners() {
    if (typeof root.addEventListener !== "function") return;
    var gestureEvents = ["pointerdown", "touchstart", "touchend", "keydown", "click"];
    for (var i = 0; i < gestureEvents.length; i++) {
      try {
        root.addEventListener(gestureEvents[i], unlockAllAudio, { passive: true, capture: true });
      } catch (_) {
        try { root.addEventListener(gestureEvents[i], unlockAllAudio, true); } catch (__) {}
      }
    }
    try {
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", function () {
          if (!document.hidden) unlockAllAudio();
        });
      }
      root.addEventListener("pageshow", unlockAllAudio);
    } catch (_) {}

    try {
      if (typeof root.speechSynthesis !== "undefined") {
        refreshThaiVoiceCache();
        if (typeof root.speechSynthesis.addEventListener === "function") {
          root.speechSynthesis.addEventListener("voiceschanged", refreshThaiVoiceCache);
        } else {
          root.speechSynthesis.onvoiceschanged = refreshThaiVoiceCache;
        }
      }
    } catch (_) {}

    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", injectCrossPlatformStyles);
      } else {
        injectCrossPlatformStyles();
      }
    }
  }

  function getDiagnosticSummary() {
    return "ระบบปฏิบัติการ: " + env.os + " | เบราว์เซอร์: " + env.browser + " | โหมดสัมผัส: " + (env.isTouch ? "รองรับ" : "คีย์บอร์ดเดสก์ท็อป") + " | รองรับคีย์บอร์ดไทยและ macOS Option-Key อัตโนมัติ";
  }

  bindGlobalCompatListeners();

  var api = {
    VERSION: VERSION,
    env: env,
    detectEnv: detectEnv,
    normalizeKey: normalizeKey,
    registerAudioContext: registerAudioContext,
    resumeAudioContextSafe: resumeAudioContextSafe,
    unlockAllAudio: unlockAllAudio,
    safeConnectPanner: safeConnectPanner,
    getThaiVoice: getThaiVoice,
    copyTextCrossPlatform: copyTextCrossPlatform,
    safeStorageGet: safeStorageGet,
    safeStorageSet: safeStorageSet,
    getDiagnosticSummary: getDiagnosticSummary
  };


  // v30.0.0 Runtime Stability & Anti-Freeze Guard
  var _errBurstCount = 0;
  var _errBurstWindowStart = Date.now();
  function installStabilityGuard() {
    if (typeof window === "undefined" || window.__thStabilityGuardV26) return;
    window.__thStabilityGuardV26 = true;
    window.addEventListener("unhandledrejection", function (ev) {
      var now = Date.now();
      if (now - _errBurstWindowStart > 60000) {
        _errBurstWindowStart = now;
        _errBurstCount = 0;
      }
      _errBurstCount += 1;
      if (_errBurstCount <= 10 && ev && ev.reason) {
        try {
          if (window.TH_ERRLOG && typeof window.TH_ERRLOG.capture === "function") {
            window.TH_ERRLOG.capture("promise_rejection", String(ev.reason && ev.reason.message ? ev.reason.message : ev.reason).slice(0, 180));
          }
        } catch (_) {}
      }
      if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    });
  }

  function runStabilitySelfCheck() {
    var storageOk = false;
    try {
      safeStorageSet("__th_stab_ping", "1");
      storageOk = safeStorageGet("__th_stab_ping") === "1";
    } catch (_) {}
    var online = (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean") ? navigator.onLine : true;
    var staffReady = !!(root && root.ThaiHistoryStaffRanks && typeof root.ThaiHistoryStaffRanks.handleSlashCommand === "function");
    var audioState = "uninitialized";
    try {
      if (root && root.ThaiHistoryAudio && root.ThaiHistoryAudio.ctx && root.ThaiHistoryAudio.ctx.state) {
        audioState = root.ThaiHistoryAudio.ctx.state;
      }
    } catch (_) {}
    var fishingReady = !!(root && root.ThaiHistoryFishing && typeof root.ThaiHistoryFishing.castLine === "function");
    var onlineRpgReady = !!(root && root.ThaiHistoryOnlineRPG && typeof root.ThaiHistoryOnlineRPG.proposeAndMarry === "function");
    return {
      ok: storageOk && staffReady,
      version: "30.0.0",
      storageOk: storageOk,
      online: online,
      staffSystemReady: staffReady,
      fishingSystemReady: fishingReady,
      onlineRpgWorldReady: onlineRpgReady,
      audioState: audioState,
      platform: env
    };
  }

  api.installStabilityGuard = installStabilityGuard;
  api.runStabilitySelfCheck = runStabilitySelfCheck;
  installStabilityGuard();

  // v30.0.0 Blind-Accessible Password Reveal Checkboxes & Live Festival Banner
  function bindAccessibleAuthHelpers() {
    if (typeof document === "undefined") return;
    function wireToggle(chkId, inputId) {
      var chk = document.getElementById(chkId);
      var inp = document.getElementById(inputId);
      if (!chk || !inp) return;
      chk.addEventListener("change", function () {
        inp.type = chk.checked ? "text" : "password";
        if (typeof window.announce === "function") {
          window.announce(chk.checked ? "เปิดแสดงรหัสผ่านเป็นตัวอักษรเพื่อให้ตัวอ่านหน้าจออ่านทวนได้แล้ว" : "ซ่อนรหัสผ่านแล้ว", "polite");
        }
      });
    }
    wireToggle("chk-show-start-password", "start-player-password");
    wireToggle("chk-show-admin-password", "input-admin-auth-password");
    var fb = document.getElementById("start-festival-banner");
    if (fb && window.ThaiHistoryHomestead && typeof window.ThaiHistoryHomestead.getActiveFestival === "function") {
      var fest = window.ThaiHistoryHomestead.getActiveFestival();
      fb.textContent = "กิจกรรมประจำเดือนนี้: " + fest.name + " - " + fest.desc + " (พิมพ์ /festival หรือกดปุ่มบ้านและไร่นา)";
    }
  }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindAccessibleAuthHelpers);
    else bindAccessibleAuthHelpers();
  }

  // v30.0.0 Multi-Channel ARIA Live Regions, One-Tap SR Status Summary & Audio aria-pressed Sync
  function writeLiveRegion(elId, msg) {
    if (typeof document === "undefined") return false;
    var el = document.getElementById(elId);
    if (!el) return false;
    el.textContent = "";
    el.textContent = String(msg || "");
    return true;
  }
  api.announceResult = function (msg) {
    var ok = writeLiveRegion("th-live-result", msg);
    if (!ok && typeof root.announce === "function") root.announce(msg, "assertive");
    return msg;
  };
  api.announceAlert = function (msg) {
    var ok = writeLiveRegion("th-live-alert", msg);
    if (!ok && typeof root.announce === "function") root.announce(msg, "assertive");
    return msg;
  };
  api.getStatusOverviewSentence = function () {
    var parts = [];
    try {
      if (root.ThaiHistoryHomestead && typeof root.ThaiHistoryHomestead.getState === "function") {
        var hs = root.ThaiHistoryHomestead.getState();
        var g = typeof root.ThaiHistoryHomestead.getGold === "function" ? root.ThaiHistoryHomestead.getGold() : 0;
        parts.push("เงิน " + g + " เหรียญ");
        if (hs && typeof hs.hunger === "number") parts.push("ความอิ่ม " + hs.hunger + "%");
      }
    } catch (_) {}
    try {
      if (root.ThaiHistoryFishing && typeof root.ThaiHistoryFishing.getCodexCount === "function") {
        var fs = root.ThaiHistoryFishing.getState();
        parts.push("เรี่ยวแรงตกปลา " + (fs ? fs.stamina : 100) + "%");
        parts.push("สมุดสะสมปลา " + root.ThaiHistoryFishing.getCodexCount() + "/12 ชนิด");
      }
    } catch (_) {}
    try {
      if (root.ThaiHistoryOnlineRPG && typeof root.ThaiHistoryOnlineRPG.getState === "function") {
        var rw = root.ThaiHistoryOnlineRPG.getState();
        parts.push("ตระกูล" + rw.dynastyName + " รุ่นที่ " + rw.generation + " อายุ " + rw.age + " ปี");
        if (rw.marriage && rw.marriage.isMarried) parts.push("คู่สมรส " + rw.marriage.spouseName + (rw.marriage.spouseOnline ? " (ออนไลน์ +30% โจมตี)" : " (ออฟไลน์)"));
      }
    } catch (_) {}
    try {
      if (root.ThaiHistoryStaffRanks && typeof root.ThaiHistoryStaffRanks.getMyRank === "function") {
        var rk = root.ThaiHistoryStaffRanks.getMyRank();
        if (rk && rk.label) parts.push("ตำแหน่ง " + rk.label);
      }
    } catch (_) {}
    return "สรุปสถานะปัจจุบัน: " + (parts.length ? parts.join(" | ") : "พร้อมออกเดินทางในประวัติศาสตร์ไทยครับ");
  };
  api.announceStatusOverview = function () {
    var sentence = api.getStatusOverviewSentence();
    writeLiveRegion("th-sr-status-overview", sentence);
    api.announceResult(sentence);
    return sentence;
  };
  api.syncAudioTogglePressed = function (isOn) {
    if (typeof document === "undefined") return;
    var btn = document.getElementById("btn-toggle-bgm");
    if (btn) btn.setAttribute("aria-pressed", isOn ? "true" : "false");
  };
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("keydown", function (e) {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "I" || e.key === "i" || e.key === "ณ") {
        e.preventDefault();
        api.announceStatusOverview();
      }
    });
  }

  // =========================================================================
  // v30.0.0 SINGLE SOURCE OF TRUTH: UNIFIED ONLINE WORLD STATE
  // Shared by game_living_world.js, game_online_rpg_world.js, game_audio_mmo_engine.js
  // =========================================================================
  var WORLD_STATE_KEY = "th_unified_world_state_v30";
  var ERA_BRIDGE = {
    suvarnabhumi:        { eraName: "ยุคสุวรรณภูมิ-ล้านนา",   lwEraId: "sukhothai",           rpgEraId: "suvarnabhumi",  defaultCityId: "skt_capital",      defaultCityName: "เมืองสุโขทัย" },
    sukhothai:           { eraName: "ยุคสุโขทัย",              lwEraId: "sukhothai",           rpgEraId: "sukhothai",     defaultCityId: "skt_capital",      defaultCityName: "เมืองสุโขทัย" },
    ayutthaya:           { eraName: "ยุคอยุธยา",               lwEraId: "ayutthaya_early",     rpgEraId: "ayutthaya",     defaultCityId: "aye_capital",      defaultCityName: "เกาะเมืองกรุงศรีอยุธยา" },
    ayutthaya_early:     { eraName: "ยุคอยุธยาตอนต้น",         lwEraId: "ayutthaya_early",     rpgEraId: "ayutthaya",     defaultCityId: "aye_capital",      defaultCityName: "เกาะเมืองกรุงศรีอยุธยา" },
    ayutthaya_mid:       { eraName: "ยุคอยุธยาตอนกลาง",        lwEraId: "ayutthaya_mid",       rpgEraId: "ayutthaya",     defaultCityId: "aym_bangkaja",     defaultCityName: "ท่าเรือบางกะจะ กรุงศรีอยุธยา" },
    ayutthaya_late:      { eraName: "ยุคอยุธยาตอนปลาย",        lwEraId: "ayutthaya_late",      rpgEraId: "ayutthaya",     defaultCityId: "ayl_paphalueang",  defaultCityName: "ย่านป่าผ้าเหลือง กรุงศรีอยุธยา" },
    thonburi:            { eraName: "ยุคกรุงธนบุรี",           lwEraId: "thonburi",            rpgEraId: "thonburi",      defaultCityId: "thb_capital",      defaultCityName: "กรุงธนบุรี (พระราชวังเดิม)" },
    rattanakosin:        { eraName: "ยุครัตนโกสินทร์",         lwEraId: "rattanakosin_early",  rpgEraId: "rattanakosin",  defaultCityId: "rte_phranakhon",   defaultCityName: "พระนคร (ท่าเตียน-สำเพ็ง)" },
    rattanakosin_early:  { eraName: "ยุครัตนโกสินทร์ตอนต้น",   lwEraId: "rattanakosin_early",  rpgEraId: "rattanakosin",  defaultCityId: "rte_phranakhon",   defaultCityName: "พระนคร (ท่าเตียน-สำเพ็ง)" },
    rattanakosin_reform: { eraName: "ยุครัตนโกสินทร์ปฏิรูป",   lwEraId: "rattanakosin_reform", rpgEraId: "rattanakosin",  defaultCityId: "rtr_charoenkrung", defaultCityName: "พระนคร (ถนนเจริญกรุง-หัวลำโพง)" },
    modern:              { eraName: "ยุคสมัยใหม่และปัจจุบัน",  lwEraId: "modern",              rpgEraId: "modern2569",    defaultCityId: "mod_bkk",          defaultCityName: "กรุงเทพมหานคร" },
    modern_early:        { eraName: "ยุคไทยสมัยใหม่",          lwEraId: "modern",              rpgEraId: "modern2569",    defaultCityId: "mod_bkk",          defaultCityName: "กรุงเทพมหานคร" },
    modern_digital:      { eraName: "ยุคไทยร่วมสมัย 2569",     lwEraId: "modern",              rpgEraId: "modern2569",    defaultCityId: "mod_bkk",          defaultCityName: "กรุงเทพมหานคร" },
    modern2569:          { eraName: "ยุคไทยสมัยใหม่-2569",     lwEraId: "modern",              rpgEraId: "modern2569",    defaultCityId: "mod_bkk",          defaultCityName: "กรุงเทพมหานคร" }
  };

  var ROOM_BRIDGE = {
    square:    { roomName: "ลานกลางเมือง",            rpgRoomId: "square" },
    market:    { roomName: "เรือนตลาดและร้านค้าอุปกรณ์", rpgRoomId: "market" },
    pier:      { roomName: "ท่าน้ำลุ่มน้ำไทย",        rpgRoomId: "pier" },
    river:     { roomName: "ท่าน้ำและริมแม่น้ำ",      rpgRoomId: "pier" },
    port:      { roomName: "ท่าเรือสำเภา",            rpgRoomId: "port" },
    homestead: { roomName: "เรือนและไร่นา",           rpgRoomId: "homestead" },
    academy:   { roomName: "สำนักอาจารย์",            rpgRoomId: "academy" },
    temple:    { roomName: "ศาลาวัด ศาลเจ้า และศูนย์เรียนรู้", rpgRoomId: "academy" },
    arena:     { roomName: "ลานประลอง",               rpgRoomId: "arena" },
    shrine:    { roomName: "เรือนหอและศาลบรรพชน",     rpgRoomId: "shrine" },
    workshop:  { roomName: "โรงช่าง โรงตีเหล็ก และครัวไฟ", rpgRoomId: "market" },
    stable:    { roomName: "โรงคอกพาหนะ",             rpgRoomId: "square" },
    ruins:     { roomName: "โบราณสถาน",               rpgRoomId: "arena" }
  };

  var canonicalWorld = {
    eraId: "sukhothai",
    eraName: "ยุคสุโขทัย",
    lwEraId: "sukhothai",
    rpgEraId: "sukhothai",
    cityId: "skt_capital",
    cityName: "เมืองสุโขทัย",
    roomId: "square",
    roomName: "ลานกลางเมือง",
    x: 70,
    y: 70,
    activity: "exploring",
    alias: "ผู้เดินทาง",
    level: 1,
    partyCode: "",
    updatedAt: Date.now()
  };

  try {
    var savedWorldRaw = safeStorageGet(WORLD_STATE_KEY);
    if (savedWorldRaw) {
      var parsedW = JSON.parse(savedWorldRaw);
      if (parsedW && typeof parsedW === "object") {
        Object.keys(canonicalWorld).forEach(function (k) {
          if (parsedW[k] !== undefined && parsedW[k] !== null) canonicalWorld[k] = parsedW[k];
        });
      }
    }
  } catch (_) {}

  var worldSubscribers = [];

  function resolveEraBridge(eraId) {
    var key = String(eraId || "sukhothai").trim();
    return ERA_BRIDGE[key] || ERA_BRIDGE.sukhothai;
  }

  function resolveRoomBridge(roomId) {
    var key = String(roomId || "square").trim();
    return ROOM_BRIDGE[key] || { roomName: key || "จัตุรัสกลางเมือง", rpgRoomId: "square" };
  }

  function getWorldStateSnapshot() {
    return Object.assign({}, canonicalWorld);
  }

  function updateWorldState(patch, meta) {
    var p = (patch && typeof patch === "object") ? patch : {};
    var m = (meta && typeof meta === "object") ? meta : {};
    var changed = false;

    if (p.eraId && typeof p.eraId === "string") {
      var eb = resolveEraBridge(p.eraId);
      if (canonicalWorld.eraId !== p.eraId) changed = true;
      canonicalWorld.eraId = p.eraId;
      canonicalWorld.eraName = String(p.eraName || eb.eraName);
      canonicalWorld.lwEraId = eb.lwEraId;
      canonicalWorld.rpgEraId = eb.rpgEraId;
      if (!p.cityId && m.source === "online_rpg") {
        canonicalWorld.cityId = eb.defaultCityId;
        canonicalWorld.cityName = String(p.cityName || eb.defaultCityName);
      }
    } else if (p.eraName && typeof p.eraName === "string") {
      canonicalWorld.eraName = p.eraName;
    }

    if (p.cityId && typeof p.cityId === "string") {
      if (canonicalWorld.cityId !== p.cityId) changed = true;
      canonicalWorld.cityId = p.cityId;
    }
    if (p.cityName && typeof p.cityName === "string") {
      canonicalWorld.cityName = p.cityName;
    }

    if (p.roomId && typeof p.roomId === "string") {
      var rb = resolveRoomBridge(p.roomId);
      if (canonicalWorld.roomId !== p.roomId) changed = true;
      canonicalWorld.roomId = p.roomId;
      canonicalWorld.roomName = String(p.roomName || rb.roomName);
    } else if (p.roomName && typeof p.roomName === "string") {
      canonicalWorld.roomName = p.roomName;
    }

    if (typeof p.x === "number" && isFinite(p.x)) {
      var nx = Math.round(p.x);
      if (canonicalWorld.x !== nx) changed = true;
      canonicalWorld.x = nx;
    }
    if (typeof p.y === "number" && isFinite(p.y)) {
      var ny = Math.round(p.y);
      if (canonicalWorld.y !== ny) changed = true;
      canonicalWorld.y = ny;
    }
    if (typeof p.activity === "string" && p.activity) {
      if (canonicalWorld.activity !== p.activity) changed = true;
      canonicalWorld.activity = p.activity.slice(0, 40);
    }
    if (typeof p.alias === "string" && p.alias.trim()) {
      canonicalWorld.alias = p.alias.trim().slice(0, 40);
    }
    if (typeof p.level === "number" && isFinite(p.level) && p.level >= 1) {
      canonicalWorld.level = Math.floor(p.level);
    }
    if (typeof p.partyCode === "string") {
      if (canonicalWorld.partyCode !== p.partyCode) changed = true;
      canonicalWorld.partyCode = p.partyCode.slice(0, 64);
    }

    canonicalWorld.updatedAt = Date.now();
    try { safeStorageSet(WORLD_STATE_KEY, JSON.stringify(canonicalWorld)); } catch (_) {}

    var snap = getWorldStateSnapshot();
    var info = { source: m.source || "unknown", reason: m.reason || "update", changed: changed };
    for (var i = 0; i < worldSubscribers.length; i++) {
      try { worldSubscribers[i](snap, info); } catch (_) {}
    }
    return snap;
  }

  function subscribeWorldState(fn) {
    if (typeof fn !== "function") return function () {};
    worldSubscribers.push(fn);
    return function () {
      worldSubscribers = worldSubscribers.filter(function (f) { return f !== fn; });
    };
  }

  function isSameCanonicalLocation(a, b) {
    if (!a || !b) return false;
    if (a.cityId && b.cityId && a.cityId === b.cityId) return true;
    var aEra = resolveEraBridge(a.eraId || a.era).rpgEraId;
    var bEra = resolveEraBridge(b.eraId || b.era).rpgEraId;
    var aRoom = resolveRoomBridge(a.roomId || a.room || "square").rpgRoomId;
    var bRoom = resolveRoomBridge(b.roomId || b.room || "square").rpgRoomId;
    return aEra === bEra && aRoom === bRoom;
  }

  function formatCanonicalLocation(loc) {
    if (!loc || typeof loc !== "object") return "กรุงสุโขทัย — จัตุรัสกลางเมือง";
    var eb = resolveEraBridge(loc.eraId || loc.era);
    var rb = resolveRoomBridge(loc.roomId || loc.room || "square");
    var city = loc.cityName || eb.defaultCityName || eb.eraName;
    var room = loc.roomName || rb.roomName;
    return city + (room ? (" — " + room) : "");
  }

  var GENERIC_ALIASES = [
    "นักเดินทางนิรนาม",
    "ผู้เล่น",
    "ผู้เล่นสยาม",
    "ยังไม่ได้ระบุชื่อ",
    "player",
    "guest",
    "anonymous",
    "unknown"
  ];

  function isValidCharacterName(rawName) {
    var clean = String(rawName || "").replace(/[<>\r\n\t]/g, " ").replace(/\s+/g, " ").trim();
    if (clean.length < 2 || clean.length > 28) return false;
    var lower = clean.toLowerCase();
    for (var i = 0; i < GENERIC_ALIASES.length; i++) {
      if (lower === GENERIC_ALIASES[i].toLowerCase()) return false;
    }
    return true;
  }

  function buildPresencePayload(overrides) {
    var ov = (overrides && typeof overrides === "object") ? overrides : {};
    var snap = getWorldStateSnapshot();
    var hideLoc = false;
    if (typeof ov.locationHidden === "boolean") {
      hideLoc = ov.locationHidden;
    } else {
      try {
        if (root && root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.isLocationHidden === "function") {
          hideLoc = Boolean(root.ThaiHistoryAudioMMO.isLocationHidden());
        } else {
          hideLoc = safeStorageGet("th_hide_location_v30") === "1";
        }
      } catch (_) {}
    }

    var savedAlias = "";
    try { savedAlias = safeStorageGet("th_online_alias_v1") || ""; } catch (_) {}
    var rawAlias = ov.alias || snap.alias || savedAlias || "นักเดินทางนิรนาม";
    var cleanAlias = String(rawAlias).replace(/[<>\r\n\t]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40) || "นักเดินทางนิรนาม";

    var lwState = null;
    try {
      if (root && root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        lwState = root.ThaiHistoryLivingWorld.getState();
      }
    } catch (_) {}

    var eraId = String(ov.eraId || snap.eraId || (lwState && lwState.eraId) || "sukhothai").slice(0, 40);
    var eb = resolveEraBridge(eraId);
    var eraName = String(ov.eraName || snap.eraName || eb.eraName || "ยุคสุโขทัย").slice(0, 60);
    var cityId = String(ov.cityId || snap.cityId || (lwState && lwState.cityId) || eb.defaultCityId || "skt_capital").slice(0, 48);
    var cityName = String(ov.cityName || snap.cityName || eb.defaultCityName || "กรุงสุโขทัย").slice(0, 64);
    var roomId = String(ov.roomId || snap.roomId || "square").slice(0, 48);
    var rb = resolveRoomBridge(roomId);
    var roomName = String(ov.roomName !== undefined ? ov.roomName : (snap.roomName || rb.roomName || "จัตุรัสกลางเมือง")).slice(0, 64);

    var rawX = (typeof ov.x === "number" && isFinite(ov.x)) ? ov.x : ((typeof snap.x === "number" && isFinite(snap.x)) ? snap.x : Number((lwState && lwState.posX) || 70));
    var rawY = (typeof ov.y === "number" && isFinite(ov.y)) ? ov.y : ((typeof snap.y === "number" && isFinite(snap.y)) ? snap.y : Number((lwState && lwState.posY) || 70));
    var rawLevel = (typeof ov.level === "number" && isFinite(ov.level)) ? ov.level : ((typeof snap.level === "number" && isFinite(snap.level)) ? snap.level : Number((lwState && lwState.level) || 1));

    var clampedX = Math.max(0, Math.min(1000, Math.round(rawX) || 0));
    var clampedY = Math.max(0, Math.min(1000, Math.round(rawY) || 0));
    var clampedLevel = Math.max(1, Math.min(999, Math.floor(rawLevel) || 1));
    var partyStr = String(ov.party !== undefined ? ov.party : (snap.partyCode || "")).slice(0, 64);
    var actStr = String(ov.activity || snap.activity || "exploring").slice(0, 40);
    var tsVal = (typeof ov.ts === "number" && isFinite(ov.ts) && ov.ts > 0) ? ov.ts : Date.now();

    return {
      alias: cleanAlias,
      eraId: hideLoc ? "hidden" : eraId,
      eraName: hideLoc ? "ซ่อนตำแหน่ง" : eraName,
      cityId: hideLoc ? "hidden" : cityId,
      cityName: hideLoc ? "ซ่อนตำแหน่ง" : cityName,
      roomId: hideLoc ? "hidden" : roomId,
      roomName: hideLoc ? "" : roomName,
      x: hideLoc ? 0 : clampedX,
      y: hideLoc ? 0 : clampedY,
      level: clampedLevel,
      party: partyStr,
      activity: actStr,
      locationHidden: Boolean(hideLoc),
      ts: tsVal
    };
  }

  var worldStateApi = {
    VERSION: VERSION,
    ERA_BRIDGE: ERA_BRIDGE,
    ROOM_BRIDGE: ROOM_BRIDGE,
    get: getWorldStateSnapshot,
    update: updateWorldState,
    subscribe: subscribeWorldState,
    isSameLocation: isSameCanonicalLocation,
    formatLocation: formatCanonicalLocation,
    isValidCharacterName: isValidCharacterName,
    buildPresencePayload: buildPresencePayload,
    mapEraForLivingWorld: function (eraId) { return resolveEraBridge(eraId).lwEraId; },
    mapEraForOnlineRpg: function (eraId) { return resolveEraBridge(eraId).rpgEraId; },
    mapRoomForOnlineRpg: function (roomId) { return resolveRoomBridge(roomId).rpgRoomId; }
  };

  root.ThaiHistoryWorldState = worldStateApi;
  api.worldState = worldStateApi;
  root.ThaiHistoryPlatform = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

