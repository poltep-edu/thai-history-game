/* THAI HISTORY – LIFE THROUGH TIME (v14.18 Blind-First Navigation & Menu Controller)
 * Provides:
 * 1. Flat Main Menu with 5 clean sub-panels (zero accordion maze on home screen)
 * 2. True multi-level Navigation Stack (supports jumping to Settings from any screen & returning cleanly)
 * 3. Context-aware focus restoration (restores trigger button if visible, else falls back to heading;
 *    never double-announces via live region when moving focus to an <h2>)
 * 4. Unsaved-data guard before leaving active online room or unsent feedback text
 * 5. Consistent top "ย้อนกลับ" button on every sub-screen & "ฟังข้อความล่าสุดซ้ำ" on play screen
 */
(function () {
  "use strict";

  var activeSubPanelId = null;
  var navStack = [];

  var SUB_PANELS = [
    "hub-sub-modes",
    "hub-sub-archives",
    "hub-sub-settings",
    "hub-sub-staff"
  ];

  function safeAnnounce(msg, priority, opts) {
    if (!msg) return;
    try {
      if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
        window.ThaiHistoryUI.announce(msg, priority || "polite", undefined, opts);
        return;
      }
      var el = document.getElementById(priority === "assertive" ? "sr-live-assertive" : "sr-live");
      if (el) {
        el.textContent = "";
        setTimeout(function () { el.textContent = msg; }, 30);
      }
    } catch (_) {}
  }

  function isElementVisible(el) {
    if (!el || el.hidden) return false;
    if (el.classList && el.classList.contains("hidden")) return false;
    if (el.getAttribute && el.getAttribute("aria-hidden") === "true") return false;
    var cur = el.parentElement;
    while (cur) {
      if (cur.hidden || (cur.classList && cur.classList.contains("hidden")) || (cur.getAttribute && cur.getAttribute("aria-hidden") === "true")) {
        return false;
      }
      cur = cur.parentElement;
    }
    return true;
  }

  function focusHeading(container) {
    if (!container) return false;
    var h = container.querySelector("h2, h3, h1");
    if (h) {
      if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
      try { h.focus(); return true; } catch (_) {}
    }
    return false;
  }

  function setVisible(el, visible) {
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

  function getActiveScreenId() {
    var screens = document.querySelectorAll("section.screen");
    for (var i = 0; i < screens.length; i++) {
      if (!screens[i].hidden && !screens[i].classList.contains("hidden")) {
        return screens[i].id || "screen-start";
      }
    }
    return "screen-start";
  }

  function dismissBlockingOverlays() {
    try {
      if (window.TH_TOWN_FLOW && typeof window.TH_TOWN_FLOW.closeTownDrawer === "function") {
        window.TH_TOWN_FLOW.closeTownDrawer(false);
      }
    } catch (_) {}
    try {
      var lwModal = document.getElementById("lw-modal");
      if (lwModal && lwModal.style && lwModal.style.display === "block" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") {
        window.ThaiHistoryLivingWorld.closeWorld();
      }
    } catch (_) {}
    try {
      var amMenu = document.getElementById("th-audio-mmo-menu");
      if (amMenu && amMenu.style && amMenu.style.display !== "none" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.closeAudioMenu === "function") {
        window.ThaiHistoryAudioMMO.closeAudioMenu(true);
      }
    } catch (_) {}
    try {
      var v34Drawer = document.getElementById("v34-academy-drawer");
      if (v34Drawer && !v34Drawer.hidden && window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.closeDrawer === "function") {
        window.ThaiHistoryV34Academy.closeDrawer();
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.clearAll === "function") {
        window.ThaiHistoryModalInert.clearAll();
      }
    } catch (_) {}
  }

  function switchScreenOnly(screenId) {
    dismissBlockingOverlays();
    var screens = document.querySelectorAll("section.screen");
    for (var i = 0; i < screens.length; i++) {
      setVisible(screens[i], screens[i].id === screenId);
    }
    syncTopNavVisibility();
  }

  function hasUnsavedWorkOnScreen(screenId) {
    if (screenId === "screen-feedback") {
      var fbInput = document.querySelector("#screen-feedback textarea");
      if (fbInput && String(fbInput.value || "").trim().length > 0) {
        return {
          dirty: true,
          title: "มีข้อความที่ยังไม่ได้ส่ง",
          description: "คุณพิมพ์ข้อเสนอแนะค้างไว้และยังไม่ได้ส่ง ต้องการออกและทิ้งข้อความนี้หรือไม่",
          okText: "ยืนยันออก",
          cancelText: "อยู่ต่อ"
        };
      }
    }
    if (screenId === "screen-online-hub") {
      var leaveBtn = document.getElementById("btn-group-leave");
      if (leaveBtn && isElementVisible(leaveBtn)) {
        return {
          dirty: true,
          title: "คุณยังอยู่ในห้องเล่นกลุ่ม",
          description: "ขณะนี้คุณเชื่อมต่ออยู่ในห้องเล่นกลุ่มออนไลน์ ต้องการออกจากหน้านี้หรือไม่",
          okText: "ยืนยันออก",
          cancelText: "อยู่ต่อ"
        };
      }
    }
    if (screenId === "screen-bot-arena" && window.ThaiHistoryBotAI && typeof window.ThaiHistoryBotAI.isMatchActive === "function" && window.ThaiHistoryBotAI.isMatchActive()) {
      return {
        dirty: true,
        title: "กำลังแข่งกับบอทค้างอยู่",
        description: "คุณกำลังอยู่ระหว่างรอบแข่งกับบอท ต้องการออกจากการแข่งขันรอบนี้หรือไม่",
        okText: "ยืนยันออก",
        cancelText: "เล่นต่อ"
      };
    }
    if (screenId === "screen-war-strategy" && window.ThaiHistoryWarStrategy && typeof window.ThaiHistoryWarStrategy.isCampaignActive === "function" && window.ThaiHistoryWarStrategy.isCampaignActive()) {
      return {
        dirty: true,
        title: "กำลังบัญชาการรบค้างอยู่",
        description: "คุณกำลังอยู่ระหว่างยุทธการสงครามประวัติศาสตร์ ต้องการออกจากสมรภูมินี้หรือไม่",
        okText: "ยืนยันออก",
        cancelText: "บัญชาการต่อ"
      };
    }
    return { dirty: false };
  }

  function confirmLeaveIfDirty(screenId, onProceed) {
    var check = hasUnsavedWorkOnScreen(screenId);
    if (!check.dirty) {
      onProceed();
      return Promise.resolve(true);
    }
    var router = window.ThaiHistoryRouter;
    var confirmFn = (router && typeof router.confirmDialog === "function")
      ? router.confirmDialog
      : (typeof window.thAccessibleConfirm === "function" ? window.thAccessibleConfirm : null);
    if (!confirmFn) {
      onProceed();
      return Promise.resolve(true);
    }
    return confirmFn({
      title: check.title,
      description: check.description,
      okText: check.okText,
      cancelText: check.cancelText
    }).then(function (ok) {
      if (ok) {
        onProceed();
        return true;
      }
      safeAnnounce("ยกเลิกการออก ยังอยู่ที่หน้าเดิม", "assertive", { force: true });
      return false;
    });
  }

  function openHubSubPanel(panelId, triggerEl) {
    var hubRoot = document.getElementById("main-menu-root");
    var target = document.getElementById(panelId);
    if (!target) return false;

    var rawTrigger = triggerEl || document.activeElement || null;
    var townHost = document.getElementById("town-drawers-host");
    var safeTrigger = (rawTrigger && townHost && townHost.contains(rawTrigger)) ? null : rawTrigger;

    dismissBlockingOverlays();

    var prevScreenId = getActiveScreenId();
    var prevSubPanelId = activeSubPanelId;

    // Push exact previous context onto Navigation Stack (avoid duplicate top entry)
    var top = navStack.length ? navStack[navStack.length - 1] : null;
    if (!top || top.screenId !== prevScreenId || top.subPanelId !== prevSubPanelId) {
      navStack.push({
        screenId: prevScreenId,
        subPanelId: prevSubPanelId,
        triggerEl: safeTrigger
      });
    }

    if (prevScreenId !== "screen-start") {
      switchScreenOnly("screen-start");
    }

    var postHub = document.getElementById("post-login-hub");
    var welcomeBox = document.getElementById("quick-player-name-box");
    if (postHub && (postHub.hidden || postHub.classList.contains("hidden"))) {
      setVisible(welcomeBox, false);
      setVisible(postHub, true);
    }

    activeSubPanelId = panelId;
    setVisible(hubRoot, false);
    for (var i = 0; i < SUB_PANELS.length; i++) {
      setVisible(document.getElementById(SUB_PANELS[i]), SUB_PANELS[i] === panelId);
    }

    if (panelId === "hub-sub-modes") {
      var customBox = document.getElementById("setup-custom-box");
      if (customBox) customBox.open = true;
    }

    // Focus heading cleanly — do NOT double-announce via live region (VoiceOver reads focused <h2> once)
    focusHeading(target);
    return true;
  }

  function restoreContext(entry) {
    var hubRoot = document.getElementById("main-menu-root");
    if (!entry || entry.screenId === "screen-start") {
      switchScreenOnly("screen-start");
      if (entry && entry.subPanelId) {
        activeSubPanelId = entry.subPanelId;
        setVisible(hubRoot, false);
        for (var i = 0; i < SUB_PANELS.length; i++) {
          setVisible(document.getElementById(SUB_PANELS[i]), SUB_PANELS[i] === entry.subPanelId);
        }
      } else {
        activeSubPanelId = null;
        for (var j = 0; j < SUB_PANELS.length; j++) {
          setVisible(document.getElementById(SUB_PANELS[j]), false);
        }
        setVisible(hubRoot, true);
      }
      if (entry && entry.triggerEl && isElementVisible(entry.triggerEl) && typeof entry.triggerEl.focus === "function") {
        try { entry.triggerEl.focus(); return true; } catch (_) {}
      }
      focusHeading(entry && entry.subPanelId ? document.getElementById(entry.subPanelId) : document.getElementById("post-login-hub"));
      return true;
    }

    // Returning to another non-start screen (e.g., opened Settings from Online Hub or Play screen)
    activeSubPanelId = null;
    for (var k = 0; k < SUB_PANELS.length; k++) {
      setVisible(document.getElementById(SUB_PANELS[k]), false);
    }
    setVisible(hubRoot, true);
    switchScreenOnly(entry.screenId);

    if (entry.triggerEl && isElementVisible(entry.triggerEl) && typeof entry.triggerEl.focus === "function") {
      try { entry.triggerEl.focus(); return true; } catch (_) {}
    }
    focusHeading(document.getElementById(entry.screenId));
    return true;
  }

  function closeHubSubPanel(restoreFocus) {
    var entry = navStack.length ? navStack.pop() : null;
    if (!restoreFocus && entry) {
      entry.triggerEl = null;
    }
    return restoreContext(entry);
  }

  function goToMainMenuDirect() {
    var curScreen = getActiveScreenId();
    if (curScreen === "screen-play") {
      var router = window.ThaiHistoryRouter;
      if (router && typeof router.verifiedSaveAndReturnHome === "function") {
        return router.verifiedSaveAndReturnHome();
      }
      var saveHome = document.getElementById("btn-save-home");
      if (saveHome) { saveHome.click(); return Promise.resolve(true); }
    }
    return confirmLeaveIfDirty(curScreen, function () {
      navStack = [];
      restoreContext(null);
      if (window.ThaiHistoryRouter && typeof window.ThaiHistoryRouter.checkAutoSaveBanner === "function") {
        window.ThaiHistoryRouter.checkAutoSaveBanner();
      }
    });
  }

  function ensureTopBackButtons() {
    var skipIds = {
      "screen-start": true,
      "screen-safe-exit": true,
      "screen-play": true
    };
    var screens = document.querySelectorAll("section.screen");
    for (var i = 0; i < screens.length; i++) {
      (function (sec) {
        if (!sec.id || skipIds[sec.id]) return;
        if (sec.querySelector(".th-top-back-bar")) return;

        var existingBack = sec.querySelector(
          "button[id*='close'], button[id*='back'], button[id='btn-restart']"
        );

        var bar = document.createElement("div");
        bar.className = "th-top-back-bar";
        bar.style.cssText = "margin: 0 0 12px 0; display:flex; gap:8px; flex-wrap:wrap; align-items:center;";

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn th-unified-back-btn";
        btn.textContent = "ย้อนกลับ";
        btn.setAttribute("aria-label", "ย้อนกลับไปหน้าก่อนหน้า");
        btn.addEventListener("click", function () {
          confirmLeaveIfDirty(sec.id, function () {
            if (existingBack && existingBack !== btn) {
              existingBack.click();
            } else {
              switchScreenOnly("screen-start");
            }
            var prev = navStack.length ? navStack.pop() : null;
            setTimeout(function () {
              if (prev && prev.triggerEl && isElementVisible(prev.triggerEl) && typeof prev.triggerEl.focus === "function") {
                try { prev.triggerEl.focus(); return; } catch (_) {}
              }
              focusHeading(document.getElementById(getActiveScreenId()));
            }, 60);
          });
        });

        bar.appendChild(btn);

        var heading = sec.querySelector("h2, h1");
        if (heading && heading.parentNode) {
          heading.parentNode.insertBefore(bar, heading.nextSibling);
        } else {
          sec.insertBefore(bar, sec.firstChild);
        }
      })(screens[i]);
    }
  }

  function bindMainMenuNavigation() {
    var map = [
      { btnId: "btn-menu-modes", panelId: "hub-sub-modes" },
      { btnId: "btn-menu-archives", panelId: "hub-sub-archives" },
      { btnId: "btn-menu-settings", panelId: "hub-sub-settings" },
      { btnId: "btn-menu-staff", panelId: "hub-sub-staff" }
    ];

    for (var i = 0; i < map.length; i++) {
      (function (entry) {
        var btn = document.getElementById(entry.btnId);
        if (btn) {
          btn.addEventListener("click", function () {
            openHubSubPanel(entry.panelId, btn);
          });
        }
      })(map[i]);
    }

    var topHome = document.getElementById("btn-top-home");
    if (topHome) {
      topHome.addEventListener("click", function () {
        goToMainMenuDirect();
      });
    }

    var topSettings = document.getElementById("btn-top-settings");
    if (topSettings) {
      topSettings.addEventListener("click", function () {
        openHubSubPanel("hub-sub-settings", topSettings);
      });
    }

    var topHelp = document.getElementById("btn-top-help");
    if (topHelp) {
      topHelp.addEventListener("click", function () {
        navStack.push({ screenId: getActiveScreenId(), subPanelId: activeSubPanelId, triggerEl: topHelp });
        var helpBtn = document.getElementById("btn-help");
        if (helpBtn) helpBtn.click();
      });
    }

    var backBtns = document.querySelectorAll(".btn-hub-back");
    for (var b = 0; b < backBtns.length; b++) {
      backBtns[b].addEventListener("click", function () {
        closeHubSubPanel(true);
      });
    }

    var repeatBtn = document.getElementById("btn-repeat-last-msg");
    if (repeatBtn) {
      repeatBtn.addEventListener("click", function () {
        if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.repeatLastAnnouncement === "function") {
          window.ThaiHistoryUI.repeatLastAnnouncement();
        } else {
          var summary = document.getElementById("play-sr-status-summary");
          safeAnnounce(summary ? summary.textContent : "ยังไม่มีข้อความล่าสุด", "assertive", { force: true });
        }
      });
    }

    document.addEventListener("click", function (ev) {
      var targetBtn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!targetBtn) return;
      if (targetBtn.classList.contains("th-unified-back-btn") || targetBtn.classList.contains("btn-hub-back")) return;
      if (targetBtn.id && targetBtn.id.indexOf("btn-menu-") === 0) return;
      var inStart = targetBtn.closest && targetBtn.closest("#screen-start");
      if (inStart) {
        navStack.push({
          screenId: "screen-start",
          subPanelId: activeSubPanelId,
          triggerEl: targetBtn
        });
      }
    }, true);

    document.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && activeSubPanelId) {
        var screenStart = document.getElementById("screen-start");
        if (screenStart && !screenStart.hidden && !screenStart.classList.contains("hidden")) {
          var dlg = document.getElementById("th-accessible-dialog");
          if (dlg && !dlg.hidden && !dlg.classList.contains("hidden")) return;
          ev.preventDefault();
          closeHubSubPanel(true);
        }
      }
    });
  }

  function syncTopNavVisibility() {
    var postHub = document.getElementById("post-login-hub");
    var mainRoot = document.getElementById("main-menu-root");
    var topNav = document.getElementById("top-quick-nav");
    if (!postHub || !topNav) return;
    var loggedIn = !postHub.classList.contains("hidden") && !postHub.hidden;
    var onMainStage = loggedIn && getActiveScreenId() === "screen-start" && mainRoot && !mainRoot.classList.contains("hidden") && !mainRoot.hidden;
    setVisible(topNav, loggedIn && !onMainStage);
  }

  function init() {
    ensureTopBackButtons();
    bindMainMenuNavigation();
    syncTopNavVisibility();

    var postHub = document.getElementById("post-login-hub");
    var mainRoot = document.getElementById("main-menu-root");
    if (typeof MutationObserver === "function") {
      var obs = new MutationObserver(syncTopNavVisibility);
      if (postHub) obs.observe(postHub, { attributes: true, attributeFilter: ["class", "hidden"] });
      if (mainRoot) obs.observe(mainRoot, { attributes: true, attributeFilter: ["class", "hidden"] });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function openScreen(screenId, triggerEl) {
    navStack.push({
      screenId: getActiveScreenId(),
      subPanelId: activeSubPanelId,
      triggerEl: triggerEl || document.activeElement || null
    });
    switchScreenOnly(screenId);
    focusHeading(document.getElementById(screenId));
  }

  window.ThaiHistoryNav = {
    version: "19.1.0",
    openScreen: openScreen,
    openHubSubPanel: openHubSubPanel,
    closeHubSubPanel: closeHubSubPanel,
    dismissBlockingOverlays: dismissBlockingOverlays,
    goToMainMenuDirect: goToMainMenuDirect,
    confirmLeaveIfDirty: confirmLeaveIfDirty,
    hasUnsavedWorkOnScreen: hasUnsavedWorkOnScreen,
    getStackDepth: function () { return navStack.length; },
    ensureTopBackButtons: ensureTopBackButtons
  };
  window.TH_NAV_HUB = {
    openSub: openHubSubPanel,
    closeSub: closeHubSubPanel
  };
})();
