/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 Deep Audit & Full Verification Suite) */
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

const ACTIVE_JS_FILES = [
  "game_errlog.js",
  "game_admin_dashboard.js",
  "game_start_auth.js",
  "game_audio.js",
  "game_data.js",
  "game_content_lore.js",
  "game_content_world.js",
  "game_engine.js",
  "game_online.js",
  "game_thai_lang.js",
  "game_story_npc.js",
  "game_ui_shell.js",
  "game_nav_menu.js",
  "game_soundscapes.js",
  "game_war_combat_sfx.js",
  "game_smart_ai.js",
  "game_war_strategy.js",
  "game_online_account.js",
  "game_a11y_suite.js",
  "game_real_audio.js",
  "game_living_world.js",
  "game_living_survival.js",
  "game_historical_depth.js",
  "game_character_and_ops.js",
  "game_dark_horizon_systems.js",
  "game_rpg_core.js",
  "game_geo_explorer.js",
  "game_npc_wisdom.js"
];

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

console.log("=== 1. v19.1.0 FILE INVENTORY & ZERO-BLOAT PURGE CHECK ===");
for (const f of ACTIVE_JS_FILES) {
  check(`Active file exists: ${f}`, fs.existsSync(path.join(ROOT, f)));
}
for (const f of DELETED_OBSOLETE_FILES) {
  check(`Obsolete file purged from disk: ${f}`, !fs.existsSync(path.join(ROOT, f)));
}

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

check("package.json version is 19.1.0", pkg.version === "19.1.0");
check("index.html locks publicVersion 1.0 and devVersion 19.1.0",
  html.includes('publicVersion: "1.0"') && html.includes('devVersion: "19.1.0"'));
check("sw.js cache version is v19.1.0 with scoped prefix",
  sw.includes('CACHE_PREFIX = "thai-history-life-through-time-"') && sw.includes('CACHE_PREFIX + "v19.1.0"'));

for (const f of ACTIVE_JS_FILES) {
  check(`index.html loads ${f}?v=19.1.0`, html.includes(`${f}?v=19.1.0`));
  check(`sw.js caches ./${f}?v=19.1.0`, sw.includes(`./${f}?v=19.1.0`));
}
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

// 2c. game_living_world.js (WASD, Hierarchical Escape, Native Button Wiring)
{
  const lwSrc = fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8");
  check("Living World wires native #btn-open-living-world, WASD S-south & hierarchical Escape",
    lwSrc.includes('var existingBtn = document.getElementById("btn-open-living-world");') &&
    lwSrc.includes('ev.key === "ArrowDown" || k === "s"') &&
    lwSrc.includes("if (subPanelOpen)") &&
    lwSrc.includes("if (subPanelOpen) return;"));
}

// 2d. game_online_account.js (Clean Cloud Sync Keys without deleted legacy modules)
{
  const accSrc = fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8");
  check("Online Account syncs active v19.1.0 keys and removed deleted legacy sync keys",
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


// 2f. v19.1.0 Town NPC Wisdom (5 Social Studies Strands, 5 Detective Cases, 3 Era Council Missions, Festival Minigames)
{
  const wisSrc = fs.readFileSync(path.join(ROOT, "game_npc_wisdom.js"), "utf8");
  const ctx = makeMockEnv();
  let expEarned = 0;
  ctx.window.ThaiHistoryRPG = { addExp: (n) => { expEarned += n; }, getState: () => ({ talismans: 0 }) };
  vm.runInNewContext(wisSrc, ctx);
  const W = ctx.window.ThaiHistoryNpcWisdom;
  check("v19.1.0 NPC Wisdom exports 5 NPC groups & 20 authentic quests (Religion, Civics/Disability, 3 Era Councils, 6-Region Geography, 5 Detective Cases)",
    W.NPC_GROUPS.length === 5 && W.QUESTS.length === 20);
  const r1 = W.answerQuest("det_case1", "A");
  const r2 = W.answerQuest("det_case1", "A");
  check("v19.1.0 Solving NPC quest awards real RPG EXP once (no double-farming)",
    r1.ok && r1.correct && r1.firstTime && expEarned === 250 && r2.firstTime === false && expEarned === 250);
  check("v19.1.0 Minigames restored cleanly in #hub-sub-modes & wired in Living World (hotkey Q + /quest)",
    html.includes('id="btn-open-minigames"') &&
    html.includes('id="btn-view-matching-game"') &&
    fs.readFileSync(path.join(ROOT, "game_living_world.js"), "utf8").includes('k === "q"') &&
    fs.readFileSync(path.join(ROOT, "game_online_account.js"), "utf8").includes('"th_npc_wisdom_v19_1"'));
}

console.log(failed === 0 ? `\nALL v19.1.0 DEEP AUDIT & VERIFICATION CHECKS PASSED! (${passed}/${passed})` : `\nFAILED CHECKS: ${failed} (Passed: ${passed})`);
process.exit(failed === 0 ? 0 : 1);
