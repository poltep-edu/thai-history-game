/* THAI HISTORY - LIFE THROUGH TIME (v15.0.9 Unified Start Screen Login)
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
    var pin = pinEl ? String(pinEl.value || "").trim() : "";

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
      } else {
        setStatus("ไม่สามารถเข้าสู่ระบบได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้งครับ", "assertive");
      }
    }).catch(function () {
      if (btn) btn.disabled = false;
      setStatus("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ", "assertive");
    });
  }

  function bindStartAuth() {
    var btn = el("btn-start-pin-login");
    var pinEl = el("start-player-pin");
    if (btn) btn.addEventListener("click", handlePinLoginClick);
    if (pinEl) {
      pinEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          handlePinLoginClick();
        }
      });
    }
  }

  window.TH_START_AUTH = { handlePinLoginClick: handlePinLoginClick };

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("DOMContentLoaded", bindStartAuth);
  }
})();
