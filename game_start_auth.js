/* THAI HISTORY - LIFE THROUGH TIME (v15.3.0 Unified Start Screen Login)
 * Lets players either:
 *   1. Sign in or create an account right on #screen-start using Name + 4-6 digit PIN
 *      (syncs across phone & PC via existing game_online_account.js)
 *   2. Quick-play as a local guest using Name only (clearly labeled single-device).
 * Preserves existing #start-player-alias and #btn-start-save-alias contract so legacy flows never break.
 */
(function () {
  "use strict";

  function el(id) { return document.getElementById(id); }

  function setStatus(msg, prio) {
    var st = el("start-alias-status");
    if (st) st.textContent = msg;
    if (typeof window.announce === "function") window.announce(msg, prio || "polite");
  }

  function handlePinLoginClick() {
    var nameEl = el("start-player-alias");
    var pinEl = el("start-player-pin");
    var btn = el("btn-start-pin-login");
    var name = nameEl ? String(nameEl.value || "").trim() : "";
    var rawPin = pinEl ? String(pinEl.value || "").trim() : "";
    var thaiDigitMap = {
      "๐": "0", "๑": "1", "๒": "2", "๓": "3", "๔": "4",
      "๕": "5", "๖": "6", "๗": "7", "๘": "8", "๙": "9",
      "０": "0", "１": "1", "２": "2", "３": "3", "４": "4",
      "５": "5", "６": "6", "７": "7", "８": "8", "９": "9"
    };
    var pin = rawPin.replace(/[๐-๙０-９]/g, function (c) { return thaiDigitMap[c] || c; }).replace(/\s+/g, "");

    if (!name) {
      setStatus("กรุณากรอกชื่อบัญชีหรือชื่อเล่นก่อนครับ", "assertive");
      if (nameEl) nameEl.focus();
      return;
    }
    if (!/^[0-9]{4,6}$/.test(pin)) {
      setStatus("กรุณากรอกรหัส PIN เป็นตัวเลข 4 ถึง 6 หลักครับ หรือกดปุ่มทดลองเล่นด่วนหากยังไม่ต้องการตั้งรหัส", "assertive");
      if (pinEl) pinEl.focus();
      return;
    }

    var acct = window.ThaiHistoryOnlineAccount;
    if (!acct || typeof acct.loginOrRegisterAccount !== "function") {
      setStatus("ระบบบัญชีกำลังเตรียมพร้อม กรุณารอสักครู่แล้วกดอีกครั้งครับ", "assertive");
      return;
    }

    if (btn) btn.disabled = true;
    setStatus("กำลังตรวจสอบบัญชีและรหัส PIN กับเซิร์ฟเวอร์...", "polite");

    acct.loginOrRegisterAccount(name, pin).then(function (res) {
      if (btn) btn.disabled = false;
      if (res && res.ok) {
        if (pinEl) pinEl.value = "";
        var guestBtn = el("btn-start-save-alias");
        var msg = res.mode === "register"
          ? "สร้างบัญชี " + name + " พร้อมรหัส PIN เรียบร้อยแล้ว กำลังเข้าสู่เมนูหลักครับ"
          : "เข้าสู่ระบบบัญชี " + name + " เรียบร้อยแล้ว กำลังเข้าสู่เมนูหลักครับ";
        setStatus(msg, "polite");
        // Proceed smoothly into post-login hub using existing verified button handler
        if (guestBtn && typeof guestBtn.click === "function") {
          setTimeout(function () { guestBtn.click(); }, 180);
        }
      } else if (res && res.reason === "wrong_pin") {
        setStatus("ชื่อบัญชีนี้มีคนใช้แล้ว และรหัส PIN ไม่ตรงกันครับ กรุณากรอกรหัสเดิมหรือตั้งชื่อบัญชีใหม่", "assertive");
        if (pinEl) { pinEl.focus(); pinEl.select(); }
      } else if (res && res.reason === "short_name") {
        setStatus("ชื่อบัญชีสั้นเกินไปครับ กรุณากรอกอย่างน้อย 2 ตัวอักษร", "assertive");
        if (nameEl) nameEl.focus();
      } else if (res && res.reason === "invalid_pin") {
        setStatus("รหัส PIN ต้องเป็นตัวเลข 4 ถึง 6 หลักครับ", "assertive");
        if (pinEl) pinEl.focus();
      } else if (res && res.reason === "rules_needed") {
        setStatus("บันทึกบัญชีในเครื่องได้แล้ว แต่เซิร์ฟเวอร์ปฏิเสธการเขียนข้อมูล (" + (res.detail || "HTTP 401/403") + ") กรุณาปิดแอปแล้วเปิดใหม่หรือกดล้างแคชครับ", "assertive");
      } else {
        var detail = (res && res.detail) ? (" [" + res.detail + "]") : "";
        setStatus("เข้าสู่ระบบไม่สำเร็จ" + detail + " ลองปัดปิดหน้าแอปเกมแล้วเปิดใหม่ 1 ครั้ง หรือกดปุ่มทดลองเล่นด่วนเข้าเล่นก่อนได้ครับ", "assertive");
      }
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      var msg = (err && err.message) ? (" [" + err.message + "]") : "";
      setStatus("เกิดข้อผิดพลาดขณะเชื่อมต่อบัญชี" + msg + " กรุณาปิดแล้วเปิดหน้าเกมใหม่ 1 ครั้งครับ", "assertive");
    });
  }

  function formatGoogleError(res) {
    var code = (res && res.code) || "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return "คุณปิดหน้าต่างเลือกบัญชี Google ก่อนเข้าสู่ระบบ กดลองอีกครั้งได้ครับ";
    }
    if (code === "auth/unauthorized-domain") {
      return "โดเมนนี้ยังไม่ได้เพิ่มใน Authorized domains ของ Firebase Console (auth/unauthorized-domain)";
    }
    if (code === "auth/operation-not-allowed") {
      return "ยังไม่ได้เปิดใช้งาน Google Sign-In ใน Firebase Console หมวด Authentication > Sign-in method (auth/operation-not-allowed)";
    }
    if (code === "auth/network-request-failed") {
      return "เชื่อมต่อ Google ไม่สำเร็จในขณะนี้ กรุณาลองกดอีกครั้งครับ (auth/network-request-failed)";
    }
    var detail = (res && res.detail) ? (" [" + res.detail + "]") : "";
    return "เข้าสู่ระบบด้วย Google ไม่สำเร็จ" + (code ? " (" + code + ")" : "") + detail;
  }

  function enterHubWithName(displayName) {
    var nameEl = el("start-player-alias");
    var guestBtn = el("btn-start-save-alias");
    if (nameEl && displayName) nameEl.value = displayName;
    if (guestBtn && typeof guestBtn.click === "function") {
      setTimeout(function () { guestBtn.click(); }, 180);
    }
  }

  function handleGoogleLoginClick() {
    var btn = el("btn-start-google-login");
    var acct = window.ThaiHistoryOnlineAccount;
    if (!acct || typeof acct.loginWithGoogle !== "function") {
      setStatus("ระบบบัญชี Google กำลังเตรียมพร้อม กรุณารอสักครู่แล้วกดอีกครั้งครับ", "assertive");
      return;
    }
    if (btn) btn.disabled = true;
    setStatus("กำลังเปิดหน้าต่างเลือกบัญชี Google / Gmail...", "polite");
    acct.loginWithGoogle().then(function (res) {
      if (btn) btn.disabled = false;
      if (res && res.ok) {
        var msg = res.mode === "register"
          ? "สร้างบัญชีด้วย Google (" + res.name + ") สำเร็จแล้ว กำลังเข้าสู่เมนูหลักครับ"
          : "เข้าสู่ระบบด้วย Google (" + res.name + ") สำเร็จแล้ว กำลังเข้าสู่เมนูหลักครับ";
        setStatus(msg, "polite");
        enterHubWithName(res.name);
      } else if (res && res.reason === "sdk_warming") {
        setStatus("ระบบ Google เตรียมพร้อมเรียบร้อยแล้วครับ กรุณากดปุ่มเข้าสู่ระบบด้วย Google อีกครั้งได้เลย", "assertive");
      } else if (res && res.reason === "redirecting") {
        setStatus("กำลังพาไปยังหน้าเข้าสู่ระบบ Google...", "polite");
      } else if (res && res.reason === "busy") {
        setStatus("กำลังดำเนินการเข้าสู่ระบบอยู่ กรุณารอสักครู่ครับ", "polite");
      } else {
        setStatus(formatGoogleError(res), "assertive");
      }
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      setStatus("เกิดข้อผิดพลาดขณะเข้าสู่ระบบด้วย Google [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function bindStartAuth() {
    var btnG = el("btn-start-google-login");
    var btn = el("btn-start-pin-login");
    var pinEl = el("start-player-pin");
    if (btnG) btnG.addEventListener("click", handleGoogleLoginClick);
    if (btn) btn.addEventListener("click", handlePinLoginClick);
    window.addEventListener("th-google-login-complete", function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.ok && d.name) {
        setStatus("เข้าสู่ระบบด้วย Google (" + d.name + ") สำเร็จแล้ว กำลังเข้าสู่เมนูหลักครับ", "polite");
        enterHubWithName(d.name);
      }
    });
    if (pinEl) {
      pinEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          handlePinLoginClick();
        }
      });
    }
  }

  window.TH_START_AUTH = { handlePinLoginClick: handlePinLoginClick, handleGoogleLoginClick: handleGoogleLoginClick };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindStartAuth);
    } else {
      bindStartAuth();
    }
  }
})();
