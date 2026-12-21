#!/usr/bin/env node
/* THAI HISTORY – LIFE THROUGH TIME (v14.5 Automated Smoke & Integrity Check)
 * Run anytime before uploading to GitHub Pages:
 *   node smoke_check.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const EXPECTED_DEV_VERSION = "14.5";
const EXPECTED_PUBLIC_VERSION = "1.0";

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
  } catch (e) {
    check("missions_50min.json valid JSON", false, e.message);
  }
} else {
  check("File exists: missions_50min.json", false);
}

// 3. Check index.html version lock, script refs, and clean welcome gate
const htmlPath = path.join(ROOT, "index.html");
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, "utf8");
  check(`publicVersion locked to ${EXPECTED_PUBLIC_VERSION}`, html.includes(`publicVersion: "${EXPECTED_PUBLIC_VERSION}"`));
  check(`devVersion set to ${EXPECTED_DEV_VERSION}`, html.includes(`devVersion: "${EXPECTED_DEV_VERSION}"`));

  // All local script src references must exist
  const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"?]+)(?:\?v=([^"]+))?"/g)];
  for (const [, src, ver] of scriptSrcs) {
    if (src.startsWith("http")) continue;
    check(`Script file exists: ${src}`, fs.existsSync(path.join(ROOT, src)));
    if (ver) {
      check(`Script cache-bust matches v${EXPECTED_DEV_VERSION}: ${src}`, ver === EXPECTED_DEV_VERSION, `got ${ver}`);
    }
  }

  // Clean welcome gate check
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

console.log(failed === 0 ? "\nALL SMOKE CHECKS PASSED!" : `\nFAILED CHECKS: ${failed}`);
process.exit(failed === 0 ? 0 : 1);