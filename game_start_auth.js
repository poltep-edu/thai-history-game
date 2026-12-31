/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Unified Google + Email/Password + Forgot Password + Auto-Resume Auth)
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

  var activeEmailMode = "";
  var googleBusy = false;
  var emailBusy = false;
  var resetBusy = false;
  var resetOtpBusy = false;
  var resetOtpCooldownUntil = 0;
  var resetOtpTimer = null;
  var otpBusy = false;
  var otpState = {
    email: "",
    requested: false,
    verified: false,
    deliveryStatus: "",
    expiresAt: 0,
    cooldownUntil: 0
  };
  var connCheckBusy = false;

  function setStatus(msg, prio) {
    var st = el("start-alias-status");
    if (st) st.textContent = msg;
    if (typeof window.announce === "function") window.announce(msg, prio || "assertive");
  }

  function setBusyBtn(btn, busy) {
    if (!btn) return;
    if (busy) {
      btn.setAttribute("aria-disabled", "true");
      btn.setAttribute("aria-busy", "true");
    } else {
      btn.removeAttribute("aria-disabled");
      btn.removeAttribute("aria-busy");
    }
  }

  function setEmailFieldsetMode(mode, moveFocus) {
    var fs = el("email-auth-fieldset");
    var btnTogLogin = el("btn-toggle-email-login");
    var btnTogReg = el("btn-toggle-email-register");
    var legend = el("email-auth-legend");
    var aliasWrap = el("start-alias-field-wrap");
    var otpWrap = el("email-otp-wrap");
    var btnLogin = el("btn-start-email-login");
    var btnReg = el("btn-start-email-register");
    var emailEl = el("start-player-email");
    if (!fs) return;

    if (!mode || activeEmailMode === mode) {
      activeEmailMode = "";
      fs.classList.add("hidden");
      fs.setAttribute("hidden", "");
      fs.setAttribute("aria-hidden", "true");
      if (btnTogLogin) btnTogLogin.setAttribute("aria-expanded", "false");
      if (btnTogReg) btnTogReg.setAttribute("aria-expanded", "false");
      return;
    }

    activeEmailMode = mode;
    fs.classList.remove("hidden");
    fs.removeAttribute("hidden");
    fs.removeAttribute("aria-hidden");
    if (btnTogLogin) btnTogLogin.setAttribute("aria-expanded", mode === "login" ? "true" : "false");
    if (btnTogReg) btnTogReg.setAttribute("aria-expanded", mode === "register" ? "true" : "false");
    if (legend) {
      legend.textContent = mode === "register"
        ? "สมัครสมาชิกใหม่ด้วยอีเมลและรหัสผ่าน (รองรับยืนยันรหัส OTP 6 หลัก)"
        : "เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน";
    }
    if (aliasWrap) {
      if (mode === "register") {
        aliasWrap.classList.remove("hidden");
        aliasWrap.removeAttribute("hidden");
        aliasWrap.style.display = "flex";
      } else {
        aliasWrap.classList.add("hidden");
        aliasWrap.setAttribute("hidden", "");
        aliasWrap.style.display = "none";
      }
    }
    if (otpWrap) {
      if (mode === "register") {
        otpWrap.classList.remove("hidden");
        otpWrap.removeAttribute("hidden");
      } else {
        otpWrap.classList.add("hidden");
        otpWrap.setAttribute("hidden", "");
      }
    }
    if (btnLogin) {
      btnLogin.className = mode === "login" ? "btn btn-primary" : "btn";
    }
    if (btnReg) {
      btnReg.className = mode === "register" ? "btn btn-primary" : "btn";
    }
    if (moveFocus && emailEl && typeof emailEl.focus === "function") {
      setTimeout(function () {
        try { emailEl.focus(); } catch (_) {}
      }, 40);
    }
    setStatus(
      mode === "register"
        ? "เปิดฟอร์มสมัครสมาชิกใหม่ด้วยอีเมลแล้ว กรอกอีเมล รหัสผ่าน ชื่อตัวละคร และกดส่งรหัส OTP 6 หลักเพื่อยืนยันได้เลยครับ"
        : "เปิดฟอร์มเข้าสู่ระบบด้วยอีเมลแล้ว กรอกอีเมลและรหัสผ่านของคุณได้เลยครับ",
      "polite"
    );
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
    var cleanCandidate = String(displayName || "").trim();
    if (window.TH_TOWN_FLOW && typeof window.TH_TOWN_FLOW.onAuthenticated === "function") {
      setTimeout(function () {
        window.TH_TOWN_FLOW.onAuthenticated(cleanCandidate);
      }, 60);
      return;
    }
    var nameEl = el("start-player-alias");
    var bridgeBtn = el("btn-start-save-alias");
    if (nameEl && cleanCandidate) nameEl.value = cleanCandidate;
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
    if (googleBusy) {
      setStatus("กำลังเชื่อมต่อบัญชี Google อยู่ กรุณารอสักครู่ครับ", "polite");
      return;
    }
    var btn = el("btn-start-google-login");
    var acct = window.ThaiHistoryOnlineAccount;
    if (!acct || typeof acct.loginWithGoogle !== "function") {
      setStatus("ระบบบัญชี Google กำลังเตรียมพร้อม กรุณารอสักครู่แล้วกดอีกครั้งครับ", "assertive");
      return;
    }
    saveRememberPref("");
    googleBusy = true;
    setBusyBtn(btn, true);
    setStatus("กำลังเปิดหน้าต่างเลือกบัญชี Google / Gmail...", "polite");
    acct.loginWithGoogle().then(function (res) {
      googleBusy = false;
      setBusyBtn(btn, false);
      if (res && res.ok) {
        var msg = res.mode === "register"
          ? "สร้างบัญชีด้วย Google (" + res.name + ") สำเร็จแล้ว กำลังพาเข้าสู่โลกประวัติศาสตร์ออนไลน์ครับ"
          : "เข้าสู่ระบบด้วย Google (" + res.name + ") สำเร็จแล้ว กำลังพาเข้าสู่เมืองออนไลน์ครับ";
        setStatus(msg, "assertive");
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
      googleBusy = false;
      setBusyBtn(btn, false);
      setStatus("เกิดข้อผิดพลาดขณะเข้าสู่ระบบด้วย Google [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function setOtpStatus(msg, prio) {
    var st = el("auth-otp-status");
    if (st) st.textContent = msg;
    setStatus(msg, prio || "assertive");
  }

  function handleRequestEmailOtp() {
    if (otpBusy) {
      setOtpStatus("กำลังส่งรหัสยืนยัน 6 หลักอยู่ กรุณารอสักครู่ครับ", "polite");
      return Promise.resolve({ ok: false, reason: "busy" });
    }
    var nowMs = Date.now();
    if (otpState.cooldownUntil && nowMs < otpState.cooldownUntil) {
      var waitSec = Math.max(1, Math.ceil((otpState.cooldownUntil - nowMs) / 1000));
      setOtpStatus("กรุณารออีก " + waitSec + " วินาทีก่อนขอรหัส OTP ใหม่ครับ (รหัสเดิมยังใช้งานได้ 10 นาที)", "assertive");
      return Promise.resolve({ ok: false, reason: "cooldown", waitSec: waitSec });
    }
    var emailEl = el("start-player-email");
    var btnReq = el("btn-auth-request-otp");
    var otpInput = el("input-auth-otp");
    var email = emailEl ? String(emailEl.value || "").trim().toLowerCase() : "";
    if (!email || email.indexOf("@") === -1) {
      setOtpStatus("กรุณากรอกอีเมลให้ถูกต้อง (เช่น example@gmail.com) ก่อนกดส่งรหัส OTP 6 หลักครับ", "assertive");
      if (emailEl) emailEl.focus();
      return Promise.resolve({ ok: false, reason: "invalid_email" });
    }
    var vps = window.ThaiHistoryVpsClient;
    if (!vps || typeof vps.requestEmailOtp !== "function") {
      otpState = { email: email, requested: true, verified: false, deliveryStatus: "vps_offline", expiresAt: 0, cooldownUntil: 0 };
      setOtpStatus("เซิร์ฟเวอร์ส่งอีเมล OTP ออฟไลน์ชั่วคราว คุณสามารถกดปุ่มสมัครสมาชิกใหม่ด้วยอีเมลต่อได้เลยครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "vps_offline" });
    }
    otpBusy = true;
    setBusyBtn(btnReq, true);
    setOtpStatus("กำลังส่งรหัสยืนยัน OTP 6 หลักไปยังอีเมล " + email + " กรุณารอสักครู่ครับ...", "polite");
    return vps.requestEmailOtp(email).then(function (res) {
      otpBusy = false;
      setBusyBtn(btnReq, false);
      if (res && res.ok && res.data) {
        var delivery = String(res.data.deliveryStatus || "sent");
        var expSec = Number(res.data.expiresInSec || 600);
        var expMin = Math.max(1, Math.round(expSec / 60));
        otpState = {
          email: email,
          requested: true,
          verified: false,
          deliveryStatus: delivery,
          expiresAt: Date.now() + expSec * 1000,
          cooldownUntil: Date.now() + 60000
        };
        if (delivery === "sent") {
          setOtpStatus(
            "ส่งรหัส OTP 6 หลักไปที่อีเมล " + email + " เรียบร้อยแล้วครับ รหัสมีอายุ " + expMin +
            " นาที (หากไม่ได้รับให้ตรวจโฟลเดอร์จดหมายขยะ หรือรอครบ 60 วินาทีเพื่อขอรหัสใหม่) กรุณากรอกตัวเลข 6 หลักแล้วกดปุ่มยืนยันรหัส OTP ครับ",
            "assertive"
          );
          if (otpInput && typeof otpInput.focus === "function") otpInput.focus();
        } else {
          setOtpStatus(
            "สร้างคำขอ OTP แล้ว แต่ขณะนี้เซิร์ฟเวอร์ยังไม่ได้ตั้งค่าระบบส่งอีเมล Gmail OTP ขาออก คุณสามารถกดปุ่มสมัครสมาชิกใหม่ด้วยอีเมลต่อได้ทันที หรือเลือกเข้าสู่ระบบด้วย Google ครับ",
            "assertive"
          );
        }
        return res;
      }
      var errMsg = (res && res.data && res.data.message) || "ไม่สามารถส่งรหัส OTP ได้ในขณะนี้ กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ";
      setOtpStatus(errMsg, "assertive");
      return res || { ok: false };
    }).catch(function () {
      otpBusy = false;
      setBusyBtn(btnReq, false);
      setOtpStatus("เชื่อมต่อระบบส่ง OTP ไม่สำเร็จในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ต หรือกดสมัครสมาชิกต่อได้เลยครับ", "assertive");
      return { ok: false, reason: "network_error" };
    });
  }

  function handleVerifyEmailOtp() {
    if (otpBusy) {
      setOtpStatus("กำลังตรวจสอบรหัสยืนยัน 6 หลักอยู่ กรุณารอสักครู่ครับ", "polite");
      return Promise.resolve({ ok: false, reason: "busy" });
    }
    var emailEl = el("start-player-email");
    var otpInput = el("input-auth-otp");
    var btnVer = el("btn-auth-verify-otp");
    var email = emailEl ? String(emailEl.value || "").trim().toLowerCase() : "";
    var rawCode = otpInput ? String(otpInput.value || "").trim() : "";
    var code = rawCode.replace(/\D+/g, "").slice(0, 6);
    if (!email || email.indexOf("@") === -1) {
      setOtpStatus("กรุณากรอกอีเมลให้ถูกต้องก่อนยืนยันรหัส OTP ครับ", "assertive");
      if (emailEl) emailEl.focus();
      return Promise.resolve({ ok: false, reason: "invalid_email" });
    }
    if (code.length !== 6) {
      setOtpStatus("รหัส OTP ต้องเป็นตัวเลขครบ 6 หลักครับ ตอนนี้คุณกรอกมา " + code.length + " หลัก กรุณาตรวจสอบและพิมพ์ใหม่ครับ", "assertive");
      if (otpInput) otpInput.focus();
      return Promise.resolve({ ok: false, reason: "invalid_otp" });
    }
    if (otpState.expiresAt && Date.now() > otpState.expiresAt && otpState.email === email) {
      setOtpStatus("รหัส OTP 6 หลักหมดอายุเกิน 10 นาทีแล้วครับ กรุณากดปุ่มส่งรหัส OTP 6 หลักไปยังอีเมลเพื่อขอรหัสใหม่ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "expired_otp" });
    }
    var vps = window.ThaiHistoryVpsClient;
    if (!vps || typeof vps.verifyEmailOtp !== "function") {
      setOtpStatus("ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ยืนยัน OTP กรุณาลองใหม่อีกครั้งครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "vps_offline" });
    }
    otpBusy = true;
    setBusyBtn(btnVer, true);
    setOtpStatus("กำลังตรวจสอบรหัสยืนยัน OTP 6 หลักกับเซิร์ฟเวอร์...", "polite");
    return vps.verifyEmailOtp(email, code).then(function (res) {
      otpBusy = false;
      setBusyBtn(btnVer, false);
      if (res && res.ok && res.data && res.data.verified) {
        otpState = {
          email: email,
          requested: true,
          verified: true,
          deliveryStatus: "verified",
          expiresAt: otpState.expiresAt,
          cooldownUntil: otpState.cooldownUntil
        };
        setOtpStatus("ยืนยันรหัส OTP 6 หลักสำหรับอีเมล " + email + " สำเร็จแล้วครับ! กดปุ่มสมัครสมาชิกใหม่ด้วยอีเมลด้านล่างเพื่อเข้าเกมได้เลย", "assertive");
        return res;
      }
      var remainText = "";
      if (otpState.expiresAt && Date.now() < otpState.expiresAt) {
        var minsLeft = Math.max(1, Math.ceil((otpState.expiresAt - Date.now()) / 60000));
        remainText = " (รหัสล่าสุดยังเหลืออายุประมาณ " + minsLeft + " นาที)";
      }
      var errMsg = ((res && res.data && res.data.message) || "รหัส OTP 6 หลักไม่ถูกต้องหรือหมดอายุแล้ว กรุณาตรวจตัวเลขในอีเมลหรือกดขอรหัสใหม่ครับ") + remainText;
      setOtpStatus(errMsg, "assertive");
      if (otpInput) otpInput.focus();
      return res || { ok: false };
    }).catch(function () {
      otpBusy = false;
      setBusyBtn(btnVer, false);
      setOtpStatus("ตรวจสอบรหัส OTP ไม่สำเร็จเนื่องจากปัญหาเครือข่าย กรุณาลองกดยืนยันใหม่อีกครั้งครับ", "assertive");
      return { ok: false, reason: "network_error" };
    });
  }

  function handleCheckServerConnection() {
    var stEl = el("start-connection-status");
    var btn = el("btn-start-check-connection");
    if (connCheckBusy) {
      var busyMsg = "กำลังตรวจสอบการเชื่อมต่อเซิร์ฟเวอร์อยู่ กรุณารอสักครู่ครับ";
      if (stEl) stEl.textContent = busyMsg;
      setStatus(busyMsg, "polite");
      return Promise.resolve({ ok: false, reason: "busy" });
    }
    connCheckBusy = true;
    setBusyBtn(btn, true);
    var checkingMsg = "กำลังตรวจสถานะการเชื่อมต่อเซิร์ฟเวอร์เกมออนไลน์...";
    if (stEl) stEl.textContent = checkingMsg;
    if (typeof window.announce === "function") window.announce(checkingMsg, "polite");

    var vps = window.ThaiHistoryVpsClient;
    var req = (vps && typeof vps.fetchHealth === "function")
      ? vps.fetchHealth()
      : fetch("https://119-59-110-39.sslip.io/health", { method: "GET", headers: { Accept: "application/json" } })
          .then(function (r) {
            return r.json().catch(function () { return null; }).then(function (d) {
              return { ok: Boolean(r.ok && d && d.status === "ok"), data: d };
            });
          })
          .catch(function () { return { ok: false, data: null }; });

    return Promise.resolve(req).then(function (res) {
      connCheckBusy = false;
      setBusyBtn(btn, false);
      var msg;
      if (res && res.ok && res.data) {
        var online = Number(res.data.onlinePlayers || 0);
        var ver = String(res.data.version || "34.0.0");
        msg = "เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ 100% (รุ่น v" + ver + ") ขณะนี้มีผู้เล่นออนไลน์ " + online + " คน พร้อมเข้าสู่ระบบและเล่นได้ทันทีครับ";
        if (stEl) stEl.textContent = msg;
        if (typeof window.announce === "function") window.announce(msg, "assertive");
        return { ok: true, data: res.data, message: msg };
      }
      msg = "ขณะนี้ไม่สามารถติดต่อเซิร์ฟเวอร์หลักได้ชั่วคราว แต่คุณยังเข้าสู่ระบบด้วยบัญชี Google หรืออีเมลเพื่อเล่นผ่านระบบสำรองได้ตามปกติครับ";
      if (stEl) stEl.textContent = msg;
      if (typeof window.announce === "function") window.announce(msg, "assertive");
      return { ok: false, message: msg };
    }).catch(function () {
      connCheckBusy = false;
      setBusyBtn(btn, false);
      var errMsg = "ตรวจสอบการเชื่อมต่อไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้งครับ";
      if (stEl) stEl.textContent = errMsg;
      if (typeof window.announce === "function") window.announce(errMsg, "assertive");
      return { ok: false, message: errMsg };
    });
  }

  function handleOpenShortcutsFromStart() {
    var btnHelp = el("btn-help");
    if (btnHelp && typeof btnHelp.click === "function") {
      btnHelp.click();
      if (typeof window.announce === "function") {
        window.announce("เปิดคู่มือปุ่มลัดและวิธีเล่นแล้ว ใช้ปุ่มลูกศร 4 ทิศในการเดิน กด F2 เปิดเมนูเสียง กด T ฟังเวลาและสภาพอากาศครับ", "assertive");
      }
      return true;
    }
    var helpScreen = el("screen-help");
    if (helpScreen) {
      helpScreen.classList.remove("hidden");
      helpScreen.removeAttribute("hidden");
      var h = el("help-heading");
      if (h && typeof h.focus === "function") h.focus();
      if (typeof window.announce === "function") {
        window.announce("เปิดคู่มือปุ่มลัดและวิธีเล่นแล้วครับ", "assertive");
      }
      return true;
    }
    return false;
  }

  function handleEmailAuth(mode) {
    if (emailBusy) {
      setStatus("กำลังตรวจสอบข้อมูลบัญชีอีเมลอยู่ กรุณารอสักครู่ครับ", "polite");
      return;
    }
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

    // If registering with Email+Password and SMTP OTP was sent to this email, enforce verification before account creation
    if (
      mode === "register" &&
      otpState.requested &&
      otpState.email === email.toLowerCase() &&
      otpState.deliveryStatus === "sent" &&
      !otpState.verified
    ) {
      var otpInp = el("input-auth-otp");
      setOtpStatus("กรุณากรอกรหัส OTP 6 หลักที่ส่งไปยังอีเมล " + email + " แล้วกดยืนยันรหัส OTP ก่อนสมัครสมาชิกครับ", "assertive");
      if (otpInp && typeof otpInp.focus === "function") otpInp.focus();
      return;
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
    emailBusy = true;
    setBusyBtn(btnLogin, true);
    setBusyBtn(btnReg, true);
    setStatus(mode === "register" ? "กำลังสมัครบัญชีด้วยอีเมล..." : "กำลังตรวจสอบอีเมลและรหัสผ่าน...", "polite");

    var p = mode === "register"
      ? fn(email, password, displayName || email.split("@")[0].slice(0, 24), isRememberChecked())
      : fn(email, password, isRememberChecked());

    p.then(function (res) {
      emailBusy = false;
      setBusyBtn(btnLogin, false);
      setBusyBtn(btnReg, false);
      if (res && res.ok) {
        if (passEl) passEl.value = "";
        var finalCandidate = (mode === "register" && displayName) ? displayName : res.name;
        var msg = mode === "register"
          ? "สมัครสมาชิกด้วยอีเมลสำเร็จแล้ว ยินดีต้อนรับครับ"
          : "เข้าสู่ระบบด้วยอีเมลสำเร็จแล้ว ยินดีต้อนรับกลับครับ " + (finalCandidate || "");
        setStatus(msg, "assertive");
        enterGameWithName(finalCandidate);
      } else {
        setStatus(formatAuthError(res), "assertive");
      }
    }).catch(function (err) {
      emailBusy = false;
      setBusyBtn(btnLogin, false);
      setBusyBtn(btnReg, false);
      setStatus("เกิดข้อผิดพลาดขณะเชื่อมต่อบัญชีอีเมล [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function setResetOtpStatus(msg, prio) {
    var st = el("reset-otp-status");
    if (st) st.textContent = msg;
    setStatus(msg, prio || "assertive");
  }

  function startResetOtpCountdown(seconds) {
    if (resetOtpTimer) {
      clearInterval(resetOtpTimer);
      resetOtpTimer = null;
    }
    var cdEl = el("reset-otp-countdown");
    var btnReq = el("btn-reset-request-otp");
    resetOtpCooldownUntil = Date.now() + (Math.max(1, Number(seconds || 60)) * 1000);
    var tick = function () {
      var left = Math.ceil((resetOtpCooldownUntil - Date.now()) / 1000);
      if (left <= 0) {
        if (resetOtpTimer) {
          clearInterval(resetOtpTimer);
          resetOtpTimer = null;
        }
        resetOtpCooldownUntil = 0;
        if (cdEl) cdEl.textContent = "สามารถกดขอรหัส OTP 6 หลักใหม่ได้แล้ว";
        if (btnReq) btnReq.removeAttribute("aria-disabled");
        return;
      }
      if (cdEl) cdEl.textContent = "รออีก " + left + " วินาทีจึงจะขอรหัส OTP ใหม่ได้";
    };
    tick();
    resetOtpTimer = setInterval(tick, 1000);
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
      setStatus("เปิดช่องตั้งรหัสผ่านใหม่ด้วยรหัส OTP 6 หลักแล้ว กรอกอีเมลแล้วกดขอรับรหัส OTP ได้เลยครับ", "polite");
    } else {
      panel.setAttribute("hidden", "");
      panel.classList.add("hidden");
    }
  }

  function handleRequestPasswordResetOtp() {
    if (resetOtpBusy) {
      setResetOtpStatus("กำลังส่งรหัส OTP 6 หลักสำหรับตั้งรหัสผ่านใหม่อยู่ กรุณารอสักครู่ครับ", "polite");
      return Promise.resolve({ ok: false, reason: "busy" });
    }
    var nowMs = Date.now();
    if (resetOtpCooldownUntil && nowMs < resetOtpCooldownUntil) {
      var waitSec = Math.max(1, Math.ceil((resetOtpCooldownUntil - nowMs) / 1000));
      setResetOtpStatus("กรุณารออีก " + waitSec + " วินาทีจึงจะขอรหัส OTP ใหม่ได้ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "cooldown", waitSec: waitSec });
    }
    var resetEl = el("reset-email-input");
    var otpCodeEl = el("reset-otp-code");
    var btnReq = el("btn-reset-request-otp");
    var email = resetEl ? String(resetEl.value || "").trim().toLowerCase() : "";
    if (!email || email.indexOf("@") === -1) {
      setResetOtpStatus("กรุณากรอกอีเมลที่ใช้สมัครสมาชิกให้ถูกต้องก่อนขอรหัส OTP ครับ", "assertive");
      if (resetEl) resetEl.focus();
      return Promise.resolve({ ok: false, reason: "invalid_email" });
    }
    var vps = window.ThaiHistoryVpsClient;
    if (!vps || typeof vps.requestPasswordResetOtp !== "function") {
      setResetOtpStatus("เซิร์ฟเวอร์ OTP ออฟไลน์ชั่วคราว กรุณากดปุ่มส่งลิงก์รีเซ็ตทางอีเมลแทนครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "vps_offline" });
    }
    resetOtpBusy = true;
    setBusyBtn(btnReq, true);
    setResetOtpStatus("กำลังส่งรหัส OTP 6 หลักสำหรับตั้งรหัสผ่านใหม่ไปยังอีเมล " + email + "...", "polite");
    return vps.requestPasswordResetOtp(email).then(function (res) {
      resetOtpBusy = false;
      setBusyBtn(btnReq, false);
      if (res && res.ok && res.data) {
        startResetOtpCountdown(60);
        if (res.data.deliveryStatus === "sent" || res.data.deliveryStatus === "dev_bypass") {
          setResetOtpStatus(
            "ส่งรหัส OTP 6 หลักไปที่อีเมล " + email + " เรียบร้อยแล้วครับ (อายุ 10 นาที) กรุณากรอกรหัส OTP พร้อมรหัสผ่านใหม่ด้านล่างได้เลย",
            "assertive"
          );
          if (otpCodeEl && typeof otpCodeEl.focus === "function") otpCodeEl.focus();
        } else {
          setResetOtpStatus(
            "เซิร์ฟเวอร์ยังไม่ได้ตั้งค่าส่งอีเมล OTP ขาออก กรุณากดปุ่มส่งลิงก์รีเซ็ตทางอีเมลแทนครับ",
            "assertive"
          );
        }
        return res;
      }
      var errMsg = (res && res.data && res.data.message) || (res && res.message) || "ไม่สามารถส่งรหัส OTP ได้ในขณะนี้ สามารถกดส่งลิงก์รีเซ็ตทางอีเมลแทนได้ครับ";
      setResetOtpStatus(errMsg, "assertive");
      return res || { ok: false };
    }).catch(function () {
      resetOtpBusy = false;
      setBusyBtn(btnReq, false);
      setResetOtpStatus("เชื่อมต่อระบบส่ง OTP ไม่สำเร็จ กรุณากดส่งลิงก์รีเซ็ตทางอีเมลแทนครับ", "assertive");
      return { ok: false, reason: "network_error" };
    });
  }

  function handleConfirmPasswordResetOtp() {
    if (resetOtpBusy) {
      setResetOtpStatus("กำลังยืนยันการเปลี่ยนรหัสผ่านอยู่ กรุณารอสักครู่ครับ", "polite");
      return Promise.resolve({ ok: false, reason: "busy" });
    }
    var resetEl = el("reset-email-input");
    var otpCodeEl = el("reset-otp-code");
    var newPwdEl = el("reset-new-password");
    var confirmPwdEl = el("reset-confirm-password");
    var btnConfirm = el("btn-reset-confirm-otp");

    var email = resetEl ? String(resetEl.value || "").trim().toLowerCase() : "";
    var code = otpCodeEl ? String(otpCodeEl.value || "").replace(/\D+/g, "").slice(0, 6) : "";
    var newPwd = newPwdEl ? String(newPwdEl.value || "") : "";
    var confirmPwd = confirmPwdEl ? String(confirmPwdEl.value || "") : "";

    if (!email || email.indexOf("@") === -1) {
      setResetOtpStatus("กรุณากรอกอีเมลที่ใช้สมัครสมาชิกให้ถูกต้องครับ", "assertive");
      if (resetEl) resetEl.focus();
      return Promise.resolve({ ok: false, reason: "invalid_email" });
    }
    if (code.length !== 6) {
      setResetOtpStatus("กรุณากรอกรหัส OTP ตัวเลขให้ครบ 6 หลักครับ", "assertive");
      if (otpCodeEl) otpCodeEl.focus();
      return Promise.resolve({ ok: false, reason: "invalid_otp" });
    }
    if (newPwd.length < 6) {
      setResetOtpStatus("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษรครับ", "assertive");
      if (newPwdEl) newPwdEl.focus();
      return Promise.resolve({ ok: false, reason: "weak_password" });
    }
    if (newPwd !== confirmPwd) {
      setResetOtpStatus("รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกันครับ กรุณาตรวจสอบอีกครั้ง", "assertive");
      if (confirmPwdEl) confirmPwdEl.focus();
      return Promise.resolve({ ok: false, reason: "password_mismatch" });
    }
    var vps = window.ThaiHistoryVpsClient;
    if (!vps || typeof vps.confirmPasswordResetOtp !== "function") {
      setResetOtpStatus("ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์เปลี่ยนรหัสผ่าน กรุณาลองส่งลิงก์รีเซ็ตทางอีเมลแทนครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "vps_offline" });
    }

    resetOtpBusy = true;
    setBusyBtn(btnConfirm, true);
    setResetOtpStatus("กำลังตรวจสอบรหัส OTP และอัปเดตรหัสผ่านใหม่...", "polite");
    return vps.confirmPasswordResetOtp(email, code, newPwd).then(function (res) {
      resetOtpBusy = false;
      setBusyBtn(btnConfirm, false);
      if (res && res.ok) {
        if (otpCodeEl) otpCodeEl.value = "";
        if (newPwdEl) newPwdEl.value = "";
        if (confirmPwdEl) confirmPwdEl.value = "";
        var emailInp = el("start-player-email");
        var pwdInp = el("start-player-password");
        if (emailInp && !emailInp.value) emailInp.value = email;
        setResetOtpStatus("ตั้งรหัสผ่านใหม่เรียบร้อยแล้วครับ! กรุณากรอกรหัสผ่านใหม่เพื่อเข้าสู่ระบบได้เลย", "assertive");
        if (pwdInp && typeof pwdInp.focus === "function") pwdInp.focus();
        return res;
      }
      var errMsg = (res && res.data && res.data.message) || (res && res.message) || "รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาตรวจสอบหรือขอรหัสใหม่ครับ";
      setResetOtpStatus(errMsg, "assertive");
      if (otpCodeEl) otpCodeEl.focus();
      return res || { ok: false };
    }).catch(function () {
      resetOtpBusy = false;
      setBusyBtn(btnConfirm, false);
      setResetOtpStatus("เปลี่ยนรหัสผ่านไม่สำเร็จเนื่องจากปัญหาเครือข่าย กรุณาลองใหม่อีกครั้งครับ", "assertive");
      return { ok: false, reason: "network_error" };
    });
  }

  function handleSendResetEmail() {
    if (resetBusy) {
      setStatus("กำลังส่งลิงก์ตั้งรหัสผ่านใหม่อยู่ กรุณารอสักครู่ครับ", "polite");
      return;
    }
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
    resetBusy = true;
    setBusyBtn(btn, true);
    setStatus("กำลังส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมล " + email + "...", "polite");
    acct.sendPasswordReset(email).then(function (res) {
      resetBusy = false;
      setBusyBtn(btn, false);
      if (res && res.ok) {
        setStatus("ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล " + email + " เรียบร้อยแล้วครับ กรุณาเปิดกล่องจดหมาย Gmail (หรือกล่องจดหมายขยะ) เพื่อตั้งรหัสผ่านใหม่ได้เลย", "assertive");
      } else {
        setStatus(formatAuthError(res), "assertive");
      }
    }).catch(function (err) {
      resetBusy = false;
      setBusyBtn(btn, false);
      setStatus("ส่งอีเมลตั้งรหัสผ่านใหม่ไม่สำเร็จ [" + ((err && err.message) || "unknown") + "]", "assertive");
    });
  }

  function bindStartAuth() {
    var btnG = el("btn-start-google-login");
    var btnTogLogin = el("btn-toggle-email-login");
    var btnTogReg = el("btn-toggle-email-register");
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
    if (btnTogLogin) btnTogLogin.addEventListener("click", function () { setEmailFieldsetMode("login", true); });
    if (btnTogReg) btnTogReg.addEventListener("click", function () { setEmailFieldsetMode("register", true); });
    if (btnLogin) btnLogin.addEventListener("click", function () { handleEmailAuth("login"); });
    if (btnReg) btnReg.addEventListener("click", function () { handleEmailAuth("register"); });
    if (btnForgot) btnForgot.addEventListener("click", handleForgotPasswordToggle);
    if (btnSendReset) btnSendReset.addEventListener("click", handleSendResetEmail);
    var btnResetReqOtp = el("btn-reset-request-otp");
    var btnResetConfirmOtp = el("btn-reset-confirm-otp");
    var chkShowResetPwd = el("chk-show-reset-password");
    if (btnResetReqOtp) btnResetReqOtp.addEventListener("click", handleRequestPasswordResetOtp);
    if (btnResetConfirmOtp) btnResetConfirmOtp.addEventListener("click", handleConfirmPasswordResetOtp);
    if (chkShowResetPwd) {
      chkShowResetPwd.addEventListener("change", function () {
        var t = chkShowResetPwd.checked ? "text" : "password";
        var n1 = el("reset-new-password");
        var n2 = el("reset-confirm-password");
        if (n1) n1.type = t;
        if (n2) n2.type = t;
      });
    }
    var btnReqOtp = el("btn-auth-request-otp");
    var btnVerOtp = el("btn-auth-verify-otp");
    var btnCheckConn = el("btn-start-check-connection");
    var btnStartShortcuts = el("btn-start-open-shortcuts");
    if (btnReqOtp) btnReqOtp.addEventListener("click", handleRequestEmailOtp);
    if (btnVerOtp) btnVerOtp.addEventListener("click", handleVerifyEmailOtp);
    if (btnCheckConn) btnCheckConn.addEventListener("click", handleCheckServerConnection);
    if (btnStartShortcuts) btnStartShortcuts.addEventListener("click", handleOpenShortcutsFromStart);

    if (passEl) {
      passEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleEmailAuth(activeEmailMode === "register" ? "register" : "login");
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
      if (d.ok) {
        setStatus("เข้าสู่ระบบ (" + (d.name || "") + ") สำเร็จแล้ว กำลังเข้าสู่เมืองออนไลน์ครับ", "assertive");
        enterGameWithName(d.name || "");
      }
    });

    window.addEventListener("th-auto-resume-complete", function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.ok) {
        setStatus("จำบัญชีของคุณไว้แล้ว ยินดีต้อนรับกลับครับ " + (d.name || "") + " กำลังพาเข้าเมืองออนไลน์ทันที...", "polite");
        enterGameWithName(d.name || "");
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
    handleSendResetEmail: handleSendResetEmail,
    handleRequestPasswordResetOtp: handleRequestPasswordResetOtp,
    handleConfirmPasswordResetOtp: handleConfirmPasswordResetOtp,
    handleRequestEmailOtp: handleRequestEmailOtp,
    handleVerifyEmailOtp: handleVerifyEmailOtp,
    handleCheckServerConnection: handleCheckServerConnection,
    handleOpenShortcutsFromStart: handleOpenShortcutsFromStart,
    getOtpState: function () { return Object.assign({}, otpState); },
    setEmailFieldsetMode: setEmailFieldsetMode
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindStartAuth);
    } else {
      bindStartAuth();
    }
  }
})();
