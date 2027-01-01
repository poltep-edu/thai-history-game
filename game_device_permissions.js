/* ==========================================================================
   THAI HISTORY - LIFE THROUGH TIME (v34.5.0)
   Cross-Platform Device Permissions, Sensors & Screen Wake Lock Center
   - Compatible with iOS Safari 13+, Chrome, Microsoft Edge, Firefox
   - Strictly respects User Gesture rules (never auto-requests microphone!)
   - Motion/Tilt-to-Walk with deadzone + sensitivity guard, Shake-to-Scan Radar
   - Background Notifications (only when document.hidden === true)
   - Screen Wake Lock with automatic visibilitychange re-acquisition
   - Routes all screen-reader speech strictly through central ThaiHistoryAnnouncer
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "th_device_permissions_v34_5";
  var DEFAULT_PREFS = {
    tiltEnabled: false,
    tiltSensitivity: 3, // 1 (gentle) .. 5 (responsive)
    shakeRadarEnabled: false,
    notifyEnabled: false,
    wakeLockEnabled: true
  };

  function clampInt(val, lo, hi, fallback) {
    var n = parseInt(val, 10);
    if (!isFinite(n)) return fallback;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_PREFS);
      var parsed = JSON.parse(raw);
      return {
        tiltEnabled: !!parsed.tiltEnabled,
        tiltSensitivity: clampInt(parsed.tiltSensitivity, 1, 5, 3),
        shakeRadarEnabled: !!parsed.shakeRadarEnabled,
        notifyEnabled: !!parsed.notifyEnabled,
        wakeLockEnabled: parsed.wakeLockEnabled !== false
      };
    } catch (_) {
      return Object.assign({}, DEFAULT_PREFS);
    }
  }

  var prefs = loadPrefs();
  var inGameActive = false;
  var wakeLockSentinel = null;
  var orientationBound = false;
  var motionBound = false;
  var neutralBeta = null;
  var lastTiltStepTs = 0;
  var lastShakeRadarTs = 0;
  var lastNotifyByTag = {};
  var micPermissionState = "idle"; // idle | granted | denied | unsupported

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function speakStatus(msg, priority) {
    var clean = String(msg || "").trim();
    if (!clean) return;
    try {
      var el = typeof document !== "undefined" ? document.getElementById("ud-device-perms-status") : null;
      if (el) el.textContent = clean;
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
        window.ThaiHistoryAnnouncer.announce(clean, priority || "polite");
        return;
      }
      if (typeof window !== "undefined" && window.ThaiHistoryUD && typeof window.ThaiHistoryUD.announce === "function") {
        window.ThaiHistoryUD.announce(clean, priority || "polite");
      }
    } catch (_) {}
  }

  function isTypingInFormField() {
    try {
      if (typeof document === "undefined") return false;
      var ae = document.activeElement;
      if (!ae) return false;
      var tag = String(ae.tagName || "").toUpperCase();
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!ae.isContentEditable;
    } catch (_) {
      return false;
    }
  }

  function unlockAudioSilently() {
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.unlockAudioNow === "function") {
        window.THRealAudio.unlockAudioNow();
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.AudioEngine && typeof window.AudioEngine.unlockNow === "function") {
        window.AudioEngine.unlockNow();
      }
    } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // 1. SCREEN WAKE LOCK (Prevents screen sleep during gameplay)
  // -------------------------------------------------------------------------
  function isWakeLockSupported() {
    return typeof navigator !== "undefined" && !!navigator.wakeLock && typeof navigator.wakeLock.request === "function";
  }

  function acquireWakeLock() {
    if (!prefs.wakeLockEnabled) return Promise.resolve({ ok: false, reason: "disabled" });
    if (!isWakeLockSupported()) return Promise.resolve({ ok: false, reason: "unsupported" });
    if (typeof document !== "undefined" && document.hidden) return Promise.resolve({ ok: false, reason: "hidden" });
    if (wakeLockSentinel && !wakeLockSentinel.released) return Promise.resolve({ ok: true, active: true });

    try {
      return navigator.wakeLock.request("screen").then(function (sentinel) {
        wakeLockSentinel = sentinel;
        if (sentinel && typeof sentinel.addEventListener === "function") {
          sentinel.addEventListener("release", function () {
            if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
          });
        }
        return { ok: true, active: true };
      }).catch(function (err) {
        return { ok: false, reason: (err && err.name) ? String(err.name) : "denied" };
      });
    } catch (_) {
      return Promise.resolve({ ok: false, reason: "error" });
    }
  }

  function releaseWakeLock() {
    if (!wakeLockSentinel) return Promise.resolve(true);
    var ref = wakeLockSentinel;
    wakeLockSentinel = null;
    try {
      if (typeof ref.release === "function") {
        return ref.release().then(function () { return true; }).catch(function () { return true; });
      }
    } catch (_) {}
    return Promise.resolve(true);
  }

  function setWakeLockEnabled(enabled) {
    prefs.wakeLockEnabled = !!enabled;
    savePrefs();
    renderUdControls();
    if (!prefs.wakeLockEnabled) {
      return releaseWakeLock().then(function () {
        speakStatus("ปิดโหมดกันหน้าจอดับขณะเล่นแล้วครับ");
        return { ok: true, enabled: false };
      });
    }
    if (!isWakeLockSupported()) {
      speakStatus("เบราว์เซอร์นี้ไม่รองรับคำสั่งกันหน้าจอดับอัตโนมัติ แต่เล่นเกมได้ตามปกติครับ");
      return Promise.resolve({ ok: false, enabled: true, reason: "unsupported" });
    }
    return acquireWakeLock().then(function (res) {
      if (res && res.ok) {
        speakStatus("เปิดโหมดกันหน้าจอดับขณะเล่นแล้ว หน้าจอจะไม่ดับระหว่างเดินทางครับ");
      } else {
        speakStatus("บันทึกการเปิดกันหน้าจอดับไว้แล้ว ระบบจะเปิดทำงานอัตโนมัติเมื่อกลับเข้าสู่หน้าจอเกมครับ");
      }
      return res;
    });
  }

  // -------------------------------------------------------------------------
  // 2. MOTION & TILT SENSORS (iOS 13+ User Gesture Safe + Deadzone Guard)
  // -------------------------------------------------------------------------
  function getTiltConfig() {
    var sens = clampInt(prefs.tiltSensitivity, 1, 5, 3);
    // Deadzone shrinks gently as sensitivity rises, never below 12 degrees to block hand tremors
    var deadzoneDeg = Math.max(12, Math.round(25 - sens * 2.5));
    var cooldownMs = Math.max(170, Math.round(370 - sens * 38));
    return { sensitivity: sens, deadzoneDeg: deadzoneDeg, cooldownMs: cooldownMs };
  }

  function dispatchTiltStep(dir) {
    try {
      // If Living World modal is open, move directly in Living World
      if (typeof document !== "undefined") {
        var lwModal = document.getElementById("th-living-world-modal");
        if (lwModal && lwModal.style && lwModal.style.display === "block" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.moveStep === "function") {
          window.ThaiHistoryLivingWorld.moveStep(dir);
          return true;
        }
      }
      // Otherwise walk on Main Live Stage
      if (typeof window !== "undefined" && window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.walkDirection === "function") {
        window.ThaiHistoryOnline.walkDirection(dir, false);
        return true;
      }
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.moveStep === "function") {
        window.ThaiHistoryLivingWorld.moveStep(dir);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function handleDeviceOrientation(ev) {
    if (!prefs.tiltEnabled) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (isTypingInFormField()) return;
    if (!ev || typeof ev.gamma !== "number" || typeof ev.beta !== "number") return;
    if (!isFinite(ev.gamma) || !isFinite(ev.beta)) return;

    var now = Date.now();
    var cfg = getTiltConfig();
    if (now - lastTiltStepTs < cfg.cooldownMs) return;

    // Calibrate resting vertical tilt angle lazily on first stable sample
    if (neutralBeta === null) {
      neutralBeta = Math.max(10, Math.min(75, ev.beta));
      return;
    }

    var gamma = ev.gamma; // Left (-) / Right (+)
    var deltaBeta = ev.beta - neutralBeta; // Forward (-) / Back (+)
    var absG = Math.abs(gamma);
    var absB = Math.abs(deltaBeta);

    if (absG < cfg.deadzoneDeg && absB < cfg.deadzoneDeg) return;

    var dir = "";
    if (absG >= absB) {
      dir = gamma > 0 ? "east" : "west";
    } else {
      dir = deltaBeta < 0 ? "north" : "south";
    }
    if (dir) {
      lastTiltStepTs = now;
      dispatchTiltStep(dir);
    }
  }

  function handleDeviceMotion(ev) {
    if (!prefs.shakeRadarEnabled) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (isTypingInFormField()) return;
    var acc = (ev && (ev.accelerationIncludingGravity || ev.acceleration)) || null;
    if (!acc) return;
    var x = Number(acc.x) || 0;
    var y = Number(acc.y) || 0;
    var z = Number(acc.z) || 0;
    var mag = Math.sqrt(x * x + y * y + z * z);
    var now = Date.now();
    if (mag >= 23 && (now - lastShakeRadarTs) >= 1600) {
      lastShakeRadarTs = now;
      try {
        if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
          window.THRealAudio.playRealSfx("radar_beacon", { volume: 0.6 });
        }
      } catch (_) {}
      try {
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.scanRadar === "function") {
          window.ThaiHistoryLivingWorld.scanRadar();
          return;
        }
        if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.scanRadar === "function") {
          window.ThaiHistoryAudioMMO.scanRadar();
        }
      } catch (_) {}
    }
  }

  function syncSensorListeners() {
    if (typeof window === "undefined") return;
    if (prefs.tiltEnabled && !orientationBound) {
      neutralBeta = null;
      window.addEventListener("deviceorientation", handleDeviceOrientation, { passive: true });
      orientationBound = true;
    } else if (!prefs.tiltEnabled && orientationBound) {
      window.removeEventListener("deviceorientation", handleDeviceOrientation);
      orientationBound = false;
      neutralBeta = null;
    }

    if (prefs.shakeRadarEnabled && !motionBound) {
      window.addEventListener("devicemotion", handleDeviceMotion, { passive: true });
      motionBound = true;
    } else if (!prefs.shakeRadarEnabled && motionBound) {
      window.removeEventListener("devicemotion", handleDeviceMotion);
      motionBound = false;
    }
  }

  function requestMotionAndTiltPermission(kind) {
    // kind: "tilt" | "shake" | "both"
    if (typeof window === "undefined") return Promise.resolve({ ok: false, reason: "no-window" });
    var checks = [];
    if ((kind === "tilt" || kind === "both") && typeof window.DeviceOrientationEvent !== "undefined" && typeof window.DeviceOrientationEvent.requestPermission === "function") {
      checks.push(window.DeviceOrientationEvent.requestPermission().then(function (st) { return st === "granted"; }).catch(function () { return false; }));
    }
    if ((kind === "shake" || kind === "both") && typeof window.DeviceMotionEvent !== "undefined" && typeof window.DeviceMotionEvent.requestPermission === "function") {
      checks.push(window.DeviceMotionEvent.requestPermission().then(function (st) { return st === "granted"; }).catch(function () { return false; }));
    }
    if (!checks.length) {
      var supported = (kind === "tilt")
        ? (typeof window.DeviceOrientationEvent !== "undefined")
        : (typeof window.DeviceMotionEvent !== "undefined");
      return Promise.resolve({ ok: supported, reason: supported ? "granted" : "unsupported" });
    }
    return Promise.all(checks).then(function (results) {
      var allOk = results.every(Boolean);
      return { ok: allOk, reason: allOk ? "granted" : "denied" };
    });
  }

  function setTiltEnabled(enabled) {
    var want = !!enabled;
    if (!want) {
      prefs.tiltEnabled = false;
      savePrefs();
      syncSensorListeners();
      renderUdControls();
      speakStatus("ปิดโหมดเอียงโทรศัพท์เพื่อเดินแล้ว สามารถใช้ปุ่มลูกศรหรือปุ่มกดบนจอได้ตามปกติครับ");
      return Promise.resolve({ ok: true, enabled: false });
    }
    return requestMotionAndTiltPermission("tilt").then(function (res) {
      if (!res.ok) {
        prefs.tiltEnabled = false;
        savePrefs();
        syncSensorListeners();
        renderUdControls();
        speakStatus(res.reason === "unsupported"
          ? "อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับเซ็นเซอร์เอียงเครื่อง สามารถใช้ปุ่มลูกศรได้ตามปกติครับ"
          : "ยังไม่ได้รับสิทธิ์ใช้เซ็นเซอร์เอียงเครื่องบน iOS สามารถใช้ปุ่มกดเดินแทนได้ตามปกติครับ");
        return { ok: false, enabled: false, reason: res.reason };
      }
      prefs.tiltEnabled = true;
      neutralBeta = null;
      savePrefs();
      syncSensorListeners();
      renderUdControls();
      var cfg = getTiltConfig();
      speakStatus("เปิดโหมดเอียงโทรศัพท์เพื่อเดินแล้ว (ความไวระดับ " + cfg.sensitivity + " มุมกันพลาด " + cfg.deadzoneDeg + " องศา) เอียงซ้ายขวาหรือหน้าหลังเบาๆ เพื่อก้าวเดินครับ");
      return { ok: true, enabled: true };
    });
  }

  function setTiltSensitivity(level) {
    prefs.tiltSensitivity = clampInt(level, 1, 5, 3);
    savePrefs();
    renderUdControls();
    var cfg = getTiltConfig();
    speakStatus("ปรับความไวการเอียงเครื่องเป็นระดับ " + cfg.sensitivity + " จาก 5 (มุมกันเอียงพลาด " + cfg.deadzoneDeg + " องศา)");
    return cfg;
  }

  function setShakeRadarEnabled(enabled) {
    var want = !!enabled;
    if (!want) {
      prefs.shakeRadarEnabled = false;
      savePrefs();
      syncSensorListeners();
      renderUdControls();
      speakStatus("ปิดโหมดเขย่าเครื่องสแกนเรดาร์แล้ว ปลอดภัยต่อการใช้งาน VoiceOver ครับ");
      return Promise.resolve({ ok: true, enabled: false });
    }
    return requestMotionAndTiltPermission("shake").then(function (res) {
      if (!res.ok) {
        prefs.shakeRadarEnabled = false;
        savePrefs();
        syncSensorListeners();
        renderUdControls();
        speakStatus(res.reason === "unsupported"
          ? "อุปกรณ์นี้ไม่รองรับเซ็นเซอร์ตรวจจับการเขย่า สามารถกดปุ่ม S สแกนเรดาร์แทนได้ครับ"
          : "ยังไม่ได้รับสิทธิ์เซ็นเซอร์ตรวจจับการเขย่า สามารถกดปุ่ม S สแกนเรดาร์แทนได้ตามปกติครับ");
        return { ok: false, enabled: false, reason: res.reason };
      }
      prefs.shakeRadarEnabled = true;
      savePrefs();
      syncSensorListeners();
      renderUdControls();
      speakStatus("เปิดโหมดเขย่าเครื่องสแกนเรดาร์แล้ว เขย่าเบาๆ เพื่อสแกนศัตรู เพื่อน และสถานที่รอบตัวครับ");
      return { ok: true, enabled: true };
    });
  }

  // -------------------------------------------------------------------------
  // 3. BROWSER NOTIFICATIONS (Only when tab is hidden)
  // -------------------------------------------------------------------------
  function isNotificationSupported() {
    return typeof window !== "undefined" && typeof window.Notification !== "undefined";
  }

  function requestNotificationPermission() {
    if (!isNotificationSupported()) {
      return Promise.resolve({ ok: false, permission: "unsupported" });
    }
    if (window.Notification.permission === "granted") {
      return Promise.resolve({ ok: true, permission: "granted" });
    }
    if (window.Notification.permission === "denied") {
      return Promise.resolve({ ok: false, permission: "denied" });
    }
    try {
      var res = window.Notification.requestPermission();
      if (res && typeof res.then === "function") {
        return res.then(function (perm) {
          return { ok: perm === "granted", permission: perm };
        }).catch(function () {
          return { ok: false, permission: "denied" };
        });
      }
      return Promise.resolve({ ok: res === "granted", permission: String(res || "default") });
    } catch (_) {
      return Promise.resolve({ ok: false, permission: "error" });
    }
  }

  function setNotifyEnabled(enabled) {
    var want = !!enabled;
    if (!want) {
      prefs.notifyEnabled = false;
      savePrefs();
      renderUdControls();
      speakStatus("ปิดการแจ้งเตือนขณะพับหน้าจอแล้วครับ");
      return Promise.resolve({ ok: true, enabled: false });
    }
    return requestNotificationPermission().then(function (res) {
      if (!res.ok) {
        prefs.notifyEnabled = false;
        savePrefs();
        renderUdControls();
        speakStatus(res.permission === "unsupported"
          ? "เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือนนอกหน้าจอ (เกมยังแจ้งเตือนด้วยเสียงในเกมได้ครบตามปกติครับ)"
          : "เบราว์เซอร์ยังไม่อนุญาตการแจ้งเตือน สามารถเปิดสิทธิ์ภายหลังได้ที่การตั้งค่าของเบราว์เซอร์ครับ");
        return { ok: false, enabled: false, permission: res.permission };
      }
      prefs.notifyEnabled = true;
      savePrefs();
      renderUdControls();
      speakStatus("เปิดการแจ้งเตือนขณะพับหน้าจอแล้ว จะแจ้งเตือนเมื่อมีบอสโลก กระซิบ ชวนปาร์ตี้ หรือจดหมายใหม่ครับ");
      return { ok: true, enabled: true, permission: "granted" };
    });
  }

  function notifyBackgroundEvent(title, body, tag) {
    if (!prefs.notifyEnabled) return false;
    if (typeof document === "undefined" || !document.hidden) return false;
    if (!isNotificationSupported() || window.Notification.permission !== "granted") return false;
    var key = String(tag || title || "general");
    var now = Date.now();
    if (lastNotifyByTag[key] && (now - lastNotifyByTag[key]) < 12000) return false;
    lastNotifyByTag[key] = now;
    try {
      var n = new window.Notification(String(title || "THAI HISTORY - LIFE THROUGH TIME"), {
        body: String(body || ""),
        tag: "th-hist-" + key,
        silent: false
      });
      if (n && typeof n.addEventListener === "function") {
        n.addEventListener("click", function () {
          try { if (typeof window.focus === "function") window.focus(); } catch (_) {}
          try { n.close(); } catch (_) {}
        });
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // -------------------------------------------------------------------------
  // 4. MICROPHONE PERMISSION (STRICTLY EXPLICIT USER TAP ONLY — NEVER AUTO!)
  // -------------------------------------------------------------------------
  function requestMicrophonePermission() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      micPermissionState = "unsupported";
      renderUdControls();
      speakStatus("อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการใช้ไมโครโฟนสำหรับแชตเสียงครับ");
      return Promise.resolve({ ok: false, state: "unsupported" });
    }
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      micPermissionState = "granted";
      try {
        if (stream && typeof stream.getTracks === "function") {
          stream.getTracks().forEach(function (t) { try { t.stop(); } catch (_) {} });
        }
      } catch (_) {}
      renderUdControls();
      speakStatus("อนุญาตสิทธิ์ไมโครโฟนเรียบร้อยแล้ว พร้อมใช้งานในห้องแชตเสียง (ระบบจะไม่เปิดไมค์เองจนกว่าคุณจะกดปุ่มอัดเสียงครับ)");
      return { ok: true, state: "granted" };
    }).catch(function (err) {
      micPermissionState = "denied";
      renderUdControls();
      var eName = (err && err.name) ? String(err.name) : "";
      if (eName === "NotAllowedError" || eName === "PermissionDeniedError") {
        speakStatus("ยังไม่ได้รับสิทธิ์ไมโครโฟน กรุณาอนุญาตที่แถบที่อยู่ของเบราว์เซอร์เมื่อต้องการใช้แชตเสียงครับ");
      } else {
        speakStatus("ไม่พบไมโครโฟนที่พร้อมใช้งานบนอุปกรณ์นี้ สามารถใช้แชตข้อความได้ตามปกติครับ");
      }
      return { ok: false, state: "denied", error: eName };
    });
  }

  // -------------------------------------------------------------------------
  // 5. ENTRY GESTURE HOOK & VISIBILITY LIFECYCLE
  // -------------------------------------------------------------------------
  function onEnterGameGesture() {
    inGameActive = true;
    unlockAudioSilently();
    if (prefs.wakeLockEnabled) {
      acquireWakeLock();
    }
    // Re-attach previously opted-in sensor listeners safely (without forcing new iOS permission popups on login)
    if (prefs.tiltEnabled && (!window.DeviceOrientationEvent || typeof window.DeviceOrientationEvent.requestPermission !== "function")) {
      syncSensorListeners();
    }
    if (prefs.shakeRadarEnabled && (!window.DeviceMotionEvent || typeof window.DeviceMotionEvent.requestPermission !== "function")) {
      syncSensorListeners();
    }
    return true;
  }

  function onLeaveGame() {
    inGameActive = false;
    releaseWakeLock();
    return true;
  }

  function handleVisibilityChange() {
    if (typeof document === "undefined") return;
    if (document.hidden) {
      // Browser auto-releases wakeLock on background; keep sentinel ref clean
      wakeLockSentinel = null;
      return;
    }
    // Returning to foreground: re-acquire Wake Lock automatically if still in-game
    if (inGameActive && prefs.wakeLockEnabled) {
      acquireWakeLock();
    }
  }

  // -------------------------------------------------------------------------
  // 6. UNIVERSAL DESIGN (/ud) UI CONTROLS BINDING
  // -------------------------------------------------------------------------
  function renderUdControls() {
    if (typeof document === "undefined") return;

    var btnTilt = document.getElementById("btn-perm-tilt");
    if (btnTilt) {
      btnTilt.setAttribute("aria-pressed", prefs.tiltEnabled ? "true" : "false");
      btnTilt.textContent = prefs.tiltEnabled
        ? "โหมดเอียงโทรศัพท์เดิน: เปิดอยู่ (กดเพื่อปิด)"
        : "โหมดเอียงโทรศัพท์เดิน: ปิดอยู่ (กดเพื่อขอสิทธิ์และเปิด)";
    }

    var selSens = document.getElementById("ud-tilt-sensitivity");
    if (selSens && String(selSens.value) !== String(prefs.tiltSensitivity)) {
      selSens.value = String(prefs.tiltSensitivity);
    }

    var btnShake = document.getElementById("btn-perm-shake-radar");
    if (btnShake) {
      btnShake.setAttribute("aria-pressed", prefs.shakeRadarEnabled ? "true" : "false");
      btnShake.textContent = prefs.shakeRadarEnabled
        ? "เขย่าเครื่องสแกนเรดาร์: เปิดอยู่ (กดเพื่อปิด)"
        : "เขย่าเครื่องสแกนเรดาร์: ปิดอยู่ (กดเพื่อขอสิทธิ์และเปิด)";
    }

    var btnNotify = document.getElementById("btn-perm-notify");
    if (btnNotify) {
      var permNow = isNotificationSupported() ? window.Notification.permission : "unsupported";
      var activeNotif = prefs.notifyEnabled && permNow === "granted";
      btnNotify.setAttribute("aria-pressed", activeNotif ? "true" : "false");
      btnNotify.textContent = activeNotif
        ? "การแจ้งเตือนขณะพับจอ: เปิดอยู่ (กดเพื่อปิด)"
        : "การแจ้งเตือนขณะพับจอ: ปิดอยู่ (กดเพื่อขอสิทธิ์และเปิด)";
    }

    var btnWake = document.getElementById("btn-perm-wakelock");
    if (btnWake) {
      btnWake.setAttribute("aria-pressed", prefs.wakeLockEnabled ? "true" : "false");
      btnWake.textContent = prefs.wakeLockEnabled
        ? "กันหน้าจอดับขณะเล่น (Wake Lock): เปิดอยู่ (กดเพื่อปิด)"
        : "กันหน้าจอดับขณะเล่น (Wake Lock): ปิดอยู่ (กดเพื่อเปิด)";
    }

    var btnMic = document.getElementById("btn-perm-mic");
    if (btnMic) {
      var micLabel = micPermissionState === "granted"
        ? "สิทธิ์ไมโครโฟน (เฉพาะแชตเสียง): พร้อมใช้งานแล้ว"
        : (micPermissionState === "denied"
            ? "สิทธิ์ไมโครโฟน (เฉพาะแชตเสียง): ยังไม่อนุญาต (กดเพื่อลองขอใหม่)"
            : "ตรวจสอบ/ขอสิทธิ์ไมโครโฟน (ใช้เฉพาะเมื่อกดอัดแชตเสียง)");
      btnMic.textContent = micLabel;
    }
  }

  function bindUdControls() {
    if (typeof document === "undefined") return;

    var btnTilt = document.getElementById("btn-perm-tilt");
    if (btnTilt && !btnTilt.dataset.permBound) {
      btnTilt.dataset.permBound = "1";
      btnTilt.addEventListener("click", function () {
        setTiltEnabled(!prefs.tiltEnabled);
      });
    }

    var selSens = document.getElementById("ud-tilt-sensitivity");
    if (selSens && !selSens.dataset.permBound) {
      selSens.dataset.permBound = "1";
      selSens.addEventListener("change", function () {
        setTiltSensitivity(selSens.value);
      });
    }

    var btnShake = document.getElementById("btn-perm-shake-radar");
    if (btnShake && !btnShake.dataset.permBound) {
      btnShake.dataset.permBound = "1";
      btnShake.addEventListener("click", function () {
        setShakeRadarEnabled(!prefs.shakeRadarEnabled);
      });
    }

    var btnNotify = document.getElementById("btn-perm-notify");
    if (btnNotify && !btnNotify.dataset.permBound) {
      btnNotify.dataset.permBound = "1";
      btnNotify.addEventListener("click", function () {
        setNotifyEnabled(!prefs.notifyEnabled);
      });
    }

    var btnWake = document.getElementById("btn-perm-wakelock");
    if (btnWake && !btnWake.dataset.permBound) {
      btnWake.dataset.permBound = "1";
      btnWake.addEventListener("click", function () {
        setWakeLockEnabled(!prefs.wakeLockEnabled);
      });
    }

    var btnMic = document.getElementById("btn-perm-mic");
    if (btnMic && !btnMic.dataset.permBound) {
      btnMic.dataset.permBound = "1";
      btnMic.addEventListener("click", function () {
        requestMicrophonePermission();
      });
    }

    renderUdControls();
  }

  function init() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindUdControls);
      } else {
        bindUdControls();
      }
    }
  }

  var api = {
    VERSION: "34.5.0",
    getPrefs: function () { return Object.assign({}, prefs); },
    getTiltConfig: getTiltConfig,
    isWakeLockSupported: isWakeLockSupported,
    isWakeLockActive: function () { return !!(wakeLockSentinel && !wakeLockSentinel.released); },
    acquireWakeLock: acquireWakeLock,
    releaseWakeLock: releaseWakeLock,
    setWakeLockEnabled: setWakeLockEnabled,
    requestMotionAndTiltPermission: requestMotionAndTiltPermission,
    setTiltEnabled: setTiltEnabled,
    setTiltSensitivity: setTiltSensitivity,
    setShakeRadarEnabled: setShakeRadarEnabled,
    isNotificationSupported: isNotificationSupported,
    requestNotificationPermission: requestNotificationPermission,
    setNotifyEnabled: setNotifyEnabled,
    notifyBackgroundEvent: notifyBackgroundEvent,
    requestMicrophonePermission: requestMicrophonePermission,
    onEnterGameGesture: onEnterGameGesture,
    onLeaveGame: onLeaveGame,
    renderUdControls: renderUdControls,
    bindUdControls: bindUdControls,
    // Test helpers (pure state/simulation, safe for automated verification)
    _handleOrientationSample: handleDeviceOrientation,
    _handleMotionSample: handleDeviceMotion,
    _handleVisibilityChange: handleVisibilityChange
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryDevicePermissions = api;
    window.TH_DEVICE_PERMS = api;
  }

  init();
})();
