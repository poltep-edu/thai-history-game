import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { createGameServer } from '../src/server.js';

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

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thai-history-gs-'));
    const dbPath = path.join(tempDir, 'test.sqlite');

    server = createGameServer({
      nodeEnv: 'test',
      isProduction: false,
      host: '127.0.0.1',
      port: 0,
      dbPath,
      devAuthBypass: true,
      allowedOrigins: ['https://poltep-edu.github.io'],
      rateLimitMsgMs: 1500,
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
    assert.equal(typeof body.onlinePlayers, 'number');
    assert.equal(typeof body.totalConnections, 'number');
    assert.equal(typeof body.activeRooms, 'number');
    assert.equal(typeof body.activeParties, 'number');
    assert.equal(typeof body.uptimeSec, 'number');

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
      // Seed seller inventory directly on server DB (server-authoritative reward/drop)
      server.db.addInventoryItemTx('seller_one', 'sukhothai_sword', 'ดาบสุโขทัย', 2);

      // 1. Expensive listing (250 gold) exceeds buyer balance (100 gold)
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

      // Buyer gold must never drop below 0 and must remain 100
      assert.equal(server.db.getPlayer('buyer_one').gold, 100);
      assert.equal(server.db.getPlayer('seller_one').gold, 100);

      // 2. Affordable listing (60 gold) succeeds once and blocks repeat/double purchase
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

      // Repeat purchase of the already-sold listing must fail cleanly
      const doubleBuyPromise = waitForMessage(buyerConn.ws, (m) => m.type === 'error');
      buyerConn.ws.send(JSON.stringify({ type: 'market_buy', listingId: fairId }));
      const doubleBuyErr = await doubleBuyPromise;
      assert.equal(doubleBuyErr.code, 'LISTING_NOT_OPEN');
      assert.equal(server.db.getPlayer('buyer_one').gold, 40);

      // Confirm economy ledger recorded buyer debit and seller credit
      const buyerLedger = server.db.getLedgerForPlayer('buyer_one');
      assert.ok(buyerLedger.some((row) => row.reason === 'market_purchase' && row.delta === -60 && row.balance_after === 40));
      const sellerLedger = server.db.getLedgerForPlayer('seller_one');
      assert.ok(sellerLedger.some((row) => row.reason === 'market_sale' && row.delta === 60 && row.balance_after === 160));
    } finally {
      sellerConn.ws.close();
      buyerConn.ws.close();
    }
  });
});
