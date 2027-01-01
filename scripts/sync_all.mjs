#!/usr/bin/env node
/**
 * THAI HISTORY – LIFE THROUGH TIME
 * One-Command Full Repository Auto-Sync (Single Source of Truth)
 *
 * Syncs automatically from 3 canonical sources:
 *   1. version.json       -> package.json, game-server/package.json, index.html, sw.js, README.md
 *   2. index.html scripts -> sw.js MANDATORY_ASSETS (zero manual cache list edits)
 *   3. game_exam_bank.js  -> game-server/src/question_bank.js (server-authoritative exam bank)
 *
 * Usage:
 *   npm run sync:all                    # Syncs all targets automatically
 *   node scripts/sync_all.mjs --check   # Verifies 100% parity without writing (for CI)
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runVersionSync } from './sync_version.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CHECK_ONLY = process.argv.includes('--check');

function syncSwMandatoryAssets(version, checkOnly) {
  const htmlPath = path.join(ROOT, 'index.html');
  const swPath = path.join(ROOT, 'sw.js');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const swOriginal = fs.readFileSync(swPath, 'utf8');

  const localScripts = Array.from(
    new Set(
      Array.from(html.matchAll(/<script[^>]+src="([^"?]+\.js)(?:\?[^"]*)?"/g), (m) => m[1])
        .filter((f) => !/^https?:\/\//i.test(f))
    )
  );

  if (localScripts.length === 0) {
    throw new Error('ไม่พบรายการไฟล์สคริปต์ใน index.html สำหรับซิงก์เข้า sw.js');
  }

  const baseEntries = [
    './',
    './index.html',
    './manifest.webmanifest',
    './icon.svg',
  ];
  const allEntries = [
    ...baseEntries,
    ...localScripts.map((file) => `./${file}?v=${version}`),
  ];

  const replacementBlock =
    'var MANDATORY_ASSETS = [\n' +
    allEntries.map((entry) => `  "${entry}"`).join(',\n') +
    '\n];';

  const mandatoryRe = /var\s+MANDATORY_ASSETS\s*=\s*\[[\s\S]*?\];/;
  if (!mandatoryRe.test(swOriginal)) {
    throw new Error('ไม่พบบล็อก MANDATORY_ASSETS ในไฟล์ sw.js');
  }

  const swUpdated = swOriginal.replace(mandatoryRe, replacementBlock);
  const changed = swUpdated !== swOriginal;
  if (changed && !checkOnly) {
    fs.writeFileSync(swPath, swUpdated, 'utf8');
  }

  return {
    changed,
    scriptCount: localScripts.length,
    totalCachedEntries: allEntries.length,
  };
}

function syncQuestionBank(version, checkOnly) {
  const examBankPath = path.join(ROOT, 'game_exam_bank.js');
  const serverBankPath = path.join(ROOT, 'game-server', 'src', 'question_bank.js');

  const examSrc = fs.readFileSync(examBankPath, 'utf8');
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    Intl,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(examSrc, sandbox, { filename: 'game_exam_bank.js' });

  const bank = sandbox.ThaiHistoryExamBank;
  if (!bank || !Array.isArray(bank.STRANDS) || !Array.isArray(bank.ARENAS) || !Array.isArray(bank.QUESTIONS)) {
    throw new Error('ไม่สามารถอ่านข้อมูลข้อสอบจาก game_exam_bank.js ได้');
  }

  const validation = typeof bank.validateBank === 'function' ? bank.validateBank() : { ok: true, errors: [] };
  if (!validation.ok) {
    throw new Error(
      `พบข้อผิดพลาดในคลังข้อสอบ game_exam_bank.js: ${(validation.errors || []).slice(0, 5).join('; ')}`
    );
  }

  const serverOriginal = fs.readFileSync(serverBankPath, 'utf8');
  const anchor = 'const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));';
  const anchorIdx = serverOriginal.indexOf(anchor);
  if (anchorIdx === -1) {
    throw new Error('ไม่พบจุดเชื่อม QUESTION_MAP ใน game-server/src/question_bank.js');
  }

  const preservedTail = serverOriginal.slice(anchorIdx);
  const headerAndData =
    `// ============================================================================\n` +
    `// THAI HISTORY – LIFE THROUGH TIME (v${version})\n` +
    `// Server-Authoritative Canonical Question Bank (game-server/src/question_bank.js)\n` +
    `// Auto-synced 1:1 with canonical ${bank.QUESTIONS.length} questions from game_exam_bank.js.\n` +
    `// Edit questions ONLY in game_exam_bank.js and run: npm run sync:all\n` +
    `// Answer keys (answerIndex) stay strictly on the server and are never exposed\n` +
    `// in public question payloads.\n` +
    `// ============================================================================\n\n` +
    `export const STRANDS = Object.freeze(${JSON.stringify(bank.STRANDS, null, 2)});\n\n` +
    `export const ARENAS = Object.freeze(${JSON.stringify(bank.ARENAS, null, 2)});\n\n` +
    `export const QUESTIONS = Object.freeze(${JSON.stringify(bank.QUESTIONS, null, 2)});\n\n`;

  const serverUpdated = headerAndData + preservedTail;
  const changed = serverUpdated !== serverOriginal;
  if (changed && !checkOnly) {
    fs.writeFileSync(serverBankPath, serverUpdated, 'utf8');
  }

  return {
    changed,
    questionCount: bank.QUESTIONS.length,
    strandCount: bank.STRANDS.length,
    arenaCount: bank.ARENAS.length,
  };
}

export function runAllSync({ checkOnly = CHECK_ONLY } = {}) {
  const versionResult = runVersionSync({ checkOnly });
  const swResult = syncSwMandatoryAssets(versionResult.version, checkOnly);
  const bankResult = syncQuestionBank(versionResult.version, checkOnly);

  const outOfSync = [];
  for (const f of versionResult.changedFiles) {
    if (!outOfSync.includes(f)) outOfSync.push(f);
  }
  if (swResult.changed && !outOfSync.includes('sw.js')) {
    outOfSync.push('sw.js (MANDATORY_ASSETS)');
  }
  if (bankResult.changed) {
    outOfSync.push('game-server/src/question_bank.js');
  }

  return {
    version: versionResult.version,
    versionResult,
    swResult,
    bankResult,
    outOfSync,
  };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  try {
    const res = runAllSync({ checkOnly: CHECK_ONLY });
    if (CHECK_ONLY) {
      if (res.outOfSync.length > 0) {
        console.error(
          `SYNC CHECK FAILED: พบไฟล์ที่ยังไม่ตรงกัน (${res.outOfSync.join(', ')}) กรุณารัน npm run sync:all`
        );
        process.exit(1);
      }
      console.log(
        `SYNC CHECK OK: เวอร์ชัน ${res.version}, แคชสคริปต์ ${res.swResult.scriptCount} ไฟล์ใน sw.js และคลังข้อสอบ ${res.bankResult.questionCount} ข้อ ตรงกันครบ 100 เปอร์เซ็นต์`
      );
    } else if (res.outOfSync.length === 0) {
      console.log(
        `SYNC ALL OK: ทุกไฟล์ตรงกันอยู่แล้ว (เวอร์ชัน ${res.version}, สคริปต์ใน sw.js ${res.swResult.scriptCount} ไฟล์, คลังข้อสอบ ${res.bankResult.questionCount} ข้อ)`
      );
    } else {
      console.log(
        `SYNC ALL OK: ซิงก์อัตโนมัติสำเร็จแล้ว (${res.outOfSync.join(', ')}) เป็นเวอร์ชัน ${res.version}, สคริปต์ ${res.swResult.scriptCount} ไฟล์, ข้อสอบ ${res.bankResult.questionCount} ข้อ`
      );
    }
  } catch (err) {
    console.error('SYNC ALL ERROR:', err && err.message ? err.message : err);
    process.exit(1);
  }
}
