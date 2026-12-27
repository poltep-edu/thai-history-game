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

  root.ThaiHistoryPlatform = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
