/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Client Diagnostic Logger)
 * Original lightweight ring-buffer for unexpected runtime errors & promise rejections.
 * Strictly privacy-safe: never stores PINs, emails, tokens, or player chat content.
 * Runs silently in the background (never spams popup banners at players).
 * Admin can inspect, copy, or clear logs from the Admin Diagnostics panel.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "th_history_errlog_v15";
  var MAX_ENTRIES = 30;
  var APP_VER = "19.1.0";
  var seenSignatures = {};

  function safeRead() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function safeWrite(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-MAX_ENTRIES)));
    } catch (_) {}
  }

  function sanitizeText(text, maxLen) {
    var s = String(text == null ? "" : text);
    // Strip potential token/email/pin-like patterns conservatively
    s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]");
    s = s.replace(/(token|password|pin|auth|key)=[^&\s]+/gi, "$1=[redacted]");
    return s.slice(0, maxLen || 240);
  }

  function detectActiveScreen() {
    try {
      var active = document.querySelector(".screen.active, section[id^='screen-']:not(.hidden)");
      if (active && active.id) return active.id;
    } catch (_) {}
    return "unknown";
  }

  function addError(sourceLabel, errObj, fatal) {
    try {
      var rawMsg = (errObj && errObj.message) ? errObj.message : String(errObj || "unknown_error");
      var msg = sanitizeText(rawMsg, 260);
      var stack = sanitizeText(errObj && errObj.stack ? errObj.stack : "", 400);
      var src = sanitizeText(sourceLabel || "", 120);
      var sig = msg + "|" + src;
      if (seenSignatures[sig]) return false;
      seenSignatures[sig] = true;

      var entry = {
        ts: new Date().toISOString(),
        ver: APP_VER,
        screen: detectActiveScreen(),
        source: src,
        message: msg,
        stack: stack,
        fatal: !!fatal
      };
      var list = safeRead();
      list.push(entry);
      safeWrite(list);
      refreshAdminSummary();
      return true;
    } catch (_) {
      return false;
    }
  }

  function getAll() {
    return safeRead();
  }

  function clear() {
    seenSignatures = {};
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    refreshAdminSummary();
  }

  function exportText() {
    var list = safeRead();
    if (!list.length) return "ไม่พบข้อผิดพลาดที่บันทึกไว้ในเครื่องนี้ (THAI HISTORY v" + APP_VER + ")";
    var lines = ["รายงานวินิจฉัยข้อผิดพลาด THAI HISTORY v" + APP_VER + " (" + list.length + " รายการ)"];
    for (var i = list.length - 1; i >= 0; i--) {
      var e = list[i];
      lines.push((list.length - i) + ". [" + (e.ts || "") + "] หน้าจอ: " + (e.screen || "-") + " | ที่มา: " + (e.source || "-") + " | ข้อความ: " + (e.message || "-"));
    }
    return lines.join("\n");
  }

  function refreshAdminSummary() {
    try {
      var el = document.getElementById("admin-errlog-status");
      if (!el) return;
      var cnt = safeRead().length;
      el.textContent = cnt === 0
        ? "บันทึกข้อผิดพลาดในเครื่องนี้: ปกติ (0 รายการ)"
        : "บันทึกข้อผิดพลาดในเครื่องนี้: พบ " + cnt + " รายการ กดปุ่มดูหรือคัดลอกเพื่อตรวจสอบ";
    } catch (_) {}
  }

  window.TH_ERRLOG = {
    version: APP_VER,
    add: addError,
    getAll: getAll,
    getLogs: getAll,
    count: function () { return safeRead().length; },
    clear: clear,
    exportText: exportText,
    refreshAdminSummary: refreshAdminSummary
  };
  window.ThaiHistoryErrLog = window.TH_ERRLOG;

  window.addEventListener("error", function (ev) {
    if (!ev || !ev.message) return;
    var loc = (ev.filename ? String(ev.filename).split("/").pop() : "inline") + ":" + (ev.lineno || 0);
    addError(loc, ev.error || { message: ev.message }, false);
  });

  window.addEventListener("unhandledrejection", function (ev) {
    addError("promise", ev ? ev.reason : "unhandled_rejection", false);
  });

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("DOMContentLoaded", function () {
    refreshAdminSummary();
    var btnView = document.getElementById("btn-admin-errlog-view");
    var btnCopy = document.getElementById("btn-admin-errlog-copy");
    var btnClear = document.getElementById("btn-admin-errlog-clear");
    var outBox = document.getElementById("admin-errlog-output");

    if (btnView && outBox) {
      btnView.addEventListener("click", function () {
        outBox.value = exportText();
        outBox.hidden = false;
        outBox.focus();
      });
    }
    if (btnCopy) {
      btnCopy.addEventListener("click", function () {
        var txt = exportText();
        if (outBox) { outBox.value = txt; outBox.hidden = false; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            if (typeof window.announce === "function") window.announce("คัดลอกบันทึกข้อผิดพลาดเรียบร้อยแล้ว", "polite");
          }).catch(function () {
            if (typeof window.announce === "function") window.announce("เปิดกล่องข้อความบันทึกแล้ว สามารถกดคัดลอกเองได้ครับ", "polite");
          });
        }
      });
    }
    if (btnClear) {
      btnClear.addEventListener("click", function () {
        clear();
        if (outBox) { outBox.value = ""; outBox.hidden = true; }
        if (typeof window.announce === "function") window.announce("ล้างบันทึกข้อผิดพลาดในเครื่องนี้แล้ว", "polite");
      });
    }
  });
})();
