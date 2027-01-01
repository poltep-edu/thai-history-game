import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { createGameServer, redactSensitiveText } from '../src/server.js';
import { getDailyChallengeQuestions, getQuestionById } from '../src/question_bank.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_VERSION = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../version.json'), 'utf8')
).version;
const GS_PKG_VERSION = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8')
).version;

function waitForMessage(ws, predicate, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Timed out waiting for WebSocket message'));
    }, timeoutMs);

    function onMessage(raw) {
      let msg;
      try {
        msg = JSON.parse(raw.toString('utf8'));
      } catch {
        return;
      }
      if (predicate(msg)) {
        cleanup();
        resolve(msg);
      }
    }

    function onError(err) {
      cleanup();
      reject(err);
    }

    function cleanup() {
      clearTimeout(timer);
      ws.off('message', onMessage);
      ws.off('error', onError);
    }

    ws.on('message', onMessage);
    ws.on('error', onError);
  });
}

function makeDevToken(uid, displayName) {
  return `dev:${uid}:${encodeURIComponent(displayName)}`;
}

async function connectAuthenticatedClient(baseWsUrl, token) {
  const ws = new WebSocket(baseWsUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: 'https://poltep-edu.github.io',
    },
  });
  const authOkPromise = waitForMessage(ws, (m) => m.type === 'auth_ok');
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });
  const authOk = await authOkPromise;
  return { ws, authOk };
}

