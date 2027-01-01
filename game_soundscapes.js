/* THAI HISTORY – LIFE THROUGH TIME (v14.11 Era Soundscapes Engine)
 * Lightweight procedural Web Audio ambient soundscapes per historical era.
 * Tracks all oscillator & gain nodes (including chimes) so Mute/Switch stops everything immediately.
 * Uses a single announcement channel via ThaiHistoryUIShell.announceOnce to prevent double reads.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "th_soundscape_prefs_v145";
  var ctx = null;
  var masterGain = null;
  var activeTimer = null;
  var activeSubTimer = null;
  var activeNodes = [];
  var currentEra = "off";

  var ERAS = {
    off: { id: "off", label: "ปิดเสียงบรรยากาศ" },
    sukhothai: { id: "sukhothai", label: "สุโขทัย: สายลมและกระดิ่งวัดยามเช้า", baseFreq: 220, notes: [261.63, 293.66, 329.63, 392.0, 440.0], intervalMs: 3600 },
    ayutthaya: { id: "ayutthaya", label: "อยุธยา: คุ้งน้ำและเสียงพายเรือตลาดน้ำ", baseFreq: 196, notes: [196.0, 220.0, 261.63, 293.66, 329.63], intervalMs: 3200 },
    thonburi: { id: "thonburi", label: "ธนบุรี: คลื่นเจ้าพระยาและระฆังป้อมริมน้ำ", baseFreq: 174.61, notes: [174.61, 220.0, 261.63, 349.23], intervalMs: 4000 },
    rattanakosin: { id: "rattanakosin", label: "รัตนโกสินทร์: ระฆังเมืองและจังหวะรถรางเก่า", baseFreq: 246.94, notes: [246.94, 293.66, 329.63, 392.0], intervalMs: 2900 },
    modern: { id: "modern", label: "ไทยยุคปัจจุบัน: เสียงบรรยากาศเมืองสงบสำหรับคิดวิเคราะห์", baseFreq: 261.63, notes: [261.63, 329.63, 392.0, 493.88], intervalMs: 3400 }
  };

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        return {
          era: ERAS[p.era] ? p.era : "off",
          volume: typeof p.volume === "number" ? Math.min(0.35, Math.max(0.02, p.volume)) : 0.12
        };
      }
    } catch (_) {}
    return { era: "off", volume: 0.12 };
  }

  function savePrefs(prefs) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function ensureContext(volume) {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(function () {});
    }
    if (masterGain) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.15);
    }
    return ctx;
  }

  function untrackNode(node) {
    var idx = activeNodes.indexOf(node);
    if (idx !== -1) activeNodes.splice(idx, 1);
  }

  function stopAll() {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
    if (activeSubTimer) {
      clearTimeout(activeSubTimer);
      activeSubTimer = null;
    }
    while (activeNodes.length) {
      var n = activeNodes.pop();
      try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
      try { if (typeof n.disconnect === "function") n.disconnect(); } catch (_) {}
    }
    currentEra = "off";
  }

  function playSoftChime(audioCtx, freq, durationSec, peak) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(peak, audioCtx.currentTime + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(masterGain);

    // Track chime oscillator & gain so stopAll() stops ringing immediately on Mute/Switch
    activeNodes.push(osc, gain);
    osc.onended = function () {
      try { osc.disconnect(); } catch (_) {}
      try { gain.disconnect(); } catch (_) {}
      untrackNode(osc);
      untrackNode(gain);
    };

    osc.start();
    osc.stop(audioCtx.currentTime + durationSec + 0.05);
  }

  function startSoftBreeze(audioCtx, filterFreq) {
    var len = audioCtx.sampleRate * 2;
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    var src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    var filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;

    var g = audioCtx.createGain();
    g.gain.value = 0.22;

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start();
    activeNodes.push(src, filter, g);
  }

  function playEra(eraId, customVolume) {
    var cfg = ERAS[eraId] || ERAS.off;
    var prefs = loadPrefs();
    var vol = typeof customVolume === "number" ? Math.min(0.35, Math.max(0.02, customVolume)) : prefs.volume;

    stopAll();
    if (cfg.id === "off") {
      savePrefs({ era: "off", volume: vol });
      return { active: false, era: "off", label: cfg.label };
    }

    var audioCtx = ensureContext(vol);
    if (!audioCtx) {
      return { active: false, era: "off", label: "เบราว์เซอร์นี้ไม่รองรับเสียงสังเคราะห์" };
    }

    currentEra = cfg.id;
    savePrefs({ era: cfg.id, volume: vol });

    var filterFreq = cfg.id === "ayutthaya" || cfg.id === "thonburi" ? 360 : (cfg.id === "modern" ? 260 : 480);
    startSoftBreeze(audioCtx, filterFreq);

    var step = 0;
    var playPulse = function () {
      if (!ctx || currentEra === "off") return;
      if (typeof document !== "undefined" && document.hidden) return;
      var note = cfg.notes[step % cfg.notes.length];
      step += 1;
      playSoftChime(audioCtx, note, 2.2, 0.28);
      if (cfg.id === "rattanakosin" && step % 2 === 0) {
        if (activeSubTimer) clearTimeout(activeSubTimer);
        activeSubTimer = setTimeout(function () {
          activeSubTimer = null;
          if (ctx && currentEra === "rattanakosin") playSoftChime(ctx, cfg.baseFreq * 1.5, 1.1, 0.14);
        }, 480);
      }
    };
    playPulse();
    activeTimer = setInterval(playPulse, cfg.intervalMs);

    return { active: true, era: cfg.id, label: cfg.label, volume: vol };
  }

  function setVolume(vol) {
    var clamped = Math.min(0.35, Math.max(0.02, Number(vol) || 0.12));
    var prefs = loadPrefs();
    prefs.volume = clamped;
    savePrefs(prefs);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(clamped, ctx.currentTime, 0.1);
    }
    return clamped;
  }

  function announce(msg) {
    if (window.ThaiHistoryUIShell && typeof window.ThaiHistoryUIShell.announceOnce === "function") {
      window.ThaiHistoryUIShell.announceOnce(msg, 700);
    }
  }

  function bindUI() {
    var selectEl = document.getElementById("select-soundscape-era");
    var toggleBtn = document.getElementById("btn-soundscape-toggle");
    var volEl = document.getElementById("range-soundscape-vol");
    var statusEl = document.getElementById("soundscape-status");
    if (!selectEl && !toggleBtn) return;

    var prefs = loadPrefs();
    if (selectEl) {
      selectEl.value = prefs.era === "off" ? "sukhothai" : prefs.era;
    }
    if (volEl) {
      volEl.value = String(Math.round(prefs.volume * 100));
      volEl.addEventListener("input", function () {
        var pct = Number(volEl.value) || 12;
        setVolume(pct / 100);
        if (statusEl) statusEl.textContent = "ระดับเสียงบรรยากาศ: " + pct + " เปอร์เซ็นต์ (ปรับแยกจากเสียงโปรแกรมอ่านหน้าจอ)";
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        if (currentEra !== "off") {
          playEra("off");
          toggleBtn.setAttribute("aria-pressed", "false");
          toggleBtn.textContent = "เปิดเสียงบรรยากาศรายยุค";
          if (statusEl) statusEl.textContent = "ปิดเสียงบรรยากาศแล้วครับ";
          announce("ปิดเสียงบรรยากาศแล้วครับ");
        } else {
          var chosen = selectEl ? selectEl.value : "sukhothai";
          var res = playEra(chosen);
          toggleBtn.setAttribute("aria-pressed", res.active ? "true" : "false");
          toggleBtn.textContent = res.active ? "ปิดเสียงบรรยากาศ" : "เปิดเสียงบรรยากาศรายยุค";
          if (statusEl) statusEl.textContent = res.active ? "กำลังเล่น: " + res.label : res.label;
          announce(res.active ? "เปิดเสียงบรรยากาศ " + res.label : res.label);
        }
      });
    }

    if (selectEl) {
      selectEl.addEventListener("change", function () {
        if (currentEra !== "off") {
          var res = playEra(selectEl.value);
          if (statusEl) statusEl.textContent = "กำลังเล่น: " + res.label;
          announce("เปลี่ยนเสียงบรรยากาศเป็น " + res.label);
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindUI);
  } else {
    bindUI();
  }

  window.ThaiHistorySoundscapes = {
    version: "19.1.0",
    eras: ERAS,
    playEra: playEra,
    stopAll: stopAll,
    setVolume: setVolume,
    getCurrentEra: function () { return currentEra; },
    _getActiveNodeCount: function () { return activeNodes.length; }
  };
})();
