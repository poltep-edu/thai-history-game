import crypto from 'node:crypto';
import http from 'node:http';
import { pathToFileURL, URL } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import nodemailer from 'nodemailer';
import { WebSocketServer } from 'ws';
import { loadConfig } from './config.js';
import { createAuthVerifier } from './auth.js';
import { createDatabase } from './db.js';
import { createGameLoop } from './game_loop.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_CODE_RE = /^\d{6}$/;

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
    FORBIDDEN_ORIGIN: 'ไม่อนุญาตให้เชื่อมต่อจากโดเมนนี้ครับ',
    INTERNAL_ERROR: 'เซิร์ฟเวอร์ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้งครับ',
  };
  return map[code] || fallbackThai || 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ';
}

export function createGameServer(overrides = {}) {
  const baseConfig = loadConfig();
  const config = Object.freeze({ ...baseConfig, ...overrides });
  const onOtpSentHook = typeof overrides.onOtpSent === 'function' ? overrides.onOtpSent : null;

  const db = createDatabase(config.dbPath);
  const auth = createAuthVerifier(config);
  const gameLoop = createGameLoop({ db, config, auth });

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
      const player = db.getOrCreatePlayer(verified.uid, verified.displayName);
      return { verified, player };
    } catch {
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
    res.status(200).json({
      status: 'ok',
      service: 'thai-history-game-server',
      version: '31.2.0',
      uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      onlinePlayers: loopMetrics.onlinePlayers,
      totalConnections: loopMetrics.totalConnections,
      activeRooms: loopMetrics.activeRooms,
      activeParties: loopMetrics.activeParties,
      totalRegisteredPlayers: dbStats.totalRegisteredPlayers,
      openMarketListings: dbStats.openMarketListings,
      totalSaves: dbStats.totalSaves,
      totalGuilds: dbStats.totalGuilds,
      smtpConfigured: Boolean(smtpTransport),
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
      });
    } catch (err) {
      const code = err?.message || 'SAVE_FAILED';
      const status = code === 'SAVE_PAYLOAD_TOO_LARGE' ? 413 : 400;
      res.status(status).json({
        ok: false,
        code,
        error: 'Could not persist player save',
        message: formatThaiApiError(code, 'ไม่สามารถบันทึกเซฟขึ้นเซิร์ฟเวอร์ได้ในขณะนี้ครับ'),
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

  app.use((err, _req, res, _next) => {
    if (err && err.message === 'Origin not allowed by CORS') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ORIGIN',
        error: 'Forbidden origin',
        message: formatThaiApiError('FORBIDDEN_ORIGIN'),
      });
      return;
    }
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

    if (gameLoop.getTotalConnections() >= config.maxConnections) {
      socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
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
