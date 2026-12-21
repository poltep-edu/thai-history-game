/* THAI HISTORY – LIFE THROUGH TIME (v14.10 UI & Accessibility Shell)
 * Centralizes focus management, single-channel polite screen-reader announcements,
 * and safe Service Worker registration with quiet diagnostic logging.
 * Note: No in-page UI currently posts SKIP_WAITING; SW updates activate naturally after older tabs close.
 */
(function () {
  "use strict";

  var lastMsg = "";
  var lastMsgAt = 0;

  function ensureLiveRegion() {
    var el = document.getElementById("th-ui-shell-live");
    if (!el && document.body) {
      el = document.createElement("div");
      el.id = "th-ui-shell-live";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.setAttribute("aria-atomic", "true");
      el.style.position = "absolute";
      el.style.width = "1px";
      el.style.height = "1px";
      el.style.margin = "-1px";
      el.style.padding = "0";
      el.style.overflow = "hidden";
      el.style.clip = "rect(0 0 0 0)";
      el.style.whiteSpace = "nowrap";
      el.style.border = "0";
      document.body.appendChild(el);
    }
    return el;
  }

  function announceOnce(message, minGapMs) {
    var msg = String(message || "").trim();
    if (!msg) return false;
    var now = Date.now();
    var gap = typeof minGapMs === "number" ? minGapMs : 900;
    if (msg === lastMsg && (now - lastMsgAt) < gap) return false;
    lastMsg = msg;
    lastMsgAt = now;

    var el = ensureLiveRegion();
    if (!el) return false;
    el.textContent = "";
    setTimeout(function () {
      try { el.textContent = msg; } catch (_) {}
    }, 35);
    return true;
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
      setTimeout(function () { announceOnce(announcementText, 1200); }, 180);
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

  window.ThaiHistoryUIShell = {
    version: "14.10",
    announceOnce: announceOnce,
    focusElement: focusElement,
    setVisible: setVisible,
    openPanel: openPanel,
    registerServiceWorker: registerServiceWorker
  };

  registerServiceWorker();
})();
