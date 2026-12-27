/* THAI HISTORY - LIFE THROUGH TIME
 * game_royal_economy.js (v23.0.0)
 * 100% Original Clean-Room Thai Historical Living Economy & Daily Life Engine
 * Systems: 4 Dayparts, Daily Historical Gazette, Daily Royal Decrees,
 * Royal & Noble Trade Orders, Hireable Historical Assistants,
 * Royal Treasury Bank & Trade Credit, Auto-Resupply Steward,
 * Charity & Community Merit, Annual Craft/Wisdom Contest,
 * and 12 Historical Achievements & Legend Ranks.
 * Zero paid services, 100% client-side + rolling backup compatible.
 */
(function (root) {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_royal_economy_v23";

  var DAYPARTS = [
    { id: "morning", label: "ช่วงเช้า", desc: "ตลาดเช้าคึกคัก เสบียงสดใหม่และผู้คนเริ่มค้าขาย" },
    { id: "noon", label: "ช่วงเที่ยง", desc: "ขุนนางและพ่อค้าเรือสำเภาออกตรวจตลาด ใบสั่งซื้อราคาดี" },
    { id: "afternoon", label: "ช่วงบ่าย", desc: "เหมาะแก่การประชันฝีมือ ฝึกยุทธศาสตร์ และสร้างสาธารณประโยชน์" },
    { id: "evening", label: "ช่วงค่ำ", desc: "ปิดบัญชีประจำวัน จ่ายค่าแรงลูกจ้าง และรับดอกเบี้ยคลังหลวง" }
  ];

  var ROYAL_DECREES = [
    { id: "market_fair", title: "วันตลาดนัดหลวง", effect: "ซื้อเสบียงและจ้างผู้ช่วยลดราคา 20%", discount: 0.8, expMult: 1.0, meritMult: 1.0, orderMult: 1.0, contestMult: 1.0 },
    { id: "border_watch", title: "วันฝึกยุทธศาสตร์ป้องกันชายแดน", effect: "สู้บอสและภารกิจได้ EXP เพิ่ม 30%", discount: 1.0, expMult: 1.3, meritMult: 1.0, orderMult: 1.0, contestMult: 1.0 },
    { id: "grand_merit", title: "วันบุญใหญ่ตั้งโรงทาน", effect: "ทำบุญและสร้างสาธารณประโยชน์ได้บารมีคูณ 2", discount: 1.0, expMult: 1.0, meritMult: 2.0, orderMult: 1.0, contestMult: 1.0 },
    { id: "junk_trade", title: "วันสำเภาทองเทียบท่า", effect: "ส่งใบสั่งซื้อท้องพระคลังได้เหรียญทองเพิ่ม 25%", discount: 1.0, expMult: 1.0, meritMult: 1.0, orderMult: 1.25, contestMult: 1.0 },
    { id: "scholar_day", title: "วันปราชญ์และช่างหลวง", effect: "งานประชันฝีมือและภูมิปัญญาได้รางวัลเพิ่ม 30%", discount: 1.0, expMult: 1.0, meritMult: 1.0, orderMult: 1.0, contestMult: 1.3 }
  ];

  var ERA_NEWS = {
    sukhothai: [
      "ขบวนเกวียนเครื่องสังคโลกจากศรีสัชนาลัยเข้าสู่ตลาดเมืองสุโขทัย การค้าคึกคัก",
      "พ่อขุนประกาศเปิดตลาดเสรีหน้าเมือง พ่อค้าแม่ขายหลั่งไหลมาร่วมแลกเปลี่ยนสินค้า",
      "น้ำในสระสรีดภงส์อุดมสมบูรณ์ ชาวบ้านเก็บเกี่ยวข้าวได้ผลผลิตดี"
    ],
    ayutthaya: [
      "เรือสำเภาจีนและเรือสินค้าวิลันดาเทียบท่าพระนครศรีอยุธยา ความต้องการของป่าและเครื่องเทศพุ่งสูง",
      "กรมพระคลังสินค้าเปิดรับซื้อผ้าไหมและเครื่องปั้นดินเผาเพื่อส่งออกทางทะเล",
      "งานแข่งเรือยาวหน้าวัดพนัญเชิงดึงดูดผู้คนจากทุกหัวเมือง"
    ],
    thonburi: [
      "กรุงธนบุรีเร่งฟื้นฟูนาข้าวและโรงหล่ออาวุธ เสบียงอาหารเป็นที่ต้องการสูง",
      "กองเรือค้าขายกลับมาเดินเรือเชื่อมต่อหัวเมืองชายทะเลอีกครั้ง",
      "ชาวบ้านร่วมแรงซ่อมแซมกำแพงเมืองและวัดวาอารามอย่างพร้อมเพรียง"
    ],
    rattanakosin: [
      "หนังสือพิมพ์บางกอกรีคอร์เดอร์ลงข่าวการค้าขายทางเรือกลไฟเติบโตอย่างรวดเร็ว",
      "ตลาดท่าเตียนและย่านสำเพ็งคึกคักไปด้วยสินค้าจากทั่วทุกภูมิภาค",
      "มีการจัดแสดงงานช่างสิบหมู่และภูมิปัญญาไทยต้อนรับแขกบ้านแขกเมือง"
    ],
    default: [
      "ตลาดการค้าข้ามยุคคึกคัก พ่อค้าและนักเดินทางแลกเปลี่ยนสินค้าหายากกันอย่างต่อเนื่อง",
      "ราชสำนักประกาศสนับสนุนช่างฝีมือและปราชญ์ท้องถิ่นทั่วแผ่นดิน",
      "เทศกาลวัฒนธรรมประจำฤดูกาลช่วยกระตุ้นเศรษฐกิจชุมชนอย่างทั่วถึง"
    ]
  };

  var ASSISTANTS_CATALOG = [
    { id: "potter", name: "ช่างปั้นสังคโลก", role: "ผลิตเครื่องปั้นขายทุกช่วงเวลา", hireCost: 120, wagePerDay: 20, incomePerPart: 22, bonusType: "trade" },
    { id: "merchant", name: "พ่อค้าเรือสำเภา", role: "ทำกำไรสูงช่วงเที่ยงและวันสำเภาทอง", hireCost: 220, wagePerDay: 35, incomePerPart: 36, bonusType: "order" },
    { id: "herbalist", name: "หมอสมุนไพรประจำเรือน", role: "ดูแลสุขภาพและผลิตเสบียงสมุนไพร", hireCost: 160, wagePerDay: 25, incomePerPart: 20, bonusType: "heal" },
    { id: "guard", name: "ทหารองครักษ์", role: "คุ้มกันการเดินทางและเสริมพลังประชัน", hireCost: 260, wagePerDay: 40, incomePerPart: 30, bonusType: "defense" }
  ];

  var ORDER_TEMPLATES = [
    { id: "rice_supply", title: "ส่งข้าวสารเข้าฉางหลวง 3 กระสอบ", costCoins: 60, rewardCoins: 115, rewardExp: 35, rewardMerit: 5 },
    { id: "celadon_set", title: "ส่งเครื่องสังคโลกให้ขุนนาง 2 ชุด", costCoins: 110, rewardCoins: 205, rewardExp: 55, rewardMerit: 8 },
    { id: "herb_bundle", title: "ส่งสมุนไพรไทยให้โรงหมอหลวง 3 ห่อ", costCoins: 80, rewardCoins: 150, rewardExp: 45, rewardMerit: 10 },
    { id: "silk_rolls", title: "ส่งผ้าไหมทอมือต้อนรับราชทูต 2 พับ", costCoins: 150, rewardCoins: 280, rewardExp: 75, rewardMerit: 12 },
    { id: "spice_crate", title: "ส่งเครื่องเทศลงเรือสำเภาหลวง 1 หีบ", costCoins: 180, rewardCoins: 340, rewardExp: 90, rewardMerit: 15 }
  ];

  var CHARITY_PROJECTS = [
    { id: "soup_kitchen", name: "ตั้งโรงทานแจกข้าวชาวบ้าน", cost: 50, meritGain: 12, expGain: 20 },
    { id: "canal_bridge", name: "ซ่อมสะพานไม้ข้ามคลอง", cost: 120, meritGain: 30, expGain: 45 },
    { id: "rest_pavilion", name: "สร้างศาลาพักร้อนริมทางเกวียน", cost: 220, meritGain: 60, expGain: 75 },
    { id: "scripture_hall", name: "บูรณะหอพระไตรปิฎกและตำราโบราณ", cost: 350, meritGain: 100, expGain: 120 }
  ];

  var ACHIEVEMENTS = [
    { id: "first_order", title: "พ่อค้าหน้าใหม่", desc: "ส่งมอบใบสั่งซื้อท้องพระคลังครบ 1 ครั้ง", check: function (s) { return s.stats.ordersDone >= 1; } },
    { id: "five_orders", title: "นายห้างคู่บุญคลังหลวง", desc: "ส่งมอบใบสั่งซื้อท้องพระคลังครบ 5 ครั้ง", check: function (s) { return s.stats.ordersDone >= 5; } },
    { id: "first_staff", title: "เจ้าของเรือนการค้า", desc: "จ้างผู้ช่วยประจำยุคคนแรก", check: function (s) { return s.hiredAssistants.length >= 1; } },
    { id: "full_staff", title: "เจ้าสัวครบทีม 4 สาย", desc: "จ้างผู้ช่วยครบทั้ง 4 ตำแหน่ง", check: function (s) { return s.hiredAssistants.length >= 4; } },
    { id: "first_charity", title: "ผู้มีจิตศรัทธา", desc: "ร่วมทำบุญสร้างสาธารณประโยชน์ครั้งแรก", check: function (s) { return s.stats.charityCount >= 1; } },
    { id: "merit_100", title: "ผู้มีบารมีแห่งแผ่นดิน", desc: "สะสมบารมีครบ 100 หน่วย", check: function (s) { return s.merit >= 100; } },
    { id: "bank_saver", title: "นักออมทรัพย์คลังหลวง", desc: "ฝากเหรียญทองในคลังหลวงอย่างน้อย 200 เหรียญ", check: function (s) { return s.bankDeposit >= 200; } },
    { id: "debt_free", title: "นักการค้าเครดิตดี", desc: "กู้ยืมและชำระคืนคลังหลวงครบถ้วนอย่างน้อย 1 ครั้ง", check: function (s) { return s.stats.loansRepaid >= 1; } },
    { id: "first_trophy", title: "แชมป์ประชันฝีมือ", desc: "คว้าถ้วยเกียรติยศงานประชันประจำยุค 1 ใบ", check: function (s) { return s.trophies >= 1; } },
    { id: "three_trophies", title: "ปราชญ์ช่างหลวง", desc: "คว้าถ้วยเกียรติยศครบ 3 ใบ", check: function (s) { return s.trophies >= 3; } },
    { id: "day_7", title: "ผู้ยืนหยัดข้ามสัปดาห์", desc: "ดำเนินชีวิตในโลกประวัติศาสตร์ครบ 7 วัน", check: function (s) { return s.day >= 7; } },
    { id: "auto_steward", title: "ระบบจัดการอัตโนมัติ", desc: "เปิดใช้งานผู้ดูแลเสบียงอัตโนมัติ", check: function (s) { return s.stats.autoResupplyUsed >= 1 || s.autoResupply; } }
  ];

  var LEGEND_RANKS = [
    { minPoints: 0, title: "ไพร่ฟ้าหน้าใส" },
    { minPoints: 40, title: "พ่อค้าตลาดเช้า" },
    { minPoints: 100, title: "นายห้างสำเภาหลวง" },
    { minPoints: 200, title: "ขุนนางนักพัฒนา" },
    { minPoints: 350, title: "ปราชญ์แห่งแผ่นดิน" },
    { minPoints: 550, title: "ตำนานข้ามกาลเวลา" }
  ];

  function defaultState() {
    return {
      version: VERSION,
      day: 1,
      daypartIdx: 0,
      merit: 0,
      bankDeposit: 0,
      bankLoan: 0,
      trophies: 0,
      autoResupply: false,
      hiredAssistants: [],
      activeOrders: [],
      lastContestDay: 0,
      unlockedAchievements: [],
      stats: {
        ordersDone: 0,
        charityCount: 0,
        loansRepaid: 0,
        autoResupplyUsed: 0,
        totalIncomeEarned: 0
      }
    };
  }

  var state = defaultState();

  function loadState() {
    try {
      if (typeof localStorage === "undefined") return;
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        refreshDailyOrders();
        return;
      }
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state = Object.assign(defaultState(), parsed);
        state.stats = Object.assign(defaultState().stats, parsed.stats || {});
        if (!Array.isArray(state.hiredAssistants)) state.hiredAssistants = [];
        if (!Array.isArray(state.activeOrders) || state.activeOrders.length === 0) refreshDailyOrders();
        if (!Array.isArray(state.unlockedAchievements)) state.unlockedAchievements = [];
      }
    } catch (_) {
      state = defaultState();
      refreshDailyOrders();
    }
  }

  var __lastEconSyncTs = 0;
  function saveState() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      if (root && root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        root.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
      if (root && root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.syncOnlineEvent === "function") {
        var now = Date.now();
        if (now - __lastEconSyncTs >= 8000) {
          __lastEconSyncTs = now;
          root.ThaiHistoryOnline.syncOnlineEvent({
            presence: { era: "royal_economy", room: "treasury", activity: "economy" },
            leaderboardPoints: (state.merit || 0) * 20 + ((state.stats && state.stats.ordersDone) || 0) * 35
          });
        }
      }
    } catch (_) {}
  }

  function getPlayerCoins() {
    try {
      if (root.gameState && typeof root.gameState.money === "number") return root.gameState.money;
      if (root.gameState && typeof root.gameState.gold === "number") return root.gameState.gold;
      if (root.ThaiHistoryRPG && typeof root.ThaiHistoryRPG.getState === "function") {
        var r = root.ThaiHistoryRPG.getState();
        if (r && typeof r.gold === "number") return r.gold;
      }
    } catch (_) {}
    return typeof state._localCoins === "number" ? state._localCoins : 300;
  }

  function addPlayerCoins(delta) {
    var d = Math.round(Number(delta) || 0);
    var updated = false;
    try {
      if (root.gameState && typeof root.gameState.money === "number") {
        root.gameState.money = Math.max(0, root.gameState.money + d);
        updated = true;
      } else if (root.gameState && typeof root.gameState.gold === "number") {
        root.gameState.gold = Math.max(0, root.gameState.gold + d);
        updated = true;
      }
      if (root.ThaiHistoryRPG && typeof root.ThaiHistoryRPG.addGold === "function") {
        root.ThaiHistoryRPG.addGold(d);
        updated = true;
      }
    } catch (_) {}
    if (!updated) {
      state._localCoins = Math.max(0, (typeof state._localCoins === "number" ? state._localCoins : 300) + d);
    }
    if (d > 0) state.stats.totalIncomeEarned += d;
    saveState();
    return getPlayerCoins();
  }

  function addPlayerExp(amount) {
    var v = Math.max(0, Math.round(Number(amount) || 0));
    try {
      if (root.ThaiHistoryRPG && typeof root.ThaiHistoryRPG.addExp === "function") {
        root.ThaiHistoryRPG.addExp(v);
      } else if (root.gameState && typeof root.gameState.exp === "number") {
        root.gameState.exp += v;
      }
    } catch (_) {}
  }

  function getCurrentEraKey() {
    try {
      var era = String((root.gameState && (root.gameState.currentEra || root.gameState.era)) || "").toLowerCase();
      if (era.indexOf("sukhothai") >= 0 || era.indexOf("สุโขทัย") >= 0) return "sukhothai";
      if (era.indexOf("ayutthaya") >= 0 || era.indexOf("อยุธยา") >= 0) return "ayutthaya";
      if (era.indexOf("thonburi") >= 0 || era.indexOf("ธนบุรี") >= 0) return "thonburi";
      if (era.indexOf("rattanakosin") >= 0 || era.indexOf("รัตนโกสินทร์") >= 0) return "rattanakosin";
    } catch (_) {}
    return "default";
  }

  function getDaypart() {
    return DAYPARTS[state.daypartIdx % DAYPARTS.length];
  }

  function getTodayDecree() {
    return ROYAL_DECREES[(Math.max(1, state.day) - 1) % ROYAL_DECREES.length];
  }

  function getTodayNews() {
    var eraKey = getCurrentEraKey();
    var list = ERA_NEWS[eraKey] || ERA_NEWS.default;
    return list[(Math.max(1, state.day) - 1) % list.length];
  }

  function getMeritDiscountMult() {
    var pct = Math.min(15, Math.floor(state.merit / 20) * 3);
    return 1 - pct / 100;
  }

  function refreshDailyOrders() {
    var list = [];
    for (var i = 0; i < 3; i++) {
      var tpl = ORDER_TEMPLATES[(state.day + i) % ORDER_TEMPLATES.length];
      list.push({
        uid: "ord_" + state.day + "_" + i + "_" + tpl.id,
        id: tpl.id,
        title: tpl.title,
        costCoins: tpl.costCoins,
        rewardCoins: tpl.rewardCoins,
        rewardExp: tpl.rewardExp,
        rewardMerit: tpl.rewardMerit,
        done: false
      });
    }
    state.activeOrders = list;
  }

  function evaluateAchievements() {
    var newlyUnlocked = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      if (state.unlockedAchievements.indexOf(a.id) < 0 && a.check(state)) {
        state.unlockedAchievements.push(a.id);
        newlyUnlocked.push(a.title);
      }
    }
    if (newlyUnlocked.length > 0) saveState();
    return newlyUnlocked;
  }

  function getLegendScore() {
    return (
      state.merit +
      state.trophies * 45 +
      state.stats.ordersDone * 18 +
      state.hiredAssistants.length * 25 +
      state.unlockedAchievements.length * 20
    );
  }

  function getLegendRank() {
    var pts = getLegendScore();
    var rank = LEGEND_RANKS[0].title;
    for (var i = 0; i < LEGEND_RANKS.length; i++) {
      if (pts >= LEGEND_RANKS[i].minPoints) rank = LEGEND_RANKS[i].title;
    }
    return { title: rank, points: pts };
  }

  function notify(msg) {
    try {
      if (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.speak === "function") {
        root.ThaiHistoryAudioMMO.speak(msg, "polite");
      } else if (typeof root.thAnnounce === "function") {
        root.thAnnounce(msg, "polite");
      }
    } catch (_) {}
  }

  function advanceDaypart() {
    var decree = getTodayDecree();
    var dpBefore = getDaypart();
    var staffIncome = 0;
    var hasHealer = false;

    for (var i = 0; i < state.hiredAssistants.length; i++) {
      var id = state.hiredAssistants[i];
      var info = ASSISTANTS_CATALOG.find(function (x) { return x.id === id; });
      if (!info) continue;
      var mult = 1.0;
      if (info.id === "merchant" && (dpBefore.id === "noon" || decree.id === "junk_trade")) mult = 1.3;
      staffIncome += Math.round(info.incomePerPart * mult);
      if (info.id === "herbalist") hasHealer = true;
    }

    if (staffIncome > 0) addPlayerCoins(staffIncome);

    var autoNote = "";
    if (state.autoResupply) {
      var hp = (root.gameState && typeof root.gameState.hp === "number") ? root.gameState.hp : 100;
      var maxHp = (root.gameState && typeof root.gameState.maxHp === "number") ? root.gameState.maxHp : 100;
      if (hp < maxHp * 0.7 && getPlayerCoins() >= 33) {
        addPlayerCoins(-33);
        if (root.gameState && typeof root.gameState.hp === "number") {
          root.gameState.hp = Math.min(maxHp, hp + 35);
        }
        state.stats.autoResupplyUsed += 1;
        autoNote = " ผู้ดูแลเสบียงอัตโนมัติซื้อยาสมุนไพรเติมพลัง 33 เหรียญ";
      }
    }

    if (hasHealer && root.gameState && typeof root.gameState.hp === "number") {
      var mhp = typeof root.gameState.maxHp === "number" ? root.gameState.maxHp : 100;
      root.gameState.hp = Math.min(mhp, root.gameState.hp + 10);
    }

    state.daypartIdx += 1;
    var newDaySummary = "";
    if (state.daypartIdx >= DAYPARTS.length) {
      state.daypartIdx = 0;
      state.day += 1;

      var totalWages = 0;
      for (var w = 0; w < state.hiredAssistants.length; w++) {
        var wInfo = ASSISTANTS_CATALOG.find(function (x) { return x.id === state.hiredAssistants[w]; });
        if (wInfo) totalWages += wInfo.wagePerDay;
      }
      if (totalWages > 0 && getPlayerCoins() >= totalWages) {
        addPlayerCoins(-totalWages);
      }

      var interest = Math.round(state.bankDeposit * 0.05);
      if (interest > 0) state.bankDeposit += interest;

      refreshDailyOrders();
      var nextDecree = getTodayDecree();
      newDaySummary =
        " ขึ้นวันที่ " + state.day +
        " จ่ายค่าแรงผู้ช่วย " + totalWages + " เหรียญ" +
        (interest > 0 ? " รับดอกเบี้ยคลังหลวง " + interest + " เหรียญ" : "") +
        " กติกาวันนี้: " + nextDecree.title + " (" + nextDecree.effect + ")";
    }

    var unlocked = evaluateAchievements();
    saveState();

    var dpNow = getDaypart();
    var msg =
      "เข้าสู่" + dpNow.label + " วันที่ " + state.day +
      (staffIncome > 0 ? " ผู้ช่วยทำรายได้ " + staffIncome + " เหรียญ" : "") +
      autoNote + newDaySummary +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จใหม่: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, day: state.day, daypart: dpNow.id, staffIncome: staffIncome, message: msg };
  }

  function fulfillOrder(orderUid) {
    var ord = state.activeOrders.find(function (o) { return o.uid === orderUid && !o.done; });
    if (!ord) {
      var err = "ไม่พบใบสั่งซื้อนี้หรือส่งมอบไปแล้ว";
      notify(err);
      return { ok: false, message: err };
    }
    var decree = getTodayDecree();
    var cost = Math.max(10, Math.round(ord.costCoins * decree.discount * getMeritDiscountMult()));
    if (getPlayerCoins() < cost) {
      var poor = "เหรียญทองไม่พอ ต้องใช้ " + cost + " เหรียญ แต่คุณมี " + getPlayerCoins() + " เหรียญ";
      notify(poor);
      return { ok: false, message: poor };
    }
    addPlayerCoins(-cost);
    var rewardCoins = Math.round(ord.rewardCoins * decree.orderMult);
    var rewardExp = Math.round(ord.rewardExp * decree.expMult);
    var rewardMerit = Math.round(ord.rewardMerit * decree.meritMult);
    addPlayerCoins(rewardCoins);
    addPlayerExp(rewardExp);
    state.merit += rewardMerit;
    ord.done = true;
    state.stats.ordersDone += 1;
    var unlocked = evaluateAchievements();
    saveState();

    var msg =
      "ส่งมอบ " + ord.title + " สำเร็จ ลงทุน " + cost + " ได้รับ " + rewardCoins +
      " เหรียญทอง " + rewardExp + " EXP และบารมี " + rewardMerit +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จ: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, rewardCoins: rewardCoins, rewardExp: rewardExp, rewardMerit: rewardMerit, message: msg };
  }

  function hireAssistant(assistantId) {
    var info = ASSISTANTS_CATALOG.find(function (a) { return a.id === assistantId; });
    if (!info) return { ok: false, message: "ไม่พบตำแหน่งผู้ช่วยนี้" };
    if (state.hiredAssistants.indexOf(assistantId) >= 0) {
      var dup = "คุณจ้าง " + info.name + " ไว้แล้ว";
      notify(dup);
      return { ok: false, message: dup };
    }
    var decree = getTodayDecree();
    var cost = Math.round(info.hireCost * decree.discount * getMeritDiscountMult());
    if (getPlayerCoins() < cost) {
      var poor = "เหรียญทองไม่พอจ้าง " + info.name + " ต้องใช้ " + cost + " เหรียญ";
      notify(poor);
      return { ok: false, message: poor };
    }
    addPlayerCoins(-cost);
    state.hiredAssistants.push(assistantId);
    var unlocked = evaluateAchievements();
    saveState();
    var msg =
      "จ้าง " + info.name + " สำเร็จ จ่ายค่าแรกเข้า " + cost + " เหรียญ (ทำรายได้ช่วงละ " + info.incomePerPart + " เหรียญ)" +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จ: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, message: msg };
  }

  function dismissAssistant(assistantId) {
    var idx = state.hiredAssistants.indexOf(assistantId);
    if (idx < 0) return { ok: false, message: "ไม่ได้จ้างผู้ช่วยคนนี้อยู่" };
    var info = ASSISTANTS_CATALOG.find(function (a) { return a.id === assistantId; });
    state.hiredAssistants.splice(idx, 1);
    saveState();
    var msg = "เลิกจ้าง " + (info ? info.name : assistantId) + " เรียบร้อยแล้ว";
    notify(msg);
    return { ok: true, message: msg };
  }

  function bankDeposit(amount) {
    var amt = Math.max(0, Math.round(Number(amount) || 0));
    if (amt <= 0 || getPlayerCoins() < amt) {
      var err = "เหรียญทองไม่พอฝากคลังหลวง";
      notify(err);
      return { ok: false, message: err };
    }
    addPlayerCoins(-amt);
    state.bankDeposit += amt;
    var unlocked = evaluateAchievements();
    saveState();
    var msg =
      "ฝากเหรียญทองเข้าคลังหลวง " + amt + " เหรียญ ยอดเงินฝากรวม " + state.bankDeposit + " เหรียญ (ดอกเบี้ย 5% ต่อวัน)" +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จ: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, deposit: state.bankDeposit, message: msg };
  }

  function bankWithdraw(amount) {
    var amt = Math.min(state.bankDeposit, Math.max(0, Math.round(Number(amount) || 0)));
    if (amt <= 0) {
      var err = "ไม่มีเงินฝากในคลังหลวงให้ถอน";
      notify(err);
      return { ok: false, message: err };
    }
    state.bankDeposit -= amt;
    addPlayerCoins(amt);
    saveState();
    var msg = "ถอนเงินจากคลังหลวง " + amt + " เหรียญ คงเหลือเงินฝาก " + state.bankDeposit + " เหรียญ";
    notify(msg);
    return { ok: true, deposit: state.bankDeposit, message: msg };
  }

  function takeTradeLoan(amount) {
    var amt = Math.max(0, Math.round(Number(amount) || 0));
    var maxLoan = 500 + state.trophies * 250 + state.hiredAssistants.length * 150;
    if (amt <= 0 || state.bankLoan + amt > maxLoan) {
      var err = "เกินวงเงินกู้การค้าคลังหลวง วงเงินสูงสุดของคุณคือ " + maxLoan + " เหรียญ (ค้างชำระอยู่ " + state.bankLoan + ")";
      notify(err);
      return { ok: false, message: err };
    }
    var repayTotal = Math.round(amt * 1.1);
    state.bankLoan += repayTotal;
    addPlayerCoins(amt);
    saveState();
    var msg = "กู้ทุนการค้าจากคลังหลวง " + amt + " เหรียญ ยอดที่ต้องชำระคืนรวมดอกเบี้ย 10% คือ " + state.bankLoan + " เหรียญ";
    notify(msg);
    return { ok: true, loan: state.bankLoan, message: msg };
  }

  function repayTradeLoan(amount) {
    if (state.bankLoan <= 0) {
      notify("คุณไม่มียอดหนี้ค้างชำระกับคลังหลวง");
      return { ok: false, message: "ไม่มียอดหนี้" };
    }
    var pay = Math.min(state.bankLoan, getPlayerCoins(), Math.max(0, Math.round(Number(amount) || state.bankLoan)));
    if (pay <= 0) {
      notify("เหรียญทองไม่พอชำระหนี้");
      return { ok: false, message: "เหรียญทองไม่พอ" };
    }
    addPlayerCoins(-pay);
    state.bankLoan -= pay;
    if (state.bankLoan === 0) state.stats.loansRepaid += 1;
    var unlocked = evaluateAchievements();
    saveState();
    var msg =
      "ชำระหนี้คลังหลวง " + pay + " เหรียญ คงเหลือหนี้ " + state.bankLoan + " เหรียญ" +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จ: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, loan: state.bankLoan, message: msg };
  }

  function donateCharity(projectId) {
    var proj = CHARITY_PROJECTS.find(function (p) { return p.id === projectId; });
    if (!proj) return { ok: false, message: "ไม่พบโครงการสาธารณประโยชน์นี้" };
    if (getPlayerCoins() < proj.cost) {
      var poor = "เหรียญทองไม่พอร่วมโครงการ " + proj.name + " ต้องใช้ " + proj.cost + " เหรียญ";
      notify(poor);
      return { ok: false, message: poor };
    }
    var decree = getTodayDecree();
    addPlayerCoins(-proj.cost);
    var meritGain = Math.round(proj.meritGain * decree.meritMult);
    var expGain = Math.round(proj.expGain * decree.expMult);
    state.merit += meritGain;
    state.stats.charityCount += 1;
    addPlayerExp(expGain);
    var unlocked = evaluateAchievements();
    saveState();
    var msg =
      "ร่วม" + proj.name + " สำเร็จ ได้รับบารมี " + meritGain + " หน่วย และ " + expGain + " EXP (บารมีรวม " + state.merit + ")" +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จ: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, merit: state.merit, message: msg };
  }

  function enterContest() {
    if (state.lastContestDay === state.day) {
      var done = "วันนี้คุณเข้าร่วมงานประชันฝีมือไปแล้ว รอขึ้นวันใหม่ก่อนนะ";
      notify(done);
      return { ok: false, message: done };
    }
    var decree = getTodayDecree();
    var playerScore =
      40 +
      state.hiredAssistants.length * 15 +
      Math.min(40, Math.floor(state.merit / 5)) +
      (state.stats.ordersDone * 3) +
      Math.floor(Math.random() * 25);
    var targetScore = 70 + state.trophies * 10;
    state.lastContestDay = state.day;

    var won = playerScore >= targetScore;
    var prizeCoins = Math.round((won ? 240 : 65) * decree.contestMult);
    var prizeExp = Math.round((won ? 90 : 30) * decree.expMult);
    addPlayerCoins(prizeCoins);
    addPlayerExp(prizeExp);
    if (won) state.trophies += 1;
    var unlocked = evaluateAchievements();
    saveState();

    var msg = won
      ? "ชนะเลิศงานประชันฝีมือและภูมิปัญญาประจำยุค! คะแนน " + playerScore + " ต่อเกณฑ์ " + targetScore + " คว้าถ้วยเกียรติยศใบที่ " + state.trophies + " รับรางวัล " + prizeCoins + " เหรียญทอง และ " + prizeExp + " EXP"
      : "เข้าร่วมงานประชันฝีมือได้คะแนน " + playerScore + " (เกณฑ์ชนะ " + targetScore + ") รับรางวัลปลอบใจ " + prizeCoins + " เหรียญทอง และ " + prizeExp + " EXP ลองจ้างผู้ช่วยหรือสะสมบารมีเพิ่มนะ";
    if (unlocked.length > 0) msg += " ปลดล็อกความสำเร็จ: " + unlocked.join(", ");
    notify(msg);
    return { ok: true, won: won, score: playerScore, target: targetScore, trophies: state.trophies, message: msg };
  }

  function toggleAutoResupply() {
    state.autoResupply = !state.autoResupply;
    var unlocked = evaluateAchievements();
    saveState();
    var msg =
      "ผู้ดูแลเสบียงอัตโนมัติ: " + (state.autoResupply ? "เปิดใช้งานแล้ว (ซื้อยาสมุนไพรอัตโนมัติเมื่อพลังต่ำ)" : "ปิดใช้งานแล้ว") +
      (unlocked.length > 0 ? " ปลดล็อกความสำเร็จ: " + unlocked.join(", ") : "");
    notify(msg);
    return { ok: true, enabled: state.autoResupply, message: msg };
  }

  function getOverviewSummary() {
    var dp = getDaypart();
    var decree = getTodayDecree();
    var rank = getLegendRank();
    var openOrders = state.activeOrders.filter(function (o) { return !o.done; }).length;
    return (
      "วันที่ " + state.day + " " + dp.label +
      " | ยศตำนาน: " + rank.title + " (" + rank.points + " คะแนน)" +
      " | เหรียญทอง " + getPlayerCoins() +
      " | บารมี " + state.merit +
      " | ผู้ช่วย " + state.hiredAssistants.length + "/4 คน" +
      " | ใบสั่งซื้อรอส่ง " + openOrders + " ใบ" +
      " | กติกาวันนี้: " + decree.title
    );
  }

  function getBackupSnapshot() {
    return JSON.parse(JSON.stringify(state));
  }

  loadState();

  root.ThaiHistoryRoyalEconomy = {
    version: VERSION,
    DAYPARTS: DAYPARTS,
    ROYAL_DECREES: ROYAL_DECREES,
    ASSISTANTS_CATALOG: ASSISTANTS_CATALOG,
    CHARITY_PROJECTS: CHARITY_PROJECTS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    getState: function () { return state; },
    getPlayerCoins: getPlayerCoins,
    getDaypart: getDaypart,
    getTodayDecree: getTodayDecree,
    getTodayNews: getTodayNews,
    getLegendRank: getLegendRank,
    getOverviewSummary: getOverviewSummary,
    getBackupSnapshot: getBackupSnapshot,
    advanceDaypart: advanceDaypart,
    fulfillOrder: fulfillOrder,
    hireAssistant: hireAssistant,
    dismissAssistant: dismissAssistant,
    bankDeposit: bankDeposit,
    bankWithdraw: bankWithdraw,
    takeTradeLoan: takeTradeLoan,
    repayTradeLoan: repayTradeLoan,
    donateCharity: donateCharity,
    enterContest: enterContest,
    toggleAutoResupply: toggleAutoResupply
  };
})(typeof window !== "undefined" ? window : globalThis);
