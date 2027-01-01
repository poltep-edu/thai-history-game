import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_HOURLY_INTERVAL_MS = 60 * 60 * 1000;
const DEFAULT_DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_MAX_HOURLY = 24;
const DEFAULT_MAX_DAILY = 7;
const DEFAULT_MAX_CONFLICTS = 100;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function makeTimestampSlug(now = new Date()) {
  return (
    `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-` +
    `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`
  );
}

function assertConfinedPath(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('INVALID_BACKUP_PATH');
  }
  return resolvedTarget;
}

function sanitizeUidSegment(uid) {
  const cleaned = String(uid || 'unknown')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 32);
  return cleaned || 'unknown';
}

function listFilesSortedNewestFirst(dirPath, suffix) {
  try {
    if (!fs.existsSync(dirPath)) return [];
    const entries = fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith(suffix))
      .map((e) => {
        const fullPath = assertConfinedPath(dirPath, path.join(dirPath, e.name));
        const stat = fs.statSync(fullPath);
        return {
          name: e.name,
          fullPath,
          sizeBytes: stat.size,
          mtimeMs: stat.mtimeMs,
        };
      });
    entries.sort((a, b) => b.mtimeMs - a.mtimeMs || b.name.localeCompare(a.name));
    return entries;
  } catch {
    return [];
  }
}

function pruneOldFiles(dirPath, suffix, maxKeep) {
  const files = listFilesSortedNewestFirst(dirPath, suffix);
  const keep = Math.max(1, Number(maxKeep) || 1);
  let removed = 0;
  for (let i = keep; i < files.length; i += 1) {
    try {
      const target = assertConfinedPath(dirPath, files[i].fullPath);
      fs.unlinkSync(target);
      removed += 1;
    } catch {
      // Non-fatal cleanup error
    }
  }
  return removed;
}

