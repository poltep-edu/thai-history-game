import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');

function parsePositiveInt(raw, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const parsed = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

function parseAllowedOrigins(raw) {
  const source = typeof raw === 'string' && raw.trim().length > 0
    ? raw
    : 'https://poltep-edu.github.io';
  const origins = source
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0 && entry !== '*');
  return origins.length > 0 ? origins : ['https://poltep-edu.github.io'];
}

export function loadConfig(env = process.env) {
  const nodeEnv = String(env.NODE_ENV || 'development').trim().toLowerCase();
  const isProduction = nodeEnv === 'production';

  const port = parsePositiveInt(env.PORT, 8080, { min: 0, max: 65535 });
  const host = String(env.HOST || '0.0.0.0').trim() || '0.0.0.0';
  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  const firebaseProjectId = String(env.FIREBASE_PROJECT_ID || 'thai-history-game-b7bda').trim() || 'thai-history-game-b7bda';

  const rawServiceAccount = String(
    env.FIREBASE_SERVICE_ACCOUNT_PATH || env.GOOGLE_APPLICATION_CREDENTIALS || ''
  ).trim();
  const firebaseServiceAccountPath = rawServiceAccount
    ? path.resolve(SERVER_ROOT, rawServiceAccount)
    : '';

  const rawDbPath = String(env.DB_PATH || './data/game.sqlite').trim() || './data/game.sqlite';
  const dbPath = rawDbPath === ':memory:' ? ':memory:' : path.resolve(SERVER_ROOT, rawDbPath);
  const rawBackupDir = String(env.BACKUP_DIR || './backups').trim() || './backups';
  const backupDir = path.resolve(SERVER_ROOT, rawBackupDir);

  const rateLimitMsgMs = parsePositiveInt(env.RATE_LIMIT_MSG_MS, 1500, { min: 200, max: 60000 });
  const maxConnections = parsePositiveInt(env.MAX_CONNECTIONS, 500, { min: 10, max: 2000 });
  const wsHeartbeatMs = parsePositiveInt(env.WS_HEARTBEAT_MS, 30000, { min: 5000, max: 120000 });

  const smtpHost = String(env.SMTP_HOST || '').trim();
  const smtpPort = parsePositiveInt(env.SMTP_PORT, 587, { min: 1, max: 65535 });
  const smtpSecure = String(env.SMTP_SECURE || 'false').trim().toLowerCase() === 'true';
  const smtpUser = String(env.SMTP_USER || '').trim();
  const smtpPass = String(env.SMTP_PASS || '').trim();
  const smtpFrom = String(env.SMTP_FROM || smtpUser || 'no-reply@thai-history-game.local').trim();
  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);

  const superAdminUid = 'rlruYYwU5ZMJiVQYBv61oT87wPo1';

  // Local test auth bypass is strictly disabled by default and never allowed in production.
  const devAuthBypass = !isProduction && String(env.DEV_AUTH_BYPASS || 'false').trim().toLowerCase() === 'true';

  return Object.freeze({
    nodeEnv,
    isProduction,
    port,
    host,
    allowedOrigins,
    firebaseProjectId,
    firebaseServiceAccountPath,
    dbPath,
    backupDir,
    rateLimitMsgMs,
    maxConnections,
    wsHeartbeatMs,
    smtp: Object.freeze({
      configured: smtpConfigured,
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      user: smtpUser,
      pass: smtpPass,
      from: smtpFrom,
    }),
    superAdminUid,
    devAuthBypass,
  });
}

export const config = loadConfig();
export default config;
