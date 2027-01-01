/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Universal Accessibility Suite)
 * Cross-platform accessibility enhancements inspired by global blind-accessible gaming standards:
 *   1. Dynamic time-of-day + era greeting & honest platform accessibility status
 *   2. Event-driven system earcons + Learn Sounds preview menu + separate audio/TTS/Braille-quiet controls
 *   3. Announcement history buffer with review cursor (Alt+Shift+Up/Down, Alt+Shift+R) + Read-Only Searchable/Copyable Log Viewer (Alt+G)
 *   4. Unified Shortcuts, Gestures & Cross-Platform Guide (iPhone VoiceOver, Android TalkBack, Windows NVDA, macOS VoiceOver) (Alt+U)
 *   5. Vivid Era Atmosphere Scene Describer (Alt+E)
 *   6. Live Service Status & Cross-Browser Self-Diagnostics
 * 100% original implementation. Zero external dependencies. Spark free plan (0 THB).
 */
(function () {
  "use strict";

  var SUITE_VERSION = "19.1.0";
  var PREFS_KEY = "th_a11y_suite_prefs_v1";
  var MAX_HISTORY = 100;

  var prefs = {
    sfxLevel: 0.7,
    ambLevel: 0.35,
    ttsRate: 1.0,
    showTimestamps: true,
    announcePos: true,
    brailleQuietMode: false,
    hapticsEnabled: true
  };

  var historyItems = [];
  var reviewIndex = -1;
  var lastTriggerEl = null;
  var activePanelId = "";
  var audioCtx = null;

  var ERA_SCENES = {
    sukhothai: {
      title: "ยุคสุโขทัย (พ.ศ. 1792 - 1981)",
      text: "คุณยืนอยู่ริมลานตลาดปสานใกล้กำแพงเมืองสุโขทัย ลมเย็นพัดผ่านแนวต้นตาลและคูน้ำรอบเมือง เสียงกระดิ่งหน้าประตูวังดังแผ่วๆ คู่กับเสียงเกวียนบรรทุกเครื่องสังคโลกที่กำลังเดินทางออกสู่เมืองท่า กลิ่นดินชื้นและควันไฟจากเตาเผาทุเรียงลอยมาตามลม ท้องฟ้าเปิดโล่งและสงบงาม"
    },
    ayutthaya: {
      title: "ยุคกรุงศรีอยุธยา (พ.ศ. 1893 - 2310)",
      text: "รอบตัวคุณคือเกาะเมืองอยุธยาที่โอบล้อมด้วยแม่น้ำสามสาย เสียงพายเรือสำเภาและเรือพ่อค้าจากต่างแดนดังคลอไปกับเสียงระฆังวัดใหญ่ริมฝั่ง กลิ่นเครื่องเทศ ไม้หอม และอาหารพื้นบ้านลอยมาจากตลาดน้ำ ผู้คนหลากภาษาเดินขวักไขว่บนท่าเรือด้วยความคึกคัก"
    },
    thonburi: {
      title: "ยุคกรุงธนบุรี (พ.ศ. 2310 - 2325)",
      text: "คุณอยู่ริมฝั่งแม่น้ำเจ้าพระยาฝั่งธนบุรีใกล้พระราชวังเดิม เสียงคลื่นน้ำกระทบท่าน้ำประสานกับเสียงช่างต่อเรือและชาวบ้านที่ร่วมแรงกันสร้างบ้านเมืองขึ้นมาใหม่ ลมแม่น้ำพัดเย็น กลิ่นไม้สักสดและธูปหอมจากวัดอรุณลอยมาอย่างชัดเจน"
    },
    rattanakosin_early: {
      title: "ยุครัตนโกสินทร์ตอนต้น (รัชกาลที่ 1 - 3)",
      text: "บรรยากาศรอบพระนครเต็มไปด้วยเสียงฝีพายในคลองรอบกรุงและเสียงก่อสร้างวัดวาอารามอันวิจิตร เสียงปี่พาทย์ซ้อมเพลงดังแว่วมาจากเรือนริมน้ำ กลิ่นดอกไม้สดและขนมไทยจากตลาดท่าเตียนลอยฟุ้งในอากาศยามเย็น"
    },
    rattanakosin_reform: {
      title: "ยุคปฏิรูปและพัฒนาประเทศ (รัชกาลที่ 4 - 7)",
      text: "คุณได้ยินเสียงรถรางแล่นผ่านถนนเจริญกรุงคู่กับเสียงหวูดเรือกลไฟจากแม่น้ำเจ้าพระยา ผู้คนแต่งกายผสมผสานระหว่างไทยและสากล เสียงเครื่องพิมพ์จากโรงพิมพ์สมัยใหม่และเสียงระฆังโรงเรียนดังเป็นจังหวะ สะท้อนยุคแห่งการเรียนรู้และการเปลี่ยนแปลง"
    },
    modern: {
      title: "ยุคสมัยใหม่และปัจจุบัน",
      text: "คุณอยู่ท่ามกลางเมืองไทยร่วมสมัย เสียงรถไฟฟ้าเคลื่อนผ่านเหนือศีรษะคู่กับเสียงประกาศสถานีและผู้คนพูดคุยกันบนทางเท้า กลิ่นกาแฟสดและอาหารริมทางลอยมาเป็นระยะ เป็นยุคที่อดีตและเทคโนโลยีสมัยใหม่เชื่อมถึงกันได้ในปลายนิ้ว"
    }
  };

  var SOUND_CATALOG = [
    { id: "sync_ok", label: "บันทึกขึ้นเซิร์ฟเวอร์สำเร็จ (Cloud Sync สำเร็จ)", desc: "เสียงโน้ตสองจังหวะไล่ขึ้นสดใส แสดงว่าข้อมูลเซฟถูกเก็บขึ้นระบบออนไลน์เรียบร้อยแล้ว" },
    { id: "sync_fail", label: "ซิงก์ไม่สำเร็จหรือเน็ตหลุด (Warning / Error)", desc: "เสียงโทนต่ำสองครั้งติดกัน เตือนว่าการเชื่อมต่อขัดข้อง ข้อมูลยังอยู่ในเครื่อง" },
    { id: "login_ok", label: "เข้าสู่ระบบสำเร็จ (Login Complete)", desc: "เสียงคอร์ดสามโน้ตไล่ขึ้นอย่างอบอุ่น ยืนยันว่าบัญชีพร้อมเล่นข้ามอุปกรณ์แล้ว" },
    { id: "pvp_turn", label: "ถึงตาเดินของคุณในดวลสด PvP", desc: "เสียงสัญญาณกระดิ่งสั้นคมชัด เตือนว่าถึงตาเดินของคุณแล้วโดยไม่ต้องไล่หน้าจออ่านซ้ำ" },
    { id: "market_sold", label: "ขายสินค้าในตลาดกลางสำเร็จ / ได้รับทอง", desc: "เสียงเหรียญกระทบกันใสๆ สองจังหวะ แสดงว่ามีธุรกรรมสำเร็จ" },
    { id: "boss_hit", label: "โจมตีบอสโลก (World Boss Hit)", desc: "เสียงกระแทกต่ำและหนักแน่น ยืนยันว่าการโจมตีถูกบันทึกบนเซิร์ฟเวอร์แล้ว" },
    { id: "update_ready", label: "มีเกมเวอร์ชันใหม่พร้อมอัปเดต", desc: "เสียงแจ้งเตือนนุ่มนวลสองโทน แจ้งว่าสามารถกดอัปเดตเป็นรุ่นล่าสุดได้" },
    { id: "nav_tick", label: "เลื่อนตำแหน่งในประวัติประกาศ (Review Cursor)", desc: "เสียงคลิกเบาๆ ช่วยบอกจังหวะขณะไล่อ่านข้อความย้อนหลัง" }
  ];

  function el(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (typeof parsed.sfxLevel === "number") prefs.sfxLevel = Math.max(0, Math.min(1, parsed.sfxLevel));
        if (typeof parsed.ambLevel === "number") prefs.ambLevel = Math.max(0, Math.min(1, parsed.ambLevel));
        if (typeof parsed.ttsRate === "number") prefs.ttsRate = Math.max(0.6, Math.min(1.8, parsed.ttsRate));
        if (typeof parsed.showTimestamps === "boolean") prefs.showTimestamps = parsed.showTimestamps;
        if (typeof parsed.announcePos === "boolean") prefs.announcePos = parsed.announcePos;
        if (typeof parsed.brailleQuietMode === "boolean") prefs.brailleQuietMode = parsed.brailleQuietMode;
        if (typeof parsed.hapticsEnabled === "boolean") prefs.hapticsEnabled = parsed.hapticsEnabled;
      }
    } catch (_) {}
  }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function getAudioCtx() {
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function unlockAudioOnce() {
    getAudioCtx();
    try {
      if (window.AudioEngine && typeof window.AudioEngine.unlock === "function") {
        window.AudioEngine.unlock();
      }
      if (window.THRealAudio && typeof window.THRealAudio.preloadCoreBank === "function") {
        window.THRealAudio.preloadCoreBank();
      }
    } catch (_) {}
  }

  function triggerHaptic(pattern) {
    if (!prefs.hapticsEnabled) return;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(pattern);
      }
    } catch (_) {}
  }

  function playToneSequence(steps) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    var vol = Math.max(0.05, Math.min(0.6, prefs.sfxLevel * 0.45));
    var t = ctx.currentTime + 0.01;
    steps.forEach(function (st) {
      try {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = st.type || "sine";
        osc.frequency.setValueAtTime(st.freq || 440, t);
        if (st.freqEnd) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, st.freqEnd), t + (st.dur || 0.12));
        }
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol * (st.gain || 1), t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (st.dur || 0.12));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + (st.dur || 0.12) + 0.02);
        t += (st.step || st.dur || 0.12);
      } catch (_) {}
    });
  }

  function playSystemCue(kind, optionalSpokenText, priority) {
    if (!prefs.brailleQuietMode) {
      if (kind === "sync_ok") {
        playToneSequence([{ freq: 523.25, dur: 0.09, step: 0.09 }, { freq: 659.25, dur: 0.14, step: 0.14 }]);
        triggerHaptic(25);
      } else if (kind === "sync_fail") {
        playToneSequence([{ freq: 240, type: "triangle", dur: 0.14, step: 0.16 }, { freq: 185, type: "triangle", dur: 0.2, step: 0.2 }]);
        triggerHaptic([60, 40, 60]);
      } else if (kind === "login_ok") {
        playToneSequence([
          { freq: 440, dur: 0.08, step: 0.08 },
          { freq: 554.37, dur: 0.08, step: 0.08 },
          { freq: 659.25, dur: 0.16, step: 0.16 }
        ]);
        triggerHaptic([20, 20, 35]);
      } else if (kind === "pvp_turn") {
        playToneSequence([{ freq: 784, dur: 0.09, step: 0.1 }, { freq: 1046.5, dur: 0.15, step: 0.15 }]);
        triggerHaptic([35, 30, 35]);
      } else if (kind === "market_sold") {
        playToneSequence([{ freq: 880, dur: 0.07, step: 0.08 }, { freq: 1174.66, dur: 0.14, step: 0.14 }]);
        triggerHaptic(30);
      } else if (kind === "boss_hit") {
        playToneSequence([{ freq: 150, freqEnd: 65, type: "sawtooth", dur: 0.16, step: 0.16, gain: 0.9 }]);
        triggerHaptic(55);
      } else if (kind === "update_ready") {
        playToneSequence([{ freq: 587.33, dur: 0.1, step: 0.11 }, { freq: 880, dur: 0.14, step: 0.14 }]);
        triggerHaptic(25);
      } else if (kind === "nav_tick") {
        playToneSequence([{ freq: 620, dur: 0.04, step: 0.04, gain: 0.5 }]);
      }
    }
    if (optionalSpokenText) {
      speakSafe(optionalSpokenText, priority || "polite");
    }
  }

  function formatTimeHHMM(ts) {
    try {
      var d = new Date(ts);
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      var ss = String(d.getSeconds()).padStart(2, "0");
      return hh + ":" + mm + ":" + ss;
    } catch (_) {
      return "";
    }
  }

  function recordAnnouncement(text, channel) {
    var clean = String(text || "").trim();
    if (!clean) return;
    var last = historyItems.length ? historyItems[historyItems.length - 1] : null;
    if (last && last.text === clean && (Date.now() - last.ts) < 1200) return;
    historyItems.push({
      ts: Date.now(),
      channel: channel || "polite",
      text: clean
    });
    if (historyItems.length > MAX_HISTORY) {
      historyItems.shift();
    }
    reviewIndex = historyItems.length - 1;
  }

  function speakSafe(msg, prio) {
    var clean = String(msg || "").trim();
    if (!clean) return;
    recordAnnouncement(clean, prio || "polite");
    if (typeof window.announce === "function") {
      window.announce(clean, prio || "polite");
    } else if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
      window.ThaiHistoryUI.announce(clean, prio || "polite");
    }
  }

  function hookAnnouncerHistory() {
    if (typeof window.announce === "function" && !window.announce.__thA11yWrapped) {
      var orig = window.announce;
      var wrapped = function (msg, prio) {
        recordAnnouncement(msg, prio || "polite");
        return orig.apply(this, arguments);
      };
      wrapped.__thA11yWrapped = true;
      window.announce = wrapped;
    }
  }

  function updateDynamicGreeting() {
    var line = el("greeting-time-line");
    if (!line) return;
    var hour = new Date().getHours();
    var greet = "สวัสดีตอนเช้าครับ";
    if (hour >= 11 && hour < 13) greet = "สวัสดีตอนเที่ยงครับ";
    else if (hour >= 13 && hour < 17) greet = "สวัสดีตอนบ่ายครับ";
    else if (hour >= 17 && hour < 20) greet = "สวัสดีตอนเย็นครับ";
    else if (hour >= 20 || hour < 5) greet = "สวัสดีตอนค่ำครับ";

    var dateStr = "";
    try {
      dateStr = new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } catch (_) {}
    line.textContent = greet + (dateStr ? " วัน" + dateStr.replace(/^วัน/, "") : "") + " | THAI HISTORY - LIFE THROUGH TIME";
  }

  function detectCurrentEraKey() {
    try {
      if (window.state && window.state.era) {
        var e = String(window.state.era).toLowerCase();
        if (e.indexOf("sukho") !== -1 || e.indexOf("สุโขทัย") !== -1) return "sukhothai";
        if (e.indexOf("ayut") !== -1 || e.indexOf("อยุธยา") !== -1) return "ayutthaya";
        if (e.indexOf("thon") !== -1 || e.indexOf("ธนบุรี") !== -1) return "thonburi";
        if (e.indexOf("reform") !== -1 || e.indexOf("ปฏิรูป") !== -1 || e.indexOf("r5") !== -1) return "rattanakosin_reform";
        if (e.indexOf("modern") !== -1 || e.indexOf("ปัจจุบัน") !== -1) return "modern";
        if (e.indexOf("ratta") !== -1 || e.indexOf("รัตนโกสินทร์") !== -1) return "rattanakosin_early";
      }
      var titleEl = el("era-title") || el("current-era-label");
      var t = titleEl ? String(titleEl.textContent || "") : "";
      if (t.indexOf("สุโขทัย") !== -1) return "sukhothai";
      if (t.indexOf("อยุธยา") !== -1) return "ayutthaya";
      if (t.indexOf("ธนบุรี") !== -1) return "thonburi";
      if (t.indexOf("ปฏิรูป") !== -1) return "rattanakosin_reform";
      if (t.indexOf("สมัยใหม่") !== -1 || t.indexOf("ปัจจุบัน") !== -1) return "modern";
      if (t.indexOf("รัตนโกสินทร์") !== -1) return "rattanakosin_early";
    } catch (_) {}
    return "ayutthaya";
  }

  function describeCurrentScene() {
    var key = detectCurrentEraKey();
    var scene = ERA_SCENES[key] || ERA_SCENES.ayutthaya;
    var full = "บรรยากาศรอบตัวตอนนี้ (" + scene.title + "): " + scene.text;
    speakSafe(full, "assertive");
    var out = el("a11y-scene-output");
    if (out) out.textContent = full;
    return full;
  }

  function reviewHistory(delta) {
    if (!historyItems.length) {
      speakSafe("ยังไม่มีประวัติประกาศในรอบการเล่นนี้ครับ", "assertive");
      return;
    }
    if (reviewIndex < 0 || reviewIndex >= historyItems.length) {
      reviewIndex = historyItems.length - 1;
    } else {
      reviewIndex = Math.max(0, Math.min(historyItems.length - 1, reviewIndex + delta));
    }
    var item = historyItems[reviewIndex];
    playSystemCue("nav_tick");
    var prefix = prefs.announcePos ? ("รายการที่ " + (reviewIndex + 1) + " จาก " + historyItems.length + ": ") : "";
    var suffix = prefs.showTimestamps ? (" (เวลา " + formatTimeHHMM(item.ts) + ")") : "";
    var text = prefix + item.text + suffix;
    if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
      window.ThaiHistoryUI.announce(text, "assertive", 0, { force: true });
    } else {
      var liveEl = el("sr-live-assertive");
      if (liveEl) { liveEl.textContent = ""; setTimeout(function () { liveEl.textContent = text; }, 20); }
    }
  }

  function repeatLastAnnouncement() {
    if (!historyItems.length) {
      speakSafe("ยังไม่มีข้อความล่าสุดให้อ่านซ้ำครับ", "assertive");
      return;
    }
    var item = historyItems[historyItems.length - 1];
    var text = "อ่านซ้ำล่าสุด: " + item.text;
    if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
      window.ThaiHistoryUI.announce(text, "assertive", 0, { force: true });
    } else {
      var liveEl = el("sr-live-assertive");
      if (liveEl) { liveEl.textContent = ""; setTimeout(function () { liveEl.textContent = text; }, 20); }
    }
  }

  function buildDiagnosticsText() {
    var lines = [];
    lines.push("รายงานตรวจสุขภาพระบบ THAI HISTORY - LIFE THROUGH TIME รุ่น 19.1.0");
    lines.push("เวลาตรวจ: " + new Date().toLocaleString("th-TH"));
    lines.push("เบราว์เซอร์ / อุปกรณ์: " + (navigator.userAgent || "ไม่ทราบ"));
    var isStandalone = (window.navigator && window.navigator.standalone) ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    lines.push("โหมดการเปิด: " + (isStandalone ? "แอปหน้าจอโฮม (PWA Standalone)" : "เว็บเบราว์เซอร์ปกติ"));
    lines.push("สถานะอินเทอร์เน็ต: " + (navigator.onLine ? "ออนไลน์ปกติ" : "ออฟไลน์"));

    var lsOk = false;
    try {
      localStorage.setItem("__th_diag_test", "1");
      localStorage.removeItem("__th_diag_test");
      lsOk = true;
    } catch (_) {}
    lines.push("พื้นที่เก็บเซฟในเครื่อง (LocalStorage): " + (lsOk ? "พร้อมใช้งาน" : "ถูกจำกัด (เช่น โหมดส่วนตัว)"));

    var fbSyncReady = !!(window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.getFirebaseAuthSync === "function" && window.ThaiHistoryOnline.getFirebaseAuthSync());
    lines.push("ระบบ Google Sign-In แบบเปิดทันที: " + (fbSyncReady ? "โหลดล่วงหน้าพร้อมใช้งานแล้ว" : "กำลังโหลดหรือยังไม่พร้อม"));

    var acct = window.ThaiHistoryOnlineAccount;
    if (acct) {
      lines.push("สถานะบัญชี: " + (acct.isLoggedIn() ? ("ล็อกอินแล้ว ชื่อ " + acct.getAccountName() + " (" + (acct.getAuthProvider ? acct.getAuthProvider() : "pin") + ")") : "ยังไม่ล็อกอิน (Guest)"));
    }

    var ctx = getAudioCtx();
    lines.push("ระบบเสียง Web Audio: " + (ctx ? ("พร้อมใช้งาน สถานะ " + ctx.state) : "ไม่รองรับหรือยังไม่ปลดล็อก"));
    lines.push("ระบบอ่านออกเสียง Web Speech: " + (typeof window.speechSynthesis !== "undefined" ? "รองรับ" : "ไม่รองรับ (ใช้โปรแกรมอ่านหน้าจอแทนได้เต็มที่)"));
    return lines.join("\n");
  }

  function collectLogText(category, filterKeyword) {
    var kw = String(filterKeyword || "").trim().toLowerCase();
    var lines = [];
    if (category === "announcements") {
      historyItems.forEach(function (it, idx) {
        var row = "[" + (idx + 1) + "] " + (prefs.showTimestamps ? ("(" + formatTimeHHMM(it.ts) + ") ") : "") + it.text;
        if (!kw || row.toLowerCase().indexOf(kw) !== -1) lines.push(row);
      });
    } else if (category === "chat") {
      var chatList = el("village-chat-list");
      if (chatList) {
        var items = chatList.querySelectorAll("li, .chat-item, p");
        for (var i = 0; i < items.length; i++) {
          var txt = String(items[i].textContent || "").trim();
          if (txt && (!kw || txt.toLowerCase().indexOf(kw) !== -1)) lines.push(txt);
        }
      }
    } else if (category === "diagnostics") {
      var diag = buildDiagnosticsText().split("\n");
      diag.forEach(function (d) {
        if (!kw || d.toLowerCase().indexOf(kw) !== -1) lines.push(d);
      });
      try {
        var errLog = localStorage.getItem("th_errlog_v1");
        if (errLog) {
          lines.push("");
          lines.push("--- บันทึกข้อผิดพลาดล่าสุด ---");
          lines.push(errLog.slice(-2000));
        }
      } catch (_) {}
    }
    if (!lines.length) {
      return kw ? ("ไม่พบข้อความที่ตรงกับคำค้นหา: " + kw) : "ยังไม่มีข้อความในหมวดนี้ครับ";
    }
    return lines.join("\n");
  }

  function ensureHubModal() {
    if (el("th-a11y-suite-modal")) return el("th-a11y-suite-modal");

    var overlay = document.createElement("div");
    overlay.id = "th-a11y-suite-modal";
    overlay.className = "hidden";
    overlay.setAttribute("hidden", "");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "th-a11y-suite-title");
    overlay.style.cssText = "position:fixed;inset:0;z-index:100060;background:rgba(10,16,28,0.88);overflow-y:auto;padding:16px;display:flex;justify-content:center;align-items:flex-start;";

    var card = document.createElement("div");
    card.style.cssText = "background:#111b2e;color:#f4f7fb;border:2px solid #5ba4ff;border-radius:12px;max-width:760px;width:100%;padding:20px;box-sizing:border-box;margin:12px auto;";

    card.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;">',
      '  <h2 id="th-a11y-suite-title" tabindex="-1" style="margin:0;font-size:1.3rem;">ศูนย์ช่วยการเข้าถึงและเสียงเกม (Universal Accessibility Hub)</h2>',
      '  <button type="button" id="btn-a11y-close" class="btn" style="min-height:44px;min-width:96px;font-weight:700;">ปิดหน้าต่าง (Esc)</button>',
      '</div>',
      '<div role="tablist" aria-label="หมวดศูนย์การเข้าถึง" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">',
      '  <button type="button" role="tab" id="tab-a11y-sounds" aria-selected="true" class="btn btn-primary" style="min-height:44px;">เรียนรู้เสียงและตั้งค่าเสียง</button>',
      '  <button type="button" role="tab" id="tab-a11y-logs" aria-selected="false" class="btn" style="min-height:44px;">กล่องอ่านประวัติและค้นหาข้อความ</button>',
      '  <button type="button" role="tab" id="tab-a11y-guide" aria-selected="false" class="btn" style="min-height:44px;">คู่มือปุ่มกดทุกอุปกรณ์</button>',
      '  <button type="button" role="tab" id="tab-a11y-scene" aria-selected="false" class="btn" style="min-height:44px;">บรรยายฉากและสถานะระบบ</button>',
      '</div>',

      '<section id="panel-a11y-sounds" role="tabpanel" aria-labelledby="tab-a11y-sounds">',
      '  <h3 style="margin-top:0;">เมนูเรียนรู้เสียงสัญญาณเกม (Learn Sounds)</h3>',
      '  <p>กดปุ่มแต่ละรายการเพื่อฟังเสียงตัวอย่างล่วงหน้า พร้อมคำอธิบายความหมายของเสียงครับ</p>',
      '  <div id="a11y-sound-list" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;"></div>',
      '  <h3>ปรับแยกเสียงและโหมดโปรแกรมอ่านหน้าจอ / อักษรเบรลล์</h3>',
      '  <div style="display:flex;flex-direction:column;gap:10px;">',
      '    <label for="a11y-sfx-vol">ระดับเสียงสัญญาณเหตุการณ์ (SFX): <span id="a11y-sfx-val">70%</span></label>',
      '    <input id="a11y-sfx-vol" type="range" min="0" max="100" step="5" value="70" style="min-height:44px;" aria-label="ปรับระดับเสียงสัญญาณเหตุการณ์" />',
      '    <label for="a11y-amb-vol">ระดับเสียงบรรยากาศฉาก (Ambience): <span id="a11y-amb-val">35%</span></label>',
      '    <input id="a11y-amb-vol" type="range" min="0" max="100" step="5" value="35" style="min-height:44px;" aria-label="ปรับระดับเสียงบรรยากาศฉาก" />',
      '    <label for="a11y-braille-quiet" class="th-check-target"><input id="a11y-braille-quiet" type="checkbox" aria-label="เปิดหรือปิดโหมดเงียบสำหรับจออักษรเบรลล์และโปรแกรมอ่านหน้าจอ" /> <span>โหมดเงียบสำหรับจออักษรเบรลล์และโปรแกรมอ่านหน้าจอ (งดเสียงสัญญาณเสริม เพื่อไม่ให้รบกวนการอ่าน)</span></label>',
      '    <label for="a11y-show-ts" class="th-check-target"><input id="a11y-show-ts" type="checkbox" checked aria-label="แสดงเวลาที่รับข้อความในประวัติประกาศ" /> <span>แสดงเวลาที่รับข้อความในประวัติประกาศ</span></label>',
      '    <label for="a11y-announce-pos" class="th-check-target"><input id="a11y-announce-pos" type="checkbox" checked aria-label="ประกาศลำดับตำแหน่งเมื่อเลื่อนดูประวัติข้อความ" /> <span>ประกาศลำดับตำแหน่งเมื่อเลื่อนดูประวัติข้อความ (เช่น รายการที่ 3 จาก 15)</span></label>',
      '    <label for="a11y-haptics" class="th-check-target"><input id="a11y-haptics" type="checkbox" checked aria-label="เปิดหรือปิดการสั่นเตือนบนมือถือ" /> <span>เปิดการสั่นเตือนบนมือถือ (Haptic Feedback)</span></label>',
      '  </div>',
      '</section>',

      '<section id="panel-a11y-logs" role="tabpanel" aria-labelledby="tab-a11y-logs" class="hidden" hidden>',
      '  <h3 style="margin-top:0;">กล่องอ่านข้อความยาวแบบค้นหาและคัดลอกได้</h3>',
      '  <p>ออกแบบสำหรับ NVDA, VoiceOver และ TalkBack ให้เลื่อนอ่าน ค้นหาคำ และคัดลอกข้อความได้สะดวกในที่เดียวครับ</p>',
      '  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">',
      '    <label for="a11y-log-cat" style="font-weight:700;">เลือกหมวด:</label>',
      '    <select id="a11y-log-cat" style="min-height:44px;padding:6px;">',
      '      <option value="announcements">ประกาศและเหตุการณ์เกมทั้งหมด</option>',
      '      <option value="chat">ประวัติแชตลานหมู่บ้าน</option>',
      '      <option value="diagnostics">ผลตรวจสุขภาพระบบและข้อผิดพลาด</option>',
      '    </select>',
      '    <label for="a11y-log-search" style="font-weight:700;">ค้นหาคำ:</label>',
      '    <input id="a11y-log-search" type="search" placeholder="พิมพ์คำที่ต้องการค้นหา..." style="flex:1;min-width:160px;min-height:44px;padding:6px;" />',
      '    <button type="button" id="btn-a11y-log-refresh" class="btn" style="min-height:44px;">รีเฟรช</button>',
      '    <button type="button" id="btn-a11y-log-copy" class="btn btn-primary" style="min-height:44px;">คัดลอกข้อความทั้งหมด</button>',
      '  </div>',
      '  <textarea id="a11y-log-viewer" readonly rows="12" aria-label="กล่องข้อความอ่านอย่างเดียว" style="width:100%;box-sizing:border-box;padding:10px;font-size:1rem;line-height:1.5;background:#0a1220;color:#ffffff;border:1px solid #5ba4ff;border-radius:8px;"></textarea>',
      '  <p id="a11y-log-status" style="margin:6px 0 0 0;"></p>',
      '</section>',

      '<section id="panel-a11y-guide" role="tabpanel" aria-labelledby="tab-a11y-guide" class="hidden" hidden>',
      '  <h3 style="margin-top:0;">คู่มือปุ่มกด ท่าทาง และการใช้งานทุกอุปกรณ์</h3>',
      '  <h4>1. คีย์ลัดหลักบนคอมพิวเตอร์ (Windows NVDA / JAWS / Narrator และ macOS VoiceOver)</h4>',
      '  <ul>',
      '    <li>Alt + Shift + R: อ่านซ้ำประกาศล่าสุดของเกม</li>',
      '    <li>Alt + Shift + ลูกศรขึ้น / ลง: ไล่อ่านประวัติประกาศย้อนหลังทีละรายการพร้อมบอกลำดับ</li>',
      '    <li>Alt + G: เปิดกล่องอ่านประวัติข้อความแบบค้นหาและคัดลอกได้</li>',
      '    <li>Alt + U: เปิดคู่มือปุ่มกดและท่าทางทั้งเกม</li>',
      '    <li>Alt + E: ให้เกมบรรยายบรรยากาศรอบตัวของยุคประวัติศาสตร์ปัจจุบัน</li>',
      '    <li>Alt + A: ฟังสถานะบัญชีออนไลน์และการซิงก์เซฟล่าสุด</li>',
      '    <li>Alt + W: เปิดหน้าโลกออนไลน์ (บอสโลก ตลาดกลาง ดวลสด PvP)</li>',
      '    <li>Alt + J: เปิดโลกมีชีวิตและวิถีไทยข้ามยุค (เดินเมือง ตกปลาจริง พาหนะตามยุค ภารกิจ NPC)</li>',
      '    <li>Esc: ปิดหน้าต่างป๊อปอัปและคืนโฟกัสกลับปุ่มเดิม</li>',
      '    <li>คำแนะนำเมื่อใช้ปุ่มลูกศร: หากโปรแกรมอ่านหน้าจอจับปุ่มลูกศรไว้ในโหมดอ่านเอกสาร สามารถกด Insert+Space (NVDA) เพื่อสลับเป็นโหมดโฟกัส หรือใช้ปุ่มกดมาตรฐานในหน้าจอแทนได้ทุกจุดครับ</li>',
      '  </ul>',
      '  <h4>2. การใช้งานบน iPhone และ iPad (Safari + VoiceOver)</h4>',
      '  <ul>',
      '    <li>ปัดซ้ายหรือขวาเพื่อเลื่อนทีละหัวข้อและปุ่ม เคาะสองครั้งเพื่อกดปุ่ม</li>',
      '    <li>การเข้าสู่ระบบด้วย Google: แตะปุ่มเข้าสู่ระบบด้วย Google 1 ครั้ง ระบบจะเปิดหน้าต่างเลือกบัญชี Google และพากลับเข้าเกมอัตโนมัติ (แนะนำให้ใช้ Safari เวอร์ชันล่าสุดและอนุญาตหน้าต่างป๊อปอัปหากมีการถาม)</li>',
      '    <li>การเข้าสู่ระบบด้วยชื่อและรหัส PIN: พิมพ์ชื่อบัญชีและตัวเลข 4 ถึง 6 หลัก (รองรับทั้งเลขไทยและเลขอารบิก) แล้วเคาะปุ่มเข้าสู่ระบบ</li>',
      '    <li>หากเพิ่มเกมลงหน้าจอโฮม (Add to Home Screen) และมีเวอร์ชันใหม่ จะมีแถบปุ่มอัปเดตแสดงด้านบนสุดของหน้าจอ</li>',
      '  </ul>',
      '  <h4>3. การใช้งานบน Android (Chrome / Firefox / Edge + TalkBack)</h4>',
      '  <ul>',
      '    <li>ปัดขวาเพื่อเลื่อนไปปุ่มถัดไป เคาะสองครั้งเพื่อยืนยัน และรับแรงสั่นเตือนเมื่อซิงก์สำเร็จหรือถึงตาเดิน</li>',
      '    <li>รองรับทั้งการล็อกอินด้วย Google และการล็อกอินด้วยชื่อกับรหัส PIN ข้ามเครื่องกับคอมพิวเตอร์ได้ทันที</li>',
      '  </ul>',
      '  <h4>4. สถานะการตรวจสอบความเข้ากันได้อย่างซื่อสัตย์</h4>',
      '  <p>ออกแบบตามมาตรฐาน WCAG 2.1 AA และทดสอบโครงสร้างอัตโนมัติใน Node.js แล้ว สำหรับการทดสอบจริงบนเครื่อง iPhone VoiceOver, Android TalkBack และ Windows NVDA อยู่ระหว่างรับผลตอบรับจากผู้เล่นจริงเพื่อปรับปรุงต่อเนื่องครับ</p>',
      '</section>',

      '<section id="panel-a11y-scene" role="tabpanel" aria-labelledby="tab-a11y-scene" class="hidden" hidden>',
      '  <h3 style="margin-top:0;">บรรยายบรรยากาศรอบตัวและตรวจสุขภาพระบบ</h3>',
      '  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">',
      '    <button type="button" id="btn-a11y-describe-scene" class="btn btn-primary" style="min-height:44px;">บรรยายบรรยากาศยุคปัจจุบันตอนนี้ (Alt+E)</button>',
      '    <button type="button" id="btn-a11y-run-diag" class="btn" style="min-height:44px;">ตรวจสุขภาพระบบและสถานะเซิร์ฟเวอร์</button>',
      '  </div>',
      '  <p id="a11y-scene-output" role="region" aria-label="คำบรรยายฉาก" style="background:#0a1220;padding:12px;border-radius:8px;border:1px solid #355070;min-height:48px;"></p>',
      '  <pre id="a11y-diag-output" style="white-space:pre-wrap;background:#0a1220;padding:12px;border-radius:8px;border:1px solid #355070;font-family:inherit;line-height:1.5;"></pre>',
      '</section>'
    ].join("\n");

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    // Populate Learn Sounds list
    var soundList = el("a11y-sound-list");
    if (soundList) {
      SOUND_CATALOG.forEach(function (item) {
        var row = document.createElement("div");
        row.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px;background:#0a1220;border:1px solid #355070;border-radius:8px;";
        var info = document.createElement("div");
        info.style.cssText = "flex:1;min-width:200px;";
        info.innerHTML = "<strong>" + item.label + "</strong><br /><span style='font-size:0.92rem;color:#cbd5e1;'>" + item.desc + "</span>";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.style.cssText = "min-height:44px;min-width:110px;";
        btn.textContent = "ฟังเสียงตัวอย่าง";
        btn.setAttribute("aria-label", "ฟังเสียงตัวอย่าง " + item.label);
        btn.addEventListener("click", function () {
          var prevQuiet = prefs.brailleQuietMode;
          prefs.brailleQuietMode = false;
          playSystemCue(item.id);
          prefs.brailleQuietMode = prevQuiet;
          speakSafe("ตัวอย่างเสียง: " + item.label + " " + item.desc, "assertive");
        });
        row.appendChild(info);
        row.appendChild(btn);
        soundList.appendChild(row);
      });
    }

    // Bind tabs
    var tabs = ["sounds", "logs", "guide", "scene"];
    function switchTab(name) {
      activePanelId = name;
      tabs.forEach(function (t) {
        var tabEl = el("tab-a11y-" + t);
        var panelEl = el("panel-a11y-" + t);
        var isSel = (t === name);
        if (tabEl) {
          tabEl.setAttribute("aria-selected", isSel ? "true" : "false");
          if (isSel) tabEl.classList.add("btn-primary");
          else tabEl.classList.remove("btn-primary");
        }
        if (panelEl) {
          if (isSel) {
            panelEl.classList.remove("hidden");
            panelEl.removeAttribute("hidden");
          } else {
            panelEl.classList.add("hidden");
            panelEl.setAttribute("hidden", "");
          }
        }
      });
      if (name === "logs") refreshLogViewer();
      if (name === "scene") {
        var diagOut = el("a11y-diag-output");
        if (diagOut) diagOut.textContent = buildDiagnosticsText();
      }
    }

    tabs.forEach(function (t) {
      var tabEl = el("tab-a11y-" + t);
      if (tabEl) tabEl.addEventListener("click", function () { switchTab(t); });
    });

    // Bind preferences
    var sfxInp = el("a11y-sfx-vol");
    var ambInp = el("a11y-amb-vol");
    var brailleChk = el("a11y-braille-quiet");
    var tsChk = el("a11y-show-ts");
    var posChk = el("a11y-announce-pos");
    var hapChk = el("a11y-haptics");

    if (sfxInp) {
      sfxInp.value = String(Math.round(prefs.sfxLevel * 100));
      var sv = el("a11y-sfx-val");
      if (sv) sv.textContent = sfxInp.value + "%";
      sfxInp.addEventListener("input", function () {
        prefs.sfxLevel = Number(sfxInp.value) / 100;
        if (sv) sv.textContent = sfxInp.value + "%";
        savePrefs();
      });
    }
    if (ambInp) {
      ambInp.value = String(Math.round(prefs.ambLevel * 100));
      var av = el("a11y-amb-val");
      if (av) av.textContent = ambInp.value + "%";
      ambInp.addEventListener("input", function () {
        prefs.ambLevel = Number(ambInp.value) / 100;
        if (av) av.textContent = ambInp.value + "%";
        savePrefs();
      });
    }
    if (brailleChk) {
      brailleChk.checked = prefs.brailleQuietMode;
      brailleChk.addEventListener("change", function () {
        prefs.brailleQuietMode = !!brailleChk.checked;
        savePrefs();
        speakSafe(prefs.brailleQuietMode ? "เปิดโหมดเงียบสำหรับอักษรเบรลล์และโปรแกรมอ่านหน้าจอแล้วครับ" : "ปิดโหมดเงียบและเปิดเสียงสัญญาณตามปกติแล้วครับ", "polite");
      });
    }
    if (tsChk) {
      tsChk.checked = prefs.showTimestamps;
      tsChk.addEventListener("change", function () { prefs.showTimestamps = !!tsChk.checked; savePrefs(); });
    }
    if (posChk) {
      posChk.checked = prefs.announcePos;
      posChk.addEventListener("change", function () { prefs.announcePos = !!posChk.checked; savePrefs(); });
    }
    if (hapChk) {
      hapChk.checked = prefs.hapticsEnabled;
      hapChk.addEventListener("change", function () {
        prefs.hapticsEnabled = !!hapChk.checked;
        savePrefs();
        if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.setPref === "function") {
          window.ThaiHistoryUD.setPref("haptics", prefs.hapticsEnabled);
        }
      });
    }

    // Bind Log Viewer
    function refreshLogViewer() {
      var catEl = el("a11y-log-cat");
      var srchEl = el("a11y-log-search");
      var ta = el("a11y-log-viewer");
      if (!ta) return;
      ta.value = collectLogText(catEl ? catEl.value : "announcements", srchEl ? srchEl.value : "");
    }
    var catEl = el("a11y-log-cat");
    var srchEl = el("a11y-log-search");
    var refBtn = el("btn-a11y-log-refresh");
    var copyBtn = el("btn-a11y-log-copy");
    if (catEl) catEl.addEventListener("change", refreshLogViewer);
    if (srchEl) srchEl.addEventListener("input", refreshLogViewer);
    if (refBtn) refBtn.addEventListener("click", function () {
      refreshLogViewer();
      speakSafe("อัปเดตข้อความในกล่องอ่านแล้วครับ", "polite");
    });
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var ta = el("a11y-log-viewer");
      var st = el("a11y-log-status");
      if (!ta) return;
      var txt = ta.value || "";
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(txt).then(function () {
          if (st) st.textContent = "คัดลอกข้อความทั้งหมดลงคลิปบอร์ดเรียบร้อยแล้วครับ";
          speakSafe("คัดลอกข้อความทั้งหมดเรียบร้อยแล้วครับ", "assertive");
        }).catch(function () {
          ta.focus();
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          if (st) st.textContent = "เลือกและคัดลอกข้อความแล้วครับ";
        });
      } else {
        ta.focus();
        ta.select();
        try { document.execCommand("copy"); } catch (_) {}
        if (st) st.textContent = "เลือกและคัดลอกข้อความแล้วครับ";
      }
    });

    // Bind Scene & Diagnostics
    var descBtn = el("btn-a11y-describe-scene");
    var diagBtn = el("btn-a11y-run-diag");
    if (descBtn) descBtn.addEventListener("click", describeCurrentScene);
    if (diagBtn) diagBtn.addEventListener("click", function () {
      var out = el("a11y-diag-output");
      var report = buildDiagnosticsText();
      if (out) out.textContent = report;
      speakSafe("ตรวจสุขภาพระบบเสร็จเรียบร้อยแล้วครับ สามารถอ่านรายละเอียดหรือคัดลอกได้ในหน้านี้", "assertive");
    });

    // Bind Close
    var closeBtn = el("btn-a11y-close");
    if (closeBtn) closeBtn.addEventListener("click", closeHub);
    overlay.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        ev.stopPropagation();
        if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
        closeHub();
      }
    });

    overlay.__switchTab = switchTab;
    return overlay;
  }

  function openHub(initialTab) {
    lastTriggerEl = document.activeElement;
    var modal = ensureHubModal();
    modal.classList.remove("hidden");
    modal.removeAttribute("hidden");
    if (window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.acquire === "function") {
      window.ThaiHistoryModalInert.acquire(modal);
    }
    if (typeof modal.__switchTab === "function") {
      modal.__switchTab(initialTab || "sounds");
    }
    var title = el("th-a11y-suite-title");
    if (title) {
      setTimeout(function () { try { title.focus(); } catch (_) {} }, 30);
    }
  }

  function closeHub() {
    var modal = el("th-a11y-suite-modal");
    if (modal) {
      modal.classList.add("hidden");
      modal.setAttribute("hidden", "");
      if (window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.release === "function") {
        window.ThaiHistoryModalInert.release(modal);
      }
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      try { lastTriggerEl.focus(); } catch (_) {}
    }
    speakSafe("ปิดศูนย์ช่วยการเข้าถึงแล้วครับ", "polite");
  }

  function injectQuickAccessBar() {
    if (el("th-a11y-quick-bar")) return;
    var targetParent = el("th-a11y-tools-hub") || el("th-minigames-hub");
    if (!targetParent) return;

    var bar = document.createElement("nav");
    bar.id = "th-a11y-quick-bar";
    bar.setAttribute("aria-label", "แถบเครื่องมือช่วยการเข้าถึงด่วน");
    bar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;padding:10px;background:rgba(17,27,46,0.92);border:1px solid #355070;border-radius:10px;";

    var postHub = el("post-login-hub");
    if (postHub && (postHub.hidden || postHub.classList.contains("hidden"))) {
      bar.classList.add("hidden");
      bar.setAttribute("hidden", "");
      bar.setAttribute("aria-hidden", "true");
    }

    var buttons = [
      { id: "btn-quick-learn-sounds", label: "เรียนรู้เสียงเกม", aria: "เปิดคู่มือเรียนรู้เสียงเกมและเสียงแจ้งเตือน", tab: "sounds" },
      { id: "btn-quick-log-viewer", label: "อ่านประวัติข้อความ (Alt+G)", aria: "เปิดอ่านประวัติข้อความทั้งหมด คีย์ลัด Alt+G", tab: "logs" },
      { id: "btn-quick-platform-guide", label: "คู่มือทุกอุปกรณ์ (Alt+U)", aria: "เปิดคู่มือการใช้งานทุกอุปกรณ์ คีย์ลัด Alt+U", tab: "guide" },
      { id: "btn-quick-describe-scene", label: "บรรยายฉากตอนนี้ (Alt+E)", aria: "บรรยายฉากและตำแหน่งปัจจุบัน คีย์ลัด Alt+E", action: describeCurrentScene },
      { id: "btn-quick-service-status", label: "ตรวจสถานะระบบ", aria: "ตรวจสอบสถานะการเชื่อมต่อและระบบเกม", tab: "scene" }
    ];

    buttons.forEach(function (cfg) {
      var b = document.createElement("button");
      b.type = "button";
      b.id = cfg.id;
      b.className = "btn";
      b.style.cssText = "min-height:44px;font-size:0.95rem;";
      b.textContent = cfg.label;
      b.setAttribute("aria-label", cfg.aria || cfg.label);
      b.addEventListener("click", function () {
        unlockAudioOnce();
        if (cfg.action) cfg.action();
        else openHub(cfg.tab);
      });
      bar.appendChild(b);
    });

    targetParent.appendChild(bar);
  }

  function bindGlobalShortcuts() {
    document.addEventListener("pointerdown", unlockAudioOnce, { once: true, passive: true });
    document.addEventListener("touchstart", unlockAudioOnce, { once: true, passive: true });
    document.addEventListener("keydown", function (ev) {
      unlockAudioOnce();
      if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      var k = String(ev.key || "").toLowerCase();
      if (false && ev.shiftKey && k === "r") {
        /* Handled once by game_engine.js ThaiHistorySpeechHistory */
      } else if (!ev.shiftKey && k === "g") {
        ev.preventDefault();
        openHub("logs");
      } else if (!ev.shiftKey && k === "u") {
        ev.preventDefault();
        openHub("guide");
      } else if (!ev.shiftKey && k === "e") {
        ev.preventDefault();
        describeCurrentScene();
      } else if (ev.shiftKey && ev.key === "ArrowUp") {
        ev.preventDefault();
        reviewHistory(-1);
      } else if (ev.shiftKey && ev.key === "ArrowDown") {
        ev.preventDefault();
        reviewHistory(1);
      }
    });
  }

  function initSuite() {
    loadPrefs();
    hookAnnouncerHistory();
    setTimeout(hookAnnouncerHistory, 800);
    updateDynamicGreeting();
    injectQuickAccessBar();
    bindGlobalShortcuts();
  }

  var api = {
    version: SUITE_VERSION,
    playSystemCue: playSystemCue,
    openHub: openHub,
    closeHub: closeHub,
    describeCurrentScene: describeCurrentScene,
    repeatLastAnnouncement: repeatLastAnnouncement,
    reviewHistory: reviewHistory,
    recordLog: recordAnnouncement,
    buildDiagnosticsText: buildDiagnosticsText,
    getHistory: function () { return historyItems.slice(); },
    getPrefs: function () { return Object.assign({}, prefs); }
  };

  if (typeof window !== "undefined") {
    window.TH_A11Y_SUITE = api;
    window.ThaiHistoryA11ySuite = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initSuite);
      } else {
        initSuite();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
