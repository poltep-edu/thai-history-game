#!/usr/bin/env node
/**
 * THAI HISTORY – LIFE THROUGH TIME
 * Single-Source Version Sync Script (version.json -> All Project Files)
 *
 * Usage:
 *   npm run sync:version            # Reads version.json and updates all target files
 *   node scripts/sync_version.mjs --check   # Verifies all files match version.json (no writes)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const CHECK_ONLY = process.argv.includes('--check');

function readRootVersion() {
  const versionPath = path.join(ROOT, 'version.json');
  const raw = fs.readFileSync(versionPath, 'utf8');
  const parsed = JSON.parse(raw);
  const ver = String(parsed && parsed.version ? parsed.version : '').trim();
  if (!SEMVER_RE.test(ver)) {
    throw new Error(`Invalid version in version.json: "${ver}" (expected SemVer e.g. 34.4.0)`);
  }
  return ver;
}

function syncJsonVersion(relPath, version, extraTransform = null) {
  const absPath = path.join(ROOT, relPath);
  const original = fs.readFileSync(absPath, 'utf8');
  const parsed = JSON.parse(original);
  parsed.version = version;
  if (typeof extraTransform === 'function') {
    extraTransform(parsed, version);
  }
  const updated = JSON.stringify(parsed, null, 2) + '\n';
  return { relPath, absPath, original, updated, changed: updated !== original };
}

function syncIndexHtml(version) {
  const relPath = 'index.html';
  const absPath = path.join(ROOT, relPath);
  const original = fs.readFileSync(absPath, 'utf8');
  let next = original;

  // 1. HTML comment & <title>
  next = next.replace(
    /(THAI HISTORY – LIFE THROUGH TIME \(Version v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\))/g,
    `$1${version}$2`
  );
  next = next.replace(
    /(<title>THAI HISTORY – LIFE THROUGH TIME \(v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\))/g,
    `$1${version}$2`
  );

  // 2. Visible headings, badges & footer
  next = next.replace(
    /(<h2 id="help-heading"[^>]*>[^<]*\(v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\)<\/h2>)/g,
    `$1${version}$2`
  );
  next = next.replace(
    /(<h2 id="admin-heading"[^>]*>[^<]*Admin v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\)<\/h2>)/g,
    `$1${version}$2`
  );
  next = next.replace(
    /(<h3 id="admin-vps-health-heading"[^>]*>[^<]*Monitor v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\)<\/h3>)/g,
    `$1${version}$2`
  );
  next = next.replace(
    /(<h3 id="admin-vps-controls-heading"[^>]*>[^<]*\(v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?( Zero-Friction Super Admin\)<\/h3>)/g,
    `$1${version}$2`
  );
  next = next.replace(
    /(<p id="admin-v8-speed"[^>]*>กำลังวัดความเร็วระบบโมดูลาร์ v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\.\.\.<\/p>)/g,
    `$1${version}$2`
  );
  next = next.replace(
    /(THAI HISTORY - LIFE THROUGH TIME \(v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\))/g,
    `$1${version}$2`
  );

  // 3. Global runtime version constants (window.THAI_HISTORY_APP_VERSION & window.THAI_HISTORY_VERSION)
  const versionScriptTag =
    `<script>window.THAI_HISTORY_APP_VERSION = "${version}"; window.THAI_HISTORY_VERSION = { publicVersion: "1.0", version: "${version}", devVersion: "${version}", releaseVersion: "v${version}", label: "เวอร์ชัน 1.0 (รุ่น v${version})" };</script>`;
  next = next.replace(
    /<script>(?:window\.THAI_HISTORY_APP_VERSION\s*=\s*"[^"]+";\s*)?window\.THAI_HISTORY_VERSION\s*=\s*\{[^<]*\};<\/script>/,
    versionScriptTag
  );

  // 4. All local script asset ?v=... query strings
  next = next.replace(
    /(<script\b[^>]*\bsrc="[^"?]+\.js\?v=)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(")/g,
    `$1${version}$2`
  );

  return { relPath, absPath, original, updated: next, changed: next !== original };
}

function syncSwJs(version) {
  const relPath = 'sw.js';
  const absPath = path.join(ROOT, relPath);
  const original = fs.readFileSync(absPath, 'utf8');
  let next = original;

  next = next.replace(
    /(\/\/ Build rev:\s*)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/,
    `$1${version}`
  );
  next = next.replace(
    /(THAI HISTORY – LIFE THROUGH TIME \(v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?( Service Worker\))/,
    `$1${version}$2`
  );
  next = next.replace(
    /(var\s+CACHE_VERSION\s*=\s*CACHE_PREFIX\s*\+\s*["']v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(["'];)/,
    `$1${version}$2`
  );
  next = next.replace(
    /(\.\/[^"'?\s]+\.js\?v=)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g,
    `$1${version}`
  );

  return { relPath, absPath, original, updated: next, changed: next !== original };
}

function syncReadmeMd(version) {
  const relPath = 'README.md';
  const absPath = path.join(ROOT, relPath);
  const original = fs.readFileSync(absPath, 'utf8');
  let next = original;

  next = next.replace(
    /^(# THAI HISTORY – LIFE THROUGH TIME \(v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\))/m,
    `$1${version}$2`
  );
  next = next.replace(
    /(- \*\*Single Source of Truth Version:\*\* `)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`)/,
    `$1${version}$2`
  );
  next = next.replace(
    /(- \*\*Public Version:\*\* `1\.0` \(`v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`\))/,
    `$1${version}$2`
  );
  next = next.replace(
    /(thai-history-life-through-time-v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g,
    `$1${version}`
  );
  next = next.replace(
    /(- `version\.json` — แหล่งความจริงเดียวของเลขเวอร์ชัน \(`)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`\))/,
    `$1${version}$2`
  );
  next = next.replace(
    /(และสคริปต์ทั้งหมดรุ่น `v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`)/,
    `$1${version}$2`
  );
  next = next.replace(
    /(- `sw\.js` — Service Worker รุ่น `v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`)/,
    `$1${version}$2`
  );
  next = next.replace(
    /(`sw\.js` \(`v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`\))/,
    `$1${version}$2`
  );

  return { relPath, absPath, original, updated: next, changed: next !== original };
}

export function runVersionSync({ checkOnly = CHECK_ONLY } = {}) {
  const version = readRootVersion();
  const tasks = [
    syncJsonVersion('package.json', version, (pkg, v) => {
      if (typeof pkg.description === 'string') {
        pkg.description = pkg.description.replace(
          /(THAI HISTORY – LIFE THROUGH TIME v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/,
          `$1${v}`
        );
      }
    }),
    syncJsonVersion('game-server/package.json', version),
    syncIndexHtml(version),
    syncSwJs(version),
    syncReadmeMd(version),
  ];

  const changedFiles = [];
  for (const task of tasks) {
    if (task.changed) {
      changedFiles.push(task.relPath);
      if (!checkOnly) {
        fs.writeFileSync(task.absPath, task.updated, 'utf8');
      }
    }
  }

  return { version, checkedCount: tasks.length, changedFiles };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  try {
    const result = runVersionSync({ checkOnly: CHECK_ONLY });
    if (CHECK_ONLY) {
      if (result.changedFiles.length > 0) {
        console.error(
          `VERSION SYNC CHECK FAILED (version.json=${result.version}): out-of-sync files -> ${result.changedFiles.join(', ')}`
        );
        process.exit(1);
      }
      console.log(
        `VERSION SYNC CHECK OK: all ${result.checkedCount} target files match version.json (${result.version})`
      );
    } else if (result.changedFiles.length === 0) {
      console.log(
        `VERSION SYNC OK: all ${result.checkedCount} target files already match version.json (${result.version})`
      );
    } else {
      console.log(
        `VERSION SYNC OK: updated ${result.changedFiles.length}/${result.checkedCount} files to ${result.version} (${result.changedFiles.join(', ')})`
      );
    }
  } catch (err) {
    console.error('VERSION SYNC ERROR:', err && err.message ? err.message : err);
    process.exit(1);
  }
}
