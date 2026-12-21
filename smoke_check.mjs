#!/usr/bin/env node
/* THAI HISTORY – LIFE THROUGH TIME (v14.10 Automated Smoke & Integrity Check)
 * Run anytime before uploading to GitHub Pages:
 *   node smoke_check.mjs
 * Note: This is a Node VM unit-test and static-check harness
 * (NOT a real browser integration test or real-device screen-reader test).
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const EXPECTED_DEV_VERSION = "14.10";
const EXPECTED_PUBLIC_VERSION = "1.0";
const EXPECTED_CACHE_PREFIX = "thai-history-life-through-time-";
const ORIGIN_BASE = "https://poltep-edu.github.io/thai-history-game/";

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

// 1. Check all 13 JS files exist & pass node --check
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

// 2. Check missions_50min.json, manifest.webmanifest, and firebase_rules_v14_10.json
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

const manifestPath = path.join(ROOT, "manifest.webmanifest");
if (fs.existsSync(manifestPath)) {
  try {
    const mf = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    check("manifest.webmanifest valid JSON & no forced portrait lock", !mf.orientation, `orientation=${mf.orientation}`);
  } catch (e) {
    check("manifest.webmanifest valid JSON", false, e.message);
  }
} else {
  check("File exists: manifest.webmanifest", false);
}

const rulesPath = path.join(ROOT, "firebase_rules_v14_10.json");
if (fs.existsSync(rulesPath)) {
  try {
    const rulesObj = JSON.parse(fs.readFileSync(rulesPath, "utf8"));
    const r = rulesObj.rules || {};
    const requiredNodes = [
      "community_stats", "choice_stats", "live_poll", "live_quiz", "live_quiz_keys",
      "live_quiz_scores", "leaderboard", "speedruns", "guilds", "duels", "public_rooms",
      "free_table", "historical_wall", "glossary_submissions", "cloud_saves", "relic_trades",
      "bug_reports", "moderation_reports", "presence", "platform_meta", "admin_broadcast"
    ];
    const missingNodes = requiredNodes.filter((n) => !r[n]);
    check("firebase_rules_v14_10.json defines all 21 required nodes", missingNodes.length === 0, missingNodes.join(", "));
    check("firebase_rules_v14_10.json restricts live_poll/$other to admin only", !String(r.live_poll?.$other?.[".write"] || "").includes("newData.isNumber()"));
    check("firebase_rules_v14_10.json allows private duel read for >=16-char invite key", String(r.duels?.$code?.[".read"] || "").includes("$code.length >= 16"));
    check("firebase_rules_v14_10.json restricts duels/$code/coop to host & blocks spectator votes", String(r.duels?.$code?.coop?.[".write"] || "").includes("hostUid") && String(r.duels?.$code?.coop?.votes?.$uid?.[".write"] || "").includes("spectator") && String(r.duels?.$code?.coop?.votes?.$uid?.[".write"] || "").includes("spectators"));
    check("firebase_rules_v14_10.json prevents spectator self-elevation & requires existing group_room", String(r.duels?.$code?.members?.$uid?.[".write"] || "").includes("type').val() === 'group_room'") && String(r.duels?.$code?.members?.$uid?.[".write"] || "").includes("data.child('spectator').val() !== true || newData.child('spectator').val() === true"));
    check("firebase_rules_v14_10.json matches numeric guilds with +50 cap", String(r.guilds?.$gid?.[".write"] || "").includes("newData.isNumber()") && String(r.guilds?.$gid?.[".write"] || "").includes("data.val() + 50"));
    check("firebase_rules_v14_10.json isolates live_poll votes per pollId round", Boolean(r.live_poll?.rounds?.$pollId?.votes?.$uid?.[".write"]));
  } catch (e) {
    check("firebase_rules_v14_10.json valid JSON", false, e.message);
  }
} else {
  check("File exists: firebase_rules_v14_10.json", false);
}

// 3. Check index.html version lock, duplicate IDs, script refs, single live-region, and clean welcome gate
const htmlPath = path.join(ROOT, "index.html");
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, "utf8");
  check(`publicVersion locked to ${EXPECTED_PUBLIC_VERSION}`, html.includes(`publicVersion: "${EXPECTED_PUBLIC_VERSION}"`));
  check(`devVersion set to ${EXPECTED_DEV_VERSION}`, html.includes(`devVersion: "${EXPECTED_DEV_VERSION}"`));
  check(`index.html header comment updated to ${EXPECTED_DEV_VERSION}`, html.includes(`Development Version ${EXPECTED_DEV_VERSION}`));
  check("#soundscape-status does not duplicate role=status", !html.includes('id="soundscape-status" role="status"'));
  check("JSON-LD removes unverified audioDescription claim", !html.includes('"audioDescription"'));

  const allIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const seenIds = new Set();
  const dupIds = [];
  for (const id of allIds) {
    if (seenIds.has(id)) dupIds.push(id);
    seenIds.add(id);
  }
  check(`index.html has zero duplicate IDs (${allIds.length} total)`, dupIds.length === 0, dupIds.join(", "));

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

// 4. v14.10 Simulated Service Worker Event Tests with real URL normalization (relative <-> absolute)
class FakeResponse {
  constructor(body, init = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.headers = init.headers || {};
  }
  clone() {
    return new FakeResponse(this.body, { status: this.status, headers: { ...this.headers } });
  }
  async json() {
    return JSON.parse(this.body);
  }
}

function normalizeUrlKey(reqOrStr) {
  const raw = typeof reqOrStr === "string" ? reqOrStr : reqOrStr.url;
  return new URL(raw, ORIGIN_BASE).href;
}

function createSwHarness({ failAddAll = false, failPut = false, initialCaches = {}, fetchImpl = null } = {}) {
  const listeners = {};
  const store = new Map();
  let skipWaitingCalled = false;
  for (const [k, entries] of Object.entries(initialCaches)) {
    const m = new Map();
    for (const [ek, ev] of Object.entries(entries)) {
      m.set(normalizeUrlKey(ek), ev);
    }
    store.set(k, m);
  }
  const makeCache = (name) => {
    if (!store.has(name)) store.set(name, new Map());
    const bucket = store.get(name);
    return {
      addAll: async (assets) => {
        if (failAddAll) throw new Error("Simulated addAll failure");
        for (const a of assets) {
          const fullUrl = normalizeUrlKey(a);
          const fetched = await swSandbox.fetch(fullUrl);
          if (!fetched || fetched.status !== 200) throw new Error("Fetch failed for " + fullUrl);
          bucket.set(fullUrl, { url: fullUrl, status: 200, source: "installed-cache", clone() { return this; } });
        }
      },
      add: async (asset) => {
        const fullUrl = normalizeUrlKey(asset);
        const fetched = await swSandbox.fetch(fullUrl);
        if (!fetched || fetched.status !== 200) throw new Error("Fetch failed for " + fullUrl);
        bucket.set(fullUrl, { url: fullUrl, status: 200, source: "installed-cache", clone() { return this; } });
      },
      match: async (req) => {
        const key = normalizeUrlKey(req);
        return bucket.get(key) || null;
      },
      put: async (req, resp) => {
        if (failPut) throw new Error("Simulated cache.put failure");
        const key = normalizeUrlKey(req);
        bucket.set(key, resp);
      }
    };
  };
  const swCode = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const swSandbox = {
    URL,
    Promise,
    Response: FakeResponse,
    console: { warn: () => {}, log: () => {}, error: () => {} },
    fetch: fetchImpl || (async (req) => ({
      url: normalizeUrlKey(req),
      status: 200,
      source: "network",
      clone() { return { ...this }; }
    })),
    self: {
      location: { origin: "https://poltep-edu.github.io", href: ORIGIN_BASE + "sw.js" },
      addEventListener: (type, fn) => { listeners[type] = fn; },
      skipWaiting: () => { skipWaitingCalled = true; return Promise.resolve(); },
      clients: { claim: () => Promise.resolve() }
    },
    caches: {
      open: async (name) => makeCache(name),
      keys: async () => [...store.keys()],
      delete: async (name) => store.delete(name)
    }
  };
  vm.runInNewContext(swCode, swSandbox);
  return { listeners, store, swSandbox, swCode, wasSkipWaitingCalled: () => skipWaitingCalled };
}

// 4a. Predicate & prefix safety
const h0 = createSwHarness();
check(`sw.js uses tightened prefix ${EXPECTED_CACHE_PREFIX}`, h0.swSandbox.CACHE_PREFIX === EXPECTED_CACHE_PREFIX);
check("sw.js isOwnOldCache deletes old v14.9", h0.swSandbox.isOwnOldCache(`${EXPECTED_CACHE_PREFIX}v14.9`) === true);
check("sw.js isOwnOldCache keeps current v14.10", h0.swSandbox.isOwnOldCache(`${EXPECTED_CACHE_PREFIX}v14.10`) === false);
check("sw.js isOwnOldCache NEVER deletes 'thai-history-other-app-v1'", h0.swSandbox.isOwnOldCache("thai-history-other-app-v1") === false);
check("sw.js scopes fetch lookups via caches.open(CACHE_VERSION)", !h0.swCode.includes("caches.match("));
check("sw.js does NOT abruptly call clients.claim()", !h0.swCode.includes("self.clients.claim("));

// 4b. SKIP_WAITING message handler
{
  const h = createSwHarness();
  h.listeners.message({ data: { type: "OTHER" } });
  check("sw.js message ignores non-SKIP_WAITING events", h.wasSkipWaitingCalled() === false);
  h.listeners.message({ data: { type: "SKIP_WAITING" } });
  check("sw.js message calls skipWaiting() on SKIP_WAITING", h.wasSkipWaitingCalled() === true);
}

// 4c. End-to-end Install -> Offline Fetch for EVERY mandatory asset (relative install -> absolute fetch!)
{
  let offlineMode = false;
  const h = createSwHarness({
    fetchImpl: async (req) => {
      if (offlineMode) throw new Error("Simulated Airplane Mode");
      return { url: normalizeUrlKey(req), status: 200, source: "network", clone() { return this; } };
    }
  });
  let installP = null;
  h.listeners.install({ waitUntil: (pr) => { installP = pr; } });
  await installP;

  offlineMode = true;
  const mandatoryAbsoluteUrls = [
    ORIGIN_BASE,
    ORIGIN_BASE + "index.html",
    ORIGIN_BASE + "manifest.webmanifest",
    ...JS_FILES.filter((f) => f !== "sw.js").map((f) => `${ORIGIN_BASE}${f}?v=${EXPECTED_DEV_VERSION}`)
  ];
  let allOfflineHits = true;
  const missed = [];
  for (const fullUrl of mandatoryAbsoluteUrls) {
    let respP = null;
    let waitP = null;
    h.listeners.fetch({
      request: { method: "GET", url: fullUrl, mode: fullUrl.endsWith(".html") ? "navigate" : "no-cors" },
      respondWith: (pr) => { respP = pr; },
      waitUntil: (pr) => { waitP = pr; }
    });
    const resp = await respP;
    await waitP;
    if (!resp || resp.status !== 200 || resp.source !== "installed-cache") {
      allOfflineHits = false;
      missed.push(fullUrl);
    }
  }
  check(`sw.js E2E install->offline serves all ${mandatoryAbsoluteUrls.length} mandatory assets by absolute URL`, allOfflineHits, missed.join(", "));
}

// 4d. Install failure & Activate isolation
{
  const h = createSwHarness({ failAddAll: true });
  let p = null;
  h.listeners.install({ waitUntil: (pr) => { p = pr; } });
  let rejected = false;
  try { await p; } catch (_) { rejected = true; }
  check("sw.js install rejects cleanly when mandatory cache.addAll fails", rejected === true);
}
{
  const h = createSwHarness({
    initialCaches: {
      [`${EXPECTED_CACHE_PREFIX}v14.9`]: {},
      [`${EXPECTED_CACHE_PREFIX}v14.10`]: {},
      "thai-history-other-project-v1": {},
      "unrelated-site-v2": {}
    }
  });
  let p = null;
  h.listeners.activate({ waitUntil: (pr) => { p = pr; } });
  await p;
  check(
    "sw.js activate removes only own old cache and preserves others",
    !h.store.has(`${EXPECTED_CACHE_PREFIX}v14.9`) &&
    h.store.has(`${EXPECTED_CACHE_PREFIX}v14.10`) &&
    h.store.has("thai-history-other-project-v1") &&
    h.store.has("unrelated-site-v2")
  );
}

// 4e. JSON offline miss returns 503 JSON (NOT index.html) & cache.put failure resolves waitUntil cleanly
{
  const docUrl = ORIGIN_BASE + "missions_50min.json";
  const hOfflineMiss = createSwHarness({
    initialCaches: { [`${EXPECTED_CACHE_PREFIX}v14.10`]: { "./index.html": { url: ORIGIN_BASE + "index.html", status: 200, source: "html-fallback" } } },
    fetchImpl: async () => { throw new Error("Offline"); }
  });
  let missRespP = null;
  let missWaitP = null;
  hOfflineMiss.listeners.fetch({
    request: { method: "GET", url: docUrl, mode: "cors" },
    respondWith: (pr) => { missRespP = pr; },
    waitUntil: (pr) => { missWaitP = pr; }
  });
  const missResp = await missRespP;
  await missWaitP;
  const parsedErr = await missResp.json();
  check(
    "sw.js fetch json offline miss returns 503 JSON error (NOT index.html)",
    missResp.status === 503 &&
    missResp.headers["Content-Type"].includes("application/json") &&
    parsedErr.error === "offline_no_cache"
  );

  const assetUrl = ORIGIN_BASE + `game_audio.js?v=${EXPECTED_DEV_VERSION}`;
  const hPutFail = createSwHarness({ failPut: true });
  let respP = null;
  let waitP = null;
  hPutFail.listeners.fetch({
    request: { method: "GET", url: assetUrl, mode: "no-cors" },
    respondWith: (pr) => { respP = pr; },
    waitUntil: (pr) => { waitP = pr; }
  });
  const resp = await respP;
  let waitSettledCleanly = true;
  try { await waitP; } catch (_) { waitSettledCleanly = false; }
  check("sw.js fetch resolves waitUntil cleanly even when cache.put() fails", resp.status === 200 && waitSettledCleanly);
}

// 5. Detective & Mission Validator Unit Tests
const detCode = fs.readFileSync(path.join(ROOT, "game_detective_sources.js"), "utf8");
function createDetHarness({ failSetItem = null } = {}) {
  const fakeStore = {};
  const setCalls = [];
  const detSandbox = {
    window: {},
    document: { readyState: "complete", getElementById: () => null, addEventListener: () => {} },
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(fakeStore, k) ? fakeStore[k] : null),
      setItem: (k, v) => {
        setCalls.push(k);
        if (typeof failSetItem === "function" && failSetItem(k, v, setCalls.length)) {
          throw new Error(`QuotaExceededError on ${k}`);
        }
        fakeStore[k] = String(v);
      }
    },
    console
  };
  vm.runInNewContext(detCode, detSandbox);
  return { api: detSandbox.window.ThaiHistoryDetective, store: fakeStore, setCalls };
}

const { api } = createDetHarness();
const r1 = api.awardCaseOnce("case_sukhothai_prosperity");
const r2 = api.awardCaseOnce("case_sukhothai_prosperity");
const rBad = api.awardCaseOnce("non_existent_fake_case");
check("Detective awards +20 once & blocks duplicate", r1.awarded === true && r2.awarded === false && r2.score === 20);
check("Detective rejects unknown/fake caseId", rBad.awarded === false && rBad.invalidCase === true);
{
  const h = createDetHarness({ failSetItem: (k) => k === "th_detective_score_v145" });
  const rr = h.api.awardCaseOnce("case_sukhothai_prosperity");
  check("Detective rolls back SOLVED_KEY when SCORE_KEY write fails", rr.awarded === false && rr.persisted === false && rr.rolledBack === true && h.api.getSolvedIds().length === 0);
}
{
  const h = createDetHarness({ failSetItem: (k, _v, c) => k === "th_detective_score_v145" || (k === "th_detective_solved_v146" && c >= 3) });
  const rr = h.api.awardCaseOnce("case_sukhothai_prosperity");
  check("Detective reports rolledBack=false when rollback fails too", rr.awarded === false && rr.persisted === false && rr.rolledBack === false);
}
const vRes = api.validateMissionsData({
  missions: [
    { era: "สุโขทัย", title: "ภารกิจ 50 นาทีสมบูรณ์", phases: [{ stage: "นำเข้า", minutes: 10, prompt: "คำถาม" }, { stage: "กิจกรรม", minutes: 40, prompt: "ลงมือทำ" }] },
    { era: "อยุธยา", title: "ภารกิจเวลาไม่ครบ 50", phases: [{ stage: "นำเข้า", minutes: 10, prompt: "คำถาม" }] },
    { era: "ธนบุรี", title: "ภารกิจช่วงว่าง", phases: [{ stage: "ผิดพลาด", minutes: -1, prompt: "" }] }
  ]
});
check("Detective rejects 0-phase missions & warns on minutes != 50", vRes.validMissions.length === 2 && vRes.warnings.some((w) => w.includes("50 นาที")));

// 6. game_online.js Unit & Security Checks (v14.10)
const onlineCode = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
check("game_online.js removes Math.max(1, count) presence inflation", !onlineCode.includes("Math.max(1, count)"));
check("game_online.js removes live_poll/opt_ PUT overwrite race", !onlineCode.includes('fbPut("live_poll/opt_"'));
check("game_online.js uses crypto.getRandomValues for group room code", onlineCode.includes("crypto.getRandomValues(bytes)") && onlineCode.includes("WEB_CRYPTO_REQUIRED"));
check("game_online.js verifies room existence in onGames4AllJoinRoom & uses auth.uid", onlineCode.includes("experimentalCallback: true") && onlineCode.includes("ROOM_NOT_FOUND") && !onlineCode.includes("uid: getClientId()"));
check("game_online.js isolates live_poll votes by pollId round", onlineCode.includes("live_poll/rounds/"));
check("game_online.js enforces host-only coop stage progression", onlineCode.includes("isCurrentUserRoomHost()") && onlineCode.includes("เฉพาะหัวหน้าห้องเท่านั้นที่สรุปมติ"));

const onlineStore = {};
const onlineSandbox = {
  window: { THAI_HISTORY_VERSION: { devVersion: EXPECTED_DEV_VERSION }, addEventListener: () => {} },
  document: { readyState: "loading", getElementById: () => null, addEventListener: () => {}, querySelectorAll: () => [] },
  localStorage: {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(onlineStore, k) ? onlineStore[k] : null),
    setItem: (k, v) => { onlineStore[k] = String(v); },
    removeItem: (k) => { delete onlineStore[k]; }
  },
  navigator: {},
  crypto: { getRandomValues: (arr) => crypto.randomFillSync(arr) },
  Uint8Array,
  URL,
  console: { warn: () => {}, log: () => {}, error: () => {} }
};
vm.runInNewContext(onlineCode, onlineSandbox);
const onlineApi = onlineSandbox.window.ThaiHistoryOnline;
const roomCode1 = onlineApi.genGroupRoomCode();
const roomCode2 = onlineApi.genGroupRoomCode();
check("game_online.js genGroupRoomCode generates 12-char GRP+9 random invite code", /^GRP[A-Z2-9]{9}$/.test(roomCode1) && roomCode1 !== roomCode2, roomCode1);
check("game_online.js safeCsvCell neutralizes spreadsheet formula injection", onlineApi.safeCsvCell("=CMD|' /C calc'!A0").startsWith(`"'=`));

// 7. Header cleanliness & soundscape/ui-shell checks
check("game_engine.js header comment updated to v14.10", fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8").includes(`(v${EXPECTED_DEV_VERSION} Modular Core Engine`));
check("game_online.js header comment updated to v14.10", onlineCode.includes(`(v${EXPECTED_DEV_VERSION} Modular Online Platform Engine)`));
check("game_soundscapes.js tracks chime osc/gain in activeNodes", fs.readFileSync(path.join(ROOT, "game_soundscapes.js"), "utf8").includes("activeNodes.push(osc, gain)"));
check("game_ui_shell.js logs SW registration errors via console.warn", fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8").includes("console.warn"));

console.log(failed === 0 ? "\nALL v14.10 STATIC & UNIT CHECKS PASSED!" : `\nFAILED CHECKS: ${failed}`);
process.exit(failed === 0 ? 0 : 1);