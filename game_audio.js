/* THAI HISTORY – LIFE THROUGH TIME (v14.11 Modular Audio Engine) */
(function () {
  "use strict";
      window.AudioEngine = (function () {
        var ctx = null;
        var masterGain = null;
        var musicGain = null;
        var duckRestoreTimer = null;
        var muted = false;
        var sfxOnly = false;
        try {
          sfxOnly = localStorage.getItem("th_history_sfx_only_v1") === "1";
        } catch (e) {}
        var volPreset = "low";
        var ambientVol = 0.22;
        var sfxVol = 0.42;
        var loopTimer = null;
        var previewTimer = null;
        var activeNodes = [];
        var activeAudioEls = [];
        var ambientEl = null;
        var currentAmbTrack = "";
        var failedTracks = {};
        var pendingTimers = [];
        var VOL_PRESETS = {
          low: { amb: 0.22, sfx: 0.42, label: "เบา (เหมาะกับ VoiceOver และ NVDA)" },
          medium: { amb: 0.36, sfx: 0.62, label: "ปานกลาง" },
          high: { amb: 0.52, sfx: 0.85, label: "ดัง" }
        };

        try {
          var savedPreset = localStorage.getItem("th_history_audio_vol_v1");
          if (savedPreset && VOL_PRESETS[savedPreset]) {
            volPreset = savedPreset;
            ambientVol = VOL_PRESETS[savedPreset].amb;
            sfxVol = VOL_PRESETS[savedPreset].sfx;
          }
        } catch (e) {}

        function stepVolume(delta) {
          var order = ["mute", "low", "medium", "high"];
          var cur = muted ? "mute" : (VOL_PRESETS[volPreset] ? volPreset : "low");
          var idx = order.indexOf(cur);
          if (idx < 0) idx = 1;
          var nextIdx = Math.max(0, Math.min(order.length - 1, idx + (delta > 0 ? 1 : -1)));
          var nextKey = order[nextIdx];
          if (nextKey === "mute") {
            muted = true;
            stopAll();
            return { key: "mute", label: "ปิดเสียงเกมแล้ว", muted: true };
          }
          muted = false;
          var info = setVolumePreset(nextKey);
          try { playSfx("click"); } catch (_) {}
          return { key: nextKey, label: info.label, muted: false };
        }

        function setVolumePreset(preset) {
          var p = VOL_PRESETS[preset] ? preset : "low";
          volPreset = p;
          ambientVol = VOL_PRESETS[p].amb;
          sfxVol = VOL_PRESETS[p].sfx;
          if (ambientEl) {
            try { ambientEl.volume = ambientVol; } catch (e) {}
          }
          try { localStorage.setItem("th_history_audio_vol_v1", p); } catch (e) {}
          return VOL_PRESETS[p];
        }

        function getVolumePreset() {
          return volPreset;
        }

        function canUseMp3(trackPath) {
          if (!trackPath || failedTracks[trackPath]) return false;
          if (typeof Audio !== "function") return false;
          try {
            if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
          } catch (e) {}
          return true;
        }

        function trackNode(n) {
          if (!n) return;
          activeNodes.push(n);
          if (activeNodes.length > 48) {
            activeNodes = activeNodes.slice(-32);
          }
        }

        function scheduleAudio(fn, ms) {
          var id = setTimeout(function () {
            pendingTimers = pendingTimers.filter(function (t) { return t !== id; });
            try { fn(); } catch (e) {}
          }, ms);
          pendingTimers.push(id);
          return id;
        }

        var noiseBuffer = null;

        function ensureContext() {
          if (muted) return null;
          try {
            if (!ctx) {
              var AudioCtx = window.AudioContext || window.webkitAudioContext;
              if (!AudioCtx) return null;
              ctx = new AudioCtx();
            }
            if (ctx && !masterGain && typeof ctx.createGain === "function") {
              masterGain = ctx.createGain();
              masterGain.gain.setValueAtTime(1.0, ctx.currentTime);
              masterGain.connect(ctx.destination);
              musicGain = ctx.createGain();
              musicGain.gain.setValueAtTime(1.0, ctx.currentTime);
              musicGain.connect(masterGain);
            }
            if (typeof window !== "undefined" && window.ThaiHistoryPlatform) window.ThaiHistoryPlatform.registerAudioContext(ctx);
    if ((ctx.state === "suspended" || ctx.state === "interrupted") && typeof ctx.resume === "function") {
              var res = ctx.resume();
              if (res && typeof res.catch === "function") res.catch(function () {});
            }
            return ctx;
          } catch (e) {
            return null;
          }
        }

        function ensureNoiseBuffer(c) {
          if (noiseBuffer) return noiseBuffer;
          try {
            if (!c || typeof c.createBuffer !== "function") return null;
            var len = Math.max(1, Math.floor((c.sampleRate || 44100) * 1.2));
            noiseBuffer = c.createBuffer(1, len, c.sampleRate || 44100);
            var data = noiseBuffer.getChannelData(0);
            var b0 = 0, b1 = 0, b2 = 0;
            for (var i = 0; i < len; i++) {
              var white = Math.random() * 2 - 1;
              b0 = 0.99765 * b0 + white * 0.0990460;
              b1 = 0.96300 * b1 + white * 0.2965164;
              b2 = 0.57000 * b2 + white * 1.0526913;
              data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
            }
            return noiseBuffer;
          } catch (e) { return null; }
        }

        function connectPan(node, panValue, isMusic) {
          try {
            if (!ctx || !node) return;
            var dest = (isMusic && musicGain) ? musicGain : (masterGain || ctx.destination);
            if (typeof ctx.createStereoPanner === "function") {
              var panner = ctx.createStereoPanner();
              if (panner && panner.pan && typeof panner.pan.setValueAtTime === "function") {
                panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panValue || 0)), ctx.currentTime);
              }
              node.connect(panner);
              panner.connect(dest);
            } else {
              node.connect(dest);
            }
          } catch (e) {}
        }

        function stopAll() {
          if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
          if (previewTimer) { clearTimeout(previewTimer); previewTimer = null; }
          pendingTimers.forEach(function (t) { try { clearTimeout(t); } catch (e) {} });
          pendingTimers = [];
          activeNodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
          activeNodes = [];
          if (ambientEl) {
            try { ambientEl.pause(); ambientEl.currentTime = 0; } catch (e) {}
            ambientEl = null;
            currentAmbTrack = "";
          }
          activeAudioEls.forEach(function (a) {
            try { a.pause(); a.currentTime = 0; } catch (e) {}
          });
          activeAudioEls = [];
        }

        var AUDIO_CACHE_NAME = "thg-audio-engine-v34";
        var LOW_RESOURCE_STORAGE_KEY = "th_audio_low_resource_v34";
        var mp3BufferCache = {};
        var mp3BufferLru = [];
        var mp3Inflight = {};
        var lowResourceMode = (function () {
          try {
            var saved = localStorage.getItem(LOW_RESOURCE_STORAGE_KEY);
            if (saved === "1") return true;
            if (saved === "0") return false;
          } catch (_) {}
          try {
            if (typeof navigator !== "undefined") {
              if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4) return true;
              if (navigator.connection && navigator.connection.saveData === true) return true;
              if (/iPhone|iPad|iPod|Android|Mobile/i.test(String(navigator.userAgent || ""))) return true;
            }
          } catch (_) {}
          return false;
        })();

        function getMaxCachedTracks() {
          return lowResourceMode ? 8 : 20;
        }

        function touchMp3Lru(trackPath) {
          var idx = mp3BufferLru.indexOf(trackPath);
          if (idx >= 0) mp3BufferLru.splice(idx, 1);
          mp3BufferLru.push(trackPath);
        }

        function evictOldMp3BuffersIfNeeded() {
          var limit = getMaxCachedTracks();
          while (mp3BufferLru.length > limit) {
            var oldest = mp3BufferLru.shift();
            if (oldest) delete mp3BufferCache[oldest];
          }
        }

        function storeMp3Buffer(trackPath, decoded) {
          mp3BufferCache[trackPath] = decoded;
          touchMp3Lru(trackPath);
          evictOldMp3BuffersIfNeeded();
        }

        function fetchTrackBytesWithCacheStorage(trackPath) {
          if (typeof caches !== "undefined" && caches && typeof caches.open === "function") {
            return caches.open(AUDIO_CACHE_NAME).then(function (cache) {
              return cache.match(trackPath).then(function (cached) {
                if (cached) return cached.arrayBuffer();
                return fetch(trackPath).then(function (resp) {
                  if (!resp || !resp.ok) throw new Error("HTTP_" + (resp ? resp.status : 0));
                  try { cache.put(trackPath, resp.clone()); } catch (_) {}
                  return resp.arrayBuffer();
                });
              });
            }).catch(function () {
              return fetch(trackPath).then(function (resp) {
                if (!resp || !resp.ok) throw new Error("HTTP_" + (resp ? resp.status : 0));
                return resp.arrayBuffer();
              });
            });
          }
          return fetch(trackPath).then(function (resp) {
            if (!resp || !resp.ok) throw new Error("HTTP_" + (resp ? resp.status : 0));
            return resp.arrayBuffer();
          });
        }

        function loadMp3Buffer(trackPath) {
          if (mp3BufferCache[trackPath]) {
            touchMp3Lru(trackPath);
            return Promise.resolve(mp3BufferCache[trackPath]);
          }
          if (mp3Inflight[trackPath]) return mp3Inflight[trackPath];
          var c = ensureContext();
          if (!c || typeof fetch !== "function" || typeof c.decodeAudioData !== "function") {
            return Promise.reject(new Error("web-audio-fetch-unavailable"));
          }
          // Lazy Decode: fetch compressed MP3 from browser Cache Storage and decode strictly on demand
          var p = fetchTrackBytesWithCacheStorage(trackPath).then(function (buf) {
            return new Promise(function (resolve, reject) {
              try {
                var copy = buf.slice(0);
                var dec = c.decodeAudioData(copy, function (decoded) {
                  storeMp3Buffer(trackPath, decoded);
                  delete mp3Inflight[trackPath];
                  resolve(decoded);
                }, function (err) {
                  delete mp3Inflight[trackPath];
                  reject(err || new Error("decode_failed"));
                });
                if (dec && typeof dec.then === "function") {
                  dec.then(function (decoded) {
                    storeMp3Buffer(trackPath, decoded);
                    delete mp3Inflight[trackPath];
                    resolve(decoded);
                  }).catch(function (err) {
                    delete mp3Inflight[trackPath];
                    reject(err);
                  });
                }
              } catch (e) {
                delete mp3Inflight[trackPath];
                reject(e);
              }
            });
          }).catch(function (err) {
            delete mp3Inflight[trackPath];
            throw err;
          });
          mp3Inflight[trackPath] = p;
          return p;
        }

        function playMp3File(trackPath, vol, onFallback, panValue) {
          if (muted) return false;
          if (!canUseMp3(trackPath)) {
            if (typeof onFallback === "function") onFallback();
            return false;
          }
          var c = ensureContext();
          var targetVol = Math.max(0.01, Math.min(1, vol || sfxVol));
          // Zero-latency Web Audio RAM BufferSourceNode path (no new Audio() spawning)
          if (c && mp3BufferCache[trackPath] && typeof c.createBufferSource === "function") {
            try {
              var src = c.createBufferSource();
              src.buffer = mp3BufferCache[trackPath];
              var g = c.createGain();
              g.gain.setValueAtTime(targetVol, c.currentTime);
              src.connect(g);
              connectPan(g, typeof panValue === "number" ? panValue : 0, false);
              src.start(0);
              trackNode(src);
              return true;
            } catch (eBuf) {}
          }
          // Warm RAM cache asynchronously for instant subsequent replays
          if (c && typeof fetch === "function") {
            loadMp3Buffer(trackPath).catch(function () {});
          }
          try {
            var audio = new Audio(trackPath);
            audio.volume = targetVol;
            audio.preload = "none";
            var fellBack = false;
            function triggerFallback() {
              if (fellBack) return;
              fellBack = true;
              failedTracks[trackPath] = true;
              if (typeof onFallback === "function") onFallback();
            }
            audio.addEventListener("error", triggerFallback, { once: true });
            audio.addEventListener("ended", function () {
              activeAudioEls = activeAudioEls.filter(function (x) { return x !== audio; });
            }, { once: true });
            activeAudioEls.push(audio);
            if (activeAudioEls.length > 12) activeAudioEls = activeAudioEls.slice(-8);
            var p = audio.play();
            if (p && typeof p.catch === "function") {
              p.catch(function (err) {
                var nm = (err && err.name) ? String(err.name) : "";
                if (nm === "NotAllowedError" || nm === "AbortError") return;
                triggerFallback();
              });
            }
            return true;
          } catch (e) {
            if (typeof onFallback === "function") onFallback();
            return false;
          }
        }

        function resolveAmbientTrack(profile, eraId) {
          var eid = String(eraId || "");
          var prof = String(profile || "");
          if (prof === "war" || prof === "crisis") return "sounds/amb-war.mp3";
          if (eid.indexOf("sukhothai") === 0) return "sounds/amb-sukhothai.mp3";
          if (eid.indexOf("ayutthaya") === 0) return "sounds/amb-ayutthaya.mp3";
          if (eid === "thonburi") return "sounds/amb-thonburi.mp3";
          if (eid === "r1-r3") return "sounds/amb-rattanakosin-early.mp3";
          if (eid === "r4-r5" || eid === "r6-2540") return "sounds/amb-rattanakosin-modern.mp3";
          if (eid.indexOf("present") === 0 || prof === "modern") return "sounds/amb-present.mp3";
          if (prof === "market" || prof === "craft") return "sounds/amb-market.mp3";
          return "sounds/amb-sukhothai.mp3";
        }

        function playWaterOrRain(pan, isRain) {
          if (muted) return;
          var c = ensureContext();
          var nb = ensureNoiseBuffer(c);
          if (!c || !nb) return;
          try {
            var src = c.createBufferSource();
            src.buffer = nb;
            var filter = c.createBiquadFilter();
            filter.type = "bandpass";
            filter.frequency.value = isRain ? 1400 : 650;
            filter.Q.value = isRain ? 1.2 : 2.0;

            var gain = c.createGain();
            var now = c.currentTime;
            var peak = Math.max(0.002, ambientVol * 0.45);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(peak, now + 0.35);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

            src.connect(filter);
            filter.connect(gain);
            connectPan(gain, pan, true);
            src.start(now);
            src.stop(now + 1.85);
            trackNode(src);
          } catch (e) {}
        }

        function playTempleBell(baseFreq, pan) {
          if (muted) return;
          var c = ensureContext();
          if (!c) return;
          try {
            var now = c.currentTime;
            [1, 2.01, 3.04].forEach(function (r, idx) {
              var osc = c.createOscillator();
              var gain = c.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(Math.max(20, (baseFreq || 528) * r), now);
              gain.gain.setValueAtTime(Math.max(0.002, (ambientVol * 0.32) / (idx + 1)), now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + (1.6 / (idx + 1)));
              osc.connect(gain);
              connectPan(gain, pan, true);
              osc.start(now);
              osc.stop(now + 1.7);
              trackNode(osc);
            });
          } catch (e) {}
        }

        function playFootstep(pan) {
          if (muted) return;
          var c = ensureContext();
          var nb = ensureNoiseBuffer(c);
          if (!c || !nb) return;
          try {
            var now = c.currentTime;
            var src = c.createBufferSource();
            src.buffer = nb;
            var filter = c.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 320;
            var gain = c.createGain();
            gain.gain.setValueAtTime(Math.max(0.002, ambientVol * 0.55), now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            src.connect(filter);
            filter.connect(gain);
            connectPan(gain, pan, true);
            src.start(now);
            src.stop(now + 0.16);
            trackNode(src);
          } catch (e) {}
        }

        function playAnvilHit(pan) {
          if (muted) return;
          var c = ensureContext();
          if (!c) return;
          try {
            var now = c.currentTime;
            [880, 1320].forEach(function (f) {
              var osc = c.createOscillator();
              var gain = c.createGain();
              osc.type = "triangle";
              osc.frequency.setValueAtTime(f, now);
              gain.gain.setValueAtTime(Math.max(0.002, ambientVol * 0.25), now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
              osc.connect(gain);
              connectPan(gain, pan, true);
              osc.start(now);
              osc.stop(now + 0.38);
              trackNode(osc);
            });
          } catch (e) {}
        }

        function playWarDrum(pan) {
          if (muted) return;
          var c = ensureContext();
          if (!c) return;
          try {
            var now = c.currentTime;
            var osc = c.createOscillator();
            var gain = c.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(110, now);
            osc.frequency.exponentialRampToValueAtTime(48, now + 0.25);
            gain.gain.setValueAtTime(Math.max(0.002, ambientVol * 0.42), now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.connect(gain);
            connectPan(gain, pan, true);
            osc.start(now);
            osc.stop(now + 0.38);
            trackNode(osc);
          } catch (e) {}
        }

        function playDirectionalCue(dir, profile) {
          var pan = dir === "left" ? -0.85 : dir === "right" ? 0.85 : 0;
          if (profile === "war" || profile === "crisis") {
            playWarDrum(pan);
            scheduleAudio(function () { playFootstep(pan); }, 180);
          } else if (profile === "market" || profile === "craft") {
            playAnvilHit(pan);
            scheduleAudio(function () { playFootstep(pan); }, 160);
          } else if (profile === "modern") {
            playTempleBell(740, pan);
          } else {
            playWaterOrRain(pan, false);
            scheduleAudio(function () { playTempleBell(528, pan); }, 220);
          }
        }

        function playCueSynth(type) {
          if (muted) return;
          if (type === "choice") playTempleBell(660, 0);
          else if (type === "era-select") {
            playTempleBell(523.25, -0.2);
            scheduleAudio(function () { playTempleBell(783.99, 0.2); }, 120);
          }
          else if (type === "win") {
            playTempleBell(523.25, -0.3);
            scheduleAudio(function () { playTempleBell(659.25, 0); }, 140);
            scheduleAudio(function () { playTempleBell(783.99, 0.3); }, 280);
          }
          else if (type === "artifact") {
            playTempleBell(880, 0);
            scheduleAudio(function () { playTempleBell(1047.0, 0.25); }, 180);
          }
          else if (type === "warp") {
            playTempleBell(330, -0.8);
            scheduleAudio(function () { playTempleBell(523.25, 0); }, 110);
            scheduleAudio(function () { playTempleBell(880, 0.8); }, 220);
          }
          else if (type === "dice") {
            playFootstep(-0.4);
            scheduleAudio(function () { playFootstep(0.4); }, 90);
            scheduleAudio(function () { playTempleBell(698.46, 0); }, 200);
          }
          else if (type === "end") playTempleBell(392, 0);
        }

        function playCue(type) {
          if (muted) return;
          var cueMap = {
            "choice": "sounds/sfx-choice.mp3",
            "era-select": "sounds/sfx-era-select.mp3",
            "win": "sounds/sfx-win.mp3",
            "artifact": "sounds/sfx-artifact.mp3",
            "warp": "sounds/sfx-warp.mp3",
            "dice": "sounds/sfx-dice.mp3",
            "end": "sounds/sfx-end.mp3"
          };
          var track = cueMap[type];
          if (track) {
            playMp3File(track, sfxVol, function () { playCueSynth(type); });
          } else {
            playCueSynth(type);
          }
        }

        function playThaiPentatonic(pan) {
          if (muted) return;
          var scale = [523.25, 587.33, 659.25, 783.99, 880.0];
          var f1 = scale[Math.floor(Math.random() * scale.length)];
          var f2 = scale[Math.floor(Math.random() * scale.length)];
          playTempleBell(f1, pan);
          scheduleAudio(function () { playTempleBell(f2, -pan * 0.5); }, 280);
        }

        function playTelegraph(pan) {
          if (muted) return;
          var c = ensureContext();
          if (!c) return;
          try {
            [0, 0.14, 0.34].forEach(function (offset) {
              var now = c.currentTime + offset;
              var osc = c.createOscillator();
              var gain = c.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(1150, now);
              gain.gain.setValueAtTime(Math.max(0.002, ambientVol * 0.16), now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
              osc.connect(gain);
              connectPan(gain, pan, true);
              osc.start(now);
              osc.stop(now + 0.09);
              trackNode(osc);
            });
          } catch (e) {}
        }

        function playBirdChirp(pan) {
          if (muted) return;
          var c = ensureContext();
          if (!c) return;
          try {
            var now = c.currentTime;
            [0, 0.16, 0.34].forEach(function (off, i) {
              var osc = c.createOscillator();
              var gain = c.createGain();
              osc.type = "sine";
              var baseF = 1850 + (i * 220) + (Math.random() * 180);
              osc.frequency.setValueAtTime(baseF, now + off);
              osc.frequency.exponentialRampToValueAtTime(baseF * 1.25, now + off + 0.06);
              osc.frequency.exponentialRampToValueAtTime(baseF * 0.9, now + off + 0.12);
              gain.gain.setValueAtTime(0.001, now + off);
              gain.gain.linearRampToValueAtTime(Math.max(0.002, ambientVol * 0.14), now + off + 0.02);
              gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
              osc.connect(gain);
              connectPan(gain, pan, true);
              osc.start(now + off);
              osc.stop(now + off + 0.13);
              trackNode(osc);
            });
          } catch (e) {}
        }

        function playEraSynthNote(c, freq, t0, dur, waveType, gainLevel, panVal) {
          try {
            var osc = c.createOscillator();
            var gain = c.createGain();
            osc.type = waveType || "sine";
            osc.frequency.setValueAtTime(freq, t0);
            gain.gain.setValueAtTime(0.001, t0);
            gain.gain.linearRampToValueAtTime(Math.max(0.002, gainLevel), t0 + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
            osc.connect(gain);
            connectPan(gain, panVal || 0, false);
            osc.start(t0);
            osc.stop(t0 + dur + 0.05);
            trackNode(osc);
          } catch (e) {}
        }

        function playThaiBGMPhrase(eraId) {
          if (muted || sfxOnly) return;
          var c = ensureContext();
          if (!c) return;
          var eid = String(eraId || "");
          var now = c.currentTime;
          if (eid.indexOf("sukhothai") === 0) {
            var sukScale = [293.66, 329.63, 392.00, 440.00, 523.25];
            [0, 1, 2, 4].forEach(function (idx, i) {
              var f = sukScale[(idx + Math.floor(Math.random() * 2)) % sukScale.length];
              playEraSynthNote(c, f, now + i * 0.78, 0.85, "sine", ambientVol * 0.16, i % 2 === 0 ? -0.3 : 0.3);
            });
          } else if (eid.indexOf("ayutthaya") === 0) {
            var ayuScale = [329.63, 392.00, 440.00, 493.88, 587.33];
            for (var a = 0; a < 4; a++) {
              var fa = ayuScale[Math.floor(Math.random() * ayuScale.length)];
              playEraSynthNote(c, fa, now + a * 0.62, 0.68, "triangle", ambientVol * 0.13, a % 2 === 0 ? -0.35 : 0.35);
            }
          } else if (eid === "thonburi") {
            var thoScale = [261.63, 311.13, 392.00, 466.16];
            for (var th = 0; th < 3; th++) {
              var fth = thoScale[th % thoScale.length];
              playEraSynthNote(c, fth, now + th * 0.72, 0.65, "triangle", ambientVol * 0.14, 0);
            }
          } else if (eid === "r4-r5") {
            var r4Scale = [349.23, 392.00, 440.00, 523.25, 587.33];
            for (var r4 = 0; r4 < 4; r4++) {
              var fr4 = r4Scale[(r4 * 2) % r4Scale.length];
              playEraSynthNote(c, fr4, now + r4 * 0.58, 0.62, "sine", ambientVol * 0.15, -0.2 + r4 * 0.15);
            }
          } else if (eid === "r6-2540") {
            var radChord = [261.63, 329.63, 392.00, 493.88];
            radChord.forEach(function (fr, idx) {
              playEraSynthNote(c, fr, now + idx * 0.48, 0.95, "triangle", ambientVol * 0.11, idx % 2 === 0 ? -0.25 : 0.25);
            });
          } else if (eid.indexOf("present") === 0) {
            var modPad = [293.66, 369.99, 440.00, 554.37, 659.25];
            [0, 2, 4].forEach(function (idx, i) {
              playEraSynthNote(c, modPad[idx], now + i * 0.85, 1.35, "sine", ambientVol * 0.12, i === 1 ? 0 : (i === 0 ? -0.35 : 0.35));
            });
          } else {
            var scale = [392.00, 440.00, 523.25, 587.33, 659.25, 783.99];
            for (var i = 0; i < 4; i++) {
              var freq = scale[Math.floor(Math.random() * scale.length)];
              playEraSynthNote(c, freq, now + i * 0.56, 0.64, "sine", ambientVol * 0.15, i % 2 === 0 ? -0.25 : 0.25);
            }
          }
        }

        function playActivitySoundSynth(kind) {
          if (muted) return;
          if (kind === "step") {
            playFootstep((Math.random() - 0.5) * 0.4);
          } else if (kind === "farm") {
            playFootstep(-0.3);
            scheduleAudio(function () { playBirdChirp(0.5); }, 180);
          } else if (kind === "fish") {
            playWaterOrRain(0, true);
            scheduleAudio(function () { playTempleBell(587.33, 0.2); }, 250);
          } else if (kind === "craft") {
            playAnvilHit(-0.35);
            scheduleAudio(function () { playThaiPentatonic(0.3); }, 220);
          } else if (kind === "heal") {
            playTempleBell(440, -0.2);
            scheduleAudio(function () { playTempleBell(523.25, 0.2); }, 220);
          } else if (kind === "fest") {
            playTempleBell(523.25, -0.4);
            scheduleAudio(function () { playTempleBell(659.25, 0.4); }, 180);
            scheduleAudio(function () { playTempleBell(783.99, 0); }, 360);
          } else if (kind === "war") {
            playWarDrum(-0.5);
            scheduleAudio(function () { playWarDrum(0.5); }, 240);
            scheduleAudio(function () { playFootstep(0); }, 460);
          } else if (kind === "telegraph") {
            playTelegraph(-0.3);
            scheduleAudio(function () { playTelegraph(0.3); }, 420);
          } else if (kind === "solemn") {
            playTempleBell(392.0, -0.2);
            scheduleAudio(function () { playTempleBell(329.63, 0.2); }, 360);
          }
        }

        function playActivitySound(kind) {
          if (muted) return;
          var actMap = {
            "step": "sounds/sfx-step.mp3",
            "farm": "sounds/sfx-farm.mp3",
            "fish": "sounds/sfx-fish.mp3",
            "craft": "sounds/sfx-craft.mp3",
            "heal": "sounds/sfx-heal.mp3",
            "fest": "sounds/sfx-fest.mp3",
            "war": "sounds/sfx-war.mp3",
            "telegraph": "sounds/sfx-telegraph.mp3",
            "solemn": "sounds/sfx-solemn.mp3"
          };
          var track = actMap[kind];
          if (track) {
            playMp3File(track, sfxVol, function () { playActivitySoundSynth(kind); });
          } else {
            playActivitySoundSynth(kind);
          }
        }

        function startAmbientLoopSynth(profile, eraId) {
          if (muted || sfxOnly) return;
          function tick() {
            if (muted || sfxOnly) return;
            if (profile === "war" || profile === "crisis") {
              playWarDrum(-0.5);
              scheduleAudio(function () { playFootstep(0.45); }, 450);
              scheduleAudio(function () { playWaterOrRain(-0.3, true); }, 900);
            } else if (eraId === "r4-r5") {
              playThaiBGMPhrase(eraId);
              scheduleAudio(function () { playTelegraph(-0.45); }, 900);
              scheduleAudio(function () { playWaterOrRain(0.35, false); }, 1500);
            } else if (profile === "market" || profile === "craft") {
              playThaiBGMPhrase(eraId);
              scheduleAudio(function () { playWaterOrRain(-0.4, false); }, 800);
              scheduleAudio(function () { playAnvilHit(0.5); }, 1600);
            } else {
              playThaiBGMPhrase(eraId);
              scheduleAudio(function () { playWaterOrRain(-0.35, Math.random() < 0.4); }, 1100);
              scheduleAudio(function () { playBirdChirp((Math.random() > 0.5 ? 0.65 : -0.65)); }, 2200);
            }
          }
          tick();
          loopTimer = setInterval(tick, 4800);
        }

        function startAmbientLoop(profile, eraId) {
          var track = resolveAmbientTrack(profile, eraId);
          if (ambientEl && currentAmbTrack === track && !muted) {
            try { ambientEl.volume = ambientVol; } catch (e) {}
            return;
          }
          stopAll();
          if (muted || sfxOnly) return;
          if (canUseMp3(track)) {
            try {
              var a = new Audio(track);
              a.loop = true;
              a.volume = ambientVol;
              a.preload = "metadata";
              currentAmbTrack = track;
              ambientEl = a;
              var fallbackTriggered = false;
              function fallbackToSynth() {
                if (fallbackTriggered) return;
                fallbackTriggered = true;
                failedTracks[track] = true;
                if (ambientEl === a) {
                  try { a.pause(); } catch (e) {}
                  ambientEl = null;
                  currentAmbTrack = "";
                }
                startAmbientLoopSynth(profile, eraId);
              }
              a.addEventListener("error", fallbackToSynth, { once: true });
              var p = a.play();
              if (p && typeof p.catch === "function") {
                p.catch(function (err) {
                  var nm = (err && err.name) ? String(err.name) : "";
                  if (nm === "NotAllowedError" || nm === "AbortError") return;
                  fallbackToSynth();
                });
              }
              return;
            } catch (e) {}
          }
          startAmbientLoopSynth(profile, eraId);
        }

        function previewEraAtmosphere(profile, eraId) {
          if (muted) return;
          playCue("era-select");
          if (previewTimer) { clearTimeout(previewTimer); previewTimer = null; }
          startAmbientLoop(profile, eraId);
          previewTimer = setTimeout(function () {
            var playScreen = document.getElementById("screen-play");
            if (playScreen && playScreen.classList.contains("hidden")) {
              stopAll();
            }
          }, 4200);
        }

        function toggleMuteKeyboard() {
          muted = !muted;
          if (muted) stopAll();
          return muted;
        }

        function playSpatialTone(panVal, freq, dur) {
          var c = ensureContext();
          if (!c) return;
          try {
            var osc = c.createOscillator();
            var gain = c.createGain();
            osc.type = "triangle";
            osc.frequency.value = freq || 523.25;
            var now = c.currentTime;
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.25));
            if (typeof c.createStereoPanner === "function") {
              var panner = c.createStereoPanner();
              panner.pan.value = Math.max(-1, Math.min(1, panVal || 0));
              osc.connect(gain);
              gain.connect(panner);
              panner.connect(c.destination);
            } else {
              osc.connect(gain);
              gain.connect(c.destination);
            }
            osc.start(now);
            osc.stop(now + (dur || 0.26));
            trackNode(osc);
          } catch (e) {}
        }

        return {
          playActivitySound: playActivitySound,
          playBirdChirp: playBirdChirp,
          playThaiBGMPhrase: playThaiBGMPhrase,
          playFootstep: playFootstep,
          playSpatialTone: playSpatialTone,
          ensureContext: ensureContext,
          playCue: playCue,
          playSfx: function (name) {
            var map = {
              victory: "win",
              win: "win",
              error: "end",
              fail: "end",
              choice: "choice",
              click: "choice",
              dice: "dice",
              step: "step",
              alert: "era-select",
              notification: "choice"
            };
            var cue = map[String(name || "").toLowerCase()] || "choice";
            playCue(cue);
            try {
              var _hv13 = localStorage.getItem("th_haptics_enabled_v13_0");
              if (_hv13 === null) {
                var _hv12 = localStorage.getItem("th_haptics_enabled_v12");
                if (_hv12 === "0" || _hv12 === "1") {
                  localStorage.setItem("th_haptics_enabled_v13_0", _hv12);
                  _hv13 = _hv12;
                }
              }
              if (navigator && typeof navigator.vibrate === "function" && _hv13 !== "0") {
                if (cue === "win") navigator.vibrate([35, 45, 65]);
                else if (cue === "end") navigator.vibrate([80, 40, 80]);
                else if (cue === "step") navigator.vibrate(18);
                else navigator.vibrate(25);
              }
            } catch (_) {}
          },
          vibrate: function (pattern) {
            try {
              var _hv13 = localStorage.getItem("th_haptics_enabled_v13_0");
              if (_hv13 === null) {
                var _hv12 = localStorage.getItem("th_haptics_enabled_v12");
                if (_hv12 === "0" || _hv12 === "1") {
                  localStorage.setItem("th_haptics_enabled_v13_0", _hv12);
                  _hv13 = _hv12;
                }
              }
              if (navigator && typeof navigator.vibrate === "function" && _hv13 !== "0") {
                navigator.vibrate(pattern || 25);
              }
            } catch (_) {}
          },
          version: (typeof window !== "undefined" && window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.devVersion) || "14.11",
          playDirectionalCue: playDirectionalCue,
          startAmbientLoop: startAmbientLoop,
          previewEraAtmosphere: previewEraAtmosphere,
          setVolumePreset: setVolumePreset,
          stepVolume: stepVolume,
          getVolumePreset: getVolumePreset,
          stopAll: stopAll,
          toggleMuteKeyboard: toggleMuteKeyboard,
          setSfxOnly: function (val) {
            sfxOnly = !!val;
            try { localStorage.setItem("th_history_sfx_only_v1", sfxOnly ? "1" : "0"); } catch (e) {}
            if (sfxOnly) stopAll();
            return sfxOnly;
          },
          // === v14.3 Games4All Audio Stability: Real masterGain/musicGain + HTML5 Ambient Ducking ===
          duckMusic: function (durationMs, ratio) {
            try {
              if (muted) return false;
              var dur = Math.max(250, Math.min(6000, Number(durationMs) || 1200));
              var targetRatio = Math.max(0.1, Math.min(0.8, Number(ratio) || 0.25));
              var didDuck = false;
              var c = ensureContext();
              var targetGain = musicGain || masterGain;
              if (c && targetGain && targetGain.gain) {
                var now = c.currentTime;
                var baseVol = 1.0;
                var duckVol = Math.max(0.08, baseVol * targetRatio);
                targetGain.gain.cancelScheduledValues(now);
                targetGain.gain.setValueAtTime(targetGain.gain.value || baseVol, now);
                targetGain.gain.linearRampToValueAtTime(duckVol, now + 0.08);
                targetGain.gain.setValueAtTime(duckVol, now + Math.max(0.12, (dur / 1000) - 0.12));
                targetGain.gain.linearRampToValueAtTime(baseVol, now + (dur / 1000));
                didDuck = true;
              }
              if (ambientEl) {
                try {
                  ambientEl.volume = Math.max(0.02, Math.min(1, ambientVol * targetRatio));
                  if (duckRestoreTimer) clearTimeout(duckRestoreTimer);
                  duckRestoreTimer = setTimeout(function () {
                    duckRestoreTimer = null;
                    if (ambientEl && !muted) {
                      try { ambientEl.volume = ambientVol; } catch (_) {}
                    }
                  }, dur);
                  didDuck = true;
                } catch (_) {}
              }
              return didDuck;
            } catch (_) { return false; }
          },
          playAlertQueued: (function () {
            var q = [];
            var busy = false;
            function next() {
              if (busy || !q.length) return;
              busy = true;
              var item = q.shift();
              try {
                if (item.duck && window.AudioEngine && typeof window.AudioEngine.duckMusic === "function") {
                  window.AudioEngine.duckMusic(item.duckMs || 900, 0.28);
                }
                playCue(item.cue || "choice");
              } catch (_) {}
              setTimeout(function () {
                busy = false;
                if (q.length) next();
              }, item.gapMs || 340);
            }
            return function (cueName, opts) {
              if (q.length >= 6) q.shift();
              var o = opts || {};
              q.push({ cue: String(cueName || "choice"), duck: o.duck !== false, duckMs: o.duckMs || 900, gapMs: o.gapMs || 340 });
              next();
              return q.length;
            };
          })(),
          playStereoBeacon: function (panValue, freqHz, durationSec) {
            try {
              var ctx = ensureContext();
              if (!ctx) return false;
              var now = ctx.currentTime;
              var dur = Math.max(0.08, Math.min(1.2, Number(durationSec) || 0.22));
              var osc = ctx.createOscillator();
              var gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(Number(freqHz) || 520, now);
              gain.gain.setValueAtTime(0.0001, now);
              gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
              gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
              var pan = Math.max(-1, Math.min(1, Number(panValue) || 0));
              if (typeof ctx.createStereoPanner === "function") {
                var panner = ctx.createStereoPanner();
                panner.pan.setValueAtTime(pan, now);
                osc.connect(gain);
                gain.connect(panner);
                panner.connect(masterGain || ctx.destination);
              } else {
                osc.connect(gain);
                gain.connect(masterGain || ctx.destination);
              }
              osc.start(now);
              osc.stop(now + dur + 0.02);
              return true;
            } catch (_) { return false; }
          },
          pauseForBackground: function () {
            try {
              stopAll();
              var c = (typeof ctx !== "undefined" && ctx) ? ctx : null;
              if (c && c.state === "running" && typeof c.suspend === "function") {
                c.suspend().catch(function () {});
              }
              return true;
            } catch (_) { return false; }
          },
          resumeFromBackground: function () {
            try {
              var c = (typeof ctx !== "undefined" && ctx) ? ctx : null;
              if (c && c.state === "suspended" && typeof c.resume === "function") {
                c.resume().catch(function () {});
              }
              return true;
            } catch (_) { return false; }
          },
          unlockNow: function () {
            var c = ensureContext();
            if (c && typeof c.resume === "function" && c.state !== "running") {
              try {
                var p = c.resume();
                if (p && typeof p.catch === "function") p.catch(function () {});
              } catch (_) {}
            }
            return !!c;
          },
          playHapticBass: function (kind) {
            if (muted) return false;
            if (window.THRealAudio && typeof window.THRealAudio.playHapticBass === "function") {
              if (window.THRealAudio.playHapticBass(kind)) return true;
            }
            var c = ensureContext();
            if (!c) return false;
            try {
              var now = c.currentTime;
              var osc = c.createOscillator();
              var g = c.createGain();
              var dur = kind === "crit" ? 0.11 : (kind === "rare" ? 0.13 : 0.065);
              osc.type = "sine";
              osc.frequency.setValueAtTime(kind === "crit" ? 78 : 64, now);
              osc.frequency.exponentialRampToValueAtTime(42, now + dur);
              g.gain.setValueAtTime(0.0001, now);
              g.gain.linearRampToValueAtTime(Math.min(0.42, (sfxVol || 0.7) * 0.52), now + 0.01);
              g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
              osc.connect(g);
              g.connect(masterGain || c.destination);
              osc.start(now);
              osc.stop(now + dur + 0.015);
              return true;
            } catch (_) { return false; }
          },
          setLowResourceMode: function (enabled) {
            lowResourceMode = Boolean(enabled);
            try { localStorage.setItem(LOW_RESOURCE_STORAGE_KEY, lowResourceMode ? "1" : "0"); } catch (_) {}
            evictOldMp3BuffersIfNeeded();
            try {
              if (window.THRealAudio && typeof window.THRealAudio.setLowResourceMode === "function") {
                window.THRealAudio.setLowResourceMode(lowResourceMode);
              }
            } catch (_) {}
            return lowResourceMode;
          },
          isLowResourceMode: function () {
            return Boolean(lowResourceMode);
          },
          clearDecodedBuffers: function () {
            mp3BufferCache = {};
            mp3BufferLru = [];
            try {
              if (window.THRealAudio && typeof window.THRealAudio.clearDecodedBufferCache === "function") {
                window.THRealAudio.clearDecodedBufferCache();
              }
            } catch (_) {}
          },
          getBufferPoolInfo: function () {
            return {
              cachedTracks: Object.keys(mp3BufferCache).length,
              maxCachedTracks: getMaxCachedTracks(),
              lazyDecode: true,
              lowResourceMode: Boolean(lowResourceMode),
              cacheStorageSupported: Boolean(typeof caches !== "undefined" && caches && typeof caches.open === "function"),
              contextState: ctx ? ctx.state : "uninitialized"
            };
          },
          isSfxOnly: function () { return sfxOnly; }
        };
      })();

      document.addEventListener("pointerdown", function () { window.AudioEngine.ensureContext(); }, { once: true });
      document.addEventListener("keydown", function () { window.AudioEngine.ensureContext(); }, { once: true });

})();

