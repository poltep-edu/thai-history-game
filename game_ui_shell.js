/* THAI HISTORY – LIFE THROUGH TIME (v14.11 UI & Accessibility Shell)
 * Provides the Central Announcement Dispatcher API (polite, assertive, result, modal),
 * focus management, and safe Service Worker registration without creating duplicate live regions.
 * Note: No in-page UI currently posts SKIP_WAITING; SW updates activate naturally after older tabs close.
 */
(function () {
  "use strict";

  var lastMsgByChannel = { polite: "", assertive: "", result: "", modal: "" };
  var lastTimeByChannel = { polite: 0, assertive: 0, result: 0, modal: 0 };
  var fallbackAssertiveToggle = false;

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

  function dispatchAnnouncement(message, priority, minGapMs) {
    var msg = String(message || "").trim();
    if (!msg) return false;
    var channel = (priority === "assertive" || priority === "result" || priority === "modal") ? priority : "polite";
    var now = Date.now();
    var gap = typeof minGapMs === "number" ? minGapMs : (channel === "polite" ? 900 : 120);
    if (msg === lastMsgByChannel[channel] && (now - lastTimeByChannel[channel]) < gap) {
      return false;
    }
    lastMsgByChannel[channel] = msg;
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

  function registerServiceWorker() {
    try {
      if (!("serviceWorker" in navigator)) return;
      if (window.location.protocol !== "https:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") return;
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function (err) {
          console.warn("[ThaiHistoryUIShell] Service worker registration failed:", err);
        });
      });
    } catch (err) {
      console.warn("[ThaiHistoryUIShell] Service worker setup error:", err);
    }
  }

  window.ThaiHistoryAnnouncer = {
    version: "14.11",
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

  window.ThaiHistoryUIShell = {
    version: "14.11",
    announce: dispatchAnnouncement,
    announceOnce: announceOnce,
    focusElement: focusElement,
    setVisible: setVisible,
    openPanel: openPanel,
    registerServiceWorker: registerServiceWorker
  };

  registerServiceWorker();
})();
