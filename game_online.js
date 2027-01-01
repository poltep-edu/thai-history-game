/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 Modular Online Platform Engine)
 * On-Demand Firebase Realtime Database Engine (32 Online Systems)
 * Roles: Player Hub | Teacher Classroom Suite | Admin LiveOps
 * Accessibility First: VoiceOver / TalkBack / NVDA Linear Output
 */
(function () {
  "use strict";

  // =========================================================================
  // SECURITY HARDENING UTILITIES (v12.0)
  // =========================================================================
  var __rateLimitMap = {};
  function checkRateLimit(actionKey, cooldownMs) {
    var now = Date.now();
    var last = __rateLimitMap[actionKey] || 0;
    if (now - last < cooldownMs) {
      return Math.ceil((cooldownMs - (now - last)) / 1000);
    }
    __rateLimitMap[actionKey] = now;
    return 0;
  }

  function hashRoomPasscode(roomCode, pass) {
    var cleanPass = String(pass || "").trim();
    if (!cleanPass) return "";
    var s = "TH_ROOM_v11_8::" + String(roomCode || "").toUpperCase() + "::" + cleanPass;
    var h1 = 0x811c9dc5;
    var h2 = 0x9e3779b1;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c + i * 17);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, "0")) + ((h2 >>> 0).toString(16).padStart(8, "0"));
  }

  function safeCsvCell(val) {
    var str = String(val === null || val === undefined ? "" : val).replace(/\r?\n/g, " ");
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function isSafeCloudJsonField(val, maxLen) {
    if (typeof val !== "string" || val.length > (maxLen || 50000)) return false;
    try {
      JSON.parse(val);
      return true;
    } catch (_) {
      return false;
    }
  }


  var FB_BASE = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var CURRENT_APP_VERSION = (typeof window !== "undefined" && window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.devVersion) ? window.THAI_HISTORY_VERSION.devVersion : "19.1.0";
  var BAD_WORDS = ["ควย", "เย็ด", "เหี้ย", "สัส", "มึง", "กู", "fuck", "shit", "bitch"];

  function getEl(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanText(str, maxLen) {
    var s = String(str || "").trim();
    BAD_WORDS.forEach(function (w) {
      var re = new RegExp(w, "gi");
      s = s.replace(re, "***");
    });
    if (maxLen && s.length > maxLen) s = s.slice(0, maxLen);
    return s;
  }

  function announceSR(msg, priority) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      window.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announceSR === "function") {
      window.announceSR(String(msg), priority || "polite");
    }
  }

  function getAdminKey() {
    var inp = null;
    if (inp && inp.value.trim()) return inp.value.trim();
    try { return sessionStorage.getItem("th_admin_server_key_v1") || ""; } catch (e) { return ""; }
  }

  function getPlayerAlias() {
    var inp = getEl("online-player-alias");
    if (inp && inp.value.trim()) {
      var v = cleanText(inp.value, 24);
      try { localStorage.setItem("th_online_alias_v1", v); } catch (e) {}
      return v;
    }
    try { return localStorage.getItem("th_online_alias_v1") || "นักเดินทางนิรนาม"; } catch (e) { return "นักเดินทางนิรนาม"; }
  }

  function getClientId() {
    try {
      var anonRaw = localStorage.getItem("th_fb_anon_session_v12_5");
      if (anonRaw) {
        var anonParsed = JSON.parse(anonRaw);
        if (anonParsed && anonParsed.localId) return anonParsed.localId;
      }
      var cid = localStorage.getItem("th_online_cid_v1");
      if (!cid) {
        cid = "p_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
        localStorage.setItem("th_online_cid_v1", cid);
      }
      return cid;
    } catch (e) {
      return "p_guest_" + Date.now().toString(36);
    }
  }

  function syncOnlinePrivacyUI() {
    var srv = getEl("online-server-status");
    if (srv) {
      srv.textContent = "ระบบออนไลน์ 100%: เชื่อมต่อเซิร์ฟเวอร์กลาง VPS อัตโนมัติ (ฐานข้อมูลหลักจุดเดียว)";
    }
  }

  // =========================================================================
  // v12.5 ANONYMOUS AUTH HELPER (Pure Vanilla REST, Zero External SDK)
  // Enables Firebase Rules `auth != null` and `auth.uid` ownership checks
  // =========================================================================
  var ANON_SESSION_KEY = "th_fb_anon_session_v12_5";
  var PUBLIC_API_KEY_STORAGE = "th_fb_public_apikey_v12_5";
  var DEFAULT_PUBLIC_WEB_API_KEY = "AIzaSyCjmKwySSlfNdxPq1gO32PbwL1Hrvu69ZA";
  var __anonAuthPromise = null;
  var __cachedPublicApiKey = DEFAULT_PUBLIC_WEB_API_KEY;

  function loadAnonSession() {
    try {
      var raw = localStorage.getItem(ANON_SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (s && s.idToken && s.localId) return s;
    } catch (_) {}
    return null;
  }

  function saveAnonSession(s) {
    try { localStorage.setItem(ANON_SESSION_KEY, JSON.stringify(s)); } catch (_) {}
  }

  function resolvePublicWebApiKey() {
    if (__cachedPublicApiKey) return Promise.resolve(__cachedPublicApiKey);
    try {
      var k = localStorage.getItem(PUBLIC_API_KEY_STORAGE) || localStorage.getItem("th_fb_web_apikey_v1") || "";
      if (k) {
        __cachedPublicApiKey = k.trim();
        return Promise.resolve(__cachedPublicApiKey);
      }
    } catch (_) {}
    return fetch(FB_BASE + "/platform_meta/publicWebApiKey.json?t=" + Date.now())
      .then(function (r) { return r.ok ? r.json() : ""; })
      .then(function (val) {
        if (typeof val === "string" && val.length > 20) {
          __cachedPublicApiKey = val.trim();
          try { localStorage.setItem(PUBLIC_API_KEY_STORAGE, __cachedPublicApiKey); } catch (_) {}
          return __cachedPublicApiKey;
        }
        return "";
      })
      .catch(function () { return ""; });
  }

  function reportHealthMetric(ok, latencyMs) {
    try {
      var h = (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.health) ? window.ThaiHistoryWorldState.health : null;
      if (!h) return;
      if (ok && typeof h.recordRequestSuccess === "function") h.recordRequestSuccess(latencyMs);
      else if (!ok && typeof h.recordRequestFailure === "function") h.recordRequestFailure(latencyMs);
    } catch (_) {}
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    var ms = typeof timeoutMs === "number" ? timeoutMs : 10000;
    var opts = Object.assign({}, options || {});
    var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
    var timer = null;
    var t0 = Date.now();
    if (ctrl) {
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms);
    }
    return fetch(url, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      reportHealthMetric(Boolean(r && r.ok), Date.now() - t0);
      return r;
    }, function (err) {
      if (timer) clearTimeout(timer);
      reportHealthMetric(false, Date.now() - t0);
      throw err;
    });
  }

  function ensureAnonAuth() {
    var cur = loadAnonSession();
    if (cur && cur.expiresAt && Date.now() < cur.expiresAt - 60000) {
      return Promise.resolve(cur);
    }
    if (__anonAuthPromise) return __anonAuthPromise;
    __anonAuthPromise = resolvePublicWebApiKey().then(function (apiKey) {
      if (!apiKey) return null;
      if (cur && cur.refreshToken) {
        return fetchWithTimeout("https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(apiKey), {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(cur.refreshToken)
        })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (d && d.id_token && d.user_id) {
              var next = {
                idToken: d.id_token,
                refreshToken: d.refresh_token || cur.refreshToken,
                localId: d.user_id,
                expiresAt: Date.now() + (Number(d.expires_in || 3600) * 1000)
              };
              saveAnonSession(next);
              return next;
            }
            return null;
          })
          .catch(function () { return null; });
      }
      return fetchWithTimeout("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + encodeURIComponent(apiKey), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true })
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && d.idToken && d.localId) {
            var next = {
              idToken: d.idToken,
              refreshToken: d.refreshToken || "",
              localId: d.localId,
              expiresAt: Date.now() + (Number(d.expiresIn || 3600) * 1000)
            };
            saveAnonSession(next);
            return next;
          }
          return null;
        })
        .catch(function () { return null; });
    }).then(function (res) {
      __anonAuthPromise = null;
      return res;
    }).catch(function () {
      __anonAuthPromise = null;
      return null;
    });
    return __anonAuthPromise;
  }

  window.ThaiHistoryFirebaseAuth = {
    ensureAnonAuth: ensureAnonAuth,
      resolveAuthIdentity: resolveAuthIdentity,
      extractUidFromJwt: extractUidFromJwt,
    getUid: function () {
      var s = loadAnonSession();
      return (s && s.localId) ? s.localId : getClientId();
    },
    getToken: function () {
      var s = loadAnonSession();
      return (s && s.idToken) ? s.idToken : "";
    },
    hasConsent: function () {
      return true;
    },
    setPublicWebApiKey: function (key) {
      if (typeof key === "string" && key.trim().length > 20) {
        __cachedPublicApiKey = key.trim();
        try { localStorage.setItem(PUBLIC_API_KEY_STORAGE, __cachedPublicApiKey); } catch (_) {}
      }
    }
  };

  function getCurrentAuthUid() {
    var s = loadAnonSession();
    return (s && s.localId) ? String(s.localId) : "";
  }


  var SUPER_ADMIN_UID = "rlruYYwU5ZMJiVQYBv61oT87wPo1";

  function decodeJwtPayload(tok) {
    if (!tok || typeof tok !== "string") return null;
    try {
      var parts = tok.split(".");
      if (parts.length < 2) return null;
      var b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var decoded = (typeof atob === "function")
        ? atob(b64)
        : (typeof Buffer !== "undefined" ? Buffer.from(b64, "base64").toString("utf8") : "");
      if (!decoded) return null;
      var obj = JSON.parse(decoded);
      return (obj && typeof obj === "object") ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function isJwtExpired(tok, skewSec) {
    var payload = decodeJwtPayload(tok);
    if (!payload) return true;
    if (typeof payload.exp === "number" && isFinite(payload.exp)) {
      var margin = typeof skewSec === "number" ? skewSec : 60;
      return (Date.now() / 1000) >= (payload.exp - margin);
    }
    return false;
  }

  function extractUidFromJwt(tok) {
    var obj = decodeJwtPayload(tok);
    if (!obj) return "";
    return String(obj.user_id || obj.sub || "");
  }

  function resolveAuthIdentity(explicitToken) {
    return resolveAuthToken(explicitToken).then(function (tok) {
      var uid = extractUidFromJwt(tok) || getCurrentAuthUid();
      if (uid) return { token: tok || "", uid: uid };
      return ensureAnonAuth().then(function (s) {
        var t2 = (s && s.idToken) ? s.idToken : (tok || "");
        var u2 = (s && s.localId) ? String(s.localId) : extractUidFromJwt(t2);
        return { token: t2, uid: u2 || "" };
      });
    });
  }

  function resolveAuthToken(explicitToken) {
    if (explicitToken) return Promise.resolve(explicitToken);
    if (adminAuthToken) return Promise.resolve(adminAuthToken);
    try {
      if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getGoogleIdToken === "function") {
        var gTok = window.ThaiHistoryOnlineAccount.getGoogleIdToken();
        if (gTok) return Promise.resolve(gTok);
      }
    } catch (_) {}
    return ensureAnonAuth().then(function (s) { return (s && s.idToken) ? s.idToken : ""; });
  }

  function fbGetPublic(path) {
    var opts = {};
    var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
    var timer = null;
    var t0 = Date.now();
    if (ctrl) {
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 10000);
    }
    return fetch(FB_BASE + "/" + path + ".json?t=" + Date.now(), opts)
      .then(function (r) {
        if (timer) clearTimeout(timer);
        var dt = Date.now() - t0;
        if (!r.ok) {
          reportHealthMetric(false, dt);
          throw new Error("HTTP " + r.status);
        }
        reportHealthMetric(true, dt);
        return r.json();
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        if (!err || String(err.message || "").indexOf("HTTP ") !== 0) reportHealthMetric(false, Date.now() - t0);
        throw err;
      });
  }

  function fbGet(path, authToken) {
    return resolveAuthToken(authToken).then(function (tok) {
      var opts = {};
      var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
      var timer = null;
      var t0 = Date.now();
      if (ctrl) {
        opts.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 10000);
      }
      var qs = "?t=" + Date.now() + (tok ? ("&auth=" + encodeURIComponent(tok)) : "");
      return fetch(FB_BASE + "/" + path + ".json" + qs, opts)
        .then(function (r) {
          if (timer) clearTimeout(timer);
          var dt = Date.now() - t0;
          if (!r.ok) {
            reportHealthMetric(false, dt);
            throw new Error("HTTP " + r.status);
          }
          reportHealthMetric(true, dt);
          return r.json();
        })
        .catch(function (err) {
          if (timer) clearTimeout(timer);
          if (!err || String(err.message || "").indexOf("HTTP ") !== 0) reportHealthMetric(false, Date.now() - t0);
          throw err;
        });
    });
  }

  var adminAuthToken = null;
  window.ThaiHistoryGetAdminToken = function () {
    if (adminAuthToken) return adminAuthToken;
    try {
      if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getIdToken === "function") {
        var accTok = window.ThaiHistoryOnlineAccount.getIdToken();
        if (accTok) return accTok;
      }
    } catch (_) {}
    return "";
  };
  function waitForFirebaseCurrentUser(authObj, timeoutMs) {
    if (!authObj) return Promise.resolve(null);
    if (authObj.currentUser) return Promise.resolve(authObj.currentUser);
    if (typeof authObj.onAuthStateChanged !== "function") return Promise.resolve(null);
    return new Promise(function (resolve) {
      var done = false;
      var unsub = null;
      var timer = setTimeout(function () {
        if (!done) {
          done = true;
          try { if (typeof unsub === "function") unsub(); } catch (_) {}
          resolve(authObj.currentUser || null);
        }
      }, timeoutMs || 1500);
      try {
        unsub = authObj.onAuthStateChanged(function (u) {
          if (!done) {
            done = true;
            clearTimeout(timer);
            try { if (typeof unsub === "function") unsub(); } catch (_) {}
            resolve(u || null);
          }
        });
      } catch (_) {
        clearTimeout(timer);
        resolve(authObj.currentUser || null);
      }
    });
  }

  window.ThaiHistoryGetFreshAdminToken = function (forceRefresh) {
    try {
      var authReadyPromise = null;
      var syncAuth = (typeof getFirebaseAuthSync === "function") ? getFirebaseAuthSync() : null;
      if (syncAuth) {
        authReadyPromise = Promise.resolve(syncAuth);
      } else if (typeof ensureFirebaseAuthReady === "function") {
        authReadyPromise = ensureFirebaseAuthReady(DEFAULT_PUBLIC_WEB_API_KEY).catch(function () { return null; });
      }
      if (authReadyPromise) {
        return authReadyPromise.then(function (authObj) {
          return waitForFirebaseCurrentUser(authObj, 1500);
        }).then(function (curUser) {
          if (curUser && typeof curUser.getIdToken === "function") {
            return curUser.getIdToken(!!forceRefresh).then(function (fresh) {
              if (fresh) adminAuthToken = fresh;
              return fresh || window.ThaiHistoryGetAdminToken() || "";
            }).catch(function () {
              return window.ThaiHistoryGetAdminToken() || "";
            });
          }
          return window.ThaiHistoryGetAdminToken() || "";
        }).catch(function () {
          return window.ThaiHistoryGetAdminToken() || "";
        });
      }
    } catch (_) {}
    return Promise.resolve(window.ThaiHistoryGetAdminToken() || "");
  };

  window.ThaiHistorySignInAdminGoogle = function () {
    var syncAuth = (typeof getFirebaseAuthSync === "function") ? getFirebaseAuthSync() : null;
    var startSignIn = function (auth) {
      var provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      return auth.signInWithPopup(provider).catch(function (err) {
        if (err && (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment")) {
          try { sessionStorage.setItem("th_admin_google_pending_redirect", "1"); } catch (_) {}
          return auth.signInWithRedirect(provider);
        }
        throw err;
      });
    };
    var authFlow = syncAuth
      ? startSignIn(syncAuth)
      : ensureFirebaseAuthReady(DEFAULT_PUBLIC_WEB_API_KEY).then(startSignIn);
    return authFlow.then(function (result) {
      if (!result || !result.user) return { ok: false, pendingRedirect: true };
      return result.user.getIdToken(true).then(function (token) {
        adminAuthToken = token;
        adminAuthEmail = result.user.email || "";
        return { ok: true, uid: result.user.uid || "", email: adminAuthEmail, token: token };
      });
    });
  };
  var adminAuthEmail = "";

  window.ThaiHistoryGetAdminSessionInfo = function () {
    var syncAuth = (typeof getFirebaseAuthSync === "function") ? getFirebaseAuthSync() : null;
    var curUser = (syncAuth && syncAuth.currentUser) ? syncAuth.currentUser : null;
    var token = "";
    try {
      token = String(window.ThaiHistoryGetAdminToken ? (window.ThaiHistoryGetAdminToken() || "") : "").trim();
    } catch (_) {}
    var jwtPayload = token ? decodeJwtPayload(token) : null;
    var jwtUid = jwtPayload ? String(jwtPayload.user_id || jwtPayload.sub || "") : "";
    var accUid = "";
    try {
      if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getCurrentUid === "function") {
        accUid = String(window.ThaiHistoryOnlineAccount.getCurrentUid() || "");
      }
    } catch (_) {}
    var uid = String((curUser && curUser.uid) || jwtUid || accUid || "");
    var email = String((curUser && curUser.email) || adminAuthEmail || (jwtPayload && jwtPayload.email) || "");
    var hasToken = Boolean(token);
    var tokenExpired = hasToken ? isJwtExpired(token, 60) : true;
    var isSuperAdmin = uid === SUPER_ADMIN_UID;
    return {
      uid: uid,
      email: email,
      token: token,
      hasToken: hasToken,
      tokenExpired: tokenExpired,
      isSuperAdmin: isSuperAdmin,
      ready: Boolean(isSuperAdmin && hasToken && !tokenExpired),
      superAdminUid: SUPER_ADMIN_UID
    };
  };

  window.ThaiHistoryEnsureSuperAdminSession = function (options) {
    var opts = options || {};
    var interactive = opts.interactive !== false;
    var forceRefresh = !!opts.forceRefresh;
    var curInfo = window.ThaiHistoryGetAdminSessionInfo();

    // Fast path: already verified Super Admin with a fresh non-expired token
    if (!forceRefresh && curInfo.ready) {
      return Promise.resolve({
        ok: true,
        uid: curInfo.uid,
        email: curInfo.email,
        token: curInfo.token,
        source: "cached_token"
      });
    }

    var finishInteractiveSignIn = function () {
      if (!interactive) {
        var infoNow = window.ThaiHistoryGetAdminSessionInfo();
        var msgNoPrompt = (infoNow.uid && !infoNow.isSuperAdmin)
          ? "บัญชีปัจจุบันไม่ใช่ผู้ดูแลสูงสุด (Super Admin) กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลหลักครับ"
          : "ยังไม่ได้ยืนยันตัวตนผู้ดูแลสูงสุดหรือโทเคนหมดอายุ กรุณาเข้าสู่ระบบด้วยบัญชี Google ผู้ดูแลครับ";
        return Promise.resolve({
          ok: false,
          reason: (infoNow.uid && !infoNow.isSuperAdmin) ? "not_super_admin" : "auth_required",
          uid: infoNow.uid,
          email: infoNow.email,
          message: msgNoPrompt
        });
      }
      var stEl = getEl("admin-auth-status");
      if (stEl) stEl.textContent = "กำลังเปิดหน้าต่างยืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุด...";
      announceSR("กำลังเปิดหน้าต่างยืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุด กรุณาเลือกบัญชีผู้ดูแลหลักครับ", "polite");
      return window.ThaiHistorySignInAdminGoogle().then(function (res) {
        if (res && res.pendingRedirect) {
          if (stEl) stEl.textContent = "กำลังเปลี่ยนหน้าไปยืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุด...";
          return {
            ok: false,
            pendingRedirect: true,
            reason: "redirecting",
            message: "กำลังเปลี่ยนหน้าไปยืนยันตัวตนบัญชี Google กรุณารอสักครู่ครับ"
          };
        }
        if (res && res.ok && res.uid === SUPER_ADMIN_UID && res.token) {
          adminAuthToken = res.token;
          adminAuthEmail = res.email || adminAuthEmail;
          if (stEl) stEl.textContent = "ยืนยันตัวตนผู้ดูแลสูงสุดสำเร็จแล้ว (" + (adminAuthEmail || "Google") + ") พร้อมสั่งการเซิร์ฟเวอร์ครับ";
          return {
            ok: true,
            uid: res.uid,
            email: adminAuthEmail,
            token: res.token,
            source: "google_signin"
          };
        }
        if (res && res.ok && res.uid !== SUPER_ADMIN_UID) {
          var wrongMsg = "บัญชี Google ที่เลือก (" + (res.email || res.uid) + ") ไม่ใช่ผู้ดูแลสูงสุด กรุณาเลือกบัญชีผู้ดูแลหลักครับ";
          if (stEl) stEl.textContent = wrongMsg;
          return {
            ok: false,
            reason: "not_super_admin",
            uid: res.uid || "",
            email: res.email || "",
            message: wrongMsg
          };
        }
        return {
          ok: false,
          reason: "signin_failed",
          message: "ยืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุดไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ"
        };
      }).catch(function (err) {
        var errMsg = (err && err.message) ? String(err.message) : "ยกเลิกหรือยืนยันตัวตนไม่สำเร็จ";
        if (stEl) stEl.textContent = "ยืนยันตัวตนผู้ดูแลไม่สำเร็จ (" + errMsg + ")";
        return {
          ok: false,
          reason: "signin_error",
          code: (err && err.code) || "",
          message: "ยืนยันตัวตนผู้ดูแลด้วย Google ไม่สำเร็จ: " + errMsg
        };
      });
    };

    var syncAuth = (typeof getFirebaseAuthSync === "function") ? getFirebaseAuthSync() : null;
    if (syncAuth) {
      var uSync = syncAuth.currentUser;
      if (uSync && uSync.uid === SUPER_ADMIN_UID && typeof uSync.getIdToken === "function") {
        return uSync.getIdToken(true).then(function (freshTok) {
          if (freshTok && !isJwtExpired(freshTok, 30)) {
            adminAuthToken = freshTok;
            adminAuthEmail = uSync.email || adminAuthEmail;
            return { ok: true, uid: uSync.uid, email: adminAuthEmail, token: freshTok, source: "firebase_refresh" };
          }
          return finishInteractiveSignIn();
        }).catch(function () {
          return finishInteractiveSignIn();
        });
      }
      // If SDK is already loaded and currentUser is missing or not Super Admin, invoke popup synchronously inside user gesture
      return finishInteractiveSignIn();
    }

    // SDK not loaded yet: load it, check persisted Firebase user first, then prompt Google Sign-In if needed
    return ensureFirebaseAuthReady(DEFAULT_PUBLIC_WEB_API_KEY).then(function (authObj) {
      return waitForFirebaseCurrentUser(authObj, 1500);
    }).then(function (curUser) {
      if (curUser && curUser.uid === SUPER_ADMIN_UID && typeof curUser.getIdToken === "function") {
        return curUser.getIdToken(true).then(function (freshTok) {
          if (freshTok && !isJwtExpired(freshTok, 30)) {
            adminAuthToken = freshTok;
            adminAuthEmail = curUser.email || adminAuthEmail;
            return { ok: true, uid: curUser.uid, email: adminAuthEmail, token: freshTok, source: "firebase_restored" };
          }
          return finishInteractiveSignIn();
        }).catch(function () {
          return finishInteractiveSignIn();
        });
      }
      return finishInteractiveSignIn();
    }).catch(function () {
      return finishInteractiveSignIn();
    });
  };

  window.__clearAdminAuthToken = function () {
    adminAuthToken = null;
    adminAuthEmail = "";
    try {
      if (window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        window.firebase.auth().signOut().catch(function () {});
      }
    } catch (_) {}
    var st = getEl("admin-auth-status");
    if (st) st.textContent = "สถานะบัญชี Google ผู้ดูแล: ออกจากระบบแล้ว (ล้างโทเคนจากหน่วยความจำเรียบร้อย)";
  };

  function rejectIfVpsBlocksFirebaseWrite(path) {
    try {
      if (
        typeof window !== "undefined" &&
        window.ThaiHistoryVpsBridge &&
        typeof window.ThaiHistoryVpsBridge.shouldBlockFirebaseWrite === "function" &&
        window.ThaiHistoryVpsBridge.shouldBlockFirebaseWrite(path)
      ) {
        var err = new Error("VPS_SINGLE_SOURCE_WRITE_BLOCKED");
        err.code = "VPS_SINGLE_SOURCE_WRITE_BLOCKED";
        err.blockedPath = String(path || "");
        return Promise.reject(err);
      }
    } catch (_) {}
    return null;
  }

  function fbPut(path, data, authToken) {
    var blocked = rejectIfVpsBlocksFirebaseWrite(path);
    if (blocked) return blocked;
    return resolveAuthToken(authToken).then(function (tok) {
      var url = FB_BASE + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
      return fetchWithTimeout(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    });
  }

  function fbPatch(path, data, authToken) {
    var blocked = rejectIfVpsBlocksFirebaseWrite(path);
    if (blocked) return blocked;
    return resolveAuthToken(authToken).then(function (tok) {
      var url = FB_BASE + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
      return fetchWithTimeout(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    });
  }

  function fbPost(path, data, authToken) {
    var blocked = rejectIfVpsBlocksFirebaseWrite(path);
    if (blocked) return blocked;
    return resolveAuthToken(authToken).then(function (tok) {
      var url = FB_BASE + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
      return fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    });
  }

  function fbDelete(path, authToken) {
    var blocked = rejectIfVpsBlocksFirebaseWrite(path);
    if (blocked) return blocked;
    return resolveAuthToken(authToken).then(function (tok) {
      var url = FB_BASE + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
      return fetchWithTimeout(url, { method: "DELETE" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        });
    });
  }

  function fbGetQuery(path, queryStr, authToken) {
    return resolveAuthToken(authToken).then(function (tok) {
      var parts = [];
      if (queryStr) parts.push(queryStr);
      parts.push("t=" + Date.now());
      if (tok) parts.push("auth=" + encodeURIComponent(tok));
      return fetchWithTimeout(FB_BASE + "/" + path + ".json?" + parts.join("&"))
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        });
    });
  }

  function fbConditionalUpdate(path, computeNextFn, options) {
    var opts = options || {};
    var maxRetries = typeof opts.maxRetries === "number" ? Math.max(1, Math.min(8, opts.maxRetries)) : 5;
    return resolveAuthToken(opts.authToken).then(function (tok) {
      var attempt = 0;
      function step() {
        attempt += 1;
        var baseUrl = FB_BASE + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
        return fetch(baseUrl, {
          method: "GET",
          headers: { "X-Firebase-ETag": "true" }
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          var etag = (r.headers && typeof r.headers.get === "function") ? (r.headers.get("ETag") || r.headers.get("etag") || "") : "";
          return r.json().then(function (curVal) {
            var nextVal = computeNextFn(curVal);
            if (nextVal && typeof nextVal === "object" && nextVal.__abort) {
              return { ok: false, aborted: true, reason: nextVal.reason || "aborted", value: curVal };
            }
            var putHeaders = { "Content-Type": "application/json" };
            if (etag) putHeaders["If-Match"] = etag;
            return fetch(baseUrl, {
              method: "PUT",
              headers: putHeaders,
              body: JSON.stringify(nextVal)
            }).then(function (pr) {
              if (pr.status === 412) {
                if (attempt < maxRetries) return step();
                throw new Error("ETAG_CONFLICT_MAX_RETRIES");
              }
              if (!pr.ok) throw new Error("HTTP " + pr.status);
              return pr.json().then(function (saved) {
                return { ok: true, value: saved !== undefined ? saved : nextVal, attempts: attempt };
              });
            });
          });
        });
      }
      return step();
    });
  }

  function bindClick(id, fn) {
    var el = getEl(id);
    if (el) el.addEventListener("click", fn);
  }

  // =========================================================================
  // 1-5. LIVE STATUS BAR, PRESENCE, VERSION CHECK, STATS & CO-OP MILESTONE
  // =========================================================================
  function updateServerStatusAndPresence() {
    var statusEl = getEl("online-server-status");
    var presenceEl = getEl("online-presence-count");
    var statsEl = getEl("online-community-stats-line");
    var coopEl = getEl("online-coop-milestone-line");
    var verEl = getEl("online-version-notifier");
    var t0 = Date.now();

    fbGetPublic("platform_meta").then(function (meta) {
      if (statusEl) {
        statusEl.textContent = "ระบบออนไลน์: พร้อมใช้งาน";
      }
      if (meta && meta.latestVersion && String(meta.latestVersion) !== CURRENT_APP_VERSION && verEl) {
        verEl.classList.remove("hidden");
        verEl.textContent = "มีเวอร์ชันใหม่ v" + meta.latestVersion + " พร้อมใช้งานแล้ว! กรุณารีเฟรชหน้าเว็บเพื่อรับอัปเดตล่าสุด";
      }
      if (meta && meta.maintenanceMode && !getAdminKey()) {
        var b = getEl("global-broadcast-banner");
        var bt = getEl("global-broadcast-text");
        if (b && bt) {
          b.classList.remove("hidden");
          b.hidden = false;
          bt.textContent = "ระบบอยู่ในโหมดปรับปรุงชั่วคราวโดยผู้ดูแลระบบ: " + (meta.maintenanceMsg || "กำลังอัปเดตข้อมูล");
        }
      }
      if (meta && meta.breakingEvent) {
        var evBox = getEl("online-breaking-event-box");
        if (evBox) evBox.textContent = "ข่าวด่วนประวัติศาสตร์จากผู้ดูแล: " + meta.breakingEvent;
      }
    }).catch(function () {
      var vpsOk = Boolean(window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.isConnected === "function" && window.ThaiHistoryVpsClient.isConnected());
      if (statusEl) statusEl.textContent = vpsOk ? "ระบบออนไลน์: พร้อมใช้งาน" : "ระบบออนไลน์ 100%: กำลังเชื่อมต่อเซิร์ฟเวอร์";
    });

    // Heartbeat Presence: ONLY write presence after player has logged into the unified town (never on Auth Screen)
    var postHubNode = getEl("post-login-hub");
    var isPlayerInTown = !!(postHubNode && !postHubNode.hidden && !postHubNode.classList.contains("hidden"));
    var centralPm = (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.presence)
      ? window.ThaiHistoryWorldState.presence
      : null;
    if (isPlayerInTown) {
      if (centralPm && typeof centralPm.isStarted === "function" && centralPm.isStarted() && typeof centralPm.writeNow === "function") {
        centralPm.writeNow({ alias: getPlayerAlias() }, false);
      } else {
        ensureAnonAuth().then(function (sess) {
          var uid = (sess && sess.localId) ? sess.localId : "";
          if (!uid) return;
          var payload = (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.buildPresencePayload === "function")
            ? window.ThaiHistoryWorldState.buildPresencePayload({ alias: getPlayerAlias() })
            : null;
          var connId = (centralPm && typeof centralPm.getConnectionId === "function") ? centralPm.getConnectionId() : "conn_rest0001";
          if (payload) {
            fbPatch("presence/" + encodeURIComponent(uid) + "/" + encodeURIComponent(connId), payload).catch(function () {});
          }
        }).catch(function () {});
      }
    }
    if (centralPm && typeof centralPm.isStarted === "function" && centralPm.isStarted() && typeof centralPm.getPlayers === "function") {
      var liveCount = centralPm.getPlayers().length;
      if (presenceEl) presenceEl.textContent = "ผู้เล่นออนไลน์ขณะนี้: " + liveCount + " คน (อัปเดตสดภายใน 90 วินาที)";
    } else {
      fbGetPublic("presence").then(function (data) {
        var count = 0;
        if (centralPm && typeof centralPm.normalizePresenceMap === "function") {
          count = centralPm.normalizePresenceMap(data, 90000).length;
        } else if (data && typeof data === "object") {
          var now = Date.now();
          Object.keys(data).forEach(function (k) {
            var entry = data[k];
            if (entry && typeof entry.ts === "number" && (now - entry.ts) <= 90000) {
              count++;
            } else if (entry && typeof entry === "object") {
              var hasFreshConn = Object.keys(entry).some(function (cid) {
                var c = entry[cid];
                return c && typeof c.ts === "number" && (now - c.ts) <= 90000;
              });
              if (hasFreshConn) count++;
            }
          });
        }
        if (presenceEl) presenceEl.textContent = "ผู้เล่นออนไลน์ขณะนี้: " + count + " คน (อัปเดตสดภายใน 90 วินาที)";
      }).catch(function () {
        if (presenceEl) presenceEl.textContent = "ผู้เล่นออนไลน์ขณะนี้: กำลังตรวจสอบจากเซิร์ฟเวอร์";
      });
    }

    // Community Stats & Co-op Milestone
    fbGetPublic("community_stats").then(function (st) {
      st = st || {};
      var totalPlays = st.totalPlays || 0;
      var coopPoints = st.coopPoints || 0;
      var goal = 10000;
      var pct = Math.min(100, Math.round((coopPoints / goal) * 100));
      if (statsEl) {
        statsEl.textContent = "สถิติการมีส่วนร่วมชุมชน (ส่งจากผู้เล่น ไม่ใช่คะแนนสอบรับรอง): เล่นไปแล้ว " + totalPlays + " รอบ | ยุคยอดนิยม: " + (st.topEra || "สมัยอยุธยา") + " | ประเทศยอดฮิต: " + (st.topCountry || "ประเทศไทย");
      }
      if (coopEl) {
        coopEl.textContent = "ภารกิจร่วมมือทั้งเซิร์ฟเวอร์ (Global Co-op): " + coopPoints + " / " + goal + " คะแนน (" + pct + "%) — ครบ 100% ปลดล็อกฉายามหาปราชญ์ร่วมกัน!";
      }
    }).catch(function () {});
  }

  function incrementCommunityStat(pointsAdd, eraName) {
    var addPts = Math.max(0, Math.min(100, Number(pointsAdd) || 10));
    return Promise.all([
      fbConditionalUpdate("community_stats/totalPlays", function (cur) {
        return Math.min(100000000, (Number(cur) || 0) + 1);
      }, { maxRetries: 5 }),
      fbConditionalUpdate("community_stats/coopPoints", function (cur) {
        return Math.min(100000000, (Number(cur) || 0) + addPts);
      }, { maxRetries: 5 })
    ]).catch(function () { return null; });
  }

  // =========================================================================
  // 6-10. LIVE ARENA: QUIZ BATTLE, 1v1 DUEL, GUILD WAR, SEASON & SPEEDRUN
  // =========================================================================
  var localLiveQuizRooms = {};
  var localLiveQuizScores = {};

  function sanitizeRoomKey(raw) {
    var clean = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    return clean || "CLASS-01";
  }

  function hashQuizAnswer(roomCode, salt, idx) {
    var str = String(roomCode || "") + "|" + String(salt || "") + "|" + String(idx);
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "qh_" + ((h >>> 0).toString(16));
  }

  function renderQuizIntoBox(box, q) {
    if (!q || !q.active || !q.question) {
      box.innerHTML = "<p>ยังไม่มีโจทย์ที่เปิดรับคำตอบในห้องนี้ (ตรวจสอบรหัสห้องเรียนกับครู หรือรอครูปล่อยโจทย์ข้อใหม่ครับ)</p>";
      return;
    }
    var roomLabel = q.roomCode || "CLASS-01";
    var html = "<p><strong>ห้องเรียน (" + escapeHtml(roomLabel) + "):</strong> " + escapeHtml(q.question) + "</p>";
    html += '<div id="live-quiz-opts" class="btn-group" style="flex-direction:column; align-items:stretch;"></div>';
    html += '<p id="live-quiz-feedback" style="font-weight:700; margin-top:8px;"></p>';
    box.innerHTML = html;
    var optsDiv = getEl("live-quiz-opts");
    (q.options || []).forEach(function (optText, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-block";
      b.textContent = (idx + 1) + ". " + optText;
      b.addEventListener("click", function () {
        var isRight = q.answerHash && q.answerSalt
          ? (hashQuizAnswer(roomLabel, q.answerSalt, idx) === q.answerHash)
          : (typeof q.correctIndex === "number" && idx === Number(q.correctIndex));
        var score = isRight ? 100 : 20;
        var fb = getEl("live-quiz-feedback");
        var alias = getPlayerAlias();
        ensureAnonAuth().then(function (sess) {
          var uid = (sess && sess.localId) ? sess.localId : getClientId();
          var rec = {
            uid: uid,
            alias: alias,
            roomCode: sanitizeRoomKey(roomLabel),
            selectedIndex: idx,
            score: score,
            correct: isRight,
            ts: Date.now()
          };
          localLiveQuizScores[uid] = rec;
          return fbPut("live_quiz_scores/" + uid, rec).catch(function () {});
        });
        incrementCommunityStat(score);
        if (fb) fb.textContent = isRight ? "ตอบถูกต้อง! ส่งคะแนน +100 เข้าห้อง " + roomLabel + " เรียบร้อยแล้ว" : "ยังไม่ตรงเฉลย แต่ได้รับ +20 คะแนนความพยายามและส่งเข้าห้อง " + roomLabel + " แล้ว";
        announceSR(fb ? fb.textContent : "ส่งคำตอบแล้ว");
      });
      optsDiv.appendChild(b);
    });
  }

  function loadLiveQuizBattle() {
    var box = getEl("online-live-quiz-box");
    if (!box) return;
    var stuRoomInp = getEl("input-student-quiz-room");
    var typedRoom = stuRoomInp ? stuRoomInp.value.trim() : "";
    box.innerHTML = "<p>กำลังตรวจสอบโจทย์ของห้องเรียน...</p>";

    if (typedRoom) {
      var rk = sanitizeRoomKey(typedRoom);
      if (localLiveQuizRooms[rk]) {
        renderQuizIntoBox(box, localLiveQuizRooms[rk]);
        return;
      }
      fbGet("live_quiz/rooms/" + rk).then(function (q) {
        renderQuizIntoBox(box, q || localLiveQuizRooms[rk] || null);
      }).catch(function () {
        renderQuizIntoBox(box, localLiveQuizRooms[rk] || null);
      });
      return;
    }

    fbGet("live_quiz").then(function (data) {
      if (data && data.rooms && typeof data.rooms === "object") {
        var activeList = Object.keys(data.rooms).map(function (k) { return data.rooms[k]; }).filter(function (x) { return x && x.active && x.question; });
        if (activeList.length) {
          activeList.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
          renderQuizIntoBox(box, activeList[0]);
          return;
        }
      }
      if (data && data.active && data.question) {
        renderQuizIntoBox(box, data);
        return;
      }
      var localActive = Object.keys(localLiveQuizRooms).map(function (k) { return localLiveQuizRooms[k]; }).filter(function (x) { return x && x.active; });
      renderQuizIntoBox(box, localActive.length ? localActive[localActive.length - 1] : null);
    }).catch(function () {
      var localActive = Object.keys(localLiveQuizRooms).map(function (k) { return localLiveQuizRooms[k]; }).filter(function (x) { return x && x.active; });
      renderQuizIntoBox(box, localActive.length ? localActive[localActive.length - 1] : null);
    });
  }

  function createOrJoinDuel(isCreate) {
    var codeInp = getEl("input-duel-code");
    var st = getEl("online-duel-status");
    var code = isCreate ? String(Math.floor(1000 + Math.random() * 9000)) : (codeInp ? codeInp.value.trim() : "");
    if (!code) {
      if (st) st.textContent = "กรุณากรอกรหัสห้องดวล 4 หลักก่อนนะครับ";
      return;
    }
    if (codeInp) codeInp.value = code;
    var alias = getPlayerAlias();
    if (isCreate) {
      fbPut("duels/" + code, {
        host: alias,
        hostScore: 0,
        guest: "",
        guestScore: 0,
        q: "พระมหากษัตริย์พระองค์ใดทรงประดิษฐ์ลายสือไทยในปี พ.ศ. 1826?",
        opts: ["พ่อขุนศรีอินทราทิตย์", "พ่อขุนรามคำแหงมหาราช", "พระมหาธรรมราชาที่ 1 (ลิไทย)"],
        ans: 1,
        ts: Date.now()
      }).then(function () {
        if (st) st.textContent = "สร้างห้องดวล 1v1 สำเร็จ! รหัสห้องคือ " + code + " บอกรหัสนี้ให้เพื่อนกรอกเพื่อเข้าดวลได้เลยครับ";
        announceSR("สร้างห้องดวลสำเร็จ รหัสห้อง " + code);
      }).catch(function () {
        if (st) st.textContent = "สร้างห้องดวลไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต";
      });
    } else {
      fbGet("duels/" + code).then(function (room) {
        if (!room) {
          if (st) st.textContent = "ไม่พบห้องดวลรหัส " + code;
          return;
        }
        room.guest = alias;
        fbPut("duels/" + code, room).catch(function () {});
        if (st) {
          st.innerHTML = "<p>เข้าห้องดวลกับ <strong>" + escapeHtml(room.host) + "</strong> แล้ว! คำถาม: " + escapeHtml(room.q) + "</p>" +
            '<div id="duel-opts" class="btn-group" style="flex-direction:column; align-items:stretch;"></div>';
          var dOpts = getEl("duel-opts");
          (room.opts || []).forEach(function (o, i) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-block";
            btn.textContent = (i + 1) + ". " + o;
            btn.addEventListener("click", function () {
              var pts = i === room.ans ? 100 : 10;
              room.guestScore = pts;
              fbPut("duels/" + code, room).catch(function () {});
              st.textContent = (i === room.ans ? "ตอบถูกชนะดวล! ได้ 100 คะแนน" : "ตอบผิด ได้ 10 คะแนน") + " (บันทึกผลลงห้อง " + code + " แล้ว)";
              announceSR(st.textContent);
            });
            dOpts.appendChild(btn);
          });
        }
      }).catch(function () {
        if (st) st.textContent = "เชื่อมต่อห้องดวลไม่สำเร็จ";
      });
    }
  }

  var GUILDS = [
    { id: "sukhothai", name: "สำนักสุโขทัย (สายปัญญาและอักษร)" },
    { id: "ayutthaya", name: "สำนักอยุธยา (สายการทูตและการค้า)" },
    { id: "thonburi", name: "สำนักธนบุรี (สายวีรชนและความกล้า)" },
    { id: "rattanakosin", name: "สำนักรัตนโกสินทร์ (สายปฏิรูปและนวัตกรรม)" }
  ];

  function loadGuildWar() {
    var listEl = getEl("online-guild-list");
    if (!listEl) return;
    fbGet("guilds").then(function (data) {
      data = data || {};
      var myGuild = "";
      try { myGuild = localStorage.getItem("th_my_guild_v1") || ""; } catch (e) {}
      var html = "";
      GUILDS.forEach(function (g) {
        var pts = Number(data[g.id] || 0);
        html += "<li><strong>" + escapeHtml(g.name) + ":</strong> " + pts + " คะแนนรวม" + (myGuild === g.id ? " (สำนักของคุณ)" : "") + "</li>";
      });
      listEl.innerHTML = html;
    }).catch(function () {
      listEl.innerHTML = "<li>ไม่สามารถโหลดคะแนนสำนักจากเซิร์ฟเวอร์ได้ในขณะนี้ กรุณากดรีเฟรชอีกครั้งครับ</li>";
    });
  }

  function joinGuildAndContribute() {
    var sel = getEl("select-online-guild");
    var st = getEl("online-guild-status");
    if (!sel) return Promise.resolve({ ok: false, reason: "missing_select" });
    var gid = sel.value;
    if (["sukhothai", "ayutthaya", "thonburi", "rattanakosin"].indexOf(gid) === -1) {
      return Promise.resolve({ ok: false, reason: "invalid_guild" });
    }
    try { localStorage.setItem("th_my_guild_v1", gid); } catch (e) {}
    return ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : "";
      if (!uid) throw new Error("AUTH_REQUIRED");
      return fbPut("guild_contributions/" + gid + "/" + uid, { points: 50, ts: Date.now() })
        .then(function () {
          return fbConditionalUpdate("guilds/" + gid, function (cur) {
            return Math.min(100000000, (Number(cur) || 0) + 50);
          }, { maxRetries: 5 });
        })
        .then(function (res) {
          var next = res && typeof res.value === "number" ? res.value : 50;
          var msg = "เข้าสังกัดและบริจาค +50 แต้มให้สำนักเรียบร้อยแล้ว (แต้มรวมสำนัก: " + next + " | สถิติฝึกซ้อมชุมชนที่ผู้เล่นส่งเอง ไม่ใช่คะแนนสอบรับรอง)";
          if (st) st.textContent = msg;
          announceSR(msg);
          loadGuildWar();
          return { ok: true, value: next };
        });
    }).catch(function (err) {
      var errMsg = (err && /HTTP 401|HTTP 403/.test(String(err.message || "")))
        ? "บัญชีนิรนามนี้ได้บริจาคต้อนรับให้สำนักนี้ไปแล้ว หรือยังไม่ได้รับสิทธิ์เขียนออนไลน์ครับ (บันทึกสังกัดในเครื่องแล้ว)"
        : "ไม่สามารถยืนยันการบริจาคแต้มสำนักบนเซิร์ฟเวอร์ได้ (กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่ครับ)";
      if (st) st.textContent = errMsg;
      announceSR(errMsg);
      return { ok: false, error: err && err.message ? err.message : "FAILED" };
    });
  }

  function loadทำเนียบความเร็วBoard() {
    var ul = getEl("online-speedrun-list");
    if (!ul) return;
    fbGet("speedruns").then(function (data) {
      if (!data) { ul.innerHTML = "<li>ยังไม่มีสถิติ ทำเนียบความเร็ว ลองส่งสถิติแรกของคุณเลย!</li>"; return; }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return (a.seconds || 9999) - (b.seconds || 9999); });
      ul.innerHTML = rows.slice(0, 10).map(function (r, i) {
        return "<li>อันดับ " + (i + 1) + ": " + escapeHtml(r.alias) + " — " + Number(r.seconds || 0) + " วินาที (" + escapeHtml(r.mode || "โหมดหลัก") + ")</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>โหลดกระดาน ทำเนียบความเร็ว ไม่สำเร็จ</li>";
    });
  }

  // =========================================================================
  // 11-15. SOCIAL: PLAYROOM FREE TABLE & DICE, LIVE POLL, WALL, PEER HELP, GLOSSARY
  // =========================================================================
  function isMutedChatSender(alias, uid) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.isPlayerMuted === "function") {
        return window.ThaiHistoryAudioMMO.isPlayerMuted(alias, uid);
      }
    } catch (_) {}
    return false;
  }

  function loadFreeTableMessages() {
    var ul = getEl("online-table-messages");
    if (!ul) return;
    fbGetQuery("free_table", 'orderBy="ts"&limitToLast=50').then(function (data) {
      if (!data) { ul.innerHTML = "<li>โต๊ะสนทนาเสรีพร้อมแล้ว ลองทักทายหรือทอยลูกเต๋าประวัติศาสตร์ได้เลย!</li>"; return; }
      var rows = Object.keys(data).map(function (k) { var o = data[k]; if (o) o._id = k; return o; })
        .filter(function (r) { return r && r.text && !isMutedChatSender(r.alias, r.uid); });
      rows.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      ul.innerHTML = rows.slice(0, 50).map(function (r) {
        return "<li><strong>" + escapeHtml(r.alias) + ":</strong> " + escapeHtml(r.text) + "</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>ไม่สามารถโหลดโต๊ะสนทนาเสรีจากเซิร์ฟเวอร์ได้ในขณะนี้ กรุณากดรีเฟรชอีกครั้งครับ</li>";
    });
  }

  function sendFreeTableMessage(customText) {
    var waitSec = checkRateLimit("free_table_chat", 2000);
    if (waitSec > 0) { announceSR("กรุณารอสักครู่ (" + waitSec + " วินาที) ก่อนส่งข้อความถัดไปครับ"); return; }
    var inp = getEl("input-table-msg");
    var txt = customText || (inp ? cleanText(inp.value, 180) : "");
    if (!txt) return;
    resolveAuthIdentity().then(function (authInfo) {
      var myUid = (authInfo && authInfo.uid) ? authInfo.uid : getCurrentAuthUid();
      var tok = authInfo && authInfo.token ? authInfo.token : undefined;
      var nowTs = Date.now();
      var payload = {
        alias: String(getPlayerAlias() || "นักเดินทาง").slice(0, 40),
        text: String(txt).slice(0, 240),
        ts: nowTs,
        uid: myUid
      };
      return fbPost("free_table", payload, tok).then(function (res) {
        if (myUid) {
          fbPut("chat_rate_limit/" + encodeURIComponent(myUid), { ".sv": "timestamp" }, tok).catch(function () {});
        }
        return res;
      });
    }).then(function () {
      if (inp && !customText) inp.value = "";
      loadFreeTableMessages();
      announceSR("ส่งข้อความขึ้นโต๊ะสนทนาเสรีแล้ว");
    }).catch(function (err) {
      var isOffline = (typeof navigator !== "undefined" && navigator.onLine === false);
      var statusMsg = isOffline
        ? "ส่งข้อความไม่สำเร็จ ไม่พบสัญญาณอินเทอร์เน็ตครับ"
        : (err && String(err.message || "").indexOf("401") >= 0
          ? "ส่งข้อความไม่สำเร็จ เซิร์ฟเวอร์จำกัดความถี่แชต (1 ข้อความต่อ 2 วินาที) หรือสิทธิ์หมดอายุ กรุณารอสักครู่แล้วลองใหม่ครับ"
          : "ส่งข้อความไม่สำเร็จ (" + (err && err.message ? err.message : "เซิร์ฟเวอร์ปฏิเสธคำขอ") + ") กรุณาลองใหม่อีกครั้งครับ");
      announceSR(statusMsg);
    });
  }

  function mergeLivePollVotes(poll, pollId) {
    var merged = {};
    if (!poll || typeof poll !== "object") return merged;
    if (pollId === "round_1" && poll.votes && typeof poll.votes === "object" && !Array.isArray(poll.votes)) {
      Object.keys(poll.votes).forEach(function (uid) {
        var entry = poll.votes[uid];
        if (entry && typeof entry.choice === "number" && Number.isInteger(entry.choice)) {
          merged[uid] = entry;
        }
      });
    }
    var roundVotes = (poll.rounds && poll.rounds[pollId] && poll.rounds[pollId].votes && typeof poll.rounds[pollId].votes === "object")
      ? poll.rounds[pollId].votes
      : null;
    if (roundVotes) {
      Object.keys(roundVotes).forEach(function (uid) {
        var entry = roundVotes[uid];
        if (entry && typeof entry.choice === "number" && Number.isInteger(entry.choice)) {
          merged[uid] = entry;
        }
      });
    }
    return merged;
  }

  function loadLivePoll() {
    var box = getEl("online-poll-box");
    if (!box) return;
    fbGet("live_poll").then(function (poll) {
      poll = poll || {
        question: "ถ้าคุณเป็นขุนนางสมัย ร.5 จะเลือกปฏิรูปด้านใดก่อน?",
        opts: ["การศึกษาและโรงเรียน", "การเลิกทาสและกฎหมาย", "รถไฟและโทรเลข"],
        votes: {}
      };
      var optsList = Array.isArray(poll.opts) ? poll.opts : ["การศึกษาและโรงเรียน", "การเลิกทาสและกฎหมาย", "รถไฟและโทรเลข"];
      var pollId = String(poll.active_poll_id || poll.pollId || "round_1").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "round_1";
      var roundVotes = mergeLivePollVotes(poll, pollId);
      var counts = optsList.map(function () { return 0; });
      Object.keys(roundVotes).forEach(function (vk) {
        var entry = roundVotes[vk];
        if (entry && typeof entry.choice === "number" && Number.isInteger(entry.choice) && entry.choice >= 0 && entry.choice < counts.length) {
          counts[entry.choice] += 1;
        }
      });
      var myUid = getCurrentAuthUid();
      var alreadyVoted = Boolean(myUid && roundVotes[myUid]);
      var total = counts.reduce(function (a, b) { return a + b; }, 0);
      var html = "<p><strong>ประเด็นโหวตสด (รอบ " + escapeHtml(pollId) + "):</strong> " + escapeHtml(poll.question || "ประเด็นประวัติศาสตร์ไทย") + " (โหวตรวม " + total + " เสียง | นับ 1 บัญชีนิรนามต่อ 1 รอบ — สถิติชุมชนที่ผู้เล่นส่งเอง ไม่ใช่คะแนนสอบรับรอง และ UID แบบนามแฝงอาจอ่านได้โดยผู้เล่นที่ลงชื่อเข้าใช้รายอื่น)</p>";
      html += '<div id="live-poll-btns" class="btn-group" style="flex-direction:column; align-items:stretch;"></div>';
      box.innerHTML = html;
      var btns = getEl("live-poll-btns");
      optsList.forEach(function (label, idx) {
        var cnt = counts[idx] || 0;
        var pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-block";
        var isMyChoice = alreadyVoted && roundVotes[myUid].choice === idx;
        b.textContent = (idx + 1) + ". " + label + " (" + pct + "% / " + cnt + " เสียง)" + (isMyChoice ? " [คุณโหวตข้อนี้แล้ว]" : "");
        if (alreadyVoted) b.disabled = true;
        b.addEventListener("click", function () {
          ensureAnonAuth().then(function (sess) {
            var uid = (sess && sess.localId) ? sess.localId : "";
            if (!uid) throw new Error("AUTH_REQUIRED");
            return fbPut("live_poll/rounds/" + pollId + "/votes/" + uid, { choice: idx, ts: Date.now() });
          }).then(function () {
            announceSR("บันทึกเสียงโหวต " + label + " สำหรับรอบ " + pollId + " เรียบร้อยแล้ว");
            loadLivePoll();
          }).catch(function () {
            announceSR("โหวตไม่สำเร็จ อาจเคยใช้สิทธิ์ในรอบนี้แล้วหรือยังไม่ได้เชื่อมต่อออนไลน์ครับ");
          });
        });
        btns.appendChild(b);
      });
    }).catch(function () {
      box.innerHTML = "<p>โหลดโพลล์สดไม่สำเร็จ</p>";
    });
  }

  function submitWallOrGlossary(nodeName, inputId, statusId, label) {
    var inp = getEl(inputId);
    var st = getEl(statusId);
    var txt = inp ? cleanText(inp.value, 240) : "";
    if (!txt) {
      if (st) st.textContent = "กรุณาพิมพ์ข้อความก่อนส่งนะครับ";
      return;
    }
    fbPost(nodeName, { alias: getPlayerAlias(), text: txt, approved: false, ts: Date.now() }).then(function () {
      if (inp) inp.value = "";
      if (st) st.textContent = "ส่ง" + label + "เข้าสู่เซิร์ฟเวอร์เรียบร้อยแล้ว!";
      announceSR("ส่ง" + label + "เรียบร้อยแล้ว");
    }).catch(function () {
      if (st) st.textContent = "ส่งไม่สำเร็จ ตรวจสอบการเชื่อมต่อ";
    });
  }

  // =========================================================================
  // 16-20. CLOUD SAVE 6-DIGIT, RELIC TRADE, PROFILE, DAILY STREAK, SEASONAL
  // =========================================================================
  function generateCloudCode8() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = "TH";
    for (var i = 0; i < 6; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function generateSecureCloudCode12() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    if (!(typeof window !== "undefined" && window.crypto && typeof window.crypto.getRandomValues === "function")) {
      return "";
    }
    var bytes = new Uint8Array(10);
    window.crypto.getRandomValues(bytes);
    var out = "TH";
    for (var i = 0; i < 10; i++) out += chars[bytes[i] % chars.length];
    return out;
  }

  function cloudSaveUpload() {
    var st = getEl("online-cloud-status");
    var code = generateSecureCloudCode12();
    if (!code) {
      if (st) st.textContent = "เบราว์เซอร์นี้ไม่รองรับการสร้างรหัสคลาวด์ปลอดภัย (Web Crypto) กรุณาใช้เบราว์เซอร์รุ่นใหม่ครับ";
      announceSR("ไม่สามารถสร้างรหัสคลาวด์ปลอดภัยได้ในเบราว์เซอร์นี้ครับ", "assertive");
      return;
    }
    var payload = (window.ThaiHistorySaveManager && typeof window.ThaiHistorySaveManager.exportBundle === "function")
      ? window.ThaiHistorySaveManager.exportBundle(getPlayerAlias())
      : {
          version: CURRENT_APP_VERSION,
          alias: getPlayerAlias(),
          autosave: localStorage.getItem("th_life_autosave_v56") || "",
          legacy: localStorage.getItem("th_life_legacy_v56") || "{}",
          codex: localStorage.getItem("th_life_codex_v56") || "{}",
          npcMemory: localStorage.getItem("th_history_npc_memory_v12") || "{}",
          singleKeyPref: localStorage.getItem("th_single_key_enabled_v70") || "0",
          passport: localStorage.getItem("th_world_passport_v10") || "{}",
          relics: localStorage.getItem("th_time_relics_v1") || "[]",
          endings: localStorage.getItem("th_unlocked_endings_v1") || "[]",
          coopStats: localStorage.getItem("th_coop_stats_v12_1") || "{}",
          guild: localStorage.getItem("th_my_guild_v1") || "",
          social5: localStorage.getItem("th_social5_progress_v1") || "{}",
          thailang: localStorage.getItem("th_history_thailang_scores_v11_3") || "{}",
          ts: Date.now()
        };
    var countInfo = payload.moduleCount !== undefined
      ? (" (" + payload.moduleCount + "/" + payload.totalRegistryCount + " โมดูล รวม RPG สมุดสะสม ความทรงจำ NPC สังคม 5 สาระ ภาษาไทย และการตั้งค่า)")
      : "";
    ensureAnonAuth().then(function (sess) {
      if (!sess || !sess.localId) throw new Error("AUTH_SESSION_UNAVAILABLE");
      payload.ownerUid = sess.localId;
      return fbPut("cloud_saves/" + code, payload);
    }).then(function () {
      var inp = getEl("input-cloud-code");
      if (inp) inp.value = code;
      try { localStorage.setItem("th_last_cloud_backup_ts", String(Date.now())); } catch (_) {}
      if (st) st.textContent = "บันทึกเซฟครบทุกโมดูล" + countInfo + " สำเร็จ! รหัสปลอดภัย 12 หลักคือ: " + code;
      announceSR("บันทึกเซฟขึ้นคลาวด์สำเร็จ รหัสสิบสองหลักคือ " + code.split("").join(" "));
    }).catch(function (err) {
      if (st) {
        st.textContent = "บันทึกคลาวด์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่ครับ";
      }
      announceSR("บันทึกคลาวด์ไม่สำเร็จ", "assertive");
    });
  }

  function cloudSaveDownload() {
    var inp = getEl("input-cloud-code");
    var st = getEl("online-cloud-status");
    var code = inp ? inp.value.trim().toUpperCase() : "";
    if (!/^TH[A-HJ-NP-Z2-9]{10}$/.test(code) && !/^[A-Z0-9]{8}$/.test(code)) {
      if (st) st.textContent = "กรุณากรอกรหัสคลาวด์ 12 ตัวอักษรและตัวเลข (ขึ้นต้นด้วย TH) หรือรหัสเดิม 8 ตัวอักษรให้ครบนะครับ";
      return;
    }
    fbGet("cloud_saves/" + code).then(function (data) {
      if (!data) {
        if (st) st.textContent = "ไม่พบข้อมูลเซฟสำหรับรหัส " + code;
        announceSR("ไม่พบข้อมูลเซฟสำหรับรหัสที่กรอก", "assertive");
        return;
      }
      var restoredCount = 0;
      if (window.ThaiHistorySaveManager && typeof window.ThaiHistorySaveManager.importBundle === "function") {
        var res = window.ThaiHistorySaveManager.importBundle(data);
        restoredCount = res && res.restored ? res.restored.length : 0;
      } else {
        try {
          if (data.autosave && isSafeCloudJsonField(data.autosave, 80000)) { localStorage.setItem("th_life_autosave_v56", data.autosave); restoredCount++; }
          if (isSafeCloudJsonField(data.legacy, 50000)) { localStorage.setItem("th_life_legacy_v56", data.legacy); restoredCount++; }
          if (isSafeCloudJsonField(data.codex, 50000)) { localStorage.setItem("th_life_codex_v56", data.codex); restoredCount++; }
          if (data.npcMemory && isSafeCloudJsonField(data.npcMemory, 50000)) { localStorage.setItem("th_history_npc_memory_v12", data.npcMemory); restoredCount++; }
          if (data.singleKeyPref === "0" || data.singleKeyPref === "1") { localStorage.setItem("th_single_key_enabled_v70", data.singleKeyPref); restoredCount++; }
          if (isSafeCloudJsonField(data.passport, 50000)) { localStorage.setItem("th_world_passport_v10", data.passport); restoredCount++; }
          if (isSafeCloudJsonField(data.relics, 30000)) { localStorage.setItem("th_time_relics_v1", data.relics); restoredCount++; }
          if (isSafeCloudJsonField(data.endings, 30000)) { localStorage.setItem("th_unlocked_endings_v1", data.endings); restoredCount++; }
          if (typeof data.guild === "string" && data.guild.length <= 40) { localStorage.setItem("th_my_guild_v1", data.guild); restoredCount++; }
          if (isSafeCloudJsonField(data.social5, 30000)) { localStorage.setItem("th_social5_progress_v1", data.social5); restoredCount++; }
          if (isSafeCloudJsonField(data.thailang, 30000)) { localStorage.setItem("th_history_thailang_scores_v11_3", data.thailang); restoredCount++; }
        } catch (e) {}
      }
      if (st) st.textContent = "ดึงเซฟของ " + (data.alias || "นักเดินทาง") + " สำเร็จ (กู้คืน " + restoredCount + " โมดูล รวมความทรงจำ NPC และข้อมูลทุกส่วนแล้ว รีเฟรชหน้าเว็บเพื่อโหลดสถานะล่าสุด)";
      announceSR("ดึงข้อมูลเซฟจากคลาวด์สำเร็จ กู้คืนทั้งหมด " + restoredCount + " โมดูล");
    }).catch(function (err) {
      if (st) {
        st.textContent = "ดึงข้อมูลคลาวด์ไม่สำเร็จ";
      }
      announceSR("ดึงข้อมูลคลาวด์ไม่สำเร็จ", "assertive");
    });
  }

  function generateSecureTradeCode10() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    if (!(typeof window !== "undefined" && window.crypto && typeof window.crypto.getRandomValues === "function")) {
      return "";
    }
    var bytes = new Uint8Array(8);
    window.crypto.getRandomValues(bytes);
    var out = "TR";
    for (var i = 0; i < 8; i++) out += chars[bytes[i] % chars.length];
    return out;
  }

  function createOrClaimRelicTrade(isCreate) {
    var inp = getEl("input-trade-code");
    var st = getEl("online-trade-status");
    if (isCreate) {
      var code = generateSecureTradeCode10();
      if (!code) {
        if (st) st.textContent = "เบราว์เซอร์นี้ไม่รองรับการสร้างรหัสความปลอดภัย (Web Crypto) กรุณาใช้เบราว์เซอร์รุ่นใหม่ครับ";
        announceSR("ไม่สามารถสร้างรหัสแลกเปลี่ยนได้อย่างปลอดภัยในเบราว์เซอร์นี้", "assertive");
        return;
      }
      var relics = [];
      try { relics = JSON.parse(localStorage.getItem("th_time_relics_v1") || "[]"); } catch (e) {}
      var offer = relics[0] || "relic-bailan";
      ensureAnonAuth().then(function (sess) {
        if (!sess || !sess.localId) throw new Error("AUTH_REQUIRED");
        return fbPut("relic_trades/" + code, { from: getPlayerAlias(), ownerUid: sess.localId, relicId: offer, ts: Date.now() });
      }).then(function () {
        if (inp) inp.value = code;
        if (st) st.textContent = "สร้างรหัสแลกเปลี่ยนมรดกปลอดภัย 10 ตัวอักษรสำเร็จ: " + code + " ส่งรหัสนี้ให้เพื่อนกดรับได้เลย!";
        announceSR("สร้างรหัสแลกเปลี่ยนสำเร็จ " + code.split("").join(" "));
      }).catch(function () {
        if (st) st.textContent = "สร้างรหัสแลกเปลี่ยนไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตและยินยอมออนไลน์ก่อนครับ";
      });
    } else {
      var codeIn = inp ? inp.value.trim().toUpperCase() : "";
      if (!/^[A-Z0-9]{10}$/.test(codeIn) && !/^TR[0-9]{4}$/.test(codeIn)) {
        if (st) st.textContent = "กรุณากรอกรหัสแลกเปลี่ยน 10 ตัวอักษร (ขึ้นต้นด้วย TR) หรือรหัสเดิมให้ถูกต้องครับ";
        return;
      }
      fbGet("relic_trades/" + codeIn).then(function (tr) {
        if (!tr || !tr.relicId) { if (st) st.textContent = "ไม่พบรหัสแลกเปลี่ยน " + codeIn; return; }
        var list = [];
        try { list = JSON.parse(localStorage.getItem("th_time_relics_v1") || "[]"); } catch (e) {}
        if (list.indexOf(tr.relicId) === -1) {
          list.push(tr.relicId);
          try { localStorage.setItem("th_time_relics_v1", JSON.stringify(list)); } catch (e) {}
        }
        if (st) st.textContent = "รับมรดกข้ามยุคจาก " + tr.from + " (" + tr.relicId + ") เข้าคลังเรียบร้อยแล้ว!";
        announceSR("รับมรดกข้ามยุคเรียบร้อยแล้ว");
      }).catch(function () {
        if (st) st.textContent = "รับมรดกไม่สำเร็จ";
      });
    }
  }

  function claimDailyStreak() {
    var st = getEl("online-streak-status");
    var today = new Date().toISOString().slice(0, 10);
    var last = "";
    var streak = 0;
    try {
      last = localStorage.getItem("th_streak_last_v1") || "";
      streak = Number(localStorage.getItem("th_streak_count_v1") || 0);
    } catch (e) {}
    if (last === today) {
      if (st) st.textContent = "วันนี้คุณเช็กชื่อแล้ว (สตรีคสะสมต่อเนื่อง: " + streak + " วัน)";
      return;
    }
    streak = streak + 1;
    try {
      localStorage.setItem("th_streak_last_v1", today);
      localStorage.setItem("th_streak_count_v1", String(streak));
    } catch (e) {}
    incrementCommunityStat(25);
    if (st) st.textContent = "เช็กชื่อรายวันสำเร็จ! สตรีคสะสมต่อเนื่อง " + streak + " วัน (+25 คะแนนเข้าภารกิจรวมเซิร์ฟเวอร์)";
    announceSR(st ? st.textContent : "เช็กชื่อรายวันสำเร็จ");
  }

  // =========================================================================
  // 21-23. IN-GAME HOOKS: "WHAT OTHERS CHOSE" %, TELEMETRY, AUTO BUG REPORTER
  // =========================================================================
  function initInGameOnlineHooks() {
    // 23. Auto Bug & Error Reporter
    window.addEventListener("error", function (ev) {
      try {
        fbPost("bug_reports", {
          msg: String(ev.message || "Unknown error").slice(0, 200),
          src: String(ev.filename || "").slice(-60),
          line: ev.lineno || 0,
          ua: String(navigator.userAgent || "").slice(0, 100),
          ts: Date.now()
        }).catch(function () {});
      } catch (e) {}
    });

    // 21. "What Others Chose" % on choice click
    var choicesBox = getEl("choices-container");
    if (choicesBox) {
      choicesBox.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest("button[data-choice]") : null;
        if (!btn) return;
        var chIdx = String(btn.getAttribute("data-choice") || "1").replace(/[^a-zA-Z0-9_-]/g, "");
        var stTitleEl = getEl("scene-title");
        var rawSceneId = (window.gameState && (window.gameState.sceneId || (window.gameState.eraIndex !== undefined ? ("e" + window.gameState.eraIndex + "_s" + (window.gameState.stageIndex || 0)) : ""))) || "";
        var eventBucket = rawSceneId
          ? ("scene_" + String(rawSceneId).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40))
          : ("scene_" + String((stTitleEl && stTitleEl.textContent) ? hashQuizAnswer("scene", stTitleEl.textContent.trim(), 0) : "main"));
        var key = "choice_" + chIdx;
        fbConditionalUpdate("choice_stats/" + eventBucket + "/" + key, function (val) {
          return Math.min(100000000, (Number(val) || 0) + 1);
        }, { maxRetries: 5 }).then(function (res) {
          var nextVal = (res && typeof res.value === "number") ? res.value : 1;
          return fbGet("choice_stats/" + eventBucket).then(function (all) {
            all = all || {};
            var sum = 0;
            Object.keys(all).forEach(function (k) { sum += Number(all[k] || 0); });
            var pct = sum > 0 ? Math.round((nextVal / sum) * 100) : 100;
            var out = getEl("outcome-text");
            if (out && !out.textContent.includes("สถิติชุมชนออนไลน์")) {
              out.textContent += " [สถิติชุมชนออนไลน์ (ผู้เล่นส่งเอง): " + pct + "% เลือกตัวเลือกข้อนี้เช่นเดียวกับคุณ]";
            }
          });
        }).catch(function () {});
      });
    }
  }

  // =========================================================================
  // 24-28. TEACHER CLASSROOM LIVE SUITE (v12.0 Multi-School + Thai & Social)
  // =========================================================================
  var TEACHER_QUIZ_PRESETS = {
    soc_sukhothai: {
      q: "หลักฐานใดจัดเป็นหลักฐานชั้นต้นสมัยพ่อขุนรามคำแหงมหาราช?",
      o1: "ศิลาจารึกพ่อขุนรามคำแหง (หลักที่ 1)",
      o2: "หนังสือเรียนประวัติศาสตร์ไทยที่พิมพ์ พ.ศ. 2568",
      o3: "บทความสรุปประวัติศาสตร์บนอินเทอร์เน็ต",
      ans: "0"
    },
    soc_civics: {
      q: "หากพบการสร้างทางลาดคนพิการที่ชันเกินมาตรฐานและใช้งบไม่โปร่งใส พลเมืองที่ดีควรทำอย่างไร?",
      o1: "ปล่อยผ่านเพราะไม่ใช่เรื่องของตนเอง",
      o2: "บันทึกหลักฐานและแจ้งหน่วยงานตรวจสอบอย่างโปร่งใส",
      o3: "รับของกำนัลจากผู้รับเหมาเพื่อให้เรื่องเงียบ",
      ans: "1"
    },
    soc_econ: {
      q: "เมื่อสินค้าข้าวสารขาดตลาดแต่ผู้ซื้อต้องการมาก ราคาสินค้าจะเปลี่ยนแปลงอย่างไรตามหลักเศรษฐศาสตร์?",
      o1: "ราคาลดลงทันทีเพราะไม่มีคนซื้อ",
      o2: "ราคาคงที่เท่าเดิมเสมอ",
      o3: "ราคาปรับตัวสูงขึ้นตามแรงอุปสงค์ที่มากกว่าอุปทาน",
      ans: "2"
    },
    soc_geo: {
      q: "การแก้ปัญหาฝุ่น PM2.5 ในภาคเหนืออย่างยั่งยืนที่ต้นเหตุคือข้อใด?",
      o1: "ลดการเผาในที่โล่งและบริหารจัดการเศษวัสดุเกษตรอย่างเป็นระบบ",
      o2: "ตัดต้นไม้บนภูเขาออกทั้งหมด",
      o3: "จุดไฟเผาป่าในช่วงกลางคืนแทนกลางวัน",
      ans: "0"
    },
    thai_lit: {
      q: "แบบเรียนภาษาไทยเล่มแรกที่พระโหราธิบดีแต่งขึ้นในสมัยสมเด็จพระนารายณ์มหาราชคือเรื่องใด?",
      o1: "ไตรภูมิพระร่วง",
      o2: "จินดามณี",
      o3: "นิราศลอนดอน",
      ans: "1"
    },
    thai_vocab: {
      q: "คำกริยา 'กิน' สำหรับพระมหากษัตริย์และพระภิกษุสงฆ์ ข้อใดใช้ถูกต้องตามระดับภาษา?",
      o1: "พระมหากษัตริย์ใช้ 'เสวย' และพระภิกษุสงฆ์ใช้ 'ฉัน'",
      o2: "ใช้ 'ทรงเสวย' กับทั้งสองระดับ",
      o3: "ใช้ 'รับประทาน' กับพระมหากษัตริย์เท่านั้น",
      ans: "0"
    },
    thai_loan: {
      q: "กลุ่มคำราชาศัพท์ 'เสด็จ เสวย บังคม ดำเนิน' เป็นคำยืมจากภาษาใดเป็นหลัก?",
      o1: "ภาษาอังกฤษ",
      o2: "ภาษาจีน",
      o3: "ภาษาเขมร",
      ans: "2"
    },
    thai_poem: {
      q: "ในกาพย์ยานี 11 คำสุดท้ายของวรรคหน้า (5 คำ) จะส่งสัมผัสสระไปยังคำใดในวรรคหลัง (6 คำ)?",
      o1: "คำที่ 3 ของวรรคหลัง",
      o2: "คำสุดท้ายของบทถัดไปเท่านั้น",
      o3: "ไม่ต้องมีสัมผัสบังคับ",
      ans: "0"
    }
  };

  var TEACHER_THAI_GUIDES = {
    lit: "แผนสอน 50 นาที (ภาษาไทย-วรรณคดีคู่ยุค)\n- ขั้นนำ (10 นาที): เปิดหน้า 'บูรณาการภาษาไทยคู่ประวัติศาสตร์' แท็บที่ 1 ให้ผู้เรียนทายว่าวรรณคดีแต่ละเรื่องอยู่ในสมัยใด\n- ขั้นสอน (25 นาที): แบ่งกลุ่มเล่นด่านวรรณคดี 6 ยุค (ไตรภูมิฯ จินดามณี รามเกียรติ์ สุนทรภู่ ลิลิตตะเลงพ่าย ไกลบ้าน) แล้วอภิปรายบทบาทของวรรณคดีต่อราชสำนักและสังคม\n- ขั้นสรุป AAR (15 นาที): ครูยิงโจทย์สดแยกห้อง 1 ข้อ และให้ผู้เรียนสะท้อนว่าวรรณคดีช่วยรักษาประวัติศาสตร์ชาติอย่างไร\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 เชื่อมโยงชื่อเรื่อง ผู้แต่ง รัชกาล และบทบาทต่อสังคมได้ถูกต้องครบถ้วน",
    vocab: "แผนสอน 50 นาที (ภาษาไทย-ราชาศัพท์ ระดับภาษา และสำนวน)\n- ขั้นนำ (10 นาที): ยกตัวอย่างคำที่มักใช้ผิด เช่น 'ทรงเสวย' หรือ 'ทรงบรรทม' ชวนนักเรียนช่วยกันจับผิด\n- ขั้นสอน (25 นาที): ให้นักเรียนเล่นแท็บที่ 2 'ราชาศัพท์ ระดับภาษา และสำนวนไทย' ครบ 5 สถานการณ์ ทั้งนักเรียนตาบอดและตาดีใช้เสียงอ่านร่วมกันได้ตามแนวทาง UDL 3.0\n- ขั้นสรุป AAR (15 นาที): ให้นักเรียนยกตัวอย่างสำนวนไทย 1 สำนวนที่นำไปปรับใช้ในชีวิตประจำวันได้จริง\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 เลือกใช้ราชาศัพท์และระดับภาษาได้ถูกต้องตามกาลเทศะและอธิบายเหตุผลได้",
    loan: "แผนสอน 50 นาที (ภาษาไทย-นักสืบคำไทยแท้และคำยืมข้ามยุค)\n- ขั้นนำ (10 นาที): ถามนักเรียนว่าคำว่า 'ก๋วยเตี๋ยว' 'ธรรม' 'เสด็จ' 'คอมพิวเตอร์' มาจากชาติใดบ้าง\n- ขั้นสอน (25 นาที): เล่นแท็บที่ 3 'นักสืบคำไทยและคำยืมข้ามยุค' พร้อมเชื่อมโยงประวัติศาสตร์การค้าสำเภา ศาสนา และการทูตที่ทำให้เกิดคำยืมในแต่ละสมัย\n- ขั้นสรุป AAR (15 นาที): ครูเปิดห้องแข่งสดยิงคำถามแยกคำยืมและสรุปหลักสังเกตคำไทยแท้\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 จำแนกที่มาของคำยืมและอธิบายบริบททางประวัติศาสตร์ได้ถูกต้อง",
    poem: "แผนสอน 50 นาที (ภาษาไทย-เสียงสัมผัสและฉันทลักษณ์แบบเข้าถึงได้ด้วยเสียง)\n- ขั้นนำ (10 นาที): อ่านออกเสียงกลอนสุภาพและกาพย์ยานี 11 ช้าๆ ให้นักเรียนจับจังหวะเสียงสัมผัสด้วยหู (เหมาะมากสำหรับห้องเรียนรวมที่มีนักเรียนตาบอด)\n- ขั้นสอน (25 นาที): เล่นแท็บที่ 4 'เสียงสัมผัสและฉันทลักษณ์' ฝึกจับคู่สัมผัสสระกลอนแปด กาพย์ยานี 11 และหลักเอกโทโคลงสี่สุภาพ\n- ขั้นสรุป AAR (15 นาที): ให้นักเรียนช่วยกันแต่งกลอนประวัติศาสตร์ไทยสั้นๆ คนละ 1 วรรคต่อกันในห้องเรียน\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 ระบุตำแหน่งสัมผัสสระและสร้างสรรค์คำคล้องจองได้ถูกต้องไพเราะ"
  };

  function renderTeacherThaiGuide() {
    var sel = getEl("select-teacher-thai-topic");
    var box = getEl("teacher-thai-guide-content");
    if (!sel || !box) return;
    var txt = TEACHER_THAI_GUIDES[sel.value] || TEACHER_THAI_GUIDES.lit;
    box.textContent = txt;
  }

  function teacherGenerateRoomCode() {
    var inp = getEl("teacher-live-room-code");
    var st = getEl("teacher-live-status");
    var prefix = Math.random() < 0.5 ? "THAI" : "SOC";
    var num = Math.floor(100 + Math.random() * 900);
    var code = prefix + "-" + num;
    if (inp) inp.value = code;
    if (st) st.textContent = "สุ่มรหัสห้องเรียนใหม่เป็น " + code + " แล้วครับ (แยกอิสระจากโรงเรียนอื่น)";
    announceSR("สุ่มรหัสห้องเรียน " + code + " เรียบร้อยแล้ว");
  }

  function teacherCopyStudentGuide() {
    var inp = getEl("teacher-live-room-code");
    var st = getEl("teacher-live-status");
    var room = sanitizeRoomKey(inp ? inp.value : "CLASS-01");
    var msg = "คำสั่งเข้าห้องเรียนสดเกมประวัติศาสตร์ไทย: เปิดเว็บเกม -> กด 'ศูนย์กลางออนไลน์และห้องเล่นกลุ่ม' -> แท็บที่ 2 แข่งขันสด -> ใส่รหัสห้องเรียน: " + room + " -> กด 'ดึงโจทย์ของห้องเรียนนี้' ครับ";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).catch(function () {});
    }
    if (st) st.textContent = "คัดลอกวิธีเข้าเรียนแล้ว: " + msg;
    announceSR("คัดลอกรหัสห้องเรียน " + room + " ส่งให้นักเรียนเรียบร้อยแล้ว");
  }

  function teacherLoadPresetQuiz() {
    var sel = getEl("select-teacher-preset");
    var st = getEl("teacher-live-status");
    if (!sel) return;
    var p = TEACHER_QUIZ_PRESETS[sel.value];
    if (!p) return;
    if (getEl("teacher-live-question")) getEl("teacher-live-question").value = p.q;
    if (getEl("teacher-live-opt1")) getEl("teacher-live-opt1").value = p.o1;
    if (getEl("teacher-live-opt2")) getEl("teacher-live-opt2").value = p.o2;
    if (getEl("teacher-live-opt3")) getEl("teacher-live-opt3").value = p.o3;
    if (getEl("teacher-live-correct")) getEl("teacher-live-correct").value = p.ans;
    if (st) st.textContent = "โหลดโจทย์สำเร็จรูปลงช่องเรียบร้อยแล้ว กด 'ปล่อยโจทย์แข่งสดลงห้องเรียนนี้' ได้เลยครับ";
    announceSR("โหลดโจทย์ตัวอย่างลงช่องเรียบร้อยแล้ว");
  }

  function teacherPublishQuiz() {
    var roomInp = getEl("teacher-live-room-code");
    var qInp = getEl("teacher-live-question");
    var o1 = getEl("teacher-live-opt1");
    var o2 = getEl("teacher-live-opt2");
    var o3 = getEl("teacher-live-opt3");
    var ansSel = getEl("teacher-live-correct");
    var st = getEl("teacher-live-status");
    var room = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");
    if (roomInp) roomInp.value = room;
    var q = qInp ? cleanText(qInp.value, 240) : "";
    if (!q) {
      if (st) st.textContent = "กรุณาพิมพ์คำถามหรือกดโหลดโจทย์ตัวอย่างก่อนปล่อยโจทย์นะครับ";
      return;
    }
    var correctIdx = ansSel ? Number(ansSel.value) : 0;
    var salt = "s" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    ensureAnonAuth().then(function (sess) {
      var hostUid = (sess && sess.localId) ? sess.localId : getClientId();
      var publicPayload = {
        active: true,
        roomCode: room,
        hostUid: hostUid,
        question: q,
        options: [
          (o1 && o1.value.trim()) || "ตัวเลือก ก",
          (o2 && o2.value.trim()) || "ตัวเลือก ข",
          (o3 && o3.value.trim()) || "ตัวเลือก ค"
        ],
        answerSalt: salt,
        answerHash: hashQuizAnswer(room, salt, correctIdx),
        ts: Date.now()
      };
      var privateKeyPayload = {
        hostUid: hostUid,
        roomCode: room,
        correctIndex: correctIdx,
        ts: Date.now()
      };
      localLiveQuizRooms[room] = publicPayload;
      return Promise.all([
        fbPut("live_quiz/rooms/" + room, publicPayload),
        fbPut("live_quiz_keys/" + room, privateKeyPayload)
      ]).then(function () {
        if (st) st.textContent = "ปล่อยโจทย์สดลงห้อง " + room + " สำเร็จแล้ว! (แยกเฉลยออกจากข้อมูลสาธารณะและระบุเจ้าของห้องเรียบร้อย)";
        announceSR("ปล่อยโจทย์สดลงห้อง " + room + " เรียบร้อยแล้ว");
      });
    }).catch(function () {
      if (st) st.textContent = "ปล่อยโจทย์ห้อง " + room + " ขึ้นออนไลน์ไม่สำเร็จ (ไม่สามารถบันทึกโจทย์หรือเฉลยครบทั้งสองส่วน) บันทึกเฉพาะในเครื่องชั่วคราวครับ";
      announceSR("ปล่อยโจทย์ออนไลน์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อและลองใหม่อีกครั้งครับ", "assertive");
    });
  }

  function teacherCloseQuiz() {
    var roomInp = getEl("teacher-live-room-code");
    var st = getEl("teacher-live-status");
    var room = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");
    ensureAnonAuth().then(function (sess) {
      var hostUid = (sess && sess.localId) ? sess.localId : getClientId();
      var closedPayload = { active: false, roomCode: room, hostUid: hostUid, question: "", ts: Date.now() };
      localLiveQuizRooms[room] = closedPayload;
      return fbPut("live_quiz/rooms/" + room, closedPayload);
    }).then(function () {
      if (st) st.textContent = "ปิดรับคำตอบห้อง " + room + " เรียบร้อยแล้วครับ";
      announceSR("ปิดรับคำตอบห้อง " + room + " แล้ว");
    }).catch(function () {
      if (st) st.textContent = "ปิดรับคำตอบห้อง " + room + " ในเครื่องแล้วครับ";
    });
  }

  function teacherExportCsv() {
    var st = getEl("teacher-live-status");
    var sumBox = getEl("teacher-class-summary");
    var roomInp = getEl("teacher-live-room-code");
    var targetRoom = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");

    function buildCsv(allData) {
      var rows = [];
      if (allData && typeof allData === "object") {
        Object.keys(allData).forEach(function (k) {
          var r = allData[k];
          if (r && sanitizeRoomKey(r.roomCode) === targetRoom) rows.push(r);
        });
      }
      Object.keys(localLiveQuizScores).forEach(function (k) {
        var r = localLiveQuizScores[k];
        if (r && sanitizeRoomKey(r.roomCode) === targetRoom && !rows.some(function (x) { return x.alias === r.alias && x.ts === r.ts; })) {
          rows.push(r);
        }
      });
      if (!rows.length) {
        if (st) st.textContent = "ยังไม่มีคะแนนนักเรียนในห้อง " + targetRoom + " ส่งเข้ามาครับ";
        if (sumBox) sumBox.classList.add("hidden");
        return;
      }
      var rightCount = rows.filter(function (r) { return !!r.correct; }).length;
      var pct = Math.round((rightCount / rows.length) * 100);
      if (sumBox) {
        sumBox.classList.remove("hidden");
        sumBox.textContent = "สรุปผลห้อง " + targetRoom + ": ส่งคำตอบ " + rows.length + " คน | ตอบถูก " + rightCount + " คน (" + pct + "%)";
      }
      var lines = ["ชื่อนักเรียน,ห้องเรียน,คะแนน,ผลการตอบ"];
      rows.forEach(function (r) {
        lines.push(safeCsvCell(r.alias || "") + ',' + safeCsvCell(r.roomCode || targetRoom) + ',' + Number(r.score || 0) + ',' + (r.correct ? "ถูก" : "ผิด"));
      });
      var csvText = lines.join("\n");
      var outArea = getEl("teacher-csv-output");
      if (outArea) {
        outArea.value = csvText;
        outArea.classList.remove("hidden");
      }
      if (st) st.textContent = "ดึงคะแนนฝึกปฏิบัติห้อง " + targetRoom + " สำเร็จ (" + rows.length + " คน) — หมายเหตุ: คะแนนออนไลน์บนแผน Spark ฟรีเป็นคะแนนที่ผู้เล่นส่งจากเครื่อง ไม่ใช่คะแนนสอบรับรองครับ";
      announceSR("ดึงรายงานคะแนนห้อง " + targetRoom + " จำนวน " + rows.length + " คน เรียบร้อยแล้ว");
    }

    fbGet("live_quiz_scores").then(buildCsv).catch(function () { buildCsv(null); });
  }

  function teacherCopyCsv() {
    var outArea = getEl("teacher-csv-output");
    var st = getEl("teacher-live-status");
    if (!outArea || !outArea.value.trim()) {
      if (st) st.textContent = "กรุณากด 'ดึงรายงานคะแนนเฉพาะห้องนี้' ก่อนกดคัดลอกนะครับ";
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(outArea.value).catch(function () {});
    }
    if (st) st.textContent = "คัดลอกตารางคะแนนลงคลิปบอร์ดเรียบร้อยแล้วครับ";
    announceSR("คัดลอกตารางคะแนนเรียบร้อยแล้ว");
  }

  function teacherDownloadCsv() {
    var outArea = getEl("teacher-csv-output");
    var st = getEl("teacher-live-status");
    var roomInp = getEl("teacher-live-room-code");
    var targetRoom = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");
    if (!outArea || !outArea.value.trim()) {
      if (st) st.textContent = "กรุณากด 'ดึงรายงานคะแนนเฉพาะห้องนี้' ก่อนดาวน์โหลดนะครับ";
      return;
    }
    try {
      var blob = new Blob(["\ufeff" + outArea.value], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "scores_" + targetRoom + ".csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (st) st.textContent = "ดาวน์โหลดไฟล์ scores_" + targetRoom + ".csv เรียบร้อยแล้ว (เปิดใน Excel ภาษาไทยไม่เพี้ยน)";
      announceSR("ดาวน์โหลดไฟล์คะแนน CSV เรียบร้อยแล้ว");
    } catch (_) {
      if (st) st.textContent = "เบราว์เซอร์นี้ไม่รองรับการดาวน์โหลดไฟล์อัตโนมัติ กรุณากดปุ่ม 'คัดลอกตารางคะแนน' แทนครับ";
    }
  }

  // =========================================================================
  // 29-32. ADMIN-ONLY LIVEOPS CONSOLE (REQUIRES ADMIN KEY)
  // =========================================================================
  var FB_API_KEY_STORAGE = "th_fb_web_apikey_v1";
  var fbAuthSdkPromise = null;
  var loadedScriptPromises = {};

  function loadScriptOnce(src) {
    if (loadedScriptPromises[src]) return loadedScriptPromises[src];
    var p = new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.getAttribute("data-loaded") === "1") { resolve(); return; }
        existing.addEventListener("load", function () { existing.setAttribute("data-loaded", "1"); resolve(); }, { once: true });
        existing.addEventListener("error", function () { delete loadedScriptPromises[src]; reject(new Error("โหลดสคริปต์ Google Sign-In ไม่สำเร็จ")); }, { once: true });
        return;
      }
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { s.setAttribute("data-loaded", "1"); resolve(); };
      s.onerror = function () { delete loadedScriptPromises[src]; reject(new Error("โหลดสคริปต์ Google Sign-In ไม่สำเร็จ")); };
      document.head.appendChild(s);
    });
    loadedScriptPromises[src] = p;
    return p;
  }

  function getFirebaseAuthSync() {
    try {
      if (window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        return window.firebase.auth();
      }
    } catch (_) {}
    return null;
  }

  function ensureFirebaseAuthReady(apiKey) {
    var readySync = getFirebaseAuthSync();
    if (readySync) {
      return Promise.resolve(readySync);
    }
    if (!fbAuthSdkPromise) {
      fbAuthSdkPromise = loadScriptOnce("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js")
        .then(function () { return loadScriptOnce("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"); })
        .then(function () { return loadScriptOnce("https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"); })
        .catch(function (err) {
          fbAuthSdkPromise = null;
          throw err;
        });
    }
    return fbAuthSdkPromise.then(function () {
      if (!window.firebase || !window.firebase.apps || typeof window.firebase.auth !== "function") {
        fbAuthSdkPromise = null;
        throw new Error("firebase_sdk_unavailable");
      }
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp({
          apiKey: apiKey || DEFAULT_PUBLIC_WEB_API_KEY,
          authDomain: "thai-history-game-b7bda.firebaseapp.com",
          databaseURL: FB_BASE,
          projectId: "thai-history-game-b7bda",
          storageBucket: "thai-history-game-b7bda.firebasestorage.app",
          messagingSenderId: "1065275847983",
          appId: "1:1065275847983:web:c9d78fd469e4a08b765dda"
        });
      }
      return window.firebase.auth();
    });
  }

  function getSavedApiKey() {
    var apiInp = getEl("input-admin-auth-apikey");
    var typed = apiInp ? apiInp.value.trim() : "";
    if (typed) {
      try { localStorage.setItem(FB_API_KEY_STORAGE, typed); } catch (_) {}
      return typed;
    }
    try { return localStorage.getItem(FB_API_KEY_STORAGE) || DEFAULT_PUBLIC_WEB_API_KEY; } catch (_) { return DEFAULT_PUBLIC_WEB_API_KEY; }
  }

  function restoreSavedApiKeyField() {
    var apiInp = getEl("input-admin-auth-apikey");
    if (!apiInp) return;
    try {
      var saved = localStorage.getItem(FB_API_KEY_STORAGE) || DEFAULT_PUBLIC_WEB_API_KEY;
      if (saved && !apiInp.value) apiInp.value = saved;
    } catch (_) {}
  }

  function adminGoogleSignIn() {
    if (typeof window.__isAdminUnlocked === "function" && !window.__isAdminUnlocked()) {
      announceSR("กรุณาปลดล็อกรหัส PIN ผู้ดูแลระบบก่อนครับ");
      return;
    }
    var st = getEl("admin-auth-status");
    var apiKey = getSavedApiKey();
    if (!apiKey) {
      if (st) st.textContent = "กรุณาวางรหัสเชื่อมโปรเจกต์ (Web API Key) จาก Firebase Console ครั้งแรกก่อนนะครับ เครื่องจะจำไว้ให้ครั้งต่อไปกดปุ่มเดียวได้เลย";
      announceSR("กรุณาวางรหัสเชื่อมโปรเจกต์ครั้งแรกก่อนเข้าสู่ระบบด้วย Google");
      return;
    }
    // iOS Safari fix: call signInWithPopup synchronously inside user click event when SDK is ready
    var authSync = getFirebaseAuthSync();
    if (!authSync) {
      if (st) st.textContent = "กำลังเตรียมระบบเข้าสู่ระบบผู้ดูแลด้วย Google สักครู่ครับ...";
      announceSR("กำลังเตรียมระบบเข้าสู่ระบบ Google สักครู่ครับ");
      ensureFirebaseAuthReady(apiKey).then(function () {
        if (st) st.textContent = "ระบบ Google พร้อมแล้วครับ กรุณากดปุ่มเข้าสู่ระบบด้วย Google อีกครั้งได้เลย";
        announceSR("ระบบ Google พร้อมแล้วครับ กรุณากดปุ่มเข้าสู่ระบบด้วย Google อีกครั้งได้เลย");
      }).catch(function (err) {
        if (st) st.textContent = "โหลดระบบ Google ไม่สำเร็จ: " + String((err && err.message) || "unknown");
      });
      return;
    }
    if (st) st.textContent = "กำลังเปิดหน้าต่างเลือกบัญชี Google...";
    var provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    authSync.signInWithPopup(provider).catch(function (err) {
      if (err && (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment")) {
        if (st) st.textContent = "เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กำลังเปลี่ยนไปหน้าเข้าสู่ระบบ Google แบบเต็มจอ...";
        try { sessionStorage.setItem("th_admin_google_pending_redirect", "1"); } catch (_) {}
        return authSync.signInWithRedirect(provider);
      }
      throw err;
    }).then(function (result) {
      if (!result || !result.user) return;
      return result.user.getIdToken().then(function (token) {
        adminAuthToken = token;
        adminAuthEmail = result.user.email || "";
        if (st) st.textContent = "เข้าสู่ระบบด้วยบัญชี Google สำเร็จแล้ว (" + adminAuthEmail + ") พร้อมสั่งการเซิร์ฟเวอร์ครับ";
        announceSR("เข้าสู่ระบบผู้ดูแลด้วยบัญชี Google สำเร็จแล้ว");
      });
    }).catch(function (err) {
      var msg = (err && err.message) || "ไม่สามารถเข้าสู่ระบบด้วยบัญชี Google ได้";
      if (st) st.textContent = "เข้าสู่ระบบด้วย Google ไม่สำเร็จ (" + msg + ") ตรวจสอบว่าเปิด Google Sign-In และเพิ่ม poltep-edu.github.io ใน Authorized domains แล้ว";
      announceSR("เข้าสู่ระบบด้วยบัญชี Google ไม่สำเร็จ");
    });
  }

  function adminFirebaseSignIn() {
    if (typeof window.__isAdminUnlocked === "function" && !window.__isAdminUnlocked()) {
      announceSR("กรุณาปลดล็อกรหัส PIN ผู้ดูแลระบบก่อนครับ");
      return;
    }
    var apiInp = getEl("input-admin-auth-apikey");
    var emailInp = getEl("input-admin-auth-email");
    var passInp = getEl("input-admin-auth-password");
    var st = getEl("admin-auth-status");
    var apiKey = (apiInp ? apiInp.value.trim() : "") || DEFAULT_PUBLIC_WEB_API_KEY;
    var email = emailInp ? emailInp.value.trim() : "";
    var password = passInp ? passInp.value : "";
    if (!apiKey || !email || !password) {
      if (st) st.textContent = "กรุณากรอก Firebase Web API Key, อีเมลผู้ดูแล และรหัสผ่านให้ครบก่อนเข้าสู่ระบบครับ";
      return;
    }
    if (st) st.textContent = "กำลังยืนยันตัวตนกับ Firebase Authentication...";
    fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password, returnSecureToken: true })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, body: j }; });
    }).then(function (res) {
      if (passInp) passInp.value = "";
      if (!res.ok || !res.body || !res.body.idToken) {
        var code = (res.body && res.body.error && res.body.error.message) || "AUTH_FAILED";
        if (st) st.textContent = "เข้าสู่ระบบไม่สำเร็จ (" + code + ") ตรวจสอบ API Key อีเมล หรือรหัสผ่านใน Firebase Console";
        return;
      }
      adminAuthToken = res.body.idToken;
      adminAuthEmail = email;
      if (st) st.textContent = "ยืนยันตัวตน Firebase Auth สำเร็จแล้ว (" + email + ") โทเคนเก็บเฉพาะใน RAM และจะล้างอัตโนมัติเมื่อล็อกออกครับ";
      announceSR("เข้าสู่ระบบผู้ดูแลผ่าน Firebase Authentication สำเร็จแล้ว");
    }).catch(function () {
      if (st) st.textContent = "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ Firebase Authentication ได้ (ตรวจสอบอินเทอร์เน็ต)";
    });
  }

  function adminPushPlatformMeta(overrides, successMsg) {
    if (typeof window.__isAdminUnlocked === "function" && !window.__isAdminUnlocked()) {
      announceSR("กรุณาปลดล็อกรหัส PIN ผู้ดูแลระบบก่อนใช้งานส่วนนี้ครับ");
      return;
    }
    try {
      var ra = window.THRealAudio || window.ThaiHistoryRealAudio;
      if (ra && typeof ra.playRealSfx === "function") ra.playRealSfx("newmotd", { volume: 0.8 });
    } catch (_) {}
    var st = getEl("admin-liveops-status");
    window.ThaiHistoryEnsureSuperAdminSession({ interactive: true }).then(function (sess) {
      if (!sess || !sess.ok || !sess.token) {
        var msg = (sess && sess.message) || "กรุณาเข้าสู่ระบบผู้ดูแลสูงสุดด้วยบัญชี Google ก่อนบันทึกข้อมูลสาธารณะครับ";
        if (st) st.textContent = msg;
        announceSR(msg);
        return;
      }
      return fbGet("platform_meta", sess.token).then(function (cur) {
        cur = cur || {};
        if (Object.prototype.hasOwnProperty.call(cur, "auth")) delete cur.auth;
        var pubKey = getSavedApiKey();
        if (pubKey && !cur.publicWebApiKey) cur.publicWebApiKey = pubKey;
        Object.keys(overrides).forEach(function (k) {
          if (k !== "auth") cur[k] = overrides[k];
        });
        cur.updatedAt = Date.now();
        return fbPut("platform_meta", cur, sess.token).then(function () {
          if (st) st.textContent = successMsg;
          announceSR(successMsg);
        });
      });
    }).catch(function (err) {
      if (st) st.textContent = "บันทึกไม่สำเร็จ (" + ((err && err.message) || "unknown") + ") ตรวจสอบสิทธิ์ผู้ดูแลสูงสุดหรือกฎ Firebase";
    });
  }

  function adminLoadBugInbox() {
    if (typeof window.__isAdminUnlocked === "function" && !window.__isAdminUnlocked()) {
      announceSR("กรุณาปลดล็อกรหัส PIN ผู้ดูแลระบบก่อนดูรายงานระบบครับ");
      return;
    }
    var ul = getEl("admin-bug-inbox-list");
    if (!ul) return;
    fbGet("bug_reports").then(function (data) {
      if (!data) { ul.innerHTML = "<li>เยี่ยมมาก! ยังไม่มีรายงาน Error อัตโนมัติจากผู้เล่น</li>"; return; }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      ul.innerHTML = rows.slice(0, 10).map(function (r) {
        return "<li>" + escapeHtml(r.msg) + " (" + escapeHtml(r.src) + ":" + Number(r.line || 0) + ")</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>โหลดกล่องรายงาน Error ไม่สำเร็จ</li>";
    });
  }


  // =========================================================================
  // PRIVATE & PUBLIC GROUP ROOMS (v12.0 - Stored under duels/GRP_* in Firebase)
  // =========================================================================
  var GROUP_ERA_LABELS = {
    sukhothai: "สมัยสุโขทัย (พ.ศ. 1780-1981)",
    ayutthaya: "สมัยกรุงศรีอยุธยา (พ.ศ. 1893-2310)",
    thonburi: "สมัยกรุงธนบุรี (พ.ศ. 2310-2325)",
    rattanakosin_early: "สมัยรัตนโกสินทร์ ร.1 ถึง ร.5",
    modern_2569: "สมัยไทยยุคใหม่ถึงยุคปัจจุบัน"
  };
  var activeGroupRoom = null;
  var localGroupRoomsCache = {};

  function getGroupRoomKey(code) {
    return "GRP_" + String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function genGroupRoomCode() {
    if (typeof crypto === "undefined" || typeof crypto.getRandomValues !== "function") {
      throw new Error("WEB_CRYPTO_REQUIRED");
    }
    var bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    var hex = "";
    for (var i = 0; i < bytes.length; i++) {
      var h = bytes[i].toString(16).toUpperCase();
      hex += (h.length < 2 ? "0" + h : h);
    }
    return "GRP" + hex;
  }

  function isValidNewGroupCode(code) {
    return /^GRP[0-9A-F]{32}$/.test(String(code || "").trim().toUpperCase());
  }

  function isMemberSpectator(room, uid) {
    if (!room || !uid) return false;
    if (room.spectators && room.spectators[uid] === true) return true;
    if (room.members && room.members[uid] && room.members[uid].spectator === true) return true;
    return false;
  }

  function isRoomHostByUid(room, uid) {
    return Boolean(room && uid && room.hostUid && room.hostUid === uid);
  }

  function setMemberSpectatorStatus(targetUid, makeSpectator) {
    if (!activeGroupRoom || !targetUid || !isCurrentUserRoomHost()) {
      announceSR("เฉพาะหัวหน้าห้องเท่านั้นที่กำหนดสิทธิ์ผู้สังเกตการณ์ได้ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "host_only" });
    }
    if (targetUid === activeGroupRoom.hostUid) {
      announceSR("ไม่สามารถเปลี่ยนสถานะหัวหน้าห้องเป็นผู้สังเกตการณ์ได้ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "cannot_demote_host" });
    }
    var fbRoomKey = getGroupRoomKey(activeGroupRoom.code);
    var flag = Boolean(makeSpectator);
    activeGroupRoom.spectators = activeGroupRoom.spectators || {};
    activeGroupRoom.spectators[targetUid] = flag;
    if (activeGroupRoom.members && activeGroupRoom.members[targetUid]) {
      activeGroupRoom.members[targetUid].spectator = flag;
      if (flag) activeGroupRoom.members[targetUid].ready = false;
    }
    renderActiveGroupRoom();
    return fbPut("duels/" + fbRoomKey + "/spectators/" + targetUid, flag)
      .then(function () {
        var patchObj = flag ? { spectator: true, ready: false } : { spectator: false };
        return fbPatch("duels/" + fbRoomKey + "/members/" + targetUid, patchObj);
      })
      .then(function () {
        var mName = (activeGroupRoom.members && activeGroupRoom.members[targetUid] && activeGroupRoom.members[targetUid].name) || targetUid;
        announceSR(flag ? ("กำหนด " + mName + " เป็นผู้สังเกตการณ์เรียบร้อยแล้วครับ") : ("ยกเลิกสถานะผู้สังเกตการณ์ของ " + mName + " เรียบร้อยแล้วครับ"), "assertive");
        return { ok: true, spectator: flag };
      })
      .catch(function () {
        announceSR("อัปเดตสถานะผู้สังเกตการณ์บนเซิร์ฟเวอร์ไม่สำเร็จครับ", "assertive");
        return { ok: false, reason: "sync_failed" };
      });
  }

  function removeMemberFromRoom(targetUid) {
    if (!activeGroupRoom || !targetUid || !isCurrentUserRoomHost()) {
      announceSR("เฉพาะหัวหน้าห้องเท่านั้นที่นำสมาชิกออกจากห้องได้ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "host_only" });
    }
    if (targetUid === activeGroupRoom.hostUid) {
      announceSR("ไม่สามารถนำหัวหน้าห้องออกจากห้องด้วยปุ่มนี้ได้ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "cannot_remove_host" });
    }
    var fbRoomKey = getGroupRoomKey(activeGroupRoom.code);
    var mName = (activeGroupRoom.members && activeGroupRoom.members[targetUid] && activeGroupRoom.members[targetUid].name) || targetUid;
    var now = Date.now();
    if (activeGroupRoom.members && activeGroupRoom.members[targetUid]) {
      activeGroupRoom.members[targetUid].active = false;
      activeGroupRoom.members[targetUid].ready = false;
      activeGroupRoom.members[targetUid].removedByHostAt = now;
    }
    renderActiveGroupRoom();
    return fbPatch("duels/" + fbRoomKey + "/members/" + targetUid, { active: false, ready: false, removedByHostAt: now })
      .then(function () {
        announceSR("นำ " + mName + " ออกจากรายชื่อสมาชิกที่กำลังเล่นแล้วครับ (หากต้องการเพิกถอนการเข้าถึงรหัสเชิญเดิม แนะนำให้สร้างห้องใหม่และแจกรหัสใหม่)", "assertive");
        return { ok: true };
      })
      .catch(function () {
        announceSR("นำสมาชิกออกจากห้องบนเซิร์ฟเวอร์ไม่สำเร็จครับ", "assertive");
        return { ok: false, reason: "sync_failed" };
      });
  }

  function getPlayerAliasSafe() {
    var inp = getEl("online-player-alias");
    var v = inp && inp.value ? inp.value.trim() : "";
    return v || "นักเดินทางไทย";
  }

  function renderActiveGroupRoom() {
    if (activeGroupRoom && activeGroupRoom.code && groupRoomSyncedCode !== String(activeGroupRoom.code).trim().toUpperCase()) {
      startGroupRoomRealtimeSync(activeGroupRoom.code);
    }
    var box = getEl("online-active-group-room");
    var titleEl = getEl("online-group-room-title");
    var metaEl = getEl("online-group-room-meta");
    var memUl = getEl("online-group-members");
    var chatUl = getEl("online-group-chat-list");
    var readyBtn = getEl("btn-group-toggle-ready");
    if (!box) return;
    if (!activeGroupRoom) {
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    var r = activeGroupRoom;
    var eraLabel = GROUP_ERA_LABELS[r.era] || r.era;
    var privLabel = r.privacy === "public" ? "ห้องสาธารณะ" : "ห้องส่วนตัว (เข้าเฉพาะคนมีรหัส)";
    if (titleEl) titleEl.textContent = "ห้อง: " + r.name + " (รหัส " + r.code + ")";
    if (metaEl) metaEl.textContent = "ยุคสมัย: " + eraLabel + " | สถานะ: " + privLabel + " | หัวหน้าห้อง: " + r.host;

    var myUid = getCurrentAuthUid();
    var myName = getPlayerAliasSafe();
    var myReady = false;
    var amHost = isCurrentUserRoomHost();
    var amSpectator = Boolean(isCurrentSpectator || (myUid && isMemberSpectator(r, myUid)));
    if (myUid && isMemberSpectator(r, myUid)) isCurrentSpectator = true;
    if (memUl) {
      memUl.innerHTML = "";
      var members = r.members || {};
      Object.keys(members).forEach(function (k) {
        var m = members[k];
        if (!m) return;
        var memberUid = m.uid || k;
        var isActive = m.active !== false;
        var isHostReal = isRoomHostByUid(r, memberUid);
        var isSpecReal = isMemberSpectator(r, memberUid);
        if ((myUid && (k === myUid || m.uid === myUid)) || (!myUid && m.name === myName)) {
          myReady = !!m.ready;
        }
        var li = document.createElement("li");
        var span = document.createElement("span");
        span.textContent = m.name
          + (isHostReal ? " (หัวหน้าห้อง)" : "")
          + (isSpecReal ? " [ผู้สังเกตการณ์]" : "")
          + (!isActive ? " [ออกจากห้องแล้ว]" : (" - " + (m.ready ? "พร้อมเล่นแล้ว" : "รอเพื่อน"))) + " ";
        li.appendChild(span);
        if (amHost && isActive && !isHostReal && r.code !== "SOLOAI") {
          var btnSpec = document.createElement("button");
          btnSpec.type = "button";
          btnSpec.className = "btn";
          btnSpec.style.marginLeft = "6px";
          btnSpec.textContent = isSpecReal ? "ยกเลิกผู้สังเกตการณ์" : "กำหนดเป็นผู้สังเกตการณ์";
          btnSpec.setAttribute("aria-label", (isSpecReal ? "ยกเลิกสถานะผู้สังเกตการณ์ของ " : "กำหนด ") + m.name + (isSpecReal ? "" : " เป็นผู้สังเกตการณ์"));
          btnSpec.addEventListener("click", function () { setMemberSpectatorStatus(memberUid, !isSpecReal); });
          li.appendChild(btnSpec);

          var btnKick = document.createElement("button");
          btnKick.type = "button";
          btnKick.className = "btn";
          btnKick.style.marginLeft = "6px";
          btnKick.textContent = "นำออกจากห้อง";
          btnKick.setAttribute("aria-label", "นำ " + m.name + " ออกจากห้อง");
          btnKick.addEventListener("click", function () { removeMemberFromRoom(memberUid); });
          li.appendChild(btnKick);
        }
        memUl.appendChild(li);
      });
    }
    if (readyBtn) {
      if (amSpectator) {
        readyBtn.disabled = true;
        readyBtn.hidden = true;
        readyBtn.classList.add("hidden");
        readyBtn.textContent = "ผู้สังเกตการณ์ไม่ต้องกดพร้อมเล่น";
      } else {
        readyBtn.disabled = false;
        readyBtn.hidden = false;
        readyBtn.classList.remove("hidden");
        readyBtn.textContent = myReady ? "ยกเลิกสถานะพร้อม" : "กดพร้อมเล่น";
      }
    }

    if (chatUl) {
      chatUl.innerHTML = "";
      var msgs = getVisibleGroupChatMessages();
      if (!msgs.length) {
        var emptyLi = document.createElement("li");
        emptyLi.textContent = "ยังไม่มีข้อความในห้องนี้ เริ่มทักทายเพื่อนได้เลยครับ";
        chatUl.appendChild(emptyLi);
      } else {
        msgs.slice(-15).forEach(function (c) {
          var li = document.createElement("li");
          li.textContent = c.sender + ": " + c.text;
          chatUl.appendChild(li);
        });
        if (msgs.length > lastAnnouncedGroupChatCount) {
          var latest = msgs[msgs.length - 1];
          if (lastAnnouncedGroupChatCount > 0 && latest && latest.sender !== getPlayerAliasSafe()) {
            announceSR("ข้อความใหม่ในห้องจาก " + latest.sender + ": " + latest.text);
          }
          lastAnnouncedGroupChatCount = msgs.length;
        }
      }
    }
    renderCoopState();
  }

  function saveGroupRoomRemote(room) {
    if (!room || !room.code) return Promise.resolve(false);
    localGroupRoomsCache[room.code] = room;
    var fbKey = "duels/" + getGroupRoomKey(room.code);
    return fbPut(fbKey, room).catch(function () { return false; });
  }

  function createGroupRoom() {
    var nameInp = getEl("input-group-room-name");
    var eraSel = getEl("select-group-room-era");
    var privSel = getEl("select-group-room-privacy");
    var statusEl = getEl("online-group-room-status");

    var code;
    try {
      code = genGroupRoomCode();
    } catch (_) {
      var cryptoErr = "เบราว์เซอร์นี้ไม่รองรับ Web Crypto สำหรับสร้างรหัสเชิญห้องที่ปลอดภัยครับ";
      if (statusEl) statusEl.textContent = cryptoErr;
      announceSR(cryptoErr);
      return Promise.resolve(null);
    }
    var hostName = cleanText(getPlayerAliasSafe(), 40) || "นักเดินทางไทย";
    var roomName = cleanText((nameInp && nameInp.value.trim()) || ("ห้องของ " + hostName), 80);
    var era = (eraSel && eraSel.value) || "ayutthaya";
    var privacy = (privSel && privSel.value) || "private";
    var fbRoomKey = getGroupRoomKey(code);

    if (statusEl) statusEl.textContent = "กำลังสร้างห้อง '" + roomName + "' และเชื่อมต่อเซิร์ฟเวอร์...";

    return ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : "";
      var now = Date.now();
      var localUid = uid || ("local_" + getClientId());
      isCurrentSpectator = false;
      var room = {
        type: "group_room",
        code: code,
        name: roomName,
        era: era,
        visibility: privacy,
        privacy: privacy,
        passHash: "",
        host: hostName,
        hostUid: localUid,
        createdAt: now,
        lastActivity: now,
        members: {},
        chat: [{ sender: "ระบบห้องกลุ่ม", uid: localUid, text: hostName + " สร้างห้อง " + roomName + " (" + (GROUP_ERA_LABELS[era] || era) + ") เรียบร้อยแล้ว", ts: now }]
      };
      room.members[localUid] = { uid: localUid, name: hostName, isHost: true, ready: true, spectator: false, active: true, joinedAt: now };
      activeGroupRoom = room;
      localGroupRoomsCache[code] = room;
      renderActiveGroupRoom();

      if (!uid) {
        var offMsg0 = "สร้างห้อง '" + roomName + "' (รหัสเชิญ " + code + ") บนเครื่องนี้แล้ว แต่ยังไม่ได้ยืนยันตัวตนออนไลน์ครับ";
        if (statusEl) statusEl.textContent = offMsg0;
        announceSR(offMsg0);
        return room;
      }

      return fbPut("duels/" + fbRoomKey, room).then(function () {
        if (privacy === "public") {
          var pubSummary = {
            type: "group_room",
            code: code,
            name: roomName,
            era: era,
            visibility: "public",
            host: hostName,
            hostUid: uid,
            memberCount: 1,
            createdAt: now
          };
          return fbPut("public_rooms/" + fbRoomKey, pubSummary).catch(function () {});
        }
      }).then(function () {
        var msg = privacy === "private"
          ? ("สร้างห้องส่วนตัว '" + roomName + "' สำเร็จ! สร้างรหัสเชิญ 128 บิต (35 ตัวอักษร) เรียบร้อยแล้ว กดปุ่มคัดลอกรหัสเชิญเพื่อส่งให้เพื่อนได้เลย (ใครที่มีรหัสเชิญนี้สามารถเข้าห้องได้ครับ)")
          : ("สร้างห้องสาธารณะ '" + roomName + "' สำเร็จ! กดปุ่มคัดลอกรหัสเชิญเพื่อส่งให้เพื่อน หรือให้เพื่อนเลือกจากรายชื่อห้องสาธารณะได้เลยครับ");
        if (statusEl) statusEl.textContent = msg;
        announceSR(msg);
        return room;
      }).catch(function () {
        var offMsg = "สร้างห้อง '" + roomName + "' (รหัสเชิญ " + code + ") บนเครื่องนี้แล้ว แต่ยังไม่ได้ซิงก์ออนไลน์ (ตรวจสอบอินเทอร์เน็ตหรือเปิดยินยอมออนไลน์หากต้องการเล่นกับเพื่อน)";
        if (statusEl) statusEl.textContent = offMsg;
        announceSR(offMsg);
        return room;
      });
    });
  }

  var __joinInFlight = false;

  function joinGroupRoomByCode(codeArg, passArg, options) {
    var opts = options || {};
    var asSpectator = Boolean(opts.spectator);
    var codeInp = getEl("input-group-room-join-code");
    var passInp = getEl("input-group-room-join-pass");
    var statusEl = getEl("online-group-room-status");
    var rawCode = String(codeArg || (codeInp ? codeInp.value : "") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    var typedPass = String(passArg !== undefined ? passArg : (passInp ? passInp.value : "") || "").trim();

    if (!rawCode) {
      var err = "กรุณากรอกรหัสเชิญห้องก่อนกดเข้าร่วมครับ";
      if (statusEl) statusEl.textContent = err;
      announceSR(err);
      return Promise.resolve({ ok: false, reason: "empty_code" });
    }
    if (__joinInFlight) {
      return Promise.resolve({ ok: false, reason: "join_in_progress" });
    }
    __joinInFlight = true;

    function applyJoin(room) {
      if (!room || room.type !== "group_room") {
        var nf = "ไม่พบห้องตามรหัสเชิญนี้ กรุณาตรวจสอบรหัสเชิญ 35 ตัวอักษร (128 บิต) กับเพื่อนอีกครั้ง หรือให้หัวหน้าห้องสร้างห้องใหม่ในรุ่นปัจจุบันครับ";
        if (statusEl) statusEl.textContent = nf;
        announceSR(nf, "assertive");
        if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.focusElement("online-group-room-status", 40);
        return Promise.resolve({ ok: false, reason: "not_found" });
      }
      var expectedHash = room.passHash || (room.pass ? hashRoomPasscode(room.code, room.pass) : "");
      if (expectedHash && hashRoomPasscode(room.code, typedPass) !== expectedHash) {
        var wp = "รหัสผ่านห้องรุ่นเดิมไม่ถูกต้อง กรุณากรอกรหัสผ่านที่หัวหน้าห้องตั้งไว้ครับ";
        if (statusEl) statusEl.textContent = wp;
        announceSR(wp, "assertive");
        return Promise.resolve({ ok: false, reason: "bad_legacy_pass" });
      }
      var baseName = cleanText(getPlayerAliasSafe(), 24) || "นักเดินทางไทย";
      var fbRoomKey = getGroupRoomKey(room.code);
      return ensureAnonAuth().then(function (sess) {
        var uid = (sess && sess.localId) ? sess.localId : "";
        var effectiveUid = uid || ("local_" + getClientId());
        var prevMember = (room.members && room.members[effectiveUid]) ? room.members[effectiveUid] : null;
        var forcedSpec = Boolean(asSpectator || isMemberSpectator(room, effectiveUid));
        var displayName = forcedSpec && baseName.indexOf("(ผู้สังเกตการณ์)") === -1
          ? (baseName + " (ผู้สังเกตการณ์)").slice(0, 40)
          : baseName;
        isCurrentSpectator = forcedSpec;
        var memberObj = {
          uid: effectiveUid,
          name: displayName,
          isHost: isRoomHostByUid(room, effectiveUid),
          ready: forcedSpec ? false : Boolean(prevMember && prevMember.ready),
          spectator: forcedSpec,
          active: true,
          joinedAt: (prevMember && prevMember.joinedAt) ? prevMember.joinedAt : Date.now()
        };
        if (prevMember && prevMember.role) memberObj.role = prevMember.role;
        room.members = room.members || {};
        room.members[effectiveUid] = memberObj;
        room.chat = Array.isArray(room.chat) ? room.chat : [];
        var joinMsg = {
          sender: "ระบบห้องกลุ่ม",
          uid: effectiveUid,
          text: displayName + (forcedSpec ? " เข้าร่วมชมในฐานะผู้สังเกตการณ์แล้ว" : " เข้าร่วมห้องแล้ว"),
          ts: Date.now()
        };
        room.chat.push(joinMsg);
        activeGroupRoom = mergeGroupChatStream(room);
        localGroupRoomsCache[room.code] = activeGroupRoom;
        renderActiveGroupRoom();

        if (!uid) {
          var noAuthMsg = "เปิดห้อง '" + room.name + "' บนเครื่องนี้แล้ว แต่ยังไม่ได้ยืนยันตัวตนออนไลน์ครับ";
          if (statusEl) statusEl.textContent = noAuthMsg;
          announceSR(noAuthMsg);
          if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.focusElement("online-group-room-title", 40);
          return { ok: true, synced: false, room: activeGroupRoom, uid: effectiveUid, spectator: forcedSpec };
        }

        return fbPut("duels/" + fbRoomKey + "/members/" + uid, memberObj)
          .then(function () {
            return fbPost("duels_chat/" + fbRoomKey, joinMsg).catch(function () {});
          })
          .then(function () {
            return fbPut("duels/" + fbRoomKey + "/lastActivity", Date.now()).catch(function () {});
          })
          .then(function () {
            var okMsg = forcedSpec
              ? ("เข้าร่วมห้อง '" + room.name + "' ในโหมดผู้สังเกตการณ์เรียบร้อยแล้ว คุณสามารถติดตามสถานการณ์ หลักฐาน และแชทได้แบบเรียลไทม์ครับ")
              : ("เข้าร่วมห้อง '" + room.name + "' และซิงก์ออนไลน์เรียบร้อยแล้วครับ");
            if (statusEl) statusEl.textContent = okMsg;
            announceSR(okMsg);
            if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.focusElement("online-group-room-title", 40);
            return { ok: true, synced: true, room: activeGroupRoom, uid: uid, spectator: forcedSpec };
          })
          .catch(function () {
            var locMsg = "เปิดห้อง '" + room.name + "' บนเครื่องนี้แล้ว แต่ยังไม่สามารถซิงก์สมาชิกออนไลน์ได้";
            if (statusEl) statusEl.textContent = locMsg;
            announceSR(locMsg);
            return { ok: true, synced: false, room: activeGroupRoom, uid: uid, spectator: forcedSpec };
          });
      });
    }

    var p = localGroupRoomsCache[rawCode]
      ? applyJoin(localGroupRoomsCache[rawCode])
      : fbGet("duels/" + getGroupRoomKey(rawCode)).then(applyJoin).catch(function () {
          return applyJoin(localGroupRoomsCache[rawCode] || null);
        });
    return p.finally(function () { __joinInFlight = false; });
  }

  function refreshPublicGroupLobby() {
    var ul = getEl("online-public-rooms-list");
    if (!ul) return;
    ul.innerHTML = "<li>กำลังโหลดรายชื่อห้องสาธารณะ...</li>";
    function renderLobby(rooms) {
      ul.innerHTML = "";
      var pub = rooms.filter(function (r) { return r && r.type === "group_room" && (r.visibility === "public" || r.privacy === "public"); });
      if (!pub.length) {
        ul.innerHTML = "<li>ยังไม่มีห้องสาธารณะเปิดอยู่ คุณสามารถสร้างห้องใหม่แล้วชวนเพื่อนได้เลยครับ</li>";
        return;
      }
      pub.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      pub.slice(0, 10).forEach(function (r) {
        var li = document.createElement("li");
        var eraLabel = GROUP_ERA_LABELS[r.era] || r.era;
        var count = r.memberCount || (r.members ? Object.keys(r.members).length : 1);
        var span = document.createElement("span");
        span.textContent = r.name + " | รหัส: " + r.code + " | " + eraLabel + " | สมาชิก " + count + " คน ";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.textContent = "เข้าร่วมห้องนี้";
        btn.addEventListener("click", function () { joinGroupRoomByCode(r.code, ""); });
        li.appendChild(span);
        li.appendChild(btn);
        ul.appendChild(li);
      });
    }
    fbGet("public_rooms").then(function (data) {
      var list = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (k) {
          if (k.indexOf("GRP_") === 0 && data[k]) list.push(data[k]);
        });
      }
      Object.keys(localGroupRoomsCache).forEach(function (c) {
        if (!list.some(function (x) { return x.code === c; })) list.push(localGroupRoomsCache[c]);
      });
      renderLobby(list);
    }).catch(function () {
      renderLobby(Object.keys(localGroupRoomsCache).map(function (c) { return localGroupRoomsCache[c]; }));
    });
  }

  function safeFbKey(str) {
    return String(str || "player").replace(/[.#$\[\]\/]/g, "_").slice(0, 32);
  }

  var groupChatCursor = -1;
  var lastAnnouncedGroupChatCount = 0;

  function getBlockedSenders() {
    try { return JSON.parse(localStorage.getItem("th_blocked_senders_v12") || "[]"); } catch (e) { return []; }
  }
  function saveBlockedSenders(list) {
    try { localStorage.setItem("th_blocked_senders_v12", JSON.stringify(list)); } catch (e) {}
  }

  function getVisibleGroupChatMessages() {
    if (!activeGroupRoom) return [];
    var raw = Array.isArray(activeGroupRoom.chat) ? activeGroupRoom.chat : [];
    var blocked = getBlockedSenders();
    return raw.filter(function (c) { return c && blocked.indexOf(c.sender) === -1; });
  }

  function toggleGroupReady() {
    if (!activeGroupRoom) return Promise.resolve({ ok: false, reason: "no_room" });
    var roomCode = activeGroupRoom.code;
    return ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : "";
      if (!uid) throw new Error("AUTH_REQUIRED");
      activeGroupRoom.members = activeGroupRoom.members || {};
      var prev = activeGroupRoom.members[uid] || {};
      if (isCurrentSpectator || isMemberSpectator(activeGroupRoom, uid)) {
        announceSR("คุณอยู่ในโหมดผู้สังเกตการณ์ จึงไม่สามารถเปลี่ยนสถานะพร้อมเล่นได้ครับ", "assertive");
        return { ok: false, reason: "spectator_blocked" };
      }
      if (prev.active === false) {
        announceSR("คุณออกจากห้องนี้แล้ว กรุณาเข้าร่วมห้องใหม่ก่อนกดพร้อมเล่นครับ", "assertive");
        return { ok: false, reason: "inactive_member" };
      }
      var nextReady = !prev.ready;
      prev.ready = nextReady;
      activeGroupRoom.members[uid] = prev;
      renderActiveGroupRoom();
      return fbPatch("duels/" + getGroupRoomKey(roomCode) + "/members/" + uid, { ready: nextReady }).then(function () {
        announceSR(nextReady ? "เปลี่ยนสถานะเป็นพร้อมเล่นแล้วครับ" : "ยกเลิกสถานะพร้อมเล่นแล้วครับ");
        return { ok: true, ready: nextReady };
      });
    }).catch(function () {
      announceSR("เปลี่ยนสถานะพร้อมเล่นออนไลน์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อครับ");
      return { ok: false, reason: "sync_failed" };
    });
  }

  var __lastGroupChatSent = { text: "", ts: 0 };

  function sendGroupChat(customText) {
    if (!activeGroupRoom) return;
    var inp = getEl("input-group-chat-msg");
    var txt = customText !== undefined ? customText : (inp ? inp.value.trim() : "");
    if (!txt) return;
    txt = cleanText(txt, 160);
    var nowSend = Date.now();
    if (txt === __lastGroupChatSent.text && (nowSend - __lastGroupChatSent.ts) < 1500) {
      announceSR("ข้อความซ้ำกับที่เพิ่งส่ง กรุณารอสักครู่ครับ");
      return;
    }
    __lastGroupChatSent = { text: txt, ts: nowSend };
    if (inp && customText === undefined) inp.value = "";
    var fbRoomKey = getGroupRoomKey(activeGroupRoom.code);
    var connSt = getEl("group-chat-conn-status");
    if (connSt) connSt.textContent = "สถานะแชท: กำลังส่งข้อความ...";
    ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : getClientId();
      var entry = { sender: getPlayerAliasSafe(), uid: uid, text: txt, ts: Date.now() };
      activeGroupRoom.chat = Array.isArray(activeGroupRoom.chat) ? activeGroupRoom.chat : [];
      activeGroupRoom.chat.push(entry);
      groupChatCursor = activeGroupRoom.chat.length - 1;
      renderActiveGroupRoom();
      return fbPost("duels_chat/" + fbRoomKey, entry)
        .then(function () {
          return fbPut("duels/" + fbRoomKey + "/lastActivity", Date.now()).catch(function () {});
        });
    }).then(function () {
      if (connSt) connSt.textContent = "สถานะแชท: ส่งข้อความสำเร็จ (เชื่อมต่อปกติ)";
      announceSR("ส่งข้อความในห้องเรียบร้อยแล้วครับ");
    }).catch(function () {
      if (connSt) connSt.textContent = "สถานะแชท: กำลังรอเชื่อมต่อเซิร์ฟเวอร์ออนไลน์";
      announceSR("บันทึกข้อความในเครื่องแล้ว แต่ยังไม่สามารถส่งออนไลน์ได้ครับ");
    });
    renderActiveGroupRoom();
  }

  // === Inclusive Co-op Engine (Blind & Sighted Equal Shared Mission) ===
  var COOP_SCENARIOS = {
    ayutthaya_flood: {
      title: "ฟื้นฟูชุมชนหลังน้ำท่วมใหญ่สมัยอยุธยา (พ.ศ. 2250)",
      stages: [
        {
          title: "ด่าน 1: จัดสรรเสบียงและพื้นที่พักพิงร่วมกัน",
          situation: "น้ำเหนือหลากท่วมย่านการค้ารอบเกาะเมือง 3 วันติดต่อกัน เหลือเสบียงกลาง 60 ส่วน และมีชาวบ้านกว่า 200 ครัวเรือนต้องการที่พักพิงและข้อมูลข่าวสาร",
          evidence: {
            event: "อุทกภัยและการบริหารจัดการน้ำรอบเกาะเมืองอยุธยา",
            period: "ช่วงปลายสมัยอยุธยา (ราว พ.ศ. 2250)",
            sourceType: "หลักฐานชั้นต้นและชั้นรอง (พระราชพงศาวดารกรุงศรีอยุธยา และจดหมายเหตุลาลูแบร์)",
            author: "กรมศิลปากร และสำนักวรรณกรรมและประวัติศาสตร์",
            ref: "คลังเอกสารดิจิทัล หอสมุดแห่งชาติ (nlt.go.th)",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: อยุธยามีระบบคลองและเรือนใต้ถุนสูงรับน้ำหลาก | การตีความ: ชุมชนพึ่งพาการสื่อสารผ่านเสียงกลองและเรือสัญจรร่วมกัน"
          },
          choices: [
            { id: "a", label: "ตั้งศูนย์กระจายเสบียงที่วัดบนที่ดอน พร้อมประกาศเสียงกลองและคนเดินข่าวทุกหมู่บ้าน", supplies: -10, morale: 15, community: 15 },
            { id: "b", label: "เก็บเสบียงไว้เฉพาะท่าเรือหลักและรอจนระดับน้ำลดเอง", supplies: 5, morale: -12, community: -10 },
            { id: "c", label: "ระดมเรือชาวบ้านทุกกลุ่มช่วยกันลำเลียงทั้งอาหาร ยา และผู้สูงอายุ-ผู้พิการก่อน", supplies: -8, morale: 18, community: 18 }
          ]
        },
        {
          title: "ด่าน 2: ตรวจสอบข่าวลือและจัดระเบียบการค้าชั่วคราว",
          situation: "มีข่าวลือว่าพ่อค้ากักตุนข้าวสารจนราคาพุ่งสูง ทีมต้องช่วยกันตรวจสอบข้อเท็จจริงและหาทางออกที่เป็นธรรม",
          evidence: {
            event: "ระบบฉางหลวงและการควบคุมราคาข้าวสมัยอยุธยา",
            period: "สมัยอยุธยาตอนกลางถึงตอนปลาย",
            sourceType: "หลักฐานชั้นต้น (กฎหมายตราสามดวง หมวดลักษณะเบ็ดเสร็จ)",
            author: "กรมศิลปากร",
            ref: "ฐานข้อมูลกฎหมายตราสามดวงและเอกสารโบราณไทย",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: มีระบบคลังฉางหลวงและบทลงโทษการกักตุนในยามขาดแคลน | ข้อถกเถียง: ระดับการบังคับใช้จริงในหัวเมืองชั้นนอกยังมีการศึกษาต่อ"
          },
          choices: [
            { id: "a", label: "ตรวจนับยุ้งฉางจริงร่วมกับตัวแทนชาวบ้านและเปิดตลาดแลกเปลี่ยนราคายุติธรรม", supplies: 12, morale: 14, community: 16 },
            { id: "b", label: "ประกาศห้ามซื้อขายทุกชนิดทันทีโดยไม่ตรวจข้อมูล", supplies: -5, morale: -10, community: -8 },
            { id: "c", label: "เจรจาพ่อค้าให้ปล่อยข้าวราคาทุนแลกกับการลดอากรท่าเรือหลังน้ำลด", supplies: 15, morale: 12, community: 14 }
          ]
        },
        {
          title: "ด่าน 3: วางแผนป้องกันและบันทึกบทเรียนให้คนรุ่นหลัง",
          situation: "ระดับน้ำเริ่มลดลง ทีมต้องตัดสินใจแนวทางฟื้นฟูระยะยาวและส่งต่อความรู้ให้คนทั้งชุมชนเข้าถึงได้เท่าเทียม",
          evidence: {
            event: "ภูมิปัญญาการปรับตัวกับสายน้ำของชุมชนลุ่มแม่น้ำเจ้าพระยา",
            period: "สมัยอยุธยาถึงรัตนโกสินทร์",
            sourceType: "หลักฐานชั้นรอง (งานวิจัยประวัติศาสตร์สิ่งแวดล้อมและชุมชน)",
            author: "สถาบันไทยคดีศึกษา มหาวิทยาลัยธรรมศาสตร์",
            ref: "คลังความรู้ไทยคดีศึกษา",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: ชุมชนสร้างระบบขุดลอกคลองและเกื้อกูลกันหลังฤดูน้ำหลาก"
          },
          choices: [
            { id: "a", label: "จัดทำแผนขุดลอกคูคลองร่วมกันและถ่ายทอดบทเรียนทั้งแบบบันทึกและคำบอกเล่า", supplies: 10, morale: 16, community: 20 },
            { id: "b", label: "ซ่อมเฉพาะประตูเมืองชั้นในและปล่อยหมู่บ้านรอบนอกจัดการเอง", supplies: 8, morale: -10, community: -12 }
          ]
        }
      ]
    },
    thonburi_trade: {
      title: "เจรจาการค้าและป้องกันเมืองท่าสมัยธนบุรี (พ.ศ. 2314)",
      stages: [
        {
          title: "ด่าน 1: จัดหาข้าวสารและเปิดเส้นทางสำเภา",
          situation: "หลังสถาปนากรุงธนบุรี เมืองท่าต้องการทั้งเสบียงอาหารและรายได้จากการค้าสำเภาเพื่อฟื้นฟูบ้านเมืองอย่างเร่งด่วน",
          evidence: {
            event: "การฟื้นฟูเศรษฐกิจและการค้าสำเภาสมัยกรุงธนบุรี",
            period: "พ.ศ. 2310–2325",
            sourceType: "หลักฐานชั้นต้นและชั้นรอง (พระราชพงศาวดารกรุงธนบุรี และจดหมายเหตุจีน)",
            author: "กรมศิลปากร",
            ref: "หอสมุดแห่งชาติ และสารานุกรมไทยสำหรับเยาวชน",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: สมเด็จพระเจ้าตากสินทรงส่งเสริมการค้าสำเภากับจีนและซื้อข้าวแจกจ่ายราษฎร"
          },
          choices: [
            { id: "a", label: "ส่งคณะทูตและพ่อค้าเจรจาซื้อข้าวพร้อมเปิดตลาดแลกเปลี่ยนสินค้าป่า", supplies: 16, morale: 14, community: 14 },
            { id: "b", label: "เก็บภาษีราษฎรเพิ่มทันทีเพื่อซื้ออาวุธอย่างเดียว", supplies: -10, morale: -15, community: -12 }
          ]
        },
        {
          title: "ด่าน 2: วางแผนระบบสื่อสารเตือนภัยสองฝั่งแม่น้ำ",
          situation: "เมืองธนบุรีมีแม่น้ำเจ้าพระยาผ่ากลาง ทีมต้องออกแบบระบบส่งสัญญาณและข่าวสารให้ทุกป้อมและทุกชุมชนรับรู้พร้อมกัน",
          evidence: {
            event: "ผังเมืองธนบุรีและป้อมวิไชยประสิทธิ์",
            period: "พ.ศ. 2310–2325",
            sourceType: "หลักฐานชั้นต้น (โบราณสถานป้อมวิไชยประสิทธิ์และแผนที่โบราณ)",
            author: "กรมศิลปากร",
            ref: "ฐานข้อมูลโบราณสถาน กรมศิลปากร",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: ธนบุรีใช้แม่น้ำเจ้าพระยาเป็นเส้นทางคมนาคมและยุทธศาสตร์หลัก"
          },
          choices: [
            { id: "a", label: "ใช้ทั้งสัญญาณเสียงกลอง-ระฆังและสัญญาณธง-ไฟควบคู่กันเพื่อให้ทุกคนรับรู้ได้ครบ", supplies: -5, morale: 16, community: 18 },
            { id: "b", label: "ใช้เฉพาะสัญญาณธงบนหอคอยเพียงอย่างเดียว", supplies: 0, morale: -6, community: -8 }
          ]
        },
        {
          title: "ด่าน 3: สร้างความเชื่อมั่นให้ชาวบ้านหลายชาติพันธุ์",
          situation: "ย่านกุฎีจีนและชุมชนรอบกรุงธนบุรีมีความหลากหลายทางศาสนาและวัฒนธรรม ทีมต้องร่วมกันวางกติกาอยู่ร่วมกันอย่างสงบ",
          evidence: {
            event: "ชุมชนพหุวัฒนธรรมฝั่งธนบุรี (ไทย จีน มอญ โปรตุเกส มุสลิม)",
            period: "พ.ศ. 2310–2325",
            sourceType: "หลักฐานชั้นรองและหลักฐานชุมชน (พิพิธภัณฑ์บ้านกุฎีจีนและเอกสารท้องถิ่น)",
            author: "ศูนย์มานุษยวิทยาสิรินธร (องค์การมหาชน)",
            ref: "ฐานข้อมูลชุมชนและชาติพันธุ์ ศูนย์มานุษยวิทยาสิรินธร",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: ชุมชนหลากวัฒนธรรมได้รับพระราชทานที่ดินตั้งถิ่นฐานริมแม่น้ำเจ้าพระยา"
          },
          choices: [
            { id: "a", label: "ตั้งสภาตัวแทนทุกชุมชนเพื่อแบ่งปันทรัพยากรและเคารพวัฒนธรรมของกันและกัน", supplies: 10, morale: 18, community: 20 },
            { id: "b", label: "จำกัดสิทธิการค้าไว้เฉพาะกลุ่มเดียว", supplies: 5, morale: -14, community: -14 }
          ]
        }
      ]
    },
    modern_inclusive_2569: {
      title: "วางแผนสร้างสื่อและชุมชนการเรียนรู้เท่าเทียมยุคปัจจุบัน",
      stages: [
        {
          title: "ด่าน 1: ออกแบบห้องเรียนประวัติศาสตร์ที่ทุกคนเข้าถึงได้",
          situation: "โรงเรียนมีทั้งนักเรียนตาบอด นักเรียนสายตาเลือนราง และนักเรียนตาดี ทีมต้องวางแผนสื่อการสอนสำหรับคาบเรียน 50 นาที",
          evidence: {
            event: "การจัดการศึกษาเรียนรวมและมาตรฐานการเข้าถึงสื่อดิจิทัล",
            period: "พ.ศ. 2550–ปัจจุบัน",
            sourceType: "หลักฐานชั้นต้น (พ.ร.บ.ส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ พ.ศ. 2550 และมาตรฐาน WCAG 2.2)",
            author: "กรมส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ และ W3C",
            ref: "ราชกิจจานุเบกษา และ w3.org/TR/WCAG22/",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: มาตรฐาน WCAG 2.2 กำหนดให้สื่อดิจิทัลเข้าถึงได้ทั้งทางสายตา แป้นพิมพ์ และโปรแกรมอ่านหน้าจอ"
          },
          choices: [
            { id: "a", label: "สร้างสื่อแบบ Dual Interface ให้ทุกคนใช้ข้อมูลชุดเดียวกันทั้งภาพ ข้อความ และเสียงบรรยาย", supplies: -5, morale: 20, community: 20 },
            { id: "b", label: "แยกนักเรียนตาบอดไปฟังไฟล์เสียงต่างหากโดยไม่ต้องทำกิจกรรมกลุ่ม", supplies: 5, morale: -15, community: -15 }
          ]
        },
        {
          title: "ด่าน 2: ตรวจสอบข้อมูลประวัติศาสตร์บนสื่อออนไลน์",
          situation: "มีโพสต์ไวรัลอ้างเหตุการณ์ประวัติศาสตร์โดยไม่ระบุแหล่งที่มา ทีมต้องช่วยกันตรวจสอบหลักฐานก่อนนำไปใช้สอน",
          evidence: {
            event: "หลักวิธีทางประวัติศาสตร์และการรู้เท่าทันสื่อดิจิทัล",
            period: "ยุคปัจจุบัน",
            sourceType: "หลักฐานชั้นรอง (หลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน กลุ่มสาระสังคมศึกษาฯ)",
            author: "สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน (สพฐ.)",
            ref: "หลักสูตรแกนกลาง สพฐ.",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: การตรวจสอบหลักฐานชั้นต้นและเทียบเคียงหลายแหล่งเป็นหัวใจของวิธีการทางประวัติศาสตร์"
          },
          choices: [
            { id: "a", label: "ตรวจสอบย้อนกลับกับหอสมุดแห่งชาติและแยกข้อเท็จจริงออกจากการตีความอย่างชัดเจน", supplies: 10, morale: 16, community: 18 },
            { id: "b", label: "แชร์ต่อทันทีเพราะมียอดถูกใจสูง", supplies: 0, morale: -12, community: -14 }
          ]
        },
        {
          title: "ด่าน 3: สรุปผลงานและเปิดพื้นที่ให้ทุกคนเป็นผู้นำ",
          situation: "ถึงเวลาจัดนิทรรศการประวัติศาสตร์ชุมชน ทีมต้องแบ่งบทบาทและจัดระบบนำเสนอให้ทุกคนมีส่วนร่วมเท่าเทียม",
          evidence: {
            event: "แนวคิดการออกแบบเพื่อทุกคน (Universal Design for Learning 3.0)",
            period: "พ.ศ. 2567–ปัจจุบัน",
            sourceType: "หลักฐานชั้นต้น (CAST UDL Guidelines 3.0)",
            author: "CAST (Center for Applied Special Technology)",
            ref: "udlguidelines.cast.org",
            verified: "18 ธันวาคม 2569 | ข้อเท็จจริง: UDL 3.0 เน้นการลดอุปสรรคในการเรียนรู้และเปิดทางเลือกการแสดงออกที่หลากหลาย"
          },
          choices: [
            { id: "a", label: "จัดนิทรรศการที่มีทั้งสื่อสัมผัส อักษรเบรลล์ คิวอาร์เสียงบรรยาย และบอร์ดภาพ พร้อมผลัดกันเป็นวิทยากรทุกคน", supplies: 10, morale: 20, community: 22 },
            { id: "b", label: "ให้เฉพาะคนตาดีเป็นผู้นำเสนอหน้าเวที", supplies: 0, morale: -16, community: -16 }
          ]
        }
      ]
    }
  };

  var COOP_ROLE_LABELS = {
    analyst: "ผู้วิเคราะห์หลักฐาน",
    planner: "ผู้วางแผนทรัพยากร",
    diplomat: "ผู้เจรจาชุมชน",
    coordinator: "ผู้ประสานงานทีม"
  };

  function renderCoopState() {
    var stageBox = getEl("coop-stage-box");
    var resEl = getEl("coop-resources-display");
    var stMsg = getEl("coop-status-msg");
    if (!activeGroupRoom || !activeGroupRoom.coop) {
      if (stageBox) stageBox.classList.add("hidden");
      if (resEl) resEl.textContent = "ยังไม่ได้เริ่มภารกิจร่วมมือ กดปุ่ม 'เริ่มภารกิจร่วมมือของห้อง' เพื่อเล่นพร้อมเพื่อนได้เลยครับ";
      return;
    }
    var coop = activeGroupRoom.coop;
    var sc = COOP_SCENARIOS[coop.scenarioId] || COOP_SCENARIOS.ayutthaya_flood;
    if (resEl) {
      resEl.textContent = "ทรัพยากรทีม | เสบียง: " + coop.supplies + " | ขวัญกำลังใจ: " + coop.morale + " | พลังชุมชน: " + coop.community + " | ด่านที่ " + Math.min(coop.stageIdx + 1, sc.stages.length) + "/" + sc.stages.length;
    }
    if (coop.completed) {
      if (stageBox) stageBox.classList.add("hidden");
      if (stMsg) stMsg.textContent = "ภารกิจร่วมมือ '" + sc.title + "' สำเร็จแล้ว! คะแนนทีมรวม: " + (coop.supplies + coop.morale + coop.community) + " (สมาชิกทุกคนได้รับคะแนนเท่าเทียมกัน)";
      return;
    }
    var stage = sc.stages[coop.stageIdx];
    if (!stage || !stageBox) return;
    stageBox.classList.remove("hidden");
    var tEl = getEl("coop-stage-title");
    var sitEl = getEl("coop-stage-situation");
    var evEl = getEl("coop-stage-evidence");
    var chEl = getEl("coop-choices-container");
    var vEl = getEl("coop-votes-summary");
    if (tEl) tEl.textContent = sc.title + " — " + stage.title;
    if (sitEl) sitEl.textContent = stage.situation;
    if (evEl && stage.evidence) {
      var ev = stage.evidence;
      evEl.innerHTML = "";
      var lines = [
        "หลักฐานกำกับ 6 รายการ:",
        "ชื่อเหตุการณ์: " + ev.event,
        "ช่วงเวลา: " + ev.period,
        "ประเภทหลักฐาน: " + ev.sourceType,
        "ผู้แต่ง/หน่วยงาน: " + ev.author,
        "แหล่งอ้างอิงตรวจสอบได้: " + ev.ref,
        "วันที่ตรวจสอบล่าสุดและข้อสังเกต: " + ev.verified
      ];
      lines.forEach(function (line, idx) {
        var p = document.createElement("p");
        p.style.margin = idx === 0 ? "0 0 4px 0" : "2px 0";
        if (idx === 0) p.style.fontWeight = "700";
        p.textContent = line;
        evEl.appendChild(p);
      });
    }
    if (chEl) {
      chEl.innerHTML = "";
      var myKey = getCurrentAuthUid() || safeFbKey(getPlayerAliasSafe());
      var votes = coop.votes || {};
      var myVote = votes[myKey] ? votes[myKey].choiceId : "";
      var amSpecNow = Boolean(isCurrentSpectator || (myKey && isMemberSpectator(activeGroupRoom, myKey)));
      var myRecNow = (myKey && activeGroupRoom.members) ? activeGroupRoom.members[myKey] : null;
      var amInactiveNow = Boolean(myRecNow && myRecNow.active === false);
      stage.choices.forEach(function (c, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn" + (myVote === c.id ? " btn-primary" : "");
        btn.textContent = (idx + 1) + ". " + c.label + (myVote === c.id ? " (คุณเลือกข้อนี้)" : "") + (amSpecNow ? " [ดูเท่านั้น: ผู้สังเกตการณ์]" : "");
        btn.setAttribute("aria-pressed", myVote === c.id ? "true" : "false");
        if (amSpecNow || amInactiveNow) btn.disabled = true;
        btn.addEventListener("click", function () { castCoopVote(c.id, c.label); });
        chEl.appendChild(btn);
      });
    }
    if (vEl) {
      var votesObj = coop.votes || {};
      var vKeys = Object.keys(votesObj);
      if (!vKeys.length) {
        vEl.textContent = "ยังไม่มีสมาชิกโหวตในด่านนี้ เชิญทุกคนเลือกทางเลือกด้านบนได้เลยครับ";
      } else {
        var summary = vKeys.map(function (k) {
          var v = votesObj[k];
          return (v.name || k) + " (" + (COOP_ROLE_LABELS[v.role] || "สมาชิก") + ") เลือกข้อ " + String(v.choiceId || "").toUpperCase();
        }).join(" | ");
        vEl.textContent = "ผลโหวตปัจจุบัน (" + vKeys.length + " คน): " + summary;
      }
    }
  }

  var isCurrentSpectator = false;

  function joinGroupRoomAsSpectator(codeArg, passArg) {
    var codeInp = getEl("input-group-room-join-code");
    var passInp = getEl("input-group-room-join-pass");
    var rawCode = String(codeArg !== undefined ? codeArg : ((codeInp ? codeInp.value : "") || "")).trim().toUpperCase();
    var typedPass = String(passArg !== undefined ? passArg : ((passInp ? passInp.value : "") || "")).trim();
    return joinGroupRoomByCode(rawCode, typedPass, { spectator: true });
  }

  function startOfflineAiCoopMission() {
    if (!activeGroupRoom) {
      var hostName = getPlayerAliasSafe();
      activeGroupRoom = {
        type: "group_room",
        code: "SOLOAI",
        name: "ห้องฝึกภารกิจร่วมมือออนไลน์ (พร้อมเพื่อนร่วมทีมจำลอง)",
        era: "ayutthaya",
        privacy: "private",
        host: hostName,
        createdAt: Date.now(),
        members: {},
        chat: [{ sender: "ระบบภารกิจร่วมมือ", text: "เริ่มโหมดฝึกภารกิจร่วมมือออนไลน์พร้อมเพื่อนร่วมทีมจำลอง 2 คน (แม่หญิงพิกุล และ นายมั่น)" }]
      };
      activeGroupRoom.members[safeFbKey(hostName)] = { name: hostName, isHost: true, ready: true };
      activeGroupRoom.members.ai_pikul = { name: "แม่หญิงพิกุล (ผู้วางแผนทรัพยากร - ทีมจำลอง)", isHost: false, ready: true };
      activeGroupRoom.members.ai_man = { name: "นายมั่น (ผู้เจรจาชุมชน - ทีมจำลอง)", isHost: false, ready: true };
    }
    isCurrentSpectator = false;
    var scSel = getEl("select-coop-scenario");
    var scId = scSel ? scSel.value : "ayutthaya_flood";
    var sc = COOP_SCENARIOS[scId] || COOP_SCENARIOS.ayutthaya_flood;
    var firstChoices = sc.stages[0].choices;
    var aiChoice1 = firstChoices[0] ? firstChoices[0].id : "a";
    var aiChoice2 = firstChoices[firstChoices.length - 1] ? firstChoices[firstChoices.length - 1].id : aiChoice1;
    activeGroupRoom.coop = {
      scenarioId: scId,
      stageIdx: 0,
      supplies: 60,
      morale: 60,
      community: 60,
      offlineAi: true,
      votes: {
        ai_pikul: { name: "แม่หญิงพิกุล", role: "planner", choiceId: aiChoice1, ts: Date.now() },
        ai_man: { name: "นายมั่น", role: "diplomat", choiceId: aiChoice2, ts: Date.now() }
      },
      completed: false,
      updatedAt: Date.now()
    };
    activeGroupRoom.chat.push({ sender: "แม่หญิงพิกุล", text: "ฉันดูทรัพยากรแล้ว ขอเสนอข้อ " + aiChoice1.toUpperCase() + " เพื่อรักษาความสมดุลเสบียงค่ะ" });
    activeGroupRoom.chat.push({ sender: "นายมั่น", text: "ส่วนผมขอเสนอข้อ " + aiChoice2.toUpperCase() + " เพื่อให้ชุมชนมีส่วนร่วมมากที่สุด แล้วคุณเห็นว่าอย่างไรครับ" });
    renderActiveGroupRoom();
    renderCoopState();
    var msg = "เริ่มภารกิจร่วมมือออนไลน์ '" + sc.title + "' กับแม่หญิงพิกุลและนายมั่นแล้ว เชิญเลือกเสียงโหวตของคุณได้เลยครับ";
    var stMsg = getEl("coop-status-msg");
    if (stMsg) stMsg.textContent = msg;
    announceSR(msg, "assertive");
  }

  function isCurrentUserRoomHost() {
    if (!activeGroupRoom) return false;
    if (activeGroupRoom.code === "SOLOAI") return true;
    var uid = getCurrentAuthUid();
    if (uid && activeGroupRoom.hostUid) return activeGroupRoom.hostUid === uid;
    return activeGroupRoom.host === getPlayerAliasSafe();
  }

  function startCoopMission() {
    if (!activeGroupRoom) return;
    if (isCurrentSpectator || !isCurrentUserRoomHost()) {
      var denyMsg = "เฉพาะหัวหน้าห้องเท่านั้นที่เริ่มภารกิจร่วมมือของห้องได้ครับ";
      var stDeny = getEl("coop-status-msg");
      if (stDeny) stDeny.textContent = denyMsg;
      announceSR(denyMsg, "assertive");
      return;
    }
    var scSel = getEl("select-coop-scenario");
    var scId = scSel ? scSel.value : "ayutthaya_flood";
    var sc = COOP_SCENARIOS[scId] || COOP_SCENARIOS.ayutthaya_flood;
    var coop = {
      scenarioId: scId,
      stageIdx: 0,
      supplies: 60,
      morale: 60,
      community: 60,
      votes: {},
      completed: false,
      updatedAt: Date.now()
    };
    activeGroupRoom.coop = coop;
    fbPatch("duels/" + getGroupRoomKey(activeGroupRoom.code), { coop: coop, lastActivity: Date.now() }).catch(function () {});
    renderCoopState();
    var msg = "เริ่มภารกิจร่วมมือ '" + sc.title + "' แล้ว ทุกคนเห็นข้อมูลและร่วมโหวตได้เท่าเทียมกันครับ";
    var stMsg = getEl("coop-status-msg");
    if (stMsg) stMsg.textContent = msg;
    announceSR(msg, "assertive");
  }

  function castCoopVote(choiceId, choiceLabel) {
    if (!activeGroupRoom || !activeGroupRoom.coop) return Promise.resolve({ ok: false, reason: "no_coop" });
    var curUid = getCurrentAuthUid();
    var memberRec = (curUid && activeGroupRoom.members) ? activeGroupRoom.members[curUid] : null;
    if (isCurrentSpectator || isMemberSpectator(activeGroupRoom, curUid)) {
      announceSR("คุณอยู่ในโหมดผู้สังเกตการณ์ สามารถติดตามผลโหวตและหลักฐานได้โดยไม่เปลี่ยนคะแนนโหวตของทีมครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "spectator_blocked" });
    }
    if (memberRec && memberRec.active === false) {
      announceSR("คุณออกจากห้องนี้แล้ว จึงไม่สามารถส่งเสียงโหวตได้ครับ", "assertive");
      return Promise.resolve({ ok: false, reason: "inactive_member" });
    }
    var myName = cleanText(getPlayerAliasSafe(), 40) || "นักเดินทางไทย";
    var roleSel = getEl("select-coop-role");
    var myRole = roleSel ? roleSel.value : "analyst";
    if (activeGroupRoom.code === "SOLOAI") {
      var localKey = curUid || safeFbKey(myName);
      activeGroupRoom.coop.votes = activeGroupRoom.coop.votes || {};
      activeGroupRoom.coop.votes[localKey] = { uid: localKey, name: myName, role: myRole, choiceId: choiceId, ts: Date.now() };
      renderCoopState();
      announceSR("บันทึกเสียงโหวตของคุณในบทบาท" + (COOP_ROLE_LABELS[myRole] || "สมาชิก") + " สำหรับทางเลือก " + choiceLabel + " เรียบร้อยแล้ว");
      return Promise.resolve({ ok: true, uid: localKey });
    }
    return ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : "";
      if (!uid) throw new Error("AUTH_REQUIRED");
      activeGroupRoom.coop.votes = activeGroupRoom.coop.votes || {};
      var voteObj = { uid: uid, name: myName, role: myRole, choiceId: String(choiceId || "").slice(0, 16), ts: Date.now() };
      activeGroupRoom.coop.votes[uid] = voteObj;
      renderCoopState();
      return fbPut("duels/" + getGroupRoomKey(activeGroupRoom.code) + "/coop/votes/" + uid, voteObj).then(function () {
        announceSR("บันทึกเสียงโหวตของคุณในบทบาท" + (COOP_ROLE_LABELS[myRole] || "สมาชิก") + " สำหรับทางเลือก " + choiceLabel + " เรียบร้อยแล้ว");
        return { ok: true, uid: uid };
      });
    }).catch(function () {
      announceSR("บันทึกเสียงโหวตออนไลน์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อครับ");
      return { ok: false, reason: "sync_failed" };
    });
  }

  function resolveCoopStage() {
    if (!activeGroupRoom || !activeGroupRoom.coop || activeGroupRoom.coop.completed) return false;
    if (isCurrentSpectator || !isCurrentUserRoomHost()) {
      var denyMsg = "เฉพาะหัวหน้าห้องเท่านั้นที่สรุปมติและเดินหน้าด่านถัดไปได้ครับ";
      var stDeny = getEl("coop-status-msg");
      if (stDeny) stDeny.textContent = denyMsg;
      announceSR(denyMsg, "assertive");
      return false;
    }
    var coop = activeGroupRoom.coop;
    var sc = COOP_SCENARIOS[coop.scenarioId] || COOP_SCENARIOS.ayutthaya_flood;
    var stage = sc.stages[coop.stageIdx];
    if (!stage) return;
    var votes = coop.votes || {};
    var counts = {};
    Object.keys(votes).forEach(function (k) {
      var cid = votes[k] && votes[k].choiceId;
      if (cid) counts[cid] = (counts[cid] || 0) + 1;
    });
    var bestChoice = stage.choices[0];
    var bestCount = -1;
    stage.choices.forEach(function (c) {
      var ct = counts[c.id] || 0;
      if (ct > bestCount) { bestCount = ct; bestChoice = c; }
    });
    coop.supplies = Math.max(0, Math.min(100, (coop.supplies || 60) + (bestChoice.supplies || 0)));
    coop.morale = Math.max(0, Math.min(100, (coop.morale || 60) + (bestChoice.morale || 0)));
    coop.community = Math.max(0, Math.min(100, (coop.community || 60) + (bestChoice.community || 0)));
    coop.stageIdx = (coop.stageIdx || 0) + 1;
    coop.votes = {};
    coop.updatedAt = Date.now();
    if (coop.stageIdx >= sc.stages.length) {
      coop.completed = true;
      try {
        var prevStats = JSON.parse(localStorage.getItem("th_coop_stats_v12_1") || "{}");
        prevStats.completedCount = (prevStats.completedCount || 0) + 1;
        prevStats.lastScenario = coop.scenarioId;
        prevStats.lastScore = coop.supplies + coop.morale + coop.community;
        prevStats.updatedAt = Date.now();
        localStorage.setItem("th_coop_stats_v12_1", JSON.stringify(prevStats));
      } catch (e) {}
    }
    fbPatch("duels/" + getGroupRoomKey(activeGroupRoom.code), { coop: coop, lastActivity: Date.now() }).catch(function () {});
    renderCoopState();
    var msg = coop.completed
      ? ("สรุปมติทีมเลือก: " + bestChoice.label + " — ผ่านภารกิจร่วมมือครบทุกด่านแล้ว! คะแนนทีมรวม " + (coop.supplies + coop.morale + coop.community))
      : ("สรุปมติทีมเลือก: " + bestChoice.label + " — เดินหน้าเข้าสู่ด่านที่ " + (coop.stageIdx + 1) + " แล้วครับ");
    var stMsg = getEl("coop-status-msg");
    if (stMsg) stMsg.textContent = msg;
    announceSR(msg, "assertive");
  }

  // =========================================================================
  // v12.5 REAL-TIME GROUP ROOM SYNC (EventSource SSE + Safe Fallback Poll)
  // =========================================================================
  var groupRoomEventSource = null;
  var groupChatEventSource = null;
  var groupRoomFallbackTimer = null;
  var groupRoomSyncedCode = "";

  function stopGroupRoomRealtimeSync() {
    if (groupRoomEventSource) {
      try { groupRoomEventSource.close(); } catch (_) {}
      groupRoomEventSource = null;
    }
    if (groupChatEventSource) {
      try { groupChatEventSource.close(); } catch (_) {}
      groupChatEventSource = null;
    }
    if (groupRoomFallbackTimer) {
      clearInterval(groupRoomFallbackTimer);
      groupRoomFallbackTimer = null;
    }
    groupRoomSyncedCode = "";
  }

  function mergeGroupChatStream(room, externalChatMap) {
    if (!room || typeof room !== "object") return room;
    var merged = [];
    var seen = {};
    function pushMsg(m) {
      if (!m || typeof m !== "object" || !m.text) return;
      var k = String(m.ts || 0) + "|" + String(m.uid || "") + "|" + String(m.text);
      if (seen[k]) return;
      seen[k] = true;
      merged.push(m);
    }
    if (Array.isArray(room.chat)) {
      room.chat.forEach(pushMsg);
    }
    if (room.chat_stream && typeof room.chat_stream === "object") {
      Object.keys(room.chat_stream).forEach(function (ck) {
        pushMsg(room.chat_stream[ck]);
      });
    }
    if (externalChatMap && typeof externalChatMap === "object") {
      Object.keys(externalChatMap).forEach(function (ck) {
        pushMsg(externalChatMap[ck]);
      });
    }
    merged.sort(function (a, b) { return (Number(a.ts) || 0) - (Number(b.ts) || 0); });
    room.chat = merged.slice(-50);
    return room;
  }

  function loadRecentGroupChat(roomCode) {
    if (!roomCode) return Promise.resolve(null);
    var chatPath = "duels_chat/" + getGroupRoomKey(roomCode);
    return fbGetQuery(chatPath, 'orderBy="ts"&limitToLast=50').then(function (chatMap) {
      if (activeGroupRoom && String(activeGroupRoom.code).toUpperCase() === String(roomCode).toUpperCase()) {
        mergeGroupChatStream(activeGroupRoom, chatMap);
        renderActiveGroupRoom();
      }
      return chatMap;
    }).catch(function () { return null; });
  }

  function applyRemoteGroupRoomSnapshot(remote) {
    if (!remote || remote.type !== "group_room") return;
    var prevChat = (activeGroupRoom && Array.isArray(activeGroupRoom.chat)) ? activeGroupRoom.chat : [];
    remote.chat = prevChat.concat(Array.isArray(remote.chat) ? remote.chat : []);
    activeGroupRoom = mergeGroupChatStream(remote);
    renderActiveGroupRoom();
    renderCoopState();
  }

  function startGroupRoomRealtimeSync(roomCode) {
    stopGroupRoomRealtimeSync();
    if (!roomCode) return;
    var cleanCode = String(roomCode).trim().toUpperCase();
    groupRoomSyncedCode = cleanCode;
    var fbKey = getGroupRoomKey(cleanCode);
    var path = "duels/" + fbKey;
    var chatPath = "duels_chat/" + fbKey;

    loadRecentGroupChat(cleanCode);

    resolveAuthToken().then(function (tok) {
      if (groupRoomSyncedCode !== cleanCode) return;
      if (typeof EventSource === "function") {
        try {
          var sseUrl = FB_BASE + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
          groupRoomEventSource = new EventSource(sseUrl);
          groupRoomEventSource.addEventListener("put", function (ev) {
            try {
              var parsed = JSON.parse(ev.data);
              if (parsed && parsed.path === "/" && parsed.data && parsed.data.type === "group_room") {
                applyRemoteGroupRoomSnapshot(parsed.data);
              } else if (parsed && parsed.path && parsed.path !== "/") {
                fbGet(path).then(applyRemoteGroupRoomSnapshot).catch(function () {});
              }
            } catch (_) {}
          });
          groupRoomEventSource.addEventListener("patch", function () {
            fbGet(path).then(applyRemoteGroupRoomSnapshot).catch(function () {});
          });

          var chatSseUrl = FB_BASE + "/" + chatPath + '.json?orderBy="ts"&limitToLast=50' + (tok ? ("&auth=" + encodeURIComponent(tok)) : "");
          groupChatEventSource = new EventSource(chatSseUrl);
          groupChatEventSource.addEventListener("put", function (ev) {
            try {
              var parsed = JSON.parse(ev.data);
              if (!parsed || !parsed.data || !activeGroupRoom) return;
              if (parsed.path === "/" && typeof parsed.data === "object") {
                mergeGroupChatStream(activeGroupRoom, parsed.data);
              } else if (parsed.data && parsed.data.text) {
                var single = {};
                single[parsed.path] = parsed.data;
                mergeGroupChatStream(activeGroupRoom, single);
              }
              renderActiveGroupRoom();
            } catch (_) {}
          });

          groupRoomEventSource.onerror = function () {
            if (!groupRoomFallbackTimer && groupRoomSyncedCode === cleanCode) {
              groupRoomFallbackTimer = setInterval(function () {
                if (typeof document !== "undefined" && document.hidden) return;
                if (!activeGroupRoom) {
                  stopGroupRoomRealtimeSync();
                  return;
                }
                fbGet(path).then(applyRemoteGroupRoomSnapshot).catch(function () {});
                loadRecentGroupChat(cleanCode);
              }, 8000);
            }
          };
        } catch (_) {}
      }
    }).catch(function () {});
  }

  window.ThaiHistoryRoomSync = {
    start: startGroupRoomRealtimeSync,
    stop: stopGroupRoomRealtimeSync,
    getActiveCode: function () { return groupRoomSyncedCode; }
  };

  function syncCoopFromServer() {
    if (!activeGroupRoom || !activeGroupRoom.code) return;
    startGroupRoomRealtimeSync(activeGroupRoom.code);
    fbGet("duels/" + getGroupRoomKey(activeGroupRoom.code)).then(function (remote) {
      if (remote && remote.type === "group_room") {
        activeGroupRoom = remote;
        renderActiveGroupRoom();
        renderCoopState();
        announceSR("อัปเดตสถานะห้องและภารกิจร่วมมือล่าสุดจากเซิร์ฟเวอร์เรียบร้อยแล้ว");
      }
    }).catch(function () {
      renderCoopState();
      announceSR("แสดงสถานะภารกิจร่วมมือล่าสุดในเครื่องแล้ว");
    });
  }

  var ALLOWED_G4A_EVENT_TYPES = { sync_ping: true, ready_ack: true, stage_hint: true, cheer: true };

  function buildValidatedRoomEvent(eventPayload, trustedUid, trustedSender) {
    if (!eventPayload || typeof eventPayload !== "object") {
      return { ok: false, error: "INVALID_EVENT_PAYLOAD" };
    }
    var evType = String(eventPayload.type || "").trim();
    if (!ALLOWED_G4A_EVENT_TYPES[evType]) {
      return { ok: false, error: "EVENT_TYPE_NOT_ALLOWED" };
    }
    if (!trustedUid) {
      return { ok: false, error: "AUTH_REQUIRED" };
    }
    var cleanEvent = {
      type: evType,
      uid: String(trustedUid),
      sender: cleanText(trustedSender || getPlayerAliasSafe(), 40) || "นักเดินทางไทย",
      ts: Date.now()
    };
    if (eventPayload.note !== undefined && eventPayload.note !== null) {
      if (typeof eventPayload.note !== "string") return { ok: false, error: "INVALID_NOTE" };
      cleanEvent.note = cleanText(eventPayload.note, 120);
    }
    if (eventPayload.stageIdx !== undefined && eventPayload.stageIdx !== null) {
      if (typeof eventPayload.stageIdx !== "number" || !Number.isInteger(eventPayload.stageIdx) || eventPayload.stageIdx < 0 || eventPayload.stageIdx > 50) {
        return { ok: false, error: "INVALID_STAGE_IDX" };
      }
      cleanEvent.stageIdx = eventPayload.stageIdx;
    }
    return { ok: true, event: cleanEvent };
  }

  // === Wire GamesForAllAdapter Callbacks to real Firebase Room Sync (Experimental) ===
  window.onGames4AllJoinRoom = function (roomCode, playerInfo) {
    if (!roomCode) return { roomSeed: "local-room-seed", synced: false, pending: false, experimentalCallback: true };
    var cleanCode = String(roomCode).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    var req = ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : "";
      if (!uid) throw new Error("AUTH_REQUIRED");
      return fbGet("duels/GRP_" + cleanCode).then(function (room) {
        if (!room || room.type !== "group_room") {
          return { roomSeed: "FB_" + cleanCode, synced: false, experimentalCallback: true, error: "ROOM_NOT_FOUND" };
        }
        var prevMember = (room.members && room.members[uid]) ? room.members[uid] : null;
        var forcedSpec = Boolean(isMemberSpectator(room, uid) || (playerInfo && playerInfo.spectator === true));
        var safeName = cleanText((playerInfo && playerInfo.name) || getPlayerAliasSafe(), 40) || "นักเดินทางไทย";
        return fbPut("duels/GRP_" + cleanCode + "/members/" + uid, {
          uid: uid,
          name: safeName,
          isHost: isRoomHostByUid(room, uid),
          spectator: forcedSpec,
          active: true,
          role: cleanText((playerInfo && playerInfo.role) || "ผู้สำรวจ", 32),
          joinedAt: (prevMember && prevMember.joinedAt) ? prevMember.joinedAt : Date.now(),
          ready: forcedSpec ? false : true
        }).then(function () {
          startGroupRoomRealtimeSync(cleanCode);
          return { roomSeed: "FB_" + cleanCode, synced: true, uid: uid, spectator: forcedSpec, experimentalCallback: true };
        });
      });
    }).catch(function (err) {
      return { roomSeed: "FB_" + cleanCode, synced: false, experimentalCallback: true, error: err && err.message ? err.message : "SYNC_FAILED" };
    });
    return { roomSeed: "FB_" + cleanCode, synced: false, pending: true, experimentalCallback: true, promise: req };
  };
  window.onGames4AllRoomEvent = function (roomCode, eventPayload) {
    if (!roomCode || !eventPayload) {
      return { ok: false, error: "INVALID_ARGS", experimentalCallback: true };
    }
    var cleanCode = String(roomCode).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    var preCheck = buildValidatedRoomEvent(eventPayload, getCurrentAuthUid() || "pending", getPlayerAliasSafe());
    if (!preCheck.ok) {
      return { ok: false, error: preCheck.error, experimentalCallback: true };
    }
    var req = ensureAnonAuth().then(function (sess) {
      var uid = (sess && sess.localId) ? sess.localId : "";
      var checked = buildValidatedRoomEvent(eventPayload, uid, getPlayerAliasSafe());
      if (!checked.ok) return { ok: false, error: checked.error, experimentalCallback: true };
      return fbPost("duels/GRP_" + cleanCode + "/events", checked.event).then(function () {
        return { ok: true, event: checked.event, experimentalCallback: true };
      });
    }).catch(function (err) {
      return { ok: false, error: err && err.message ? err.message : "EVENT_SEND_FAILED", experimentalCallback: true };
    });
    return { ok: true, pending: true, experimentalCallback: true, promise: req };
  };
  window.onGames4AllSendChat = function (chatPayload) {
    if (activeGroupRoom && chatPayload && chatPayload.text) {
      sendGroupChat(chatPayload.text);
      return true;
    }
    return false;
  };
  window.onGames4AllSaveCloud = function () {
    cloudSaveUpload();
    return true;
  };
  window.onGames4AllLoadCloud = function () {
    cloudSaveDownload();
    return true;
  };

  function rollGroupDice() {
    if (!activeGroupRoom) return;
    var roll = Math.floor(Math.random() * 6) + 1;
    sendGroupChat("ทอยลูกเต๋ากลุ่ม (1d6) ได้แต้ม " + roll + " ครับ!");
  }

  function copyGroupInvite() {
    if (!activeGroupRoom) return;
    var eraLabel = GROUP_ERA_LABELS[activeGroupRoom.era] || activeGroupRoom.era;
    var txt = "ชวนมาเล่นเกมประวัติศาสตร์ไทยด้วยกัน! ห้อง: " + activeGroupRoom.name + " | รหัสเชิญห้อง: " + activeGroupRoom.code + " | ยุค: " + eraLabel + " | เข้าที่ศูนย์กลางออนไลน์ -> ห้องเล่นกลุ่มส่วนตัว";
    var statusEl = getEl("online-group-room-status");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(function () {});
    }
    if (statusEl) statusEl.textContent = "คัดลอกคำเชิญและรหัสเชิญ 35 ตัวอักษรของห้อง '" + activeGroupRoom.name + "' ลงคลิปบอร์ดแล้วครับ";
    announceSR("คัดลอกรหัสเชิญห้อง 128 บิต และข้อความเชิญลงคลิปบอร์ดแล้ว สามารถกดวางส่งให้เพื่อนได้ทันทีครับ");
  }

  function startGroupEraPlay() {
    if (!activeGroupRoom) return;
    var rc = getEl("input-room-code");
    if (rc) rc.value = activeGroupRoom.code;
    var quickBtn = getEl("btn-quick-play");
    if (quickBtn) quickBtn.click();
    announceSR("เริ่มเข้าสู่เนื้อเรื่องยุคของห้อง " + activeGroupRoom.name + " รหัส " + activeGroupRoom.code + " แล้วครับ");
  }

  function leaveGroupRoom() {
    stopGroupRoomRealtimeSync();
    if (!activeGroupRoom) return Promise.resolve({ ok: false, reason: "no_room" });
    var oldName = activeGroupRoom.name;
    var oldCode = activeGroupRoom.code;
    var uid = getCurrentAuthUid();
    isCurrentSpectator = false;
    activeGroupRoom = null;
    renderActiveGroupRoom();
    var statusEl = getEl("online-group-room-status");
    if (statusEl) statusEl.textContent = "ออกจากห้อง '" + oldName + "' เรียบร้อยแล้วครับ";
    announceSR("ออกจากห้องกลุ่มเรียบร้อยแล้ว");
    if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.focusElement("online-group-room-status", 40);
    if (uid && oldCode && oldCode !== "SOLOAI") {
      return fbPatch("duels/" + getGroupRoomKey(oldCode) + "/members/" + uid, {
        active: false,
        ready: false,
        leftAt: Date.now()
      }).then(function () {
        return { ok: true, synced: true };
      }).catch(function () {
        return { ok: true, synced: false };
      });
    }
    return Promise.resolve({ ok: true, synced: false });
  }


  // =========================================================================
  // 33-36. DUAL ALERT SYSTEM (ON-OPEN + EXIT GUARD), UNIFIED PORTFOLIO & ALT+S (v12.0)
  // =========================================================================
  function getUnifiedLearningStats() {
    var s5 = { religion: 0, civics: 0, econ: 0, history: 0, geo: 0 };
    var tl = { lit: 0, vocab: 0, loan: 0, poem: 0 };
    var endings = [];
    try { s5 = Object.assign(s5, JSON.parse(localStorage.getItem("th_social5_progress_v1") || "{}")); } catch (_) {}
    try { tl = Object.assign(tl, JSON.parse(localStorage.getItem("th_history_thailang_scores_v11_3") || "{}")); } catch (_) {}
    try { endings = JSON.parse(localStorage.getItem("th_unlocked_endings_v1") || "[]"); } catch (_) {}
    var s5Total = (Number(s5.religion) || 0) + (Number(s5.civics) || 0) + (Number(s5.econ) || 0) + (Number(s5.history) || 0) + (Number(s5.geo) || 0);
    var tlTotal = (Number(tl.lit) || 0) + (Number(tl.vocab) || 0) + (Number(tl.loan) || 0) + (Number(tl.poem) || 0);
    var grandTotal = s5Total + tlTotal + (Array.isArray(endings) ? endings.length * 50 : 0);
    var obecLevel = grandTotal >= 300 ? "ระดับ 4 (ดีเยี่ยม - ปราชญ์บูรณาการไทยและสังคม)"
      : grandTotal >= 150 ? "ระดับ 3 (ดี - นักวิเคราะห์ข้ามศาสตร์)"
      : grandTotal >= 50 ? "ระดับ 2 (พอใช้ - ผู้เรียนกำลังพัฒนา)"
      : "ระดับ 1 (เริ่มต้น - นักเดินทางหน้าใหม่)";
    return {
      s5: s5,
      tl: tl,
      s5Total: s5Total,
      tlTotal: tlTotal,
      endingsCount: Array.isArray(endings) ? endings.length : 0,
      grandTotal: grandTotal,
      obecLevel: obecLevel
    };
  }

  function buildPortfolioReportText() {
    var stats = getUnifiedLearningStats();
    var stuInp = getEl("input-portfolio-student");
    var stuName = (stuInp && stuInp.value.trim()) || getPlayerAlias();
    var nowStr = new Date().toLocaleString("th-TH");
    return [
      "ใบรับรองและสรุปผลการเรียนรู้รวม - THAI HISTORY (v30.0.0)",
      "ผู้เรียน (รหัส/ชื่อเล่นตามหลัก PDPA): " + stuName,
      "วันที่ออกรายงาน: " + nowStr,
      "ระดับสมรรถนะรวม (OBEC 4 ระดับ): " + stats.obecLevel,
      "คะแนนรวมทั้งหมด: " + stats.grandTotal + " คะแนน",
      "",
      "1. ประวัติศาสตร์เนื้อเรื่องหลัก: พิชิตฉากจบแล้ว " + stats.endingsCount + " ยุค",
      "2. สังคมศึกษา 5 สาระ (รวม " + stats.s5Total + " คะแนน):",
      "   - ศาสนา ศีลธรรม จริยธรรม: " + (Number(stats.s5.religion) || 0),
      "   - หน้าที่พลเมืองและต้านทุจริต: " + (Number(stats.s5.civics) || 0),
      "   - เศรษฐศาสตร์: " + (Number(stats.s5.econ) || 0),
      "   - ประวัติศาสตร์ (นักสืบหลักฐาน): " + (Number(stats.s5.history) || 0),
      "   - ภูมิศาสตร์ 6 ภูมิภาค: " + (Number(stats.s5.geo) || 0),
      "3. ภาษาไทยคู่ประวัติศาสตร์ (รวม " + stats.tlTotal + " คะแนน):",
      "   - วรรณคดีคู่ยุคและราชสำนัก: " + (Number(stats.tl.lit) || 0),
      "   - ราชาศัพท์ ระดับภาษา และสำนวน: " + (Number(stats.tl.vocab) || 0),
      "   - นักสืบคำไทยแท้และคำยืม: " + (Number(stats.tl.loan) || 0),
      "   - เสียงสัมผัสและฉันทลักษณ์: " + (Number(stats.tl.poem) || 0)
    ].join("\n");
  }

  function renderPortfolioScreen() {
    var box = getEl("portfolio-summary-box");
    if (!box) return;
    var txt = buildPortfolioReportText();
    box.innerHTML = "<pre style=\"white-space:pre-wrap; font-family:inherit; margin:0;\">" + escapeHtml(txt) + "</pre>";
  }


  function announceQuickFullStatus() {
    var stats = getUnifiedLearningStats();
    var roomInfo = activeGroupRoom ? (" กำลังอยู่ในห้องกลุ่ม " + activeGroupRoom.name + " รหัส " + activeGroupRoom.code) : " ยังไม่ได้เข้าห้องกลุ่ม";
    var msg = "สรุปสถานะรวม: คะแนนสังคม 5 สาระ " + stats.s5Total +
      " คะแนน, ภาษาไทย " + stats.tlTotal +
      " คะแนน, ฉากจบ " + stats.endingsCount + " ยุค, " + stats.obecLevel + "." + roomInfo;
    announceSR(msg);
    var boot = getEl("v8-boot-status");
    if (boot) boot.textContent = msg;
  }

  function initDualAlertAndPortfolio() {

    // 2. Desktop Exit Protection (beforeunload) with user toggle
    var exitChk = getEl("chk-exit-confirm");
    try {
      var savedExitPref = localStorage.getItem("th_exit_confirm_v11_5");
      if (exitChk && savedExitPref !== null) exitChk.checked = savedExitPref === "1";
    } catch (_) {}
    if (exitChk && !exitChk.dataset.bound) {
      exitChk.dataset.bound = "1";
      exitChk.addEventListener("change", function () {
        try { localStorage.setItem("th_exit_confirm_v11_5", exitChk.checked ? "1" : "0"); } catch (_) {}
        announceSR(exitChk.checked ? "เปิดการเตือนก่อนปิดหน้าเว็บแล้ว" : "ปิดการเตือนก่อนปิดหน้าเว็บแล้ว");
      });
    }
    window.addEventListener("beforeunload", function (e) {
      var chk = getEl("chk-exit-confirm");
      if (chk && !chk.checked) return;
      var playSc = getEl("screen-play");
      var isPlaying = playSc && !playSc.classList.contains("hidden");
      var inRoom = !!activeGroupRoom;
      if (isPlaying || inRoom) {
        e.preventDefault();
        e.returnValue = "คุณกำลังเล่นเกมหรืออยู่ในห้องกลุ่ม ต้องการออกจากหน้าเว็บจริงหรือไม่?";
        return e.returnValue;
      }
    });


    // 4. Unified Portfolio Screen
    bindClick("btn-open-portfolio", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var sc = getEl("screen-portfolio");
      if (sc) sc.classList.remove("hidden");
      renderPortfolioScreen();
      var h = getEl("portfolio-heading");
      if (h) h.focus();
      announceSR("เปิดสมุดพกและใบรับรองผลการเรียนรู้รวมแล้วครับ");
    });
    bindClick("btn-close-portfolio", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var st = getEl("screen-start");
      if (st) st.classList.remove("hidden");
      var h = getEl("start-heading");
      if (h) h.focus();
      announceSR("กลับสู่หน้าแรกแล้วครับ");
    });
    bindClick("btn-portfolio-refresh", function () {
      renderPortfolioScreen();
      var st = getEl("portfolio-action-status");
      if (st) { st.classList.remove("hidden"); st.textContent = "อัปเดตคะแนนล่าสุดเรียบร้อยแล้วครับ"; }
      announceSR("อัปเดตคะแนนในสมุดพกเรียบร้อยแล้ว");
    });
    bindClick("btn-portfolio-copy", function () {
      var txt = buildPortfolioReportText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      var st = getEl("portfolio-action-status");
      if (st) { st.classList.remove("hidden"); st.textContent = "คัดลอกใบสรุปผลการเรียนรู้รวมเรียบร้อยแล้ว นำไปวางส่งครูได้เลยครับ"; }
      announceSR("คัดลอกใบสรุปผลการเรียนรู้ส่งครูเรียบร้อยแล้ว");
    });
    bindClick("btn-portfolio-download", function () {
      var txt = buildPortfolioReportText();
      var st = getEl("portfolio-action-status");
      try {
        var blob = new Blob(["\ufeff" + txt], { type: "text/plain;charset=utf-8;" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "thai_history_portfolio.txt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        if (st) { st.classList.remove("hidden"); st.textContent = "ดาวน์โหลดไฟล์ thai_history_portfolio.txt เรียบร้อยแล้วครับ"; }
        announceSR("ดาวน์โหลดใบรับรองผลการเรียนรู้เรียบร้อยแล้ว");
      } catch (_) {
        if (st) { st.classList.remove("hidden"); st.textContent = "เบราว์เซอร์นี้ไม่รองรับการดาวน์โหลดอัตโนมัติ กรุณากดคัดลอกส่งครูแทนครับ"; }
      }
    });
    bindClick("btn-portfolio-cloud", function () {
      var hubBtn = getEl("btn-open-online-hub");
      if (hubBtn) hubBtn.click();
      switchOnlineTab("online-panel-cloud");
    });

    // 5. Quick Full-Status Readout (Button + Alt+S)
    bindClick("btn-quick-status-read", announceQuickFullStatus);
    document.addEventListener("keydown", function (ev) {
      if (ev && ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.key === "s" || ev.key === "S")) {
        ev.preventDefault();
        announceQuickFullStatus();
      }
    });
  }

  // =========================================================================
  // INITIALIZATION & TAB ROUTING
  // =========================================================================
  function switchOnlineTab(tabId) {
    var tabMap = {
      "online-panel-rooms": "btn-online-tab-rooms",
      "online-panel-arena": "btn-online-tab-arena",
      "online-panel-social": "btn-online-tab-social",
      "online-panel-cloud": "btn-online-tab-cloud"
    };
    Object.keys(tabMap).forEach(function (pid) {
      var active = pid === tabId;
      var el = getEl(pid);
      if (el) el.classList.toggle("hidden", !active);
      var tb = getEl(tabMap[pid]);
      if (tb) {
        tb.setAttribute("aria-selected", active ? "true" : "false");
        tb.classList.toggle("btn-primary", active);
      }
    });
    if (tabId === "online-panel-rooms") { renderActiveGroupRoom(); refreshPublicGroupLobby(); }
    if (tabId === "online-panel-arena") { loadLiveQuizBattle(); loadGuildWar(); loadทำเนียบความเร็วBoard(); }
    if (tabId === "online-panel-social") { loadFreeTableMessages(); loadLivePoll(); }
  }

  function initOnlinePlatform() {
    // Open Online Hub
    bindClick("btn-open-online-hub", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var hub = getEl("screen-online-hub");
      if (hub) hub.classList.remove("hidden");
      var h = getEl("online-hub-heading");
      if (h) h.focus();
      updateServerStatusAndPresence();
      switchOnlineTab("online-panel-rooms");
      announceSR("เข้าสู่ศูนย์กลางออนไลน์ 30 ระบบแล้วครับ");
    });

    bindClick("btn-close-online-hub", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var st = getEl("screen-start");
      if (st) st.classList.remove("hidden");
      var h = getEl("start-heading");
      if (h) h.focus();
      announceSR("กลับสู่หน้าแรกแล้วครับ");
    });

    bindClick("btn-online-tab-rooms", function () { switchOnlineTab("online-panel-rooms"); announceSR("แท็บห้องเล่นกลุ่มส่วนตัว"); });
    bindClick("btn-online-tab-arena", function () { switchOnlineTab("online-panel-arena"); announceSR("แท็บแข่งขันสดและสำนัก"); });
    bindClick("btn-group-room-create", createGroupRoom);
    bindClick("btn-group-room-join", function () { joinGroupRoomByCode(); });
    bindClick("btn-group-room-refresh-lobby", refreshPublicGroupLobby);
    bindClick("btn-group-copy-invite", copyGroupInvite);
    bindClick("btn-group-toggle-ready", toggleGroupReady);
    bindClick("btn-group-start-era", startGroupEraPlay);
    bindClick("btn-group-send-chat", function () { sendGroupChat(); });
    bindClick("btn-group-roll-dice", rollGroupDice);
    bindClick("btn-group-leave", leaveGroupRoom);
    bindClick("btn-group-join-spectator", joinGroupRoomAsSpectator);
    bindClick("btn-coop-start", startCoopMission);
    bindClick("btn-coop-start-solo-ai", startOfflineAiCoopMission);
    bindClick("btn-coop-sync", syncCoopFromServer);
    bindClick("btn-coop-resolve-stage", resolveCoopStage);
    bindClick("btn-coop-read-status", function () {
      var resEl = getEl("coop-resources-display");
      var vEl = getEl("coop-votes-summary");
      var msg = (resEl ? resEl.textContent : "") + (vEl && vEl.textContent ? (" | " + vEl.textContent) : "");
      announceSR(msg || "ยังไม่ได้เริ่มภารกิจร่วมมือครับ");
    });
    bindClick("btn-group-chat-read-latest", function () {
      var msgs = getVisibleGroupChatMessages();
      if (!msgs.length) { announceSR("ยังไม่มีข้อความในห้องนี้ครับ"); return; }
      groupChatCursor = msgs.length - 1;
      var m = msgs[groupChatCursor];
      announceSR("ข้อความล่าสุดจาก " + m.sender + ": " + m.text);
    });
    bindClick("btn-group-chat-prev", function () {
      var msgs = getVisibleGroupChatMessages();
      if (!msgs.length) { announceSR("ยังไม่มีข้อความในห้องนี้ครับ"); return; }
      if (groupChatCursor <= 0 || groupChatCursor >= msgs.length) groupChatCursor = msgs.length - 1;
      else groupChatCursor--;
      var m = msgs[groupChatCursor];
      announceSR("ข้อความที่ " + (groupChatCursor + 1) + " จาก " + msgs.length + " โดย " + m.sender + ": " + m.text);
    });
    bindClick("btn-group-chat-next", function () {
      var msgs = getVisibleGroupChatMessages();
      if (!msgs.length) { announceSR("ยังไม่มีข้อความในห้องนี้ครับ"); return; }
      if (groupChatCursor < 0 || groupChatCursor >= msgs.length - 1) groupChatCursor = 0;
      else groupChatCursor++;
      var m = msgs[groupChatCursor];
      announceSR("ข้อความที่ " + (groupChatCursor + 1) + " จาก " + msgs.length + " โดย " + m.sender + ": " + m.text);
    });
    bindClick("btn-group-block-user", function () {
      var inp = getEl("input-group-block-name");
      var st = getEl("group-safety-status");
      var target = inp ? inp.value.trim() : "";
      if (!target) { if (st) st.textContent = "กรุณาระบุชื่อเล่นผู้ส่งที่ต้องการซ่อนข้อความครับ"; return; }
      var list = getBlockedSenders();
      if (list.indexOf(target) === -1) list.push(target);
      saveBlockedSenders(list);
      if (inp) inp.value = "";
      renderActiveGroupRoom();
      var msg = "ซ่อนข้อความจาก " + target + " บนเครื่องของคุณเรียบร้อยแล้ว";
      if (st) st.textContent = msg;
      announceSR(msg);
    });
    bindClick("btn-group-unblock-all", function () {
      saveBlockedSenders([]);
      renderActiveGroupRoom();
      var st = getEl("group-safety-status");
      if (st) st.textContent = "ยกเลิกการซ่อนข้อความทั้งหมดเรียบร้อยแล้ว";
      announceSR("ยกเลิกการซ่อนข้อความทั้งหมดเรียบร้อยแล้ว");
    });
    bindClick("btn-group-report-chat", function () {
      var msgs = getVisibleGroupChatMessages();
      var st = getEl("group-safety-status");
      if (!msgs.length || !activeGroupRoom) { if (st) st.textContent = "ไม่มีข้อความให้รายงานครับ"; return; }
      var latest = msgs[msgs.length - 1];
      fbPost("moderation_reports", {
        roomCode: activeGroupRoom.code,
        reportedSender: latest.sender,
        reportedText: cleanText(latest.text, 160),
        reporter: getPlayerAliasSafe(),
        ts: Date.now()
      }).then(function () {
        if (st) st.textContent = "ส่งรายงานข้อความไม่เหมาะสมให้ผู้ดูแลระบบตรวจสอบเรียบร้อยแล้วครับ";
        announceSR("ส่งรายงานข้อความไม่เหมาะสมเรียบร้อยแล้ว");
      }).catch(function () {
        if (st) st.textContent = "ไม่สามารถส่งรายงานไปยังเซิร์ฟเวอร์ได้ในขณะนี้ กรุณาลองอีกครั้งหรือใช้ปุ่มซ่อนข้อความบนเครื่องครับ";
      });
    });
    bindClick("btn-online-tab-social", function () { switchOnlineTab("online-panel-social"); });
    bindClick("btn-online-tab-cloud", function () { switchOnlineTab("online-panel-cloud"); });

    bindClick("btn-refresh-live-quiz", loadLiveQuizBattle);
    bindClick("btn-duel-create", function () { createOrJoinDuel(true); });
    bindClick("btn-duel-join", function () { createOrJoinDuel(false); });
    bindClick("btn-guild-join", joinGuildAndContribute);
    bindClick("btn-table-send", function () { sendFreeTableMessage(); });
    bindClick("btn-table-dice", function () {
      var roll = Math.floor(Math.random() * 6) + 1;
      sendFreeTableMessage("[ทอยลูกเต๋าประวัติศาสตร์ 1d6] ได้แต้ม " + roll + "!");
    });
    bindClick("btn-wall-send", function () { submitWallOrGlossary("historical_wall", "input-wall-msg", "online-wall-status", "ข้อความบอร์ดความรู้"); });
    bindClick("btn-glossary-send", function () { submitWallOrGlossary("glossary_submissions", "input-glossary-msg", "online-glossary-status", "เกร็ดประวัติศาสตร์ท้องถิ่น"); });
    bindClick("btn-cloud-upload", cloudSaveUpload);
    bindClick("btn-cloud-download", cloudSaveDownload);
    bindClick("btn-trade-create", function () { createOrClaimRelicTrade(true); });
    bindClick("btn-trade-claim", function () { createOrClaimRelicTrade(false); });
    bindClick("btn-daily-streak", claimDailyStreak);

    // Teacher Live Controls (v12.0 Multi-School + Thai & Social)
    bindClick("btn-teacher-gen-room", teacherGenerateRoomCode);
    bindClick("btn-teacher-copy-student-guide", teacherCopyStudentGuide);
    bindClick("btn-teacher-load-preset", teacherLoadPresetQuiz);
    bindClick("btn-teacher-publish-quiz", teacherPublishQuiz);
    bindClick("btn-teacher-close-quiz", teacherCloseQuiz);
    bindClick("btn-teacher-export-csv", teacherExportCsv);
    bindClick("btn-teacher-copy-csv", teacherCopyCsv);
    bindClick("btn-teacher-download-csv", teacherDownloadCsv);
    var thaiTopicSel = getEl("select-teacher-thai-topic");
    if (thaiTopicSel && !thaiTopicSel.dataset.bound) {
      thaiTopicSel.dataset.bound = "1";
      thaiTopicSel.addEventListener("change", renderTeacherThaiGuide);
      renderTeacherThaiGuide();
    }
    bindClick("btn-copy-teacher-thai-guide", function () {
      var box = getEl("teacher-thai-guide-content");
      var st = getEl("teacher-live-status");
      if (box && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(box.textContent || "").catch(function () {});
      }
      if (st) st.textContent = "คัดลอกแผนสอน 50 นาทีวิชาภาษาไทยเรียบร้อยแล้วครับ";
      announceSR("คัดลอกแผนสอนภาษาไทยเรียบร้อยแล้ว");
    });

    // Admin Firebase Auth & LiveOps Controls
    restoreSavedApiKeyField();
    bindClick("btn-admin-google-signin", adminGoogleSignIn);
    // Auto-restore Google Admin session after mobile redirect sign-in
    try {
      if (sessionStorage.getItem("th_admin_google_pending_redirect") === "1") {
        sessionStorage.removeItem("th_admin_google_pending_redirect");
        ensureFirebaseAuthReady(DEFAULT_PUBLIC_WEB_API_KEY).then(function (auth) {
          return auth.getRedirectResult().then(function (res) {
            var u = (res && res.user) || auth.currentUser;
            if (!u) return;
            return u.getIdToken().then(function (tok) {
              adminAuthToken = tok;
              adminAuthEmail = u.email || "";
              var st = getEl("admin-auth-status");
              if (st) st.textContent = "เข้าสู่ระบบด้วยบัญชี Google สำเร็จแล้ว (" + adminAuthEmail + ") พร้อมสั่งการเซิร์ฟเวอร์ครับ";
              announceSR("เข้าสู่ระบบผู้ดูแลด้วยบัญชี Google สำเร็จแล้ว พร้อมสั่งอัปเดตทุกเครื่องครับ");
            });
          });
        }).catch(function () {});
      }
    } catch (_) {}
    bindClick("btn-admin-auth-signin", adminFirebaseSignIn);
    bindClick("btn-admin-auth-signout", function () {
      if (typeof window.__clearAdminAuthToken === "function") window.__clearAdminAuthToken();
      announceSR("ออกจากระบบ Firebase Auth เรียบร้อยแล้ว");
    });
    // Admin LiveOps Controls
    bindClick("btn-admin-push-breaking", function () {
      var inp = getEl("input-admin-breaking-event");
      adminPushPlatformMeta({ breakingEvent: inp ? inp.value.trim() : "", latestVersion: CURRENT_APP_VERSION }, "ส่งข่าวด่วนประวัติศาสตร์ขึ้นหน้าแรกทุกเครื่องเรียบร้อยแล้ว");
    });
    bindClick("btn-admin-toggle-maint", function () {
      var chk = getEl("chk-admin-maintenance");
      var on = chk ? chk.checked : false;
      adminPushPlatformMeta({ maintenanceMode: on, maintenanceMsg: "กำลังปรับปรุงระบบชั่วคราว" }, on ? "เปิดโหมดปิดปรับปรุงชั่วคราวแล้ว" : "ปิดโหมดปรับปรุง เปิดให้ผู้เล่นเข้าใช้งานปกติแล้ว");
    });
    // v19.1.0: cloud bug reports handled by game_admin_dashboard.js with explicit Admin auth token



    syncOnlinePrivacyUI();
    initInGameOnlineHooks();
    initUniversalSearch();
    updateServerStatusAndPresence();
    initDualAlertAndPortfolio();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOnlinePlatform);
  } else {
    initOnlinePlatform();
  }


  // =========================================================================
  // UNIVERSAL IN-GAME KNOWLEDGE SEARCH ENGINE (v12.0 - Cross-Archive + Alt+F)
  // =========================================================================
  var SEARCH_INDEX_SOURCES = [
    { screenId: "screen-literature", headingId: "literature-heading", label: "คลังวรรณคดีและภาษาไทย" },
    { screenId: "screen-unesco", headingId: "unesco-heading", label: "คลังมรดกโลก UNESCO" },
    { screenId: "screen-blind-history", headingId: "blind-history-heading", label: "คลังประวัติศาสตร์คนตาบอดและอักษรเบรลล์" },
    { screenId: "screen-timeline", headingId: "timeline-heading", label: "คลังเส้นเวลาประวัติศาสตร์ไทย" },
    { screenId: "screen-tech", headingId: "tech-heading", label: "คลังเทคโนโลยีและนวัตกรรมไทย" },
    { screenId: "screen-buddhism", headingId: "buddhism-heading", label: "คลังพระพุทธศาสนาและพหุวัฒนธรรม" },
    { screenId: "screen-society", headingId: "society-heading", label: "คลังสังคมและวิถีชีวิตไทย" },
    { screenId: "screen-governance", headingId: "governance-heading", label: "คลังการปกครองและกฎหมายไทย" },
    { screenId: "screen-glossary", headingId: "glossary-heading", label: "คลังคำศัพท์ประวัติศาสตร์" }
  ];

  var SEARCH_CURATED_MODULES = [
    { keywords: "สังคหวัตถุ 4 ฮาลาล พหุวัฒนธรรม อริยสัจ 4 ศาสนา จริยธรรม ตลาดน้ำอยุธยา", label: "สังคมศึกษา 5 สาระ (ศาสนาและจริยธรรม)", snippet: "ด่านชั่งใจทางจริยธรรม สังคหวัตถุ 4 พหุวัฒนธรรมฮาลาล และอริยสัจ 4", openBtnId: "btn-open-social5", tabBtnId: "btn-s5-tab-religion" },
    { keywords: "ทางลาด คนพิการ ต้านทุจริต ต้านโกง สิทธิผู้บริโภค หน้าที่พลเมือง กฎหมาย สคบ", label: "สังคมศึกษา 5 สาระ (หน้าที่พลเมืองและต้านโกง)", snippet: "ศาลจำลองและด่านต้านทุจริต ตรวจรับทางลาดคนพิการ และสิทธิผู้บริโภค", openBtnId: "btn-open-social5", tabBtnId: "btn-s5-tab-civics" },
    { keywords: "เศรษฐศาสตร์ อุปสงค์ อุปทาน ข้าวสาร พริกไทย ผ้าไหม เศรษฐกิจพอเพียง ออมเงิน ตลาด", label: "สังคมศึกษา 5 สาระ (ตลาดเศรษฐศาสตร์จำลอง)", snippet: "ตลาดประวัติศาสตร์จำลองซื้อขายสินค้าตามข่าวและการออมตามหลักเศรษฐกิจพอเพียง", openBtnId: "btn-open-social5", tabBtnId: "btn-s5-tab-econ" },
    { keywords: "หลักฐานชั้นต้น หลักฐานชั้นรอง ศิลาจารึก พ่อขุนรามคำแหง นักสืบประวัติศาสตร์ วิธีการทางประวัติศาสตร์", label: "สังคมศึกษา 5 สาระ (นักสืบหลักฐานประวัติศาสตร์)", snippet: "ฝึกแยกหลักฐานชั้นต้นและหลักฐานชั้นรองพร้อมเฉลยเหตุผล 5 ข้อ", openBtnId: "btn-open-social5", tabBtnId: "btn-s5-tab-history" },
    { keywords: "ภูมิศาสตร์ เข็มทิศเสียง 6 ภาค ภาคเหนือ ภาคอีสาน ภาคใต้ PM2.5 ภัยแล้ง น้ำท่วม แผ่นดินไหว มรสุม", label: "สังคมศึกษา 5 สาระ (ภูมิศาสตร์เข็มทิศเสียง 6 ภาค)", snippet: "สำรวจ 6 ภูมิภาคของไทยด้วยเข็มทิศหน้าปัดนาฬิกาและภารกิจรับมือภัยพิบัติ PM2.5 น้ำท่วม ภัยแล้ง", openBtnId: "btn-open-social5", tabBtnId: "btn-s5-tab-geo" },
    { keywords: "ไตรภูมิพระร่วง พญาลิไท จินดามณี พระนารายณ์ รามเกียรติ์ สุนทรภู่ พระอภัยมณี นิราศภูเขาทอง ลิลิตตะเลงพ่าย ไกลบ้าน วรรณคดี ราชสำนัก", label: "ภาษาไทยคู่ประวัติศาสตร์ (วรรณคดีคู่ยุค)", snippet: "เชื่อมโยงวรรณคดีสำคัญ รัชกาล ผู้แต่ง และบทบาทในราชสำนักตั้งแต่สุโขทัยถึงรัตนโกสินทร์", openBtnId: "btn-open-thai-lang", tabBtnId: "btn-tl-tab-lit" },
    { keywords: "ราชาศัพท์ เสวย ฉัน บรรทม เสด็จ ทรงพระอักษร ระดับภาษา สำนวน น้ำขึ้นให้รีบตัก ช้างตายทั้งตัวเอาใบบัวปิด", label: "ภาษาไทยคู่ประวัติศาสตร์ (ราชาศัพท์และสำนวน)", snippet: "ฝึกเลือกใช้คำราชาศัพท์ พระสงฆ์ ภาษาทางการ และสำนวนไทยในสถานการณ์จริง", openBtnId: "btn-open-thai-lang", tabBtnId: "btn-tl-tab-vocab" },
    { keywords: "คำไทยแท้ คำยืม เขมร บาลี สันสกฤต จีน อังกฤษ ก๋วยเตี๋ยว ธรรม เสด็จ คอมพิวเตอร์", label: "ภาษาไทยคู่ประวัติศาสตร์ (นักสืบคำไทยและคำยืม)", snippet: "จำแนกคำไทยแท้และคำยืมจากภาษาเขมร บาลี-สันสกฤต จีน และอังกฤษตามบริบทประวัติศาสตร์", openBtnId: "btn-open-thai-lang", tabBtnId: "btn-tl-tab-loan" },
    { keywords: "กลอนสุภาพ กลอนแปด กาพย์ยานี 11 โคลงสี่สุภาพ เอกโท สัมผัสสระ ฉันทลักษณ์", label: "ภาษาไทยคู่ประวัติศาสตร์ (เสียงสัมผัสและฉันทลักษณ์)", snippet: "ฝึกฟังเสียงสัมผัสสระในกลอนสุภาพ กาพย์ยานี 11 และหลักเอกโทโคลงสี่สุภาพ", openBtnId: "btn-open-thai-lang", tabBtnId: "btn-tl-tab-poem" },
    { keywords: "โหมดครู แผนสอน 50 นาที ห้องเรียนสด UDL OBEC Rubric ภาษาไทย สังคมศึกษา", label: "โหมดครูผู้สอน (สังคมศึกษาและภาษาไทย)", snippet: "แผนสอน 50 นาที คลังโจทย์สำเร็จรูป ห้องเรียนสดแยกห้อง และส่งออกคะแนน CSV", openBtnId: "btn-open-teacher-mode", tabBtnId: "" }
  ];

  function jumpToSearchResult(item) {
    if (item.openBtnId) {
      var btn = getEl(item.openBtnId);
      if (btn) btn.click();
      if (item.tabBtnId) {
        setTimeout(function () {
          var tb = getEl(item.tabBtnId);
          if (tb) tb.click();
        }, 50);
      }
      announceSR("เปิดหน้า " + item.label + " เรียบร้อยแล้วครับ");
      return;
    }
    if (item.screenId) {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var target = getEl(item.screenId);
      if (target) target.classList.remove("hidden");
      var hd = item.headingId ? getEl(item.headingId) : null;
      if (hd) hd.focus();
      announceSR("เปิด " + item.label + " เรียบร้อยแล้วครับ");
    }
  }

  function runUniversalSearch(queryArg) {
    var inp = getEl("input-universal-search");
    var st = getEl("universal-search-status");
    var ul = getEl("universal-search-results");
    if (!ul) return;
    var q = String(queryArg !== undefined ? queryArg : (inp ? inp.value : "") || "").trim();
    if (inp && queryArg !== undefined) inp.value = q;
    ul.innerHTML = "";
    if (!q) {
      if (st) st.textContent = "กรุณาพิมพ์คำที่ต้องการค้นหา หรือแตะปุ่มคำค้นยอดนิยมด้านบนครับ";
      announceSR("กรุณาพิมพ์คำค้นหาก่อนนะครับ");
      return;
    }
    var ql = q.toLowerCase();
    var matches = [];

    // 1. Search curated interactive modules (Social 5, Thai Lang, Teacher)
    SEARCH_CURATED_MODULES.forEach(function (m) {
      var hay = (m.keywords + " " + m.label + " " + m.snippet).toLowerCase();
      if (hay.indexOf(ql) !== -1) {
        matches.push({
          label: m.label,
          snippet: m.snippet,
          openBtnId: m.openBtnId,
          tabBtnId: m.tabBtnId
        });
      }
    });

    // 2. Search live DOM across all Knowledge Archive screens
    SEARCH_INDEX_SOURCES.forEach(function (src) {
      var sec = getEl(src.screenId);
      if (!sec) return;
      var blocks = sec.querySelectorAll("p, li, h3, dt, dd");
      var foundSnippet = "";
      for (var i = 0; i < blocks.length; i++) {
        var txt = (blocks[i].textContent || "").trim();
        if (txt && txt.toLowerCase().indexOf(ql) !== -1) {
          foundSnippet = txt.length > 140 ? txt.slice(0, 140) + "..." : txt;
          break;
        }
      }
      if (foundSnippet) {
        matches.push({
          label: src.label,
          snippet: foundSnippet,
          screenId: src.screenId,
          headingId: src.headingId
        });
      }
    });

    if (!matches.length) {
      if (st) st.textContent = "ไม่พบเนื้อหาที่ตรงกับ '" + q + "' ลองใช้คำสั้นลง เช่น สุโขทัย อยุธยา สุนทรภู่ ราชาศัพท์ หรือ PM2.5 ครับ";
      announceSR("ไม่พบผลลัพธ์สำหรับคำว่า " + q);
      return;
    }

    if (st) st.textContent = "พบ " + matches.length + " รายการที่ตรงกับคำว่า '" + q + "' ครับ";
    matches.slice(0, 12).forEach(function (m) {
      var li = document.createElement("li");
      li.style.marginBottom = "8px";
      var strong = document.createElement("strong");
      strong.textContent = m.label + ": ";
      var sp = document.createElement("span");
      sp.textContent = m.snippet + " ";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      btn.textContent = "เปิดดูหน้านี้ทันที";
      btn.addEventListener("click", function () { jumpToSearchResult(m); });
      li.appendChild(strong);
      li.appendChild(sp);
      li.appendChild(btn);
      ul.appendChild(li);
    });
    announceSR("พบ " + matches.length + " รายการสำหรับคำว่า " + q + " เลื่อนลงเพื่อเลือกเปิดดูได้ทันทีครับ");
  }

  function initUniversalSearch() {
    bindClick("btn-universal-search-go", function () { runUniversalSearch(); });
    bindClick("btn-universal-search-clear", function () {
      var inp = getEl("input-universal-search");
      var st = getEl("universal-search-status");
      var ul = getEl("universal-search-results");
      if (inp) { inp.value = ""; inp.focus(); }
      if (st) st.textContent = "ล้างคำค้นหาแล้วครับ";
      if (ul) ul.innerHTML = "";
      announceSR("ล้างคำค้นหาเรียบร้อยแล้ว");
    });
    var inp = getEl("input-universal-search");
    if (inp && !inp.dataset.uSearchBound) {
      inp.dataset.uSearchBound = "1";
      inp.addEventListener("keydown", function (ev) {
        if (ev && ev.key === "Enter") {
          ev.preventDefault();
          runUniversalSearch();
        }
      });
    }
    var chips = document.querySelectorAll(".u-search-chip");
    chips.forEach(function (ch) {
      if (!ch.dataset.uChipBound) {
        ch.dataset.uChipBound = "1";
        ch.addEventListener("click", function () {
          runUniversalSearch(ch.getAttribute("data-q") || ch.textContent);
        });
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev && ev.altKey && (ev.key === "f" || ev.key === "F")) {
        ev.preventDefault();
        var det = getEl("details-universal-search");
        if (det) det.open = true;
        var stScreen = getEl("screen-start");
        if (stScreen && stScreen.classList.contains("hidden")) {
          document.querySelectorAll(".screen").forEach(function (s) { s.classList.add("hidden"); });
          stScreen.classList.remove("hidden");
        }
        var searchInp = getEl("input-universal-search");
        if (searchInp) searchInp.focus();
        announceSR("เปิดช่องค้นหาความรู้ในเกมแล้วครับ พิมพ์คำค้นหาได้เลย");
      }
    });
  }



  // =========================================================================
  // v12.0 WCAG 2.2 AA ACCESSIBILITY TOOLS, GREETING & EXPAND/COLLAPSE ALL
  // =========================================================================
  var A11Y_PREF_KEY = "th_history_a11y_prefs_v11_7";

  function loadA11yPrefs() {
    try {
      return JSON.parse(localStorage.getItem(A11Y_PREF_KEY) || "{}") || {};
    } catch (_) { return {}; }
  }

  function saveA11yPrefs(prefs) {
    try { localStorage.setItem(A11Y_PREF_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function applyA11yPrefs(prefs, announceMsg) {
    var b = document.body;
    if (!b) return;
    b.classList.remove("a11y-font-sm", "a11y-font-md", "a11y-font-lg");
    if (prefs.font === "sm") b.classList.add("a11y-font-sm");
    else if (prefs.font === "lg") b.classList.add("a11y-font-lg");
    else b.classList.add("a11y-font-md");

    b.classList.remove("a11y-theme-light", "a11y-theme-hc");
    var theme = prefs.theme || "dark";
    if (theme === "auto") {
      var prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
      if (prefersLight) b.classList.add("a11y-theme-light");
    } else if (theme === "light") {
      b.classList.add("a11y-theme-light");
    } else if (theme === "hc") {
      b.classList.add("a11y-theme-hc");
    }

    var wide = !!prefs.wideSpacing;
    b.classList.toggle("a11y-wide-spacing", wide);
    var lsBtn = getEl("btn-a11y-line-space");
    if (lsBtn) {
      lsBtn.setAttribute("aria-pressed", wide ? "true" : "false");
      lsBtn.classList.toggle("btn-primary", wide);
    }

    var st = getEl("a11y-tools-status");
    if (announceMsg) {
      if (st) st.textContent = announceMsg;
      announceSR(announceMsg);
    }
  }

  function updateThaiGreeting() {
    var el = getEl("greeting-time-line");
    if (!el) return;
    var now = new Date();
    var h = now.getHours();
    var greet = "สวัสดีตอนเช้าครับ!";
    if (h >= 12 && h < 16) greet = "สวัสดีตอนบ่ายครับ!";
    else if (h >= 16 && h < 20) greet = "สวัสดีตอนเย็นครับ!";
    else if (h >= 20 || h < 5) greet = "สวัสดีตอนค่ำครับ!";
    var days = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
    var months = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
    var beYear = now.getFullYear() + 543;
    el.textContent = greet + " วัน" + days[now.getDay()] + "ที่ " + now.getDate() + " " + months[now.getMonth()] + " พ.ศ. " + beYear;
  }

  function initV117AccessibilityTools() {
    updateThaiGreeting();
    var prefs = loadA11yPrefs();
    applyA11yPrefs(prefs, "");

    bindClick("btn-a11y-font-sm", function () {
      prefs.font = "sm"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "ปรับขนาดตัวอักษรเป็นขนาดเล็กแล้วครับ");
    });
    bindClick("btn-a11y-font-md", function () {
      prefs.font = "md"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "ปรับขนาดตัวอักษรเป็นขนาดปกติแล้วครับ");
    });
    bindClick("btn-a11y-font-lg", function () {
      prefs.font = "lg"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "ปรับขนาดตัวอักษรเป็นขนาดใหญ่ขึ้นแล้วครับ");
    });

    bindClick("btn-a11y-theme-auto", function () {
      prefs.theme = "auto"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "ตั้งค่าสีตามระบบของเครื่องแล้วครับ");
    });
    bindClick("btn-a11y-theme-dark", function () {
      prefs.theme = "dark"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "เปลี่ยนเป็นโหมดมืดสบายตาแล้วครับ");
    });
    bindClick("btn-a11y-theme-light", function () {
      prefs.theme = "light"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "เปลี่ยนเป็นโหมดสว่างแล้วครับ");
    });
    bindClick("btn-a11y-theme-hc", function () {
      prefs.theme = "hc"; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "เปิดโหมดความต่างสีสูง (High Contrast) เรียบร้อยแล้วครับ");
    });

    bindClick("btn-a11y-line-space", function () {
      prefs.wideSpacing = !prefs.wideSpacing; saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, prefs.wideSpacing ? "เปิดเพิ่มระยะห่างบรรทัดสำหรับสายตาเลือนรางแล้วครับ" : "ปิดระยะห่างบรรทัดกว้าง กลับสู่ระยะปกติแล้วครับ");
    });

    bindClick("btn-a11y-reset", function () {
      prefs = { font: "md", theme: "dark", wideSpacing: false };
      saveA11yPrefs(prefs);
      applyA11yPrefs(prefs, "คืนค่าการแสดงผลเริ่มต้นเรียบร้อยแล้วครับ");
    });

  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', initV117AccessibilityTools); } else { initV117AccessibilityTools(); }

  // === v30.0.0 Unified 3-Step Flow: Auth -> Mandatory Name Setup -> Single Online Town Screen (Sections A-E) ===
  function initStartAliasBar() {
    var startInp = getEl("start-player-alias");
    var onlineInp = getEl("online-player-alias");
    var saveBtn = getEl("btn-start-save-alias");
    var st = getEl("start-alias-status");
    var welcomeBox = getEl("quick-player-name-box");
    var setupBox = getEl("character-name-setup-box");
    var setupHeading = getEl("setup-char-heading");
    var setupInp = getEl("setup-character-name");
    var setupConfirmBtn = getEl("btn-confirm-character-name");
    var setupStatus = getEl("setup-char-status");
    var postHub = getEl("post-login-hub");
    var postHeading = getEl("post-login-heading");
    var postUserLine = getEl("post-login-user-line");
    var logoutBtn = getEl("btn-logout-to-welcome");
    var startHeading = getEl("start-heading");

    var townPosSummary = getEl("town-pos-summary");
    var townStageLastEvent = getEl("town-stage-last-event");
    var townDrawersHost = getEl("town-drawers-host");
    var townCitySelect = getEl("town-city-select");
    var townTravelBtn = getEl("btn-town-travel-city");
    var townPlayersHeading = getEl("town-online-players-heading");
    var townPlayersList = getEl("town-online-players-list");
    var townChatFeed = getEl("town-chat-feed");
    var townChatInput = getEl("town-chat-input");
    var townChatSend = getEl("btn-town-chat-send");
    var townChatRepeat = getEl("btn-town-chat-repeat");
    var townChatSound = getEl("btn-town-chat-sound");
    var townChatNote = getEl("town-chat-channel-note");
    var townHideLocBtn = getEl("btn-town-hide-loc");
    var townRenameBtn = getEl("btn-town-rename");

    if (!welcomeBox && !postHub) return;

    var townRefreshTimer = null;
    var townListenersBound = false;
    var activeTownDrawerId = "";
    var lastTownDrawerTrigger = null;

    function isNameValid(raw) {
      if (window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.isValidCharacterName === "function") {
        return window.ThaiHistoryWorldState.isValidCharacterName(raw);
      }
      var clean = cleanText(raw, 24);
      return clean.length >= 2 && clean !== "นักเดินทางนิรนาม" && clean !== "ผู้เล่น" && clean !== "ผู้เล่นสยาม";
    }

    function loadSavedAlias() {
      try { return localStorage.getItem("th_online_alias_v1") || ""; } catch (_) { return ""; }
    }

    function syncInputs(val) {
      var clean = cleanText(val, 24);
      if (startInp && startInp.value !== clean) startInp.value = clean;
      if (onlineInp && onlineInp.value !== clean) onlineInp.value = clean;
      if (setupInp && isNameValid(clean) && setupInp.value !== clean) setupInp.value = clean;
      return clean;
    }

    function setHiddenState(el, hide) {
      if (!el) return;
      if (hide) {
        el.classList.add("hidden");
        el.setAttribute("hidden", "");
        el.setAttribute("aria-hidden", "true");
      } else {
        el.classList.remove("hidden");
        el.removeAttribute("hidden");
        el.removeAttribute("aria-hidden");
      }
    }

    function isTownActive() {
      if (!postHub || postHub.hasAttribute("hidden") || postHub.classList.contains("hidden")) return false;
      var root = getEl("main-menu-root");
      if (root && (root.hasAttribute("hidden") || root.classList.contains("hidden"))) return false;
      return true;
    }

    function playTownSfx(kind) {
      try {
        var mmo = window.ThaiHistoryAudioMMO;
        if (mmo && mmo.sfx && typeof mmo.sfx[kind] === "function") {
          mmo.sfx[kind]();
        }
      } catch (_) {}
    }

    function setStageEvent(text) {
      if (!townStageLastEvent) return;
      var clean = cleanText(text || "", 180);
      if (clean) townStageLastEvent.textContent = clean;
    }

    function getMyUidSafe() {
      try {
        if (window.firebase && window.firebase.auth && window.firebase.auth().currentUser) {
          return window.firebase.auth().currentUser.uid || "";
        }
      } catch (_) {}
      try {
        if (typeof getStoredAuthSession === "function") {
          var s = getStoredAuthSession();
          if (s && s.localId) return s.localId;
        }
      } catch (_) {}
      return "";
    }

    function getLivePlayerStats() {
      var hp = 100;
      var maxHp = 100;
      var gold = 0;
      try {
        if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.getState === "function") {
          var vst = window.ThaiHistoryVpsClient.getState();
          if (vst && vst.player) {
            if (isFinite(Number(vst.player.hp))) hp = Number(vst.player.hp);
            if (isFinite(Number(vst.player.maxHp))) maxHp = Number(vst.player.maxHp);
            if (isFinite(Number(vst.player.gold))) gold = Number(vst.player.gold);
          }
        }
      } catch (_) {}
      try {
        if (window.playerData && typeof window.playerData === "object") {
          if (isFinite(Number(window.playerData.hp))) hp = Number(window.playerData.hp);
          if (isFinite(Number(window.playerData.maxHp))) maxHp = Number(window.playerData.maxHp);
          if (isFinite(Number(window.playerData.gold)) && (!gold || Number(window.playerData.gold) > 0)) {
            gold = Number(window.playerData.gold);
          }
        }
      } catch (_) {}
      return {
        hp: Math.max(0, Math.round(hp)),
        maxHp: Math.max(1, Math.round(maxHp)),
        gold: Math.max(0, Math.round(gold))
      };
    }

    function getLiveOnlineCount() {
      var mmo = window.ThaiHistoryAudioMMO;
      var rawPlayers = (mmo && typeof mmo.getOnlinePlayers === "function") ? mmo.getOnlinePlayers() : [];
      var now = Date.now();
      var live = rawPlayers.filter(function (p) {
        if (!p || !p.uid) return false;
        if (typeof p.ts === "number" && (now - p.ts) > 90000) return false;
        return true;
      });
      return Math.max(1, live.length);
    }

    function syncBossButtonLabel() {
      var btnBoss = getEl("btn-town-boss");
      if (!btnBoss) return;
      var vps = window.ThaiHistoryVpsClient;
      var vpsState = (vps && typeof vps.getState === "function") ? vps.getState() : null;
      var isFallbackConfirmed = Boolean(vpsState && (vpsState.status === "fallback" || vpsState.status === "disabled"));
      btnBoss.textContent = isFallbackConfirmed ? "บอสโลก (ระบบสำรอง)" : "บอสโลกออนไลน์";
    }

    function openTownDrawer(drawerId, triggerEl) {
      var target = getEl(drawerId);
      if (!target || !townDrawersHost) return false;
      lastTownDrawerTrigger = triggerEl || document.activeElement || null;
      var cards = townDrawersHost.querySelectorAll(".th-town-drawer-card");
      for (var i = 0; i < cards.length; i++) {
        setHiddenState(cards[i], cards[i].id !== drawerId);
      }
      setHiddenState(townDrawersHost, false);
      activeTownDrawerId = drawerId;
      if (window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.acquire === "function") {
        window.ThaiHistoryModalInert.acquire(townDrawersHost);
      }
      playTownSfx("menuSelect");

      if (drawerId === "town-sec-b") renderTownSectionB();
      else if (drawerId === "town-sec-v311") {
        renderTownVpsGuildUI();
        renderTownRedeemWardrobe();
      } else if (drawerId === "town-sec-d") {
        syncBossButtonLabel();
      }

      var titleEl = target.querySelector("h2, h3, [tabindex]");
      if (titleEl && !titleEl.hasAttribute("tabindex")) titleEl.setAttribute("tabindex", "-1");
      setTimeout(function () {
        try {
          if (titleEl && typeof titleEl.focus === "function") titleEl.focus();
          else {
            var firstBtn = target.querySelector("button, select, input");
            if (firstBtn && typeof firstBtn.focus === "function") firstBtn.focus();
          }
        } catch (_) {}
      }, 30);
      if (titleEl && titleEl.textContent) {
        announceSR("เปิด" + cleanText(titleEl.textContent, 80));
      }
      return true;
    }

    function closeTownDrawer(restoreFocus) {
      if (!townDrawersHost) return false;
      var wasOpen = Boolean(activeTownDrawerId);
      var cards = townDrawersHost.querySelectorAll(".th-town-drawer-card");
      for (var i = 0; i < cards.length; i++) {
        setHiddenState(cards[i], true);
      }
      setHiddenState(townDrawersHost, true);
      activeTownDrawerId = "";
      if (window.ThaiHistoryModalInert && typeof window.ThaiHistoryModalInert.release === "function") {
        window.ThaiHistoryModalInert.release(townDrawersHost);
      }
      if (wasOpen) {
        playTownSfx("menuBack");
        if (restoreFocus !== false) {
          var focusTarget = lastTownDrawerTrigger;
          var mainRoot = getEl("main-menu-root");
          if (!focusTarget || !document.contains(focusTarget) || (townDrawersHost.contains(focusTarget)) || (mainRoot && !mainRoot.contains(focusTarget))) {
            focusTarget = postHeading || getEl("btn-town-open-f2");
          }
          setTimeout(function () {
            try {
              if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
            } catch (_) {}
          }, 25);
          announceSR("ปิดหน้าต่างแล้ว");
        }
      }
      lastTownDrawerTrigger = null;
      return wasOpen;
    }

    var lastStageSnap = { heading: "", userLine: "", posSummary: "", hideLocText: "", playersSig: "" };
    function setTextIfChanged(el, nextText, key) {
      if (!el) return;
      var val = String(nextText || "");
      if (lastStageSnap[key] === val && el.textContent === val) return;
      lastStageSnap[key] = val;
      el.textContent = val;
    }

    function renderTownSectionA() {
      if (!postHub) return;
      var ws = window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.get === "function"
        ? window.ThaiHistoryWorldState.get()
        : { eraId: "sukhothai", eraName: "ยุคสุโขทัย", cityId: "skt_capital", cityName: "กรุงสุโขทัย", roomName: "จัตุรัสกลางเมือง", x: 70, y: 70, alias: loadSavedAlias() };
      var cityName = ws.cityName || "กรุงสุโขทัย";
      var roomName = ws.roomName || "จัตุรัสกลางเมือง";
      var x = Number(ws.x) || 0;
      var y = Number(ws.y) || 0;
      var totalOnline = getLiveOnlineCount();
      var aliasName = cleanText(ws.alias || loadSavedAlias() || "นักเดินทาง", 24);
      var stats = getLivePlayerStats();

      // Line 1: City · Coordinates · Real Online Count (diffed textContent — zero DOM churn during walking)
      setTextIfChanged(postHeading, cityName + " · พิกัด (" + x + ", " + y + ") · ออนไลน์ " + totalOnline + " คน", "heading");
      // Line 2: Character Name · HP · Gold
      setTextIfChanged(postUserLine, "ตัวละคร: " + aliasName + " · เลือด " + stats.hp + "/" + stats.maxHp + " · เงิน " + stats.gold + " เหรียญ", "userLine");
      setTextIfChanged(townPosSummary, cityName + " — " + roomName + " พิกัด (" + x + ", " + y + ")", "posSummary");
      if (townCitySelect) {
        var combo = (ws.eraId || "sukhothai") + "|" + (ws.cityId || "skt_capital");
        if (townCitySelect.value !== combo) {
          for (var i = 0; i < townCitySelect.options.length; i++) {
            if (townCitySelect.options[i].value === combo) {
              townCitySelect.value = combo;
              break;
            }
          }
        }
      }
      if (townHideLocBtn && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.isLocationHidden === "function") {
        var hiddenLoc = !!window.ThaiHistoryAudioMMO.isLocationHidden();
        var nextHideTxt = hiddenLoc
          ? "ความเป็นส่วนตัวตำแหน่ง: กำลังซ่อนตำแหน่งอยู่ (กดเพื่อแสดง)"
          : "ความเป็นส่วนตัวตำแหน่ง: แสดงเมืองและห้องอยู่ (กดเพื่อซ่อน)";
        if (lastStageSnap.hideLocText !== nextHideTxt) {
          lastStageSnap.hideLocText = nextHideTxt;
          townHideLocBtn.setAttribute("aria-pressed", hiddenLoc ? "true" : "false");
          townHideLocBtn.textContent = nextHideTxt;
        }
      }
      syncBossButtonLabel();
      try {
        if (window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.renderEnvironmentPanels === "function") {
          window.ThaiHistoryWorldTime.renderEnvironmentPanels();
        }
        if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.renderTownCultureBanner === "function") {
          window.ThaiHistoryCultureHeritage.renderTownCultureBanner();
        }
      } catch (_) {}
    }

    function renderTownSectionB() {
      if (!townPlayersList || !townPlayersHeading) return;
      var mmo = window.ThaiHistoryAudioMMO;
      var rawPlayers = (mmo && typeof mmo.getOnlinePlayers === "function") ? mmo.getOnlinePlayers() : [];
      var now = Date.now();
      var myUid = getMyUidSafe();
      var ws = window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.get === "function"
        ? window.ThaiHistoryWorldState.get()
        : { cityId: "skt_capital", cityName: "กรุงสุโขทัย" };
      var myCityId = ws.cityId || "skt_capital";

      var live = rawPlayers.filter(function (p) {
        if (!p || !p.uid) return false;
        if (typeof p.ts === "number" && (now - p.ts) > 90000) return false;
        return true;
      });
      var others = live.filter(function (p) { return !myUid || p.uid !== myUid; });
      var sameCity = others.filter(function (p) { return !p.locationHidden && p.cityId === myCityId; });
      var otherCities = others.filter(function (p) { return p.locationHidden || p.cityId !== myCityId; });
      var totalWorld = Math.max(1, live.length);

      var nextPlayersHead = "ผู้เล่นออนไลน์ในเมืองนี้ " + sameCity.length + " คน · ทั้งโลก " + totalWorld + " คน";
      if (townPlayersHeading.textContent !== nextPlayersHead) townPlayersHeading.textContent = nextPlayersHead;

      var ordered = sameCity.concat(otherCities);
      var playersSig = myCityId + "|" + totalWorld + "|" + ordered.slice(0, 30).map(function (p) {
        return String(p.uid || "") + ":" + String(p.alias || "") + ":" + String(p.level || 1) + ":" + String(p.cityId || "") + ":" + String(p.roomName || "") + ":" + (p.locationHidden ? "1" : "0");
      }).join(",");
      if (lastStageSnap.playersSig === playersSig && townPlayersList.children && townPlayersList.children.length > 0) {
        return;
      }
      lastStageSnap.playersSig = playersSig;

      var focusedKey = "";
      try {
        var ae = document.activeElement;
        if (ae && townPlayersList.contains(ae) && ae.getAttribute("data-town-focus-key")) {
          focusedKey = ae.getAttribute("data-town-focus-key");
        }
      } catch (_) {}

      townPlayersList.textContent = "";

      if (!ordered.length) {
        var emptyLi = document.createElement("li");
        emptyLi.className = "muted";
        emptyLi.style.padding = "6px 0";
        emptyLi.textContent = "ตอนนี้มีคุณอยู่ใน" + (ws.cityName || "เมืองนี้") + " (ออนไลน์ทั้งโลก " + totalWorld + " คน)";
        townPlayersList.appendChild(emptyLi);
        return;
      }

      ordered.slice(0, 30).forEach(function (p) {
        var li = document.createElement("li");
        li.className = "status-item";
        li.style.marginBottom = "10px";

        var alias = cleanText(p.alias || "ผู้เล่น", 40) || "ผู้เล่น";
        var locTxt = (mmo && typeof mmo.formatPlayerLocation === "function")
          ? mmo.formatPlayerLocation(p)
          : (p.locationHidden ? "ซ่อนตำแหน่งไว้" : ((p.cityName || "กรุงสุโขทัย") + " — " + (p.roomName || "จัตุรัสกลางเมือง")));
        var sameTag = (!p.locationHidden && p.cityId === myCityId) ? " [เมืองเดียวกัน]" : "";

        var titleP = document.createElement("p");
        titleP.style.margin = "0 0 8px 0";
        titleP.style.fontWeight = "700";
        titleP.textContent = alias + " (เลเวล " + (Number(p.level) || 1) + ") — " + locTxt + sameTag;
        li.appendChild(titleP);

        var grp = document.createElement("div");
        grp.className = "btn-group";
        grp.setAttribute("role", "group");
        grp.setAttribute("aria-label", "การโต้ตอบกับ " + alias);

        var actions = [
          {
            key: "greet",
            label: "ทักทาย",
            aria: "ทักทายผู้เล่น " + alias,
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.greetPlayer === "function") mmo.greetPlayer(p.uid || alias);
            }
          },
          {
            key: "travel",
            label: "ไปหาเมืองนี้",
            aria: p.locationHidden ? ("ไม่สามารถไปหา " + alias + " ได้เพราะซ่อนตำแหน่งอยู่") : ("เดินทางไปหา " + alias + " ที่ " + (p.cityName || "เมืองนี้")),
            disabled: !!p.locationHidden,
            run: function () {
              if (p.locationHidden) {
                announceSR(alias + " ซ่อนตำแหน่งอยู่");
                return;
              }
              if (mmo && typeof mmo.travelToFriend === "function") {
                mmo.travelToFriend(p.uid || alias);
                closeTownDrawer(true);
                renderTownSectionA();
              }
            }
          },
          {
            key: "friend",
            label: "ขอเป็นเพื่อน",
            aria: "ส่งคำขอเป็นเพื่อนถึง " + alias,
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.sendFriendRequest === "function") mmo.sendFriendRequest(p.uid || alias);
            }
          },
          {
            key: "party",
            label: "ชวนปาร์ตี้",
            aria: "ชวน " + alias + " เข้าปาร์ตี้",
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.inviteFriendToParty === "function") mmo.inviteFriendToParty(p.uid || alias);
            }
          },
          {
            key: "whisper",
            label: "แชตส่วนตัว",
            aria: "เปิดแชตส่วนตัวกับ " + alias,
            disabled: false,
            run: function () {
              if (mmo) {
                if (typeof mmo.setWhisperTarget === "function") mmo.setWhisperTarget(alias);
                if (typeof mmo.setChannel === "function") mmo.setChannel("whisper");
              }
              closeTownDrawer(false);
              renderTownSectionC();
              announceSR("แชตส่วนตัวถึง " + alias);
              if (townChatInput && typeof townChatInput.focus === "function") {
                try { townChatInput.focus(); } catch (_) {}
              }
            }
          },
          {
            key: "duel",
            label: "ชวนดวล PvP",
            aria: "ท้าดวล PvP กับ " + alias,
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.challengePlayerToDuel === "function") mmo.challengePlayerToDuel(p.uid || alias);
            }
          },
          {
            key: "gift",
            label: "ส่งทอง 20",
            aria: "ส่งของขวัญ 20 เหรียญให้ " + alias,
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.sendGiftToPlayer === "function") mmo.sendGiftToPlayer(p.uid || alias, 20, "ของขวัญจากเพื่อนในเมือง");
            }
          },
          {
            key: "mute",
            label: "ปิดเสียง",
            aria: "ปิดเสียงแชตของ " + alias,
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.mutePlayer === "function") mmo.mutePlayer(alias, p.uid);
            }
          },
          {
            key: "block",
            label: "บล็อก",
            aria: "บล็อกผู้เล่น " + alias,
            disabled: false,
            run: function () {
              if (mmo && typeof mmo.blockPlayer === "function") mmo.blockPlayer(alias, p.uid);
            }
          }
        ];

        try {
          if (window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected()) {
            var pend = window.ThaiHistoryVpsClient.getPendingDuel();
            var actDuel = window.ThaiHistoryVpsClient.getActiveDuel();
            if (pend && pend.direction === "incoming" && (!p.uid || pend.challengerUid === p.uid)) {
              actions.unshift({
                key: "pvp_accept",
                label: "รับคำท้า PvP",
                aria: "ตอบรับคำท้าดวล PvP จาก " + alias,
                disabled: false,
                run: function () {
                  if (mmo && typeof mmo.acceptPvpDuel === "function") mmo.acceptPvpDuel(pend.duelId);
                }
              });
            }
            if (actDuel && (actDuel.challengerUid === p.uid || actDuel.opponentUid === p.uid)) {
              actions.unshift({
                key: "pvp_strike",
                label: "โจมตี PvP (A)",
                aria: "โจมตีคู่ต่อสู้ PvP " + alias,
                disabled: false,
                run: function () {
                  if (mmo && typeof mmo.strikePvpDuel === "function") mmo.strikePvpDuel();
                }
              });
            }
          }
        } catch (_) {}

        actions.forEach(function (act) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn";
          b.style.minHeight = "44px";
          b.textContent = act.label;
          b.setAttribute("aria-label", act.aria);
          b.setAttribute("data-town-focus-key", p.uid + ":" + act.key);
          if (act.disabled) b.setAttribute("aria-disabled", "true");
          b.addEventListener("click", act.run);
          grp.appendChild(b);
        });

        li.appendChild(grp);
        townPlayersList.appendChild(li);
      });

      if (focusedKey) {
        try {
          var restoreBtn = townPlayersList.querySelector('[data-town-focus-key="' + focusedKey.replace(/"/g, "") + '"]');
          if (restoreBtn && typeof restoreBtn.focus === "function") restoreBtn.focus();
        } catch (_) {}
      }
    }

    function renderTownSectionC() {
      if (!townChatFeed) return;
      var mmo = window.ThaiHistoryAudioMMO;
      var ch = (mmo && typeof mmo.getActiveChannel === "function") ? mmo.getActiveChannel() : "world";
      if (ch !== "world" && ch !== "city" && ch !== "party" && ch !== "whisper") ch = "world";

      var chButtons = document.querySelectorAll("[data-town-channel]");
      for (var i = 0; i < chButtons.length; i++) {
        var btn = chButtons[i];
        var isSel = btn.getAttribute("data-town-channel") === ch;
        btn.setAttribute("aria-pressed", isSel ? "true" : "false");
        btn.className = isSel ? "btn btn-primary" : "btn";
      }

      if (townChatNote) {
        var noteMap = {
          world: "ช่องแชตโลก",
          city: "ช่องแชตเมือง",
          party: "ช่องแชตปาร์ตี้",
          whisper: "ช่องแชตส่วนตัว" + ((mmo && mmo.getWhisperTarget && mmo.getWhisperTarget()) ? (" ถึง " + mmo.getWhisperTarget()) : "")
        };
        townChatNote.textContent = noteMap[ch] || noteMap.world;
      }

      if (townChatSound && mmo && typeof mmo.isChatSoundEnabled === "function") {
        var sndOn = !!mmo.isChatSoundEnabled();
        townChatSound.setAttribute("aria-pressed", sndOn ? "true" : "false");
        townChatSound.textContent = sndOn ? "เสียงแจ้งเตือนแชต: เปิดอยู่" : "เสียงแจ้งเตือนแชต: ปิดอยู่";
      }

      var logs = (mmo && typeof mmo.getChatLog === "function") ? mmo.getChatLog(ch) : [];
      townChatFeed.textContent = "";
      if (!logs || !logs.length) {
        var li0 = document.createElement("li");
        li0.className = "muted";
        li0.textContent = "ยังไม่มีข้อความ";
        townChatFeed.appendChild(li0);
        return;
      }
      logs.slice(-15).forEach(function (entry) {
        var li = document.createElement("li");
        var who = cleanText((entry && entry.alias) || "ผู้เล่น", 40);
        var txt = cleanText((entry && entry.text) || "", 220);
        li.textContent = who + ": " + txt;
        townChatFeed.appendChild(li);
      });
      try { townChatFeed.scrollTop = townChatFeed.scrollHeight; } catch (_) {}
    }

    function renderTownNow() {
      renderTownSectionA();
      renderTownSectionB();
      renderTownSectionC();
    }

    function doWalkDirection(dir, fastRun) {
      var dirLabelMap = { north: "เหนือ", south: "ใต้", west: "ตะวันตก", east: "ตะวันออก" };
      if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.moveStep === "function") {
        window.ThaiHistoryLivingWorld.moveStep(dir);
        if (fastRun) window.ThaiHistoryLivingWorld.moveStep(dir);
        renderTownSectionA();
        if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
          window.ThaiHistoryVisualStage.refreshNow();
        }
        var ws = window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.get === "function"
          ? window.ThaiHistoryWorldState.get()
          : { x: 0, y: 0, cityName: "กรุงสุโขทัย" };
        setStageEvent((fastRun ? "วิ่งไปทิศ" : "เดินไปทิศ") + (dirLabelMap[dir] || dir) + " · พิกัด (" + (Number(ws.x) || 0) + ", " + (Number(ws.y) || 0) + ")");
      }
    }

    function bindTownControlsOnce() {
      if (townListenersBound) return;
      townListenersBound = true;

      // Modal / Drawer close buttons & backdrop click
      if (townDrawersHost) {
        var closeBtns = townDrawersHost.querySelectorAll(".btn-town-drawer-close");
        for (var cb = 0; cb < closeBtns.length; cb++) {
          closeBtns[cb].addEventListener("click", function () {
            closeTownDrawer(true);
          });
        }
        townDrawersHost.addEventListener("click", function (ev) {
          if (ev.target === townDrawersHost) closeTownDrawer(true);
        });
      }

      // Live Stage: 4-direction walk buttons (Arrow keys only on keyboard, NEVER W/A/S/D)
      var moveBtns = document.querySelectorAll("[data-town-move]");
      for (var i = 0; i < moveBtns.length; i++) {
        (function (btn) {
          btn.addEventListener("click", function () {
            doWalkDirection(btn.getAttribute("data-town-move"));
          });
        })(moveBtns[i]);
      }

      // Travel Drawer: City/Era switcher
      if (townTravelBtn && townCitySelect) {
        townTravelBtn.addEventListener("click", function () {
          var parts = String(townCitySelect.value || "sukhothai|skt_capital").split("|");
          var eraId = parts[0] || "sukhothai";
          var cityId = parts[1] || "skt_capital";
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.selectEraAndCity === "function") {
            window.ThaiHistoryLivingWorld.selectEraAndCity(eraId, cityId);
          } else if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.setStartingEraCity === "function") {
            window.ThaiHistoryLivingWorld.setStartingEraCity(eraId, cityId, 0, null, 0);
          }
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.syncMyPresenceNow === "function") {
            window.ThaiHistoryAudioMMO.syncMyPresenceNow(true);
          }
          playTownSfx("menuSelect");
          renderTownNow();
          var ws = window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.get ? window.ThaiHistoryWorldState.get() : null;
          setStageEvent("เดินทางถึง" + (ws && ws.cityName ? ws.cityName : "เมืองใหม่"));
          closeTownDrawer(true);
        });
      }

      // Live Stage essential shortcut buttons: F, E, W, A, S, D, T, K, N, F2
      var btnHunt = getEl("btn-town-hunt");
      if (btnHunt) btnHunt.addEventListener("click", function () {
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.huntOrAttackNearest === "function") {
          var hRes = window.ThaiHistoryLivingWorld.huntOrAttackNearest(1);
          if (hRes && hRes.message) setStageEvent(hRes.message);
          renderTownSectionA();
        }
      });

      var btnGather = getEl("btn-town-gather");
      if (btnGather) btnGather.addEventListener("click", function () {
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.gatherResourceHere === "function") {
          var gRes = window.ThaiHistoryLivingWorld.gatherResourceHere();
          if (gRes && gRes.message) setStageEvent(gRes.message);
          renderTownSectionA();
        }
      });

      var btnWho = getEl("btn-town-who");
      if (btnWho) btnWho.addEventListener("click", function () {
        renderTownSectionB();
        playTownSfx("menuTick");
        if (townPlayersHeading) setStageEvent(townPlayersHeading.textContent);
        openTownDrawer("town-sec-b", btnWho);
      });

      var btnInteract = getEl("btn-town-interact");
      if (btnInteract) btnInteract.addEventListener("click", function () {
        playTownSfx("menuSelect");
        var iRes = null;
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.interactHere === "function") {
          iRes = window.ThaiHistoryLivingWorld.interactHere();
        }
        setStageEvent((iRes && iRes.message) ? iRes.message : "โต้ตอบกับจุดปัจจุบัน");
        renderTownSectionA();
        if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
          window.ThaiHistoryVisualStage.refreshNow();
        }
      });

      var btnScan = getEl("btn-town-scan");
      if (btnScan) btnScan.addEventListener("click", function () {
        playTownSfx("menuTick");
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.scanRadar === "function") {
          var res = window.ThaiHistoryLivingWorld.scanRadar();
          if (res && res.message) setStageEvent(res.message);
          else setStageEvent("สแกนรอบตัวแล้ว");
        }
      });

      var btnBag = getEl("btn-town-bag");
      if (btnBag) btnBag.addEventListener("click", function () {
        playTownSfx("menuSelect");
        closeTownDrawer(false);
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.openWorldTab === "function") {
          window.ThaiHistoryLivingWorld.openWorldTab("bag");
        } else if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.openWorld === "function") {
          window.ThaiHistoryLivingWorld.openWorld();
        }
      });

      var btnTime = getEl("btn-town-world-time");
      if (btnTime) btnTime.addEventListener("click", function () {
        playTownSfx("menuTick");
        if (window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.announceFullReport === "function") {
          var rep = window.ThaiHistoryWorldTime.announceFullReport();
          if (typeof rep === "string" && rep) setStageEvent(rep);
        }
      });

      var btnWiki = getEl("btn-town-social-encyclopedia");
      if (btnWiki) btnWiki.addEventListener("click", function () {
        playTownSfx("menuSelect");
        closeTownDrawer(false);
        if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.openEncyclopediaModal === "function") {
          window.ThaiHistoryCultureHeritage.openEncyclopediaModal("encyclopedia");
        }
      });

      var btnNews = getEl("btn-town-era-news");
      if (btnNews) btnNews.addEventListener("click", function () {
        playTownSfx("menuTick");
        if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.announceTownCrierNews === "function") {
          var newsText = window.ThaiHistoryCultureHeritage.announceTownCrierNews({ manual: true });
          if (typeof newsText === "string" && newsText) setStageEvent(newsText);
        }
      });

      var btnOpenF2 = getEl("btn-town-open-f2");
      if (btnOpenF2) btnOpenF2.addEventListener("click", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openAudioMenu === "function") {
          window.ThaiHistoryAudioMMO.openAudioMenu(btnOpenF2);
        }
      });

      // Chat channel buttons, send, repeat, sound toggle
      var chBtns = document.querySelectorAll("[data-town-channel]");
      for (var c = 0; c < chBtns.length; c++) {
        (function (btn) {
          btn.addEventListener("click", function () {
            var ch = btn.getAttribute("data-town-channel") || "world";
            if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.setChannel === "function") {
              window.ThaiHistoryAudioMMO.setChannel(ch);
            }
            playTownSfx("menuTick");
            renderTownSectionC();
            announceSR("ช่องแชต" + btn.textContent);
          });
        })(chBtns[c]);
      }

      function doSendTownChat() {
        if (!townChatInput) return;
        var msg = cleanText(townChatInput.value, 200);
        if (!msg) {
          announceSR("พิมพ์ข้อความก่อนส่ง");
          try { townChatInput.focus(); } catch (_) {}
          return;
        }
        var low = msg.toLowerCase();
        if (low === "/hunt" || low === "/attack" || low === "/ล่า") {
          townChatInput.value = "";
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.huntOrAttackNearest === "function") {
            var hc = window.ThaiHistoryLivingWorld.huntOrAttackNearest(1);
            if (hc && hc.message) setStageEvent(hc.message);
            renderTownSectionA();
          }
          return;
        }
        if (low === "/gather" || low === "/collect" || low === "/เก็บ") {
          townChatInput.value = "";
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.gatherResourceHere === "function") {
            var gc = window.ThaiHistoryLivingWorld.gatherResourceHere();
            if (gc && gc.message) setStageEvent(gc.message);
            renderTownSectionA();
          }
          return;
        }
        if (low.indexOf("/skill") === 0) {
          townChatInput.value = "";
          var skSlot = Number(msg.slice(6).trim()) || 2;
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.useCombatSkill === "function") {
            var sc = window.ThaiHistoryLivingWorld.useCombatSkill(skSlot);
            if (sc && sc.message) setStageEvent(sc.message);
            renderTownSectionA();
          }
          return;
        }
        if (low === "/ud" || low === "/a11y" || low === "/ตั้งค่า") {
          townChatInput.value = "";
          if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openUniversalDesignDrawer === "function") {
            window.ThaiHistoryV34Academy.openUniversalDesignDrawer();
          }
          return;
        }
        if (low === "/blessing" || low === "/พร" || low === "/ระฆัง") {
          townChatInput.value = "";
          if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openBlessingDrawer === "function") {
            window.ThaiHistoryV34Academy.openBlessingDrawer();
          }
          return;
        }
        if (low === "/chronicle" || low === "/recap" || low === "/บันทึก") {
          townChatInput.value = "";
          if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openChronicleDrawer === "function") {
            window.ThaiHistoryV34Academy.openChronicleDrawer();
          }
          return;
        }
        if (low === "/admin" || low === "/แอดมิน" || low === "/gm") {
          townChatInput.value = "";
          if (typeof window.ThaiHistoryOpenAdmin === "function") window.ThaiHistoryOpenAdmin();
          return;
        }
        if (low === "/help" || low === "/ช่วยเหลือ") {
          townChatInput.value = "";
          var helpMsg = "คีย์ลัดหลัก: ปุ่มลูกศรเดิน 4 ทิศ (Shift ค้างวิ่ง), F ล่าศัตรู, E เก็บของหรือขุดแร่, เลข 1 ถึง 5 สกิลและยา, A โต้ตอบ, Backspace ออกอาคาร, S สแกนรอบตัว, J วนล็อกเป้า 3 มิติ, Z ส่งเสียงเป้า, H สถานะ, C พิกัด, D หรือ I กระเป๋า, W คนออนไลน์, R ทวนเหตุการณ์ล่าสุด, T เวลาและอากาศ, K คลังความรู้ 5 สาระ, N ข่าวบ้านเมือง, G หลบสกิลบอสโลก, F2 หรือ M เมนูหลัก v34 แบบ 8 หมวด, ทับ (/) แชต, Control หยุดเสียงพูดทันที";
          setStageEvent(helpMsg);
          announceSR(helpMsg);
          return;
        }
        var mmo = window.ThaiHistoryAudioMMO;
        if (mmo) {
          var ch = (typeof mmo.getActiveChannel === "function") ? mmo.getActiveChannel() : "world";
          if (ch === "whisper") {
            var tgt = (typeof mmo.getWhisperTarget === "function") ? mmo.getWhisperTarget() : "";
            if (!tgt) {
              announceSR("เลือกผู้รับแชตส่วนตัวจากรายชื่อผู้เล่น (W) ก่อนครับ");
              return;
            }
            if (typeof mmo.sendWhisper === "function") mmo.sendWhisper(tgt, msg);
          } else if (typeof mmo.sendChat === "function") {
            mmo.sendChat(msg, ch);
          }
        }
        try {
          if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerChatBubble === "function") {
            var myUidB = (window.ThaiHistoryOnlineAccount && window.ThaiHistoryOnlineAccount.getCurrentUser) ? ((window.ThaiHistoryOnlineAccount.getCurrentUser() || {}).uid || "self") : "self";
            var myAliasB = loadSavedAlias() || "คุณ";
            window.ThaiHistoryVisualStage.triggerChatBubble(myAliasB, msg, myUidB);
          }
        } catch (_) {}
        townChatInput.value = "";
        renderTownSectionC();
      }

      if (townChatSend) townChatSend.addEventListener("click", doSendTownChat);
      if (townChatInput) {
        townChatInput.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") {
            ev.preventDefault();
            doSendTownChat();
          }
        });
      }
      if (townChatRepeat) {
        townChatRepeat.addEventListener("click", function () {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.repeatLatestChatMessage === "function") {
            window.ThaiHistoryAudioMMO.repeatLatestChatMessage();
          }
        });
      }
      if (townChatSound) {
        townChatSound.addEventListener("click", function () {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.toggleChatSound === "function") {
            window.ThaiHistoryAudioMMO.toggleChatSound();
          }
          renderTownSectionC();
        });
      }

      // Drawer D: Activity launchers
      var btnNpc = getEl("btn-town-npc");
      if (btnNpc) btnNpc.addEventListener("click", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryLivingWorld) {
          if (typeof window.ThaiHistoryLivingWorld.openWorldTab === "function") window.ThaiHistoryLivingWorld.openWorldTab("quests");
          else if (typeof window.ThaiHistoryLivingWorld.openWorld === "function") window.ThaiHistoryLivingWorld.openWorld();
          if (typeof window.ThaiHistoryLivingWorld.talkToDistrictNpc === "function") {
            setTimeout(function () { window.ThaiHistoryLivingWorld.talkToDistrictNpc(); }, 120);
          }
        }
      });

      var btnMarket = getEl("btn-town-market");
      if (btnMarket) btnMarket.addEventListener("click", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openMarketMenu === "function") {
          window.ThaiHistoryAudioMMO.openMarketMenu();
        } else if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openAudioMenu === "function") {
          window.ThaiHistoryAudioMMO.openAudioMenu();
        }
      });

      var btnBoss = getEl("btn-town-boss");
      if (btnBoss) btnBoss.addEventListener("click", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openWorldBossMenu === "function") {
          window.ThaiHistoryAudioMMO.openWorldBossMenu();
        } else if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.announceWorldBossAndOnline === "function") {
          window.ThaiHistoryLivingWorld.announceWorldBossAndOnline();
        }
      });

      var btnSocial = getEl("btn-town-social");
      if (btnSocial) btnSocial.addEventListener("click", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.openWorldTab === "function") {
          window.ThaiHistoryLivingWorld.openWorldTab("social");
        } else if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openOnlinePlayersMenu === "function") {
          window.ThaiHistoryAudioMMO.openOnlinePlayersMenu();
        }
      });

      // Drawer E: Privacy & Rename & Secondary Launchers
      if (townHideLocBtn) {
        townHideLocBtn.addEventListener("click", function () {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.toggleHideLocation === "function") {
            window.ThaiHistoryAudioMMO.toggleHideLocation();
          }
          renderTownSectionA();
        });
      }
      if (townRenameBtn) {
        townRenameBtn.addEventListener("click", function () {
          closeTownDrawer(false);
          showNameSetupScreen(loadSavedAlias());
        });
      }
      bindClick("btn-quick-homestead", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryHomestead && typeof window.ThaiHistoryHomestead.openPanel === "function") window.ThaiHistoryHomestead.openPanel();
      });
      bindClick("btn-quick-fishing", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryFishing && typeof window.ThaiHistoryFishing.openPanel === "function") window.ThaiHistoryFishing.openPanel();
      });
      bindClick("btn-open-online-rpg-world", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.openPanel === "function") window.ThaiHistoryOnlineRPG.openPanel();
      });
      bindClick("btn-quick-online-world", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.openPanel === "function") window.ThaiHistoryOnlineRPG.openPanel();
      });
      bindClick("btn-quick-sr-overview", function () {
        if (window.ThaiHistoryPlatform && typeof window.ThaiHistoryPlatform.announceStatusOverview === "function") window.ThaiHistoryPlatform.announceStatusOverview();
      });
      bindClick("btn-quick-staff-dir", function () {
        closeTownDrawer(false);
        if (window.ThaiHistoryStaffRanks && typeof window.ThaiHistoryStaffRanks.openPublicDirectoryModal === "function") window.ThaiHistoryStaffRanks.openPublicDirectoryModal();
      });

      // Live subscriptions to WorldState and AudioMMO events
      if (window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.subscribe === "function") {
        window.ThaiHistoryWorldState.subscribe(function () {
          if (isTownActive()) {
            renderTownSectionA();
            renderTownSectionB();
          }
        });
      }
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.subscribeUiEvents === "function") {
        window.ThaiHistoryAudioMMO.subscribeUiEvents(function (kind) {
          if (!isTownActive()) return;
          if (kind === "presence" || kind === "party" || kind === "pvp") {
            renderTownSectionA();
            renderTownSectionB();
          }
          if (kind === "chat") renderTownSectionC();
          if (kind === "redeem") renderTownRedeemWardrobe();
          if (kind === "mail") {
            var vpsM = window.ThaiHistoryVpsClient;
            updateTownMailSummaryBadge(vpsM && vpsM.getUnreadMailCount ? vpsM.getUnreadMailCount() : 0);
          }
        });
      }

      // Live Leaderboard, Real Online Guilds, Cross-Device Player Mail, Redeem Wardrobe
      function updateTownMailSummaryBadge(unreadCount) {
        var sumEl = getEl("town-mail-summary");
        if (!sumEl) return;
        var count = Math.max(0, Number(unreadCount || 0));
        sumEl.textContent = count > 0
          ? ("กล่องจดหมายข้ามเครื่อง (ยังไม่ได้อ่าน " + count + " ฉบับ)")
          : "กล่องจดหมายข้ามเครื่อง (Cross-Device Player Mail)";
      }

      function renderTownRedeemWardrobe() {
        var activeEl = getEl("town-redeem-active-title");
        var listEl = getEl("town-redeem-collection-list");
        var btnUnequip = getEl("btn-vps-redeem-unequip");
        var mmo = window.ThaiHistoryAudioMMO;
        var wd = (mmo && typeof mmo.getRedeemedCollection === "function")
          ? mmo.getRedeemedCollection()
          : { equippedCode: "", equippedTitle: "", items: [] };
        if (activeEl) {
          activeEl.textContent = wd.equippedTitle
            ? ("ฉายาและของแต่งกายที่กำลังสวมใส่: " + wd.equippedTitle)
            : "ฉายาและของแต่งกายที่กำลังสวมใส่: ยังไม่ได้สวมใส่";
        }
        if (btnUnequip) {
          btnUnequip.disabled = !wd.equippedTitle;
        }
        if (listEl) {
          listEl.innerHTML = "";
          if (!wd.items || !wd.items.length) {
            var liEmpty = document.createElement("li");
            liEmpty.className = "muted";
            liEmpty.textContent = "ยังไม่มีฉายาหรือของแต่งกายที่ปลดล็อกจากการแลกโค้ด";
            listEl.appendChild(liEmpty);
          } else {
            wd.items.forEach(function (it) {
              var li = document.createElement("li");
              li.style.marginBottom = "8px";
              var isEq = Boolean(wd.equippedCode && String(it.code || "").toUpperCase() === wd.equippedCode);
              var labelSpan = document.createElement("span");
              labelSpan.textContent = (isEq ? "[กำลังสวมใส่อยู่] " : "") + String(it.title || it.itemName || it.code) + " (รหัส: " + String(it.code || "") + ") ";
              li.appendChild(labelSpan);
              var btnEq = document.createElement("button");
              btnEq.type = "button";
              btnEq.className = isEq ? "btn" : "btn btn-primary";
              btnEq.style.minHeight = "44px";
              btnEq.disabled = isEq;
              btnEq.setAttribute("data-equip-redeem-code", String(it.code || ""));
              btnEq.setAttribute("aria-label", (isEq ? "กำลังสวมใส่ " : "สวมใส่ฉายาและของแต่งกาย ") + String(it.title || it.code || ""));
              btnEq.textContent = isEq ? "กำลังสวมใส่อยู่" : "สวมใส่";
              li.appendChild(btnEq);
              listEl.appendChild(li);
            });
          }
        }
      }

      function renderTownVpsGuildUI() {
        var vps = window.ThaiHistoryVpsClient;
        var stEl = getEl("town-guild-status");
        var listEl = getEl("town-vps-guilds-list");
        var chatEl = getEl("town-vps-guild-chat-log");
        var btnLeave = getEl("btn-vps-guild-leave");
        var myGuild = (vps && typeof vps.getGuild === "function") ? vps.getGuild() : null;
        var guilds = (vps && typeof vps.getGuildsList === "function") ? vps.getGuildsList() : [];
        if (stEl) {
          if (myGuild && myGuild.name) {
            stEl.textContent = "กิลด์ปัจจุบันของคุณ: " + myGuild.name + (myGuild.tag ? (" [" + myGuild.tag + "]") : "") + " | สมาชิก " + Number(myGuild.memberCount || (Array.isArray(myGuild.members) ? myGuild.members.length : 1)) + " คน";
          } else {
            stEl.textContent = "คุณยังไม่ได้สังกัดกิลด์ออนไลน์ สามารถสร้างกิลด์ใหม่หรือเลือกเข้าร่วมจากรายการด้านล่างได้ครับ";
          }
        }
        if (btnLeave) {
          btnLeave.disabled = !myGuild;
        }
        if (listEl) {
          listEl.innerHTML = "";
          if (!guilds.length) {
            var li0 = document.createElement("li");
            li0.className = "muted";
            li0.textContent = "ยังไม่มีรายการกิลด์ออนไลน์ กดรีเฟรชรายชื่อกิลด์หรือสร้างกิลด์แรกได้เลยครับ";
            listEl.appendChild(li0);
          } else {
            guilds.forEach(function (g) {
              var li = document.createElement("li");
              li.style.marginBottom = "8px";
              var span = document.createElement("span");
              span.textContent = String(g.name || "กิลด์") + (g.tag ? (" [" + g.tag + "]") : "") + " — สมาชิก " + Number(g.memberCount || 0) + " คน ";
              li.appendChild(span);
              if (!myGuild || myGuild.id !== g.id) {
                var btnJ = document.createElement("button");
                btnJ.type = "button";
                btnJ.className = "btn";
                btnJ.style.minHeight = "44px";
                btnJ.setAttribute("data-join-guild-id", String(g.id || ""));
                btnJ.setAttribute("aria-label", "เข้าร่วมกิลด์ " + String(g.name || ""));
                btnJ.textContent = "เข้าร่วมกิลด์นี้";
                li.appendChild(btnJ);
              }
              listEl.appendChild(li);
            });
          }
        }
        if (chatEl && vps && typeof vps.getChatHistory === "function") {
          var gChats = vps.getChatHistory("guild").slice(-15);
          chatEl.innerHTML = "";
          if (!gChats.length) {
            var cli0 = document.createElement("li");
            cli0.className = "muted";
            cli0.textContent = "ยังไม่มีข้อความในห้องแชตส่วนตัวของกิลด์";
            chatEl.appendChild(cli0);
          } else {
            gChats.forEach(function (c) {
              var cli = document.createElement("li");
              cli.textContent = String(c.displayName || "สมาชิกกิลด์") + ": " + String(c.message || "");
              chatEl.appendChild(cli);
            });
          }
        }
      }

      function loadTownVpsLeaderboard(sortBy, opts) {
        var vps = window.ThaiHistoryVpsClient;
        var stEl = getEl("town-leaderboard-status");
        var listEl = getEl("town-leaderboard-list");
        var sortKey = sortBy || "level";
        var silentToggle = Boolean(opts && opts.fromToggle);
        var labels = {
          level: "เลเวลสูงสุด",
          gold: "เหรียญทองสูงสุด",
          civic_rep: "บารมีพลเมืองสูงสุด",
          encyclopedia_score: "คลังความรู้ 5 สาระสูงสุด"
        };
        if (stEl) stEl.textContent = "กำลังโหลดตารางจัดอันดับสด (" + (labels[sortKey] || sortKey) + ") จากเซิร์ฟเวอร์...";
        if (!vps || typeof vps.getLeaderboard !== "function") {
          if (stEl) stEl.textContent = "ไม่สามารถเชื่อมต่อตารางจัดอันดับได้ในขณะนี้";
          return;
        }
        vps.getLeaderboard(sortKey, 20).then(function (res) {
          if (!res || !res.ok || !res.data || !Array.isArray(res.data.entries)) {
            if (stEl) stEl.textContent = (res && (res.message || (res.data && res.data.message))) || "โหลดตารางจัดอันดับไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ";
            return;
          }
          var entries = res.data.entries;
          if (listEl) {
            listEl.innerHTML = "";
            if (!entries.length) {
              var liEmpty = document.createElement("li");
              liEmpty.className = "muted";
              liEmpty.textContent = "ยังไม่มีข้อมูลผู้เล่นในตารางจัดอันดับ";
              listEl.appendChild(liEmpty);
            } else {
              entries.forEach(function (e) {
                var li = document.createElement("li");
                li.textContent = "อันดับ " + Number(e.rank || 0) + ": " + String(e.displayName || "นักเดินทาง") +
                  " | เลเวล " + Number(e.level || 1) +
                  " | ทอง " + Number(e.gold || 0) +
                  " | บารมีพลเมือง " + Number(e.civicRep || 0) +
                  " | คลังความรู้ " + Number(e.encyclopediaScore || 0);
                listEl.appendChild(li);
              });
            }
          }
          var doneMsg = "โหลดตารางจัดอันดับสดหมวด" + (labels[sortKey] || sortKey) + "แล้ว จำนวน " + entries.length + " อันดับ";
          if (stEl) stEl.textContent = doneMsg;
          if (!silentToggle) announceSR(doneMsg);
        });
      }

      function loadTownVpsMailInbox(opts) {
        var vps = window.ThaiHistoryVpsClient;
        var stEl = getEl("town-mail-status");
        var listEl = getEl("town-vps-mail-list");
        var silentToggle = Boolean(opts && opts.fromToggle);
        if (stEl) stEl.textContent = "กำลังโหลดกล่องจดหมายข้ามเครื่อง...";
        if (!vps || typeof vps.getMail !== "function") {
          if (stEl) stEl.textContent = "ระบบจดหมายข้ามเครื่องยังไม่พร้อมใช้งาน";
          return;
        }
        vps.getMail(30).then(function (res) {
          if (!res || !res.ok || !res.data) {
            if (stEl) stEl.textContent = (res && (res.message || (res.data && res.data.message))) || "โหลดกล่องจดหมายไม่สำเร็จ กรุณาตรวจสอบการเข้าสู่ระบบด้วยบัญชี Google หรืออีเมลครับ";
            return;
          }
          var inbox = Array.isArray(res.data.inbox) ? res.data.inbox : [];
          var unread = Number(res.data.unreadCount || 0);
          updateTownMailSummaryBadge(unread);
          if (listEl) {
            listEl.innerHTML = "";
            if (!inbox.length) {
              var liEmpty = document.createElement("li");
              liEmpty.className = "muted";
              liEmpty.textContent = "ยังไม่มีจดหมายในกล่องรับของคุณ";
              listEl.appendChild(liEmpty);
            } else {
              inbox.forEach(function (m) {
                var li = document.createElement("li");
                li.style.marginBottom = "10px";
                var prefix = m.isRead ? "[อ่านแล้ว] " : "[ยังไม่ได้อ่าน] ";
                var textSpan = document.createElement("span");
                textSpan.textContent = prefix + "จาก " + String(m.fromName || "ผู้เล่น") + " | เรื่อง: " + String(m.subject || "-") + " — " + String(m.body || "") + " ";
                li.appendChild(textSpan);
                if (!m.isRead) {
                  var btnRead = document.createElement("button");
                  btnRead.type = "button";
                  btnRead.className = "btn";
                  btnRead.style.minHeight = "44px";
                  btnRead.setAttribute("data-read-mail-id", String(m.id || ""));
                  btnRead.setAttribute("aria-label", "ทำเครื่องหมายว่าอ่านจดหมายเรื่อง " + String(m.subject || "") + " แล้ว");
                  btnRead.textContent = "ทำเครื่องหมายว่าอ่านแล้ว";
                  li.appendChild(btnRead);
                }
                listEl.appendChild(li);
              });
            }
          }
          var msg = "โหลดกล่องจดหมายข้ามเครื่องแล้ว มีทั้งหมด " + inbox.length + " ฉบับ (ยังไม่ได้อ่าน " + unread + " ฉบับ)";
          if (stEl) stEl.textContent = msg;
          if (!silentToggle) announceSR(msg);
        });
      }

      var lbSortBtns = document.querySelectorAll("[data-lb-sort]");
      for (var lbi = 0; lbi < lbSortBtns.length; lbi++) {
        lbSortBtns[lbi].addEventListener("click", function () {
          loadTownVpsLeaderboard(this.getAttribute("data-lb-sort") || "level");
        });
      }

      var lbDetailsEl = getEl("town-leaderboard-details");
      if (lbDetailsEl) {
        lbDetailsEl.addEventListener("toggle", function () {
          if (this.open) loadTownVpsLeaderboard("level", { fromToggle: true });
        });
      }
      var guildDetailsEl = getEl("town-guild-details");
      if (guildDetailsEl) {
        guildDetailsEl.addEventListener("toggle", function () {
          if (this.open) {
            renderTownVpsGuildUI();
            if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.listGuilds === "function") {
              window.ThaiHistoryAudioMMO.listGuilds(30);
            }
          }
        });
      }
      var mailDetailsEl = getEl("town-mail-details");
      if (mailDetailsEl) {
        mailDetailsEl.addEventListener("toggle", function () {
          if (this.open) loadTownVpsMailInbox({ fromToggle: true });
        });
      }
      var redeemDetailsEl = getEl("town-redeem-details");
      if (redeemDetailsEl) {
        redeemDetailsEl.addEventListener("toggle", function () {
          if (this.open) renderTownRedeemWardrobe();
        });
      }

      var btnGuildCreate = getEl("btn-vps-guild-create");
      if (btnGuildCreate) {
        btnGuildCreate.addEventListener("click", function () {
          var nameInp = getEl("input-vps-guild-name");
          var tagInp = getEl("input-vps-guild-tag");
          var gName = nameInp ? String(nameInp.value || "").trim() : "";
          var gTag = tagInp ? String(tagInp.value || "").trim() : "";
          if (gName.length < 2) {
            announceSR("กรุณากรอกชื่อกิลด์อย่างน้อย 2 ตัวอักษรครับ");
            if (nameInp) nameInp.focus();
            return;
          }
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.createGuild === "function") {
            window.ThaiHistoryAudioMMO.createGuild(gName, gTag, "กิลด์ประวัติศาสตร์ไทย");
            if (nameInp) nameInp.value = "";
            if (tagInp) tagInp.value = "";
          }
        });
      }
      var btnGuildList = getEl("btn-vps-guild-list");
      if (btnGuildList) {
        btnGuildList.addEventListener("click", function () {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.listGuilds === "function") {
            window.ThaiHistoryAudioMMO.listGuilds(30);
          }
        });
      }
      var btnGuildLeave = getEl("btn-vps-guild-leave");
      if (btnGuildLeave) {
        btnGuildLeave.addEventListener("click", function () {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.leaveGuild === "function") {
            window.ThaiHistoryAudioMMO.leaveGuild();
          }
        });
      }
      var guildsListEl = getEl("town-vps-guilds-list");
      if (guildsListEl) {
        guildsListEl.addEventListener("click", function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest("[data-join-guild-id]") : null;
          if (!btn) return;
          var gid = btn.getAttribute("data-join-guild-id");
          if (gid && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.joinGuild === "function") {
            window.ThaiHistoryAudioMMO.joinGuild(gid);
          }
        });
      }
      var btnGuildChatSend = getEl("btn-vps-guild-chat-send");
      if (btnGuildChatSend) {
        btnGuildChatSend.addEventListener("click", function () {
          var inp = getEl("input-vps-guild-chat");
          var txt = inp ? String(inp.value || "").trim() : "";
          if (!txt) return;
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.sendGuildChat === "function") {
            window.ThaiHistoryAudioMMO.sendGuildChat(txt);
            if (inp) inp.value = "";
          }
        });
      }

      var btnMailRefresh = getEl("btn-vps-mail-refresh");
      if (btnMailRefresh) btnMailRefresh.addEventListener("click", function () { loadTownVpsMailInbox(); });

      var mailListEl = getEl("town-vps-mail-list");
      if (mailListEl) {
        mailListEl.addEventListener("click", function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest("[data-read-mail-id]") : null;
          if (!btn) return;
          var mid = btn.getAttribute("data-read-mail-id");
          if (mid && window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.markMailRead === "function") {
            window.ThaiHistoryVpsClient.markMailRead(mid).then(function () {
              loadTownVpsMailInbox();
              var refBtn = getEl("btn-vps-mail-refresh");
              if (refBtn && typeof refBtn.focus === "function") {
                try { refBtn.focus({ preventScroll: true }); } catch (_) {}
              }
            });
          }
        });
      }

      var btnMailSend = getEl("btn-vps-mail-send");
      if (btnMailSend) {
        btnMailSend.addEventListener("click", function () {
          var toInp = getEl("input-vps-mail-to");
          var subjInp = getEl("input-vps-mail-subject");
          var bodyInp = getEl("input-vps-mail-body");
          var stEl = getEl("town-mail-status");
          var toName = toInp ? String(toInp.value || "").trim() : "";
          var subject = subjInp ? String(subjInp.value || "").trim() : "";
          var body = bodyInp ? String(bodyInp.value || "").trim() : "";
          if (!toName || !subject || !body) {
            var warnMsg = "กรุณากรอกชื่อผู้รับ หัวข้อ และข้อความจดหมายให้ครบถ้วนครับ";
            if (stEl) stEl.textContent = warnMsg;
            announceSR(warnMsg);
            return;
          }
          if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.sendMail === "function") {
            if (stEl) stEl.textContent = "กำลังส่งจดหมายถึง " + toName + "...";
            window.ThaiHistoryVpsClient.sendMail({ toName: toName, subject: subject, body: body }).then(function (res) {
              if (res && res.ok) {
                var okMsg = "ส่งจดหมายถึง " + toName + " เรียบร้อยแล้วครับ";
                if (stEl) stEl.textContent = okMsg;
                announceSR(okMsg);
                if (subjInp) subjInp.value = "";
                if (bodyInp) bodyInp.value = "";
              } else {
                var errMsg = (res && (res.message || (res.data && res.data.message))) || "ส่งจดหมายไม่สำเร็จ กรุณาตรวจสอบชื่อผู้รับอีกครั้งครับ";
                if (stEl) stEl.textContent = errMsg;
                announceSR(errMsg);
              }
            });
          }
        });
      }

      var btnRedeem = getEl("btn-vps-redeem-submit");
      if (btnRedeem) {
        btnRedeem.addEventListener("click", function () {
          var inp = getEl("input-vps-redeem-code");
          var stEl = getEl("town-redeem-status");
          var code = inp ? String(inp.value || "").trim().toUpperCase() : "";
          if (!code) {
            var emptyMsg = "กรุณากรอกรหัสโค้ดก่อนกดแลกรับครับ";
            if (stEl) stEl.textContent = emptyMsg;
            announceSR(emptyMsg);
            if (inp) inp.focus();
            return;
          }
          var claimer = (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.claimRedeemCode === "function")
            ? window.ThaiHistoryAudioMMO.claimRedeemCode(code)
            : (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.redeemCode === "function"
                ? window.ThaiHistoryVpsClient.redeemCode(code)
                : Promise.resolve({ ok: false, error: "VPS_UNAVAILABLE" }));
          if (stEl) stEl.textContent = "กำลังตรวจสอบโค้ด " + code + " บนเซิร์ฟเวอร์...";
          claimer.then(function (res) {
            if (res && res.ok && res.data) {
              var rew = res.data.reward || {};
              var okMsg = res.message || ("แลกรับโค้ด " + code + " สำเร็จ! ได้รับ " + String(rew.title || "ของรางวัลกิจกรรม") +
                (rew.rewardGold > 0 ? (" และโบนัสกิจกรรม " + Number(rew.rewardGold) + " เหรียญ") : ""));
              if (stEl) stEl.textContent = okMsg;
              announceSR(okMsg);
              if (inp) inp.value = "";
              renderTownRedeemWardrobe();
            } else {
              var errMsg = (res && (res.message || (res.data && res.data.message))) || "ไม่สามารถแลกรับโค้ดนี้ได้ (โค้ดไม่ถูกต้อง หมดอายุ หรือคุณเคยรับไปแล้ว)";
              if (stEl) stEl.textContent = errMsg;
              announceSR(errMsg);
            }
          });
        });
      }

      var redeemListEl = getEl("town-redeem-collection-list");
      if (redeemListEl) {
        redeemListEl.addEventListener("click", function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest("[data-equip-redeem-code]") : null;
          if (!btn) return;
          var rCode = btn.getAttribute("data-equip-redeem-code");
          if (rCode && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.equipRedeemedTitle === "function") {
            var eqRes = window.ThaiHistoryAudioMMO.equipRedeemedTitle(rCode);
            var stEl = getEl("town-redeem-status");
            if (stEl && eqRes && eqRes.message) stEl.textContent = eqRes.message;
            renderTownRedeemWardrobe();
          }
        });
      }
      var btnRedeemUnequip = getEl("btn-vps-redeem-unequip");
      if (btnRedeemUnequip) {
        btnRedeemUnequip.addEventListener("click", function () {
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.unequipRedeemedTitle === "function") {
            var uRes = window.ThaiHistoryAudioMMO.unequipRedeemedTitle();
            var stEl = getEl("town-redeem-status");
            if (stEl && uRes && uRes.message) stEl.textContent = uRes.message;
            renderTownRedeemWardrobe();
          }
        });
      }
      renderTownRedeemWardrobe();
      if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.getUnreadMailCount === "function") {
        updateTownMailSummaryBadge(window.ThaiHistoryVpsClient.getUnreadMailCount());
      }

      if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.subscribe === "function") {
        window.ThaiHistoryVpsClient.subscribe(function (evType, payload) {
          if (evType === "auth_ok" || evType === "mail_received" || evType === "mail_inbox_updated" || evType === "mail_read") {
            var unreadNow = window.ThaiHistoryVpsClient.getUnreadMailCount ? window.ThaiHistoryVpsClient.getUnreadMailCount() : 0;
            updateTownMailSummaryBadge(unreadNow);
          }
          if (!isTownActive()) return;
          if (evType === "status" || evType === "auth_ok" || evType === "economy_update") {
            renderTownSectionA();
          }
          if (evType === "auth_ok" || evType === "zone_changed" || evType === "player_joined" || evType === "player_left" || evType === "player_joined_zone" || evType === "player_left_zone" || evType === "pvp_challenged" || evType === "pvp_started" || evType === "pvp_ended" || evType === "party_update" || evType === "party_left") {
            renderTownSectionA();
            renderTownSectionB();
          }
          if (evType === "chat_message") {
            renderTownSectionC();
            if (payload && payload.channel === "whisper" && window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.notifyBackgroundEvent === "function") {
              window.ThaiHistoryDevicePermissions.notifyBackgroundEvent(
                "ข้อความกระซิบใหม่",
                cleanText((payload.senderName || "เพื่อน") + ": " + (payload.text || ""), 100),
                "whisper"
              );
            }
          }
          if (evType === "party_update" && payload && window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.notifyBackgroundEvent === "function") {
            window.ThaiHistoryDevicePermissions.notifyBackgroundEvent("อัปเดตปาร์ตี้", "มีคำชวนหรือความเคลื่อนไหวในปาร์ตี้ของคุณครับ", "party");
          }
          if (evType === "auth_ok" || evType === "guild_updated" || evType === "guild_left" || evType === "guild_list_result" || evType === "guild_chat_message") {
            renderTownVpsGuildUI();
          }
          if (evType === "boss_telegraph" && payload) {
            setStageEvent("เตือนบอสโลก! " + cleanText(payload.attackName || "โจมตีหนัก", 48) + " — กด G เพื่อหลบใน 3 วินาที!");
            if (window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.notifyBackgroundEvent === "function") {
              window.ThaiHistoryDevicePermissions.notifyBackgroundEvent("เตือนบอสโลก!", cleanText(payload.attackName || "บอสโลกกำลังโจมตี", 80), "boss");
            }
          } else if (evType === "boss_dodge_ok") {
            setStageEvent("หลบการโจมตีบอสโลกสำเร็จ! ได้โบนัสโต้กลับ +20");
          } else if (evType === "world_event_started" && payload && payload.event) {
            setStageEvent("กิจกรรมโลกเริ่มแล้ว: " + cleanText(payload.event.title || "กิจกรรมประวัติศาสตร์ไทย", 64) + " (เปิดเมนู F2 เพื่อเข้าร่วม)");
            if (window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.notifyBackgroundEvent === "function") {
              window.ThaiHistoryDevicePermissions.notifyBackgroundEvent("กิจกรรมโลกเริ่มแล้ว!", cleanText(payload.event.title || "กิจกรรมประวัติศาสตร์ไทย", 80), "world_event");
            }
          } else if (evType === "friend_online" && payload) {
            setStageEvent("เพื่อนออนไลน์แล้ว: " + cleanText(payload.displayName || "สหายของคุณ", 40));
          } else if (evType === "raid_update" && payload && payload.raid) {
            setStageEvent("ศึก Co-op " + cleanText(payload.raid.title || "", 48) + " เวฟ " + Number(payload.raid.wave || 1) + "/" + Number(payload.raid.maxWaves || 3));
          } else if (evType === "entity_defeated" && payload) {
            setStageEvent("ปราบ " + cleanText(payload.entityName || "ศัตรู", 40) + " สำเร็จ! +" + Number(payload.rewardGold || 0) + " เหรียญ");
          }
          if (evType === "mail_received") {
            var mSt = getEl("town-mail-status");
            var unread = window.ThaiHistoryVpsClient.getUnreadMailCount ? window.ThaiHistoryVpsClient.getUnreadMailCount() : 1;
            if (mSt) mSt.textContent = "คุณมีจดหมายใหม่ยังไม่ได้อ่าน " + unread + " ฉบับ กดปุ่มรีเฟรชกล่องจดหมายเพื่อเปิดอ่านครับ";
            if (window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.notifyBackgroundEvent === "function") {
              window.ThaiHistoryDevicePermissions.notifyBackgroundEvent("มีจดหมายใหม่ในเกม", "คุณมีจดหมายยังไม่ได้อ่าน " + unread + " ฉบับครับ", "mail");
            }
          }
        });
      }

      // Helper: Normalize keyboard layout so hotkeys work seamlessly even on Thai keyboard layout (Kedmanee)
      function resolveLiveStageKey(ev) {
        try {
          if (window.ThaiHistoryPlatform && typeof window.ThaiHistoryPlatform.normalizeKey === "function") {
            var nk = window.ThaiHistoryPlatform.normalizeKey(ev);
            if (nk && /^[a-z0-9/?]$/.test(nk)) return nk;
          }
        } catch (_) {}
        var code = String(ev.code || "");
        if (/^Key([A-Z])$/.test(code)) return code.slice(3).toLowerCase();
        if (/^Digit([0-9])$/.test(code)) return code.slice(5);
        if (code === "Slash") return ev.shiftKey ? "?" : "/";
        return String(ev.key || "").toLowerCase();
      }

      // BGT/NVGT-style steady key-hold walk loop (independent of OS key-repeat delay)
      var heldWalkState = { key: "", dir: "", shift: false, timer: null };
      var arrowDirMap = { ArrowUp: "north", ArrowDown: "south", ArrowLeft: "west", ArrowRight: "east" };

      function stopHeldWalkLoop() {
        heldWalkState.key = "";
        heldWalkState.dir = "";
        heldWalkState.shift = false;
        if (heldWalkState.timer) {
          clearTimeout(heldWalkState.timer);
          heldWalkState.timer = null;
        }
      }

      function scheduleNextHeldWalkStep() {
        if (!heldWalkState.dir) return;
        var cadenceMs = heldWalkState.shift ? 115 : 205;
        heldWalkState.timer = setTimeout(function () {
          heldWalkState.timer = null;
          if (!heldWalkState.dir) return;
          if (!isTownActive() || activeTownDrawerId || (typeof document !== "undefined" && document.hidden)) {
            stopHeldWalkLoop();
            return;
          }
          var lwCheck = getEl("lw-modal");
          if (lwCheck && lwCheck.style.display === "block") { stopHeldWalkLoop(); return; }
          doWalkDirection(heldWalkState.dir, heldWalkState.shift);
          scheduleNextHeldWalkStep();
        }, cadenceMs);
      }

      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("keyup", function (ev) {
          if (!ev) return;
          if (ev.key === "Shift") {
            heldWalkState.shift = false;
            return;
          }
          if (ev.key && ev.key === heldWalkState.key) {
            stopHeldWalkLoop();
          }
        });
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) stopHeldWalkLoop();
        });
      }
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("blur", stopHeldWalkLoop);
      }

      // Keyboard Arrow-only walk + Dark Horizon style online RPG hotkeys on Live Stage (NEVER W/A/S/D for walking!)
      document.addEventListener("keydown", function (ev) {
        if (!ev) return;
        if (!isTownActive()) return;

        // Instant stop TTS / NPC speech on solo Control key (standard screen-reader / audio-game habit)
        if (ev.key === "Control" && !ev.altKey && !ev.shiftKey && !ev.metaKey) {
          try { if (window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") window.speechSynthesis.cancel(); } catch (_) {}
          try { if (window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.stopNpcSpeech === "function") window.ThaiHistoryV34AudioStudio.stopNpcSpeech(); } catch (_) {}
          try { if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.stopSpeechNow === "function") window.ThaiHistoryAudioMMO.stopSpeechNow(); } catch (_) {}
          return;
        }

        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

        // Close active drawer on Escape first
        if (ev.key === "Escape" && activeTownDrawerId) {
          ev.preventDefault();
          ev.stopPropagation();
          closeTownDrawer(true);
          return;
        }

        var lwModal = getEl("lw-modal");
        if (lwModal && lwModal.style.display === "block") return;
        var mmoMenu = getEl("th-audio-mmo-menu");
        if (mmoMenu && mmoMenu.style.display !== "none" && !mmoMenu.hidden) return;
        if (activeTownDrawerId) return;

        var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        var k = String(ev.key || "");
        var kl = resolveLiveStageKey(ev);

        if (k === "F2") {
          ev.preventDefault();
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openAudioMenu === "function") {
            window.ThaiHistoryAudioMMO.openAudioMenu(document.activeElement);
          }
          return;
        }
        if (kl === "m" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openAudioMenu === "function") {
            window.ThaiHistoryAudioMMO.openAudioMenu(document.activeElement);
          }
          return;
        }

        // BGT/NVGT History Navigation (PageUp/PageDown + [ / ] and Shift+PageUp/PageDown for category switch)
        if (k === "PageUp" || k === "PageDown" || (!ev.shiftKey && (k === "[" || k === "]"))) {
          ev.preventDefault();
          if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
            window.THRealAudio.playRealSfx("menu_tick", { volume: 0.42 });
          } else {
            playTownSfx("menuTick");
          }
          if (window.ThaiHistoryAudioMMO) {
            if (ev.shiftKey && typeof window.ThaiHistoryAudioMMO.switchHistoryCategory === "function") {
              window.ThaiHistoryAudioMMO.switchHistoryCategory(k === "PageUp" ? -1 : 1);
            } else if (typeof window.ThaiHistoryAudioMMO.stepHistory === "function") {
              window.ThaiHistoryAudioMMO.stepHistory((k === "PageUp" || k === "[") ? -1 : 1);
            }
          }
          return;
        }

        if (k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowRight") {
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.moveStep === "function") {
            ev.preventDefault();
            var nextDir = arrowDirMap[k];
            heldWalkState.shift = !!ev.shiftKey;
            if (ev.repeat && heldWalkState.key === k && heldWalkState.timer) {
              // Ignore OS key-repeat jitter while our smooth BGT/NVGT cadence timer is driving steps
              return;
            }
            if (heldWalkState.key !== k) {
              stopHeldWalkLoop();
              heldWalkState.key = k;
              heldWalkState.dir = nextDir;
              heldWalkState.shift = !!ev.shiftKey;
              doWalkDirection(nextDir, heldWalkState.shift);
              scheduleNextHeldWalkStep();
            } else if (!heldWalkState.timer) {
              doWalkDirection(nextDir, heldWalkState.shift);
              scheduleNextHeldWalkStep();
            }
          }
          return;
        }

        if (k === "Backspace") {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.exitBuilding === "function") {
            var exitRes = window.ThaiHistoryLivingWorld.exitBuilding();
            if (exitRes && exitRes.message) setStageEvent(exitRes.message);
            renderTownSectionA();
          }
          return;
        }

        if ((kl === "/" || ev.code === "Slash") && !ev.shiftKey) {
          if (townChatInput) {
            ev.preventDefault();
            try { townChatInput.focus(); } catch (_) {}
            announceSR("ช่องพิมพ์แชตหรือคำสั่ง เช่น /hunt /gather /ud");
          }
          return;
        }

        if (k === "?" || kl === "?" || (ev.code === "Slash" && ev.shiftKey)) {
          ev.preventDefault();
          var guideMsg = "คีย์ลัดหลัก: ปุ่มลูกศรเดิน 4 ทิศ (Shift ค้างวิ่ง), F ล่าศัตรู, E เก็บของหรือขุดแร่, เลข 1 ถึง 5 สกิลและยา, A โต้ตอบ, Backspace ออกอาคาร, S สแกนรอบตัว, L สำรวจรอบจุดยืน, B ตรวจความหิวและแรงกาย, J วนล็อกเป้า 3 มิติ, Z ส่งเสียงเป้า, V เปิดปิดเสียงนำทางอัตโนมัติ, H สถานะ, C พิกัด, D หรือ I กระเป๋า, W คนออนไลน์, R ทวนเหตุการณ์ล่าสุด, T เวลาและอากาศ, K คลังความรู้ 5 สาระ, N ข่าวบ้านเมือง, G หลบสกิลบอสโลก, F2 หรือ M เมนูหลัก v34 แบบ 8 หมวด, ทับ (/) แชต, Control หยุดเสียงพูดทันที";
          setStageEvent(guideMsg);
          announceSR(guideMsg);
          return;
        }

        // MMORPG Skill Bar 1-5 (1 โจมตี, 2 ท่าไม้ตายประจำยุค, 3 ตั้งรับ+ฟื้นเลือด, 4 ดื่มยาด่วน, 5 เก็บเกี่ยวด่วน)
        if (/^[1-5]$/.test(kl) && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.useCombatSkill === "function") {
            var skRes = window.ThaiHistoryLivingWorld.useCombatSkill(Number(kl));
            if (skRes && skRes.message) setStageEvent(skRes.message);
            renderTownSectionA();
          }
          return;
        }

        if (kl === "f" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.huntOrAttackNearest === "function") {
            var huntRes = window.ThaiHistoryLivingWorld.huntOrAttackNearest(1);
            if (huntRes && huntRes.message) setStageEvent(huntRes.message);
            renderTownSectionA();
          }
        } else if (kl === "e" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.gatherResourceHere === "function") {
            var gatherRes = window.ThaiHistoryLivingWorld.gatherResourceHere();
            if (gatherRes && gatherRes.message) setStageEvent(gatherRes.message);
            renderTownSectionA();
          }
        } else if (kl === "w" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuTick");
          renderTownSectionB();
          if (townPlayersHeading) {
            setStageEvent(townPlayersHeading.textContent);
            announceSR(townPlayersHeading.textContent);
          }
        } else if ((kl === "a" && !ev.shiftKey) || (k === " " && tag !== "BUTTON" && tag !== "A")) {
          ev.preventDefault();
          playTownSfx("menuSelect");
          var interRes = null;
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.interactHere === "function") {
            interRes = window.ThaiHistoryLivingWorld.interactHere();
          }
          setStageEvent((interRes && interRes.message) ? interRes.message : "โต้ตอบกับจุดปัจจุบัน");
          renderTownSectionA();
          if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
            window.ThaiHistoryVisualStage.refreshNow();
          }
        } else if (kl === "s" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuTick");
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.scanRadar === "function") {
            var scanRes = window.ThaiHistoryLivingWorld.scanRadar();
            if (scanRes && scanRes.message) setStageEvent(scanRes.message);
          }
        } else if ((kl === "d" || kl === "i") && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuSelect");
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.openWorldTab === "function") {
            window.ThaiHistoryLivingWorld.openWorldTab("bag");
          }
        } else if (kl === "h" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuTick");
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.readQuickStatus === "function") {
            var stRes = window.ThaiHistoryLivingWorld.readQuickStatus();
            if (stRes && stRes.message) setStageEvent(stRes.message);
          }
        } else if (kl === "c" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuTick");
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.readPosition === "function") {
            var posRes = window.ThaiHistoryLivingWorld.readPosition();
            if (posRes && posRes.message) setStageEvent(posRes.message);
          }
        } else if (kl === "j" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.cycleNearbyTargetStereo === "function") {
            var cycRes = window.ThaiHistoryLivingWorld.cycleNearbyTargetStereo();
            if (cycRes && cycRes.message) setStageEvent("ล็อกเป้า: " + cycRes.message);
          }
        } else if (kl === "z" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.pingLockedBeacon === "function") {
            window.ThaiHistoryLivingWorld.pingLockedBeacon();
          }
        } else if (kl === "r" && !ev.shiftKey) {
          ev.preventDefault();
          var evEl = getEl("town-stage-last-event");
          var lastTxt = (evEl && evEl.textContent) ? evEl.textContent : "ยังไม่มีเหตุการณ์ล่าสุด";
          announceSR("เหตุการณ์ล่าสุด: " + lastTxt);
        } else if (kl === "t" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuTick");
          if (window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.announceFullReport === "function") {
            var tRep = window.ThaiHistoryWorldTime.announceFullReport();
            if (typeof tRep === "string" && tRep) setStageEvent(tRep);
          }
        } else if (kl === "k" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuSelect");
          if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.openEncyclopediaModal === "function") {
            window.ThaiHistoryCultureHeritage.openEncyclopediaModal("encyclopedia");
          }
        } else if (kl === "n" && !ev.shiftKey) {
          ev.preventDefault();
          playTownSfx("menuTick");
          if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.announceTownCrierNews === "function") {
            var nRep = window.ThaiHistoryCultureHeritage.announceTownCrierNews({ manual: true });
            if (typeof nRep === "string" && nRep) setStageEvent(nRep);
          }
        } else if (kl === "g" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.dodgeWorldBoss === "function") {
            window.ThaiHistoryAudioMMO.dodgeWorldBoss();
          }
          setStageEvent("ตั้งท่าหลบการโจมตีบอสโลก (G)");
        } else if (kl === "l" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.lookAroundHere === "function") {
            var lookRes = window.ThaiHistoryLivingWorld.lookAroundHere();
            if (lookRes && lookRes.message) setStageEvent(lookRes.message);
          }
        } else if (kl === "b" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.readSurvivalNeeds === "function") {
            var needRes = window.ThaiHistoryLivingWorld.readSurvivalNeeds();
            if (needRes && needRes.message) setStageEvent(needRes.message);
          }
        } else if (kl === "v" && !ev.shiftKey) {
          ev.preventDefault();
          if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.toggleAutoBeacon === "function") {
            var bcRes = window.ThaiHistoryLivingWorld.toggleAutoBeacon();
            if (bcRes && bcRes.message) setStageEvent(bcRes.message);
          }
        }
      });
    }

    function syncPreLoginLockedWidgets(hide) {
      var lockedIds = [
        "th-a11y-tools-hub",
        "th-a11y-quick-bar",
        "th-minigames-hub",
        "daily-year-card",
        "timeline-sort-card",
        "detective-card",
        "voice-chat-card"
      ];
      for (var i = 0; i < lockedIds.length; i++) {
        setHiddenState(getEl(lockedIds[i]), hide);
      }
    }

    function showAuthScreen() {
      closeTownDrawer(false);
      if (townRefreshTimer) { clearInterval(townRefreshTimer); townRefreshTimer = null; }
      try { if (window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.onLeaveGame === "function") window.ThaiHistoryDevicePermissions.onLeaveGame(); } catch (_) {}
      try { if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.stopAutoBeacon === "function") window.ThaiHistoryLivingWorld.stopAutoBeacon(true); } catch (_) {}
      try { if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.stopRealtime === "function") window.ThaiHistoryAudioMMO.stopRealtime(); } catch (_) {}
      try { if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.disconnect === "function") window.ThaiHistoryVpsClient.disconnect(); } catch (_) {}
      try { if (window.ThaiHistoryVpsBridge && typeof window.ThaiHistoryVpsBridge.stopWatchdog === "function") window.ThaiHistoryVpsBridge.stopWatchdog(); } catch (_) {}
      try { if (window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.disconnectVpsServer === "function") window.ThaiHistoryOnlineRPG.disconnectVpsServer(); } catch (_) {}
      setHiddenState(postHub, true);
      syncPreLoginLockedWidgets(true);
      setHiddenState(setupBox, true);
      setHiddenState(welcomeBox, false);
      if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") window.ThaiHistoryUD.refreshTouchBarVisibility();
      if (st) st.textContent = "";
      if (startHeading && typeof startHeading.focus === "function") {
        try { startHeading.focus(); } catch (_) {}
      }
      announceSR("หน้าเข้าสู่ระบบ");
    }

    function showNameSetupScreen(prefill) {
      closeTownDrawer(false);
      setHiddenState(welcomeBox, true);
      setHiddenState(postHub, true);
      syncPreLoginLockedWidgets(true);
      setHiddenState(setupBox, false);
      if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") window.ThaiHistoryUD.refreshTouchBarVisibility();
      if (setupStatus) setupStatus.textContent = "";
      if (setupInp) {
        setupInp.value = isNameValid(prefill) ? cleanText(prefill, 24) : "";
      }
      setTimeout(function () {
        if (setupInp && typeof setupInp.focus === "function") {
          try { setupInp.focus(); } catch (_) {}
        } else if (setupHeading && typeof setupHeading.focus === "function") {
          try { setupHeading.focus(); } catch (_) {}
        }
      }, 40);
      announceSR("ตั้งชื่อตัวละคร 2 ถึง 24 ตัวอักษร");
    }

    function enterUnifiedTown(name, moveFocus) {
      var cleanName = syncInputs(name);
      closeTownDrawer(false);
      try {
        if (window.ThaiHistoryDevicePermissions && typeof window.ThaiHistoryDevicePermissions.onEnterGameGesture === "function") {
          window.ThaiHistoryDevicePermissions.onEnterGameGesture();
        }
      } catch (_) {}
      try { localStorage.setItem("th_online_alias_v1", cleanName); } catch (_) {}
      if (window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
        window.ThaiHistoryWorldState.update({ alias: cleanName }, { source: "town_flow", reason: "login" });
      }
      setHiddenState(welcomeBox, true);
      setHiddenState(setupBox, true);
      setHiddenState(postHub, false);
      syncPreLoginLockedWidgets(false);
      if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") window.ThaiHistoryUD.refreshTouchBarVisibility();
      if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
        try { window.ThaiHistoryVisualStage.refreshNow(); } catch (_) {}
      }
      bindTownControlsOnce();
      if (window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.onPostLogin === "function") {
        try { window.ThaiHistoryCharAndOps.onPostLogin(cleanName); } catch (_) {}
      }
      if (typeof updateOnlinePolicyUI === "function") updateOnlinePolicyUI();
      var startVpsConnectionNow = function () {
        try {
          if (window.ThaiHistoryVpsBridge && typeof window.ThaiHistoryVpsBridge.startWatchdog === "function") {
            window.ThaiHistoryVpsBridge.startWatchdog();
          }
          if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.connect === "function") {
            window.ThaiHistoryVpsClient.connect().then(function () {
              try {
                if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.syncMyPresenceNow === "function") {
                  window.ThaiHistoryAudioMMO.syncMyPresenceNow(true);
                }
                if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.syncStatusDom === "function") {
                  window.ThaiHistoryVpsClient.syncStatusDom();
                }
              } catch (_) {}
              renderTownNow();
            }).catch(function () {});
          } else if (window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.connectVpsServer === "function") {
            window.ThaiHistoryOnlineRPG.connectVpsServer().catch(function () {});
          }
        } catch (_) {}
      };
      // Start VPS handshake immediately without waiting sequentially behind ensureAnonAuth()
      startVpsConnectionNow();
      ensureAnonAuth().then(function () {
        try {
          if (!window.ThaiHistoryVpsClient || !window.ThaiHistoryVpsClient.isConnected || !window.ThaiHistoryVpsClient.isConnected()) {
            startVpsConnectionNow();
          }
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.startRealtime === "function") {
            window.ThaiHistoryAudioMMO.startRealtime();
          }
          if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.syncMyPresenceNow === "function") {
            window.ThaiHistoryAudioMMO.syncMyPresenceNow(true);
          }
        } catch (_) {}
        if (typeof updateServerStatusAndPresence === "function") updateServerStatusAndPresence();
        if (window.ThaiHistoryOnlineVillage && typeof window.ThaiHistoryOnlineVillage.onPlayerLogin === "function") {
          window.ThaiHistoryOnlineVillage.onPlayerLogin();
        }
        try {
          if (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.syncStatusDom === "function") {
            window.ThaiHistoryVpsClient.syncStatusDom();
          } else if (window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.syncVpsStatusDom === "function") {
            window.ThaiHistoryOnlineRPG.syncVpsStatusDom();
          }
        } catch (_) {}
        renderTownNow();
      }).catch(function () {
        renderTownNow();
      });

      if (townRefreshTimer) clearInterval(townRefreshTimer);
      townRefreshTimer = setInterval(function () {
        if (typeof document !== "undefined" && document.hidden) return;
        if (isTownActive()) {
          renderTownSectionA();
          renderTownSectionB();
        }
      }, 15000);

      renderTownNow();
      setStageEvent("พร้อมออกเดินทาง · กดลูกศรเพื่อเดิน หรือ F2 เพื่อเปิดเมนูหลัก");
      if (moveFocus && postHeading && typeof postHeading.focus === "function") {
        setTimeout(function () {
          try { postHeading.focus(); } catch (_) {}
        }, 60);
      }
      announceSR("เข้าสู่โลกออนไลน์แล้ว ยินดีต้อนรับ " + cleanName);
    }

    function onAuthenticated(candidateName) {
      var saved = loadSavedAlias();
      var chosen = "";
      if (isNameValid(candidateName)) chosen = cleanText(candidateName, 24);
      else if (isNameValid(saved)) chosen = cleanText(saved, 24);
      if (!chosen) {
        showNameSetupScreen("");
        return;
      }
      enterUnifiedTown(chosen, true);
    }

    function commitCharacterNameSetup() {
      var val = setupInp ? cleanText(setupInp.value, 24) : "";
      if (!isNameValid(val)) {
        var errMsg = "กรุณาตั้งชื่อตัวละครความยาว 2 ถึง 24 ตัวอักษร และไม่ใช้ชื่อทั่วไปอย่าง นักเดินทางนิรนาม หรือ ผู้เล่น ครับ";
        if (setupStatus) setupStatus.textContent = errMsg;
        announceSR(errMsg);
        if (setupInp && typeof setupInp.focus === "function") {
          try { setupInp.focus(); } catch (_) {}
        }
        return;
      }
      if (setupStatus) setupStatus.textContent = "บันทึกชื่อตัวละคร " + val + " แล้ว กำลังเข้าสู่โลกออนไลน์...";
      try {
        if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
          window.ThaiHistoryOnlineAccount.scheduleAutoSync();
        }
      } catch (_) {}
      enterUnifiedTown(val, true);
    }

    // Initial state: ALWAYS clean Auth Screen first (Step 1), Step 2 & Step 3 completely hidden
    var initial = loadSavedAlias();
    if (isNameValid(initial)) syncInputs(initial);
    setHiddenState(welcomeBox, false);
    setHiddenState(setupBox, true);
    setHiddenState(postHub, true);
    syncPreLoginLockedWidgets(true);

    if (setupConfirmBtn) setupConfirmBtn.addEventListener("click", commitCharacterNameSetup);
    if (setupInp) {
      setupInp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") { ev.preventDefault(); commitCharacterNameSetup(); }
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        var val = startInp ? startInp.value : "";
        onAuthenticated(val);
      });
    }
    if (logoutBtn) {
      logoutBtn.addEventListener("click", showAuthScreen);
    }
    if (startInp) {
      startInp.addEventListener("change", function () { syncInputs(startInp.value); });
      startInp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") { ev.preventDefault(); onAuthenticated(startInp.value); }
      });
    }
    if (onlineInp) {
      onlineInp.addEventListener("change", function () {
        var c = syncInputs(onlineInp.value);
        if (isNameValid(c)) renderTownSectionA();
      });
    }

    window.TH_TOWN_FLOW = {
      onAuthenticated: onAuthenticated,
      showAuthScreen: showAuthScreen,
      showNameSetupScreen: showNameSetupScreen,
      enterUnifiedTown: enterUnifiedTown,
      renderTownNow: renderTownNow,
      openTownDrawer: openTownDrawer,
      closeTownDrawer: closeTownDrawer,
      setStageEvent: setStageEvent,
      walkDirection: doWalkDirection,
      isTownActive: isTownActive
    };
    if (window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline === "object") {
      window.ThaiHistoryOnline.walkDirection = doWalkDirection;
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', initStartAliasBar); } else { initStartAliasBar(); }
  // Preload Firebase Auth SDK in background only on top-level windows (avoids preview iframe auth noise while keeping iOS Safari tap synchronous)
  if (typeof setTimeout === "function" && typeof document !== "undefined") {
    var inEmbeddedFrame = false;
    try { inEmbeddedFrame = (typeof window !== "undefined" && window.self !== window.top); } catch (_) { inEmbeddedFrame = true; }
    if (!inEmbeddedFrame) {
      setTimeout(function () {
        try { ensureFirebaseAuthReady(DEFAULT_PUBLIC_WEB_API_KEY).catch(function () {}); } catch (_) {}
      }, 80);
    }
  }


  function syncOnlineEvent(opts) {
    opts = opts || {};
    try {
      if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
    } catch (_) {}
    if (typeof fetch !== "function") return Promise.resolve({ ok: false, offline: true });
    return resolveAuthIdentity().then(function (ident) {
      var uid = (ident && ident.uid) ? ident.uid : "";
      var tok = (ident && ident.token) ? ident.token : "";
      var alias = cleanText(opts.alias || getPlayerAlias() || "ผู้เล่นสยาม", 32) || "ผู้เล่นสยาม";
      var tasks = [];
      if (uid && tok && opts.presence) {
        var centralPm2 = (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.presence)
          ? window.ThaiHistoryWorldState.presence
          : null;
        if (centralPm2 && typeof centralPm2.isStarted === "function" && centralPm2.isStarted() && typeof centralPm2.writeNow === "function") {
          centralPm2.writeNow({
            alias: alias,
            eraId: opts.presence.era || undefined,
            roomId: opts.presence.room || undefined,
            activity: cleanText(opts.presence.activity || "online", 40)
          }, false);
        } else {
          var pObj = (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.buildPresencePayload === "function")
            ? window.ThaiHistoryWorldState.buildPresencePayload({
                alias: alias,
                eraId: opts.presence.era || undefined,
                roomId: opts.presence.room || undefined,
                activity: cleanText(opts.presence.activity || "online", 40)
              })
            : null;
          var connId2 = (centralPm2 && typeof centralPm2.getConnectionId === "function") ? centralPm2.getConnectionId() : "conn_rest0001";
          if (pObj) {
            tasks.push(fbPatch("presence/" + encodeURIComponent(uid) + "/" + encodeURIComponent(connId2), pObj, tok).catch(function () { return null; }));
          }
        }
      }
      if (uid && tok && opts.worldChat) {
        var msg = cleanText(opts.worldChat, 220);
        if (msg) {
          tasks.push(fbPost("chat_channels/world", {
            alias: alias,
            text: msg,
            ts: Date.now(),
            uid: uid
          }, tok).then(function (r) {
            fbPut("chat_rate_limit/" + encodeURIComponent(uid), { ".sv": "timestamp" }, tok).catch(function () {});
            return r;
          }).catch(function () { return null; }));
        }
      }
      if (uid && tok && typeof opts.leaderboardPoints === "number" && isFinite(opts.leaderboardPoints)) {
        var pts = Math.max(0, Math.min(1000000, Math.round(opts.leaderboardPoints)));
        tasks.push(fbPut("leaderboard/" + encodeURIComponent(uid), {
          alias: alias,
          points: pts,
          updatedAt: Date.now()
        }, tok).catch(function () { return null; }));
      }
      if (uid && tok && opts.guildEra && /^(sukhothai|ayutthaya|thonburi|rattanakosin)$/.test(opts.guildEra)) {
        tasks.push(fbGet("guilds/" + opts.guildEra, tok).then(function (curVal) {
          var nextVal = Math.min(100000000, (Number(curVal) || 0) + 25);
          return fbPut("guilds/" + opts.guildEra, nextVal, tok);
        }).catch(function () { return null; }));
      }
      return Promise.all(tasks).then(function () { return { ok: true, uid: uid }; });
    }).catch(function () { return { ok: false }; });
  }

  window.ThaiHistoryOnline = {
    syncOnlineEvent: syncOnlineEvent,
    ensureFirebaseAuthReady: ensureFirebaseAuthReady,
    getFirebaseAuthSync: getFirebaseAuthSync,
    getAdminSessionInfo: window.ThaiHistoryGetAdminSessionInfo,
    ensureSuperAdminSession: window.ThaiHistoryEnsureSuperAdminSession,
    getPublicWebApiKey: function () { return DEFAULT_PUBLIC_WEB_API_KEY; },
    securityHardened: "19.1.0",
    genGroupRoomCode: genGroupRoomCode,
    isValidNewGroupCode: isValidNewGroupCode,
    isMemberSpectator: isMemberSpectator,
    isRoomHostByUid: isRoomHostByUid,
    mergeLivePollVotes: mergeLivePollVotes,
    buildValidatedRoomEvent: buildValidatedRoomEvent,
    fbConditionalUpdate: fbConditionalUpdate,
    fbGetQuery: fbGetQuery,
    toggleGroupReady: toggleGroupReady,
    leaveGroupRoom: leaveGroupRoom,
    castCoopVote: castCoopVote,
    setMemberSpectatorStatus: setMemberSpectatorStatus,
    removeMemberFromRoom: removeMemberFromRoom,
    stopGroupRoomRealtimeSync: stopGroupRoomRealtimeSync,
    safeCsvCell: safeCsvCell,
    genGroupRoomCode: genGroupRoomCode,
    mergeGroupChatStream: mergeGroupChatStream,
    joinGroupRoomAsSpectator: joinGroupRoomAsSpectator,
    castCoopVote: castCoopVote,
    resolveCoopStage: resolveCoopStage,
    version: CURRENT_APP_VERSION,
    refreshStatus: updateServerStatusAndPresence,
    incrementStat: incrementCommunityStat,
    fbGet: fbGet,
    fbPut: fbPut,
    fbPost: fbPost,
    ensureAnonAuth: ensureAnonAuth,
      resolveAuthIdentity: resolveAuthIdentity,
      extractUidFromJwt: extractUidFromJwt,
    getPlayerAlias: getPlayerAlias,
    getClientId: getClientId,
    getFbBase: function () { return FB_BASE; },
    cleanText: cleanText,
    checkRateLimit: checkRateLimit,
    syncOnlinePrivacyUI: syncOnlinePrivacyUI
  };
})();