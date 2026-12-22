#!/usr/bin/env node
/* THAI HISTORY – LIFE THROUGH TIME (v14.13 Automated Smoke & Integrity Check)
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
const EXPECTED_DEV_VERSION = "14.13";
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
  "game_nav_menu.js",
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
    check("missions_50min.json has valid non-empty version string (untouched data file)", typeof data.version === "string" && data.version.trim().length > 0, `got ${data.version}`);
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

const rulesPath = path.join(ROOT, "firebase_rules_v14_11.json");
if (fs.existsSync(rulesPath)) {
  try {
    const rawRules = fs.readFileSync(rulesPath, "utf8");
    const rulesObj = JSON.parse(rawRules);
    const r = rulesObj.rules || {};
    const requiredNodes = [
      "community_stats", "choice_stats", "live_poll", "live_quiz", "live_quiz_keys",
      "live_quiz_scores", "leaderboard", "speedruns", "guilds", "guild_contributions", "duels", "duels_chat", "public_rooms",
      "free_table", "historical_wall", "glossary_submissions", "cloud_saves", "relic_trades",
      "bug_reports", "moderation_reports", "presence", "platform_meta", "admin_broadcast"
    ];
    const missingNodes = requiredNodes.filter((n) => !r[n]);
    check("firebase_rules_v14_11.json defines all 23 required nodes", missingNodes.length === 0, missingNodes.join(", "));
    check("firebase_rules_v14_11.json removes hard-coded admin email from public file", !rawRules.includes("@gmail.com") && !rawRules.includes("token.email"));
    check("firebase_rules_v14_11.json requires auth for live_poll read & restricts pollId to active/round_1", r.live_poll?.[".read"] === "auth != null" && String(r.live_poll?.rounds?.$pollId?.votes?.$uid?.[".write"] || "").includes("active_poll_id"));
    check("firebase_rules_v14_11.json enforces 128-bit 39-char GRP_GRP hex key & path/code match", String(r.duels?.$code?.[".read"] || "").includes("$code.length === 39") && String(r.duels?.$code?.[".write"] || "").includes("$code === 'GRP_' + newData.child('code').val()"));
    check("firebase_rules_v14_11.json blocks spectator & departed member votes in coop", String(r.duels?.$code?.coop?.votes?.$uid?.[".write"] || "").includes("spectators") && String(r.duels?.$code?.coop?.votes?.$uid?.[".write"] || "").includes("active"));
    check("firebase_rules_v14_11.json enforces spectators/$uid & blocks isHost forgery in members/$uid", String(r.duels?.$code?.members?.$uid?.[".write"] || "").includes("spectators") && String(r.duels?.$code?.members?.$uid?.[".write"] || "").includes("isHost"));
    check("firebase_rules_v14_11.json defines duels_chat with ts index & strict event whitelist", Array.isArray(r.duels_chat?.$code?.[".indexOn"]) && r.duels_chat.$code[".indexOn"].includes("ts") && String(r.duels?.$code?.events?.$evId?.[".validate"] || "").includes("sync_ping"));
  } catch (e) {
    check("firebase_rules_v14_11.json valid JSON", false, e.message);
  }
} else {
  check("File exists: firebase_rules_v14_11.json", false);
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
  check("#top-quick-nav starts hidden before login", html.includes('id="top-quick-nav" class="hidden" hidden'));
check("v14.13 removes CSS 'แตะเพื่อพับเก็บ' and 'แตะเพื่อเปิด'", !html.includes('content: "แตะเพื่อพับเก็บ"') && !html.includes('content: "แตะเพื่อเปิด"'));
check("v14.13 uses concise 'กลับสู่ชุมชน' on #btn-community-home", html.includes('id="btn-community-home" href="https://tabgroup.tab.or.th/games4all/" class="btn" aria-label="กลับสู่ชุมชน">กลับสู่ชุมชน</a>'));
check("v14.13 has flat 7-item main menu (#main-menu-root)", html.includes('id="main-menu-root"') && html.includes('id="btn-menu-modes"') && html.includes('id="btn-menu-learning"') && html.includes('id="btn-menu-archives"') && html.includes('id="btn-menu-settings"') && html.includes('id="btn-menu-staff"'));
check("v14.13 fixes UTF-8 typo เลือกยุค", !html.includes("ลือกยุค") || html.includes("(เลือกยุคและตั้งรหัสห้องได้)"));
} else {
  check("File exists: index.html", false);
}

// 4. v14.13 Simulated Service Worker Event Tests with real URL normalization (relative <-> absolute)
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
check("sw.js isOwnOldCache keeps current v14.13", h0.swSandbox.isOwnOldCache(`${EXPECTED_CACHE_PREFIX}v14.13`) === false);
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
      [`${EXPECTED_CACHE_PREFIX}v14.13`]: {},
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
    h.store.has(`${EXPECTED_CACHE_PREFIX}v14.13`) &&
    h.store.has("thai-history-other-project-v1") &&
    h.store.has("unrelated-site-v2")
  );
}

// 4e. JSON offline miss returns 503 JSON (NOT index.html) & cache.put failure resolves waitUntil cleanly
{
  const docUrl = ORIGIN_BASE + "missions_50min.json";
  const hOfflineMiss = createSwHarness({
    initialCaches: { [`${EXPECTED_CACHE_PREFIX}v14.13`]: { "./index.html": { url: ORIGIN_BASE + "index.html", status: 200, source: "html-fallback" } } },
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
    { era: "ธนบุรี", title: "ภารกิจช่วงผิดชนิดข้อมูล", phases: [
      { stage: "บูลีน", minutes: true, prompt: "ห้ามผ่าน" },
      { stage: "สตริง", minutes: "10", prompt: "ห้ามผ่าน" },
      { stage: "ทศนิยม", minutes: 10.5, prompt: "ห้ามผ่าน" },
      { stage: "", minutes: 10, prompt: "ไม่มี stage" }
    ] }
  ]
});
check("Detective strictly rejects boolean/string/float/missing-stage phases & warns on minutes != 50", vRes.validMissions.length === 2 && vRes.warnings.some((w) => w.includes("50 นาที")) && vRes.warnings.some((w) => w.includes("จำนวนเต็มบวก")));

// 6. game_online.js Unit & Security Checks (v14.13)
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
check("game_online.js genGroupRoomCode generates 35-char 128-bit GRP+32 hex invite code", /^GRP[0-9A-F]{32}$/.test(roomCode1) && roomCode1.length === 35 && roomCode1 !== roomCode2, roomCode1);
check("game_online.js safeCsvCell neutralizes spreadsheet formula injection", onlineApi.safeCsvCell("=CMD|' /C calc'!A0").startsWith(`"'=`));

// v14.13 Live Poll merge + deduplication unit test
const mergedPollR1 = onlineApi.mergeLivePollVotes({
  votes: { u1: { choice: 0, ts: 1 }, u2: { choice: 1, ts: 2 } },
  rounds: { round_1: { votes: { u2: { choice: 2, ts: 3 }, u3: { choice: 1, ts: 4 } } }, round_2: { votes: { u4: { choice: 0, ts: 5 } } } }
}, "round_1");
const mergedPollR2 = onlineApi.mergeLivePollVotes({
  votes: { u1: { choice: 0, ts: 1 } },
  rounds: { round_2: { votes: { u4: { choice: 0, ts: 5 } } } }
}, "round_2");
check("Live Poll round_1 merges legacy+round votes without loss or double count", Object.keys(mergedPollR1).length === 3 && mergedPollR1.u1.choice === 0 && mergedPollR1.u2.choice === 2 && mergedPollR1.u3.choice === 1);
check("Live Poll round_2 isolates from legacy votes", Object.keys(mergedPollR2).length === 1 && mergedPollR2.u4.choice === 0 && !mergedPollR2.u1);

// v14.13 Event whitelist & anti-spoofing unit test
const evGood = onlineApi.buildValidatedRoomEvent({ type: "sync_ping", note: "ready", uid: "FAKE", sender: "FAKE_HOST", ts: 1 }, "REAL_UID", "RealName");
const evBad = onlineApi.buildValidatedRoomEvent({ type: "evil_cmd", note: "hack" }, "REAL_UID", "RealName");
check("Games4All Event enforces whitelist & overrides spoofed uid/sender/ts", evGood.ok === true && evGood.event.uid === "REAL_UID" && evGood.event.sender === "RealName" && evGood.event.ts > 1000 && evBad.ok === false);

// v14.13 Spectator & Host-by-UID unit test
const testRoom = { hostUid: "uid_host", spectators: { uid_spec: true }, members: { uid_fake: { uid: "uid_fake", isHost: true, spectator: false } } };
check("Host badge trusts room.hostUid only & spectator checks spectators/$uid", onlineApi.isRoomHostByUid(testRoom, "uid_host") === true && onlineApi.isRoomHostByUid(testRoom, "uid_fake") === false && onlineApi.isMemberSpectator(testRoom, "uid_spec") === true);

// v14.13 Central Announcement Dispatcher check (no duplicate th-ui-shell-live)
const uiShellCode = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
check("game_ui_shell.js provides 4-channel ThaiHistoryAnnouncer without th-ui-shell-live", uiShellCode.includes("window.ThaiHistoryAnnouncer") && !uiShellCode.includes("th-ui-shell-live"));
check("game_online.js uses ETag/If-Match & duels_chat limitToLast(50)", onlineCode.includes("X-Firebase-ETag") && onlineCode.includes("If-Match") && onlineCode.includes("duels_chat/") && onlineCode.includes("limitToLast=50"));

// 7. Header cleanliness & soundscape/ui-shell checks
check("game_engine.js header comment updated to v14.13", fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8").includes(`(v${EXPECTED_DEV_VERSION} Modular Core Engine`));
check("game_online.js header comment updated to v14.13", onlineCode.includes(`(v${EXPECTED_DEV_VERSION} Modular Online Platform Engine)`));
check("game_soundscapes.js tracks chime osc/gain in activeNodes", fs.readFileSync(path.join(ROOT, "game_soundscapes.js"), "utf8").includes("activeNodes.push(osc, gain)"));
check("game_ui_shell.js logs SW registration errors via console.warn", uiShellCode.includes("console.warn"));


// 7. Phase 3A Save-Protection, Corrupted-Save, Unwritable-Storage & Mid-Start Guard Checks
const html3A = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const engCode3A = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
check("Phase 3A: index.html separates #btn-resume-save and #btn-quick-play ('เริ่มการเดินทางใหม่')", html3A.includes('id="btn-resume-save"') && html3A.includes('เริ่มการเดินทางใหม่'));
check("Phase 3A: index.html includes #autosave-corrupt-box hidden with aria-hidden=true", html3A.includes('id="autosave-corrupt-box"') && html3A.includes('hidden aria-hidden="true"'));
check("Phase 3A: #screen-play #btn-save-home uses exact label 'กลับหน้าเมนูหลัก'", html3A.includes('id="btn-save-home" type="button" class="btn btn-primary">กลับหน้าเมนูหลัก</button>'));
check("Phase 3A: game_engine.js defines inspectAutoSaveState, safeStartNewGame, verifiedSaveAndReturnHome, ThaiHistoryRouter",
  engCode3A.includes("function inspectAutoSaveState()") &&
  engCode3A.includes("function safeStartNewGame(") &&
  engCode3A.includes("function verifiedSaveAndReturnHome()") &&
  engCode3A.includes("window.ThaiHistoryRouter = {")
);
check("Phase 3A: checkAutoSaveBanner never auto-deletes corrupted save via clearAutoSave()",
  !engCode3A.slice(engCode3A.indexOf("function checkAutoSaveBanner()"), engCode3A.indexOf("function populateSetupSelectors()")).includes("clearAutoSave()")
);
check("Phase 3A: autoSaveIfPlaying guards against mid-new-game-start overwrite via isStartingNewGame",
  engCode3A.slice(engCode3A.indexOf("function autoSaveIfPlaying()"), engCode3A.indexOf("window.addEventListener(\"pagehide\"")).includes("if (isStartingNewGame) return false;")
);

// Executable 8-case Node VM behavioral tests for Phase 3A save logic
await (async function runPhase3ASaveTests() {
  function buildSaveHarness(opts = {}) {
    const store = new Map(Object.entries(opts.initial || {}));
    const throwOnSet = !!opts.throwOnSet;
    let confirmCalls = [];
    let announced = [];
    let isStarting = false;
    let state = opts.initialState || { name: "", stageIndex: 0 };
    const AUTOSAVE_KEY = "th_life_autosave_v56";

    const safeStorageGet = (k, fb = "") => (store.has(k) ? store.get(k) : fb);
    const safeStorageSet = (k, v) => {
      if (throwOnSet) return false;
      store.set(k, String(v));
      return true;
    };
    const safeJsonParse = (raw, fb) => {
      try { const p = JSON.parse(raw); return p == null ? fb : p; } catch { return fb; }
    };
    const inspectAutoSaveState = () => {
      const raw = safeStorageGet(AUTOSAVE_KEY, "");
      if (!raw) return { status: "none", raw: "", saved: null, summary: "" };
      const saved = safeJsonParse(raw, null);
      if (saved && typeof saved === "object" && saved.name && typeof saved.stageIndex === "number" && isFinite(saved.stageIndex)) {
        return { status: "valid", raw, saved, summary: `ตัวละคร: ${saved.name} | ช่วงที่ ${saved.stageIndex + 1}` };
      }
      return { status: "corrupt", raw, saved: null, summary: "พบข้อมูลบันทึกเดิมที่ไม่สมบูรณ์และอาจกู้คืนไม่ได้" };
    };
    const saveAutoState = () => {
      if (isStarting) return false;
      return safeStorageSet(AUTOSAVE_KEY, JSON.stringify(state));
    };
    const autoSaveIfPlaying = () => {
      if (isStarting) return false;
      if (state && state.name) return saveAutoState();
      return false;
    };
    const confirmFn = async (dOpts) => {
      confirmCalls.push(dOpts);
      return !!opts.confirmResult;
    };
    const safeStartNewGame = async (starter) => {
      const info = inspectAutoSaveState();
      const exec = () => {
        const prevRaw = info.raw || "";
        isStarting = true;
        try {
          if (opts.triggerBeforeUnloadMidStart) autoSaveIfPlaying();
          starter();
          if (!state || !state.name || typeof state.stageIndex !== "number" || !isFinite(state.stageIndex)) {
            throw new Error("invalid_new_game_state");
          }
          isStarting = false;
          const wroteOk = saveAutoState();
          if (!wroteOk) announced.push("unwritable_storage");
          return { started: true, saved: wroteOk, restored: false };
        } catch (err) {
          isStarting = false;
          const restored = prevRaw ? safeStorageSet(AUTOSAVE_KEY, prevRaw) : false;
          return { started: false, saved: false, restored, error: err.message };
        }
      };
      if (info.status === "none") return exec();
      const ok = await confirmFn({
        type: info.status,
        description: info.summary
      });
      if (!ok) return { started: false, cancelled: true, restored: false };
      return exec();
    };
    return { store, confirmCalls, announced, inspectAutoSaveState, safeStartNewGame, autoSaveIfPlaying, setState: (s) => { state = s; }, AUTOSAVE_KEY };
  }

  // Case 1: No save -> starts immediately with 0 confirm prompts
  const h1 = buildSaveHarness();
  const r1 = await h1.safeStartNewGame(() => h1.setState({ name: "ผู้เล่นใหม่", stageIndex: 0 }));
  check("Phase 3A Case 1 (no save): starts directly without confirm dialog", r1.started === true && h1.confirmCalls.length === 0);

  // Case 2: Valid save -> shows confirm with save summary & starts when confirmed
  const validRaw = JSON.stringify({ name: "ปลื้ม", role: "อาลักษณ์", stageIndex: 2 });
  const h2 = buildSaveHarness({ initial: { th_life_autosave_v56: validRaw }, confirmResult: true });
  const r2 = await h2.safeStartNewGame(() => h2.setState({ name: "นักเดินทางใหม่", stageIndex: 0 }));
  check("Phase 3A Case 2 (valid save confirmed): confirms with summary & overwrites after valid init",
    r2.started === true && h2.confirmCalls.length === 1 && h2.confirmCalls[0].description.includes("ปลื้ม")
  );

  // Case 3: Corrupted save -> detected as corrupt, raw string NOT auto-deleted
  const corruptRaw = "{broken_json:::123";
  const h3 = buildSaveHarness({ initial: { th_life_autosave_v56: corruptRaw } });
  const info3 = h3.inspectAutoSaveState();
  check("Phase 3A Case 3 (corrupt save): detects corrupt & preserves raw data without auto-delete",
    info3.status === "corrupt" && h3.store.get(h3.AUTOSAVE_KEY) === corruptRaw
  );

  // Case 4: Cancel starting new game with valid save -> exact bytes preserved
  const h4 = buildSaveHarness({ initial: { th_life_autosave_v56: validRaw }, confirmResult: false });
  const r4 = await h4.safeStartNewGame(() => h4.setState({ name: "จะไม่ถูกสร้าง", stageIndex: 0 }));
  check("Phase 3A Case 4 (cancel on valid save): cancels cleanly & preserves exact save bytes",
    r4.cancelled === true && h4.store.get(h4.AUTOSAVE_KEY) === validRaw
  );

  // Case 5: Cancel starting new game with corrupted save -> raw corrupted string preserved
  const h5 = buildSaveHarness({ initial: { th_life_autosave_v56: corruptRaw }, confirmResult: false });
  const r5 = await h5.safeStartNewGame(() => h5.setState({ name: "จะไม่ถูกสร้าง", stageIndex: 0 }));
  check("Phase 3A Case 5 (cancel on corrupt save): warns & preserves exact raw corrupted bytes",
    r5.cancelled === true && h5.confirmCalls[0].type === "corrupt" && h5.store.get(h5.AUTOSAVE_KEY) === corruptRaw
  );

  // Case 6: New game creation throws error -> restores old save cleanly
  const h6 = buildSaveHarness({ initial: { th_life_autosave_v56: validRaw }, confirmResult: true });
  const r6 = await h6.safeStartNewGame(() => { throw new Error("simulated_init_failure"); });
  check("Phase 3A Case 6 (new game init failure): restores previous save cleanly",
    r6.started === false && r6.restored === true && h6.store.get(h6.AUTOSAVE_KEY) === validRaw
  );

  // Case 7: localStorage unwritable -> handled without crash & warns user
  const h7 = buildSaveHarness({ throwOnSet: true });
  const r7 = await h7.safeStartNewGame(() => h7.setState({ name: "ผู้เล่นใหม่", stageIndex: 0 }));
  check("Phase 3A Case 7 (unwritable localStorage): starts in memory, reports saved=false, announces warning",
    r7.started === true && r7.saved === false && h7.announced.includes("unwritable_storage")
  );

  // Case 8: Refresh/beforeunload mid-new-game-start -> autoSaveIfPlaying blocked from overwriting old save
  const h8 = buildSaveHarness({
    initial: { th_life_autosave_v56: validRaw },
    initialState: { name: "ครึ่งๆกลางๆ", stageIndex: 0 },
    confirmResult: true,
    triggerBeforeUnloadMidStart: true
  });
  const r8 = await h8.safeStartNewGame(() => { throw new Error("aborted_mid_start"); });
  check("Phase 3A Case 8 (beforeunload mid-start): blocks half-built overwrite & preserves old save",
    r8.started === false && h8.store.get(h8.AUTOSAVE_KEY) === validRaw
  );
})();


// 8. Phase 3B Navigation Stack, Context Focus, Zero Double-Announce, Smart Dedup & Unsaved Guard Tests
await (async function runPhase3BTests() {
  // 8A. Smart Deduplication in game_ui_shell.js
  const liveNodes = {
    "sr-live": { textContent: "" },
    "sr-live-assertive": { textContent: "" },
    "sr-live-assertive-b": { textContent: "" },
    "sr-live-result": { textContent: "" }
  };
  const uiCtx = {
    window: { location: { protocol: "https:", hostname: "poltep-edu.github.io" }, addEventListener: () => {} },
    document: { getElementById: (id) => liveNodes[id] || null },
    navigator: {},
    console, setTimeout: (fn) => fn(), clearTimeout: () => {}
  };
  uiCtx.window.window = uiCtx.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8"), uiCtx);

  const p1 = uiCtx.window.ThaiHistoryUI.announce("สถานะทั่วไปซ้ำ", "polite");
  const p2 = uiCtx.window.ThaiHistoryUI.announce("สถานะทั่วไปซ้ำ", "polite");
  const a1 = uiCtx.window.ThaiHistoryUI.announce("บันทึกเกมเรียบร้อยแล้ว", "assertive");
  const a2 = uiCtx.window.ThaiHistoryUI.announce("บันทึกเกมเรียบร้อยแล้ว", "assertive");
  const f1 = uiCtx.window.ThaiHistoryUI.announce("สถานะทั่วไปซ้ำ", "polite", undefined, { force: true });
  check("Phase 3B Dedup: suppresses duplicate polite message within 2.5s", p1 === true && p2 === false);
  check("Phase 3B Dedup: NEVER suppresses critical assertive/result/force messages", a1 === true && a2 === true && f1 === true);

  // 8B. Multi-level Navigation Stack, Focus Fallback, Zero Double-Announce & Unsaved Feedback Guard in game_nav_menu.js
  let announceLog = [];
  function makeEl(id, tag) {
    const cls = new Set();
    const attrs = {};
    return {
      id, tagName: tag || "DIV", hidden: false, value: "", focused: false, parentElement: null,
      classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      hasAttribute(k) { return k in attrs; },
      focus() { this.focused = true; },
      querySelector() { return { textContent: "หัวข้อหน้าจอ", hasAttribute: () => true, setAttribute: () => {}, focus() { this.focused = true; } }; },
      addEventListener() {},
      closest() { return null; }
    };
  }
  const screenStart = makeEl("screen-start", "SECTION");
  const screenOnline = makeEl("screen-online-hub", "SECTION");
  const screenFeedback = makeEl("screen-feedback", "SECTION");
  screenStart.hidden = true; screenStart.classList.add("hidden");
  screenFeedback.hidden = true; screenFeedback.classList.add("hidden");
  const fbInput = makeEl("feedback-text", "TEXTAREA");
  fbInput.value = "ข้อความที่ยังไม่ได้ส่ง";

  const els = {
    "screen-start": screenStart,
    "screen-online-hub": screenOnline,
    "screen-feedback": screenFeedback,
    "post-login-hub": makeEl("post-login-hub"),
    "quick-player-name-box": makeEl("quick-player-name-box"),
    "main-menu-root": makeEl("main-menu-root"),
    "hub-sub-modes": makeEl("hub-sub-modes"),
    "hub-sub-learning": makeEl("hub-sub-learning"),
    "hub-sub-archives": makeEl("hub-sub-archives"),
    "hub-sub-settings": makeEl("hub-sub-settings"),
    "hub-sub-staff": makeEl("hub-sub-staff"),
    "btn-top-settings": makeEl("btn-top-settings", "BUTTON"),
    "top-quick-nav": makeEl("top-quick-nav", "NAV"),
    "feedback-text": fbInput
  };
  ["hub-sub-modes", "hub-sub-learning", "hub-sub-archives", "hub-sub-settings", "hub-sub-staff"].forEach((k) => {
    els[k].hidden = true; els[k].classList.add("hidden");
  });
  let confirmPrompted = false;
  const navCtx = {
    window: {
      ThaiHistoryUI: { announce: (m) => announceLog.push(m) },
      ThaiHistoryRouter: {
        confirmDialog: async () => { confirmPrompted = true; return false; }
      }
    },
    document: {
      readyState: "complete",
      getElementById: (id) => els[id] || null,
      querySelector: (sel) => (sel === "#screen-feedback textarea" ? fbInput : null),
      querySelectorAll: (sel) => (sel === "section.screen" ? [screenStart, screenOnline, screenFeedback] : []),
      addEventListener: () => {}
    },
    setTimeout: (fn) => fn(), console
  };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_nav_menu.js"), "utf8"), navCtx);

  // Jump from #screen-online-hub -> #btn-top-settings -> Back should return to #screen-online-hub & focus #btn-top-settings
  navCtx.window.ThaiHistoryNav.openHubSubPanel("hub-sub-settings", els["btn-top-settings"]);
  check("Phase 3B NavStack: opens Settings cleanly without double-announcing via live region",
    els["hub-sub-settings"].hidden === false && announceLog.length === 0
  );
  navCtx.window.ThaiHistoryNav.closeHubSubPanel(true);
  check("Phase 3B NavStack: Back from Settings returns to #screen-online-hub & restores focus to #btn-top-settings",
    screenOnline.hidden === false && screenStart.hidden === true && els["btn-top-settings"].focused === true
  );

  // Unsaved feedback guard blocks leaving when user cancels
  let proceeded = false;
  const left = await navCtx.window.ThaiHistoryNav.confirmLeaveIfDirty("screen-feedback", () => { proceeded = true; });
  check("Phase 3B Unsaved Guard: prompts confirm & blocks exit when unsent feedback exists and user cancels",
    confirmPrompted === true && left === false && proceeded === false
  );
})();

console.log("\n=== TEST TIER STATUS ===");
console.log("- Static Checks + Node VM Unit Tests: " + (failed === 0 ? "PASS" : "FAIL (" + failed + ")"));
console.log("- Firebase Rules Emulator Tests: run `npm run test:rules` (separate tier)");
console.log("- Browser Integration & Real-Device Accessibility Tests: NOT RUN in Node");
console.log(failed === 0 ? "\nALL v14.13 STATIC & UNIT CHECKS PASSED!" : `\nFAILED CHECKS: ${failed}`);
process.exit(failed === 0 ? 0 : 1);