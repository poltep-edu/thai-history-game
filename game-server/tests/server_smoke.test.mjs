import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { createGameServer, redactSensitiveText } from '../src/server.js';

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
    assert.equal(body.version, '31.3.0');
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
    assert.equal(postData.save.level, 14);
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
    assert.ok(getData.save.saveData.keys.th_homestead_farm_v27.includes('"plots":4'));

    // Leaderboard reflects updated stats across all 4 sort keys with zero PII
    for (const sortBy of ['level', 'gold', 'civic_rep', 'encyclopedia_score']) {
      const lbRes = await fetch(`${baseUrl}/api/leaderboard?sortBy=${sortBy}&limit=10`);
      assert.equal(lbRes.status, 200);
      const lbData = await lbRes.json();
      assert.equal(lbData.ok, true);
      assert.ok(Array.isArray(lbData.entries) && lbData.entries.length > 0);
      assert.equal(lbData.entries[0].uid, 'sync_hero');
      assert.equal('email' in lbData.entries[0], false);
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
    // 1. Health reports v31.3.0
    const healthRes = await fetch(`${baseUrl}/health`);
    const health = await healthRes.json();
    assert.equal(health.version, '31.3.0');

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
    assert.equal(sc.version, '31.3.0');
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
});
