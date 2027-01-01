import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import nodemailer from 'nodemailer';
import { WebSocketServer } from 'ws';
import { loadConfig } from './config.js';
import { createAuthVerifier } from './auth.js';
import { createDatabase } from './db.js';
import { createGameLoop } from './game_loop.js';
import { createBackupManager } from './backup_manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function resolveServerVersion() {
  const candidates = [
    path.resolve(__dirname, '../../version.json'),
    path.resolve(__dirname, '../package.json'),
  ];
  for (const filePath of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed.version === 'string' && parsed.version.trim()) {
        return parsed.version.trim();
      }
    } catch {
      // Try next fallback candidate
    }
  }
  return '0.0.0';
}

export const SERVER_VERSION = resolveServerVersion();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_CODE_RE = /^\d{6}$/;
const MAX_RING_LOGS = 50;

export function redactSensitiveText(input) {
  let out = String(input ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  // Strip JWTs, Bearer tokens, Google/Firebase API keys, and key=value secrets
  out = out.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [ซ่อนโทเคน]');
  out = out.replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, '[ซ่อนโทเคน]');
  out = out.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[ซ่อนคีย์]');
  out = out.replace(/(password|pass|passwd|secret|token|smtp_pass|api_key|apikey)\s*[:=]\s*[^\s,;]+/gi, '$1=[ซ่อนความลับ]');
  out = out.replace(/\bdev:[A-Za-z0-9_-]+:[^\s]+/gi, '[ซ่อนโทเคนทดสอบ]');
  return out.slice(0, 320);
}

function hashOtpCode(code, salt) {
  return crypto.createHash('sha256').update(`${salt}:${code}`).digest('hex');
}

function formatThaiApiError(code, fallbackThai, extra = {}) {
  const retrySec = Number(extra.retryAfterSec || 60);
  const map = {
    MISSING_TOKEN: 'กรุณาเข้าสู่ระบบบัญชี Google หรืออีเมลก่อนใช้งานฟีเจอร์นี้ครับ',
    INVALID_TOKEN: 'สิทธิ์การเข้าสู่ระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้งครับ',
    FORBIDDEN_ADMIN: 'ปฏิเสธการเข้าถึง: เฉพาะผู้ดูแลสูงสุด (Super Admin) เท่านั้นที่ใช้งานคำสั่งนี้ได้ครับ',
    SAVE_PAYLOAD_TOO_LARGE: 'ข้อมูลเซฟมีขนาดใหญ่เกินกำหนด (สูงสุด 200 KB) กรุณาลองใหม่อีกครั้งครับ',
    SAVE_REVISION_CONFLICT: 'พบข้อมูลเซฟรุ่นใหม่กว่าจากอุปกรณ์อื่น ระบบกำลังโหลดข้อมูลล่าสุดจากเซิร์ฟเวอร์ครับ',
    SAVE_FAILED: 'ไม่สามารถบันทึกเซฟขึ้นเซิร์ฟเวอร์ได้ในขณะนี้ กรุณาลองใหม่อีกครั้งครับ',
    RECIPIENT_NOT_FOUND: 'ไม่พบชื่อตัวละครผู้รับในระบบ กรุณาตรวจสอบตัวสะกดชื่อผู้เล่นให้ถูกต้องครับ',
    CANNOT_MAIL_SELF: 'ไม่สามารถส่งจดหมายถึงตัวเองได้ครับ',
    INVALID_MAIL_SUBJECT: 'กรุณากรอกหัวข้อจดหมายให้เรียบร้อยครับ',
    INVALID_MAIL_BODY: 'กรุณากรอกข้อความจดหมายให้เรียบร้อยครับ',
    MAIL_NOT_FOUND: 'ไม่พบจดหมายฉบับนี้ในกล่องรับของคุณครับ',
    INVALID_MAIL_ID: 'รหัสจดหมายไม่ถูกต้องครับ',
    INVALID_EMAIL: 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบเช่น example@gmail.com ครับ',
    OTP_COOLDOWN: `กรุณารอสักครู่ (${retrySec} วินาที) ก่อนกดขอรหัส OTP ใหม่อีกครั้งครับ`,
    OTP_RATE_LIMITED: `ขอรหัส OTP ถี่เกินกำหนด กรุณารออีกประมาณ ${Math.max(1, Math.ceil(retrySec / 60))} นาทีแล้วลองใหม่ครับ`,
    INVALID_OTP_FORMAT: 'กรุณากรอกอีเมลและรหัส OTP ตัวเลข 6 หลักให้ครบถ้วนครับ',
    OTP_NOT_FOUND: 'ยังไม่ได้ขอรหัส OTP สำหรับอีเมลนี้ กรุณากดปุ่มส่งรหัส OTP ก่อนครับ',
    OTP_ALREADY_USED: 'รหัส OTP นี้ถูกใช้งานไปแล้วครับ',
    OTP_EXPIRED: 'รหัส OTP หมดอายุแล้ว (เกิน 10 นาที) กรุณากดส่งรหัสใหม่ครับ',
    OTP_TOO_MANY_ATTEMPTS: 'กรอกรหัส OTP ผิดเกิน 5 ครั้ง กรุณากดขอรหัสใหม่ครับ',
    OTP_INVALID: 'รหัส OTP 6 หลักไม่ถูกต้อง กรุณาตรวจสอบจากอีเมลแล้วลองใหม่ครับ',
    INVALID_REDEEM_CODE: 'รูปแบบรหัสโค้ดไม่ถูกต้อง (ต้องเป็นตัวอักษรภาษาอังกฤษหรือตัวเลข 4-32 ตัว)ครับ',
    REDEEM_CODE_NOT_FOUND: 'ไม่พบรหัสโค้ดนี้ในระบบหรือโค้ดถูกปิดใช้งานแล้วครับ',
    REDEEM_CODE_EXPIRED: 'โค้ดกิจกรรมนี้หมดอายุแล้วครับ',
    REDEEM_ALREADY_CLAIMED: 'คุณเคยแลกรับโค้ดกิจกรรมนี้ไปแล้วครับ (จำกัด 1 บัญชีต่อ 1 ครั้ง)',
    REDEEM_CODE_EXHAUSTED: 'โค้ดกิจกรรมนี้ถูกแลกรับครบจำนวนสิทธิ์แล้วครับ',
    REDEEM_CODE_EXISTS: 'รหัสโค้ดนี้มีอยู่ในระบบแล้ว กรุณาตั้งชื่อโค้ดใหม่ครับ',
    INVALID_BROADCAST_MESSAGE: 'กรุณาพิมพ์ข้อความประกาศอย่างน้อย 1 ตัวอักษรครับ',
    ACCOUNT_BANNED: 'บัญชีของคุณถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบครับ',
    CANNOT_TARGET_SUPER_ADMIN: 'ไม่สามารถเตะหรือแบนบัญชีผู้ดูแลสูงสุด (Super Admin) ของตัวเองได้ครับ',
    INVALID_PLAYER_ACTION: 'คำสั่งจัดการผู้เล่นไม่ถูกต้อง (รองรับเฉพาะ kick, ban และ unban) ครับ',
    INVALID_UID: 'กรุณาระบุรหัสผู้เล่น (UID) ที่ต้องการจัดการครับ',
    SMTP_NOT_CONFIGURED: 'ยังไม่ได้ตั้งค่าระบบส่งอีเมล Gmail SMTP บนเซิร์ฟเวอร์ กรุณารันเมนู easy_menu.sh ข้อ 2 ก่อนครับ',
    SMTP_TEST_FAILED: 'ทดสอบส่งอีเมลไม่สำเร็จ กรุณาตรวจสอบอีเมล Gmail และรหัสผ่านแอป 16 หลักครับ',
    INVALID_DAILY_ANSWERS: 'กรุณาส่งรายการคำตอบภารกิจรายวันให้ครบถ้วนก่อนส่งตรวจครับ',
    CLASSROOM_QUESTION_NOT_IN_ROOM: 'ไม่พบรหัสข้อสอบนี้ในห้องเรียนปัจจุบันครับ',
    CLASSROOM_DUPLICATE_ANSWER: 'คุณได้ส่งคำตอบข้อสอบข้อนี้ในห้องเรียนแล้ว ไม่สามารถส่งซ้ำได้ครับ',
    INVALID_CHOICE_INDEX: 'ตัวเลือกคำตอบไม่ถูกต้อง กรุณาเลือกตัวเลือก 1 ถึง 4 ครับ',
    QUESTION_NOT_FOUND: 'ไม่พบข้อสอบข้อนี้ในคลังข้อสอบของระบบครับ',
    BACKUP_FAILED: 'ไม่สามารถสำรองฐานข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้งครับ',
    WEAK_PASSWORD: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษรครับ',
    ACCOUNT_NOT_FOUND: 'ไม่พบบัญชีอีเมลนี้ในระบบ กรุณาตรวจสอบอีเมลอีกครั้งครับ',
    FRIEND_NOT_FOUND: 'ไม่พบชื่อตัวละครผู้เล่นที่ต้องการเพิ่มเพื่อนครับ',
    CANNOT_FRIEND_SELF: 'ไม่สามารถเพิ่มตัวเองเป็นเพื่อนได้ครับ',
    FRIEND_LIST_FULL: 'รายชื่อเพื่อนเต็มจำนวนสูงสุด 100 คนแล้วครับ',
    DAILY_ALREADY_COMPLETED: 'คุณทำภารกิจท้าทายประวัติศาสตร์ประจำวันนี้เรียบร้อยแล้วครับ',
    DAILY_DATE_MISMATCH: 'วันที่ของภารกิจรายวันไม่ตรงกับวันปัจจุบัน (เวลาไทย) กรุณารีเฟรชภารกิจประจำวันครับ',
    INVALID_CLASSROOM_CODE: 'กรุณากรอกรหัสห้องเรียนตัวเลข 6 หลักให้ถูกต้องครับ',
    CLASSROOM_NOT_FOUND: 'ไม่พบห้องเรียนสดรหัสนี้ในระบบหรือห้องถูกปิดแล้วครับ',
    INVALID_NICKNAME: 'กรุณากรอกชื่อเล่นก่อนเข้าร่วมห้องเรียนครับ',
    FORBIDDEN_CLASSROOM_HOST: 'เฉพาะครูผู้สร้างห้องเรียนหรือผู้ดูแลสูงสุดเท่านั้นที่ส่งออกไฟล์คะแนนได้ครับ',
    COOP_PARTY_NOT_FOUND: 'ไม่พบปาร์ตี้คู่หูรหัสนี้ในระบบครับ',
    COOP_PARTY_FULL: 'ปาร์ตี้คู่หูนี้มีผู้เล่นครบ 2 คนแล้วครับ',
    FORBIDDEN_COOP_MEMBER: 'คุณไม่ได้เป็นสมาชิกในปาร์ตี้คู่หูนี้ครับ',
    ROLE_MISMATCH: 'บทบาทไม่ตรงกับสิทธิ์ของคุณในปาร์ตี้คู่หูนี้ครับ',
    COOP_STAGE_MISMATCH: 'ลำดับด่านไม่ตรงกับด่านปัจจุบันของปาร์ตี้ กรุณาอัปเดตสถานะล่าสุดครับ',
    INVALID_COOP_ACTION: 'ข้อมูลการดำเนินการในด่านคู่หูไม่ถูกต้องครับ',
    COOP_ACTION_INCORRECT: 'คำตอบหรือพิกัดยังไม่ถูกต้อง ลองตรวจสอบเสียงบีคอนหรือเบาะแสอีกครั้งครับ',
    INVALID_COOP_MISSION: 'ไม่พบภารกิจคู่หูที่ระบุในระบบครับ',
    FORBIDDEN_ORIGIN: 'ไม่อนุญาตให้เชื่อมต่อจากโดเมนนี้ครับ',
    INTERNAL_ERROR: 'เซิร์ฟเวอร์ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้งครับ',
  };
  return map[code] || fallbackThai || 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ';
}

