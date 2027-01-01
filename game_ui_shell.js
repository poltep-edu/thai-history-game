/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 UI & Accessibility Shell)
 * Provides the Central Announcement Dispatcher API (polite, assertive, result, modal),
 * focus management, and safe Service Worker registration without creating duplicate live regions.
 * Includes accessible one-tap Service Worker update banner (supports iPhone Home Screen PWA).
 */
(function () {
  "use strict";

  var lastMsgByChannel = { polite: "", assertive: "", result: "", modal: "" };
  var lastTimeByChannel = { polite: 0, assertive: 0, result: 0, modal: 0 };
  var lastSpokenMessage = "";
  var pendingDomTimer = null;

  function isEmergencyAnnouncement(msg, priority, opts) {
    if (opts && opts.emergency === true) return true;
    if (opts && opts.emergency === false) return false;
    if (priority === "emergency") return true;
    if (priority !== "assertive") return false;
    // Allow assertive ONLY for genuine emergencies, boss telegraphs, critical errors, or explicit urgent repeats
    if (opts && opts.force === true) return true;
    return /(บอสโลกกำลัง|ระวัง!|อันตราย|เตือนภัย|หลบเดี๋ยวนี้|กด\s*G|เหลือ\s*(?:15|10|5|3|2|1)\s*วินาที|ผิดพลาด|ไม่สำเร็จ|หมดเวลา|ฉุกเฉิน|พลังงานต่ำ|หิวจัด|เลือดเหลือน้อย)/.test(String(msg || ""));
  }

  function resolveChannelElement(channel, isEmergency) {
    if (channel === "assertive" && isEmergency) {
      return document.getElementById("sr-live-assertive") || document.getElementById("sr-live");
    }
    return document.getElementById("sr-live") || document.getElementById("sr-live-assertive");
  }

  function dispatchAnnouncement(message, priority, minGapMs, opts) {
    var msg = String(message || "").trim();
    if (!msg) return false;
    var rawChannel = (priority === "assertive" || priority === "emergency" || priority === "result" || priority === "modal") ? priority : "polite";
    var emergency = isEmergencyAnnouncement(msg, rawChannel, opts);
    var channel = emergency ? "assertive" : (rawChannel === "result" || rawChannel === "modal" ? rawChannel : "polite");
    var force = !!(opts && opts.force);
    var now = Date.now();

    // Debounced anti-duplicate guard across all channels to stop VoiceOver/TalkBack overlapping speech
    if (!force) {
      if (channel === "polite") {
        var gap = typeof minGapMs === "number" ? minGapMs : 2500;
        if (msg === lastMsgByChannel.polite && (now - lastTimeByChannel.polite) < gap) {
          return false;
        }
      } else if (channel === "result" || channel === "modal") {
        var resGap = typeof minGapMs === "number" ? minGapMs : 600;
        if (msg === lastMsgByChannel[channel] && (now - lastTimeByChannel[channel]) < resGap) {
          return false;
        }
      } else if (channel === "assertive") {
        var errGap = typeof minGapMs === "number" ? minGapMs : 350;
        if (msg === lastMsgByChannel.assertive && (now - lastTimeByChannel.assertive) < errGap) {
          return false;
        }
      }
    }
    lastMsgByChannel[channel] = msg;
    lastSpokenMessage = msg;
    lastTimeByChannel[channel] = now;

    // Delegate to game_engine's central dispatcher (includes speech history & audio ducking)
    if (typeof window.announce === "function" && !window.__thAnnouncerDispatching) {
      try {
        window.__thAnnouncerDispatching = true;
        window.announce(msg, emergency ? "assertive" : channel);
        return true;
      } catch (_) {
        // fall through to 2-channel DOM live region fallback
      } finally {
        window.__thAnnouncerDispatching = false;
      }
    }

    var el = resolveChannelElement(channel, emergency);
    if (!el) return false;
    var other = (el.id === "sr-live-assertive") ? document.getElementById("sr-live") : document.getElementById("sr-live-assertive");
    if (other) other.textContent = "";
    if (pendingDomTimer) clearTimeout(pendingDomTimer);
    el.textContent = "";
    pendingDomTimer = setTimeout(function () {
      pendingDomTimer = null;
      try { el.textContent = msg; } catch (_) {}
    }, emergency ? 35 : 90);
    return true;
  }

  function announceOnce(message, minGapMs, priority) {
    return dispatchAnnouncement(message, priority || "polite", minGapMs);
  }

  function announceEmergency(message, minGapMs) {
    return dispatchAnnouncement(message, "assertive", typeof minGapMs === "number" ? minGapMs : 0, { emergency: true, force: true });
  }

  function focusElement(target, delayMs) {
    var el = typeof target === "string" ? document.getElementById(target) : target;
    if (!el) return false;
    if (!el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      el.setAttribute("tabindex", "-1");
    }
    var run = function () {
      try { el.focus({ preventScroll: false }); } catch (_) {
        try { el.focus(); } catch (__) {}
      }
    };
    if (delayMs && delayMs > 0) setTimeout(run, delayMs);
    else run();
    return true;
  }

  function setVisible(target, isVisible) {
    var el = typeof target === "string" ? document.getElementById(target) : target;
    if (!el) return false;
    if (isVisible) {
      el.classList.remove("hidden");
      el.removeAttribute("hidden");
    } else {
      el.classList.add("hidden");
      el.setAttribute("hidden", "");
    }
    return true;
  }

  function openPanel(panelEl, focusHeadingId, announcementText) {
    if (!panelEl) return false;
    setVisible(panelEl, true);
    if (focusHeadingId) {
      focusElement(focusHeadingId, 40);
    }
    if (announcementText) {
      setTimeout(function () { announceOnce(announcementText, 1200, "polite"); }, 180);
    }
    return true;
  }

  var __swRegistration = null;
  var __swReloading = false;

  function showSwUpdateBanner(waitingWorker) {
    try {
      if (!waitingWorker || typeof document === "undefined" || !document.body) return;
      var existing = document.getElementById("th-sw-update-banner");
      if (existing) {
        existing.hidden = false;
        existing.classList.remove("hidden");
        return;
      }
      var bar = document.createElement("div");
      bar.id = "th-sw-update-banner";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "แจ้งเตือนเวอร์ชันใหม่ของเกม");
      bar.style.cssText = "position:fixed;bottom:12px;left:12px;right:12px;z-index:9999;background:#1e3a5f;color:#fff;padding:12px 16px;border-radius:10px;border:2px solid #f5d07a;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 4px 16px rgba(0,0,0,0.4);";

      var msg = document.createElement("span");
      msg.textContent = "พบเวอร์ชันใหม่ของเกมพร้อมใช้งานแล้ว กดอัปเดตเพื่อให้ระบบทำงานล่าสุดทันที";
      msg.style.cssText = "font-size:0.95rem;line-height:1.4;";

      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "btn-sw-apply-update";
      btn.textContent = "อัปเดตเป็นเวอร์ชันล่าสุด";
      btn.style.cssText = "background:#f5d07a;color:#1b1f23;border:none;border-radius:8px;padding:10px 16px;font-weight:bold;cursor:pointer;min-height:44px;";
      btn.addEventListener("click", function () {
        btn.disabled = true;
        btn.textContent = "กำลังอัปเดต...";
        try { waitingWorker.postMessage({ type: "SKIP_WAITING" }); } catch (_) { window.location.reload(); }
      });

      var closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "ไว้ทีหลัง";
      closeBtn.style.cssText = "background:transparent;color:#fff;border:1px solid #fff;border-radius:8px;padding:8px 12px;cursor:pointer;min-height:44px;";
      closeBtn.addEventListener("click", function () {
        bar.hidden = true;
        bar.classList.add("hidden");
      });

      var actions = document.createElement("div");
      actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
      actions.appendChild(btn);
      actions.appendChild(closeBtn);

      bar.appendChild(msg);
      bar.appendChild(actions);
      document.body.appendChild(bar);
      dispatchAnnouncement("พบเวอร์ชันใหม่ของเกมพร้อมใช้งานแล้ว มีปุ่มอัปเดตเป็นเวอร์ชันล่าสุดอยู่ด้านล่างหน้าจอครับ", "polite", 0);
    } catch (_) {}
  }

  function registerServiceWorker() {
    try {
      if (!("serviceWorker" in navigator)) return;
      if (window.location.protocol !== "https:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") return;
      var inEmbeddedFrame = false;
      try { inEmbeddedFrame = (window.self !== window.top); } catch (_) { inEmbeddedFrame = true; }
      if (inEmbeddedFrame) return;

      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (__swReloading) return;
        __swReloading = true;
        window.location.reload();
      });

      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(function (reg) {
          __swRegistration = reg;
          if (reg.waiting && navigator.serviceWorker.controller) {
            showSwUpdateBanner(reg.waiting);
          }
          reg.addEventListener("updatefound", function () {
            var nw = reg.installing;
            if (!nw) return;
            nw.addEventListener("statechange", function () {
              if (nw.state === "installed" && navigator.serviceWorker.controller) {
                showSwUpdateBanner(reg.waiting || nw);
              }
            });
          });
        }).catch(function () {
          // Silently degrade when browser/sandbox blocks Service Workers
        });
      });

      window.ThaiHistorySW = {
        checkForUpdate: function () {
          if (!__swRegistration || typeof __swRegistration.update !== "function") return Promise.resolve(false);
          return __swRegistration.update().then(function () {
            if (__swRegistration.waiting) showSwUpdateBanner(__swRegistration.waiting);
            return true;
          }).catch(function () { return false; });
        }
      };
    } catch (_) {
      // Ignore restricted Service Worker environments silently
    }
  }

  window.ThaiHistoryAnnouncer = {
    version: "34.1.0",
    channels: ["polite", "assertive", "result", "modal"],
    announce: function (message, priority, minGapMs, opts) {
      return dispatchAnnouncement(message, priority || "polite", minGapMs, opts);
    },
    announcePolite: function (message, minGapMs) {
      return dispatchAnnouncement(message, "polite", minGapMs, { emergency: false });
    },
    announceAssertive: function (message, minGapMs, opts) {
      return dispatchAnnouncement(message, "assertive", minGapMs, opts || { emergency: true });
    },
    announceEmergency: function (message, minGapMs) {
      return announceEmergency(message, minGapMs);
    },
    announceResult: function (message, minGapMs) {
      return dispatchAnnouncement(message, "result", minGapMs, { emergency: false });
    },
    announceModal: function (message, minGapMs) {
      return dispatchAnnouncement(message, "modal", minGapMs, { emergency: false });
    }
  };

  window.announceSR = function (message, priority) {
    return dispatchAnnouncement(message, priority || "polite");
  };

  function repeatLastAnnouncement() {
    if (!lastSpokenMessage) {
      dispatchAnnouncement("ยังไม่มีข้อความล่าสุดให้อ่านซ้ำ", "assertive", 0);
      return false;
    }
    var msg = lastSpokenMessage;
    lastTimeByChannel.assertive = 0;
    lastMsgByChannel.assertive = "";
    return dispatchAnnouncement(msg, "assertive", 0);
  }

  window.ThaiHistoryUI = {
    version: "19.1.0",
    announce: dispatchAnnouncement,
    repeatLastAnnouncement: repeatLastAnnouncement,
    getLastAnnouncement: function () { return lastSpokenMessage; }
  };

  window.ThaiHistoryUIShell = {
    version: "19.1.0",
    announce: dispatchAnnouncement,
    announceOnce: announceOnce,
    focusElement: focusElement,
    setVisible: setVisible,
    openPanel: openPanel,
    registerServiceWorker: registerServiceWorker
  };

  registerServiceWorker();
})();

