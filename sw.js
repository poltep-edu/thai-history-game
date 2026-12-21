/* THAI HISTORY – LIFE THROUGH TIME (v14.5 Service Worker)
 * Caches core static files for fast loading and true offline classroom play.
 * Never caches Firebase RTDB / Auth / external API calls.
 */
"use strict";

var CACHE_VERSION = "thai-history-v14.5";
var CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./game_audio.js?v=14.5",
  "./game_data.js?v=14.5",
  "./game_content_lore.js?v=14.5",
  "./game_content_world.js?v=14.5",
  "./game_engine.js?v=14.5",
  "./game_online.js?v=14.5",
  "./game_social5.js?v=14.5",
  "./game_thai_lang.js?v=14.5",
  "./game_story_npc.js?v=14.5",
  "./game_ui_shell.js?v=14.5",
  "./game_soundscapes.js?v=14.5",
  "./game_detective_sources.js?v=14.5",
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

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return cache.addAll(CORE_ASSETS).catch(function () {
        // Fallback: cache individually so one optional asset never breaks install
        return Promise.all(
          CORE_ASSETS.map(function (asset) {
            return cache.add(asset).catch(function () { return null; });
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
        keys.filter(function (k) { return k !== CACHE_VERSION; })
            .map(function (k) { return caches.delete(k); })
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

  // Network-first for HTML/JSON so updates arrive quickly; cache fallback offline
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
        return caches.match(req).then(function (hit) {
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }

  // Cache-first for versioned static JS/assets
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (resp) {
        if (resp && resp.status === 200) {
          var clone = resp.clone();
          caches.open(CACHE_VERSION).then(function (c) { c.put(req, clone); }).catch(function () {});
        }
        return resp;
      });
    })
  );
});