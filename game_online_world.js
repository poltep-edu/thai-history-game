/* THAI HISTORY – LIFE THROUGH TIME (v15.0.5 Full 100% Online World Engine)
 * Runs 100% on FREE Firebase RTDB (Spark Plan) with firebase_rules_v15_0.json
 * 1. Co-op World Boss (4 Rotating Fictional Thai Epic Bosses with Shared Server HP & Live Attack Feed)
 * 2. Player-to-Player Online Market & Direct Friend Gifting (Sell/Buy Thai Fish, Crops, Dishes, Herbs)
 * 3. Live Online PvP Duel Arena (Turn-Based Real-Player Duels with Sound & Screen Reader Announcements)
 * Shortcut: Alt+W (Open 100% Online World Hub)
 */
(function () {
  "use strict";

  var WORLD_VERSION = "15.2.0";
  var WORLD_POLL_MS = 6000;

  var WORLD_BOSSES = [
    {
      id: "wb_elephant",
      name: "พญาคชสารศึกหุ้มเกราะ (บอสโลกจำลอง)",
      maxHp: 4500,
      rewardGold: 180,
      rewardHonor: 60,
      desc: "ช้างศึกเกราะเหล็กในตำนานจำลอง ต้องช่วยกันตีทั้งเซิร์ฟเวอร์"
    },
    {
      id: "wb_galleon",
      name: "กองเรือสำเภาทมิฬแห่งอ่าวสยาม (บอสโลกจำลอง)",
      maxHp: 5200,
      rewardGold: 220,
      rewardHonor: 75,
      desc: "กองเรือโจรสลัดจำลองที่มีปืนใหญ่หนัก ต้องรวมพลังเพื่อนทั้งหมู่บ้าน"
    },
    {
      id: "wb_storm",
      name: "อสูรพายุแห่งลุ่มน้ำเจ้าพระยา (บอสโลกจำลอง)",
      maxHp: 5800,
      rewardGold: 250,
      rewardHonor: 90,
      desc: "พายุใหญ่จำลองที่คุกคามไร่นาและเรือนไทยของทุกคน"
    },
    {
      id: "wb_shadow",
      name: "ขุนพลเงาแห่งบูรพา (บอสโลกจำลอง)",
      maxHp: 6500,
      rewardGold: 300,
      rewardHonor: 110,
      desc: "จอมทัพเงาระดับสูงสุดในโหมดจำลองร่วมมือกันทั้งเซิร์ฟเวอร์"
    }
  ];

  var MARKET_CATALOG = [
    { id: "fish_giant", name: "ปลาบึกลุ่มน้ำโขงสด", defaultPrice: 90 },
    { id: "fish_snakehead", name: "ปลาช่อนนาตัวใหญ่", defaultPrice: 45 },
    { id: "dish_tomyum", name: "ต้มยำกุ้งแม่น้ำสูตรชาววัง", defaultPrice: 120 },
    { id: "dish_mango", name: "ข้าวเหนียวมะม่วงน้ำดอกไม้", defaultPrice: 75 },
    { id: "crop_jasmine", name: "ข้าวหอมมะลิคัดพิเศษ", defaultPrice: 60 },
    { id: "herb_elixir", name: "ยาสมุนไพรฟื้นพลังทัพ", defaultPrice: 50 }
  ];

  var state = {
    boss: null,
    marketListings: [],
    pvpRooms: [],
    activeDuelId: "",
    pollTimer: null,
    lastUltimateAt: 0,
    rulesBlocked: false
  };

  function getEl(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function announce(msg, priority) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      window.announce(String(msg), priority || "polite");
    }
  }

  function playSfx(methodName) {
    if (typeof window !== "undefined" && window.ThaiHistoryCombatSFX && typeof window.ThaiHistoryCombatSFX[methodName] === "function") {
      try { window.ThaiHistoryCombatSFX[methodName](); } catch (_) {}
    }
  }

  function playWorldCue(kind) {
    try {
      if (window.TH_A11Y_SUITE && typeof window.TH_A11Y_SUITE.playSystemCue === "function") {
        window.TH_A11Y_SUITE.playSystemCue(kind);
      }
    } catch (_) {}
  }

  function getOnlineCore() {
    return (typeof window !== "undefined" && window.ThaiHistoryOnline) ? window.ThaiHistoryOnline : null;
  }

  function getAccountCore() {
    return (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount) ? window.ThaiHistoryOnlineAccount : null;
  }

  function getMyAlias() {
    var acct = getAccountCore();
    if (acct && acct.isLoggedIn()) return acct.getAccountName();
    var core = getOnlineCore();
    if (core && typeof core.getPlayerAlias === "function") return core.getPlayerAlias();
    return "นักเดินทางนิรนาม";
  }

  function getMyUid() {
    if (typeof window !== "undefined" && window.ThaiHistoryFirebaseAuth && typeof window.ThaiHistoryFirebaseAuth.getUid === "function") {
      return String(window.ThaiHistoryFirebaseAuth.getUid() || "");
    }
    return "";
  }

  function isOnlineConnected() {
    return typeof navigator === "undefined" || navigator.onLine !== false;
  }

  function getMyAcctKey() {
    var acct = getAccountCore();
    if (acct && acct.isLoggedIn()) return acct.getAccountKey();
    if (acct && typeof acct.buildAccountKey === "function") return acct.buildAccountKey(getMyAlias());
    return "guest_" + Date.now();
  }

  function getPlayerAtkBonus() {
    if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.getCombatBonuses === "function") {
      var b = window.ThaiHistoryPlayerHub.getCombatBonuses();
      return Number(b && b.atkBonus) || 0;
    }
    return 0;
  }

  function createFreshBoss(index) {
    var idx = ((Number(index) || 0) % WORLD_BOSSES.length + WORLD_BOSSES.length) % WORLD_BOSSES.length;
    var tpl = WORLD_BOSSES[idx];
    return {
      bossIndex: idx,
      id: tpl.id,
      name: tpl.name,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      rewardGold: tpl.rewardGold,
      rewardHonor: tpl.rewardHonor,
      defeatedCount: 0,
      lastLog: "บอสโลก " + tpl.name + " ปรากฏตัวแล้ว! ชวนเพื่อนทั้งเซิร์ฟเวอร์มาช่วยกันตีได้เลย",
      updatedAt: Date.now()
    };
  }

  // Pure damage calculation helper (unit-testable)
  function applyWorldBossHit(bossObj, attackerAlias, isUltimate, atkBonus) {
    var b = bossObj && typeof bossObj === "object" ? Object.assign({}, bossObj) : createFreshBoss(0);
    var base = isUltimate ? 210 : 95;
    var dmg = Math.min(250, Math.max(40, base + (Number(atkBonus) || 0) * 6));
    var nextHp = Math.max(0, Number(b.hp || 0) - dmg);
    var defeated = nextHp <= 0;

    if (defeated) {
      var nextBoss = createFreshBoss((Number(b.bossIndex) || 0) + 1);
      nextBoss.defeatedCount = (Number(b.defeatedCount) || 0) + 1;
      nextBoss.updatedAt = Math.max(Date.now(), (Number(b.updatedAt) || 0) + 1);
      nextBoss.lastAttackerUid = getMyUid() || "anon";
      nextBoss.lastLog = attackerAlias + " ปิดฉาก " + b.name + " สำเร็จด้วยดาเมจ " + dmg + "! บอสตัวใหม่ " + nextBoss.name + " ปรากฏตัวแล้ว";
      return { boss: nextBoss, dmg: dmg, defeated: true, defeatedName: b.name, rewardGold: b.rewardGold || 180, rewardHonor: b.rewardHonor || 60 };
    }

    b.hp = nextHp;
    b.updatedAt = Math.max(Date.now(), (Number(b.updatedAt) || 0) + 1);
    b.lastAttackerUid = getMyUid() || "anon";
    b.lastLog = attackerAlias + (isUltimate ? " ใช้ท่าไม้ตายรวมพลังโจมตี " : " โจมตี ") + b.name + " " + dmg + " ดาเมจ (เหลือ HP " + nextHp + "/" + b.maxHp + ")";
    return { boss: b, dmg: dmg, defeated: false, defeatedName: "", rewardGold: 12, rewardHonor: 4 };
  }

  function pollWorldBoss() {
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function") return Promise.resolve();
    return core.fbGet("world_boss").then(function (data) {
      state.boss = (data && typeof data === "object" && typeof data.hp === "number") ? data : createFreshBoss(0);
      state.rulesBlocked = false;
      renderWorldScreen();
    }).catch(function () {
      state.rulesBlocked = true;
      renderWorldScreen();
    });
  }

  function attackWorldBoss(isUltimate) {
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || typeof core.fbPut !== "function") {
      announce("ระบบออนไลน์ยังไม่พร้อมครับ", "assertive");
      return Promise.resolve(false);
    }
    if (typeof core.checkRateLimit === "function") {
      var w = core.checkRateLimit("world_boss_hit", 2500);
      if (w > 0) {
        announce("รออีก " + w + " วินาทีก่อนโจมตีบอสโลกรอบถัดไปครับ", "polite");
        return Promise.resolve(false);
      }
    }
    if (isUltimate && (Date.now() - state.lastUltimateAt < 15000)) {
      var rem = Math.ceil((15000 - (Date.now() - state.lastUltimateAt)) / 1000);
      announce("ท่าไม้ตายรวมพลังกำลังชาร์จอยู่ รออีก " + rem + " วินาทีครับ", "polite");
      return Promise.resolve(false);
    }
    if (isUltimate) state.lastUltimateAt = Date.now();

    var alias = getMyAlias();
    var atkBonus = getPlayerAtkBonus();

    if (!isOnlineConnected()) {
      announce("ขณะนี้ขาดการเชื่อมต่ออินเทอร์เน็ต ไม่สามารถโจมตีบอสโลกออนไลน์ได้ครับ", "assertive");
      return Promise.resolve(false);
    }
    var lastHitResult = null;
    var doCommit = function () {
      if (typeof core.fbConditionalUpdate === "function") {
        return core.fbConditionalUpdate("world_boss", function (cur) {
          lastHitResult = applyWorldBossHit(cur, alias, isUltimate, atkBonus);
          return lastHitResult.boss;
        }, { maxRetries: 6 });
      }
      return core.fbGet("world_boss").then(function (cur) {
        lastHitResult = applyWorldBossHit(cur, alias, isUltimate, atkBonus);
        return core.fbPut("world_boss", lastHitResult.boss).then(function () { return { ok: true, value: lastHitResult.boss }; });
      });
    };

    return core.ensureAnonAuth().then(doCommit).then(function (tx) {
      if (!tx || !tx.ok || !lastHitResult) return false;
      var res = lastHitResult;
      state.boss = res.boss;
      playSfx(res.defeated ? "playVictoryFanfare" : (isUltimate ? "playCriticalHit" : "playSwordClash"));
      if (window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
        window.ThaiHistoryPlayerHub.awardReward(res.rewardGold, res.rewardHonor, res.defeated ? "โค่นบอสโลกออนไลน์" : "ช่วยเพื่อนตีบอสโลก");
      }
      var acct = getAccountCore();
      if (acct && typeof acct.scheduleAutoSync === "function") acct.scheduleAutoSync();
      renderWorldScreen();
      announce(
        res.defeated
          ? ("ชัยชนะทั้งเซิร์ฟเวอร์! คุณปิดฉาก " + res.defeatedName + " สำเร็จ รับ " + res.rewardGold + " เบี้ยทอง และ " + res.rewardHonor + " เกียรติยศ!")
          : ("โจมตีบอสโลกเข้า " + res.dmg + " ดาเมจ! บอสเหลือพลัง " + res.boss.hp + " จาก " + res.boss.maxHp + " (คุณได้รับ " + res.rewardGold + " เบี้ยทอง)"),
        "assertive"
      );
      return true;
    }).catch(function () {
      state.rulesBlocked = true;
      renderWorldScreen();
      announce("ไม่สามารถตีบอสโลกได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตหรือกฎ Firebase Rules v15.0 ครับ", "assertive");
      return false;
    });
  }

  // =========================================================================
  // 2. ONLINE PLAYER-TO-PLAYER MARKET & DIRECT FRIEND GIFT
  // =========================================================================
  function pollMarket() {
    if (state.marketPollBusy || !isOnlineConnected()) return Promise.resolve();
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function") return Promise.resolve();
    state.marketPollBusy = true;
    var req = (typeof core.fbGetQuery === "function")
      ? core.fbGetQuery("online_market", 'orderBy="ts"&limitToLast=30').catch(function () { return core.fbGet("online_market"); })
      : core.fbGet("online_market");
    return req.then(function (data) {
      var rows = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (id) {
          var r = data[id];
          if (r && typeof r === "object" && r.status === "open") {
            rows.push(Object.assign({ id: id }, r));
          }
        });
      }
      rows.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      state.marketListings = rows.slice(0, 25);
      renderWorldScreen();
    }).catch(function () {}).finally(function () { state.marketPollBusy = false; });
  }

  function createMarketListing(itemId, priceVal) {
    var core = getOnlineCore();
    if (!core || typeof core.fbPost !== "function") return Promise.resolve(false);
    var item = MARKET_CATALOG.filter(function (x) { return x.id === itemId; })[0];
    if (!item) {
      announce("กรุณาเลือกสินค้าที่ต้องการลงขายในตลาดกลางครับ", "assertive");
      return Promise.resolve(false);
    }
    var price = Math.max(5, Math.min(5000, Math.round(Number(priceVal) || item.defaultPrice)));
    var payload = {
      sellerAlias: getMyAlias(),
      sellerUid: getMyUid() || "anon",
      sellerAcctKey: getMyAcctKey(),
      itemId: item.id,
      itemName: item.name,
      price: price,
      status: "open",
      ts: Date.now()
    };
    return core.ensureAnonAuth().then(function () {
      return core.fbPost("online_market", payload);
    }).then(function () {
      playSfx("playHarvestChime");
      announce("ลงขาย " + item.name + " ในราคา " + price + " เบี้ยทอง บนตลาดกลางออนไลน์เรียบร้อยแล้วครับ", "assertive");
      return pollMarket().then(function () { return true; });
    }).catch(function () {
      announce("ลงขายไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อหรือกฎ Firebase Rules v15.0.5 ครับ", "assertive");
      return false;
    });
  }

  function buyMarketListing(listingId) {
    var core = getOnlineCore();
    var acct = getAccountCore();
    if (!core || typeof core.fbPut !== "function") return Promise.resolve(false);
    var item = state.marketListings.filter(function (x) { return x.id === listingId; })[0];
    if (!item) {
      announce("สินค้านี้ถูกเพื่อนซื้อไปแล้วครับ", "assertive");
      return Promise.resolve(false);
    }
    if (item.sellerAcctKey === getMyAcctKey()) {
      announce("คุณไม่สามารถซื้อสินค้าที่ตัวเองลงขายได้ครับ", "assertive");
      return Promise.resolve(false);
    }

    if (!isOnlineConnected()) {
      announce("ขาดการเชื่อมต่ออินเทอร์เน็ต ไม่สามารถซื้อขายบนตลาดกลางได้ครับ", "assertive");
      return Promise.resolve(false);
    }
    var myUid = getMyUid();
    if (item.sellerUid && myUid && item.sellerUid === myUid) {
      announce("คุณไม่สามารถซื้อสินค้าที่ตัวเองลงขายได้ครับ", "assertive");
      return Promise.resolve(false);
    }

    // Pre-check buyer gold ONLY (NEVER deduct before server confirms transaction!)
    var hub = (typeof window !== "undefined" && window.ThaiHistoryPlayerHub) ? window.ThaiHistoryPlayerHub : null;
    if (hub && typeof hub.getProfile === "function") {
      var prof = hub.getProfile();
      if (Number(prof.gold || 0) < item.price) {
        announce("เบี้ยทองของคุณไม่พอครับ ต้องใช้ " + item.price + " เบี้ยทอง แต่คุณมี " + prof.gold + " เบี้ยทอง", "assertive");
        return Promise.resolve(false);
      }
    }

    var commitPurchase = function () {
      var buyerUid = getMyUid() || "anon";
      var buyerAlias = getMyAlias();
      if (typeof core.fbConditionalUpdate === "function") {
        return core.fbConditionalUpdate("online_market/" + listingId, function (cur) {
          if (!cur || cur.status !== "open") return { __abort: true, reason: "already_sold" };
          if (cur.sellerUid && cur.sellerUid === buyerUid) return { __abort: true, reason: "self_buy" };
          return Object.assign({}, cur, {
            status: "sold",
            buyerUid: buyerUid,
            buyerAlias: buyerAlias,
            soldAt: Date.now()
          });
        }, { maxRetries: 4 });
      }
      var closedPayload = Object.assign({}, item, { status: "sold", buyerUid: buyerUid, buyerAlias: buyerAlias, soldAt: Date.now() });
      delete closedPayload.id;
      return core.fbPut("online_market/" + listingId, closedPayload).then(function () { return { ok: true }; });
    };

    return core.ensureAnonAuth().then(commitPurchase).then(function (tx) {
      if (!tx || !tx.ok) {
        announce(tx && tx.reason === "self_buy" ? "คุณไม่สามารถซื้อสินค้าที่ตัวเองลงขายได้ครับ" : "สินค้านี้ถูกเพื่อนคนอื่นซื้อไปแล้วครับ ระบบไม่ได้หักเบี้ยทองของคุณ", "assertive");
        return pollMarket().then(function () { return false; });
      }
      if (hub && typeof hub.spendGold === "function") {
        hub.spendGold(item.price, "ซื้อ " + item.itemName + " จากตลาดกลาง");
      }
      if (acct && typeof acct.sendGiftToAccount === "function") {
        var target = item.sellerUid || item.sellerAcctKey || item.sellerAlias;
        acct.sendGiftToAccount(target, {
          targetIsUid: !!item.sellerUid,
          kind: "gold",
          amount: item.price,
          note: "ขาย " + item.itemName + " ให้คุณ " + getMyAlias() + " บนตลาดกลาง"
        });
      }
      if (hub && typeof hub.awardReward === "function") {
        hub.awardReward(0, 8, "สนับสนุนเพื่อนในตลาดกลางออนไลน์");
      }
      if (acct && typeof acct.scheduleAutoSync === "function") acct.scheduleAutoSync();
      playSfx("playForgeUpgrade");
      announce("ซื้อ " + item.itemName + " จากคุณ " + item.sellerAlias + " สำเร็จแล้ว! ระบบส่งเบี้ยทองเข้ากล่องของขวัญให้ผู้ขายเรียบร้อยครับ", "assertive");
      return pollMarket().then(function () { return true; });
    }).catch(function () {
      announce("การซื้อขายไม่สำเร็จ ระบบไม่ได้หักเบี้ยทองของคุณ กรุณาลองใหม่อีกครั้งครับ", "assertive");
      return false;
    });
  }

  // =========================================================================
  // 3. LIVE ONLINE PVP DUEL ARENA (REAL PLAYERS)
  // =========================================================================
  function resolvePvpMove(duelObj, actorAlias, moveType) {
    var d = Object.assign({}, duelObj);
    var isHost = (d.hostAlias === actorAlias);
    var myKey = isHost ? "hostHp" : "guestHp";
    var oppKey = isHost ? "guestHp" : "hostHp";
    var oppName = isHost ? d.guestAlias : d.hostAlias;

    if (d.status !== "active") return { duel: d, text: "การประลองนี้จบลงแล้ว" };
    if (d.turnAlias !== actorAlias) return { duel: d, text: "ยังไม่ถึงตาของคุณครับ รอคุณ " + d.turnAlias + " ออกท่าก่อน" };

    var dmg = 0;
    var heal = 0;
    var desc = "";
    if (moveType === "quick") {
      dmg = 22;
      desc = actorAlias + " ฟันดาบเร็วใส่ " + oppName + " เข้า " + dmg + " ดาเมจ";
    } else if (moveType === "heavy") {
      dmg = 34;
      desc = actorAlias + " โจมตีหนักใส่ " + oppName + " เข้า " + dmg + " ดาเมจ";
    } else if (moveType === "heal") {
      heal = 24;
      desc = actorAlias + " ดื่มยาสมุนไพรฟื้นฟูพลัง " + heal + " หน่วย";
    } else {
      dmg = 15;
      heal = 10;
      desc = actorAlias + " ตั้งโล่สวนกลับ สร้าง " + dmg + " ดาเมจ และฟื้น " + heal + " พลัง";
    }

    d[oppKey] = Math.max(0, Number(d[oppKey] || 100) - dmg);
    d[myKey] = Math.min(120, Number(d[myKey] || 100) + heal);
    d.updatedAt = Date.now();
    d.lastLog = desc + " (พลัง " + d.hostAlias + " " + d.hostHp + " | " + d.guestAlias + " " + d.guestHp + ")";

    if (d[oppKey] <= 0) {
      d.status = "finished";
      d.winnerAlias = actorAlias;
      d.lastLog = actorAlias + " เอาชนะ " + oppName + " ในการดวลสดออนไลน์สำเร็จ!";
    } else {
      d.turnAlias = oppName;
    }

    return { duel: d, text: d.lastLog };
  }

  function pollPvpDuels() {
    if (state.pvpPollBusy || !isOnlineConnected()) return Promise.resolve();
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function") return Promise.resolve();
    state.pvpPollBusy = true;
    var req = (typeof core.fbGetQuery === "function")
      ? core.fbGetQuery("pvp_duels", 'orderBy="updatedAt"&limitToLast=20').catch(function () { return core.fbGet("pvp_duels"); })
      : core.fbGet("pvp_duels");
    return req.then(function (data) {
      var list = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (id) {
          var r = data[id];
          if (r && typeof r === "object" && (Date.now() - (r.updatedAt || 0) < 1800000)) {
            list.push(Object.assign({ id: id }, r));
          }
        });
      }
      list.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
      state.pvpRooms = list.slice(0, 10);
      renderWorldScreen();
    }).catch(function () {}).finally(function () { state.pvpPollBusy = false; });
  }

  function createPvpMatch() {
    var core = getOnlineCore();
    if (!core || typeof core.fbPut !== "function") return Promise.resolve(false);
    var id = "pvp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    if (!isOnlineConnected()) {
      announce("ขาดการเชื่อมต่ออินเทอร์เน็ต ไม่สามารถสร้างห้องดวลสดได้ครับ", "assertive");
      return Promise.resolve(false);
    }
    var me = getMyAlias();
    return core.ensureAnonAuth().then(function () {
      var myUid = getMyUid() || "anon";
      var payload = {
        id: id,
        hostAlias: me,
        hostUid: myUid,
        guestAlias: "",
        guestUid: "",
        hostHp: 120,
        guestHp: 120,
        turnAlias: me,
        turnUid: myUid,
        status: "waiting",
        winnerAlias: "",
        lastLog: me + " เปิดโต๊ะท้าดวลสดออนไลน์แล้ว ใครพร้อมกดเข้าร่วมได้เลย!",
        updatedAt: Date.now()
      };
      return core.fbPut("pvp_duels/" + id, payload);
    }).then(function () {
      state.activeDuelId = id;
      playSfx("playWarDrum");
      announce("สร้างห้องท้าดวลสดออนไลน์เรียบร้อยแล้ว รอเพื่อนกดเข้ามาร่วมประลองได้เลยครับ", "assertive");
      return pollPvpDuels().then(function () { return true; });
    }).catch(function () {
      announce("สร้างห้องดวลสดไม่สำเร็จ กรุณาตรวจสอบกฎ Firebase Rules v15.0.5 ครับ", "assertive");
      return false;
    });
  }

  function joinPvpMatch(duelId) {
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || typeof core.fbPut !== "function") return Promise.resolve(false);
    if (!isOnlineConnected()) {
      announce("ขาดการเชื่อมต่ออินเทอร์เน็ต ไม่สามารถเข้าร่วมห้องดวลได้ครับ", "assertive");
      return Promise.resolve(false);
    }
    var me = getMyAlias();
    return core.ensureAnonAuth().then(function () {
      var myUid = getMyUid() || "anon";
      if (typeof core.fbConditionalUpdate === "function") {
        return core.fbConditionalUpdate("pvp_duels/" + duelId, function (cur) {
          if (!cur || cur.status !== "waiting") return { __abort: true, reason: "not_waiting" };
          if ((cur.hostUid && cur.hostUid === myUid) || cur.hostAlias === me) return { __abort: true, reason: "is_host" };
          return Object.assign({}, cur, {
            guestAlias: me,
            guestUid: myUid,
            status: "active",
            turnUid: cur.hostUid || cur.turnUid || "",
            updatedAt: Math.max(Date.now(), (Number(cur.updatedAt) || 0) + 1),
            lastLog: me + " รับคำท้าของ " + cur.hostAlias + " แล้ว! เริ่มการประลอง ตาของ " + cur.turnAlias
          });
        }, { maxRetries: 4 });
      }
      return core.fbGet("pvp_duels/" + duelId).then(function (d) {
        if (!d || d.status !== "waiting") return { ok: false, reason: "not_waiting" };
        if ((d.hostUid && d.hostUid === myUid) || d.hostAlias === me) return { ok: false, reason: "is_host" };
        d.guestAlias = me;
        d.guestUid = myUid;
        d.status = "active";
        d.updatedAt = Math.max(Date.now(), (Number(d.updatedAt) || 0) + 1);
        d.lastLog = me + " รับคำท้าของ " + d.hostAlias + " แล้ว! เริ่มการประลอง ตาของ " + d.turnAlias;
        return core.fbPut("pvp_duels/" + duelId, d).then(function () { return { ok: true, value: d }; });
      });
    }).then(function (tx) {
      if (!tx || !tx.ok) {
        if (tx && tx.reason === "is_host") {
          state.activeDuelId = duelId;
          announce("คุณคือเจ้าของห้องดวลนี้ รอเพื่อนอีกคนกดเข้าร่วมครับ", "polite");
          renderWorldScreen();
          return true;
        }
        announce("ห้องดวลนี้มีคนเข้าแข่งไปแล้วหรือปิดไปแล้วครับ", "assertive");
        return false;
      }
      state.activeDuelId = duelId;
      playSfx("playWarDrum");
      announce((tx.value && tx.value.lastLog) || "เข้าร่วมห้องดวลสดสำเร็จแล้วครับ", "assertive");
      return pollPvpDuels().then(function () { return true; });
    }).catch(function () {
      announce("เข้าร่วมห้องดวลไม่สำเร็จครับ", "assertive");
      return false;
    });
  }

  function playPvpTurn(moveType) {
    if (!state.activeDuelId) {
      announce("คุณยังไม่ได้อยู่ในห้องดวลสดครับ กดสร้างห้องหรือเข้าร่วมห้องก่อน", "assertive");
      return Promise.resolve(false);
    }
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || typeof core.fbPut !== "function") return Promise.resolve(false);
    if (!isOnlineConnected()) {
      announce("ขาดการเชื่อมต่ออินเทอร์เน็ต ไม่สามารถออกคำสั่งในห้องดวลได้ครับ", "assertive");
      return Promise.resolve(false);
    }
    var me = getMyAlias();
    var lastTurnRes = null;
    return core.ensureAnonAuth().then(function () {
      var myUid = getMyUid() || "anon";
      var computeTurn = function (d) {
        if (!d || d.status !== "active") return { __abort: true, reason: "not_active" };
        if (d.turnUid && d.turnUid !== myUid) return { __abort: true, reason: "not_your_turn" };
        var res = resolvePvpMove(d, me, moveType);
        if (res.duel.updatedAt === d.updatedAt) {
          lastTurnRes = res;
          return { __abort: true, reason: "invalid_turn" };
        }
        res.duel.updatedAt = Math.max(Date.now(), (Number(d.updatedAt) || 0) + 1);
        if (d.hostUid && d.guestUid) {
          res.duel.turnUid = (res.duel.turnAlias === d.hostAlias) ? d.hostUid : d.guestUid;
        }
        lastTurnRes = res;
        return res.duel;
      };
      if (typeof core.fbConditionalUpdate === "function") {
        return core.fbConditionalUpdate("pvp_duels/" + state.activeDuelId, computeTurn, { maxRetries: 4 });
      }
      return core.fbGet("pvp_duels/" + state.activeDuelId).then(function (d) {
        var next = computeTurn(d);
        if (next && next.__abort) return { ok: false, reason: next.reason };
        return core.fbPut("pvp_duels/" + state.activeDuelId, next).then(function () { return { ok: true, value: next }; });
      });
    }).then(function (tx) {
      if (!tx || !tx.ok || !lastTurnRes) {
        if (tx && tx.reason === "not_your_turn") announce("ยังไม่ถึงตาของคุณครับ กรุณารอฝ่ายตรงข้ามออกคำสั่ง", "assertive");
        else if (lastTurnRes && lastTurnRes.text) announce(lastTurnRes.text, "assertive");
        return false;
      }
      var res = lastTurnRes;
      playSfx(res.duel.status === "finished" ? "playVictoryFanfare" : "playSwordClash");
      if (res.duel.status === "finished" && res.duel.winnerAlias === me && window.ThaiHistoryPlayerHub) {
        window.ThaiHistoryPlayerHub.awardReward(80, 30, "ชนะการดวลสด PvP ออนไลน์");
      }
      announce(res.text, "assertive");
      return pollPvpDuels().then(function () { return true; });
    }).catch(function () { return false; });
  }

  function renderWorldScreen() {
    var bossBox = getEl("world-boss-status");
    var bossLog = getEl("world-boss-log");
    var marketList = getEl("world-market-list");
    var pvpList = getEl("world-pvp-list");
    var pvpActiveBox = getEl("world-pvp-active-status");
    var rulesWarn = getEl("world-rules-warning");

    if (rulesWarn) {
      rulesWarn.classList.toggle("hidden", !state.rulesBlocked);
      rulesWarn.hidden = !state.rulesBlocked;
    }

    if (bossBox && state.boss) {
      var pct = Math.max(0, Math.min(100, Math.round((state.boss.hp / Math.max(1, state.boss.maxHp)) * 100)));
      bossBox.textContent = "บอสโลกปัจจุบัน: " + state.boss.name + " | พลังชีวิตคงเหลือ " + state.boss.hp + " / " + state.boss.maxHp + " (" + pct + "%) | รางวัลปิดฉาก " + (state.boss.rewardGold || 180) + " เบี้ยทอง";
    }
    if (bossLog && state.boss) {
      bossLog.textContent = "ความเคลื่อนไหวล่าสุด: " + (state.boss.lastLog || "พร้อมให้เพื่อนทั้งเซิร์ฟเวอร์ช่วยกันตีแล้ว");
    }

    if (marketList) {
      if (state.marketListings.length === 0) {
        marketList.innerHTML = "<li>ยังไม่มีสินค้าวางขายในตลาดกลางขณะนี้ ลองลงขายปลาหรืออาหารจากเรือนไทยดูสิครับ</li>";
      } else {
        marketList.innerHTML = state.marketListings.map(function (m) {
          return "<li><span>" + escapeHtml(m.itemName) + " ราคา " + Number(m.price) + " เบี้ยทอง (ผู้ขาย: " + escapeHtml(m.sellerAlias) + ") </span>" +
            "<button type=\"button\" class=\"btn btn-primary btn-market-buy\" data-listing-id=\"" + escapeHtml(m.id) + "\">ซื้อจาก " + escapeHtml(m.sellerAlias) + "</button></li>";
        }).join("");
      }
    }

    if (pvpList) {
      if (state.pvpRooms.length === 0) {
        pvpList.innerHTML = "<li>ยังไม่มีห้องดวลสดเปิดอยู่ กดสร้างห้องท้าดวลเพื่อนคนจริงได้เลย</li>";
      } else {
        pvpList.innerHTML = state.pvpRooms.map(function (r) {
          var stTxt = r.status === "waiting" ? "รอผู้ท้าชิง" : (r.status === "active" ? "กำลังดวลสดกับ " + r.guestAlias : "จบแล้ว ผู้ชนะ: " + r.winnerAlias);
          var btn = r.status === "waiting"
            ? "<button type=\"button\" class=\"btn btn-primary btn-pvp-join\" data-duel-id=\"" + escapeHtml(r.id) + "\">รับคำท้าดวลสด</button>"
            : "";
          return "<li><span>ห้องของ " + escapeHtml(r.hostAlias) + " (" + escapeHtml(stTxt) + ") </span>" + btn + "</li>";
        }).join("");
      }
    }

    if (pvpActiveBox) {
      var cur = state.pvpRooms.filter(function (x) { return x.id === state.activeDuelId; })[0];
      pvpActiveBox.textContent = cur
        ? ("ห้องดวลปัจจุบัน: " + cur.lastLog + (cur.status === "active" ? (" | ตาของ: " + cur.turnAlias) : ""))
        : "ยังไม่ได้เข้าห้องดวลสด กดสร้างห้องท้าดวลหรือรับคำท้าจากรายการด้านล่างได้เลย";
    }
  }

  function openOnlineWorldScreen() {
    if (typeof window !== "undefined" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-online-world");
    }
    pollWorldBoss();
    pollMarket();
    pollPvpDuels();
    var acct = getAccountCore();
    if (acct && typeof acct.refreshInbox === "function") acct.refreshInbox();
    var h = getEl("online-world-heading");
    if (h) { try { h.focus(); } catch (_) {} }
    announce("เปิดโลกออนไลน์ 100 เปอร์เซ็นต์แล้ว ครบทั้งบัญชีคลาวด์อัตโนมัติ บอสโลกช่วยกันตี ตลาดกลางซื้อขาย และลานดวลสดกับคนจริงครับ", "polite");
  }

  function bindUI() {
    var sel = getEl("world-market-item-select");
    if (sel) {
      sel.innerHTML = MARKET_CATALOG.map(function (c) {
        return "<option value=\"" + escapeHtml(c.id) + "\">" + escapeHtml(c.name) + " (แนะนำ " + c.defaultPrice + " เบี้ยทอง)</option>";
      }).join("");
    }

    function bind(id, fn) {
      var el = getEl(id);
      if (el) el.addEventListener("click", fn);
    }

    bind("btn-quick-online-world", openOnlineWorldScreen);
    bind("btn-open-online-world", openOnlineWorldScreen);
    bind("btn-world-refresh", function () {
      pollWorldBoss();
      pollMarket();
      pollPvpDuels();
      announce("รีเฟรชข้อมูลบอสโลก ตลาดกลาง และลานดวลสดเรียบร้อยแล้วครับ");
    });

    bind("btn-world-boss-strike", function () { attackWorldBoss(false); });
    bind("btn-world-boss-ultimate", function () { attackWorldBoss(true); });

    bind("btn-world-market-sell", function () {
      var itemSel = getEl("world-market-item-select");
      var priceInp = getEl("world-market-price-input");
      createMarketListing(itemSel ? itemSel.value : "", priceInp ? priceInp.value : 50);
    });

    var marketList = getEl("world-market-list");
    if (marketList) {
      marketList.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".btn-market-buy") : null;
        if (!btn) return;
        var lid = btn.getAttribute("data-listing-id");
        if (lid) buyMarketListing(lid);
      });
    }

    bind("btn-world-gift-send", function () {
      var targetInp = getEl("world-gift-target-input");
      var amtInp = getEl("world-gift-gold-input");
      var target = targetInp ? targetInp.value.trim() : "";
      var amt = Math.max(5, Math.min(500, Math.round(Number(amtInp ? amtInp.value : 20) || 20)));
      if (!target) {
        announce("กรุณากรอกชื่อบัญชีเพื่อนที่ต้องการส่งของขวัญครับ", "assertive");
        return;
      }
      var acct = getAccountCore();
      if (!acct || typeof acct.sendGiftToAccount !== "function") return;
      acct.sendGiftToAccount(target, { kind: "gold", amount: amt, note: "ของขวัญน้ำใจจากเพื่อนในเกม" }).then(function (ok) {
        if (ok) {
          if (targetInp) targetInp.value = "";
          playSfx("playHealChime");
          announce("ส่งเบี้ยทองน้ำใจ " + amt + " เบี้ย ไปที่กล่องของขวัญของคุณ " + target + " เรียบร้อยแล้วครับ", "assertive");
        } else {
          announce("ส่งของขวัญไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตหรือกฎ Firebase Rules v15.0.5 ครับ", "assertive");
        }
      });
    });

    bind("btn-pvp-create", createPvpMatch);
    bind("btn-pvp-move-quick", function () { playPvpTurn("quick"); });
    bind("btn-pvp-move-heavy", function () { playPvpTurn("heavy"); });
    bind("btn-pvp-move-guard", function () { playPvpTurn("guard"); });
    bind("btn-pvp-move-heal", function () { playPvpTurn("heal"); });

    var pvpList = getEl("world-pvp-list");
    if (pvpList) {
      pvpList.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".btn-pvp-join") : null;
        if (!btn) return;
        var did = btn.getAttribute("data-duel-id");
        if (did) joinPvpMatch(did);
      });
    }

    // Live polling only when #screen-online-world is open & tab is visible
    state.pollTimer = setInterval(function () {
      if (typeof document !== "undefined" && document.hidden) return;
      var sec = getEl("screen-online-world");
      if (!sec || sec.classList.contains("hidden")) return;
      pollWorldBoss();
      pollMarket();
      pollPvpDuels();
    }, WORLD_POLL_MS);

    // Shortcut Alt+W: Open 100% Online World Hub
    document.addEventListener("keydown", function (ev) {
      if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (String(ev.key || "").toLowerCase() === "w") {
        ev.preventDefault();
        openOnlineWorldScreen();
      }
    });
  }

  var api = {
    version: WORLD_VERSION,
    WORLD_BOSSES: WORLD_BOSSES,
    MARKET_CATALOG: MARKET_CATALOG,
    createFreshBoss: createFreshBoss,
    applyWorldBossHit: applyWorldBossHit,
    resolvePvpMove: resolvePvpMove,
    openOnlineWorldScreen: openOnlineWorldScreen,
    attackWorldBoss: attackWorldBoss,
    createMarketListing: createMarketListing,
    pollMarket: pollMarket,
    pollPvpDuels: pollPvpDuels,
    buyMarketListing: buyMarketListing,
    createPvpMatch: createPvpMatch,
    joinPvpMatch: joinPvpMatch,
    playPvpTurn: playPvpTurn
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryOnlineWorld = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindUI);
      } else {
        bindUI();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
