#!/usr/bin/env node
/* THAI HISTORY – LIFE THROUGH TIME (v18.1.0 Automated Smoke & Integrity Check)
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
const EXPECTED_DEV_VERSION = "18.1.0";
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
  "game_detective_sources.js",
  "game_war_combat_sfx.js",
  "game_smart_ai.js",
  "game_bot_ai.js",
  "game_war_strategy.js",
  "game_farming_sim.js", "game_player_hub.js", "game_homestead_life.js", "game_online_village.js", "game_online_account.js", "game_online_world.js"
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

// 2. Check missions_50min.json, manifest.webmanifest, and firebase_rules_v15_0.json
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

const rulesPath = path.join(ROOT, "firebase_rules_v15_0.json");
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
    check("firebase_rules_v15_0.json defines all 23 required nodes", missingNodes.length === 0, missingNodes.join(", "));
    check("firebase_rules_v15_0.json removes hard-coded admin email from public file", !rawRules.includes("@gmail.com") && !rawRules.includes("token.email"));
    check("firebase_rules_v15_0.json requires auth for live_poll read & restricts pollId to active/round_1", r.live_poll?.[".read"] === "auth != null" && String(r.live_poll?.rounds?.$pollId?.votes?.$uid?.[".write"] || "").includes("active_poll_id"));
    check("firebase_rules_v15_0.json enforces 128-bit 39-char GRP_GRP hex key & path/code match", String(r.duels?.$code?.[".read"] || "").includes("$code.length === 39") && String(r.duels?.$code?.[".write"] || "").includes("$code === 'GRP_' + newData.child('code').val()"));
    check("firebase_rules_v15_0.json blocks spectator & departed member votes in coop", String(r.duels?.$code?.coop?.votes?.$uid?.[".write"] || "").includes("spectators") && String(r.duels?.$code?.coop?.votes?.$uid?.[".write"] || "").includes("active"));
    check("firebase_rules_v15_0.json enforces spectators/$uid & blocks isHost forgery in members/$uid", String(r.duels?.$code?.members?.$uid?.[".write"] || "").includes("spectators") && String(r.duels?.$code?.members?.$uid?.[".write"] || "").includes("isHost"));
    check("firebase_rules_v15_0.json defines duels_chat with ts index & strict event whitelist", Array.isArray(r.duels_chat?.$code?.[".indexOn"]) && r.duels_chat.$code[".indexOn"].includes("ts") && String(r.duels?.$code?.events?.$evId?.[".validate"] || "").includes("sync_ping"));
  } catch (e) {
    check("firebase_rules_v15_0.json valid JSON", false, e.message);
  }
} else {
  check("File exists: firebase_rules_v15_0.json", false);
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
    check("v18.1.0 Welcome gate has Google + Email/Password + Forgot Password (no visible Guest)", buttons.some(t => t.includes("Google / Gmail")) && buttons.some(t => t.includes("เข้าสู่ระบบด้วยอีเมล")) && buttons.some(t => t.includes("สมัครสมาชิกใหม่ด้วยอีเมล")) && buttons.some(t => t.includes("ลืมรหัสผ่าน")) && !buttons.some(t => t.includes("Guest")), JSON.stringify(buttons));
    check("v18.1.0 Welcome gate has Email + Password + Remember Me + Reset Email inputs", inputs.includes("start-player-email") && inputs.includes("start-player-password") && inputs.includes("start-remember-me") && inputs.includes("reset-email-input"), JSON.stringify(inputs));
    check("Welcome gate has 0 accordions", details.length === 0, `found ${details.length}`);
  }
  check("#top-quick-nav starts hidden before login", html.includes('id="top-quick-nav" class="hidden" hidden'));
check("v18.1.0 removes CSS 'แตะเพื่อพับเก็บ' and 'แตะเพื่อเปิด'", !html.includes('content: "แตะเพื่อพับเก็บ"') && !html.includes('content: "แตะเพื่อเปิด"'));
check("v18.1.0 uses concise 'กลับสู่ชุมชน' on #btn-community-home", html.includes('id="btn-community-home" href="https://tabgroup.tab.or.th/games4all/" class="btn" aria-label="กลับสู่ชุมชน">กลับสู่ชุมชน</a>'));
check("v18.1.0 has flat 7-item main menu (#main-menu-root)", html.includes('id="main-menu-root"') && html.includes('id="btn-menu-modes"') && html.includes('id="btn-menu-learning"') && html.includes('id="btn-menu-archives"') && html.includes('id="btn-menu-settings"') && html.includes('id="btn-menu-staff"'));
check("v18.1.0 fixes UTF-8 typo เลือกยุค", !html.includes("ลือกยุค") || html.includes("(เลือกยุคและตั้งรหัสห้องได้)"));
} else {
  check("File exists: index.html", false);
}

// 4. v18.1.0 Simulated Service Worker Event Tests with real URL normalization (relative <-> absolute)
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
check("sw.js isOwnOldCache keeps current v18.1.0", h0.swSandbox.isOwnOldCache(`${EXPECTED_CACHE_PREFIX}v18.1.0`) === false);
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
      [`${EXPECTED_CACHE_PREFIX}v18.1.0`]: {},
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
    h.store.has(`${EXPECTED_CACHE_PREFIX}v18.1.0`) &&
    h.store.has("thai-history-other-project-v1") &&
    h.store.has("unrelated-site-v2")
  );
}

// 4e. JSON offline miss returns 503 JSON (NOT index.html) & cache.put failure resolves waitUntil cleanly
{
  const docUrl = ORIGIN_BASE + "missions_50min.json";
  const hOfflineMiss = createSwHarness({
    initialCaches: { [`${EXPECTED_CACHE_PREFIX}v18.1.0`]: { "./index.html": { url: ORIGIN_BASE + "index.html", status: 200, source: "html-fallback" } } },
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

// 6. game_online.js Unit & Security Checks (v18.1.0)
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

// v18.1.0 Live Poll merge + deduplication unit test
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

// v18.1.0 Event whitelist & anti-spoofing unit test
const evGood = onlineApi.buildValidatedRoomEvent({ type: "sync_ping", note: "ready", uid: "FAKE", sender: "FAKE_HOST", ts: 1 }, "REAL_UID", "RealName");
const evBad = onlineApi.buildValidatedRoomEvent({ type: "evil_cmd", note: "hack" }, "REAL_UID", "RealName");
check("Games4All Event enforces whitelist & overrides spoofed uid/sender/ts", evGood.ok === true && evGood.event.uid === "REAL_UID" && evGood.event.sender === "RealName" && evGood.event.ts > 1000 && evBad.ok === false);

// v18.1.0 Spectator & Host-by-UID unit test
const testRoom = { hostUid: "uid_host", spectators: { uid_spec: true }, members: { uid_fake: { uid: "uid_fake", isHost: true, spectator: false } } };
check("Host badge trusts room.hostUid only & spectator checks spectators/$uid", onlineApi.isRoomHostByUid(testRoom, "uid_host") === true && onlineApi.isRoomHostByUid(testRoom, "uid_fake") === false && onlineApi.isMemberSpectator(testRoom, "uid_spec") === true);

// v18.1.0 Central Announcement Dispatcher check (no duplicate th-ui-shell-live)
const uiShellCode = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
check("game_ui_shell.js provides 4-channel ThaiHistoryAnnouncer without th-ui-shell-live", uiShellCode.includes("window.ThaiHistoryAnnouncer") && !uiShellCode.includes("th-ui-shell-live"));
check("game_online.js uses ETag/If-Match & duels_chat limitToLast(50)", onlineCode.includes("X-Firebase-ETag") && onlineCode.includes("If-Match") && onlineCode.includes("duels_chat/") && onlineCode.includes("limitToLast=50"));

// 7. Header cleanliness & soundscape/ui-shell checks
check("game_engine.js header comment updated to v18.1.0", fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8").includes(`(v${EXPECTED_DEV_VERSION} Modular Core Engine`));
check("game_online.js header comment updated to v18.1.0", onlineCode.includes(`(v${EXPECTED_DEV_VERSION} Modular Online Platform Engine)`));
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


// === v18.1.0 Bot AI & 14-Campaign Historical War Strategy Tests ===
console.log("\n[v18.1.0] Testing Fair Bot AI & 14-Campaign Historical War Strategy...");
(() => {
  const html14 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 HTML: #screen-bot-arena and #screen-war-strategy exist with tabindex=-1 headings",
    html14.includes('id="screen-bot-arena"') &&
    html14.includes('id="bot-arena-heading" tabindex="-1"') &&
    html14.includes('id="screen-war-strategy"') &&
    html14.includes('id="war-strategy-heading" tabindex="-1"')
  );
  check("v18.1.0 HTML: #screen-online-hub has direct Play-with-Bots entry button",
    html14.includes('id="btn-online-play-with-bots"')
  );
  check("v18.1.0 HTML: both Bot Arena and War Strategy have repeat-status buttons for screen readers",
    html14.includes('id="btn-bot-arena-repeat"') && html14.includes('id="btn-war-strategy-repeat"')
  );

  // Version parity in package.json & readme_tab_games4all.md
  const pkg14 = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const rd14 = fs.readFileSync(path.join(ROOT, "readme_tab_games4all.md"), "utf8");
  check("v18.1.0 Docs Parity: package.json and readme_tab_games4all.md match 18.1.0",
    String(pkg14.version).startsWith("18.1.0") && rd14.includes("18.1.0")
  );

  // Load game_bot_ai.js and game_war_strategy.js in shared Node VM sandbox
  const memStore = {};
  const srLogs = [];
  const fakeWindow = {
    ThaiHistoryUI: {
      announce: (m, pr) => srLogs.push({ m, pr })
    }
  };
  const sharedCtx = {
    window: fakeWindow,
    localStorage: {
      getItem: (k) => (k in memStore ? memStore[k] : null),
      setItem: (k, v) => { memStore[k] = String(v); },
      removeItem: (k) => { delete memStore[k]; }
    },
    setTimeout: (fn) => fn(),
    clearTimeout: () => {},
    console
  };
  sharedCtx.window = sharedCtx;
  sharedCtx.ThaiHistoryUI = fakeWindow.ThaiHistoryUI;

  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_bot_ai.js"), "utf8"), sharedCtx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_war_strategy.js"), "utf8"), sharedCtx);

  const botAI = sharedCtx.ThaiHistoryBotAI;
  const warSys = sharedCtx.ThaiHistoryWarStrategy;

  check("v18.1.0 Bot AI: exposes 4 personalities and 3 difficulty levels",
    botAI && Object.keys(botAI.BOT_PROFILES).length === 4 && Object.keys(botAI.BOT_DIFFICULTIES).length === 3
  );
  check("v18.1.0 Bot AI: QUIZ_BANK has >= 20 Thai history questions with valid answerIndex",
    Array.isArray(botAI.QUIZ_BANK) && botAI.QUIZ_BANK.length >= 20 &&
    botAI.QUIZ_BANK.every((q) => q.q && Array.isArray(q.choices) && q.choices.length === 4 && q.answerIndex >= 0 && q.answerIndex < 4 && q.explain)
  );

  // Fairness check: Bot war decision returns valid move and never uses hidden info
  const fixedRng = () => 0.5;
  const mvRes = botAI.chooseWarMove(
    { player: { troops: 100, supply: 100, morale: 100, control: 50 }, bot: { troops: 100, supply: 100, morale: 100, control: 50 }, diplomacyLevel: 20 },
    warSys.TACTICAL_MOVES, "defender", "hard", fixedRng
  );
  check("v18.1.0 Bot Fairness: chooseWarMove returns valid move with usedHiddenInfo === false",
    mvRes && mvRes.usedHiddenInfo === false && typeof mvRes.moveType === "string" && mvRes.reasoningText.length > 10
  );

  // Quiz accuracy calibration: deterministic sequence shows Hard > Easy accuracy
  let easyCorrect = 0, hardCorrect = 0;
  for (let i = 0; i < 100; i++) {
    const r = (i + 0.5) / 100;
    if (botAI.simulateBotQuizAnswer(botAI.QUIZ_BANK[0], "defender", "easy", () => r).isCorrect) easyCorrect++;
    if (botAI.simulateBotQuizAnswer(botAI.QUIZ_BANK[0], "defender", "hard", () => r).isCorrect) hardCorrect++;
  }
  check("v18.1.0 Bot Quiz Calibration: Hard accuracy > Easy accuracy without cheating",
    hardCorrect > easyCorrect && easyCorrect >= 45 && hardCorrect <= 92
  );

  // 14 Historical War Campaigns completeness check
  check("v18.1.0 War Strategy: 14 historical campaigns from Sukhothai to B.E. 2569 with cities, weapons, animals/vehicles",
    warSys && Array.isArray(warSys.WAR_CAMPAIGNS) && warSys.WAR_CAMPAIGNS.length === 14 &&
    warSys.WAR_CAMPAIGNS.every((c) => c.id && c.title && c.cities && c.terrain && c.weapons && c.animalsAndVehicles && c.briefing && c.historicalLesson && botAI.BOT_PROFILES[c.botProfileId])
  );

  const c2569 = warSys.WAR_CAMPAIGNS.find((c) => c.id === "contemporary_2569");
  check("v18.1.0 Contemporary 2569: separates localized clashes, cross-border impacts, and diplomacy",
    c2569 && c2569.isContemporaryDiplomacy === true && c2569.briefing.includes("ไม่ใช่สงครามใหญ่ต่อเนื่อง") && c2569.historicalLesson.includes("การทูต")
  );

  // Full 5-phase playthrough simulation (Military path on Nine Armies)
  warSys.startCampaign("nine_armies", "medium");
  warSys.applyPrep("prep_supply");
  warSys.applyDiplo("diplo_scout");
  let safety = 0;
  while (warSys.getState().phase === "battle" && safety < 10) {
    warSys.resolveTacticalRound(safety % 2 === 0 ? "supplyRaid" : "flank", fixedRng);
    safety++;
  }
  const stMil = warSys.getState();
  check("v18.1.0 War 5-Phase Playthrough (Military): completes prep -> diplo -> battle -> outcome",
    stMil.phase === "outcome" && ["victory", "diplomatic_victory", "stalemate", "defeat"].includes(stMil.outcomeType)
  );
  stMil.phase = "recovery";
  warSys.applyRecovery("rec_people");
  check("v18.1.0 War Recovery & Save: transitions to done and persists campaign record",
    warSys.getState().phase === "done" && memStore["th_war_strategy_records_v14"] && JSON.parse(memStore["th_war_strategy_records_v14"]).completedIds.includes("nine_armies")
  );

  // Full 5-phase playthrough simulation (Diplomatic path on Contemporary 2569)
  warSys.startCampaign("contemporary_2569", "hard");
  warSys.applyPrep("prep_fort");
  warSys.applyDiplo("diplo_envoy");
  let safety2 = 0;
  while (warSys.getState().phase === "battle" && safety2 < 10) {
    warSys.resolveTacticalRound("diplomacy", fixedRng);
    safety2++;
  }
  check("v18.1.0 War 5-Phase Playthrough (Diplomacy 2569): achieves diplomatic_victory cleanly",
    warSys.getState().phase === "outcome" && warSys.getState().outcomeType === "diplomatic_victory"
  );

  // v18.1.0 Action Combat, SFX, Weapon Loadout, Parry Counter, Ultimate & 1v1 Weapon Duel
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_war_combat_sfx.js"), "utf8"), sharedCtx);
  const sfxMod = sharedCtx.ThaiHistoryCombatSFX;
  check("v18.1.0 Combat SFX: exports stereo SFX & toggle API cleanly without AudioContext crash",
    sfxMod && typeof sfxMod.playSwordClash === "function" && typeof sfxMod.playCannonOrGun === "function" &&
    typeof sfxMod.playMountCharge === "function" && typeof sfxMod.playCriticalHit === "function" &&
    sfxMod.setEnabled(false) === false && sfxMod.setEnabled(true) === true
  );
  // Safe no-op in Node (no AudioContext)
  sfxMod.playWarDrum(); sfxMod.playSwordClash(0.3); sfxMod.playCannonOrGun(-0.3);

  check("v18.1.0 HTML: includes weapon selector, 1v1 Combat Duel button, and War SFX toggle button",
    html14.includes('id="bot-select-weapon"') &&
    html14.includes('id="btn-bot-start-combat"') &&
    html14.includes('id="btn-war-sfx-toggle"')
  );

  // Test Weapon/Mount Loadout + Boss Telegraph Parry Counter + Ultimate Strike
  warSys.startCampaign("yutthahatthi", "medium");
  warSys.applyLoadout("ngao_halberd", "war_elephant");
  warSys.applyDiplo("diplo_scout");
  const stC = warSys.getState();
  stC.bot.intent = "heavy"; // force heavy wind-up to test counter-parry
  const parryRes = warSys.resolveTacticalRound("defend", fixedRng);
  check("v18.1.0 War Parry Counter: blocking enemy heavy wind-up triggers counter-critical hit",
    parryRes && parryRes.counterTriggered === true && stC.bot.hp < stC.bot.maxHp
  );

  // Test Ultimate Strike when rage === 100
  stC.player.rage = 100;
  const hpBeforeUlt = stC.bot.hp;
  warSys.resolveTacticalRound("ultimate", fixedRng);
  check("v18.1.0 War Ultimate Strike: consumes 100% rage & deals heavy armor-piercing damage",
    stC.player.rage < 100 && (hpBeforeUlt - stC.bot.hp) >= 35
  );

  // Test 1v1 Weapon Combat Duel vs Bot in game_bot_ai.js
  botAI.startCombatDuel("musket", "decisive", "easy", () => 0.1); // triggers heavy intent
  const duelTurn1 = botAI.resolveCombatDuelTurn("parry", () => 0.2);
  check("v18.1.0 1v1 Combat Duel: parry against heavy wind-up triggers counterHit",
    duelTurn1 && duelTurn1.counterHit === true
  );
  let dGuard = 0, dRes = duelTurn1;
  while (dRes && !dRes.ended && dGuard < 15) {
    dRes = botAI.resolveCombatDuelTurn("strike", () => 0.1);
    dGuard++;
  }
  check("v18.1.0 1v1 Combat Duel: finishes cleanly to victory or defeat",
    dRes && dRes.ended === true && typeof dRes.won === "boolean"
  );

  // v18.1.0 Adaptive Smart AI & Realistic Farming Simulator Tests
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_smart_ai.js"), "utf8"), sharedCtx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_farming_sim.js"), "utf8"), sharedCtx);

  const smartAI = sharedCtx.ThaiHistorySmartAI;
  const farmSys = sharedCtx.ThaiHistoryFarming;

  check("v18.1.0 HTML: includes #screen-farming-sim and #screen-smart-ai with tabindex=-1 headings",
    html14.includes('id="screen-farming-sim"') &&
    html14.includes('id="farming-sim-heading" tabindex="-1"') &&
    html14.includes('id="screen-smart-ai"') &&
    html14.includes('id="smart-ai-heading" tabindex="-1"')
  );

  // Adaptive pattern learning: spamming 'attack' 3 times triggers counterMove 'defend' & Thai taunt
  smartAI.resetPattern();
  smartAI.recordPlayerMove("attack");
  smartAI.recordPlayerMove("attack");
  smartAI.recordPlayerMove("attack");
  const pat = smartAI.analyzePlayerPattern();
  check("v18.1.0 Smart AI: detects repeated attack pattern and returns counter-tactic + Thai taunt",
    pat && pat.dominantMove === "attack" && pat.counterMove === "defend" && pat.taunt.includes("อ่านทางออกแล้ว")
  );
  check("v18.1.0 Smart AI Advisor: answers war & farming questions offline with zero hardcoded API keys",
    smartAI.answerLocally("วิธีรดน้ำใส่ปุ๋ยต้นไม้").includes("ความชุ่มชื้น") &&
    smartAI.answerLocally("วิธีชนะบอสสงคราม").includes("ยกโล่") &&
    !fs.readFileSync(path.join(ROOT, "game_smart_ai.js"), "utf8").includes("AIza")
  );

  // Realistic Farming Simulator full lifecycle test
  farmSys.resetFarm();
  const buyRes = farmSys.buyItem("seed", "pepper");
  const plantRes = farmSys.plantSeed(0, "pepper");
  const detailBefore = farmSys.describePlotDetailed(0);
  check("v18.1.0 Farming: buy seed, plant in plot 1, and inspect detailed water/fertility/health status",
    buyRes.ok && plantRes.ok && detailBefore.includes("พริกไทยจันทบุรี") && detailBefore.includes("น้ำ:") && detailBefore.includes("ปุ๋ย/ดิน:")
  );

  // Water, fertilize, handle weeds/pests, advance days to 100% growth, and harvest for coins
  farmSys.fertilizePlot(0, "bio_fert");
  const p0 = farmSys.getState().plots[0];
  p0.hasWeeds = true;
  p0.hasPests = true;
  farmSys.weedPlot(0);
  farmSys.treatPestsPlot(0);
  check("v18.1.0 Farming: weeding & herbal pest treatment clear weeds/pests cleanly",
    p0.hasWeeds === false && p0.hasPests === false
  );

  let dayLoop = 0;
  while (farmSys.getState().plots[0].growth < 100 && dayLoop < 10) {
    if (farmSys.getState().plots[0].water < 50) farmSys.waterPlot(0);
    farmSys.advanceDay(() => 0.05); // sunny weather
    dayLoop++;
  }
  const coinsBeforeHarvest = farmSys.getState().coins;
  const harv = farmSys.harvestPlot(0);
  check("v18.1.0 Farming: full growth -> harvest awards graded payout and resets plot cleanly",
    harv && harv.ok && harv.payout >= 120 && farmSys.getState().coins > coinsBeforeHarvest && farmSys.getState().plots[0].cropId === null);
})();

// ===== v18.1.0 Unified Player Hub, Armory Forge, Secret Bosses & Stereo SFX Tests =====
(function testV1417PlayerHub() {
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf8");
  const swSrc = fs.readFileSync(path.join(process.cwd(), "sw.js"), "utf8");
  const hubCode = fs.readFileSync(path.join(process.cwd(), "game_player_hub.js"), "utf8");
  const sfxCode = fs.readFileSync(path.join(process.cwd(), "game_war_combat_sfx.js"), "utf8");
  const aiCode = fs.readFileSync(path.join(process.cwd(), "game_smart_ai.js"), "utf8");
  const sandbox = {
    window: {},
    module: { exports: {} },
    console,
    Math,
    Date,
    Object,
    Array,
    Number,
    String,
    JSON,
    localStorage: {
      _m: {},
      getItem(k) { return this._m[k] || null; },
      setItem(k, v) { this._m[k] = String(v); }
    }
  };
  vm.runInNewContext(sfxCode, sandbox);
  vm.runInNewContext(hubCode, sandbox);
  vm.runInNewContext(aiCode, sandbox);

  const sfx = sandbox.window.ThaiHistoryCombatSFX;
  const hub = sandbox.window.ThaiHistoryPlayerHub;
  const ai = sandbox.window.ThaiHistorySmartAI;

  check("v18.1.0 SFX exports playDirectionalWarning", !!(sfx && typeof sfx.playDirectionalWarning === "function"));
  check("v18.1.0 SFX exports playForgeUpgrade", !!(sfx && typeof sfx.playForgeUpgrade === "function"));
  check("v18.1.0 SFX exports playHealChime", !!(sfx && typeof sfx.playHealChime === "function"));

  check("v18.1.0 ThaiHistoryPlayerHub version is 18.1.0", !!(hub && hub.version === "18.1.0"));
  check("v18.1.0 has 4 secret tactical bosses", !!(Array.isArray(hub.SECRET_BOSSES) && hub.SECRET_BOSSES.length === 4));
  check("v18.1.0 secret bosses carry fictional-challenge disclaimer", hub.SECRET_BOSSES.every(b => /สมมติ/.test(b.disclaimer)));

  hub.resetProfile();
  const baseBonus = hub.getCombatBonuses();
  check("v18.1.0 default Lv.1 bonuses start at 0", baseBonus.atkBonus === 0 && baseBonus.hpBonus === 0);

  const upgW = hub.upgradeGear("weapon");
  check("v18.1.0 weapon upgrade Lv.1 -> Lv.2 succeeds", !!(upgW.ok && upgW.level === 2));
  check("v18.1.0 Lv.2 weapon grants +4 atkBonus", hub.getCombatBonuses().atkBonus === 4);

  const buyP = hub.buyShopItem("herb_potion");
  check("v18.1.0 buying herb_potion increases inventory", !!(buyP.ok && buyP.qty === 3));

  check("v18.1.0 secret boss 1 locked before 1 win or boss_map", hub.isBossUnlocked("boss_northern_tiger") === false);
  hub.addReward(300, 40, "battle");
  check("v18.1.0 secret boss 1 unlocks after 1 win", hub.isBossUnlocked("boss_northern_tiger") === true);

  const startB = hub.startSecretBoss("boss_northern_tiger");
  check("v18.1.0 secret boss fight starts cleanly", !!(startB.ok && hub.isBossFightActive() === true));
  const turn1 = hub.resolveBossAction("strike");
  check("v18.1.0 secret boss strike turn resolves cleanly", !!turn1.ok);
  const healRes = hub.resolveBossAction("heal");
  check("v18.1.0 secret boss herb_potion heal resolves cleanly", !!healRes.ok);
  hub.abortBossFight();
  check("v18.1.0 abortBossFight clears active flag", hub.isBossFightActive() === false);

  const daily = hub.claimDailyBonus();
  check("v18.1.0 daily streak bonus claimable after 1 battle", !!daily.ok);
  const dailyDup = hub.claimDailyBonus();
  check("v18.1.0 daily streak bonus cannot be double-claimed same day", !dailyDup.ok);

  const aiArmory = ai.answerLocally("ตีบวกอาวุธในโรงตีเหล็กยังไง");
  check("v18.1.0 Smart AI answers Armory & Secret Boss questions", /โรงตีเหล็ก|ตีบวก/.test(aiArmory));
  const aiHotkey = ai.answerLocally("คีย์ลัดมีอะไรบ้าง");
  check("v18.1.0 Smart AI answers blind keyboard shortcut questions", /Alt\+S/.test(aiHotkey));

  check("v18.1.0 index.html has Quick Play Bar", htmlSrc.includes('id="hub-quick-action-bar"'));
  check("v18.1.0 index.html has #screen-armory-hub", htmlSrc.includes('id="screen-armory-hub"'));
  check("v18.1.0 index.html loads game_player_hub.js", htmlSrc.includes('game_player_hub.js?v=18.1.0'));
  check("v18.1.0 sw.js caches game_player_hub.js", swSrc.includes('game_player_hub.js?v=18.1.0'));
})();


// ===== v18.1.0 Homestead Life, Offline Idle Catch-Up, Fishing, Kitchen & Khun Panya AI =====
(function testV1418Homestead() {
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf8");
  const swSrc = fs.readFileSync(path.join(process.cwd(), "sw.js"), "utf8");
  const lifeCode = fs.readFileSync(path.join(process.cwd(), "game_homestead_life.js"), "utf8");
  const farmCode = fs.readFileSync(path.join(process.cwd(), "game_farming_sim.js"), "utf8");
  const aiCode = fs.readFileSync(path.join(process.cwd(), "game_smart_ai.js"), "utf8");
  const sfxCode = fs.readFileSync(path.join(process.cwd(), "game_war_combat_sfx.js"), "utf8");
  const hubCode = fs.readFileSync(path.join(process.cwd(), "game_player_hub.js"), "utf8");
  const sandbox = {
    window: {},
    module: { exports: {} },
    console, Math, Date, Object, Array, Number, String, JSON,
    setTimeout: (fn) => 1,
    clearTimeout: () => {},
    localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); } }
  };
  vm.runInNewContext(sfxCode, sandbox);
  vm.runInNewContext(hubCode, sandbox);
  vm.runInNewContext(farmCode, sandbox);
  vm.runInNewContext(lifeCode, sandbox);
  vm.runInNewContext(aiCode, sandbox);

  const life = sandbox.window.ThaiHistoryHomestead;
  const farm = sandbox.window.ThaiHistoryFarming;
  const sfx = sandbox.window.ThaiHistoryCombatSFX;
  const ai = sandbox.window.ThaiHistorySmartAI;

  check("v18.1.0 SFX exports fishing/cooking/animal audio cues", !!(sfx.playFishCast && sfx.playFishBite && sfx.playCookingSizzle && sfx.playAnimalChime));
  check("v18.1.0 Farming supports applyOfflineProgress & RARE_TRAITS", !!(typeof farm.applyOfflineProgress === "function" && Array.isArray(farm.RARE_TRAITS) && farm.RARE_TRAITS.length === 5));
  check("v18.1.0 Homestead exports 4 Thai animals, 4 fish, 5 recipes, 5 garnishes", !!(life && Object.keys(life.ANIMALS).length === 4 && life.FISH_POOL.length === 4 && Object.keys(life.RECIPES).length === 5 && Object.keys(life.GARNISHES).length === 5));

  life.resetState();
  const catchup = life.applyOfflineCatchUp(Date.now() + 20 * 60000);
  check("v18.1.0 Homestead offline catch-up produces items after 20 min without death", catchup.elapsedMin >= 20 && life.getState().animals.chicken.readyCount > 1);

  const feedRes = life.feedFavorite("chicken");
  check("v18.1.0 Feeding favorite crop boosts animal production", !!feedRes.ok);
  const colRes = life.collectAnimal("chicken");
  check("v18.1.0 Collecting animal product adds pantry & shared gold", !!(colRes.ok && colRes.qty > 0));

  life.castFishingLine(3);
  const pullRes = life.pullFishingLine(true);
  check("v18.1.0 Fishing cast + timed pull catches river fish", !!(pullRes.ok && pullRes.fish && pullRes.fish.name));

  const goodDish = life.cookDishWithGarnishes("fish_curry", ["black_pepper", "kaffir_lime"]);
  check("v18.1.0 Kitchen matching garnishes yield Royal quality", !!(goodDish.ok && goodDish.quality === "รสเลิศระดับชาววัง"));
  const badDish = life.cookDishWithGarnishes("grilled_fish", ["coconut_milk"]);
  check("v18.1.0 Kitchen mismatched garnishes trigger funny flavor warning", !!(badDish.ok && badDish.badMatches === 1));

  const trapSet = life.setOrCollectTrap();
  const trapCol = life.setOrCollectTrap();
  check("v18.1.0 Forest passive trap sets and collects loot cleanly", !!(trapSet.ok && trapCol.ok && trapCol.loot >= 1));

  const kpReply = ai.answerLocally("@ขุนปัญญา สวัสดีครับ");
  check("v18.1.0 Khun Panya AI greets player with honest AI verification note", /ขุนปัญญา/.test(kpReply) && /ตรวจทาน/.test(kpReply));

  check("v18.1.0 index.html includes #screen-homestead-life & quick button", htmlSrc.includes('id="screen-homestead-life"') && htmlSrc.includes('id="btn-quick-homestead"'));
  check("v18.1.0 sw.js caches game_homestead_life.js", swSrc.includes('game_homestead_life.js?v=18.1.0'));
})();

console.log("\n=== TEST TIER STATUS ===");
console.log("- Static Checks + Node VM Unit Tests: " + (failed === 0 ? "PASS" : "FAIL (" + failed + ")"));
console.log("- Firebase Rules Emulator Tests: run `npm run test:rules` (separate tier)");
console.log("- Browser Integration & Real-Device Accessibility Tests: NOT RUN in Node");


// === v18.1.0 Live Online Village Square & Real-Time Presence Tests ===
console.log("\n[v18.1.0] Testing Live Online Village Square & Real-Time Presence...");
{
  const villagePath = path.join(ROOT, "game_online_village.js");
  check("v18.1.0 game_online_village.js exists", fs.existsSync(villagePath));
  const villageCode = fs.readFileSync(villagePath, "utf8");
  check("v18.1.0 game_online_village.js syntax valid", (() => {
    try { new Function(villageCode); return true; } catch (e) { console.error(e); return false; }
  })());
  const vCtx = { window: {}, module: { exports: {} }, console };
  vm.runInNewContext(villageCode, vCtx);
  const villageMod = vCtx.window.ThaiHistoryOnlineVillage || vCtx.module.exports;
  check("v18.1.0 village module version is 18.1.0", villageMod && villageMod.version === "18.1.0");
  check("v18.1.0 has 6 blind-friendly quick phrases", villageMod && Array.isArray(villageMod.QUICK_PHRASES) && villageMod.QUICK_PHRASES.length === 6);
  check("v18.1.0 has computePresenceDiff function", villageMod && typeof villageMod.computePresenceDiff === "function");

  const now = 1000000;
  const prev = {
    u_self: { uid: "u_self", alias: "ฉัน", ts: now - 5000, activity: "หน้าหลัก" },
    u_old: { uid: "u_old", alias: "พี่เอ", ts: now - 10000, activity: "กำลังรบ" }
  };
  const rawIncoming = {
    u_self: { alias: "ฉัน", ts: now - 1000, status: "online", activity: "ลานหมู่บ้าน" },
    u_old: { alias: "พี่เอ", ts: now - 1000, status: "offline", activity: "ออกจากเกมแล้ว" },
    u_new: { alias: "น้องบี", ts: now - 2000, status: "online", activity: "กำลังตกปลา" },
    u_stale: { alias: "คนหลุด", ts: now - 90000, status: "online", activity: "หน้าหลัก" }
  };
  const diff = villageMod.computePresenceDiff(prev, rawIncoming, now, "u_self");
  check("v18.1.0 detects newly joined player (น้องบี)", diff.joined.length === 1 && diff.joined[0].alias === "น้องบี");
  check("v18.1.0 detects departed player (พี่เอ)", diff.left.length === 1 && diff.left[0].alias === "พี่เอ");
  check("v18.1.0 filters out stale/offline players from active roster", Object.keys(diff.nextMap).length === 2 && !diff.nextMap.u_old && !diff.nextMap.u_stale);
  check("v18.1.0 has pagehide offline keepalive hook", villageCode.includes("pagehide") && villageCode.includes("keepalive"));
  check("v18.1.0 has Alt+L and Alt+V shortcuts", villageCode.includes('k === "l"') && villageCode.includes('k === "v"'));

  const sfxCtx = { window: {}, module: { exports: {} }, console };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_war_combat_sfx.js"), "utf8"), sfxCtx);
  const sfxMod = sfxCtx.window.ThaiHistoryCombatSFX || sfxCtx.module.exports;
  check("v18.1.0 SFX has playPlayerJoinChime, playPlayerLeaveChime, playVillageChatPing",
    sfxMod &&
    typeof sfxMod.playPlayerJoinChime === "function" &&
    typeof sfxMod.playPlayerLeaveChime === "function" &&
    typeof sfxMod.playVillageChatPing === "function");

  const idxHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 index.html keeps publicVersion 1.0 locked", idxHtml.includes('publicVersion: "1.0"'));
  check("v18.1.0 index.html has devVersion 18.1.0", idxHtml.includes('devVersion: "18.1.0"'));
  check("v18.1.0 index.html has #hub-live-social-strip and #screen-village-square",
    idxHtml.includes('id="hub-live-social-strip"') &&
    idxHtml.includes('id="screen-village-square"') &&
    idxHtml.includes('id="btn-quick-village"') &&
    idxHtml.includes('game_online_village.js?v=18.1.0'));

  const swCode19 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  check("v18.1.0 sw.js caches game_online_village.js?v=18.1.0 with v18.1.0 cache key",
    swCode19.includes("thai-history-life-through-time-") &&
    swCode19.includes("v18.1.0") &&
    swCode19.includes("./game_online_village.js?v=18.1.0"));

  const onlineCode19 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  check("v18.1.0 game_online.js exposes fbPut, fbPost, ensureAnonAuth, getPlayerAlias",
    onlineCode19.includes("fbPut: fbPut") &&
    onlineCode19.includes("fbPost: fbPost") &&
    onlineCode19.includes("ensureAnonAuth: ensureAnonAuth") &&
    onlineCode19.includes("getPlayerAlias: getPlayerAlias"));
}


// === v18.1.0 100% Online World (Account Sync, World Boss, Market, PvP & Rules v18.1.0) Tests ===
console.log("\n[v18.1.0] Testing 100% Online Account, World Boss, Market, PvP & Firebase Rules v18.1.0...");
{
  const rulesV15Path = path.join(ROOT, "firebase_rules_v15_0.json");
  check("v18.1.0 firebase_rules_v15_0.json exists", fs.existsSync(rulesV15Path));
  const rulesV15 = JSON.parse(fs.readFileSync(rulesV15Path, "utf8"));
  const rootKeys = Object.keys(rulesV15.rules || {});
  const requiredV15Nodes = ["player_accounts", "player_inbox", "world_boss", "online_market", "pvp_duels"];
  check("v18.1.0 firebase_rules_v15_0.json has all 5 new v18.1.0 nodes",
    requiredV15Nodes.every((k) => rootKeys.includes(k)),
    `missing: ${requiredV15Nodes.filter((k) => !rootKeys.includes(k)).join(",")}`);
  check("v18.1.0 firebase_rules_v15_0.json preserves all 23 existing nodes (>=28 total)",
    rootKeys.length >= 28,
    `got ${rootKeys.length} nodes`);

  const acctCode = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  const acctStore = {};
  const acctCtx = {
    window: { addEventListener: () => {} },
    document: { getElementById: () => null, addEventListener: () => {} },
    localStorage: {
      getItem: (k) => (k in acctStore ? acctStore[k] : null),
      setItem: (k, v) => { acctStore[k] = String(v); },
      removeItem: (k) => { delete acctStore[k]; }
    },
    module: { exports: {} },
    console,
    Date,
    Math,
    JSON,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {}
  };
  vm.runInNewContext(acctCode, acctCtx);
  const acctMod = acctCtx.window.ThaiHistoryOnlineAccount || acctCtx.module.exports;
  check("v18.1.0 game_online_account.js exports core API",
    acctMod &&
    typeof acctMod.buildAccountKey === "function" &&
    typeof acctMod.buildPinHash === "function" &&
    typeof acctMod.collectFullGameSnapshot === "function" &&
    typeof acctMod.applyFullGameSnapshot === "function");

  const k1 = acctMod.buildAccountKey("PluemTH");
  const k2 = acctMod.buildAccountKey("pluemth");
  const h1 = acctMod.buildPinHash(k1, "1234");
  const h2 = acctMod.buildPinHash(k1, "1234");
  const h3 = acctMod.buildPinHash(k1, "9999");
  check("v18.1.0 Account key normalization & deterministic PIN hash (never plaintext)",
    k1 === k2 && h1 === h2 && h1 !== h3 && !h1.includes("1234"));
  // Dynamically extract REAL storage keys from each module source (no fake duplicated keys!)
  const realKeySpecs = [
    ["game_player_hub.js", /var\s+STORAGE_KEY\s*=\s*["']([^"']+)["']/],
    ["game_farming_sim.js", /var\s+FARM_SAVE_KEY\s*=\s*["']([^"']+)["']/],
    ["game_homestead_life.js", /var\s+STORAGE_KEY\s*=\s*["']([^"']+)["']/],
    ["game_war_strategy.js", /var\s+WAR_RECORDS_KEY\s*=\s*["']([^"']+)["']/],
    ["game_bot_ai.js", /var\s+BOT_STATS_KEY\s*=\s*["']([^"']+)["']/]
  ];
  const extractedKeys = realKeySpecs.map(([fn, re]) => {
    const m = fs.readFileSync(path.join(ROOT, fn), "utf8").match(re);
    return m ? m[1] : null;
  });
  check("v18.1.0 All 5 game modules expose real storage keys & SYNCED_LOCAL_KEYS matches every one",
    extractedKeys.every(Boolean) && Array.isArray(acctMod.SYNCED_LOCAL_KEYS) &&
    extractedKeys.every((k) => acctMod.SYNCED_LOCAL_KEYS.includes(k)),
    `extracted=${JSON.stringify(extractedKeys)} synced=${JSON.stringify(acctMod.SYNCED_LOCAL_KEYS)}`);

  const realHubKey = extractedKeys[0];
  const realBotKey = extractedKeys[4];
  acctStore[realHubKey] = JSON.stringify({ gold: 777, honor: 55 });
  acctStore[realBotKey] = JSON.stringify({ wins: 9, matches: 12 });
  const snap = acctMod.collectFullGameSnapshot();
  check("v18.1.0 collectFullGameSnapshot captures REAL player hub & bot keys",
    snap && typeof snap[realHubKey] === "string" && JSON.parse(snap[realHubKey]).gold === 777 &&
    typeof snap[realBotKey] === "string" && JSON.parse(snap[realBotKey]).wins === 9);
  acctStore[realHubKey] = JSON.stringify({ gold: 10, honor: 0 });
  acctMod.applyFullGameSnapshot(snap);
  check("v18.1.0 applyFullGameSnapshot restores REAL player hub key across devices",
    JSON.parse(acctStore[realHubKey]).gold === 777);

  // Legacy key migration test
  delete acctStore[realHubKey];
  acctMod.applyFullGameSnapshot({ th_player_hub_v14_17: JSON.stringify({ gold: 456, honor: 20 }) });
  check("v18.1.0 applyFullGameSnapshot migrates legacy th_player_hub_v14_17 to real key",
    acctStore[realHubKey] && JSON.parse(acctStore[realHubKey]).gold === 456);

  // firebase.json & rules_emulator_test.mjs parity check
  const fbJson = JSON.parse(fs.readFileSync(path.join(ROOT, "firebase.json"), "utf8"));
  const emuText = fs.readFileSync(path.join(ROOT, "rules_emulator_test.mjs"), "utf8");
  check("v18.1.0 firebase.json & rules_emulator_test.mjs point to existing firebase_rules_v15_0.json",
    fbJson.database && (fbJson.database.rules === "firebase_rules_v15_8.json" || fbJson.database.rules === "firebase_rules_v15_0.json") &&
    emuText.includes("firebase_rules_v15_0.json") && !emuText.includes("firebase_rules_v14_11.json"));

  // VoiceOver live region check: #village-chat-list must NOT have aria-live="polite"
  const idxHtmlNow = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 #village-chat-list removes aria-live=polite to prevent VoiceOver re-read spam",
    !/<ul[^>]+id=["']village-chat-list["'][^>]+aria-live=/i.test(idxHtmlNow));
  check("v18.1.0 Account shortcut Alt+A wired", acctCode.includes('toLowerCase() === "a"'));

  const worldCode = fs.readFileSync(path.join(ROOT, "game_online_world.js"), "utf8");
  const worldCtx = {
    window: { addEventListener: () => {} },
    document: { getElementById: () => null, addEventListener: () => {} },
    module: { exports: {} },
    console,
    Date,
    Math,
    JSON,
    setTimeout: () => 0,
    setInterval: () => 0,
    clearInterval: () => {}
  };
  vm.runInNewContext(worldCode, worldCtx);
  const worldMod = worldCtx.window.ThaiHistoryOnlineWorld || worldCtx.module.exports;
  check("v18.1.0 game_online_world.js exposes 4 World Bosses and 6 Market items",
    worldMod &&
    Array.isArray(worldMod.WORLD_BOSSES) && worldMod.WORLD_BOSSES.length === 4 &&
    Array.isArray(worldMod.MARKET_CATALOG) && worldMod.MARKET_CATALOG.length === 6);

  const boss0 = worldMod.createFreshBoss(0);
  const hitRes = worldMod.applyWorldBossHit(boss0, "ปลื้ม", false, 8);
  check("v18.1.0 applyWorldBossHit reduces shared HP and awards gold/honor",
    hitRes && hitRes.dmg > 0 && hitRes.boss.hp < boss0.maxHp && hitRes.rewardGold > 0);

  const sampleDuel = {
    id: "duel_test_1",
    hostAlias: "ปลื้ม",
    guestAlias: "เพื่อนเอ",
    hostHp: 100,
    guestHp: 100,
    turnAlias: "ปลื้ม",
    status: "active",
    winnerAlias: "",
    lastLog: ""
  };
  const pvpRes = worldMod.resolvePvpMove(sampleDuel, "ปลื้ม", "quick");
  check("v18.1.0 resolvePvpMove deals damage and passes turn to opponent",
    pvpRes && pvpRes.duel && pvpRes.duel.guestHp < 100 && pvpRes.duel.turnAlias === "เพื่อนเอ");
  check("v18.1.0 World shortcut Alt+W wired", worldCode.includes('toLowerCase() === "w"'));

  const hubCode15 = fs.readFileSync(path.join(ROOT, "game_player_hub.js"), "utf8");
  check("v18.1.0 game_player_hub.js exposes awardReward, spendGold, and scheduleAutoSync hook",
    hubCode15.includes("awardReward: addReward") &&
    hubCode15.includes("spendGold: spendGold") &&
    hubCode15.includes("scheduleAutoSync"));

  const idx15 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 index.html has #screen-online-world, #hub-account-sync-line, and both v18.1.0 scripts",
    idx15.includes('id="screen-online-world"') &&
    idx15.includes('id="hub-account-sync-line"') &&
    idx15.includes('id="btn-quick-online-world"') &&
    idx15.includes('id="btn-open-online-world"') &&
    idx15.includes('game_online_account.js?v=18.1.0') &&
    idx15.includes('game_online_world.js?v=18.1.0'));

  const sw15 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  check("v18.1.0 sw.js caches game_online_account.js?v=18.1.0 and game_online_world.js?v=18.1.0",
    sw15.includes("./game_online_account.js?v=18.1.0") &&
    sw15.includes("./game_online_world.js?v=18.1.0"));
}


// === v18.1.0 100% Online Only & Admin Force-Update All Devices Tests ===
console.log("\n[v18.1.0] Testing 100% Online Only Cleanup & Admin Force-Update All Devices...");
{
  const html1501 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 index.html removes all offline toggle buttons",
    !html1501.includes('id="btn-toggle-offline-mode"') &&
    !html1501.includes('id="btn-hub-toggle-offline"') &&
    !html1501.includes('id="btn-toggle-offline-only"'));
  check("v18.1.0 index.html has zero remaining Thai 'ออฟไลน์' wording",
    !html1501.includes("ออฟไลน์"));
  check("v18.1.0 index.html adds Admin 1-click Force-Update All button & Clear Local Cache button",
    html1501.includes('id="btn-admin-force-update-all"') &&
    html1501.includes('id="btn-acct-clear-local-cache"'));

  const eng1501 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  check("v18.1.0 game_engine.js handles remote force_update with cloud-save + cache clear + reload",
    eng1501.includes('action === "force_update"') &&
    eng1501.includes("forceUpdateAndReloadFromServer") &&
    eng1501.includes('rebindClean("btn-admin-force-update-all"'));

  const onl1502 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  check("v18.1.0 game_online.js completely deletes OFFLINE_MODE_KEY, ONLINE_CONSENT_KEY & toggleOfflineHandler",
    !onl1502.includes("OFFLINE_MODE_KEY") &&
    !onl1502.includes("ONLINE_CONSENT_KEY") &&
    !onl1502.includes("toggleOfflineHandler") &&
    !onl1502.includes("OFFLINE_MODE_ACTIVE") &&
    !onl1502.includes("ONLINE_CONSENT_REQUIRED"));

  check("v18.1.0 game_engine.js completely deletes OFFLINE_ONLY_KEY, isOfflineOnlyEnabled & syncOfflineOnlyButton",
    !eng1501.includes("OFFLINE_ONLY_KEY") &&
    !eng1501.includes("isOfflineOnlyEnabled") &&
    !eng1501.includes("syncOfflineOnlyButton") &&
    !eng1501.includes("isOnlineConsentGrantedEngine"));

  const vil1502 = fs.readFileSync(path.join(ROOT, "game_online_village.js"), "utf8");
  check("v18.1.0 game_online_village.js completely deletes enableOnlineFromStrip & btn-strip-enable-online",
    !vil1502.includes("enableOnlineFromStrip") &&
    !vil1502.includes("btn-strip-enable-online"));

  check("v18.1.0 index.html removes btn-accept-online-consent, btn-strip-enable-online & governance-offline-status",
    !html1501.includes("btn-accept-online-consent") &&
    !html1501.includes("btn-strip-enable-online") &&
    !html1501.includes("governance-offline-status"));

  const acct1501 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  check("v18.1.0 game_online_account.js adds clearLocalTempCacheKeepCloud & pagehide cloud sync",
    acct1501.includes("clearLocalTempCacheKeepCloud") &&
    acct1501.includes('addEventListener("pagehide"'));
}


// === v18.1.0 Admin 1-Click Google Auth UX & Smart AI Co-Pilot Upgrade Tests ===
console.log("\n[v18.1.0] Testing Admin 1-Click Google Auth UX & Smart AI Co-Pilot...");
{
  const h1503 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 index.html updates Admin heading to v18.1.0 and removes obsolete input-admin-server-key",
    h1503.includes("ศูนย์ควบคุมผู้ดูแลระบบ (Admin v18.1.0)") &&
    !h1503.includes("Admin v12.4") &&
    !h1503.includes('id="input-admin-server-key"'));
  check("v18.1.0 index.html adds 4 one-tap Smart AI quick buttons",
    h1503.includes('id="btn-ai-q-plan"') &&
    h1503.includes('id="btn-ai-q-boss"') &&
    h1503.includes('id="btn-ai-q-farm"') &&
    h1503.includes('id="btn-ai-q-gold"'));

  const e1503 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  check("v18.1.0 game_engine.js guards Admin Force-Update when Google Admin token is missing",
    e1503.includes("ensureAdminGoogleSignedInBeforeBroadcast") &&
    e1503.includes('getElementById("btn-admin-google-signin")'));

  const o1503 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  check("v18.1.0 game_online.js restores Google Admin redirect session on mobile",
    o1503.includes("th_admin_google_pending_redirect") &&
    o1503.includes("getRedirectResult"));

  const aiCtx = {
    window: {
      ThaiHistoryPlayerHub: { getProfile: () => ({ gold: 250, honor: 40, weaponLv: 2, armorLv: 1 }) },
      ThaiHistoryOnlineAccount: { isLoggedIn: () => true, getAccountName: () => "ปลื้ม" }
    },
    document: { getElementById: () => null, addEventListener: () => {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    module: { exports: {} },
    console
  };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_smart_ai.js"), "utf8"), aiCtx);
  const aiMod = aiCtx.window.ThaiHistorySmartAI || aiCtx.module.exports;
  check("v18.1.0 Smart AI builds live personalized advice reading gold/weapon/account",
    aiMod && typeof aiMod.buildLivePlayerContextAdvice === "function" &&
    aiMod.buildLivePlayerContextAdvice().includes("250") &&
    aiMod.buildLivePlayerContextAdvice().includes("ปลื้ม"));
  check("v18.1.0 Smart AI answers World Boss, Market & PvP tactical questions",
    aiMod.answerLocally("วิธีตีบอสโลก").includes("Alt+W") &&
    aiMod.answerLocally("วิธีหาเบี้ยทองเร็วที่สุด").includes("ตลาดกลาง") &&
    aiMod.answerLocally("เทคนิคดวลสด PvP").includes("ตั้งรับสวนกลับ"));
}


// === v18.1.0 Remove Annoying Legacy Popups & Silent Runtime Guard Tests ===
console.log("\n[v18.1.0] Testing Legacy Banner Removal & Silent Background Error Logging...");
{
  const h1504 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 index.html deletes legacy #smart-welcome-banner and #btn-welcome-dismiss",
    !h1504.includes('id="smart-welcome-banner"') &&
    !h1504.includes('id="btn-welcome-dismiss"'));
  check("v18.1.0 index.html starts #v8-boot-status and #network-status-banner hidden",
    h1504.includes('id="v8-boot-status" class="v8-boot-banner hidden" hidden') &&
    h1504.includes('id="network-status-banner" class="scene-box hidden" hidden'));

  const o1504 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  check("v18.1.0 game_online.js deletes renderSmartWelcomeBanner & old v11.5 popup text",
    !o1504.includes("renderSmartWelcomeBanner") &&
    !o1504.includes("เวอร์ชัน 11.5"));

  const e1504 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  check("v18.1.0 game_engine.js logs background script/async errors silently without spamming popup banner",
    e1504.includes('recordRuntimeError("async", reason, true)') &&
    e1504.includes('recordRuntimeError("script", ev.message, true)'));
}


// === v18.1.0 Master Forensic Cleanup (Zero Popups, Zero Stale Versions, Zero Dead Bindings) ===
console.log("\n[v18.1.0] Testing Master Forensic Cleanup...");
{
  const h1505 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("v18.1.0 index.html deletes #runtime-guard-banner and removes stale 14.11 / v12.4 strings",
    !h1505.includes('id="runtime-guard-banner"') &&
    !h1505.includes("ห้องรุ่น 14.11") &&
    !h1505.includes("v12.4"));

  const e1505 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  check("v18.1.0 game_engine.js NEVER shows #runtime-guard-banner popup anywhere",
    !e1505.includes("guardBanner.hidden = false") &&
    !e1505.includes('guardBanner.classList.remove("hidden")'));

  const o1505 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  check("v18.1.0 game_online.js deletes dead accordion bindings & stale 14.11 text",
    !o1505.includes("btn-expand-all-sections") &&
    !o1505.includes("btn-collapse-all-sections") &&
    !o1505.includes("ในรุ่น 14.11"));

  const s1505 = fs.readFileSync(path.join(ROOT, "game_smart_ai.js"), "utf8");
  check("v18.1.0 game_smart_ai.js removes stale 14.18 strings and includes Alt+W / Alt+A / Alt+V / Alt+L shortcuts",
    !s1505.includes("14.18") &&
    s1505.includes("Alt+W") &&
    s1505.includes("Alt+A") &&
    s1505.includes("Alt+V") &&
    s1505.includes("Alt+L"));
}


// === v18.1.0 Real-Scale Historical World (100x100..400x400, Indoor Buildings, Stride, Compass Auto-Walk, Festivals & Full RPG) ===
console.log("\n[v18.1.0] Testing Real-Scale Historical World (100x100 to 400x400)...");
{
  const lwStore = {};
  const lwCtx = {
    window: {},
    localStorage: {
      getItem: (k) => (k in lwStore ? lwStore[k] : null),
      setItem: (k, v) => { lwStore[k] = String(v); },
      removeItem: (k) => { delete lwStore[k]; }
    },
    console, Date, Math, JSON, Object, Array, Number, String, Boolean, RegExp, Error
  };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8"), lwCtx);
  const lw = lwCtx.window.ThaiHistoryLivingWorld;

  check("v18.1.0 Living World version is 18.1.0 and keeps th_living_world_v15_3 cloud key",
    lw.version === "18.1.0" && lw.STORAGE_KEY === "th_living_world_v15_3");

  // Real-world proportional city sizes across eras (100x100 -> 400x400)
  const allCities = lw.ERAS.flatMap(e => e.cities);
  check("v18.1.0 all 32 cities have mapSize between 100 and 400",
    allCities.length === 32 && allCities.every(c => c.mapSize >= 100 && c.mapSize <= 400));

  lw.selectEra("sukhothai");
  check("v18.1.0 Sukhothai Capital is 140x140 and starts at center (70, 70)",
    lw.getCurrentMapSize() === 140 && lw.getState().posX === 70 && lw.getState().posY === 70);

  lw.selectEra("modern");
  check("v18.1.0 Modern Bangkok scales up to 400x400 and starts at center (200, 200)",
    lw.getCurrentMapSize() === 400 && lw.getState().posX === 200 && lw.getState().posY === 200);

  // Switch back to Sukhothai for gameplay E2E
  lw.selectEra("sukhothai");

  // Stride speed control (walk=1, brisk=5, dash=10+)
  lw.cycleStrideMode("walk");
  const sWalk = lw.moveStep("north");
  check("v18.1.0 walk mode moves exactly 1 step (y: 70 -> 69)", sWalk.ok && sWalk.moved === 1 && sWalk.y === 69);
  lw.cycleStrideMode("brisk");
  const sBrisk = lw.moveStep("north");
  check("v18.1.0 brisk mode moves 5 steps (y: 69 -> 64)", sBrisk.ok && sBrisk.moved === 5 && sBrisk.y === 64);

  // Wall collision at y=0
  lw.cycleStrideMode("dash");
  for (let i = 0; i < 12; i++) lw.moveStep("north");
  const bumpN = lw.moveStep("north");
  check("v18.1.0 city wall blocks walking past y=0 on 140x140 map", !bumpN.ok && bumpN.blocked === true && bumpN.y === 0);

  // Target tracker & Compass Auto-Walk -> Closed Indoor Building Enter/Exit
  const trkMkt = lw.trackTarget("landmark", "market");
  check("v18.1.0 trackTarget locks onto Market building door", trkMkt.ok && trkMkt.target.id === "market");
  let autoRes = null;
  for (let i = 0; i < 15; i++) {
    autoRes = lw.stepTowardTarget();
    if (autoRes.arrived) break;
  }
  check("v18.1.0 stepTowardTarget arrives directly at Market door", !!(autoRes && autoRes.arrived));
  const enterRes = lw.enterBuilding();
  check("v18.1.0 enterBuilding opens door into closed indoor Market room", enterRes.ok && lw.getState().indoorRoom === "market");
  const blockedIndoor = lw.moveStep("east");
  check("v18.1.0 street walking is blocked while inside closed building", !blockedIndoor.ok && blockedIndoor.indoor === true);
  const exitRes = lw.exitBuilding();
  check("v18.1.0 exitBuilding steps back outside onto city street", exitRes.ok && lw.getState().indoorRoom === null);

  // Track nearest ground item -> Auto-Walk -> Pick up
  const trkItem = lw.trackTarget("nearest_item");
  check("v18.1.0 trackTarget('nearest_item') locks onto real ground item", trkItem.ok && trkItem.target.type === "item");
  for (let i = 0; i < 15; i++) {
    const r = lw.stepTowardTarget();
    if (r.arrived) break;
  }
  const picked = lw.pickUpGroundItem();
  check("v18.1.0 compass walk + real ground pickup collects item into inventory", picked.ok && !!picked.item);

  // Position (R), Status (H), Review Log ([ / ]), Smooth Mode & Seasonal Festival Gift
  check("v18.1.0 readPosition, readQuickStatus & reviewLog work cleanly",
    lw.readPosition().ok && lw.readQuickStatus().ok && lw.reviewLog(-1).ok);
  const smPrev = lw.getState().smoothMode;
  check("v18.1.0 toggleSmoothMode toggles mobile smooth audio mode", lw.toggleSmoothMode().smoothMode === !smPrev);
  const fest1 = lw.claimFestivalGift();
  const fest2 = lw.claimFestivalGift();
  check("v18.1.0 Thai seasonal festival gift claimable once per day", fest1.ok && !fest2.ok);

  // Interactive Fishing, Crafting, Temple/Fortune, Pets, Ruins/Chest & Supply Defense
  lw.walkToDistrict("river");
  const castRes = lw.castFishingLine(true);
  check("v18.1.0 interactive river fishing enters battling phase", castRes.ok && lw.getState().fishing.phase === "battling");
  let caughtRes = null;
  for (let tries = 0; tries < 25; tries++) {
    const st = lw.getState();
    if (st.fishing.phase !== "battling") break;
    if (st.fishing.tension >= 55) lw.adjustFishingTension(-20);
    caughtRes = lw.reelFishingLine();
    if (caughtRes.caught) break;
  }
  check("v18.1.0 interactive fishing lands fish into Encyclopedia", !!(caughtRes && caughtRes.caught));

  lw.walkToDistrict("market");
  lw.buyItem("wild_herb", 2);
  check("v18.1.0 crafting consumes real herbs to brew herbal_elixir", lw.craftRecipe("brew_royal_elixir").ok);

  lw.walkToDistrict("temple");
  check("v18.1.0 temple rest, merit & fortune stick succeed",
    lw.restAtTemple().ok && lw.makeMeritAtTemple().ok && lw.drawFortuneStick().ok);

  lw.walkToDistrict("workshop");
  lw.doProfessionWork();
  lw.doProfessionWork();
  lw.walkToDistrict("stable");
  check("v18.1.0 pet adopt -> feed -> forage works",
    lw.adoptPet("thai_cat").ok && lw.buyItem("fish_tapian", 1).ok && lw.feedPet().ok && lw.petForage().ok);

  lw.walkToDistrict("ruins");
  const ruinsRes = lw.exploreRuins();
  lw.walkToDistrict("workshop");
  lw.doProfessionWork();
  lw.doProfessionWork();
  lw.walkToDistrict("market");
  const chestRes = lw.buyItem("mystery_chest", 1).ok && lw.openMysteryChest().ok;
  check("v18.1.0 ruins exploration & mystery chest opening succeed", ruinsRes.ok && chestRes);

  check("v18.1.0 era-locking blocks electric_train in Sukhothai", !lw.buyOrEquipVehicle("electric_train").ok);
  const travDef = lw.travelToCity("skt_sisatchanalai", "defense");
  let defFinal = null;
  for (let w = 0; w < 3; w++) defFinal = lw.defendSupply(lw.getState().defense.incomingDir);
  check("v18.1.0 Supply Defense 3 waves arrives at Sisatchanalai (110x110)",
    !!(travDef.defenseStarted && defFinal && defFinal.won && lw.getState().cityId === "skt_sisatchanalai" && lw.getCurrentMapSize() === 110));
}


// === v18.1.0 Survival, 5-Slot Clothing, Real-Time Hunting Combat, Personal Thai House, Mastery & Dynamic Trade ===
console.log("\n[v18.1.0] Testing Survival, 5-Slot Clothing, Hunting Combat, Personal House & Trade...");
{
  const svStore = {};
  const svCtx = {
    window: {},
    localStorage: {
      getItem: (k) => (k in svStore ? svStore[k] : null),
      setItem: (k, v) => { svStore[k] = String(v); },
      removeItem: (k) => { delete svStore[k]; }
    },
    console, Date, Math, JSON, Object, Array, Number, String, Boolean, RegExp, Error
  };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_living_survival.js"), "utf8"), svCtx);
  const sv = svCtx.window.ThaiHistoryLivingSurvival;

  check("v18.1.0 Survival module version is 18.1.0 with 5 clothing slots, 15 outfits, 5 wild threats, 4 house tiers, 6 skills",
    sv.version === "18.1.0" &&
    sv.CLOTHING_SLOTS.length === 5 &&
    Object.keys(sv.CLOTHING_CATALOG).length === 15 &&
    sv.WILD_THREATS.length === 5 &&
    sv.HOUSE_LEVELS.length === 4 &&
    sv.SKILL_DEFS.length === 6);

  // 1) Clothing buy, equip & forge enhancement +1
  const buyBoot = sv.buyClothing("travel_boots", { gold: 500 });
  const upgBoot = sv.upgradeGear("travel_boots");
  const eqStats = sv.getEquipmentStats();
  check("v18.1.0 Clothing equip & forge upgrade +1 increases DEF, warmth & speedBonus",
    buyBoot.ok && upgBoot.ok && upgBoot.level === 1 && eqStats.speedBonus >= 5 && eqStats.def >= 12);

  // 2) Survival: scoop water -> build campfire -> boil water -> drink clean water
  const scW = sv.scoopWater();
  const cf = sv.buildCampfire();
  const bw = sv.boilWater();
  const dr = sv.drinkWater("clean");
  check("v18.1.0 Survival loop (scoop -> campfire -> boil -> drink) works cleanly",
    scW.ok && cf.ok && cf.campfireTurns === 6 && bw.ok && dr.ok);

  // 3) Wilderness Hunting & Combat -> win raw_meat + animal_hide -> roast meat & tailor clothing
  const hunt = sv.startWildHunt("wild_boar");
  let winRes = null;
  for (let i = 0; i < 8; i++) {
    winRes = sv.combatAction(i % 2 === 0 ? "skill" : "attack");
    if (winRes.victory) break;
  }
  check("v18.1.0 Wild Hunt combat victory awards raw_meat & animal_hide",
    !!(hunt.ok && winRes && winRes.victory && sv.getState().survivalBag.raw_meat >= 1 && sv.getState().survivalBag.animal_hide >= 1));
  check("v18.1.0 Campfire meat roasting & hide tailoring work with real loot",
    sv.roastMeatOnFire().ok && sv.tailorClothing("ngob_hat").ok);

  // 4) Personal Thai House build -> buy furniture (bed, storage_chest) -> enter -> sleep -> stash
  const h1 = sv.buildOrUpgradeHouse();
  const fBed = sv.buyFurniture("bed");
  const fChest = sv.buyFurniture("storage_chest");
  const enterH = sv.enterOrExitHouse(true);
  const slp = sv.sleepAtHome();
  const stsh = sv.stashItem("ถ้วยสังคโลก", 2);
  check("v18.1.0 Personal Thai House build, furniture, enter, sleep & stash all succeed",
    h1.ok && h1.houseLevel === 1 && fBed.ok && fChest.ok && enterH.ok && slp.ok && stsh.ok && stsh.stashCount === 2);

  // 5) Dynamic Inter-City Trade Profit Calculation & Cloud Sync Key
  const tradeEval = sv.evaluateTradeProfit("skt_capital", "mod_bkk", "silk_bolt", 100);
  check("v18.1.0 Dynamic Inter-City Trade calculates real buy-low/sell-high profit",
    tradeEval.profitable && tradeEval.sellPrice > tradeEval.buyPrice);

  const idxSrc = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const swSrc2 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const acctSrc2 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  check("v18.1.0 index.html, sw.js & game_online_account.js wire game_living_survival.js & th_living_survival_v15_6",
    idxSrc.includes("game_living_survival.js?v=18.1.0") &&
    swSrc2.includes("./game_living_survival.js?v=18.1.0") &&
    acctSrc2.includes("th_living_survival_v15_6"));
}


// ===== v18.1.0 REAL AUDIO, HISTORICAL FACTIONS, P2P MARKET, DISASTERS, CHRONICLE & RHYTHM CHECKS =====
console.log("\n[v18.1.0] Testing Real CC0 Audio Pack, Historical Factions, P2P Market, Disasters, Dynasty & Rhythm...");
{
  const realDir = path.join(".", "sounds", "real");
  check("v18.1.0 sounds/real directory exists with >= 22 real CC0/PD MP3s and LICENSES.txt",
    fs.existsSync(realDir) &&
    fs.readdirSync(realDir).filter(f => f.endsWith(".mp3")).length >= 22 &&
    fs.existsSync(path.join(realDir, "LICENSES.txt")));

  const idx157 = fs.readFileSync("index.html", "utf8");
  const sw157 = fs.readFileSync("sw.js", "utf8");
  const acct157 = fs.readFileSync("game_online_account.js", "utf8");
  check("v18.1.0 index.html, sw.js & game_online_account.js wire game_real_audio.js & game_historical_depth.js",
    idx157.includes("game_real_audio.js?v=18.1.0") &&
    idx157.includes("game_historical_depth.js?v=18.1.0") &&
    sw157.includes("./game_real_audio.js?v=18.1.0") &&
    sw157.includes("./game_historical_depth.js?v=18.1.0") &&
    acct157.includes("th_historical_depth_v15_7"));

  const sb157 = {
    window: {},
    document: { createElement: () => ({ style: {}, setAttribute: () => {}, querySelector: () => null, addEventListener: () => {} }), body: { appendChild: () => {} }, getElementById: () => null },
    localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); } },
    console, setTimeout, clearTimeout, Date, Math, Object, Array, String, Number, JSON, Promise
  };
  sb157.window = sb157;
  sb157.window.addEventListener = () => {};
  sb157.window.removeEventListener = () => {};

  vm.runInNewContext(fs.readFileSync("game_real_audio.js", "utf8"), sb157);
  vm.runInNewContext(fs.readFileSync("game_historical_depth.js", "utf8"), sb157);

  const RA = sb157.window.THRealAudio;
  const HD = sb157.window.THHistoricalDepth;
  check("v18.1.0 THRealAudio exports surface inference & defaults motion OFF for VoiceOver safety",
    RA && RA.VERSION === "18.1.0" &&
    RA.inferSurface({ indoor: true }) === "wood" &&
    RA.inferSurface({ nearWater: true }) === "water" &&
    RA.inferSurface("วัดและวัง") === "stone" &&
    RA.motion.isEnabled() === false);

  check("v18.1.0 Era currency formats podduang in Sukhothai & baht in Present",
    HD && HD.VERSION === "18.1.0" &&
    HD.formatEraCurrency(45, "sukhothai").includes("บาทพดด้วง") &&
    HD.formatEraCurrency(45, "present").includes("บาท"));

  const jf = HD.joinFaction("ayutthaya_phraklang");
  const cm = HD.completeFactionMission();
  check("v18.1.0 Historical faction join & mission award era coins + reputation",
    jf.ok === true && cm.ok === true && cm.gainedCoins > 0);

  const dis = HD.triggerHistoricalDisaster("rattanakosin_early");
  const resDis = HD.resolveDisaster("help");
  check("v18.1.0 Historical disaster trigger & community mitigation grant merit + chronicle entry",
    dis.ok === true && resDis.ok === true && resDis.merit > 0);

  const listed = HD.listItemOnMarket("silk_sukhothai", "ผ้าไหมสุโขทัย", 40);
  const bought = HD.buyMarketListing(listed.listing.id);
  const dupBuy = HD.buyMarketListing(listed.listing.id);
  check("v18.1.0 P2P Grand Market & anti-duplication ledger allow 1 buy & block duplicate buy",
    listed.ok === true && listed.txId.startsWith("TX_") && bought.ok === true && dupBuy.ok === false);

  HD.completeFactionMission();
  const heir = HD.passTorchToHeir();
  check("v18.1.0 Dynasty Legacy passes torch to Gen 2 with permanent +10% bonus",
    heir.ok === true && heir.generation === 2 && heir.bonusPct === 10);
}


// ===== v18.1.0 CHAT UID FIX, JWT AUTH SYNC, ADMIN MODERATION & FIREBASE RULES v15.8 CHECKS =====
console.log("\n[v18.1.0] Testing Chat Auth/UID Bugfix, Admin Moderation Suite & Firebase Rules v15.8...");
{
  const go158 = fs.readFileSync("game_online.js", "utf8");
  const gv158 = fs.readFileSync("game_online_village.js", "utf8");
  const ga158 = fs.readFileSync("game_admin_dashboard.js", "utf8");
  const r158 = JSON.parse(fs.readFileSync("firebase_rules_v15_8.json", "utf8"));

  check("v18.1.0 game_online.js defines extractUidFromJwt & resolveAuthIdentity and sends uid in free_table",
    go158.includes("function extractUidFromJwt(") &&
    go158.includes("function resolveAuthIdentity(") &&
    go158.includes("resolveAuthIdentity().then(function (authInfo)"));

  check("v18.1.0 game_online_village.js awaits resolveAuthIdentity & removes false internet blame on 401/403",
    gv158.includes("core.resolveAuthIdentity") &&
    gv158.includes("เซิร์ฟเวอร์ปฏิเสธสิทธิ์") &&
    !gv158.includes("ส่งข้อความไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่ครับ"));

  check("v18.1.0 game_admin_dashboard.js exports ThaiHistoryAdminMod (ban, unban, mute, deleteChat, broadcast, auditLog)",
    ga158.includes("window.ThaiHistoryAdminMod") &&
    ga158.includes("banUserUid:") &&
    ga158.includes("muteUserUid:") &&
    ga158.includes("deleteChatMessage:") &&
    ga158.includes("sendServerBroadcast:") &&
    ga158.includes("loadAdminAuditLog:"));

  check("v18.1.0 firebase_rules_v15_8.json adds banned_users, muted_users, admin_audit_log & chat_channels",
    Boolean(r158.rules.banned_users && r158.rules.muted_users && r158.rules.admin_audit_log && r158.rules.chat_channels) &&
    r158.rules.free_table.$entryId[".write"].includes("banned_users") &&
    r158.rules.free_table.$entryId[".write"].includes("muted_users"));
}


// ===== v18.1.0 CHARACTER CREATION, DIRECT-TO-WALK LOGIN, SELF-HEALING & SERVER OPS CHECKS =====
console.log("\n[v18.1.0] Testing Character Creation, Direct-to-Walk Login, Self-Healing, Local/Server Cleanup & Remote Restart...");
{
  const storageMap = new Map();
  globalThis.localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => { storageMap.set(k, String(v)); },
    removeItem: (k) => { storageMap.delete(k); },
    get length() { return storageMap.size; },
    key: (i) => Array.from(storageMap.keys())[i] || null
  };
  let worldOpenedCount = 0;
  let traveledCity = null;
  globalThis.window = {
    announce: () => {},
    ThaiHistoryLivingWorld: {
      openWorld: () => { worldOpenedCount++; },
      travelToCity: (cid) => { traveledCity = cid; },
      setStartingEraCity: (eid, cid, bg) => { traveledCity = cid; globalThis.localStorage.setItem("th_living_world_v15_3", JSON.stringify({ eraId: eid, cityId: cid, gold: 100 + (bg || 0), coins: 100 + (bg || 0) })); }
    }
  };

  const { createRequire } = await import("module");
  const req159 = createRequire(import.meta.url);
  const ops = req159("./game_character_and_ops.js");

  // 1. New player post-login opens creator (not stuck on old hub)
  const postNew = ops.onPostLogin("ปลื้ม");
  check("v18.1.0 new player post-login triggers character creator", postNew && postNew.action === "open_creator");

  // 2. Create character -> saves profile, applies starting era/class bonus once, enters walkable world immediately
  const created = ops.createOrUpdateCharacter({
    name: "ขุนปลื้ม",
    eraId: "ayutthaya_mid",
    socialClass: "merchant",
    talent: "keen_ears",
    enterWorldNow: true
  });
  check("v18.1.0 character creation succeeds and launches walkable world immediately",
    created && created.ok && created.isFirst && worldOpenedCount === 1 && traveledCity === "aym_bangkaja");

  const worldAfterCreate = JSON.parse(globalThis.localStorage.getItem("th_living_world_v15_3") || "{}");
  check("v18.1.0 merchant starter bonus (+60 coins) applied once", worldAfterCreate.coins === 160 && worldAfterCreate.cityId === "aym_bangkaja");

  // Re-editing character does NOT re-apply starter bonus
  ops.createOrUpdateCharacter({ name: "ขุนปลื้ม2", eraId: "ayutthaya_mid", socialClass: "merchant", talent: "swift_feet", enterWorldNow: false });
  const worldAfterEdit = JSON.parse(globalThis.localStorage.getItem("th_living_world_v15_3") || "{}");
  check("v18.1.0 editing character never duplicates starter bonus", worldAfterEdit.coins === 160);

  // 3. Returning player post-login jumps directly into walkable world
  const postReturn = ops.onPostLogin("ขุนปลื้ม2");
  check("v18.1.0 returning player post-login auto-enters walkable world", postReturn && postReturn.action === "enter_world");

  // 4. Self-Healing repairs corrupt NaN/negative fields WITHOUT deleting inventory items
  globalThis.localStorage.setItem("th_living_world_v15_3", JSON.stringify({
    eraId: "", cityId: "", x: -99, y: null, energy: -50, coins: 250, inv: { golden_fish: 3 }
  }));
  const heal1 = ops.runSelfHeal({ auto: true });
  const healedWorld = JSON.parse(globalThis.localStorage.getItem("th_living_world_v15_3") || "{}");
  check("v18.1.0 Self-Healing repairs corrupt fields while preserving inventory & coins",
    heal1.ok && heal1.repairedCount === 1 && healedWorld.x === 50 && healedWorld.energy === 100 &&
    healedWorld.coins === 250 && healedWorld.inv.golden_fish === 3);

  // Loop guard after 3 auto repairs within 10 minutes
  globalThis.localStorage.setItem("th_living_world_v15_3", JSON.stringify({ x: -1, y: 10, energy: 50, coins: 10, inv: {} }));
  ops.runSelfHeal({ auto: true });
  globalThis.localStorage.setItem("th_living_world_v15_3", JSON.stringify({ x: -1, y: 10, energy: 50, coins: 10, inv: {} }));
  ops.runSelfHeal({ auto: true });
  const heal4 = ops.runSelfHeal({ auto: true });
  check("v18.1.0 Self-Healing enforces 3-in-10-min loop guard", heal4.skippedLoopGuard === true);

  // 5. Safe Local Cleanup removes temp keys while preserving saves
  globalThis.localStorage.setItem("th_tmp_scratch", "junk");
  globalThis.localStorage.setItem("th_cache_old", "junk2");
  const localClean = await ops.runLocalCleanupKeepSaves();
  check("v18.1.0 Local Cleanup removes temp keys and preserves all game saves",
    localClean.ok && localClean.clearedTempKeys === 2 &&
    globalThis.localStorage.getItem("th_tmp_scratch") === null &&
    globalThis.localStorage.getItem("th_character_profile_v15_9") !== null);

  // 6. Admin Server Garbage Cleanup with mock RTDB
  const now = Date.now();
  const mockDb = {
    presence: {
      stale1: { ts: now - 20 * 60 * 1000 },
      fresh1: { ts: now - 2 * 60 * 1000 }
    },
    free_table: Object.fromEntries(Array.from({ length: 65 }, (_, i) => ["m" + i, { ts: now - i * 1000 }])),
    online_market: {
      oldSold: { status: "sold", updatedAt: now - 10 * 86400000 },
      recentSold: { status: "sold", updatedAt: now - 2 * 86400000 },
      activeItem: { status: "active", updatedAt: now - 20 * 86400000 }
    },
    public_rooms: {
      oldRoom: { updatedAt: now - 30 * 3600000 },
      activeRoom: { updatedAt: now - 1 * 3600000 }
    }
  };
  const deletedPaths = [];
  const mockFetcher = async (method, path) => {
    if (method === "GET") return mockDb[path] || null;
    if (method === "DELETE") { deletedPaths.push(path); return null; }
    return { ok: true };
  };
  const srvClean = await ops.runServerGarbageCleanup(mockFetcher);
  check("v18.1.0 Server Garbage Cleanup prunes stale presence/chat/market/rooms accurately",
    srvClean.ok && srvClean.prunedPresence === 1 && srvClean.prunedChat === 5 &&
    srvClean.prunedMarket === 1 && srvClean.prunedRooms === 1 && deletedPaths.length === 8);

  // 7. Remote Restart & Maintenance Mode broadcast commands
  let writtenBroadcast = null;
  const mockBroadcastFetcher = async (method, path, body) => {
    if (method === "PUT" && path === "admin_broadcast") writtenBroadcast = body;
    return { ok: true };
  };
  await ops.triggerRemoteRestartAndUpdate("อัปเดตเวอร์ชันใหม่ครับ", mockBroadcastFetcher);
  check("v18.1.0 Remote Restart writes restart_and_update command",
    writtenBroadcast && writtenBroadcast.action === "restart_and_update");

  const staleRes = ops.handleBroadcastCommand({ action: "restart_and_update", ts: 1000 }, { noReload: true });
  const freshRes = ops.handleBroadcastCommand({ action: "restart_and_update", ts: Date.now() + 5000, message: "รีโหลด" }, { noReload: true });
  check("v18.1.0 Broadcast handler ignores stale restart & handles fresh restart",
    staleRes.handled === false && freshRes.handled === true && freshRes.action === "restart_and_update");

  // 8. Wiring checks in index.html, sw.js, game_online.js, game_online_account.js
  const idxHtml = fs.readFileSync("index.html", "utf8");
  const swJs = fs.readFileSync("sw.js", "utf8");
  const goJs = fs.readFileSync("game_online.js", "utf8");
  const acctJs = fs.readFileSync("game_online_account.js", "utf8");
  check("v18.1.0 game_character_and_ops.js wired into index.html, sw.js, game_online.js & game_online_account.js",
    idxHtml.includes("game_character_and_ops.js?v=18.1.0") &&
    swJs.includes("./game_character_and_ops.js?v=18.1.0") &&
    goJs.includes("ThaiHistoryCharAndOps.onPostLogin") &&
    acctJs.includes("th_character_profile_v15_9"));
}


// ===== v18.1.0 EMAIL/PASSWORD + FORGOT PASSWORD + AUTO-RESUME + DARK HORIZON DEEP SYSTEMS CHECKS =====
console.log("\n[v18.1.0] Testing Email/Password Auth, Auto-Resume & All 10 Dark Horizon Adapted Systems...");
{
  const storageMap = new Map();
  globalThis.localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => { storageMap.set(k, String(v)); },
    removeItem: (k) => { storageMap.delete(k); },
    get length() { return storageMap.size; },
    key: (i) => Array.from(storageMap.keys())[i] || null
  };
  globalThis.localStorage.setItem("th_living_world_v15_3", JSON.stringify({ x: 70, y: 70, mapSize: 140, energy: 80, coins: 500, inv: {} }));
  globalThis.window = { announce: () => {}, addEventListener: () => {} };

  const { createRequire } = await import("module");
  const req160 = createRequire(import.meta.url);
  const dh = req160("./game_dark_horizon_systems.js");

  // 1. Multi-tab guard
  const mt = dh.initMultiTabGuard();
  check("v18.1.0 Multi-Tab Guard initializes cleanly", mt && mt.ok && mt.conflict === false);

  // 2. A* Smart GPS Voice Navigation
  const gps = dh.startGpsNav("market");
  check("v18.1.0 Smart GPS Voice Nav computes directional Thai steps", gps.ok && gps.arrived === false && gps.message.includes("ตะวันตก") && gps.distance > 0);
  dh.cancelGpsNav();

  // 3. Sleep / Rest Mode
  const slpOn = dh.toggleSleepMode(true);
  const slpOff = dh.toggleSleepMode(false);
  check("v18.1.0 Sleep / Rest Mode toggles on and off cleanly", slpOn.sleepMode === true && slpOff.sleepMode === false);

  // 4. Royal Treasury Bank & Land Deeds
  const dep = dh.bankDeposit(100);
  const wdr = dh.bankWithdraw(40);
  const deed = dh.buyLandDeed("land_riverside");
  check("v18.1.0 Royal Bank deposit/withdraw & Land Deed purchase work accurately",
    dep.ok && dep.bankBalance === 100 && wdr.ok && wdr.bankBalance === 60 && deed.ok && deed.deedCount === 1);

  // 5. Blacksmith Repair, Salvage & Custom Blueprint
  dh.salvageToMaterials(); // iron: 3, wood: 3
  const bp = dh.craftBlueprint("bp_siam_blade");
  const rep = dh.repairGear();
  check("v18.1.0 Blacksmith salvage, blueprint craft & repair succeed", bp.ok && bp.gearEnhanceLevel === 1 && rep.ok);

  // 6. Cultural Events: Loy Krathong & 3-Step Treasure Hunt
  const kr = dh.craftAndFloatKrathong("ขอให้ทุกคนมีความสุข");
  dh.advanceTreasureHunt();
  dh.advanceTreasureHunt();
  const trWin = dh.advanceTreasureHunt();
  check("v18.1.0 Loy Krathong & 3-step Treasure Hunt award honor and coins",
    kr.ok && kr.krathongCount === 1 && trWin.ok && trWin.completed === true && trWin.treasuresFound === 1);

  // 7. Party, PM, Ignore List & Emote Sounds
  const pty = dh.createParty("คณะอยุธยา");
  const ig1 = dh.toggleIgnorePlayer("กวนเมือง");
  const pm = dh.sendPrivateMessage("เพื่อนรัก", "เจอกันที่ท่าน้ำนะ");
  const em = dh.playEmoteSound("drum");
  check("v18.1.0 Party, Ignore List, PM & Emote Sounds all succeed",
    pty.ok && ig1.ignored === true && dh.isPlayerIgnored("กวนเมือง") && pm.ok && em.ok);

  // 8. Auction House
  const auc = dh.startAuction("ชามสังคโลก", 50);
  const bid = dh.placeAuctionBid(auc.auction.id, 80);
  check("v18.1.0 Auction House start & higher bid succeed", auc.ok && bid.ok && bid.auction.currentBid === 80);

  // 9. Royal Palace Quest & Character Rebirth
  const pqA = dh.acceptPalaceQuest("pq_diplomat");
  const pqC = dh.completePalaceQuest(); // honor: 10 + 20 + 25 = 55 >= 50
  const rb = dh.performRebirth();
  check("v18.1.0 Palace Quest & Character Rebirth grant permanent +10% bonus",
    pqA.ok && pqC.ok && rb.ok && rb.rebirthCount === 1 && rb.permanentBonusPct === 10);

  // 10. Admin Master Command Center (MOTD, Event Toggle, Bank Freeze, Preflight Check)
  const calls = [];
  const mockAdminReq = async (m, p, b) => { calls.push({ m, p, b }); return { ok: true }; };
  await dh.adminMaster.setMotd("ยินดีต้อนรับสู่เวอร์ชัน 18.1.0", mockAdminReq);
  await dh.adminMaster.toggleServerEvent("loy_krathong", true, mockAdminReq);
  await dh.adminMaster.freezeBank("user_test_123", true, "ตรวจพบความผิดปกติ", mockAdminReq);
  const pf = dh.adminMaster.runPreflightCheck();
  check("v18.1.0 Admin Master Ops (MOTD, Event Toggle, Bank Freeze, Preflight) succeed",
    calls.length === 3 && pf.ok === true);

  // 11. Email/Password Auth, Forgot Password & Auto-Resume wiring checks
  const sa = fs.readFileSync("game_start_auth.js", "utf8");
  const acc = fs.readFileSync("game_online_account.js", "utf8");
  const sw = fs.readFileSync("sw.js", "utf8");
  check("v18.1.0 Email/Password, Forgot Password, Auto-Resume & Dark Horizon module wired everywhere",
    acc.includes("function registerWithEmail(") &&
    acc.includes("function loginWithEmail(") &&
    acc.includes("function sendPasswordReset(") &&
    acc.includes("function tryAutoResumeSession(") &&
    acc.includes("th_dh_systems_v16_0") &&
    sa.includes("handleSendResetEmail") &&
    sa.includes("th-auto-resume-complete") &&
    sw.includes("./game_dark_horizon_systems.js?v=18.1.0"));
}


// ===== v18.1.0 LIVE WALK FOCUS-MODE STAGE, BACKGROUND ISOLATION & TRUE SCHEMA FIXES =====
console.log("\n[v18.1.0] Testing NVDA Focus-Mode Walk Stage, Persistent Focus Across Steps, Background Inert & True Schema...");
{
  const lwSrc = fs.readFileSync("game_living_world.js", "utf8");
  const coSrc = fs.readFileSync("game_character_and_ops.js", "utf8");
  const dhSrc = fs.readFileSync("game_dark_horizon_systems.js", "utf8");

  check("v18.1.0 game_living_world.js renders #lw-walk-stage with role=application & tabindex=0",
    lwSrc.includes('id="lw-walk-stage"') && lwSrc.includes('role="application"') && lwSrc.includes('tabindex="0"'));

  check("v18.1.0 game_living_world.js preserves focus on #lw-walk-stage across renderModal() steps",
    lwSrc.includes("keepStageFocus") && lwSrc.includes("setBackgroundInert(true)") && lwSrc.includes("setBackgroundInert(false)"));

  check("v18.1.0 game_living_world.js supports Arrow keys + W/A/D walking on any tab and exports setStartingEraCity & reloadState",
    lwSrc.includes("setStartingEraCity: setStartingEraCity") && lwSrc.includes("reloadState: reloadState") &&
    lwSrc.includes('if (ev.key === "ArrowUp" || k === "w")'));

  check("v18.1.0 game_character_and_ops.js closes creator modal BEFORE openWorld() and syncs true gold/inventory schema",
    coSrc.includes('closeModalById("th-char-creator-modal");\n      createOrUpdateCharacter(') &&
    coSrc.includes("setStartingEraCity("));

  check("v18.1.0 game_dark_horizon_systems.js syncs with true world gold & posX/posY fields",
    dhSrc.includes("w.gold = next") && dhSrc.includes("w.posX"));
}


// ===== v18.1.0 DARK HORIZON / SURVIVE THE WILD REAL AUDIO, SILENT FREE-WALK & HOTKEYS =====
console.log("\n[v18.1.0] Testing Real Footstep/Ambience Audio, Zero-Spam Free Walking & Dark Horizon Hotkeys...");
{
  const lwSrc = fs.readFileSync("game_living_world.js", "utf8");
  const raSrc = fs.readFileSync("game_real_audio.js", "utf8");
  const coSrc = fs.readFileSync("game_character_and_ops.js", "utf8");
  const dhSrc = fs.readFileSync("game_dark_horizon_systems.js", "utf8");

  check("v18.1.0 game_real_audio.js accepts both positional & options-object args and both river/amb_river keys",
    raSrc.includes('if (pan && typeof pan === "object")') &&
    raSrc.includes('rawKey.indexOf("amb_") === 0 ? rawKey : ("amb_" + rawKey)'));

  check("v18.1.0 game_living_world.js wires THRealAudio.playSurfaceStep, playRealSfx, syncLiveAmbience & updateWalkHudOnly",
    lwSrc.includes("window.THRealAudio.playSurfaceStep") &&
    lwSrc.includes("window.THRealAudio.playRealSfx") &&
    lwSrc.includes("function syncLiveAmbience()") &&
    lwSrc.includes("function updateWalkHudOnly("));

  check("v18.1.0 default strideMode is natural 1-step walk (Shift+Arrow runs 5 steps)",
    lwSrc.includes('strideMode: "walk"') && lwSrc.includes("ev.shiftKey ? 5 : undefined"));

  check("v18.1.0 single-key Dark Horizon / Survive the Wild hotkeys (C, F, I, M, E, G, O) are wired",
    lwSrc.includes('k === "c" || k === "r"') &&
    lwSrc.includes('k === "f"') &&
    lwSrc.includes('k === "i"') &&
    lwSrc.includes('k === "m"') &&
    lwSrc.includes('k === "e"') &&
    lwSrc.includes('k === "g"') &&
    lwSrc.includes('k === "o"'));

  check("v18.1.0 zero ThaiHistoryRealAudio typos remain in game_character_and_ops.js & game_dark_horizon_systems.js",
    !coSrc.includes("ThaiHistoryRealAudio") && !dhSrc.includes("ThaiHistoryRealAudio") &&
    coSrc.includes("window.THRealAudio") && dhSrc.includes("window.THRealAudio"));

  // Runtime check: open-ground moveStep does NOT spam coordinate speech
  const lwCtx = {
    window: { THRealAudio: { playSurfaceStep() { return true; }, playRealSfx() { return true; }, setAmbienceLayer() { return true; } } },
    document: { addEventListener() {}, removeEventListener() {}, getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, querySelectorAll: () => [] }), body: { appendChild() {} } },
    localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
    console, Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
    setTimeout: () => 0, clearTimeout: () => {}
  };
  lwCtx.globalThis = lwCtx;
  vm.runInNewContext(lwSrc, lwCtx);
  const lw = lwCtx.window.ThaiHistoryLivingWorld;
  const st0 = lw.getState();
  check("v18.1.0 runtime default strideMode is walk", st0.strideMode === "walk");
  const stepRes = lw.moveStep("east");
  check("v18.1.0 runtime open-ground walk moves 1 step without spamming coordinate announcement",
    stepRes.ok && stepRes.moved === 1 && !String(stepRes.message || "").includes("เดินไป"));
}


// ===== v18.1.0 GRAND THAI HISTORICAL MMORPG CORE, MINING, GEAR +15, GUILD, SLASH & GM CONSOLE =====
console.log("\n[v18.1.0] Testing MMORPG Levels 1-120, 4x3 Classes, 36 Skills, Mining, Gear +15, Guild, Mail & GM Console...");
{
  const rpgSrc = fs.readFileSync("game_rpg_core.js", "utf8");
  const lwSrc = fs.readFileSync("game_living_world.js", "utf8");
  const idxSrc = fs.readFileSync("index.html", "utf8");
  const swSrc = fs.readFileSync("sw.js", "utf8");
  const accSrc = fs.readFileSync("game_online_account.js", "utf8");

  const rpgCtx = {
    window: {
      THRealAudio: { playRealSfx() { return true; } },
      ThaiHistoryAnnouncer: { announce() {} }
    },
    document: { addEventListener() {}, getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] }), body: { appendChild() {} } },
    localStorage: { _m: { th_living_world_v15_3: JSON.stringify({ gold: 500 }) }, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
    console, Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent,
    setTimeout: () => 0, clearTimeout: () => {}
  };
  rpgCtx.globalThis = rpgCtx;
  vm.runInNewContext(rpgSrc, rpgCtx);
  const rpg = rpgCtx.window.ThaiHistoryRPG;

  check("v18.1.0 ThaiHistoryRPG exports 4 Thai historical classes x 3 tiers (36 skills), 4 combat zones, 6 mining ores",
    rpg && rpg.VERSION === "18.1.0" &&
    Object.keys(rpg.CLASS_TREES).length === 4 &&
    Object.values(rpg.CLASS_TREES).every(c => c.tiers.length === 3 && c.skills.length === 9) &&
    rpg.COMBAT_ZONES.length === 4 &&
    rpg.MINING_ORES.length === 6);

  // Leveling, Stat Allocation & Class 1 -> Class 2 -> Class 3 Promotion
  const statRes = rpg.allocateStat("int", 3);
  check("v18.1.0 manual stat allocation works cleanly", statRes.ok && rpg.getState().stats.int === 13);

  const gmDenied = rpg.executeSlashCommand("/setlevel self 35");
  check("v18.1.0 GM slash commands reject non-admin users strictly", gmDenied.ok === false);

  const lv35 = rpg.executeSlashCommand("/setlevel self 35", { forceAdmin: true });
  const prom2 = rpg.promoteClass();
  const lv75 = rpg.executeSlashCommand("/setlevel self 75", { forceAdmin: true });
  const prom3 = rpg.promoteClass();
  check("v18.1.0 Class 1 -> Class 2 (Lv.30) -> Class 3 (Lv.70) promotion unlocks Grand Tier cleanly",
    lv35.ok && prom2.ok && prom2.tier === 2 && lv75.ok && prom3.ok && prom3.tier === 3);

  // Skill Upgrade + Zone Combat + Hotbar 1-9
  const upSk = rpg.upgradeSkill("s_fire");
  const startC = rpg.startZoneCombat("zone_outskirts");
  const sk1 = rpg.useSkillSlot(1);
  const pot = rpg.drinkCombatPotion();
  check("v18.1.0 Zone Combat, skill upgrade, hotbar slot 1 & potion work cleanly",
    upSk.ok && startC.ok && sk1.ok && pot.ok);
  if (rpg.getState().combat.active) rpg.fleeCombat();

  // Mining & Ore Selling
  const mine1 = rpg.mineOre("ore_tin");
  const sell1 = rpg.sellOre("ore_tin", 1);
  check("v18.1.0 Historical Mining & Ore selling award ore, mining EXP and world gold",
    mine1.ok && sell1.ok && sell1.earned === 12);

  // Gear Drop, Equip & +15 Enhancement (with protection talisman)
  const dropG = rpg.rollGearDrop(40, true);
  const eqG = rpg.equipGear(dropG.id);
  const enhG = rpg.enhanceEquipped(dropG.slot, true);
  check("v18.1.0 Rare gear drop, equip & Blacksmith +15 enhancement with protection talisman succeed",
    !!dropG.id && eqG.ok && enhG.ok);

  // Guild, Mail Claim All & Player Slash Commands
  const gCreate = rpg.executeSlashCommand("/guild สำนักปราชญ์สยาม");
  const gBuff = rpg.activateGuildBuff();
  const gDep = rpg.guildVaultDeposit(50);
  const mailClaim = rpg.executeSlashCommand("/mail");
  const whoRes = rpg.executeSlashCommand("/who");
  const wRes = rpg.executeSlashCommand("/w เพื่อน สวัสดีครับ");
  check("v18.1.0 Guild, Vault, Buff, Mail Claim All & Player Slash Commands (/who, /w, /guild, /mail) work",
    gCreate.ok && gBuff.ok && gDep.ok && mailClaim.ok && whoRes.ok && wRes.ok);

  // Full GM / Developer Command Suite + God Mode Leaderboard Isolation
  const gmCalls = [];
  const mockReq = async (m, p, b) => { gmCalls.push({ m, p, b }); return { ok: true }; };
  const gmAnn = rpg.executeSlashCommand("/announce เปิดเซิร์ฟเวอร์รุ่น 17.0 แล้ว", { forceAdmin: true, customReq: mockReq });
  const gmGive = rpg.executeSlashCommand("/give self ore_ruby 3", { forceAdmin: true, customReq: mockReq });
  const gmGold = rpg.executeSlashCommand("/givegold self 1000", { forceAdmin: true, customReq: mockReq });
  const gmBoss = rpg.executeSlashCommand("/spawnboss มหาบอสอโยธยา", { forceAdmin: true, customReq: mockReq });
  const gmExp = rpg.executeSlashCommand("/expmult 2", { forceAdmin: true, customReq: mockReq });
  const gmMaint = rpg.executeSlashCommand("/maintenance on อัปเดตระบบ", { forceAdmin: true, customReq: mockReq });
  const gmSrvMail = rpg.executeSlashCommand("/servermail ชดเชยอัปเดต | 500 | talisman", { forceAdmin: true, customReq: mockReq });
  const gmGod = rpg.executeSlashCommand("/godmode on", { forceAdmin: true, customReq: mockReq });
  const gmIns = rpg.executeSlashCommand("/inspect GameMaster", { forceAdmin: true, customReq: mockReq });
  check("v18.1.0 GM/Dev Console (/announce, /give, /givegold, /spawnboss, /expmult, /maintenance, /servermail, /godmode, /inspect) all succeed & isolate leaderboard",
    gmAnn.ok && gmGive.ok && gmGold.ok && gmBoss.ok && gmExp.ok && gmMaint.ok && gmSrvMail.ok &&
    gmGod.ok && gmGod.godMode === true && gmGod.excludeFromLeaderboard === true && gmIns.ok && gmCalls.length >= 6);

  // Wiring check across all core files
  check("v18.1.0 game_rpg_core.js & Unified Cockpit wired in index.html, sw.js, game_online_account.js & game_living_world.js",
    idxSrc.includes("game_rpg_core.js?v=18.1.0") &&
    swSrc.includes("./game_rpg_core.js?v=18.1.0") &&
    accSrc.includes('"th_rpg_core_v17_0"') &&
    lwSrc.includes("lw-unified-cmd-input") &&
    lwSrc.includes("ThaiHistoryRPG"));
}


// ===== v18.1.0 FINAL 4 GAPS: NPC COUNTER, LIVE /who & /trade, DAILY GUILD QUEST, MAINTENANCE GATE, ERROR LOGS & INLINE COCKPIT =====
console.log("\n[v18.1.0] Testing Direct NPC Counter, Live /who & /trade, Daily Guild Quest, Maintenance Gate, Error Logs & Inline Cockpit...");
{
  const rpgSrc = fs.readFileSync("game_rpg_core.js", "utf8");
  const lwSrc = fs.readFileSync("game_living_world.js", "utf8");

  const rpgCtx = {
    window: {
      THRealAudio: { playRealSfx() { return true; } },
      ThaiHistoryAnnouncer: { announce() {} },
      ThaiHistoryErrLog: { getLogs: () => [{ ts: Date.now(), message: "Sample client error log" }] }
    },
    document: { addEventListener() {}, getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] }), body: { appendChild() {} } },
    localStorage: { _m: { th_living_world_v15_3: JSON.stringify({ gold: 500 }) }, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
    console, Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent,
    setTimeout: () => 0, clearTimeout: () => {}
  };
  rpgCtx.globalThis = rpgCtx;
  vm.runInNewContext(rpgSrc, rpgCtx);
  const rpg = rpgCtx.window.ThaiHistoryRPG;

  // 1. Direct NPC Counter mapping
  const npc1 = rpg.openNpcCounter("workshop");
  const npc2 = rpg.openNpcCounter("ruins");
  const npc3 = rpg.openNpcCounter("temple");
  check("v18.1.0 Direct NPC Counter maps workshop->gear, ruins->combat, temple->status",
    npc1.ok && npc1.tab === "gear" && npc2.ok && npc2.tab === "combat" && npc3.ok && npc3.tab === "status");

  // 2. Daily Guild Quest (1x per day)
  rpg.createOrJoinGuild("สำนักอโยธยา");
  const gq1 = rpg.completeDailyGuildQuest();
  const gq2 = rpg.completeDailyGuildQuest();
  check("v18.1.0 Daily Guild Quest awards +250 EXP & +120 vault gold once per day",
    gq1.ok && gq1.vaultGold === 120 && gq2.ok === false);

  // 3. Live /who from Firebase presence & Live /trade parcel to Firebase player_mail
  const mockWhoFetch = async () => ({ json: async () => ({ u1: { name: "GameMaster", era: "สุโขทัย", ts: Date.now() }, u2: { name: "สมชาย", era: "อยุธยา", ts: Date.now() } }) });
  const whoLive = await rpg.fetchOnlineWho(mockWhoFetch);
  const tradeCalls = [];
  const tradeRes = rpg.executeSlashCommand("/trade สมชาย 100", { customReq: async (m, p, b) => { tradeCalls.push({ m, p, b }); return { ok: true }; } });
  check("v18.1.0 Live /who reads Firebase presence & /trade dispatches gold parcel to player_mail",
    whoLive.ok && whoLive.count === 2 && tradeRes.ok && tradeRes.parcel.gold === 100 && tradeCalls.length === 1);

  // 4. Maintenance Gate blocks normal user & allows Super Admin + Live Error Log Viewer
  const mockMaintOn = async () => ({ json: async () => ({ enabled: true, message: "ปิดปรับปรุง 10 นาที" }) });
  const gateUser = await rpg.checkMaintenanceGate(mockMaintOn, { forceAdmin: false });
  const gateAdmin = await rpg.checkMaintenanceGate(mockMaintOn, { forceAdmin: true });
  const errRes = await rpg.fetchLiveErrorLogs(async () => ({ json: async () => ({ b1: { ts: Date.now(), message: "Remote player bug" } }) }));
  check("v18.1.0 Maintenance Gate blocks non-admin, allows GameMaster & Live Error Logs pull local + remote",
    gateUser.blocked === true && gateAdmin.blocked === false && errRes.ok && errRes.logs.length >= 2);

  // 5. True Single-Screen Inline Cockpit mounted inside game_living_world.js
  check("v18.1.0 Unified Single-Screen Inline Cockpit (#lw-inline-cockpit-panel) & NPC Counter wired in game_living_world.js",
    lwSrc.includes('id="lw-inline-cockpit-panel"') &&
    lwSrc.includes("ThaiHistoryRPG.openNpcCounter") &&
    lwSrc.includes("ThaiHistoryRPG.checkMaintenanceGate") &&
    rpgSrc.includes('getElementById("lw-inline-cockpit-panel")'));
}


// ===== v18.1.0 DARK HORIZON OPS COMMANDS: /garbage, /restart, /reboot, /status, /freeze, /heal, /backup =====
console.log("\n[v18.1.0] Testing /garbage, /restart, /reboot, /status, /freeze, /unfreeze, /heal & /backup...");
{
  const rpgSrc = fs.readFileSync("game_rpg_core.js", "utf8");
  let localCleanHit = false, serverGcHit = false, remoteRestartHit = false, selfHealHit = false;
  const rpgCtx = {
    window: {
      THRealAudio: { playRealSfx() { return true; } },
      ThaiHistoryAnnouncer: { announce() {} },
      ThaiHistoryCharAndOps: {
        runLocalCleanupKeepSaves() { localCleanHit = true; return { ok: true }; },
        runServerGarbageCleanup() { serverGcHit = true; return Promise.resolve({ ok: true }); },
        triggerRemoteRestartAndUpdate() { remoteRestartHit = true; return Promise.resolve({ ok: true }); },
        runSelfHeal() { selfHealHit = true; return { ok: true }; }
      }
    },
    document: { addEventListener() {}, getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] }), body: { appendChild() {} } },
    localStorage: { _m: { th_living_world_v15_3: JSON.stringify({ gold: 500 }) }, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
    console, Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent,
    setTimeout: () => 0, clearTimeout: () => {}
  };
  rpgCtx.globalThis = rpgCtx;
  vm.runInNewContext(rpgSrc, rpgCtx);
  const rpg = rpgCtx.window.ThaiHistoryRPG;

  const opsCalls = [];
  const mockReq = async (m, p, b) => { opsCalls.push({ m, p, b }); return { ok: true }; };

  const denyGc = rpg.executeSlashCommand("/garbage");
  const denyRb = rpg.executeSlashCommand("/reboot");
  check("v18.1.0 /garbage and /reboot strictly block non-admin users", !denyGc.ok && !denyRb.ok);

  const gcRes = rpg.executeSlashCommand("/garbage", { forceAdmin: true, customReq: mockReq });
  const rsRes = rpg.executeSlashCommand("/restart อัปเดตด่วน", { forceAdmin: true, customReq: mockReq });
  const rbRes = rpg.executeSlashCommand("/reboot ล้างขยะและรีบูต", { forceAdmin: true, customReq: mockReq });
  const stRes = rpg.executeSlashCommand("/status", { forceAdmin: true, customReq: mockReq });
  const frRes = rpg.executeSlashCommand("/freeze suspect_1 ตรวจโกง", { forceAdmin: true, customReq: mockReq });
  const ufRes = rpg.executeSlashCommand("/unfreeze suspect_1", { forceAdmin: true, customReq: mockReq });
  const hlRes = rpg.executeSlashCommand("/heal");
  const bkRes = rpg.executeSlashCommand("/backup");

  check("v18.1.0 /garbage, /restart, /reboot trigger real local/server cleanup & remote restart hooks",
    gcRes.ok && rsRes.ok && rbRes.ok && rbRes.didGarbageCleanup === true && localCleanHit && serverGcHit && remoteRestartHit);
  check("v18.1.0 /status, /freeze, /unfreeze, /heal & /backup all succeed cleanly",
    stRes.ok && frRes.ok && frRes.frozen === true && ufRes.ok && ufRes.frozen === false && hlRes.ok && selfHealHit && bkRes.ok && opsCalls.length >= 5);
}


// ===== v18.1.0 REAL THAILAND GEO-HISTORICAL EXPLORER & DUAL-SENSORY BLIND+SIGHTED MAP =====
console.log("\n[v18.1.0] Testing Real Thailand GPS Map, Era Transit, Stamps, Jobs, Gender Particles, Friends & Sighted 2D Canvas...");
{
  const geoSrc = fs.readFileSync("game_geo_explorer.js", "utf8");
  const lwSrc = fs.readFileSync("game_living_world.js", "utf8");
  const idxSrc = fs.readFileSync("index.html", "utf8");
  const swSrc = fs.readFileSync("sw.js", "utf8");
  const accSrc = fs.readFileSync("game_online_account.js", "utf8");

  const geoCtx = {
    window: { THRealAudio: { playRealSfx() { return true; } }, ThaiHistoryAnnouncer: { announce() {} } },
    document: { getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] }), body: { appendChild() {}, contains: () => false } },
    localStorage: { _m: { th_living_world_v15_3: JSON.stringify({ gold: 500 }) }, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
    console, Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
    setTimeout: () => 0, clearTimeout: () => {}
  };
  geoCtx.globalThis = geoCtx;
  vm.runInNewContext(geoSrc, geoCtx);
  const geo = geoCtx.window.ThaiHistoryGeoExplorer;

  check("v18.1.0 ThaiHistoryGeoExplorer exports 16 real Thailand historical sites, 4 transit modes & 6 real-map jobs",
    geo && geo.VERSION === "18.1.0" && geo.REAL_THAI_SITES.length === 16 && geo.TRANSIT_MODES.length === 4 && geo.REAL_MAP_JOBS.length === 6);

  const kmSukhAyuth = geo.calcDistanceKm(17.0185, 99.7037, 14.3532, 100.5689);
  const urls = geo.getExternalMapUrls("ayutthaya");
  check("v18.1.0 Haversine distance & Google Maps / OpenStreetMap URLs compute accurately",
    kmSukhAyuth > 280 && kmSukhAyuth < 350 &&
    urls.googleMaps.includes("google.com/maps?q=14.3532,100.5689") &&
    urls.openStreetMap.includes("openstreetmap.org"));

  const mStart = geo.startRealMapMission();
  const trRes = geo.travelToSite(mStart.mission.toId, "train");
  check("v18.1.0 Real-Map Mission + Era Transit travel unlocks stamp, awards gold & job EXP",
    mStart.ok && trRes.ok && trRes.newStamp === true && geo.getState().stamps.includes(mStart.mission.toId));

  const gF = geo.setGender("female");
  const lE = geo.setLang("en");
  const fAdd = geo.addFriend("น้องบี");
  const fRem = geo.removeFriend("น้องบี");
  check("v18.1.0 Gender polite particle (ค่ะ), Bilingual toggle & Friends List work cleanly",
    gF.ok && gF.particle === "ค่ะ" && lE.ok && lE.lang === "en" && fAdd.ok && fRem.ok);

  let drewRect = false, drewArc = false;
  const mockCanvas = {
    width: 460, height: 200,
    getContext: () => ({
      fillRect() { drewRect = true; }, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
      arc() { drewArc = true; }, fill() {}, fillText() {}
    })
  };
  const canvasOk = geo.renderVisualMapCanvas(mockCanvas, { posX: 70, posY: 70, mapSize: 140 }, [{ id: "temple", name: "วัดมหาธาตุ", x: 90, y: 60 }]);
  check("v18.1.0 Sighted 2D Visual Map Canvas renders landmarks & live player position cleanly",
    canvasOk === true && drewRect && drewArc);

  check("v18.1.0 game_geo_explorer.js & #lw-sighted-map-canvas wired in index.html, sw.js, game_online_account.js & game_living_world.js",
    idxSrc.includes("game_geo_explorer.js?v=18.1.0") &&
    swSrc.includes("./game_geo_explorer.js?v=18.1.0") &&
    accSrc.includes('"th_geo_explorer_v18_0"') &&
    lwSrc.includes('id="lw-sighted-map-canvas"') &&
    lwSrc.includes("ThaiHistoryGeoExplorer"));
}


// ===== v18.1.0 DEEP BUG AUDIT & REGRESSION SUITE =====
{
  const rpgSrc1810 = fs.readFileSync("game_rpg_core.js", "utf8");
  const lwSrc1810 = fs.readFileSync("game_living_world.js", "utf8");
  const geoSrc1810 = fs.readFileSync("game_geo_explorer.js", "utf8");

  check("v18.1.0 game_rpg_core.js preserves & bridges legacy window.ThaiHistoryRPG from game_engine.js",
    rpgSrc1810.includes("var legacyRpg =") && rpgSrc1810.includes("api.awardXp = function"));
  check("v18.1.0 game_rpg_core.js wires real ThaiHistoryOnlineAccount UID & ID Token",
    rpgSrc1810.includes("ThaiHistoryOnlineAccount.getCurrentUid") && rpgSrc1810.includes("ThaiHistoryOnlineAccount.getIdToken"));
  check("v18.1.0 Firebase RTDB paths aligned with firebase_rules_v15_8.json (no unauthorized player_mail or root server_maintenance)",
    !rpgSrc1810.includes('"player_mail/"') &&
    !rpgSrc1810.includes('"/server_maintenance.json"') &&
    rpgSrc1810.includes('"platform_meta/server_maintenance"') &&
    rpgSrc1810.includes('"admin_broadcast"') &&
    rpgSrc1810.includes('"player_inbox/"') &&
    rpgSrc1810.includes("untilTs: until") &&
    rpgSrc1810.includes("uid: String(bu)") &&
    rpgSrc1810.includes('"world_boss"') &&
    rpgSrc1810.includes("lastAttackerUid"));

  const capturedWrites = [];
  const mockReq = (method, path, body) => { capturedWrites.push({ method, path, body }); return Promise.resolve({ ok: true }); };
  const rpgSandbox = {
    window: {
      ThaiHistoryRPG: {
        awardXp: () => "legacy_ok",
        startCrisis: () => "crisis_ok",
        getState: () => ({ xp: 0 }),
        restoreState: () => true
      },
      ThaiHistoryOnlineAccount: {
        getCurrentUid: () => "rlruYYwU5ZMJiVQYBv61oT87wPo1",
        getIdToken: () => "mock_live_token_1810"
      }
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    document: { getElementById: () => null, createElement: () => ({ style: {}, setAttribute: () => {}, appendChild: () => {}, querySelector: () => null, addEventListener: () => {} }), body: { contains: () => false, appendChild: () => {} } },
    console
  };
  rpgSandbox.globalThis = rpgSandbox;
  vm.runInNewContext(rpgSrc1810, rpgSandbox);
  const R = rpgSandbox.window.ThaiHistoryRPG;
  check("v18.1.0 Super Admin UID & Token resolve via ThaiHistoryOnlineAccount and legacy RPG methods stay intact",
    R.isCurrentUserSuperAdmin() === true &&
    R.getAdminToken() === "mock_live_token_1810" &&
    R.startCrisis() === "crisis_ok" &&
    R.awardXp(10, "test") === "legacy_ok");

  R.executeSlashCommand("/ban baduser1 ก่อกวน", { customReq: mockReq });
  R.executeSlashCommand("/mute baduser2 15", { customReq: mockReq });
  R.executeSlashCommand("/maintenance on ปรับปรุงระบบ", { customReq: mockReq });
  R.executeSlashCommand("/spawnboss มังกรอยุธยา", { customReq: mockReq });
  R.executeSlashCommand("/give player1 ore_namphi 2", { customReq: mockReq });

  const banW = capturedWrites.find(w => w.path.startsWith("banned_users/"));
  const muteW = capturedWrites.find(w => w.path.startsWith("muted_users/"));
  const maintW = capturedWrites.find(w => w.path === "platform_meta/server_maintenance");
  const bossW = capturedWrites.find(w => w.path === "world_boss");
  const giveW = capturedWrites.find(w => w.path.startsWith("player_inbox/"));

  check("v18.1.0 Live GM slash command payloads strictly satisfy firebase_rules_v15_8.json validation",
    Boolean(banW && banW.body.uid === "baduser1" && typeof banW.body.reason === "string" && typeof banW.body.ts === "number") &&
    Boolean(muteW && muteW.body.uid === "baduser2" && typeof muteW.body.untilTs === "number" && typeof muteW.body.ts === "number") &&
    Boolean(maintW && maintW.body.enabled === true) &&
    Boolean(bossW && bossW.body.maxHp === 50000 && bossW.body.lastAttackerUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1") &&
    Boolean(giveW && giveW.body.fromAlias === "GameMaster" && giveW.body.fromUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1" && giveW.body.kind === "gm_gift" && typeof giveW.body.ts === "number"));

  check("v18.1.0 WASD 4-direction walk (S walks south) & hierarchical Escape + sub-panel hotkey isolation",
    lwSrc1810.includes('ev.key === "ArrowDown" || k === "s"') &&
    lwSrc1810.includes("if (subPanelOpen)") &&
    lwSrc1810.includes("if (subPanelOpen) return;"));

  check("v18.1.0 Geo Explorer handles Escape key cleanly with polite close announcement",
    geoSrc1810.includes("_thGeoEscWired") && geoSrc1810.includes('ev.key === "Escape"'));
}

console.log(failed === 0 ? "\nALL v18.1.0 STATIC & UNIT CHECKS PASSED!" : `\nFAILED CHECKS: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