/* v15.0.6 Spatial Audio Cue Helper (Original Web Audio StereoPannerNode wrapper)
 * Lets battle, fishing, and exploration cues pan left/right (-1..1) and scale volume by distance (0..100).
 */
(function () {
  "use strict";
  function clampNum(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function distanceToGain(distance) {
    var d = clampNum(distance, 0, 100);
    return 1.0 - (d / 100) * 0.55;
  }
  function playSpatialTone(opts) {
    opts = opts || {};
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (window.AudioEngine && typeof window.AudioEngine.ensureContext === "function") {
        window.AudioEngine.ensureContext();
      }
      var ctx = window.__thSpatialCtx || new AudioCtx();
      window.__thSpatialCtx = ctx;
      if (typeof window !== "undefined" && window.ThaiHistoryPlatform) window.ThaiHistoryPlatform.registerAudioContext(ctx);
    if ((ctx.state === "suspended" || ctx.state === "interrupted") && typeof ctx.resume === "function") {
        ctx.resume().catch(function () {});
      }
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var pan = clampNum(opts.pan || 0, -1, 1);
      var distGain = distanceToGain(opts.distance == null ? 20 : opts.distance);
      var vol = clampNum(opts.volume == null ? 0.12 : opts.volume, 0.01, 0.4) * distGain;
      var dur = clampNum(opts.duration == null ? 0.14 : opts.duration, 0.04, 0.6);

      osc.type = opts.type || "sine";
      osc.frequency.setValueAtTime(clampNum(opts.freq || 520, 120, 2200), now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        osc.connect(gain);
        gain.connect(ctx.destination);
      }
      osc.start(now);
      osc.stop(now + dur + 0.02);
      return true;
    } catch (_) {
      return false;
    }
  }
  function play3DSpatial(opts) {
    opts = opts || {};
    var lx = Number(opts.listenerX || 0);
    var ly = Number(opts.listenerY || 0);
    var tx = Number(opts.x || 0);
    var ty = Number(opts.y || 0);
    var dx = tx - lx;
    var dy = ty - ly;
    var maxDist = Math.max(8, Number(opts.maxDistance || 40));
    var dist = Math.sqrt(dx * dx + dy * dy);
    var normDist = clampNum((dist / maxDist) * 100, 0, 100);
    var pan = clampNum(dx / Math.max(4, maxDist * 0.45), -1, 1);

    if (opts.sfxId && window.THRealAudio && typeof window.THRealAudio.play3DSfx === "function") {
      return window.THRealAudio.play3DSfx(opts.sfxId, { x: tx, y: ty, listenerX: lx, listenerY: ly, maxDistance: maxDist }, opts);
    }
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      var ctx = window.__thSpatialCtx || new AudioCtx();
      window.__thSpatialCtx = ctx;
      if ((ctx.state === "suspended" || ctx.state === "interrupted") && typeof ctx.resume === "function") {
        ctx.resume().catch(function () {});
      }
      if (typeof ctx.createPanner === "function") {
        var now = ctx.currentTime;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        var p3d = ctx.createPanner();
        p3d.panningModel = "HRTF";
        p3d.distanceModel = "inverse";
        p3d.refDistance = 2;
        p3d.maxDistance = maxDist;
        var px = clampNum(dx, -40, 40);
        var pz = clampNum(-dy, -40, 40);
        if (p3d.positionX && typeof p3d.positionX.setValueAtTime === "function") {
          p3d.positionX.setValueAtTime(px, now);
          p3d.positionY.setValueAtTime(0, now);
          p3d.positionZ.setValueAtTime(pz, now);
        } else if (typeof p3d.setPosition === "function") {
          p3d.setPosition(px, 0, pz);
        }
        var vol = clampNum(opts.volume == null ? 0.14 : opts.volume, 0.01, 0.4) * distanceToGain(normDist);
        var dur = clampNum(opts.duration == null ? 0.14 : opts.duration, 0.04, 0.6);
        osc.type = opts.type || "sine";
        osc.frequency.setValueAtTime(clampNum(opts.freq || 560, 120, 2200), now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(p3d);
        p3d.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
        return true;
      }
    } catch (_) {}
    return playSpatialTone({
      pan: pan,
      distance: normDist,
      freq: opts.freq || 560,
      duration: opts.duration || 0.14,
      volume: opts.volume == null ? 0.14 : opts.volume,
      type: opts.type || "sine"
    });
  }

  window.TH_SPATIAL = {
    distanceToGain: distanceToGain,
    playSpatialTone: playSpatialTone,
    play3DSpatial: play3DSpatial
  };
})();
