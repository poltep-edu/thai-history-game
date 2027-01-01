// Build rev: 34.6.0
/* THAI HISTORY – LIFE THROUGH TIME (v34.6.0 Service Worker)
 * Scoped strictly to caches prefixed with "thai-history-life-through-time-"
 * so other sites hosted on the same GitHub Pages origin (poltep-edu.github.io)
 * are never touched, even if they also start with "thai-history-".
 * Never caches Firebase RTDB / Auth / external API calls.
 * Background cache writes are wrapped synchronously in event.waitUntil().
 * Offline fallback separates HTML navigation (index.html) from JSON requests
 * (503 application/json error instead of returning HTML).
 * Update policy: waits for older tabs to close naturally (no automatic
 * skipWaiting()/clients.claim()). A SKIP_WAITING message listener is kept
 * ready for future opt-in update UI; game_ui_shell.js provides an accessible one-tap update banner that posts this message.
 */
"use strict";

var CACHE_PREFIX = "thai-history-life-through-time-";
var CACHE_VERSION = CACHE_PREFIX + "v34.6.0";

var MANDATORY_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./game_errlog.js?v=34.6.0",
  "./game_auto_healer.js?v=34.6.0",
  "./game_platform_compat.js?v=34.6.0",
  "./game_device_permissions.js?v=34.6.0",
  "./game_vps_client.js?v=34.6.0",
  "./game_vps_bridge.js?v=34.6.0",
  "./game_homestead_farm.js?v=34.6.0",
  "./game_thai_fishing.js?v=34.6.0",
  "./game_online_rpg_world.js?v=34.6.0",
  "./game_staff_ranks.js?v=34.6.0",
  "./game_admin_dashboard.js?v=34.6.0",
  "./game_start_auth.js?v=34.6.0",
  "./game_audio.js?v=34.6.0",
  "./game_data.js?v=34.6.0",
  "./game_content_lore.js?v=34.6.0",
  "./game_content_world.js?v=34.6.0",
  "./game_engine.js?v=34.6.0",
  "./game_online.js?v=34.6.0",
  "./game_thai_lang.js?v=34.6.0",
  "./game_daily_year.js?v=34.6.0",
  "./game_voice_chat.js?v=34.6.0",
  "./game_timeline_sort.js?v=34.6.0",
  "./game_detective.js?v=34.6.0",
  "./game_story_npc.js?v=34.6.0",
  "./game_ui_shell.js?v=34.6.0",
  "./game_nav_menu.js?v=34.6.0",
  "./game_soundscapes.js?v=34.6.0",
  "./game_war_combat_sfx.js?v=34.6.0",
  "./game_smart_ai.js?v=34.6.0",
  "./game_war_strategy.js?v=34.6.0",
  "./game_online_account.js?v=34.6.0",
  "./game_a11y_suite.js?v=34.6.0",
  "./game_real_audio.js?v=34.6.0",
  "./game_thailand_world_time.js?v=34.6.0",
  "./game_thai_culture_heritage.js?v=34.6.0",
  "./game_living_world.js?v=34.6.0",
  "./game_living_survival.js?v=34.6.0",
  "./game_historical_depth.js?v=34.6.0",
  "./game_character_and_ops.js?v=34.6.0",
  "./game_dark_horizon_systems.js?v=34.6.0",
  "./game_rpg_core.js?v=34.6.0",
  "./game_geo_explorer.js?v=34.6.0",
  "./game_npc_wisdom.js?v=34.6.0",
  "./game_royal_economy.js?v=34.6.0",
  "./game_exam_bank.js?v=34.6.0",
  "./game_v34_audio_studio.js?v=34.6.0",
  "./game_v34_academy.js?v=34.6.0",
  "./game_audio_mmo_engine.js?v=34.6.0",
  "./game_visual_stage.js?v=34.6.0"
];

