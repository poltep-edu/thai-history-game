/* ============================================================================
 * THAI HISTORY – LIFE THROUGH TIME (v34.0.0)
 * V34 Spatial Audio Studio & Thai NPC Voice Engine (game_v34_audio_studio.js)
 * ----------------------------------------------------------------------------
 * - Loads real licensed CC0 MP3 assets from sounds/v34/ first
 * - Seamless Web Audio API StereoPanner + Gain fallback if a file cannot load
 * - Distinct Thai Web Speech API voice profiles for Museum Guides, Onboarding,
 *   and Co-op NPC Partner with Mute/Unmute toggle and screen-reader harmony
 * ============================================================================ */
(function (root) {
  "use strict";

  var VERSION = "34.0.0";
  var STORAGE_NPC_VOICE_KEY = "th_v34_npc_voice_enabled";

  var SOUND_MANIFEST = {
    museum_sukhothai: { file: "sounds/v34/museum_sukhothai.mp3", label: "บรรยากาศพิพิธภัณฑ์ยุคสุโขทัย", loop: true, baseGain: 0.42 },
    museum_ayutthaya: { file: "sounds/v34/museum_ayutthaya.mp3", label: "บรรยากาศพิพิธภัณฑ์ยุคกรุงศรีอยุธยา", loop: true, baseGain: 0.42 },
    museum_thonburi: { file: "sounds/v34/museum_thonburi.mp3", label: "บรรยากาศพิพิธภัณฑ์ยุคกรุงธนบุรี", loop: true, baseGain: 0.42 },
    museum_rattanakosin: { file: "sounds/v34/museum_rattanakosin.mp3", label: "บรรยากาศพิพิธภัณฑ์ยุคกรุงรัตนโกสินทร์", loop: true, baseGain: 0.42 },
    exam_open: { file: "sounds/v34/exam_open.mp3", label: "เปิดสนามประลองข้อสอบ", loop: false, baseGain: 0.55 },
    exam_correct: { file: "sounds/v34/exam_correct.mp3", label: "ตอบข้อสอบถูกต้อง", loop: false, baseGain: 0.6 },
    exam_wrong: { file: "sounds/v34/exam_wrong.mp3", label: "ตอบข้อสอบยังไม่ถูกต้อง", loop: false, baseGain: 0.5 },
    cert_unlock: { file: "sounds/v34/cert_unlock.mp3", label: "ปลดล็อกเกียรติบัตรดิจิทัล", loop: false, baseGain: 0.65 },
    classroom_join: { file: "sounds/v34/classroom_join.mp3", label: "เข้าร่วมห้องเรียนสด", loop: false, baseGain: 0.55 },
    coop_beacon: { file: "sounds/v34/coop_beacon.mp3", label: "สัญญาณเสียงบีคอนคู่หู", loop: false, baseGain: 0.68 }
  };

  var NPC_VOICE_PROFILES = {
    guide_sukhothai: { name: "พ่อครูราม (มัคคุเทศก์ยุคสุโขทัย)", rate: 0.96, pitch: 0.95 },
    guide_ayutthaya: { name: "แม่ครูมณีจันทร์ (มัคคุเทศก์ยุคกรุงศรีอยุธยา)", rate: 1.0, pitch: 1.08 },
    guide_thonburi: { name: "ขุนศึกสมุทร (มัคคุเทศก์ยุคกรุงธนบุรี)", rate: 1.02, pitch: 0.9 },
    guide_rattanakosin: { name: "คุณหญิงรัตนา (มัคคุเทศก์ยุคกรุงรัตนโกสินทร์)", rate: 0.98, pitch: 1.06 },
    coop_partner: { name: "คู่หูจดหมายเหตุ (NPC คู่หูต่างสาย)", rate: 1.04, pitch: 1.12 },
    onboarding: { name: "ผู้บรรยายคู่มือเสียง 60 วินาที", rate: 1.0, pitch: 1.02 }
  };

  var audioCtx = null;
  var decodedBuffers = {};
  var decodingPromises = {};
  var activeAmbience = null;
  var npcVoiceEnabled = true;
  var masterVolumeOverride = null;
  var globalMuted = false;
  var lastVitalityCueAt = 0;
  var lastSpokenNpc = { role: "", text: "", ts: 0 };

  try {
    if (root && root.localStorage) {
      var savedVoice = root.localStorage.getItem(STORAGE_NPC_VOICE_KEY);
      if (savedVoice === "0" || savedVoice === "false") {
        npcVoiceEnabled = false;
      }
      if (root.localStorage.getItem("th_mute_all_audio_v30") === "1") {
        globalMuted = true;
      }
      var savedVol = root.localStorage.getItem("th_master_volume_v30");
      if (savedVol !== null && Number.isFinite(Number(savedVol))) {
        masterVolumeOverride = Math.max(0, Math.min(1, Number(savedVol) / 100));
      }
    }
  } catch (_) {}

  function clamp(v, min, max) {
    var n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function isMuted() {
    if (globalMuted) return true;
    try {
      if (root && root.TH_A11Y_PREFS && typeof root.TH_A11Y_PREFS.isAudioMuted === "function" && root.TH_A11Y_PREFS.isAudioMuted()) {
        return true;
      }
      if (root && root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.isMuted === "function" && root.ThaiHistoryAudioMMO.isMuted()) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function getMasterVolume() {
    if (isMuted()) return 0;
    if (masterVolumeOverride !== null) {
      return clamp(masterVolumeOverride, 0, 1);
    }
    try {
      if (root && root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.getMasterVolume === "function") {
        return clamp(root.ThaiHistoryAudioMMO.getMasterVolume(), 0, 1);
      }
      if (root && root.TH_A11Y_PREFS && typeof root.TH_A11Y_PREFS.getMasterVolumePercent === "function") {
        return clamp(root.TH_A11Y_PREFS.getMasterVolumePercent() / 100, 0, 1);
      }
    } catch (_) {}
    return 0.85;
  }

  function syncActiveAmbienceGain() {
    if (!activeAmbience || !audioCtx) return;
    if (activeAmbience.gainNode && activeAmbience.gainNode.gain) {
      try {
        var baseG = typeof activeAmbience._gain === "number" ? activeAmbience._gain : 0.42;
        activeAmbience.gainNode.gain.setValueAtTime(clamp(baseG * getMasterVolume(), 0, 1), audioCtx.currentTime);
      } catch (_) {}
    }
  }

  function setMasterVolume(vol01) {
    masterVolumeOverride = clamp(vol01, 0, 1);
    syncActiveAmbienceGain();
    return masterVolumeOverride;
  }

  function setMuted(muted) {
    globalMuted = Boolean(muted);
    if (globalMuted) {
      stopNpcSpeech();
    }
    syncActiveAmbienceGain();
    return globalMuted;
  }

  function ensureAudioContext() {
    if (audioCtx) {
      if (audioCtx.state === "suspended" || audioCtx.state === "interrupted") {
        try { audioCtx.resume(); } catch (_) {}
      }
      return audioCtx;
    }
    var Ctx = root && (root.AudioContext || root.webkitAudioContext);
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      if (root && root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.registerAudioContext === "function") {
        root.ThaiHistoryPlatform.registerAudioContext(audioCtx);
      }
      if (audioCtx.state === "suspended" || audioCtx.state === "interrupted") {
        try { audioCtx.resume(); } catch (_) {}
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function createSpatialChain(ctx, panValue, gainValue) {
    var gainNode = ctx.createGain();
    var targetGain = clamp(gainValue * getMasterVolume(), 0, 1);
    gainNode.gain.setValueAtTime(targetGain, ctx.currentTime);

    var panNode = null;
    if (typeof ctx.createStereoPanner === "function") {
      try {
        panNode = ctx.createStereoPanner();
        panNode.pan.setValueAtTime(clamp(panValue || 0, -1, 1), ctx.currentTime);
        panNode.connect(gainNode);
      } catch (_) {
        panNode = null;
      }
    }
    gainNode.connect(ctx.destination);
    return {
      input: panNode || gainNode,
      panNode: panNode,
      gainNode: gainNode
    };
  }

  function loadSoundBuffer(soundId) {
    if (decodedBuffers[soundId]) return Promise.resolve(decodedBuffers[soundId]);
    if (decodingPromises[soundId]) return decodingPromises[soundId];
    var entry = SOUND_MANIFEST[soundId];
    var ctx = ensureAudioContext();
    if (!entry || !ctx || typeof fetch !== "function") {
      return Promise.resolve(null);
    }
    decodingPromises[soundId] = fetch(entry.file + "?v=" + VERSION)
      .then(function (resp) {
        if (!resp || !resp.ok) throw new Error("audio_fetch_failed");
        return resp.arrayBuffer();
      })
      .then(function (buf) {
        return new Promise(function (resolve, reject) {
          try {
            var p = ctx.decodeAudioData(buf, resolve, reject);
            if (p && typeof p.then === "function") p.then(resolve, reject);
          } catch (e) {
            reject(e);
          }
        });
      })
      .then(function (decoded) {
        decodedBuffers[soundId] = decoded;
        return decoded;
      })
      .catch(function () {
        return null;
      });
    return decodingPromises[soundId];
  }

  // Synthesized fallback using Web Audio API (guaranteed sound even if offline or file blocked)
  function playSynthFallback(soundId, panValue, gainValue) {
    var ctx = ensureAudioContext();
    if (!ctx) return { ok: false, fallback: true };
    var chain = createSpatialChain(ctx, panValue || 0, gainValue || 0.45);
    var now = ctx.currentTime;
    var patterns = {
      exam_open: [{ t: 0, f: 440, d: 0.14 }, { t: 0.12, f: 587.33, d: 0.22 }],
      exam_correct: [{ t: 0, f: 523.25, d: 0.14 }, { t: 0.11, f: 659.25, d: 0.16 }, { t: 0.22, f: 783.99, d: 0.28 }],
      exam_wrong: [{ t: 0, f: 293.66, d: 0.18 }, { t: 0.15, f: 233.08, d: 0.26 }],
      cert_unlock: [
        { t: 0, f: 392, d: 0.14 },
        { t: 0.12, f: 523.25, d: 0.16 },
        { t: 0.25, f: 659.25, d: 0.2 },
        { t: 0.4, f: 783.99, d: 0.45 }
      ],
      classroom_join: [{ t: 0, f: 587.33, d: 0.22 }, { t: 0.18, f: 783.99, d: 0.32 }],
      coop_beacon: [{ t: 0, f: 987.77, d: 0.18 }, { t: 0.22, f: 1318.51, d: 0.28 }],
      museum_sukhothai: [{ t: 0, f: 220, d: 0.9 }],
      museum_ayutthaya: [{ t: 0, f: 261.63, d: 0.9 }],
      museum_thonburi: [{ t: 0, f: 196, d: 0.9 }],
      museum_rattanakosin: [{ t: 0, f: 293.66, d: 0.9 }]
    };
    var seq = patterns[soundId] || [{ t: 0, f: 523.25, d: 0.2 }];
    seq.forEach(function (note) {
      try {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = soundId === "exam_wrong" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(note.f, now + note.t);
        g.gain.setValueAtTime(0.0001, now + note.t);
        g.gain.linearRampToValueAtTime(0.45, now + note.t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + note.t + note.d);
        osc.connect(g);
        g.connect(chain.input);
        osc.start(now + note.t);
        osc.stop(now + note.t + note.d + 0.02);
      } catch (_) {}
    });
    return { ok: true, soundId: soundId, source: "webaudio_synth", pan: clamp(panValue || 0, -1, 1) };
  }

  function playSfx(soundId, opts) {
    var o = opts || {};
    var entry = SOUND_MANIFEST[soundId];
    if (!entry) return Promise.resolve({ ok: false, error: "UNKNOWN_SOUND" });
    if (isMuted()) return Promise.resolve({ ok: false, muted: true, soundId: soundId });
    var pan = clamp(o.pan !== undefined ? o.pan : 0, -1, 1);
    var gain = clamp(o.gain !== undefined ? o.gain : entry.baseGain, 0, 1);
    var ctx = ensureAudioContext();
    if (!ctx) {
      return Promise.resolve({ ok: false, soundId: soundId, source: "no_audio_context" });
    }
    return loadSoundBuffer(soundId).then(function (buffer) {
      if (!buffer) {
        return playSynthFallback(soundId, pan, gain);
      }
      try {
        var src = ctx.createBufferSource();
        src.buffer = buffer;
        var chain = createSpatialChain(ctx, pan, gain);
        src.connect(chain.input);
        src.start(0);
        return { ok: true, soundId: soundId, source: "mp3", pan: pan };
      } catch (_) {
        return playSynthFallback(soundId, pan, gain);
      }
    });
  }

  function playCoopBeacon(panValue, distance01) {
    var pan = clamp(panValue || 0, -1, 1);
    var dist = clamp(distance01 !== undefined ? distance01 : 0.2, 0, 1);
    var gain = clamp(0.75 - dist * 0.45, 0.22, 0.8);
    return playSfx("coop_beacon", { pan: pan, gain: gain });
  }

  // Dark Horizon-inspired spatial tactile cues (wall bump, low HP/hunger heartbeat, timed exam tick)
  function playWallBumpCue(direction) {
    if (isMuted()) return { ok: false, muted: true };
    var ctx = ensureAudioContext();
    if (!ctx) return { ok: false };
    var dir = String(direction || "center").toLowerCase();
    var pan = dir === "west" || dir === "left" ? -0.85 : (dir === "east" || dir === "right" ? 0.85 : 0);
    var baseFreq = dir === "north" || dir === "up" ? 148 : (dir === "south" || dir === "down" ? 102 : 124);
    var chain = createSpatialChain(ctx, pan, 0.42);
    var now = ctx.currentTime;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.55, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(chain.input);
      osc.start(now);
      osc.stop(now + 0.16);
      return { ok: true, pan: pan, direction: dir };
    } catch (_) {
      return { ok: false };
    }
  }

  function playLowVitalityCue() {
    if (isMuted()) return { ok: false, muted: true };
    var nowMs = Date.now();
    if (nowMs - lastVitalityCueAt < 7500) return { ok: false, throttled: true };
    lastVitalityCueAt = nowMs;
    var ctx = ensureAudioContext();
    if (!ctx) return { ok: false };
    var chain = createSpatialChain(ctx, 0, 0.34);
    var now = ctx.currentTime;
    [0, 0.18].forEach(function (offset, idx) {
      try {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(idx === 0 ? 78 : 66, now + offset);
        osc.frequency.exponentialRampToValueAtTime(44, now + offset + 0.11);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.5 : 0.36, now + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
        osc.connect(g);
        g.connect(chain.input);
        osc.start(now + offset);
        osc.stop(now + offset + 0.14);
      } catch (_) {}
    });
    return { ok: true };
  }

  function playTimerWarningTick(secondsLeft) {
    if (isMuted()) return { ok: false, muted: true };
    var ctx = ensureAudioContext();
    if (!ctx) return { ok: false };
    var urgent = Number(secondsLeft) <= 5;
    var chain = createSpatialChain(ctx, 0, urgent ? 0.32 : 0.22);
    var now = ctx.currentTime;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(urgent ? 880 : 660, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.4, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(g);
      g.connect(chain.input);
      osc.start(now);
      osc.stop(now + 0.09);
      return { ok: true, urgent: urgent };
    } catch (_) {
      return { ok: false };
    }
  }

  function stopEraAmbience() {
    if (!activeAmbience) return;
    try {
      if (activeAmbience.source && typeof activeAmbience.source.stop === "function") {
        activeAmbience.source.stop();
      }
    } catch (_) {}
    try {
      if (activeAmbience.timer) clearInterval(activeAmbience.timer);
    } catch (_) {}
    activeAmbience = null;
  }

  function startEraAmbience(eraId, opts) {
    var o = opts || {};
    var soundId = "museum_" + String(eraId || "sukhothai").toLowerCase();
    if (!SOUND_MANIFEST[soundId]) soundId = "museum_sukhothai";
    stopEraAmbience();

    var pan = clamp(o.pan !== undefined ? o.pan : 0, -1, 1);
    var gain = clamp(o.gain !== undefined ? o.gain : SOUND_MANIFEST[soundId].baseGain, 0.05, 0.85);
    var ctx = ensureAudioContext();
    if (!ctx) {
      return Promise.resolve({ ok: false, eraId: eraId, source: "no_audio_context" });
    }

    var token = { cancelled: false, eraId: eraId, soundId: soundId, panNode: null, gainNode: null, source: null, timer: null };
    activeAmbience = token;

    return loadSoundBuffer(soundId).then(function (buffer) {
      if (token.cancelled || activeAmbience !== token) return { ok: false, cancelled: true };
      if (buffer) {
        try {
          var src = ctx.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          var chain = createSpatialChain(ctx, pan, gain);
          src.connect(chain.input);
          src.start(0);
          token.source = src;
          token.panNode = chain.panNode;
          token.gainNode = chain.gainNode;
          token._pan = pan;
          token._gain = gain;
          return { ok: true, eraId: eraId, soundId: soundId, source: "mp3_loop", pan: pan, gain: gain };
        } catch (_) {}
      }
      // Graceful synthesized ambient pulse fallback
      playSynthFallback(soundId, pan, gain * 0.7);
      token.timer = setInterval(function () {
        if (!token.cancelled) playSynthFallback(soundId, token._pan || pan, (token._gain || gain) * 0.6);
      }, 4800);
      token._pan = pan;
      token._gain = gain;
      return { ok: true, eraId: eraId, soundId: soundId, source: "synth_loop", pan: pan, gain: gain };
    });
  }

  function updateEraAmbienceSpatial(panValue, gainValue) {
    if (!activeAmbience) return false;
    var pan = clamp(panValue, -1, 1);
    var gain = clamp(gainValue, 0.06, 0.85);
    activeAmbience._pan = pan;
    activeAmbience._gain = gain;
    var ctx = audioCtx;
    if (ctx && activeAmbience.panNode && activeAmbience.panNode.pan) {
      try {
        activeAmbience.panNode.pan.setValueAtTime(pan, ctx.currentTime);
      } catch (_) {}
    }
    if (ctx && activeAmbience.gainNode && activeAmbience.gainNode.gain) {
      try {
        activeAmbience.gainNode.gain.setValueAtTime(clamp(gain * getMasterVolume(), 0, 1), ctx.currentTime);
      } catch (_) {}
    }
    return true;
  }

  function playFestiveBellChime(opts) {
    if (isMuted()) return { ok: false, muted: true };
    var ctx = ensureAudioContext();
    if (!ctx) return { ok: false, source: "no_audio_context" };
    var o = opts || {};
    var vol = clamp(o.gain !== undefined ? o.gain : 0.42, 0.05, 0.85);
    var notes = [
      { freq: 523.25, delay: 0.0, dur: 0.95, pan: -0.45 },
      { freq: 659.25, delay: 0.16, dur: 0.95, pan: -0.15 },
      { freq: 783.99, delay: 0.32, dur: 1.05, pan: 0.15 },
      { freq: 1046.5, delay: 0.48, dur: 1.35, pan: 0.45 }
    ];
    try {
      var now = ctx.currentTime;
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        var osc = ctx.createOscillator();
        var harmonic = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        harmonic.type = "triangle";
        osc.frequency.setValueAtTime(n.freq, now + n.delay);
        harmonic.frequency.setValueAtTime(n.freq * 2, now + n.delay);
        var hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.18, now + n.delay);
        var peak = clamp(vol * getMasterVolume(), 0.01, 0.85);
        g.gain.setValueAtTime(0.0001, now + n.delay);
        g.gain.exponentialRampToValueAtTime(peak, now + n.delay + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.dur);
        var chain = createSpatialChain(ctx, n.pan, 1);
        osc.connect(g);
        harmonic.connect(hGain);
        hGain.connect(g);
        g.connect(chain.input);
        osc.start(now + n.delay);
        harmonic.start(now + n.delay);
        osc.stop(now + n.delay + n.dur + 0.04);
        harmonic.stop(now + n.delay + n.dur + 0.04);
      }
      return { ok: true, source: "festive_bell_stereo" };
    } catch (_) {
      return { ok: false, source: "audio_error" };
    }
  }

  // ===== Thai Web Speech API NPC Voices =====
  function pickThaiVoice() {
    try {
      var synth = root && root.speechSynthesis;
      if (!synth || typeof synth.getVoices !== "function") return null;
      var voices = synth.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if (String(voices[i].lang || "").toLowerCase().indexOf("th") === 0) {
          return voices[i];
        }
      }
    } catch (_) {}
    return null;
  }

  function stopNpcSpeech() {
    try {
      if (root && root.speechSynthesis && typeof root.speechSynthesis.cancel === "function") {
        root.speechSynthesis.cancel();
      }
    } catch (_) {}
  }

  function setNpcVoiceEnabled(enabled) {
    npcVoiceEnabled = Boolean(enabled);
    if (!npcVoiceEnabled) stopNpcSpeech();
    try {
      if (root && root.localStorage) {
        root.localStorage.setItem(STORAGE_NPC_VOICE_KEY, npcVoiceEnabled ? "1" : "0");
      }
    } catch (_) {}
    return npcVoiceEnabled;
  }

  function toggleNpcVoice() {
    return setNpcVoiceEnabled(!npcVoiceEnabled);
  }

  function isNpcVoiceEnabled() {
    return npcVoiceEnabled;
  }

  function speakNpcRole(roleId, text, opts) {
    var o = opts || {};
    var cleanText = String(text || "").trim();
    var profile = NPC_VOICE_PROFILES[roleId] || NPC_VOICE_PROFILES.onboarding;
    lastSpokenNpc = { role: roleId, profileName: profile.name, text: cleanText, ts: Date.now() };
    if (!cleanText || !npcVoiceEnabled || isMuted()) {
      if (typeof o.onEnd === "function") {
        setTimeout(o.onEnd, 10);
      }
      return { ok: false, spoken: false, muted: (!npcVoiceEnabled || isMuted()), profile: profile };
    }
    try {
      var synth = root && root.speechSynthesis;
      var Utter = root && root.SpeechSynthesisUtterance;
      if (!synth || !Utter) {
        if (typeof o.onEnd === "function") setTimeout(o.onEnd, 10);
        return { ok: false, spoken: false, reason: "no_speech_synthesis", profile: profile };
      }
      if (o.interrupt !== false) {
        synth.cancel();
      }
      var u = new Utter(cleanText);
      u.lang = "th-TH";
      u.rate = clamp(o.rate || profile.rate, 0.75, 1.35);
      u.pitch = clamp(o.pitch || profile.pitch, 0.75, 1.35);
      u.volume = clamp(getMasterVolume(), 0.2, 1);
      var thVoice = pickThaiVoice();
      if (thVoice) u.voice = thVoice;
      if (typeof o.onEnd === "function") {
        u.onend = o.onEnd;
        u.onerror = o.onEnd;
      }
      synth.speak(u);
      return { ok: true, spoken: true, profile: profile };
    } catch (_) {
      if (typeof o.onEnd === "function") setTimeout(o.onEnd, 10);
      return { ok: false, spoken: false, reason: "speech_error", profile: profile };
    }
  }

  var api = {
    VERSION: VERSION,
    SOUND_MANIFEST: SOUND_MANIFEST,
    NPC_VOICE_PROFILES: NPC_VOICE_PROFILES,
    playSfx: playSfx,
    playCoopBeacon: playCoopBeacon,
    playWallBumpCue: playWallBumpCue,
    playLowVitalityCue: playLowVitalityCue,
    playTimerWarningTick: playTimerWarningTick,
    playFestiveBellChime: playFestiveBellChime,
    startEraAmbience: startEraAmbience,
    updateEraAmbienceSpatial: updateEraAmbienceSpatial,
    stopEraAmbience: stopEraAmbience,
    setMasterVolume: setMasterVolume,
    getMasterVolume: getMasterVolume,
    setMuted: setMuted,
    isMuted: isMuted,
    speakNpcRole: speakNpcRole,
    stopNpcSpeech: stopNpcSpeech,
    isNpcVoiceEnabled: isNpcVoiceEnabled,
    setNpcVoiceEnabled: setNpcVoiceEnabled,
    toggleNpcVoice: toggleNpcVoice,
    getLastSpokenNpc: function () { return lastSpokenNpc; }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ThaiHistoryV34AudioStudio = api;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null));
