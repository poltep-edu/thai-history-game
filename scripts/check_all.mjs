#!/usr/bin/env node
/**
 * THAI HISTORY – LIFE THROUGH TIME
 * One-Command Full Quality Gate (VoiceOver-Friendly Plain Thai Summary)
 *
 * Usage:
 *   npm run check:all
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function runStep(label, command, args, fixHint) {
  const started = Date.now();
  const res = spawnSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: false,
  });
  const elapsedMs = Date.now() - started;
  const ok = res.status === 0;
  return {
    label,
    ok,
    elapsedMs,
    fixHint,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
  };
}

function listJsFilesInDir(relDir) {
  const abs = path.join(ROOT, relDir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((name) => /\.(?:js|mjs)$/.test(name))
    .map((name) => path.join(relDir, name));
}

const scriptAndServerFiles = [
  ...listJsFilesInDir('scripts'),
  ...listJsFilesInDir(path.join('game-server', 'src')),
  ...listJsFilesInDir(path.join('game-server', 'scripts')),
  ...listJsFilesInDir(path.join('game-server', 'tests')),
];

const steps = [
  {
    label: '1. ตรวจความตรงกันอัตโนมัติ (เวอร์ชัน แคช sw.js และคลังข้อสอบหน้าเว็บกับหลังบ้าน)',
    cmd: process.execPath,
    args: ['scripts/sync_all.mjs', '--check'],
    fixHint: 'รันคำสั่ง npm run sync:all เพื่อซิงก์ทุกไฟล์ให้อัตโนมัติทันที',
  },
  {
    label: '2. ตรวจไวยากรณ์ฝั่งหน้าเว็บทั้งหมด (npm run lint)',
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'lint'],
    fixHint: 'ตรวจข้อความบรรทัดที่ผิดพลาดในไฟล์ JS ที่แก้ไขล่าสุด',
  },
  {
    label: `3. ตรวจไวยากรณ์สคริปต์อัตโนมัติและฝั่งเซิร์ฟเวอร์ (${scriptAndServerFiles.length} ไฟล์)`,
    cmd: process.execPath,
    args: [
      '-e',
      'const cp=require("child_process");for(const f of process.argv.slice(1)){cp.execFileSync(process.execPath,["--check",f],{stdio:"inherit"});}console.log("SYNTAX OK: "+process.argv.slice(1).length+" files");',
      ...scriptAndServerFiles,
    ],
    fixHint: 'ตรวจไวยากรณ์ในโฟลเดอร์ scripts/ หรือ game-server/',
  },
  {
    label: '4. ทดสอบ Smoke Check กฎเหล็ก และการเข้าถึง WCAG 2.2 AA',
    cmd: process.execPath,
    args: ['smoke_check.mjs'],
    fixHint: 'รัน node smoke_check.mjs เพื่อดูรายการที่ไม่ผ่าน',
  },
  {
    label: '5. ทดสอบระบบหลังบ้าน game-server ทั้ง 22 รายการ',
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['test', '--prefix', 'game-server'],
    fixHint: 'รัน npm test --prefix game-server เพื่อดูรายละเอียดข้อที่พัง',
  },
  {
    label: '6. ทดสอบโหลดเซิร์ฟเวอร์ VPS แบบ Self-Test (Latency, Reconnect และ Zero Ghost Presence)',
    cmd: process.execPath,
    args: ['game-server/scripts/load_test_vps.mjs', '--self-test'],
    fixHint: 'รัน node game-server/scripts/load_test_vps.mjs --self-test เพื่อตรวจสอบ',
  },
];

console.log('เริ่มตรวจสอบคุณภาพเกม THAI HISTORY ครบวงจรทั้ง 6 ขั้นตอน...');
let passCount = 0;
let failCount = 0;

for (const step of steps) {
  const result = runStep(step.label, step.cmd, step.args, step.fixHint);
  if (result.ok) {
    passCount += 1;
    console.log(`ผ่าน: ${result.label} (${result.elapsedMs} มิลลิวินาที)`);
  } else {
    failCount += 1;
    console.error(`ไม่ผ่าน: ${result.label}`);
    if (result.stderr) {
      console.error(`รายละเอียดข้อผิดพลาด: ${result.stderr.split('\n').slice(-5).join(' | ')}`);
    } else if (result.stdout) {
      console.error(`รายละเอียด: ${result.stdout.split('\n').slice(-5).join(' | ')}`);
    }
    console.error(`วิธีแก้แนะนำ: ${result.fixHint}`);
  }
}

console.log(`สรุปผลตรวจครบวงจร: ผ่าน ${passCount} จาก ${steps.length} ขั้นตอน, ไม่ผ่าน ${failCount} ขั้นตอน`);
process.exit(failCount === 0 ? 0 : 1);
