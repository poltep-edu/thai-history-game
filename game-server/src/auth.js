import fs from 'node:fs';
import { initializeApp, cert, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const DEV_UID_RE = /^[A-Za-z0-9_-]{3,64}$/;
const MAX_TOKEN_LENGTH = 8192;

function sanitizeDisplayName(raw, fallbackUid) {
  const cleaned = String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 32);
  if (cleaned.length > 0) return cleaned;
  return `Player_${String(fallbackUid || 'anon').slice(0, 8)}`;
}

export function extractBearerToken(req) {
  const header = req?.headers?.authorization;
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export function createAuthVerifier(config) {
  let firebaseAuth = null;

  function ensureFirebaseAuth() {
    if (firebaseAuth) return firebaseAuth;

    const appName = `thai-history-${config.firebaseProjectId}`;
    const existing = getApps().find((app) => app.name === appName);
    if (existing) {
      firebaseAuth = getAuth(existing);
      return firebaseAuth;
    }

    let credential;
    if (config.firebaseServiceAccountPath) {
      if (!fs.existsSync(config.firebaseServiceAccountPath)) {
        throw new Error('Firebase service account file not found at configured path');
      }
      const rawJson = fs.readFileSync(config.firebaseServiceAccountPath, 'utf8');
      const parsed = JSON.parse(rawJson);
      credential = cert(parsed);
    } else {
      credential = applicationDefault();
    }

    const app = initializeApp(
      {
        credential,
        projectId: config.firebaseProjectId,
      },
      appName
    );
    firebaseAuth = getAuth(app);
    return firebaseAuth;
  }

  async function verifyIdToken(rawToken) {
    if (typeof rawToken !== 'string') {
      throw new Error('Missing authentication token');
    }
    const token = rawToken.trim();
    if (!token || token.length > MAX_TOKEN_LENGTH) {
      throw new Error('Invalid authentication token');
    }

    if (config.devAuthBypass && !config.isProduction) {
      if (!token.startsWith('dev:')) {
        throw new Error('Dev bypass mode expects token formatted as dev:<uid>:<displayName>');
      }
      const parts = token.split(':');
      const uid = String(parts[1] || '').trim();
      if (!DEV_UID_RE.test(uid)) {
        throw new Error('Invalid dev test UID');
      }
      let rawDevName = parts.slice(2).join(':');
      try {
        rawDevName = decodeURIComponent(rawDevName);
      } catch {
        // Keep raw string if not percent-encoded
      }
      const displayName = sanitizeDisplayName(rawDevName, uid);
      return {
        uid,
        displayName,
        isDevBypass: true,
      };
    }

    const auth = ensureFirebaseAuth();
    const decoded = await auth.verifyIdToken(token, true);
    if (!decoded || typeof decoded.uid !== 'string' || decoded.uid.length === 0) {
      throw new Error('Verified token did not contain a valid UID');
    }

    return {
      uid: decoded.uid,
      displayName: sanitizeDisplayName(decoded.name, decoded.uid),
      isDevBypass: false,
    };
  }

  async function resetUserPasswordByEmail(rawEmail, newPassword) {
    const email = String(rawEmail || '').trim().toLowerCase();
    const pass = String(newPassword || '');
    if (!email || !email.includes('@')) {
      throw new Error('INVALID_EMAIL');
    }
    if (pass.length < 6 || pass.length > 128) {
      throw new Error('WEAK_PASSWORD');
    }
    if (config.devAuthBypass && !config.isProduction) {
      return {
        ok: true,
        email,
        uid: `dev_reset_${email.replace(/[^a-z0-9]/g, '_').slice(0, 24)}`,
        isDevBypass: true,
      };
    }
    const auth = ensureFirebaseAuth();
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
    } catch (err) {
      if (err && (err.code === 'auth/user-not-found' || String(err.message || '').includes('user-not-found'))) {
        throw new Error('ACCOUNT_NOT_FOUND');
      }
      throw err;
    }
    await auth.updateUser(userRecord.uid, { password: pass });
    return {
      ok: true,
      email,
      uid: userRecord.uid,
      isDevBypass: false,
    };
  }

  return {
    verifyIdToken,
    extractBearerToken,
    resetUserPasswordByEmail,
  };
}

export default createAuthVerifier;
