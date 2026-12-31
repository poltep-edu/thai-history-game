/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 UI & Accessibility Shell)
 * Provides the Central Announcement Dispatcher API (polite, assertive, result, modal),
 * focus management, and safe Service Worker registration without creating duplicate live regions.
 * Includes accessible one-tap Service Worker update banner (supports iPhone Home Screen PWA).
 */
(function () {
  "use strict";

  var lastMsgByChannel = { polite: "", assertive: "", result: "", modal: "" };
  var lastTimeByChannel = { polite: 0, assertive: 0, result: 0, modal: 0 };
  var fallbackAssertiveToggle = false;
  var lastSpokenMessage = "";

  function resolveChannelElement(channel) {
    var dlgEl = document.getElementById("th-accessible-dialog");
    var modalOpen = !!(dlgEl && !dlgEl.classList.contains("hidden") && !dlgEl.hidden);
    if (channel === "modal" || (modalOpen && document.getElementById("th-dialog-live"))) {
      return document.getElementById("th-dialog-live") || document.getElementById("sr-live-assertive") || document.getElementById("sr-live");
    }
    if (channel === "result") {
      return document.getElementById("sr-live-result") || document.getElementById("sr-live-assertive") || document.getElementById("sr-live");
    }
    if (channel === "assertive") {
      fallbackAssertiveToggle = !fallbackAssertiveToggle;
      var a = document.getElementById("sr-live-assertive");
      var b = document.getElementById("sr-live-assertive-b");
      if (a && b) {
        var active = fallbackAssertiveToggle ? a : b;
        var other = fallbackAssertiveToggle ? b : a;
        other.textContent = "";
        return active;
      }
      return a || document.getElementById("sr-live");
    }
    return document.getElementById("sr-live");
  }

  function dispatchAnnouncement(message, priority, minGapMs, opts) {
    var msg = String(message || "").trim();
    if (!msg) return false;
    var channel = (priority === "assertive" || priority === "result" || priority === "modal") ? priority : "polite";
    var force = !!(opts && opts.force);
    var isCriticalChannel = (channel === "assertive" || channel === "result" || channel === "modal");
    var now = Date.now();
    // v30.0.0: anti-duplicate guard for polite (2.5s) and rapid duplicate result (600ms) announcements
    // while never dropping critical assertive/modal or force:true messages.
    if (!force) {
      if (!isCriticalChannel) {
        var gap = typeof minGapMs === "number" ? minGapMs : 2500;
        if (msg === lastMsgByChannel.polite && (now - lastTimeByChannel.polite) < gap) {
          return false;
        }
      } else if (channel === "result") {
        var resGap = typeof minGapMs === "number" ? minGapMs : 600;
        if (msg === lastMsgByChannel.result && (now - lastTimeByChannel.result) < resGap) {
          return false;
        }
      }
    }
    lastMsgByChannel[channel] = msg;
    lastSpokenMessage = msg;
    lastTimeByChannel[channel] = now;

    // Delegate to game_engine's full multi-channel dispatcher (includes speech history & audio ducking)
    if (typeof window.announce === "function" && !window.__thAnnouncerDispatching) {
      try {
        window.__thAnnouncerDispatching = true;
        window.announce(msg, channel);
        return true;
      } catch (_) {
        // fall through to DOM live region fallback
      } finally {
        window.__thAnnouncerDispatching = false;
      }
    }

    var el = resolveChannelElement(channel);
    if (!el) return false;
    el.textContent = "";
    setTimeout(function () {
      try { el.textContent = msg; } catch (_) {}
    }, 35);
    return true;
  }

  function announceOnce(message, minGapMs, priority) {
    return dispatchAnnouncement(message, priority || "polite", minGapMs);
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
    version: "19.1.0",
    channels: ["polite", "assertive", "result", "modal"],
    announce: function (message, priority, minGapMs) {
      return dispatchAnnouncement(message, priority || "polite", minGapMs);
    },
    announcePolite: function (message, minGapMs) {
      return dispatchAnnouncement(message, "polite", minGapMs);
    },
    announceAssertive: function (message, minGapMs) {
      return dispatchAnnouncement(message, "assertive", minGapMs);
    },
    announceResult: function (message, minGapMs) {
      return dispatchAnnouncement(message, "result", minGapMs);
    },
    announceModal: function (message, minGapMs) {
      return dispatchAnnouncement(message, "modal", minGapMs);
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