var OPTIONAL_ASSETS = [
  "./sounds/v34/cert_unlock.mp3",
  "./sounds/v34/classroom_join.mp3",
  "./sounds/v34/coop_beacon.mp3",
  "./sounds/v34/exam_correct.mp3",
  "./sounds/v34/exam_open.mp3",
  "./sounds/v34/exam_wrong.mp3",
  "./sounds/v34/museum_ayutthaya.mp3",
  "./sounds/v34/museum_rattanakosin.mp3",
  "./sounds/v34/museum_sukhothai.mp3",
  "./sounds/v34/museum_thonburi.mp3",
  "./src/assets/images/era_sukhothai_1798786505575.jpg",
  "./src/assets/images/era_ayutthaya_1798786505906.jpg",
  "./src/assets/images/era_thonburi_1798786505358.jpg",
  "./src/assets/images/era_rattanakosin_1798786506742.jpg"
];

function shouldBypassCache(urlStr) {
  try {
    var u = new URL(urlStr);
    if (u.origin !== self.location.origin) return true;
    if (u.hostname.indexOf("firebaseio.com") !== -1) return true;
    if (u.hostname.indexOf("firebasedatabase.app") !== -1) return true;
    if (u.hostname.indexOf("googleapis.com") !== -1) return true;
    return false;
  } catch (_) {
    return true;
  }
}

function isOwnOldCache(cacheKey) {
  return typeof cacheKey === "string" &&
    cacheKey.indexOf(CACHE_PREFIX) === 0 &&
    cacheKey !== CACHE_VERSION;
}

function makeOfflineJsonResponse() {
  var payload = JSON.stringify({
    error: "offline_no_cache",
    message: "ไม่มีข้อมูล JSON ที่แคชไว้ขณะออฟไลน์"
  });
  return new Response(payload, {
    status: 503,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      // Mandatory assets MUST succeed; if any fails, install rejects so we never falsely claim offline readiness.
      return cache.addAll(MANDATORY_ASSETS).then(function () {
        // Optional assets are cached best-effort with explicit warning on failure.
        return Promise.all(
          OPTIONAL_ASSETS.map(function (asset) {
            return cache.add(asset).catch(function (err) {
              console.warn("[TH-SW] Optional asset failed to cache:", asset, err);
              return null;
            });
          })
        );
      });
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(isOwnOldCache).map(function (k) {
          return caches.delete(k);
        })
      );
    })
  );
});

self.addEventListener("message", function (event) {
  if (event && event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (!req || req.method !== "GET") return;
  if (shouldBypassCache(req.url)) return;

  var resolveCacheWrite;
  var cacheWriteDone = new Promise(function (resolve) {
    resolveCacheWrite = resolve;
  });
  if (typeof event.waitUntil === "function") {
    event.waitUntil(cacheWriteDone);
  }

  var isJson = /\.json(\?|$)/i.test(req.url);
  var isHtmlNav = req.mode === "navigate" || /\.html(\?|$)/i.test(req.url);
  var isCodeAsset = /\.(?:js|css)(\?|$)/i.test(req.url);

  if (isJson || isHtmlNav || isCodeAsset) {
    event.respondWith(
      fetch(req).then(function (resp) {
        if (resp && resp.status === 200) {
          var clone = resp.clone();
          caches.open(CACHE_VERSION).then(function (c) {
            return c.put(req, clone);
          }).catch(function () {}).then(resolveCacheWrite);
        } else {
          resolveCacheWrite();
        }
        return resp;
      }).catch(function () {
        resolveCacheWrite();
        return caches.open(CACHE_VERSION).then(function (c) {
          return c.match(req).then(function (hit) {
            if (hit) return hit;
            if (isJson) return makeOfflineJsonResponse();
            return c.match("./index.html");
          });
        });
      })
    );
    return;
  }

  // Cache-first strictly within this project's own cache bucket
  event.respondWith(
    caches.open(CACHE_VERSION).then(function (c) {
      return c.match(req).then(function (cached) {
        if (cached) {
          resolveCacheWrite();
          return cached;
        }
        return fetch(req).then(function (resp) {
          if (resp && resp.status === 200) {
            var clone = resp.clone();
            c.put(req, clone).catch(function () {}).then(resolveCacheWrite);
          } else {
            resolveCacheWrite();
          }
          return resp;
        }, function (err) {
          resolveCacheWrite();
          throw err;
        });
      }, function (err) {
        resolveCacheWrite();
        throw err;
      });
    }, function (err) {
      resolveCacheWrite();
      throw err;
    })
  );
});
