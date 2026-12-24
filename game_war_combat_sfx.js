/* THAI HISTORY – LIFE THROUGH TIME (v14.16 Stereo Combat SFX & Haptics Engine)
 * Pure Web Audio API synthesized combat sound effects with stereo panning & mobile haptics.
 * Zero external audio files required -> 100% offline, instant load, free on GitHub Pages.
 */
(function () {
  "use strict";

  var SFX_VERSION = "15.0.13";
  var audioCtx = null;
  var enabled = true;

  function getCtx() {
    if (!enabled) return null;
    if (typeof window === "undefined") return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (_) { return null; }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
    return audioCtx;
  }

  function vibrate(pattern) {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(pattern);
      }
    } catch (_) {}
  }

  function makePanner(ctx, panVal) {
    if (typeof ctx.createStereoPanner === "function") {
      var p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, panVal || 0));
      p.connect(ctx.destination);
      return p;
    }
    return ctx.destination;
  }

  function makeNoiseBuffer(ctx, durationSec) {
    var length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playWarDrum() {
    var ctx = getCtx();
    vibrate([60, 40, 90]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var beats = [0, 0.22, 0.44];
    for (var i = 0; i < beats.length; i++) {
      var t = now + beats[i];
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(i === 2 ? 120 : 95, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    }
  }

  function playSwordClash(pan) {
    var ctx = getCtx();
    vibrate([35, 25, 45]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var dest = makePanner(ctx, pan || 0);

    // Metallic ring
    var freqs = [1480, 2240, 3120];
    for (var i = 0; i < freqs.length; i++) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, now + 0.22);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    // Crisp clash noise
    var src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 0.12);
    var filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(dest);
    src.start(now);
  }

  function playCannonOrGun(pan) {
    var ctx = getCtx();
    vibrate([120, 40, 70]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var dest = makePanner(ctx, pan || 0);

    // Sub-bass boom
    var osc = ctx.createOscillator();
    var og = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.42);
    og.gain.setValueAtTime(0.65, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(og);
    og.connect(dest);
    osc.start(now);
    osc.stop(now + 0.46);

    // Blast roar
    var src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 0.38);
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1600, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.36);
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.42, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(dest);
    src.start(now);
  }

  function playMountCharge(pan) {
    var ctx = getCtx();
    vibrate([50, 30, 50, 30, 100]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var dest = makePanner(ctx, pan || 0);
    // Heavy galloping/stomp beats + brass call
    for (var i = 0; i < 4; i++) {
      var t = now + i * 0.09;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(110 - i * 8, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.08);
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.09);
    }
    var horn = ctx.createOscillator();
    var hg = ctx.createGain();
    horn.type = "sawtooth";
    horn.frequency.setValueAtTime(280, now + 0.1);
    horn.frequency.linearRampToValueAtTime(460, now + 0.32);
    horn.frequency.linearRampToValueAtTime(340, now + 0.48);
    hg.gain.setValueAtTime(0.18, now + 0.1);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    horn.connect(hg);
    hg.connect(dest);
    horn.start(now + 0.1);
    horn.stop(now + 0.52);
  }

  function playShieldBlock(pan) {
    var ctx = getCtx();
    vibrate([45, 20, 45]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var dest = makePanner(ctx, pan || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playCriticalHit() {
    var ctx = getCtx();
    vibrate([80, 30, 140]);
    if (!ctx) return;
    var now = ctx.currentTime;
    playSwordClash(0.2);
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.055;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.24);
    }
  }

  function playEnemyWarning() {
    var ctx = getCtx();
    vibrate([70, 50, 70]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var dest = makePanner(ctx, 0.5);
    for (var i = 0; i < 2; i++) {
      var t = now + i * 0.18;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(360, t);
      o.frequency.linearRampToValueAtTime(290, t + 0.14);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.16);
    }
  }

  function playVictoryFanfare() {
    var ctx = getCtx();
    vibrate([60, 40, 60, 40, 180]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var notes = [392.0, 523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.12;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.5 : 0.2));
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + (i === 3 ? 0.52 : 0.22));
    }
  }

  function playDefeatHorn() {
    var ctx = getCtx();
    vibrate([180, 60, 180]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var notes = [293.66, 261.63, 220.0];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.2;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.3);
    }
  }


  function playWaterSplash() {
    var ctx = getCtx();
    vibrate([25, 20, 25]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 0.25);
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.linearRampToValueAtTime(1600, now + 0.22);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(now);
  }

  function playHarvestChime() {
    var ctx = getCtx();
    vibrate([35, 30, 50]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var notes = [523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.08;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.24);
    }
  }

  function playFarmAlert() {
    var ctx = getCtx();
    vibrate([60, 40, 60]);
    if (!ctx) return;
    var now = ctx.currentTime;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(440, now);
    o.frequency.linearRampToValueAtTime(320, now + 0.2);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    o.connect(g); g.connect(ctx.destination);
    o.start(now); o.stop(now + 0.24);
  }


  function playDirectionalWarning(direction) {
    var ctx = getCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var panVal = direction === "left" ? -0.85 : direction === "right" ? 0.85 : 0;
    var panner = null;
    try {
      if (typeof ctx.createStereoPanner === "function") {
        panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(panVal, now);
        panner.connect(ctx.destination);
      }
    } catch (_) {
      panner = null;
    }
    var dest = panner || ctx.destination;
    for (var i = 0; i < 2; i++) {
      var t = now + i * 0.14;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(direction === "left" ? 520 : direction === "right" ? 680 : 600, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.1);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.13);
    }
    vibrate([45, 35, 65]);
  }

  function playForgeUpgrade() {
    var ctx = getCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var notes = [330, 440, 660, 880];
    notes.forEach(function (freq, idx) {
      var t = now + idx * 0.08;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = idx === 0 ? "square" : "triangle";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.18);
    });
    vibrate([30, 30, 80]);
  }

  function playHealChime() {
    var ctx = getCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    [523, 659, 784].forEach(function (freq, idx) {
      var t = now + idx * 0.09;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.24);
    });
    vibrate([40]);
  }


  function playFishCast() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    var o = ctx.createOscillator(); var g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(520, now); o.frequency.exponentialRampToValueAtTime(180, now + 0.22);
    g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.25);
  }
  function playFishBite() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    [740, 980, 1180].forEach(function (f, i) {
      var t = now + i * 0.08;
      var o = ctx.createOscillator(); var g = ctx.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.24, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.13);
    });
    vibrate([60, 40, 80]);
  }
  function playCookingSizzle() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    [440, 554, 659].forEach(function (f, i) {
      var t = now + i * 0.07;
      var o = ctx.createOscillator(); var g = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.18);
    });
  }
  function playAnimalChime() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    var o = ctx.createOscillator(); var g = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(587, now); o.frequency.setValueAtTime(784, now + 0.1);
    g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.24);
  }

  function playPlayerJoinChime() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    [523.25, 783.99].forEach(function (f, i) {
      var t = now + i * 0.09;
      var o = ctx.createOscillator(); var g = ctx.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.24);
    });
    vibrate([35]);
  }
  function playPlayerLeaveChime() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    [659.25, 493.88].forEach(function (f, i) {
      var t = now + i * 0.1;
      var o = ctx.createOscillator(); var g = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
    });
  }
  function playVillageChatPing() {
    var ctx = getCtx(); if (!ctx) return;
    var now = ctx.currentTime;
    var o = ctx.createOscillator(); var g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(880, now); o.frequency.exponentialRampToValueAtTime(1046.5, now + 0.08);
    g.gain.setValueAtTime(0.13, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.17);
  }

  var api = {
    version: SFX_VERSION,
    isEnabled: function () { return enabled; },
    setEnabled: function (val) { enabled = !!val; return enabled; },
    playWarDrum: playWarDrum,
    playSwordClash: playSwordClash,
    playCannonOrGun: playCannonOrGun,
    playMountCharge: playMountCharge,
    playShieldBlock: playShieldBlock,
    playCriticalHit: playCriticalHit,
    playEnemyWarning: playEnemyWarning,
    playVictoryFanfare: playVictoryFanfare,
    playDefeatHorn: playDefeatHorn,
    playWaterSplash: playWaterSplash,
    playHarvestChime: playHarvestChime,
    playFarmAlert: playFarmAlert,
    playDirectionalWarning: playDirectionalWarning,
    playForgeUpgrade: playForgeUpgrade,
    playHealChime: playHealChime,
    playFishCast: playFishCast,
    playFishBite: playFishBite,
    playCookingSizzle: playCookingSizzle,
    playAnimalChime: playAnimalChime,
    playPlayerJoinChime: playPlayerJoinChime,
    playPlayerLeaveChime: playPlayerLeaveChime,
    playVillageChatPing: playVillageChatPing
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryCombatSFX = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