/* v15.0.6 Manual Reduce Motion Preference + Last Announcement Mirror */
(function () {
  "use strict";
  var RM_KEY = "th_reduce_motion_v15";

  function applyReduceMotion(enabled) {
    try {
      if (enabled) document.body.classList.add("reduce-motion");
      else document.body.classList.remove("reduce-motion");
      var btn = document.getElementById("btn-toggle-reduce-motion");
      if (btn) {
        btn.setAttribute("aria-pressed", enabled ? "true" : "false");
        btn.textContent = enabled
          ? "โหมดลดการเคลื่อนไหวหน้าจอ: เปิดอยู่ (กดเพื่อปิด)"
          : "โหมดลดการเคลื่อนไหวหน้าจอ: ปิดอยู่ (กดเพื่อเปิด)";
      }
    } catch (_) {}
  }

  function updateLastMessageMirror(text) {
    try {
      var el = document.getElementById("ui-last-message");
      if (el && text) el.textContent = "ข้อความล่าสุดจากระบบเสียง: " + String(text).slice(0, 220);
    } catch (_) {}
  }

  var MUTE_ALL_KEY = "th_mute_all_audio_v30";
  var MASTER_VOL_KEY = "th_master_volume_v30";

  function applyGlobalMute(muted) {
    var isMuted = !!muted;
    try {
      if (window.THRealAudio && typeof window.THRealAudio.setEnabled === "function") {
        window.THRealAudio.setEnabled(!isMuted);
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.setMuted === "function") {
        window.ThaiHistoryAudioMMO.setMuted(isMuted);
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.setMuted === "function") {
        window.ThaiHistoryV34AudioStudio.setMuted(isMuted);
      }
    } catch (_) {}
    try {
      if (isMuted && window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
    try {
      var btn = document.getElementById("btn-mute-all-audio");
      if (btn) {
        btn.setAttribute("aria-pressed", isMuted ? "true" : "false");
        btn.textContent = isMuted
          ? "ปิดเสียงเกมทั้งหมด: กำลังปิดเสียงอยู่ (กดเพื่อเปิดเสียง)"
          : "ปิดเสียงเกมทั้งหมด: กำลังเปิดเสียงอยู่ (กดเพื่อปิดเสียงทั้งหมด)";
      }
    } catch (_) {}
  }

  function applyMasterVolumePercent(pct) {
    var clamped = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!isFinite(clamped)) clamped = 85;
    var vol01 = clamped / 100;
    try {
      if (window.THRealAudio && typeof window.THRealAudio.setMasterVolume === "function") {
        window.THRealAudio.setMasterVolume(vol01);
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.setMasterVolume === "function") {
        window.ThaiHistoryAudioMMO.setMasterVolume(vol01);
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.setMasterVolume === "function") {
        window.ThaiHistoryV34AudioStudio.setMasterVolume(vol01);
      }
    } catch (_) {}
    try {
      var slider = document.getElementById("range-master-volume");
      if (slider && String(slider.value) !== String(clamped)) slider.value = String(clamped);
      var lbl = document.getElementById("master-volume-value");
      if (lbl) lbl.textContent = clamped + "%";
    } catch (_) {}
    return clamped;
  }

  window.TH_A11Y_PREFS = {
    isReduceMotion: function () {
      try { return localStorage.getItem(RM_KEY) === "1"; } catch (_) { return false; }
    },
    setReduceMotion: function (enabled) {
      try { localStorage.setItem(RM_KEY, enabled ? "1" : "0"); } catch (_) {}
      applyReduceMotion(!!enabled);
    },
    isAudioMuted: function () {
      try { return localStorage.getItem(MUTE_ALL_KEY) === "1"; } catch (_) { return false; }
    },
    setAudioMuted: function (muted) {
      var m = !!muted;
      try { localStorage.setItem(MUTE_ALL_KEY, m ? "1" : "0"); } catch (_) {}
      applyGlobalMute(m);
      return m;
    },
    getMasterVolumePercent: function () {
      try {
        var raw = localStorage.getItem(MASTER_VOL_KEY);
        if (raw !== null && isFinite(Number(raw))) return Math.max(0, Math.min(100, Math.round(Number(raw))));
      } catch (_) {}
      return 85;
    },
    setMasterVolumePercent: function (pct) {
      var val = applyMasterVolumePercent(pct);
      try { localStorage.setItem(MASTER_VOL_KEY, String(val)); } catch (_) {}
      return val;
    },
    mirrorLastMessage: updateLastMessageMirror
  };

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("DOMContentLoaded", function () {
    applyReduceMotion(window.TH_A11Y_PREFS.isReduceMotion());
    applyGlobalMute(window.TH_A11Y_PREFS.isAudioMuted());
    applyMasterVolumePercent(window.TH_A11Y_PREFS.getMasterVolumePercent());

    var btn = document.getElementById("btn-toggle-reduce-motion");
    if (btn) {
      btn.addEventListener("click", function () {
        var next = !window.TH_A11Y_PREFS.isReduceMotion();
        window.TH_A11Y_PREFS.setReduceMotion(next);
        if (typeof window.announce === "function") {
          window.announce(next ? "เปิดโหมดลดการเคลื่อนไหวหน้าจอแล้ว" : "ปิดโหมดลดการเคลื่อนไหวหน้าจอแล้ว", "polite");
        }
        try { btn.focus({ preventScroll: true }); } catch (_) {}
      });
    }

    var btnMuteAll = document.getElementById("btn-mute-all-audio");
    if (btnMuteAll) {
      btnMuteAll.addEventListener("click", function () {
        var nextMute = !window.TH_A11Y_PREFS.isAudioMuted();
        window.TH_A11Y_PREFS.setAudioMuted(nextMute);
        if (window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
          window.ThaiHistoryAnnouncer.announce(nextMute ? "ปิดเสียงเอฟเฟกต์และเสียงบรรยากาศทั้งหมดของเกมแล้ว" : "เปิดเสียงเกมกลับมาเรียบร้อยแล้ว", "polite", 0);
        }
        try { btnMuteAll.focus({ preventScroll: true }); } catch (_) {}
      });
    }

    var volSlider = document.getElementById("range-master-volume");
    if (volSlider) {
      volSlider.addEventListener("input", function () {
        window.TH_A11Y_PREFS.setMasterVolumePercent(volSlider.value);
      });
      volSlider.addEventListener("change", function () {
        var pct = window.TH_A11Y_PREFS.setMasterVolumePercent(volSlider.value);
        if (window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
          window.ThaiHistoryAnnouncer.announce("ตั้งระดับเสียงรวมของเกมเป็น " + pct + " เปอร์เซ็นต์", "polite", 0);
        }
      });
    }

    var srLive = document.getElementById("sr-live");
    var srAssert = document.getElementById("sr-live-assertive");
    if (typeof MutationObserver === "function") {
      var obs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var t = (muts[i].target && muts[i].target.textContent || "").trim();
          if (t) updateLastMessageMirror(t);
        }
      });
      if (srLive) obs.observe(srLive, { childList: true, characterData: true, subtree: true });
      if (srAssert) obs.observe(srAssert, { childList: true, characterData: true, subtree: true });
    }
  });
})();

