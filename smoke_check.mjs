#!/usr/bin/env node
/* THAI HISTORY – LIFE THROUGH TIME (v14.7 Automated Smoke & Integrity Check)
 * Run anytime before uploading to GitHub Pages:
 *   node smoke_check.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const EXPECTED_DEV_VERSION = "14.7";
const EXPECTED_PUBLIC_VERSION = "1.0";
const EXPECTED_CACHE_PREFIX = "thai-history-life-through-time-";

const JS_FILES = [
  "sw.js",
  "game_audio.js",
  "game_data.js",
  "game_content_lore.js",
  "game_content_world.js",
  "game_engine.js",
  "game_online.js",
  "game_social5.js",
  "game_thai_lang.js",
  "game_story_npc.js",
  "game_ui_shell.js",
  "game_soundscapes.js",
  "game_detective_sources.js"
];

let failed = 0;
function check(label, ok, detail = "") {
  if (ok) {
    console.log(`PASS: ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL: ${label}${detail ? " -> " + detail : ""}`);
  }
}

// 1. Check all JS files exist & pass node --check
for (const file of JS_FILES) {
  const full = path.join(ROOT, file);
  const exists = fs.existsSync(full);
  check(`File exists: ${file}`, exists);
  if (exists) {
    try {
      execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
      check(`Syntax OK: ${file}`, true);
    } catch (err) {
      check(`Syntax OK: ${file}`, false, err.stderr?.toString() || err.message);
    }
  }
}

// 2. Check missions_50min.json
const missionsPath = path.join(ROOT, "missions_50min.json");
if (fs.existsSync(missionsPath)) {
  try {
    const data = JSON.parse(fs.readFileSync(missionsPath, "utf8"));
    check("missions_50min.json valid array >= 3", Array.isArray(data.missions) && data.missions.length >= 3);
    check(`missions_50min.json version is ${EXPECTED_DEV_VERSION}`, data.version === EXPECTED_DEV_VERSION, `got ${data.version}`);
  } catch (e) {
    check("missions_50min.json valid JSON", false, e.message);
  }
} else {
  check("File exists: missions_50min.json", false);
}

// 3. Check index.html version lock, script refs, header comments, single live-region, and clean welcome gate
const htmlPath = path.join(ROOT, "index.html");
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, "utf8");
  check(`publicVersion locked to ${EXPECTED_PUBLIC_VERSION}`, html.includes(`publicVersion: "${EXPECTED_PUBLIC_VERSION}"`));
  check(`devVersion set to ${EXPECTED_DEV_VERSION}`, html.includes(`devVersion: "${EXPECTED_DEV_VERSION}"`));
  check(`index.html header comment updated to ${EXPECTED_DEV_VERSION}`, html.includes(`Development Version ${EXPECTED_DEV_VERSION}`));
  check("#soundscape-status does not duplicate role=status", !html.includes('id="soundscape-status" role="status"'));

  const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"?]+)(?:\?v=([^"]+))?"/g)];
  for (const [, src, ver] of scriptSrcs) {
    if (src.startsWith("http")) continue;
    check(`Script file exists: ${src}`, fs.existsSync(path.join(ROOT, src)));
    if (ver) {
      check(`Script cache-bust matches v${EXPECTED_DEV_VERSION}: ${src}`, ver === EXPECTED_DEV_VERSION, `got ${ver}`);
    }
  }

  const mStart = html.indexOf('<section id="screen-start"');
  const mHub = html.indexOf('<div id="post-login-hub" class="hidden" hidden>', mStart);
  check("Welcome gate #post-login-hub starts hidden", mStart !== -1 && mHub !== -1);
  if (mStart !== -1 && mHub !== -1) {
    const before = html.slice(mStart, mHub);
    const buttons = [...before.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(m => m[1].replace(/<[^>]+>/g, "").trim());
    const inputs = [...before.matchAll(/<input[^>]*id="([^"]+)"/g)].map(m => m[1]);
    const details = [...before.matchAll(/<details[^>]*>/g)];
    check("Welcome gate has exactly 1 button ('บันทึก')", buttons.length === 1 && buttons[0] === "บันทึก", JSON.stringify(buttons));
    check("Welcome gate has exactly 1 input ('start-player-alias')", inputs.length === 1 && inputs[0] === "start-player-alias", JSON.stringify(inputs));
    check("Welcome gate has 0 accordions", details.length === 0, `found ${details.length}`);
  }
  check("#header-menu-drawer starts hidden", html.includes('id="header-menu-drawer" class="category-accordion header-drawer hidden" hidden'));
} else {
  check("File exists: index.html", false);
}

// 4. v14.7 Simulated Service Worker Event Tests (install, activate, fetch, cache.addAll failure)
function createSwHarness({ failAddAll = false, initialCaches = {}, fetchImpl = null } = {}) {
  const listeners = {};
  const store = new Map();
  for (const [k, entries] of Object.entries(initialCaches)) {
    store.set(k, new Map(Object.entries(entries)));
  }
  const makeCache = (name) => {
    if (!store.has(name)) store.set(name, new Map());
    const bucket = store.get(name);
    return {
      addAll: async (assets) => {
        if (failAddAll) throw new Error("Simulated addAll failure");
        for (const a of assets) bucket.set(a, { url: a, status: 200, clone() { return this; } });
      },
      add: async (asset) => {
        bucket.set(asset, { url: asset, status: 200, clone() { return this; } });
      },
      match: async (req) => {
        const key = typeof req === "string" ? req : req.url;
        return bucket.get(key) || null;
      },
      put: async (req, resp) => {
        const key = typeof req === "string" ? req : req.url;
        bucket.set(key, resp);
      }
    };
  };
  const swCode = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const swSandbox = {
    URL,
    Promise,
    console: { warn: () => {}, log: () => {}, error: () => {} },
    fetch: fetchImpl || (async (req) => ({
      url: typeof req === "string" ? req : req.url,
      status: 200,
      source: "network",
      clone() { return { ...this }; }
    })),
    self: {
      location: { origin: "https://poltep-edu.github.io" },
      addEventListener: (type, fn) => { listeners[type] = fn; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() }
    },
    caches: {
      open: async (name) => makeCache(name),
      keys: async () => [...store.keys()],
      delete: async (name) => store.delete(name)
    }
  };
  vm.runInNewContext(swCode, swSandbox);
  return { listeners, store, swSandbox, swCode };
}

// 4a. Predicate & prefix safety
const h0 = createSwHarness();
check(`sw.js uses tightened prefix ${EXPECTED_CACHE_PREFIX}`, h0.swSandbox.CACHE_PREFIX === EXPECTED_CACHE_PREFIX);
check("sw.js isOwnOldCache deletes old thai-history-life-through-time-v14.6", h0.swSandbox.isOwnOldCache(`${EXPECTED_CACHE_PREFIX}v14.6`) === true);
check("sw.js isOwnOldCache keeps current v14.7", h0.swSandbox.isOwnOldCache(`${EXPECTED_CACHE_PREFIX}v14.7`) === false);
check("sw.js isOwnOldCache NEVER deletes 'thai-history-other-app-v1'", h0.swSandbox.isOwnOldCache("thai-history-other-app-v1") === false);
check("sw.js isOwnOldCache NEVER deletes 'project-a-v1'", h0.swSandbox.isOwnOldCache("project-a-v1") === false);
check("sw.js scopes fetch lookups via caches.open(CACHE_VERSION)", !h0.swCode.includes("caches.match("));
check("sw.js does NOT abruptly call clients.claim()", !h0.swCode.includes("self.clients.claim("));

// 4b. Simulated install success
{
  const h = createSwHarness();
  let p = null;
  h.listeners.install({ waitUntil: (pr) => { p = pr; } });
  await p;
  check("sw.js install caches mandatory assets into v14.7 bucket", h.store.has(`${EXPECTED_CACHE_PREFIX}v14.7`) && h.store.get(`${EXPECTED_CACHE_PREFIX}v14.7`).size >= 15);
}

// 4c. Simulated install failure when mandatory cache.addAll rejects
{
  const h = createSwHarness({ failAddAll: true });
  let p = null;
  h.listeners.install({ waitUntil: (pr) => { p = pr; } });
  let rejected = false;
  try { await p; } catch (_) { rejected = true; }
  check("sw.js install rejects cleanly when mandatory cache.addAll fails", rejected === true);
}

// 4d. Simulated activate deletes only own old cache
{
  const h = createSwHarness({
    initialCaches: {
      [`${EXPECTED_CACHE_PREFIX}v14.6`]: {},
      [`${EXPECTED_CACHE_PREFIX}v14.7`]: {},
      "thai-history-other-project-v1": {},
      "unrelated-site-v2": {}
    }
  });
  let p = null;
  h.listeners.activate({ waitUntil: (pr) => { p = pr; } });
  await p;
  check(
    "sw.js activate removes only own old cache and preserves others",
    !h.store.has(`${EXPECTED_CACHE_PREFIX}v14.6`) &&
    h.store.has(`${EXPECTED_CACHE_PREFIX}v14.7`) &&
    h.store.has("thai-history-other-project-v1") &&
    h.store.has("unrelated-site-v2")
  );
}

// 4e. Simulated fetch (network-first doc/json writes cache inside waitUntil + offline fallback)
{
  const docUrl = "https://poltep-edu.github.io/thai-history-game/missions_50min.json";
  const h = createSwHarness();
  let responded = null;
  let waited = null;
  h.listeners.fetch({
    request: { method: "GET", url: docUrl, mode: "cors" },
    respondWith: (pr) => { responded = pr; },
    waitUntil: (pr) => { waited = pr; }
  });
  const resp = await responded;
  await waited;
  check("sw.js fetch doc/json calls waitUntil and caches 200 response", Boolean(waited) && resp.status === 200 && h.store.get(`${EXPECTED_CACHE_PREFIX}v14.7`).has(docUrl));

  // Offline fallback from same bucket
  const hOffline = createSwHarness({
    initialCaches: { [`${EXPECTED_CACHE_PREFIX}v14.7`]: { [docUrl]: { url: docUrl, status: 200, source: "cache" } } },
    fetchImpl: async () => { throw new Error("Offline"); }
  });
  let offlineRespP = null;
  let offlineWaitP = null;
  hOffline.listeners.fetch({
    request: { method: "GET", url: docUrl, mode: "cors" },
    respondWith: (pr) => { offlineRespP = pr; },
    waitUntil: (pr) => { offlineWaitP = pr; }
  });
  const offlineResp = await offlineRespP;
  await offlineWaitP;
  check("sw.js fetch doc/json falls back to own cache when offline", offlineResp && offlineResp.source === "cache");
}

// 4f. Simulated fetch (cache-first static asset hit & miss with waitUntil)
{
  const assetUrl = "https://poltep-edu.github.io/thai-history-game/game_audio.js?v=14.7";
  let networkCalled = false;
  const hHit = createSwHarness({
    initialCaches: { [`${EXPECTED_CACHE_PREFIX}v14.7`]: { [assetUrl]: { url: assetUrl, status: 200, source: "cache" } } },
    fetchImpl: async () => { networkCalled = true; return { url: assetUrl, status: 200, clone() { return this; } }; }
  });
  let hitP = null;
  let hitW = null;
  hHit.listeners.fetch({
    request: { method: "GET", url: assetUrl, mode: "no-cors" },
    respondWith: (pr) => { hitP = pr; },
    waitUntil: (pr) => { hitW = pr; }
  });
  const hitResp = await hitP;
  await hitW;
  check("sw.js fetch static asset serves cache hit without network", hitResp.source === "cache" && !networkCalled);

  const hMiss = createSwHarness();
  let missP = null;
  let missW = null;
  hMiss.listeners.fetch({
    request: { method: "GET", url: assetUrl, mode: "no-cors" },
    respondWith: (pr) => { missP = pr; },
    waitUntil: (pr) => { missW = pr; }
  });
  const missResp = await missP;
  await missW;
  check("sw.js fetch static asset writes cache inside waitUntil on miss", Boolean(missW) && missResp.status === 200 && hMiss.store.get(`${EXPECTED_CACHE_PREFIX}v14.7`).has(assetUrl));
}

// 5. v14.7 Behavioral Unit Tests: game_detective_sources.js persistence, anti-double-score & JSON validation
const detCode = fs.readFileSync(path.join(ROOT, "game_detective_sources.js"), "utf8");
function createDetHarness({ failSetItem = false } = {}) {
  const fakeStore = {};
  const detSandbox = {
    window: {},
    document: { readyState: "complete", getElementById: () => null, addEventListener: () => {} },
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(fakeStore, k) ? fakeStore[k] : null),
      setItem: (k, v) => {
        if (failSetItem) throw new Error("QuotaExceededError");
        fakeStore[k] = String(v);
      }
    },
    console
  };
  vm.runInNewContext(detCode, detSandbox);
  return detSandbox.window.ThaiHistoryDetective;
}

const api = createDetHarness();
const r1 = api.awardCaseOnce("case_sukhothai_prosperity");
const r2 = api.awardCaseOnce("case_sukhothai_prosperity");
const r3 = api.awardCaseOnce("case_ayutthaya_foreigners");
check("Detective awards +20 on first solve with persisted=true", r1.awarded === true && r1.persisted === true && r1.score === 20);
check("Detective blocks duplicate +20 on same case", r2.awarded === false && r2.score === 20);
check("Detective awards +20 on distinct case", r3.awarded === true && r3.score === 40);
check("Detective feedback element has no duplicate role=status", !detCode.includes('feedback.setAttribute("role", "status")'));

const apiFail = createDetHarness({ failSetItem: true });
const rf = apiFail.awardCaseOnce("case_sukhothai_prosperity");
check("Detective does NOT award score if saveSolvedIds fails", rf.awarded === false && rf.persisted === false && rf.score === 0);

const vRes = api.validateMissionsData({
  missions: [
    { era: "สุโขทัย", title: "ภารกิจ 50 นาทีสมบูรณ์", phases: [{ stage: "นำเข้า", minutes: 10, prompt: "คำถาม" }, { stage: "กิจกรรม", minutes: 40, prompt: "ลงมือทำ" }] },
    { era: "อยุธยา", title: "ภารกิจเวลาไม่ครบ 50", phases: [{ stage: "นำเข้า", minutes: 10, prompt: "คำถาม" }] },
    { era: "ธนบุรี", title: "ภารกิจช่วงว่าง", phases: [{ stage: "ผิดพลาด", minutes: -1, prompt: "" }] },
    { era: "รัตนโกสินทร์", phases: [] }
  ]
});
check(
  "Detective rejects 0-phase missions & warns on minutes != 50",
  vRes.validMissions.length === 2 &&
  vRes.warnings.some((w) => w.includes("50 นาที")) &&
  vRes.warnings.some((w) => w.includes("ไม่มีช่วงกิจกรรม"))
);

// 6. Header comment cleanliness & v14.7 checks
check("game_engine.js header comment updated to v14.7", fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8").includes(`(v${EXPECTED_DEV_VERSION} Modular Core Engine`));
check("game_online.js header comment updated to v14.7", fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8").includes(`(v${EXPECTED_DEV_VERSION} Modular Online Platform Engine)`));
check("game_soundscapes.js tracks chime osc/gain in activeNodes", fs.readFileSync(path.join(ROOT, "game_soundscapes.js"), "utf8").includes("activeNodes.push(osc, gain)"));
check("game_ui_shell.js logs SW registration errors via console.warn", fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8").includes("console.warn"));

console.log(failed === 0 ? "\nALL v14.7 SMOKE & SIMULATED UNIT CHECKS PASSED!" : `\nFAILED CHECKS: ${failed}`);
process.exit(failed === 0 ? 0 : 1);