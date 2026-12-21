/* THAI HISTORY – LIFE THROUGH TIME (v14.7 Service Worker)
 * Scoped strictly to caches prefixed with "thai-history-life-through-time-"
 * so other sites hosted on the same GitHub Pages origin (poltep-edu.github.io)
 * are never touched, even if they also start with "thai-history-".
 * Never caches Firebase RTDB / Auth / external API calls.
 * Background cache writes are wrapped synchronously in event.waitUntil().
 * Uses explicit SKIP_WAITING message opt-in instead of abrupt skipWaiting()/clients.claim()
 * so open tabs do not end up running mixed versions.
 */
"use strict";

var CACHE_PREFIX = "thai-history-life-through-time-";
var CACHE_VERSION = CACHE_PREFIX + "v14.7";

var MANDATORY_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./game_audio.js?v=14.7",
  "./game_data.js?v=14.7",
  "./game_content_lore.js?v=14.7",
  "./game_content_world.js?v=14.7",
  "./game_engine.js?v=14.7",
  "./game_online.js?v=14.7",
  "./game_social5.js?v=14.7",
  "./game_thai_lang.js?v=14.7",
  "./game_story_npc.js?v=14.7",
  "./game_ui_shell.js?v=14.7",
  "./game_soundscapes.js?v=14.7",
  "./game_detective_sources.js?v=14.7"
];

var OPTIONAL_ASSETS = [
  "./missions_50min.json"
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

  var isDocOrJson = req.mode === "navigate" || /\.html(\?|$)/i.test(req.url) || /\.json(\?|$)/i.test(req.url);
  if (isDocOrJson) {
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
            return hit || c.match("./index.html");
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