/* ==========================================================================
   v34.1.0 UNIVERSAL DESIGN & WCAG 2.2 LEVEL AA CORE ENGINE
   1. Stack-Based Modal inert + aria-hidden Isolation (ThaiHistoryModalInert)
   2. Touch Device Detection (pointer: coarse / maxTouchPoints — iPadOS Safe)
   3. Hybrid Input Bottom Touch Control Bar (48x48px, Portrait + Landscape)
   4. Live Sound Captions for Deaf/Hard-of-Hearing (WCAG 1.2, aria-hidden="true")
   5. Safe Haptics Wrapper (iOS Safari Safe try/catch)
   6. Universal Design Settings Center (100%-200% Reflow, Ultra Contrast >=7:1)
   ========================================================================== */
(function () {
  "use strict";

  var SKIP_INERT_IDS = {
    "sr-live": true,
    "sr-live-assertive": true,
    "sr-live-assertive-b": true,
    "sr-live-result": true,
    "th-live-result": true,
    "th-live-alert": true,
    "th-live-captions": true,
    "th-sr-status-overview": true
  };

  var modalStack = [];
  var savedStates = []; // Array of { el, hadAriaHidden, prevAriaHidden, prevInert }

  function findSavedRecord(el) {
    for (var i = 0; i < savedStates.length; i++) {
      if (savedStates[i].el === el) return savedStates[i];
    }
    return null;
  }

  function restoreAllInert() {
    for (var i = savedStates.length - 1; i >= 0; i--) {
      var rec = savedStates[i];
      try {
        if (rec.hadAriaHidden) rec.el.setAttribute("aria-hidden", rec.prevAriaHidden);
        else rec.el.removeAttribute("aria-hidden");
        rec.el.inert = !!rec.prevInert;
      } catch (_) {}
    }
    savedStates = [];
  }

  function applyInertToElement(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.id && SKIP_INERT_IDS[el.id]) return;
    if (!findSavedRecord(el)) {
      savedStates.push({
        el: el,
        hadAriaHidden: el.hasAttribute("aria-hidden"),
        prevAriaHidden: el.getAttribute("aria-hidden"),
        prevInert: Boolean(el.inert)
      });
    }
    try {
      el.setAttribute("aria-hidden", "true");
      el.inert = true;
    } catch (_) {}
  }

  function syncModalInertStack() {
    // Prune detached or hidden modals from the stack safely
    var cleanStack = [];
    for (var i = 0; i < modalStack.length; i++) {
      var m = modalStack[i];
      if (m && typeof document !== "undefined" && document.body && document.body.contains(m)) {
        cleanStack.push(m);
      }
    }
    modalStack = cleanStack;

    restoreAllInert();
    if (!modalStack.length || typeof document === "undefined" || !document.body) {
      if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") {
        window.ThaiHistoryUD.refreshTouchBarVisibility();
      }
      return;
    }

    var topModal = modalStack[modalStack.length - 1];
    var keepTouchBarActive = (topModal && topModal.id === "lw-modal");

    // Ancestor-sibling walk: marks every sibling of topModal and its ancestors inert + aria-hidden="true"
    // so both body-level modals and nested drawers (#town-drawers-host) never inert themselves.
    var cursor = topModal;
    while (cursor && cursor !== document.body) {
      var parent = cursor.parentElement;
      if (!parent) break;
      var kids = parent.children;
      for (var k = 0; k < kids.length; k++) {
        var sib = kids[k];
        if (sib === cursor) continue;
        if (sib.tagName === "SCRIPT" || sib.tagName === "STYLE" || sib.tagName === "LINK") continue;
        if (sib.id && SKIP_INERT_IDS[sib.id]) continue;
        if (keepTouchBarActive && sib.id === "th-touch-control-bar") continue;
        applyInertToElement(sib);
      }
      cursor = parent;
    }

    try {
      topModal.inert = false;
      topModal.removeAttribute("aria-hidden");
    } catch (_) {}

    if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") {
      window.ThaiHistoryUD.refreshTouchBarVisibility();
    }
  }

  window.ThaiHistoryModalInert = {
    version: "34.1.0",
    acquire: function (modalEl) {
      var el = typeof modalEl === "string" ? document.getElementById(modalEl) : modalEl;
      if (!el) return false;
      var idx = modalStack.indexOf(el);
      if (idx >= 0) modalStack.splice(idx, 1);
      modalStack.push(el);
      syncModalInertStack();
      return true;
    },
    release: function (modalEl) {
      if (!modalEl) {
        modalStack.pop();
      } else {
        var el = typeof modalEl === "string" ? document.getElementById(modalEl) : modalEl;
        var idx = modalStack.indexOf(el);
        if (idx >= 0) modalStack.splice(idx, 1);
      }
      syncModalInertStack();
      return true;
    },
    clearAll: function () {
      modalStack = [];
      syncModalInertStack();
    },
    isAnyOpen: function () {
      return modalStack.length > 0;
    },
    getTopModal: function () {
      return modalStack.length ? modalStack[modalStack.length - 1] : null;
    },
    getDepth: function () {
      return modalStack.length;
    }
  };

  /* --- Universal Design Engine (ThaiHistoryUD) --- */
  var UD_STORAGE_KEY = "th_ud_prefs_v1";
  var DEFAULT_UD_PREFS = {
    ultraContrast: false,
    fontScale: 100,
    reduceMotion: false,
    liveCaptions: true,
    haptics: true,
    visualStage: true,
    touchBarMode: "auto"
  };

  var udPrefs = Object.assign({}, DEFAULT_UD_PREFS);
  var captionHideTimer = null;

  function loadUdPrefs() {
    var base = Object.assign({}, DEFAULT_UD_PREFS);
    try {
      var raw = localStorage.getItem(UD_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          base.ultraContrast = !!parsed.ultraContrast;
          var fs = Number(parsed.fontScale);
          if ([100, 125, 150, 175, 200].indexOf(fs) >= 0) base.fontScale = fs;
          base.reduceMotion = !!parsed.reduceMotion;
          if (typeof parsed.liveCaptions === "boolean") base.liveCaptions = parsed.liveCaptions;
          if (typeof parsed.haptics === "boolean") base.haptics = parsed.haptics;
          if (typeof parsed.visualStage === "boolean") base.visualStage = parsed.visualStage;
          if (parsed.touchBarMode === "auto" || parsed.touchBarMode === "on" || parsed.touchBarMode === "off") {
            base.touchBarMode = parsed.touchBarMode;
          }
        }
      } else {
        // Respect OS preferences on first run if no user override exists yet
        if (typeof window.matchMedia === "function") {
          try {
            if (window.matchMedia("(prefers-contrast: more)").matches) base.ultraContrast = true;
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) base.reduceMotion = true;
          } catch (_) {}
        }
        if (window.TH_A11Y_PREFS && typeof window.TH_A11Y_PREFS.isReduceMotion === "function" && window.TH_A11Y_PREFS.isReduceMotion()) {
          base.reduceMotion = true;
        }
      }
    } catch (_) {}
    udPrefs = base;
    return Object.assign({}, udPrefs);
  }

  function saveUdPrefs() {
    try {
      localStorage.setItem(UD_STORAGE_KEY, JSON.stringify(udPrefs));
    } catch (_) {}
  }

  function detectTouchCapableDevice() {
    try {
      if (typeof window.matchMedia === "function") {
        if (window.matchMedia("(pointer: coarse)").matches) return true;
        if (window.matchMedia("(any-pointer: coarse)").matches) return true;
      }
    } catch (_) {}
    try {
      if (typeof navigator !== "undefined" && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 0) {
        return true;
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && ("ontouchstart" in window)) return true;
    } catch (_) {}
    return false;
  }

  function isElementShown(el) {
    if (!el) return false;
    if (el.hidden || el.hasAttribute("hidden") || el.classList.contains("hidden")) return false;
    return true;
  }

  function isActiveGameplayVisible() {
    if (typeof document === "undefined") return false;
    var postHub = document.getElementById("post-login-hub");
    var lwModal = document.getElementById("lw-modal");
    var screenPlay = document.getElementById("screen-play");
    return isElementShown(postHub) || isElementShown(lwModal) || isElementShown(screenPlay);
  }

  function refreshTouchBarVisibility() {
    if (typeof document === "undefined" || !document.body) return false;
    var bar = document.getElementById("th-touch-control-bar");
    if (!bar) return false;
    var topModal = window.ThaiHistoryModalInert ? window.ThaiHistoryModalInert.getTopModal() : null;
    var blockedByModal = Boolean(topModal && topModal.id !== "lw-modal");
    var gameplayActive = isActiveGameplayVisible();
    var shouldShow = false;
    if (!blockedByModal && gameplayActive) {
      if (udPrefs.touchBarMode === "on") shouldShow = true;
      else if (udPrefs.touchBarMode === "auto") shouldShow = detectTouchCapableDevice();
    }
    if (shouldShow) {
      bar.hidden = false;
      bar.removeAttribute("hidden");
      bar.classList.remove("hidden");
      bar.removeAttribute("aria-hidden");
      try { bar.inert = false; } catch (_) {}
      document.body.classList.add("th-touch-bar-visible");
    } else {
      bar.hidden = true;
      bar.setAttribute("hidden", "");
      bar.classList.add("hidden");
      bar.setAttribute("aria-hidden", "true");
      document.body.classList.remove("th-touch-bar-visible");
    }
    return shouldShow;
  }

  var HAPTIC_PATTERNS = {
    wall: [35, 30, 35],
    correct: [28, 35, 55],
    wrong: [85, 40, 85],
    boss: [120, 45, 120, 45, 150],
    bell: [45, 35, 75, 35, 100],
    warn: [65, 45, 65],
    crit: [45, 25, 95],
    rare: [30, 30, 45, 30, 70],
    tap: 18
  };

  function safeVibrate(kindOrPattern) {
    if (!udPrefs.haptics) return false;
    var kind = typeof kindOrPattern === "string" ? kindOrPattern : "tap";
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        var pat = Array.isArray(kindOrPattern) || typeof kindOrPattern === "number"
          ? kindOrPattern
          : (HAPTIC_PATTERNS[kindOrPattern] || HAPTIC_PATTERNS.tap);
        if (navigator.vibrate(pat)) return true;
      }
    } catch (_) {}
    // iOS Safari & desktop fallback: short low-bass tactile thump via Web Audio API
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playHapticBass === "function") {
        return Boolean(window.THRealAudio.playHapticBass(kind));
      }
      if (typeof window !== "undefined" && window.AudioEngine && typeof window.AudioEngine.playHapticBass === "function") {
        return Boolean(window.AudioEngine.playHapticBass(kind));
      }
    } catch (_) {}
    return false;
  }

  function showSoundCaption(tag, text, level) {
    if (!udPrefs.liveCaptions) return false;
    if (typeof document === "undefined") return false;
    var box = document.getElementById("th-live-captions");
    if (!box) return false;
    var cleanTag = String(tag || "เสียง").trim().slice(0, 32);
    var cleanText = String(text || "").trim().slice(0, 140);
    if (!cleanText) return false;
    var lv = (level === "danger" || level === "warn" || level === "success" || level === "spatial") ? level : "info";

    box.setAttribute("aria-hidden", "true");
    box.setAttribute("data-level", lv);
    box.textContent = "[" + cleanTag + "] " + cleanText;
    box.hidden = false;
    box.removeAttribute("hidden");
    box.classList.remove("hidden");

    if (captionHideTimer) clearTimeout(captionHideTimer);
    var duration = (lv === "danger") ? 5500 : 4200;
    captionHideTimer = setTimeout(function () {
      captionHideTimer = null;
      box.hidden = true;
      box.setAttribute("hidden", "");
      box.classList.add("hidden");
    }, duration);
    return true;
  }

  function hideSoundCaptionNow() {
    if (captionHideTimer) { clearTimeout(captionHideTimer); captionHideTimer = null; }
    var box = typeof document !== "undefined" ? document.getElementById("th-live-captions") : null;
    if (box) {
      box.hidden = true;
      box.setAttribute("hidden", "");
      box.classList.add("hidden");
    }
  }

  function syncUdControlsUI() {
    if (typeof document === "undefined") return;
    var range = document.getElementById("ud-font-scale-range");
    var valLbl = document.getElementById("ud-font-scale-value");
    if (range && String(range.value) !== String(udPrefs.fontScale)) range.value = String(udPrefs.fontScale);
    if (valLbl) valLbl.textContent = udPrefs.fontScale + "%";

    var btn200 = document.getElementById("btn-ud-font-200");
    if (btn200) {
      btn200.setAttribute("aria-pressed", udPrefs.fontScale === 200 ? "true" : "false");
      btn200.classList.toggle("btn-primary", udPrefs.fontScale === 200);
    }

    var btnUltra = document.getElementById("btn-ud-ultra-contrast");
    if (btnUltra) {
      btnUltra.setAttribute("aria-pressed", udPrefs.ultraContrast ? "true" : "false");
      btnUltra.classList.toggle("btn-primary", !!udPrefs.ultraContrast);
      btnUltra.textContent = udPrefs.ultraContrast
        ? "ความเปรียบต่างสูงพิเศษ 7:1: เปิดอยู่"
        : "ความเปรียบต่างสูงพิเศษ 7:1: ปิดอยู่";
    }

    var btnCap = document.getElementById("btn-ud-live-captions");
    if (btnCap) {
      btnCap.setAttribute("aria-pressed", udPrefs.liveCaptions ? "true" : "false");
      btnCap.classList.toggle("btn-primary", !!udPrefs.liveCaptions);
      btnCap.textContent = udPrefs.liveCaptions
        ? "คำบรรยายเสียงสด (หูหนวก/หูตึง): เปิดอยู่"
        : "คำบรรยายเสียงสด (หูหนวก/หูตึง): ปิดอยู่";
    }

    var btnHap = document.getElementById("btn-ud-haptics");
    if (btnHap) {
      btnHap.setAttribute("aria-pressed", udPrefs.haptics ? "true" : "false");
      btnHap.classList.toggle("btn-primary", !!udPrefs.haptics);
      btnHap.textContent = udPrefs.haptics
        ? "การสั่นตอบสนองมือถือ: เปิดอยู่"
        : "การสั่นตอบสนองมือถือ: ปิดอยู่";
    }

    var btnVis = document.getElementById("btn-ud-visual-stage");
    if (btnVis) {
      btnVis.setAttribute("aria-pressed", udPrefs.visualStage ? "true" : "false");
      btnVis.classList.toggle("btn-primary", !!udPrefs.visualStage);
      btnVis.textContent = udPrefs.visualStage
        ? "โหมดภาพ 2 มิติ (Visual Game Stage): เปิดอยู่"
        : "โหมดภาพ 2 มิติ (Visual Game Stage): ปิดอยู่ (โหมดข้อความเรียบ)";
    }

    var selTouch = document.getElementById("ud-touch-bar-mode");
    if (selTouch && selTouch.value !== udPrefs.touchBarMode) {
      selTouch.value = udPrefs.touchBarMode;
    }

    var statusEl = document.getElementById("a11y-tools-status");
    if (statusEl) {
      statusEl.textContent = "ขนาดอักษร " + udPrefs.fontScale + "% · ภาพ 2 มิติ " + (udPrefs.visualStage ? "เปิด" : "ปิด") + " · สี 7:1 " + (udPrefs.ultraContrast ? "เปิด" : "ปิด") + " · คำบรรยายเสียงสด " + (udPrefs.liveCaptions ? "เปิด" : "ปิด") + " · สั่น " + (udPrefs.haptics ? "เปิด" : "ปิด");
    }
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.renderUdControls === "function") {
        window.ThaiHistoryDevicePermissions.renderUdControls();
      }
    } catch (_) {}
  }

  function applyUdPrefs(announceMsg) {
    if (typeof document === "undefined") return;
    var root = document.documentElement;
    if (root) {
      root.setAttribute("data-ud-font-scale", String(udPrefs.fontScale));
      root.setAttribute("data-ud-visual-stage", udPrefs.visualStage ? "on" : "off");
      if (udPrefs.ultraContrast) root.setAttribute("data-ud-contrast", "ultra");
      else root.removeAttribute("data-ud-contrast");
    }
    if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.setEnabled === "function") {
      try { window.ThaiHistoryVisualStage.setEnabled(!!udPrefs.visualStage); } catch (_) {}
    }
    if (window.TH_A11Y_PREFS && typeof window.TH_A11Y_PREFS.setReduceMotion === "function") {
      try { window.TH_A11Y_PREFS.setReduceMotion(!!udPrefs.reduceMotion); } catch (_) {}
    } else if (document.body) {
      document.body.classList.toggle("reduce-motion", !!udPrefs.reduceMotion);
    }
    if (!udPrefs.liveCaptions) hideSoundCaptionNow();
    syncUdControlsUI();
    refreshTouchBarVisibility();
    if (announceMsg && window.ThaiHistoryAnnouncer) {
      window.ThaiHistoryAnnouncer.announcePolite(announceMsg, 0);
    }
  }

  function handleTouchBarCommand(cmd) {
    safeVibrate("tap");
    if (cmd === "north" || cmd === "south" || cmd === "west" || cmd === "east") {
      if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.moveStep === "function") {
        window.ThaiHistoryLivingWorld.moveStep(cmd);
        return;
      }
      var keyMap = { north: "ArrowUp", south: "ArrowDown", west: "ArrowLeft", east: "ArrowRight" };
      try {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: keyMap[cmd], bubbles: true, cancelable: true }));
      } catch (_) {}
      return;
    }
    if (cmd === "repeat") {
      if (window.ThaiHistorySpeechHistory && typeof window.ThaiHistorySpeechHistory.replay === "function") {
        window.ThaiHistorySpeechHistory.replay(0);
      } else if (typeof window.repeatLastAnnouncement === "function") {
        window.repeatLastAnnouncement();
      } else if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.repeatLastAnnouncement === "function") {
        window.ThaiHistoryUI.repeatLastAnnouncement();
      }
      return;
    }
    if (cmd === "stop") {
      try { if (window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") window.speechSynthesis.cancel(); } catch (_) {}
      try { if (typeof window.__stopThaiNarrator === "function") window.__stopThaiNarrator(true); } catch (_) {}
      showSoundCaption("เสียงพูด", "หยุดเสียงพูดชั่วคราวแล้ว", "info");
      return;
    }
    if (cmd === "dodge") {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.dodgeWorldBoss === "function") {
        window.ThaiHistoryAudioMMO.dodgeWorldBoss();
        return;
      }
      try {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "g", code: "KeyG", bubbles: true, cancelable: true }));
      } catch (_) {}
      return;
    }
    if (cmd === "f2") {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openAudioMenu === "function") {
        window.ThaiHistoryAudioMMO.openAudioMenu(document.getElementById("btn-touch-f2"));
        return;
      }
      try {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "F2", code: "F2", bubbles: true, cancelable: true }));
      } catch (_) {}
    }
  }

  function bindUniversalDesignUI() {
    var range = document.getElementById("ud-font-scale-range");
    if (range) {
      range.addEventListener("input", function () {
        var val = Math.max(100, Math.min(200, Math.round(Number(range.value) / 25) * 25));
        udPrefs.fontScale = val;
        saveUdPrefs();
        applyUdPrefs();
      });
      range.addEventListener("change", function () {
        if (window.ThaiHistoryAnnouncer) {
          window.ThaiHistoryAnnouncer.announcePolite("ตั้งขนาดตัวอักษรทั้งเกมเป็น " + udPrefs.fontScale + " เปอร์เซ็นต์", 0);
        }
      });
    }

    var btn200 = document.getElementById("btn-ud-font-200");
    if (btn200) {
      btn200.addEventListener("click", function () {
        udPrefs.fontScale = 200;
        saveUdPrefs();
        applyUdPrefs("ขยายตัวอักษรใหญ่พิเศษ 200 เปอร์เซ็นต์พร้อมจัดเรียงอัตโนมัติไม่ล้นหน้าจอแล้วครับ");
      });
    }

    var btnFontMd = document.getElementById("btn-a11y-font-md");
    if (btnFontMd) {
      btnFontMd.addEventListener("click", function () {
        udPrefs.fontScale = 100;
        saveUdPrefs();
        applyUdPrefs();
      });
    }

    var btnFontLg = document.getElementById("btn-a11y-font-lg");
    if (btnFontLg) {
      btnFontLg.addEventListener("click", function () {
        udPrefs.fontScale = 150;
        saveUdPrefs();
        applyUdPrefs();
      });
    }

    var btnUltra = document.getElementById("btn-ud-ultra-contrast");
    if (btnUltra) {
      btnUltra.addEventListener("click", function () {
        udPrefs.ultraContrast = !udPrefs.ultraContrast;
        saveUdPrefs();
        applyUdPrefs(udPrefs.ultraContrast
          ? "เปิดโหมดความเปรียบต่างสูงพิเศษ 7 ต่อ 1 ขึ้นไปเรียบร้อยแล้วครับ"
          : "ปิดโหมดความเปรียบต่างสูงพิเศษ กลับสู่ธีมปกติแล้วครับ");
      });
    }

    var btnCap = document.getElementById("btn-ud-live-captions");
    if (btnCap) {
      btnCap.addEventListener("click", function () {
        udPrefs.liveCaptions = !udPrefs.liveCaptions;
        saveUdPrefs();
        applyUdPrefs(udPrefs.liveCaptions
          ? "เปิดแถบคำบรรยายเสียงสดและสัญญาณภาพสำหรับผู้เล่นหูหนวกและหูตึงแล้วครับ"
          : "ปิดแถบคำบรรยายเสียงสดแล้วครับ");
        if (udPrefs.liveCaptions) {
          showSoundCaption("คำบรรยายเสียงสด", "เปิดใช้งานคำบรรยายเสียงและสัญญาณภาพแล้ว", "success");
        }
      });
    }

    var btnVis = document.getElementById("btn-ud-visual-stage");
    if (btnVis) {
      btnVis.addEventListener("click", function () {
        udPrefs.visualStage = !udPrefs.visualStage;
        saveUdPrefs();
        applyUdPrefs(udPrefs.visualStage
          ? "เปิดโหมดภาพ 2 มิติ (Visual Game Stage) เรียบร้อยแล้วครับ"
          : "ปิดโหมดภาพ 2 มิติ เข้าสู่โหมดข้อความเรียบและประหยัดแบตเตอรี่แล้วครับ");
      });
    }

    var btnHap = document.getElementById("btn-ud-haptics");
    if (btnHap) {
      btnHap.addEventListener("click", function () {
        udPrefs.haptics = !udPrefs.haptics;
        saveUdPrefs();
        applyUdPrefs(udPrefs.haptics
          ? "เปิดการสั่นตอบสนองบนมือถือเรียบร้อยแล้วครับ"
          : "ปิดการสั่นตอบสนองบนมือถือแล้วครับ");
        if (udPrefs.haptics) safeVibrate("tap");
      });
    }

    var selTouch = document.getElementById("ud-touch-bar-mode");
    if (selTouch) {
      selTouch.addEventListener("change", function () {
        var v = selTouch.value;
        udPrefs.touchBarMode = (v === "on" || v === "off") ? v : "auto";
        saveUdPrefs();
        applyUdPrefs(udPrefs.touchBarMode === "on"
          ? "เปิดแสดงแถบปุ่มควบคุมสัมผัสด้านล่างจอตลอดเวลาแล้วครับ"
          : (udPrefs.touchBarMode === "off"
            ? "ซ่อนแถบปุ่มควบคุมสัมผัสแล้วครับ"
            : "ตั้งแถบปุ่มควบคุมสัมผัสเป็นโหมดอัตโนมัติตามอุปกรณ์จอสัมผัสแล้วครับ"));
      });
    }

    var btnReset = document.getElementById("btn-a11y-reset");
    if (btnReset) {
      btnReset.addEventListener("click", function () {
        udPrefs = Object.assign({}, DEFAULT_UD_PREFS);
        saveUdPrefs();
        applyUdPrefs("คืนค่า Universal Design และขนาดตัวอักษรเป็นค่าเริ่มต้นเรียบร้อยแล้วครับ");
      });
    }

    var touchBar = document.getElementById("th-touch-control-bar");
    if (touchBar) {
      touchBar.addEventListener("click", function (ev) {
        var target = ev.target && ev.target.closest ? ev.target.closest("button[data-touch-cmd]") : null;
        if (!target) return;
        var cmd = target.getAttribute("data-touch-cmd");
        if (cmd) handleTouchBarCommand(cmd);
      });
    }

    if (typeof window.addEventListener === "function") {
      window.addEventListener("orientationchange", refreshTouchBarVisibility, { passive: true });
      window.addEventListener("resize", refreshTouchBarVisibility, { passive: true });
    }

    if (typeof MutationObserver === "function") {
      var visObs = new MutationObserver(refreshTouchBarVisibility);
      ["post-login-hub", "screen-play"].forEach(function (id) {
        var node = document.getElementById(id);
        if (node) visObs.observe(node, { attributes: true, attributeFilter: ["hidden", "class"] });
      });
    }
  }

  window.ThaiHistoryUD = {
    version: "34.1.0",
    STORAGE_KEY: UD_STORAGE_KEY,
    getPrefs: function () { return Object.assign({}, udPrefs); },
    setPref: function (key, value, announceMsg) {
      if (key === "ultraContrast") udPrefs.ultraContrast = !!value;
      else if (key === "fontScale") {
        var fs = Math.max(100, Math.min(200, Math.round(Number(value) / 25) * 25));
        udPrefs.fontScale = isFinite(fs) ? fs : 100;
      } else if (key === "reduceMotion") udPrefs.reduceMotion = !!value;
      else if (key === "liveCaptions") udPrefs.liveCaptions = !!value;
      else if (key === "haptics") udPrefs.haptics = !!value;
      else if (key === "visualStage") udPrefs.visualStage = !!value;
      else if (key === "touchBarMode") udPrefs.touchBarMode = (value === "on" || value === "off") ? value : "auto";
      saveUdPrefs();
      applyUdPrefs(announceMsg);
      return Object.assign({}, udPrefs);
    },
    resetPrefs: function () {
      udPrefs = Object.assign({}, DEFAULT_UD_PREFS);
      saveUdPrefs();
      applyUdPrefs("คืนค่า Universal Design ทั้งหมดเรียบร้อยแล้วครับ");
      return Object.assign({}, udPrefs);
    },
    detectTouchCapableDevice: detectTouchCapableDevice,
    refreshTouchBarVisibility: refreshTouchBarVisibility,
    vibrate: safeVibrate,
    showSoundCaption: showSoundCaption,
    hideSoundCaption: hideSoundCaptionNow,
    handleTouchCommand: handleTouchBarCommand
  };

  if (typeof document !== "undefined") {
    var initUd = function () {
      loadUdPrefs();
      applyUdPrefs();
      bindUniversalDesignUI();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initUd);
    else initUd();
  }
})();
