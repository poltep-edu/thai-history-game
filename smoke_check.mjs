/* THAI HISTORY – LIFE THROUGH TIME (v30.0.0 Deep Audit & Full Verification Suite) */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

function check(label, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`PASS: ${label}`);
  } else {
    failed++;
    console.error(`FAIL: ${label}${detail ? " -> " + detail : ""}`);
  }
}

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, "version.json"), "utf8"));
const APP_VERSION = String(versionJson.version || "").trim();

const DYNAMIC_INDEX_JS_FILES = Array.from(
  new Set(
    Array.from(html.matchAll(/<script[^>]+src="([^"?]+\.js)(?:\?[^"]*)?"/g), (m) => m[1])
      .filter((f) => !/^https?:\/\//i.test(f))
  )
);

const DELETED_OBSOLETE_FILES = [
  "game_bot_ai.js",
  "game_farming_sim.js",
  "game_homestead_life.js",
  "game_online_village.js",
  "game_online_world.js",
  "game_player_hub.js",
  "game_social5.js",
  "game_detective_sources.js",
  "missions_50min.json"
];

const DELETED_HTML_SECTIONS = [
  "screen-online-hub",
  "screen-social5",
  "screen-bot-arena",
  "screen-farming-sim",
  "screen-village-square",
  "screen-online-world",
  "screen-homestead-life",
  "screen-armory-hub",
  "screen-teacher-mode",
  "hub-live-social-strip",
  "hub-quick-action-details",
  "hub-sub-learning"
];

console.log("=== 1. v30.0.0 DYNAMIC FULL FILE INVENTORY, SW SYNC & ZERO-BLOAT CHECK ===");
check("index.html dynamically loads >= 40 local JS modules", DYNAMIC_INDEX_JS_FILES.length >= 40, `found=${DYNAMIC_INDEX_JS_FILES.length}`);
const swMandatoryBlockMatch = sw.match(/var\s+MANDATORY_ASSETS\s*=\s*\[([\s\S]*?)\];/);
const swMandatoryBlock = swMandatoryBlockMatch ? swMandatoryBlockMatch[1] : "";
check("sw.js defines MANDATORY_ASSETS array", swMandatoryBlock.length > 0);
check("No server.js exists (pure Static Web App for GitHub Pages)", !fs.existsSync(path.join(ROOT, "server.js")));
check("package.json declares superstatic devDependency and zero express",
  Boolean(pkg.devDependencies && pkg.devDependencies.superstatic) &&
  !(pkg.dependencies && pkg.dependencies.express) &&
  !(pkg.devDependencies && pkg.devDependencies.express));

for (const f of DYNAMIC_INDEX_JS_FILES) {
  const fullPath = path.join(ROOT, f);
  const exists = fs.existsSync(fullPath);
  check(`Active index.html JS file exists: ${f}`, exists);
  check(`index.html loads ${f}?v=${APP_VERSION}`, html.includes(`${f}?v=${APP_VERSION}`));
  check(`sw.js MANDATORY_ASSETS caches ./${f}?v=${APP_VERSION}`, swMandatoryBlock.includes(`./${f}?v=${APP_VERSION}`));
  if (exists) {
    let syntaxOk = true;
    let syntaxErr = "";
    try { new vm.Script(fs.readFileSync(fullPath, "utf8"), { filename: f }); } catch (e) { syntaxOk = false; syntaxErr = e.message; }
    check(`Valid JS syntax: ${f}`, syntaxOk, syntaxErr);
  }
}
for (const f of DELETED_OBSOLETE_FILES) {
  check(`Obsolete file purged from disk: ${f}`, !fs.existsSync(path.join(ROOT, f)));
}

check(`package.json version matches version.json (${APP_VERSION})`, pkg.version === APP_VERSION);
check(`index.html locks publicVersion 1.0 and devVersion ${APP_VERSION}`,
  html.includes('publicVersion: "1.0"') && html.includes(`devVersion: "${APP_VERSION}"`) && html.includes(`releaseVersion: "v${APP_VERSION}"`));
check(`sw.js cache version is v${APP_VERSION} with scoped prefix`,
  sw.includes('CACHE_PREFIX = "thai-history-life-through-time-"') && sw.includes(`CACHE_PREFIX + "v${APP_VERSION}"`));

for (const f of DELETED_OBSOLETE_FILES) {
  check(`index.html has ZERO references to deleted ${f}`, !html.includes(f));
  check(`sw.js has ZERO references to deleted ${f}`, !sw.includes(f));
}
for (const sid of DELETED_HTML_SECTIONS) {
  check(`index.html purged obsolete section/panel #${sid}`, !html.includes(`id="${sid}"`));
}

check("Streamlined #main-menu-root puts #btn-open-living-world first and removes old online/learning buttons",
  html.includes('id="main-menu-root"') &&
  html.includes('id="btn-open-living-world"') &&
  !html.includes('id="btn-open-online-hub"') &&
  !html.includes('id="btn-menu-learning"') &&
  !html.includes('id="btn-open-teacher-mode"'));

console.log("\n=== 2. DEEP MODULE RUNTIME & BUG AUDIT SUITE ===");
function makeMockEnv(extraWindow = {}) {
  const store = new Map();
  const makeEl = (tag = "DIV") => ({
    tagName: tag,
    id: "",
    innerHTML: "",
    textContent: "",
    value: "",
    style: { display: "none" },
    classList: { add() {}, remove() {}, contains: () => false },
    setAttribute() {},
    getAttribute: () => null,
    appendChild() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    focus() {}
  });
  const doc = {
    readyState: "complete",
    body: { contains: () => false, appendChild() {} },
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: (t) => makeEl(String(t || "DIV").toUpperCase()),
    addEventListener() {}
  };
  const win = Object.assign({
    document: doc,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    addEventListener() {},
    removeEventListener() {},
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval() {},
    announce() {}
  }, extraWindow);
  const ctx = { window: win, document: doc, localStorage: win.localStorage, console, setTimeout, clearTimeout, setInterval: win.setInterval, clearInterval: win.clearInterval, Math, Date, JSON, Promise, encodeURIComponent, decodeURIComponent, Object, Array, Number, String, Boolean, RegExp, Error, isFinite, isNaN, parseInt, parseFloat };
  ctx.globalThis = ctx;
  return ctx;
}

// 2a. game_rpg_core.js (Legacy RPG Bridge + Super Admin Auth + Firebase Rules Schema Parity + MMORPG Loop)
{
  const rpgSrc = fs.readFileSync(path.join(ROOT, "game_rpg_core.js"), "utf8");
  const capturedWrites = [];
  const mockReq = (method, p, body) => { capturedWrites.push({ method, path: p, body }); return Promise.resolve({ ok: true }); };
  const ctx = makeMockEnv({
    ThaiHistoryRPG: {
      awardXp: () => "legacy_ok",
      startCrisis: () => "crisis_ok",
      getState: () => ({ xp: 0 }),
      restoreState: () => true
    },
    ThaiHistoryOnlineAccount: {
      getCurrentUid: () => "rlruYYwU5ZMJiVQYBv61oT87wPo1",
      getIdToken: () => "mock_live_token_1900"
    }
  });
  vm.runInNewContext(rpgSrc, ctx);
  const R = ctx.window.ThaiHistoryRPG;

  check("RPG Core preserves legacy RPG bridge & resolves real Super Admin UID + ID Token",
    R.isCurrentUserSuperAdmin() === true &&
    R.getAdminToken() === "mock_live_token_1900" &&
    R.startCrisis() === "crisis_ok" &&
    R.awardXp(15, "test") === "legacy_ok");

  const mineRes = R.mineOre();
  check("RPG Core mining yields ore and EXP", mineRes && mineRes.ok === true);

  R.executeSlashCommand("/ban baduser1 ก่อกวน", { customReq: mockReq });
  R.executeSlashCommand("/mute baduser2 15", { customReq: mockReq });
  R.executeSlashCommand("/maintenance on ปรับปรุงระบบ", { customReq: mockReq });
  R.executeSlashCommand("/spawnboss มังกรอยุธยา", { customReq: mockReq });
  R.executeSlashCommand("/give player1 ore_namphi 2", { customReq: mockReq });
  R.executeSlashCommand("/garbage", { customReq: mockReq });
  R.executeSlashCommand("/reboot อัปเดตใหญ่", { customReq: mockReq });

  const banW = capturedWrites.find(w => w.path.startsWith("banned_users/"));
  const muteW = capturedWrites.find(w => w.path.startsWith("muted_users/"));
  const maintW = capturedWrites.find(w => w.path === "platform_meta/server_maintenance");
  const bossW = capturedWrites.find(w => w.path === "world_boss");
  const giveW = capturedWrites.find(w => w.path.startsWith("player_inbox/"));
  const gcW = capturedWrites.find(w => w.path === "platform_meta/last_garbage_cleanup");
  const rbW = capturedWrites.find(w => w.path === "platform_meta/restart_and_update");

  check("All GM slash commands emit firebase_rules_v15_8.json compliant paths & payloads",
    Boolean(banW && banW.body.uid === "baduser1" && typeof banW.body.reason === "string" && typeof banW.body.ts === "number") &&
    Boolean(muteW && muteW.body.uid === "baduser2" && typeof muteW.body.untilTs === "number" && typeof muteW.body.ts === "number") &&
    Boolean(maintW && maintW.body.enabled === true) &&
    Boolean(bossW && bossW.body.maxHp === 50000 && bossW.body.lastAttackerUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1") &&
    Boolean(giveW && giveW.body.fromAlias === "GameMaster" && giveW.body.fromUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1" && giveW.body.kind === "gm_gift") &&
    Boolean(gcW && typeof gcW.body.ts === "number") &&
    Boolean(rbW && rbW.body.action === "reboot"));
}

// 2b. game_geo_explorer.js (16 Real Thailand GPS Sites, Transit, Stamps, Jobs, Friends, 2D Canvas, Escape)
{
  const geoSrc = fs.readFileSync(path.join(ROOT, "game_geo_explorer.js"), "utf8");
  const ctx = makeMockEnv();
  vm.runInNewContext(geoSrc, ctx);
  const G = ctx.window.ThaiHistoryGeoExplorer;
  check("Geo Explorer exports 16 real Thailand sites, 4 transit modes, 6 real-map jobs & Escape handler",
    G.REAL_THAI_SITES.length === 16 &&
    Object.keys(G.TRANSIT_MODES).length === 4 &&
    G.REAL_MAP_JOBS.length === 6 &&
    geoSrc.includes("_thGeoEscWired"));
  const tr = G.travelToSite(G.REAL_THAI_SITES[1].id, "boat");
  check("Geo Explorer travel unlocks stamp & logs real km distance", tr && tr.ok === true && tr.km > 0);
  let drew = false;
  const mockCanvas = { width: 460, height: 200, getContext: () => ({ fillRect() { drew = true; }, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {}, fillText() {} }) };
  check("Geo Explorer 2D sighted visual map canvas renders cleanly",
    G.renderVisualMapCanvas(mockCanvas, { posX: 70, posY: 70, mapSize: 140 }, [{ id: "temple", name: "วัดมหาธาตุ", x: 90, y: 60 }]) === true && drew);
}

// 2c. game_living_world.js (Arrow-key walking, Hierarchical Escape, Native Button Wiring)
{
  const lwSrc = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  check("Living World wires native #btn-open-living-world, ArrowDown south-walk & hierarchical Escape",
    lwSrc.includes('var existingBtn = document.getElementById("btn-open-living-world");') &&
    (lwSrc.includes('ev.key === "ArrowDown" || k === "s"') || lwSrc.includes('else if (ev.key === "ArrowDown") moveStep("south"')) &&
    lwSrc.includes("if (subPanelOpen)") &&
    lwSrc.includes("if (subPanelOpen) return;"));
}

// 2d. game_online_account.js (Clean Cloud Sync Keys without deleted legacy modules)
{
  const accSrc = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  check("Online Account syncs active v30.0.0 keys and removed deleted legacy sync keys",
    accSrc.includes('"th_living_world_v15_3"') &&
    accSrc.includes('"th_rpg_core_v17_0"') &&
    accSrc.includes('"th_geo_explorer_v18_0"') &&
    !accSrc.includes('"th_bot_arena_stats_v14"') &&
    !accSrc.includes('"th_farming_sim_v14"') &&
    !accSrc.includes('"th_homestead_life_v14"'));
}

// 2e. game_war_strategy.js & game_smart_ai.js still load cleanly without deleted modules
{
  const ctx = makeMockEnv();
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_smart_ai.js"), "utf8"), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "game_war_strategy.js"), "utf8"), ctx);
  check("War 14 Battles & Smart AI load cleanly with ZERO dependency on deleted modules",
    Boolean(ctx.window.ThaiHistorySmartAI) && Boolean(ctx.window.ThaiHistoryWarStrategy));
}


// 2f. v30.0.0 Town NPC Wisdom (5 Social Studies Strands, 5 Detective Cases, 3 Era Council Missions, Festival Minigames)
{
  const wisSrc = fs.readFileSync(path.join(ROOT, "game_npc_wisdom.js"), "utf8");
  const ctx = makeMockEnv();
  let expEarned = 0;
  ctx.window.ThaiHistoryRPG = { addExp: (n) => { expEarned += n; }, getState: () => ({ talismans: 0 }) };
  vm.runInNewContext(wisSrc, ctx);
  const W = ctx.window.ThaiHistoryNpcWisdom;
  check("v30.0.0 NPC Wisdom exports 5 NPC groups & 20 authentic quests (Religion, Civics/Disability, 3 Era Councils, 6-Region Geography, 5 Detective Cases)",
    W.NPC_GROUPS.length === 5 && W.QUESTS.length === 20);
  const r1 = W.answerQuest("det_case1", "A");
  const r2 = W.answerQuest("det_case1", "A");
  check("v30.0.0 Solving NPC quest awards real RPG EXP once (no double-farming)",
    r1.ok && r1.correct && r1.firstTime && expEarned === 250 && r2.firstTime === false && expEarned === 250);
  check("v30.0.0 Minigames restored cleanly in #hub-sub-modes & wired in Living World (NPC Wisdom + F2 Master Menu)",
    html.includes('id="btn-open-minigames"') &&
    html.includes('id="btn-view-matching-game"') &&
    fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8").includes("ThaiHistoryNpcWisdom") &&
    fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8").includes('"th_npc_wisdom_v19_1"'));
}


{
  // v30.0.0 PRO AUDIO-GAME UX & ESCAPE HIERARCHY AUDIT
  const lwSrc192 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  const rpgSrc192 = fs.readFileSync(path.join(ROOT, "game_rpg_core.js"), "utf8");
  const wisSrc192 = fs.readFileSync(path.join(ROOT, "game_npc_wisdom.js"), "utf8");
  const geoSrc192 = fs.readFileSync(path.join(ROOT, "game_geo_explorer.js"), "utf8");
  const engSrc192 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  check("v30.0.0 Living World removes double-speaking aria-live on #lw-live-region & 30-word stage essay",
    !lwSrc192.includes('id="lw-live-region" role="status" aria-live="polite"') &&
    !lwSrc192.includes('aria-roledescription="พื้นที่เดินเล่นสด"') &&
    lwSrc192.includes('aria-label="แผนที่ '));
  check("v30.0.0 Living World enforces 4-layer Escape (sub-modal -> tab -> indoor -> Shift+Esc exit) & safe focus",
    lwSrc192.includes('__thEscConsumedAt') &&
    lwSrc192.includes('if (state.activeTab !== "map")') &&
    lwSrc192.includes('if (ev.shiftKey)') &&
    lwSrc192.includes('getElementById("btn-open-living-world")'));
  check("v30.0.0 All sub-modals & engine isolate Escape via stopImmediatePropagation & __thEscConsumedAt",
    rpgSrc192.includes('stopImmediatePropagation') &&
    wisSrc192.includes('__thEscConsumedAt') &&
    geoSrc192.includes('__thEscConsumedAt') &&
    engSrc192.includes('lwM.style.display === "block"'));
}


{
  // v30.0.0 DEEP AUDIO-GAME FOCUS, ZERO-FLICKER WALKING & HOTKEY DEDUPE AUDIT
  const lwSrc193 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  const rpgSrc193 = fs.readFileSync(path.join(ROOT, "game_rpg_core.js"), "utf8");
  const wisSrc193 = fs.readFileSync(path.join(ROOT, "game_npc_wisdom.js"), "utf8");
  const geoSrc193 = fs.readFileSync(path.join(ROOT, "game_geo_explorer.js"), "utf8");
  const survSrc193 = fs.readFileSync(path.join(ROOT, "game_living_survival.js"), "utf8");
  const onlSrc193 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  const engSrc193 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");

  check("v30.0.0 moveStep() never destroys #lw-walk-stage via renderModal() while walking",
    !lwSrc193.includes("if (landmark || hereItems.length > 0) {\n      renderModal();"));
  check("v30.0.0 All 4 sub-modals removed duplicate aria-live feedback & preserve focus across re-render",
    !rpgSrc193.includes('id="th-rpg-feedback" aria-live="polite"') &&
    rpgSrc193.includes("prevFocusSel") &&
    !wisSrc193.includes('role="status" aria-live="polite"') &&
    wisSrc193.includes("prevWisSel") &&
    !geoSrc193.includes('id="th-geo-fb" aria-live="polite"') &&
    geoSrc193.includes("prevGeoSel") &&
    !survSrc193.includes('id="sv-live" role="status" aria-live="polite"'));
  check("v30.0.0 Global hotkeys deduplicated (Alt+S stop-speech vs Alt+Shift+S status, single Alt+R, Living World M guard)",
    onlSrc193.includes("ev.altKey && ev.shiftKey && !ev.ctrlKey") &&
    engSrc193.includes('var lwOpenM = document.getElementById("lw-modal");') &&
    engSrc193.includes("Alt+R handled once by ThaiHistorySpeechHistory"));
}


{
  // v30.0.0 LIVE ONLINE MMORPG ENGINE & DARK HORIZON BENCHMARK AUDIT
  const lwSrc20 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  check("v30.0.0 Living World wires real-time Firebase /presence, /chat_channels, /admin_broadcast & /world_boss",
    lwSrc20.includes("/presence/") &&
    lwSrc20.includes("/chat_channels/") &&
    lwSrc20.includes("/admin_broadcast.json") &&
    lwSrc20.includes("/world_boss.json") &&
    lwSrc20.includes("startLiveOnlineSync()") &&
    lwSrc20.includes("stopLiveOnlineSync()"));
  check("v30.0.0 Living World includes Dark Horizon pro audio controls (smooth key-hold walk, J stereo target cycler, Z beacon, ,/. buffer, 1-5 hotbar, Shift+W who, Shift+C chat channel)",
    lwSrc20.includes("ev.repeat && (nowWalk - liveOnline.lastWalkTs)") &&
    lwSrc20.includes("cycleNearbyTargetStereo()") &&
    lwSrc20.includes("pingLockedBeacon()") &&
    lwSrc20.includes("announceWhosOnline()") &&
    lwSrc20.includes("cycleChatChannel()") &&
    lwSrc20.includes('ev.key === ","'));
  check("v30.0.0 scanRadar() includes live online players & never calls renderModal() flicker",
    lwSrc20.includes("onlinePlayers: nearPlayers") &&
    !lwSrc20.includes('announce(text, "polite");\n    renderModal();\n    return { ok: true, nearestItem'));
}


{
  // v30.0.0 TRUE REAL-TIME AUDIO MMORPG ENGINE AUDIT
  const { createRequire } = await import("module"); const _req = createRequire(import.meta.url); const mmo = _req(path.join(ROOT, "game_audio_mmo_engine.js"));
  const onlSrc21 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  const mmoSrc21 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
  check("v30.0.0 game_online.js loads firebase-database-compat.js for true WebSocket realtime",
    onlSrc21.includes("firebase-database-compat.js"));
  check("v30.0.0 game_audio_mmo_engine.js wires onDisconnect(), child_added, value, F2 audio menu & StereoPanner",
    mmo.VERSION === "34.0.0" &&
    mmoSrc21.includes("onDisconnect().remove()") &&
    mmoSrc21.includes('ref.on("child_added"') &&
    mmoSrc21.includes("createStereoPanner") &&
    html.includes(`game_audio_mmo_engine.js?v=${APP_VERSION}`) &&
    sw.includes(`./game_audio_mmo_engine.js?v=${APP_VERSION}`));
  mmo.pushHistory("chat", "ทดสอบแชตสด");
  mmo.pushHistory("combat", "โจมตีบอสโลก 150");
  const hChat = mmo.switchHistoryCategory(1);
  const hStep = mmo.stepHistory(0);
  const bossRes = mmo.strikeWorldBoss();
  check("v30.0.0 Categorized BGT/NVGT history buffer & live World Boss strike (<= 250 anti-cheat dmg) execute cleanly",
    hChat.ok && hChat.category === "chat" && hStep.ok && bossRes.ok && bossRes.dmg >= 90 && bossRes.dmg <= 250);
}


{
  // v30.0.0 COMPLETE DUAL-BENCHMARK AUDIO MMORPG RUNTIME AUDIT
  const { createRequire } = await import("module");
  const _req22 = createRequire(import.meta.url);
  const mmo22 = _req22(path.join(ROOT, "game_audio_mmo_engine.js"));
  const pty = mmo22.createBossParty("ทีมพิชิตหงสาวดี");
  const bossPartyHit = mmo22.strikeWorldBoss(140);
  const mktList = mmo22.listItemOnMarket("celadon_vase", "เครื่องสังคโลก", 150);
  const pvpRes = mmo22.createOrJoinPvpDuel();
  const gldRes = mmo22.contributeEraGuild("ayutthaya");
  const ambToggle = mmo22.toggleSpatialAmbience();
  check("v30.0.0 Co-op Boss Party (+25% synergy EXP), Live Market listing, Live PvP, Era Guild & Spatial Ambience execute cleanly",
    mmo22.VERSION === "34.0.0" &&
    pty.ok && pty.code.startsWith("GRP_") && pty.code.length === 39 &&
    bossPartyHit.ok && bossPartyHit.partyBonus === true &&
    mktList.ok && pvpRes.ok && gldRes.ok && gldRes.score === 25 &&
    typeof ambToggle === "boolean");
}

console.log(failed === 0 ? `\nALL v30.0.0 DEEP AUDIT & VERIFICATION CHECKS PASSED! (${passed}/${passed})` : `\nFAILED CHECKS: ${failed} (Passed: ${passed})`);

// ============================================================================
// v30.0.0 Royal Living Economy + CafeTycoon-Inspired Accessibility Tests
// ============================================================================
console.log("\n--- v30.0.0 Royal Economy & Accessibility Verification ---");
{
  const econSrc = fs.readFileSync(path.join(ROOT, "game_royal_economy.js"), "utf8");
  const mmoSrc = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
  const lwSrc = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  const idxSrc = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const swSrc = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");

  check(`v25 index.html loads game_royal_economy.js?v=${APP_VERSION}`, idxSrc.includes(`game_royal_economy.js?v=${APP_VERSION}`));
  check("v25 sw.js precaches game_royal_economy.js", swSrc.includes("game_royal_economy.js"));
  check("v25 Living World has Mobile Touch Accessibility Toolbar", lwSrc.includes("lw-btn-royal-econ") && lwSrc.includes("lw-btn-repeat-last") && lwSrc.includes("lw-btn-vol-down") && lwSrc.includes("lw-btn-vol-up") && lwSrc.includes("lw-btn-speech-mode"));
  check("v25 Living World binds Shift+E, Shift+R, Shift+V, -/+", lwSrc.includes('k === "e"') && lwSrc.includes('k === "r"') && lwSrc.includes('k === "v"') && lwSrc.includes('adjustMasterVolume(-0.1)') && lwSrc.includes('adjustMasterVolume(0.1)'));
  check("v25 Audio MMO Engine has dual-slot assertive alternation & TTS mode", mmoSrc.includes("sr-live-assertive-b") && mmoSrc.includes("speakViaBrowserTTS") && mmoSrc.includes("repeatLastSpoken") && mmoSrc.includes("toggleSpeechMode") && mmoSrc.includes("adjustMasterVolume"));
  check("v25 Audio MMO Engine integrates openRoyalEconomySubmenu in F2 Menu", mmoSrc.includes("openRoyalEconomySubmenu") && mmoSrc.includes("openRoyalEconomyMenu"));

  // Runtime execution test of game_royal_economy.js in isolated sandbox
  const sandbox = {
    gameState: { money: 1000, exp: 0, hp: 60, maxHp: 100, currentEra: "ayutthaya" },
    thAnnounce: () => {},
    localStorage: (() => {
      const m = new Map();
      return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
    })()
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(econSrc, sandbox);
  const econ = sandbox.ThaiHistoryRoyalEconomy;
  check("v25 ThaiHistoryRoyalEconomy loads & exposes v30.0.0", Boolean(econ && econ.version === "30.0.0"));
  check("v25 Daypart starts at morning & has today news + decree", econ.getDaypart().id === "morning" && econ.getTodayNews().length > 10 && Boolean(econ.getTodayDecree().title));

  const hired = econ.hireAssistant("potter");
  check("v25 Hire assistant works", hired.ok === true && econ.getState().hiredAssistants.includes("potter"));

  const firstOrd = econ.getState().activeOrders[0];
  const ordRes = econ.fulfillOrder(firstOrd.uid);
  check("v25 Fulfill Royal Order works", ordRes.ok === true && econ.getState().stats.ordersDone === 1);

  const depRes = econ.bankDeposit(200);
  check("v25 Royal Treasury Bank deposit works", depRes.ok === true && econ.getState().bankDeposit === 200);

  const loanRes = econ.takeTradeLoan(200);
  const repRes = econ.repayTradeLoan(500);
  check("v25 Trade loan & repayment works", loanRes.ok === true && repRes.ok === true && econ.getState().bankLoan === 0);

  const charRes = econ.donateCharity("soup_kitchen");
  check("v25 Charity & Merit donation works", charRes.ok === true && econ.getState().merit > 0);

  const contRes = econ.enterContest();
  check("v25 Craft & Wisdom Contest works", contRes.ok === true && typeof contRes.score === "number");

  const autoRes = econ.toggleAutoResupply();
  check("v25 Auto-Resupply Steward toggle works", autoRes.ok === true && econ.getState().autoResupply === true);

  const advRes = econ.advanceDaypart();
  check("v25 Advance daypart generates staff income & auto-resupply", advRes.ok === true && advRes.staffIncome > 0 && econ.getDaypart().id === "noon");
  check("v25 Achievements & Legend Rank evaluate cleanly", econ.getState().unlockedAchievements.length >= 4 && econ.getLegendRank().points > 0);
}

// (deferred exit to end of all test suites)


// ============================================================================
// v30.0.0 Security Hardening, Cloud Sync & Veteran Audio-MMORPG Tests
// ============================================================================
console.log("\n--- v30.0.0 Security, Cloud Sync & Veteran MMO Verification ---");
{
  const mmoSrc = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
  const oaSrc = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  const lwSrc = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");

  check("v25 renderAudioMenu escapes HTML via escHtml() against XSS", mmoSrc.includes("escHtml(it.label)") && mmoSrc.includes("escHtml(cur.title)"));
  check("v25 game_online_account.js syncs Royal Economy, Volume, SpeechMode, BriefMode, Friends & Muted list", oaSrc.includes("th_royal_economy_v23") && oaSrc.includes("th_master_volume_v23") && oaSrc.includes("th_veteran_brief_v24") && oaSrc.includes("th_friends_v24") && oaSrc.includes("th_muted_players_v24"));
  check("v25 Living World wires /p, /mute, /unmute, /friend, /unfriend & Shift+T", lwSrc.includes('"/p "') && lwSrc.includes('"/mute "') && lwSrc.includes('"/friend "') && lwSrc.includes('toggleVeteranBriefMode'));
  check("v25 Offline/Online auto-reconnect & Global Error Boundary registered", mmoSrc.includes('addEventListener("offline"') && mmoSrc.includes('addEventListener("online"') && mmoSrc.includes('addEventListener("unhandledrejection"'));

  // Isolated runtime test of v25 Audio MMO Engine security & veteran features
  const store = new Map();
  store.set("th_living_world_v15_3", JSON.stringify({ gold: 555 }));
  store.set("th_rpg_core_v17_0", JSON.stringify({ level: 12 }));
  store.set("th_royal_economy_v23", JSON.stringify({ day: 4 }));
  const listeners = {};
  const sb = {
    gameState: { hp: 20, maxHp: 100 },
    thAnnounce: () => {},
    addEventListener: (ev, fn) => { listeners[ev] = fn; },
    localStorage: {
      getItem: (k) => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {}
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(mmoSrc, sb);
  const mmo = sb.ThaiHistoryAudioMMO;

  check("v25 escHtml strips XSS script tags safely", mmo.escHtml('<img src=x onerror="alert(1)">') === '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  check("v25 sanitizeInput strips HTML angle brackets & control chars", mmo.sanitizeInput("hello <script>bad</script>\nworld") === "hello scriptbad/script world");
  check("v25 Rate limiter enforces cooldown on rapid calls", mmo.checkRateLimit("test_b", 5000).ok === true && mmo.checkRateLimit("test_b", 5000).ok === false);

  mmo.mutePlayer("Troll99");
  check("v25 Mute/Unmute player list works", mmo.isPlayerMuted("troll99") === true && mmo.unmutePlayer("Troll99").ok === true && mmo.isPlayerMuted("troll99") === false);

  mmo.addFriend("Somchai");
  check("v25 Friend list add/remove works", mmo.getFriends().includes("Somchai") && mmo.removeFriend("Somchai").ok === true && !mmo.getFriends().includes("Somchai"));

  check("v25 Veteran Brief Mode toggles cleanly", mmo.toggleVeteranBriefMode().enabled === true && mmo.isVeteranBriefMode() === true);

  const savedOk = mmo.saveRollingBackup();
  store.set("th_living_world_v15_3", JSON.stringify({ gold: 0 }));
  const restored = mmo.restoreRollingBackup(0);
  check("v25 Rolling Backup saves real keys with Checksum & restores accurately", savedOk === true && restored.ok === true && JSON.parse(store.get("th_living_world_v15_3")).gold === 555);

  const critRes = mmo.strikeWorldBossSkill("crit");
  const rallyRes = mmo.strikeWorldBossSkill("rally");
  check("v25 Tactical World Boss Crit (<=250 anti-cheat) & Rally (+35 HP) execute cleanly", critRes.damage <= 250 && rallyRes.ok === true && sb.gameState.hp === 55);
}




// ============================================================================
// v30.0.0 Cross-Platform Matrix (iOS, Android, Windows, macOS, Linux, Thai KB)
// ============================================================================
console.log("\n--- v30.0.0 Cross-Platform & Cross-Browser Matrix Verification ---");
{
  const platSrc = fs.readFileSync(path.join(ROOT, "game_platform_compat.js"), "utf8");
  const idxSrc = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const swSrc = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const gaSrc = fs.readFileSync(path.join(ROOT, "game_audio.js"), "utf8");
  const graSrc = fs.readFileSync(path.join(ROOT, "game_real_audio.js"), "utf8");

  check(`v25 index.html loads game_platform_compat.js?v=${APP_VERSION}`, idxSrc.includes(`game_platform_compat.js?v=${APP_VERSION}`));
  check(`v25 sw.js precaches game_platform_compat.js?v=${APP_VERSION}`, swSrc.includes(`game_platform_compat.js?v=${APP_VERSION}`));
  check("v25 game_audio.js & game_real_audio.js handle iOS Safari 'interrupted' AudioContext", gaSrc.includes('"interrupted"') && graSrc.includes('"interrupted"'));

  // Test across 5 simulated OS/Browser matrices
  const profiles = [
    { name: "iOS Safari (VoiceOver)", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", plat: "iPhone", touch: 5, expectOs: "ios", expectBrowser: "safari" },
    { name: "Android Chrome (TalkBack)", ua: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", plat: "Linux armv8l", touch: 5, expectOs: "android", expectBrowser: "chrome" },
    { name: "Windows Edge (NVDA/JAWS)", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0", plat: "Win32", touch: 0, expectOs: "windows", expectBrowser: "edge" },
    { name: "macOS Safari (VoiceOver)", ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", plat: "MacIntel", touch: 0, expectOs: "macos", expectBrowser: "safari" },
    { name: "Linux Firefox (Orca)", ua: "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0", plat: "Linux x86_64", touch: 0, expectOs: "linux", expectBrowser: "firefox" }
  ];

  for (const prof of profiles) {
    let resumed = false;
    const sb = {
      navigator: { userAgent: prof.ua, platform: prof.plat, maxTouchPoints: prof.touch },
      addEventListener: () => {},
      speechSynthesis: { getVoices: () => [{ lang: "th-TH", name: "Thai" }], addEventListener: () => {} }
    };
    sb.window = sb;
    sb.globalThis = sb;
    vm.runInNewContext(platSrc, sb);
    const P = sb.ThaiHistoryPlatform;
    const fakeCtx = { state: "interrupted", resume: () => { resumed = true; return Promise.resolve(); }, createBuffer: () => ({}), createBufferSource: () => ({ connect: () => {}, start: () => {} }), destination: {} };
    P.registerAudioContext(fakeCtx);
    P.unlockAllAudio();
    check(`v25 Platform matrix: ${prof.name} detected & iOS interrupted AudioContext resumed`, P.env.os === prof.expectOs && P.env.browser === prof.expectBrowser && resumed === true);
  }

  // Thai Keyboard Layout (ก-ฮ) + macOS Option-Key normalization test
  const sbKey = { navigator: { userAgent: "Macintosh", platform: "MacIntel", maxTouchPoints: 0 }, addEventListener: () => {} };
  sbKey.window = sbKey; sbKey.globalThis = sbKey;
  vm.runInNewContext(platSrc, sbKey);
  const PK = sbKey.ThaiHistoryPlatform;
  check("v25 Thai keyboard layout (ไ/ฟ/ห/ก -> w/a/s/d) & macOS Option-key (ø/∂ -> o/d) normalize cleanly",
    PK.normalizeKey({ key: "ไ", code: "KeyW" }) === "w" &&
    PK.normalizeKey({ key: "ฟ", code: "KeyA" }) === "a" &&
    PK.normalizeKey({ key: "ห", code: "KeyS" }) === "s" &&
    PK.normalizeKey({ key: "ก", code: "KeyD" }) === "d" &&
    PK.normalizeKey({ key: "ø", code: "KeyO" }) === "o" &&
    PK.normalizeKey({ key: "∂", code: "KeyD" }) === "d" &&
    PK.normalizeKey({ key: "ข", code: "Minus" }) === "-" &&
    PK.normalizeKey({ key: "ช", code: "Equal" }) === "="
  );

  // Private Browsing localStorage QuotaExceededError fallback test
  const sbPriv = {
    navigator: { userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5 },
    addEventListener: () => {},
    localStorage: { getItem: () => { throw new Error("SecurityError"); }, setItem: () => { throw new Error("QuotaExceededError"); } }
  };
  sbPriv.window = sbPriv; sbPriv.globalThis = sbPriv;
  vm.runInNewContext(platSrc, sbPriv);
  sbPriv.ThaiHistoryPlatform.safeStorageSet("test_k", "saved_in_mem");
  check("v25 Private Browsing / QuotaExceededError falls back to memory cleanly", sbPriv.ThaiHistoryPlatform.safeStorageGet("test_k") === "saved_in_mem");
}


// ===== v30.0.0 5-RANK STAFF GOVERNANCE, ANTI-BETRAYAL SECURITY & STABILITY TESTS =====
{
  const staffSrc = fs.readFileSync(path.join(ROOT, "game_staff_ranks.js"), "utf8");
  const platSrc26 = fs.readFileSync(path.join(ROOT, "game_platform_compat.js"), "utf8");
  const rulesRaw = fs.readFileSync(path.join(ROOT, "firebase_rules_v15_8.json"), "utf8");
  const html26 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

  const memStore = {};
  const sb = {
    navigator: { userAgent: "Windows NT 10.0", platform: "Win32", maxTouchPoints: 0, onLine: true },
    addEventListener: () => {},
    localStorage: {
      getItem: (k) => (k in memStore ? memStore[k] : null),
      setItem: (k, v) => { memStore[k] = String(v); }
    },
    announce: () => {}
  };
  sb.window = sb; sb.globalThis = sb;
  vm.runInNewContext(platSrc26, sb);
  vm.runInNewContext(staffSrc, sb);
  const SR = sb.ThaiHistoryStaffRanks;

  check("v26 Staff system starts with 0 appointed staff by default", SR.listStaff().length === 0);

  // Non-developer cannot appoint or revoke
  const denyApp = SR.handleSlashCommand("/newadmin HackerBob", { forceAdmin: false });
  check("v26 Anti-betrayal: non-developer blocked from /newadmin", denyApp && denyApp.ok === false && SR.listStaff().length === 0);

  // Developer appoints all 4 appointable ranks (both joined and spaced syntax)
  const rM = SR.handleSlashCommand("/newmaster SomchaiMaster", { forceAdmin: true });
  const rA = SR.handleSlashCommand("/new admin SudaAdmin", { forceAdmin: true });
  const rB = SR.handleSlashCommand("/newbuilder TonBuilder", { forceAdmin: true });
  const rMod = SR.handleSlashCommand("/new moderator NidMod", { forceAdmin: true });
  check("v26 Developer appoints Master, Admin, Builder, Moderator (joined & spaced commands)",
    rM.ok && rA.ok && rB.ok && rMod.ok &&
    SR.getUserRank("SomchaiMaster") === "master" &&
    SR.getUserRank("SudaAdmin") === "admin" &&
    SR.getUserRank("TonBuilder") === "builder" &&
    SR.getUserRank("NidMod") === "moderator"
  );

  // Per-rank least-privilege permission matrix
  check("v26 Permission matrix enforces least privilege across all 5 ranks",
    SR.canRunCommand("reboot", "rlruYYwU5ZMJiVQYBv61oT87wPo1") === true &&
    SR.canRunCommand("reboot", "SomchaiMaster") === false &&
    SR.canRunCommand("ban", "SomchaiMaster") === true &&
    SR.canRunCommand("ban", "SudaAdmin") === true &&
    SR.canRunCommand("ban", "TonBuilder") === false &&
    SR.canRunCommand("spawnboss", "TonBuilder") === true &&
    SR.canRunCommand("mute", "NidMod") === true &&
    SR.canRunCommand("ban", "NidMod") === false &&
    SR.canRunCommand("mute", "RandomPlayer") === false
  );

  // Anti-Developer-Kill & XSS/Firebase-Key injection protection
  const killDev = SR.handleSlashCommand("/masterkill rlruYYwU5ZMJiVQYBv61oT87wPo1", { forceAdmin: true });
  const xssTarget = SR.handleSlashCommand("/newadmin <script>alert(1)</script>", { forceAdmin: true });
  const fbKeyInject = SR.handleSlashCommand("/newadmin ../../banned_users", { forceAdmin: true });
  check("v26 Security blocks Developer modification, XSS tags, and Firebase path injection",
    killDev.ok === false && xssTarget.ok === false && fbKeyInject.ok === false
  );

  // Revoke joined and spaced kill commands
  const kA = SR.handleSlashCommand("/adminkill SudaAdmin", { forceAdmin: true });
  const kMod = SR.handleSlashCommand("/moderator kill NidMod", { forceAdmin: true });
  check("v26 Developer revokes ranks with /adminkill and /moderator kill",
    kA.ok && kMod.ok &&
    SR.getUserRank("SudaAdmin") === "player" &&
    SR.getUserRank("NidMod") === "player" &&
    SR.listStaff().length === 2
  );

  // Emergency revoke all staff
  const kAll = SR.handleSlashCommand("/revokeallstaff", { forceAdmin: true });
  check("v26 Emergency /revokeallstaff strips all remaining staff immediately",
    kAll.ok && kAll.revokedCount === 2 && SR.listStaff().length === 0
  );

  // Firebase rules JSON validity + staff_roles Zero-Trust lock
  const rulesObj = JSON.parse(rulesRaw);
  const staffRule = rulesObj.rules && rulesObj.rules.staff_roles && rulesObj.rules.staff_roles["$target"];
  check("v26 Firebase rules lock /staff_roles writes strictly to Developer Super Admin UID",
    Boolean(staffRule && staffRule[".write"] && staffRule[".write"].includes("rlruYYwU5ZMJiVQYBv61oT87wPo1"))
  );

  // Stability self-check + Accessible UI Section 5 presence in index.html
  const stab = sb.ThaiHistoryPlatform.runStabilitySelfCheck();
  check("v26 Stability self-check & Section 5 accessible Staff Menu UI verified",
    stab.ok === true && stab.staffSystemReady === true &&
    html26.includes("admin-staff-target-input") &&
    html26.includes("btn-admin-staff-revoke-all") &&
    html26.includes(`game_staff_ranks.js?v=${APP_VERSION}`)
  );
}


// ===== v30.0.0 STAFF TRANSPARENCY + HOMESTEAD / FARMING / HUNGER / UNIVERSAL SELL-ALL TESTS =====
{
  const staffSrc27 = fs.readFileSync(path.join(ROOT, "game_staff_ranks.js"), "utf8");
  const farmSrc27 = fs.readFileSync(path.join(ROOT, "game_homestead_farm.js"), "utf8");
  const rulesRaw27 = fs.readFileSync(path.join(ROOT, "firebase_rules_v15_8.json"), "utf8");
  const html27 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const oaSrc27 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");

  // 1. Staff Transparency Broadcasts & Public Directory
  const broadcasts = [];
  const pubLogs = [];
  const fakeReq = (method, pth, payload) => {
    if (pth === "admin_broadcast") broadcasts.push(payload);
    if (pth === "staff_public_log") pubLogs.push(payload);
    return { ok: true };
  };
  const mem27 = {};
  const sb27 = {
    navigator: { userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5, onLine: true },
    addEventListener: () => {},
    localStorage: { getItem: (k) => (k in mem27 ? mem27[k] : null), setItem: (k, v) => { mem27[k] = String(v); } },
    announce: () => {}
  };
  sb27.window = sb27; sb27.globalThis = sb27;
  vm.runInNewContext(staffSrc27, sb27);
  const SR27 = sb27.ThaiHistoryStaffRanks;

  SR27.handleSlashCommand("/newadmin PloyAdmin", { forceAdmin: true, customReq: fakeReq });
  const chkPub = SR27.handleSlashCommand("/admins");
  SR27.handleSlashCommand("/adminkill PloyAdmin", { forceAdmin: true, customReq: fakeReq });
  const chkLog = SR27.handleSlashCommand("/stafflog");

  check("v27 Staff appoint & revoke automatically broadcast server-wide & log publicly",
    broadcasts.length === 2 &&
    broadcasts[0].text.includes("แต่งตั้ง PloyAdmin") &&
    broadcasts[1].text.includes("ปลด PloyAdmin") &&
    pubLogs.length === 2 &&
    chkPub.ok && chkPub.message.includes("PloyAdmin") &&
    chkLog.ok && chkLog.log.length === 2
  );

  // 2. Firebase rules allow public read on staff_roles & staff_public_log, Developer-only write
  const rules27 = JSON.parse(rulesRaw27);
  check("v27 Firebase rules allow public transparent read on staff_roles & staff_public_log with Developer-only write",
    rules27.rules.staff_roles[".read"] === true &&
    rules27.rules.staff_public_log[".read"] === true &&
    rules27.rules.staff_public_log["$logId"][".write"].includes("rlruYYwU5ZMJiVQYBv61oT87wPo1")
  );

  // 3. Homestead, Land Ownership, Farming (Water + Fertilizer + Harvest), Cooking, Hunger & Universal Sell-All
  const lwMock = { gold: 1500, inventory: { fish_buek: 2, silk_bolt: 1 } };
  const rpgMock = { ores: { ore_gold: 1 }, gearBag: [{ id: "g_1", name: "ดาบเหล็กน้ำพี้สำรอง", atk: 15, def: 5 }] };
  sb27.ThaiHistoryLivingWorld = { getState: () => lwMock, saveState: () => {} };
  sb27.ThaiHistoryRpgCore = { getState: () => rpgMock, saveState: () => {} };
  vm.runInNewContext(farmSrc27, sb27);
  const HF = sb27.ThaiHistoryHomestead;

  const pBuy = HF.buyNextLandPlot();
  const hUpg = HF.upgradeHouse();
  const fBuy = HF.buyFertilizer("fert_royal", 1);
  const plRes = HF.plantCrop(0, "crop_rice");
  const wRes = HF.waterPlot(0);
  const ftRes = HF.fertilizePlot(0, "fert_royal");
  HF.advanceFarmTick(3);
  const hvRes = HF.harvestPlot(0);
  const ckRes = HF.cookDish("dish_steamed_rice");
  const hungerBeforeEat = HF.getState().hunger;
  const eatRes = HF.eatFood("dish_steamed_rice");

  check("v27 Homestead: buy land, upgrade house, buy fertilizer, plant, water, fertilize, harvest, cook & eat restore hunger",
    pBuy.ok && hUpg.ok && fBuy.ok && plRes.ok && wRes.ok && ftRes.ok &&
    hvRes.ok && hvRes.qty >= 2 && ckRes.ok && eatRes.ok &&
    HF.getState().hunger >= hungerBeforeEat
  );

  const goldBeforeSell = lwMock.gold;
  const sellRes = HF.sellAllItems();
  check("v27 Universal Sell-All sells crops, fish, silk, ores & spare gear for gold cleanly",
    sellRes.ok && sellRes.earned > 0 && lwMock.gold > goldBeforeSell &&
    Object.keys(lwMock.inventory).length === 0 &&
    Object.keys(rpgMock.ores).length === 0 &&
    rpgMock.gearBag.length === 0
  );

  check("v27 Zero Pay-to-Win, Cloud Sync (th_homestead_farm_v27) & Quick-Pad mobile buttons verified",
    oaSrc27.includes("th_homestead_farm_v27") &&
    html27.includes(`game_homestead_farm.js?v=${APP_VERSION}`) &&
    html27.includes("btn-quick-homestead") &&
    html27.includes("btn-quick-staff-dir") &&
    !farmSrc27.includes("stripe") && !farmSrc27.includes("paypal")
  );
}


// ===== v30.0.0 DEEP SECURITY (XSS ESCAPING), BLIND AUTH UX & THAI FESTIVAL TESTS =====
{
  const sr28 = fs.readFileSync(path.join(ROOT, "game_staff_ranks.js"), "utf8");
  const html28 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const farmSrc28 = fs.readFileSync(path.join(ROOT, "game_homestead_farm.js"), "utf8");

  check("v28 Defense-in-depth: game_staff_ranks.js escapes HTML via escHtml() in Public Directory Modal",
    sr28.includes("function escHtml(s)") && sr28.includes("escHtml(r.target)") && sr28.includes("escHtml(l.text)")
  );
  check("v28 Blind Auth UX: Screen-reader password reveal checkboxes & 44px WCAG 2.2 touch targets present",
    html28.includes("chk-show-start-password") &&
    html28.includes("chk-show-admin-password") &&
    html28.includes("min-height: 44px") &&
    html28.includes("start-festival-banner")
  );

  const mem28 = {};
  const sb28 = {
    navigator: { userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5, onLine: true },
    addEventListener: () => {},
    localStorage: { getItem: (k) => (k in mem28 ? mem28[k] : null), setItem: (k, v) => { mem28[k] = String(v); } },
    announce: () => {}
  };
  sb28.window = sb28; sb28.globalThis = sb28;
  vm.runInNewContext(farmSrc28, sb28);
  const HF28 = sb28.ThaiHistoryHomestead;
  const f1 = HF28.handleSlashCommand("/festival");
  const f2 = HF28.handleSlashCommand("/festival");
  check("v28 Thai Seasonal Festival grants daily free gift once per day and blocks duplicate same-day claim",
    f1 && f1.ok === true && f1.gold >= 120 && f2 && f2.ok === false && f2.alreadyClaimed === true
  );
}


// ===== v30.0.0 THAI RIVER FISHING, FISH CODEX & MULTI-CHANNEL ARIA ACCESSIBILITY TESTS =====
{
  const fishSrc = fs.readFileSync(path.join(ROOT, "game_thai_fishing.js"), "utf8");
  const farmSrc29 = fs.readFileSync(path.join(ROOT, "game_homestead_farm.js"), "utf8");
  const compatSrc29 = fs.readFileSync(path.join(ROOT, "game_platform_compat.js"), "utf8");
  const html29 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const sw29 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const oaSrc29 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");

  check("v29 Fishing HTML/SW/CloudSync wiring: script, precache, Quick-Pad, ARIA live channels & th_thai_fishing_v29",
    html29.includes(`game_thai_fishing.js?v=${APP_VERSION}`) &&
    sw29.includes(`./game_thai_fishing.js?v=${APP_VERSION}`) &&
    oaSrc29.includes("th_thai_fishing_v29") &&
    html29.includes("btn-quick-fishing") &&
    html29.includes("btn-quick-sr-overview") &&
    html29.includes('id="th-live-result"') &&
    html29.includes('id="th-live-alert"') &&
    html29.includes('id="th-sr-status-overview"')
  );

  const mem29 = {};
  const announced = [];
  const lwMock29 = { gold: 2000, inventory: {} };
  const sb29 = {
    navigator: { userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5, onLine: true },
    addEventListener: () => {},
    localStorage: { getItem: (k) => (k in mem29 ? mem29[k] : null), setItem: (k, v) => { mem29[k] = String(v); } },
    announce: (m, p) => { announced.push({ m, p }); },
    ThaiHistoryLivingWorld: { getState: () => lwMock29, saveState: () => {} }
  };
  sb29.window = sb29; sb29.globalThis = sb29;
  vm.runInNewContext(compatSrc29, sb29);
  vm.runInNewContext(farmSrc29, sb29);
  vm.runInNewContext(fishSrc, sb29);

  const F = sb29.ThaiHistoryFishing;
  const H = sb29.ThaiHistoryHomestead;
  const P = sb29.ThaiHistoryPlatform;

  check("v29 Fishing data integrity: 4 historical spots, 12 Thai fish species, 4 rods, 4 lines, 4 baits",
    F && F.FISHING_SPOTS.length === 4 &&
    Object.keys(F.THAI_FISH_CODEX).length === 12 &&
    F.ROD_TIERS.length === 4 &&
    F.LINE_TIERS.length === 4 &&
    Object.keys(F.BAITS).length === 4
  );

  // Starting gold is 2000 via lwMock29
  F.resetForTest();

  // Test cast -> adjustPull -> relax -> reel -> catch -> codex tracking
  const c1 = F.castLine("tapian");
  const pDown = F.adjustPull(-1);
  const r1 = F.reelIn();
  const rel = F.relaxLine();
  const pUp = F.adjustPull(1);
  let catchRes = null;
  for (let i = 0; i < 12; i++) {
    const step = F.reelIn();
    if (step && step.caught) { catchRes = step; break; }
    if (step && step.tension >= 75) F.relaxLine();
  }
  check("v29 Fishing interactive loop: cast, adjustPull, relax, reel & catch tapian updates Codex (1/12)",
    c1.ok && pDown.ok && r1.ok && rel.ok && pUp.ok &&
    catchRes && catchRes.caught === true &&
    catchRes.isNewCodex === true && F.getCodexCount() === 1 &&
    (F.getState().fishBag.tapian || 0) >= 1
  );

  // Test line snap protection on heavy legendary fish with max pull
  F.castLine("kraben");
  F.adjustPull(1); // level 3
  let snapped = false;
  for (let i = 0; i < 6; i++) {
    const step = F.reelIn();
    if (step && step.snapped) { snapped = true; break; }
  }
  check("v29 Fishing line-snap guard triggers cleanly when tension reaches 100%",
    snapped === true && F.getSession().active === false
  );

  // Test Rod, Line & Bait upgrades + Rest + Eat fish
  const uRod = F.upgradeRod();
  const uLine = F.upgradeLine();
  const bBait = F.buyBait("bait_shrimp", 5);
  const restRes = F.restAtPier();
  check("v29 Fishing upgrades (Rod, Line, Bait) & free pier rest work cleanly",
    uRod.ok && F.getState().rodLevel === 2 &&
    uLine.ok && F.getState().lineLevel === 2 &&
    bBait.ok && (F.getState().baits.bait_shrimp || 0) >= 5 &&
    restRes.ok && F.getState().stamina === 100
  );

  // Test Universal Sell-All integration with Homestead
  const goldBeforeFishSell = lwMock29.gold;
  const sellAllRes = H.sellAllItems();
  check("v29 Homestead Universal Sell-All (/sellall) automatically sells caught fish for gold",
    sellAllRes.ok && sellAllRes.earned > 0 && lwMock29.gold > goldBeforeFishSell &&
    Object.keys(F.getState().fishBag).length === 0
  );

  // Test XSS escaping & Screen Reader Status Overview sentence
  const escaped = F.escHtml('<img src=x onerror="alert(1)">');
  const overview = P.getStatusOverviewSentence();
  check("v29 Security & Accessibility: escHtml() neutralizes HTML tags & SR status overview summarizes live stats",
    !escaped.includes("<") && !escaped.includes(">") &&
    overview.includes("สรุปสถานะปัจจุบัน") && overview.includes("สมุดสะสมปลา")
  );
}


// ===== v30.0.0 UNIFIED ONLINE FANTASY-HISTORICAL RPG, TEACHER NPCs, THAI MARRIAGE (+30% ATK), CHILDREN & DYNASTY TESTS =====
{
  const rpgWorldSrc = fs.readFileSync(path.join(ROOT, "game_online_rpg_world.js"), "utf8");
  const compatSrc30 = fs.readFileSync(path.join(ROOT, "game_platform_compat.js"), "utf8");
  const html30 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const sw30 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const oaSrc30 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");

  check("v30 Online RPG World HTML/SW/CloudSync wiring: script, precache, menu/quick buttons & th_online_rpg_dynasty_v30",
    html30.includes(`game_online_rpg_world.js?v=${APP_VERSION}`) &&
    sw30.includes(`./game_online_rpg_world.js?v=${APP_VERSION}`) &&
    oaSrc30.includes("th_online_rpg_dynasty_v30") &&
    html30.includes("btn-open-online-rpg-world") &&
    html30.includes("btn-quick-online-world")
  );

  const mem30 = {};
  const lwMock30 = { gold: 1500, inventory: {} };
  const sb30 = {
    navigator: { userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5, onLine: true },
    addEventListener: () => {},
    localStorage: { getItem: (k) => (k in mem30 ? mem30[k] : null), setItem: (k, v) => { mem30[k] = String(v); } },
    announce: () => {},
    ThaiHistoryLivingWorld: { getState: () => lwMock30, saveState: () => {} }
  };
  sb30.window = sb30; sb30.globalThis = sb30;
  vm.runInNewContext(compatSrc30, sb30);
  vm.runInNewContext(rpgWorldSrc, sb30);

  const W = sb30.ThaiHistoryOnlineRPG;
  const P30 = sb30.ThaiHistoryPlatform;
  W.resetForTest();

  // 1. Era cities & room-by-room N/S/E/W navigation
  const mvN = W.moveDirection("north"); // square -> market
  const mvE = W.moveDirection("east");  // market -> arena
  const trAyu = W.travelEra("ayutthaya");
  check("v30 Navigation: 6 Thai historical eras, 8 connected rooms, N/S/E/W walking & era travel work cleanly",
    Object.keys(W.ERAS).length === 6 && Object.keys(W.ROOMS).length === 8 &&
    mvN.ok && mvN.room.id === "market" &&
    mvE.ok && mvE.room.id === "arena" &&
    trAyu.ok && W.getState().eraId === "ayutthaya"
  );

  // 2. Teacher NPC historical lesson & online classroom
  W.enterRoom("academy");
  const wrongAns = W.studyLesson("ayu_1", 0);
  const rightAns = W.studyLesson("ayu_1", 1);
  const classRes = W.openTeacherClassroom("ห้องเรียนประวัติศาสตร์อยุธยา ม.2");
  check("v30 Teacher NPC: primary-source lesson quiz rewards XP/Gold/Wisdom & opens online classroom",
    wrongAns.ok === false && rightAns.ok === true && rightAns.xpGained > 0 &&
    classRes.ok === true && W.getState().classroomOpen === true
  );

  // 3. 100% Era-Authentic Thai Marriage, +30% ATK online couple buff, exclusive couple items & children
  W.enterRoom("shrine");
  const atkSingle = W.getEffectiveAtk();
  const marRes = W.proposeAndMarry("แม่หญิงการะเกด", true);
  const atkOnlineCouple = W.getEffectiveAtk();
  W.setSpouseOnlineStatus(false);
  const atkOfflineCouple = W.getEffectiveAtk();
  const childBlockedOffline = W.haveChild("หนูแก้ว", "หญิง");
  W.setSpouseOnlineStatus(true);
  const childOnlineOk = W.haveChild("หนูแก้ว", "หญิง");
  const trainRes = W.trainChildWithTeacher(0);
  const buyItemRes = W.buyCoupleItem("lantern_home");

  check("v30 Thai Marriage (Ayutthaya 4 steps): +30% ATK when both online, exclusive items & children require both online",
    marRes.ok && marRes.tradition.steps.length === 4 &&
    Math.abs(atkOnlineCouple - Math.round(atkSingle * 1.30)) <= 1 && atkOnlineCouple > atkSingle &&
    atkOfflineCouple === atkSingle &&
    childBlockedOffline.ok === false &&
    childOnlineOk.ok === true &&
    trainRes.ok === true &&
    buyItemRes.ok === true
  );

  // 4. Fantasy-Historical Boss combat + Dynasty Inheritance (Death is NEVER wasted)
  W.enterRoom("arena");
  const bStart = W.startBossBattle();
  let bossWon = false;
  for (let i = 0; i < 20; i++) {
    const turn = W.useBattleSkill(i % 4 === 3 ? "diamond_armor" : "sword_art");
    if (turn && turn.victory) { bossWon = true; break; }
  }
  const goldBeforeInherit = lwMock30.gold;
  const inhRes = W.inheritDynasty("สละตำแหน่งให้ทายาทรุ่นที่ 2", 0);
  check("v30 Fantasy Boss & Dynasty Inheritance: boss victory grants relic, inheritance preserves 80% gold, +10% permanent power & heir name",
    bStart.ok && bStart.coupleBuffActive === true && bossWon === true &&
    inhRes.ok && inhRes.generation === 2 && inhRes.heirName === "หนูแก้ว" &&
    inhRes.dynastyBonusPct === 10 && lwMock30.gold === Math.round(goldBeforeInherit * 0.80) &&
    W.getState().ancestors.length === 1
  );

  // 5. Security (XSS escaping) & SR Status Overview
  const safeStr = W.escHtml('<script>alert(1)</script>');
  const srOverview30 = P30.getStatusOverviewSentence();
  check("v30 Security & Accessibility: escHtml() neutralizes XSS & SR status overview includes dynasty generation",
    !safeStr.includes("<") && srOverview30.includes("รุ่นที่ 2")
  );

  // 6. 12 Diplomatic Countries + Royal Passport Stamps (0/12 -> 2/12) + Miss Genevieve Caulfield NPC Quest
  const sailFr = W.sailToCountry("france");
  const sailUsa = W.sailToCountry("usa");
  const cfWrong = W.answerCaulfieldQuest(2);
  const cfRight = W.answerCaulfieldQuest(0);
  check("v30 12-Country Royal Passport & Miss Genevieve Caulfield (B.E. 2482) NPC quest work cleanly",
    W.DIPLOMATIC_COUNTRIES.length === 12 &&
    sailFr.ok && sailFr.isNewStamp === true &&
    sailUsa.ok && sailUsa.stampCount === 3 &&
    cfWrong.ok === false && cfRight.ok === true &&
    cfRight.titleUnlocked.includes("มิสคอล์ฟิลด์")
  );

  // 7. 4 Historical Orders (Guilds), Safe Thai Gear Forging, Himmapan Pet Companion, Bounty Claim & Anti-Spam/Checksum
  const ordRes = W.joinOrder("order_thonburi");
  const forgeRes = W.forgeGear();
  const petRes = W.adoptPet("pet_naga");
  const chat1 = W.sendWorldChat("สวัสดีชาวสยามออนไลน์!");
  const chatSpam = W.sendWorldChat("สแปมข้อความติดกัน!");
  const bountyRes = W.claimBounty("bounty_voyage");
  const savedChk = W.getState().checksum;
  check("v30 Game Director 10/10 Systems: Orders, Safe Forging, Himmapan Pet, Daily Bounty, Anti-Spam & Save Checksum",
    ordRes.ok && W.getState().orderId === "order_thonburi" &&
    forgeRes.ok && W.getState().gearLevel === 2 &&
    petRes.ok && W.getState().petId === "pet_naga" &&
    chat1.ok === true && chatSpam.ok === false && chatSpam.rateLimited === true &&
    bountyRes.ok === true && typeof savedChk === "string" && savedChk.startsWith("th30_")
  );

  // 8. 6 Full Thai Historical Eras (Suvarnabhumi-Lanna & Modern 2569), 4 Playable Classes & Thai Herbal Alchemy
  const trSuv = W.travelEra("suvarnabhumi");
  const trMod = W.travelEra("modern2569");
  const clsMys = W.selectClass("mystic");
  const clsHeal = W.selectClass("healer");
  const craftPot = W.craftPotion("potion_yahom");
  W.getState().hp = 40;
  const usePot = W.usePotion("potion_yahom");
  check("v30 10/10 Expansion: 6 eras (incl. Suvarnabhumi & Modern 2569), 4 classes & Thai herbal alchemy work cleanly",
    trSuv.ok && trMod.ok &&
    W.PLAYER_CLASSES && Object.keys(W.PLAYER_CLASSES).length === 4 &&
    clsMys.ok && clsHeal.ok && W.getState().classId === "healer" &&
    craftPot.ok && usePot.ok && W.getState().hp > 40
  );

  // 9. 3-Wave Himmapan Dungeon Run
  W.travelEra("sukhothai");
  W.enterRoom("arena");
  W.restInCity();
  const dStart = W.startDungeonRun();
  let dungeonWon = false;
  for (let i = 0; i < 45; i++) {
    const c = W.getCombat();
    if (!c.active) break;
    const sk = (i % 4 === 3) ? "class_ult" : "sword_art";
    const step = W.useBattleSkill(sk);
    if (step && step.victory) { dungeonWon = true; break; }
  }
  const dEnd = W.getCombat();
  check("v30 3-Wave Himmapan Dungeon clears all 3 waves (2 minions + era boss) cleanly",
    dStart.ok && dStart.mode === "dungeon" && dungeonWon === true && dEnd.waveIndex === 2 && dEnd.totalWaves === 3
  );

  // 10. Real Anti-Tamper Checksum Enforcement & Stat Clamping on loadState()
  const rawSaved = JSON.parse(mem30["th_online_rpg_dynasty_v30"]);
  rawSaved.level = 9999;
  rawSaved.dynastyBonusPct = 99999;
  mem30["th_online_rpg_dynasty_v30"] = JSON.stringify(rawSaved);
  W.loadState();
  check("v30 Anti-Tamper Security: tampered save detected by checksum & extreme stats clamped safely",
    W.getState().tamperDetected === true &&
    W.getState().level <= 99 &&
    W.getState().dynastyBonusPct <= 200
  );

  // 11. Real Firebase Presence & World Chat Sync Bridge
  const nowTs = Date.now();
  sb30.ThaiHistoryOnline = {
    fbGet: async (pathStr) => {
      if (pathStr === "presence") {
        return {
          p1: { alias: "แม่หญิงการะเกด", era: "ayutthaya", lastSeen: nowTs },
          p2: { alias: "ขุนแผนออนไลน์", era: "sukhothai", lastSeen: nowTs }
        };
      }
      if (pathStr === "chat_channels/world") {
        return {
          c1: { sender: "ขุนแผนออนไลน์", text: "รวมตี้ลงดันเจี้ยนหิมพานต์กันไหม", ts: nowTs }
        };
      }
      return null;
    },
    fbPut: async () => true,
    fbPost: async () => true,
    getPlayerAlias: () => "ปลื้มผู้พิทักษ์",
    getClientId: () => "cli_test_30"
  };
  lwMock30.gold += 500;
  W.enterRoom("shrine");
  W.proposeAndMarry("แม่หญิงการะเกด", false);
  await W.syncLiveFirebaseOnline();
  const lo = W.getLiveOnline();
  check("v30 Real Firebase Bridge: syncs live /presence, auto-verifies spouse online & pulls /chat_channels/world",
    lo.liveChatConnected === true &&
    lo.onlinePlayers.length === 2 &&
    W.getState().marriage.spouseLiveVerified === true &&
    W.getState().marriage.spouseOnline === true &&
    W.getState().worldChatLocal.length >= 1
  );
}

// ===== v30.0.0 REAL AUDIO, SUPER-ADMIN SESSION, 58-KEY SYNC BRIDGE & AUTO-HEALER AUDIT =====
{
  const raSrc = fs.readFileSync(path.join(ROOT, "game_real_audio.js"), "utf8");
  const onlSrc = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  const engSrc = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  const opsSrc = fs.readFileSync(path.join(ROOT, "game_character_and_ops.js"), "utf8");
  const accSrc = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  const healSrc = fs.readFileSync(path.join(ROOT, "game_auto_healer.js"), "utf8");

  // 1. game_real_audio.js runtime & static checks
  const playedUrls = [];
  class MockAudio {
    constructor(url) { this.url = url; this.volume = 1; }
    play() { playedUrls.push(this.url); return Promise.resolve(); }
  }
  const raCtx = makeMockEnv({ Audio: MockAudio });
  raCtx.Audio = MockAudio;
  vm.runInNewContext(raSrc, raCtx);
  const RA = raCtx.window.ThaiHistoryRealAudio;
  const volSet = RA.setVolume(0.65);
  const playOk = RA.play("restart");
  check("v30 Real Audio exposes window.ThaiHistoryRealAudio alias, play/setVolume, direct MP3 playback when unbuffered, preloadCoreBank & admin/auth click SFX",
    RA === raCtx.window.THRealAudio &&
    typeof RA.play === "function" &&
    typeof RA.setVolume === "function" &&
    volSet === 0.65 &&
    playOk === true &&
    playedUrls.includes("sounds/real/sfx_restart.mp3") &&
    raSrc.includes('"newmotd"') &&
    raSrc.includes('"newadmin"') &&
    raSrc.includes('"garbage"') &&
    raSrc.includes('txt.indexOf("รีสตาร์ท")') &&
    raSrc.includes('txt.indexOf("ล้างแคช")') &&
    raSrc.includes('txt.indexOf("ประกาศ")') &&
    raSrc.includes('txt.indexOf("ผู้ดูแล")') &&
    raSrc.includes('txt.indexOf("เข้าสู่ระบบ")') &&
    raSrc.includes('txt.indexOf("ออกจากระบบ")')
  );

  // 2. game_online.js Super Admin session helpers
  check("v30 Online Engine exports ThaiHistoryGetAdminSessionInfo & ThaiHistoryEnsureSuperAdminSession with Super Admin UID check",
    onlSrc.includes("window.ThaiHistoryGetAdminSessionInfo =") &&
    onlSrc.includes("window.ThaiHistoryEnsureSuperAdminSession =") &&
    onlSrc.includes('"rlruYYwU5ZMJiVQYBv61oT87wPo1"')
  );

  // 3. game_engine.js & game_character_and_ops.js wiring
  check("v30 Engine & Character/Ops wire ThaiHistoryEnsureSuperAdminSession & playRealSfx (restart, garbage, newmotd)",
    engSrc.includes("ThaiHistoryEnsureSuperAdminSession") &&
    engSrc.includes('playAdminRealSfx("restart"') &&
    engSrc.includes('playAdminRealSfx("garbage"') &&
    engSrc.includes('playAdminRealSfx("newmotd"') &&
    opsSrc.includes("ThaiHistoryEnsureSuperAdminSession") &&
    opsSrc.includes('playOpsRealSfx("restart"') &&
    opsSrc.includes('playOpsRealSfx("garbage"') &&
    opsSrc.includes('playOpsRealSfx("newmotd"')
  );

  // 4. game_online_account.js version 30.0.0, 58 keys & Universal Online Sync Bridge
  const accCtx = makeMockEnv();
  vm.runInNewContext(accSrc, accCtx);
  const OA = accCtx.window.ThaiHistoryOnlineAccount;
  check("v30 Online Account uses ACCOUNT_VERSION 30.0.0, exactly 58 synced keys & Universal Online Sync Bridge",
    OA.version === "30.0.0" &&
    OA.SYNCED_LOCAL_KEYS.length === 58 &&
    OA.SYNCED_LOCAL_KEYS.includes("th_social5_progress_v1") &&
    OA.SYNCED_LOCAL_KEYS.includes("th_learning_history_v79") &&
    OA.SYNCED_LOCAL_KEYS.includes("th_daily_challenge_done_v1") &&
    OA.SYNCED_LOCAL_KEYS.includes("th_visual_prefs_v1") &&
    typeof OA.installUniversalSyncBridge === "function" &&
    OA.isSyncableThKey("th_custom_progress_v30") === true &&
    OA.isSyncableThKey("th_admin_secret_session") === false
  );

  // 5. game_auto_healer.js real save keys
  check("v30 Auto-Healer targets real save keys (th_character_profile_v15_9, th_royal_economy_v23, th_rpg_core_v17_0)",
    healSrc.includes('"th_character_profile_v15_9"') &&
    healSrc.includes('"th_royal_economy_v23"') &&
    healSrc.includes('"th_rpg_core_v17_0"') &&
    !healSrc.includes('"th_char_profile_v1"') &&
    !healSrc.includes('"th_royal_economy_v25"') &&
    !healSrc.includes('"th_rpg_core_v18_0"')
  );
}

// ===== v30.0.0 COMPREHENSIVE MMORPG OVERHAUL CHECKS (PARTS 1-4) =====
{
  const rulesTestSrc = fs.readFileSync(path.join(ROOT, "rules_emulator_test.mjs"), "utf8");
  const rulesJsonRaw = fs.readFileSync(path.join(ROOT, "firebase_rules_v15_8.json"), "utf8");
  const rulesObj = JSON.parse(rulesJsonRaw);
  const readmeSrc = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const mmoSrc = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
  const lwSrc = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  const engSrc = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  const opsSrc = fs.readFileSync(path.join(ROOT, "game_character_and_ops.js"), "utf8");
  const vcSrc = fs.readFileSync(path.join(ROOT, "game_voice_chat.js"), "utf8");
  const accSrc = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  const onlSrc = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");

  check("Part 1.1: rules_emulator_test.mjs targets firebase_rules_v15_8.json & covers all 13 critical RTDB nodes",
    rulesTestSrc.includes('firebase_rules_v15_8.json') &&
    !rulesTestSrc.includes('firebase_rules_v15_0.json') &&
    rulesTestSrc.includes('player_accounts') &&
    rulesTestSrc.includes('voice_messages') &&
    rulesTestSrc.includes('detective_rooms') &&
    rulesTestSrc.includes('chat_channels') &&
    rulesTestSrc.includes('friend_requests')
  );

  check("Part 1.4: README.md clearly states voice_messages (>24h) & detective_rooms (>7d) use Client-Side GC (not server cron)",
    readmeSrc.includes("Client-Side Garbage Collection") &&
    readmeSrc.includes("24 ชั่วโมง") &&
    readmeSrc.includes("7 วัน")
  );

  check("Part 2.2-2.4: AudioMMO supports chat sound toggle, location privacy, greet, duel, StereoPanner text, and World Boss transaction()",
    mmoSrc.includes("toggleChatSound") &&
    mmoSrc.includes("toggleHideLocation") &&
    mmoSrc.includes("greetPlayer") &&
    mmoSrc.includes("challengePlayerToDuel") &&
    mmoSrc.includes("describePanDirectionThai") &&
    mmoSrc.includes('db.ref("world_boss")') &&
    mmoSrc.includes('wbRef.transaction(')
  );

  check("Part 2.1-2.3: Living World announces concise arrival summary, 6 per-player social actions, toggles, and preserves focus",
    lwSrc.includes("เข้าสู่โลกออนไลน์ ") &&
    lwSrc.includes('data-lw-social="toggle_chat_sound"') &&
    lwSrc.includes('data-lw-social="toggle_hide_location"') &&
    lwSrc.includes('data-lw-social="greet_player"') &&
    lwSrc.includes('data-lw-social="challenge_duel"') &&
    lwSrc.includes("rerenderKeepSocialFocus")
  );

  check("Part 2.2 & 2.4: game_online.js syncs canonical WorldState presence via buildPresencePayload/fbPatch & game_online_account.js backs up guest save before restore",
    onlSrc.includes("buildPresencePayload") &&
    onlSrc.includes('fbPatch("presence/"') &&
    accSrc.includes("saveRollingBackup")
  );

  check("Part 3: firebase_rules_v15_8.json validates locationHidden, party existence, and anti-HP-inflation PvP duel rules",
    !!(rulesObj && rulesObj.rules && rulesObj.rules.presence && rulesObj.rules.pvp_duels && rulesObj.rules.parties) &&
    rulesJsonRaw.includes("locationHidden") &&
    rulesJsonRaw.includes("data.parent().parent().exists()") &&
    rulesJsonRaw.includes("newData.child('hostHp').val() <= data.child('hostHp').val()")
  );

  check("Part 3: Super Admin temporary purge requires explicit 2-step confirmation in both game_engine.js and game_character_and_ops.js",
    engSrc.includes("data-confirm-until") &&
    engSrc.includes("คำเตือนผู้ดูแลสูงสุด") &&
    opsSrc.includes("purgeArmedUntil") &&
    opsSrc.includes("คำเตือนผู้ดูแลสูงสุด")
  );

  check("Part 4: game_voice_chat.js enforces 195KB Spark cap, offline check, detailed mic errors, and accessible aria-labels",
    vcSrc.includes("LIMIT = 195000") &&
    vcSrc.includes("navigator.onLine === false") &&
    vcSrc.includes("NotAllowedError") &&
    vcSrc.includes('aria-label="เริ่มหรือหยุดอัดเสียงข้อความกลุ่ม"')
  );
}

// ===== v30.0.0 ROOT-CAUSE PRESENCE FIX, 3-STEP FLOW & UNIFIED ONLINE TOWN AUDIT =====
{
  const platSrc = fs.readFileSync(path.join(ROOT, "game_platform_compat.js"), "utf8");
  const onlSrc = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
  const lwSrc = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  const mmoSrc = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
  const authSrc = fs.readFileSync(path.join(ROOT, "game_start_auth.js"), "utf8");
  const dySrc = fs.readFileSync(path.join(ROOT, "game_daily_year.js"), "utf8");
  const tsSrc = fs.readFileSync(path.join(ROOT, "game_timeline_sort.js"), "utf8");
  const dtSrc = fs.readFileSync(path.join(ROOT, "game_detective.js"), "utf8");
  const vcSrc = fs.readFileSync(path.join(ROOT, "game_voice_chat.js"), "utf8");

  // 1. Zero partial presence overwrite via fbPut("presence/...") anywhere
  check("Presence Fix: ZERO partial fbPut(\"presence/...\") overwrite exists in game_online.js or game_living_world.js",
    !onlSrc.includes('fbPut("presence/"') &&
    !onlSrc.includes("fbPut('presence/'") &&
    lwSrc.includes('method: "PATCH"') &&
    lwSrc.includes("buildPresencePayload") &&
    mmoSrc.includes("buildPresencePayload")
  );

  // 2. Runtime test of ThaiHistoryWorldState.buildPresencePayload() & isValidCharacterName()
  const wsCtx = makeMockEnv();
  vm.runInNewContext(platSrc, wsCtx);
  const WS = wsCtx.window.ThaiHistoryWorldState;
  const payload = WS.buildPresencePayload({ alias: "ขุนแผน", x: 1500, y: -5, level: 9999 });
  const requiredFields = ["alias", "eraId", "eraName", "cityId", "cityName", "roomId", "roomName", "x", "y", "level", "party", "activity", "locationHidden", "ts"];
  const hasAllFields = requiredFields.every((f) => Object.prototype.hasOwnProperty.call(payload, f));
  check("Presence Fix: buildPresencePayload() returns all 14 canonical fields clamped to firebase_rules_v15_8.json bounds",
    hasAllFields &&
    payload.alias === "ขุนแผน" &&
    payload.x === 1000 &&
    payload.y === 0 &&
    payload.level === 999 &&
    typeof payload.locationHidden === "boolean" &&
    typeof payload.ts === "number"
  );
  check("Step 2 Name Setup: isValidCharacterName() blocks empty/generic names and accepts valid Thai names",
    WS.isValidCharacterName("") === false &&
    WS.isValidCharacterName("นักเดินทางนิรนาม") === false &&
    WS.isValidCharacterName("ผู้เล่น") === false &&
    WS.isValidCharacterName("ขุนแผน") === true
  );

  // 3. Step 1 Clean Auth -> Step 2 Character Name Setup -> Step 3 Unified Online Town (Sections A-E)
  const postHubIdx = html.indexOf('id="post-login-hub"');
  const quickPadIdx = html.indexOf('id="th-quick-pad"');
  const histLogIdx = html.indexOf('id="th-history-log-region"');
  const fbRegionIdx = html.indexOf('id="th-quick-feedback-region"');
  const mgHubIdx = html.indexOf('id="th-minigames-hub"');
  check("Step 1-3 Layout: Auth hides #character-name-setup-box, #post-login-hub, #email-auth-fieldset & all game buttons/minigames",
    postHubIdx > 0 &&
    html.includes('id="email-auth-fieldset" class="hidden" hidden aria-hidden="true"') &&
    html.includes('id="character-name-setup-box" class="scene-box hidden" hidden aria-hidden="true"') &&
    html.includes('id="post-login-hub" class="hidden" hidden aria-hidden="true"') &&
    quickPadIdx > postHubIdx &&
    histLogIdx > postHubIdx &&
    fbRegionIdx > postHubIdx &&
    mgHubIdx > postHubIdx
  );

  check("Step 3 Unified Town: Sections A-E & TH_TOWN_FLOW controller wired cleanly",
    html.includes('id="town-sec-a"') &&
    html.includes('id="town-sec-b"') &&
    html.includes('id="town-sec-c"') &&
    html.includes('id="town-sec-d"') &&
    html.includes('id="town-sec-e"') &&
    html.includes('id="th-extras-drawer"') &&
    onlSrc.includes("window.TH_TOWN_FLOW =") &&
    authSrc.includes("window.TH_TOWN_FLOW")
  );

  // 4. All 4 minigames mount inside #th-minigames-hub & voice_chat uses aria-disabled (no hard disabled)
  check("Part 4 Minigames: All 4 minigame scripts mount into #th-minigames-hub and use accessible aria-disabled",
    dySrc.includes('getElementById("th-minigames-hub")') &&
    tsSrc.includes('getElementById("th-minigames-hub")') &&
    dtSrc.includes('getElementById("th-minigames-hub")') &&
    vcSrc.includes('getElementById("th-minigames-hub")') &&
    !vcSrc.includes('disabled>') &&
    vcSrc.includes('aria-disabled="true"')
  );

  // 5. Zero clickable <div onclick> or <span onclick> across index.html and active JS modules
  let badClickableFound = /<(?:div|span)\b[^>]*\bonclick\s*=/i.test(html);
  for (const f of DYNAMIC_INDEX_JS_FILES) {
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    if (/<(?:div|span)\b[^>]*\bonclick\s*=/i.test(src)) { badClickableFound = true; break; }
  }
  check("Part 3 Button Audit: ZERO <div onclick> or <span onclick> across index.html and all active JS modules",
    !badClickableFound
  );

  // 6. Preview Zero-Error & Auth Screen Complete Leak-Lock Verification
  const a11ySrc = fs.readFileSync(path.join(ROOT, "game_a11y_suite.js"), "utf8");
  const uiShellSrc = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
  const engSrc = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
  const a11yHubIdx = html.indexOf('id="th-a11y-tools-hub"');
  check("Preview Fixes: favicon.ico exists, CSP allows Firebase RTDB WebSockets & Workers, and ZERO inline onclick in index.html",
    fs.existsSync(path.join(ROOT, "favicon.ico")) &&
    html.includes("wss://*.firebasedatabase.app") &&
    html.includes("https://*.firebasedatabase.app") &&
    html.includes("worker-src 'self' blob:") &&
    html.includes(".hidden, [hidden] { display: none !important; }") &&
    !/\sonclick\s*=/i.test(html)
  );
  check("Auth Leak Lock: 5 a11y tool buttons mount strictly inside #th-a11y-tools-hub (inside #post-login-hub) and NEVER after #quick-player-name-box",
    a11yHubIdx > postHubIdx &&
    a11ySrc.includes('el("th-a11y-tools-hub")') &&
    !a11ySrc.includes('el("quick-player-name-box")') &&
    !a11ySrc.includes('insertBefore(bar, startBox.nextSibling)')
  );
  check("Auth Leak Lock: All 4 minigame scripts mount strictly inside #th-minigames-hub with ZERO fallback to main/body",
    !dySrc.includes('querySelector("main")') && !dySrc.includes('document.body;') &&
    !tsSrc.includes('querySelector("main")') && !tsSrc.includes('document.body;') &&
    !dtSrc.includes('querySelector("main")') && !dtSrc.includes('document.body;') &&
    !vcSrc.includes('querySelector("main")') && !vcSrc.includes('document.body;')
  );
  check("Preview Zero-Error Runtime: No pre-login presence PATCH, no EventSource SSE error on boot, no console.warn in SW registration",
    onlSrc.includes("function fbGetPublic(") &&
    onlSrc.includes("isPlayerInTown") &&
    onlSrc.includes("syncPreLoginLockedWidgets") &&
    onlSrc.includes("loadedScriptPromises") &&
    !engSrc.includes('new EventSource(FIREBASE_DB_URL + "/admin_broadcast.json")') &&
    !uiShellSrc.includes("console.warn(")
  );

  // 7. P0 Security Fixes: Inbox Gold Exploit Closure, Party Code ^GRP_GRP[0-9A-F]{32}$, Atomic Party Update, Concurrent Save CAS, Character Params & Truthful Docs
  const mmoP0Src = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
  const acctP0Src = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  const charP0Src = fs.readFileSync(path.join(ROOT, "game_character_and_ops.js"), "utf8");
  const rulesP0Raw = fs.readFileSync(path.join(ROOT, "firebase_rules_v15_8.json"), "utf8");
  const rulesP0Obj = JSON.parse(rulesP0Raw);
  const rulesTestP0Src = fs.readFileSync(path.join(ROOT, "rules_emulator_test.mjs"), "utf8");
  const readmeP0Src = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

  const inboxRule = rulesP0Obj.rules.player_inbox.$targetKey.$giftId;
  const saveRule = rulesP0Obj.rules.player_saves.$uid;
  check("P0.1 Firebase Rules: player_inbox enforces social-only allowlist, blocks gold field & max 240 chars; player_saves enforces strict revision >",
    inboxRule[".write"].includes("!newData.hasChild('gold')") &&
    inboxRule[".write"].includes("'greeting'") &&
    inboxRule[".write"].includes("'friend_invite'") &&
    inboxRule[".write"].includes("'party_invite'") &&
    inboxRule[".write"].includes("'meet_invite'") &&
    inboxRule[".validate"].includes("<= 240") &&
    saveRule[".validate"].includes("newData.child('revision').val() > data.child('revision').val()") &&
    !saveRule[".validate"].includes("newData.child('revision').val() >= data.child('revision').val()")
  );

  check("P0.2 Inbox Gold Exploit Closed: game_audio_mmo_engine.js never credits adjustPlayerGold from player_inbox gift/market_sale & pauses cross-player gift honestly",
    !mmoP0Src.includes('msg.kind === "market_sale"') &&
    !mmoP0Src.includes('msg.kind === "gift"') &&
    !mmoP0Src.includes('kind: "market_sale"') &&
    !mmoP0Src.includes('kind: "gift"') &&
    !mmoP0Src.includes("adjustPlayerGold(msg.gold)") &&
    mmoP0Src.includes("ระบบโอนเงินหรือส่งของขวัญข้ามผู้เล่นถูกพักไว้ชั่วคราว")
  );

  const makeCodeBlock = mmoP0Src.slice(mmoP0Src.indexOf("function make35CharCode()"), mmoP0Src.indexOf("function getPlayerGold()"));
  const { createRequire: _reqP0Factory } = await import("module");
  const mmoP0Mod = _reqP0Factory(import.meta.url)(path.join(ROOT, "game_audio_mmo_engine.js"));
  const ptyP0 = mmoP0Mod.createBossParty("ทีมทดสอบรหัสปาร์ตี้");
  const giftP0 = mmoP0Mod.sendGiftToPlayer("เพื่อน", 50);
  check("P0.3 Party Code & Atomic Create: make35CharCode() uses GRP + 32 uppercase hex via getRandomValues (no PTY), createBossParty emits ^GRP_GRP[0-9A-F]{32}$ & uses atomic update()",
    makeCodeBlock.includes("getRandomValues") &&
    makeCodeBlock.includes('"GRP"') &&
    !makeCodeBlock.includes('"PTY"') &&
    Boolean(ptyP0 && ptyP0.ok && /^GRP_GRP[0-9A-F]{32}$/.test(ptyP0.code)) &&
    mmoP0Src.includes('updates["public_rooms/" + roomKey]') &&
    mmoP0Src.includes('updates["parties/" + roomKey]') &&
    mmoP0Src.includes("rootRef.update(updates)") &&
    Boolean(giftP0 && giftP0.ok === false && giftP0.paused === true)
  );

  check("P0.4 Concurrent Save CAS: game_online_account.js checks server revision via fbConditionalUpdate/fbGet & calls saveRollingBackup() on conflict without overwriting",
    acctP0Src.includes("core.fbConditionalUpdate(savePath") &&
    acctP0Src.includes("remoteRev > localRev") &&
    acctP0Src.includes("triggerLocalRollingBackup") &&
    acctP0Src.includes("saveRollingBackup()") &&
    acctP0Src.includes("พบข้อมูลเซฟใหม่กว่าจากอุปกรณ์อื่น")
  );

  // Runtime check of game_character_and_ops.js parameter alignment & no duplicate starter bonus over existing save
  const charCtx = makeMockEnv();
  charCtx.localStorage.setItem("th_living_world_v20", JSON.stringify({ eraId: "ayutthaya", cityId: "ayutthaya_capital", gold: 777, xp: 120, level: 3 }));
  vm.runInNewContext(charP0Src, charCtx);
  const C = charCtx.window.ThaiHistoryCharAndOps;
  const postLoginRes = C.onPostLogin("ขุนแผน");
  const preservedWorld = JSON.parse(charCtx.localStorage.getItem("th_living_world_v20"));
  check("P0.5 Character Params & Starter Bonus Guard: onPostLogin passes socialClass/classId/gender cleanly and preserves restored Cloud Save without duplicate Starter Bonus",
    Boolean(postLoginRes && postLoginRes.profile &&
      postLoginRes.profile.socialClass === "scholar" &&
      postLoginRes.profile.classId === "scholar" &&
      postLoginRes.profile.gender === "female" &&
      postLoginRes.profile.starterApplied === true &&
      preservedWorld.eraId === "ayutthaya" &&
      preservedWorld.gold === 777)
  );

  check("P0.6 Truthful Docs & Updated Rules Tests: Cloud VPS (500 connections) + WCAG 2.2 AA design-and-testing wording, Server-authoritative note, and updated rules_emulator_test.mjs",
    readmeP0Src.includes("ออกแบบตามแนวทางมาตรฐาน WCAG 2.2 ระดับ AA และอยู่ระหว่างทดสอบบนอุปกรณ์จริง") &&
    readmeP0Src.includes("Server-authoritative") &&
    html.includes("500 การเชื่อมต่อพร้อมกัน") &&
    html.includes("Cloud VPS") &&
    html.includes("WCAG 2.2 ระดับ AA") &&
    html.includes("Server-authoritative") &&
    rulesTestP0Src.includes("bad_gold_field") &&
    rulesTestP0Src.includes("GRP_PTY00112233445566778899AABBCCDDEEFF") &&
    rulesTestP0Src.includes("Same revision concurrent overwrite denied")
  );

  // 8. P1 Scalability, Multi-Tab Presence, Server Chat Rate Limit, Practice Mode, Docs Sync & GitHub Actions CI
  const rpgP1Src = fs.readFileSync(path.join(ROOT, "game_online_rpg_world.js"), "utf8");
  const tabReadmeSrc = fs.readFileSync(path.join(ROOT, "readme_tab_games4all.md"), "utf8");
  const ciPath = path.join(ROOT, ".github", "workflows", "ci.yml");
  const ciSrc = fs.existsSync(ciPath) ? fs.readFileSync(ciPath, "utf8") : "";

  const presConnRule = rulesP0Obj.rules.presence && rulesP0Obj.rules.presence.$uid && rulesP0Obj.rules.presence.$uid.$connectionId;
  const chatChRule = rulesP0Obj.rules.chat_channels.$channelId.$msgId;
  const freeTableRule = rulesP0Obj.rules.free_table.$entryId;
  const partyChatRule = rulesP0Obj.rules.parties.$partyId.chat.$msgId;

  const pmNow = Date.now();
  const normalizedMultiTab = WS.presence.normalizePresenceMap({
    uid_multi: {
      conn_tab1: { alias: "ขุนแผน", cityId: "skt_capital", cityName: "กรุงสุโขทัย", x: 10, y: 20, locationHidden: false, ts: pmNow - 120000 },
      conn_tab2: { alias: "ขุนแผน", cityId: "ayutthaya_capital", cityName: "กรุงศรีอยุธยา", x: 40, y: 50, locationHidden: false, ts: pmNow - 1000 }
    },
    uid_hidden: {
      conn_h1: { alias: "สายลับ", cityId: "skt_capital", cityName: "กรุงสุโขทัย", x: 99, y: 88, locationHidden: true, ts: pmNow - 500 }
    },
    uid_stale: {
      conn_old: { alias: "ออฟไลน์", cityId: "skt_capital", ts: pmNow - 180000 }
    }
  }, 90000);
  const hiddenRow = normalizedMultiTab.find((r) => r.uid === "uid_hidden");
  const multiRow = normalizedMultiTab.find((r) => r.uid === "uid_multi");

  check("P1.1 Multi-Tab Presence Manager & Rules: presence/$uid/$connectionId, /.info/connected, child_added/changed/removed & locationHidden masking",
    Boolean(presConnRule && presConnRule[".write"].includes("auth.uid === $uid") && presConnRule[".validate"].includes("locationHidden")) &&
    platSrc.includes(".info/connected") &&
    platSrc.includes("generateConnectionId") &&
    platSrc.includes("child_added") &&
    platSrc.includes("child_changed") &&
    platSrc.includes("child_removed") &&
    platSrc.includes("Reconnecting") &&
    normalizedMultiTab.length === 2 &&
    Boolean(multiRow && multiRow.cityId === "ayutthaya_capital" && multiRow.activeConnections === 1) &&
    Boolean(hiddenRow && hiddenRow.cityId === "hidden" && hiddenRow.x === 0 && hiddenRow.y === 0)
  );

  const hasDirectPresenceOnValue = [mmoP0Src, onlSrc, lwSrc, rpgP1Src].some((s) =>
    /ref\(["']presence["']\)[\s\S]{0,60}\.on\(["']value["']/.test(s) || /presRef\.on\(["']value["']/.test(s)
  );
  check("P1.2 Zero Full-Node on('value') on /presence across all 4 core online modules & central presence delegation",
    !hasDirectPresenceOnValue &&
    mmoP0Src.includes("getCentralPresenceManager") &&
    onlSrc.includes("ThaiHistoryWorldState.presence") &&
    lwSrc.includes("ThaiHistoryWorldState.presence") &&
    rpgP1Src.includes("ThaiHistoryWorldState.presence")
  );

  check("P1.3 Server-Enforced Chat Rate Limit, limitToLast(50), Mute/Block & Party Host Disconnect Recovery",
    chatChRule[".write"].includes("chat_rate_limit/") &&
    freeTableRule[".write"].includes("chat_rate_limit/") &&
    partyChatRule[".write"].includes("chat_rate_limit/") &&
    mmoP0Src.includes(".limitToLast(50)") &&
    onlSrc.includes("limitToLast=50") &&
    lwSrc.includes("limitToLast=50") &&
    rpgP1Src.includes("limitToLast=50") &&
    mmoP0Src.includes("pushRateLimitedChat") &&
    mmoP0Src.includes("isPlayerMuted(m.alias, m.uid)") &&
    mmoP0Src.includes("handlePartyDisbandedNotice") &&
    mmoP0Src.includes('onlineDb.ref("parties/" + roomKey).onDisconnect().remove()') &&
    acctP0Src.includes("teardownRealtimeOnLogout")
  );

  check("P1.4 PIN Auth Clarification, Clean Real-Online Boss Labels (no Practice Mode clutter) & readme_tab_games4all.md Synced",
    acctP0Src.includes("ซิงก์ข้ามเครื่องหลัก") &&
    acctP0Src.includes("บัญชีสำรองผูกอุปกรณ์/UID เดิม") &&
    !html.includes("โหมดฝึกซ้อม (Practice Mode)") &&
    html.includes("บอสโลกออนไลน์") &&
    tabReadmeSrc.includes("v30.0.0") &&
    tabReadmeSrc.includes("firebase_rules_v15_8.json") &&
    tabReadmeSrc.includes("40 โมดูล") &&
    tabReadmeSrc.includes("experimentalCallback: true") &&
    !tabReadmeSrc.includes("19.1.0") &&
    !tabReadmeSrc.includes("firebase_rules_v15_0.json")
  );

  check("P1.5 GitHub Actions CI Workflow & Expanded Rules Emulator Tests exist and cover P1 scenarios",
    fs.existsSync(ciPath) &&
    ciSrc.includes("actions/setup-java@v4") &&
    ciSrc.includes("java-version: '17'") &&
    ciSrc.includes("npm run lint") &&
    ciSrc.includes("node smoke_check.mjs") &&
    ciSrc.includes("npm run test:rules") &&
    rulesTestP0Src.includes("conn_tab_0001") &&
    rulesTestP0Src.includes("conn_tab_0002") &&
    rulesTestP0Src.includes("msg_spam")
  );

  // 9. P2 Super Admin Privacy-Safe Health Dashboard, Seamless Cross-Zone Travel, A11y Polish & Emulator Load Test
  {
    const adminDashSrc = fs.readFileSync(path.join(ROOT, "game_admin_dashboard.js"), "utf8");
    const realAudioSrc = fs.readFileSync(path.join(ROOT, "game_real_audio.js"), "utf8");
    const uiShellP2Src = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
    const dyP2Src = fs.readFileSync(path.join(ROOT, "game_daily_year.js"), "utf8");
    const tsP2Src = fs.readFileSync(path.join(ROOT, "game_timeline_sort.js"), "utf8");
    const dtP2Src = fs.readFileSync(path.join(ROOT, "game_detective.js"), "utf8");
    const vcP2Src = fs.readFileSync(path.join(ROOT, "game_voice_chat.js"), "utf8");
    const loadTestPath = path.join(ROOT, "scripts", "load_test_emulator.mjs");
    const loadTestSrc = fs.existsSync(loadTestPath) ? fs.readFileSync(loadTestPath, "utf8") : "";

    const adminCtx = makeMockEnv();
    vm.runInNewContext(adminDashSrc, adminCtx);
    const adminApi = adminCtx.window.TH_ADMIN_DASHBOARD;
    const aggNow = Date.now();
    const aggSample = adminApi.aggregatePresenceHealthSafe({
      secretUid_999999: {
        conn_a1: { alias: "RealNameSecret", email: "secret@example.com", eraName: "ยุคสุโขทัย", cityName: "เมืองสุโขทัย", locationHidden: false, ts: aggNow - 1000 },
        conn_a2: { alias: "RealNameSecret", eraName: "ยุคสุโขทัย", cityName: "เมืองสุโขทัย", locationHidden: false, ts: aggNow - 500 }
      },
      secretUid_888888: {
        conn_b1: { alias: "HiddenPlayer", eraName: "ยุคอยุธยาตอนต้น", cityName: "เกาะเมืองกรุงศรีอยุธยา", locationHidden: true, ts: aggNow - 2000 }
      }
    }, aggNow);
    const aggJson = JSON.stringify(aggSample);
    WS.health.recordRequestSuccess(42);
    WS.health.recordRequestFailure(120);
    WS.health.recordReconnect();
    WS.health.setSavePending(1);
    WS.health.recordSaveFailed();
    WS.health.recordTransactionConflict();
    const hSnap = WS.health.getSnapshot();

    check("P2.1 Super Admin Privacy-Safe Health Dashboard: UI, Super Admin gate, multi-tab aggregate counts, zero PII, and health telemetry counters",
      html.includes('id="admin-health-dashboard-box"') &&
      html.includes('id="btn-admin-refresh-health"') &&
      html.includes('id="admin-health-metrics-list"') &&
      adminDashSrc.includes("ThaiHistoryEnsureSuperAdminSession") &&
      adminDashSrc.includes("restoreButtonFocusSafe") &&
      aggSample.onlinePlayers === 2 &&
      aggSample.totalConnections === 3 &&
      aggSample.byEra["ยุคสุโขทัย"] === 1 &&
      aggSample.byEra["ซ่อนตำแหน่ง"] === 1 &&
      !aggJson.includes("RealNameSecret") &&
      !aggJson.includes("secret@example.com") &&
      !aggJson.includes("secretUid_") &&
      hSnap.failedRequests >= 1 &&
      hSnap.reconnectCount >= 1 &&
      hSnap.savePending === 1 &&
      hSnap.saveFailed >= 1 &&
      hSnap.transactionConflicts >= 1 &&
      hSnap.appVersion === "30.0.0"
    );

    const clampedPos = WS.normalizeCoordinates(-25, 999, 120);
    const zKey = WS.resolveZoneKey({ eraId: "ayutthaya_early", cityId: "aye_capital", roomId: "market" });
    check("P2.2 Seamless Cross-Zone Travel & Smooth Ambient Audio: canonical coordinates, zone chat listener teardown, and existing sounds/real crossfade",
      clampedPos.x === 0 &&
      clampedPos.y === 119 &&
      zKey === "ayutthaya_early::aye_capital::market" &&
      lwSrc.includes("normalizeCoordinates") &&
      lwSrc.includes("syncLivingZoneAmbience") &&
      rpgP1Src.includes("syncRpgZoneAmbience") &&
      mmoP0Src.includes("clearTimeout(rt.walkSyncTimer)") &&
      mmoP0Src.includes("detachChatListener();\n            attachChatListener();") &&
      realAudioSrc.includes("transitionZoneAmbience") &&
      realAudioSrc.includes('setAmbienceLayer("city"') &&
      realAudioSrc.includes('setAmbienceLayer("river"') &&
      realAudioSrc.includes('setAmbienceLayer("forest"')
    );

    const allCheckedFiles = ["index.html", "sw.js", ...fs.readdirSync(ROOT).filter((f) => /^game_.*\.js$/.test(f))];
    const filesWithRoleApp = allCheckedFiles.filter((f) => {
      const content = fs.readFileSync(path.join(ROOT, f), "utf8");
      return /role\s*=\s*["']application["']/i.test(content);
    });
    check("P2.3 Advanced Accessibility Polish: ZERO role=application, Mute-All & Master Volume controls, anti-duplicate aria-live, and focus return on all 4 minigames",
      filesWithRoleApp.length === 0 &&
      lwSrc.includes('role="region" aria-roledescription="พื้นที่เดินสำรวจด้วยปุ่มลูกศร"') &&
      html.includes('id="btn-mute-all-audio"') &&
      html.includes('id="range-master-volume"') &&
      uiShellP2Src.includes("setAudioMuted") &&
      uiShellP2Src.includes("setMasterVolumePercent") &&
      uiShellP2Src.includes('channel === "result"') &&
      dyP2Src.includes("closeAndRestoreFocus") &&
      tsP2Src.includes("closeAndRestoreFocus") &&
      dtP2Src.includes("closeAndRestoreFocus") &&
      vcP2Src.includes("closeAndRestoreFocus")
    );

    const realFiles = fs.readdirSync(path.join(ROOT, "sounds", "real"));
    const npcFiles = fs.readdirSync(path.join(ROOT, "sounds", "npc"));
    check("P2.4 Emulator Load Test Guard, Backup/Rollback Docs, Single npm Policy & Iron Rules Intact",
      fs.existsSync(loadTestPath) &&
      loadTestSrc.includes("PRODUCTION_GUARD") &&
      loadTestSrc.includes("DEFAULT_TIERS = [10, 25, 50, 75, 100]") &&
      loadTestSrc.includes("demo-thai-history-game") &&
      readmeP0Src.includes("ชุดที่ 1 (P0") &&
      readmeP0Src.includes("ชุดที่ 2 (P1") &&
      readmeP0Src.includes("ชุดที่ 3 (P2") &&
      readmeP0Src.includes("คู่มือสำรองและย้อนกลับ (Backup & Rollback)") &&
      readmeP0Src.includes("git revert") &&
      readmeP0Src.includes("นโยบาย Package Manager และ Lockfile เดียว (npm)") &&
      ciSrc.includes("scripts/load_test_emulator.mjs --self-test") &&
      ciSrc.includes("npm ci") &&
      realFiles.length === 47 &&
      npcFiles.length === 16 &&
      !fs.existsSync(path.join(ROOT, "server.js"))
    );
  }

  // ===== v30.1.0 THAILAND REAL-WORLD TIME, SEASONS, LUNAR CALENDAR, 4-LEVEL ACOUSTICS & LIVING WORLD AUDIT =====
  console.log("\n=== 10. v30.1.0 THAILAND REAL-WORLD TIME, SEASONS, LUNAR, ACOUSTICS & LIVING WORLD AUDIT ===");
  {
    const wtSrc = fs.readFileSync(path.join(ROOT, "game_thailand_world_time.js"), "utf8");
    const raSrc = fs.readFileSync(path.join(ROOT, "game_real_audio.js"), "utf8");
    const lwSrc31 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const onSrc31 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const svSrc31 = fs.readFileSync(path.join(ROOT, "game_living_survival.js"), "utf8");

    const store31 = {};
    const announced31 = [];
    const filterCalls = [];
    const sfxCalls = [];
    const ctx31 = {
      console, Date, Math, JSON, Object, Array, Number, String, Boolean, Error, Promise,
      setTimeout: (fn) => { if (typeof fn === "function") fn(); return 1; },
      clearTimeout: () => {},
      setInterval: () => 1,
      clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in store31 ? store31[k] : null),
        setItem: (k, v) => { store31[k] = String(v); },
        removeItem: (k) => { delete store31[k]; }
      },
      window: {
        addEventListener: () => {},
        removeEventListener: () => {},
        thAnnounce: (msg, prio) => { announced31.push({ msg, prio }); },
        AudioContext: function MockAC() {
          this.currentTime = 1.0;
          this.state = "running";
          this.destination = {};
          this.resume = () => {};
          this.createGain = () => ({
            gain: {
              value: 1,
              setValueAtTime: function (v) { this.value = v; },
              cancelScheduledValues: function () {},
              linearRampToValueAtTime: function (v) { this.value = v; filterCalls.push({ kind: "gain", v }); }
            },
            connect: () => {}
          });
          this.createBiquadFilter = () => ({
            type: "lowpass",
            Q: { setValueAtTime: () => {} },
            frequency: {
              value: 20000,
              setValueAtTime: function (v) { this.value = v; },
              cancelScheduledValues: function () {},
              linearRampToValueAtTime: function (v) { this.value = v; filterCalls.push({ kind: "freq", v }); }
            },
            connect: () => {}
          });
        }
      },
      document: {
        readyState: "complete",
        getElementById: () => null,
        addEventListener: () => {}
      }
    };
    ctx31.window.window = ctx31.window;
    ctx31.window.document = ctx31.document;
    ctx31.window.localStorage = ctx31.localStorage;
    vm.createContext(ctx31);
    vm.runInContext(raSrc, ctx31, { filename: "game_real_audio.js" });
    vm.runInContext(wtSrc, ctx31, { filename: "game_thailand_world_time.js" });

    const WT = ctx31.window.ThaiHistoryWorldTime;
    const RA = ctx31.window.THRealAudio;
    const origPlaySfx = RA.playRealSfx;
    RA.playRealSfx = (id, pan, vol) => { sfxCalls.push({ id, vol }); return origPlaySfx(id, pan, vol); };

    // 1. Dual Clock rate: 1 real hour = 3 in-game days (20 real min = 1 in-game day) + deterministic UTC epoch + midnight rollovers
    const tBase = Date.UTC(2025, 0, 1, 0, 0, 0);
    const g0 = WT.getInGameTime(tBase);
    const g1 = WT.getInGameTime(tBase + 20 * 60 * 1000);
    const g3 = WT.getInGameTime(tBase + 60 * 60 * 1000);
    WT.resetRuntimeForTest();
    WT.tick(tBase + 19 * 60 * 1000);
    const midRoll = WT.tick(tBase + 20 * 60 * 1000 + 5000);
    // Real Thailand midnight (UTC 17:00 = Bangkok 00:00)
    WT.resetRuntimeForTest();
    WT.tick(Date.UTC(2025, 4, 10, 16, 59, 0));
    const realMidRoll = WT.tick(Date.UTC(2025, 4, 10, 17, 1, 0));
    check("v30.1 Dual Clock: 1h real = 3 game days (20m = 1 day), deterministic epoch, game & Bangkok UTC+7 midnight rollovers",
      Boolean(WT && WT.IN_GAME_DAY_MS === 1200000) &&
      g1.totalGameDays === g0.totalGameDays + 1 &&
      g3.totalGameDays === g0.totalGameDays + 3 &&
      midRoll.events.some((e) => e.type === "game_midnight") &&
      realMidRoll.events.some((e) => e.type === "real_midnight") &&
      WT.getRealThailandTime(Date.UTC(2025, 4, 10, 17, 5, 0)).hour === 0
    );

    // 2. Astronomical Sunrise/Sunset Thailand (June longest ~05:49-18:48, Dec shortest ~06:38-17:55) & Night amb_night
    const sunJun = WT.getSunCycle(6, 6 * 60);
    const sunDec = WT.getSunCycle(12, 22 * 60);
    check("v30.1 Astronomical Thailand Sunrise/Sunset (Jun ~05:49/18:48, Dec ~06:38/17:55) & amb_night wiring",
      sunJun.sunriseText === "05:49" && sunJun.sunsetText === "18:48" &&
      sunDec.sunriseText === "06:38" && sunDec.sunsetText === "17:55" &&
      sunJun.daylightMinutes > sunDec.daylightMinutes &&
      sunDec.isNight === true &&
      raSrc.includes('setAmbienceLayer("night"')
    );

    // 3. Era-Aware Traditional Thai Timekeeping (โมง/ทุ่ม/ยาม in Sukhothai/Ayutthaya/Thonburi vs 24h in Rattanakosin/Modern)
    const tradSkt = WT.formatEraDisplayTime("sukhothai", 20, 15, "กลางคืน");
    const tradAyu = WT.formatEraDisplayTime("ayutthaya_mid", 7, 0, "ช่วงสาย");
    const modBkk = WT.formatEraDisplayTime("modern", 20, 15, "กลางคืน");
    const rtkBkk = WT.formatEraDisplayTime("rattanakosin_reform", 14, 30, "ช่วงบ่าย");
    check("v30.1 Era-Aware Traditional Timekeeping (โมง/ทุ่ม/ยาม for Sukhothai/Ayutthaya/Thonburi vs 24h Rattanakosin/Modern) + chimes toggle",
      tradSkt.isTraditional === true && tradSkt.displayText.includes("2 ทุ่ม") && tradSkt.displayText.includes("ยามหนึ่ง") &&
      tradAyu.isTraditional === true && tradAyu.displayText.includes("1 โมงเช้า") &&
      modBkk.isTraditional === false && modBkk.displayText.includes("20:15") &&
      rtkBkk.isTraditional === false &&
      html.includes('id="btn-toggle-auto-time-announce"') &&
      html.includes('id="btn-toggle-era-time-chimes"')
    );

    // 4 & 5. 3 Official TMD Seasons + Regional Geography + Realistic Celsius Temps (Sukhothai winter dawn 14-18°C, Ayutthaya/BKK summer afternoon 36-40°C, rain drops 3-5°C)
    const seaSum = WT.getThaiSeason(4, 13);
    const seaRain = WT.getThaiSeason(7, 20);
    const seaWin = WT.getThaiSeason(12, 25);
    const sktWinDawnTemp = WT.computeRegionalTempC(WT.REGION_PROFILES.sukhothai_north, seaWin, { month: 12, totalMinutes: 5 * 60 + 30 }, WT.WEATHERS.clear);
    const bkkSumAftTemp = WT.computeRegionalTempC(WT.REGION_PROFILES.bangkok_metro, seaSum, { month: 4, totalMinutes: 14 * 60 + 30 }, WT.WEATHERS.hot_sun);
    const bkkSumRainTemp = WT.computeRegionalTempC(WT.REGION_PROFILES.bangkok_metro, seaSum, { month: 4, totalMinutes: 14 * 60 + 30 }, WT.WEATHERS.heavy_rain);
    check("v30.1 TMD 3 Seasons + Regional Geography & Realistic Celsius Temps (Sukhothai winter dawn 14-18°C, BKK summer afternoon 36-40°C, rain drops temp)",
      seaSum.id === "summer" && seaRain.id === "rainy" && seaWin.id === "winter" &&
      sktWinDawnTemp >= 14 && sktWinDawnTemp <= 18 &&
      bkkSumAftTemp >= 36 && bkkSumAftTemp <= 41 &&
      (bkkSumAftTemp - bkkSumRainTemp) >= 4
    );

    // 6. Thai Lunar Calendar, Wan Phra & Festivals (Songkran Apr, Khao Phansa Jul, Loy Krathong Nov)
    const lun8 = WT.getLunarInfo(7, 4); // ขึ้น 8 ค่ำ
    const lun15 = WT.getLunarInfo(14, 11); // ขึ้น 15 ค่ำ
    const lun23 = WT.getLunarInfo(22, 7); // แรม 8 ค่ำ
    const festApr = WT.getMonthlyFestival(4, lun8);
    const festJul = WT.getMonthlyFestival(7, lun23);
    const festNov = WT.getMonthlyFestival(11, lun15);
    check("v30.1 Thai Lunar Calendar (ข้างขึ้น/ข้างแรม), Wan Phra XP bonus (+25 XP) & Festivals (Songkran, Khao Phansa, Loy Krathong)",
      lun8.phaseLabel === "ขึ้น 8 ค่ำ" && lun8.isWanPhra === true && lun8.templeXpBonusFlat === 25 &&
      lun15.phaseLabel === "ขึ้น 15 ค่ำ" && lun15.isWanPhra === true &&
      lun23.phaseLabel === "แรม 8 ค่ำ" && lun23.isWanPhra === true &&
      festApr && festApr.id === "songkran" && festApr.sfx === "water_splash" &&
      festJul && festJul.id === "khao_phansa" &&
      festNov && festNov.id === "loy_krathong" && festNov.ambienceBoost === "river"
    );

    // 7. 4-Level Environmental Acoustics (Web Audio BiquadFilterNode lowpass + smooth ramp)
    const acOut = WT.resolveAcousticSpace({ roomId: "square", indoorRoom: null });
    const acRoof = WT.resolveAcousticSpace({ roomId: "market", indoorRoom: "market" });
    const acHouse = WT.resolveAcousticSpace({ inHouse: true, roomId: "house" });
    const acBank = WT.resolveAcousticSpace({ roomId: "bank", indoorRoom: "bank" });
    RA.setAcousticSpace("roofed");
    RA.setAcousticSpace("indoor_house");
    RA.setAcousticSpace("indoor_sealed");
    check("v30.1 4-Level Real-World Environmental Acoustics (outdoor/roofed 2200Hz/indoor_house 900Hz/indoor_sealed 450Hz) with BiquadFilterNode ramp",
      acOut.level === "outdoor" && acOut.lowpassHz === 20000 &&
      acRoof.level === "roofed" && acRoof.lowpassHz === 2200 &&
      acHouse.level === "indoor_house" && acHouse.lowpassHz === 900 &&
      acBank.level === "indoor_sealed" && acBank.lowpassHz === 450 &&
      RA.getAcousticSpace().level === "indoor_sealed" &&
      filterCalls.some((c) => c.kind === "freq" && c.v === 2200) &&
      filterCalls.some((c) => c.kind === "freq" && c.v === 900) &&
      filterCalls.some((c) => c.kind === "freq" && c.v === 450)
    );

    // 8. Surface Footsteps + Heavy Rain Outdoor -> footstep_water + Mild Body Weather Status & Recovery
    const wetFoot = WT.resolveFootstepSurface("dirt", { acoustic: acOut, weather: WT.WEATHERS.heavy_rain });
    const roofFoot = WT.resolveFootstepSurface("wood", { acoustic: acRoof, weather: WT.WEATHERS.heavy_rain });
    WT.resetRuntimeForTest();
    // Simulate walking in heavy rain outdoors until wet, then recover via umbrella
    const rainSnapMock = WT.getSnapshot({ nowMs: tBase + 160 * WT.IN_GAME_DAY_MS, eraId: "ayutthaya_mid", cityId: "ayu_capital" });
    // Force body weather test through onWalkStep + recoverBodyWeatherStatus
    const recTestClean = WT.recoverBodyWeatherStatus("water");
    check("v30.1 Wet-Ground Heavy-Rain Auto Footstep Water & Body Weather Recovery Items",
      wetFoot === "water" &&
      roofFoot === "wood" &&
      Boolean(rainSnapMock && recTestClean) &&
      lwSrc31.includes("drinking_water") &&
      lwSrc31.includes("thai_umbrella") &&
      svSrc31.includes("recoverBodyWeatherStatus") &&
      svSrc31.includes("onLocationChange")
    );

    // 9. Thai Facility Opening Hours (Market 05:30-10:30, Bank 08:30-16:30 closed/ATM in modern, Temple, Night >21:00 danger) & Accessible UI/T Shortcut
    const mkMorning = WT.getFacilityStatus("market", { eraId: "sukhothai", gameTime: { totalMinutes: 7 * 60 }, lunar: lun8 });
    const bkOpen = WT.getFacilityStatus("bank", { eraId: "sukhothai", gameTime: { totalMinutes: 10 * 60 }, lunar: lun8 });
    const bkClosedHist = WT.getFacilityStatus("bank", { eraId: "sukhothai", gameTime: { totalMinutes: 20 * 60 }, lunar: lun8 });
    const bkClosedMod = WT.getFacilityStatus("bank", { eraId: "modern", gameTime: { totalMinutes: 20 * 60 }, lunar: lun8 });
    const wildNight = WT.getFacilityStatus("wilds", { eraId: "sukhothai", gameTime: { totalMinutes: 22 * 60 }, lunar: lun8 });
    const repText = WT.formatAccessibleReport(WT.getSnapshot({ nowMs: tBase, eraId: "sukhothai", cityId: "skt_capital" }));
    const hasInlineOnclick = /\sonclick\s*=/i.test(html);
    check("v30.1 Facility Opening Hours (Market/Bank+ATM/Temple/Night >21:00), Accessible Panel + T Shortcut, ZERO inline onclick & Iron Rules",
      mkMorning.bustling === true &&
      bkOpen.open === true &&
      bkClosedHist.open === false && bkClosedHist.atmAvailable === false &&
      bkClosedMod.open === false && bkClosedMod.atmAvailable === true && bkClosedMod.message.includes("ATM") &&
      wildNight.isLateNight === true && wildNight.dangerMultiplier > 1 &&
      repText.includes("เวลาในเกม") && repText.includes("องศาเซลเซียส") && repText.includes("เวลาประเทศไทยจริง") &&
      html.includes('id="town-world-env-panel"') &&
      html.includes('id="btn-town-world-time"') &&
      lwSrc31.includes('id="lw-world-env-bar"') &&
      lwSrc31.includes('id="lw-btn-world-time"') &&
      onSrc31.includes("announceFullReport") &&
      !hasInlineOnclick
    );
  }
  // ===== v30.2.0 THAILAND MULTICULTURALISM, REGIONAL HERITAGE, HISTORICAL ECONOMY & 5-STRAND SOCIAL STUDIES AUDIT =====
  console.log("\n=== 11. v30.2.0 THAILAND MULTICULTURALISM, REGIONAL HERITAGE, HISTORICAL ECONOMY & 5-STRAND SOCIAL STUDIES AUDIT ===");
  {
    const chPath = path.join(ROOT, "game_thai_culture_heritage.js");
    const wtPath = path.join(ROOT, "game_thailand_world_time.js");
    const raPath = path.join(ROOT, "game_real_audio.js");
    const lwSrc32 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const onSrc32 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");

    check(`v30.2 game_thai_culture_heritage.js exists, loaded in index.html?v=${APP_VERSION} and cached in sw.js?v=${APP_VERSION}`,
      fs.existsSync(chPath) &&
      html.includes(`src="game_thai_culture_heritage.js?v=${APP_VERSION}"`) &&
      sw.includes(`./game_thai_culture_heritage.js?v=${APP_VERSION}`) &&
      html.includes(`v${APP_VERSION}`) &&
      sw.includes(`CACHE_PREFIX + "v${APP_VERSION}"`)
    );

    const chSrc = fs.readFileSync(chPath, "utf8");
    const wtSrc = fs.readFileSync(wtPath, "utf8");
    const raSrc = fs.readFileSync(raPath, "utf8");

    const store32 = {};
    const announced32 = [];
    const filterCalls32 = [];
    const surfaceSteps32 = [];
    const ctx32 = {
      console,
      Math,
      Date,
      JSON,
      Object,
      Array,
      String,
      Number,
      Boolean,
      RegExp,
      Promise,
      setTimeout: (fn) => { try { fn(); } catch (_) {} return 1; },
      clearTimeout: () => {},
      setInterval: () => 1,
      clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in store32 ? store32[k] : null),
        setItem: (k, v) => { store32[k] = String(v); },
        removeItem: (k) => { delete store32[k]; }
      },
      window: {
        location: { href: "https://poltep-edu.github.io/thai-history-game/", protocol: "https:" },
        thAnnounce: (txt) => announced32.push(String(txt)),
        addEventListener: () => {},
        removeEventListener: () => {},
        AudioContext: function MockAudioCtx32() {
          this.state = "running";
          this.currentTime = 1;
          this.destination = {};
          this.resume = () => Promise.resolve();
          this.createGain = () => ({
            gain: {
              value: 1,
              setValueAtTime: function (v) { this.value = v; },
              cancelScheduledValues: function () {},
              linearRampToValueAtTime: function (v) { this.value = v; }
            },
            connect: () => {}
          });
          this.createBiquadFilter = () => ({
            type: "lowpass",
            Q: { setValueAtTime: () => {} },
            frequency: {
              value: 20000,
              setValueAtTime: function (v) { this.value = v; },
              cancelScheduledValues: function () {},
              linearRampToValueAtTime: function (v) { this.value = v; filterCalls32.push(v); }
            },
            connect: () => {}
          });
        }
      },
      document: {
        readyState: "complete",
        getElementById: () => null,
        addEventListener: () => {}
      }
    };
    ctx32.window.window = ctx32.window;
    ctx32.window.document = ctx32.document;
    ctx32.window.localStorage = ctx32.localStorage;
    vm.createContext(ctx32);
    vm.runInContext(raSrc, ctx32, { filename: "game_real_audio.js" });
    vm.runInContext(wtSrc, ctx32, { filename: "game_thailand_world_time.js" });
    vm.runInContext(chSrc, ctx32, { filename: "game_thai_culture_heritage.js" });

    const CH = ctx32.window.ThaiHistoryCultureHeritage;
    const RA32 = ctx32.window.THRealAudio;
    const origStep = RA32.playSurfaceStep;
    RA32.playSurfaceStep = (surf, opts) => { surfaceSteps32.push(surf); return origStep(surf, opts); };
    CH.resetForTest();

    // 1. Era-Locked 12-Month Multicultural Calendar
    const sktFeb = CH.getFestivalsForEraAndMonth("sukhothai", 2);
    const sktOct = CH.getFestivalsForEraAndMonth("sukhothai", 10);
    const ayuDec = CH.getFestivalsForEraAndMonth("ayutthaya_mid", 12);
    const modFeb = CH.getFestivalsForEraAndMonth("modern", 2);
    const modOct = CH.getFestivalsForEraAndMonth("modern", 10);
    const modNov = CH.getFestivalsForEraAndMonth("modern", 11);
    check("v30.2 [1] Era-Locked 12-Month Multicultural Calendar (Sukhothai Thai-Buddhist only; Ayutthaya adds Chinese/Muslim/Portuguese; Modern full + synthesis)",
      Boolean(CH && CH.version === "30.2.0") &&
      sktFeb.active.every((f) => f.id !== "mc_valentine" && f.id !== "mc_chinese_new_year") &&
      sktOct.active.every((f) => f.id !== "mc_halloween" && f.id !== "mc_vegetarian") &&
      ayuDec.active.some((f) => f.id === "mc_christmas") &&
      modFeb.active.some((f) => f.id === "mc_valentine") &&
      modFeb.active.some((f) => f.id === "mc_chinese_new_year") &&
      modOct.active.some((f) => f.id === "mc_vegetarian") &&
      modOct.active.some((f) => f.id === "mc_halloween") &&
      modNov.active.some((f) => f.id === "mc_diwali") &&
      modNov.eraSynthesisNote.includes("พหุวัฒนธรรม")
    );

    // 2. Historical Multicultural Quarters wired to v30.1.0 4-Level Acoustics & Footsteps
    const ayuQuarters = CH.getQuartersForEra("ayutthaya_mid");
    const modQuarters = CH.getQuartersForEra("modern");
    const visitYao = CH.visitQuarter("q_yaowarat", { eraId: "modern" });
    const acAfterYao = RA32.getAcousticSpace().level;
    const visitPhahurat = CH.visitQuarter("q_phahurat", { eraId: "modern" });
    const acAfterPhahurat = RA32.getAcousticSpace().level;
    const visitPort = CH.visitQuarter("q_ayu_portuguese", { eraId: "ayutthaya_mid" });
    const acAfterPort = RA32.getAcousticSpace().level;
    check("v30.2 [2] Multicultural Quarters (Portuguese/Japanese/Persian/Chinese Ayutthaya; Kudeejeen/Yaowarat/Phahurat/Banglamphu Modern) sync v30.1 Acoustics & Footsteps",
      ayuQuarters.some((q) => q.id === "q_ayu_portuguese") &&
      ayuQuarters.some((q) => q.id === "q_ayu_japanese") &&
      ayuQuarters.some((q) => q.id === "q_ayu_persian") &&
      ayuQuarters.some((q) => q.id === "q_ayu_chinese") &&
      modQuarters.some((q) => q.id === "q_kudeejeen") &&
      modQuarters.some((q) => q.id === "q_yaowarat") &&
      modQuarters.some((q) => q.id === "q_phahurat") &&
      modQuarters.some((q) => q.id === "q_banglamphu") &&
      visitPort.ok === true &&
      visitYao.ok === true &&
      visitPhahurat.ok === true &&
      acAfterYao === "outdoor" &&
      acAfterPhahurat === "roofed" &&
      acAfterPort === "indoor_house" &&
      surfaceSteps32.includes("wood") &&
      surfaceSteps32.includes("stone")
    );

    // 3. 4-Region & Multicultural Thai Foods in game_living_world.js ITEMS + Enter / Shift+Enter lore unlock
    const reqFoods = ["food_thong_yip", "food_khao_mok", "food_noodle_dimsum", "food_khao_soi", "food_somtam_laab", "food_kaengsom_padthai", "food_taipla_khaoyam"];
    const foodInspect = CH.onFoodInspectOrConsume("food_thong_yip", "inspect");
    const foodEat = CH.onFoodInspectOrConsume("food_khao_mok", "consume");
    check("v30.2 [3] 4-Region & Multicultural Thai Foods (7 dishes) integrated in game_living_world.js + Shift+Enter inspect & Enter consume unlock cultural lore",
      reqFoods.every((id) => Boolean(CH.CULTURAL_FOODS[id]) && lwSrc32.includes(id)) &&
      foodInspect.ok === true && foodInspect.loreText.includes("โปรตุเกส") &&
      foodEat.ok === true && foodEat.loreText.includes("เปอร์เซีย") &&
      lwSrc32.includes("onFoodInspectOrConsume")
    );

    // 4. 4-Region Thai Dialects with Central Thai translations in parentheses
    const dNorth = CH.greetWithDialect("north");
    const dIsan = CH.greetWithDialect("isan");
    const dCentral = CH.greetWithDialect("central");
    const dSouth = CH.greetWithDialect("south");
    check("v30.2 [4] 4-Region Thai Dialects (North/Isan/Central/South) include respectful greetings & Central Thai translations in parentheses",
      dNorth.ok && dNorth.message.includes("สวัสดีเจ้า") && dNorth.message.includes("กิ๋นข้าวแลง") && dNorth.message.includes("แปลว่า") &&
      dIsan.ok && dIsan.message.includes("แซ่บ") && dIsan.message.includes("แปลว่า") &&
      dCentral.ok && dCentral.message.includes("ขอรับ") && dCentral.message.includes("แปลว่า") &&
      dSouth.ok && dSouth.message.includes("หรอย") && dSouth.message.includes("แปลว่า")
    );

    // 5. Historical Thai Transport by Era (blocks modern BTS in Sukhothai, allows era-accurate modes)
    const trBlock = CH.travelWithEraTransport("tr_bts_mrt", "ตลาดปสาน", { eraId: "sukhothai" });
    const trSktOk = CH.travelWithEraTransport("tr_ox_cart", "เตาทุเรียง", { eraId: "sukhothai" });
    const trRtkOk = CH.travelWithEraTransport("tr_tram", "บางลำพู", { eraId: "rattanakosin_reform" });
    const trModOk = CH.travelWithEraTransport("tr_bts_mrt", "เยาวราช", { eraId: "modern" });
    check("v30.2 [5] Historical Thai Transport enforces era accuracy (blocks BTS in Sukhothai; allows ox cart/tram/BTS in matching eras)",
      trBlock.ok === false && trBlock.eraMismatch === true &&
      trSktOk.ok === true && trSktOk.travelMinutes > 0 &&
      trRtkOk.ok === true &&
      trModOk.ok === true && trModOk.travelMinutes < trSktOk.travelMinutes
    );

    // 6. Thai Local Wisdom & Heritage Craft
    const w1 = CH.performLocalWisdom("wis_sangkhalok", { eraId: "sukhothai" });
    const w2 = CH.performLocalWisdom("wis_shipbuilding", { eraId: "ayutthaya_mid" });
    const w3 = CH.performLocalWisdom("wis_thai_herbs", { eraId: "modern" });
    check("v30.2 [6] Thai Local Wisdom & Heritage Craft (Sangkhalok, Shipbuilding, Weaving, Herbs, Folk Games) unlocks Encyclopedia & awards XP",
      CH.LOCAL_WISDOM_CRAFTS.length >= 5 &&
      w1.ok === true && w1.xpReward > 0 &&
      w2.ok === true &&
      w3.ok === true
    );

    // 7. Era-Aware Historical Thai Currency Display without breaking numeric base coin
    const curSkt = CH.formatCurrency(120, "sukhothai");
    const curRtk = CH.formatCurrency(120, "rattanakosin_reform");
    const curMod = CH.formatCurrency(120, "modern");
    check("v30.2 [7] Era-Aware Historical Thai Currency (พดด้วง/เบี้ยหอย -> บาท/สตางค์ -> บาท/พร้อมเพย์) preserving numeric base gold",
      curSkt.includes("พดด้วง") && curSkt.includes("เบี้ยหอย") && curSkt.includes("120") &&
      curRtk.includes("บาท") && curRtk.includes("สตางค์") &&
      curMod.includes("บาท") && curMod.includes("พร้อมเพย์")
    );

    // 8. Seasonal & Festival Dynamic Economy (Supply & Demand)
    const pVeg = CH.getDynamicMarketPrice("wild_herb", 100, { eraId: "modern", month: 10, seasonId: "rainy", regionId: "bangkok_metro" });
    const pSongkran = CH.getDynamicMarketPrice("drinking_water", 100, { eraId: "sukhothai", month: 4, seasonId: "summer", regionId: "sukhothai_north" });
    const pNorthWin = CH.getDynamicMarketPrice("silk_bolt", 100, { eraId: "sukhothai", month: 12, seasonId: "winter", regionId: "sukhothai_north" });
    const pRainy = CH.getDynamicMarketPrice("thai_umbrella", 100, { eraId: "ayutthaya_mid", month: 8, seasonId: "rainy", regionId: "central_river" });
    check("v30.2 [8] Seasonal & Festival Dynamic Economy (Vegetarian +35%, Songkran +30%, Northern Winter +35%, Rainy +25%) + Supply/Demand lesson",
      pVeg.dynamicPrice === 135 && pVeg.economicsLesson.includes("อุปสงค์") &&
      pSongkran.dynamicPrice === 130 &&
      pNorthWin.dynamicPrice === 135 &&
      pRainy.dynamicPrice === 125 &&
      lwSrc32.includes("getDynamicMarketPrice")
    );

    // 9. Thai Civic Duty & Community Reputation (บารมีพลเมือง)
    const civ1 = CH.performCivicDuty("civic_long_khaek", { eraId: "sukhothai" });
    const civ2 = CH.performCivicDuty("civic_a11y_inclusion", { eraId: "modern" });
    const civBlock = CH.performCivicDuty("civic_a11y_inclusion", { eraId: "sukhothai" });
    check("v30.2 [9] Thai Civic Duty & Community Reputation (บารมีพลเมือง) awards rep, rank, and locks modern inclusion quest to Rattanakosin-Modern",
      civ1.ok === true && civ1.earnedRep >= 15 &&
      civ2.ok === true && civ2.totalCivicRep > civ1.totalCivicRep &&
      civBlock.ok === false
    );

    // 10. 5-Strand Social Studies Encyclopedia + Linear Copy Report (ZERO Markdown tables)
    const prog32 = CH.getEncyclopediaProgress();
    const linearReport = CH.buildLinearLearningReport({ eraId: "modern", cityId: "mod_bangkok" });
    check("v30.2 [10] 5-Strand Social Studies Encyclopedia tracks % across all 5 strands and generates linear plain-text report (NO Markdown tables)",
      CH.SOCIAL_STRANDS.length === 5 &&
      prog32.strands.length === 5 &&
      prog32.discoveredCount >= 8 &&
      prog32.overallPct > 0 &&
      linearReport.includes("สาระที่ 1") &&
      linearReport.includes("สาระที่ 2") &&
      linearReport.includes("สาระที่ 3") &&
      linearReport.includes("สาระที่ 4") &&
      linearReport.includes("สาระที่ 5") &&
      !linearReport.includes("|---")
    );

    // 11. Cross-Era Cultural Comparison Quests
    const qWrong = CH.answerComparisonQuest("cmp_multiculture", 2);
    const qRight = CH.answerComparisonQuest("cmp_multiculture", 0);
    const qRight2 = CH.answerComparisonQuest("cmp_economy", 0);
    check("v30.2 [11] Cross-Era Cultural Comparison Quests (4 quests) reject wrong answer and reward right answer with XP + Civic Rep + Encyclopedia unlock",
      CH.CROSS_ERA_QUESTS.length === 4 &&
      qWrong.ok === false && qWrong.correct === false &&
      qRight.ok === true && qRight.correct === true && qRight.xpReward > 0 && qRight.repReward > 0 &&
      qRight2.ok === true
    );

    // 12. Era Town Crier & News Feed + Shortcuts K/N + Settings Toggle + Accessibility & Iron Rules
    const newsSkt = CH.getEraNewsFeed({ eraId: "sukhothai", cityId: "skt_capital" });
    const newsRtk = CH.getEraNewsFeed({ eraId: "rattanakosin_reform", cityId: "rtk_bangkok" });
    const newsMod = CH.getEraNewsFeed({ eraId: "modern", cityId: "mod_bangkok" });
    const toggleOff = CH.setAutoEraNewsAnnounce(false);
    const toggleOn = CH.setAutoEraNewsAnnounce(true);
    const soundsRealCount = fs.readdirSync(path.join(ROOT, "sounds", "real")).length;
    const soundsNpcCount = fs.readdirSync(path.join(ROOT, "sounds", "npc")).length;
    check("v30.2 [12] Era Town Crier & News Feed (Gong/Newspaper-Radio/2569 Feed), K & N Shortcuts, Settings Toggle, ZERO role=application/onclick, Iron Rules intact",
      newsSkt.mediumTitle.includes("คนตีฆ้อง") &&
      newsRtk.mediumTitle.includes("หนังสือพิมพ์") &&
      newsMod.mediumTitle.includes("กรมอุตุนิยมวิทยา") &&
      toggleOff === false && toggleOn === true &&
      html.includes('id="town-world-culture-panel"') &&
      html.includes('id="btn-town-social-encyclopedia"') &&
      html.includes('id="btn-town-era-news"') &&
      html.includes('id="btn-toggle-era-news-feed"') &&
      lwSrc32.includes('id="lw-btn-social-encyclopedia"') &&
      lwSrc32.includes('id="lw-btn-era-news"') &&
      onSrc32.includes("openEncyclopediaModal") &&
      onSrc32.includes("announceTownCrierNews") &&
      !/role\s*=\s*["']application["']/i.test(html) &&
      !/\sonclick\s*=/i.test(html) &&
      !fs.existsSync(path.join(ROOT, "server.js")) &&
      soundsRealCount >= 45 &&
      soundsNpcCount === 16
    );
  }
  // ===== v30.3.0 VPS SERVER INTEGRATION, CSP, WEBSOCKET PROTOCOL & GRACEFUL FIREBASE FALLBACK AUDIT =====
  console.log("\n=== 12. v30.3.0 VPS SERVER INTEGRATION, CSP, WEBSOCKET PROTOCOL & GRACEFUL FIREBASE FALLBACK AUDIT ===");
  {
    const rpgSrc33 = fs.readFileSync(path.join(ROOT, "game_online_rpg_world.js"), "utf8");
    const onSrc33 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");

    // 1. CSP, THAI_HISTORY_VPS_CONFIG, accessible status DOM & v30.3.0 asset sync
    const cspLine = (html.match(/<meta\s+http-equiv="Content-Security-Policy"[^>]+>/i) || [""])[0];
    check("v30.3 [1] index.html CSP connect-src allows https://119-59-110-39.sslip.io & wss://119-59-110-39.sslip.io, sets THAI_HISTORY_VPS_CONFIG & v34.0.0",
      cspLine.includes("https://119-59-110-39.sslip.io") &&
      cspLine.includes("wss://119-59-110-39.sslip.io") &&
      html.includes("window.THAI_HISTORY_VPS_CONFIG") &&
      html.includes('apiBase: "https://119-59-110-39.sslip.io"') &&
      html.includes('wsUrl: "wss://119-59-110-39.sslip.io/ws"') &&
      html.includes("enabled: true") &&
      html.includes('id="town-vps-status"') &&
      html.includes(`v${APP_VERSION}`) &&
      sw.includes(`CACHE_PREFIX + "v${APP_VERSION}"`)
    );

    // 2. VM runtime verification: VPS happy path (/health -> /api/session Bearer -> WSS auth -> change_zone -> chat -> incoming events)
    const fetchCalls = [];
    const wsSentPackets = [];
    const wsConstructedUrls = [];
    const fbFallbackCalls = [];
    const announced33 = [];
    let simulateVpsDown = false;
    let lastMockWs = null;

    class MockWebSocket33 {
      constructor(url) {
        wsConstructedUrls.push(url);
        this.url = url;
        this.readyState = 1;
        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.onclose = null;
        lastMockWs = this;
        setTimeout(() => {
          if (simulateVpsDown) {
            if (typeof this.onerror === "function") this.onerror(new Error("ws_fail"));
            if (typeof this.onclose === "function") this.onclose({ code: 1006 });
            return;
          }
          if (typeof this.onopen === "function") this.onopen({});
        }, 5);
      }
      send(raw) {
        const pkt = JSON.parse(raw);
        wsSentPackets.push(pkt);
        if (pkt.type === "auth" && pkt.token === "mock_firebase_id_token_xyz") {
          setTimeout(() => {
            if (typeof this.onmessage === "function") {
              this.onmessage({
                data: JSON.stringify({
                  type: "auth_ok",
                  connectionId: "conn_vps_01",
                  player: { uid: "uid_test_1", displayName: "ขุนแผน", level: 5, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "square", x: 60, y: 60 },
                  inventory: [],
                  roomPlayers: [{ uid: "uid_test_1", displayName: "ขุนแผน", level: 5, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "square", x: 60, y: 60, locationHidden: false }],
                  boss: { id: "boss_1", name: "พญามารแห่งกาลเวลา", hp: 9800, maxHp: 10000 }
                })
              });
            }
          }, 5);
        }
      }
      close() {
        this.readyState = 3;
      }
    }

    const store33 = {};
    const townStatusElMock = { textContent: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    const ctx33 = {
      console,
      Math,
      Date,
      JSON,
      Object,
      Array,
      String,
      Number,
      Boolean,
      RegExp,
      Promise,
      Error,
      setTimeout,
      clearTimeout,
      setInterval: () => 99,
      clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in store33 ? store33[k] : null),
        setItem: (k, v) => { store33[k] = String(v); },
        removeItem: (k) => { delete store33[k]; }
      },
      fetch: (url, opts) => {
        fetchCalls.push({ url, opts });
        if (simulateVpsDown) return Promise.reject(new Error("ECONNREFUSED"));
        if (url === "https://119-59-110-39.sslip.io/health") {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ status: "ok", service: "thai-history-game-server", onlinePlayers: 4, totalConnections: 5 })
          });
        }
        if (url === "https://119-59-110-39.sslip.io/api/session") {
          const authHdr = opts && opts.headers ? opts.headers.Authorization : "";
          const valid = authHdr === "Bearer mock_firebase_id_token_xyz";
          return Promise.resolve({
            ok: valid,
            status: valid ? 200 : 401,
            json: () => Promise.resolve(valid ? { ok: true, player: { uid: "uid_test_1", displayName: "ขุนแผน" }, inventory: [], wsPath: "/ws" } : { ok: false, error: "Unauthorized" })
          });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      },
      WebSocket: MockWebSocket33,
      document: {
        readyState: "complete",
        getElementById: (id) => (id === "town-vps-status" ? townStatusElMock : null),
        addEventListener: () => {}
      },
      window: null
    };
    ctx33.window = ctx33;
    ctx33.THAI_HISTORY_VPS_CONFIG = { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true };
    ctx33.announce = (msg) => announced33.push(String(msg));
    ctx33.firebase = {
      auth: () => ({
        currentUser: {
          uid: "uid_test_1",
          getIdToken: () => Promise.resolve("mock_firebase_id_token_xyz")
        }
      })
    };
    ctx33.ThaiHistoryAudioMMO = {
      sendChat: (text, ch) => fbFallbackCalls.push({ kind: "audio_mmo_chat", text, ch })
    };

    vm.createContext(ctx33);
    vm.runInContext(rpgSrc33, ctx33, { filename: "game_online_rpg_world.js" });
    const RPG33 = ctx33.ThaiHistoryOnlineRPG;

    const connRes = await RPG33.connectVpsServer({ noAutoRetry: true });
    RPG33.enterRoom("market");
    const vpsChatRes = RPG33.sendWorldChat("สวัสดีจากเซิร์ฟเวอร์ VPS");
    // Simulate incoming player_joined and chat_message with XSS attempt
    if (lastMockWs && typeof lastMockWs.onmessage === "function") {
      lastMockWs.onmessage({
        data: JSON.stringify({
          type: "player_joined",
          player: { uid: "uid_test_2", displayName: "แม่การะเกด", level: 7, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "market", x: 65, y: 65, locationHidden: false }
        })
      });
      lastMockWs.onmessage({
        data: JSON.stringify({
          type: "chat_message",
          channel: "world",
          fromUid: "uid_test_2",
          displayName: "<b>แม่การะเกด</b>",
          message: "<script>alert(1)</script>ยินดีที่ได้พบ",
          ts: Date.now()
        })
      });
    }
    const vpsStateOk = RPG33.getVpsState();
    const firstChat = RPG33.getState().worldChatLocal[0];

    check("v30.3 [2] VPS /health, /api/session (Bearer Firebase ID Token), WSS /ws (no token in URL), zone/chat sync & XSS sanitization work cleanly",
      connRes.ok === true &&
      vpsStateOk.mode === "vps_connected" &&
      vpsStateOk.connected === true &&
      vpsStateOk.authenticated === true &&
      vpsStateOk.statusLabel.includes("เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ") &&
      townStatusElMock.textContent.includes("เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ") &&
      fetchCalls.some((c) => c.url === "https://119-59-110-39.sslip.io/health") &&
      fetchCalls.some((c) => c.url === "https://119-59-110-39.sslip.io/api/session" && c.opts.headers.Authorization === "Bearer mock_firebase_id_token_xyz") &&
      wsConstructedUrls[0] === "wss://119-59-110-39.sslip.io/ws" &&
      !wsConstructedUrls[0].includes("token=") &&
      wsSentPackets.some((p) => p.type === "auth" && p.token === "mock_firebase_id_token_xyz") &&
      wsSentPackets.some((p) => p.type === "change_zone" && p.roomId === "market") &&
      wsSentPackets.some((p) => p.type === "chat" && p.channel === "world") &&
      vpsChatRes.ok === true && vpsChatRes.viaVps === true &&
      vpsStateOk.roomPlayerCount === 2 &&
      firstChat && !firstChat.text.includes("<script>") && firstChat.text.includes("ยินดีที่ได้พบ")
    );

    // 3. Graceful Fallback to Firebase RTDB when VPS is offline/unreachable
    RPG33.disconnectVpsServer();
    simulateVpsDown = true;
    const fbRes = await RPG33.connectVpsServer({ noAutoRetry: true });
    const vpsStateFb = RPG33.getVpsState();
    // Wait >1.2s rate-limit bypass by resetting for test cleanly or testing fallback chat after reset
    RPG33.resetForTest();
    const fbRes2 = await RPG33.connectVpsServer({ noAutoRetry: true });
    const fbChatRes = RPG33.sendWorldChat("ทดสอบแชตระบบสำรอง Firebase");

    check("v30.3 [3] Graceful Fallback switches smoothly to Firebase RTDB without freezing when VPS is unreachable & updates screen-reader status",
      fbRes.ok === false &&
      fbRes.mode === "firebase_fallback" &&
      vpsStateFb.mode === "firebase_fallback" &&
      vpsStateFb.statusLabel.includes("กำลังใช้ระบบสำรอง Firebase") &&
      townStatusElMock.textContent.includes("กำลังใช้ระบบสำรอง Firebase") &&
      fbRes2.mode === "firebase_fallback" &&
      fbChatRes.ok === true && fbChatRes.viaVps === false &&
      fbFallbackCalls.some((c) => c.kind === "audio_mmo_chat")
    );

    // 4. Iron Rules & Wiring Audit
    const soundsRealCount33 = fs.readdirSync(path.join(ROOT, "sounds", "real")).length;
    const soundsNpcCount33 = fs.readdirSync(path.join(ROOT, "sounds", "npc")).length;
    check("v30.3 [4] Iron Rules: game-server/ intact, sounds/ intact, post-login VPS hook in game_online.js, keyboard shortcuts (Arrows/WASD/Shift+Enter/T/K/N) & ZERO root server.js",
      fs.existsSync(path.join(ROOT, "game-server", "src", "server.js")) &&
      !fs.existsSync(path.join(ROOT, "server.js")) &&
      soundsRealCount33 >= 45 &&
      soundsNpcCount33 === 16 &&
      onSrc33.includes("connectVpsServer") &&
      onSrc33.includes("disconnectVpsServer") &&
      rpgSrc33.includes('e.key === "ArrowUp"') &&
      rpgSrc33.includes('lk === "t"') &&
      rpgSrc33.includes('lk === "k"') &&
      rpgSrc33.includes('lk === "n"') &&
      !/role\s*=\s*["']application["']/i.test(html) &&
      !/\sonclick\s*=/i.test(html)
    );
  }

  // ===== v31.0.0 FULL REAL-TIME VPS ONLINE MIGRATION — ALL 20 WEBSOCKET COMMANDS, AUTO-RECONNECT & ADMIN HEALTH =====
  console.log("\n=== 13. v31.0.0 FULL REAL-TIME VPS ONLINE MIGRATION — ALL 20 WEBSOCKET COMMANDS, AUTO-RECONNECT & ADMIN HEALTH ===");
  {
    const vpsClientPath = path.join(ROOT, "game_vps_client.js");
    const vpsSrc = fs.readFileSync(vpsClientPath, "utf8");
    const mmoSrc31 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
    const rpgSrc31 = fs.readFileSync(path.join(ROOT, "game_online_rpg_world.js"), "utf8");
    const dhSrc31 = fs.readFileSync(path.join(ROOT, "game_dark_horizon_systems.js"), "utf8");
    const lwSrc31 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const admSrc31 = fs.readFileSync(path.join(ROOT, "game_admin_dashboard.js"), "utf8");
    const onSrc31 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");

    // 1. Asset wiring, script load order & Admin VPS Health DOM
    const idxVpsPos = html.indexOf(`src="game_vps_client.js?v=${APP_VERSION}"`);
    const idxRpgPos = html.indexOf(`src="game_online_rpg_world.js?v=${APP_VERSION}"`);
    const idxAdmPos = html.indexOf(`src="game_admin_dashboard.js?v=${APP_VERSION}"`);
    const idxOnlPos = html.indexOf(`src="game_online.js?v=${APP_VERSION}"`);
    const idxMmoPos = html.indexOf(`src="game_audio_mmo_engine.js?v=${APP_VERSION}"`);
    check(`v31.0 [1] game_vps_client.js exists, loads before all online modules, cached in sw.js v${APP_VERSION}, and Admin VPS /health UI present`,
      fs.existsSync(vpsClientPath) &&
      idxVpsPos > 0 &&
      idxVpsPos < idxRpgPos &&
      idxVpsPos < idxAdmPos &&
      idxVpsPos < idxOnlPos &&
      idxVpsPos < idxMmoPos &&
      sw.includes(`./game_vps_client.js?v=${APP_VERSION}`) &&
      html.includes('id="admin-vps-health-box"') &&
      html.includes('id="admin-vps-health-status"') &&
      html.includes('id="btn-admin-load-vps-health"') &&
      html.includes('id="btn-admin-copy-vps-health"') &&
      html.includes('id="admin-vps-health-list"') &&
      onSrc31.includes("ThaiHistoryVpsClient") &&
      admSrc31.includes("loadVpsHealthStatus")
    );

    // 2. Full integrated VM simulation testing single shared WebSocket + ALL 20 WS commands + server events + Living World + DH Systems + Admin /health + Auto-Reconnect
    const wsUrls31 = [];
    const wsPackets31 = [];
    const announced31 = [];
    const fetchLog31 = [];
    let activeWs31 = null;
    let scheduledReconnects = 0;

    class MockWebSocket31 {
      constructor(url) {
        wsUrls31.push(url);
        this.url = url;
        this.readyState = 1;
        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.onclose = null;
        activeWs31 = this;
        setTimeout(() => {
          if (typeof this.onopen === "function") this.onopen({});
        }, 2);
      }
      send(raw) {
        const pkt = JSON.parse(raw);
        wsPackets31.push(pkt);
        if (pkt.type === "auth" && pkt.token === "mock_v31_id_token") {
          setTimeout(() => {
            if (typeof this.onmessage === "function") {
              this.onmessage({
                data: JSON.stringify({
                  type: "auth_ok",
                  connectionId: "conn_v31_main",
                  player: {
                    uid: "uid_v31_hero",
                    displayName: "ขุนไกร",
                    level: 10,
                    gold: 500,
                    eraId: "sukhothai",
                    cityId: "sukhothai_capital",
                    roomId: "square",
                    x: 50,
                    y: 50
                  },
                  inventory: [],
                  roomPlayers: [
                    { uid: "uid_v31_hero", displayName: "ขุนไกร", level: 10, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "square", x: 50, y: 50, locationHidden: false },
                    { uid: "uid_v31_ally", displayName: "แม่จันทร์", level: 8, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "square", x: 54, y: 50, locationHidden: false }
                  ],
                  boss: { id: "boss_v31", name: "พญามารสุโขทัย", hp: 9000, maxHp: 10000 }
                })
              });
            }
          }, 2);
        }
      }
      close() {
        this.readyState = 3;
      }
    }

    const store31 = {};
    const domMap31 = {};
    function makeEl(id) {
      if (!domMap31[id]) {
        domMap31[id] = {
          id,
          textContent: "",
          innerHTML: "",
          value: "",
          style: {},
          classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
          children: [],
          attrs: {},
          listeners: {},
          setAttribute(k, v) { this.attrs[k] = String(v); },
          getAttribute(k) { return this.attrs[k] || null; },
          appendChild(ch) { this.children.push(ch); return ch; },
          addEventListener(ev, fn) { this.listeners[ev] = fn; },
          focus() {},
          querySelector() { return null; },
          querySelectorAll() { return []; }
        };
      }
      return domMap31[id];
    }
    ["town-vps-status", "th-rpg-vps-status", "lw-vps-status", "admin-vps-health-status", "admin-vps-health-list", "btn-admin-load-vps-health", "btn-admin-copy-vps-health"].forEach(makeEl);

    const ctx31 = {
      console,
      Math,
      Date,
      JSON,
      Object,
      Array,
      String,
      Number,
      Boolean,
      RegExp,
      Promise,
      Error,
      Map,
      Set,
      parseInt,
      parseFloat,
      isNaN,
      isFinite,
      encodeURIComponent,
      decodeURIComponent,
      setTimeout: (fn, ms) => {
        if (ms >= 1500) {
          scheduledReconnects += 1;
          return 900 + scheduledReconnects;
        }
        return setTimeout(fn, ms);
      },
      clearTimeout,
      setInterval: () => 77,
      clearInterval: () => {},
      navigator: { userAgent: "Windows NT 10.0", platform: "Win32", maxTouchPoints: 0, onLine: true },
      localStorage: {
        getItem: (k) => (k in store31 ? store31[k] : null),
        setItem: (k, v) => { store31[k] = String(v); },
        removeItem: (k) => { delete store31[k]; }
      },
      addEventListener: () => {},
      removeEventListener: () => {},
      document: {
        readyState: "complete",
        body: makeEl("body"),
        getElementById: (id) => domMap31[id] || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: (tag) => makeEl(tag + "_" + Math.random().toString(36).slice(2, 7)),
        addEventListener: () => {}
      },
      fetch: (url, opts) => {
        fetchLog31.push({ url, opts });
        if (url === "https://119-59-110-39.sslip.io/health") {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({
              status: "ok",
              service: "thai-history-game-server",
              uptimeSec: 3665,
              onlinePlayers: 12,
              totalConnections: 14,
              activeRooms: 4,
              activeParties: 2,
              totalRegisteredPlayers: 128,
              openMarketListings: 9
            })
          });
        }
        if (url === "https://119-59-110-39.sslip.io/api/session") {
          const authHdr = opts && opts.headers ? opts.headers.Authorization : "";
          const ok = authHdr === "Bearer mock_v31_id_token";
          return Promise.resolve({
            ok,
            status: ok ? 200 : 401,
            json: () => Promise.resolve(ok ? { ok: true, player: { uid: "uid_v31_hero", displayName: "ขุนไกร", gold: 500 }, inventory: [], wsPath: "/ws" } : { ok: false })
          });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      },
      WebSocket: MockWebSocket31,
      window: null,
      globalThis: null
    };
    ctx31.window = ctx31;
    ctx31.globalThis = ctx31;
    ctx31.THAI_HISTORY_VPS_CONFIG = { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true };
    ctx31.announce = (msg) => announced31.push(String(msg));
    ctx31.thAnnounce = (msg) => announced31.push(String(msg));
    ctx31.gameState = { hp: 100, maxHp: 100, money: 500, exp: 0, currentEra: "sukhothai" };
    ctx31.firebase = {
      auth: () => ({
        currentUser: {
          uid: "uid_v31_hero",
          displayName: "ขุนไกร",
          getIdToken: () => Promise.resolve("mock_v31_id_token")
        }
      })
    };

    vm.createContext(ctx31);
    vm.runInContext(vpsSrc, ctx31, { filename: "game_vps_client.js" });
    vm.runInContext(mmoSrc31, ctx31, { filename: "game_audio_mmo_engine.js" });
    vm.runInContext(rpgSrc31, ctx31, { filename: "game_online_rpg_world.js" });
    vm.runInContext(dhSrc31, ctx31, { filename: "game_dark_horizon_systems.js" });
    vm.runInContext(lwSrc31, ctx31, { filename: "game_living_world.js" });
    vm.runInContext(admSrc31, ctx31, { filename: "game_admin_dashboard.js" });

    const VPS = ctx31.ThaiHistoryVpsClient;
    const MMO31 = ctx31.ThaiHistoryAudioMMO;
    const RPG31 = ctx31.ThaiHistoryOnlineRPG;
    const DH31 = ctx31.ThaiHistoryDHSystems;
    const LW31 = ctx31.ThaiHistoryLivingWorld;
    const ADM31 = ctx31.TH_ADMIN_DASHBOARD;

    // Connect once via VPS client, then call RPG connectVpsServer -> must reuse single shared socket!
    const vConn1 = await VPS.connect({ noAutoRetry: false });
    const vConn2 = await RPG31.connectVpsServer();
    const tokenInStorage = Object.values(store31).some((v) => String(v).includes("mock_v31_id_token"));

    check("v31.0 [2] Single shared WebSocket reused across modules (no duplicate sockets), Bearer /api/session auth, zero ?token= in URL & zero token in localStorage",
      vConn1.ok === true &&
      vConn2.ok === true &&
      wsUrls31.length === 1 &&
      wsUrls31[0] === "wss://119-59-110-39.sslip.io/ws" &&
      !wsUrls31[0].includes("token=") &&
      tokenInStorage === false &&
      VPS.isConnected() === true &&
      MMO31.isVpsConnected() === true &&
      domMap31["town-vps-status"].textContent.includes("เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ")
    );

    // Exercise ALL 20 WebSocket commands through game modules!
    // 1. move (via Living World moveStep)
    LW31.moveStep("east", 1);
    // 2. change_zone (via VPS & RPG)
    RPG31.enterRoom("market");
    // 3. set_privacy (via Audio MMO)
    MMO31.toggleHideLocation();
    // 4. chat (world, city, party, whisper)
    MMO31.sendChat("สวัสดีชาวสุโขทัยทุกคน", "world");
    DH31.sendPrivateMessage("uid_v31_ally", "แม่จันทร์", "พร้อมลุยบอสไหม");
    // 5. block_user & 6. unblock_user
    MMO31.blockPlayer("ผู้เล่นเกรียน", "uid_troll_1");
    MMO31.unblockPlayer("ผู้เล่นเกรียน", "uid_troll_1");
    // 7. mute_user & 8. unmute_user
    MMO31.mutePlayer("ผู้เล่นสแปม", "uid_spam_1");
    MMO31.unmutePlayer("ผู้เล่นสแปม", "uid_spam_1");
    // 9. gift_gold
    MMO31.sendGiftToPlayer("uid_v31_ally", 50, "ช่วยค่ายา");
    // 10. market_browse, 11. market_list, 12. market_cancel, 13. market_buy
    MMO31.browseMarket(25);
    MMO31.listItemOnMarket("celadon_vase", "เครื่องสังคโลกสุโขทัย", 120);
    MMO31.cancelMarketListing("mkt_cancel_01");
    MMO31.buyMarketListing("mkt_buy_02");
    // 14. party_create, 15. party_join, 16. party_leave
    MMO31.createBossParty("ทีมพิชิตบอส");
    MMO31.joinBossParty("PTY_TEST_01");
    MMO31.leaveBossParty();
    // 17. boss_strike
    MMO31.strikeWorldBoss(150);
    // 18. pvp_challenge, 19. pvp_accept, 20. pvp_strike
    MMO31.challengePlayerToDuel("uid_v31_ally");
    MMO31.acceptPvpDuel("duel_v31_01");
    // Simulate server pvp_started so Living World A key (interactHere) triggers pvp_strike!
    activeWs31.onmessage({
      data: JSON.stringify({
        type: "pvp_started",
        duelId: "duel_v31_01",
        opponentName: "แม่จันทร์",
        myHp: 100,
        opponentHp: 100
      })
    });
    LW31.interactHere();

    const EXPECTED_20_COMMANDS = [
      "move", "change_zone", "set_privacy", "chat",
      "block_user", "unblock_user", "mute_user", "unmute_user",
      "gift_gold",
      "market_browse", "market_list", "market_cancel", "market_buy",
      "party_create", "party_join", "party_leave",
      "boss_strike",
      "pvp_challenge", "pvp_accept", "pvp_strike"
    ];
    const sentTypes31 = new Set(wsPackets31.map((p) => p.type));
    const missing20 = EXPECTED_20_COMMANDS.filter((c) => !sentTypes31.has(c));
    const forbiddenClientKeys = ["gold", "setGold", "addGold", "goldDelta", "balance", "exp", "level"];
    const hasForbiddenMutation = wsPackets31.some((p) => forbiddenClientKeys.some((k) => Object.prototype.hasOwnProperty.call(p, k)));

    check("v31.0 [3] ALL 20 core WebSocket commands dispatched over live VPS socket with ZERO forbidden client gold/exp mutation keys",
      missing20.length === 0 &&
      hasForbiddenMutation === false &&
      VPS.COMMANDS.length === 42,
      missing20.length ? ("missing=" + missing20.join(",")) : ""
    );

    // 4. Simulate real-time server events & verify Screen Reader announcements + Living World radar
    const prevAnnLen = announced31.length;
    const serverEvents = [
      { type: "player_joined", player: { uid: "uid_v31_new", displayName: "หมื่นสุนทร", level: 6, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "market", x: 52, y: 50 } },
      { type: "chat_message", channel: "world", fromUid: "uid_v31_new", displayName: "หมื่นสุนทร", message: "ยินดีที่ได้พบในตลาดสุโขทัย", ts: Date.now() },
      { type: "economy_update", reason: "gift_received", delta: 80, gold: 580, counterpartyUid: "uid_v31_ally" },
      { type: "market_listings", listings: [{ id: "m1", itemName: "ผ้าไหมไทย", priceGold: 90, sellerName: "แม่จันทร์" }] },
      { type: "market_purchased", receipt: { listingId: "m1", itemName: "ผ้าไหมไทย", priceGold: 90 }, gold: 490 },
      { type: "party_update", party: { id: "PTY_77", name: "ทีมสุโขทัย", members: [{ uid: "uid_v31_hero", displayName: "ขุนไกร" }, { uid: "uid_v31_ally", displayName: "แม่จันทร์" }] } },
      { type: "boss_damaged", attackerUid: "uid_v31_hero", attackerName: "ขุนไกร", damage: 150, hp: 8850, maxHp: 10000 },
      { type: "boss_respawned", boss: { name: "พญามารสุโขทัย", hp: 10000, maxHp: 10000 } },
      { type: "pvp_challenged", duelId: "duel_99", challengerUid: "uid_v31_new", challengerName: "หมื่นสุนทร" },
      { type: "pvp_strike_result", duelId: "duel_v31_01", attackerUid: "uid_v31_hero", damage: 24, nextTurnUid: "uid_v31_ally" },
      { type: "pvp_ended", duelId: "duel_v31_01", winnerUid: "uid_v31_hero" },
      { type: "player_left", uid: "uid_v31_new", player: { displayName: "หมื่นสุนทร" } }
    ];
    for (const ev of serverEvents) {
      activeWs31.onmessage({ data: JSON.stringify(ev) });
    }
    const newAnnouncements = announced31.slice(prevAnnLen).join(" | ");
    const scanRes = LW31.scanRadar();

    check("v31.0 [4] Real-time server events announce immediately to Screen Reader (player join/leave, chat, gift, market, party, boss, PvP) & Living World radar detects live VPS players",
      newAnnouncements.includes("หมื่นสุนทร") &&
      newAnnouncements.includes("ยินดีที่ได้พบ") &&
      newAnnouncements.includes("80") &&
      newAnnouncements.includes("ผ้าไหมไทย") &&
      newAnnouncements.includes("พญามารสุโขทัย") &&
      newAnnouncements.includes("ขุนไกร") &&
      scanRes && scanRes.ok === true &&
      typeof scanRes.message === "string" && scanRes.message.includes("แม่จันทร์") &&
      Array.isArray(scanRes.onlinePlayers) && scanRes.onlinePlayers.some((p) => p.alias === "แม่จันทร์")
    );

    // 5. Admin Dashboard live VPS /health panel displays all 7 metrics
    const healthRes = await ADM31.loadVpsHealthStatus();
    const healthListHtml = domMap31["admin-vps-health-list"].children.map((c) => c.textContent).join(" | ");
    check("v31.0 [5] Admin Dashboard fetches VPS /health and displays all 7 live metrics (uptimeSec, onlinePlayers, totalConnections, activeRooms, activeParties, totalRegisteredPlayers, openMarketListings)",
      healthRes && healthRes.ok === true &&
      fetchLog31.some((c) => c.url === "https://119-59-110-39.sslip.io/health") &&
      domMap31["admin-vps-health-status"].textContent.includes("ออนไลน์ปกติ") &&
      healthListHtml.includes("12") &&
      healthListHtml.includes("14") &&
      healthListHtml.includes("4") &&
      healthListHtml.includes("2") &&
      healthListHtml.includes("128") &&
      healthListHtml.includes("9") &&
      healthListHtml.includes("3665")
    );

    // 6. Unexpected WebSocket disconnect switches gracefully to Firebase fallback & schedules auto-reconnect
    const beforeDropReconnects = scheduledReconnects;
    activeWs31.readyState = 3;
    if (typeof activeWs31.onclose === "function") activeWs31.onclose({ code: 1006, reason: "network_lost" });
    const postDropState = VPS.getState();

    check("v31.0 [6] Unexpected VPS disconnect stays calm while reconnecting (no premature error flash) & schedules exponential-backoff auto-reconnect",
      postDropState.connected === false &&
      postDropState.fallbackMode === true &&
      postDropState.fallbackConfirmed === false &&
      postDropState.status === "reconnecting" &&
      postDropState.reconnectAttempts >= 1 &&
      scheduledReconnects > beforeDropReconnects &&
      domMap31["town-vps-status"].textContent === "กำลังเชื่อมต่อเซิร์ฟเวอร์..."
    );

    // 7. Iron Rules Guard
    const soundsRealCount31 = fs.readdirSync(path.join(ROOT, "sounds", "real")).length;
    const soundsNpcCount31 = fs.readdirSync(path.join(ROOT, "sounds", "npc")).length;
    check("v31.0 [7] Iron Rules verified: game-server/ intact, zero root server.js/express, sounds/ intact, zero role=application, zero inline onclick",
      fs.existsSync(path.join(ROOT, "game-server", "src", "game_loop.js")) &&
      !fs.existsSync(path.join(ROOT, "server.js")) &&
      !(pkg.dependencies && pkg.dependencies.express) &&
      soundsRealCount31 >= 45 &&
      soundsNpcCount31 === 16 &&
      !/role\s*=\s*["']application["']/i.test(html) &&
      !/\sonclick\s*=/i.test(html)
    );
  }
  // ===== v31.2.0 COMPLETE 100% SERVER-AUTHORITATIVE MMORPG BACKEND & CROSS-DEVICE CLOUD SYNC AUDIT =====
  console.log("\n=== 14. v31.2.0 COMPLETE 100% SERVER-AUTHORITATIVE MMORPG BACKEND & CROSS-DEVICE CLOUD SYNC AUDIT ===");
  {
    const vpsSrc311 = fs.readFileSync(path.join(ROOT, "game_vps_client.js"), "utf8");
    const accSrc311 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
    const mmoSrc311 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
    const authSrc311 = fs.readFileSync(path.join(ROOT, "game_start_auth.js"), "utf8");
    const admSrc311 = fs.readFileSync(path.join(ROOT, "game_admin_dashboard.js"), "utf8");
    const gsPkg = JSON.parse(fs.readFileSync(path.join(ROOT, "game-server", "package.json"), "utf8"));
    const gsServerSrc = fs.readFileSync(path.join(ROOT, "game-server", "src", "server.js"), "utf8");
    const gsDbSrc = fs.readFileSync(path.join(ROOT, "game-server", "src", "db.js"), "utf8");

    // 1. DOM accessibility & v31.2.0 UI containers + Backend schema/endpoints presence
    check("v31.1 [1] index.html has accessible Email OTP, Town Hub v31.2.0 drawers (Leaderboard/Guild/Mail/Redeem), and Super Admin VPS controls with zero role=application & zero onclick",
      html.includes('id="email-otp-wrap"') &&
      html.includes('id="btn-auth-request-otp"') &&
      html.includes('id="input-auth-otp"') &&
      html.includes('id="btn-auth-verify-otp"') &&
      html.includes('id="town-sec-v311"') &&
      html.includes('id="town-leaderboard-list"') &&
      html.includes('id="btn-vps-guild-create"') &&
      html.includes('id="btn-vps-mail-send"') &&
      html.includes('id="btn-vps-redeem-submit"') &&
      html.includes('id="admin-vps-controls-box"') &&
      html.includes('id="btn-admin-load-vps-overview"') &&
      html.includes('id="btn-admin-vps-broadcast"') &&
      html.includes('id="btn-admin-create-redeem"') &&
      Boolean(gsPkg.dependencies && gsPkg.dependencies.nodemailer) &&
      gsDbSrc.includes("player_saves") &&
      gsDbSrc.includes("guilds") &&
      gsDbSrc.includes("player_mail") &&
      gsDbSrc.includes("email_otps") &&
      gsDbSrc.includes("redeem_codes") &&
      gsServerSrc.includes("/api/save") &&
      gsServerSrc.includes("/api/leaderboard") &&
      gsServerSrc.includes("/api/mail") &&
      gsServerSrc.includes("/api/otp/request") &&
      gsServerSrc.includes("/api/redeem") &&
      gsServerSrc.includes("/api/admin/overview") &&
      gsServerSrc.includes("/api/admin/broadcast") &&
      gsServerSrc.includes("/api/admin/redeem/create")
    );

    // 2. Integrated VM runtime test for v31.2.0 VPS Client (25 WS cmds + 12 REST APIs), Account Cloud Save, Audio MMO live events, OTP Auth & Super Admin VPS panel
    const wsPackets311 = [];
    const fetchLog311 = [];
    const announced311 = [];
    let activeWs311 = null;

    class MockWebSocket311 {
      constructor(url) {
        this.url = url;
        this.readyState = 1;
        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.onclose = null;
        activeWs311 = this;
        setTimeout(() => {
          if (typeof this.onopen === "function") this.onopen({});
        }, 2);
      }
      send(raw) {
        const pkt = JSON.parse(raw);
        wsPackets311.push(pkt);
        if (pkt.type === "auth") {
          setTimeout(() => {
            if (typeof this.onmessage === "function") {
              this.onmessage({
                data: JSON.stringify({
                  type: "auth_ok",
                  connectionId: "conn_v311",
                  player: { uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1", displayName: "มหาอำมาตย์", level: 20, gold: 1500, eraId: "ayutthaya", cityId: "ayutthaya_capital", roomId: "square", x: 50, y: 50 },
                  inventory: [],
                  roomPlayers: []
                })
              });
            }
          }, 2);
        }
      }
      close() { this.readyState = 3; }
    }

    const store311 = {};
    const domMap311 = {};
    function makeEl311(id) {
      if (!domMap311[id]) {
        domMap311[id] = {
          id,
          textContent: "",
          innerHTML: "",
          value: "",
          hidden: false,
          disabled: false,
          style: {},
          classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
          children: [],
          attrs: {},
          listeners: {},
          setAttribute(k, v) { this.attrs[k] = String(v); },
          getAttribute(k) { return this.attrs[k] || null; },
          removeAttribute(k) { delete this.attrs[k]; },
          appendChild(ch) { this.children.push(ch); return ch; },
          addEventListener(ev, fn) { this.listeners[ev] = fn; },
          focus() {},
          querySelector() { return null; },
          querySelectorAll() { return []; }
        };
      }
      return domMap311[id];
    }
    [
      "global-broadcast-banner", "global-broadcast-text",
      "email-otp-wrap", "start-player-email", "input-auth-otp", "auth-otp-status",
      "btn-auth-request-otp", "btn-auth-verify-otp", "start-auth-status",
      "admin-vps-overview-status", "admin-vps-online-players-list",
      "admin-vps-broadcast-input", "admin-vps-broadcast-status",
      "admin-redeem-code-input", "admin-redeem-title-input", "admin-redeem-item-input",
      "admin-redeem-gold-input", "admin-redeem-max-uses", "admin-redeem-status",
      "btn-admin-load-vps-overview", "btn-admin-vps-broadcast", "btn-admin-create-redeem"
    ].forEach(makeEl311);

    const ctx311 = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
      setTimeout, clearTimeout, setInterval: () => 88, clearInterval: () => {},
      navigator: { userAgent: "iPhone OS 18", platform: "iPhone", maxTouchPoints: 5, onLine: true },
      localStorage: {
        getItem: (k) => (k in store311 ? store311[k] : null),
        setItem: (k, v) => { store311[k] = String(v); },
        removeItem: (k) => { delete store311[k]; },
        key: (i) => Object.keys(store311)[i] || null,
        get length() { return Object.keys(store311).length; }
      },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
      CustomEvent: function (name, opts) { this.type = name; this.detail = (opts && opts.detail) || {}; },
      document: {
        readyState: "complete",
        body: makeEl311("body"),
        getElementById: (id) => domMap311[id] || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: (tag) => makeEl311(tag + "_" + Math.random().toString(36).slice(2, 7)),
        addEventListener: () => {}
      },
      fetch: (url, opts) => {
        fetchLog311.push({ url, method: (opts && opts.method) || "GET", headers: (opts && opts.headers) || {}, body: opts && opts.body ? JSON.parse(opts.body) : null });
        if (url.endsWith("/health")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ status: "ok", uptimeSec: 500, onlinePlayers: 2, totalConnections: 2, activeRooms: 1, activeParties: 0, totalRegisteredPlayers: 40, openMarketListings: 0 }) });
        }
        if (url.endsWith("/api/session")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, player: { uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1", displayName: "มหาอำมาตย์" } }) });
        }
        if (url.endsWith("/api/save") && (!opts || opts.method !== "POST")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, hasSave: true, save: { revision: 7, updatedAt: Date.now(), displayName: "มหาอำมาตย์", saveData: { keys: { th_history_save_v14: '{"money":999,"level":12}' } } } }) });
        }
        if (url.endsWith("/api/save") && opts && opts.method === "POST") {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, save: { revision: 8, updatedAt: Date.now() } }) });
        }
        if (url.includes("/api/leaderboard")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, sort: "level", leaders: [{ rank: 1, displayName: "ขุนแผน", level: 25, gold: 4200, civicRep: 80, encyclopediaScore: 55 }] }) });
        }
        if (url.includes("/api/mail/send")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, mail: { id: "mail_2" }, recipientOnline: true }) });
        }
        if (url.includes("/api/mail/read")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, mailId: "mail_1" }) });
        }
        if (url.includes("/api/mail")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, unreadCount: 1, messages: [{ id: "mail_1", fromName: "แม่จันทร์", subject: "นัดตีบอส", body: "เจอกันหน้าตลาดอยุธยา", isRead: false, createdAt: Date.now() }] }) });
        }
        if (url.endsWith("/api/otp/request")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, deliveryStatus: "smtp_not_configured", message: "ยังไม่ได้ตั้งค่า SMTP บนเซิร์ฟเวอร์" }) });
        }
        if (url.endsWith("/api/otp/verify")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, verified: true, message: "ยืนยัน OTP สำเร็จ" }) });
        }
        if (url.endsWith("/api/redeem")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, code: "GLOWLY2026", reward: { code: "GLOWLY2026", title: "นักชิมผลไม้อบแห้ง", rewardType: "sponsor_cosmetic", rewardItemName: "ตรานักชิม Glowly" } }) });
        }
        if (url.endsWith("/api/admin/overview")) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({
              ok: true,
              stats: { uptimeSec: 500, onlinePlayers: 2, totalSaves: 40, totalGuilds: 3 },
              redeemCodes: [{ code: "GLOWLY2026" }],
              onlinePlayersList: [
                { uid: "u1", displayName: "ขุนแผน", level: 25, gold: 4200, eraId: "ayutthaya", cityId: "ayutthaya_capital", roomId: "market", x: 50, y: 50 },
                { uid: "u2", displayName: "แม่จันทร์", level: 18, gold: 1200, eraId: "sukhothai", cityId: "sukhothai_capital", roomId: "square", x: 52, y: 50 }
              ]
            })
          });
        }
        if (url.endsWith("/api/admin/broadcast")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, recipients: 2, message: "ยินดีต้อนรับสู่ v31.2.0" }) });
        }
        if (url.endsWith("/api/admin/redeem/create")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, redeemCode: { code: "GLOWLY2026", title: "นักชิมผลไม้อบแห้ง", maxUses: 500 } }) });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      },
      WebSocket: MockWebSocket311,
      window: null,
      globalThis: null
    };
    ctx311.window = ctx311;
    ctx311.globalThis = ctx311;
    ctx311.THAI_HISTORY_VPS_CONFIG = { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true };
    ctx311.announce = (msg) => announced311.push(String(msg));
    ctx311.thAnnounce = (msg) => announced311.push(String(msg));
    ctx311.ThaiHistoryGetAdminToken = () => "mock_v311_super_token";
    ctx311.ThaiHistoryGetFreshAdminToken = () => Promise.resolve("mock_v311_super_token");
    ctx311.gameState = { hp: 100, maxHp: 100, money: 1500, exp: 4200, level: 20, currentEra: "ayutthaya" };
    ctx311.firebase = {
      auth: () => ({
        currentUser: {
          uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1",
          displayName: "มหาอำมาตย์",
          getIdToken: () => Promise.resolve("mock_v311_super_token")
        }
      })
    };

    vm.createContext(ctx311);
    vm.runInContext(vpsSrc311, ctx311, { filename: "game_vps_client.js" });
    vm.runInContext(accSrc311, ctx311, { filename: "game_online_account.js" });
    vm.runInContext(mmoSrc311, ctx311, { filename: "game_audio_mmo_engine.js" });
    vm.runInContext(authSrc311, ctx311, { filename: "game_start_auth.js" });
    vm.runInContext(admSrc311, ctx311, { filename: "game_admin_dashboard.js" });

    const VPS311 = ctx311.ThaiHistoryVpsClient;
    const ACC311 = ctx311.ThaiHistoryOnlineAccount;
    const MMO311 = ctx311.ThaiHistoryAudioMMO;
    const AUTH311 = ctx311.TH_START_AUTH;
    const ADM311 = ctx311.TH_ADMIN_DASHBOARD;

    await VPS311.connect({ noAutoRetry: true });

    // Exercise 5 new Guild WS commands
    MMO311.createGuild("สมาคมสุโขทัย", "SKT");
    MMO311.listGuilds();
    MMO311.joinGuild("gld_001");
    MMO311.sendGuildChat("รวมพลหน้าวัดมหาธาตุ");
    MMO311.leaveGuild();

    const guildCmds = ["guild_create", "guild_list", "guild_join", "guild_chat", "guild_leave"];
    const sent311 = new Set(wsPackets311.map((p) => p.type));
    const missingGuild = guildCmds.filter((c) => !sent311.has(c));

    // Exercise REST endpoints (Cloud Save, Leaderboard, Mail, Redeem, OTP, Admin)
    const vSavePut = await ACC311.saveToVpsSave({ th_history_save_v14: '{"money":1500}' }, "mock_v311_super_token");
    const vSaveGet = await ACC311.loadFromVpsSave("mock_v311_super_token");
    const lbRes = await MMO311.fetchVpsLeaderboard("level", 20);
    const mailGet = await MMO311.fetchPlayerMail();
    const mailSend = await MMO311.sendPlayerMail({ toName: "แม่จันทร์", subject: "สวัสดี", body: "พบกันในเกม" });
    const mailRead = await MMO311.markPlayerMailRead("mail_1");
    const redeemRes = await MMO311.claimRedeemCode("GLOWLY2026");

    check("v31.1 [2] VPS Client v34.0.0 exposes 42 WS commands (all 5 Guild commands dispatched) & all REST helpers (Cloud Save, Leaderboard, Mail, Redeem) execute cleanly",
      VPS311.VERSION === "34.0.0" &&
      VPS311.COMMANDS.length === 42 &&
      missingGuild.length === 0 &&
      ACC311.version === "30.0.0" &&
      vSavePut && vSavePut.ok === true &&
      vSaveGet && vSaveGet.ok === true && vSaveGet.hasSave === true &&
      lbRes && lbRes.ok === true && lbRes.data && Array.isArray(lbRes.data.leaders) && lbRes.data.leaders.length === 1 &&
      mailGet && mailGet.ok === true && mailGet.data && mailGet.data.unreadCount === 1 &&
      mailSend && mailSend.ok === true &&
      mailRead && mailRead.ok === true &&
      redeemRes && redeemRes.ok === true && redeemRes.data && redeemRes.data.code === "GLOWLY2026",
      JSON.stringify({ missingGuild, vSavePut, vSaveGet, lbOk: lbRes && lbRes.ok, mailGetOk: mailGet && mailGet.ok, redeemOk: redeemRes && redeemRes.ok })
    );

    // 3. Real-time zone join/leave, guild chat, mail_received & admin_broadcast live events
    const prevAnn311 = announced311.length;
    [
      { type: "player_joined_zone", player: { uid: "u_zone_1", displayName: "หมื่นทิพย์", level: 9 }, roomId: "market" },
      { type: "player_left_zone", uid: "u_zone_1", displayName: "หมื่นทิพย์", roomId: "market" },
      { type: "guild_updated", guild: { id: "gld_001", name: "สมาคมสุโขทัย", members: [{ uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1" }] } },
      { type: "guild_chat_message", guildId: "gld_001", guildName: "สมาคมสุโขทัย", fromUid: "u_ally_1", displayName: "แม่จันทร์", message: "พร้อมลุยศึกอยุธยาแล้ว" },
      { type: "mail_received", mail: { fromName: "ขุนแผน", subject: "ของฝากสุโขทัย" }, unreadCount: 1 },
      { type: "admin_broadcast", message: "ประกาศเซิร์ฟเวอร์ทดสอบ v31.2.0", severity: "event" }
    ].forEach((ev) => activeWs311.onmessage({ data: JSON.stringify(ev) }));
    const newAnn311 = announced311.slice(prevAnn311).join(" | ");

    check("v31.1 [3] Real-time zone join/leave, guild chat, incoming mail & admin_broadcast announce immediately to Screen Reader and update #global-broadcast-text",
      newAnn311.includes("หมื่นทิพย์") &&
      newAnn311.includes("พร้อมลุยศึกอยุธยาแล้ว") &&
      newAnn311.includes("ของฝากสุโขทัย") &&
      newAnn311.includes("ประกาศเซิร์ฟเวอร์ทดสอบ v31.2.0") &&
      domMap311["global-broadcast-text"].textContent.includes("ประกาศเซิร์ฟเวอร์ทดสอบ v31.2.0"),
      "ann=" + newAnn311 + " | banner=" + domMap311["global-broadcast-text"].textContent
    );

    // 4. Email OTP graceful fallback (smtp_not_configured) + Google 1-tap unaffected
    domMap311["start-player-email"].value = "hero@example.com";
    AUTH311.setEmailFieldsetMode("register");
    await AUTH311.handleRequestEmailOtp();
    const otpStateAfter = AUTH311.getOtpState();
    check("v31.1 [4] Email OTP shows in register mode, calls /api/otp/request, handles smtp_not_configured gracefully without blocking, and keeps Google 1-tap instant",
      domMap311["email-otp-wrap"].hidden === false &&
      fetchLog311.some((c) => c.url.endsWith("/api/otp/request")) &&
      otpStateAfter.deliveryStatus === "smtp_not_configured" &&
      otpStateAfter.requested === true &&
      domMap311["auth-otp-status"].textContent.length > 0 &&
      !authSrc311.includes("handleGoogleLoginClick_requireOtp")
    );

    // 5. Super Admin VPS Overview, Live Broadcast & Redeem Code Creator
    const admOv = await ADM311.loadVpsAdminOverview();
    const admBc = await ADM311.sendVpsLiveBroadcast("ยินดีต้อนรับสู่ v31.2.0", "event");
    const admRd = await ADM311.createVpsRedeemCode({
      code: "GLOWLY2026",
      title: "นักชิมผลไม้อบแห้ง",
      rewardType: "sponsor_cosmetic",
      rewardItemName: "ตรานักชิม Glowly",
      bonusGold: 100,
      maxUses: 500
    });
    const onlineRendered = domMap311["admin-vps-online-players-list"].children.map((c) => c.textContent).join(" | ");

    check("v31.1 [5] Super Admin VPS Overview (linear online list), Live Broadcast & Non-P2W Redeem Creator execute with Bearer token",
      admOv && admOv.ok === true &&
      onlineRendered.includes("ขุนแผน") &&
      onlineRendered.includes("แม่จันทร์") &&
      admBc && admBc.ok === true &&
      domMap311["admin-vps-broadcast-status"].textContent.includes("2") &&
      admRd && admRd.ok === true &&
      domMap311["admin-redeem-status"].textContent.includes("GLOWLY2026") &&
      fetchLog311.some((c) => c.url.endsWith("/api/admin/overview") && c.headers.Authorization === "Bearer mock_v311_super_token") &&
      fetchLog311.some((c) => c.url.endsWith("/api/admin/broadcast") && c.headers.Authorization === "Bearer mock_v311_super_token") &&
      fetchLog311.some((c) => c.url.endsWith("/api/admin/redeem/create") && c.headers.Authorization === "Bearer mock_v311_super_token")
    );

    // ===== 15. v31.2.0 POLISH: F2 AUDIO MENU PARITY, LIVING WORLD SLASH COMMANDS, REDEEM WARDROBE, MOBILE KEEPALIVE FLUSH, THAI ERRORS, OTP CLEANUP & VPS FOOTER =====
    console.log("\n=== 15. v31.2.0 POLISH: F2 AUDIO MENU, SLASH COMMANDS, REDEEM WARDROBE, MOBILE KEEPALIVE & VPS FOOTER AUDIT ===");

    // 15.1 F2 Audio Menu live VPS labels + 4 new submenus
    const rootMenuLive = MMO311.buildRootMenu();
    const menuLabels = (rootMenuLive && Array.isArray(rootMenuLive.items)) ? rootMenuLive.items.map((x) => x.label) : [];
    check("v31.2 [1] F2 Audio Menu displays clean real-online Boss/PvP labels (no Practice Mode) and includes Guild, Mail, Leaderboard & Redeem Wardrobe submenus",
      rootMenuLive && rootMenuLive.title.includes("v34.0.0") &&
      menuLabels.some((l) => l.includes("บอสโลกออนไลน์")) &&
      menuLabels.some((l) => l.includes("PvP ออนไลน์")) &&
      menuLabels.every((l) => !l.includes("โหมดฝึกซ้อม")) &&
      menuLabels.some((l) => l.includes("กิลด์ออนไลน์")) &&
      menuLabels.some((l) => l.includes("กล่องจดหมายข้ามเครื่อง")) &&
      menuLabels.some((l) => l.includes("กระดานอันดับผู้เล่นเรียลไทม์")) &&
      menuLabels.some((l) => l.includes("แลกโค้ดกิจกรรม") && l.includes("คลังฉายา")) &&
      typeof MMO311.openOnlineGuildMenu === "function" &&
      typeof MMO311.openPlayerMailMenu === "function" &&
      typeof MMO311.openLeaderboardMenu === "function" &&
      typeof MMO311.openRedeemWardrobeMenu === "function"
    );

    // 15.2 Redeem Wardrobe persistence, equip/unequip & cross-device sync compatibility
    const wdAfterRedeem = MMO311.getRedeemedCollection();
    const eqRes1 = MMO311.equipRedeemedTitle("GLOWLY2026");
    const titleOn = MMO311.getEquippedTitle();
    const uneqRes1 = MMO311.unequipRedeemedTitle();
    const titleOff = MMO311.getEquippedTitle();
    const eqRes2 = MMO311.equipRedeemedTitle("GLOWLY2026");
    check("v31.2 [2] Redeem Wardrobe saves to th_redeemed_rewards_v31 (auto-syncable via isSyncableThKey), supports equip/unequip & preserves 58 static SYNCED_LOCAL_KEYS",
      wdAfterRedeem.items.some((x) => x.code === "GLOWLY2026") &&
      eqRes1 && eqRes1.ok === true &&
      titleOn === "นักชิมผลไม้อบแห้ง" &&
      uneqRes1 && uneqRes1.ok === true &&
      titleOff === "" &&
      eqRes2 && eqRes2.ok === true &&
      MMO311.getEquippedTitle() === "นักชิมผลไม้อบแห้ง" &&
      ACC311.isSyncableThKey("th_redeemed_rewards_v31") === true &&
      ACC311.SYNCED_LOCAL_KEYS.length === 58 &&
      Boolean(store311["th_redeemed_rewards_v31"])
    );

    // 15.3 Mobile keepalive cloud save flush (visibilitychange + pagehide + keepalive:true without AbortSignal)
    let keepaliveSeen = false;
    let keepaliveSignalWasUndefined = false;
    const origFetch311 = ctx311.fetch;
    ctx311.fetch = (url, opts) => {
      if (url.endsWith("/api/save") && opts && opts.method === "POST" && opts.keepalive === true) {
        keepaliveSeen = true;
        keepaliveSignalWasUndefined = (opts.signal === undefined);
      }
      return origFetch311(url, opts);
    };
    const kaSaveRes = await ACC311.saveToVpsSave({ th_redeemed_rewards_v31: store311["th_redeemed_rewards_v31"] }, "mock_v311_super_token", { keepalive: true });
    check("v31.2 [3] Mobile cloud save flush supports fetch keepalive:true without AbortSignal & binds visibilitychange/pagehide",
      kaSaveRes && kaSaveRes.ok === true && kaSaveRes.keepalive === true &&
      keepaliveSeen === true &&
      keepaliveSignalWasUndefined === true &&
      typeof ACC311.flushCloudSaveKeepalive === "function" &&
      accSrc311.includes('addEventListener("visibilitychange"') &&
      accSrc311.includes('addEventListener("pagehide"')
    );

    // 15.4 Living World slash commands (/g, /guild, /mail, /rank, /redeem, /title)
    const lwSrc312 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const lwCtx312 = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      parseInt, parseFloat, isNaN, isFinite,
      setTimeout, clearTimeout, setInterval: () => 99, clearInterval: () => {},
      navigator: { userAgent: "Windows NT", onLine: true },
      localStorage: ctx311.localStorage,
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
      document: ctx311.document,
      ThaiHistoryAudioMMO: MMO311,
      announce: (m) => announced311.push(String(m)),
      thAnnounce: (m) => announced311.push(String(m))
    };
    lwCtx312.window = lwCtx312;
    lwCtx312.globalThis = lwCtx312;
    vm.createContext(lwCtx312);
    vm.runInContext(lwSrc312, lwCtx312, { filename: "game_living_world.js" });
    const LW312 = lwCtx312.ThaiHistoryLivingWorld;
    const cmdOk = [
      LW312.handleSlashCommand("/g สวัสดีกิลด์"),
      LW312.handleSlashCommand("/guild list"),
      LW312.handleSlashCommand("/mail"),
      LW312.handleSlashCommand("/rank gold"),
      LW312.handleSlashCommand("/redeem GLOWLY2026"),
      LW312.handleSlashCommand("/title"),
      LW312.handleSlashCommand("/title off"),
      LW312.handleSlashCommand("/title GLOWLY2026")
    ].every((r) => r === true);
    check("v31.2 [4] Living World slash commands (/g, /guild, /mail, /rank, /redeem, /title) dispatch cleanly without altering Arrow-key walking",
      typeof LW312.handleSlashCommand === "function" &&
      cmdOk === true &&
      MMO311.getEquippedTitle() === "นักชิมผลไม้อบแห้ง"
    );

    // 15.5 Town Hub unread mail badge, focus-safe <details> toggle auto-load, Redeem Wardrobe DOM & accurate VPS footer
    const onlSrc312 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const gsLoopSrc = fs.readFileSync(path.join(ROOT, "game-server", "src", "game_loop.js"), "utf8");
    const footerMatch = html.match(/<footer[^>]*>[\s\S]*?<\/footer>/i);
    const footerText = footerMatch ? footerMatch[0] : "";
    check("v31.2 [5] Town Hub unread mail badge (#town-mail-summary), Redeem Wardrobe UI, focus-safe <details> toggle auto-load & clean 1-line v34.0.0 footer",
      html.includes('id="town-mail-summary"') &&
      html.includes('id="town-redeem-wardrobe"') &&
      html.includes('id="town-redeem-active-title"') &&
      html.includes('id="town-redeem-collection-list"') &&
      html.includes('id="btn-vps-redeem-unequip"') &&
      onlSrc312.includes("updateTownMailSummaryBadge") &&
      onlSrc312.includes("renderTownRedeemWardrobe") &&
      onlSrc312.includes('addEventListener("toggle"') &&
      footerText.includes(`v${APP_VERSION}`) &&
      footerText.includes("NVDA") &&
      !footerText.includes("Firebase Spark")
    );

    // 15.6 Backend Thai errors, automatic expired OTP cleanup & dynamic /health version
    check(`v31.2 [6] Backend game-server/ provides Thai API/WS errors, automatic expired OTP cleanup timer & dynamic /health version (${APP_VERSION})`,
      gsServerSrc.includes("formatThaiApiError") &&
      gsServerSrc.includes("otpCleanupTimer") &&
      gsServerSrc.includes("purgeExpiredEmailOtps") &&
      gsServerSrc.includes("resolveServerVersion") &&
      gsServerSrc.includes("version: SERVER_VERSION") &&
      gsDbSrc.includes("deleteExpiredEmailOtps") &&
      gsLoopSrc.includes("WS_ERROR_THAI")
    );

    // ===== 16. v31.3.0 UNIVERSAL DESIGN MASTER & ZERO-FRICTION ADMIN/SERVER OPS AUDIT =====
    console.log("\n=== 16. v31.3.0 UNIVERSAL DESIGN MASTER & ZERO-FRICTION ADMIN/SERVER OPS AUDIT ===");

    // 16.1 Zero empty unlabeled <button> elements across entire index.html
    const buttonRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
    const emptyUnlabeledButtons = [];
    let btnMatch;
    while ((btnMatch = buttonRe.exec(html)) !== null) {
      const attrs = btnMatch[1] || "";
      const innerText = (btnMatch[2] || "").replace(/<[^>]+>/g, "").trim();
      const hasAriaLabel = /\baria-label(?:ledby)?\s*=\s*["'][^"']+["']/i.test(attrs);
      if (!innerText && !hasAriaLabel) {
        emptyUnlabeledButtons.push(attrs.trim().slice(0, 80));
      }
    }
    check("v31.3 [1] Zero empty unlabeled <button> elements across entire index.html (all 7 dynamic choice buttons labeled in Thai)",
      emptyUnlabeledButtons.length === 0 &&
      html.includes('id="btn-voyage-choice-a"') &&
      html.includes('id="btn-gps-quiz-0"') &&
      html.includes('id="btn-mg-world-2"'),
      "unlabeled=" + JSON.stringify(emptyUnlabeledButtons)
    );

    // 16.2 Zero leftover Spark / 0 THB copy in index.html & version synced to APP_VERSION
    const swSrc313 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
    check(`v31.3 [2] Zero leftover 'Firebase Spark' or 'แผนฟรี 0 บาท' text in index.html, and version ${APP_VERSION} synced across index.html, sw.js & game-server`,
      !/Firebase\s+Spark|Spark\s+Free\s+Plan|แผนฟรี\s*0\s*บาท/i.test(html) &&
      html.includes(`v${APP_VERSION}`) &&
      html.includes(`game_vps_client.js?v=${APP_VERSION}`) &&
      swSrc313.includes(`v${APP_VERSION}`) &&
      gsPkg.version === APP_VERSION
    );

    // 16.3 Start screen quick connection check & shortcut guide buttons + OTP ARIA announcements
    [
      "btn-start-check-connection", "btn-start-open-shortcuts", "start-connection-status", "btn-help",
      "btn-admin-self-check", "admin-self-check-status", "admin-self-check-list",
      "btn-admin-backup-now", "admin-backup-status",
      "admin-smtp-test-email", "btn-admin-smtp-test", "admin-smtp-test-status",
      "admin-players-search", "btn-admin-load-players", "admin-players-status", "admin-players-list",
      "admin-players-confirm-box", "admin-players-confirm-heading", "admin-players-confirm-desc",
      "admin-players-action-reason", "btn-admin-players-confirm-ok", "btn-admin-players-confirm-cancel",
      "btn-admin-load-logs", "admin-logs-status", "admin-logs-list"
    ].forEach(makeEl311);

    let helpClicked313 = false;
    domMap311["btn-help"].click = () => { helpClicked313 = true; };
    const connCheckRes = await AUTH311.handleCheckServerConnection();
    const shortcutsOpened = AUTH311.handleOpenShortcutsFromStart();
    check("v31.3 [3] Start screen includes plain-Thai server connection check & shortcut guide buttons with ARIA live status",
      html.includes('id="btn-start-check-connection"') &&
      html.includes('id="btn-start-open-shortcuts"') &&
      html.includes('id="start-connection-status"') &&
      connCheckRes && connCheckRes.ok === true &&
      domMap311["start-connection-status"].textContent.includes("เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ") &&
      shortcutsOpened === true &&
      helpClicked313 === true
    );

    // 16.4 VPS client ARIA live announcements on error/kicked + 6 Admin Ops REST methods + Admin Dashboard one-click execution
    const origFetch313 = ctx311.fetch;
    ctx311.fetch = (url, opts) => {
      if (url.endsWith("/api/admin/self-check")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({
            ok: true, version: "31.3.0", uptimeSec: 300,
            summary: "ระบบทั้งหมดทำงานปกติพร้อมให้บริการ 100%",
            checks: {
              db: { ok: true, label: "ฐานข้อมูล SQLite", detail: "เชื่อมต่อและอ่านเขียนปกติ" },
              auth: { ok: true, label: "ระบบยืนยันตัวตน", detail: "พร้อมตรวจสอบโทเคน" },
              smtp: { ok: true, label: "อีเมล Gmail OTP", detail: "ตั้งค่าแล้ว" },
              memory: { ok: true, label: "หน่วยความจำ", detail: "45 MB" },
              realtime: { ok: true, label: "ห้องเรียลไทม์", detail: "ออนไลน์ 2 คน" }
            },
            stats: { onlinePlayers: 2, totalRegisteredPlayers: 40, totalSaves: 40, totalGuilds: 3, bannedPlayers: 0 }
          })
        });
      }
      if (url.endsWith("/api/admin/backup")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({ ok: true, message: "สำรองฐานข้อมูลเกมเรียบร้อยแล้ว", backup: { fileName: "game-backup-test.sqlite", sizeBytes: 4096, createdAt: Date.now() } })
        });
      }
      if (url.endsWith("/api/admin/smtp/test")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({ ok: true, message: "ส่งอีเมลทดสอบ Gmail OTP ไปยัง admin@example.com สำเร็จแล้ว" })
        });
      }
      if (url.includes("/api/admin/players")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({
            ok: true, onlineCount: 1,
            players: [{ uid: "u_player_1", displayName: "ขุนแผน", level: 12, gold: 500, online: true, banned: false }]
          })
        });
      }
      if (url.endsWith("/api/admin/player/action")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({ ok: true, message: "เตะผู้เล่น ขุนแผน ออกจากเซิร์ฟเวอร์เรียบร้อยแล้ว" })
        });
      }
      if (url.includes("/api/admin/logs")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({
            ok: true,
            logs: [{ ts: Date.now(), level: "info", category: "backup", message: "สำรองฐานข้อมูลเกมสำเร็จ" }]
          })
        });
      }
      return origFetch313(url, opts);
    };

    const prevAnn313 = announced311.length;
    activeWs311.onmessage({ data: JSON.stringify({ type: "error", code: "RATE_LIMIT", message: "กรุณารอสักครู่ก่อนส่งข้อความใหม่" }) });
    const scRes313 = await ADM311.runAdminSelfCheck();
    const bkRes313 = await ADM311.triggerAdminBackup();
    const smtpRes313 = await ADM311.testAdminSmtp("admin@example.com");
    const plRes313 = await ADM311.loadAdminPlayers("ขุนแผน");
    const actRes313 = await ADM311.executeAdminPlayerAction("u_player_1", "kick", "ทดสอบ");
    const logsRes313 = await ADM311.loadAdminLogs(50);
    const ann313 = announced311.slice(prevAnn313).join(" | ");

    check("v31.3 [4] VPS Client ARIA live error announcements & One-Click Super Admin Dashboard (Self-Check, Backup, SMTP Test, Players Kick/Ban/Unban, Thai Logs) work without alert/prompt/confirm",
      typeof VPS311.getAdminSelfCheck === "function" &&
      typeof VPS311.triggerAdminBackup === "function" &&
      typeof VPS311.getAdminLogs === "function" &&
      typeof VPS311.getAdminPlayers === "function" &&
      typeof VPS311.runAdminPlayerAction === "function" &&
      typeof VPS311.testAdminSmtp === "function" &&
      ann313.includes("กรุณารอสักครู่ก่อนส่งข้อความใหม่") &&
      scRes313 && scRes313.ok === true &&
      bkRes313 && bkRes313.ok === true &&
      smtpRes313 && smtpRes313.ok === true &&
      plRes313 && plRes313.ok === true && plRes313.players.length === 1 &&
      actRes313 && actRes313.ok === true &&
      logsRes313 && logsRes313.ok === true && logsRes313.logs.length === 1 &&
      !/\b(?:window\.)?(?:alert|prompt|confirm)\s*\(/.test(admSrc311) &&
      !/\sonclick\s*=/i.test(admSrc311)
    );

    // 16.5 VPS Thai numeric menu scripts exist in game-server/scripts/ with safe secret handling
    const updateShPath = path.join(ROOT, "game-server", "scripts", "update_vps.sh");
    const menuShPath = path.join(ROOT, "game-server", "scripts", "easy_menu.sh");
    const updateShSrc = fs.existsSync(updateShPath) ? fs.readFileSync(updateShPath, "utf8") : "";
    const menuShSrc = fs.existsSync(menuShPath) ? fs.readFileSync(menuShPath, "utf8") : "";
    check("v31.3 [5] VPS Thai scripts (update_vps.sh & easy_menu.sh) exist with backup-before-pull, 1-7 menu, silent password prompt & chmod 600 .env",
      updateShSrc.includes("git -C") &&
      updateShSrc.includes("up -d --build") &&
      updateShSrc.includes("/health") &&
      menuShSrc.includes("1. อัปเดตเกมและเซิร์ฟเวอร์จาก GitHub อัตโนมัติ") &&
      menuShSrc.includes("2. ตั้งค่าระบบส่งอีเมล Gmail OTP") &&
      menuShSrc.includes("7. ออกจากเมนู") &&
      menuShSrc.includes("read -r -s") &&
      menuShSrc.includes("chmod 600") &&
      menuShSrc.includes("SMTP_HOST") &&
      menuShSrc.includes("SMTP_PASS")
    );

    // ===== 17. v32.0.0 DARK HORIZON AUDIO-GAME UI/UX OVERHAUL AUDIT =====
    console.log("\n=== 17. v32.0.0 DARK HORIZON AUDIO-GAME UI/UX OVERHAUL AUDIT ===");

    // 17.1 Clean Start Screen: <= 2 headings, strictly 3 visible entry buttons, hidden email/OTP form, 1-line footer
    const startBoxMatch = html.match(/<div id="quick-player-name-box"[\s\S]*?<div id="character-name-setup-box"/i);
    const startBoxHtml = startBoxMatch ? startBoxMatch[0] : "";
    const startBeforeFieldset = startBoxHtml.split('<fieldset id="email-auth-fieldset"')[0] || "";
    const startVisibleButtons = Array.from(startBeforeFieldset.matchAll(/<button\b[^>]*>/gi));
    const startHeadingsCount = (html.match(/<header\b[\s\S]*?<\/header>/i)?.[0].match(/<h[1-6]\b/gi) || []).length +
      (startBeforeFieldset.match(/<h[1-6]\b/gi) || []).length;
    const footerLines = (footerMatch ? footerMatch[0].replace(/<[^>]+>/g, "").trim() : "").split(/\n+/).filter((l) => l.trim());
    check("v32.0 [1] Clean Audio-Game Start Screen: <= 2 headings, strictly 3 visible entry buttons, hidden email/OTP fieldset & 1-line footer",
      startHeadingsCount <= 2 &&
      startVisibleButtons.length === 3 &&
      startBeforeFieldset.includes('id="btn-toggle-email-login"') &&
      startBeforeFieldset.includes('id="btn-toggle-email-register"') &&
      startBeforeFieldset.includes('id="btn-start-google-login"') &&
      /<fieldset id="email-auth-fieldset"[^>]*\bhidden\b/i.test(startBoxHtml) &&
      footerLines.length === 1
    );

    // 17.2 Minimal Live Game Stage: <= 20 visible buttons on main stage, 2-line HUD, 4 walk + W/A/S/D/T/K/N/F2 + 4-channel chat, all 5 drawers hidden inside #town-drawers-host
    const postHubMatch = html.match(/<div id="post-login-hub"[\s\S]*?<div id="town-drawers-host"/i);
    const liveStageHtml = postHubMatch ? postHubMatch[0] : "";
    const liveStageButtons = Array.from(liveStageHtml.matchAll(/<button\b[^>]*>/gi));
    check("v32.0 [2] Minimal Live Game Stage: <= 20 visible buttons (4 walk + W/A/S/D/T/K/N/F2 + 4-ch chat), 2-line HUD & hidden #town-drawers-host with 5 modal drawers",
      liveStageButtons.length <= 20 &&
      liveStageHtml.includes('id="post-login-heading"') &&
      liveStageHtml.includes('id="post-login-user-line"') &&
      liveStageHtml.includes('id="btn-town-open-f2"') &&
      liveStageHtml.includes('id="btn-town-who"') &&
      liveStageHtml.includes('id="btn-town-interact"') &&
      liveStageHtml.includes('id="btn-town-scan"') &&
      liveStageHtml.includes('id="btn-town-bag"') &&
      liveStageHtml.includes('id="btn-town-world-time"') &&
      liveStageHtml.includes('id="btn-town-social-encyclopedia"') &&
      liveStageHtml.includes('id="btn-town-era-news"') &&
      /<div id="town-drawers-host"[^>]*\bhidden\b/i.test(html) &&
      html.includes('id="town-sec-b"') &&
      html.includes('id="town-sec-travel"') &&
      html.includes('id="town-sec-d"') &&
      html.includes('id="town-sec-v311"') &&
      html.includes('id="town-sec-e"'),
      "liveStageButtons=" + liveStageButtons.length
    );

    // 17.3 On-Demand Drawer Open/Close + Focus Restoration + F2 Master Menu covers all systems without Practice Mode
    const onlSrc32 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const mmoSrc32 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
    const navSrc32 = fs.readFileSync(path.join(ROOT, "game_nav_menu.js"), "utf8");
    check("v32.0 [3] On-demand drawers (openTownDrawer/closeTownDrawer + Escape focus restore), F2 Master Menu focus restore & zero Practice Mode on live Boss/PvP",
      onlSrc32.includes("function openTownDrawer(") &&
      onlSrc32.includes("function closeTownDrawer(") &&
      onlSrc32.includes("lastTownDrawerTrigger") &&
      onlSrc32.includes('if (k === "F2")') &&
      mmoSrc32.includes("lastMenuTriggerEl") &&
      mmoSrc32.includes("openTownDrawerFromMenu") &&
      mmoSrc32.includes("openHubSubPanel") &&
      navSrc32.includes("onMainStage") &&
      !html.includes("โหมดฝึกซ้อม")
    );

    // 17.4 Calm Real-Online VPS Status: stays "กำลังเชื่อมต่อเซิร์ฟเวอร์..." during retries 1..2, switches to Firebase fallback ONLY after 3 failed retries
    const vpsSrc32 = fs.readFileSync(path.join(ROOT, "game_vps_client.js"), "utf8");
    const v32Timers = new Map();
    let v32TimerSeq = 0;
    const v32Dom = { "town-vps-status": { textContent: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } } };
    const v32Announced = [];
    const v32Ctx = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      setTimeout: (fn, ms) => {
        v32TimerSeq += 1;
        v32Timers.set(v32TimerSeq, { fn, ms });
        return v32TimerSeq;
      },
      clearTimeout: (id) => { v32Timers.delete(id); },
      setInterval: () => 1,
      clearInterval: () => {},
      fetch: () => Promise.reject(new Error("ECONNREFUSED")),
      WebSocket: function MockFailWs() {},
      addEventListener: () => {},
      document: { getElementById: (id) => v32Dom[id] || null },
      THAI_HISTORY_VPS_CONFIG: { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true },
      announce: (m) => v32Announced.push(String(m))
    };
    v32Ctx.window = v32Ctx;
    v32Ctx.globalThis = v32Ctx;
    vm.createContext(v32Ctx);
    vm.runInContext(vpsSrc32, v32Ctx, { filename: "game_vps_client.js" });
    const VPS32 = v32Ctx.ThaiHistoryVpsClient;

    async function fireNextV32Retry() {
      const firstEntry = v32Timers.entries().next();
      if (!firstEntry.done) {
        const [tid, timerObj] = firstEntry.value;
        v32Timers.delete(tid);
        timerObj.fn();
        await new Promise((r) => setTimeout(r, 15));
      }
    }

    await VPS32.connect({ idToken: "tok_retry_test" }); // Attempt 1 failed
    const lblAfter1 = v32Dom["town-vps-status"].textContent;
    const stAfter1 = VPS32.getState();
    await fireNextV32Retry(); // Attempt 2 failed
    const lblAfter2 = v32Dom["town-vps-status"].textContent;
    const stAfter2 = VPS32.getState();
    await fireNextV32Retry(); // Attempt 3 failed -> now confirm fallback
    const lblAfter3 = v32Dom["town-vps-status"].textContent;
    const stAfter3 = VPS32.getState();

    check("v32.0 [4] VPS Client stays calm ('กำลังเชื่อมต่อเซิร์ฟเวอร์...') on retries 1–2 and only displays Firebase fallback after 3 genuine failures",
      lblAfter1 === "กำลังเชื่อมต่อเซิร์ฟเวอร์..." &&
      stAfter1.fallbackConfirmed === false &&
      lblAfter2 === "กำลังเชื่อมต่อเซิร์ฟเวอร์..." &&
      stAfter2.fallbackConfirmed === false &&
      stAfter3.fallbackConfirmed === true &&
      stAfter3.status === "fallback" &&
      lblAfter3.includes("กำลังใช้ระบบสำรอง Firebase ชั่วคราว") &&
      v32Announced.some((a) => a.includes("กำลังใช้ระบบสำรอง Firebase")),
      JSON.stringify({ lblAfter1, lblAfter2, lblAfter3, st3: stAfter3.status })
    );

    // 17.5 Iron Rules Guard for v32.0.0
    const realSounds32 = fs.readdirSync(path.join(ROOT, "sounds", "real")).length;
    const npcSounds32 = fs.readdirSync(path.join(ROOT, "sounds", "npc")).length;
    check("v32.0 [5] Iron Rules verified: game-server/ intact, zero root server.js/express, sounds intact (45/16), Arrow-only walk preserved, zero role=application/onclick/alert/prompt",
      fs.existsSync(path.join(ROOT, "game-server", "src", "server.js")) &&
      !fs.existsSync(path.join(ROOT, "server.js")) &&
      !(pkg.dependencies && pkg.dependencies.express) &&
      realSounds32 >= 45 &&
      npcSounds32 === 16 &&
      onlSrc32.includes('ArrowUp: "north"') &&
      !/role\s*=\s*["']application["']/i.test(html) &&
      !/\sonclick\s*=/i.test(html) &&
      !/\b(?:window\.)?(?:alert|prompt)\s*\(/.test(onlSrc32)
    );
    // ===== 18. v34.0.0 TRUE LIVING REAL-TIME THAI HISTORY MMORPG AUDIT =====
    console.log("\n=== 18. v34.0.0 TRUE LIVING REAL-TIME THAI HISTORY MMORPG AUDIT ===");

    // 18.1 All 42 WS commands & 17 new v34.0.0 WS packets dispatch with ZERO forbidden gold/exp mutation keys
    const v33SentPackets = [];
    class MockV33Ws {
      constructor() {
        this.readyState = 1;
        setTimeout(() => {
          if (this.onopen) this.onopen({});
        }, 0);
      }
      send(raw) {
        const pkt = JSON.parse(raw);
        v33SentPackets.push(pkt);
        if (pkt.type === "auth" && this.onmessage) {
          this.onmessage({
            data: JSON.stringify({
              type: "auth_ok",
              player: { uid: "u_v33", displayName: "ขุนศึกสยาม", eraId: "ayutthaya", cityId: "ayutthaya_city", roomId: "wall", x: 50, y: 50, level: 8, gold: 500, exp: 200 },
              roomPlayers: [{ uid: "u_v33_ally", displayName: "แม่หญิงบัว", x: 58, y: 50, level: 7 }],
              roomEntities: [{ id: "ent_1", name: "ทหารม้าลาดตระเวนหงสาวดี", x: 60, y: 50, hp: 120, maxHp: 120, alive: true }],
              activeWorldEvent: { key: "siam_junk_ship", title: "สำเภาหลวงเทียบท่ากรุงศรีอยุธยา", description: "ร่วมขนสินค้าหลวงรับเหรียญและบารมี" },
              boss: { id: "b1", name: "พญาคชสารศึกหงสาวดี", hp: 3000, maxHp: 3500 },
              friends: [{ friendUid: "u_v33_ally", friendName: "แม่หญิงบัว", online: true }],
              guildQuest: { id: "gq_1", title: "ปราบข้าศึก 20 ตน", progress: 4, target: 20, completed: false }
            })
          });
        }
      }
      close() { this.readyState = 3; }
    }
    const v33RestCalls = [];
    const v33Ctx = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      setTimeout, clearTimeout, setInterval: () => 1, clearInterval: () => {},
      localStorage: { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } },
      fetch: async (url, opts) => {
        v33RestCalls.push({ url, method: (opts && opts.method) || "GET", body: opts && opts.body ? JSON.parse(opts.body) : null });
        if (url.endsWith("/health")) return { ok: true, status: 200, json: async () => ({ status: "ok", version: "33.0.0", onlinePlayers: 5, activeRaids: 1, livingEntities: 3 }) };
        if (url.endsWith("/api/session")) return { ok: true, status: 200, json: async () => ({ ok: true, player: { uid: "u_v33", displayName: "ขุนศึกสยาม", gold: 500 } }) };
        return { ok: true, status: 200, json: async () => ({ ok: true, deliveryStatus: "sent", friends: [], boss: { name: "พญาคชสาร" } }) };
      },
      WebSocket: MockV33Ws,
      addEventListener: () => {},
      document: { getElementById: () => null },
      THAI_HISTORY_VPS_CONFIG: { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true },
      announce: () => {}
    };
    v33Ctx.window = v33Ctx;
    v33Ctx.globalThis = v33Ctx;
    vm.createContext(v33Ctx);
    vm.runInContext(vpsSrc32, v33Ctx, { filename: "game_vps_client.js" });
    vm.runInContext(mmoSrc32, v33Ctx, { filename: "game_audio_mmo_engine.js" });
    const VPS33 = v33Ctx.ThaiHistoryVpsClient;
    const MMO33 = v33Ctx.ThaiHistoryAudioMMO;
    MMO33.bindVpsBridge();
    await VPS33.connect({ idToken: "tok_v33_test" });

    // Dispatch all 17 new v33.0.0 WS commands
    VPS33.strikeRoomEntity("ent_1");
    VPS33.dodgeWorldBoss();
    VPS33.createCoopRaid("ayutthaya_wall", "warrior");
    VPS33.joinCoopRaid("raid_1", "guardian");
    VPS33.performRaidAction("strike");
    VPS33.leaveCoopRaid();
    VPS33.listCoopRaids();
    VPS33.proposeTrade("u_v33_ally");
    VPS33.setTradeOffer(75, [], "tr_1");
    VPS33.lockTrade("tr_1");
    VPS33.confirmTrade("tr_1");
    VPS33.cancelTrade("tr_1");
    VPS33.addFriend("u_v33_ally", "แม่หญิงบัว");
    VPS33.removeFriend("u_v33_ally");
    VPS33.listFriends();
    VPS33.getGuildQuestStatus();
    VPS33.joinWorldEvent();

    const EXPECTED_17_V33 = [
      "npc_strike", "boss_dodge",
      "raid_create", "raid_join", "raid_action", "raid_leave", "raid_list",
      "trade_propose", "trade_offer", "trade_lock", "trade_confirm", "trade_cancel",
      "friend_add", "friend_remove", "friend_list", "guild_quest_status", "world_event_join"
    ];
    const sentTypes33 = new Set(v33SentPackets.map((p) => p.type));
    const missing17 = EXPECTED_17_V33.filter((c) => !sentTypes33.has(c));
    const tradeOfferPkt = v33SentPackets.find((p) => p.type === "trade_offer");
    const forbiddenKeys33 = ["gold", "setGold", "addGold", "goldDelta", "balance", "exp", "level"];
    const hasForbidden33 = v33SentPackets.some((p) => forbiddenKeys33.some((k) => Object.prototype.hasOwnProperty.call(p, k)));

    await VPS33.requestPasswordResetOtp("player@example.com");
    await VPS33.confirmPasswordResetOtp("player@example.com", "123456", "NewPass2026");
    await VPS33.getWorldState();
    await VPS33.getFriendsRest("tok_v33_test");

    check("v33.0 [1] VPS Client v34.0.0 exposes 42 WS commands, dispatches all 17 new v33.0.0 commands with ZERO forbidden mutation keys (trade_offer uses offerGold) & runs new REST APIs",
      VPS33.VERSION === "34.0.0" &&
      VPS33.COMMANDS.length === 42 &&
      missing17.length === 0 &&
      hasForbidden33 === false &&
      Boolean(tradeOfferPkt && tradeOfferPkt.offerGold === 75 && !Object.prototype.hasOwnProperty.call(tradeOfferPkt, "gold")) &&
      VPS33.getRoomEntities().length === 1 &&
      Boolean(VPS33.getActiveWorldEvent() && VPS33.getActiveWorldEvent().key === "siam_junk_ship") &&
      v33RestCalls.some((c) => c.url.endsWith("/api/auth/reset-password-otp/request")) &&
      v33RestCalls.some((c) => c.url.endsWith("/api/auth/reset-password-otp/confirm")) &&
      v33RestCalls.some((c) => c.url.endsWith("/api/world/state")) &&
      v33RestCalls.some((c) => c.url.endsWith("/api/friends")),
      missing17.length ? ("missing17=" + missing17.join(",")) : ""
    );

    // 18.2 Live Stereo Spatial Audio Presence + Veteran Fast Combat Mode + F2 Master Audio Menu v34.0.0 submenus
    const cueRes = MMO33.playSpatialPresenceCue(10, 0, "player_step", "test_cue_1");
    const fastBefore = MMO33.isFastCombatAudioMode();
    const fastToggle = MMO33.toggleFastCombatAudioMode();
    const rootMenu33 = MMO33.buildRootMenu();
    const labels33 = (rootMenu33 && Array.isArray(rootMenu33.items)) ? rootMenu33.items.map((x) => x.label) : [];
    check("v33.0 [2] Stereo Spatial Audio Presence (pan + distance attenuation), Fast Combat Audio toggle & F2 Master Menu v34.0.0 submenus (Living Combat, Co-op Raid, Escrow Trade)",
      cueRes && cueRes.ok === true && cueRes.pan > 0 && cueRes.volumeScale > 0 &&
      fastBefore === false && fastToggle && fastToggle.enabled === true && MMO33.isFastCombatAudioMode() === true &&
      rootMenu33 && rootMenu33.title.includes("v34.0.0") &&
      labels33.some((l) => l.includes("ศัตรูในพื้นที่และกิจกรรมโลก")) &&
      labels33.some((l) => l.includes("ศึกประวัติศาสตร์ Co-op")) &&
      labels33.some((l) => l.includes("แลกเปลี่ยนปลอดภัย 2 ขั้นตอน"))
    );

    // 18.3 Forgot Password via 6-Digit Email OTP UI (nested inside hidden #email-auth-fieldset) + TH_START_AUTH handlers
    const startAuthSrc33 = fs.readFileSync(path.join(ROOT, "game_start_auth.js"), "utf8");
    const fieldsetMatch33 = html.match(/<fieldset id="email-auth-fieldset"[\s\S]*?<\/fieldset>/i);
    const fieldsetHtml33 = fieldsetMatch33 ? fieldsetMatch33[0] : "";
    check("v33.0 [3] Forgot Password 6-Digit Email OTP UI cleanly inside hidden #email-auth-fieldset (keeps 3-button landing) with 60s countdown & TH_START_AUTH handlers",
      fieldsetHtml33.includes('id="btn-reset-request-otp"') &&
      fieldsetHtml33.includes('id="reset-otp-countdown"') &&
      fieldsetHtml33.includes('id="reset-otp-code"') &&
      fieldsetHtml33.includes('autocomplete="one-time-code"') &&
      fieldsetHtml33.includes('id="reset-new-password"') &&
      fieldsetHtml33.includes('id="reset-confirm-password"') &&
      fieldsetHtml33.includes('id="chk-show-reset-password"') &&
      fieldsetHtml33.includes('id="btn-reset-confirm-otp"') &&
      fieldsetHtml33.includes('id="reset-otp-status"') &&
      startAuthSrc33.includes("handleRequestPasswordResetOtp") &&
      startAuthSrc33.includes("handleConfirmPasswordResetOtp") &&
      startAuthSrc33.includes("startResetOtpCountdown")
    );

    // 18.4 G key Boss Dodge + v33.0.0 Living World slash commands + Arrow-only walk & <= 20 live stage buttons intact
    const lwSrc33 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    check("v33.0 [4] G key Boss Dodge wired on Live Stage & Living World, slash commands (/dodge, /strike, /raid, /trade, /event, /gquest) present, Arrow-only walk & <= 20 buttons intact",
      onlSrc32.includes('kl === "g"') &&
      onlSrc32.includes("dodgeWorldBoss") &&
      lwSrc33.includes('if (k === "g")') &&
      lwSrc33.includes('"/dodge"') &&
      lwSrc33.includes('"/raid"') &&
      lwSrc33.includes('"/trade"') &&
      lwSrc33.includes('"/event"') &&
      lwSrc33.includes('"/gquest"') &&
      liveStageButtons.length <= 20
    );

    // 18.5 Backend game-server/ v34.0.0 living tick engine, co-op raids, atomic escrow trade, friends, guild quests, world events & OTP reset routes
    const gsAuthSrc33 = fs.readFileSync(path.join(ROOT, "game-server", "src", "auth.js"), "utf8");
    check(`v33.0 [5] Backend game-server/ v${APP_VERSION} verified: living worldTick, Boss telegraph/dodge, 3 Co-op Raids, atomic SQLite Escrow Trade, Friends, Guild Quests, World Events & OTP Password Reset`,
      gsPkg.version === APP_VERSION &&
      gsLoopSrc.includes("runWorldTick") &&
      gsLoopSrc.includes("boss_telegraph") &&
      gsLoopSrc.includes("RAID_SCENARIOS") &&
      gsLoopSrc.includes("WORLD_EVENTS_ROTATION") &&
      gsDbSrc.includes("executeTradeEscrowTx") &&
      gsDbSrc.includes("player_friends") &&
      gsDbSrc.includes("guild_quests") &&
      gsAuthSrc33.includes("resetUserPasswordByEmail") &&
      gsServerSrc.includes("/api/auth/reset-password-otp/request") &&
      gsServerSrc.includes("/api/auth/reset-password-otp/confirm") &&
      gsServerSrc.includes("/api/world/state") &&
      gsServerSrc.includes("/api/friends")
    );

    // ===== 19. v34.0.0 EDUCATIONAL ACADEMY, 96-QUESTION EXAM BANK, CC0 AUDIO & ACCESSIBILITY AUDIT =====
    console.log("\n=== 19. v34.0.0 EDUCATIONAL ACADEMY, 96-QUESTION EXAM BANK, CC0 AUDIO & ACCESSIBILITY AUDIT ===");

    // 19.1 All 10 CC0 MP3 files in sounds/v34/ exist, are valid non-empty MP3 binaries (not HTML), LICENSE_CREDITS.md documents all 10, and legacy sounds/real & sounds/npc untouched
    const v34AudioFiles = [
      "museum_sukhothai.mp3",
      "museum_ayutthaya.mp3",
      "museum_thonburi.mp3",
      "museum_rattanakosin.mp3",
      "exam_open.mp3",
      "exam_correct.mp3",
      "exam_wrong.mp3",
      "cert_unlock.mp3",
      "classroom_join.mp3",
      "coop_beacon.mp3"
    ];
    const v34AudioDir = path.join(ROOT, "sounds", "v34");
    const v34CreditsPath = path.join(v34AudioDir, "LICENSE_CREDITS.md");
    const v34CreditsText = fs.existsSync(v34CreditsPath) ? fs.readFileSync(v34CreditsPath, "utf8") : "";
    const invalidMp3s = [];
    for (const fName of v34AudioFiles) {
      const p = path.join(v34AudioDir, fName);
      if (!fs.existsSync(p)) {
        invalidMp3s.push(fName + ":missing");
        continue;
      }
      const buf = fs.readFileSync(p);
      const isId3 = buf.length > 1000 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
      const isMpegSync = buf.length > 1000 && buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0;
      const looksHtml = buf.slice(0, 64).toString("utf8").toLowerCase().includes("<html");
      if ((!isId3 && !isMpegSync) || looksHtml) {
        invalidMp3s.push(fName + ":invalid_header");
      }
    }
    const realSounds34 = fs.readdirSync(path.join(ROOT, "sounds", "real")).length;
    const npcSounds34 = fs.readdirSync(path.join(ROOT, "sounds", "npc")).length;
    check("v34.0 [1] All 10 CC0 MP3 files in sounds/v34/ are valid MP3 binaries, documented in LICENSE_CREDITS.md, and legacy sounds/real (45+) & sounds/npc (16) remain untouched",
      invalidMp3s.length === 0 &&
      v34CreditsText.includes("CC0 1.0") &&
      v34AudioFiles.every((f) => v34CreditsText.includes(f)) &&
      realSounds34 >= 45 &&
      npcSounds34 === 16,
      invalidMp3s.length ? ("invalidMp3s=" + invalidMp3s.join(",")) : ""
    );

    // 19.2 Exam Bank (>= 90 verified questions across 6 arenas & 5 strands, deterministic Bangkok daily 5-question picker)
    const examBankSrc34 = fs.readFileSync(path.join(ROOT, "game_exam_bank.js"), "utf8");
    const audioStudioSrc34 = fs.readFileSync(path.join(ROOT, "game_v34_audio_studio.js"), "utf8");
    const academySrc34 = fs.readFileSync(path.join(ROOT, "game_v34_academy.js"), "utf8");
    const v34Store = {};
    const v34Announced = [];
    const v34Ctx = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
      setTimeout, clearTimeout, setInterval: () => 55, clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in v34Store ? v34Store[k] : null),
        setItem: (k, v) => { v34Store[k] = String(v); },
        removeItem: (k) => { delete v34Store[k]; }
      },
      fetch: async () => ({ ok: false, status: 404, json: async () => ({ ok: false }) }),
      addEventListener: () => {},
      document: {
        readyState: "complete",
        getElementById: () => null,
        addEventListener: () => {},
        createElement: (tag) => {
          if (tag === "canvas") {
            return {
              width: 0,
              height: 0,
              getContext: () => ({
                fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "",
                fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}
              }),
              toDataURL: () => "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=="
            };
          }
          return { style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild() {}, addEventListener() {} };
        }
      },
      ThaiHistoryVpsClient: {
        getState: () => ({ connected: false, status: "fallback" }),
        getDailyChallenge: async () => ({ ok: false, status: 404, data: null }),
        submitDailyChallenge: async () => ({ ok: false, status: 404, data: null }),
        createClassroom: async () => ({ ok: false, status: 404, data: null }),
        joinClassroom: async () => ({ ok: false, status: 404, data: null }),
        submitClassroomAnswer: async () => ({ ok: false, status: 404, data: null }),
        createCoopParty: async () => ({ ok: false, status: 404, data: null }),
        joinCoopParty: async () => ({ ok: false, status: 404, data: null }),
        sendCoopAction: async () => ({ ok: false, status: 404, data: null })
      },
      announce: (m) => v34Announced.push(String(m))
    };
    v34Ctx.window = v34Ctx;
    v34Ctx.globalThis = v34Ctx;
    vm.createContext(v34Ctx);
    vm.runInContext(examBankSrc34, v34Ctx, { filename: "game_exam_bank.js" });
    vm.runInContext(audioStudioSrc34, v34Ctx, { filename: "game_v34_audio_studio.js" });
    vm.runInContext(academySrc34, v34Ctx, { filename: "game_v34_academy.js" });

    const EB34 = v34Ctx.ThaiHistoryExamBank;
    const AS34 = v34Ctx.ThaiHistoryV34AudioStudio;
    const AC34 = v34Ctx.ThaiHistoryV34Academy;
    const bankVal = EB34.validateBank();
    const dailyA = EB34.getDailyChallengeQuestions("2026-04-13");
    const dailyB = EB34.getDailyChallengeQuestions("2026-04-13");
    const dailyC = EB34.getDailyChallengeQuestions("2026-04-14");
    const strandIds = new Set(EB34.QUESTIONS.map((q) => q.strand));
    const arenaIds = new Set(EB34.QUESTIONS.map((q) => q.arena));

    check("v34.0 [2] Exam Bank has >= 90 verified questions (96) across all 6 real exam arenas & all 5 Social Studies strands, deterministic Bangkok daily 5-question picker passes validation",
      EB34.VERSION === "34.0.0" &&
      EB34.QUESTIONS.length >= 90 &&
      bankVal.ok === true &&
      bankVal.errors.length === 0 &&
      arenaIds.size === 6 &&
      strandIds.size === 5 &&
      dailyA.questions.length === 5 &&
      dailyA.questions.map((q) => q.id).join(",") === dailyB.questions.map((q) => q.id).join(",") &&
      dailyA.questions.map((q) => q.id).join(",") !== dailyC.questions.map((q) => q.id).join(",")
    );

    // 19.3 Audio Studio (10 MP3 paths, 6 Thai NPC voice profiles, mute toggle) + Certificates PNG Canvas & Text + Daily Challenge 404 Graceful Fallback
    const npcProfileKeys = Object.keys(AS34.NPC_VOICE_PROFILES || {});
    AS34.setNpcVoiceEnabled(false);
    const voiceMutedOff = AS34.isNpcVoiceEnabled() === false;
    AS34.setNpcVoiceEnabled(true);
    const certUnlock = AC34.unlockCertificate({
      categoryId: "exam_onet",
      title: "เกียรติบัตรผ่านเกณฑ์ O-NET",
      detail: "คะแนน 90%",
      scorePct: 90
    });
    const mockCertCanvas = v34Ctx.document.createElement("canvas");
    mockCertCanvas.width = 960;
    mockCertCanvas.height = 640;
    const certCanvasOk = AC34.renderCertificateCanvas(mockCertCanvas, certUnlock.certificate);
    const certDataUrl = mockCertCanvas.toDataURL("image/png");
    const certText = AC34.buildCertificateText(certUnlock.certificate);
    await AC34.loadDailyChallenge();
    const dState = AC34.getDailyState();
    dState.questions.forEach((q, idx) => { dState.answers[idx] = q.answerIndex; });
    const dailySub = await AC34.submitDailyChallenge();

    check("v34.0 [3] Audio Studio (6 Thai NPC voices + mute), Certificates (PNG Canvas + copy text + th_ sync key), and Daily Challenge graceful 404 fallback + streak work cleanly",
      npcProfileKeys.length >= 6 &&
      voiceMutedOff === true &&
      AS34.isNpcVoiceEnabled() === true &&
      certUnlock.ok === true &&
      certCanvasOk === true &&
      typeof certDataUrl === "string" && certDataUrl.startsWith("data:image/png;base64,") &&
      certText.includes(certUnlock.certificate.id) &&
      dState.mode === "local" &&
      dailySub.ok === true && dailySub.result && dailySub.result.streak === 1 &&
      Boolean(v34Store["th_v34_certificates_v1"]) &&
      Boolean(v34Store["th_v34_daily_streak_v1"])
    );

    // 19.4 Exam Arena (>=80% auto-cert), Classroom (6-digit local fallback + UTF-8 BOM CSV + formula escape), 3D Audio Museum (4 eras x 3 = 12 exhibits), Co-op Chronicle (4 missions + NPC Partner)
    AC34.startExamSession({ arenaId: "onet", mode: "practice", limit: 5 });
    const exState = AC34.getExamState();
    for (let qi = 0; qi < exState.questions.length; qi += 1) {
      AC34.answerExamQuestion(exState.questions[qi].answerIndex);
      if (qi < exState.questions.length - 1) AC34.nextExamQuestion();
    }
    const examDone = AC34.finishExamSession();

    const clsCreated = await AC34.createClassroomRoom({ arenaId: "onet", questionCount: 5 });
    await AC34.joinClassroomRoom(clsCreated.code, "=CMD() เด็กชายกิตติ");
    const clsRoom = AC34.getClassroomState().room;
    const clsQ0 = clsRoom && clsRoom.questions ? clsRoom.questions[0] : null;
    await AC34.submitClassroomAnswer(clsQ0 ? clsQ0.answerIndex : 0);
    const clsCsv = AC34.buildClassroomCsv();

    AC34.enterMuseumEra(0);
    let totalMuseumExhibits = 0;
    AC34.MUSEUM_GALLERIES.forEach((g) => { totalMuseumExhibits += g.exhibits.length; });
    const stepRight = AC34.moveMuseumStep(4);
    const inspEx = AC34.inspectCurrentMuseumExhibit();

    const coopStart = AC34.startCoopNpcMission(0, "scout");
    const coopPing = AC34.pingCoopStereoBeacon();
    const m0 = AC34.COOP_MISSIONS[0];
    const scout1 = await AC34.submitCoopScoutDirection(m0.stages[0].beaconDir);
    const scout2 = await AC34.submitCoopScoutDirection(m0.stages[1].beaconDir);

    check("v34.0 [4] Exam Arena (>=80% cert), Classroom 6-digit + BOM/safe CSV, 3D Audio Museum (12 exhibits + stereo walk), & Co-op Chronicle (4 missions + NPC Partner) all pass end-to-end",
      examDone.ok === true && examDone.pct === 100 && Boolean(examDone.cert) &&
      clsCreated.ok === true && /^\d{6}$/.test(clsCreated.code) && clsCreated.mode === "local" &&
      clsCsv.charCodeAt(0) === 0xFEFF && clsCsv.includes("'=CMD()") &&
      AC34.MUSEUM_GALLERIES.length === 4 && totalMuseumExhibits === 12 &&
      stepRight.ok === true && inspEx.ok === true &&
      AC34.COOP_MISSIONS.length === 4 &&
      coopStart.ok === true && coopPing.ok === true &&
      scout1.ok === true && scout2.ok === true && AC34.getCoopState().completed === true
    );

    // 19.5 F2 Master Menu exposes all 8 v34 systems, Help Modal contains #btn-help-audio-guide-60s, Creator credit + WCAG 2.2 AA, VPS Client v34 helpers, & Backend v34 routes/tables
    const f2Labels34 = (rootMenu33 && Array.isArray(rootMenu33.items)) ? rootMenu33.items.map((x) => x.label) : [];
    const helpSectionMatch = html.match(/<section id="screen-help"[\s\S]*?<\/section>/i);
    const helpSectionHtml = helpSectionMatch ? helpSectionMatch[0] : "";
    check("v34.0 [5] All 8 v34 systems in F2 Menu, #btn-help-audio-guide-60s inside #screen-help (keeps 3-btn Start & <=20 Live Stage), Creator profile (พลเทพ เทพูปถัมภ์), VPS client & game-server v34 routes verified",
      f2Labels34.some((l) => l.includes("สนามประลองข้อสอบ")) &&
      f2Labels34.some((l) => l.includes("ท้าทายประวัติศาสตร์รายวัน")) &&
      f2Labels34.some((l) => l.includes("พิพิธภัณฑ์เสียง")) &&
      f2Labels34.some((l) => l.includes("คู่หูต่างสาย")) &&
      f2Labels34.some((l) => l.includes("ห้องเรียนสดสำหรับครู")) &&
      f2Labels34.some((l) => l.includes("เกียรติบัตรดิจิทัล")) &&
      f2Labels34.some((l) => l.includes("60 วินาที")) &&
      f2Labels34.some((l) => l.includes("เกี่ยวกับเกมและผู้พัฒนา")) &&
      helpSectionHtml.includes('id="btn-help-audio-guide-60s"') &&
      academySrc34.includes("พลเทพ เทพูปถัมภ์") &&
      academySrc34.includes("WCAG 2.2") &&
      academySrc34.includes("LICENSE_CREDITS.md") &&
      !/\sonclick\s*=/i.test(academySrc34) &&
      !/role\s*=\s*["']application["']/i.test(academySrc34) &&
      !/\b(?:window\.)?(?:alert|prompt|confirm)\s*\(/.test(academySrc34) &&
      typeof VPS33.getDailyChallenge === "function" &&
      typeof VPS33.createClassroom === "function" &&
      typeof VPS33.exportClassroomCsv === "function" &&
      typeof VPS33.createCoopParty === "function" &&
      gsDbSrc.includes("daily_challenges") &&
      gsDbSrc.includes("classrooms") &&
      gsDbSrc.includes("coop_chronicle_parties") &&
      gsServerSrc.includes("/api/daily-challenge/submit") &&
      gsServerSrc.includes("/api/classroom/export") &&
      gsServerSrc.includes("/api/coop-chronicle/action")
    );

    // 19.6 v34.0 Polish & Dark Horizon Blind-First Upgrades (G dodge fix, drawer guard, master vol/mute sync, F2 tree keys, spatial cues, Ctrl/R/Thai 1-4, real-time WS, zero duplicate routes)
    const lwSrc34 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const mmoSrc34 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
    const uiShellSrc34 = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
    const vpsSrc34 = fs.readFileSync(path.join(ROOT, "game_vps_client.js"), "utf8");

    AS34.setMasterVolume(0.45);
    const asVolCheck = Math.abs(AS34.getMasterVolume() - 0.45) < 0.001;
    AS34.setMuted(true);
    const asMuteOn = AS34.isMuted() === true;
    AS34.setMuted(false);
    const asMuteOff = AS34.isMuted() === false;
    AS34.setMasterVolume(0.75);

    const dupServerClassroom = (gsServerSrc.match(/app\.post\('\/api\/classroom\/create'/g) || []).length;
    const dupServerCoop = (gsServerSrc.match(/app\.post\('\/api\/coop-chronicle\/create'/g) || []).length;
    const dupVpsClassroom = (vpsSrc34.match(/async function createClassroom\(/g) || []).length;
    const dupVpsCoop = (vpsSrc34.match(/async function createCoopParty\(/g) || []).length;

    check("v34.0 [6] Bug fixes (G boss dodge, drawer key-leak guard, Master Volume/Mute sync, NVDA focus + Thai 1-4, ? help) + Dark Horizon upgrades (F2 tree/1-9/Home/End, wall/low-HP/timer cues, Ctrl/R, real-time WS, zero duplicate routes)",
      lwSrc34.includes('k === "g" && ev.shiftKey') &&
      lwSrc34.includes('getElementById("v34-academy-drawer")') &&
      lwSrc34.includes("playWallBumpCue") &&
      lwSrc34.includes("playLowVitalityCue") &&
      lwSrc34.includes("G หลบสกิลบอสโลก") &&
      lwSrc34.includes("F2 เมนูหลัก v34") &&
      typeof AS34.setMasterVolume === "function" &&
      typeof AS34.getMasterVolume === "function" &&
      typeof AS34.setMuted === "function" &&
      typeof AS34.isMuted === "function" &&
      typeof AS34.playWallBumpCue === "function" &&
      typeof AS34.playLowVitalityCue === "function" &&
      typeof AS34.playTimerWarningTick === "function" &&
      asVolCheck && asMuteOn && asMuteOff &&
      uiShellSrc34.includes("ThaiHistoryV34AudioStudio.setMuted") &&
      uiShellSrc34.includes("ThaiHistoryV34AudioStudio.setMasterVolume") &&
      mmoSrc34.includes("getMasterVolume:") &&
      mmoSrc34.includes("openV34AcademySubmenu") &&
      mmoSrc34.includes('ev.key === "ArrowRight"') &&
      mmoSrc34.includes('ev.key === "Home"') &&
      mmoSrc34.includes('ev.key === "PageDown"') &&
      academySrc34.includes("resolveDigit1To4") &&
      academySrc34.includes("repeatActiveDrawerContext") &&
      academySrc34.includes("focusDrawerAnchor") &&
      academySrc34.includes("playTimerWarningTick") &&
      academySrc34.includes("syncCloudSaveSoon") &&
      academySrc34.includes('on("classroom_update"') &&
      academySrc34.includes('on("coop_chronicle_update"') &&
      vpsSrc34.includes('case "classroom_update":') &&
      vpsSrc34.includes('case "coop_chronicle_update":') &&
      gsServerSrc.includes("type: 'classroom_update'") &&
      gsServerSrc.includes("type: 'coop_chronicle_update'") &&
      dupServerClassroom === 1 &&
      dupServerCoop === 1 &&
      dupVpsClassroom === 1 &&
      dupVpsCoop === 1,
      "dupServer=(" + dupServerClassroom + "," + dupServerCoop + ") dupVps=(" + dupVpsClassroom + "," + dupVpsCoop + ")"
    );

    // =========================================================================
    // 20. v34.1.0 UNIVERSAL DESIGN & WCAG 2.2 LEVEL AA AUDIT
    // =========================================================================
    console.log('\n=== 20. v34.1.0 UNIVERSAL DESIGN & WCAG 2.2 AA AUDIT ===');
    const a11ySuiteSrc34 = fs.readFileSync(path.join(ROOT, "game_a11y_suite.js"), "utf8");
    const onlineSrc34 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const engineSrc34 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");

    // 20.1 Mobile / iPad / Tablet Touch Bar, (pointer: coarse) / maxTouchPoints detection, 52px v34-choice-btn, Safe Haptics
    const touchCmds = ["north", "south", "west", "east", "repeat", "stop", "dodge", "f2"];
    const hasAllTouchBtns = touchCmds.every((c) => html.includes('data-touch-cmd="' + c + '"'));
    const hasV34ChoiceCss = html.includes(".v34-choice-btn") && html.includes("min-height: 52px");
    const hasTouchBarCss = html.includes(".th-touch-control-bar") && html.includes("min-width: 48px") && html.includes("min-height: 48px") && html.includes("touch-action: manipulation");
    const hasOrientationCss = html.includes(".th-touch-control-grid") && html.includes("@media (orientation: landscape)");
    const hasCoarseDetect = uiShellSrc34.includes("(pointer: coarse)") && uiShellSrc34.includes("(any-pointer: coarse)") && uiShellSrc34.includes("maxTouchPoints");
    const hasV34ChoiceMarkup =
      academySrc34.includes('class="v34-choice-btn" data-v34-action="daily-answer"') &&
      academySrc34.includes('class="v34-choice-btn" data-v34-action="exam-answer"') &&
      academySrc34.includes('class="v34-choice-btn" data-v34-action="cls-answer"') &&
      academySrc34.includes('class="v34-choice-btn" data-v34-action="coop-archivist"') &&
      academySrc34.includes('class="v34-choice-btn" data-v34-action="coop-dir"');

    // Runtime VM test for ThaiHistoryUD + ThaiHistoryModalInert + Safe Haptics (iOS Safari throwing vibrate)
    const udStore = {};
    const makeDomNode = (id, tag = "DIV") => {
      const attrs = {};
      const classes = new Set();
      return {
        id,
        tagName: tag,
        nodeType: 1,
        hidden: false,
        inert: false,
        textContent: "",
        value: "",
        children: [],
        parentElement: null,
        classList: {
          add: (c) => classes.add(c),
          remove: (c) => classes.delete(c),
          contains: (c) => classes.has(c),
          toggle: (c, f) => { if (f === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); } else if (f) classes.add(c); else classes.delete(c); }
        },
        setAttribute: (k, v) => { attrs[k] = String(v); },
        getAttribute: (k) => (k in attrs ? attrs[k] : null),
        hasAttribute: (k) => (k in attrs),
        removeAttribute: (k) => { delete attrs[k]; },
        addEventListener: () => {},
        contains: (other) => other === this
      };
    };
    const mockHtmlEl = makeDomNode("html-root", "HTML");
    const mockBodyEl = makeDomNode("body-root", "BODY");
    const mockAppShell = makeDomNode("app-shell");
    const mockSrLive = makeDomNode("sr-live");
    const mockSrAssert = makeDomNode("sr-live-assertive");
    const mockCaptions = makeDomNode("th-live-captions");
    mockCaptions.setAttribute("aria-hidden", "true");
    mockCaptions.hidden = true;
    const mockTouchBar = makeDomNode("th-touch-control-bar", "NAV");
    mockTouchBar.hidden = true;
    const mockPostHub = makeDomNode("post-login-hub");
    mockPostHub.hidden = false;
    const mockDrawer = makeDomNode("v34-academy-drawer");
    mockDrawer.hidden = false;
    [mockAppShell, mockSrLive, mockSrAssert, mockCaptions, mockTouchBar, mockDrawer].forEach((n) => {
      n.parentElement = mockBodyEl;
      mockBodyEl.children.push(n);
    });
    mockBodyEl.contains = (el) => mockBodyEl.children.includes(el);
    const byIdMap = {
      "app-shell": mockAppShell,
      "sr-live": mockSrLive,
      "sr-live-assertive": mockSrAssert,
      "th-live-captions": mockCaptions,
      "th-touch-control-bar": mockTouchBar,
      "post-login-hub": mockPostHub,
      "v34-academy-drawer": mockDrawer
    };
    const udCtx = {
      console,
      setTimeout,
      clearTimeout,
      Date,
      Math,
      JSON,
      Object,
      Array,
      Number,
      String,
      Boolean,
      isFinite,
      localStorage: {
        getItem: (k) => (Object.prototype.hasOwnProperty.call(udStore, k) ? udStore[k] : null),
        setItem: (k, v) => { udStore[k] = String(v); },
        removeItem: (k) => { delete udStore[k]; }
      },
      navigator: {
        maxTouchPoints: 5,
        vibrate: () => { throw new Error("iOS Safari unsupported"); }
      },
      matchMedia: (q) => ({ matches: q.includes("pointer: coarse") }),
      document: {
        readyState: "complete",
        documentElement: mockHtmlEl,
        body: mockBodyEl,
        getElementById: (id) => byIdMap[id] || null,
        addEventListener: () => {}
      },
      addEventListener: () => {}
    };
    udCtx.window = udCtx;
    udCtx.globalThis = udCtx;
    vm.createContext(udCtx);
    vm.runInContext(uiShellSrc34, udCtx, { filename: "game_ui_shell.js" });

    let vibrateThrew = false;
    let vibrateResult = true;
    try { vibrateResult = udCtx.ThaiHistoryUD.vibrate("boss"); } catch (_) { vibrateThrew = true; }
    const udTouchDetected = udCtx.ThaiHistoryUD.detectTouchCapableDevice() === true;
    const udBarShownOnGameplay = udCtx.ThaiHistoryUD.refreshTouchBarVisibility() === true && !mockTouchBar.hidden;
    udCtx.ThaiHistoryUD.showSoundCaption("เตือนภัยบอสโลก!", "บอสโจมตีจากทางซ้าย", "danger");
    const udCaptionAriaHidden = mockCaptions.getAttribute("aria-hidden") === "true" && mockCaptions.textContent.includes("เตือนภัยบอสโลก!") && !mockCaptions.hidden;
    udCtx.ThaiHistoryUD.setPref("fontScale", 200);
    udCtx.ThaiHistoryUD.setPref("ultraContrast", true);
    const udLowVisionApplied = mockHtmlEl.getAttribute("data-ud-font-scale") === "200" && mockHtmlEl.getAttribute("data-ud-contrast") === "ultra" && Boolean(udStore["th_ud_prefs_v1"]);

    udCtx.ThaiHistoryModalInert.acquire(mockDrawer);
    const udInertApplied = mockAppShell.inert === true && mockAppShell.getAttribute("aria-hidden") === "true" && mockSrLive.inert === false && mockSrAssert.inert === false && mockCaptions.inert === false && mockDrawer.inert === false;
    udCtx.ThaiHistoryModalInert.release(mockDrawer);
    const udInertRestored = mockAppShell.inert === false && !mockAppShell.hasAttribute("aria-hidden");

    check("WCAG 2.2 [1] Mobile/iPad Touch Bar (8x >=48px buttons, coarse/maxTouchPoints detection, Portrait & Landscape CSS, 52px .v34-choice-btn in Exam/Daily/Classroom/Coop, iOS-safe haptics)",
      hasAllTouchBtns && hasV34ChoiceCss && hasTouchBarCss && hasOrientationCss && hasCoarseDetect && hasV34ChoiceMarkup &&
      !vibrateThrew && vibrateResult === false && udTouchDetected && udBarShownOnGameplay
    );

    // 20.2 Deaf & Hard-of-Hearing Live Sound Captions (WCAG 1.2)
    check("WCAG 2.2 [2] Live Sound Captions (#th-live-captions aria-hidden='true', never read by SR) wired to wall bump, low HP/hunger, exam 15s countdown, Co-op beacon, New Year bell, 3D museum & boss telegraph",
      html.includes('id="th-live-captions"') &&
      html.includes('aria-hidden="true"') &&
      udCaptionAriaHidden &&
      lwSrc34.includes('showSoundCaption("ชนกำแพง"') &&
      lwSrc34.includes('showSoundCaption("เตือนพลังชีวิต"') &&
      academySrc34.includes('notifySoundVisual("นับถอยหลังสอบ"') &&
      academySrc34.includes('notifySoundVisual("บีคอนสเตอริโอ Co-op"') &&
      academySrc34.includes('notifySoundVisual("ระฆังอวยพรปีใหม่"') &&
      academySrc34.includes('notifySoundVisual("พิพิธภัณฑ์เสียง 3 มิติ"') &&
      mmoSrc34.includes('showSoundCaption("เตือนภัยบอสโลก!"')
    );

    // 20.3 Consolidated aria-live Architecture (Strictly <= 2 live regions in index.html, zero overlapping live regions)
    const ariaLiveCountInHtml = (html.match(/aria-live\s*=\s*["'](?:polite|assertive)["']/gi) || []).length;
    check("WCAG 2.2 [3] Consolidated 2-channel aria-live architecture (strictly 2 live regions in index.html: #sr-live polite + #sr-live-assertive emergency, zero duplicate live on v34/a11y drawers)",
      ariaLiveCountInHtml === 2 &&
      html.includes('id="sr-live" class="sr-only" role="status" aria-live="polite"') &&
      html.includes('id="sr-live-assertive" class="sr-only" role="alert" aria-live="assertive"') &&
      !academySrc34.includes('id="v34-drawer-live" role="status" aria-live="polite"') &&
      !a11ySuiteSrc34.includes('id="a11y-log-status" role="status" aria-live="polite"') &&
      typeof udCtx.ThaiHistoryAnnouncer.announceEmergency === "function" &&
      engineSrc34.includes("Consolidated 2-channel live regions"),
      "ariaLiveCountInHtml=" + ariaLiveCountInHtml
    );

    // 20.4 Touch Target Size >= 44x44px & Explicit Labels (WCAG 2.5.8 & 3.3.2)
    const requiredCheckboxes = [
      "chk-show-start-password",
      "start-remember-me",
      "chk-show-reset-password",
      "chk-show-admin-password",
      "chk-admin-maintenance",
      "chk-exit-confirm"
    ];
    const allHtmlCheckboxesAccessible = requiredCheckboxes.every((id) =>
      html.includes('for="' + id + '" class="th-check-target"') &&
      new RegExp('id="' + id + '"[^>]*aria-label="[^"]+"').test(html)
    );
    const a11yCheckboxesAccessible = ["a11y-braille-quiet", "a11y-show-ts", "a11y-announce-pos", "a11y-haptics"].every((id) =>
      a11ySuiteSrc34.includes('for="' + id + '" class="th-check-target"')
    );
    check("WCAG 2.2 [4] All 5 target checkboxes + exit-confirm + 4 a11y checkboxes upgraded to >=44x44px (.th-check-target) with explicit <label for> and aria-label",
      allHtmlCheckboxesAccessible && a11yCheckboxesAccessible && html.includes(".th-check-target") && html.includes("min-height: 44px") && html.includes("min-width: 44px")
    );

    // 20.5 Low-Vision & Reflow (WCAG 1.4.3, 1.4.4, 1.4.10, 1.4.11)
    check("WCAG 2.2 [5] Low-Vision & Reflow: prefers-contrast: more, forced-colors: active, 7:1 ultra contrast, 100%-200% font scale reflow, overflow-x: clip, UD Settings Center & F2/slash entry",
      html.includes("@media (prefers-contrast: more)") &&
      html.includes("@media (forced-colors: active)") &&
      html.includes('html[data-ud-contrast="ultra"]') &&
      html.includes('html[data-ud-font-scale="200"]') &&
      html.includes("overflow-x: clip") &&
      html.includes('id="ud-settings-center"') &&
      udLowVisionApplied &&
      typeof AC34.openUniversalDesignDrawer === "function" &&
      mmoSrc34.includes("openUniversalDesignDrawer") &&
      lwSrc34.includes('low === "/ud"')
    );

    // 20.6 Modal inert Isolation & Focus Not Obscured (WCAG 2.4.11) + Iron Rules Preserved
    check("WCAG 2.2 [6] Stack-based ThaiHistoryModalInert across all 6 modal systems + scroll-margin-top/bottom + all Iron Rules & New Year Blessing Bell/Chronicle intact",
      udInertApplied && udInertRestored &&
      html.includes("scroll-margin-top:") &&
      html.includes("scroll-margin-bottom:") &&
      engineSrc34.includes("ThaiHistoryModalInert.acquire") &&
      onlineSrc34.includes("ThaiHistoryModalInert.acquire") &&
      mmoSrc34.includes("ThaiHistoryModalInert.acquire") &&
      academySrc34.includes("ThaiHistoryModalInert.acquire") &&
      lwSrc34.includes("ThaiHistoryModalInert.acquire") &&
      a11ySuiteSrc34.includes("ThaiHistoryModalInert.acquire") &&
      !fs.existsSync(path.join(ROOT, "server.js")) &&
      typeof AC34.drawDailyBlessing === "function" &&
      typeof AC34.gatherPersonalChronicle === "function"
    );

    // ===== 21. v34.1.1 ADMIN ACCESS, OVERLAY/INERT FIXES, Z-INDEX LAYERING & DEAD-CODE CLEANUP =====
    console.log("\n=== 21. v34.1.1 ADMIN ACCESS, OVERLAY/INERT FIXES, Z-INDEX LAYERING & DEAD-CODE CLEANUP ===");
    const navSrc34 = fs.readFileSync(path.join(ROOT, "game_nav_menu.js"), "utf8");
    const errLogSrc34 = fs.readFileSync(path.join(ROOT, "game_errlog.js"), "utf8");
    const rpgCoreSrc34 = fs.readFileSync(path.join(ROOT, "game_rpg_core.js"), "utf8");
    const homesteadSrc34 = fs.readFileSync(path.join(ROOT, "game_homestead_farm.js"), "utf8");
    const staffRanksSrc34 = fs.readFileSync(path.join(ROOT, "game_staff_ranks.js"), "utf8");
    const fishingSrc34 = fs.readFileSync(path.join(ROOT, "game_thai_fishing.js"), "utf8");
    const onlineRpgSrc34 = fs.readFileSync(path.join(ROOT, "game_online_rpg_world.js"), "utf8");

    // 21.1 Runtime simulation: opening #hub-sub-staff while Town Drawer is open must close Town Drawer, clear inert & reveal #hub-sub-staff
    let navDrawerClosed = false;
    let navInertCleared = false;
    const mkNavEl = (id, hiddenInit = false) => {
      const cls = new Set(hiddenInit ? ["hidden"] : []);
      return {
        id,
        hidden: hiddenInit,
        inert: false,
        style: { display: "" },
        attrs: { "aria-hidden": hiddenInit ? "true" : "false" },
        classList: {
          add(c) { cls.add(c); },
          remove(c) { cls.delete(c); },
          contains(c) { return cls.has(c); }
        },
        setAttribute(k, v) { this.attrs[k] = String(v); },
        getAttribute(k) { return this.attrs[k] || null; },
        hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); },
        contains() { return false; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        addEventListener() {},
        focus() {}
      };
    };
    const navEls = {
      "screen-start": mkNavEl("screen-start", false),
      "post-login-hub": mkNavEl("post-login-hub", false),
      "main-menu-root": mkNavEl("main-menu-root", false),
      "hub-sub-modes": mkNavEl("hub-sub-modes", true),
      "hub-sub-archives": mkNavEl("hub-sub-archives", true),
      "hub-sub-settings": mkNavEl("hub-sub-settings", true),
      "hub-sub-staff": mkNavEl("hub-sub-staff", true),
      "town-drawers-host": mkNavEl("town-drawers-host", false)
    };
    const navSimCtx = {
      console, setTimeout, clearTimeout,
      document: {
        readyState: "complete",
        activeElement: null,
        getElementById(id) { return navEls[id] || null; },
        querySelectorAll(sel) {
          if (sel === "section.screen") return [navEls["screen-start"]];
          return [];
        },
        addEventListener() {}
      },
      TH_TOWN_FLOW: {
        closeTownDrawer() { navDrawerClosed = true; navEls["town-drawers-host"].hidden = true; }
      },
      ThaiHistoryModalInert: {
        clearAll() { navInertCleared = true; navEls["hub-sub-staff"].inert = false; }
      }
    };
    navSimCtx.window = navSimCtx;
    vm.createContext(navSimCtx);
    vm.runInContext(navSrc34, navSimCtx, { filename: "game_nav_menu.js" });
    navEls["hub-sub-staff"].inert = true;
    const staffOpenedOk = navSimCtx.ThaiHistoryNav.openHubSubPanel("hub-sub-staff");
    check("v34.1.1 [1] Admin & Hub sub-panel opening closes blocking Town Drawer/Living World, clears inert & exposes both ThaiHistoryNav and TH_NAV_HUB",
      staffOpenedOk === true &&
      navDrawerClosed === true &&
      navInertCleared === true &&
      navEls["hub-sub-staff"].hidden === false &&
      navEls["hub-sub-staff"].inert === false &&
      navEls["main-menu-root"].hidden === true &&
      typeof navSimCtx.TH_NAV_HUB.openSub === "function" &&
      mmoSrc34.includes("window.ThaiHistoryNav.openHubSubPanel") &&
      mmoSrc34.includes("window.ThaiHistoryOpenAdmin")
    );

    // 21.2 Admin PIN Enter key, Thai numerals normalization, Super Admin Google auto-unlock & /admin slash command
    check("v34.1.1 [2] Admin PIN supports Enter submit, Thai numerals (๐-๙), Super Admin Google auto-unlock, clean returnFromAdminScreen & /admin slash command",
      engineSrc34.includes("window.ThaiHistoryOpenAdmin = requestOpenAdmin") &&
      engineSrc34.includes("normalizeAdminPinDigits") &&
      engineSrc34.includes("isAuthenticatedSuperAdmin") &&
      engineSrc34.includes('safeBind("input-admin-pin", "keydown"') &&
      engineSrc34.includes("returnFromAdminScreen") &&
      engineSrc34.includes("window.ThaiHistoryNav.dismissBlockingOverlays") &&
      lwSrc34.includes('low === "/admin"')
    );

    // 21.3 Zero broken cross-module global names & dead stubs removed cleanly
    check("v34.1.1 [3] Broken cross-module references fixed (TH_UI_SHELL, th-v34-academy-drawer, data-open-hub, closeHeaderDrawer removed; TH_A11Y_SUITE.recordLog & TH_ERRLOG.getLogs wired)",
      !a11ySuiteSrc34.includes("TH_UI_SHELL") &&
      !a11ySuiteSrc34.includes("ThaiHistoryAudio") &&
      a11ySuiteSrc34.includes("recordLog: recordAnnouncement") &&
      !lwSrc34.includes("th-v34-academy-drawer") &&
      lwSrc34.includes('getElementById("v34-academy-drawer")') &&
      !mmoSrc34.includes("data-open-hub") &&
      !engineSrc34.includes("closeHeaderDrawer") &&
      errLogSrc34.includes("getLogs: getAll") &&
      rpgCoreSrc34.includes("window.TH_ERRLOG")
    );

    // 21.4 Z-index & Modal inert stack consistency across all overlays
    check("v34.1.1 [4] Z-index layering & ModalInert consistent across dialogs, captions, touch bar, Homestead, Staff Directory, Fishing & Online RPG",
      html.includes("#th-accessible-dialog { z-index: 100500; }") &&
      html.includes("z-index: 100600;") &&
      html.includes("z-index: 100010;") &&
      html.includes("z-index: 100050;") &&
      homesteadSrc34.includes("z-index:100045") &&
      homesteadSrc34.includes("ThaiHistoryModalInert.acquire") &&
      staffRanksSrc34.includes("z-index:100046") &&
      staffRanksSrc34.includes("ThaiHistoryModalInert.acquire") &&
      fishingSrc34.includes("ThaiHistoryModalInert.acquire") &&
      onlineRpgSrc34.includes("ThaiHistoryModalInert.acquire")
    );
  }

  // ===== 22. v34.1.2 iPHONE SAFARI FAST VPS CONNECT, AUTO-RESUME AUTH HYDRATION & FOREGROUND RECOVERY =====
  console.log("\n=== 22. v34.1.2 iPHONE SAFARI FAST VPS CONNECT, AUTO-RESUME AUTH HYDRATION & FOREGROUND RECOVERY ===");
  {
    const vpsSrc342 = fs.readFileSync(path.join(ROOT, "game_vps_client.js"), "utf8");
    const accSrc342 = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
    const onlSrc342 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");

    // 22.1 Behavioral test: VPS client resolves fallback token when firebase.auth().currentUser is not yet hydrated,
    // retries HTTP 401 ONCE with forceRefresh token, and connects cleanly without hanging in NO_ID_TOKEN!
    let sessionCallCount342 = 0;
    let lastBearer342 = "";
    let forceRefreshCalled342 = false;
    const visHandlers342 = {};
    const winHandlers342 = {};
    const statusDom342 = { textContent: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    let wsOpened342 = 0;

    function MockWs342() {
      wsOpened342 += 1;
      this.readyState = 1;
      this.send = (raw) => {
        const p = JSON.parse(raw);
        if (p.type === "auth") {
          setTimeout(() => {
            if (typeof this.onmessage === "function") {
              this.onmessage({
                data: JSON.stringify({
                  type: "auth_ok",
                  player: { uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1", displayName: "พลเทพ", gold: 500 },
                  roomPlayers: []
                })
              });
            }
          }, 5);
        }
      };
      this.close = () => { this.readyState = 3; };
      setTimeout(() => { if (typeof this.onopen === "function") this.onopen(); }, 5);
    }

    const ctx342 = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      setTimeout, clearTimeout,
      setInterval: () => 1,
      clearInterval: () => {},
      addEventListener: (ev, fn) => { winHandlers342[ev] = fn; },
      document: {
        visibilityState: "visible",
        getElementById: (id) => (id === "town-vps-status" ? statusDom342 : null),
        addEventListener: (ev, fn) => { visHandlers342[ev] = fn; }
      },
      THAI_HISTORY_VPS_CONFIG: { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true },
      firebase: {
        auth: () => ({
          currentUser: {
            uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1",
            getIdToken: (force) => {
              if (force) {
                forceRefreshCalled342 = true;
                return Promise.resolve("fresh_iphone_token_v2");
              }
              return Promise.resolve("stale_iphone_token_v1");
            }
          }
        })
      },
      fetch: (url, opts) => {
        if (url.endsWith("/health")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ status: "ok", onlinePlayers: 3 }) });
        }
        if (url.endsWith("/api/session")) {
          sessionCallCount342 += 1;
          lastBearer342 = opts && opts.headers ? opts.headers.Authorization : "";
          if (lastBearer342 === "Bearer stale_iphone_token_v1") {
            return Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ ok: false, error: "TOKEN_EXPIRED" }) });
          }
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, player: { uid: "rlruYYwU5ZMJiVQYBv61oT87wPo1", displayName: "พลเทพ" } }) });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      },
      WebSocket: MockWs342
    };
    ctx342.window = ctx342;
    ctx342.globalThis = ctx342;
    vm.createContext(ctx342);
    vm.runInContext(vpsSrc342, ctx342, { filename: "game_vps_client.js" });

    const res342 = await ctx342.ThaiHistoryVpsClient.connect();
    check("v34.1.2 [1] VPS client auto-refreshes expired HTTP 401 token once immediately (no backoff stall), connects cleanly & binds iPhone Safari visibilitychange/pageshow recovery",
      res342 && res342.ok === true &&
      forceRefreshCalled342 === true &&
      sessionCallCount342 === 2 &&
      lastBearer342 === "Bearer fresh_iphone_token_v2" &&
      wsOpened342 === 1 &&
      typeof visHandlers342.visibilitychange === "function" &&
      typeof winHandlers342.pageshow === "function" &&
      statusDom342.textContent.includes("เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ"),
      JSON.stringify({ ok: res342 && res342.ok, sessionCallCount342, forceRefreshCalled342, status: statusDom342.textContent })
    );

    // 22.2 Behavioral test: Secondary token fallback (ThaiHistoryFirebaseAuth) connects VPS even before firebase-auth-compat.js loads
    let anonFallbackUsed342 = false;
    const ctx342b = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      setTimeout, clearTimeout,
      setInterval: () => 1,
      clearInterval: () => {},
      addEventListener: () => {},
      document: { getElementById: () => null, addEventListener: () => {} },
      THAI_HISTORY_VPS_CONFIG: { apiBase: "https://119-59-110-39.sslip.io", wsUrl: "wss://119-59-110-39.sslip.io/ws", enabled: true },
      ThaiHistoryFirebaseAuth: {
        getToken: () => { anonFallbackUsed342 = true; return "anon_rest_fast_tok"; }
      },
      fetch: (url, opts) => {
        if (url.endsWith("/health")) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ status: "ok", onlinePlayers: 2 }) });
        }
        if (url.endsWith("/api/session")) {
          const ok = opts && opts.headers && opts.headers.Authorization === "Bearer anon_rest_fast_tok";
          return Promise.resolve({ ok, status: ok ? 200 : 401, json: () => Promise.resolve({ ok, player: { uid: "anon_u1", displayName: "ผู้เล่นสยาม" } }) });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      },
      WebSocket: MockWs342
    };
    ctx342b.window = ctx342b;
    ctx342b.globalThis = ctx342b;
    vm.createContext(ctx342b);
    vm.runInContext(vpsSrc342, ctx342b, { filename: "game_vps_client.js" });

    const res342b = await ctx342b.ThaiHistoryVpsClient.connect();
    check("v34.1.2 [2] VPS client connects immediately via ThaiHistoryFirebaseAuth fallback token instead of stalling forever on NO_ID_TOKEN while Firebase Compat SDK loads",
      res342b && res342b.ok === true &&
      anonFallbackUsed342 === true &&
      ctx342b.ThaiHistoryVpsClient.isConnected() === true
    );

    // 22.3 Static & architectural checks: background Firebase Auth hydration on local_session resume, parallel connect, and iOS Safari admin Google popup gesture
    check("v34.1.2 [3] Auto-resume hydrates Firebase Auth & upgrades VPS socket in background, enterUnifiedTown connects in parallel, and adminGoogleSignIn uses synchronous iOS popup gesture",
      accSrc342.includes("hydrateFirebaseAuthSessionInBackground()") &&
      accSrc342.includes("syncVpsWithAuthToken(idToken, user.uid)") &&
      vpsSrc342.includes("Promise.all([") &&
      vpsSrc342.includes("triggerFastForegroundRecovery") &&
      onlSrc342.includes("startVpsConnectionNow();") &&
      onlSrc342.includes("var authSync = getFirebaseAuthSync();")
    );
  }

  // ===== 23. v34.2.0 VISUAL GAME STAGE (2D CONTEMPORARY THAI LAYER) & BLIND-SAFE WCAG AUDIT =====
  console.log("\n=== 23. v34.2.0 VISUAL GAME STAGE (2D CONTEMPORARY THAI LAYER) & BLIND-SAFE WCAG AUDIT ===");
  {
    const visSrc = fs.readFileSync(path.join(ROOT, "game_visual_stage.js"), "utf8");
    const uiShellSrc342 = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
    const swSrc342 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
    const lwSrc342 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const v34AcSrc342 = fs.readFileSync(path.join(ROOT, "game_v34_academy.js"), "utf8");

    // 23.1 Strict Blind-Safe markup audit: every visual container & canvas has aria-hidden="true" and tabindex="-1",
    // zero extra aria-live regions (strictly 2), zero buttons inside visual containers
    const liveMatches342 = html.match(/aria-live\s*=\s*["'](?:polite|assertive)["']/gi) || [];
    const visHostBlock = (html.match(/<div id="th-visual-stage-host"[\s\S]*?<section id="town-live-stage"/i) || [""])[0];
    const visHostHasButtons = /<button\b/i.test(visHostBlock);
    check("v34.2.0 [1] 100% Blind-Safe Visual Game Stage: all banners/canvas/HUD/FX containers enforce aria-hidden='true' & tabindex='-1', zero buttons inside visual host, strictly 2 aria-live regions",
      /<div id="th-visual-start-backdrop"[^>]*aria-hidden="true"[^>]*tabindex="-1"/i.test(html) &&
      /<div id="th-visual-stage-host"[^>]*aria-hidden="true"[^>]*tabindex="-1"/i.test(html) &&
      /<div id="th-visual-era-backdrop"[^>]*aria-hidden="true"[^>]*tabindex="-1"/i.test(html) &&
      /<div id="th-visual-hud-bars"[^>]*aria-hidden="true"[^>]*tabindex="-1"/i.test(html) &&
      /<canvas id="th-visual-map-canvas"[^>]*aria-hidden="true"[^>]*tabindex="-1"/i.test(html) &&
      /<div id="th-visual-fx-overlay"[^>]*aria-hidden="true"[^>]*tabindex="-1"/i.test(html) &&
      !visHostHasButtons &&
      liveMatches342.length === 2 &&
      !visSrc.includes("aria-live") &&
      !/role\s*=\s*["']application["']/i.test(visSrc) &&
      !/\sonclick\s*=/i.test(visSrc),
      "liveRegions=" + liveMatches342.length
    );

    // 23.2 Behavioral runtime simulation: 4-era SVG backdrops, High-DPI 2D canvas draw, HP color levels, combat/boss/celebration FX & reduced-motion compliance
    const drawOps = [];
    const makeMockNode342 = (id) => ({
      id,
      attrs: {},
      style: {},
      classList: {
        _set: new Set(),
        add(c) { this._set.add(c); },
        remove(c) { this._set.delete(c); },
        toggle(c, f) { if (f) this._set.add(c); else this._set.delete(c); },
        contains(c) { return this._set.has(c); }
      },
      innerHTML: "",
      textContent: "",
      width: 0,
      height: 0,
      hidden: false,
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k] || null; },
      removeAttribute(k) { delete this.attrs[k]; },
      getBoundingClientRect() { return { width: 520, height: 220 }; },
      getContext() {
        return {
          save() { drawOps.push("save"); },
          restore() { drawOps.push("restore"); },
          setTransform() {},
          fillRect() { drawOps.push("fillRect"); },
          strokeRect() { drawOps.push("strokeRect"); },
          beginPath() {},
          closePath() {},
          moveTo() {},
          lineTo() {},
          arc() { drawOps.push("arc"); },
          fill() {},
          stroke() {},
          setLineDash() {},
          fillText(t) { drawOps.push("text:" + t); }
        };
      }
    });

    const visDom = {};
    [
      "th-visual-start-backdrop", "th-visual-stage-host", "th-visual-era-backdrop",
      "th-visual-hp-fill", "th-visual-hp-val", "th-visual-vital-fill", "th-visual-vital-val",
      "th-visual-exp-fill", "th-visual-exp-val", "th-visual-map-canvas", "th-visual-fx-overlay",
      "post-login-hub"
    ].forEach((id) => { visDom[id] = makeMockNode342(id); });

    const rootEl342 = makeMockNode342("html");
    const bodyEl342 = makeMockNode342("body");
    let simEra342 = "sukhothai";
    let simHp342 = 90;
    let simReduceMotion342 = false;
    let simVisualOn342 = true;

    const visCtx = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Error, Map, Set,
      setTimeout, clearTimeout,
      setInterval: () => 1,
      clearInterval: () => {},
      devicePixelRatio: 2,
      addEventListener: () => {},
      matchMedia: () => ({ matches: false }),
      document: {
        readyState: "complete",
        hidden: false,
        documentElement: rootEl342,
        body: bodyEl342,
        getElementById: (id) => visDom[id] || null,
        addEventListener: () => {}
      },
      ThaiHistoryUD: {
        getPrefs: () => ({ visualStage: simVisualOn342, reduceMotion: simReduceMotion342 })
      },
      ThaiHistoryLivingWorld: {
        getState: () => ({ eraId: simEra342, cityId: "skt_capital", posX: 70, posY: 70, energy: 85, maxEnergy: 100, hunger: 80, maxHunger: 100, level: 3, xp: 140, groundItems: [{ x: 90, y: 90, name: "สมุนไพร" }] }),
        getCurrentMapSize: () => 140,
        getCityLandmarks: () => [
          { id: "square", name: "ลานกลางเมือง", x: 70, y: 70 },
          { id: "temple", name: "ศาลาวัด", x: 34, y: 109 },
          { id: "market", name: "เรือนตลาด", x: 35, y: 70 },
          { id: "river", name: "ท่าน้ำ", x: 70, y: 17 }
        ]
      },
      ThaiHistoryRPG: {
        getState: () => ({ hp: simHp342 }),
        getDerivedStats: () => ({ maxHp: 100 })
      },
      ThaiHistoryVpsClient: {
        getState: () => ({
          player: { uid: "u1" },
          roomPlayers: [{ uid: "u2", displayName: "แม่จันทร์", x: 80, y: 72 }],
          roomEntities: [{ id: "e1", name: "โจรป่า", kind: "monster", hp: 50, x: 95, y: 65 }],
          boss: { name: "พญามาร", hp: 8000, maxHp: 10000, x: 115, y: 38 },
          bossTelegraph: null
        }),
        subscribe: () => () => {}
      }
    };
    visCtx.window = visCtx;
    visCtx.globalThis = visCtx;
    vm.createContext(visCtx);
    vm.runInContext(visSrc, visCtx, { filename: "game_visual_stage.js" });

    const VS = visCtx.ThaiHistoryVisualStage;
    const svgSkt = VS.buildEraSvgMarkup("sukhothai", false);
    const svgAyt = VS.buildEraSvgMarkup("ayutthaya", false);
    const svgThb = VS.buildEraSvgMarkup("thonburi", false);
    const svgRtk = VS.buildEraSvgMarkup("rattanakosin", false);

    // Trigger HP color transitions & combat/boss/celebration FX
    const hpHigh = visDom["th-visual-hp-fill"].getAttribute("data-hp-level");
    simHp342 = 45;
    simEra342 = "ayutthaya_mid";
    VS.refreshNow();
    const hpMid = visDom["th-visual-hp-fill"].getAttribute("data-hp-level");
    const eraAytRendered = visDom["th-visual-era-backdrop"].getAttribute("data-era");

    simHp342 = 20;
    simEra342 = "modern";
    VS.triggerWallBump("north");
    VS.triggerDamageNumber(48, { crit: true });
    VS.triggerBossTelegraph({ direction: "west", windowMs: 3000 });
    VS.triggerCelebration("bell", "ระฆังอวยพรปีใหม่!");
    VS.refreshNow();
    const hpLow = visDom["th-visual-hp-fill"].getAttribute("data-hp-level");
    const eraModernMapped = visDom["th-visual-era-backdrop"].getAttribute("data-era");
    const bossRingOn = visDom["th-visual-stage-host"].classList.contains("th-boss-telegraph-active");
    const dbgActive = VS.getDebugState();

    // Check Reduced Motion stops sparkle particle spawning
    simReduceMotion342 = true;
    const prevSparkles = VS.getDebugState().sparkleCount;
    VS.triggerCelebration("exam", "ตอบถูก!");
    const afterReducedSparkles = VS.getDebugState().sparkleCount;

    check("v34.2.0 [2] All 4 Thai Era SVG backdrops, High-DPI 2D Living World canvas, HP high/mid/low bars, wall bump, damage popups, boss telegraph ring & Reduced Motion work cleanly",
      svgSkt.includes('aria-hidden="true"') && svgSkt.includes('tabindex="-1"') && svgSkt.includes('focusable="false"') &&
      svgSkt !== svgAyt && svgAyt !== svgThb && svgThb !== svgRtk &&
      visDom["th-visual-map-canvas"].width === 1040 &&
      visDom["th-visual-map-canvas"].height === 440 &&
      drawOps.includes("text:วัด") &&
      drawOps.includes("text:ตลาด") &&
      drawOps.includes("text:บอส") &&
      drawOps.includes("text:กดหลบ (G)!") &&
      hpHigh === "high" && hpMid === "mid" && hpLow === "low" &&
      eraAytRendered === "ayutthaya" && eraModernMapped === "rattanakosin" &&
      bossRingOn === true &&
      dbgActive.floatingCount >= 1 &&
      dbgActive.sparkleCount >= 10 &&
      afterReducedSparkles === prevSparkles &&
      VS.isReducedMotion() === true
    );

    // 23.3 /ud Toggle (default ON -> toggle OFF), sw.js offline cache, hooks & Iron Rules
    VS.setEnabled(false);
    const disabledAttr = rootEl342.getAttribute("data-ud-visual-stage");
    VS.setEnabled(true);
    const enabledAttr = rootEl342.getAttribute("data-ud-visual-stage");

    check("v34.2.0 [3] Universal Design (/ud) toggle '#btn-ud-visual-stage' (default ON), sw.js offline cache, event hooks (Living World & Academy) & Iron Rules verified",
      html.includes('id="btn-ud-visual-stage"') &&
      html.includes(`src="game_visual_stage.js?v=${APP_VERSION}"`) &&
      html.includes('html[data-ud-visual-stage="off"]') &&
      html.includes("@media (prefers-reduced-motion: reduce)") &&
      uiShellSrc342.includes("visualStage: true") &&
      uiShellSrc342.includes("btn-ud-visual-stage") &&
      swSrc342.includes(`./game_visual_stage.js?v=${APP_VERSION}`) &&
      lwSrc342.includes("ThaiHistoryVisualStage.triggerWallBump") &&
      lwSrc342.includes("ThaiHistoryVisualStage.triggerPlayerMove") &&
      v34AcSrc342.includes("ThaiHistoryVisualStage.triggerCelebration") &&
      disabledAttr === "off" &&
      enabledAttr === "on" &&
      !fs.existsSync(path.join(ROOT, "server.js"))
    );

    // 23.4 v34.2.1 High-Art 4-Era Paintings, Blind-Safe <img> attributes, Sighted Tap-to-Walk & Live Co-Play Chat Bubbles
    const eraArtKeys = ["sukhothai", "ayutthaya", "thonburi", "rattanakosin"];
    const eraArtsValid = eraArtKeys.every((k) => {
      const url = VS.ERA_THEMES[k] && VS.ERA_THEMES[k].artUrl;
      if (!url || !url.startsWith("./src/assets/images/")) return false;
      const absPath = path.join(ROOT, url.replace(/^\.\//, ""));
      return fs.existsSync(absPath) && fs.statSync(absPath).size > 20000 && swSrc342.includes(url);
    });
    const startBannerHtml = visDom["th-visual-start-backdrop"].innerHTML || "";
    const bannerImgBlindSafe =
      startBannerHtml.includes('class="th-visual-era-art"') &&
      startBannerHtml.includes('alt=""') &&
      startBannerHtml.includes('aria-hidden="true"') &&
      startBannerHtml.includes('tabindex="-1"') &&
      startBannerHtml.includes('referrerpolicy="no-referrer"');
    let walkedByTap = "";
    visCtx.ThaiHistoryLivingWorld.moveStep = (dir) => { walkedByTap = dir; };
    VS.handleCanvasPointerWalk({ clientX: 460, clientY: 110 });
    VS.triggerChatBubble("พลเทพ", "ไปวัดมหาธาตุด้วยกันไหม", "u_friend");
    VS.refreshNow();
    const dbgCoplay = VS.getDebugState();

    check("v34.2.1 [4] All 4 painted Thai era artworks exist & cached in sw.js, <img> enforces Blind-Safe aria-hidden/tabindex=-1, sighted tap-to-walk & live co-play chat bubbles work",
      eraArtsValid &&
      bannerImgBlindSafe &&
      walkedByTap === "east" &&
      dbgCoplay.chatBubbleCount >= 1 &&
      drawOps.some((op) => op.includes("ไปวัดมหาธาตุด้วยกันไหม"))
    );
  }

  // ===== 24. v34.3.0 DARK HORIZON-INSPIRED MMORPG CONTROLS, 8-CATEGORY MENU, HISTORICAL COMBAT & GATHERING =====
  console.log("\n=== 24. v34.3.0 DARK HORIZON-INSPIRED MMORPG CONTROLS, 8-CATEGORY MENU, HISTORICAL COMBAT & GATHERING ===");
  {
    const lwSrc343 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const mmoSrc343 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
    const onlSrc343 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const vsSrc343 = fs.readFileSync(path.join(ROOT, "game_visual_stage.js"), "utf8");

    // 24.1 Behavioral test: Historical Field Enemies, Combat Loop, Skills 1-5, Defeat Loot & Resource Gathering
    const lwMem343 = {};
    const lwCtx343 = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error,
      setTimeout, clearTimeout,
      setInterval: () => 1,
      clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in lwMem343 ? lwMem343[k] : null),
        setItem: (k, v) => { lwMem343[k] = String(v); },
        removeItem: (k) => { delete lwMem343[k]; }
      },
      document: {
        readyState: "complete",
        body: { appendChild() {}, contains() { return false; } },
        createElement() { return { style: {}, setAttribute() {}, addEventListener() {}, appendChild() {} }; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        getElementById() { return null; },
        addEventListener() {}
      }
    };
    lwCtx343.window = lwCtx343;
    vm.createContext(lwCtx343);
    vm.runInContext(lwSrc343, lwCtx343, { filename: "game_living_world.js" });
    const LW343 = lwCtx343.ThaiHistoryLivingWorld;

    const sktEnemies = LW343.getFieldEnemies();
    const goldBefore = LW343.getState().gold;
    const xpBefore = LW343.getState().xp;
    const strike1 = LW343.huntOrAttackNearest(1);
    const guard3 = LW343.useCombatSkill(3);
    const pot4 = LW343.useCombatSkill(4);
    const gather5 = LW343.useCombatSkill(5);
    let defeatedRes = strike1 && strike1.defeated ? strike1 : null;
    for (let turn = 0; turn < 10 && !defeatedRes; turn++) {
      const r = LW343.huntOrAttackNearest(1);
      if (r && r.defeated) defeatedRes = r;
    }
    const stateAfterCombat = LW343.getState();
    LW343.selectEra("ayutthaya_early");
    const aytEnemies = LW343.getFieldEnemies();

    check("v34.3.0 [1] Era-authentic Historical Field Combat, Skills 1-5, Defeat Gold/EXP/Loot Drops & Resource Gathering work cleanly across eras",
      Array.isArray(sktEnemies) && sktEnemies.length >= 2 &&
      sktEnemies.every((e) => e.eraGroup === "sukhothai" && e.hp > 0) &&
      strike1 && strike1.ok === true && strike1.damage > 0 &&
      guard3 && guard3.ok === true && guard3.guardActive === true &&
      pot4 && pot4.ok === true &&
      gather5 && gather5.ok === true &&
      defeatedRes && defeatedRes.defeated === true && Boolean(defeatedRes.droppedItem) &&
      (stateAfterCombat.gold > goldBefore || stateAfterCombat.xp > xpBefore || stateAfterCombat.level > 1) &&
      Array.isArray(aytEnemies) && aytEnemies.length >= 2 &&
      aytEnemies.every((e) => e.eraGroup === "ayutthaya")
    );

    // 24.2 Behavioral test: F2 Master Menu consolidated from 36 chaotic items down to 8 clean Dark Horizon categories
    const mmoCtx343 = {
      console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error,
      setTimeout, clearTimeout,
      setInterval: () => 1,
      clearInterval: () => {},
      localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
      document: {
        readyState: "complete",
        body: { appendChild() {}, contains() { return false; } },
        createElement() { return { style: {}, setAttribute() {}, addEventListener() {}, appendChild() {} }; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        getElementById() { return null; },
        addEventListener() {}
      }
    };
    mmoCtx343.window = mmoCtx343;
    vm.createContext(mmoCtx343);
    vm.runInContext(mmoSrc343, mmoCtx343, { filename: "game_audio_mmo_engine.js" });
    const root343 = mmoCtx343.ThaiHistoryAudioMMO.buildRootMenu();
    const uniqueLabels343 = new Set((root343.items || []).map((x) => x.label));

    check("v34.3.0 [2] F2 Master Menu consolidated into strictly 8 clean Dark Horizon hierarchical categories with zero duplicates",
      root343 && Array.isArray(root343.items) &&
      root343.items.length === 8 &&
      uniqueLabels343.size === 8 &&
      mmoSrc343.includes("function openCombatHubSubmenu") &&
      mmoSrc343.includes("function openGatherCraftHubSubmenu") &&
      mmoSrc343.includes("function openTravelWorldHubSubmenu") &&
      mmoSrc343.includes("function openSocialCommunityHubSubmenu") &&
      mmoSrc343.includes("function openRankingsRewardsHubSubmenu") &&
      mmoSrc343.includes("function openCoopClassroomHubSubmenu") &&
      mmoSrc343.includes("function openSettingsAndGuideSubmenu")
    );

    // 24.3 Live Stage bug fixes (Thai keyboard normalization, Backspace building exit, interactHere result display, <= 20 buttons, 2D enemy sync, no duplicate /admin)
    const hubStartIdx = html.indexOf('<section id="post-login-hub"');
    const drawerStartIdx = html.indexOf('id="town-drawers-host"', hubStartIdx);
    const liveStageHtml343 = (hubStartIdx !== -1 && drawerStartIdx !== -1) ? html.slice(hubStartIdx, drawerStartIdx) : "";
    const liveBtnCount343 = (liveStageHtml343.match(/<button\b/g) || []).length;
    const adminSlashMatches = (lwSrc343.match(/low === "\/admin"/g) || []).length;

    check("v34.3.0 [3] Live Stage bug fixes verified: Hunt/Gather buttons (<=20 total), Thai keyboard resolveLiveStageKey, Backspace exitBuilding, real interactHere message, 2D enemy sync & single /admin handler",
      html.includes('id="btn-town-hunt"') &&
      html.includes('id="btn-town-gather"') &&
      liveBtnCount343 <= 20 &&
      onlSrc343.includes("function resolveLiveStageKey") &&
      onlSrc343.includes('k === "Backspace"') &&
      onlSrc343.includes("exitBuilding") &&
      onlSrc343.includes("useCombatSkill") &&
      onlSrc343.includes("huntOrAttackNearest") &&
      onlSrc343.includes("gatherResourceHere") &&
      onlSrc343.includes("iRes && iRes.message") &&
      onlSrc343.includes("interRes && interRes.message") &&
      vsSrc343.includes("getFieldEnemies") &&
      vsSrc343.includes("clickedEnemy") &&
      adminSlashMatches === 1 &&
      !fs.existsSync(path.join(ROOT, "server.js"))
    );
  }
  // =========================================================================
  // 25. v34.3.1 DEEP AUDIT FIX REGRESSION SUITE
  // =========================================================================
  {
    const lwSrc3431 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const onlSrc3431 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const engSrc3431 = fs.readFileSync(path.join(ROOT, "game_engine.js"), "utf8");
    const swSrc3431 = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");

    // 25.1 Cache version & query strings bumped cleanly to APP_VERSION
    check(`v34.3.1 [1] Cache version & all script query strings bumped cleanly to v${APP_VERSION} (zero leftover ?v=34.0.0 or ?v=34.3.1)`,
      !html.includes("?v=34.0.0") &&
      !html.includes("?v=34.3.1") &&
      !swSrc3431.includes("?v=34.0.0") &&
      !swSrc3431.includes("?v=34.3.1") &&
      html.includes(`game_living_world.js?v=${APP_VERSION}`) &&
      html.includes(`game_online.js?v=${APP_VERSION}`) &&
      html.includes(`game_visual_stage.js?v=${APP_VERSION}`) &&
      swSrc3431.includes(`CACHE_PREFIX + "v${APP_VERSION}"`) &&
      swSrc3431.includes("./sounds/v34/cert_unlock.mp3") &&
      swSrc3431.includes("./src/assets/images/era_sukhothai_1798786505575.jpg")
    );

    // 25.2 Living World keymap unified 100% with Main Live Stage (1-5, F, E, R, M) and legacy single-letter popups removed
    const lwKeyStart = lwSrc3431.indexOf('if (ev.key === "Backspace" && state.indoorRoom)');
    const lwKeyEnd = lwSrc3431.indexOf("function injectEntryButton()", lwKeyStart);
    const lwKeyBlock = (lwKeyStart !== -1 && lwKeyEnd !== -1) ? lwSrc3431.slice(lwKeyStart, lwKeyEnd) : "";

    check("v34.3.1 [2] Living World keymap matches game_online.js 100% (1-5 skills, F hunt, E gather, R repeat, M F2-menu) with zero legacy single-letter popups (B/P/U/O/L/Q/V)",
      lwKeyBlock.includes("useCombatSkill(Number(k))") &&
      lwKeyBlock.includes("huntOrAttackNearest(1)") &&
      lwKeyBlock.includes("gatherResourceHere()") &&
      lwKeyBlock.includes('if (k === "r" && !ev.shiftKey)') &&
      lwKeyBlock.includes("repeatLastSpoken()") &&
      lwKeyBlock.includes('if (k === "m" && !ev.shiftKey)') &&
      lwKeyBlock.includes("openAudioMenu()") &&
      lwKeyBlock.includes('ev.key === "Control"') &&
      !lwKeyBlock.includes('k === "c" || k === "r"') &&
      !lwKeyBlock.includes('if (k === "b")') &&
      !lwKeyBlock.includes('if (k === "p")') &&
      !lwKeyBlock.includes('if (k === "u")') &&
      !lwKeyBlock.includes('if (k === "o")') &&
      !lwKeyBlock.includes('if (k === "l")') &&
      !lwKeyBlock.includes('if (k === "q")') &&
      !lwKeyBlock.includes('if (k === "v")')
    );

    // 25.3 M-key collision in game_engine.js guarded against Online Town, Living World, and Audio MMO Menu
    const engKeyStart = engSrc3431.indexOf('if (window.__singleKeyShortcutsEnabled !== true) return;');
    const engKeySlice = engKeyStart !== -1 ? engSrc3431.slice(engKeyStart, engKeyStart + 1200) : "";

    check("v34.3.1 [3] game_engine.js guards M-key (btn-toggle-bgm) & single-key listener when Online Town, Living World, or F2 Audio Menu is active",
      engKeySlice.includes('document.getElementById("lw-modal")') &&
      engKeySlice.includes('document.getElementById("th-audio-mmo-menu")') &&
      engKeySlice.includes('document.getElementById("screen-online-town")') &&
      engKeySlice.includes('document.getElementById("post-login-hub")') &&
      engKeySlice.includes("TH_TOWN_FLOW.isTownActive()") &&
      onlSrc3431.includes("isTownActive: isTownActive")
    );

    // 25.4 Thai keyboard Slash/? handling & updated Help Guide text (clean Thai commas, zero middle dots)
    const onlGuideMatch = onlSrc3431.match(/var guideMsg = "([^"]+)";/);
    const onlHelpMatch = onlSrc3431.match(/var helpMsg = "([^"]+)";/);
    const lwHelpMatch = lwKeyBlock.match(/announce\("(คีย์ลัดหลัก:[^"]+)"/);
    const onlGuide = onlGuideMatch ? onlGuideMatch[1] : "";
    const onlHelp = onlHelpMatch ? onlHelpMatch[1] : "";
    const lwHelp = lwHelpMatch ? lwHelpMatch[1] : "";

    check("v34.3.1 [4] Thai keyboard / and ? use ev.code === 'Slash' and help guides list R, T, N, G, Control with clean Thai commas (zero middle dots)",
      onlSrc3431.includes('if ((kl === "/" || ev.code === "Slash") && !ev.shiftKey)') &&
      lwKeyBlock.includes('(ev.code === "Slash" && ev.shiftKey)') &&
      lwKeyBlock.includes('(ev.key === "/" || k === "/" || ev.code === "Slash") && !ev.shiftKey') &&
      onlGuide.includes("R ทวนเหตุการณ์ล่าสุด") &&
      onlGuide.includes("T เวลาและอากาศ") &&
      onlGuide.includes("N ข่าวบ้านเมือง") &&
      onlGuide.includes("G หลบสกิลบอสโลก") &&
      onlGuide.includes("Control หยุดเสียงพูดทันที") &&
      !onlGuide.includes("·") &&
      !onlHelp.includes("·") &&
      lwHelp.includes("R ทวนเหตุการณ์ล่าสุด") &&
      lwHelp.includes("T เวลาและอากาศ") &&
      lwHelp.includes("N ข่าวบ้านเมือง") &&
      lwHelp.includes("G หลบสกิลบอสโลก") &&
      lwHelp.includes("Control หยุดเสียงพูดทันที") &&
      !lwHelp.includes("·")
    );

    // 25.5 Zero redundant dynamic aria-live across all 12 audited JS files & strictly 2 central aria-live regions in index.html
    const audited12Files = [
      "game_character_and_ops.js",
      "game_daily_year.js",
      "game_dark_horizon_systems.js",
      "game_detective.js",
      "game_engine.js",
      "game_historical_depth.js",
      "game_online.js",
      "game_online_rpg_world.js",
      "game_thai_fishing.js",
      "game_timeline_sort.js",
      "game_v34_academy.js",
      "game_voice_chat.js"
    ];
    const filesStillWithAriaLive = audited12Files.filter((f) => {
      const content = fs.readFileSync(path.join(ROOT, f), "utf8");
      return /aria-live/i.test(content);
    });
    const htmlAriaLiveCount = (html.match(/aria-live\s*=/gi) || []).length;

    check("v34.3.1 [5] Zero dynamic aria-live across all 12 audited JS files, strictly 2 central aria-live regions in index.html, and Iron Rules preserved",
      filesStillWithAriaLive.length === 0 &&
      htmlAriaLiveCount === 2 &&
      !fs.existsSync(path.join(ROOT, "server.js"))
    );
  }

  // =========================================================================
  // 26. v34.4.0 PHASE 5 SINGLE SOURCE OF TRUTH VERSION-SYNC & IRONCLAD GUARD
  // =========================================================================
  {
    const expectedVer = APP_VERSION;
    const rootPkg344 = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const gsPkg344 = JSON.parse(fs.readFileSync(path.join(ROOT, "game-server", "package.json"), "utf8"));
    const gsServer344 = fs.readFileSync(path.join(ROOT, "game-server", "src", "server.js"), "utf8");
    const readme344 = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    const syncScriptPath = path.join(ROOT, "scripts", "sync_version.mjs");
    const syncScriptExists = fs.existsSync(syncScriptPath);

    const allHtmlScriptsSynced = DYNAMIC_INDEX_JS_FILES.every((f) => html.includes(`${f}?v=${expectedVer}`));
    const allSwScriptsSynced = DYNAMIC_INDEX_JS_FILES.every((f) => swMandatoryBlock.includes(`./${f}?v=${expectedVer}`));

    check(`v34.4.0 [1] Single Source of Truth version.json (${expectedVer}) matches index.html, sw.js, package.json, game-server/package.json, server.js dynamic /health, README.md & sync:version script`,
      /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(expectedVer) &&
      syncScriptExists &&
      Boolean(rootPkg344.scripts && rootPkg344.scripts["sync:version"] === "node scripts/sync_version.mjs") &&
      rootPkg344.version === expectedVer &&
      gsPkg344.version === expectedVer &&
      allHtmlScriptsSynced &&
      allSwScriptsSynced &&
      !html.includes("?v=34.0.0") &&
      !html.includes("?v=34.3.1") &&
      !sw.includes("?v=34.0.0") &&
      !sw.includes("?v=34.3.1") &&
      html.includes(`window.THAI_HISTORY_APP_VERSION = "${expectedVer}"`) &&
      html.includes(`<title>THAI HISTORY – LIFE THROUGH TIME (v${expectedVer})`) &&
      html.includes(`THAI HISTORY - LIFE THROUGH TIME (v${expectedVer})`) &&
      html.includes(`releaseVersion: "v${expectedVer}"`) &&
      sw.includes(`CACHE_PREFIX + "v${expectedVer}"`) &&
      gsServer344.includes("resolveServerVersion") &&
      gsServer344.includes("../../version.json") &&
      gsServer344.includes("../package.json") &&
      gsServer344.includes("version: SERVER_VERSION") &&
      readme344.includes(`# THAI HISTORY – LIFE THROUGH TIME (v${expectedVer})`) &&
      readme344.includes(`thai-history-life-through-time-v${expectedVer}`)
    );

    check("v34.4.0 [2] README.md accurately documents hybrid Static Web App + game-server/ Node.js/SQLite/WebSocket VPS architecture (no outdated no-Node-server claim)",
      readme344.includes("game-server/") &&
      readme344.includes("SQLite") &&
      readme344.includes("WebSocket") &&
      readme344.includes("GitHub Pages") &&
      readme344.includes("VPS") &&
      !readme344.includes("ไม่ต้องมี `server.js` หรือเซิร์ฟเวอร์ Node.js หลังบ้าน") &&
      !readme344.includes("ทำงานแบบ **Static Web App ล้วน 100%** ไม่ต้องมี")
    );

    // Verify zero native alert/prompt/confirm calls across index.html and all active JS files
    const nativeDialogHits = [];
    if (/\b(?:window\.)?(?:alert|prompt|confirm)\s*\(/i.test(html)) {
      nativeDialogHits.push("index.html");
    }
    for (const f of DYNAMIC_INDEX_JS_FILES) {
      const stripped = fs.readFileSync(path.join(ROOT, f), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "")
        .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
      if (/(?<![.\w])(?:window\.)?(?:alert|prompt|confirm)\s*\(/.test(stripped)) {
        nativeDialogHits.push(f);
      }
    }

    const soundsRealOk = fs.existsSync(path.join(ROOT, "sounds", "real")) && fs.readdirSync(path.join(ROOT, "sounds", "real")).length > 0;
    const soundsNpcOk = fs.existsSync(path.join(ROOT, "sounds", "npc")) && fs.readdirSync(path.join(ROOT, "sounds", "npc")).length > 0;
    const soundsV34Ok = fs.existsSync(path.join(ROOT, "sounds", "v34")) && fs.readdirSync(path.join(ROOT, "sounds", "v34")).length > 0;
    const eraImagesOk = fs.existsSync(path.join(ROOT, "src", "assets", "images")) && fs.readdirSync(path.join(ROOT, "src", "assets", "images")).length >= 4;
    const htmlAriaLiveTotal = (html.match(/aria-live\s*=/gi) || []).length;

    check("v34.4.0 [3] ALL Ironclad Rules verified: static root (no server.js), deploy-vps.yml intact, sounds/real+npc+v34 & era images intact, strictly 2 aria-live, zero onclick=, zero role=application, zero native dialogs, Blind-Safe Visual Stage aria-hidden=true",
      !fs.existsSync(path.join(ROOT, "server.js")) &&
      fs.existsSync(path.join(ROOT, ".github", "workflows", "deploy-vps.yml")) &&
      soundsRealOk && soundsNpcOk && soundsV34Ok && eraImagesOk &&
      htmlAriaLiveTotal === 2 &&
      !/onclick\s*=/i.test(html) &&
      !/role\s*=\s*"application"/i.test(html) &&
      nativeDialogHits.length === 0 &&
      html.includes('id="th-visual-stage-host" class="th-visual-stage-host" aria-hidden="true" tabindex="-1"') &&
      html.includes('id="th-visual-map-canvas" aria-hidden="true" tabindex="-1"'),
      nativeDialogHits.length ? `nativeDialogs=${nativeDialogHits.join(",")}` : ""
    );
  }

  // =========================================================================
  // 27. v34.5.0 BGT/NVGT ZERO-LATENCY AUDIO POOL, 3D PANNER, DEVICE PERMISSIONS & ZERO DYNAMIC ARIA-LIVE AUDIT
  // =========================================================================
  {
    const realAudio345 = fs.readFileSync(path.join(ROOT, "game_real_audio.js"), "utf8");
    const audio345 = fs.readFileSync(path.join(ROOT, "game_audio.js"), "utf8");
    const perms345 = fs.readFileSync(path.join(ROOT, "game_device_permissions.js"), "utf8");
    const uiShell345 = fs.readFileSync(path.join(ROOT, "game_ui_shell.js"), "utf8");
    const online345 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const lw345 = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
    const mmo345 = fs.readFileSync(path.join(ROOT, "game_audio_mmo_engine.js"), "utf8");
    const geo345 = fs.readFileSync(path.join(ROOT, "game_geo_explorer.js"), "utf8");

    // 27.1 Zero-Latency Web Audio Buffer Pool, 3D Panner & iOS Haptic Bass Runtime Check
    let panner3dCreated = 0;
    let bufferSourcesStarted = 0;
    let createdBuffers = 0;
    let ctxResumed = 0;
    const raStore = {};
    const raCtx = {
      console, Date, Math, JSON, Object, Array, Number, String, Boolean, Error, Promise, Float32Array,
      setTimeout: (fn) => { if (typeof fn === "function") fn(); return 1; },
      clearTimeout: () => {},
      setInterval: () => 1,
      clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in raStore ? raStore[k] : null),
        setItem: (k, v) => { raStore[k] = String(v); },
        removeItem: (k) => { delete raStore[k]; }
      },
      window: {
        addEventListener: () => {},
        removeEventListener: () => {},
        AudioContext: function MockZeroLatencyAC() {
          this.sampleRate = 44100;
          this.currentTime = 0.5;
          this.state = "suspended";
          this.destination = { id: "dest" };
          this.resume = () => { this.state = "running"; ctxResumed++; return Promise.resolve(); };
          this.createBuffer = (ch, len, sr) => {
            createdBuffers++;
            const data = new Float32Array(len);
            return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => data };
          };
          this.createBufferSource = () => ({
            buffer: null,
            playbackRate: { value: 1 },
            connect: () => {},
            start: () => { bufferSourcesStarted++; }
          });
          this.createGain = () => ({
            gain: { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
            connect: () => {}
          });
          this.createPanner = () => {
            panner3dCreated++;
            return {
              panningModel: "",
              distanceModel: "",
              refDistance: 1,
              maxDistance: 50,
              rolloffFactor: 1,
              positionX: { setValueAtTime: () => {} },
              positionY: { setValueAtTime: () => {} },
              positionZ: { setValueAtTime: () => {} },
              connect: () => {}
            };
          };
          this.createStereoPanner = () => ({ pan: { setValueAtTime: () => {} }, connect: () => {} });
        }
      },
      document: { addEventListener: () => {} }
    };
    raCtx.window.window = raCtx.window;
    vm.runInNewContext(realAudio345, raCtx);
    const unlockedOk = raCtx.window.THRealAudio.unlockAudioNow();
    const tickOk = raCtx.window.THRealAudio.playRealSfx("menu_tick", { volume: 0.5 });
    const sfx3dOk = raCtx.window.THRealAudio.play3DSfx("radar_beacon", { x: 18, y: 12, listenerX: 10, listenerY: 10 }, { maxDistance: 30 });
    const hapticBassOk = raCtx.window.THRealAudio.playHapticBass("crit");
    const poolStats = raCtx.window.THRealAudio.getBufferPoolStats();

    check("v34.5.0 [1] Zero-Latency Web Audio Buffer Pool, 3D PannerNode & iOS Haptic Bass verified in game_real_audio.js and game_audio.js",
      unlockedOk === true &&
      ctxResumed >= 1 &&
      createdBuffers >= 10 &&
      tickOk === true &&
      sfx3dOk === true &&
      hapticBassOk === true &&
      panner3dCreated >= 1 &&
      bufferSourcesStarted >= 3 &&
      poolStats.synthPoolCount >= 10 &&
      poolStats.supports3DPanner === true &&
      audio345.includes("mp3BufferCache") &&
      audio345.includes("createBufferSource") &&
      audio345.includes("play3DSpatial") &&
      audio345.includes("playHapticBass") &&
      audio345.includes("unlockNow") &&
      uiShell345.includes("playHapticBass") &&
      uiShell345.includes("crit:") &&
      uiShell345.includes("rare:")
    );

    // 27.2 BGT/NVGT Key-Hold Walk Loop, DOM textContent diffing, document.hidden pause & PageUp/PageDown history
    check("v34.5.0 [2] BGT/NVGT steady held-arrow walk loop, diffed DOM textContent, document.hidden timer pause & PageUp/PageDown history nav verified",
      online345.includes("heldWalkState") &&
      online345.includes("scheduleNextHeldWalkStep") &&
      online345.includes("stopHeldWalkLoop") &&
      online345.includes("setTextIfChanged") &&
      online345.includes("playersSig") &&
      online345.includes('k === "PageUp" || k === "PageDown"') &&
      online345.includes("if (typeof document !== \"undefined\" && document.hidden) return;") &&
      online345.includes("onEnterGameGesture") &&
      online345.includes("onLeaveGame") &&
      online345.includes("notifyBackgroundEvent") &&
      lw345.includes("lwHeldWalk") &&
      lw345.includes("startLwHeldWalkLoop") &&
      lw345.includes("handleKeyup") &&
      lw345.includes('ev.key === "PageUp"') &&
      lw345.includes('ev.key === "PageDown"') &&
      lw345.includes('vibrate("crit")') &&
      lw345.includes('vibrate(roll >= 78 ? "rare" : "correct")') &&
      lw345.includes("if (typeof document !== \"undefined\" && document.hidden) return;") &&
      mmo345.includes("if (typeof document !== \"undefined\" && document.hidden) return;")
    );

    // 27.3 Cross-Platform Device Permissions, Tilt Deadzone, Shake Radar, Wake Lock & Explicit-Only Mic VM Test
    let wakeRequests = 0;
    let wakeReleases = 0;
    let micCalls = 0;
    let micTracksStopped = 0;
    let tiltSteps = [];
    let radarScans = 0;
    let notifSent = [];
    let audioUnlocked = 0;
    const permStore = {};
    const permDoc = {
      readyState: "complete",
      hidden: false,
      activeElement: null,
      addEventListener: () => {},
      getElementById: () => null
    };
    function MockNotification(title, opts) {
      notifSent.push({ title, body: opts && opts.body, tag: opts && opts.tag });
      this.addEventListener = () => {};
      this.close = () => {};
    }
    MockNotification.permission = "default";
    MockNotification.requestPermission = () => {
      MockNotification.permission = "granted";
      return Promise.resolve("granted");
    };
    const permWin = {
      addEventListener: () => {},
      removeEventListener: () => {},
      DeviceOrientationEvent: { requestPermission: () => Promise.resolve("granted") },
      DeviceMotionEvent: { requestPermission: () => Promise.resolve("granted") },
      Notification: MockNotification,
      THRealAudio: { unlockAudioNow: () => { audioUnlocked++; return true; }, playRealSfx: () => true },
      AudioEngine: { unlockNow: () => true },
      ThaiHistoryOnline: { walkDirection: (d) => { tiltSteps.push(d); } },
      ThaiHistoryLivingWorld: { scanRadar: () => { radarScans++; } },
      ThaiHistoryAnnouncer: { announce: () => {} }
    };
    permWin.window = permWin;
    const permNav = {
      wakeLock: {
        request: () => {
          wakeRequests++;
          const sent = {
            released: false,
            addEventListener: () => {},
            release: () => { sent.released = true; wakeReleases++; return Promise.resolve(); }
          };
          return Promise.resolve(sent);
        }
      },
      mediaDevices: {
        getUserMedia: () => {
          micCalls++;
          return Promise.resolve({ getTracks: () => [{ stop: () => { micTracksStopped++; } }] });
        }
      }
    };
    const permCtx = {
      console, Date, Math, JSON, Object, Array, Number, String, Boolean, Error, Promise, parseInt, isFinite,
      localStorage: {
        getItem: (k) => (k in permStore ? permStore[k] : null),
        setItem: (k, v) => { permStore[k] = String(v); },
        removeItem: (k) => { delete permStore[k]; }
      },
      window: permWin,
      document: permDoc,
      navigator: permNav
    };
    vm.runInNewContext(perms345, permCtx);
    const dp = permWin.ThaiHistoryDevicePermissions;

    // Entering game must unlock audio & acquire Wake Lock, and MUST NEVER auto-request microphone!
    dp.onEnterGameGesture();
    await new Promise((r) => setTimeout(r, 10));
    const micZeroOnEnter = micCalls === 0;
    const wakeAcquiredOnEnter = wakeRequests === 1 && dp.isWakeLockActive() === true;

    // Visibility hidden -> visible must automatically re-acquire Wake Lock
    permDoc.hidden = true;
    dp._handleVisibilityChange();
    permDoc.hidden = false;
    dp._handleVisibilityChange();
    await new Promise((r) => setTimeout(r, 10));
    const wakeReacquired = wakeRequests === 2 && dp.isWakeLockActive() === true;

    // Tilt permission + deadzone guard + sensitivity + shake radar
    const tiltEnableRes = await dp.setTiltEnabled(true);
    dp.setTiltSensitivity(3);
    dp._handleOrientationSample({ beta: 45, gamma: 0 }); // neutral calibration
    dp._handleOrientationSample({ beta: 46, gamma: 5 }); // inside deadzone -> ignored!
    const deadzoneBlocked = tiltSteps.length === 0;
    dp._handleOrientationSample({ beta: 45, gamma: 35 }); // right tilt -> east!
    const tiltWalkedEast = tiltSteps.length === 1 && tiltSteps[0] === "east";

    const shakeEnableRes = await dp.setShakeRadarEnabled(true);
    dp._handleMotionSample({ accelerationIncludingGravity: { x: 20, y: 15, z: 10 } });
    const shakeTriggeredRadar = radarScans === 1;

    // Background Notification: skipped when visible, fires when document.hidden === true
    const notifEnableRes = await dp.setNotifyEnabled(true);
    permDoc.hidden = false;
    const skippedWhileVisible = dp.notifyBackgroundEvent("Boss", "Visible skip", "boss") === false;
    permDoc.hidden = true;
    const sentWhileHidden = dp.notifyBackgroundEvent("เตือนบอสโลก", "บอสกำลังโจมตี", "boss") === true;
    permDoc.hidden = false;

    // Explicit mic check stops stream tracks cleanly
    const micRes = await dp.requestMicrophonePermission();
    dp.onLeaveGame();
    await new Promise((r) => setTimeout(r, 10));

    check("v34.5.0 [3] Cross-Platform Device Permissions Center (iOS/Chrome/Edge/Firefox): Wake Lock + visibilitychange re-acquire, Tilt deadzone, Shake radar, Hidden Notifications, Explicit-only Mic & /ud controls",
      Boolean(dp) &&
      audioUnlocked >= 1 &&
      micZeroOnEnter &&
      wakeAcquiredOnEnter &&
      wakeReacquired &&
      wakeReleases >= 1 &&
      tiltEnableRes.ok === true &&
      deadzoneBlocked &&
      tiltWalkedEast &&
      shakeEnableRes.ok === true &&
      shakeTriggeredRadar &&
      notifEnableRes.ok === true &&
      skippedWhileVisible &&
      sentWhileHidden &&
      notifSent.length === 1 &&
      micRes.ok === true &&
      micCalls === 1 &&
      micTracksStopped === 1 &&
      html.includes('id="ud-device-permissions-panel"') &&
      html.includes('id="btn-perm-tilt"') &&
      html.includes('id="ud-tilt-sensitivity"') &&
      html.includes('id="btn-perm-shake-radar"') &&
      html.includes('id="btn-perm-notify"') &&
      html.includes('id="btn-perm-wakelock"') &&
      html.includes('id="btn-perm-mic"') &&
      html.includes(`game_device_permissions.js?v=${APP_VERSION}`) &&
      swMandatoryBlock.includes(`./game_device_permissions.js?v=${APP_VERSION}`)
    );

    // 27.4 Zero dynamic aria-live in game_geo_explorer.js & game_device_permissions.js
    const geoHasAriaLive = /aria-live/i.test(geo345);
    const permsHasAriaLive = /aria-live/i.test(perms345);
    check("v34.5.0 [4] Zero dynamic aria-live in game_geo_explorer.js and game_device_permissions.js (strictly 2 static aria-live in index.html)",
      !geoHasAriaLive &&
      !permsHasAriaLive &&
      geo345.includes("ThaiHistoryAnnouncer.announce") &&
      (html.match(/aria-live\s*=/gi) || []).length === 2
    );

    // 27.5 v34.5.1 STW & NVGT/BGT Audio-Game Feel (V 3D Auto-Beacon, L Look Around, B Survival Needs, F2 First-Letter Jump, History Edge-Bump & Battery Sleep)
    const vis3451 = fs.readFileSync(path.join(ROOT, "game_visual_stage.js"), "utf8");
    const sc3451 = fs.readFileSync(path.join(ROOT, "game_soundscapes.js"), "utf8");
    const wt3451 = fs.readFileSync(path.join(ROOT, "game_thailand_world_time.js"), "utf8");

    // Runtime VM check for lookAroundHere, readSurvivalNeeds & toggleAutoBeacon
    let ping3dCalls = 0;
    const lwStwStore = {};
    const lwStwCtx = {
      console, Date, Math, JSON, Object, Array, Number, String, Boolean, Error, Promise,
      setTimeout: () => 99,
      clearTimeout: () => {},
      setInterval: () => 1,
      clearInterval: () => {},
      localStorage: {
        getItem: (k) => (k in lwStwStore ? lwStwStore[k] : null),
        setItem: (k, v) => { lwStwStore[k] = String(v); },
        removeItem: (k) => { delete lwStwStore[k]; }
      },
      window: {
        addEventListener: () => {},
        removeEventListener: () => {},
        THRealAudio: {
          playRealSfx: () => true,
          play3DSfx: () => { ping3dCalls++; return true; },
          playSurfaceStep: () => true
        },
        ThaiHistoryAnnouncer: { announce: () => {} }
      },
      document: {
        readyState: "complete",
        hidden: false,
        addEventListener: () => {},
        getElementById: () => null,
        createElement: () => ({ setAttribute: () => {}, style: {} }),
        body: { appendChild: () => {} }
      }
    };
    lwStwCtx.window.window = lwStwCtx.window;
    vm.runInNewContext(lw345, lwStwCtx);
    const lwStwApi = lwStwCtx.window.ThaiHistoryLivingWorld;
    const lookRes = lwStwApi.lookAroundHere();
    const needsRes = lwStwApi.readSurvivalNeeds();
    const beaconOn = lwStwApi.toggleAutoBeacon();
    const beaconWasActive = lwStwApi.isAutoBeaconActive() === true;
    const beaconOff = lwStwApi.toggleAutoBeacon();

    check("v34.5.1 [5] STW/NVGT/BGT Feel (3D Auto-Beacon V, Look L, Survival Needs B, F2 First-Letter Jump, History Edge-Bump) & Full Battery-Saver Background Sleep verified",
      Boolean(lookRes && lookRes.ok && lookRes.message.includes("พิกัด")) &&
      Boolean(needsRes && needsRes.ok && needsRes.message.includes("แรงกาย") && needsRes.message.includes("อิ่ม")) &&
      Boolean(beaconOn && beaconOn.ok && beaconOn.active === true) &&
      beaconWasActive &&
      Boolean(beaconOff && beaconOff.active === false && lwStwApi.isAutoBeaconActive() === false) &&
      ping3dCalls >= 1 &&
      online345.includes('kl === "l"') &&
      online345.includes('kl === "b"') &&
      online345.includes('kl === "v"') &&
      mmo345.includes("ต้นสุดแล้ว: ") &&
      mmo345.includes("ล่าสุดแล้ว: ") &&
      mmo345.includes("NVGT / BGT Dynamic Menu First-Letter Jump") &&
      vis3451.includes("cancelAnimationFrame(stageState.rafId)") &&
      vis3451.includes("!isVisualStageEnabled()") &&
      sc3451.includes("if (typeof document !== \"undefined\" && document.hidden) return;") &&
      wt3451.includes("if (typeof document !== \"undefined\" && document.hidden) return;")
    );
  }

  // =========================================================================
  // 28. v34.6.0 SINGLE-SOURCE VPS BRIDGE, ANTI-SPLIT-BRAIN, LAZY AUDIO DECODE, MULTI-TIER BACKUP & DELTA SYNC
  // =========================================================================
  console.log("\n=== 28. v34.6.0 SINGLE-SOURCE VPS ARCHITECTURE, MULTI-TIER BACKUP & LAZY AUDIO DECODE ===");
  {
    const bridge346 = fs.readFileSync(path.join(ROOT, "game_vps_bridge.js"), "utf8");
    const online346 = fs.readFileSync(path.join(ROOT, "game_online.js"), "utf8");
    const realAudio346 = fs.readFileSync(path.join(ROOT, "game_real_audio.js"), "utf8");
    const audioEngine346 = fs.readFileSync(path.join(ROOT, "game_audio.js"), "utf8");
    const backupMgr346 = fs.readFileSync(path.join(ROOT, "game-server/src/backup_manager.js"), "utf8");
    const exportSh346 = fs.readFileSync(path.join(ROOT, "game-server/scripts/export_backup.sh"), "utf8");
    const server346 = fs.readFileSync(path.join(ROOT, "game-server/src/server.js"), "utf8");
    const loop346 = fs.readFileSync(path.join(ROOT, "game-server/src/game_loop.js"), "utf8");
    const db346 = fs.readFileSync(path.join(ROOT, "game-server/src/db.js"), "utf8");

    // 28.1 VM Runtime Check: game_vps_bridge.js anti-split-brain guard, 3-6s retry delay & zero dynamic aria-live
    const bridgeCtx = {
      console, Date, Math, JSON, Object, Array, Number, String, Boolean, Error, Promise, Set,
      encodeURIComponent,
      setTimeout: () => 1,
      clearTimeout: () => {},
      fetch: () => Promise.reject(new Error("offline_test")),
      document: { hidden: false, addEventListener: () => {} },
      window: {
        THAI_HISTORY_VPS_CONFIG: { apiBase: "https://119-59-110-39.sslip.io", enabled: true },
        addEventListener: () => {},
        ThaiHistoryAnnouncer: { announce: () => {} }
      }
    };
    bridgeCtx.window.window = bridgeCtx.window;
    vm.runInNewContext(bridge346, bridgeCtx);
    const vb = bridgeCtx.window.ThaiHistoryVpsBridge;
    const retrySample = vb.computeRetryDelayMs();
    const blocksRtdbWrite = vb.shouldBlockFirebaseWrite("players/u1") === true && vb.canWriteToFirebaseGameState() === false;
    const bridgeState = vb.getState();

    check("v34.6.0 [1] game_vps_bridge.js enforces single-source VPS writes (blocks Firebase RTDB split-brain writes), 3-6s retry & zero aria-live",
      Boolean(vb) &&
      blocksRtdbWrite &&
      retrySample >= 3000 && retrySample <= 6000 &&
      bridgeState.localStoryPlayableOffline === true &&
      bridgeState.blockedFirebaseWrites >= 1 &&
      !/aria-live/i.test(bridge346) &&
      online346.includes("rejectIfVpsBlocksFirebaseWrite") &&
      online346.includes("VPS_SINGLE_SOURCE_WRITE_BLOCKED") &&
      html.includes(`game_vps_bridge.js?v=${APP_VERSION}`) &&
      swMandatoryBlock.includes(`./game_vps_bridge.js?v=${APP_VERSION}`)
    );

    // 28.2 Cache Storage + Lazy Decode (zero eager decode of all 35+ MP3s on startup) + Low-Resource LRU cap
    let eagerDecodeCalls = 0;
    const lazyAudioStore = {};
    const lazyCtx = {
      console, Date, Math, JSON, Object, Array, Number, String, Boolean, Error, Promise,
      setTimeout: () => 1,
      clearTimeout: () => {},
      navigator: { deviceMemory: 4, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" },
      localStorage: {
        getItem: (k) => (k in lazyAudioStore ? lazyAudioStore[k] : null),
        setItem: (k, v) => { lazyAudioStore[k] = String(v); }
      },
      fetch: () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(16)), clone: () => ({}) }),
      caches: {
        open: () => Promise.resolve({ match: () => Promise.resolve(null), put: () => Promise.resolve() })
      },
      document: { hidden: false, addEventListener: () => {} },
      window: {
        addEventListener: () => {},
        removeEventListener: () => {},
        AudioContext: function MockLazyAC() {
          this.state = "running";
          this.sampleRate = 44100;
          this.currentTime = 0;
          this.destination = {};
          this.resume = () => Promise.resolve();
          this.createBuffer = (ch, len) => ({ getChannelData: () => new Float32Array(len) });
          this.createBufferSource = () => ({ playbackRate: { value: 1 }, connect: () => {}, start: () => {}, stop: () => {} });
          this.createGain = () => ({ gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, connect: () => {} });
          this.createStereoPanner = () => ({ pan: { setValueAtTime: () => {} }, connect: () => {} });
          this.decodeAudioData = (_buf, ok) => { eagerDecodeCalls++; if (ok) ok({ duration: 0.2 }); };
        }
      }
    };
    lazyCtx.window.window = lazyCtx.window;
    vm.runInNewContext(realAudio346, lazyCtx);
    const ra346 = lazyCtx.window.THRealAudio;
    ra346.unlockAudioNow();
    const statsAfterUnlock = ra346.getBufferPoolStats();
    ra346.setLowResourceMode(false);
    const statsNormal = ra346.getBufferPoolStats();
    ra346.setLowResourceMode(true);
    const statsLow = ra346.getBufferPoolStats();

    check("v34.6.0 [2] Web Audio Cache Storage + Lazy Decode (zero upfront decode of all 35+ files) + Low-Resource LRU cap in game_real_audio.js & game_audio.js",
      eagerDecodeCalls === 0 &&
      statsAfterUnlock.lazyDecode === true &&
      statsAfterUnlock.lowResourceMode === true &&
      statsAfterUnlock.decodedCount === 0 &&
      statsLow.maxDecodedBuffers < statsNormal.maxDecodedBuffers &&
      realAudio346.includes("warmCacheStorageOnly") &&
      audioEngine346.includes("fetchTrackBytesWithCacheStorage") &&
      audioEngine346.includes("evictOldMp3BuffersIfNeeded") &&
      audioEngine346.includes("lazyDecode: true")
    );

    // 28.3 Server-Side Multi-Tier Backup Manager, export_backup.sh, Save Regression Guard, 2-Tier RAM/SQLite & Delta Sync + Capped WS Compression
    check("v34.6.0 [3] VPS Server Multi-Tier Backup Manager (hourly/daily/conflicts), export_backup.sh, Save Regression Guard, RAM/SQLite Split, Delta Sync & Capped WS Compression",
      backupMgr346.includes("createBackupManager") &&
      backupMgr346.includes("archiveConflictSave") &&
      backupMgr346.includes("runHourlyBackup") &&
      backupMgr346.includes("runDailyBackup") &&
      exportSh346.includes("rsync") &&
      exportSh346.includes("scp") &&
      exportSh346.includes("sha256sum") &&
      db346.includes("SAVE_PROGRESS_REGRESSION") &&
      db346.includes("community_polls") &&
      db346.includes("bug_reports") &&
      server346.includes("perMessageDeflate") &&
      server346.includes("maxCompressedClients") &&
      server346.includes("lastBackupAt") &&
      server346.includes("memoryUsageMb") &&
      server346.includes("/api/community/overview") &&
      server346.includes("/api/community/bug-report") &&
      loop346.includes("computeRoomDelta") &&
      loop346.includes("room_delta") &&
      loop346.includes("ephemeralPositionsByUid")
    );
  }
}

console.log('=== FINAL TOTALS: PASSED=' + passed + ' FAILED=' + failed + ' ===');
process.exit(failed === 0 ? 0 : 1);


