import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  getDailyChallengePublicQuestions,
  getQuestionById,
  gradeDailyAnswers,
  gradeQuestionAnswer,
  sanitizeQuestionForClient,
  selectQuestionsForArena,
} from './question_bank.js';

const STARTER_GOLD = 100;
const MAX_SAFE_GOLD = 1_000_000_000;
const MAX_SAFE_QTY = 100_000;
const MAX_SAVE_BYTES = 200 * 1024;
const MAX_GUILD_MEMBERS = 50;
const MAX_REDEEM_BONUS_GOLD = 500; // Strictly non-Pay-to-Win activity bonus cap
const REDEEM_CODE_RE = /^[A-Z0-9_-]{4,32}$/;

function nowMs() {
  return Date.now();
}

function assertSafePositiveInt(value, fieldName, max = MAX_SAFE_GOLD) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > max) {
    throw new Error(`Invalid ${fieldName}`);
  }
}

function assertSafeNonZeroInt(value, fieldName, maxAbs = MAX_SAFE_GOLD) {
  if (!Number.isSafeInteger(value) || value === 0 || Math.abs(value) > maxAbs) {
    throw new Error(`Invalid ${fieldName}`);
  }
}

function sanitizeText(raw, maxLen, fallback = '') {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function createDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('synchronous = NORMAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS players (
      uid TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      era_id TEXT NOT NULL DEFAULT 'sukhothai',
      city_id TEXT NOT NULL DEFAULT 'sukhothai_capital',
      room_id TEXT NOT NULL DEFAULT 'town_square',
      x INTEGER NOT NULL DEFAULT 50,
      y INTEGER NOT NULL DEFAULT 50,
      level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
      exp INTEGER NOT NULL DEFAULT 0 CHECK (exp >= 0),
      gold INTEGER NOT NULL DEFAULT ${STARTER_GOLD} CHECK (gold >= 0),
      civic_rep INTEGER NOT NULL DEFAULT 0 CHECK (civic_rep >= 0),
      encyclopedia_score INTEGER NOT NULL DEFAULT 0 CHECK (encyclopedia_score >= 0),
      location_hidden INTEGER NOT NULL DEFAULT 0 CHECK (location_hidden IN (0, 1)),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS player_saves (
      uid TEXT PRIMARY KEY,
      save_json TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
      era_id TEXT NOT NULL DEFAULT 'sukhothai',
      level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
      exp INTEGER NOT NULL DEFAULT 0 CHECK (exp >= 0),
      gold INTEGER NOT NULL DEFAULT ${STARTER_GOLD} CHECK (gold >= 0),
      civic_rep INTEGER NOT NULL DEFAULT 0 CHECK (civic_rep >= 0),
      encyclopedia_score INTEGER NOT NULL DEFAULT 0 CHECK (encyclopedia_score >= 0),
      device_label TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inventory (
      uid TEXT NOT NULL,
      item_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      qty INTEGER NOT NULL CHECK (qty >= 0),
      meta_json TEXT NOT NULL DEFAULT '{}',
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (uid, item_id),
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS market_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_uid TEXT NOT NULL,
      item_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      qty INTEGER NOT NULL CHECK (qty > 0),
      price_gold INTEGER NOT NULL CHECK (price_gold > 0),
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'sold', 'cancelled')),
      buyer_uid TEXT,
      created_at INTEGER NOT NULL,
      sold_at INTEGER,
      FOREIGN KEY (seller_uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS economy_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uid TEXT NOT NULL,
      delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
      reason TEXT NOT NULL,
      ref_id TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      room_key TEXT,
      uid TEXT NOT NULL,
      display_name TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS guilds (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      tag TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      era_id TEXT NOT NULL DEFAULT 'sukhothai',
      leader_uid TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (leader_uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS guild_members (
      guild_id TEXT NOT NULL,
      uid TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'officer', 'member')),
      joined_at INTEGER NOT NULL,
      PRIMARY KEY (guild_id, uid),
      FOREIGN KEY (guild_id) REFERENCES guilds(id) ON DELETE CASCADE,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS player_mail (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_uid TEXT NOT NULL,
      from_name TEXT NOT NULL,
      to_uid TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
      created_at INTEGER NOT NULL,
      read_at INTEGER,
      FOREIGN KEY (from_uid) REFERENCES players(uid) ON DELETE CASCADE,
      FOREIGN KEY (to_uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS email_otps (
      email TEXT PRIMARY KEY,
      otp_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
      request_count INTEGER NOT NULL DEFAULT 1 CHECK (request_count >= 1),
      window_started_at INTEGER NOT NULL,
      last_sent_at INTEGER NOT NULL,
      verified_at INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS redeem_codes (
      code TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      reward_type TEXT NOT NULL DEFAULT 'cosmetic' CHECK (reward_type IN ('title', 'cosmetic', 'bonus', 'sponsor_cosmetic')),
      reward_value TEXT NOT NULL DEFAULT '',
      reward_gold INTEGER NOT NULL DEFAULT 0 CHECK (reward_gold >= 0 AND reward_gold <= ${MAX_REDEEM_BONUS_GOLD}),
      item_id TEXT NOT NULL DEFAULT '',
      item_name TEXT NOT NULL DEFAULT '',
      max_uses INTEGER NOT NULL DEFAULT 100 CHECK (max_uses >= 1),
      used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
      expires_at INTEGER,
      created_by TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS redeem_claims (
      code TEXT NOT NULL,
      uid TEXT NOT NULL,
      claimed_at INTEGER NOT NULL,
      PRIMARY KEY (code, uid),
      FOREIGN KEY (code) REFERENCES redeem_codes(code) ON DELETE CASCADE,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS banned_users (
      uid TEXT PRIMARY KEY,
      reason TEXT NOT NULL DEFAULT 'ละเมิดกติกาชุมชน',
      banned_by TEXT NOT NULL,
      banned_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS player_friends (
      uid TEXT NOT NULL,
      friend_uid TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (uid, friend_uid),
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE,
      FOREIGN KEY (friend_uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS guild_quests (
      guild_id TEXT NOT NULL,
      week_key TEXT NOT NULL,
      quest_id TEXT NOT NULL,
      title TEXT NOT NULL,
      target_count INTEGER NOT NULL CHECK (target_count >= 1),
      progress_count INTEGER NOT NULL DEFAULT 0 CHECK (progress_count >= 0),
      reward_gold INTEGER NOT NULL DEFAULT 150,
      reward_civic_rep INTEGER NOT NULL DEFAULT 30,
      completed_at INTEGER,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (guild_id, week_key),
      FOREIGN KEY (guild_id) REFERENCES guilds(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS world_event_claims (
      event_cycle_id TEXT NOT NULL,
      uid TEXT NOT NULL,
      claimed_at INTEGER NOT NULL,
      PRIMARY KEY (event_cycle_id, uid),
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS daily_challenges (
      uid TEXT PRIMARY KEY,
      streak INTEGER NOT NULL DEFAULT 0 CHECK (streak >= 0),
      best_streak INTEGER NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
      total_score INTEGER NOT NULL DEFAULT 0 CHECK (total_score >= 0),
      last_date_key TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS daily_challenge_logs (
      uid TEXT NOT NULL,
      date_key TEXT NOT NULL,
      correct_count INTEGER NOT NULL CHECK (correct_count >= 0),
      total_questions INTEGER NOT NULL CHECK (total_questions >= 1),
      score_earned INTEGER NOT NULL CHECK (score_earned >= 0),
      submitted_at INTEGER NOT NULL,
      PRIMARY KEY (uid, date_key),
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS classrooms (
      code TEXT PRIMARY KEY,
      host_uid TEXT NOT NULL,
      arena_id TEXT NOT NULL,
      question_count INTEGER NOT NULL CHECK (question_count >= 1 AND question_count <= 20),
      question_ids_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (host_uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS classroom_participants (
      room_code TEXT NOT NULL,
      participant_key TEXT NOT NULL,
      nickname TEXT NOT NULL,
      uid TEXT,
      correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
      answered_count INTEGER NOT NULL DEFAULT 0 CHECK (answered_count >= 0),
      score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (room_code, participant_key),
      FOREIGN KEY (room_code) REFERENCES classrooms(code) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS classroom_answers (
      room_code TEXT NOT NULL,
      participant_key TEXT NOT NULL,
      question_id TEXT NOT NULL,
      choice_index INTEGER NOT NULL CHECK (choice_index >= 0 AND choice_index <= 10),
      is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
      answered_at INTEGER NOT NULL,
      PRIMARY KEY (room_code, participant_key, question_id),
      FOREIGN KEY (room_code) REFERENCES classrooms(code) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coop_chronicle_parties (
      code TEXT PRIMARY KEY,
      mission_id TEXT NOT NULL,
      host_uid TEXT NOT NULL,
      host_name TEXT NOT NULL,
      host_role TEXT NOT NULL CHECK (host_role IN ('scout', 'archivist')),
      partner_uid TEXT,
      partner_name TEXT,
      partner_role TEXT CHECK (partner_role IS NULL OR partner_role IN ('scout', 'archivist')),
      stage_index INTEGER NOT NULL DEFAULT 0 CHECK (stage_index >= 0),
      scout_done INTEGER NOT NULL DEFAULT 0 CHECK (scout_done IN (0, 1)),
      archivist_done INTEGER NOT NULL DEFAULT 0 CHECK (archivist_done IN (0, 1)),
      completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
      reward_granted INTEGER NOT NULL DEFAULT 0 CHECK (reward_granted IN (0, 1)),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (host_uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coop_chronicle_stage_actions (
      party_code TEXT NOT NULL,
      stage_index INTEGER NOT NULL CHECK (stage_index >= 0),
      role TEXT NOT NULL CHECK (role IN ('scout', 'archivist')),
      uid TEXT NOT NULL,
      action_payload TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      PRIMARY KEY (party_code, stage_index, role),
      FOREIGN KEY (party_code) REFERENCES coop_chronicle_parties(code) ON DELETE CASCADE,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS community_stats (
      stat_key TEXT PRIMARY KEY,
      value_int INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_polls (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      created_by TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_poll_votes (
      poll_id TEXT NOT NULL,
      uid TEXT NOT NULL,
      option_index INTEGER NOT NULL CHECK (option_index >= 0 AND option_index <= 10),
      voted_at INTEGER NOT NULL,
      PRIMARY KEY (poll_id, uid),
      FOREIGN KEY (poll_id) REFERENCES community_polls(id) ON DELETE CASCADE,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bug_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uid TEXT NOT NULL,
      display_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      summary TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      app_version TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved')),
      created_at INTEGER NOT NULL,
      FOREIGN KEY (uid) REFERENCES players(uid) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_market_status_created
      ON market_listings(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_ledger_uid_created
      ON economy_ledger(uid, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_chat_channel_created
      ON chat_logs(channel, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_mail_to_uid_created
      ON player_mail(to_uid, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_mail_from_uid_created
      ON player_mail(from_uid, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_guild_members_guild
      ON guild_members(guild_id, joined_at ASC);
    CREATE INDEX IF NOT EXISTS idx_friends_friend_uid
      ON player_friends(friend_uid);
    CREATE INDEX IF NOT EXISTS idx_guild_quests_week
      ON guild_quests(week_key);
    CREATE INDEX IF NOT EXISTS idx_classroom_participants_room
      ON classroom_participants(room_code, score DESC, updated_at ASC);
    CREATE INDEX IF NOT EXISTS idx_coop_stage_actions_party_stage
      ON coop_chronicle_stage_actions(party_code, stage_index);
    CREATE INDEX IF NOT EXISTS idx_poll_votes_poll
      ON community_poll_votes(poll_id, option_index);
    CREATE INDEX IF NOT EXISTS idx_bug_reports_created
      ON bug_reports(created_at DESC);
  `);

  // Safe migration for pre-v31.1.0 SQLite databases missing civic_rep / encyclopedia_score columns
  const existingCols = new Set(db.prepare('PRAGMA table_info(players)').all().map((c) => c.name));
  if (!existingCols.has('civic_rep')) {
    db.exec('ALTER TABLE players ADD COLUMN civic_rep INTEGER NOT NULL DEFAULT 0');
  }
  if (!existingCols.has('encyclopedia_score')) {
    db.exec('ALTER TABLE players ADD COLUMN encyclopedia_score INTEGER NOT NULL DEFAULT 0');
  }

  // Safe migration for pre-v34.4.0 SQLite databases missing reward_granted on coop_chronicle_parties
  const existingCoopCols = new Set(db.prepare('PRAGMA table_info(coop_chronicle_parties)').all().map((c) => c.name));
  if (!existingCoopCols.has('reward_granted')) {
    db.exec('ALTER TABLE coop_chronicle_parties ADD COLUMN reward_granted INTEGER NOT NULL DEFAULT 0');
  }

  const stmts = {
    getPlayer: db.prepare(`
      SELECT uid, display_name, era_id, city_id, room_id, x, y, level, exp, gold, civic_rep, encyclopedia_score, location_hidden, created_at, updated_at
      FROM players
      WHERE uid = ?
    `),
    findPlayerByNameCI: db.prepare(`
      SELECT uid, display_name
      FROM players
      WHERE LOWER(display_name) = LOWER(?)
      LIMIT 1
    `),
    insertPlayer: db.prepare(`
      INSERT INTO players (uid, display_name, era_id, city_id, room_id, x, y, level, exp, gold, civic_rep, encyclopedia_score, location_hidden, created_at, updated_at)
      VALUES (?, ?, 'sukhothai', 'sukhothai_capital', 'town_square', 50, 50, 1, 0, ?, 0, 0, 0, ?, ?)
    `),
    updatePlayerName: db.prepare(`
      UPDATE players SET display_name = ?, updated_at = ? WHERE uid = ?
    `),
    updatePlayerPosition: db.prepare(`
      UPDATE players
      SET era_id = ?, city_id = ?, room_id = ?, x = ?, y = ?, location_hidden = ?, updated_at = ?
      WHERE uid = ?
    `),
    updatePlayerGoldExact: db.prepare(`
      UPDATE players SET gold = ?, updated_at = ? WHERE uid = ?
    `),
    debitPlayerGoldGuarded: db.prepare(`
      UPDATE players SET gold = gold - ?, updated_at = ? WHERE uid = ? AND gold >= ?
    `),
    creditPlayerGold: db.prepare(`
      UPDATE players SET gold = gold + ?, updated_at = ? WHERE uid = ?
    `),
    updatePlayerProgress: db.prepare(`
      UPDATE players SET level = ?, exp = ?, gold = ?, updated_at = ? WHERE uid = ?
    `),
    updatePlayerFromSave: db.prepare(`
      UPDATE players
      SET display_name = ?, era_id = ?, civic_rep = ?, encyclopedia_score = ?, updated_at = ?
      WHERE uid = ?
    `),

    // Player saves (cross-device cloud sync)
    getPlayerSave: db.prepare(`
      SELECT uid, save_json, revision, era_id, level, exp, gold, civic_rep, encyclopedia_score, device_label, updated_at
      FROM player_saves
      WHERE uid = ?
    `),
    upsertPlayerSave: db.prepare(`
      INSERT INTO player_saves (uid, save_json, revision, era_id, level, exp, gold, civic_rep, encyclopedia_score, device_label, updated_at)
      VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(uid) DO UPDATE SET
        save_json = excluded.save_json,
        revision = player_saves.revision + 1,
        era_id = excluded.era_id,
        level = excluded.level,
        exp = excluded.exp,
        gold = excluded.gold,
        civic_rep = excluded.civic_rep,
        encyclopedia_score = excluded.encyclopedia_score,
        device_label = excluded.device_label,
        updated_at = excluded.updated_at
    `),

    // Leaderboards (parameterized, separate prepared statements per sort key)
    leaderboardByLevel: db.prepare(`
      SELECT uid, display_name, level, exp, gold, civic_rep, encyclopedia_score, era_id, updated_at
      FROM players
      ORDER BY level DESC, exp DESC, civic_rep DESC, updated_at DESC
      LIMIT ?
    `),
    leaderboardByGold: db.prepare(`
      SELECT uid, display_name, level, exp, gold, civic_rep, encyclopedia_score, era_id, updated_at
      FROM players
      ORDER BY gold DESC, level DESC, updated_at DESC
      LIMIT ?
    `),
    leaderboardByCivicRep: db.prepare(`
      SELECT uid, display_name, level, exp, gold, civic_rep, encyclopedia_score, era_id, updated_at
      FROM players
      ORDER BY civic_rep DESC, level DESC, updated_at DESC
      LIMIT ?
    `),
    leaderboardByEncyclopedia: db.prepare(`
      SELECT uid, display_name, level, exp, gold, civic_rep, encyclopedia_score, era_id, updated_at
      FROM players
      ORDER BY encyclopedia_score DESC, level DESC, updated_at DESC
      LIMIT ?
    `),

    // Economy ledger & inventory & market
    insertLedger: db.prepare(`
      INSERT INTO economy_ledger (uid, delta, balance_after, reason, ref_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),
    getLedgerForPlayer: db.prepare(`
      SELECT id, uid, delta, balance_after, reason, ref_id, created_at
      FROM economy_ledger
      WHERE uid = ?
      ORDER BY id DESC
      LIMIT ?
    `),
    getInventory: db.prepare(`
      SELECT item_id, item_name, qty, meta_json, updated_at
      FROM inventory
      WHERE uid = ? AND qty > 0
      ORDER BY item_name ASC
    `),
    getInventoryItem: db.prepare(`
      SELECT uid, item_id, item_name, qty, meta_json, updated_at
      FROM inventory
      WHERE uid = ? AND item_id = ?
    `),
    upsertInventoryItem: db.prepare(`
      INSERT INTO inventory (uid, item_id, item_name, qty, meta_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(uid, item_id) DO UPDATE SET
        item_name = excluded.item_name,
        qty = excluded.qty,
        meta_json = excluded.meta_json,
        updated_at = excluded.updated_at
    `),
    deleteInventoryItem: db.prepare(`
      DELETE FROM inventory WHERE uid = ? AND item_id = ?
    `),
    insertListing: db.prepare(`
      INSERT INTO market_listings (seller_uid, item_id, item_name, qty, price_gold, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'open', ?)
    `),
    getListing: db.prepare(`
      SELECT id, seller_uid, item_id, item_name, qty, price_gold, status, buyer_uid, created_at, sold_at
      FROM market_listings
      WHERE id = ?
    `),
    markListingSold: db.prepare(`
      UPDATE market_listings
      SET status = 'sold', buyer_uid = ?, sold_at = ?
      WHERE id = ? AND status = 'open'
    `),
    markListingCancelled: db.prepare(`
      UPDATE market_listings
      SET status = 'cancelled'
      WHERE id = ? AND seller_uid = ? AND status = 'open'
    `),
    listOpenMarket: db.prepare(`
      SELECT m.id, m.seller_uid, p.display_name AS seller_name, m.item_id, m.item_name, m.qty, m.price_gold, m.status, m.created_at
      FROM market_listings m
      JOIN players p ON p.uid = m.seller_uid
      WHERE m.status = 'open'
      ORDER BY m.created_at DESC
      LIMIT ?
    `),
    insertChatLog: db.prepare(`
      INSERT INTO chat_logs (channel, room_key, uid, display_name, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),

    // Guilds
    insertGuild: db.prepare(`
      INSERT INTO guilds (id, name, tag, description, era_id, leader_uid, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
    getGuildById: db.prepare(`
      SELECT id, name, tag, description, era_id, leader_uid, created_at
      FROM guilds
      WHERE id = ?
    `),
    getGuildByNameCI: db.prepare(`
      SELECT id FROM guilds WHERE LOWER(name) = LOWER(?) LIMIT 1
    `),
    updateGuildLeader: db.prepare(`
      UPDATE guilds SET leader_uid = ? WHERE id = ?
    `),
    deleteGuild: db.prepare(`
      DELETE FROM guilds WHERE id = ?
    `),
    insertGuildMember: db.prepare(`
      INSERT INTO guild_members (guild_id, uid, role, joined_at)
      VALUES (?, ?, ?, ?)
    `),
    getGuildMemberByUid: db.prepare(`
      SELECT guild_id, uid, role, joined_at FROM guild_members WHERE uid = ?
    `),
    getGuildMembers: db.prepare(`
      SELECT gm.guild_id, gm.uid, gm.role, gm.joined_at, p.display_name, p.level
      FROM guild_members gm
      JOIN players p ON p.uid = gm.uid
      WHERE gm.guild_id = ?
      ORDER BY CASE gm.role WHEN 'leader' THEN 0 WHEN 'officer' THEN 1 ELSE 2 END, gm.joined_at ASC
    `),
    countGuildMembers: db.prepare(`
      SELECT COUNT(*) AS count FROM guild_members WHERE guild_id = ?
    `),
    deleteGuildMember: db.prepare(`
      DELETE FROM guild_members WHERE guild_id = ? AND uid = ?
    `),
    promoteGuildMember: db.prepare(`
      UPDATE guild_members SET role = 'leader' WHERE guild_id = ? AND uid = ?
    `),
    listGuilds: db.prepare(`
      SELECT g.id, g.name, g.tag, g.description, g.era_id, g.leader_uid, g.created_at,
             p.display_name AS leader_name,
             (SELECT COUNT(*) FROM guild_members gm WHERE gm.guild_id = g.id) AS member_count
      FROM guilds g
      JOIN players p ON p.uid = g.leader_uid
      ORDER BY member_count DESC, g.created_at DESC
      LIMIT ?
    `),

    // Player Mail
    insertMail: db.prepare(`
      INSERT INTO player_mail (from_uid, from_name, to_uid, subject, body, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `),
    getMailById: db.prepare(`
      SELECT id, from_uid, from_name, to_uid, subject, body, is_read, created_at, read_at
      FROM player_mail
      WHERE id = ?
    `),
    getInboxMail: db.prepare(`
      SELECT id, from_uid, from_name, to_uid, subject, body, is_read, created_at, read_at
      FROM player_mail
      WHERE to_uid = ?
      ORDER BY created_at DESC, id DESC
      LIMIT ?
    `),
    getSentMail: db.prepare(`
      SELECT m.id, m.from_uid, m.from_name, m.to_uid, p.display_name AS to_name, m.subject, m.body, m.is_read, m.created_at, m.read_at
      FROM player_mail m
      LEFT JOIN players p ON p.uid = m.to_uid
      WHERE m.from_uid = ?
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT ?
    `),
    countUnreadMail: db.prepare(`
      SELECT COUNT(*) AS count FROM player_mail WHERE to_uid = ? AND is_read = 0
    `),
    markMailRead: db.prepare(`
      UPDATE player_mail SET is_read = 1, read_at = ? WHERE id = ? AND to_uid = ?
    `),

    // Email OTPs
    getEmailOtp: db.prepare(`
      SELECT email, otp_hash, salt, expires_at, attempts, request_count, window_started_at, last_sent_at, verified_at, created_at
      FROM email_otps
      WHERE email = ?
    `),
    upsertEmailOtp: db.prepare(`
      INSERT INTO email_otps (email, otp_hash, salt, expires_at, attempts, request_count, window_started_at, last_sent_at, verified_at, created_at)
      VALUES (?, ?, ?, ?, 0, ?, ?, ?, NULL, ?)
      ON CONFLICT(email) DO UPDATE SET
        otp_hash = excluded.otp_hash,
        salt = excluded.salt,
        expires_at = excluded.expires_at,
        attempts = 0,
        request_count = excluded.request_count,
        window_started_at = excluded.window_started_at,
        last_sent_at = excluded.last_sent_at,
        verified_at = NULL
    `),
    incrementOtpAttempts: db.prepare(`
      UPDATE email_otps SET attempts = attempts + 1 WHERE email = ?
    `),
    markOtpVerified: db.prepare(`
      UPDATE email_otps SET verified_at = ? WHERE email = ?
    `),
    deleteExpiredEmailOtps: db.prepare(`
      DELETE FROM email_otps
      WHERE (expires_at < ? AND last_sent_at < ?)
         OR (verified_at IS NOT NULL AND verified_at < ?)
    `),
    deleteExpiredEmailOtpsImmediate: db.prepare(`
      DELETE FROM email_otps
      WHERE expires_at < ?
    `),
    countEmailOtps: db.prepare(`SELECT COUNT(*) AS count FROM email_otps`),

    // Redeem Codes
    insertRedeemCode: db.prepare(`
      INSERT INTO redeem_codes (code, title, description, reward_type, reward_value, reward_gold, item_id, item_name, max_uses, used_count, expires_at, created_by, created_at, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 1)
    `),
    getRedeemCode: db.prepare(`
      SELECT code, title, description, reward_type, reward_value, reward_gold, item_id, item_name, max_uses, used_count, expires_at, created_by, created_at, active
      FROM redeem_codes
      WHERE code = ?
    `),
    getRedeemClaim: db.prepare(`
      SELECT code, uid, claimed_at FROM redeem_claims WHERE code = ? AND uid = ?
    `),
    incrementRedeemUse: db.prepare(`
      UPDATE redeem_codes
      SET used_count = used_count + 1
      WHERE code = ? AND active = 1 AND used_count < max_uses
    `),
    insertRedeemClaim: db.prepare(`
      INSERT INTO redeem_claims (code, uid, claimed_at) VALUES (?, ?, ?)
    `),
    listRedeemCodes: db.prepare(`
      SELECT code, title, description, reward_type, reward_value, reward_gold, item_id, item_name, max_uses, used_count, expires_at, created_by, created_at, active
      FROM redeem_codes
      ORDER BY created_at DESC
      LIMIT ?
    `),

    // Admin moderation & player management
    getBanByUid: db.prepare(`
      SELECT uid, reason, banned_by, banned_at
      FROM banned_users
      WHERE uid = ?
    `),
    upsertBan: db.prepare(`
      INSERT INTO banned_users (uid, reason, banned_by, banned_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(uid) DO UPDATE SET
        reason = excluded.reason,
        banned_by = excluded.banned_by,
        banned_at = excluded.banned_at
    `),
    deleteBan: db.prepare(`
      DELETE FROM banned_users WHERE uid = ?
    `),
    listAllPlayersWithBan: db.prepare(`
      SELECT p.uid, p.display_name, p.era_id, p.level, p.gold, p.updated_at,
             b.reason AS ban_reason, b.banned_at AS banned_at
      FROM players p
      LEFT JOIN banned_users b ON b.uid = p.uid
      ORDER BY p.updated_at DESC
      LIMIT ?
    `),
    searchPlayersWithBan: db.prepare(`
      SELECT p.uid, p.display_name, p.era_id, p.level, p.gold, p.updated_at,
             b.reason AS ban_reason, b.banned_at AS banned_at
      FROM players p
      LEFT JOIN banned_users b ON b.uid = p.uid
      WHERE LOWER(p.display_name) LIKE LOWER(?) OR LOWER(p.uid) LIKE LOWER(?)
      ORDER BY p.updated_at DESC
      LIMIT ?
    `),
    pingQuery: db.prepare(`SELECT 1 AS ok`),

    // v33.0.0 Friends, Weekly Guild Quests, World Event Claims & Civic Rep
    addPlayerCivicRep: db.prepare(`
      UPDATE players
      SET civic_rep = civic_rep + ?, updated_at = ?
      WHERE uid = ?
    `),
    insertFriend: db.prepare(`
      INSERT OR IGNORE INTO player_friends (uid, friend_uid, created_at)
      VALUES (?, ?, ?)
    `),
    deleteFriend: db.prepare(`
      DELETE FROM player_friends WHERE uid = ? AND friend_uid = ?
    `),
    countFriendsForUser: db.prepare(`
      SELECT COUNT(*) AS count FROM player_friends WHERE uid = ?
    `),
    listFriendsForUser: db.prepare(`
      SELECT f.friend_uid, f.created_at AS added_at,
             p.display_name, p.level, p.era_id, p.city_id, p.room_id, p.location_hidden
      FROM player_friends f
      JOIN players p ON p.uid = f.friend_uid
      WHERE f.uid = ?
      ORDER BY p.display_name ASC
      LIMIT 100
    `),
    getFriendFollowers: db.prepare(`
      SELECT uid FROM player_friends WHERE friend_uid = ?
    `),
    getGuildQuest: db.prepare(`
      SELECT guild_id, week_key, quest_id, title, target_count, progress_count, reward_gold, reward_civic_rep, completed_at, updated_at
      FROM guild_quests
      WHERE guild_id = ? AND week_key = ?
    `),
    insertGuildQuest: db.prepare(`
      INSERT OR IGNORE INTO guild_quests (guild_id, week_key, quest_id, title, target_count, progress_count, reward_gold, reward_civic_rep, completed_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, NULL, ?)
    `),
    updateGuildQuestProgress: db.prepare(`
      UPDATE guild_quests
      SET progress_count = ?, completed_at = ?, updated_at = ?
      WHERE guild_id = ? AND week_key = ?
    `),
    getWorldEventClaim: db.prepare(`
      SELECT event_cycle_id, uid, claimed_at
      FROM world_event_claims
      WHERE event_cycle_id = ? AND uid = ?
    `),
    insertWorldEventClaim: db.prepare(`
      INSERT INTO world_event_claims (event_cycle_id, uid, claimed_at)
      VALUES (?, ?, ?)
    `),

    // v34.0.0 Daily Challenge, Classroom Arena & Co-op Chronicle
    getDailyChallenge: db.prepare(`
      SELECT uid, streak, best_streak, total_score, last_date_key, updated_at
      FROM daily_challenges
      WHERE uid = ?
    `),
    getDailyChallengeLog: db.prepare(`
      SELECT uid, date_key, correct_count, total_questions, score_earned, submitted_at
      FROM daily_challenge_logs
      WHERE uid = ? AND date_key = ?
    `),
    upsertDailyChallenge: db.prepare(`
      INSERT INTO daily_challenges (uid, streak, best_streak, total_score, last_date_key, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(uid) DO UPDATE SET
        streak = excluded.streak,
        best_streak = excluded.best_streak,
        total_score = excluded.total_score,
        last_date_key = excluded.last_date_key,
        updated_at = excluded.updated_at
    `),
    insertDailyChallengeLog: db.prepare(`
      INSERT INTO daily_challenge_logs (uid, date_key, correct_count, total_questions, score_earned, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),
    insertClassroom: db.prepare(`
      INSERT INTO classrooms (code, host_uid, arena_id, question_count, question_ids_json, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'open', ?, ?)
    `),
    getClassroom: db.prepare(`
      SELECT code, host_uid, arena_id, question_count, question_ids_json, status, created_at, updated_at
      FROM classrooms
      WHERE code = ?
    `),
    listClassroomParticipants: db.prepare(`
      SELECT room_code, participant_key, nickname, uid, correct_count, answered_count, score, updated_at
      FROM classroom_participants
      WHERE room_code = ?
      ORDER BY score DESC, correct_count DESC, updated_at ASC
      LIMIT 120
    `),
    getClassroomParticipant: db.prepare(`
      SELECT room_code, participant_key, nickname, uid, correct_count, answered_count, score, updated_at
      FROM classroom_participants
      WHERE room_code = ? AND participant_key = ?
    `),
    upsertClassroomParticipant: db.prepare(`
      INSERT INTO classroom_participants (room_code, participant_key, nickname, uid, correct_count, answered_count, score, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(room_code, participant_key) DO UPDATE SET
        nickname = excluded.nickname,
        correct_count = excluded.correct_count,
        answered_count = excluded.answered_count,
        score = excluded.score,
        updated_at = excluded.updated_at
    `),
    getClassroomAnswer: db.prepare(`
      SELECT room_code, participant_key, question_id, choice_index, is_correct, answered_at
      FROM classroom_answers
      WHERE room_code = ? AND participant_key = ? AND question_id = ?
    `),
    insertClassroomAnswer: db.prepare(`
      INSERT INTO classroom_answers (room_code, participant_key, question_id, choice_index, is_correct, answered_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),
    insertCoopParty: db.prepare(`
      INSERT INTO coop_chronicle_parties (code, mission_id, host_uid, host_name, host_role, partner_uid, partner_name, partner_role, stage_index, scout_done, archivist_done, completed, reward_granted, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, 0, 0, 0, 0, 0, ?, ?)
    `),
    getCoopParty: db.prepare(`
      SELECT code, mission_id, host_uid, host_name, host_role, partner_uid, partner_name, partner_role, stage_index, scout_done, archivist_done, completed, reward_granted, created_at, updated_at
      FROM coop_chronicle_parties
      WHERE code = ?
    `),
    joinCoopParty: db.prepare(`
      UPDATE coop_chronicle_parties
      SET partner_uid = ?, partner_name = ?, partner_role = ?, updated_at = ?
      WHERE code = ? AND partner_uid IS NULL
    `),
    updateCoopPartyProgress: db.prepare(`
      UPDATE coop_chronicle_parties
      SET stage_index = ?, scout_done = ?, archivist_done = ?, completed = ?, reward_granted = ?, updated_at = ?
      WHERE code = ?
    `),
    getCoopStageActions: db.prepare(`
      SELECT party_code, stage_index, role, uid, action_payload, completed_at
      FROM coop_chronicle_stage_actions
      WHERE party_code = ?
      ORDER BY stage_index ASC, completed_at ASC
    `),
    getCoopStageActionsForStage: db.prepare(`
      SELECT party_code, stage_index, role, uid, action_payload, completed_at
      FROM coop_chronicle_stage_actions
      WHERE party_code = ? AND stage_index = ?
    `),
    getCoopStageAction: db.prepare(`
      SELECT party_code, stage_index, role, uid, action_payload, completed_at
      FROM coop_chronicle_stage_actions
      WHERE party_code = ? AND stage_index = ? AND role = ?
    `),
    insertCoopStageAction: db.prepare(`
      INSERT INTO coop_chronicle_stage_actions (party_code, stage_index, role, uid, action_payload, completed_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),

    // Community Stats, Polls & Bug Reports (v34.6.0 Persistent SQLite Tier)
    listCommunityStats: db.prepare(`
      SELECT stat_key, value_int, updated_at
      FROM community_stats
      ORDER BY stat_key ASC
    `),
    upsertCommunityStatDelta: db.prepare(`
      INSERT INTO community_stats (stat_key, value_int, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(stat_key) DO UPDATE SET
        value_int = MAX(0, community_stats.value_int + excluded.value_int),
        updated_at = excluded.updated_at
    `),
    listActiveCommunityPolls: db.prepare(`
      SELECT id, question, options_json, active, created_by, created_at
      FROM community_polls
      WHERE active = 1
      ORDER BY created_at DESC
      LIMIT 20
    `),
    getCommunityPollById: db.prepare(`
      SELECT id, question, options_json, active, created_by, created_at
      FROM community_polls
      WHERE id = ?
    `),
    insertCommunityPoll: db.prepare(`
      INSERT INTO community_polls (id, question, options_json, active, created_by, created_at)
      VALUES (?, ?, ?, 1, ?, ?)
    `),
    countCommunityPolls: db.prepare(`SELECT COUNT(*) AS count FROM community_polls`),
    getPollVoteCounts: db.prepare(`
      SELECT option_index, COUNT(*) AS votes
      FROM community_poll_votes
      WHERE poll_id = ?
      GROUP BY option_index
    `),
    getUserPollVote: db.prepare(`
      SELECT option_index, voted_at
      FROM community_poll_votes
      WHERE poll_id = ? AND uid = ?
    `),
    upsertCommunityPollVote: db.prepare(`
      INSERT INTO community_poll_votes (poll_id, uid, option_index, voted_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(poll_id, uid) DO UPDATE SET
        option_index = excluded.option_index,
        voted_at = excluded.voted_at
    `),
    insertBugReport: db.prepare(`
      INSERT INTO bug_reports (uid, display_name, category, summary, details, app_version, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', ?)
    `),
    listBugReports: db.prepare(`
      SELECT id, uid, display_name, category, summary, details, app_version, status, created_at
      FROM bug_reports
      ORDER BY id DESC
      LIMIT ?
    `),

    // Aggregate Stats
    countPlayers: db.prepare(`SELECT COUNT(*) AS count FROM players`),
    countOpenListings: db.prepare(`SELECT COUNT(*) AS count FROM market_listings WHERE status = 'open'`),
    countSaves: db.prepare(`SELECT COUNT(*) AS count FROM player_saves`),
    countGuilds: db.prepare(`SELECT COUNT(*) AS count FROM guilds`),
    countMail: db.prepare(`SELECT COUNT(*) AS count FROM player_mail`),
    countActiveRedeemCodes: db.prepare(`SELECT COUNT(*) AS count FROM redeem_codes WHERE active = 1`),
    countBannedUsers: db.prepare(`SELECT COUNT(*) AS count FROM banned_users`),
    countFriends: db.prepare(`SELECT COUNT(*) AS count FROM player_friends`),
    countClassrooms: db.prepare(`SELECT COUNT(*) AS count FROM classrooms`),
    countCoopParties: db.prepare(`SELECT COUNT(*) AS count FROM coop_chronicle_parties`),
    countBugReports: db.prepare(`SELECT COUNT(*) AS count FROM bug_reports`),
  };

  // Seed one default active community poll on fresh databases so community overview is immediately useful
  if (Number(stmts.countCommunityPolls.get()?.count || 0) === 0) {
    try {
      stmts.insertCommunityPoll.run(
        'poll_favorite_era_v34',
        'ยุคประวัติศาสตร์ไทยที่คุณอยากให้เพิ่มภารกิจเสียง 3 มิติและเนื้อเรื่องต่อไปมากที่สุด?',
        JSON.stringify([
          'ยุคสุโขทัย (พ่อขุนรามคำแหงและศิลาจารึก)',
          'ยุคกรุงศรีอยุธยา (การค้าสำเภาและศึกยุทธหัตถี)',
          'ยุคกรุงธนบุรี (กอบกู้เอกราชและสร้างบ้านแปลงเมือง)',
          'ยุคกรุงรัตนโกสินทร์ (วิถีชีวิตสยามและประวัติศาสตร์ร่วมสมัย)',
        ]),
        'system',
        nowMs()
      );
    } catch {
      // Ignore if already seeded concurrently
    }
  }

  function serializePlayer(row) {
    if (!row) return null;
    return {
      uid: row.uid,
      displayName: row.display_name,
      eraId: row.era_id,
      cityId: row.city_id,
      roomId: row.room_id,
      x: row.x,
      y: row.y,
      level: row.level,
      exp: row.exp,
      gold: row.gold,
      civicRep: Number(row.civic_rep || 0),
      encyclopediaScore: Number(row.encyclopedia_score || 0),
      locationHidden: Boolean(row.location_hidden),
      updatedAt: row.updated_at,
    };
  }

  const getOrCreatePlayerTx = db.transaction((uid, displayName) => {
    const cleanUid = sanitizeText(uid, 128);
    if (!cleanUid) throw new Error('Invalid player UID');
    const cleanName = sanitizeText(displayName, 32, `Player_${cleanUid.slice(0, 8)}`);
    const existing = stmts.getPlayer.get(cleanUid);
    const ts = nowMs();

    if (existing) {
      if (cleanName && cleanName !== existing.display_name) {
        stmts.updatePlayerName.run(cleanName, ts, cleanUid);
        return serializePlayer(stmts.getPlayer.get(cleanUid));
      }
      return serializePlayer(existing);
    }

    stmts.insertPlayer.run(cleanUid, cleanName, STARTER_GOLD, ts, ts);
    stmts.insertLedger.run(cleanUid, STARTER_GOLD, STARTER_GOLD, 'starter_grant', 'init', ts);
    return serializePlayer(stmts.getPlayer.get(cleanUid));
  });

  const upsertPlayerSaveTx = db.transaction((uid, payload = {}) => {
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const existingSave = stmts.getPlayerSave.get(uid);
    const currentRevision = existingSave ? Number(existingSave.revision) : 0;

    // Optimistic concurrency check: if client provides expectedRevision, verify exact match
    if (
      payload &&
      payload.expectedRevision !== undefined &&
      payload.expectedRevision !== null &&
      payload.expectedRevision !== ''
    ) {
      const expectedRev = Number(payload.expectedRevision);
      if (!Number.isInteger(expectedRev) || expectedRev < 0 || expectedRev !== currentRevision) {
        const conflictErr = new Error('SAVE_REVISION_CONFLICT');
        conflictErr.code = 'SAVE_REVISION_CONFLICT';
        conflictErr.serverRevision = currentRevision;
        conflictErr.serverSave = existingSave ? getPlayerSave(uid) : null;
        conflictErr.player = serializePlayer(player);
        conflictErr.expectedRevision = payload.expectedRevision;
        throw conflictErr;
      }
    }

    // Progress regression guard: prevent an older device with lower level/EXP from overwriting newer server progress
    const rawProgressSrc =
      payload && payload.clientProgress && typeof payload.clientProgress === 'object'
        ? payload.clientProgress
        : payload && payload.summary && typeof payload.summary === 'object'
          ? payload.summary
          : payload && payload.saveData && typeof payload.saveData === 'object'
            ? payload.saveData
            : {};
    const rawSubLevel =
      payload?.clientLevel !== undefined
        ? payload.clientLevel
        : rawProgressSrc.level;
    const rawSubExp =
      payload?.clientExp !== undefined
        ? payload.clientExp
        : rawProgressSrc.exp;
    const submittedLevel =
      rawSubLevel !== undefined && rawSubLevel !== null && rawSubLevel !== '' && Number.isFinite(Number(rawSubLevel))
        ? Math.floor(Number(rawSubLevel))
        : null;
    const submittedExp =
      rawSubExp !== undefined && rawSubExp !== null && rawSubExp !== '' && Number.isFinite(Number(rawSubExp))
        ? Math.floor(Number(rawSubExp))
        : null;

    const serverLevel = Number(player.level);
    const serverExp = Number(player.exp);
    const isLevelRegression = submittedLevel !== null && submittedLevel < serverLevel;
    const isExpRegression =
      submittedExp !== null &&
      (submittedLevel === null || submittedLevel === serverLevel) &&
      submittedExp < serverExp;

    if (isLevelRegression || isExpRegression) {
      const regErr = new Error('SAVE_PROGRESS_REGRESSION');
      regErr.code = 'SAVE_PROGRESS_REGRESSION';
      regErr.serverRevision = currentRevision;
      regErr.serverSave = existingSave ? getPlayerSave(uid) : null;
      regErr.player = serializePlayer(player);
      regErr.submittedProgress = { level: submittedLevel, exp: submittedExp };
      regErr.serverProgress = { level: serverLevel, exp: serverExp };
      throw regErr;
    }

    // Store only non-economic state in saveData (strip client-submitted gold/exp/level)
    const rawSaveObj =
      payload.saveData && typeof payload.saveData === 'object' && !Array.isArray(payload.saveData)
        ? payload.saveData
        : payload && typeof payload === 'object' && !Array.isArray(payload)
          ? payload
          : {};
    const saveData = { ...rawSaveObj };
    delete saveData.gold;
    delete saveData.exp;
    delete saveData.level;
    delete saveData.expectedRevision;
    if (saveData.summary && typeof saveData.summary === 'object' && !Array.isArray(saveData.summary)) {
      const cleanNestedSummary = { ...saveData.summary };
      delete cleanNestedSummary.gold;
      delete cleanNestedSummary.exp;
      delete cleanNestedSummary.level;
      saveData.summary = cleanNestedSummary;
    }

    const rawJson = JSON.stringify(saveData);
    if (Buffer.byteLength(rawJson, 'utf8') > MAX_SAVE_BYTES) {
      throw new Error('SAVE_PAYLOAD_TOO_LARGE');
    }

    const summary = payload.summary && typeof payload.summary === 'object' ? payload.summary : saveData;
    const nextName = sanitizeText(summary.displayName || player.display_name, 32, player.display_name);
    const nextEra = sanitizeText(summary.eraId || summary.currentEra || player.era_id, 48, player.era_id);
    // SQLite players table is the single source of truth for gold, exp, and level (ignore client values)
    const authoritativeLevel = Number(player.level);
    const authoritativeExp = Number(player.exp);
    const authoritativeGold = Number(player.gold);
    const nextCivicRep = clampInt(summary.civicRep, 0, 1_000_000, Number(player.civic_rep || 0));
    const nextEncyc = clampInt(summary.encyclopediaScore, 0, 100_000, Number(player.encyclopedia_score || 0));
    const deviceLabel = sanitizeText(payload.deviceLabel || '', 64, '');
    const ts = nowMs();

    stmts.upsertPlayerSave.run(
      uid,
      rawJson,
      nextEra,
      authoritativeLevel,
      authoritativeExp,
      authoritativeGold,
      nextCivicRep,
      nextEncyc,
      deviceLabel,
      ts
    );

    stmts.updatePlayerFromSave.run(
      nextName,
      nextEra,
      nextCivicRep,
      nextEncyc,
      ts,
      uid
    );

    const row = stmts.getPlayerSave.get(uid);
    return {
      uid: row.uid,
      revision: row.revision,
      eraId: row.era_id,
      level: authoritativeLevel,
      exp: authoritativeExp,
      gold: authoritativeGold,
      civicRep: row.civic_rep,
      encyclopediaScore: row.encyclopedia_score,
      deviceLabel: row.device_label,
      updatedAt: row.updated_at,
      saveData: JSON.parse(row.save_json),
    };
  });

  function getPlayerSave(uid) {
    const row = stmts.getPlayerSave.get(uid);
    if (!row) return null;
    const player = stmts.getPlayer.get(uid);
    let parsed = {};
    try {
      parsed = JSON.parse(row.save_json);
    } catch {
      parsed = {};
    }
    return {
      uid: row.uid,
      revision: row.revision,
      eraId: row.era_id,
      level: player ? Number(player.level) : row.level,
      exp: player ? Number(player.exp) : row.exp,
      gold: player ? Number(player.gold) : row.gold,
      civicRep: row.civic_rep,
      encyclopediaScore: row.encyclopedia_score,
      deviceLabel: row.device_label,
      updatedAt: row.updated_at,
      saveData: parsed,
    };
  }

  function getLeaderboard({ sortBy = 'level', limit = 30 } = {}) {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 30));
    const key = String(sortBy || 'level').trim().toLowerCase();
    let rows;
    if (key === 'gold') {
      rows = stmts.leaderboardByGold.all(safeLimit);
    } else if (key === 'civic_rep' || key === 'civicrep' || key === 'reputation') {
      rows = stmts.leaderboardByCivicRep.all(safeLimit);
    } else if (key === 'encyclopedia' || key === 'encyclopedia_score' || key === 'knowledge') {
      rows = stmts.leaderboardByEncyclopedia.all(safeLimit);
    } else {
      rows = stmts.leaderboardByLevel.all(safeLimit);
    }
    return rows.map((row, idx) => ({
      rank: idx + 1,
      uid: row.uid,
      displayName: row.display_name,
      level: row.level,
      exp: row.exp,
      gold: row.gold,
      civicRep: Number(row.civic_rep || 0),
      encyclopediaScore: Number(row.encyclopedia_score || 0),
      eraId: row.era_id,
      updatedAt: row.updated_at,
    }));
  }

  const adjustGoldTx = db.transaction((uid, delta, reason, refId = null) => {
    assertSafeNonZeroInt(delta, 'gold delta');
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('Player not found');

    const nextGold = player.gold + delta;
    if (nextGold < 0) {
      throw new Error('INSUFFICIENT_GOLD');
    }
    if (nextGold > MAX_SAFE_GOLD) {
      throw new Error('GOLD_CAP_EXCEEDED');
    }

    const ts = nowMs();
    stmts.updatePlayerGoldExact.run(nextGold, ts, uid);
    stmts.insertLedger.run(
      uid,
      delta,
      nextGold,
      sanitizeText(reason, 64, 'server_adjustment'),
      refId ? sanitizeText(refId, 128) : null,
      ts
    );

    return { uid, delta, balanceAfter: nextGold };
  });

  const addExpAndGoldTx = db.transaction((uid, { expDelta = 0, goldDelta = 0, reason = 'gameplay_reward', refId = null }) => {
    if (!Number.isSafeInteger(expDelta) || expDelta < 0 || expDelta > 100_000) {
      throw new Error('Invalid exp delta');
    }
    if (!Number.isSafeInteger(goldDelta) || goldDelta < 0 || goldDelta > 1_000_000) {
      throw new Error('Invalid gold reward');
    }
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('Player not found');

    const nextExp = player.exp + expDelta;
    let nextLevel = player.level;
    while (nextExp >= nextLevel * 100) {
      nextLevel += 1;
    }

    const nextGold = Math.min(MAX_SAFE_GOLD, player.gold + goldDelta);
    const actualGoldDelta = nextGold - player.gold;
    const ts = nowMs();

    stmts.updatePlayerProgress.run(nextLevel, nextExp, nextGold, ts, uid);
    if (actualGoldDelta !== 0) {
      stmts.insertLedger.run(
        uid,
        actualGoldDelta,
        nextGold,
        sanitizeText(reason, 64, 'gameplay_reward'),
        refId ? sanitizeText(refId, 128) : null,
        ts
      );
    }

    return {
      uid,
      level: nextLevel,
      exp: nextExp,
      gold: nextGold,
      goldDelta: actualGoldDelta,
    };
  });

  const transferGiftTx = db.transaction((fromUid, toUid, amount, note = '') => {
    assertSafePositiveInt(amount, 'gift amount');
    if (fromUid === toUid) {
      throw new Error('CANNOT_GIFT_SELF');
    }

    const sender = stmts.getPlayer.get(fromUid);
    const receiver = stmts.getPlayer.get(toUid);
    if (!sender || !receiver) {
      throw new Error('PLAYER_NOT_FOUND');
    }
    if (sender.gold < amount) {
      throw new Error('INSUFFICIENT_GOLD');
    }

    const ts = nowMs();
    const debitRes = stmts.debitPlayerGoldGuarded.run(amount, ts, fromUid, amount);
    if (debitRes.changes !== 1) {
      throw new Error('INSUFFICIENT_GOLD');
    }
    stmts.creditPlayerGold.run(amount, ts, toUid);

    const updatedSender = stmts.getPlayer.get(fromUid);
    const updatedReceiver = stmts.getPlayer.get(toUid);
    const refId = `gift:${fromUid}:${toUid}:${ts}`;
    const safeNote = sanitizeText(note, 64);

    stmts.insertLedger.run(fromUid, -amount, updatedSender.gold, safeNote ? `gift_sent:${safeNote}` : 'gift_sent', refId, ts);
    stmts.insertLedger.run(toUid, amount, updatedReceiver.gold, safeNote ? `gift_received:${safeNote}` : 'gift_received', refId, ts);

    return {
      fromUid,
      toUid,
      amount,
      senderGold: updatedSender.gold,
      receiverGold: updatedReceiver.gold,
    };
  });

  const addInventoryItemTx = db.transaction((uid, itemId, itemName, qtyDelta, metaObj = {}) => {
    assertSafeNonZeroInt(qtyDelta, 'item quantity delta', MAX_SAFE_QTY);
    const cleanItemId = sanitizeText(itemId, 64);
    const cleanItemName = sanitizeText(itemName, 64, cleanItemId);
    if (!cleanItemId) throw new Error('Invalid item ID');

    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const existing = stmts.getInventoryItem.get(uid, cleanItemId);
    const currentQty = existing ? existing.qty : 0;
    const nextQty = currentQty + qtyDelta;

    if (nextQty < 0) {
      throw new Error('INSUFFICIENT_ITEMS');
    }
    if (nextQty > MAX_SAFE_QTY) {
      throw new Error('ITEM_CAP_EXCEEDED');
    }

    const ts = nowMs();
    if (nextQty === 0) {
      stmts.deleteInventoryItem.run(uid, cleanItemId);
      return { itemId: cleanItemId, itemName: cleanItemName, qty: 0 };
    }

    const metaJson = JSON.stringify(metaObj && typeof metaObj === 'object' ? metaObj : {}).slice(0, 1024);
    stmts.upsertInventoryItem.run(uid, cleanItemId, cleanItemName, nextQty, metaJson, ts);
    return { itemId: cleanItemId, itemName: cleanItemName, qty: nextQty };
  });

  const createMarketListingTx = db.transaction((sellerUid, itemId, itemName, qty, priceGold) => {
    assertSafePositiveInt(qty, 'listing quantity', MAX_SAFE_QTY);
    assertSafePositiveInt(priceGold, 'listing price');
    const cleanItemId = sanitizeText(itemId, 64);
    if (!cleanItemId) throw new Error('Invalid item ID');

    const seller = stmts.getPlayer.get(sellerUid);
    if (!seller) throw new Error('PLAYER_NOT_FOUND');

    const existingItem = stmts.getInventoryItem.get(sellerUid, cleanItemId);
    if (!existingItem || existingItem.qty < qty) {
      throw new Error('INSUFFICIENT_ITEMS');
    }

    const ts = nowMs();
    const remainingQty = existingItem.qty - qty;
    if (remainingQty === 0) {
      stmts.deleteInventoryItem.run(sellerUid, cleanItemId);
    } else {
      stmts.upsertInventoryItem.run(
        sellerUid,
        cleanItemId,
        existingItem.item_name,
        remainingQty,
        existingItem.meta_json,
        ts
      );
    }

    const finalItemName = sanitizeText(itemName || existingItem.item_name, 64, existingItem.item_name);
    const insertRes = stmts.insertListing.run(sellerUid, cleanItemId, finalItemName, qty, priceGold, ts);

    return {
      id: Number(insertRes.lastInsertRowid),
      sellerUid,
      itemId: cleanItemId,
      itemName: finalItemName,
      qty,
      priceGold,
      status: 'open',
      createdAt: ts,
    };
  });

  const cancelMarketListingTx = db.transaction((sellerUid, listingId) => {
    assertSafePositiveInt(listingId, 'listing ID');
    const listing = stmts.getListing.get(listingId);
    if (!listing || listing.status !== 'open') {
      throw new Error('LISTING_NOT_OPEN');
    }
    if (listing.seller_uid !== sellerUid) {
      throw new Error('FORBIDDEN_LISTING_OWNER');
    }

    const cancelRes = stmts.markListingCancelled.run(listingId, sellerUid);
    if (cancelRes.changes !== 1) {
      throw new Error('LISTING_NOT_OPEN');
    }

    addInventoryItemTx(sellerUid, listing.item_id, listing.item_name, listing.qty);
    return { id: listingId, status: 'cancelled' };
  });

  const buyMarketListingTx = db.transaction((buyerUid, listingId) => {
    assertSafePositiveInt(listingId, 'listing ID');
    const listing = stmts.getListing.get(listingId);
    if (!listing || listing.status !== 'open') {
      throw new Error('LISTING_NOT_OPEN');
    }
    if (listing.seller_uid === buyerUid) {
      throw new Error('CANNOT_BUY_OWN_LISTING');
    }

    const buyer = stmts.getPlayer.get(buyerUid);
    const seller = stmts.getPlayer.get(listing.seller_uid);
    if (!buyer || !seller) {
      throw new Error('PLAYER_NOT_FOUND');
    }
    if (buyer.gold < listing.price_gold) {
      throw new Error('INSUFFICIENT_GOLD');
    }

    const ts = nowMs();

    const markRes = stmts.markListingSold.run(buyerUid, ts, listingId);
    if (markRes.changes !== 1) {
      throw new Error('LISTING_ALREADY_SOLD');
    }

    const debitRes = stmts.debitPlayerGoldGuarded.run(listing.price_gold, ts, buyerUid, listing.price_gold);
    if (debitRes.changes !== 1) {
      throw new Error('INSUFFICIENT_GOLD');
    }

    stmts.creditPlayerGold.run(listing.price_gold, ts, listing.seller_uid);

    const existingBuyerItem = stmts.getInventoryItem.get(buyerUid, listing.item_id);
    const nextBuyerQty = (existingBuyerItem ? existingBuyerItem.qty : 0) + listing.qty;
    stmts.upsertInventoryItem.run(
      buyerUid,
      listing.item_id,
      listing.item_name,
      nextBuyerQty,
      existingBuyerItem ? existingBuyerItem.meta_json : '{}',
      ts
    );

    const updatedBuyer = stmts.getPlayer.get(buyerUid);
    const updatedSeller = stmts.getPlayer.get(listing.seller_uid);
    const refId = `market:${listingId}`;

    stmts.insertLedger.run(buyerUid, -listing.price_gold, updatedBuyer.gold, 'market_purchase', refId, ts);
    stmts.insertLedger.run(listing.seller_uid, listing.price_gold, updatedSeller.gold, 'market_sale', refId, ts);

    return {
      listingId,
      itemId: listing.item_id,
      itemName: listing.item_name,
      qty: listing.qty,
      priceGold: listing.price_gold,
      buyerUid,
      sellerUid: listing.seller_uid,
      buyerGold: updatedBuyer.gold,
      sellerGold: updatedSeller.gold,
    };
  });

  // ===== GUILDS =====
  function serializeGuildWithMembers(guildRow) {
    if (!guildRow) return null;
    const members = stmts.getGuildMembers.all(guildRow.id).map((m) => ({
      uid: m.uid,
      displayName: m.display_name,
      level: m.level,
      role: m.role,
      joinedAt: m.joined_at,
    }));
    return {
      id: guildRow.id,
      name: guildRow.name,
      tag: guildRow.tag,
      description: guildRow.description,
      eraId: guildRow.era_id,
      leaderUid: guildRow.leader_uid,
      createdAt: guildRow.created_at,
      memberCount: members.length,
      members,
    };
  }

  function getPlayerGuild(uid) {
    const membership = stmts.getGuildMemberByUid.get(uid);
    if (!membership) return null;
    const guildRow = stmts.getGuildById.get(membership.guild_id);
    return serializeGuildWithMembers(guildRow);
  }

  const createGuildTx = db.transaction((leaderUid, { name, tag = '', description = '', eraId = 'sukhothai' } = {}) => {
    const player = stmts.getPlayer.get(leaderUid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const existingMembership = stmts.getGuildMemberByUid.get(leaderUid);
    if (existingMembership) throw new Error('ALREADY_IN_GUILD');

    const cleanName = sanitizeText(name, 40);
    if (cleanName.length < 2) throw new Error('INVALID_GUILD_NAME');

    const dup = stmts.getGuildByNameCI.get(cleanName);
    if (dup) throw new Error('GUILD_NAME_TAKEN');

    const cleanTag = sanitizeText(tag, 8, '').toUpperCase();
    const cleanDesc = sanitizeText(description, 160, '');
    const cleanEra = sanitizeText(eraId || player.era_id, 48, 'sukhothai');
    const guildId = `gld_${crypto.randomBytes(6).toString('hex')}`;
    const ts = nowMs();

    stmts.insertGuild.run(guildId, cleanName, cleanTag, cleanDesc, cleanEra, leaderUid, ts);
    stmts.insertGuildMember.run(guildId, leaderUid, 'leader', ts);

    return serializeGuildWithMembers(stmts.getGuildById.get(guildId));
  });

  const joinGuildTx = db.transaction((uid, guildId) => {
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const cleanGuildId = sanitizeText(guildId, 64);
    const guildRow = stmts.getGuildById.get(cleanGuildId);
    if (!guildRow) throw new Error('GUILD_NOT_FOUND');

    const existingMembership = stmts.getGuildMemberByUid.get(uid);
    if (existingMembership) {
      if (existingMembership.guild_id === cleanGuildId) {
        return serializeGuildWithMembers(guildRow);
      }
      throw new Error('ALREADY_IN_GUILD');
    }

    const cntRow = stmts.countGuildMembers.get(cleanGuildId);
    if (Number(cntRow?.count || 0) >= MAX_GUILD_MEMBERS) {
      throw new Error('GUILD_FULL');
    }

    stmts.insertGuildMember.run(cleanGuildId, uid, 'member', nowMs());
    return serializeGuildWithMembers(stmts.getGuildById.get(cleanGuildId));
  });

  const leaveGuildTx = db.transaction((uid) => {
    const membership = stmts.getGuildMemberByUid.get(uid);
    if (!membership) throw new Error('NOT_IN_GUILD');

    const guildId = membership.guild_id;
    stmts.deleteGuildMember.run(guildId, uid);

    const remaining = stmts.getGuildMembers.all(guildId);
    if (remaining.length === 0) {
      stmts.deleteGuild.run(guildId);
      return { guildId, disbanded: true, guild: null };
    }

    if (membership.role === 'leader') {
      const nextLeader = remaining[0];
      stmts.updateGuildLeader.run(nextLeader.uid, guildId);
      stmts.promoteGuildMember.run(guildId, nextLeader.uid);
    }

    return {
      guildId,
      disbanded: false,
      guild: serializeGuildWithMembers(stmts.getGuildById.get(guildId)),
    };
  });

  function listGuilds(limit = 30) {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 30));
    return stmts.listGuilds.all(safeLimit).map((row) => ({
      id: row.id,
      name: row.name,
      tag: row.tag,
      description: row.description,
      eraId: row.era_id,
      leaderUid: row.leader_uid,
      leaderName: row.leader_name,
      memberCount: Number(row.member_count || 0),
      createdAt: row.created_at,
    }));
  }

  // ===== CROSS-DEVICE PLAYER MAIL =====
  const sendMailTx = db.transaction((fromUid, { toUid = '', toName = '', subject = '', body = '' } = {}) => {
    const sender = stmts.getPlayer.get(fromUid);
    if (!sender) throw new Error('PLAYER_NOT_FOUND');

    let recipient = null;
    const cleanToUid = sanitizeText(toUid, 128);
    if (cleanToUid) {
      recipient = stmts.getPlayer.get(cleanToUid);
    }
    if (!recipient && toName) {
      const cleanToName = sanitizeText(toName, 40);
      const found = stmts.findPlayerByNameCI.get(cleanToName);
      if (found) recipient = stmts.getPlayer.get(found.uid);
    }
    if (!recipient) throw new Error('RECIPIENT_NOT_FOUND');
    if (recipient.uid === fromUid) throw new Error('CANNOT_MAIL_SELF');

    const cleanSubject = sanitizeText(subject, 80, 'ข้อความจากผู้เล่น');
    const cleanBody = sanitizeText(body, 500);
    if (!cleanBody) throw new Error('EMPTY_MAIL_BODY');

    const ts = nowMs();
    const res = stmts.insertMail.run(fromUid, sender.display_name, recipient.uid, cleanSubject, cleanBody, ts);
    const created = stmts.getMailById.get(Number(res.lastInsertRowid));
    return {
      id: created.id,
      fromUid: created.from_uid,
      fromName: created.from_name,
      toUid: created.to_uid,
      toName: recipient.display_name,
      subject: created.subject,
      body: created.body,
      isRead: Boolean(created.is_read),
      createdAt: created.created_at,
      readAt: created.read_at,
    };
  });

  function getPlayerMail(uid, limit = 50) {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 50));
    const inbox = stmts.getInboxMail.all(uid, safeLimit).map((m) => ({
      id: m.id,
      fromUid: m.from_uid,
      fromName: m.from_name,
      toUid: m.to_uid,
      subject: m.subject,
      body: m.body,
      isRead: Boolean(m.is_read),
      createdAt: m.created_at,
      readAt: m.read_at,
    }));
    const sent = stmts.getSentMail.all(uid, safeLimit).map((m) => ({
      id: m.id,
      fromUid: m.from_uid,
      fromName: m.from_name,
      toUid: m.to_uid,
      toName: m.to_name || m.to_uid,
      subject: m.subject,
      body: m.body,
      isRead: Boolean(m.is_read),
      createdAt: m.created_at,
      readAt: m.read_at,
    }));
    const unreadRow = stmts.countUnreadMail.get(uid);
    return {
      inbox,
      sent,
      unreadCount: Number(unreadRow?.count || 0),
    };
  }

  function markMailRead(uid, mailId) {
    const id = Number.parseInt(String(mailId), 10);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('INVALID_MAIL_ID');
    const mail = stmts.getMailById.get(id);
    if (!mail || mail.to_uid !== uid) throw new Error('MAIL_NOT_FOUND');
    const ts = nowMs();
    stmts.markMailRead.run(ts, id, uid);
    return { id, isRead: true, readAt: ts };
  }

  // ===== EMAIL OTP (6-DIGIT, 10-MIN EXPIRY, RATE LIMITED) =====
  const createEmailOtpTx = db.transaction((email, otpHash, salt, opts = {}) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const ttlMs = Number(opts.ttlMs || 10 * 60 * 1000);
    const cooldownMs = opts.cooldownMs !== undefined ? Number(opts.cooldownMs) : 60 * 1000;
    const maxPerWindow = Number(opts.maxPerWindow || 5);
    const windowMs = Number(opts.windowMs || 15 * 60 * 1000);
    const ts = nowMs();

    const existing = stmts.getEmailOtp.get(cleanEmail);
    let nextWindowStart = ts;
    let nextCount = 1;

    if (existing) {
      if (cooldownMs > 0 && ts - existing.last_sent_at < cooldownMs) {
        const retryAfterSec = Math.ceil((cooldownMs - (ts - existing.last_sent_at)) / 1000);
        const err = new Error('OTP_COOLDOWN');
        err.retryAfterSec = retryAfterSec;
        throw err;
      }
      if (ts - existing.window_started_at < windowMs) {
        if (existing.request_count >= maxPerWindow) {
          const retryAfterSec = Math.ceil((windowMs - (ts - existing.window_started_at)) / 1000);
          const err = new Error('OTP_RATE_LIMITED');
          err.retryAfterSec = retryAfterSec;
          throw err;
        }
        nextWindowStart = existing.window_started_at;
        nextCount = existing.request_count + 1;
      }
    }

    const expiresAt = ts + ttlMs;
    stmts.upsertEmailOtp.run(cleanEmail, otpHash, salt, expiresAt, nextCount, nextWindowStart, ts, ts);
    return { email: cleanEmail, expiresAt, expiresInSec: Math.round(ttlMs / 1000) };
  });

  const verifyEmailOtpTx = db.transaction((email, rawCode, hashOtpFn) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(rawCode || '').trim();
    const row = stmts.getEmailOtp.get(cleanEmail);
    const ts = nowMs();

    if (!row) throw new Error('OTP_NOT_FOUND');
    if (row.verified_at) throw new Error('OTP_ALREADY_USED');
    if (ts > row.expires_at) throw new Error('OTP_EXPIRED');
    if (row.attempts >= 5) throw new Error('OTP_TOO_MANY_ATTEMPTS');

    const candidateHash = hashOtpFn(cleanCode, row.salt);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(row.otp_hash, 'hex');
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!match) {
      stmts.incrementOtpAttempts.run(cleanEmail);
      throw new Error('OTP_INVALID');
    }

    stmts.markOtpVerified.run(ts, cleanEmail);
    return { email: cleanEmail, verified: true, verifiedAt: ts };
  });

  function purgeExpiredEmailOtps(nowOverride, opts = {}) {
    const ts = Number.isFinite(Number(nowOverride)) ? Number(nowOverride) : nowMs();
    if (opts && opts.respectRateWindow === false) {
      const info = stmts.deleteExpiredEmailOtpsImmediate.run(ts);
      return Number(info?.changes || 0);
    }
    const rateWindowCutoff = ts - 15 * 60 * 1000;
    const verifiedRetentionCutoff = ts - 24 * 60 * 60 * 1000;
    const info = stmts.deleteExpiredEmailOtps.run(ts, rateWindowCutoff, verifiedRetentionCutoff);
    return Number(info?.changes || 0);
  }

  // ===== SERVER-AUTHORITATIVE REDEEM CODES (ZERO PAY-TO-WIN) =====
  const createRedeemCodeTx = db.transaction((adminUid, opts = {}) => {
    const rawCode = String(opts.code || '').trim().toUpperCase();
    if (!REDEEM_CODE_RE.test(rawCode)) {
      throw new Error('INVALID_REDEEM_CODE');
    }
    const existing = stmts.getRedeemCode.get(rawCode);
    if (existing) {
      throw new Error('REDEEM_CODE_EXISTS');
    }

    const title = sanitizeText(opts.title, 80, rawCode);
    const description = sanitizeText(opts.description, 200, '');
    const rawType = String(opts.rewardType || 'cosmetic').trim().toLowerCase();
    const rewardType = ['title', 'cosmetic', 'bonus', 'sponsor_cosmetic'].includes(rawType) ? rawType : 'cosmetic';
    const rewardValue = sanitizeText(opts.rewardValue, 80, title);
    const rewardGold = clampInt(opts.rewardGold, 0, MAX_REDEEM_BONUS_GOLD, 0);
    const itemId = sanitizeText(opts.itemId, 64, '');
    const itemName = sanitizeText(opts.itemName, 64, itemId ? title : '');
    const maxUses = clampInt(opts.maxUses, 1, 100_000, 100);
    const expiresInDays = Number(opts.expiresInDays);
    const ts = nowMs();
    const expiresAt = Number.isFinite(expiresInDays) && expiresInDays > 0
      ? ts + Math.min(365, expiresInDays) * 24 * 60 * 60 * 1000
      : null;

    stmts.insertRedeemCode.run(
      rawCode,
      title,
      description,
      rewardType,
      rewardValue,
      rewardGold,
      itemId,
      itemName,
      maxUses,
      expiresAt,
      sanitizeText(adminUid, 128, 'admin'),
      ts
    );

    const row = stmts.getRedeemCode.get(rawCode);
    return {
      code: row.code,
      title: row.title,
      description: row.description,
      rewardType: row.reward_type,
      rewardValue: row.reward_value,
      rewardGold: row.reward_gold,
      itemId: row.item_id,
      itemName: row.item_name,
      maxUses: row.max_uses,
      usedCount: row.used_count,
      expiresAt: row.expires_at,
      active: Boolean(row.active),
      createdAt: row.created_at,
    };
  });

  const redeemCodeTx = db.transaction((uid, rawCode) => {
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const code = String(rawCode || '').trim().toUpperCase();
    if (!REDEEM_CODE_RE.test(code)) throw new Error('INVALID_REDEEM_CODE');

    const row = stmts.getRedeemCode.get(code);
    if (!row || !row.active) throw new Error('REDEEM_CODE_NOT_FOUND');

    const ts = nowMs();
    if (row.expires_at && ts > row.expires_at) {
      throw new Error('REDEEM_CODE_EXPIRED');
    }

    const alreadyClaimed = stmts.getRedeemClaim.get(code, uid);
    if (alreadyClaimed) {
      throw new Error('REDEEM_ALREADY_CLAIMED');
    }

    const upd = stmts.incrementRedeemUse.run(code);
    if (upd.changes !== 1) {
      throw new Error('REDEEM_CODE_EXHAUSTED');
    }

    stmts.insertRedeemClaim.run(code, uid, ts);

    if (row.reward_gold > 0) {
      stmts.creditPlayerGold.run(row.reward_gold, ts, uid);
      const updatedForLedger = stmts.getPlayer.get(uid);
      stmts.insertLedger.run(uid, row.reward_gold, updatedForLedger.gold, `redeem:${code}`, code, ts);
    }

    if (row.item_id) {
      addInventoryItemTx(uid, row.item_id, row.item_name || row.title, 1, {
        cosmetic: true,
        source: 'redeem',
        code,
        rewardType: row.reward_type,
      });
    }

    return {
      code: row.code,
      title: row.title,
      description: row.description,
      rewardType: row.reward_type,
      rewardValue: row.reward_value,
      rewardGold: row.reward_gold,
      itemId: row.item_id,
      itemName: row.item_name,
      claimedAt: ts,
      player: serializePlayer(stmts.getPlayer.get(uid)),
    };
  });

  function listRedeemCodes(limit = 50) {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 50));
    return stmts.listRedeemCodes.all(safeLimit).map((row) => ({
      code: row.code,
      title: row.title,
      description: row.description,
      rewardType: row.reward_type,
      rewardValue: row.reward_value,
      rewardGold: row.reward_gold,
      itemId: row.item_id,
      itemName: row.item_name,
      maxUses: row.max_uses,
      usedCount: row.used_count,
      expiresAt: row.expires_at,
      active: Boolean(row.active),
      createdAt: row.created_at,
    }));
  }

  function updatePlayerPosition(uid, { eraId, cityId, roomId, x, y, locationHidden }) {
    const existing = stmts.getPlayer.get(uid);
    if (!existing) throw new Error('PLAYER_NOT_FOUND');

    const nextEra = sanitizeText(eraId, 48, existing.era_id);
    const nextCity = sanitizeText(cityId, 64, existing.city_id);
    const nextRoom = sanitizeText(roomId, 64, existing.room_id);
    const nextX = Number.isFinite(x) ? Math.max(0, Math.min(1000, Math.round(x))) : existing.x;
    const nextY = Number.isFinite(y) ? Math.max(0, Math.min(1000, Math.round(y))) : existing.y;
    const nextHidden = typeof locationHidden === 'boolean'
      ? (locationHidden ? 1 : 0)
      : existing.location_hidden;

    const ts = nowMs();
    stmts.updatePlayerPosition.run(nextEra, nextCity, nextRoom, nextX, nextY, nextHidden, ts, uid);
    return serializePlayer(stmts.getPlayer.get(uid));
  }

  function logChatMessage({ channel, roomKey = null, uid, displayName, message }) {
    const cleanChannel = sanitizeText(channel, 24, 'world');
    const cleanRoom = roomKey ? sanitizeText(roomKey, 160) : null;
    const cleanName = sanitizeText(displayName, 32, 'Player');
    const cleanMsg = sanitizeText(message, 240);
    if (!cleanMsg) return;
    stmts.insertChatLog.run(cleanChannel, cleanRoom, uid, cleanName, cleanMsg, nowMs());
  }

  // ===== ADMIN PLAYER MANAGEMENT, BANS, HEALTH PING & SAFE SQLITE BACKUP =====
  function getBan(uid) {
    const cleanUid = sanitizeText(uid, 128);
    if (!cleanUid) return null;
    const row = stmts.getBanByUid.get(cleanUid);
    if (!row) return null;
    return {
      uid: row.uid,
      reason: row.reason,
      bannedBy: row.banned_by,
      bannedAt: row.banned_at,
    };
  }

  function banPlayer(uid, reason = 'ละเมิดกติกาชุมชน', adminUid = 'super_admin') {
    const cleanUid = sanitizeText(uid, 128);
    if (!cleanUid) throw new Error('INVALID_UID');
    const cleanReason = sanitizeText(reason, 200, 'ละเมิดกติกาชุมชน');
    const cleanAdmin = sanitizeText(adminUid, 128, 'super_admin');
    const ts = nowMs();
    stmts.upsertBan.run(cleanUid, cleanReason, cleanAdmin, ts);
    return {
      uid: cleanUid,
      reason: cleanReason,
      bannedBy: cleanAdmin,
      bannedAt: ts,
    };
  }

  function unbanPlayer(uid) {
    const cleanUid = sanitizeText(uid, 128);
    if (!cleanUid) throw new Error('INVALID_UID');
    const res = stmts.deleteBan.run(cleanUid);
    return {
      uid: cleanUid,
      unbanned: Number(res?.changes || 0) > 0,
    };
  }

  function listPlayers({ search = '', limit = 100 } = {}) {
    const safeLimit = Math.max(1, Math.min(300, Number.parseInt(String(limit), 10) || 100));
    const cleanSearch = sanitizeText(search, 64, '');
    const rows = cleanSearch
      ? stmts.searchPlayersWithBan.all(`%${cleanSearch}%`, `%${cleanSearch}%`, safeLimit)
      : stmts.listAllPlayersWithBan.all(safeLimit);
    return rows.map((row) => ({
      uid: row.uid,
      displayName: row.display_name,
      eraId: row.era_id,
      level: row.level,
      gold: row.gold,
      updatedAt: row.updated_at,
      banned: Boolean(row.banned_at),
      banReason: row.ban_reason || '',
      bannedAt: row.banned_at || null,
    }));
  }

  function ping() {
    const t0 = nowMs();
    const row = stmts.pingQuery.get();
    return {
      ok: Boolean(row && row.ok === 1),
      latencyMs: Math.max(0, nowMs() - t0),
    };
  }

  async function backupToFile(destPath) {
    const resolvedDest = path.resolve(String(destPath || ''));
    if (!resolvedDest || !resolvedDest.endsWith('.sqlite')) {
      throw new Error('INVALID_BACKUP_PATH');
    }
    fs.mkdirSync(path.dirname(resolvedDest), { recursive: true });
    await db.backup(resolvedDest);
    return resolvedDest;
  }

  async function createBackup(backupDir) {
    const resolvedDir = path.resolve(String(backupDir || './backups'));
    fs.mkdirSync(resolvedDir, { recursive: true });
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp =
      `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-` +
      `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const rand = crypto.randomBytes(3).toString('hex');
    const filename = `thai-history-backup-${stamp}-${rand}.sqlite`;
    const resolvedDest = path.resolve(resolvedDir, filename);
    if (!resolvedDest.startsWith(resolvedDir + path.sep)) {
      throw new Error('INVALID_BACKUP_PATH');
    }
    await db.backup(resolvedDest);
    const stat = fs.statSync(resolvedDest);
    return {
      filename,
      relativePath: `backups/${filename}`,
      sizeBytes: stat.size,
      sizeKb: Math.max(1, Math.round((stat.size / 1024) * 10) / 10),
      createdAt: nowMs(),
    };
  }

  // ===== v34.6.0 PERSISTENT COMMUNITY DATA (STATS, POLLS, BUG REPORTS) =====
  const STAT_KEY_RE = /^[a-z0-9_:-]{2,48}$/;

  function incrementCommunityStat(statKey, delta = 1) {
    const cleanKey = String(statKey || '').trim().toLowerCase();
    if (!STAT_KEY_RE.test(cleanKey)) {
      throw new Error('INVALID_STAT_KEY');
    }
    const safeDelta = clampInt(delta, -1000, 1000, 1);
    const ts = nowMs();
    stmts.upsertCommunityStatDelta.run(cleanKey, safeDelta, ts);
    return { statKey: cleanKey, delta: safeDelta, updatedAt: ts };
  }

  function serializeCommunityPoll(row, viewerUid = '') {
    let options = [];
    try {
      const parsed = JSON.parse(row.options_json);
      if (Array.isArray(parsed)) options = parsed.map((o) => String(o));
    } catch {
      options = [];
    }
    const voteRows = stmts.getPollVoteCounts.all(row.id);
    const counts = options.map(() => 0);
    let totalVotes = 0;
    for (const vr of voteRows) {
      const idx = Number(vr.option_index);
      const count = Number(vr.votes || 0);
      if (idx >= 0 && idx < counts.length) {
        counts[idx] = count;
        totalVotes += count;
      }
    }
    let userVote = null;
    if (viewerUid) {
      const uv = stmts.getUserPollVote.get(row.id, viewerUid);
      if (uv && Number.isInteger(Number(uv.option_index))) {
        userVote = Number(uv.option_index);
      }
    }
    return {
      id: row.id,
      question: row.question,
      options: options.map((label, index) => ({
        index,
        label,
        votes: counts[index] || 0,
      })),
      totalVotes,
      userVote,
      active: Boolean(row.active),
      createdAt: row.created_at,
    };
  }

  function getCommunityOverview(viewerUid = '') {
    const statRows = stmts.listCommunityStats.all();
    const stats = {};
    for (const r of statRows) {
      stats[r.stat_key] = Number(r.value_int || 0);
    }
    const polls = stmts.listActiveCommunityPolls.all().map((row) => serializeCommunityPoll(row, viewerUid));
    return {
      stats,
      polls,
      totals: {
        registeredPlayers: Number(stmts.countPlayers.get()?.count || 0),
        guilds: Number(stmts.countGuilds.get()?.count || 0),
        saves: Number(stmts.countSaves.get()?.count || 0),
        bugReports: Number(stmts.countBugReports.get()?.count || 0),
      },
    };
  }

  const createCommunityPollTx = db.transaction(({ question, options, createdBy }) => {
    const cleanQuestion = sanitizeText(question, 180);
    if (cleanQuestion.length < 4) {
      throw new Error('INVALID_POLL_QUESTION');
    }
    if (!Array.isArray(options) || options.length < 2 || options.length > 6) {
      throw new Error('INVALID_POLL_OPTIONS');
    }
    const cleanOptions = options
      .map((opt) => sanitizeText(opt, 100))
      .filter((opt) => opt.length > 0);
    if (cleanOptions.length < 2) {
      throw new Error('INVALID_POLL_OPTIONS');
    }
    const id = `poll_${crypto.randomBytes(6).toString('hex')}`;
    const ts = nowMs();
    stmts.insertCommunityPoll.run(
      id,
      cleanQuestion,
      JSON.stringify(cleanOptions),
      sanitizeText(createdBy || 'admin', 64, 'admin'),
      ts
    );
    return serializeCommunityPoll(stmts.getCommunityPollById.get(id), '');
  });

  const castCommunityPollVoteTx = db.transaction((pollId, uid, optionIndex) => {
    const cleanPollId = sanitizeText(pollId, 64);
    const poll = stmts.getCommunityPollById.get(cleanPollId);
    if (!poll || !poll.active) {
      throw new Error('POLL_NOT_FOUND');
    }
    let options = [];
    try {
      options = JSON.parse(poll.options_json);
    } catch {
      options = [];
    }
    const idx = Number(optionIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) {
      throw new Error('INVALID_POLL_OPTION');
    }
    const ts = nowMs();
    stmts.upsertCommunityPollVote.run(cleanPollId, uid, idx, ts);
    stmts.upsertCommunityStatDelta.run('community_poll_votes', 1, ts);
    return serializeCommunityPoll(poll, uid);
  });

  const submitBugReportTx = db.transaction((uid, { category = 'general', summary = '', details = '', appVersion = '' } = {}) => {
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    const cleanCategory = ['general', 'audio', 'accessibility', 'network', 'gameplay', 'save'].includes(
      String(category || '').trim().toLowerCase()
    )
      ? String(category).trim().toLowerCase()
      : 'general';
    const cleanSummary = sanitizeText(summary, 160);
    if (cleanSummary.length < 4) {
      throw new Error('INVALID_BUG_SUMMARY');
    }
    const cleanDetails = sanitizeText(details, 1000, '');
    const cleanVersion = sanitizeText(appVersion, 32, '');
    const ts = nowMs();
    const res = stmts.insertBugReport.run(
      uid,
      player.display_name,
      cleanCategory,
      cleanSummary,
      cleanDetails,
      cleanVersion,
      ts
    );
    stmts.upsertCommunityStatDelta.run('bug_reports_submitted', 1, ts);
    return {
      id: Number(res.lastInsertRowid),
      category: cleanCategory,
      summary: cleanSummary,
      appVersion: cleanVersion,
      status: 'open',
      createdAt: ts,
    };
  });

  function listBugReports(limit = 50) {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 50));
    return stmts.listBugReports.all(safeLimit).map((r) => ({
      id: r.id,
      uid: r.uid,
      displayName: r.display_name,
      category: r.category,
      summary: r.summary,
      details: r.details,
      appVersion: r.app_version,
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  // ===== v33.0.0 FRIENDS, ATOMIC P2P TRADE ESCROW, WEEKLY GUILD QUESTS & WORLD EVENTS =====
  const WEEKLY_GUILD_QUEST_POOL = [
    {
      questId: 'sukhothai_trade_guard',
      title: 'คุ้มกันเส้นทางค้าขายสุโขทัยและปราบโจรป่า',
      targetCount: 10,
      rewardGold: 150,
      rewardCivicRep: 30,
    },
    {
      questId: 'ayutthaya_wall_defense',
      title: 'รวมพลังกิลด์ป้องกันกำแพงกรุงศรีอยุธยา',
      targetCount: 12,
      rewardGold: 180,
      rewardCivicRep: 35,
    },
    {
      questId: 'chaophraya_junk_escort',
      title: 'คุ้มกันขบวนเรือสำเภาเจ้าพระยาและต้านบอสโลก',
      targetCount: 10,
      rewardGold: 160,
      rewardCivicRep: 30,
    },
    {
      questId: 'thai_heritage_guardians',
      title: 'พิทักษ์คลังภูมิปัญญาและมรดกประวัติศาสตร์ไทย',
      targetCount: 8,
      rewardGold: 140,
      rewardCivicRep: 40,
    },
  ];

  function getCurrentWeekKey(ts = nowMs()) {
    // Use Asia/Bangkok (UTC+7) so weekly guild quests roll over at midnight Thailand time
    const d = new Date(ts + 7 * 3600 * 1000);
    const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function serializeGuildQuest(row) {
    if (!row) return null;
    return {
      guildId: row.guild_id,
      weekKey: row.week_key,
      questId: row.quest_id,
      title: row.title,
      targetCount: Number(row.target_count || 10),
      progressCount: Number(row.progress_count || 0),
      rewardGold: Number(row.reward_gold || 150),
      rewardCivicRep: Number(row.reward_civic_rep || 30),
      completed: Boolean(row.completed_at),
      completedAt: row.completed_at || null,
      updatedAt: row.updated_at,
    };
  }

  const addCivicRepTx = db.transaction((uid, repDelta) => {
    const delta = clampInt(repDelta, 1, 10_000, 0);
    if (delta <= 0) throw new Error('INVALID_CIVIC_REP');
    const player = stmts.getPlayer.get(uid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    const ts = nowMs();
    stmts.addPlayerCivicRep.run(delta, ts, uid);
    return serializePlayer(stmts.getPlayer.get(uid));
  });

  const addFriendTx = db.transaction((uid, targetIdentifier) => {
    const cleanUid = sanitizeText(uid, 128);
    const cleanTarget = sanitizeText(targetIdentifier, 128);
    if (!cleanUid || !cleanTarget) throw new Error('FRIEND_NOT_FOUND');

    let target = stmts.getPlayer.get(cleanTarget);
    if (!target) {
      const byName = stmts.findPlayerByNameCI.get(cleanTarget);
      if (byName && byName.uid) {
        target = stmts.getPlayer.get(byName.uid);
      }
    }
    if (!target) throw new Error('FRIEND_NOT_FOUND');
    if (target.uid === cleanUid) throw new Error('CANNOT_FRIEND_SELF');

    const countRow = stmts.countFriendsForUser.get(cleanUid);
    if (Number(countRow?.count || 0) >= 100) {
      throw new Error('FRIEND_LIST_FULL');
    }

    const ts = nowMs();
    stmts.insertFriend.run(cleanUid, target.uid, ts);
    return {
      friend: {
        uid: target.uid,
        displayName: target.display_name,
        level: target.level,
        eraId: target.era_id,
        cityId: target.city_id,
        roomId: target.room_id,
        locationHidden: Boolean(target.location_hidden),
        addedAt: ts,
      },
    };
  });

  const removeFriendTx = db.transaction((uid, friendUid) => {
    const cleanUid = sanitizeText(uid, 128);
    const cleanFriend = sanitizeText(friendUid, 128);
    if (!cleanUid || !cleanFriend) throw new Error('FRIEND_NOT_FOUND');
    const res = stmts.deleteFriend.run(cleanUid, cleanFriend);
    return { removed: Number(res?.changes || 0) > 0, friendUid: cleanFriend };
  });

  function listFriends(uid) {
    const cleanUid = sanitizeText(uid, 128);
    if (!cleanUid) return [];
    return stmts.listFriendsForUser.all(cleanUid).map((row) => ({
      uid: row.friend_uid,
      displayName: row.display_name,
      level: row.level,
      eraId: row.location_hidden ? 'hidden' : row.era_id,
      cityId: row.location_hidden ? 'hidden' : row.city_id,
      roomId: row.location_hidden ? 'hidden' : row.room_id,
      locationHidden: Boolean(row.location_hidden),
      addedAt: row.added_at,
    }));
  }

  function getFriendFollowerUids(uid) {
    const cleanUid = sanitizeText(uid, 128);
    if (!cleanUid) return [];
    return stmts.getFriendFollowers.all(cleanUid).map((row) => row.uid);
  }

  function normalizeTradeOffer(raw) {
    const offer = raw && typeof raw === 'object' ? raw : {};
    const gold = Number.isFinite(Number(offer.gold)) ? Math.max(0, Math.min(MAX_SAFE_GOLD, Math.floor(Number(offer.gold)))) : 0;
    const itemsIn = Array.isArray(offer.items) ? offer.items : [];
    const merged = new Map();
    for (const it of itemsIn.slice(0, 8)) {
      if (!it || typeof it !== 'object') continue;
      const itemId = sanitizeText(it.itemId, 64);
      const qty = Number.isFinite(Number(it.qty)) ? Math.floor(Number(it.qty)) : 0;
      if (!itemId || qty <= 0 || qty > MAX_SAFE_QTY) continue;
      merged.set(itemId, Math.min(MAX_SAFE_QTY, (merged.get(itemId) || 0) + qty));
    }
    const items = Array.from(merged.entries()).map(([itemId, qty]) => ({ itemId, qty }));
    return { gold, items };
  }

  const executeTradeEscrowTx = db.transaction((uidA, rawOfferA, uidB, rawOfferB, tradeId = '') => {
    const cleanA = sanitizeText(uidA, 128);
    const cleanB = sanitizeText(uidB, 128);
    if (!cleanA || !cleanB || cleanA === cleanB) {
      throw new Error('INVALID_TRADE_PARTIES');
    }
    const playerA = stmts.getPlayer.get(cleanA);
    const playerB = stmts.getPlayer.get(cleanB);
    if (!playerA || !playerB) throw new Error('PLAYER_NOT_FOUND');

    const offerA = normalizeTradeOffer(rawOfferA);
    const offerB = normalizeTradeOffer(rawOfferB);
    if (offerA.gold === 0 && offerA.items.length === 0 && offerB.gold === 0 && offerB.items.length === 0) {
      throw new Error('EMPTY_TRADE_OFFER');
    }

    if (playerA.gold < offerA.gold || playerB.gold < offerB.gold) {
      throw new Error('INSUFFICIENT_GOLD');
    }

    // Verify both inventories before mutating anything
    const resolvedItemsA = [];
    for (const reqItem of offerA.items) {
      const row = stmts.getInventoryItem.get(cleanA, reqItem.itemId);
      if (!row || row.qty < reqItem.qty) throw new Error('INSUFFICIENT_ITEM');
      resolvedItemsA.push({ ...reqItem, itemName: row.item_name, metaJson: row.meta_json || '{}', currentQty: row.qty });
    }
    const resolvedItemsB = [];
    for (const reqItem of offerB.items) {
      const row = stmts.getInventoryItem.get(cleanB, reqItem.itemId);
      if (!row || row.qty < reqItem.qty) throw new Error('INSUFFICIENT_ITEM');
      resolvedItemsB.push({ ...reqItem, itemName: row.item_name, metaJson: row.meta_json || '{}', currentQty: row.qty });
    }

    const ts = nowMs();
    const refId = sanitizeText(tradeId, 80, `trade:${ts}`);

    // Move gold safely via guarded debits
    if (offerA.gold > 0) {
      const resA = stmts.debitPlayerGoldGuarded.run(offerA.gold, ts, cleanA, offerA.gold);
      if (resA.changes !== 1) throw new Error('INSUFFICIENT_GOLD');
      stmts.creditPlayerGold.run(offerA.gold, ts, cleanB);
    }
    if (offerB.gold > 0) {
      const resB = stmts.debitPlayerGoldGuarded.run(offerB.gold, ts, cleanB, offerB.gold);
      if (resB.changes !== 1) throw new Error('INSUFFICIENT_GOLD');
      stmts.creditPlayerGold.run(offerB.gold, ts, cleanA);
    }

    const netDeltaA = offerB.gold - offerA.gold;
    const netDeltaB = offerA.gold - offerB.gold;
    const afterGoldA = stmts.getPlayer.get(cleanA).gold;
    const afterGoldB = stmts.getPlayer.get(cleanB).gold;

    if (netDeltaA !== 0) {
      stmts.insertLedger.run(cleanA, netDeltaA, afterGoldA, 'p2p_trade', refId, ts);
    }
    if (netDeltaB !== 0) {
      stmts.insertLedger.run(cleanB, netDeltaB, afterGoldB, 'p2p_trade', refId, ts);
    }

    // Move items atomically (debit both first, then credit both so same itemId swaps safely)
    for (const it of resolvedItemsA) {
      const rem = it.currentQty - it.qty;
      if (rem <= 0) stmts.deleteInventoryItem.run(cleanA, it.itemId);
      else stmts.upsertInventoryItem.run(cleanA, it.itemId, it.itemName, rem, it.metaJson, ts);
    }
    for (const it of resolvedItemsB) {
      const rem = it.currentQty - it.qty;
      if (rem <= 0) stmts.deleteInventoryItem.run(cleanB, it.itemId);
      else stmts.upsertInventoryItem.run(cleanB, it.itemId, it.itemName, rem, it.metaJson, ts);
    }

    for (const it of resolvedItemsA) {
      const destRow = stmts.getInventoryItem.get(cleanB, it.itemId);
      const nextQty = Math.min(MAX_SAFE_QTY, Number(destRow?.qty || 0) + it.qty);
      stmts.upsertInventoryItem.run(cleanB, it.itemId, destRow?.item_name || it.itemName, nextQty, destRow?.meta_json || it.metaJson, ts);
    }
    for (const it of resolvedItemsB) {
      const destRow = stmts.getInventoryItem.get(cleanA, it.itemId);
      const nextQty = Math.min(MAX_SAFE_QTY, Number(destRow?.qty || 0) + it.qty);
      stmts.upsertInventoryItem.run(cleanA, it.itemId, destRow?.item_name || it.itemName, nextQty, destRow?.meta_json || it.metaJson, ts);
    }

    return {
      tradeId: refId,
      playerA: serializePlayer(stmts.getPlayer.get(cleanA)),
      playerB: serializePlayer(stmts.getPlayer.get(cleanB)),
      offerA: { gold: offerA.gold, items: resolvedItemsA.map((i) => ({ itemId: i.itemId, itemName: i.itemName, qty: i.qty })) },
      offerB: { gold: offerB.gold, items: resolvedItemsB.map((i) => ({ itemId: i.itemId, itemName: i.itemName, qty: i.qty })) },
      completedAt: ts,
    };
  });

  const getOrCreateWeeklyGuildQuestTx = db.transaction((guildId) => {
    const cleanGuildId = sanitizeText(guildId, 80);
    if (!cleanGuildId) throw new Error('GUILD_NOT_FOUND');
    const weekKey = getCurrentWeekKey();
    let row = stmts.getGuildQuest.get(cleanGuildId, weekKey);
    if (!row) {
      let hash = 0;
      const seedStr = `${cleanGuildId}:${weekKey}`;
      for (let i = 0; i < seedStr.length; i += 1) {
        hash = ((hash << 5) - hash + seedStr.charCodeAt(i)) | 0;
      }
      const picked = WEEKLY_GUILD_QUEST_POOL[Math.abs(hash) % WEEKLY_GUILD_QUEST_POOL.length];
      const ts = nowMs();
      stmts.insertGuildQuest.run(
        cleanGuildId,
        weekKey,
        picked.questId,
        picked.title,
        picked.targetCount,
        picked.rewardGold,
        picked.rewardCivicRep,
        ts
      );
      row = stmts.getGuildQuest.get(cleanGuildId, weekKey);
    }
    return serializeGuildQuest(row);
  });

  const advanceGuildQuestTx = db.transaction((guildId, delta = 1) => {
    const cleanGuildId = sanitizeText(guildId, 80);
    if (!cleanGuildId) throw new Error('GUILD_NOT_FOUND');
    const step = clampInt(delta, 1, 5, 1);
    const quest = getOrCreateWeeklyGuildQuestTx(cleanGuildId);
    if (quest.completed) {
      return { quest, justCompleted: false, rewardedUids: [] };
    }
    const ts = nowMs();
    const nextProgress = Math.min(quest.targetCount, quest.progressCount + step);
    const justCompleted = nextProgress >= quest.targetCount;
    const completedAt = justCompleted ? ts : null;
    stmts.updateGuildQuestProgress.run(nextProgress, completedAt, ts, cleanGuildId, quest.weekKey);

    const rewardedUids = [];
    if (justCompleted) {
      const members = stmts.getGuildMembers.all(cleanGuildId);
      for (const m of members) {
        const p = stmts.getPlayer.get(m.uid);
        if (!p) continue;
        const nextGold = Math.min(MAX_SAFE_GOLD, p.gold + quest.rewardGold);
        const actualGold = nextGold - p.gold;
        if (actualGold > 0) {
          stmts.creditPlayerGold.run(actualGold, ts, m.uid);
          stmts.insertLedger.run(m.uid, actualGold, nextGold, 'guild_weekly_quest', `${cleanGuildId}:${quest.weekKey}`, ts);
        }
        stmts.addPlayerCivicRep.run(quest.rewardCivicRep, ts, m.uid);
        rewardedUids.push(m.uid);
      }
    }

    const updated = serializeGuildQuest(stmts.getGuildQuest.get(cleanGuildId, quest.weekKey));
    return { quest: updated, justCompleted, rewardedUids };
  });

  const claimWorldEventRewardTx = db.transaction((uid, eventCycleId, { expDelta = 50, goldDelta = 60, civicRepDelta = 15, reason = 'world_event' } = {}) => {
    const cleanUid = sanitizeText(uid, 128);
    const cleanCycle = sanitizeText(eventCycleId, 96);
    if (!cleanUid || !cleanCycle) throw new Error('INVALID_WORLD_EVENT');
    const existing = stmts.getWorldEventClaim.get(cleanCycle, cleanUid);
    if (existing) {
      throw new Error('WORLD_EVENT_ALREADY_CLAIMED');
    }
    const ts = nowMs();
    stmts.insertWorldEventClaim.run(cleanCycle, cleanUid, ts);
    const prog = addExpAndGoldTx(cleanUid, {
      expDelta: clampInt(expDelta, 0, 500, 50),
      goldDelta: clampInt(goldDelta, 0, 500, 60),
      reason,
      refId: cleanCycle,
    });
    const safeRep = clampInt(civicRepDelta, 0, 200, 15);
    if (safeRep > 0) {
      stmts.addPlayerCivicRep.run(safeRep, ts, cleanUid);
    }
    return {
      eventCycleId: cleanCycle,
      player: serializePlayer(stmts.getPlayer.get(cleanUid)),
      expDelta: clampInt(expDelta, 0, 500, 50),
      goldDelta: prog.goldDelta,
      civicRepDelta: safeRep,
    };
  });

  // ===== v34.0.0 DAILY HISTORY CHALLENGE, CLASSROOM ARENA & CO-OP CHRONICLE =====
  function getBangkokDateKey(nowDate = new Date()) {
    try {
      const formatted = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Bangkok',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(nowDate);
      if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) return formatted;
    } catch {
      // fallback below
    }
    const bkk = new Date(nowDate.getTime() + 7 * 3600 * 1000);
    return bkk.toISOString().slice(0, 10);
  }

  function isNextBangkokDay(prevDateKey, currDateKey) {
    if (!prevDateKey || !currDateKey) return false;
    const prevMs = Date.parse(`${prevDateKey}T00:00:00Z`);
    const currMs = Date.parse(`${currDateKey}T00:00:00Z`);
    if (Number.isNaN(prevMs) || Number.isNaN(currMs)) return false;
    return Math.round((currMs - prevMs) / 86_400_000) === 1;
  }

  function getDailyChallengeState(uid, dateKeyOverride = '') {
    const cleanUid = sanitizeText(uid, 128);
    const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(String(dateKeyOverride || ''))
      ? String(dateKeyOverride)
      : getBangkokDateKey();
    const row = stmts.getDailyChallenge.get(cleanUid);
    const todayLog = stmts.getDailyChallengeLog.get(cleanUid, dateKey);
    const dailyPack = getDailyChallengePublicQuestions(dateKey);
    return {
      dateKey,
      timezone: 'Asia/Bangkok',
      questions: dailyPack.questions,
      streak: Number(row?.streak || 0),
      bestStreak: Number(row?.best_streak || 0),
      totalScore: Number(row?.total_score || 0),
      lastDateKey: row?.last_date_key || '',
      completedToday: Boolean(todayLog),
      todayResult: todayLog
        ? {
            correctCount: todayLog.correct_count,
            totalQuestions: todayLog.total_questions,
            scoreEarned: todayLog.score_earned,
            submittedAt: todayLog.submitted_at,
          }
        : null,
    };
  }

  const submitDailyChallengeTx = db.transaction((uid, { dateKey = '', answers = null } = {}) => {
    const cleanUid = sanitizeText(uid, 128);
    const player = stmts.getPlayer.get(cleanUid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const serverToday = getBangkokDateKey();
    const requestedDate = String(dateKey || '').trim();
    if (requestedDate && requestedDate !== serverToday) {
      throw new Error('DAILY_DATE_MISMATCH');
    }
    const effectiveDate = serverToday;
    const existingLog = stmts.getDailyChallengeLog.get(cleanUid, effectiveDate);
    if (existingLog) {
      throw new Error('DAILY_ALREADY_COMPLETED');
    }
    if (!Array.isArray(answers)) {
      throw new Error('INVALID_DAILY_ANSWERS');
    }

    // Server-authoritative grading: ignore any client-supplied correctCount or totalQuestions
    const graded = gradeDailyAnswers(effectiveDate, answers);
    const safeTotal = Math.max(1, Number(graded.totalQuestions || 5));
    const safeCorrect = clampInt(graded.correctCount, 0, safeTotal, 0);
    const scoreEarned = safeCorrect * 20;
    const expEarned = safeCorrect * 30 + 25;
    const ts = nowMs();

    const prev = stmts.getDailyChallenge.get(cleanUid);
    const nextStreak = prev && isNextBangkokDay(prev.last_date_key, effectiveDate)
      ? Number(prev.streak || 0) + 1
      : 1;
    const nextBest = Math.max(Number(prev?.best_streak || 0), nextStreak);
    const nextTotalScore = Number(prev?.total_score || 0) + scoreEarned;

    stmts.insertDailyChallengeLog.run(cleanUid, effectiveDate, safeCorrect, safeTotal, scoreEarned, ts);
    stmts.upsertDailyChallenge.run(cleanUid, nextStreak, nextBest, nextTotalScore, effectiveDate, ts);
    const prog = addExpAndGoldTx(cleanUid, {
      expDelta: expEarned,
      goldDelta: 0,
      reason: 'daily_history_challenge',
      refId: `daily:${effectiveDate}`,
    });

    return {
      dateKey: effectiveDate,
      correctCount: safeCorrect,
      totalQuestions: safeTotal,
      scoreEarned,
      expEarned,
      streak: nextStreak,
      bestStreak: nextBest,
      totalScore: nextTotalScore,
      completedToday: true,
      results: graded.results,
      player: serializePlayer(stmts.getPlayer.get(cleanUid)),
      level: prog.level,
    };
  });

  function serializeClassroom(row) {
    if (!row) return null;
    let qIds = [];
    try {
      qIds = JSON.parse(row.question_ids_json || '[]');
      if (!Array.isArray(qIds)) qIds = [];
    } catch {
      qIds = [];
    }
    const questions = qIds
      .map((qid) => sanitizeQuestionForClient(getQuestionById(qid)))
      .filter(Boolean);
    const participants = stmts.listClassroomParticipants.all(row.code).map((p) => ({
      id: p.participant_key,
      name: p.nickname,
      correct: p.correct_count,
      answered: p.answered_count,
      score: p.score,
      updatedAt: p.updated_at,
    }));
    return {
      code: row.code,
      hostUid: row.host_uid,
      arenaId: row.arena_id,
      questionCount: row.question_count,
      questionIds: qIds,
      questions,
      status: row.status,
      participants,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  const createClassroomTx = db.transaction((hostUid, { arenaId = 'onet', questionCount = 5, questionIds = [] } = {}) => {
    const cleanHost = sanitizeText(hostUid, 128);
    const player = stmts.getPlayer.get(cleanHost);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const cleanArena = sanitizeText(arenaId, 32, 'onet');
    const requestedCount = clampInt(questionCount, 1, 20, 5);
    const dedupedValidIds = [];
    const seen = new Set();
    if (Array.isArray(questionIds)) {
      for (const rawId of questionIds.slice(0, 20)) {
        const cleanId = sanitizeText(rawId, 48);
        if (cleanId && !seen.has(cleanId) && getQuestionById(cleanId)) {
          seen.add(cleanId);
          dedupedValidIds.push(cleanId);
        }
      }
    }
    const finalIds =
      dedupedValidIds.length > 0
        ? dedupedValidIds
        : selectQuestionsForArena(cleanArena, requestedCount).map((q) => q.id);
    const safeCount = Math.max(1, Math.min(20, finalIds.length));
    const ts = nowMs();

    let code = '';
    for (let i = 0; i < 12; i += 1) {
      const candidate = String(crypto.randomInt(100000, 1000000));
      if (!stmts.getClassroom.get(candidate)) {
        code = candidate;
        break;
      }
    }
    if (!code) throw new Error('CLASSROOM_CODE_GENERATION_FAILED');

    stmts.insertClassroom.run(code, cleanHost, cleanArena, safeCount, JSON.stringify(finalIds), ts, ts);
    return serializeClassroom(stmts.getClassroom.get(code));
  });

  const joinClassroomTx = db.transaction((code, { nickname = '', uid = null } = {}) => {
    const cleanCode = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) throw new Error('INVALID_CLASSROOM_CODE');
    const room = stmts.getClassroom.get(cleanCode);
    if (!room || room.status !== 'open') throw new Error('CLASSROOM_NOT_FOUND');

    const cleanName = sanitizeText(nickname, 32);
    if (!cleanName) throw new Error('INVALID_NICKNAME');
    const partKey = uid ? `uid:${sanitizeText(uid, 128)}` : `nick:${cleanName.toLowerCase()}`;
    const existing = stmts.getClassroomParticipant.get(cleanCode, partKey);
    const ts = nowMs();
    if (!existing) {
      stmts.upsertClassroomParticipant.run(cleanCode, partKey, cleanName, uid || null, 0, 0, 0, ts);
    }
    return serializeClassroom(stmts.getClassroom.get(cleanCode));
  });

  const submitClassroomAnswerTx = db.transaction((code, { nickname = '', uid = null, questionId = '', choiceIndex = null } = {}) => {
    const cleanCode = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) throw new Error('INVALID_CLASSROOM_CODE');
    const room = stmts.getClassroom.get(cleanCode);
    if (!room || room.status !== 'open') throw new Error('CLASSROOM_NOT_FOUND');

    let roomQuestionIds = [];
    try {
      roomQuestionIds = JSON.parse(room.question_ids_json || '[]');
      if (!Array.isArray(roomQuestionIds)) roomQuestionIds = [];
    } catch {
      roomQuestionIds = [];
    }

    const cleanQuestionId = sanitizeText(questionId, 48);
    if (!cleanQuestionId || !roomQuestionIds.includes(cleanQuestionId)) {
      throw new Error('CLASSROOM_QUESTION_NOT_IN_ROOM');
    }

    const graded = gradeQuestionAnswer(cleanQuestionId, choiceIndex);
    if (!graded.ok) {
      throw new Error(graded.error || 'INVALID_CHOICE_INDEX');
    }

    const cleanName = sanitizeText(nickname, 32, 'นักเรียน');
    const partKey = uid ? `uid:${sanitizeText(uid, 128)}` : `nick:${cleanName.toLowerCase()}`;

    // Prevent duplicate scoring for the same (roomCode, participantKey, questionId)
    const alreadyAnswered = stmts.getClassroomAnswer.get(cleanCode, partKey, cleanQuestionId);
    if (alreadyAnswered) {
      throw new Error('CLASSROOM_DUPLICATE_ANSWER');
    }

    const existing = stmts.getClassroomParticipant.get(cleanCode, partKey);
    const prevAnswered = Number(existing?.answered_count || 0);
    const prevCorrect = Number(existing?.correct_count || 0);
    const nextAnswered = Math.min(room.question_count, prevAnswered + 1);
    const nextCorrect = Math.min(room.question_count, prevCorrect + (graded.correct ? 1 : 0));
    const nextScore = nextCorrect * 20;
    const ts = nowMs();

    stmts.insertClassroomAnswer.run(
      cleanCode,
      partKey,
      cleanQuestionId,
      graded.choiceIndex,
      graded.correct ? 1 : 0,
      ts
    );

    stmts.upsertClassroomParticipant.run(
      cleanCode,
      partKey,
      existing?.nickname || cleanName,
      uid || existing?.uid || null,
      nextCorrect,
      nextAnswered,
      nextScore,
      ts
    );

    return {
      room: serializeClassroom(stmts.getClassroom.get(cleanCode)),
      grading: {
        questionId: cleanQuestionId,
        choiceIndex: graded.choiceIndex,
        correct: graded.correct,
        correctIndex: graded.correctIndex,
        explanation: graded.explanation,
        pointsAwarded: graded.correct ? 20 : 0,
      },
    };
  });

  function getClassroom(code) {
    const cleanCode = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) return null;
    return serializeClassroom(stmts.getClassroom.get(cleanCode));
  }

  // Canonical server-authoritative Co-op Chronicle missions (synced 1:1 with game_v34_academy.js)
  const COOP_MISSION_SPECS = Object.freeze({
    coop_sukhothai: Object.freeze({
      id: 'coop_sukhothai',
      stages: Object.freeze([
        Object.freeze({ beaconDir: 'left', archivistAnswerIndex: 1, choicesCount: 4 }),
        Object.freeze({ beaconDir: 'right', archivistAnswerIndex: 0, choicesCount: 4 }),
      ]),
    }),
    coop_ayutthaya: Object.freeze({
      id: 'coop_ayutthaya',
      stages: Object.freeze([
        Object.freeze({ beaconDir: 'center', archivistAnswerIndex: 0, choicesCount: 4 }),
        Object.freeze({ beaconDir: 'left', archivistAnswerIndex: 1, choicesCount: 4 }),
      ]),
    }),
    coop_thonburi: Object.freeze({
      id: 'coop_thonburi',
      stages: Object.freeze([
        Object.freeze({ beaconDir: 'right', archivistAnswerIndex: 2, choicesCount: 4 }),
        Object.freeze({ beaconDir: 'center', archivistAnswerIndex: 0, choicesCount: 4 }),
      ]),
    }),
    coop_rattanakosin: Object.freeze({
      id: 'coop_rattanakosin',
      stages: Object.freeze([
        Object.freeze({ beaconDir: 'left', archivistAnswerIndex: 2, choicesCount: 4 }),
        Object.freeze({ beaconDir: 'right', archivistAnswerIndex: 2, choicesCount: 4 }),
      ]),
    }),
  });

  const VALID_COOP_DIRS = new Set(['left', 'center', 'right']);

  function serializeCoopParty(row) {
    if (!row) return null;
    const spec = COOP_MISSION_SPECS[row.mission_id] || COOP_MISSION_SPECS.coop_sukhothai;
    const actions = stmts.getCoopStageActions.all(row.code).map((a) => ({
      stageIndex: a.stage_index,
      role: a.role,
      uid: a.uid,
      completedAt: a.completed_at,
    }));
    return {
      code: row.code,
      missionId: row.mission_id,
      hostUid: row.host_uid,
      hostName: row.host_name,
      hostRole: row.host_role,
      partnerUid: row.partner_uid,
      partnerName: row.partner_name,
      partnerRole: row.partner_role,
      stageIndex: row.stage_index,
      totalStages: spec.stages.length,
      scoutDone: Boolean(row.scout_done),
      archivistDone: Boolean(row.archivist_done),
      completed: Boolean(row.completed),
      rewardGranted: Boolean(row.reward_granted),
      stageActions: actions,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  const createCoopPartyTx = db.transaction((hostUid, { missionId = 'coop_sukhothai', role = 'scout', displayName = '' } = {}) => {
    const cleanHost = sanitizeText(hostUid, 128);
    const player = stmts.getPlayer.get(cleanHost);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const rawMission = sanitizeText(missionId, 48, 'coop_sukhothai');
    if (!Object.prototype.hasOwnProperty.call(COOP_MISSION_SPECS, rawMission)) {
      throw new Error('INVALID_COOP_MISSION');
    }
    const cleanMission = rawMission;
    const cleanRole = role === 'archivist' ? 'archivist' : 'scout';
    const cleanName = sanitizeText(displayName || player.display_name, 32, player.display_name);
    const code = `COOP${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const ts = nowMs();

    stmts.insertCoopParty.run(code, cleanMission, cleanHost, cleanName, cleanRole, ts, ts);
    return serializeCoopParty(stmts.getCoopParty.get(code));
  });

  const joinCoopPartyTx = db.transaction((uid, { code = '', displayName = '' } = {}) => {
    const cleanUid = sanitizeText(uid, 128);
    const player = stmts.getPlayer.get(cleanUid);
    if (!player) throw new Error('PLAYER_NOT_FOUND');

    const cleanCode = sanitizeText(code, 16).toUpperCase();
    const party = stmts.getCoopParty.get(cleanCode);
    if (!party) throw new Error('COOP_PARTY_NOT_FOUND');
    if (party.host_uid === cleanUid) {
      return { ...serializeCoopParty(party), assignedRole: party.host_role };
    }
    if (party.partner_uid && party.partner_uid !== cleanUid) {
      throw new Error('COOP_PARTY_FULL');
    }
    const partnerRole = party.host_role === 'scout' ? 'archivist' : 'scout';
    const cleanName = sanitizeText(displayName || player.display_name, 32, player.display_name);
    if (!party.partner_uid) {
      stmts.joinCoopParty.run(cleanUid, cleanName, partnerRole, nowMs(), cleanCode);
    }
    const updated = stmts.getCoopParty.get(cleanCode);
    return { ...serializeCoopParty(updated), assignedRole: updated.partner_role || partnerRole };
  });

  const submitCoopActionTx = db.transaction((uid, { code = '', role = '', stageIndex = undefined, direction = undefined, choiceIndex = undefined, action = null } = {}) => {
    const cleanUid = sanitizeText(uid, 128);
    const cleanCode = sanitizeText(code, 16).toUpperCase();
    const party = stmts.getCoopParty.get(cleanCode);
    if (!party) throw new Error('COOP_PARTY_NOT_FOUND');

    // 1. Strict membership verification
    const isHost = party.host_uid === cleanUid;
    const isPartner = Boolean(party.partner_uid) && party.partner_uid === cleanUid;
    if (!isHost && !isPartner) {
      throw new Error('FORBIDDEN_COOP_MEMBER');
    }

    // 2. Determine effectiveRole exclusively from database (host_role or partner_role)
    const effectiveRole = isHost ? party.host_role : party.partner_role;
    if (effectiveRole !== 'scout' && effectiveRole !== 'archivist') {
      throw new Error('ROLE_MISMATCH');
    }
    const requestedRole = typeof role === 'string' ? role.trim().toLowerCase() : '';
    if (requestedRole && requestedRole !== effectiveRole) {
      throw new Error('ROLE_MISMATCH');
    }

    // Already completed missions are immutable and never award EXP twice
    if (party.completed) {
      return serializeCoopParty(party);
    }

    // 3. Validate stageIndex strictly matches party's active stage
    const parsedStage = Number(stageIndex);
    if (
      stageIndex === null ||
      stageIndex === undefined ||
      stageIndex === '' ||
      !Number.isInteger(parsedStage) ||
      parsedStage !== party.stage_index
    ) {
      throw new Error('COOP_STAGE_MISMATCH');
    }

    const missionSpec = COOP_MISSION_SPECS[party.mission_id];
    const stageSpec = missionSpec && missionSpec.stages[party.stage_index];
    if (!missionSpec || !stageSpec) {
      throw new Error('INVALID_COOP_MISSION');
    }

    // 4. Server-side validation of authentic role action payload (no client verified flag)
    const actionObj = action && typeof action === 'object' ? action : {};
    let normalizedPayloadJson = '';

    if (effectiveRole === 'scout') {
      const rawDir =
        direction !== undefined
          ? direction
          : (actionObj.direction !== undefined ? actionObj.direction : actionObj.beaconDir);
      const cleanDir = typeof rawDir === 'string' ? rawDir.trim().toLowerCase() : '';
      if (!VALID_COOP_DIRS.has(cleanDir)) {
        throw new Error('INVALID_COOP_ACTION');
      }
      if (cleanDir !== stageSpec.beaconDir) {
        throw new Error('COOP_ACTION_INCORRECT');
      }
      normalizedPayloadJson = JSON.stringify({ direction: cleanDir });
    } else {
      const rawChoice =
        choiceIndex !== undefined
          ? choiceIndex
          : (actionObj.choiceIndex !== undefined ? actionObj.choiceIndex : actionObj.answerIndex);
      const parsedChoice = Number(rawChoice);
      if (
        rawChoice === null ||
        rawChoice === undefined ||
        rawChoice === '' ||
        !Number.isInteger(parsedChoice) ||
        parsedChoice < 0 ||
        parsedChoice >= stageSpec.choicesCount
      ) {
        throw new Error('INVALID_COOP_ACTION');
      }
      if (parsedChoice !== stageSpec.archivistAnswerIndex) {
        throw new Error('COOP_ACTION_INCORRECT');
      }
      normalizedPayloadJson = JSON.stringify({ choiceIndex: parsedChoice });
    }

    // 5. Persist per-stage authenticated UID + role completion
    const ts = nowMs();
    const existingAction = stmts.getCoopStageAction.get(cleanCode, party.stage_index, effectiveRole);
    if (!existingAction) {
      stmts.insertCoopStageAction.run(
        cleanCode,
        party.stage_index,
        effectiveRole,
        cleanUid,
        normalizedPayloadJson,
        ts
      );
    } else if (existingAction.uid !== cleanUid) {
      throw new Error('ROLE_MISMATCH');
    }

    // 6. Recompute stage progression strictly from persisted per-stage UID actions
    const stageRows = stmts.getCoopStageActionsForStage.all(cleanCode, party.stage_index);
    const scoutRow = stageRows.find((r) => r.role === 'scout');
    const archivistRow = stageRows.find((r) => r.role === 'archivist');

    let nextStage = party.stage_index;
    let nextScout = Boolean(scoutRow);
    let nextArchivist = Boolean(archivistRow);
    let nextCompleted = Boolean(party.completed);
    let nextRewardGranted = Boolean(party.reward_granted);

    const hasDistinctPartner = Boolean(party.partner_uid) && party.partner_uid !== party.host_uid;
    const validTwoPlayerStageClear =
      Boolean(scoutRow) &&
      Boolean(archivistRow) &&
      hasDistinctPartner &&
      scoutRow.uid !== archivistRow.uid &&
      (scoutRow.uid === party.host_uid || scoutRow.uid === party.partner_uid) &&
      (archivistRow.uid === party.host_uid || archivistRow.uid === party.partner_uid);

    if (validTwoPlayerStageClear) {
      if (nextStage + 1 >= missionSpec.stages.length) {
        nextCompleted = true;
        if (!nextRewardGranted) {
          addExpAndGoldTx(party.host_uid, { expDelta: 120, goldDelta: 0, reason: 'coop_chronicle_clear', refId: cleanCode });
          addExpAndGoldTx(party.partner_uid, { expDelta: 120, goldDelta: 0, reason: 'coop_chronicle_clear', refId: cleanCode });
          nextRewardGranted = true;
        }
      } else {
        nextStage += 1;
        nextScout = false;
        nextArchivist = false;
      }
    }

    stmts.updateCoopPartyProgress.run(
      nextStage,
      nextScout ? 1 : 0,
      nextArchivist ? 1 : 0,
      nextCompleted ? 1 : 0,
      nextRewardGranted ? 1 : 0,
      ts,
      cleanCode
    );
    return serializeCoopParty(stmts.getCoopParty.get(cleanCode));
  });

  function getCoopParty(code) {
    const cleanCode = sanitizeText(code, 16).toUpperCase();
    if (!cleanCode) return null;
    return serializeCoopParty(stmts.getCoopParty.get(cleanCode));
  }

  return {
    getPlayer(uid) {
      return serializePlayer(stmts.getPlayer.get(uid));
    },
    getOrCreatePlayer(uid, displayName) {
      return getOrCreatePlayerTx(uid, displayName);
    },
    getPlayerSave,
    upsertPlayerSaveTx,
    getLeaderboard,
    updatePlayerPosition,
    adjustGoldTx,
    addExpAndGoldTx,
    addCivicRepTx,
    transferGiftTx,
    addInventoryItemTx,
    getInventory(uid) {
      return stmts.getInventory.all(uid).map((row) => ({
        itemId: row.item_id,
        itemName: row.item_name,
        qty: row.qty,
        meta: JSON.parse(row.meta_json || '{}'),
        updatedAt: row.updated_at,
      }));
    },
    createMarketListingTx,
    cancelMarketListingTx,
    buyMarketListingTx,
    listOpenMarket(limit = 50) {
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 50));
      return stmts.listOpenMarket.all(safeLimit).map((row) => ({
        id: row.id,
        sellerUid: row.seller_uid,
        sellerName: row.seller_name,
        itemId: row.item_id,
        itemName: row.item_name,
        qty: row.qty,
        priceGold: row.price_gold,
        status: row.status,
        createdAt: row.created_at,
      }));
    },
    getLedgerForPlayer(uid, limit = 50) {
      const safeLimit = Math.max(1, Math.min(200, Number.parseInt(String(limit), 10) || 50));
      return stmts.getLedgerForPlayer.all(uid, safeLimit);
    },
    logChatMessage,
    // Guilds & Weekly Quests
    getPlayerGuild,
    createGuildTx,
    joinGuildTx,
    leaveGuildTx,
    listGuilds,
    getOrCreateWeeklyGuildQuest: getOrCreateWeeklyGuildQuestTx,
    advanceGuildQuestTx,
    // Friends
    addFriendTx,
    removeFriendTx,
    listFriends,
    getFriendFollowerUids,
    // P2P Atomic Trade Escrow
    executeTradeEscrowTx,
    // World Event Claims
    claimWorldEventRewardTx,
    // v34.0.0 Daily Challenge, Classroom & Co-op Chronicle
    getBangkokDateKey,
    getDailyChallengeState,
    submitDailyChallengeTx,
    createClassroomTx,
    joinClassroomTx,
    submitClassroomAnswerTx,
    getClassroom,
    createCoopPartyTx,
    joinCoopPartyTx,
    submitCoopActionTx,
    getCoopParty,
    // Mail
    sendMailTx,
    getPlayerMail,
    markMailRead,
    // Email OTP
    createEmailOtpTx,
    verifyEmailOtpTx,
    purgeExpiredEmailOtps,
    countEmailOtps() {
      return Number(stmts.countEmailOtps.get()?.count || 0);
    },
    // Redeem Codes
    createRedeemCodeTx,
    redeemCodeTx,
    listRedeemCodes,
    // Community persistent APIs (v34.6.0)
    incrementCommunityStat,
    getCommunityOverview,
    createCommunityPollTx,
    castCommunityPollVoteTx,
    submitBugReportTx,
    listBugReports,
    // Admin ops & backups
    getBan,
    banPlayer,
    unbanPlayer,
    listPlayers,
    ping,
    backupToFile,
    createBackup,
    getStats() {
      const playersRow = stmts.countPlayers.get();
      const listingsRow = stmts.countOpenListings.get();
      const savesRow = stmts.countSaves.get();
      const guildsRow = stmts.countGuilds.get();
      const mailRow = stmts.countMail.get();
      const redeemRow = stmts.countActiveRedeemCodes.get();
      const bannedRow = stmts.countBannedUsers.get();
      const friendsRow = stmts.countFriends.get();
      const classroomsRow = stmts.countClassrooms.get();
      const coopRow = stmts.countCoopParties.get();
      const bugReportsRow = stmts.countBugReports.get();
      return {
        totalRegisteredPlayers: Number(playersRow?.count || 0),
        openMarketListings: Number(listingsRow?.count || 0),
        totalSaves: Number(savesRow?.count || 0),
        totalGuilds: Number(guildsRow?.count || 0),
        totalMail: Number(mailRow?.count || 0),
        activeRedeemCodes: Number(redeemRow?.count || 0),
        bannedPlayers: Number(bannedRow?.count || 0),
        totalFriends: Number(friendsRow?.count || 0),
        totalClassrooms: Number(classroomsRow?.count || 0),
        totalCoopParties: Number(coopRow?.count || 0),
        totalBugReports: Number(bugReportsRow?.count || 0),
      };
    },
    close() {
      db.close();
    },
  };
}

export default createDatabase;