describe('THAI HISTORY Game Server smoke & security tests', () => {
  let server;
  let baseUrl;
  let baseWsUrl;
  let tempDir;
  let backupDir;
  const capturedOtps = new Map();
  const capturedSmtpTests = [];
  const SUPER_ADMIN_UID = 'rlruYYwU5ZMJiVQYBv61oT87wPo1';

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thai-history-gs-'));
    const dbPath = path.join(tempDir, 'test.sqlite');
    backupDir = path.join(tempDir, 'backups');

    server = createGameServer({
      nodeEnv: 'test',
      isProduction: false,
      host: '127.0.0.1',
      port: 0,
      dbPath,
      backupDir,
      devAuthBypass: true,
      allowedOrigins: ['https://poltep-edu.github.io'],
      rateLimitMsgMs: 1500,
      otpCooldownMs: 2000,
      onOtpSent: ({ email, code }) => {
        capturedOtps.set(email, code);
      },
      onSmtpTest: async ({ toEmail, adminUid }) => {
        capturedSmtpTests.push({ toEmail, adminUid });
      },
    });

    const { port } = await server.start();
    baseUrl = `http://127.0.0.1:${port}`;
    baseWsUrl = `ws://127.0.0.1:${port}/ws`;
  });

  after(async () => {
    if (server) {
      await server.stop();
    }
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('serves privacy-safe aggregate metrics on GET /health with zero PII', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.status, 'ok');
    assert.equal(body.version, ROOT_VERSION);
    assert.equal(body.version, GS_PKG_VERSION);
    assert.equal(typeof body.onlinePlayers, 'number');
    assert.equal(typeof body.totalConnections, 'number');
    assert.equal(typeof body.activeRooms, 'number');
    assert.equal(typeof body.activeParties, 'number');
    assert.equal(typeof body.uptimeSec, 'number');
    assert.equal(typeof body.totalSaves, 'number');
    assert.equal(typeof body.totalGuilds, 'number');

    // Strictly verify zero PII keys appear on /health
    for (const forbidden of ['players', 'uids', 'emails', 'tokens', 'names']) {
      assert.equal(forbidden in body, false);
    }
  });

  it('authenticates POST /api/session and rejects missing token', async () => {
    const unauth = await fetch(`${baseUrl}/api/session`, { method: 'POST' });
    assert.equal(unauth.status, 401);

    const okRes = await fetch(`${baseUrl}/api/session`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer dev:player_alpha:Somchai',
        Origin: 'https://poltep-edu.github.io',
      },
    });
    assert.equal(okRes.status, 200);
    const data = await okRes.json();
    assert.equal(data.ok, true);
    assert.equal(data.player.uid, 'player_alpha');
    assert.equal(data.player.gold, 100);
    assert.equal(data.wsPath, '/ws');
  });

  it('rejects client-forged gold modification commands over WebSocket', async () => {
    const { ws, authOk } = await connectAuthenticatedClient(
      baseWsUrl,
      'dev:cheat_tester:Tester'
    );
    try {
      assert.equal(authOk.player.gold, 100);

      const err1Promise = waitForMessage(ws, (m) => m.type === 'error');
      ws.send(JSON.stringify({ type: 'set_gold', gold: 999999 }));
      const err1 = await err1Promise;
      assert.equal(err1.code, 'FORBIDDEN_CLIENT_MUTATION');

      const err2Promise = waitForMessage(ws, (m) => m.type === 'error');
      ws.send(JSON.stringify({ type: 'add_gold', amount: 50000 }));
      const err2 = await err2Promise;
      assert.equal(err2.code, 'FORBIDDEN_CLIENT_MUTATION');

      const err3Promise = waitForMessage(ws, (m) => m.type === 'error');
      ws.send(JSON.stringify({ type: 'move', dx: 5, dy: 0, gold: 888888 }));
      const err3 = await err3Promise;
      assert.equal(err3.code, 'FORBIDDEN_CLIENT_MUTATION');

      const persisted = server.db.getPlayer('cheat_tester');
      assert.equal(persisted.gold, 100);
    } finally {
      ws.close();
    }
  });

  it('enforces atomic market purchase preventing negative gold and double-buy', async () => {
    const sellerConn = await connectAuthenticatedClient(baseWsUrl, 'dev:seller_one:Merchant');
    const buyerConn = await connectAuthenticatedClient(baseWsUrl, 'dev:buyer_one:Traveler');

    try {
      server.db.addInventoryItemTx('seller_one', 'sukhothai_sword', 'ดาบสุโขทัย', 2);

      const expensiveListedPromise = waitForMessage(sellerConn.ws, (m) => m.type === 'market_listed');
      sellerConn.ws.send(
        JSON.stringify({
          type: 'market_list',
          itemId: 'sukhothai_sword',
          itemName: 'ดาบสุโขทัย',
          qty: 1,
          priceGold: 250,
        })
      );
      const expensiveListed = await expensiveListedPromise;
      const expensiveId = expensiveListed.listing.id;

      const insufficientPromise = waitForMessage(buyerConn.ws, (m) => m.type === 'error');
      buyerConn.ws.send(JSON.stringify({ type: 'market_buy', listingId: expensiveId }));
      const insufficientErr = await insufficientPromise;
      assert.equal(insufficientErr.code, 'INSUFFICIENT_GOLD');

      assert.equal(server.db.getPlayer('buyer_one').gold, 100);
      assert.equal(server.db.getPlayer('seller_one').gold, 100);

      const fairListedPromise = waitForMessage(sellerConn.ws, (m) => m.type === 'market_listed');
      sellerConn.ws.send(
        JSON.stringify({
          type: 'market_list',
          itemId: 'sukhothai_sword',
          itemName: 'ดาบสุโขทัย',
          qty: 1,
          priceGold: 60,
        })
      );
      const fairListed = await fairListedPromise;
      const fairId = fairListed.listing.id;

      const purchasedPromise = waitForMessage(buyerConn.ws, (m) => m.type === 'market_purchased');
      const sellerPaidPromise = waitForMessage(
        sellerConn.ws,
        (m) => m.type === 'economy_update' && m.reason === 'market_sale'
      );
      buyerConn.ws.send(JSON.stringify({ type: 'market_buy', listingId: fairId }));

      const purchased = await purchasedPromise;
      const sellerPaid = await sellerPaidPromise;

      assert.equal(purchased.gold, 40);
      assert.equal(sellerPaid.gold, 160);
      assert.equal(server.db.getPlayer('buyer_one').gold, 40);
      assert.equal(server.db.getPlayer('seller_one').gold, 160);

      const buyerInv = server.db.getInventory('buyer_one');
      assert.equal(buyerInv.length, 1);
      assert.equal(buyerInv[0].itemId, 'sukhothai_sword');
      assert.equal(buyerInv[0].qty, 1);

      const doubleBuyPromise = waitForMessage(buyerConn.ws, (m) => m.type === 'error');
      buyerConn.ws.send(JSON.stringify({ type: 'market_buy', listingId: fairId }));
      const doubleBuyErr = await doubleBuyPromise;
      assert.equal(doubleBuyErr.code, 'LISTING_NOT_OPEN');
      assert.equal(server.db.getPlayer('buyer_one').gold, 40);

      const buyerLedger = server.db.getLedgerForPlayer('buyer_one');
      assert.ok(buyerLedger.some((row) => row.reason === 'market_purchase' && row.delta === -60 && row.balance_after === 40));
      const sellerLedger = server.db.getLedgerForPlayer('seller_one');
      assert.ok(sellerLedger.some((row) => row.reason === 'market_sale' && row.delta === 60 && row.balance_after === 160));
    } finally {
      sellerConn.ws.close();
      buyerConn.ws.close();
    }
  });

  it('persists full cross-device player saves via POST/GET /api/save and updates GET /api/leaderboard', async () => {
    const unauth = await fetch(`${baseUrl}/api/save`);
    assert.equal(unauth.status, 401);

    const savePayload = {
      deviceLabel: 'iPhone VoiceOver',
      summary: {
        displayName: 'ขุนแผนสุโขทัย',
        eraId: 'ayutthaya',
        level: 14,
        exp: 2450,
        gold: 880,
        civicRep: 420,
        encyclopediaScore: 85,
      },
      saveData: {
        keys: {
          th_rpg_core_v17_0: JSON.stringify({ level: 14, exp: 2450 }),
          th_homestead_farm_v27: JSON.stringify({ plots: 4, houseLevel: 3 }),
          th_thai_culture_v30_2: JSON.stringify({ civicRep: 420, unlockedCount: 85 }),
        },
        syncedAt: Date.now(),
      },
    };

    const postRes = await fetch(`${baseUrl}/api/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${makeDevToken('sync_hero', 'ขุนแผนสุโขทัย')}`,
        Origin: 'https://poltep-edu.github.io',
      },
      body: JSON.stringify(savePayload),
    });
    assert.equal(postRes.status, 200);
    const postData = await postRes.json();
    assert.equal(postData.ok, true);
    assert.equal(postData.save.revision, 1);
    // v34.4.0: SQLite players table is single source of truth for level/exp/gold (ignores client summary)
    assert.equal(postData.save.level, 1);
    assert.equal(postData.save.exp, 0);
    assert.equal(postData.save.gold, 100);
    assert.equal(postData.player.level, 1);
    assert.equal(postData.player.gold, 100);
    assert.equal(postData.save.civicRep, 420);
    assert.equal(postData.save.encyclopediaScore, 85);

    // Fetch from another device (Windows NVDA) using same account
    const getRes = await fetch(`${baseUrl}/api/save`, {
      headers: {
        Authorization: `Bearer ${makeDevToken('sync_hero', 'ขุนแผนสุโขทัย')}`,
        Origin: 'https://poltep-edu.github.io',
      },
    });
    assert.equal(getRes.status, 200);
    const getData = await getRes.json();
    assert.equal(getData.ok, true);
    assert.equal(getData.hasSave, true);
    assert.equal(getData.save.eraId, 'ayutthaya');
    assert.equal(getData.save.gold, 100);
    assert.equal(getData.save.level, 1);
    assert.ok(getData.save.saveData.keys.th_homestead_farm_v27.includes('"plots":4'));

    // Leaderboard reflects updated stats across all 4 sort keys with zero PII
    for (const sortBy of ['level', 'gold', 'civic_rep', 'encyclopedia_score']) {
      const lbRes = await fetch(`${baseUrl}/api/leaderboard?sortBy=${sortBy}&limit=10`);
      assert.equal(lbRes.status, 200);
      const lbData = await lbRes.json();
      assert.equal(lbData.ok, true);
      assert.ok(Array.isArray(lbData.entries) && lbData.entries.length > 0);
      const heroRow = lbData.entries.find((entry) => entry.uid === 'sync_hero');
      assert.ok(heroRow, `Expected sync_hero in leaderboard sorted by ${sortBy}`);
      assert.equal('email' in heroRow, false);
      if (sortBy === 'civic_rep' || sortBy === 'encyclopedia_score') {
        assert.equal(lbData.entries[0].uid, 'sync_hero');
      }
    }
  });

  it('broadcasts player_joined_zone and player_left_zone in real time when players change zones', async () => {
    const watcher = await connectAuthenticatedClient(baseWsUrl, makeDevToken('zone_watcher', 'แม่หญิงจันทร์'));
    const walker = await connectAuthenticatedClient(baseWsUrl, makeDevToken('zone_walker', 'หมื่นเรือง'));

    try {
      // Move watcher to ayutthaya::ayutthaya_capital::market
      const wZoneDone = waitForMessage(watcher.ws, (m) => m.type === 'zone_changed');
      watcher.ws.send(JSON.stringify({ type: 'change_zone', eraId: 'ayutthaya', cityId: 'ayutthaya_capital', roomId: 'market' }));
      await wZoneDone;

      // Walker enters same zone -> watcher must receive player_joined_zone
      const joinedZonePromise = waitForMessage(watcher.ws, (m) => m.type === 'player_joined_zone' && m.player?.uid === 'zone_walker');
      walker.ws.send(JSON.stringify({ type: 'change_zone', eraId: 'ayutthaya', cityId: 'ayutthaya_capital', roomId: 'market' }));
      const joinedZone = await joinedZonePromise;
      assert.equal(joinedZone.roomId, 'market');
      assert.equal(joinedZone.player.displayName, 'หมื่นเรือง');

      // Walker leaves to temple -> watcher must receive player_left_zone
      const leftZonePromise = waitForMessage(watcher.ws, (m) => m.type === 'player_left_zone' && m.uid === 'zone_walker');
      walker.ws.send(JSON.stringify({ type: 'change_zone', eraId: 'ayutthaya', cityId: 'ayutthaya_capital', roomId: 'temple' }));
      const leftZone = await leftZonePromise;
      assert.equal(leftZone.roomId, 'market');
      assert.equal(leftZone.displayName, 'หมื่นเรือง');
    } finally {
      watcher.ws.close();
      walker.ws.close();
    }
  });

  it('supports real online guilds (guild_create, guild_list, guild_join, guild_chat, guild_leave) over WebSocket', async () => {
    const leader = await connectAuthenticatedClient(baseWsUrl, makeDevToken('guild_leader', 'เจ้าสำนักสุโขทัย'));
    const member = await connectAuthenticatedClient(baseWsUrl, makeDevToken('guild_member', 'ศิษย์เอก'));

    try {
      const createdPromise = waitForMessage(leader.ws, (m) => m.type === 'guild_updated' && m.reason === 'created');
      leader.ws.send(JSON.stringify({ type: 'guild_create', name: 'สำนักประวัติศาสตร์ไทย', tag: 'THAI', description: 'รวมพลนักเรียนรู้' }));
      const created = await createdPromise;
      assert.equal(created.guild.name, 'สำนักประวัติศาสตร์ไทย');
      const guildId = created.guild.id;

      const listPromise = waitForMessage(member.ws, (m) => m.type === 'guild_list_result');
      member.ws.send(JSON.stringify({ type: 'guild_list' }));
      const listed = await listPromise;
      assert.ok(listed.guilds.some((g) => g.id === guildId));

      const joinedLeaderPromise = waitForMessage(leader.ws, (m) => m.type === 'guild_updated' && m.reason === 'joined');
      const joinedMemberPromise = waitForMessage(member.ws, (m) => m.type === 'guild_updated' && m.reason === 'joined');
      member.ws.send(JSON.stringify({ type: 'guild_join', guildId }));
      const [jl, jm] = await Promise.all([joinedLeaderPromise, joinedMemberPromise]);
      assert.equal(jl.guild.memberCount, 2);
      assert.equal(jm.guild.memberCount, 2);

      const chatLeaderPromise = waitForMessage(leader.ws, (m) => m.type === 'guild_chat_message');
      member.ws.send(JSON.stringify({ type: 'guild_chat', message: 'สวัสดีทุกคนในสำนักครับ' }));
      const guildChat = await chatLeaderPromise;
      assert.equal(guildChat.message, 'สวัสดีทุกคนในสำนักครับ');
      assert.equal(guildChat.fromUid, 'guild_member');

      const leftMemberPromise = waitForMessage(member.ws, (m) => m.type === 'guild_left');
      const updatedLeaderPromise = waitForMessage(leader.ws, (m) => m.type === 'guild_updated' && m.reason === 'left');
      member.ws.send(JSON.stringify({ type: 'guild_leave' }));
      const [leftAck, updAfterLeave] = await Promise.all([leftMemberPromise, updatedLeaderPromise]);
      assert.equal(leftAck.disbanded, false);
      assert.equal(updAfterLeave.guild.memberCount, 1);
    } finally {
      leader.ws.close();
      member.ws.close();
    }
  });

  it('delivers cross-device player mail (GET /api/mail, POST /api/mail/send, POST /api/mail/read) with live WS notification', async () => {
    const recipientConn = await connectAuthenticatedClient(baseWsUrl, makeDevToken('mail_receiver', 'แม่การะเกด'));
    try {
      // Ensure sender exists
      await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${makeDevToken('mail_sender', 'ขุนศรี')}` },
      });

      const wsMailPromise = waitForMessage(recipientConn.ws, (m) => m.type === 'mail_received');
      const sendRes = await fetch(`${baseUrl}/api/mail/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${makeDevToken('mail_sender', 'ขุนศรี')}`,
        },
        body: JSON.stringify({
          toName: 'แม่การะเกด',
          subject: 'นัดตีบอสคืนนี้',
          body: 'เจอกันที่ตลาดอยุธยาตอนสองทุ่มนะครับ',
        }),
      });
      assert.equal(sendRes.status, 200);
      const sendData = await sendRes.json();
      assert.equal(sendData.ok, true);
      const mailId = sendData.mail.id;

      const liveNotif = await wsMailPromise;
      assert.equal(liveNotif.mail.id, mailId);

      const inboxRes = await fetch(`${baseUrl}/api/mail`, {
        headers: { Authorization: `Bearer ${makeDevToken('mail_receiver', 'แม่การะเกด')}` },
      });
      const inboxData = await inboxRes.json();
      assert.equal(inboxData.ok, true);
      assert.equal(inboxData.unreadCount, 1);
      assert.equal(inboxData.inbox[0].subject, 'นัดตีบอสคืนนี้');

      const readRes = await fetch(`${baseUrl}/api/mail/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${makeDevToken('mail_receiver', 'แม่การะเกด')}`,
        },
        body: JSON.stringify({ mailId }),
      });
      const readData = await readRes.json();
      assert.equal(readData.ok, true);
      assert.equal(readData.isRead, true);

      const inboxAfter = await (await fetch(`${baseUrl}/api/mail`, {
        headers: { Authorization: `Bearer ${makeDevToken('mail_receiver', 'แม่การะเกด')}` },
      })).json();
      assert.equal(inboxAfter.unreadCount, 0);
    } finally {
      recipientConn.ws.close();
    }
  });

  it('handles 6-digit Email OTP gracefully without SMTP, enforces rate limit, verifies code once, and never leaks OTP in HTTP body', async () => {
    const email = 'blind.player@example.com';

    const req1 = await fetch(`${baseUrl}/api/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(req1.status, 200);
    const data1 = await req1.json();
    assert.equal(data1.ok, true);
    assert.equal(data1.deliveryStatus, 'smtp_not_configured');
    assert.equal(data1.expiresInSec, 600);
    assert.equal('code' in data1, false); // NEVER leak plaintext OTP in HTTP response!

    // Immediate second request triggers cooldown 429
    const req2 = await fetch(`${baseUrl}/api/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(req2.status, 429);

    const realCode = capturedOtps.get(email);
    assert.match(realCode, /^\d{6}$/);

    // Wrong OTP fails
    const badVerify = await fetch(`${baseUrl}/api/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code: realCode === '000000' ? '111111' : '000000' }),
    });
    assert.equal(badVerify.status, 400);

    // Valid OTP succeeds
    const goodVerify = await fetch(`${baseUrl}/api/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code: realCode }),
    });
    assert.equal(goodVerify.status, 200);
    const vData = await goodVerify.json();
    assert.equal(vData.ok, true);
    assert.equal(vData.verified, true);

    // Replay of already-used OTP fails
    const replayVerify = await fetch(`${baseUrl}/api/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code: realCode }),
    });
    assert.equal(replayVerify.status, 400);
  });

  it('locks Admin Redeem Code creation, Admin Overview & Live Broadcast strictly to Super Admin UID and works end-to-end', async () => {
    const playerConn = await connectAuthenticatedClient(baseWsUrl, makeDevToken('normal_player', 'ผู้เล่นทั่วไป'));
    try {
      // Non-admin must receive 403 on all 3 admin endpoints
      for (const [method, url, body] of [
        ['GET', `${baseUrl}/api/admin/overview`, null],
        ['POST', `${baseUrl}/api/admin/broadcast`, { message: 'hack' }],
        ['POST', `${baseUrl}/api/admin/redeem/create`, { code: 'HACK01', title: 'Fake' }],
      ]) {
        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${makeDevToken('normal_player', 'ผู้เล่นทั่วไป')}`,
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        assert.equal(res.status, 403);
      }

      // Super Admin creates Glowly Dried Fruits non-P2W cosmetic redeem code
      const createRedeemRes = await fetch(`${baseUrl}/api/admin/redeem/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer dev:${SUPER_ADMIN_UID}:SuperAdmin`,
        },
        body: JSON.stringify({
          code: 'GLOWLY2026',
          title: 'ฉายาผู้สนับสนุน Glowly Dried Fruits',
          rewardType: 'sponsor_cosmetic',
          rewardValue: 'ผู้สนับสนุนใจดี Glowly',
          rewardGold: 150,
          itemId: 'cosmetic_glowly_badge',
          itemName: 'เข็มกลัดผู้สนับสนุน Glowly (แฟชั่น)',
          maxUses: 50,
        }),
      });
      assert.equal(createRedeemRes.status, 201);
      const createdRedeem = await createRedeemRes.json();
      assert.equal(createdRedeem.redeemCode.code, 'GLOWLY2026');

      // Player redeems code once -> receives cosmetic item + 150 gold bonus
      const redeemRes = await fetch(`${baseUrl}/api/redeem`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${makeDevToken('normal_player', 'ผู้เล่นทั่วไป')}`,
        },
        body: JSON.stringify({ code: 'glowly2026' }),
      });
      assert.equal(redeemRes.status, 200);
      const redeemed = await redeemRes.json();
      assert.equal(redeemed.ok, true);
      assert.equal(redeemed.player.gold, 250);
      assert.ok(redeemed.inventory.some((it) => it.itemId === 'cosmetic_glowly_badge'));

      // Duplicate claim by same player is rejected
      const dupRedeem = await fetch(`${baseUrl}/api/redeem`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${makeDevToken('normal_player', 'ผู้เล่นทั่วไป')}`,
        },
        body: JSON.stringify({ code: 'GLOWLY2026' }),
      });
      assert.equal(dupRedeem.status, 400);

      // Super Admin fetches live overview
      const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
        headers: { Authorization: `Bearer dev:${SUPER_ADMIN_UID}:SuperAdmin` },
      });
      assert.equal(overviewRes.status, 200);
      const overview = await overviewRes.json();
      assert.equal(overview.ok, true);
      assert.ok(overview.onlinePlayersList.some((p) => p.uid === 'normal_player'));
      assert.ok(overview.redeemCodes.some((r) => r.code === 'GLOWLY2026' && r.usedCount === 1));

      // Super Admin broadcasts live announcement -> connected player receives it over WebSocket immediately
      const bcPromise = waitForMessage(playerConn.ws, (m) => m.type === 'admin_broadcast');
      const bcRes = await fetch(`${baseUrl}/api/admin/broadcast`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer dev:${SUPER_ADMIN_UID}:SuperAdmin`,
        },
        body: JSON.stringify({
          message: 'กิจกรรมพิเศษวันลอยกระทงเริ่มแล้วครับ!',
          severity: 'event',
        }),
      });
      assert.equal(bcRes.status, 200);
      const bcAck = await bcRes.json();
      assert.ok(bcAck.recipients >= 1);

      const liveBc = await bcPromise;
      assert.equal(liveBc.message, 'กิจกรรมพิเศษวันลอยกระทงเริ่มแล้วครับ!');
      assert.equal(liveBc.fromAdmin, true);
    } finally {
      playerConn.ws.close();
    }
  });

  it('returns clear Thai error messages (HTTP & WS) and automatically purges expired email_otps', async () => {
    // 1. Health reports dynamic version matching version.json / package.json
    const healthRes = await fetch(`${baseUrl}/health`);
    const health = await healthRes.json();
    assert.equal(health.version, ROOT_VERSION);

    // 2. Unauthenticated request returns clear Thai message
    const unauthRes = await fetch(`${baseUrl}/api/save`);
    assert.equal(unauthRes.status, 401);
    const unauthBody = await unauthRes.json();
    assert.ok(typeof unauthBody.message === 'string' && /[\u0E00-\u0E7F]/.test(unauthBody.message));

    // 3. Invalid redeem code returns clear Thai message
    const badRedeemRes = await fetch(`${baseUrl}/api/redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${makeDevToken('thai_err_tester', 'ผู้ทดสอบไทย')}`,
      },
      body: JSON.stringify({ code: 'NONEXISTENT99' }),
    });
    assert.equal(badRedeemRes.status, 404);
    const badRedeemBody = await badRedeemRes.json();
    assert.equal(badRedeemBody.code, 'REDEEM_CODE_NOT_FOUND');
    assert.ok(/[\u0E00-\u0E7F]/.test(badRedeemBody.message));

    // 4. WebSocket error (guild_chat while not in guild) returns clear Thai message
    const wsConn = await connectAuthenticatedClient(baseWsUrl, makeDevToken('thai_err_tester', 'ผู้ทดสอบไทย'));
    try {
      const errP = waitForMessage(wsConn.ws, (m) => m.type === 'error' && m.code === 'NOT_IN_GUILD');
      wsConn.ws.send(JSON.stringify({ type: 'guild_chat', message: 'ทดสอบแชตตอนยังไม่มีกิลด์' }));
      const wsErr = await errP;
      assert.ok(typeof wsErr.message === 'string' && /[\u0E00-\u0E7F]/.test(wsErr.message));
    } finally {
      wsConn.ws.close();
    }

    // 5. Expired OTP cleanup removes expired rows from email_otps cleanly
    const expireReq = await fetch(`${baseUrl}/api/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cleanup-check@example.com' }),
    });
    assert.equal(expireReq.status, 200);
    const beforeCount = server.db.countEmailOtps();
    assert.ok(beforeCount >= 1);
    const futureTs = Date.now() + 2 * 60 * 60 * 1000;
    const purged = server.db.purgeExpiredEmailOtps(futureTs);
    assert.ok(purged >= 1);
    assert.equal(server.db.countEmailOtps(), 0);
  });

  it('enforces Super Admin RBAC and executes all 6 v31.3.0 Admin Ops APIs (self-check, backup, logs, players, kick/ban/unban, smtp/test)', async () => {
    const adminHeader = {
      'Content-Type': 'application/json',
      Authorization: `Bearer dev:${SUPER_ADMIN_UID}:SuperAdmin`,
    };
    const normalHeader = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken('non_admin_probe', 'ผู้เล่นทั่วไป')}`,
    };

    // 1. All 6 new Super Admin routes MUST reject non-admin with 403
    for (const [method, url, body] of [
      ['GET', `${baseUrl}/api/admin/self-check`, null],
      ['POST', `${baseUrl}/api/admin/backup`, {}],
      ['GET', `${baseUrl}/api/admin/logs`, null],
      ['GET', `${baseUrl}/api/admin/players`, null],
      ['POST', `${baseUrl}/api/admin/player/action`, { uid: 'u_any', action: 'kick' }],
      ['POST', `${baseUrl}/api/admin/smtp/test`, { toEmail: 'x@example.com' }],
    ]) {
      const r = await fetch(url, {
        method,
        headers: normalHeader,
        body: body ? JSON.stringify(body) : undefined,
      });
      assert.equal(r.status, 403, `Expected 403 for non-admin on ${method} ${url}`);
    }

    // 2. Secret redaction helper scrubs Bearer tokens, JWTs, and SMTP passwords
    const redacted = redactSensitiveText('Bearer eyJhbGciOi.payload12345.sig99999 SMTP_PASS=abcd1234efgh5678');
    assert.ok(!redacted.includes('eyJhbGciOi'));
    assert.ok(!redacted.includes('abcd1234efgh5678'));
    assert.ok(redacted.includes('[ซ่อนโทเคน]') && redacted.includes('[ซ่อนความลับ]'));

    // 3. GET /api/admin/self-check
    const scRes = await fetch(`${baseUrl}/api/admin/self-check`, { headers: adminHeader });
    assert.equal(scRes.status, 200);
    const sc = await scRes.json();
    assert.equal(sc.ok, true);
    assert.equal(sc.version, ROOT_VERSION);
    assert.equal(sc.checks.database.ok, true);
    assert.equal(sc.checks.smtp.ok, true);
    assert.ok(sc.checks.memory.rssMb > 0);

    // 4. POST /api/admin/backup -> creates actual SQLite backup file inside backupDir
    const bkRes = await fetch(`${baseUrl}/api/admin/backup`, { method: 'POST', headers: adminHeader });
    assert.equal(bkRes.status, 200);
    const bk = await bkRes.json();
    assert.equal(bk.ok, true);
    assert.ok(bk.backup && bk.backup.filename.endsWith('.sqlite'));
    assert.ok(bk.backup.sizeBytes > 0);
    assert.ok(fs.existsSync(path.join(backupDir, bk.backup.filename)));

    // 5. POST /api/admin/smtp/test -> invokes SMTP test hook and returns Thai message
    const smtpRes = await fetch(`${baseUrl}/api/admin/smtp/test`, {
      method: 'POST',
      headers: adminHeader,
      body: JSON.stringify({ toEmail: 'admin-check@example.com' }),
    });
    assert.equal(smtpRes.status, 200);
    const smtpBody = await smtpRes.json();
    assert.equal(smtpBody.ok, true);
    assert.ok(capturedSmtpTests.some((t) => t.toEmail === 'admin-check@example.com'));

    // 6. Player management: connect target player -> list/search -> kick -> ban -> enforce 403/WS reject -> unban
    const targetUid = 'mod_target_v313';
    const targetToken = makeDevToken(targetUid, 'ผู้ทดสอบโดนจัดการ');
    const targetConn = await connectAuthenticatedClient(baseWsUrl, targetToken);

    try {
      // List players with search filter
      const listRes = await fetch(`${baseUrl}/api/admin/players?search=${encodeURIComponent('โดนจัดการ')}`, {
        headers: adminHeader,
      });
      assert.equal(listRes.status, 200);
      const listBody = await listRes.json();
      assert.equal(listBody.ok, true);
      const found = listBody.players.find((p) => p.uid === targetUid);
      assert.ok(found && found.online === true && found.banned === false);

      // Protect Super Admin against self-ban/kick
      const selfBanRes = await fetch(`${baseUrl}/api/admin/player/action`, {
        method: 'POST',
        headers: adminHeader,
        body: JSON.stringify({ uid: SUPER_ADMIN_UID, action: 'ban', reason: 'test' }),
      });
      assert.equal(selfBanRes.status, 400);

      // Kick online player -> player receives 'kicked' WS message
      const kickedP = waitForMessage(targetConn.ws, (m) => m.type === 'kicked');
      const kickRes = await fetch(`${baseUrl}/api/admin/player/action`, {
        method: 'POST',
        headers: adminHeader,
        body: JSON.stringify({ uid: targetUid, action: 'kick', reason: 'แจ้งเตือนการทดสอบ' }),
      });
      assert.equal(kickRes.status, 200);
      const kickBody = await kickRes.json();
      assert.equal(kickBody.ok, true);
      assert.equal(kickBody.wasOnline, true);
      const kickedMsg = await kickedP;
      assert.ok(kickedMsg.message.includes('แจ้งเตือนการทดสอบ'));

      // Ban player -> HTTP /api/session returns 403 ACCOUNT_BANNED
      const banRes = await fetch(`${baseUrl}/api/admin/player/action`, {
        method: 'POST',
        headers: adminHeader,
        body: JSON.stringify({ uid: targetUid, action: 'ban', reason: 'ละเมิดกติกาการทดสอบ' }),
      });
      assert.equal(banRes.status, 200);

      const bannedHttpRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${targetToken}` },
      });
      assert.equal(bannedHttpRes.status, 403);
      const bannedHttpBody = await bannedHttpRes.json();
      assert.equal(bannedHttpBody.code, 'ACCOUNT_BANNED');

      // Banned player attempting WS auth receives error ACCOUNT_BANNED
      const bannedWs = new WebSocket(baseWsUrl, {
        headers: {
          Authorization: `Bearer ${targetToken}`,
          Origin: 'https://poltep-edu.github.io',
        },
      });
      const wsBanErr = await waitForMessage(bannedWs, (m) => m.type === 'error' && m.code === 'ACCOUNT_BANNED');
      assert.ok(wsBanErr.message.includes('ละเมิดกติกาการทดสอบ'));
      bannedWs.close();

      // Unban player -> HTTP /api/session succeeds again
      const unbanRes = await fetch(`${baseUrl}/api/admin/player/action`, {
        method: 'POST',
        headers: adminHeader,
        body: JSON.stringify({ uid: targetUid, action: 'unban', reason: 'ปลดแบนทดสอบ' }),
      });
      assert.equal(unbanRes.status, 200);

      const unbannedHttpRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${targetToken}` },
      });
      assert.equal(unbannedHttpRes.status, 200);
    } finally {
      targetConn.ws.close();
    }

    // 7. GET /api/admin/logs -> returns <= 50 recent Thai events without any leaked tokens
    const logsRes = await fetch(`${baseUrl}/api/admin/logs?limit=50`, { headers: adminHeader });
    assert.equal(logsRes.status, 200);
    const logsBody = await logsRes.json();
    assert.equal(logsBody.ok, true);
    assert.ok(Array.isArray(logsBody.logs) && logsBody.logs.length >= 3);
    assert.ok(logsBody.logs.length <= 50);
    assert.ok(logsBody.logs.some((e) => e.category === 'backup'));
    assert.ok(logsBody.logs.some((e) => e.category === 'moderation'));
    assert.ok(!JSON.stringify(logsBody.logs).includes(`dev:${SUPER_ADMIN_UID}`));
  });

  it('runs v33.0.0 Living World Tick (room entities, boss telegraph/dodge & server-wide Thai world event)', async () => {
    const u1 = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v33_hero_1', 'ขุนศึกสุโขทัย'));
    const u2 = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v33_hero_2', 'แม่ทัพหญิง'));

    try {
      assert.ok(Array.isArray(u1.authOk.roomEntities) && u1.authOk.roomEntities.length >= 2);
      assert.ok(u1.authOk.activeWorldEvent && u1.authOk.activeWorldEvent.title);

      // Server world tick moves entities & emits entity_moved
      const movedP = waitForMessage(u1.ws, (m) => m.type === 'entity_moved');
      server.gameLoop.runWorldTick();
      const movedMsg = await movedP;
      assert.ok(movedMsg.entity && movedMsg.entity.id);

      // Cooperative npc_strike damages shared room entity
      const dmgP = waitForMessage(u2.ws, (m) => m.type === 'entity_damaged');
      u1.ws.send(JSON.stringify({ type: 'npc_strike', entityId: u1.authOk.roomEntities[0].id }));
      const dmgMsg = await dmgP;
      assert.equal(dmgMsg.attackerUid, 'v33_hero_1');
      assert.ok(dmgMsg.damage > 0);

      // World Boss telegraph + boss_dodge grants counter buff
      const bossHitP = waitForMessage(u1.ws, (m) => m.type === 'boss_damaged');
      u1.ws.send(JSON.stringify({ type: 'boss_strike' }));
      await bossHitP;

      const tgP = waitForMessage(u1.ws, (m) => m.type === 'boss_telegraph');
      server.gameLoop.runWorldTick();
      const tgMsg = await tgP;
      assert.ok(tgMsg.telegraphId && tgMsg.message.includes('กดปุ่ม G'));

      const dodgeP = waitForMessage(u1.ws, (m) => m.type === 'boss_dodge_ok');
      u1.ws.send(JSON.stringify({ type: 'boss_dodge' }));
      const dodgeMsg = await dodgeP;
      assert.equal(dodgeMsg.counterBonus, 20);

      // World Event join claims reward once and blocks duplicate claim
      const evJoinP = waitForMessage(u1.ws, (m) => m.type === 'world_event_joined');
      u1.ws.send(JSON.stringify({ type: 'world_event_join' }));
      const evJoined = await evJoinP;
      assert.ok(evJoined.goldDelta > 0 && evJoined.civicRepDelta > 0);

      const evDupP = waitForMessage(u1.ws, (m) => m.type === 'error' && m.code === 'WORLD_EVENT_ALREADY_CLAIMED');
      u1.ws.send(JSON.stringify({ type: 'world_event_join' }));
      await evDupP;

      // Public /api/world/state returns aggregate live state
      const wsStateRes = await fetch(`${baseUrl}/api/world/state`);
      assert.equal(wsStateRes.status, 200);
      const wsState = await wsStateRes.json();
      assert.equal(wsState.version, ROOT_VERSION);
      assert.ok(wsState.activeWorldEvent && wsState.activeWorldEvent.title);
    } finally {
      u1.ws.close();
      u2.ws.close();
    }
  });

  it('executes v33.0.0 Synchronized Co-op Historical Raid (create, join, guard, heal, strike to 3-wave victory) & Weekly Guild Quest', async () => {
    const r1 = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v33_raid_1', 'นายกองเอก'));
    const r2 = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v33_raid_2', 'หมอหลวงสมุนไพร'));

    try {
      // Create a guild so weekly guild quest tracks automatically
      const gCreatedP = waitForMessage(r1.ws, (m) => m.type === 'guild_updated' && m.reason === 'created');
      r1.ws.send(JSON.stringify({ type: 'guild_create', name: 'กิลด์พิทักษ์กรุงศรี', tag: 'AYU' }));
      await gCreatedP;

      const qStatusP = waitForMessage(r1.ws, (m) => m.type === 'guild_quest_update');
      r1.ws.send(JSON.stringify({ type: 'guild_quest_status' }));
      const qStatus = await qStatusP;
      assert.ok(qStatus.quest && qStatus.quest.title);

      // Create & join Co-op Raid
      const createdP = waitForMessage(r1.ws, (m) => m.type === 'raid_update' && m.reason === 'created');
      r1.ws.send(JSON.stringify({ type: 'raid_create', scenarioId: 'gulf_pirates', role: 'warrior' }));
      const created = await createdP;
      const raidId = created.raid.id;
      assert.equal(created.raid.totalWaves, 3);

      const joinedP = waitForMessage(r1.ws, (m) => m.type === 'raid_update' && m.reason === 'joined');
      r2.ws.send(JSON.stringify({ type: 'raid_join', raidId, role: 'healer' }));
      await joinedP;

      // Guard + Heal actions
      const guardP = waitForMessage(r1.ws, (m) => m.type === 'raid_action_result' && m.action === 'guard');
      r1.ws.send(JSON.stringify({ type: 'raid_action', action: 'guard' }));
      await guardP;

      const healP = waitForMessage(r2.ws, (m) => m.type === 'raid_action_result' && m.action === 'heal');
      r2.ws.send(JSON.stringify({ type: 'raid_action', action: 'heal' }));
      const healRes = await healP;
      assert.equal(healRes.healAmt, 40);

      // Strike until raid_victory
      const victoryP = waitForMessage(r1.ws, (m) => m.type === 'raid_victory', 5000);
      for (let i = 0; i < 30; i += 1) {
        r1.ws.send(JSON.stringify({ type: 'raid_action', action: 'strike' }));
        r2.ws.send(JSON.stringify({ type: 'raid_action', action: 'strike' }));
      }
      const victory = await victoryP;
      assert.equal(victory.scenarioId, 'gulf_pirates');
      assert.ok(victory.rewardGold > 0 && victory.relicName);

      // Confirm relic persisted in SQLite inventory
      const inv1 = server.db.getInventory('v33_raid_1');
      assert.ok(inv1.some((it) => it.itemId === 'relic_siam_navigator'));
    } finally {
      r1.ws.close();
      r2.ws.close();
    }
  });

  it('enforces v33.0.0 2-Step Atomic P2P Trade Escrow (anti-bait-and-switch unlock + atomic SQLite swap) & Online Friends Alerts', async () => {
    server.db.getOrCreatePlayer('v33_tr_a', 'พ่อค้าผ้าไหม');
    server.db.getOrCreatePlayer('v33_tr_b', 'ช่างเครื่องสังคโลก');
    server.db.addInventoryItemTx('v33_tr_a', 'thai_silk', 'ผ้าไหมไทยแท้', 2);
    server.db.addInventoryItemTx('v33_tr_b', 'celadon_bowl', 'ชามสังคโลก', 1);

    const a = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v33_tr_a', 'พ่อค้าผ้าไหม'));
    // Add B as friend BEFORE B logs in -> when B logs in, A gets real-time friend_online!
    const addFrP = waitForMessage(a.ws, (m) => m.type === 'friends_list_result' && m.action === 'added');
    a.ws.send(JSON.stringify({ type: 'friend_add', targetName: 'ช่างเครื่องสังคโลก' }));
    await addFrP;

    const friendOnlineP = waitForMessage(a.ws, (m) => m.type === 'friend_online');
    const b = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v33_tr_b', 'ช่างเครื่องสังคโลก'));
    const frOnline = await friendOnlineP;
    assert.equal(frOnline.friend.uid, 'v33_tr_b');

    try {
      // Propose trade A -> B
      const propP = waitForMessage(b.ws, (m) => m.type === 'trade_updated' && m.reason === 'proposed');
      a.ws.send(JSON.stringify({ type: 'trade_propose', targetUid: 'v33_tr_b' }));
      await propP;

      // Both offer & lock
      const offAP = waitForMessage(a.ws, (m) => m.type === 'trade_updated' && m.reason === 'offer_changed');
      a.ws.send(JSON.stringify({ type: 'trade_offer', offerGold: 25, items: [{ itemId: 'thai_silk', qty: 1 }] }));
      await offAP;

      const offBP = waitForMessage(b.ws, (m) => m.type === 'trade_updated' && m.reason === 'offer_changed');
      b.ws.send(JSON.stringify({ type: 'trade_offer', offerGold: 0, items: [{ itemId: 'celadon_bowl', qty: 1 }] }));
      await offBP;

      // Confirm without locking -> rejected!
      const notLockedP = waitForMessage(a.ws, (m) => m.type === 'error' && m.code === 'TRADE_NOT_LOCKED');
      a.ws.send(JSON.stringify({ type: 'trade_confirm' }));
      await notLockedP;

      // A locks, then B edits offer -> A MUST be auto-unlocked!
      const lockAP = waitForMessage(a.ws, (m) => m.type === 'trade_updated' && m.reason === 'locked');
      a.ws.send(JSON.stringify({ type: 'trade_lock' }));
      await lockAP;

      const editResetP = waitForMessage(a.ws, (m) => m.type === 'trade_updated' && m.reason === 'offer_changed');
      b.ws.send(JSON.stringify({ type: 'trade_offer', offerGold: 5, items: [{ itemId: 'celadon_bowl', qty: 1 }] }));
      const editReset = await editResetP;
      assert.equal(editReset.trade.lockedA, false);
      assert.equal(editReset.trade.lockedB, false);

      // Now both lock & confirm -> atomic SQLite swap!
      const l1 = waitForMessage(a.ws, (m) => m.type === 'trade_updated' && m.trade.lockedA === true);
      a.ws.send(JSON.stringify({ type: 'trade_lock' }));
      await l1;
      const l2 = waitForMessage(b.ws, (m) => m.type === 'trade_updated' && m.trade.lockedB === true);
      b.ws.send(JSON.stringify({ type: 'trade_lock' }));
      await l2;

      const doneA = waitForMessage(a.ws, (m) => m.type === 'trade_completed');
      const doneB = waitForMessage(b.ws, (m) => m.type === 'trade_completed');
      a.ws.send(JSON.stringify({ type: 'trade_confirm' }));
      b.ws.send(JSON.stringify({ type: 'trade_confirm' }));
      const [resA, resB] = await Promise.all([doneA, doneB]);

      assert.equal(resA.player.gold, 80); // 100 - 25 + 5
      assert.equal(resB.player.gold, 120); // 100 + 25 - 5
      assert.ok(resA.inventory.some((i) => i.itemId === 'celadon_bowl' && i.qty === 1));
      assert.ok(resB.inventory.some((i) => i.itemId === 'thai_silk' && i.qty === 1));
    } finally {
      a.ws.close();
      b.ws.close();
    }
  });

  it('handles v33.0.0 Forgot Password via 6-digit Email OTP securely (no OTP leak, validates password & consumes OTP once)', async () => {
    const resetEmail = 'forgot_hero_v33@example.com';
    const reqRes = await fetch(`${baseUrl}/api/auth/reset-password-otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: resetEmail }),
    });
    assert.equal(reqRes.status, 200);
    const reqBody = await reqRes.json();
    assert.equal(reqBody.ok, true);
    const capturedCode = capturedOtps.get(resetEmail);
    assert.ok(capturedCode && /^\d{6}$/.test(capturedCode));
    assert.ok(!JSON.stringify(reqBody).includes(capturedCode), 'OTP code must NEVER leak in HTTP response');

    // Weak password rejected before consuming OTP
    const weakRes = await fetch(`${baseUrl}/api/auth/reset-password-otp/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: resetEmail, code: capturedCode, newPassword: '123' }),
    });
    assert.equal(weakRes.status, 400);
    const weakBody = await weakRes.json();
    assert.equal(weakBody.code, 'WEAK_PASSWORD');

    // Valid OTP + 6+ char password succeeds
    const okRes = await fetch(`${baseUrl}/api/auth/reset-password-otp/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: resetEmail, code: capturedCode, newPassword: 'NewHeroPass2569!' }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.ok, true);

    // Replay of consumed OTP fails
    const replayRes = await fetch(`${baseUrl}/api/auth/reset-password-otp/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: resetEmail, code: capturedCode, newPassword: 'AnotherPassword99' }),
    });
    assert.equal(replayRes.status, 400);
  });

  it('grades v34.4.0 Daily History Challenge strictly on the server (no answer keys leaked, ignores forged correctCount, preserves UTC+7 once-per-day lock)', async () => {
    const token = makeDevToken('v34_daily_student', 'นักเรียนประวัติศาสตร์');
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const initRes = await fetch(`${baseUrl}/api/daily-challenge`, { headers: authHeaders });
    assert.equal(initRes.status, 200);
    const initData = await initRes.json();
    assert.equal(initData.ok, true);
    assert.match(initData.dateKey, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(initData.completedToday, false);
    assert.equal(initData.streak, 0);
    assert.ok(Array.isArray(initData.questions) && initData.questions.length === 5);
    for (const q of initData.questions) {
      assert.ok(typeof q.questionId === 'string' && q.questionId.length > 0);
      assert.ok(typeof q.prompt === 'string' && q.prompt.length > 0);
      assert.ok(Array.isArray(q.choices) && q.choices.length >= 2);
      assert.equal('answerIndex' in q, false, 'GET /api/daily-challenge must never leak answerIndex');
    }

    // Missing answers array must be rejected with 400 INVALID_DAILY_ANSWERS
    const missingAnsRes = await fetch(`${baseUrl}/api/daily-challenge/submit`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ dateKey: initData.dateKey, correctCount: 5, totalQuestions: 5 }),
    });
    assert.equal(missingAnsRes.status, 400);
    const missingAnsData = await missingAnsRes.json();
    assert.equal(missingAnsData.code, 'INVALID_DAILY_ANSWERS');

    // Submit all 5 canonical correct answers -> full 100 points & 175 EXP
    const canonicalPack = getDailyChallengeQuestions(initData.dateKey);
    const allCorrectAnswers = canonicalPack.questions.map((q) => ({
      questionId: q.id,
      choiceIndex: q.answerIndex,
    }));
    const submitRes = await fetch(`${baseUrl}/api/daily-challenge/submit`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ dateKey: initData.dateKey, answers: allCorrectAnswers }),
    });
    assert.equal(submitRes.status, 200);
    const submitData = await submitRes.json();
    assert.equal(submitData.ok, true);
    assert.equal(submitData.completedToday, true);
    assert.equal(submitData.correctCount, 5);
    assert.equal(submitData.totalQuestions, 5);
    assert.equal(submitData.streak, 1);
    assert.equal(submitData.bestStreak, 1);
    assert.equal(submitData.expEarned, 175);
    assert.equal(submitData.scoreEarned, 100);
    assert.ok(Array.isArray(submitData.results) && submitData.results.length === 5);

    // Duplicate same-day submission must be rejected with 409 and Thai message
    const dupRes = await fetch(`${baseUrl}/api/daily-challenge/submit`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ dateKey: initData.dateKey, answers: allCorrectAnswers }),
    });
    assert.equal(dupRes.status, 409);
    const dupData = await dupRes.json();
    assert.equal(dupData.code, 'DAILY_ALREADY_COMPLETED');
    assert.ok(/[\u0E00-\u0E7F]/.test(dupData.message));

    // Forged past/future dateKey must be rejected with 400 DAILY_DATE_MISMATCH
    const forgedDateRes = await fetch(`${baseUrl}/api/daily-challenge/submit`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ dateKey: '2099-01-01', answers: allCorrectAnswers }),
    });
    assert.equal(forgedDateRes.status, 400);
    const forgedDateData = await forgedDateRes.json();
    assert.equal(forgedDateData.code, 'DAILY_DATE_MISMATCH');
    assert.ok(/[\u0E00-\u0E7F]/.test(forgedDateData.message));

    // Second student sends forged correctCount=5 while only 2 of 5 choiceIndex answers are correct
    const cheaterHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken('v34_daily_tamper_test', 'ผู้ทดสอบกันโกงรายวัน')}`,
    };
    const mixedAnswers = canonicalPack.questions.map((q, idx) => ({
      questionId: q.id,
      choiceIndex: idx < 2 ? q.answerIndex : ((q.answerIndex + 1) % q.choices.length),
    }));
    const tamperRes = await fetch(`${baseUrl}/api/daily-challenge/submit`, {
      method: 'POST',
      headers: cheaterHeaders,
      body: JSON.stringify({
        dateKey: initData.dateKey,
        correctCount: 5,
        totalQuestions: 5,
        answers: mixedAnswers,
      }),
    });
    assert.equal(tamperRes.status, 200);
    const tamperData = await tamperRes.json();
    assert.equal(tamperData.ok, true);
    assert.equal(tamperData.correctCount, 2, 'Server must ignore client-supplied correctCount and grade strictly from answers');
    assert.equal(tamperData.totalQuestions, 5);
    assert.equal(tamperData.scoreEarned, 40);
    assert.equal(tamperData.expEarned, 85);
  });

  it('runs v34.4.0 Live Teacher Classroom with server-authoritative grading, duplicate-scoring prevention, real-time WS push, UTF-8 BOM CSV export with formula neutralization & host RBAC', async () => {
    const teacherToken = makeDevToken('v34_teacher_1', 'ครูพลเทพ');
    const teacherHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${teacherToken}`,
    };
    const outsiderHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken('v34_outsider', 'บุคคลภายนอก')}`,
    };

    const roomQuestionIds = ['onet_01', 'onet_02', 'onet_03', 'onet_04', 'onet_05'];
    const q1 = getQuestionById('onet_01');
    const q2 = getQuestionById('onet_02');
    assert.ok(q1 && q2, 'Canonical questions onet_01 and onet_02 must exist in server question bank');

    const { ws: teacherWs } = await connectAuthenticatedClient(baseWsUrl, teacherToken);
    try {
      const createRes = await fetch(`${baseUrl}/api/classroom/create`, {
        method: 'POST',
        headers: teacherHeaders,
        body: JSON.stringify({
          arenaId: 'onet',
          questionCount: 5,
          questionIds: roomQuestionIds,
        }),
      });
      assert.equal(createRes.status, 201);
      const created = await createRes.json();
      assert.equal(created.ok, true);
      const roomCode = created.room.code;
      assert.match(roomCode, /^\d{6}$/);
      assert.deepEqual(created.room.questionIds, roomQuestionIds);
      assert.ok(Array.isArray(created.room.questions) && created.room.questions.length === 5);
      for (const q of created.room.questions) {
        assert.equal('answerIndex' in q, false, 'Classroom questions must never expose answerIndex');
      }

      // Guest student joins with a CSV formula-injection attempt in nickname -> host gets instant WS push
      const rawStudentName = '=SUM(A1:A5) น้องภูมิ';
      const waitJoinPush = waitForMessage(
        teacherWs,
        (m) => m.type === 'classroom_update' && m.event === 'student_joined' && m.room?.code === roomCode
      );
      const joinRes = await fetch(`${baseUrl}/api/classroom/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: roomCode, nickname: rawStudentName }),
      });
      assert.equal(joinRes.status, 200);
      const joined = await joinRes.json();
      assert.equal(joined.ok, true);
      assert.equal(joined.room.participants.length, 1);
      const joinPush = await waitJoinPush;
      assert.equal(joinPush.room.participants.length, 1);

      // 1) Student submits WRONG choiceIndex for onet_01 along with forged correct: true -> server grades FALSE (0 points)
      const wrongChoiceQ1 = (q1.answerIndex + 1) % q1.choices.length;
      const forgedWrongRes = await fetch(`${baseUrl}/api/classroom/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode,
          nickname: rawStudentName,
          questionId: 'onet_01',
          choiceIndex: wrongChoiceQ1,
          correct: true,
        }),
      });
      assert.equal(forgedWrongRes.status, 200);
      const forgedWrongData = await forgedWrongRes.json();
      assert.equal(forgedWrongData.ok, true);
      assert.equal(forgedWrongData.correct, false, 'Server must ignore client-supplied correct=true when choiceIndex is wrong');
      assert.equal(forgedWrongData.room.participants[0].answered, 1);
      assert.equal(forgedWrongData.room.participants[0].correct, 0);
      assert.equal(forgedWrongData.room.participants[0].score, 0);

      // 2) Duplicate submission for same (roomCode, participantKey, questionId=onet_01) -> 409 CLASSROOM_DUPLICATE_ANSWER
      const dupQ1Res = await fetch(`${baseUrl}/api/classroom/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode,
          nickname: rawStudentName,
          questionId: 'onet_01',
          choiceIndex: q1.answerIndex,
        }),
      });
      assert.equal(dupQ1Res.status, 409);
      const dupQ1Data = await dupQ1Res.json();
      assert.equal(dupQ1Data.code, 'CLASSROOM_DUPLICATE_ANSWER');
      assert.ok(/[\u0E00-\u0E7F]/.test(dupQ1Data.message));

      // 3) Submitting a questionId NOT belonging to the room must fail with 400 CLASSROOM_QUESTION_NOT_IN_ROOM
      const outsideQRes = await fetch(`${baseUrl}/api/classroom/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode,
          nickname: rawStudentName,
          questionId: 'alevel_01',
          choiceIndex: 0,
        }),
      });
      assert.equal(outsideQRes.status, 400);
      const outsideQData = await outsideQRes.json();
      assert.equal(outsideQData.code, 'CLASSROOM_QUESTION_NOT_IN_ROOM');

      // 4) Student submits CORRECT choiceIndex for onet_02 -> server awards +20 & host gets instant WS push
      const waitAnsPush = waitForMessage(
        teacherWs,
        (m) =>
          m.type === 'classroom_update' &&
          m.event === 'answer_submitted' &&
          m.room?.code === roomCode &&
          m.questionId === 'onet_02'
      );
      const ansRes = await fetch(`${baseUrl}/api/classroom/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode,
          nickname: rawStudentName,
          questionId: 'onet_02',
          choiceIndex: q2.answerIndex,
        }),
      });
      assert.equal(ansRes.status, 200);
      const ansData = await ansRes.json();
      assert.equal(ansData.ok, true);
      assert.equal(ansData.correct, true);
      assert.equal(ansData.room.participants[0].answered, 2);
      assert.equal(ansData.room.participants[0].correct, 1);
      assert.equal(ansData.room.participants[0].score, 20);
      const ansPush = await waitAnsPush;
      assert.equal(ansPush.correct, true);
      assert.equal(ansPush.room.participants[0].score, 20);

      // 5) Re-submitting onet_02 must be rejected with 409 so student cannot farm duplicate points
      const dupQ2Res = await fetch(`${baseUrl}/api/classroom/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode,
          nickname: rawStudentName,
          questionId: 'onet_02',
          choiceIndex: q2.answerIndex,
        }),
      });
      assert.equal(dupQ2Res.status, 409);

      // Public state check (must confirm score stayed 20 and questions contain no answerIndex)
      const stateRes = await fetch(`${baseUrl}/api/classroom/state?code=${roomCode}`);
      assert.equal(stateRes.status, 200);
      const stateData = await stateRes.json();
      assert.equal(stateData.ok, true);
      assert.equal(stateData.room.participants.length, 1);
      assert.equal(stateData.room.participants[0].score, 20);
      for (const q of stateData.room.questions) {
        assert.equal('answerIndex' in q, false);
      }

      // Non-host export must be rejected with 403
      const forbiddenExport = await fetch(`${baseUrl}/api/classroom/export?code=${roomCode}`, {
        headers: outsiderHeaders,
      });
      assert.equal(forbiddenExport.status, 403);

      // Host export returns UTF-8 BOM CSV with formula-injection neutralized
      const exportRes = await fetch(`${baseUrl}/api/classroom/export?code=${roomCode}`, {
        headers: teacherHeaders,
      });
      assert.equal(exportRes.status, 200);
      const csvBytes = Buffer.from(await exportRes.arrayBuffer());
      assert.equal(csvBytes[0], 0xEF, 'CSV export must begin with UTF-8 BOM byte 0xEF');
      assert.equal(csvBytes[1], 0xBB, 'CSV export must begin with UTF-8 BOM byte 0xBB');
      assert.equal(csvBytes[2], 0xBF, 'CSV export must begin with UTF-8 BOM byte 0xBF');
      const csvText = csvBytes.slice(3).toString('utf8');
      assert.ok(csvText.includes("'=SUM(A1:A5)"), 'Formula injection must be neutralized with leading single quote');
      assert.ok(csvText.includes('น้องภูมิ'));
    } finally {
      teacherWs.close();
    }
  });

  it('enforces v34.4.0 server-authoritative Co-op Chronicle role binding, stage validation, 2-player distinct completion & once-per-mission EXP', async () => {
    const scoutToken = makeDevToken('v34_coop_scout', 'ผู้ฟังเสียงทิศทาง');
    const scoutHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${scoutToken}`,
    };
    const archivistHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken('v34_coop_archivist', 'ผู้ถอดรหัสเอกสาร')}`,
    };
    const outsiderHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken('v34_coop_outsider', 'บุคคลภายนอกปาร์ตี้')}`,
    };

    const { ws: scoutWs } = await connectAuthenticatedClient(baseWsUrl, scoutToken);
    try {
      const createRes = await fetch(`${baseUrl}/api/coop-chronicle/create`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ missionId: 'coop_sukhothai', role: 'scout' }),
      });
      assert.equal(createRes.status, 201);
      const created = await createRes.json();
      const partyCode = created.party.code;
      assert.match(partyCode, /^COOP[0-9A-F]{4}$/);
      assert.equal(created.party.hostUid, 'v34_coop_scout');
      assert.equal(created.party.hostRole, 'scout');

      const scoutExpBefore = server.db.getPlayer('v34_coop_scout').exp;

      // 1) Outsider (non-member) must be rejected with 403 FORBIDDEN_COOP_MEMBER
      const outsiderRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: outsiderHeaders,
        body: JSON.stringify({ code: partyCode, role: 'archivist', stageIndex: 0, choiceIndex: 1 }),
      });
      assert.equal(outsiderRes.status, 403);
      const outsiderData = await outsiderRes.json();
      assert.equal(outsiderData.code, 'FORBIDDEN_COOP_MEMBER');

      // 2) Single-player role spoofing: host (scout) tries to act as archivist -> 403 ROLE_MISMATCH
      const soloSpoofRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ code: partyCode, role: 'archivist', stageIndex: 0, choiceIndex: 1, verified: true }),
      });
      assert.equal(soloSpoofRes.status, 403);
      const soloSpoofData = await soloSpoofRes.json();
      assert.equal(soloSpoofData.code, 'ROLE_MISMATCH');

      // 3) Forged client verified=true with missing direction payload must be rejected with 400 INVALID_COOP_ACTION
      const missingPayloadRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ code: partyCode, role: 'scout', stageIndex: 0, verified: true }),
      });
      assert.equal(missingPayloadRes.status, 400);
      const missingPayloadData = await missingPayloadRes.json();
      assert.equal(missingPayloadData.code, 'INVALID_COOP_ACTION');

      // 4) Wrong stageIndex (stageIndex=1 when active stage is 0) -> 400 COOP_STAGE_MISMATCH
      const wrongStageRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ code: partyCode, role: 'scout', stageIndex: 1, direction: 'right' }),
      });
      assert.equal(wrongStageRes.status, 400);
      const wrongStageData = await wrongStageRes.json();
      assert.equal(wrongStageData.code, 'COOP_STAGE_MISMATCH');

      // 5) Wrong beacon direction for coop_sukhothai stage 0 ('right' instead of 'left') -> 400 COOP_ACTION_INCORRECT
      const wrongDirRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ code: partyCode, role: 'scout', stageIndex: 0, direction: 'right' }),
      });
      assert.equal(wrongDirRes.status, 400);
      const wrongDirData = await wrongDirRes.json();
      assert.equal(wrongDirData.code, 'COOP_ACTION_INCORRECT');

      // 6) Host submits valid stage 0 scout action BEFORE partner joins -> recorded, cannot advance/complete solo
      const a1Res = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ code: partyCode, role: 'scout', stageIndex: 0, direction: 'left' }),
      });
      assert.equal(a1Res.status, 200);
      const a1 = await a1Res.json();
      assert.equal(a1.ok, true);
      assert.equal(a1.party.stageIndex, 0);
      assert.equal(a1.party.scoutDone, true);
      assert.equal(a1.party.archivistDone, false);
      assert.equal(a1.party.completed, false);
      assert.equal(server.db.getPlayer('v34_coop_scout').exp, scoutExpBefore);

      // 7) Partner joins as archivist -> host receives real-time WS push
      const waitPartnerPush = waitForMessage(
        scoutWs,
        (m) => m.type === 'coop_chronicle_update' && m.event === 'partner_joined' && m.party?.code === partyCode
      );
      const joinRes = await fetch(`${baseUrl}/api/coop-chronicle/join`, {
        method: 'POST',
        headers: archivistHeaders,
        body: JSON.stringify({ code: partyCode }),
      });
      assert.equal(joinRes.status, 200);
      const joined = await joinRes.json();
      assert.equal(joined.party.partnerUid, 'v34_coop_archivist');
      assert.equal(joined.party.partnerRole, 'archivist');
      const partnerPush = await waitPartnerPush;
      assert.equal(partnerPush.party.partnerUid, 'v34_coop_archivist');

      const archExpBefore = server.db.getPlayer('v34_coop_archivist').exp;

      // 8) Partner (archivist) spoofing scout role -> 403 ROLE_MISMATCH
      const partnerSpoofRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: archivistHeaders,
        body: JSON.stringify({ code: partyCode, role: 'scout', stageIndex: 0, direction: 'left' }),
      });
      assert.equal(partnerSpoofRes.status, 403);
      assert.equal((await partnerSpoofRes.json()).code, 'ROLE_MISMATCH');

      // 9) Partner submits wrong choiceIndex (3 instead of 1) -> 400 COOP_ACTION_INCORRECT
      const wrongChoiceRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: archivistHeaders,
        body: JSON.stringify({ code: partyCode, role: 'archivist', stageIndex: 0, choiceIndex: 3 }),
      });
      assert.equal(wrongChoiceRes.status, 400);
      assert.equal((await wrongChoiceRes.json()).code, 'COOP_ACTION_INCORRECT');

      // 10) Partner submits valid stage 0 archivist answer (choiceIndex: 1) -> advances cleanly to stage 1
      const a2Res = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: archivistHeaders,
        body: JSON.stringify({ code: partyCode, role: 'archivist', stageIndex: 0, choiceIndex: 1 }),
      });
      assert.equal(a2Res.status, 200);
      const a2 = await a2Res.json();
      assert.equal(a2.ok, true);
      assert.equal(a2.party.stageIndex, 1);
      assert.equal(a2.party.scoutDone, false);
      assert.equal(a2.party.archivistDone, false);

      // 11) Stage 1 (Final): Scout ('right') + Archivist (choiceIndex: 0) completes mission & awards +120 EXP once
      const s1ScoutRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: scoutHeaders,
        body: JSON.stringify({ code: partyCode, role: 'scout', stageIndex: 1, direction: 'right' }),
      });
      assert.equal(s1ScoutRes.status, 200);
      const s1Scout = await s1ScoutRes.json();
      assert.equal(s1Scout.party.scoutDone, true);
      assert.equal(s1Scout.party.completed, false);

      const waitCompletePush = waitForMessage(
        scoutWs,
        (m) => m.type === 'coop_chronicle_update' && m.event === 'mission_completed' && m.party?.code === partyCode
      );
      const finalRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: archivistHeaders,
        body: JSON.stringify({ code: partyCode, role: 'archivist', stageIndex: 1, choiceIndex: 0 }),
      });
      assert.equal(finalRes.status, 200);
      const finalData = await finalRes.json();
      assert.equal(finalData.ok, true);
      assert.equal(finalData.party.completed, true);
      assert.equal(finalData.party.rewardGranted, true);
      assert.equal(finalData.party.stageActions.length, 4);
      const completePush = await waitCompletePush;
      assert.equal(completePush.party.completed, true);

      const scoutExpAfter = server.db.getPlayer('v34_coop_scout').exp;
      const archExpAfter = server.db.getPlayer('v34_coop_archivist').exp;
      assert.equal(scoutExpAfter, scoutExpBefore + 120);
      assert.equal(archExpAfter, archExpBefore + 120);

      // 12) Replay action after completion must NOT award EXP a second time
      const replayRes = await fetch(`${baseUrl}/api/coop-chronicle/action`, {
        method: 'POST',
        headers: archivistHeaders,
        body: JSON.stringify({ code: partyCode, role: 'archivist', stageIndex: 1, choiceIndex: 0 }),
      });
      assert.equal(replayRes.status, 200);
      assert.equal(server.db.getPlayer('v34_coop_scout').exp, scoutExpAfter);
      assert.equal(server.db.getPlayer('v34_coop_archivist').exp, archExpAfter);
    } finally {
      scoutWs.close();
    }
  });

  it('v34.4.0 enforces server-authoritative gold/exp/level in POST /api/save, stable gold across repeated saves, and HTTP 409 SAVE_REVISION_CONFLICT', async () => {
    const uid = 'v344_auth_save_hero';
    const token = makeDevToken(uid, 'ขุนศึกสุโขทัย');
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      Origin: 'https://poltep-edu.github.io',
    };

    // Bootstrap player via GET /api/save and inspect authoritative baseline from SQLite players table
    const initRes = await fetch(`${baseUrl}/api/save`, { headers });
    assert.equal(initRes.status, 200);
    const initData = await initRes.json();
    assert.equal(initData.hasSave, false);
    const baseGold = initData.player.gold;
    const baseExp = initData.player.exp;
    const baseLevel = initData.player.level;

    // (a) Attempt to forge gold, exp, and level in POST /api/save (both summary and saveData)
    const forgedRes = await fetch(`${baseUrl}/api/save`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        expectedRevision: 0,
        deviceLabel: 'Device-A',
        summary: {
          displayName: 'ขุนศึกสุโขทัย',
          eraId: 'sukhothai',
          gold: 999999,
          exp: 888888,
          level: 99,
        },
        saveData: {
          gold: 999999,
          exp: 888888,
          level: 99,
          settings: { bgmVolume: 0.6, speechMode: 'aria' },
          locationBookmark: 'sukhothai::market',
          uiPreferences: { highContrast: true },
          notes: 'บันทึกการเดินทางครั้งแรก',
        },
      }),
    });
    assert.equal(forgedRes.status, 200);
    const forgedData = await forgedRes.json();
    assert.equal(forgedData.ok, true);
    assert.equal(forgedData.save.revision, 1);
    assert.equal(forgedData.save.gold, baseGold);
    assert.equal(forgedData.save.exp, baseExp);
    assert.equal(forgedData.save.level, baseLevel);
    assert.equal(forgedData.player.gold, baseGold);
    assert.equal(forgedData.player.exp, baseExp);
    assert.equal(forgedData.player.level, baseLevel);
    assert.equal(forgedData.gold, baseGold);
    assert.equal(forgedData.exp, baseExp);
    assert.equal(forgedData.level, baseLevel);
    // Non-economic state is persisted while top-level forged economic fields are stripped from saveData
    assert.equal(forgedData.save.saveData.locationBookmark, 'sukhothai::market');
    assert.equal(forgedData.save.saveData.notes, 'บันทึกการเดินทางครั้งแรก');
    assert.equal('gold' in forgedData.save.saveData, false);
    assert.equal('exp' in forgedData.save.saveData, false);
    assert.equal('level' in forgedData.save.saveData, false);

    // Verify SQLite players table directly
    const dbPlayerAfterFirst = server.db.getPlayer(uid);
    assert.equal(dbPlayerAfterFirst.gold, baseGold);
    assert.equal(dbPlayerAfterFirst.exp, baseExp);
    assert.equal(dbPlayerAfterFirst.level, baseLevel);

    // (b) Repeated /api/save calls keep gold, exp, and level completely unchanged while incrementing revision
    for (let step = 1; step <= 2; step += 1) {
      const repeatRes = await fetch(`${baseUrl}/api/save`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          expectedRevision: step,
          deviceLabel: 'Device-A',
          summary: {
            gold: baseGold + 50000 * step,
            exp: baseExp + 12345 * step,
            level: baseLevel + 10 * step,
          },
          saveData: {
            locationBookmark: `ayutthaya::room_${step}`,
            notes: `บันทึกรอบที่ ${step + 1}`,
          },
        }),
      });
      assert.equal(repeatRes.status, 200);
      const repeatData = await repeatRes.json();
      assert.equal(repeatData.ok, true);
      assert.equal(repeatData.save.revision, step + 1);
      assert.equal(repeatData.save.gold, baseGold);
      assert.equal(repeatData.player.gold, baseGold);
      assert.equal(repeatData.player.exp, baseExp);
      assert.equal(repeatData.player.level, baseLevel);
    }
    assert.equal(server.db.getPlayer(uid).gold, baseGold);

    // (c) Stale expectedRevision (e.g. Device-B still thinks revision is 1 while server is at 3) returns HTTP 409
    const conflictRes = await fetch(`${baseUrl}/api/save`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        expectedRevision: 1,
        deviceLabel: 'Device-B (Stale)',
        saveData: {
          locationBookmark: 'stale::should_not_overwrite',
        },
      }),
    });
    assert.equal(conflictRes.status, 409);
    const conflictData = await conflictRes.json();
    assert.equal(conflictData.ok, false);
    assert.equal(conflictData.error, 'SAVE_REVISION_CONFLICT');
    assert.equal(conflictData.serverRevision, 3);
    assert.ok(conflictData.serverSave);
    assert.equal(conflictData.serverSave.revision, 3);
    assert.equal(conflictData.serverSave.saveData.locationBookmark, 'ayutthaya::room_2');
    assert.ok(conflictData.player);
    assert.equal(conflictData.player.gold, baseGold);

    // Verify stale write did NOT overwrite server data, and saving with refreshed revision (3) succeeds
    const retryRes = await fetch(`${baseUrl}/api/save`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        expectedRevision: conflictData.serverRevision,
        deviceLabel: 'Device-B (Reloaded)',
        saveData: {
          locationBookmark: 'thonburi::palace',
        },
      }),
    });
    assert.equal(retryRes.status, 200);
    const retryData = await retryRes.json();
    assert.equal(retryData.ok, true);
    assert.equal(retryData.save.revision, 4);
    assert.equal(retryData.save.saveData.locationBookmark, 'thonburi::palace');
    assert.equal(retryData.player.gold, baseGold);
  });

  it('v34.4.0 handles same-UID multi-device sessions (iPhone + iPad) cleanly without duplicate presence or premature party/room drop', async () => {
    const uid = 'v344_multidevice_user';
    const token = makeDevToken(uid, 'ผู้เล่นสองอุปกรณ์');
    const observerToken = makeDevToken('v344_observer_user', 'ผู้สังเกตการณ์ห้อง');

    const observer = await connectAuthenticatedClient(baseWsUrl, observerToken);
    let iphone = null;
    let ipad = null;
    let reconnectedIphone = null;
    let leftEvents = 0;

    const onObserverMsg = (raw) => {
      try {
        const m = JSON.parse(raw.toString('utf8'));
        if (m.type === 'player_left_zone' && m.uid === uid && m.roomId === 'hall_1') {
          leftEvents += 1;
        }
      } catch {
        // ignore
      }
    };
    observer.ws.on('message', onObserverMsg);

    try {
      // Connect iPhone (device 1)
      iphone = await connectAuthenticatedClient(baseWsUrl, token);
      assert.equal(iphone.authOk.activeConnectionsForAccount, 1);

      // Move to a fresh room for clean presence inspection
      const movedP = waitForMessage(iphone.ws, (m) => m.type === 'zone_changed');
      iphone.ws.send(JSON.stringify({ type: 'change_zone', eraId: 'sukhothai', cityId: 'multidevice_city', roomId: 'hall_1' }));
      await movedP;

      const obsMovedP = waitForMessage(observer.ws, (m) => m.type === 'zone_changed');
      observer.ws.send(JSON.stringify({ type: 'change_zone', eraId: 'sukhothai', cityId: 'multidevice_city', roomId: 'hall_1' }));
      const obsMoved = await obsMovedP;
      assert.equal(obsMoved.roomPlayers.filter((p) => p.uid === uid).length, 1);

      // Create a party on iPhone
      const partyP = waitForMessage(iphone.ws, (m) => m.type === 'party_update' && m.reason === 'created');
      iphone.ws.send(JSON.stringify({ type: 'party_create' }));
      await partyP;

      // Connect iPad (device 2, SAME UID)
      ipad = await connectAuthenticatedClient(baseWsUrl, token);
      assert.equal(ipad.authOk.activeConnectionsForAccount, 2);
      // Presence must NOT be duplicated in roomPlayers or onlinePlayers
      assert.equal(ipad.authOk.roomPlayers.filter((p) => p.uid === uid).length, 1);
      assert.equal(server.gameLoop.getActiveConnectionsForUid(uid), 2);
      const metricsDual = server.gameLoop.getHealthMetrics();
      assert.equal(metricsDual.activeParties, 1);

      // Disconnect iPhone while iPad stays connected -> NO false player_left_zone, player stays online & keeps party
      const countUpdateP = waitForMessage(ipad.ws, (m) => m.type === 'session_count_updated');
      iphone.ws.close();
      const countUpdate = await countUpdateP;
      assert.equal(countUpdate.activeConnectionsForAccount, 1);
      await new Promise((r) => setTimeout(r, 60));
      assert.equal(leftEvents, 0, 'Disconnecting one of two devices must not emit player_left_zone');
      assert.equal(server.gameLoop.isPlayerOnline(uid), true);
      assert.equal(server.gameLoop.getHealthMetrics().activeParties, 1);

      // Reconnect iPhone cleanly -> active connections returns to 2 without ghost sockets
      reconnectedIphone = await connectAuthenticatedClient(baseWsUrl, token);
      assert.equal(reconnectedIphone.authOk.activeConnectionsForAccount, 2);
      assert.equal(server.gameLoop.getActiveConnectionsForUid(uid), 2);

      // Now close BOTH devices -> presence is fully removed, party cleaned up, observer receives player_left_zone once
      const leftZoneP = waitForMessage(observer.ws, (m) => m.type === 'player_left_zone' && m.uid === uid);
      reconnectedIphone.ws.close();
      ipad.ws.close();
      await leftZoneP;
      await new Promise((r) => setTimeout(r, 60));
      assert.equal(server.gameLoop.isPlayerOnline(uid), false);
      assert.equal(server.gameLoop.getActiveConnectionsForUid(uid), 0);
      assert.equal(server.gameLoop.getHealthMetrics().activeParties, 0);
      assert.equal(leftEvents, 1);
    } finally {
      observer.ws.off('message', onObserverMsg);
      try { observer.ws.close(); } catch {}
      try { iphone?.ws.close(); } catch {}
      try { ipad?.ws.close(); } catch {}
      try { reconnectedIphone?.ws.close(); } catch {}
    }
  });

  it('v34.4.0 terminates unresponsive half-open sockets via WebSocket ping/pong heartbeat timeout and cleans up stale presence & party/raid state', async () => {
    const hbTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thai-history-hb-test-'));
    const hbServer = createGameServer({
      host: '127.0.0.1',
      port: 0,
      dbPath: path.join(hbTmpDir, 'hb.sqlite'),
      devAuthBypass: true,
      allowedOrigins: ['https://poltep-edu.github.io'],
      wsHeartbeatMs: 60,
      wsHeartbeatTimeoutMs: 140,
      worldTickMs: 250,
    });

    let silentWs = null;
    try {
      const { port } = await hbServer.start();
      const hbWsUrl = `ws://127.0.0.1:${port}/ws`;
      const hbHealthUrl = `http://127.0.0.1:${port}/health`;
      const token = makeDevToken('v344_frozen_phone', 'มือถือหน้าจอดับ');

      // Simulate an unresponsive/frozen mobile client that stops answering WS ping frames (autoPong: false)
      silentWs = new WebSocket(hbWsUrl, {
        headers: { Origin: 'https://poltep-edu.github.io' },
        autoPong: false,
      });
      await new Promise((resolve, reject) => {
        silentWs.once('open', resolve);
        silentWs.once('error', reject);
      });

      const authP = waitForMessage(silentWs, (m) => m.type === 'auth_ok');
      silentWs.send(JSON.stringify({ type: 'auth', token }));
      await authP;

      // Put the player into both a party and a raid before going silent
      const partyP = waitForMessage(silentWs, (m) => m.type === 'party_update' && m.reason === 'created');
      silentWs.send(JSON.stringify({ type: 'party_create' }));
      await partyP;

      const raidP = waitForMessage(silentWs, (m) => m.type === 'raid_update');
      silentWs.send(JSON.stringify({ type: 'raid_create', scenarioId: 'ayutthaya_wall', role: 'warrior' }));
      await raidP;

      const beforeHealth = await (await fetch(hbHealthUrl)).json();
      assert.equal(beforeHealth.onlinePlayers, 1);
      assert.equal(beforeHealth.activeParties, 1);
      assert.equal(beforeHealth.activeRaids, 1);

      // Do not reply to pings: heartbeat sweeper must terminate socket and release all stale state
      let cleanedHealth = null;
      for (let i = 0; i < 20; i += 1) {
        await new Promise((r) => setTimeout(r, 40));
        cleanedHealth = await (await fetch(hbHealthUrl)).json();
        if (
          cleanedHealth.onlinePlayers === 0 &&
          cleanedHealth.totalConnections === 0 &&
          cleanedHealth.activeParties === 0 &&
          cleanedHealth.activeRaids === 0
        ) {
          break;
        }
      }

      assert.equal(cleanedHealth.onlinePlayers, 0, 'Heartbeat timeout must remove stale online presence');
      assert.equal(cleanedHealth.totalConnections, 0, 'Heartbeat timeout must remove dead socket connection');
      assert.equal(cleanedHealth.activeRooms, 0, 'Heartbeat timeout must release empty room');
      assert.equal(cleanedHealth.activeParties, 0, 'Heartbeat timeout must release stuck party state');
      assert.equal(cleanedHealth.activeRaids, 0, 'Heartbeat timeout must release stuck raid state');
      assert.ok(cleanedHealth.heartbeatTimeouts >= 1, 'Heartbeat timeout counter must record stale termination');
    } finally {
      try { silentWs?.terminate(); } catch {}
      await hbServer.stop();
      fs.rmSync(hbTmpDir, { recursive: true, force: true });
    }
  });

  it('v34.6.0 guards against save progress regression (HTTP 409) and archives losing conflict saves safely', async () => {
    const uid = 'v346_regress_hero';
    const token = makeDevToken(uid, 'นักรบกันเซฟย้อนหลัง');
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      Origin: 'https://poltep-edu.github.io',
    };

    // Bootstrap player and raise authoritative server progress to level 4, exp 350
    await fetch(`${baseUrl}/api/session`, { method: 'POST', headers: authHeaders });
    server.db.addExpAndGoldTx(uid, { expDelta: 450, goldDelta: 0, reason: 'test_level_up', refId: 'v346' });
    const elevated = server.db.getPlayer(uid);
    assert.ok(elevated.level >= 2, 'Expected server player to be above level 1');

    // Device A saves valid non-regressive state
    const okSaveRes = await fetch(`${baseUrl}/api/save`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        deviceLabel: 'iPhone Main',
        summary: { eraId: 'ayutthaya', level: elevated.level, exp: elevated.exp },
        saveData: { note: 'progress-new' },
      }),
    });
    assert.equal(okSaveRes.status, 200);
    const okSaveBody = await okSaveRes.json();
    const currentRev = okSaveBody.save.revision;

    // Device B (stale old phone) submits regressive level=1, exp=0 -> must fail HTTP 409 SAVE_PROGRESS_REGRESSION and archive conflict JSON
    const regRes = await fetch(`${baseUrl}/api/save`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        deviceLabel: 'Old Tablet',
        expectedRevision: currentRev,
        summary: { eraId: 'sukhothai', level: 1, exp: 0 },
        saveData: { note: 'stale-old-device' },
      }),
    });
    assert.equal(regRes.status, 409);
    const regBody = await regRes.json();
    assert.equal(regBody.ok, false);
    assert.equal(regBody.error, 'SAVE_PROGRESS_REGRESSION');
    assert.equal(regBody.serverRevision, currentRev);
    assert.ok(regBody.archivedConflict && regBody.archivedConflict.filename.endsWith('.json'));

    const conflictFilePath = path.join(backupDir, 'conflicts', regBody.archivedConflict.filename);
    assert.ok(fs.existsSync(conflictFilePath), 'Archived conflict save JSON must exist on disk');

    // Server save must remain untouched
    const latestAfter = server.db.getPlayerSave(uid);
    assert.equal(latestAfter.saveData.note, 'progress-new');
    assert.equal(latestAfter.level, elevated.level);
  });

  it('v34.6.0 executes multi-tier hourly/daily backups with retention rotation and exposes safe /health telemetry', async () => {
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken(SUPER_ADMIN_UID, 'ผู้ดูแลสูงสุด')}`,
      Origin: 'https://poltep-edu.github.io',
    };

    const hourlyRes = await fetch(`${baseUrl}/api/admin/backups/run`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ tier: 'hourly' }),
    });
    assert.equal(hourlyRes.status, 200);
    const hourlyBody = await hourlyRes.json();
    assert.equal(hourlyBody.ok, true);
    assert.equal(hourlyBody.backup.tier, 'hourly');
    assert.ok(fs.existsSync(path.join(backupDir, 'hourly', hourlyBody.backup.filename)));

    const dailyRes = await fetch(`${baseUrl}/api/admin/backups/run`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ tier: 'daily' }),
    });
    assert.equal(dailyRes.status, 200);
    const dailyBody = await dailyRes.json();
    assert.equal(dailyBody.ok, true);
    assert.equal(dailyBody.backup.tier, 'daily');
    assert.ok(fs.existsSync(path.join(backupDir, 'daily', dailyBody.backup.filename)));

    const listRes = await fetch(`${baseUrl}/api/admin/backups`, { headers: adminHeaders });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.ok(listBody.backupStatus.hourlyCount >= 1);
    assert.ok(listBody.backupStatus.dailyCount >= 1);
    assert.ok(Array.isArray(listBody.conflicts));

    // Verify /health exposes safe backup, memory, storageSplit & wsCompression telemetry with zero PII
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.version, ROOT_VERSION);
    assert.ok(typeof health.lastBackupAt === 'number' && health.lastBackupAt > 0);
    assert.equal(health.backupStatus.status, 'healthy');
    assert.ok(typeof health.memoryUsageMb.rss === 'number' && health.memoryUsageMb.rss > 0);
    assert.equal(health.storageSplit.ephemeral, 'RAM');
    assert.equal(health.storageSplit.persistent, 'SQLite');
    assert.equal(health.wsCompression.enabled, true);
    assert.ok(typeof health.wsCompression.maxCompressedClients === 'number');
    for (const forbidden of ['players', 'uids', 'emails', 'tokens', 'names']) {
      assert.equal(forbidden in health, false);
    }
  });

  it('v34.6.0 persists community polls, votes & bug reports in SQLite and emits compact RAM Delta Sync packets', async () => {
    const playerHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken('v346_community_u1', 'นักประวัติศาสตร์ชุมชน')}`,
      Origin: 'https://poltep-edu.github.io',
    };
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeDevToken(SUPER_ADMIN_UID, 'ผู้ดูแลสูงสุด')}`,
      Origin: 'https://poltep-edu.github.io',
    };

    // 1. Public community overview includes seeded poll
    const ovRes = await fetch(`${baseUrl}/api/community/overview`);
    assert.equal(ovRes.status, 200);
    const ov = await ovRes.json();
    assert.equal(ov.ok, true);
    assert.equal(ov.source, 'vps_sqlite');
    assert.ok(Array.isArray(ov.polls) && ov.polls.length >= 1);

    // 2. Super Admin creates a new poll, player votes on it, and player submits a bug report
    const createPollRes = await fetch(`${baseUrl}/api/community/polls`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        question: 'ต้องการเสียงประกอบแนวไหนเพิ่มในโหมดสำรวจ?',
        options: ['เสียงตลาดน้ำอยุธยา', 'เสียงปี่พาทย์สุโขทัย'],
      }),
    });
    assert.equal(createPollRes.status, 201);
    const createdPoll = (await createPollRes.json()).poll;

    const voteRes = await fetch(`${baseUrl}/api/community/polls/${createdPoll.id}/vote`, {
      method: 'POST',
      headers: playerHeaders,
      body: JSON.stringify({ optionIndex: 1 }),
    });
    assert.equal(voteRes.status, 200);
    const voted = (await voteRes.json()).poll;
    assert.equal(voted.totalVotes, 1);
    assert.equal(voted.userVote, 1);
    assert.equal(voted.options[1].votes, 1);

    const bugRes = await fetch(`${baseUrl}/api/community/bug-report`, {
      method: 'POST',
      headers: playerHeaders,
      body: JSON.stringify({
        category: 'audio',
        summary: 'ทดสอบระบบแจ้งปัญหาเสียงเข้าฐานข้อมูลกลาง',
        details: 'ตรวจสอบการทำงาน v34.6.0',
      }),
    });
    assert.equal(bugRes.status, 201);
    const bugBody = await bugRes.json();
    assert.equal(bugBody.ok, true);
    assert.equal(bugBody.report.category, 'audio');

    const adminBugsRes = await fetch(`${baseUrl}/api/admin/bug-reports`, { headers: adminHeaders });
    assert.equal(adminBugsRes.status, 200);
    const adminBugs = await adminBugsRes.json();
    assert.ok(adminBugs.reports.some((r) => r.id === bugBody.report.id));

    // 3. Ephemeral RAM movement + Delta Sync room_delta packet
    const mover = await connectAuthenticatedClient(baseWsUrl, makeDevToken('v346_delta_mover', 'นักเดินแรม'));
    try {
      const movedP = waitForMessage(mover.ws, (m) => m.type === 'self_moved');
      mover.ws.send(JSON.stringify({ type: 'move', dx: 4, dy: 2 }));
      await movedP;

      const deltaP = waitForMessage(mover.ws, (m) => m.type === 'room_delta');
      mover.ws.send(JSON.stringify({ type: 'request_room_delta' }));
      const deltaMsg = await deltaP;
      assert.equal(deltaMsg.type, 'room_delta');

      const ephStats = server.gameLoop.getEphemeralStats();
      assert.equal(ephStats.tier, 'RAM');
      assert.ok(ephStats.ramMoveUpdates >= 1);
    } finally {
      mover.ws.close();
    }
  });
});


