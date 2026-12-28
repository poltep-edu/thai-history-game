import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const STARTER_GOLD = 100;
const MAX_SAFE_GOLD = 1_000_000_000;
const MAX_SAFE_QTY = 100_000;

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
      location_hidden INTEGER NOT NULL DEFAULT 0 CHECK (location_hidden IN (0, 1)),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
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

    CREATE INDEX IF NOT EXISTS idx_market_status_created
      ON market_listings(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_ledger_uid_created
      ON economy_ledger(uid, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_chat_channel_created
      ON chat_logs(channel, created_at DESC);
  `);

  const stmts = {
    getPlayer: db.prepare(`
      SELECT uid, display_name, era_id, city_id, room_id, x, y, level, exp, gold, location_hidden, created_at, updated_at
      FROM players
      WHERE uid = ?
    `),
    insertPlayer: db.prepare(`
      INSERT INTO players (uid, display_name, era_id, city_id, room_id, x, y, level, exp, gold, location_hidden, created_at, updated_at)
      VALUES (?, ?, 'sukhothai', 'sukhothai_capital', 'town_square', 50, 50, 1, 0, ?, 0, ?, ?)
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
    countPlayers: db.prepare(`SELECT COUNT(*) AS count FROM players`),
    countOpenListings: db.prepare(`SELECT COUNT(*) AS count FROM market_listings WHERE status = 'open'`),
  };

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

    // Guarded atomic updates prevent double-buy or negative balance under any race condition.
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

  return {
    getPlayer(uid) {
      return serializePlayer(stmts.getPlayer.get(uid));
    },
    getOrCreatePlayer(uid, displayName) {
      return getOrCreatePlayerTx(uid, displayName);
    },
    updatePlayerPosition,
    adjustGoldTx,
    addExpAndGoldTx,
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
    getStats() {
      const playersRow = stmts.countPlayers.get();
      const listingsRow = stmts.countOpenListings.get();
      return {
        totalRegisteredPlayers: Number(playersRow?.count || 0),
        openMarketListings: Number(listingsRow?.count || 0),
      };
    },
    close() {
      db.close();
    },
  };
}

export default createDatabase;
