/* THAI HISTORY – LIFE THROUGH TIME (v14.6 Service Worker)
 * Scoped strictly to caches prefixed with "thai-history-" so other sites
 * hosted on the same GitHub Pages origin (poltep-edu.github.io) are never touched.
 * Never caches Firebase RTDB / Auth / external API calls.
 */
"use strict";

var CACHE_PREFIX = "thai-history-";
var CACHE_VERSION = CACHE_PREFIX + "v14.6";

var MANDATORY_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./game_audio.js?v=14.6",
  "./game_data.js?v=14.6",
  "./game_content_lore.js?v=14.6",
  "./game_content_world.js?v=14.6",
  "./game_engine.js?v=14.6",
  "./game_online.js?v=14.6",
  "./game_social5.js?v=14.6",
  "./game_thai_lang.js?v=14.6",
  "./game_story_npc.js?v=14.6",
  "./game_ui_shell.js?v=14.6",
  "./game_soundscapes.js?v=14.6",
  "./game_detective_sources.js?v=14.6"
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
    }).then(function () {
      return self.skipWaiting();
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
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  if (shouldBypassCache(req.url)) return;

  var isDocOrJson = req.mode === "navigate" || /\.html(\?|$)/i.test(req.url) || /\.json(\?|$)/i.test(req.url);
  if (isDocOrJson) {
    event.respondWith(
      fetch(req).then(function (resp) {
        if (resp && resp.status === 200) {
          var clone = resp.clone();
          caches.open(CACHE_VERSION).then(function (c) { c.put(req, clone); }).catch(function () {});
        }
        return resp;
      }).catch(function () {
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
        if (cached) return cached;
        return fetch(req).then(function (resp) {
          if (resp && resp.status === 200) {
            var clone = resp.clone();
            c.put(req, clone).catch(function () {});
          }
          return resp;
        });
      });
    })
  );
});