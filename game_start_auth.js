/* THAI HISTORY - LIFE THROUGH TIME (v16.0.0 Unified Google + Email/Password + Forgot Password + Auto-Resume Auth)
 * 100% original blind-first accessible login controller.
 * Features:
 *   1. Option 1: One-click Google Sign-In
 *   2. Option 2: Real Firebase Email (Gmail) + Password Login & Registration
 *   3. Real Forgot Password via Firebase sendPasswordResetEmail
 *   4. Remember Me & Zero-Click Auto-Resume: returning players reopen the link and continue walking immediately
 *   5. Quick Guest button removed per user instruction
 */
(function () {
  "use strict";

  var REMEMBER_KEY = "th_auto_remember_v16";
  var EXPLICIT_LOGOUT_KEY = "th_explicit_logout_v16";
  var SAVED_EMAIL_KEY = "th_remembered_email_v16";

  function el(id) { return document.getElementById(id); }

  function setStatus(msg, prio) {
    var st = el("start-alias-status");
    if (st) st.textContent = msg;
    if (typeof window.announce === "function") window.announce(msg, prio || "polite");
  }

  function isRememberChecked() {
    var cb = el("start-remember-me");
    return cb ? !!cb.checked : true;
  }

  function saveRememberPref(email) {
    try {
      var rem = isRememberChecked();
      localStorage.setItem(REMEMBER_KEY, rem ? "1" : "0");
      localStorage.removeItem(EXPLICIT_LOGOUT_KEY);
      if (rem && email) localStorage.setItem(SAVED_EMAIL_KEY, String(email).trim());
      else if (!rem) localStorage.removeItem(SAVED_EMAIL_KEY);
    } catch (_) {}
  }

  function enterGameWithName(displayName) {
    var nameEl = el("start-player-alias");
    var bridgeBtn = el("btn-start-save-alias");
    if (nameEl && displayName) nameEl.value = displayName;
    if (bridgeBtn && typeof bridgeBtn.click === "function") {
      setTimeout(function () { bridgeBtn.click(); }, 120);
    }
  }

  function formatAuthError(res) {
    var code = (res && res.code) || "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return "คุณปิดหน้าต่างเลือกบัญชี Google ก่อนเข้าสู่ระบบ กดลองอีกครั้งได้ครับ";
    }
    if (code === "auth/unauthorized-domain") {
      return "โดเมนนี้ยังไม่ได้เพิ่มใน Authorized domains ของ Firebase Console (auth/unauthorized-domain)";
    }
    if (code === "auth/operation-not-allowed") {
      return "กรุณาเปิดใช้งาน Email/Password หรือ Google ใน Firebase Console หมวด Authentication > Sign-in method ก่อนครับ (" + code + ")";
    }
    if (code === "auth/invalid-email") {
      return "รูปแบบอีเมลไม่ถูกต้องครับ กรุณาตรวจสอบเช่น example@gmail.com";
    }
    if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
      return "อีเมลหรือรหัสผ่านไม่ถูกต้องครับ หากลืมรหัสผ่านสามารถกดปุ่ม ลืมรหัสผ่าน ด้านล่างเพื่อตั้งรหัสใหม่ทางอีเมลได้ครับ";
    }
    if (code === "auth/email-already-in-use") {
      return "อีเมลนี้สมัครสมาชิกไว้แล้วครับ กรุณากดปุ่มเข้าสู่ระบบด้วยอีเมล หรือกดลืมรหัสผ่านหากจำรหัสไม่ได้ครับ";
    }
    if (code === "auth/weak-password") {
      return "รหัสผ่านสั้นเกินไปครับ กรุณาตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษรครับ";
    }
    if (code === "auth/too-many-requests") {
      return "ลองเข้าสู่ระบบหลายครั้งเกินไปชั่วคราว กรุณารอสักครู่แล้วลองใหม่ หรือกดลืมรหัสผ่านครับ";
    }
    if (code === "auth/network-request-failed") {
      return "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จในขณะนี้ กรุณาลองกดอีกครั้งครับ";
    }
    var detail = (res && res.detail) ? (" [" + res.detail + "]") : "";
    return "ดำเนินการไม่สำเร็จ" + (code ? " (" + code + ")" : "") + detail;
  }

  function handleGoogleLoginClick() {
    var btn = el("btn-start-google-login");
    var acct = window.ThaiHistoryOnlineAccount;
    if (!acct || typeof acct.loginWithGoogle !== "function") {
      setStatus("ระบบบัญชี Google กำลังเตรียมพร้อม กรุณารอสักครู่แล้วกดอีกครั้งครับ", "assertive");
      return;
    }
    saveRememberPref("");
    if (btn) btn.disabled = true;
    setStatus("กำลังเปิดหน้าต่างเลือกบัญชี Google / Gmail...", "polite");
    acct.loginWithGoogle().then(function (res) {
      if (btn) btn.disabled = false;
      if (res && res.ok) {
        var msg = res.mode === "register"
          ? "สร้างบัญชีด้วย Google (" + res.name + ") สำเร็จแล้ว กำลังเข้าสู่โลกประวัติศาสตร์ครับ"
          : "เข้าสู่ระบบด้วย Google (" + res.name + ") สำเร็จแล้ว กำลังพาเข้าสู่แผนที่เดินเล่นครับ";
        setStatus(msg, "polite");
        enterGameWithName(res.name);
      } else if (res && res.reason === "sdk_warming") {
        setStatus("ระบบ Google เตรียมพร้อมเรียบร้อยแล้วครับ กรุณากดปุ่มเข้าสู่ระบบด้วย Google อีกครั้งได้เลย", "assertive");
      } else if (res && res.reason === "redirecting") {
        setStatus("กำลังพาไปยังหน้าเข้าสู่ระบบ Google...", "polite");
      } else if (res && res.reason === "busy") {
        setStatus("กำลังดำเนินการเข้าสู่ระบบอยู่ กรุณารอสักครู่ครับ", "polite");
      } else {
        setStatus(formatAuthError(res), "assertive");
      }
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      setStatus("เกิดข้อผิดพลาดขณะเข้าสู่ระบบด้วย Google [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function handleEmailAuth(mode) {
    var emailEl = el("start-player-email");
    var passEl = el("start-player-password");
    var nameEl = el("start-player-alias");
    var btnLogin = el("btn-start-email-login");
    var btnReg = el("btn-start-email-register");

    var email = emailEl ? String(emailEl.value || "").trim() : "";
    var password = passEl ? String(passEl.value || "") : "";
    var displayName = nameEl ? String(nameEl.value || "").trim() : "";

    if (!email || email.indexOf("@") === -1) {
      setStatus("กรุณากรอกอีเมล (เช่น Gmail) ให้ถูกต้องก่อนครับ", "assertive");
      if (emailEl) emailEl.focus();
      return;
    }
    if (password.length < 6) {
      setStatus("กรุณากรอกรหัสผ่านอย่างน้อย 6 ตัวอักษรครับ", "assertive");
      if (passEl) passEl.focus();
      return;
    }
    if (mode === "register" && !displayName) {
      displayName = email.split("@")[0].slice(0, 24);
    }

    var acct = window.ThaiHistoryOnlineAccount;
    var fn = mode === "register"
      ? (acct && acct.registerWithEmail)
      : (acct && acct.loginWithEmail);
    if (typeof fn !== "function") {
      setStatus("ระบบบัญชีอีเมลกำลังเตรียมพร้อม กรุณารอสักครู่แล้วกดอีกครั้งครับ", "assertive");
      return;
    }

    saveRememberPref(email);
    if (btnLogin) btnLogin.disabled = true;
    if (btnReg) btnReg.disabled = true;
    setStatus(mode === "register" ? "กำลังสมัครบัญชีด้วยอีเมล..." : "กำลังตรวจสอบอีเมลและรหัสผ่าน...", "polite");

    var p = mode === "register"
      ? fn(email, password, displayName, isRememberChecked())
      : fn(email, password, isRememberChecked());

    p.then(function (res) {
      if (btnLogin) btnLogin.disabled = false;
      if (btnReg) btnReg.disabled = false;
      if (res && res.ok) {
        if (passEl) passEl.value = "";
        var msg = mode === "register"
          ? "สมัครสมาชิกด้วยอีเมลสำเร็จแล้ว ยินดีต้อนรับ " + res.name + " กำลังเข้าสู่หน้าสร้างตัวละครครับ"
          : "เข้าสู่ระบบด้วยอีเมลสำเร็จแล้ว ยินดีต้อนรับกลับครับ " + res.name;
        setStatus(msg, "assertive");
        enterGameWithName(res.name);
      } else {
        setStatus(formatAuthError(res), "assertive");
      }
    }).catch(function (err) {
      if (btnLogin) btnLogin.disabled = false;
      if (btnReg) btnReg.disabled = false;
      setStatus("เกิดข้อผิดพลาดขณะเชื่อมต่อบัญชีอีเมล [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function handleForgotPasswordToggle() {
    var panel = el("forgot-password-panel");
    var emailEl = el("start-player-email");
    var resetEl = el("reset-email-input");
    if (!panel) return;
    var isHidden = panel.hasAttribute("hidden") || panel.classList.contains("hidden");
    if (isHidden) {
      panel.removeAttribute("hidden");
      panel.classList.remove("hidden");
      if (resetEl && emailEl && emailEl.value && !resetEl.value) {
        resetEl.value = emailEl.value.trim();
      }
      if (resetEl) resetEl.focus();
      setStatus("เปิดช่องตั้งรหัสผ่านใหม่แล้ว กรอกอีเมลที่ใช้สมัครแล้วกดส่งลิงก์ตั้งรหัสใหม่ได้เลยครับ", "polite");
    } else {
      panel.setAttribute("hidden", "");
      panel.classList.add("hidden");
    }
  }

  function handleSendResetEmail() {
    var resetEl = el("reset-email-input");
    var btn = el("btn-send-reset-email");
    var email = resetEl ? String(resetEl.value || "").trim() : "";
    if (!email || email.indexOf("@") === -1) {
      setStatus("กรุณากรอกอีเมลที่ใช้สมัครสมาชิกให้ถูกต้องก่อนกดส่งลิงก์ครับ", "assertive");
      if (resetEl) resetEl.focus();
      return;
    }
    var acct = window.ThaiHistoryOnlineAccount;
    if (!acct || typeof acct.sendPasswordReset !== "function") {
      setStatus("ระบบรีเซ็ตรหัสผ่านกำลังเตรียมพร้อม กรุณารอสักครู่แล้วกดอีกครั้งครับ", "assertive");
      return;
    }
    if (btn) btn.disabled = true;
    setStatus("กำลังส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมล " + email + "...", "polite");
    acct.sendPasswordReset(email).then(function (res) {
      if (btn) btn.disabled = false;
      if (res && res.ok) {
        setStatus("ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล " + email + " เรียบร้อยแล้วครับ กรุณาเปิดกล่องจดหมาย Gmail (หรือกล่องจดหมายขยะ) เพื่อตั้งรหัสผ่านใหม่ได้เลย", "assertive");
      } else {
        setStatus(formatAuthError(res), "assertive");
      }
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      setStatus("ส่งอีเมลตั้งรหัสผ่านใหม่ไม่สำเร็จ [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function bindStartAuth() {
    var btnG = el("btn-start-google-login");
    var btnLogin = el("btn-start-email-login");
    var btnReg = el("btn-start-email-register");
    var btnForgot = el("btn-open-forgot-password");
    var btnSendReset = el("btn-send-reset-email");
    var passEl = el("start-player-password");
    var emailEl = el("start-player-email");
    var remCb = el("start-remember-me");
    var logoutBtn = el("btn-logout-to-welcome");

    try {
      var savedEmail = localStorage.getItem(SAVED_EMAIL_KEY);
      if (savedEmail && emailEl && !emailEl.value) emailEl.value = savedEmail;
      if (remCb) remCb.checked = localStorage.getItem(REMEMBER_KEY) !== "0";
    } catch (_) {}

    if (btnG) btnG.addEventListener("click", handleGoogleLoginClick);
    if (btnLogin) btnLogin.addEventListener("click", function () { handleEmailAuth("login"); });
    if (btnReg) btnReg.addEventListener("click", function () { handleEmailAuth("register"); });
    if (btnForgot) btnForgot.addEventListener("click", handleForgotPasswordToggle);
    if (btnSendReset) btnSendReset.addEventListener("click", handleSendResetEmail);

    if (passEl) {
      passEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleEmailAuth("login");
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        try {
          localStorage.setItem(EXPLICIT_LOGOUT_KEY, "1");
          if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.clearAutoResumeOnLogout === "function") {
            window.ThaiHistoryOnlineAccount.clearAutoResumeOnLogout();
          }
        } catch (_) {}
      });
    }

    window.addEventListener("th-google-login-complete", function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.ok && d.name) {
        setStatus("เข้าสู่ระบบ (" + d.name + ") สำเร็จแล้ว กำลังเข้าสู่แผนที่เดินเล่นครับ", "polite");
        enterGameWithName(d.name);
      }
    });

    window.addEventListener("th-auto-resume-complete", function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.ok && d.name) {
        setStatus("จำบัญชีของคุณไว้แล้ว ยินดีต้อนรับกลับครับ " + d.name + " กำลังพาเข้าเล่นต่อจากจุดล่าสุดทันที...", "polite");
        enterGameWithName(d.name);
      }
    });

    // Zero-Click Auto-Resume for returning players
    setTimeout(function () {
      try {
        if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.tryAutoResumeSession === "function") {
          window.ThaiHistoryOnlineAccount.tryAutoResumeSession();
        }
      } catch (_) {}
    }, 220);
  }

  window.TH_START_AUTH = {
    handleGoogleLoginClick: handleGoogleLoginClick,
    handleEmailAuth: handleEmailAuth,
    handleSendResetEmail: handleSendResetEmail
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindStartAuth);
    } else {
      bindStartAuth();
    }
  }
})();
