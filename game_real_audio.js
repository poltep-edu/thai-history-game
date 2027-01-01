/**
 * THAI HISTORY - LIFE THROUGH TIME
 * Real Foley, Layered Surface Audio Engine & Opt-In Motion Controls (v19.1.0)
 * 100% Original Code — Plays verified CC0/Public-Domain MP3 recordings from sounds/real/
 * with Cache Storage preloading, Stereo Panning, Multi-Layer Ambience, and safe Web Audio fallback.
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var CACHE_NAME = "thg-real-audio-v30";
  var BASE_PATH = "sounds/real/";
  var SETTINGS_KEY = "th_real_audio_settings_v15_7";

  var SOUND_MANIFEST = {
    // Surface Footsteps
    footstep_dirt: "footstep_dirt.mp3",
    footstep_grass: "footstep_grass.mp3",
    footstep_wood: "footstep_wood.mp3",
    footstep_stone: "footstep_stone.mp3",
    footstep_water: "footstep_water.mp3",
    // Real Foley One-Shots
    door_open: "sfx_door_open.mp3",
    door_close: "sfx_door_close.mp3",
    creak: "sfx_creak.mp3",
    cloth: "sfx_cloth.mp3",
    coins: "sfx_coins.mp3",
    book: "sfx_book.mp3",
    chop: "sfx_chop.mp3",
    sword_draw: "sfx_sword_draw.mp3",
    sword_slash: "sfx_sword_slash.mp3",
    bell_temple: "sfx_bell_temple.mp3",
    forge_hit: "sfx_forge_hit.mp3",
    drum_hit: "sfx_drum_hit.mp3",
    thunder: "sfx_thunder.mp3",
    // Online MMO & System Event SFX (v30.0.0 MP3 iOS/Android/Desktop Universal)
    online: "sfx_online.mp3",
    offline: "sfx_offline.mp3",
    pm: "sfx_pm.mp3",
    notify: "sfx_notify.mp3",
    buy: "sfx_buy.mp3",
    newchar: "sfx_newchar.mp3",
    newadmin: "sfx_newadmin.mp3",
    newmotd: "sfx_newmotd.mp3",
    newnote: "sfx_newnote.mp3",
    restart: "sfx_restart.mp3",
    garbage: "sfx_garbage.mp3",
    fishing_cast: "sfx_fishing_cast.mp3",
    fish_catch: "sfx_fish_catch.mp3",
    levelup: "sfx_levelup.mp3",
    magic_cast: "sfx_magic_cast.mp3",
    item_use: "sfx_item_use.mp3",
    item_inspect: "sfx_item_inspect.mp3",
    water_splash: "sfx_water_splash.mp3",
    // Looping Ambient Layers
    amb_river: "amb_river.mp3",
    amb_fire: "amb_fire.mp3",
    amb_wind: "amb_wind.mp3",
    amb_rain: "amb_rain.mp3",
    amb_city: "amb_city.mp3",
    amb_forest: "amb_forest.mp3",
    amb_night: "amb_night.mp3",
    amb_rainforest: "amb_rainforest.mp3",
    amb_raining: "amb_raining.mp3"
  };

  function detectLowResourceDevice() {
    try {
      if (typeof navigator !== "undefined") {
        if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4) return true;
        if (navigator.connection && navigator.connection.saveData === true) return true;
        var ua = String(navigator.userAgent || "");
        if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return true;
      }
    } catch (_) {}
    return false;
  }

  var settings = {
    enabled: true,
    masterVolume: 0.78,
    ambienceVolume: 0.35,
    motionEnabled: false,
    lowResourceMode: detectLowResourceDevice()
  };

  function loadSettings() {
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            if (typeof parsed.enabled === "boolean") settings.enabled = parsed.enabled;
            if (typeof parsed.masterVolume === "number") settings.masterVolume = Math.max(0, Math.min(1, parsed.masterVolume));
            if (typeof parsed.ambienceVolume === "number") settings.ambienceVolume = Math.max(0, Math.min(1, parsed.ambienceVolume));
            if (typeof parsed.motionEnabled === "boolean") settings.motionEnabled = parsed.motionEnabled;
            if (typeof parsed.lowResourceMode === "boolean") settings.lowResourceMode = parsed.lowResourceMode;
          }
        }
      }
    } catch (e) {}
  }

  function saveSettings() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      }
    } catch (e) {}
  }

  loadSettings();

  var audioCtx = null;
  var exteriorLowpassFilter = null;
  var exteriorBusGain = null;
  var bufferCache = {};
  var bufferLruOrder = [];
  var inflightLoads = {};
  var activeAmbience = {}; // key -> { source, gain, panner }
  var preloaded = false;
  var MAX_DECODED_NORMAL = 28;
  var MAX_DECODED_LOW_RESOURCE = 12;

  function getMaxDecodedBuffers() {
    return settings.lowResourceMode ? MAX_DECODED_LOW_RESOURCE : MAX_DECODED_NORMAL;
  }

  function touchDecodedBuffer(id) {
    var idx = bufferLruOrder.indexOf(id);
    if (idx >= 0) bufferLruOrder.splice(idx, 1);
    bufferLruOrder.push(id);
  }

  function evictDecodedBuffersIfNeeded() {
    var limit = getMaxDecodedBuffers();
    var guard = 0;
    while (bufferLruOrder.length > limit && guard < 128) {
      guard += 1;
      var oldest = bufferLruOrder.shift();
      if (!oldest) break;
      if (activeAmbience[oldest]) {
        bufferLruOrder.push(oldest);
        continue;
      }
      delete bufferCache[oldest];
    }
  }

  function storeDecodedBuffer(id, decoded) {
    bufferCache[id] = decoded;
    touchDecodedBuffer(id);
    evictDecodedBuffersIfNeeded();
  }

  function clearDecodedBufferCache() {
    var kept = [];
    for (var i = 0; i < bufferLruOrder.length; i++) {
      var id = bufferLruOrder[i];
      if (activeAmbience[id]) {
        kept.push(id);
      } else {
        delete bufferCache[id];
      }
    }
    bufferLruOrder = kept;
  }

  function setLowResourceMode(enabled) {
    settings.lowResourceMode = Boolean(enabled);
    saveSettings();
    evictDecodedBuffersIfNeeded();
    return settings.lowResourceMode;
  }

  // 4-Level Real-World Environmental Acoustics
  var ACOUSTIC_PRESETS = {
    outdoor:       { level: "outdoor",       lowpassHz: 20000, exteriorGain: 1.0,  windGain: 1.0  },
    roofed:        { level: "roofed",        lowpassHz: 2200,  exteriorGain: 0.72, windGain: 0.45 },
    indoor_house:  { level: "indoor_house",  lowpassHz: 900,   exteriorGain: 0.38, windGain: 0.22 },
    indoor_sealed: { level: "indoor_sealed", lowpassHz: 450,   exteriorGain: 0.14, windGain: 0.08 }
  };
  var currentAcoustic = {
    level: "outdoor",
    lowpassHz: 20000,
    exteriorGain: 1.0,
    windGain: 1.0
  };

  function isExteriorAmbienceId(id) {
    return (
      id === "amb_rain" || id === "amb_raining" || id === "amb_wind" ||
      id === "amb_city" || id === "amb_forest" || id === "amb_river" ||
      id === "amb_night" || id === "amb_rainforest"
    );
  }

  function ensureExteriorAcousticBus(ctx) {
    if (!ctx) return null;
    if (!exteriorLowpassFilter && typeof ctx.createBiquadFilter === "function") {
      try {
        exteriorBusGain = ctx.createGain();
        exteriorBusGain.gain.setValueAtTime(currentAcoustic.exteriorGain, ctx.currentTime);
        exteriorLowpassFilter = ctx.createBiquadFilter();
        exteriorLowpassFilter.type = "lowpass";
        exteriorLowpassFilter.frequency.setValueAtTime(currentAcoustic.lowpassHz, ctx.currentTime);
        exteriorLowpassFilter.Q.setValueAtTime(0.7, ctx.currentTime);
        exteriorBusGain.connect(exteriorLowpassFilter);
        exteriorLowpassFilter.connect(ctx.destination);
      } catch (e) {
        exteriorLowpassFilter = null;
        exteriorBusGain = null;
      }
    }
    return exteriorBusGain;
  }

  function setAcousticSpace(spaceLevel, customProfile) {
    var key = String(spaceLevel || "outdoor").toLowerCase();
    var preset = ACOUSTIC_PRESETS[key] || ACOUSTIC_PRESETS.outdoor;
    var targetHz = (customProfile && typeof customProfile.lowpassHz === "number") ? customProfile.lowpassHz : preset.lowpassHz;
    var targetGain = (customProfile && typeof customProfile.exteriorGain === "number") ? customProfile.exteriorGain : preset.exteriorGain;
    var targetWind = (customProfile && typeof customProfile.windGain === "number") ? customProfile.windGain : preset.windGain;

    currentAcoustic = {
      level: preset.level,
      lowpassHz: Math.max(250, Math.min(20000, targetHz)),
      exteriorGain: Math.max(0.05, Math.min(1.0, targetGain)),
      windGain: Math.max(0.02, Math.min(1.0, targetWind))
    };

    var ctx = ensureContext();
    if (ctx) {
      ensureExteriorAcousticBus(ctx);
      var now = ctx.currentTime;
      if (exteriorLowpassFilter && exteriorLowpassFilter.frequency) {
        try {
          exteriorLowpassFilter.frequency.cancelScheduledValues(now);
          exteriorLowpassFilter.frequency.setValueAtTime(exteriorLowpassFilter.frequency.value || 20000, now);
          exteriorLowpassFilter.frequency.linearRampToValueAtTime(currentAcoustic.lowpassHz, now + 0.45);
        } catch (e) {}
      }
      if (exteriorBusGain && exteriorBusGain.gain) {
        try {
          exteriorBusGain.gain.cancelScheduledValues(now);
          exteriorBusGain.gain.setValueAtTime(exteriorBusGain.gain.value || 1.0, now);
          exteriorBusGain.gain.linearRampToValueAtTime(currentAcoustic.exteriorGain, now + 0.45);
        } catch (e2) {}
      }
    }
    return Object.assign({}, currentAcoustic);
  }

  function getAcousticSpace() {
    return Object.assign({}, currentAcoustic);
  }

  var synthBufferPool = {};
  var synthPoolSampleRate = 0;

  function buildSynthBufferPool(ctx) {
    if (!ctx || typeof ctx.createBuffer !== "function") return;
    var sr = ctx.sampleRate || 44100;
    if (synthPoolSampleRate === sr && synthBufferPool.menu_tick) return;
    synthPoolSampleRate = sr;

    function makeBuf(durSec, fillFn) {
      var len = Math.max(64, Math.floor(sr * durSec));
      var buf = ctx.createBuffer(1, len, sr);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / sr;
        var norm = i / len;
        ch[i] = fillFn(t, norm, durSec);
      }
      return buf;
    }

    // Crisp BGT/NVGT <25ms menu tick
    synthBufferPool.menu_tick = makeBuf(0.028, function (t, n) {
      var env = Math.pow(1 - n, 2.6);
      return Math.sin(2 * Math.PI * (1180 - 320 * n) * t) * env * 0.42;
    });
    // Solid low thud for wall bump
    synthBufferPool.wall_bump = makeBuf(0.085, function (t, n) {
      var env = Math.pow(1 - n, 2.0);
      var thud = Math.sin(2 * Math.PI * (118 - 55 * n) * t);
      var grit = (Math.random() * 2 - 1) * 0.16 * (1 - n);
      return (thud * 0.65 + grit) * env;
    });
    // Radar sonar ping
    synthBufferPool.radar_beacon = makeBuf(0.11, function (t, n) {
      var env = Math.sin(Math.min(1, n * 6) * Math.PI * 0.5) * Math.pow(1 - n, 1.8);
      return (Math.sin(2 * Math.PI * 880 * t) * 0.5 + Math.sin(2 * Math.PI * 1320 * t) * 0.22) * env;
    });
    // Crisp weapon / combat hit
    synthBufferPool.attack_hit = makeBuf(0.095, function (t, n) {
      var env = Math.pow(1 - n, 2.2);
      var punch = Math.sin(2 * Math.PI * (240 - 150 * n) * t) * 0.55;
      var slash = (Math.random() * 2 - 1) * 0.35 * Math.pow(1 - n, 3.0);
      return (punch + slash) * env;
    });
    // Bright coin/item pickup chime
    synthBufferPool.item_pickup = makeBuf(0.13, function (t, n) {
      var env = Math.pow(1 - n, 1.6);
      var freq = n < 0.42 ? 1046.5 : 1567.98;
      return Math.sin(2 * Math.PI * freq * t) * env * 0.45;
    });
    // Sub-bass haptic thumps for iOS Safari where navigator.vibrate is absent
    synthBufferPool.haptic_bass = makeBuf(0.065, function (t, n) {
      var env = Math.sin(Math.min(1, n * 5) * Math.PI * 0.5) * Math.pow(1 - n, 1.7);
      return Math.sin(2 * Math.PI * (68 - 18 * n) * t) * env * 0.72;
    });
    synthBufferPool.haptic_crit = makeBuf(0.11, function (t, n) {
      var env = Math.pow(1 - n, 1.4);
      var pulse = (n < 0.45 || n > 0.58) ? 1.0 : 0.2;
      return Math.sin(2 * Math.PI * (76 - 20 * n) * t) * env * pulse * 0.8;
    });
    synthBufferPool.haptic_rare = makeBuf(0.14, function (t, n) {
      var env = Math.pow(1 - n, 1.5);
      var low = Math.sin(2 * Math.PI * 64 * t) * 0.55;
      var shimmer = Math.sin(2 * Math.PI * (n < 0.5 ? 987 : 1318) * t) * 0.28;
      return (low + shimmer) * env;
    });
    // Instant surface footsteps (used seamlessly while MP3 buffers finish decoding)
    synthBufferPool.footstep_dirt = makeBuf(0.065, function (t, n) {
      var env = Math.pow(1 - n, 2.3);
      return ((Math.random() * 2 - 1) * 0.32 + Math.sin(2 * Math.PI * (125 - 45 * n) * t) * 0.4) * env;
    });
    synthBufferPool.footstep_stone = makeBuf(0.055, function (t, n) {
      var env = Math.pow(1 - n, 2.8);
      return (Math.sin(2 * Math.PI * (340 - 120 * n) * t) * 0.45 + (Math.random() * 2 - 1) * 0.22) * env;
    });
    synthBufferPool.footstep_wood = makeBuf(0.072, function (t, n) {
      var env = Math.pow(1 - n, 2.1);
      return (Math.sin(2 * Math.PI * (175 - 40 * n) * t) * 0.5 + Math.sin(2 * Math.PI * 330 * t) * 0.16) * env;
    });
    synthBufferPool.footstep_water = makeBuf(0.09, function (t, n) {
      var env = Math.sin(Math.min(1, n * 4) * Math.PI * 0.5) * Math.pow(1 - n, 1.6);
      return ((Math.random() * 2 - 1) * 0.35 + Math.sin(2 * Math.PI * (420 + 180 * n) * t) * 0.22) * env;
    });
    synthBufferPool.footstep_grass = makeBuf(0.07, function (t, n) {
      var env = Math.pow(1 - n, 2.0);
      return ((Math.random() * 2 - 1) * 0.28 + Math.sin(2 * Math.PI * 160 * t) * 0.22) * env;
    });
  }

  function ensureContext() {
    if (typeof window === "undefined") return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (audioCtx && typeof window !== "undefined" && window.ThaiHistoryPlatform) window.ThaiHistoryPlatform.registerAudioContext(audioCtx);
    if (audioCtx && (audioCtx.state === "suspended" || audioCtx.state === "interrupted")) {
      try { audioCtx.resume(); } catch (e2) {}
    }
    if (audioCtx) {
      try { buildSynthBufferPool(audioCtx); } catch (e3) {}
    }
    return audioCtx;
  }

  function unlockAudioNow() {
    var ctx = ensureContext();
    if (ctx && typeof ctx.resume === "function" && ctx.state !== "running") {
      try {
        var r = ctx.resume();
        if (r && typeof r.catch === "function") r.catch(function () {});
      } catch (e) {}
    }
    preloadCoreBank();
    return !!ctx;
  }

  function fetchArrayBufferWithCache(url) {
    if (typeof fetch === "undefined") {
      return Promise.reject(new Error("fetch unavailable"));
    }
    if (typeof caches !== "undefined" && caches && typeof caches.open === "function") {
      return caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(url).then(function (cached) {
          if (cached) return cached.arrayBuffer();
          return fetch(url).then(function (resp) {
            if (!resp || !resp.ok) throw new Error("HTTP " + (resp ? resp.status : 0));
            try { cache.put(url, resp.clone()); } catch (e) {}
            return resp.arrayBuffer();
          });
        });
      }).catch(function () {
        return fetch(url).then(function (resp) {
          if (!resp || !resp.ok) throw new Error("HTTP " + (resp ? resp.status : 0));
          return resp.arrayBuffer();
        });
      });
    }
    return fetch(url).then(function (resp) {
      if (!resp || !resp.ok) throw new Error("HTTP " + (resp ? resp.status : 0));
      return resp.arrayBuffer();
    });
  }

  function loadBuffer(id) {
    if (!SOUND_MANIFEST[id]) return Promise.reject(new Error("Unknown sound: " + id));
    if (bufferCache[id]) {
      touchDecodedBuffer(id);
      return Promise.resolve(bufferCache[id]);
    }
    if (inflightLoads[id]) return inflightLoads[id];

    var ctx = ensureContext();
    if (!ctx) return Promise.reject(new Error("AudioContext unavailable"));

    var url = BASE_PATH + SOUND_MANIFEST[id];
    var p = fetchArrayBufferWithCache(url).then(function (arrBuf) {
      return new Promise(function (resolve, reject) {
        try {
          var copy = arrBuf.slice(0);
          var dec = ctx.decodeAudioData(copy, function (decoded) {
            storeDecodedBuffer(id, decoded);
            delete inflightLoads[id];
            resolve(decoded);
          }, function (err) {
            delete inflightLoads[id];
            reject(err || new Error("decode failed"));
          });
          if (dec && typeof dec.then === "function") {
            dec.then(function (decoded) {
              storeDecodedBuffer(id, decoded);
              delete inflightLoads[id];
              resolve(decoded);
            }).catch(function (err) {
              delete inflightLoads[id];
              reject(err);
            });
          }
        } catch (e) {
          delete inflightLoads[id];
          reject(e);
        }
      });
    }).catch(function (err) {
      delete inflightLoads[id];
      throw err;
    });

    inflightLoads[id] = p;
    return p;
  }

  function warmCacheStorageOnly(ids) {
    if (typeof caches === "undefined" || !caches || typeof caches.open !== "function" || typeof fetch === "undefined") {
      return;
    }
    if (settings.lowResourceMode) {
      return; // Low-resource mode fetches & caches each sound strictly on first play
    }
    var list = Array.isArray(ids) ? ids.slice(0, 6) : [];
    caches.open(CACHE_NAME).then(function (cache) {
      var idx = 0;
      function step() {
        if (idx >= list.length) return;
        if (typeof document !== "undefined" && document.hidden) return;
        var sid = list[idx++];
        if (!SOUND_MANIFEST[sid]) {
          step();
          return;
        }
        var url = BASE_PATH + SOUND_MANIFEST[sid];
        cache.match(url).then(function (hit) {
          if (hit) {
            setTimeout(step, 80);
            return;
          }
          fetch(url).then(function (resp) {
            if (resp && resp.ok) {
              try { cache.put(url, resp.clone()); } catch (_) {}
            }
          }).catch(function () {}).finally(function () {
            setTimeout(step, 180);
          });
        }).catch(function () {
          setTimeout(step, 180);
        });
      }
      setTimeout(step, 400);
    }).catch(function () {});
  }

  function preloadCoreBank() {
    if (preloaded || typeof fetch === "undefined") return;
    preloaded = true;
    // v34.6.0 Lazy Decode Architecture:
    // Never decode all 35+ MP3 files into RAM simultaneously at startup.
    // Only warm compressed MP3 bytes in browser Cache Storage for core steps;
    // decodeAudioData runs strictly on demand one sound at a time when played.
    warmCacheStorageOnly([
      "footstep_dirt", "footstep_stone", "footstep_wood", "door_open", "cloth", "coins"
    ]);
  }

  function playSynthFallback(id, pan) {
    var ctx = ensureContext();
    if (!ctx || !settings.enabled) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      var freq = 220;
      var dur = 0.08;
      if (id.indexOf("footstep_") === 0) {
        freq = id === "footstep_wood" ? 150 : id === "footstep_water" ? 310 : id === "footstep_stone" ? 260 : 120;
        dur = 0.06;
      } else if (id === "coins") { freq = 1480; dur = 0.12; }
      else if (id === "bell_temple") { freq = 440; dur = 0.45; }
      else if (id === "drum_hit") { freq = 95; dur = 0.16; }
      else if (id === "forge_hit") { freq = 880; dur = 0.18; }
      else if (id === "thunder") { freq = 65; dur = 0.5; }
      osc.type = (id === "drum_hit" || id === "thunder") ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 * settings.masterVolume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan || 0)), now);
        osc.connect(panner);
        panner.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function playAudioBufferNode(ctx, buffer, opts) {
    if (!ctx || !buffer) return false;
    opts = opts || {};
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    if (opts.pitchJitter) {
      src.playbackRate.value = 1 + ((Math.random() * 2 - 1) * opts.pitchJitter);
    } else if (typeof opts.playbackRate === "number" && isFinite(opts.playbackRate)) {
      src.playbackRate.value = Math.max(0.5, Math.min(2.0, opts.playbackRate));
    }
    var gain = ctx.createGain();
    var vol = Math.max(0.005, Math.min(1.2, typeof opts.volume === "number" ? opts.volume : 0.85));
    gain.gain.setValueAtTime(vol, ctx.currentTime);

    var use3D = (typeof opts.dx === "number" && typeof opts.dy === "number" && typeof ctx.createPanner === "function");
    if (use3D) {
      try {
        var p3d = ctx.createPanner();
        p3d.panningModel = "HRTF";
        p3d.distanceModel = "inverse";
        p3d.refDistance = Math.max(1, Number(opts.refDistance) || 2);
        p3d.maxDistance = Math.max(10, Number(opts.maxDistance) || 60);
        p3d.rolloffFactor = typeof opts.rolloff === "number" ? opts.rolloff : 1.1;
        var px = Math.max(-40, Math.min(40, opts.dx));
        var pz = Math.max(-40, Math.min(40, -opts.dy));
        var py = typeof opts.dz === "number" ? opts.dz : 0;
        if (p3d.positionX && typeof p3d.positionX.setValueAtTime === "function") {
          p3d.positionX.setValueAtTime(px, ctx.currentTime);
          p3d.positionY.setValueAtTime(py, ctx.currentTime);
          p3d.positionZ.setValueAtTime(pz, ctx.currentTime);
        } else if (typeof p3d.setPosition === "function") {
          p3d.setPosition(px, py, pz);
        }
        src.connect(gain);
        gain.connect(p3d);
        p3d.connect(ctx.destination);
        src.start(0);
        return true;
      } catch (e3d) {
        // Fall through to StereoPannerNode
      }
    }

    var finalPan = typeof opts.pan === "number" ? Math.max(-1, Math.min(1, opts.pan)) : 0;
    if (typeof ctx.createStereoPanner === "function") {
      var panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(finalPan, ctx.currentTime);
      src.connect(panner);
      panner.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(ctx.destination);
    src.start(0);
    return true;
  }

  function playRealSfx(id, pan, vol, pitchJitter) {
    if (!settings.enabled) return false;

    var optsObj = null;
    if (pan && typeof pan === "object") {
      optsObj = pan;
      pan = typeof optsObj.pan === "number" ? optsObj.pan : 0;
      vol = typeof optsObj.volume === "number" ? optsObj.volume : (typeof optsObj.vol === "number" ? optsObj.vol : 0.85);
      pitchJitter = typeof optsObj.pitchJitter === "number" ? optsObj.pitchJitter : pitchJitter;
    }
    var finalPan = typeof pan === "number" ? Math.max(-1, Math.min(1, pan)) : 0;
    var finalVol = (typeof vol === "number" ? vol : 0.85) * settings.masterVolume;
    var ctx = ensureContext();

    if (ctx && bufferCache[id]) {
      try {
        return playAudioBufferNode(ctx, bufferCache[id], {
          pan: finalPan,
          volume: finalVol,
          pitchJitter: pitchJitter,
          dx: optsObj && typeof optsObj.dx === "number" ? optsObj.dx : undefined,
          dy: optsObj && typeof optsObj.dy === "number" ? optsObj.dy : undefined,
          maxDistance: optsObj && optsObj.maxDistance
        });
      } catch (e) {
        playSynthFallback(id, finalPan);
        return false;
      }
    }

    // Preload Web Audio buffer asynchronously into RAM pool for zero-latency stereo/3D playback
    if (ctx && SOUND_MANIFEST[id]) {
      loadBuffer(id).then(function () {}).catch(function () {});
    }

    // Zero-latency in-RAM synth AudioBuffer pool (prevents spawning new Audio() on rapid footsteps/ticks/wall bumps)
    if (ctx && synthBufferPool[id]) {
      try {
        return playAudioBufferNode(ctx, synthBufferPool[id], {
          pan: finalPan,
          volume: finalVol,
          pitchJitter: pitchJitter,
          dx: optsObj && typeof optsObj.dx === "number" ? optsObj.dx : undefined,
          dy: optsObj && typeof optsObj.dy === "number" ? optsObj.dy : undefined,
          maxDistance: optsObj && optsObj.maxDistance
        });
      } catch (ePool) {}
    }

    // Play real MP3 file once when buffer is not yet decoded and not in synth pool; fallback to synth ONLY if Audio fails
    if (SOUND_MANIFEST[id] && typeof Audio !== "undefined") {
      try {
        var directAudio = new Audio(BASE_PATH + SOUND_MANIFEST[id]);
        directAudio.volume = Math.max(0, Math.min(1, finalVol));
        var fallbackFired = false;
        var triggerFallback = function () {
          if (fallbackFired) return;
          fallbackFired = true;
          playSynthFallback(id, finalPan);
        };
        directAudio.onerror = triggerFallback;
        var playPromise = directAudio.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(triggerFallback);
        }
        return true;
      } catch (e) {
        playSynthFallback(id, finalPan);
        return true;
      }
    }

    if (!ctx) return false;
    playSynthFallback(id, finalPan);
    return true;
  }

  function play3DSfx(id, coords, opts) {
    if (!settings.enabled) return false;
    coords = coords || {};
    opts = opts || {};
    var lx = Number(coords.listenerX || 0);
    var ly = Number(coords.listenerY || 0);
    var tx = Number(coords.x || 0);
    var ty = Number(coords.y || 0);
    var dx = tx - lx;
    var dy = ty - ly;
    var maxDist = Math.max(8, Number(opts.maxDistance || coords.maxDistance || 40));
    var dist = Math.sqrt(dx * dx + dy * dy);
    var pan = Math.max(-1, Math.min(1, dx / Math.max(4, maxDist * 0.45)));
    var atten = Math.max(0.14, 1 - Math.min(1, dist / maxDist) * 0.82);
    var baseVol = typeof opts.volume === "number" ? opts.volume : 0.85;
    return playRealSfx(id, {
      pan: pan,
      dx: dx,
      dy: dy,
      maxDistance: maxDist,
      volume: baseVol * atten,
      pitchJitter: opts.pitchJitter
    });
  }

  function playHapticBass(kind) {
    if (!settings.enabled) return false;
    var ctx = ensureContext();
    if (!ctx) return false;
    var key = kind === "crit" ? "haptic_crit" : (kind === "rare" ? "haptic_rare" : "haptic_bass");
    var buf = synthBufferPool[key] || synthBufferPool.haptic_bass;
    if (!buf) return false;
    var vol = (kind === "boss" || kind === "crit" ? 0.58 : kind === "wall" ? 0.44 : 0.36) * settings.masterVolume;
    try {
      return playAudioBufferNode(ctx, buf, { pan: 0, volume: vol });
    } catch (e) {
      return false;
    }
  }

  function getBufferPoolStats() {
    return {
      decodedCount: Object.keys(bufferCache).length,
      maxDecodedBuffers: getMaxDecodedBuffers(),
      synthPoolCount: Object.keys(synthBufferPool).length,
      lazyDecode: true,
      lowResourceMode: Boolean(settings.lowResourceMode),
      cacheStorageSupported: Boolean(typeof caches !== "undefined" && caches && typeof caches.open === "function"),
      contextState: audioCtx ? audioCtx.state : "uninitialized",
      supports3DPanner: !!(audioCtx && typeof audioCtx.createPanner === "function")
    };
  }

  function inferSurface(contextInfo) {
    if (!contextInfo) return "dirt";
    if (typeof contextInfo === "string") {
      var s = contextInfo.toLowerCase();
      if (s.indexOf("water") >= 0 || s.indexOf("river") >= 0 || s.indexOf("น้ำ") >= 0 || s.indexOf("ท่า") >= 0 || s.indexOf("คลอง") >= 0) return "water";
      if (s.indexOf("wood") >= 0 || s.indexOf("เรือน") >= 0 || s.indexOf("บ้าน") >= 0 || s.indexOf("ศาลา") >= 0 || s.indexOf("อาคาร") >= 0) return "wood";
      if (s.indexOf("stone") >= 0 || s.indexOf("วัด") >= 0 || s.indexOf("วัง") >= 0 || s.indexOf("ตลาด") >= 0 || s.indexOf("ถนน") >= 0) return "stone";
      if (s.indexOf("grass") >= 0 || s.indexOf("ทุ่ง") >= 0 || s.indexOf("ป่า") >= 0 || s.indexOf("สวน") >= 0 || s.indexOf("นา") >= 0) return "grass";
      return "dirt";
    }
    if (contextInfo.indoor || contextInfo.inHouse) return "wood";
    if (contextInfo.nearWater || contextInfo.flood) return "water";
    if (contextInfo.landmarkType) return inferSurface(contextInfo.landmarkType);
    if (contextInfo.terrain) return inferSurface(contextInfo.terrain);
    return "dirt";
  }

  function playSurfaceStep(surfaceOrCtx, pan) {
    var surface = inferSurface(surfaceOrCtx);
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.resolveFootstepSurface === "function") {
        surface = window.ThaiHistoryWorldTime.resolveFootstepSurface(surface);
      }
    } catch (_) {}
    var id = "footstep_" + surface;
    if (!SOUND_MANIFEST[id]) id = "footstep_dirt";
    if (pan && typeof pan === "object") {
      var pVal = typeof pan.pan === "number" ? pan.pan : 0;
      var vVal = typeof pan.volume === "number" ? pan.volume : (typeof pan.vol === "number" ? pan.vol : 0.85);
      var jVal = typeof pan.pitchJitter === "number" ? pan.pitchJitter : 0.07;
      return playRealSfx(id, pVal, vVal, jVal);
    }
    return playRealSfx(id, pan || 0, 0.85, 0.07);
  }

  function setAmbienceLayer(ambKey, targetVol, pan) {
    var rawKey = String(ambKey || "");
    var id = rawKey.indexOf("amb_") === 0 ? rawKey : ("amb_" + rawKey);
    if (!SOUND_MANIFEST[id]) return false;
    var ctx = ensureContext();
    if (!ctx) return false;

    var scaledVol = settings.enabled ? Math.max(0, Math.min(0.8, (targetVol || 0) * settings.ambienceVolume * settings.masterVolume)) : 0;

    if (scaledVol <= 0.005) {
      if (activeAmbience[id]) {
        try {
          activeAmbience[id].gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
          var oldSrc = activeAmbience[id].source;
          setTimeout(function () { try { oldSrc.stop(); } catch (e) {} }, 420);
        } catch (e) {}
        delete activeAmbience[id];
      }
      return true;
    }

    if (activeAmbience[id]) {
      try {
        activeAmbience[id].gain.gain.linearRampToValueAtTime(scaledVol, ctx.currentTime + 0.35);
        if (activeAmbience[id].panner && typeof pan === "number") {
          activeAmbience[id].panner.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime + 0.35);
        }
      } catch (e) {}
      return true;
    }

    loadBuffer(id).then(function (buf) {
      if (!settings.enabled || activeAmbience[id]) return;
      var c = ensureContext();
      if (!c) return;
      var src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var gain = c.createGain();
      gain.gain.setValueAtTime(0.001, c.currentTime);
      gain.gain.linearRampToValueAtTime(scaledVol, c.currentTime + 0.5);
      var panner = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(typeof pan === "number" ? Math.max(-1, Math.min(1, pan)) : 0, c.currentTime);
        src.connect(panner);
        panner.connect(gain);
      } else {
        src.connect(gain);
      }
      var destNode = c.destination;
      if (isExteriorAmbienceId(id)) {
        var extBus = ensureExteriorAcousticBus(c);
        if (extBus) destNode = extBus;
      }
      gain.connect(destNode);
      src.start(0);
      activeAmbience[id] = { source: src, gain: gain, panner: panner };
    }).catch(function () {});

    return true;
  }

  function stopAllAmbience() {
    var keys = Object.keys(activeAmbience);
    for (var i = 0; i < keys.length; i++) {
      try { activeAmbience[keys[i]].source.stop(); } catch (e) {}
      delete activeAmbience[keys[i]];
    }
  }

  var currentZoneAmbienceKey = "";

  function updateEnvironmentAmbience(env) {
    if (!env) return;
    // Layer real recorded river, campfire, rain, and wind simultaneously with spatial pan
    setAmbienceLayer("rain", env.weather === "rain" ? 0.85 : 0, 0);
    setAmbienceLayer("wind", env.weather === "cold_wind" ? 0.75 : (env.weather === "storm" ? 0.9 : 0), -0.2);
    setAmbienceLayer("fire", env.campfireLit ? 0.7 : 0, 0.35);
    setAmbienceLayer("river", env.nearWater ? 0.65 : 0, -0.45);
  }

  function transitionZoneAmbience(zoneInfo) {
    if (!zoneInfo || typeof zoneInfo !== "object") return false;
    var eraId = String(zoneInfo.eraId || "sukhothai").toLowerCase();
    var cityId = String(zoneInfo.cityId || "").toLowerCase();
    var roomId = String(zoneInfo.roomId || "square").toLowerCase();
    var indoor = Boolean(zoneInfo.indoor);
    var zoneKey = eraId + "::" + cityId + "::" + roomId + "::" + (indoor ? "in" : "out");
    if (zoneKey === currentZoneAmbienceKey && !zoneInfo.force) return true;
    currentZoneAmbienceKey = zoneKey;

    if (!settings.enabled) return false;

    // Smooth crossfade using ONLY existing sounds/real/amb_*.mp3 files (never creates/modifies audio files)
    var isRiverZone = (roomId === "river" || roomId === "pier" || roomId === "port" || cityId.indexOf("bangkaja") >= 0 || cityId.indexOf("thb") >= 0 || cityId.indexOf("ayutthaya") >= 0 || Boolean(zoneInfo.nearWater));
    var isForgeOrFire = (roomId === "forge" || roomId === "workshop" || roomId === "shrine");
    var isForestOrRuins = (roomId === "ruins" || roomId === "dungeon" || roomId === "homestead" || eraId === "suvarnabhumi" || eraId === "sukhothai");
    var isCityZone = (roomId === "market" || roomId === "square" || roomId === "palace" || eraId.indexOf("rattanakosin") >= 0 || eraId.indexOf("modern") >= 0);

    var damp = indoor ? 0.55 : 1.0;
    setAmbienceLayer("city", isCityZone ? (0.48 * damp) : 0, 0.1);
    setAmbienceLayer("river", isRiverZone ? (0.55 * damp) : 0, -0.35);
    setAmbienceLayer("forest", (isForestOrRuins && !isCityZone) ? (0.52 * damp) : (isForestOrRuins ? (0.24 * damp) : 0), 0.25);
    setAmbienceLayer("fire", isForgeOrFire ? (0.58 * damp) : 0, 0.3);
    setAmbienceLayer("wind", (!indoor && (roomId === "ruins" || roomId === "dungeon" || roomId === "arena")) ? 0.35 : 0, -0.2);

    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.getSnapshot === "function") {
        var wtSnap = window.ThaiHistoryWorldTime.getSnapshot({
          eraId: eraId,
          cityId: cityId,
          roomId: roomId,
          indoorRoom: indoor ? roomId : null
        });
        setAcousticSpace(wtSnap.acoustic.level, wtSnap.acoustic);
        syncLivingWorldAudio(wtSnap);
      }
    } catch (_) {}
    return true;
  }

  function syncLivingWorldAudio(snapshot) {
    if (!snapshot || !settings.enabled) return false;
    try {
      if (snapshot.acoustic && snapshot.acoustic.level) {
        setAcousticSpace(snapshot.acoustic.level, snapshot.acoustic);
      }
      var w = snapshot.weather || {};
      var sun = snapshot.sun || {};
      var windMult = (snapshot.acoustic && typeof snapshot.acoustic.windGain === "number") ? snapshot.acoustic.windGain : 1.0;

      // Rain layers: light_rain uses amb_rain.mp3, heavy_rain / thunderstorm uses amb_raining.mp3
      setAmbienceLayer("rain", w.id === "light_rain" ? 0.68 : 0, 0);
      setAmbienceLayer("raining", (w.id === "heavy_rain" || w.id === "thunderstorm") ? 0.85 : 0, 0);

      // Night ambience uses verified sounds/real/amb_night.mp3
      var nightVol = sun.isNight ? 0.52 : (sun.periodId === "dusk" || sun.periodId === "pre_dawn" ? 0.28 : 0);
      setAmbienceLayer("night", nightVol, 0.15);

      // Wind scales smoothly with acoustic shelter
      var baseWind = w.id === "thunderstorm" ? 0.72 : (w.isWindy ? 0.48 : 0.14);
      setAmbienceLayer("wind", baseWind * windMult, -0.2);

      // Loy Krathong festival boosts river ambience gently
      if (snapshot.festival && snapshot.festival.ambienceBoost === "river") {
        setAmbienceLayer("river", 0.55, -0.35);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // ===== OPT-IN MOBILE SHAKE / MOTION CONTROLLER (OFF BY DEFAULT FOR VOICEOVER SAFETY) =====
  var motionListenerAttached = false;
  var lastShakeTs = 0;
  var shakeCallbacks = [];

  function handleDeviceMotion(ev) {
    if (!settings.motionEnabled) return;
    var acc = ev && (ev.accelerationIncludingGravity || ev.acceleration);
    if (!acc) return;
    var mag = Math.sqrt((acc.x || 0) * (acc.x || 0) + (acc.y || 0) * (acc.y || 0) + (acc.z || 0) * (acc.z || 0));
    var now = Date.now();
    if (mag > 22 && (now - lastShakeTs) > 1400) {
      lastShakeTs = now;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try { navigator.vibrate([40, 30, 50]); } catch (e) {}
      }
      for (var i = 0; i < shakeCallbacks.length; i++) {
        try { shakeCallbacks[i]({ magnitude: mag, ts: now }); } catch (e2) {}
      }
    }
  }

  function setMotionEnabled(enable, onStatus) {
    var want = !!enable;
    if (!want) {
      settings.motionEnabled = false;
      saveSettings();
      if (motionListenerAttached && typeof window !== "undefined") {
        window.removeEventListener("devicemotion", handleDeviceMotion);
        motionListenerAttached = false;
      }
      if (onStatus) onStatus("ปิดการเขย่ามือถือแล้ว ปลอดภัยต่อการใช้งาน VoiceOver และ TalkBack");
      return Promise.resolve(false);
    }

    if (typeof window === "undefined" || typeof window.DeviceMotionEvent === "undefined") {
      settings.motionEnabled = false;
      saveSettings();
      if (onStatus) onStatus("อุปกรณ์นี้ไม่รองรับเซ็นเซอร์เขย่ามือถือ สามารถกดปุ่มแทนได้ครบทุกคำสั่ง");
      return Promise.resolve(false);
    }

    var finishEnable = function () {
      settings.motionEnabled = true;
      saveSettings();
      if (!motionListenerAttached) {
        window.addEventListener("devicemotion", handleDeviceMotion, { passive: true });
        motionListenerAttached = true;
      }
      if (onStatus) onStatus("เปิดการเขย่ามือถือแล้ว เขย่าเบาๆ เพื่อเหวี่ยงเบ็ดตกปลา เขย่าเซียมซี หรือพัดกองไฟ");
      return true;
    };

    if (typeof window.DeviceMotionEvent.requestPermission === "function") {
      return window.DeviceMotionEvent.requestPermission().then(function (state) {
        if (state === "granted") return finishEnable();
        settings.motionEnabled = false;
        saveSettings();
        if (onStatus) onStatus("ยังไม่ได้รับอนุญาตใช้เซ็นเซอร์ตรวจจับการเคลื่อนไหวบน iOS สามารถใช้ปุ่มกดได้ตามปกติ");
        return false;
      }).catch(function () {
        settings.motionEnabled = false;
        saveSettings();
        if (onStatus) onStatus("ไม่สามารถเปิดเซ็นเซอร์เขย่ามือถือได้ ใช้ปุ่มกดแทนได้ตามปกติ");
        return false;
      });
    }
    return Promise.resolve(finishEnable());
  }

  function onShake(fn) {
    if (typeof fn === "function" && shakeCallbacks.indexOf(fn) < 0) {
      shakeCallbacks.push(fn);
    }
  }

  // Unlock & preload gracefully on first user gesture
  if (typeof window !== "undefined") {
    var firstUnlock = function () {
      ensureContext();
      preloadCoreBank();
      window.removeEventListener("pointerdown", firstUnlock);
      window.removeEventListener("keydown", firstUnlock);
    };
    window.addEventListener("pointerdown", firstUnlock, { passive: true });
    window.addEventListener("keydown", firstUnlock, { passive: true });
  }


  var NPC_VOICE_MANIFEST = {
    era_suvarnabhumi: "sounds/npc/npc_era_suvarnabhumi.mp3",
    era_sukhothai: "sounds/npc/npc_era_sukhothai.mp3",
    era_ayutthaya: "sounds/npc/npc_era_ayutthaya.mp3",
    era_thonburi: "sounds/npc/npc_era_thonburi.mp3",
    era_rattanakosin: "sounds/npc/npc_era_rattanakosin.mp3",
    era_modern2569: "sounds/npc/npc_era_modern2569.mp3",
    caulfield: "sounds/npc/npc_caulfield.mp3",
    blacksmith: "sounds/npc/npc_blacksmith.mp3",
    herbalist: "sounds/npc/npc_herbalist.mp3",
    merchant: "sounds/npc/npc_merchant.mp3",
    farmer: "sounds/npc/npc_farmer.mp3",
    fisherman: "sounds/npc/npc_fisherman.mp3",
    port_master: "sounds/npc/npc_port_master.mp3",
    shrine_elder: "sounds/npc/npc_shrine_elder.mp3",
    arena_master: "sounds/npc/npc_arena_master.mp3"
  };

  var currentNpcAudio = null;
  var lastNpcKey = "";
  var lastNpcPlayTs = 0;

  function stopNpcVoice() {
    if (currentNpcAudio) {
      try {
        currentNpcAudio.pause();
        currentNpcAudio.currentTime = 0;
      } catch (e) {}
      currentNpcAudio = null;
    }
  }

  function playNpcVoice(key, opts) {
    if (!settings.enabled) return false;
    var url = NPC_VOICE_MANIFEST[key];
    if (!url) return false;
    var now = Date.now();
    if (key === lastNpcKey && (now - lastNpcPlayTs) < 1200 && !(opts && opts.force)) {
      return false;
    }
    lastNpcKey = key;
    lastNpcPlayTs = now;
    stopNpcVoice();
    try {
      if (typeof Audio === "undefined") return false;
      var a = new Audio(url);
      var vol = (opts && typeof opts.volume === "number") ? opts.volume : 0.85;
      a.volume = Math.max(0, Math.min(1, vol * (Number(settings.masterVolume) || 0.85)));
      currentNpcAudio = a;
      a.addEventListener("ended", function () {
        if (currentNpcAudio === a) currentNpcAudio = null;
      });

      var p = a.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
      return true;
    } catch (e) {
      return false;
    }
  }

  function playEraNpcVoice(eraId, opts) {
    var k = "era_" + String(eraId || "sukhothai").toLowerCase();
    if (!NPC_VOICE_MANIFEST[k]) k = "era_sukhothai";
    return playNpcVoice(k, opts);
  }

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") stopNpcVoice();
    });
  }

  window.THRealAudio = {
    VERSION: VERSION,
    SOUND_MANIFEST: SOUND_MANIFEST,
    NPC_VOICE_MANIFEST: NPC_VOICE_MANIFEST,
    playNpcVoice: playNpcVoice,
    playEraNpcVoice: playEraNpcVoice,
    stopNpcVoice: stopNpcVoice,
    getSettings: function () { return Object.assign({}, settings); },
    setEnabled: function (v) { settings.enabled = !!v; if (!settings.enabled) { stopAllAmbience(); stopNpcVoice(); } saveSettings(); },
    setMasterVolume: function (v) { settings.masterVolume = Math.max(0, Math.min(1, Number(v) || 0)); saveSettings(); },
    setVolume: function (v) { settings.masterVolume = Math.max(0, Math.min(1, Number(v) || 0)); saveSettings(); return settings.masterVolume; },
    setAmbienceVolume: function (v) { settings.ambienceVolume = Math.max(0, Math.min(1, Number(v) || 0)); saveSettings(); },
    setLowResourceMode: setLowResourceMode,
    isLowResourceMode: function () { return Boolean(settings.lowResourceMode); },
    clearDecodedBufferCache: clearDecodedBufferCache,
    preloadCoreBank: preloadCoreBank,
    unlockAudioNow: unlockAudioNow,
    getBufferPoolStats: getBufferPoolStats,
    inferSurface: inferSurface,
    playSurfaceStep: playSurfaceStep,
    playRealSfx: playRealSfx,
    play3DSfx: play3DSfx,
    playHapticBass: playHapticBass,
    play: function (id, pan, vol, pitchJitter) { return playRealSfx(id, pan, vol, pitchJitter); },
    setAmbienceLayer: setAmbienceLayer,
    stopAllAmbience: stopAllAmbience,
    updateEnvironmentAmbience: updateEnvironmentAmbience,
    transitionZoneAmbience: transitionZoneAmbience,
    syncLivingWorldAudio: syncLivingWorldAudio,
    setAcousticSpace: setAcousticSpace,
    getAcousticSpace: getAcousticSpace,
    ACOUSTIC_PRESETS: ACOUSTIC_PRESETS,
    getCurrentZoneAmbienceKey: function () { return currentZoneAmbienceKey; },
    motion: {
      isEnabled: function () { return !!settings.motionEnabled; },
      setEnabled: setMotionEnabled,
      onShake: onShake,
      simulateShake: function () {
        if (!settings.motionEnabled) return false;
        for (var i = 0; i < shakeCallbacks.length; i++) {
          try { shakeCallbacks[i]({ magnitude: 26, ts: Date.now(), simulated: true }); } catch (e) {}
        }
        return true;
      }
    }
  };
  window.ThaiHistoryRealAudio = window.THRealAudio;

  // Global subtle real-sound feedback on every button click across the game
  if (typeof document !== "undefined" && typeof document.addEventListener === "function" && !window.__thGlobalClickSfxBound) {
    window.__thGlobalClickSfxBound = true;
    var __lastUiClickSfxTs = 0;
    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      var now = Date.now();
      if (now - __lastUiClickSfxTs < 140) return;
      __lastUiClickSfxTs = now;
      var txt = (btn.textContent || "").toLowerCase();
      var key = "cloth";
      if (txt.indexOf("รีสตาร์ท") >= 0 || txt.indexOf("รีสตาร์ต") >= 0 || txt.indexOf("อัปเดต") >= 0) key = "restart";
      else if (txt.indexOf("ขยะ") >= 0 || txt.indexOf("ล้างแคช") >= 0 || txt.indexOf("เคลียร์") >= 0) key = "garbage";
      else if (txt.indexOf("ประกาศ") >= 0) key = "newmotd";
      else if (txt.indexOf("ออกจากระบบ") >= 0) key = "offline";
      else if (txt.indexOf("เข้าสู่ระบบ") >= 0) key = "online";
      else if (txt.indexOf("ผู้ดูแล") >= 0) key = "newadmin";
      else if (txt.indexOf("ซื้อ") >= 0 || txt.indexOf("ขาย") >= 0 || txt.indexOf("ตีบวก") >= 0) key = "buy";
      else if (txt.indexOf("โจมตี") >= 0 || txt.indexOf("ดาบ") >= 0 || txt.indexOf("บอส") >= 0 || txt.indexOf("ดันเจี้ยน") >= 0) key = "sword_slash";
      else if (txt.indexOf("อาคม") >= 0 || txt.indexOf("เวท") >= 0 || txt.indexOf("ท่าไม้ตาย") >= 0) key = "magic_cast";
      else if (txt.indexOf("ใช้") >= 0 || txt.indexOf("กิน") >= 0 || txt.indexOf("ดื่ม") >= 0 || txt.indexOf("ปรุง") >= 0) key = "item_use";
      else if (txt.indexOf("คำอธิบาย") >= 0 || txt.indexOf("เรียน") >= 0 || txt.indexOf("หนังสือ") >= 0) key = "item_inspect";
      else if (txt.indexOf("ตกปลา") >= 0 || txt.indexOf("เหวี่ยง") >= 0) key = "fishing_cast";
      else if (txt.indexOf("เดิน") >= 0 || txt.indexOf("เหนือ") >= 0 || txt.indexOf("ใต้") >= 0 || txt.indexOf("ออก") >= 0 || txt.indexOf("ตก") >= 0) key = "footstep_stone";
      else if (txt.indexOf("แชต") >= 0 || txt.indexOf("ส่งข้อความ") >= 0) key = "pm";
      playRealSfx(key, { volume: 0.45 });
    }, true);
  }

})();