export function createBackupManager({
  db,
  dbPath = '',
  backupDir = './backups',
  hourlyIntervalMs = DEFAULT_HOURLY_INTERVAL_MS,
  dailyIntervalMs = DEFAULT_DAILY_INTERVAL_MS,
  maxHourly = DEFAULT_MAX_HOURLY,
  maxDaily = DEFAULT_MAX_DAILY,
  maxConflicts = DEFAULT_MAX_CONFLICTS,
  onEvent = null,
} = {}) {
  const rootDir = path.resolve(String(backupDir || './backups'));
  const hourlyDir = assertConfinedPath(rootDir, path.join(rootDir, 'hourly'));
  const dailyDir = assertConfinedPath(rootDir, path.join(rootDir, 'daily'));
  const conflictsDir = assertConfinedPath(rootDir, path.join(rootDir, 'conflicts'));

  let hourlyTimer = null;
  let dailyTimer = null;
  let inFlightBackup = null;
  let lastHourlyBackupAt = 0;
  let lastDailyBackupAt = 0;
  let lastBackupAt = 0;
  let lastErrorAt = 0;
  let totalFailures = 0;
  let started = false;

  function emit(level, message) {
    if (typeof onEvent === 'function') {
      try {
        onEvent(level, 'backup', message);
      } catch {
        // Ignore logging hook errors
      }
    }
  }

  function ensureDirectories() {
    fs.mkdirSync(rootDir, { recursive: true });
    fs.mkdirSync(hourlyDir, { recursive: true });
    fs.mkdirSync(dailyDir, { recursive: true });
    fs.mkdirSync(conflictsDir, { recursive: true });
  }

  function syncTimestampsFromDisk() {
    const latestHourly = listFilesSortedNewestFirst(hourlyDir, '.sqlite')[0];
    const latestDaily = listFilesSortedNewestFirst(dailyDir, '.sqlite')[0];
    const latestManual = listFilesSortedNewestFirst(rootDir, '.sqlite')[0];
    if (latestHourly && latestHourly.mtimeMs > lastHourlyBackupAt) {
      lastHourlyBackupAt = Math.round(latestHourly.mtimeMs);
    }
    if (latestDaily && latestDaily.mtimeMs > lastDailyBackupAt) {
      lastDailyBackupAt = Math.round(latestDaily.mtimeMs);
    }
    const maxTs = Math.max(
      lastBackupAt,
      lastHourlyBackupAt,
      lastDailyBackupAt,
      latestManual ? Math.round(latestManual.mtimeMs) : 0
    );
    if (maxTs > lastBackupAt) {
      lastBackupAt = maxTs;
    }
  }

  async function runTierBackup(tier) {
    const cleanTier = tier === 'daily' ? 'daily' : 'hourly';
    if (!db || typeof db.backupToFile !== 'function') {
      throw new Error('BACKUP_DB_UNAVAILABLE');
    }

    if (inFlightBackup) {
      await inFlightBackup.catch(() => {});
    }

    const work = (async () => {
      ensureDirectories();
      const targetDir = cleanTier === 'daily' ? dailyDir : hourlyDir;
      const keepLimit = cleanTier === 'daily' ? maxDaily : maxHourly;
      const stamp = makeTimestampSlug(new Date());
      const rand = crypto.randomBytes(3).toString('hex');
      const filename = `thai-history-${cleanTier}-${stamp}-${rand}.sqlite`;
      const destPath = assertConfinedPath(targetDir, path.join(targetDir, filename));

      await db.backupToFile(destPath);
      const stat = fs.statSync(destPath);
      const now = Date.now();
      if (cleanTier === 'daily') {
        lastDailyBackupAt = now;
      } else {
        lastHourlyBackupAt = now;
      }
      lastBackupAt = now;

      const pruned = pruneOldFiles(targetDir, '.sqlite', keepLimit);
      const sizeKb = Math.max(1, Math.round((stat.size / 1024) * 10) / 10);
      emit(
        'info',
        `สำรองฐานข้อมูลรอบ${cleanTier === 'daily' ? 'รายวัน' : 'รายชั่วโมง'}สำเร็จ (${filename} ขนาด ${sizeKb} KB)`
      );
      return {
        tier: cleanTier,
        filename,
        relativePath: `backups/${cleanTier}/${filename}`,
        sizeBytes: stat.size,
        sizeKb,
        prunedCount: pruned,
        createdAt: now,
      };
    })();

    inFlightBackup = work;
    try {
      return await work;
    } catch (err) {
      totalFailures += 1;
      lastErrorAt = Date.now();
      emit('error', `สำรองฐานข้อมูลรอบ${cleanTier === 'daily' ? 'รายวัน' : 'รายชั่วโมง'}ไม่สำเร็จ`);
      throw err;
    } finally {
      if (inFlightBackup === work) {
        inFlightBackup = null;
      }
    }
  }

  function recordManualBackup(backupMeta) {
    const ts = Number(backupMeta?.createdAt || Date.now());
    if (ts > lastBackupAt) {
      lastBackupAt = ts;
    }
  }

  function archiveConflictSave({
    uid,
    reason = 'SAVE_REVISION_CONFLICT',
    expectedRevision = null,
    serverRevision = 0,
    submittedProgress = null,
    serverProgress = null,
    deviceLabel = '',
    savePayload = null,
  } = {}) {
    try {
      ensureDirectories();
      const safeUid = sanitizeUidSegment(uid);
      const stamp = makeTimestampSlug(new Date());
      const rand = crypto.randomBytes(3).toString('hex');
      const filename = `conflict-${safeUid}-${stamp}-${rand}.json`;
      const destPath = assertConfinedPath(conflictsDir, path.join(conflictsDir, filename));

      // Keep archived JSON bounded (max 180 KB) and avoid storing auth tokens/secrets
      let serializedPayload = null;
      if (savePayload && typeof savePayload === 'object') {
        const clone = { ...savePayload };
        delete clone.token;
        delete clone.idToken;
        delete clone.authorization;
        delete clone.password;
        const jsonTest = JSON.stringify(clone);
        if (Buffer.byteLength(jsonTest, 'utf8') <= 180 * 1024) {
          serializedPayload = clone;
        } else {
          serializedPayload = { truncated: true, byteLength: Buffer.byteLength(jsonTest, 'utf8') };
        }
      }

      const record = {
        archivedAt: Date.now(),
        uid: safeUid,
        reason: String(reason || 'SAVE_REVISION_CONFLICT').slice(0, 64),
        expectedRevision: expectedRevision === undefined ? null : expectedRevision,
        serverRevision: Number(serverRevision || 0),
        submittedProgress: submittedProgress || null,
        serverProgress: serverProgress || null,
        deviceLabel: String(deviceLabel || '').replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 64),
        savePayload: serializedPayload,
      };

      fs.writeFileSync(destPath, `${JSON.stringify(record, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
      pruneOldFiles(conflictsDir, '.json', maxConflicts);
      emit(
        'warn',
        `เก็บสำเนาเซฟชนกันไว้ที่คลังสำรอง (${filename}) เพื่อป้องกันข้อมูลสูญหาย`
      );
      return {
        filename,
        relativePath: `backups/conflicts/${filename}`,
        archivedAt: record.archivedAt,
        reason: record.reason,
      };
    } catch {
      return null;
    }
  }

  function listConflictArchives(limit = 30) {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 30));
    return listFilesSortedNewestFirst(conflictsDir, '.json')
      .slice(0, safeLimit)
      .map((f) => ({
        filename: f.name,
        sizeBytes: f.sizeBytes,
        archivedAt: Math.round(f.mtimeMs),
      }));
  }

  function getLatestBackupFile() {
    const candidates = [
      ...listFilesSortedNewestFirst(dailyDir, '.sqlite'),
      ...listFilesSortedNewestFirst(hourlyDir, '.sqlite'),
      ...listFilesSortedNewestFirst(rootDir, '.sqlite'),
    ];
    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return candidates[0] || null;
  }

  function getHealthSummary() {
    syncTimestampsFromDisk();
    const hourlyFiles = listFilesSortedNewestFirst(hourlyDir, '.sqlite');
    const dailyFiles = listFilesSortedNewestFirst(dailyDir, '.sqlite');
    const conflictFiles = listFilesSortedNewestFirst(conflictsDir, '.json');
    const status =
      totalFailures > 0 && lastErrorAt > lastBackupAt
        ? 'degraded'
        : lastBackupAt > 0
          ? 'healthy'
          : 'standby';

    return {
      status,
      lastBackupAt: lastBackupAt || null,
      lastHourlyBackupAt: lastHourlyBackupAt || null,
      lastDailyBackupAt: lastDailyBackupAt || null,
      hourlyCount: hourlyFiles.length,
      dailyCount: dailyFiles.length,
      conflictArchiveCount: conflictFiles.length,
      maxHourly,
      maxDaily,
      totalFailures,
    };
  }

  function start({ runInitialIfEmpty = false } = {}) {
    if (started) return;
    started = true;
    if (dbPath === ':memory:') {
      return;
    }
    ensureDirectories();
    syncTimestampsFromDisk();

    if (runInitialIfEmpty && lastHourlyBackupAt === 0) {
      void runTierBackup('hourly').catch(() => {});
    }

    const safeHourlyMs = Math.max(5000, Number(hourlyIntervalMs) || DEFAULT_HOURLY_INTERVAL_MS);
    const safeDailyMs = Math.max(10000, Number(dailyIntervalMs) || DEFAULT_DAILY_INTERVAL_MS);

    hourlyTimer = setInterval(() => {
      void runTierBackup('hourly').catch(() => {});
    }, safeHourlyMs);
    if (typeof hourlyTimer.unref === 'function') {
      hourlyTimer.unref();
    }

    dailyTimer = setInterval(() => {
      void runTierBackup('daily').catch(() => {});
    }, safeDailyMs);
    if (typeof dailyTimer.unref === 'function') {
      dailyTimer.unref();
    }
  }

  function stop() {
    started = false;
    if (hourlyTimer) {
      clearInterval(hourlyTimer);
      hourlyTimer = null;
    }
    if (dailyTimer) {
      clearInterval(dailyTimer);
      dailyTimer = null;
    }
  }

  return {
    start,
    stop,
    runHourlyBackup: () => runTierBackup('hourly'),
    runDailyBackup: () => runTierBackup('daily'),
    recordManualBackup,
    archiveConflictSave,
    listConflictArchives,
    getLatestBackupFile,
    getHealthSummary,
    getDirectories() {
      return { rootDir, hourlyDir, dailyDir, conflictsDir };
    },
  };
}

export default createBackupManager;