export function createGameServer(overrides = {}) {
  const baseConfig = loadConfig();
  const config = Object.freeze({ ...baseConfig, ...overrides });
  const onOtpSentHook = typeof overrides.onOtpSent === 'function' ? overrides.onOtpSent : null;
  const onSmtpTestHook = typeof overrides.onSmtpTest === 'function' ? overrides.onSmtpTest : null;

  const eventRingBuffer = [];
  let eventSeq = 0;

  function recordEvent(level, category, message) {
    eventSeq += 1;
    const safeLevel = ['info', 'warn', 'error'].includes(level) ? level : 'info';
    const entry = {
      id: eventSeq,
      ts: Date.now(),
      level: safeLevel,
      category: String(category || 'system').slice(0, 32),
      message: redactSensitiveText(message),
    };
    eventRingBuffer.push(entry);
    if (eventRingBuffer.length > MAX_RING_LOGS) {
      eventRingBuffer.splice(0, eventRingBuffer.length - MAX_RING_LOGS);
    }
    return entry;
  }

  recordEvent('info', 'startup', `เริ่มทำงานเซิร์ฟเวอร์ THAI HISTORY รุ่น ${SERVER_VERSION} เรียบร้อยแล้ว`);

  const db = createDatabase(config.dbPath);
  const auth = createAuthVerifier(config);
  const gameLoop = createGameLoop({ db, config, auth });
  const backupManager = createBackupManager({
    db,
    dbPath: config.dbPath,
    backupDir: config.backupDir,
    hourlyIntervalMs: config.backupHourlyIntervalMs,
    dailyIntervalMs: config.backupDailyIntervalMs,
    maxHourly: config.backupMaxHourly,
    maxDaily: config.backupMaxDaily,
    onEvent: recordEvent,
  });
  if (config.dbPath !== ':memory:' && config.nodeEnv !== 'test' && !config.disableBackupTimers) {
    backupManager.start({ runInitialIfEmpty: true });
  }

  const maxCompressedClients = Math.max(
    0,
    Math.min(2000, Number(config.maxCompressedClients ?? 60))
  );
  let activeCompressedClients = 0;
  const lastBugReportByUid = new Map();

  let smtpTransport = null;
  if (config.smtp && config.smtp.configured) {
    try {
      smtpTransport = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: Boolean(config.smtp.secure),
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
      });
    } catch {
      smtpTransport = null;
    }
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOriginSet = new Set(config.allowedOrigins);
  function isOriginAllowed(origin) {
    if (!origin) return true; // Allow non-browser health checks and server tools.
    return allowedOriginSet.has(origin);
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: false,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '256kb' }));

  const startedAt = Date.now();

  async function requireAuth(req, res) {
    const token = auth.extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        ok: false,
        code: 'MISSING_TOKEN',
        error: 'Missing Bearer token',
        message: formatThaiApiError('MISSING_TOKEN'),
      });
      return null;
    }
    try {
      const verified = await auth.verifyIdToken(token);
      if (verified.uid !== config.superAdminUid && typeof db.getBan === 'function') {
        const ban = db.getBan(verified.uid);
        if (ban) {
          recordEvent('warn', 'auth', `ปฏิเสธการเข้าใช้งานบัญชีที่ถูกแบน (${verified.uid.slice(0, 12)})`);
          res.status(403).json({
            ok: false,
            code: 'ACCOUNT_BANNED',
            error: 'Account is banned',
            reason: ban.reason,
            message: `บัญชีของคุณถูกระงับการใช้งาน: ${ban.reason}`,
          });
          return null;
        }
      }
      const player = db.getOrCreatePlayer(verified.uid, verified.displayName);
      return { verified, player };
    } catch {
      recordEvent('warn', 'auth', 'ตรวจพบการยืนยันตัวตนด้วยโทเคนที่ไม่ถูกต้องหรือหมดอายุ');
      res.status(401).json({
        ok: false,
        code: 'INVALID_TOKEN',
        error: 'Invalid or expired authentication token',
        message: formatThaiApiError('INVALID_TOKEN'),
      });
      return null;
    }
  }

  async function requireSuperAdmin(req, res) {
    const ctx = await requireAuth(req, res);
    if (!ctx) return null;
    if (ctx.verified.uid !== config.superAdminUid) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ADMIN',
        error: 'Forbidden: Super Admin access required',
        message: formatThaiApiError('FORBIDDEN_ADMIN'),
      });
      return null;
    }
    return ctx;
  }

  // Automatic periodic cleanup of expired email_otps (runs at startup & every 15 minutes)
  try {
    db.purgeExpiredEmailOtps();
  } catch {
    // Non-fatal on startup
  }
  const otpCleanupIntervalMs = Math.max(
    1000,
    Number(config.otpCleanupIntervalMs || 15 * 60 * 1000)
  );
  const otpCleanupTimer = setInterval(() => {
    try {
      db.purgeExpiredEmailOtps();
    } catch {
      // Ignore transient cleanup errors
    }
  }, otpCleanupIntervalMs);
  if (typeof otpCleanupTimer.unref === 'function') {
    otpCleanupTimer.unref();
  }

  // Privacy-safe health endpoint: aggregate metrics only, strictly zero PII.
  app.get('/health', (_req, res) => {
    const loopMetrics = gameLoop.getHealthMetrics();
    const dbStats = db.getStats();
    const curEvent = gameLoop.getActiveWorldEvent();
    const backupSummary = backupManager.getHealthSummary();
    const mem = process.memoryUsage();
    const toMb = (bytes) => Math.round((Number(bytes || 0) / (1024 * 1024)) * 10) / 10;
    res.status(200).json({
      status: 'ok',
      service: 'thai-history-game-server',
      version: SERVER_VERSION,
      uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      onlinePlayers: loopMetrics.onlinePlayers,
      totalConnections: loopMetrics.totalConnections,
      activeRooms: loopMetrics.activeRooms,
      activeParties: loopMetrics.activeParties,
      activeRaids: loopMetrics.activeRaids || 0,
      activeTrades: loopMetrics.activeTrades || 0,
      livingEntities: loopMetrics.livingEntities || 0,
      heartbeatTimeouts: loopMetrics.heartbeatTimeouts || 0,
      activeWorldEventTitle: curEvent ? curEvent.title : '',
      totalRegisteredPlayers: dbStats.totalRegisteredPlayers,
      openMarketListings: dbStats.openMarketListings,
      totalSaves: dbStats.totalSaves,
      totalGuilds: dbStats.totalGuilds,
      totalClassrooms: dbStats.totalClassrooms || 0,
      totalCoopParties: dbStats.totalCoopParties || 0,
      totalBugReports: dbStats.totalBugReports || 0,
      smtpConfigured: Boolean(smtpTransport),
      lastBackupAt: backupSummary.lastBackupAt,
      backupStatus: backupSummary,
      memoryUsageMb: {
        rss: toMb(mem.rss),
        heapUsed: toMb(mem.heapUsed),
        heapTotal: toMb(mem.heapTotal),
      },
      storageSplit: {
        ephemeral: 'RAM',
        persistent: 'SQLite',
      },
      deltaSync: {
        packetsSent: loopMetrics.deltaPacketsSent || 0,
        ticksSkipped: loopMetrics.deltaTicksSkipped || 0,
      },
      wsCompression: {
        enabled: true,
        maxCompressedClients,
        activeCompressedClients,
      },
    });
  });

  app.post('/api/session', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const { player } = ctx;
    const inventory = db.getInventory(player.uid);
    const guild = db.getPlayerGuild(player.uid);
    const mailMeta = db.getPlayerMail(player.uid, 1);
    res.status(200).json({
      ok: true,
      player,
      inventory,
      guild,
      unreadMailCount: mailMeta.unreadCount,
      wsPath: '/ws',
    });
  });

  // ===== CROSS-DEVICE CLOUD SAVE API (SQLite source of truth) =====
  app.get('/api/save', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const save = db.getPlayerSave(ctx.player.uid);
    res.status(200).json({
      ok: true,
      hasSave: Boolean(save),
      save,
      player: db.getPlayer(ctx.player.uid),
      inventory: db.getInventory(ctx.player.uid),
    });
  });

  app.post('/api/save', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const save = db.upsertPlayerSaveTx(ctx.player.uid, req.body || {});
      const updatedPlayer = gameLoop.syncPlayerState(ctx.player.uid);
      res.status(200).json({
        ok: true,
        save,
        player: updatedPlayer,
        gold: updatedPlayer.gold,
        exp: updatedPlayer.exp,
        level: updatedPlayer.level,
      });
    } catch (err) {
      const code = err?.code || err?.message || 'SAVE_FAILED';
      if (code === 'SAVE_REVISION_CONFLICT' || code === 'SAVE_PROGRESS_REGRESSION') {
        const serverSave = err.serverSave !== undefined ? err.serverSave : db.getPlayerSave(ctx.player.uid);
        const serverPlayer = err.player || db.getPlayer(ctx.player.uid);
        const serverRevision =
          Number.isInteger(err.serverRevision)
            ? err.serverRevision
            : serverSave
              ? Number(serverSave.revision)
              : 0;
        const archivedConflict = backupManager.archiveConflictSave({
          uid: ctx.player.uid,
          reason: code,
          expectedRevision: req.body?.expectedRevision ?? null,
          serverRevision,
          submittedProgress: err.submittedProgress || null,
          serverProgress: err.serverProgress || {
            level: Number(serverPlayer?.level || 1),
            exp: Number(serverPlayer?.exp || 0),
          },
          deviceLabel: req.body?.deviceLabel || '',
          savePayload: req.body || null,
        });
        const thaiMessage =
          code === 'SAVE_PROGRESS_REGRESSION'
            ? 'ป้องกันการบันทึกทับจากอุปกรณ์ที่ความคืบหน้าเก่ากว่า ระบบเก็บสำเนาสำรองไว้ให้แล้วและส่งข้อมูลล่าสุดจากเซิร์ฟเวอร์ให้ครับ'
            : 'พบข้อมูลเซฟรุ่นใหม่กว่าจากอุปกรณ์อื่น ระบบเก็บสำเนาสำรองไว้ให้แล้วและกำลังโหลดข้อมูลล่าสุดจากเซิร์ฟเวอร์ครับ';
        res.status(409).json({
          ok: false,
          error: code,
          code,
          message: formatThaiApiError(code, thaiMessage),
          serverRevision,
          serverSave,
          player: serverPlayer,
          archivedConflict,
        });
        return;
      }
      const status = code === 'SAVE_PAYLOAD_TOO_LARGE' ? 413 : 400;
      res.status(status).json({
        ok: false,
        code,
        error: 'Could not persist player save',
        message: formatThaiApiError(code, 'ไม่สามารถบันทึกเซฟขึ้นเซิร์ฟเวอร์ได้ในขณะนี้ครับ'),
      });
    }
  });

  // ===== PERSISTENT COMMUNITY DATA API (VPS SQLite Single Source of Truth) =====
  app.get('/api/community/overview', async (req, res) => {
    let viewerUid = '';
    const maybeToken = auth.extractBearerToken(req);
    if (maybeToken) {
      try {
        const verified = await auth.verifyIdToken(maybeToken);
        viewerUid = verified?.uid || '';
      } catch {
        viewerUid = '';
      }
    }
    const overview = db.getCommunityOverview(viewerUid);
    const loopMetrics = gameLoop.getHealthMetrics();
    res.status(200).json({
      ok: true,
      source: 'vps_sqlite',
      onlinePlayers: loopMetrics.onlinePlayers,
      ...overview,
    });
  });

  app.post('/api/community/polls', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    try {
      const poll = db.createCommunityPollTx({
        question: req.body?.question,
        options: req.body?.options,
        createdBy: ctx.verified.uid,
      });
      recordEvent('info', 'community', `สร้างโพลชุมชนใหม่: ${poll.question.slice(0, 60)}`);
      res.status(201).json({
        ok: true,
        poll,
        message: 'สร้างโพลชุมชนเรียบร้อยแล้วครับ',
      });
    } catch (err) {
      const code = err?.message || 'INVALID_POLL';
      res.status(400).json({
        ok: false,
        code,
        error: 'Invalid poll payload',
        message: 'ข้อมูลโพลไม่ครบถ้วน กรุณาระบุคำถามและตัวเลือกอย่างน้อย 2 ข้อครับ',
      });
    }
  });

  app.post('/api/community/polls/:pollId/vote', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const poll = db.castCommunityPollVoteTx(
        req.params.pollId,
        ctx.player.uid,
        req.body?.optionIndex
      );
      res.status(200).json({
        ok: true,
        poll,
        message: 'บันทึกคะแนนโหวตของคุณลงฐานข้อมูลกลางเรียบร้อยแล้วครับ',
      });
    } catch (err) {
      const code = err?.message || 'POLL_VOTE_FAILED';
      const status = code === 'POLL_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code,
        error: 'Could not cast poll vote',
        message:
          code === 'POLL_NOT_FOUND'
            ? 'ไม่พบโพลชุมชนที่คุณเลือกครับ'
            : 'ตัวเลือกคะแนนโหวตไม่ถูกต้องครับ',
      });
    }
  });

  app.post('/api/community/bug-report', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const now = Date.now();
    const lastReport = lastBugReportByUid.get(ctx.player.uid) || 0;
    const bugCooldownMs = Math.max(200, Number(config.bugReportCooldownMs ?? 15000));
    if (now - lastReport < bugCooldownMs) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Please wait before submitting another bug report',
        message: 'กรุณารอสักครู่ก่อนส่งรายงานปัญหาอีกครั้งครับ',
      });
      return;
    }
    try {
      const report = db.submitBugReportTx(ctx.player.uid, {
        category: req.body?.category,
        summary: req.body?.summary,
        details: req.body?.details,
        appVersion: req.body?.appVersion || SERVER_VERSION,
      });
      lastBugReportByUid.set(ctx.player.uid, now);
      recordEvent('info', 'community', `ได้รับรายงานปัญหา #${report.id} หมวด ${report.category}`);
      res.status(201).json({
        ok: true,
        report,
        message: 'บันทึกรายงานปัญหาไปยังเซิร์ฟเวอร์กลางเรียบร้อยแล้ว ขอบคุณที่ช่วยปรับปรุงเกมครับ',
      });
    } catch (err) {
      const code = err?.message || 'INVALID_BUG_REPORT';
      res.status(400).json({
        ok: false,
        code,
        error: 'Invalid bug report payload',
        message: 'กรุณาระบุหัวข้อปัญหาอย่างน้อย 4 ตัวอักษรครับ',
      });
    }
  });

  // ===== LIVE LEADERBOARD API (Zero PII) =====
  app.get('/api/leaderboard', (req, res) => {
    const sortBy = String(req.query?.sortBy || 'level').trim().toLowerCase();
    const limit = Number.parseInt(String(req.query?.limit || '30'), 10) || 30;
    const entries = db.getLeaderboard({ sortBy, limit });
    res.status(200).json({
      ok: true,
      sortBy,
      entries,
    });
  });

  // ===== CROSS-DEVICE OFFLINE PLAYER MAIL API =====
  app.get('/api/mail', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const limit = Number.parseInt(String(req.query?.limit || '50'), 10) || 50;
    const data = db.getPlayerMail(ctx.player.uid, limit);
    res.status(200).json({
      ok: true,
      ...data,
    });
  });

  app.post('/api/mail/send', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const body = req.body || {};
      const mail = db.sendMailTx(ctx.player.uid, {
        toUid: body.toUid,
        toName: body.toName,
        subject: body.subject,
        body: body.body,
      });
      gameLoop.notifyMailReceived(mail.toUid, mail);
      res.status(200).json({ ok: true, mail });
    } catch (err) {
      const code = err?.message || 'MAIL_SEND_FAILED';
      const status = code === 'RECIPIENT_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code,
        error: 'Could not send mail',
        message: formatThaiApiError(code, 'ไม่สามารถส่งจดหมายได้ กรุณาตรวจสอบข้อมูลอีกครั้งครับ'),
      });
    }
  });

  app.post('/api/mail/read', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const resRead = db.markMailRead(ctx.player.uid, req.body?.mailId);
      res.status(200).json({ ok: true, ...resRead, message: 'ทำเครื่องหมายว่าอ่านจดหมายเรียบร้อยแล้วครับ' });
    } catch (err) {
      const code = err?.message || 'MAIL_READ_FAILED';
      const status = code === 'MAIL_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code,
        error: 'Could not mark mail as read',
        message: formatThaiApiError(code, 'ไม่สามารถอัปเดตสถานะการอ่านจดหมายได้ครับ'),
      });
    }
  });

  // ===== EMAIL OTP (6-DIGIT, 10 MIN TTL, RATE LIMITED, GRACEFUL WITHOUT SMTP) =====
  app.post('/api/otp/request', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_EMAIL',
        error: 'Invalid email address',
        message: formatThaiApiError('INVALID_EMAIL'),
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    const otpHash = hashOtpCode(code, salt);

    let otpMeta;
    try {
      otpMeta = db.createEmailOtpTx(email, otpHash, salt, {
        ttlMs: Number(config.otpTtlMs || 10 * 60 * 1000),
        cooldownMs: config.otpCooldownMs !== undefined ? Number(config.otpCooldownMs) : 60 * 1000,
        maxPerWindow: 5,
        windowMs: 15 * 60 * 1000,
      });
    } catch (err) {
      const codeErr = err?.message || 'OTP_REQUEST_FAILED';
      if (codeErr === 'OTP_COOLDOWN' || codeErr === 'OTP_RATE_LIMITED') {
        const retryAfterSec = Number(err.retryAfterSec || 60);
        res.status(429).json({
          ok: false,
          code: codeErr,
          retryAfterSec,
          error: 'Too many OTP requests, please wait before trying again',
          message: formatThaiApiError(codeErr, '', { retryAfterSec }),
        });
        return;
      }
      res.status(400).json({
        ok: false,
        code: codeErr,
        error: 'Could not generate OTP',
        message: formatThaiApiError(codeErr, 'ไม่สามารถสร้างรหัส OTP ได้ในขณะนี้ครับ'),
      });
      return;
    }

    if (onOtpSentHook) {
      try {
        await onOtpSentHook({ email, code, expiresAt: otpMeta.expiresAt });
      } catch {
        // Test hook errors must not crash server
      }
    }

    if (smtpTransport) {
      try {
        await smtpTransport.sendMail({
          from: config.smtp.from,
          to: email,
          subject: 'รหัสยืนยันตัวตน OTP 6 หลัก - THAI HISTORY LIFE THROUGH TIME',
          text: `รหัสยืนยันอีเมล (OTP) ของคุณคือ: ${code}\nรหัสนี้มีอายุ 10 นาที กรุณาอย่าบอกรหัสนี้กับผู้อื่น`,
        });
        res.status(200).json({
          ok: true,
          deliveryStatus: 'sent',
          expiresInSec: otpMeta.expiresInSec,
          message: 'ส่งรหัส OTP 6 หลักไปยังอีเมลของคุณแล้ว (มีอายุ 10 นาที)',
        });
        return;
      } catch {
        res.status(200).json({
          ok: true,
          deliveryStatus: 'smtp_delivery_failed',
          expiresInSec: otpMeta.expiresInSec,
          message: 'สร้างรหัส OTP แล้ว แต่ไม่สามารถส่งผ่านเซิร์ฟเวอร์ SMTP ได้ในขณะนี้',
        });
        return;
      }
    }

    res.status(200).json({
      ok: true,
      deliveryStatus: 'smtp_not_configured',
      expiresInSec: otpMeta.expiresInSec,
      message: 'เซิร์ฟเวอร์สร้างรหัส OTP แล้ว แต่ยังไม่ได้ตั้งค่า SMTP (SMTP_HOST/SMTP_USER/SMTP_PASS) จึงยังไม่สามารถส่งอีเมลอัตโนมัติได้',
    });
  });

  app.post('/api/otp/verify', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    if (!EMAIL_RE.test(email) || !OTP_CODE_RE.test(code)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_OTP_FORMAT',
        error: 'Email and 6-digit OTP code are required',
        message: formatThaiApiError('INVALID_OTP_FORMAT'),
      });
      return;
    }
    try {
      const result = db.verifyEmailOtpTx(email, code, hashOtpCode);
      res.status(200).json({ ok: true, ...result, message: 'ยืนยันรหัส OTP 6 หลักเรียบร้อยแล้วครับ' });
    } catch (err) {
      const errCode = err?.message || 'OTP_INVALID';
      res.status(400).json({
        ok: false,
        code: errCode,
        error: 'OTP verification failed',
        message: formatThaiApiError(errCode),
      });
    }
  });

  // ===== v33.0.0 FORGOT PASSWORD VIA 6-DIGIT EMAIL OTP =====
  app.post('/api/auth/reset-password-otp/request', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 160) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_EMAIL',
        error: 'Valid email address is required',
        message: formatThaiApiError('INVALID_EMAIL'),
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    const otpHash = hashOtpCode(code, salt);

    let otpMeta;
    try {
      otpMeta = db.createEmailOtpTx(email, otpHash, salt);
    } catch (err) {
      const msg = String(err?.message || 'OTP_CREATE_FAILED');
      if (msg.startsWith('OTP_COOLDOWN:') || msg.startsWith('OTP_RATE_LIMITED:')) {
        const [codeErr, retrySecStr] = msg.split(':');
        const retryAfterSec = Number(retrySecStr || 60);
        res.status(429).json({
          ok: false,
          code: codeErr,
          retryAfterSec,
          error: 'Too many OTP requests',
          message: formatThaiApiError(codeErr, undefined, { retryAfterSec }),
        });
        return;
      }
      res.status(400).json({
        ok: false,
        code: msg,
        error: 'Could not generate password reset OTP',
        message: formatThaiApiError(msg, 'ไม่สามารถสร้างรหัส OTP สำหรับตั้งรหัสผ่านใหม่ได้ในขณะนี้ครับ'),
      });
      return;
    }

    if (onOtpSentHook) {
      try {
        await onOtpSentHook({ email, code, purpose: 'password_reset', expiresAt: otpMeta.expiresAt });
      } catch {
        // Test hook errors must not crash server
      }
    }

    if (smtpTransport) {
      try {
        await smtpTransport.sendMail({
          from: config.smtp.from,
          to: email,
          subject: 'รหัส OTP 6 หลักสำหรับตั้งรหัสผ่านใหม่ - THAI HISTORY LIFE THROUGH TIME',
          text:
            `รหัสยืนยัน (OTP) สำหรับตั้งรหัสผ่านใหม่ของคุณคือ: ${code}\n` +
            'รหัสนี้มีอายุ 10 นาที หากคุณไม่ได้เป็นผู้ขอตั้งรหัสผ่านใหม่ กรุณาเพิกเฉยอีเมลนี้และอย่าบอกรหัสแก่ผู้อื่น',
        });
        recordEvent('info', 'auth', 'ส่งรหัส OTP ตั้งรหัสผ่านใหม่ผ่าน Gmail SMTP สำเร็จ');
        res.status(200).json({
          ok: true,
          deliveryStatus: 'sent',
          expiresInSec: otpMeta.expiresInSec,
          message: 'ส่งรหัส OTP 6 หลักสำหรับตั้งรหัสผ่านใหม่ไปยังอีเมลของคุณแล้ว (มีอายุ 10 นาที)',
        });
        return;
      } catch {
        res.status(200).json({
          ok: true,
          deliveryStatus: 'smtp_delivery_failed',
          expiresInSec: otpMeta.expiresInSec,
          message: 'สร้างรหัส OTP แล้ว แต่ไม่สามารถส่งอีเมลผ่าน SMTP ได้ในขณะนี้',
        });
        return;
      }
    }

    res.status(200).json({
      ok: true,
      deliveryStatus: 'smtp_not_configured',
      expiresInSec: otpMeta.expiresInSec,
      message: 'ยังไม่ได้ตั้งค่าระบบส่งอีเมล Gmail SMTP บนเซิร์ฟเวอร์ สามารถใช้ลิงก์รีเซ็ตผ่าน Firebase แทนได้ครับ',
    });
  });

  app.post('/api/auth/reset-password-otp/confirm', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    if (!EMAIL_RE.test(email) || !OTP_CODE_RE.test(code)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_OTP_FORMAT',
        error: 'Email and 6-digit OTP code are required',
        message: formatThaiApiError('INVALID_OTP_FORMAT'),
      });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({
        ok: false,
        code: 'WEAK_PASSWORD',
        error: 'New password must be 6 to 128 characters',
        message: formatThaiApiError('WEAK_PASSWORD'),
      });
      return;
    }
    try {
      db.verifyEmailOtpTx(email, code, hashOtpCode);
    } catch (err) {
      const errCode = err?.message || 'OTP_INVALID';
      res.status(400).json({
        ok: false,
        code: errCode,
        error: 'OTP verification failed',
        message: formatThaiApiError(errCode),
      });
      return;
    }

    try {
      await auth.resetUserPasswordByEmail(email, newPassword);
      recordEvent('info', 'auth', 'ตั้งรหัสผ่านใหม่ด้วยรหัส OTP 6 หลักสำเร็จเรียบร้อย');
      res.status(200).json({
        ok: true,
        email,
        message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว! คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันทีครับ',
      });
    } catch (err) {
      const errCode = err?.message || 'INTERNAL_ERROR';
      const status = errCode === 'ACCOUNT_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code: errCode,
        error: 'Password reset failed',
        message: formatThaiApiError(errCode, 'ไม่สามารถตั้งรหัสผ่านใหม่ได้ กรุณาตรวจสอบอีเมลหรือลองใหม่อีกครั้งครับ'),
      });
    }
  });

  // ===== v33.0.0 ONLINE FRIENDS & LIVE WORLD STATE REST APIs =====
  app.get('/api/world/state', (_req, res) => {
    const metrics = gameLoop.getHealthMetrics();
    res.status(200).json({
      ok: true,
      version: SERVER_VERSION,
      onlinePlayers: metrics.onlinePlayers,
      activeRooms: metrics.activeRooms,
      activeRaids: metrics.activeRaids || 0,
      livingEntities: metrics.livingEntities || 0,
      boss: {
        hp: metrics.bossHp,
        maxHp: metrics.bossMaxHp,
      },
      activeWorldEvent: gameLoop.getActiveWorldEvent(),
    });
  });

  app.get('/api/friends', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    res.status(200).json({
      ok: true,
      friends: gameLoop.getEnrichedFriends(ctx.player.uid),
    });
  });

  app.post('/api/friends/add', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const target = req.body?.targetUid || req.body?.targetName || req.body?.identifier || '';
      const added = db.addFriendTx(ctx.player.uid, target);
      const friends = gameLoop.getEnrichedFriends(ctx.player.uid);
      res.status(200).json({
        ok: true,
        friend: added.friend,
        friends,
        message: `เพิ่ม ${added.friend.displayName} เป็นเพื่อนออนไลน์เรียบร้อยแล้วครับ`,
      });
    } catch (err) {
      const errCode = err?.message || 'FRIEND_NOT_FOUND';
      res.status(400).json({
        ok: false,
        code: errCode,
        error: 'Could not add friend',
        message: formatThaiApiError(errCode),
      });
    }
  });

  app.post('/api/friends/remove', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const friendUid = req.body?.friendUid || req.body?.targetUid || '';
      db.removeFriendTx(ctx.player.uid, friendUid);
      res.status(200).json({
        ok: true,
        friends: gameLoop.getEnrichedFriends(ctx.player.uid),
        message: 'ลบออกจากรายชื่อเพื่อนเรียบร้อยแล้วครับ',
      });
    } catch (err) {
      const errCode = err?.message || 'FRIEND_NOT_FOUND';
      res.status(400).json({
        ok: false,
        code: errCode,
        error: 'Could not remove friend',
        message: formatThaiApiError(errCode),
      });
    }
  });

  // ===== v34.0.0 DAILY HISTORY CHALLENGE, LIVE CLASSROOM ARENA & BLIND-SIGHTED CO-OP CHRONICLE =====
  function escapeCsvCell(raw) {
    let str = String(raw ?? '').replace(/[\r\n]+/g, ' ');
    if (/^[=+\-@\t]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  app.get('/api/daily-challenge', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const state = db.getDailyChallengeState(ctx.player.uid);
    res.status(200).json({
      ok: true,
      ...state,
    });
  });

  app.post('/api/daily-challenge/submit', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      // Server-authoritative grading: ignore client-supplied correctCount or totalQuestions
      const result = db.submitDailyChallengeTx(ctx.player.uid, {
        dateKey: req.body?.dateKey,
        answers: req.body?.answers,
      });
      gameLoop.syncPlayerState(ctx.player.uid);
      res.status(200).json({
        ok: true,
        ...result,
        message: `บันทึกภารกิจท้าทายประวัติศาสตร์รายวันสำเร็จ! ตอบถูก ${result.correctCount}/${result.totalQuestions} ข้อ สถิติต่อเนื่อง ${result.streak} วัน`,
      });
    } catch (err) {
      const codeErr = err?.message || 'INTERNAL_ERROR';
      const status = codeErr === 'DAILY_ALREADY_COMPLETED' ? 409 : 400;
      res.status(status).json({
        ok: false,
        code: codeErr,
        error: 'Could not submit daily challenge',
        message: formatThaiApiError(codeErr),
      });
    }
  });

  app.post('/api/classroom/create', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const room = db.createClassroomTx(ctx.player.uid, {
        arenaId: req.body?.arenaId,
        questionCount: req.body?.questionCount,
        questionIds: req.body?.questionIds,
      });
      recordEvent('info', 'classroom', `เปิดห้องเรียนสดรหัส ${room.code} (${room.arenaId})`);
      res.status(201).json({
        ok: true,
        room,
        message: `สร้างห้องเรียนสดสำเร็จ รหัส 6 หลักคือ ${room.code}`,
      });
    } catch (err) {
      const codeErr = err?.message || 'INTERNAL_ERROR';
      res.status(400).json({
        ok: false,
        code: codeErr,
        error: 'Could not create classroom',
        message: formatThaiApiError(codeErr),
      });
    }
  });

  app.post('/api/classroom/join', async (req, res) => {
    let optionalUid = null;
    const token = auth.extractBearerToken(req);
    if (token) {
      try {
        const verified = await auth.verifyIdToken(token);
        optionalUid = verified.uid;
      } catch {
        optionalUid = null;
      }
    }
    try {
      const room = db.joinClassroomTx(req.body?.code, {
        nickname: req.body?.nickname,
        uid: optionalUid,
      });
      if (room?.hostUid) {
        gameLoop.sendToUid(room.hostUid, {
          type: 'classroom_update',
          event: 'student_joined',
          code: room.code,
          nickname: String(req.body?.nickname || 'นักเรียน').trim().slice(0, 48),
          room,
          ts: Date.now(),
        });
      }
      res.status(200).json({
        ok: true,
        room,
        message: `เข้าร่วมห้องเรียนสดรหัส ${room.code} เรียบร้อยแล้ว`,
      });
    } catch (err) {
      const codeErr = err?.message || 'CLASSROOM_NOT_FOUND';
      const status = codeErr === 'CLASSROOM_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code: codeErr,
        error: 'Could not join classroom',
        message: formatThaiApiError(codeErr),
      });
    }
  });

  app.get('/api/classroom/state', (req, res) => {
    const code = String(req.query?.code || '').replace(/\D/g, '').slice(0, 6);
    if (code.length !== 6) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_CLASSROOM_CODE',
        error: 'Invalid 6-digit classroom code',
        message: formatThaiApiError('INVALID_CLASSROOM_CODE'),
      });
      return;
    }
    const room = db.getClassroom(code);
    if (!room) {
      res.status(404).json({
        ok: false,
        code: 'CLASSROOM_NOT_FOUND',
        error: 'Classroom not found',
        message: formatThaiApiError('CLASSROOM_NOT_FOUND'),
      });
      return;
    }
    res.status(200).json({ ok: true, room });
  });

  app.post('/api/classroom/answer', async (req, res) => {
    let optionalUid = null;
    const token = auth.extractBearerToken(req);
    if (token) {
      try {
        const verified = await auth.verifyIdToken(token);
        optionalUid = verified.uid;
      } catch {
        optionalUid = null;
      }
    }
    try {
      const roomCode = req.body?.roomCode ?? req.body?.code;
      // Server-authoritative grading: grade choiceIndex strictly on server, ignore client-supplied correct boolean
      const result = db.submitClassroomAnswerTx(roomCode, {
        nickname: req.body?.nickname,
        uid: optionalUid,
        questionId: req.body?.questionId,
        choiceIndex: req.body?.choiceIndex,
      });
      const room = result.room;
      const grading = result.grading;
      if (room?.hostUid) {
        gameLoop.sendToUid(room.hostUid, {
          type: 'classroom_update',
          event: 'answer_submitted',
          code: room.code,
          nickname: String(req.body?.nickname || 'นักเรียน').trim().slice(0, 48),
          questionId: grading.questionId,
          correct: grading.correct,
          room,
          ts: Date.now(),
        });
      }
      res.status(200).json({
        ok: true,
        room,
        correct: grading.correct,
        grading,
        message: grading.correct ? 'ตอบถูกต้อง! (+20 คะแนน)' : 'บันทึกคำตอบห้องเรียนเรียบร้อยแล้ว',
      });
    } catch (err) {
      const codeErr = err?.message || 'CLASSROOM_NOT_FOUND';
      const status =
        codeErr === 'CLASSROOM_NOT_FOUND'
          ? 404
          : codeErr === 'CLASSROOM_DUPLICATE_ANSWER'
            ? 409
            : 400;
      res.status(status).json({
        ok: false,
        code: codeErr,
        error: codeErr,
        message: formatThaiApiError(codeErr),
      });
    }
  });

  app.get('/api/classroom/export', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const code = String(req.query?.code || '').replace(/\D/g, '').slice(0, 6);
    if (code.length !== 6) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_CLASSROOM_CODE',
        error: 'Invalid 6-digit classroom code',
        message: formatThaiApiError('INVALID_CLASSROOM_CODE'),
      });
      return;
    }
    const room = db.getClassroom(code);
    if (!room) {
      res.status(404).json({
        ok: false,
        code: 'CLASSROOM_NOT_FOUND',
        error: 'Classroom not found',
        message: formatThaiApiError('CLASSROOM_NOT_FOUND'),
      });
      return;
    }
    if (room.hostUid !== ctx.player.uid && ctx.verified.uid !== config.superAdminUid) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_CLASSROOM_HOST',
        error: 'Only classroom host can export scores',
        message: formatThaiApiError('FORBIDDEN_CLASSROOM_HOST'),
      });
      return;
    }
    const rows = [
      ['ลำดับ', 'ชื่อนักเรียน', 'ตอบถูก', 'จำนวนข้อที่ตอบ', 'คะแนนรวม', 'ร้อยละ'],
      ...room.participants.map((p, idx) => {
        const pct = Math.round((Number(p.correct || 0) / Math.max(1, room.questionCount)) * 100);
        return [
          String(idx + 1),
          escapeCsvCell(p.name),
          String(p.correct || 0),
          String(p.answered || 0),
          String(p.score || 0),
          `${pct}%`,
        ];
      }),
    ];
    const csvWithBom = `\uFEFF${rows.map((r) => r.join(',')).join('\r\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="thai-history-classroom-${room.code}.csv"`);
    res.status(200).send(csvWithBom);
  });

  app.post('/api/coop-chronicle/create', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const party = db.createCoopPartyTx(ctx.player.uid, {
        missionId: req.body?.missionId,
        role: req.body?.role,
        displayName: req.body?.displayName || ctx.player.displayName,
      });
      res.status(201).json({
        ok: true,
        party,
        message: `สร้างปาร์ตี้คู่หูต่างสายสำเร็จ รหัส ${party.code}`,
      });
    } catch (err) {
      const codeErr = err?.message || 'INTERNAL_ERROR';
      res.status(400).json({
        ok: false,
        code: codeErr,
        error: 'Could not create co-op party',
        message: formatThaiApiError(codeErr),
      });
    }
  });

  app.post('/api/coop-chronicle/join', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const party = db.joinCoopPartyTx(ctx.player.uid, {
        code: req.body?.code,
        displayName: req.body?.displayName || ctx.player.displayName,
      });
      const wsPayload = {
        type: 'coop_chronicle_update',
        event: 'partner_joined',
        code: party.code,
        party,
        ts: Date.now(),
      };
      if (party.hostUid) gameLoop.sendToUid(party.hostUid, wsPayload);
      if (party.partnerUid) gameLoop.sendToUid(party.partnerUid, wsPayload);
      res.status(200).json({
        ok: true,
        party,
        message: `เข้าร่วมปาร์ตี้คู่หู ${party.code} เรียบร้อยแล้ว`,
      });
    } catch (err) {
      const codeErr = err?.message || 'COOP_PARTY_NOT_FOUND';
      const status = codeErr === 'COOP_PARTY_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code: codeErr,
        error: 'Could not join co-op party',
        message: formatThaiApiError(codeErr),
      });
    }
  });

  app.get('/api/coop-chronicle/state', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    const party = db.getCoopParty(req.query?.code);
    if (!party) {
      res.status(404).json({
        ok: false,
        code: 'COOP_PARTY_NOT_FOUND',
        error: 'Co-op party not found',
        message: formatThaiApiError('COOP_PARTY_NOT_FOUND'),
      });
      return;
    }
    if (party.hostUid !== ctx.player.uid && party.partnerUid !== ctx.player.uid) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_COOP_MEMBER',
        error: 'Not a member of this co-op party',
        message: formatThaiApiError('FORBIDDEN_COOP_MEMBER'),
      });
      return;
    }
    res.status(200).json({ ok: true, party });
  });

  app.post('/api/coop-chronicle/action', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const party = db.submitCoopActionTx(ctx.player.uid, {
        code: req.body?.code,
        role: req.body?.role,
        stageIndex: req.body?.stageIndex,
        direction: req.body?.direction,
        choiceIndex: req.body?.choiceIndex,
        action: req.body?.action,
      });
      if (party.completed) {
        if (party.hostUid) gameLoop.syncPlayerState(party.hostUid);
        if (party.partnerUid) gameLoop.syncPlayerState(party.partnerUid);
      }
      const wsPayload = {
        type: 'coop_chronicle_update',
        event: party.completed ? 'mission_completed' : 'action_recorded',
        code: party.code,
        party,
        ts: Date.now(),
      };
      if (party.hostUid) gameLoop.sendToUid(party.hostUid, wsPayload);
      if (party.partnerUid) gameLoop.sendToUid(party.partnerUid, wsPayload);
      res.status(200).json({
        ok: true,
        party,
        message: party.completed
          ? 'ภารกิจคู่หูต่างสายสำเร็จ 100%! ได้รับค่าประสบการณ์แล้ว'
          : 'บันทึกการประสานงานของคู่หูเรียบร้อยแล้ว',
      });
    } catch (err) {
      const codeErr = err?.message || 'INTERNAL_ERROR';
      const status =
        codeErr === 'COOP_PARTY_NOT_FOUND'
          ? 404
          : (codeErr === 'FORBIDDEN_COOP_MEMBER' || codeErr === 'ROLE_MISMATCH' ? 403 : 400);
      res.status(status).json({
        ok: false,
        code: codeErr,
        error: codeErr,
        message: formatThaiApiError(codeErr),
      });
    }
  });

  // ===== SERVER-AUTHORITATIVE REDEEM CODES (ZERO PAY-TO-WIN) =====
  app.post('/api/redeem', async (req, res) => {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    try {
      const reward = db.redeemCodeTx(ctx.player.uid, req.body?.code);
      const updatedPlayer = gameLoop.syncPlayerState(ctx.player.uid);
      const inventory = db.getInventory(ctx.player.uid);
      if (reward.rewardGold > 0) {
        gameLoop.sendToUid(ctx.player.uid, {
          type: 'economy_update',
          reason: 'redeem_bonus',
          gold: updatedPlayer.gold,
          delta: reward.rewardGold,
          code: reward.code,
        });
      }
      res.status(200).json({
        ok: true,
        reward,
        player: updatedPlayer,
        inventory,
        message: `แลกรับโค้ด ${reward.code} สำเร็จ! ได้รับ ${reward.title}`,
      });
    } catch (err) {
      const codeErr = err?.message || 'REDEEM_FAILED';
      const status = codeErr === 'REDEEM_CODE_NOT_FOUND' ? 404 : 400;
      res.status(status).json({
        ok: false,
        code: codeErr,
        error: 'Redeem code rejected',
        message: formatThaiApiError(codeErr),
      });
    }
  });

  // ===== SUPER ADMIN SERVER-LEVEL CONTROLS (STRICTLY rlruYYwU5ZMJiVQYBv61oT87wPo1) =====
  app.get('/api/admin/overview', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const loopMetrics = gameLoop.getHealthMetrics();
    const dbStats = db.getStats();
    const onlinePlayersList = gameLoop.getOnlinePlayersDetailed();
    const redeemCodes = db.listRedeemCodes(50);
    res.status(200).json({
      ok: true,
      uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      metrics: {
        ...loopMetrics,
        ...dbStats,
        smtpConfigured: Boolean(smtpTransport),
      },
      onlinePlayersList,
      redeemCodes,
    });
  });

  app.post('/api/admin/broadcast', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    try {
      const result = gameLoop.broadcastAdminAnnouncement({
        message: req.body?.message,
        severity: req.body?.severity,
        adminUid: ctx.verified.uid,
      });
      res.status(200).json({
        ok: true,
        ...result,
        message: `ส่งประกาศสดไปยังผู้เล่นออนไลน์ ${Number(result.recipients || 0)} คนเรียบร้อยแล้ว`,
      });
    } catch (err) {
      const errCode = err?.message || 'BROADCAST_FAILED';
      res.status(400).json({
        ok: false,
        code: errCode,
        error: 'Invalid broadcast message',
        message: formatThaiApiError(errCode, 'ข้อความประกาศไม่ถูกต้อง กรุณากรอกข้อความก่อนส่งครับ'),
      });
    }
  });

  app.post('/api/admin/redeem/create', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    try {
      const redeemCode = db.createRedeemCodeTx(ctx.verified.uid, req.body || {});
      res.status(201).json({
        ok: true,
        redeemCode,
        message: `สร้างโค้ดกิจกรรม ${redeemCode.code} สำเร็จแล้ว`,
      });
      recordEvent('info', 'admin', `ผู้ดูแลสูงสุดสร้างโค้ดกิจกรรม ${redeemCode.code} (${redeemCode.title})`);
    } catch (err) {
      const errCode = err?.message || 'CREATE_REDEEM_FAILED';
      res.status(400).json({
        ok: false,
        code: errCode,
        error: 'Could not create redeem code',
        message: formatThaiApiError(errCode, 'ไม่สามารถสร้างโค้ดกิจกรรมได้ กรุณาตรวจสอบข้อมูลอีกครั้งครับ'),
      });
    }
  });

  // ===== v31.3.0 ONE-CLICK SUPER ADMIN OPS (SELF-CHECK, BACKUP, LOGS, PLAYERS, KICK/BAN/UNBAN, SMTP TEST) =====
  app.get('/api/admin/self-check', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;

    let dbCheck = { ok: false, label: 'ฐานข้อมูล SQLite', statusThai: 'มีปัญหา', detailThai: 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้' };
    try {
      const pingRes = db.ping();
      const dbStats = db.getStats();
      dbCheck = {
        ok: Boolean(pingRes.ok),
        label: 'ฐานข้อมูล SQLite',
        statusThai: pingRes.ok ? 'ปกติ' : 'มีปัญหา',
        detailThai: `ตอบสนองใน ${pingRes.latencyMs} มิลลิวินาที | ผู้เล่น ${dbStats.totalRegisteredPlayers} บัญชี | เซฟ ${dbStats.totalSaves} รายการ | กิลด์ ${dbStats.totalGuilds} กิลด์`,
        latencyMs: pingRes.latencyMs,
      };
    } catch {
      recordEvent('error', 'self_check', 'ตรวจสุขภาพฐานข้อมูล SQLite ไม่ผ่าน');
    }

    const loopMetrics = gameLoop.getHealthMetrics();
    const wsCheck = {
      ok: true,
      label: 'ระบบออนไลน์เรียลไทม์ (WebSocket)',
      statusThai: 'ปกติ',
      detailThai: `ผู้เล่นออนไลน์ ${loopMetrics.onlinePlayers} คน | เชื่อมต่อ ${loopMetrics.totalConnections}/${config.maxConnections} ช่อง | ห้องที่เปิดอยู่ ${loopMetrics.activeRooms} ห้อง`,
      onlinePlayers: loopMetrics.onlinePlayers,
      totalConnections: loopMetrics.totalConnections,
      maxConnections: config.maxConnections,
    };

    const smtpConfigured = Boolean(smtpTransport || onSmtpTestHook);
    let smtpOk = false;
    let smtpStatusThai = 'ยังไม่ได้ตั้งค่า';
    let smtpDetailThai = 'ยังไม่ได้ตั้งค่า Gmail SMTP (ใช้เมนู easy_menu.sh ข้อ 2 เพื่อเปิดส่งรหัส OTP ทางอีเมล)';
    if (smtpConfigured) {
      if (onSmtpTestHook || !smtpTransport) {
        smtpOk = true;
        smtpStatusThai = 'พร้อมใช้งาน';
        smtpDetailThai = 'ระบบส่งอีเมล SMTP พร้อมใช้งาน (โหมดทดสอบ)';
      } else {
        try {
          await Promise.race([
            smtpTransport.verify(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP_VERIFY_TIMEOUT')), 4000)),
          ]);
          smtpOk = true;
          smtpStatusThai = 'พร้อมใช้งาน';
          smtpDetailThai = `เชื่อมต่อเซิร์ฟเวอร์อีเมล ${config.smtp.host}:${config.smtp.port} สำเร็จ`;
        } catch {
          smtpOk = false;
          smtpStatusThai = 'เชื่อมต่อไม่ได้';
          smtpDetailThai = `ตั้งค่า SMTP (${config.smtp.host}) ไว้แล้ว แต่เชื่อมต่อไม่สำเร็จ กรุณาตรวจสอบรหัสผ่านแอป 16 หลัก`;
        }
      }
    }
    const smtpCheck = {
      ok: smtpOk,
      configured: smtpConfigured,
      label: 'ระบบส่งอีเมล Gmail OTP (SMTP)',
      statusThai: smtpStatusThai,
      detailThai: smtpDetailThai,
    };

    const keyFileExists = Boolean(config.firebaseServiceAccountPath && fs.existsSync(config.firebaseServiceAccountPath));
    const firebaseOk = Boolean(keyFileExists || config.devAuthBypass);
    const firebaseCheck = {
      ok: firebaseOk,
      label: 'กุญแจยืนยันตัวตน Firebase Admin',
      statusThai: keyFileExists ? 'ปกติ' : (config.devAuthBypass ? 'โหมดทดสอบ' : 'ไม่พบไฟล์กุญแจ'),
      detailThai: keyFileExists
        ? `พบไฟล์กุญแจ Firebase Admin ของโปรเจกต์ ${config.firebaseProjectId} พร้อมใช้งาน`
        : (config.devAuthBypass
          ? 'ทำงานในโหมดทดสอบภายในเครื่อง (DEV_AUTH_BYPASS)'
          : 'ยังไม่พบไฟล์ FIREBASE_SERVICE_ACCOUNT_PATH กรุณาวางไฟล์ service-account.json ในโฟลเดอร์ secrets/'),
    };

    const mem = process.memoryUsage();
    const rssMb = Math.round((mem.rss / (1024 * 1024)) * 10) / 10;
    const heapMb = Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10;
    const memOk = rssMb < 1024;
    const memoryCheck = {
      ok: memOk,
      label: 'หน่วยความจำเซิร์ฟเวอร์ (RAM)',
      statusThai: memOk ? 'ปกติ' : 'ใช้งานสูง',
      detailThai: `ใช้หน่วยความจำรวม ${rssMb} MB (Heap ${heapMb} MB) | เปิดต่อเนื่อง ${Math.floor((Date.now() - startedAt) / 1000)} วินาที`,
      rssMb,
      heapMb,
    };

    const coreHealthy = dbCheck.ok && wsCheck.ok && firebaseCheck.ok && memoryCheck.ok;
    const overallStatus = coreHealthy && smtpCheck.ok ? 'healthy' : (coreHealthy ? 'warning' : 'degraded');
    const summaryThai = overallStatus === 'healthy'
      ? 'ระบบทั้งหมดทำงานปกติ 100% (ฐานข้อมูล, ออนไลน์เรียลไทม์, อีเมล OTP, Firebase และหน่วยความจำพร้อมใช้งาน)'
      : (coreHealthy
        ? 'ระบบเกมหลักทำงานปกติ 100% แต่ยังไม่ได้ตั้งค่าหรือเชื่อมต่อระบบส่งอีเมล Gmail OTP (SMTP)'
        : 'พบจุดที่ต้องตรวจสอบบนเซิร์ฟเวอร์ กรุณาดูรายละเอียดแต่ละรายการด้านล่างครับ');

    recordEvent('info', 'self_check', `ผู้ดูแลสูงสุดสั่งตรวจสุขภาพระบบทั้งหมด: ${summaryThai}`);

    res.status(200).json({
      ok: true,
      version: SERVER_VERSION,
      overallStatus,
      checkedAt: Date.now(),
      summaryThai,
      message: summaryThai,
      checks: {
        database: dbCheck,
        websocket: wsCheck,
        smtp: smtpCheck,
        firebaseAuth: firebaseCheck,
        memory: memoryCheck,
      },
    });
  });

  app.post('/api/admin/backup', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    try {
      const backup = await db.createBackup(config.backupDir);
      backupManager.recordManualBackup(backup);
      const msg = `สำรองฐานข้อมูลเกมสำเร็จแล้ว! ชื่อไฟล์ ${backup.filename} ขนาด ${backup.sizeKb} KB`;
      recordEvent('info', 'backup', msg);
      res.status(200).json({
        ok: true,
        backup,
        backupStatus: backupManager.getHealthSummary(),
        message: msg,
      });
    } catch {
      recordEvent('error', 'backup', 'ไม่สามารถสำรองฐานข้อมูล SQLite ได้');
      res.status(500).json({
        ok: false,
        code: 'BACKUP_FAILED',
        error: 'Database backup failed',
        message: formatThaiApiError('BACKUP_FAILED'),
      });
    }
  });

  app.get('/api/admin/backups', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const status = backupManager.getHealthSummary();
    const conflicts = backupManager.listConflictArchives(30);
    res.status(200).json({
      ok: true,
      backupStatus: status,
      conflicts,
      message: `คลังสำรองรายชั่วโมง ${status.hourlyCount} ไฟล์ รายวัน ${status.dailyCount} ไฟล์ เซฟชนกัน ${status.conflictArchiveCount} ไฟล์`,
    });
  });

  app.post('/api/admin/backups/run', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const tier = String(req.body?.tier || 'hourly').trim().toLowerCase() === 'daily' ? 'daily' : 'hourly';
    try {
      const backup = tier === 'daily'
        ? await backupManager.runDailyBackup()
        : await backupManager.runHourlyBackup();
      res.status(200).json({
        ok: true,
        backup,
        backupStatus: backupManager.getHealthSummary(),
        message: `สำรองฐานข้อมูลรอบ${tier === 'daily' ? 'รายวัน' : 'รายชั่วโมง'}สำเร็จ (${backup.filename})`,
      });
    } catch {
      res.status(500).json({
        ok: false,
        code: 'BACKUP_FAILED',
        error: 'Tiered backup failed',
        message: formatThaiApiError('BACKUP_FAILED'),
      });
    }
  });

  app.get('/api/admin/bug-reports', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const limit = Number.parseInt(String(req.query?.limit || '50'), 10) || 50;
    const reports = db.listBugReports(limit);
    res.status(200).json({
      ok: true,
      count: reports.length,
      reports,
    });
  });

  app.get('/api/admin/logs', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const logs = eventRingBuffer.slice().reverse();
    res.status(200).json({
      ok: true,
      count: logs.length,
      maxEntries: MAX_RING_LOGS,
      logs,
      message: `ดึงบันทึกเหตุการณ์และข้อผิดพลาดล่าสุด ${logs.length} รายการเรียบร้อยแล้ว`,
    });
  });

  app.get('/api/admin/players', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const search = String(req.query?.search || req.query?.q || '').trim().slice(0, 64);
    const limit = Number.parseInt(String(req.query?.limit || '100'), 10) || 100;
    const rows = db.listPlayers({ search, limit });
    const players = rows.map((p) => ({
      ...p,
      online: gameLoop.isPlayerOnline(p.uid),
      isSuperAdmin: p.uid === config.superAdminUid,
    }));
    const onlineCount = players.filter((p) => p.online).length;
    const bannedCount = players.filter((p) => p.banned).length;
    res.status(200).json({
      ok: true,
      total: players.length,
      onlineCount,
      bannedCount,
      players,
      message: `พบผู้เล่นทั้งหมด ${players.length} บัญชี (กำลังออนไลน์ ${onlineCount} คน, ถูกแบน ${bannedCount} บัญชี)`,
    });
  });

  app.post('/api/admin/player/action', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;

    const targetUid = String(req.body?.uid || '').trim().slice(0, 128);
    const action = String(req.body?.action || '').trim().toLowerCase();
    const reason = String(req.body?.reason || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 200);

    if (!targetUid) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_UID',
        error: 'Target UID is required',
        message: formatThaiApiError('INVALID_UID'),
      });
      return;
    }

    if (!['kick', 'ban', 'unban'].includes(action)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_PLAYER_ACTION',
        error: 'Unsupported player action',
        message: formatThaiApiError('INVALID_PLAYER_ACTION'),
      });
      return;
    }

    if (targetUid === config.superAdminUid && (action === 'kick' || action === 'ban')) {
      recordEvent('warn', 'moderation', 'ระบบป้องกันไม่ให้เตะหรือแบนบัญชีผู้ดูแลสูงสุด (Super Admin)');
      res.status(400).json({
        ok: false,
        code: 'CANNOT_TARGET_SUPER_ADMIN',
        error: 'Cannot kick or ban Super Admin account',
        message: formatThaiApiError('CANNOT_TARGET_SUPER_ADMIN'),
      });
      return;
    }

    const targetPlayer = db.getPlayer(targetUid);
    const targetLabel = targetPlayer ? `${targetPlayer.displayName} (${targetUid})` : targetUid;

    if (action === 'kick') {
      const kickReason = reason || 'ถูกผู้ดูแลระบบเชิญออกจากห้องออนไลน์';
      const kickRes = gameLoop.kickPlayer(targetUid, kickReason);
      const msg = kickRes.wasOnline
        ? `เตะผู้เล่น ${targetLabel} ออกจากห้องออนไลน์เรียบร้อยแล้ว (${kickRes.kickedConnections} การเชื่อมต่อ)`
        : `ผู้เล่น ${targetLabel} ไม่ได้ออนไลน์อยู่ในขณะนี้`;
      recordEvent('info', 'moderation', msg);
      res.status(200).json({
        ok: true,
        action: 'kick',
        uid: targetUid,
        kickedConnections: kickRes.kickedConnections,
        wasOnline: kickRes.wasOnline,
        message: msg,
      });
      return;
    }

    if (action === 'ban') {
      const banReason = reason || 'ละเมิดกติกาชุมชน';
      const banRecord = db.banPlayer(targetUid, banReason, ctx.verified.uid);
      const kickRes = gameLoop.kickPlayer(targetUid, `บัญชีถูกระงับการใช้งาน: ${banReason}`);
      const msg = `ระงับบัญชี (แบน) ผู้เล่น ${targetLabel} เรียบร้อยแล้ว เหตุผล: ${banReason}`;
      recordEvent('warn', 'moderation', msg);
      res.status(200).json({
        ok: true,
        action: 'ban',
        uid: targetUid,
        ban: banRecord,
        kickedConnections: kickRes.kickedConnections,
        message: msg,
      });
      return;
    }

    const unbanRes = db.unbanPlayer(targetUid);
    const msg = unbanRes.unbanned
      ? `ปลดแบนบัญชีผู้เล่น ${targetLabel} เรียบร้อยแล้ว ผู้เล่นสามารถกลับมาเข้าเกมได้ทันที`
      : `บัญชี ${targetLabel} ไม่ได้อยู่ในรายการแบนครับ`;
    recordEvent('info', 'moderation', msg);
    res.status(200).json({
      ok: true,
      action: 'unban',
      uid: targetUid,
      unbanned: unbanRes.unbanned,
      message: msg,
    });
  });

  app.post('/api/admin/smtp/test', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;

    const toEmail = String(req.body?.toEmail || '').trim().toLowerCase();
    if (!toEmail || toEmail.length > 160 || /[\r\n]/.test(toEmail) || !EMAIL_RE.test(toEmail)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_EMAIL',
        error: 'Invalid destination email address',
        message: formatThaiApiError('INVALID_EMAIL'),
      });
      return;
    }

    if (onSmtpTestHook) {
      try {
        await onSmtpTestHook({ toEmail, adminUid: ctx.verified.uid });
        const msg = `ส่งอีเมลทดสอบระบบ Gmail OTP ไปยัง ${toEmail} สำเร็จแล้วครับ`;
        recordEvent('info', 'smtp', msg);
        res.status(200).json({ ok: true, toEmail, deliveryStatus: 'sent', message: msg });
        return;
      } catch {
        recordEvent('error', 'smtp', `ทดสอบส่งอีเมลไปยัง ${toEmail} ไม่สำเร็จ`);
        res.status(502).json({
          ok: false,
          code: 'SMTP_TEST_FAILED',
          error: 'SMTP test failed',
          message: formatThaiApiError('SMTP_TEST_FAILED'),
        });
        return;
      }
    }

    if (!smtpTransport) {
      recordEvent('warn', 'smtp', 'ผู้ดูแลสั่งทดสอบส่งอีเมล แต่เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า SMTP');
      res.status(400).json({
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error: 'SMTP is not configured on this server',
        message: formatThaiApiError('SMTP_NOT_CONFIGURED'),
      });
      return;
    }

    try {
      await smtpTransport.sendMail({
        from: config.smtp.from,
        to: toEmail,
        subject: `ทดสอบระบบส่งอีเมล Gmail OTP - THAI HISTORY LIFE THROUGH TIME (v${SERVER_VERSION})`,
        text:
          `สวัสดีครับ\n\nนี่คืออีเมลทดสอบจากศูนย์บัญชาการ Super Admin ของเกม THAI HISTORY - LIFE THROUGH TIME (v${SERVER_VERSION})\n` +
          'หากคุณได้รับอีเมลนี้ แสดงว่าระบบส่งรหัสยืนยันตัวตน Gmail OTP 6 หลักทำงานสมบูรณ์ 100% ครับ\n',
      });
      const msg = `ส่งอีเมลทดสอบระบบ Gmail OTP ไปยัง ${toEmail} สำเร็จแล้วครับ กรุณาตรวจสอบกล่องจดหมายของคุณ`;
      recordEvent('info', 'smtp', msg);
      res.status(200).json({
        ok: true,
        toEmail,
        deliveryStatus: 'sent',
        message: msg,
      });
    } catch {
      recordEvent('error', 'smtp', `ส่งอีเมลทดสอบ Gmail OTP ไปยัง ${toEmail} ไม่สำเร็จ`);
      res.status(502).json({
        ok: false,
        code: 'SMTP_TEST_FAILED',
        error: 'Failed to send test email via SMTP',
        message: formatThaiApiError('SMTP_TEST_FAILED'),
      });
    }
  });

  app.post('/api/admin/world-event/trigger', async (req, res) => {
    const ctx = await requireSuperAdmin(req, res);
    if (!ctx) return;
    const ev = gameLoop.triggerWorldEvent(String(req.body?.eventKey || '').trim());
    recordEvent('info', 'admin', `ผู้ดูแลสูงสุดเปิดกิจกรรมโลกประวัติศาสตร์: ${ev.title}`);
    res.status(200).json({
      ok: true,
      event: ev,
      message: `เปิดกิจกรรมโลกประวัติศาสตร์ "${ev.title}" ทั่วเซิร์ฟเวอร์เรียบร้อยแล้วครับ`,
    });
  });

  app.use((err, _req, res, _next) => {
    if (err && err.message === 'Origin not allowed by CORS') {
      recordEvent('warn', 'cors', 'ปฏิเสธคำขอจากโดเมนที่ไม่ได้รับอนุญาต');
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ORIGIN',
        error: 'Forbidden origin',
        message: formatThaiApiError('FORBIDDEN_ORIGIN'),
      });
      return;
    }
    recordEvent('error', 'server', `เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์: ${err?.message || 'unknown'}`);
    res.status(500).json({
      ok: false,
      code: 'INTERNAL_ERROR',
      error: 'Internal server error',
      message: formatThaiApiError('INTERNAL_ERROR'),
    });
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
    perMessageDeflate: {
      zlibDeflateOptions: { level: 3 },
      serverNoContextTakeover: true,
      clientNoContextTakeover: true,
      concurrencyLimit: 10,
      threshold: 512,
    },
  });

  httpServer.on('upgrade', (req, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    if (pathname !== '/ws') {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    const origin = req.headers.origin;
    if (origin && !isOriginAllowed(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    socket.on('error', () => {
      try {
        socket.destroy();
      } catch {
        // ignore
      }
    });

    if (typeof gameLoop.pruneClosedConnections === 'function') {
      gameLoop.pruneClosedConnections();
    }

    if (gameLoop.getTotalConnections() >= config.maxConnections) {
      socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n');
      socket.destroy();
      return;
    }

    // Cap per-message compression to the first maxCompressedClients connections so CPU stays cool
    const allowCompression = activeCompressedClients < maxCompressedClients;
    if (!allowCompression && req.headers['sec-websocket-extensions']) {
      delete req.headers['sec-websocket-extensions'];
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      if (allowCompression && activeCompressedClients < maxCompressedClients) {
        ws._useCompression = true;
        activeCompressedClients += 1;
        let released = false;
        const releaseCompressionSlot = () => {
          if (released) return;
          released = true;
          activeCompressedClients = Math.max(0, activeCompressedClients - 1);
        };
        ws.once('close', releaseCompressionSlot);
        ws.once('error', releaseCompressionSlot);
      } else {
        ws._useCompression = false;
      }
      gameLoop.handleConnection(ws, req);
    });
  });

  let closed = false;

  async function start() {
    await new Promise((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(config.port, config.host, () => {
        httpServer.off('error', reject);
        resolve();
      });
    });
    const addr = httpServer.address();
    return {
      host: typeof addr === 'object' && addr ? addr.address : config.host,
      port: typeof addr === 'object' && addr ? addr.port : config.port,
    };
  }

  async function stop() {
    if (closed) return;
    closed = true;

    clearInterval(otpCleanupTimer);
    backupManager.stop();
    gameLoop.shutdown();

    await new Promise((resolve) => {
      wss.close(() => resolve());
    });

    await new Promise((resolve) => {
      httpServer.close(() => resolve());
    });

    db.close();
  }

  return {
    config,
    db,
    gameLoop,
    backupManager,
    httpServer,
    start,
    stop,
  };
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const server = createGameServer();

  server
    .start()
    .then(({ host, port }) => {
      console.log(`thai-history-game-server listening on ${host}:${port}`);
    })
    .catch((err) => {
      console.error('Failed to start game server:', err.message);
      process.exitCode = 1;
    });

  let shuttingDown = false;
  const handleSignal = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down gracefully...`);
    try {
      await server.stop();
      process.exit(0);
    } catch {
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void handleSignal('SIGTERM'));
  process.on('SIGINT', () => void handleSignal('SIGINT'));
}

export default createGameServer;
