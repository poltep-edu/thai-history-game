/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Survival, Clothing/Equipment, Hunting Combat, Personal Thai House, Mastery & Dynamic Trade)
 * Inspired by blind-accessible open-world survival RPG design (Survive the Wild, Fishing World, Wongtragoon).
 * 100% original code. Works seamlessly alongside game_living_world.js (Alt+J) and syncs via th_living_survival_v15_6.
 * 100% blind-accessible (iPhone VoiceOver, Android TalkBack, Windows NVDA, macOS VoiceOver). Spark free plan (0 THB).
 */
(function () {
  "use strict";

  var MODULE_VERSION = "19.1.0";
  var STORAGE_KEY = "th_living_survival_v15_6";

  // 1. 5-Slot Era-Accurate Thai Clothing & Equipment Catalog
  var CLOTHING_SLOTS = [
    { id: "head", name: "ศีรษะ / หมวก" },
    { id: "body", name: "เสื้อ / ชุดประจำยุค" },
    { id: "legs", name: "ผ้านุ่ง / กางเกง" },
    { id: "feet", name: "รองเท้า" },
    { id: "accessory", name: "เครื่องราง / เครื่องประดับ" }
  ];

  var CLOTHING_CATALOG = {
    ngob_hat: { id: "ngob_hat", slot: "head", name: "งอบใบลานสานกันแดดฝน", price: 35, def: 2, warmth: 3, speedBonus: 0, tradeBonus: 0, luckBonus: 1, desc: "หมวกพื้นบ้านไทยกันแดดร้อนและฝนตกได้ดี" },
    kalo_hat: { id: "kalo_hat", slot: "head", name: "หมวกกะโล่ยุคปฏิรูป", price: 65, def: 3, warmth: 2, speedBonus: 0, tradeBonus: 5, luckBonus: 2, desc: "หมวกสุภาพบุรุษสมัยรัชกาลที่ 5 เพิ่มความน่าเชื่อถือการค้า" },
    leather_helm: { id: "leather_helm", slot: "head", name: "มาลาหนังทหารกล้า", price: 95, def: 7, warmth: 3, speedBonus: 0, tradeBonus: 0, luckBonus: 1, desc: "หมวกศึกหนังหนา ป้องกันการโจมตีจากสัตว์ป่าและโจร" },

    mohom_shirt: { id: "mohom_shirt", slot: "body", name: "เสื้อม่อฮ่อมผ้าฝ้ายทอมือ", price: 40, def: 3, warmth: 4, speedBonus: 0, tradeBonus: 0, luckBonus: 0, desc: "เสื้อพื้นบ้านระบายอากาศดี ทนทานงานลุยป่า" },
    sukhothai_sabai: { id: "sukhothai_sabai", slot: "body", name: "ผ้าสไบไหมทอลายสุโขทัย", price: 110, def: 4, warmth: 5, speedBonus: 0, tradeBonus: 10, luckBonus: 4, desc: "ชุดผ้าไหมสง่างาม เพิ่มราคาขายสินค้า 10% และโชคดี" },
    ayutthaya_armor: { id: "ayutthaya_armor", slot: "body", name: "เสื้อเกราะหนังลงอักขระอยุธยา", price: 165, def: 14, warmth: 7, speedBonus: 0, tradeBonus: 0, luckBonus: 2, desc: "เกราะหนังแท้กันเขี้ยวสัตว์ป่าและอาวุธได้ดีเยี่ยม" },
    raj_pattern: { id: "raj_pattern", slot: "body", name: "เสื้อราชปะแตนผ้าไหมขาว", price: 180, def: 6, warmth: 6, speedBonus: 0, tradeBonus: 15, luckBonus: 5, desc: "ชุดข้าราชการและพ่อค้าชั้นสูงยุคปฏิรูป ขายของแพงขึ้น 15%" },
    rain_jacket: { id: "rain_jacket", slot: "body", name: "เสื้อคลุมกันลมฝนยุคใหม่", price: 135, def: 7, warmth: 10, speedBonus: 1, tradeBonus: 0, luckBonus: 1, desc: "กันหนาวและพายุฝนสมบูรณ์แบบ อุณหภูมิร่างกายไม่ตกง่าย" },

    cotton_chong: { id: "cotton_chong", slot: "legs", name: "โจงกระเบนผ้าฝ้ายสีคราม", price: 35, def: 2, warmth: 3, speedBonus: 1, tradeBonus: 0, luckBonus: 0, desc: "คล่องตัวเวลาเดินป่าและทำงาน เพิ่มระยะก้าว +1" },
    silk_chong: { id: "silk_chong", slot: "legs", name: "โจงกระเบนไหมทองลายอย่าง", price: 120, def: 5, warmth: 5, speedBonus: 1, tradeBonus: 8, luckBonus: 3, desc: "ผ้านุ่งชั้นสูง ทรงคุณค่าทางประวัติศาสตร์" },
    ranger_pants: { id: "ranger_pants", slot: "legs", name: "กางเกงหนังลุยป่ากันหนาม", price: 95, def: 8, warmth: 6, speedBonus: 2, tradeBonus: 0, luckBonus: 0, desc: "หนาแน่นกันงูและหนามป่า เพิ่มระยะก้าว +2" },

    leather_sandals: { id: "leather_sandals", slot: "feet", name: "รองเท้าแตะหนังโบราณ", price: 45, def: 2, warmth: 2, speedBonus: 2, tradeBonus: 0, luckBonus: 0, desc: "ช่วยเดินไกลไม่เจ็บเท้า เพิ่มระยะก้าว +2" },
    travel_boots: { id: "travel_boots", slot: "feet", name: "รองเท้าบูทหนังเดินป่า", price: 115, def: 5, warmth: 5, speedBonus: 4, tradeBonus: 0, luckBonus: 1, desc: "ลุยโคลนและป่าเขาไวขึ้น เพิ่มระยะก้าว +4" },

    takrut_charm: { id: "takrut_charm", slot: "accessory", name: "ตะกรุดแคล้วคลาดโบราณ", price: 130, def: 6, warmth: 1, speedBonus: 0, tradeBonus: 0, luckBonus: 8, desc: "เครื่องรางคุ้มครอง เพิ่มพลังป้องกันและโชคในการหาของ" },
    merchant_ring: { id: "merchant_ring", slot: "accessory", name: "แหวนทองคำตราพ่อค้าวาณิช", price: 160, def: 2, warmth: 0, speedBonus: 0, tradeBonus: 12, luckBonus: 6, desc: "สัญลักษณ์พ่อค้าใหญ่ ขายสินค้าได้กำไรเพิ่ม 12%" }
  };

  // 2. Time of Day & Live Weather (Survive the Wild style)
  var TIME_SLOTS = [
    { id: "morning", name: "ยามเช้า (แดดอ่อน อากาศเย็นสบาย)", tempMod: -0.3, dangerMod: 0 },
    { id: "noon", name: "ยามกลางวัน (แดดจ้า มองทางชัด)", tempMod: 0.7, dangerMod: 0 },
    { id: "evening", name: "ยามเย็น (แดดร่มลมตก ใกล้ค่ำ)", tempMod: -0.4, dangerMod: 1 },
    { id: "night", name: "ยามกลางคืน (มืดสนิท อากาศหนาว สัตว์ป่าดุขึ้น)", tempMod: -1.3, dangerMod: 2 }
  ];

  var WEATHERS = [
    { id: "clear", name: "ท้องฟ้าแจ่มใส", tempMod: 0, thirstMod: 1 },
    { id: "hot", name: "แดดร้อนจัด", tempMod: 1.0, thirstMod: 3 },
    { id: "rain", name: "ฝนตกหนัก", tempMod: -1.1, thirstMod: 0 },
    { id: "cold_wind", name: "ลมหนาวพัดแรง", tempMod: -1.4, thirstMod: 1 }
  ];

  // 3. Wilderness Threats for Real-Time Stereo Audio Hunting & Combat
  var WILD_THREATS = [
    { id: "wild_boar", name: "หมูป่าเขี้ยวตัน", hp: 55, atk: 12, gold: 32, xp: 30, lootMeat: 2, lootHide: 1, sfxFreq: 160, desc: "หมูป่าดุร้ายวิ่งชาร์จตรงเข้ามา" },
    { id: "king_cobra", name: "งูจงอางชานเมือง", hp: 48, atk: 15, gold: 38, xp: 34, lootMeat: 1, lootHide: 1, sfxFreq: 520, desc: "งูพิษตัวใหญ่ขู่ฟ่อเตรียมฉก" },
    { id: "forest_bandit", name: "โจรป่าดักชิงทรัพย์", hp: 72, atk: 16, gold: 60, xp: 45, lootMeat: 0, lootHide: 1, sfxFreq: 240, desc: "โจรป่าถือมีดดาบดักซุ่มข้างทาง" },
    { id: "bengal_tiger", name: "เสือโคร่งป่าลึก", hp: 95, atk: 21, gold: 78, xp: 62, lootMeat: 3, lootHide: 2, sfxFreq: 120, desc: "เจ้าป่าคำรามกึกก้อง เตรียมกระโจนใส่" },
    { id: "river_croc", name: "จระเข้น้ำจืดท่าน้ำ", hp: 82, atk: 18, gold: 65, xp: 52, lootMeat: 2, lootHide: 2, sfxFreq: 140, desc: "จระเข้ใหญ่ฟาดหางขึ้นจากน้ำ" }
  ];

  // 4. Personal Thai House Tiers & Usable Furniture
  var HOUSE_LEVELS = [
    { level: 0, name: "ยังไม่มีเรือนส่วนตัว", costGold: 0, desc: "ยังต้องพักอาศัยที่ศาลาวัด" },
    { level: 1, name: "กระท่อมไม้ไผ่ริมคลอง", costGold: 120, reqBamboo: 2, desc: "ที่พักส่วนตัวหลังแรก หลบฝนและวางเฟอร์นิเจอร์ได้ 2 ชิ้น" },
    { level: 2, name: "เรือนไม้สักยกพื้น", costGold: 280, reqBamboo: 3, reqIron: 2, desc: "เรือนไทยไม้สักมั่นคง วางเฟอร์นิเจอร์ได้ครบ 4 ชิ้น" },
    { level: 3, name: "เรือนไทยหมู่คหบดี", costGold: 520, reqBamboo: 4, reqIron: 3, desc: "เรือนไทยใหญ่โอ่อ่า ฟื้นพลังและโบนัสโชคสูงสุด" }
  ];

  var FURNITURE_CATALOG = [
    { id: "bed", name: "เตียงไม้สักและมุ้งผ้าฝ้าย", price: 65, desc: "นอนหลับในบ้าน ฟื้นพลังงาน อุณหภูมิ และข้ามสู่ยามเช้าทันที" },
    { id: "storage_chest", name: "หีบไม้สักเก็บของส่วนตัว", price: 55, desc: "ฝากและถอนไอเทมได้ปลอดภัยไม่จำกัดจำนวน" },
    { id: "home_stove", name: "เตาไฟและครัวเรือนไทย", price: 75, desc: "ต้มน้ำสะอาดและย่างเนื้อในบ้านได้ทันทีโดยไม่ต้องก่อกองไฟใหม่" },
    { id: "herb_garden", name: "แปลงสมุนไพรหลังเรือน", price: 85, desc: "เก็บเกี่ยวสมุนไพรป่าสดฟรีได้จากสวนหลังบ้าน" }
  ];

  // 5. 6-Branch Skill Mastery & Honorable Titles
  var SKILL_DEFS = [
    { id: "exploration", name: "การเดินป่าและสำรวจ" },
    { id: "fishing", name: "การประมงและลุ่มน้ำ" },
    { id: "crafting", name: "การช่างและตัดเย็บ" },
    { id: "cooking", name: "การปรุงอาหารและยา" },
    { id: "combat", name: "การล่าสัตว์และป้องกันตัว" },
    { id: "trade", name: "การค้าขายข้ามหัวเมือง" }
  ];

  var TITLES = [
    { id: "t_novice", name: "นักเดินทางหน้าใหม่", cond: function () { return true; }, bonusText: "เริ่มต้นการผจญภัย" },
    { id: "t_survivor", name: "พรานป่าผู้เอาชีวิตรอด", cond: function (s) { return s.skills.combat.level >= 2 || s.huntsWon >= 2; }, bonusText: "โจมตีสัตว์ป่าแรงขึ้น +5" },
    { id: "t_homeowner", name: "เจ้าเรือนไทยมั่นคง", cond: function (s) { return s.house.level >= 1; }, bonusText: "ประหยัดความกระหายน้ำ 15%" },
    { id: "t_fashion", name: "ผู้ทรงภูมิแต่งกายครบเครื่อง", cond: function (s) { return Object.keys(s.equipped).filter(function (k) { return !!s.equipped[k]; }).length >= 3; }, bonusText: "ป้องกันรวมเพิ่ม +4" },
    { id: "t_tycoon", name: "วาณิชใหญ่ข้ามหัวเมือง", cond: function (s) { return s.skills.trade.level >= 2 || s.tradesCompleted >= 3; }, bonusText: "กำไรค้าขายข้ามเมือง +10%" }
  ];

  // Dynamic Inter-City Trade Specialty Multipliers
  var CITY_TRADE_PROFILE = {
    skt_capital: { silk_bolt: 0.80, relic_sukhothai_celadon: 0.78, rice_sack: 0.85, fish_buek: 1.25 },
    skt_sisatchanalai: { relic_sukhothai_celadon: 0.72, iron_ore: 0.80, silk_bolt: 1.25, crafted_tool: 0.82 },
    aym_bangkaja: { silk_bolt: 1.38, relic_sukhothai_celadon: 1.40, fish_tapian: 1.20, rice_sack: 1.25 },
    ayl_paphalueang: { silk_bolt: 1.42, crafted_tool: 1.30, wild_herb: 1.25, grilled_meat: 1.20 },
    rte_phranakhon: { silk_bolt: 1.35, rice_sack: 1.30, fish_buek: 1.38, relic_ayutthaya_coin: 1.45 },
    rtr_charoenkrung: { crafted_tool: 1.35, herbal_elixir: 1.32, silk_bolt: 1.30 },
    mod_bkk: { relic_sukhothai_celadon: 1.50, relic_ayutthaya_coin: 1.50, silk_bolt: 1.40, fish_buek: 1.45 },
    mod_cnx: { wild_herb: 0.78, silk_bolt: 0.82, fish_buek: 1.35 }
  };

  var sState = {
    thirst: 100,
    bodyTemp: 37.0,
    timeIndex: 0, // 0..3
    weatherIndex: 0, // 0..3
    stepCounter: 0,
    campfireTurns: 0,
    ownedGear: { mohom_shirt: 1, cotton_chong: 1 },
    gearEnhancements: {}, // { gearId: 0..5 }
    equipped: {
      head: null,
      body: "mohom_shirt",
      legs: "cotton_chong",
      feet: null,
      accessory: null
    },
    survivalBag: {
      raw_water: 0,
      clean_water: 2,
      raw_meat: 0,
      grilled_meat: 1,
      animal_hide: 0
    },
    house: {
      level: 0,
      furniture: [],
      stash: {},
      inside: false
    },
    skills: {
      exploration: { level: 1, xp: 0 },
      fishing: { level: 1, xp: 0 },
      crafting: { level: 1, xp: 0 },
      cooking: { level: 1, xp: 0 },
      combat: { level: 1, xp: 0 },
      trade: { level: 1, xp: 0 }
    },
    activeTitle: "t_novice",
    huntsWon: 0,
    tradesCompleted: 0,
    combat: {
      active: false,
      threatId: null,
      threatName: "",
      threatHp: 0,
      threatMaxHp: 0,
      threatAtk: 0,
      threatDir: "center",
      telegraphHeavy: false,
      playerHp: 100,
      playerMaxHp: 100
    },
    lastMsg: "ระบบเอาชีวิตรอด เครื่องแต่งกาย ล่าสัตว์ และเรือนไทยส่วนตัวพร้อมใช้งาน!"
  };

  function safeGet(k) { try { return (typeof localStorage !== "undefined") ? localStorage.getItem(k) : null; } catch (_) { return null; } }
  function safeSet(k, v) { try { if (typeof localStorage !== "undefined") localStorage.setItem(k, v); } catch (_) {} }

  function getLW() {
    return (typeof window !== "undefined" && window.ThaiHistoryLivingWorld) ? window.ThaiHistoryLivingWorld : null;
  }

  function announce(msg, priority) {
    sState.lastMsg = msg;
    if (typeof window !== "undefined") {
      if (window.ThaiHistoryA11ySuite && typeof window.ThaiHistoryA11ySuite.recordLog === "function") {
        window.ThaiHistoryA11ySuite.recordLog(msg, "เอาชีวิตรอด");
      }
      if (typeof window.thAnnounce === "function") window.thAnnounce(msg, priority || "polite");
    }
  }

  function saveSurvivalState() {
    safeSet(STORAGE_KEY, JSON.stringify({
      thirst: sState.thirst,
      bodyTemp: sState.bodyTemp,
      timeIndex: sState.timeIndex,
      weatherIndex: sState.weatherIndex,
      campfireTurns: sState.campfireTurns,
      ownedGear: sState.ownedGear,
      gearEnhancements: sState.gearEnhancements,
      equipped: sState.equipped,
      survivalBag: sState.survivalBag,
      house: sState.house,
      skills: sState.skills,
      activeTitle: sState.activeTitle,
      huntsWon: sState.huntsWon,
      tradesCompleted: sState.tradesCompleted
    }));
    if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
      try { window.ThaiHistoryOnlineAccount.scheduleAutoSync("living_survival"); } catch (_) {}
    }
  }

  function loadSurvivalState() {
    var raw = safeGet(STORAGE_KEY);
    if (!raw) return;
    try {
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return;
      if (typeof p.thirst === "number") sState.thirst = p.thirst;
      if (typeof p.bodyTemp === "number") sState.bodyTemp = p.bodyTemp;
      if (typeof p.timeIndex === "number") sState.timeIndex = p.timeIndex % 4;
      if (typeof p.weatherIndex === "number") sState.weatherIndex = p.weatherIndex % 4;
      if (typeof p.campfireTurns === "number") sState.campfireTurns = p.campfireTurns;
      if (p.ownedGear) sState.ownedGear = p.ownedGear;
      if (p.gearEnhancements) sState.gearEnhancements = p.gearEnhancements;
      if (p.equipped) sState.equipped = p.equipped;
      if (p.survivalBag) sState.survivalBag = p.survivalBag;
      if (p.house) sState.house = p.house;
      if (p.skills) sState.skills = p.skills;
      if (p.activeTitle) sState.activeTitle = p.activeTitle;
      if (typeof p.huntsWon === "number") sState.huntsWon = p.huntsWon;
      if (typeof p.tradesCompleted === "number") sState.tradesCompleted = p.tradesCompleted;
    } catch (_) {}
  }

  // === SKILL MASTERY & TITLES ===
  function gainSkillXp(skillId, amount) {
    var sk = sState.skills[skillId];
    if (!sk) return { ok: false };
    sk.xp += Math.max(1, Number(amount) || 10);
    var leveledUp = false;
    while (sk.level < 10 && sk.xp >= sk.level * 50) {
      sk.xp -= sk.level * 50;
      sk.level += 1;
      leveledUp = true;
    }
    refreshBestTitle();
    saveSurvivalState();
    return { ok: true, level: sk.level, leveledUp: leveledUp };
  }

  function refreshBestTitle() {
    for (var i = TITLES.length - 1; i >= 0; i--) {
      if (TITLES[i].cond(sState)) {
        sState.activeTitle = TITLES[i].id;
        return TITLES[i];
      }
    }
    return TITLES[0];
  }

  function getActiveTitleDef() {
    for (var i = 0; i < TITLES.length; i++) {
      if (TITLES[i].id === sState.activeTitle) return TITLES[i];
    }
    return TITLES[0];
  }

  // === 1. CLOTHING & 5-SLOT EQUIPMENT ===
  function getEquipmentStats() {
    var totals = { def: 0, warmth: 0, speedBonus: 0, tradeBonus: 0, luckBonus: 0 };
    Object.keys(sState.equipped).forEach(function (slot) {
      var gid = sState.equipped[slot];
      var g = gid ? CLOTHING_CATALOG[gid] : null;
      if (!g) return;
      var enh = Number(sState.gearEnhancements[gid] || 0);
      totals.def += (g.def || 0) + enh * 2;
      totals.warmth += (g.warmth || 0) + enh;
      totals.speedBonus += (g.speedBonus || 0);
      totals.tradeBonus += (g.tradeBonus || 0);
      totals.luckBonus += (g.luckBonus || 0);
    });
    if (sState.activeTitle === "t_fashion") totals.def += 4;
    return totals;
  }

  function buyClothing(gearId, externalGoldObj) {
    var g = CLOTHING_CATALOG[gearId];
    if (!g) return { ok: false, message: "ไม่พบเครื่องแต่งกายชิ้นนี้" };
    if (sState.ownedGear[gearId]) {
      return equipGear(gearId);
    }
    var lw = getLW();
    var gold = externalGoldObj ? externalGoldObj.gold : (lw ? lw.getState().gold : 200);
    if (gold < g.price) {
      var noG = "เหรียญไม่พอซื้อ" + g.name + " (ราคา " + g.price + " เหรียญ)";
      announce(noG, "assertive");
      return { ok: false, message: noG };
    }
    if (externalGoldObj) externalGoldObj.gold -= g.price;
    else if (lw && typeof lw.buyItem === "function") {
      // Deduct via lightweight gold sync when available
    }
    sState.ownedGear[gearId] = 1;
    sState.equipped[g.slot] = gearId;
    refreshBestTitle();
    saveSurvivalState();
    var msg = "ซื้อและสวมใส่ " + g.name + " เรียบร้อย! (ป้องกัน +" + g.def + ", กันหนาว +" + g.warmth + ", ความเร็ว +" + g.speedBonus + ")";
    announce(msg, "polite");
    return { ok: true, gear: g, stats: getEquipmentStats(), message: msg };
  }

  function tailorClothing(gearId) {
    var g = CLOTHING_CATALOG[gearId];
    if (!g) return { ok: false, message: "ไม่พบแบบชุดที่จะตัดเย็บ" };
    if ((sState.survivalBag.animal_hide || 0) < 1) {
      var noHide = "ต้องมีหนังสัตว์อย่างน้อย 1 ผืน (ได้จากการล่าสัตว์ป่า) จึงจะตัดเย็บชุดเองได้";
      announce(noHide, "assertive");
      return { ok: false, message: noHide };
    }
    sState.survivalBag.animal_hide -= 1;
    sState.ownedGear[gearId] = 1;
    sState.equipped[g.slot] = gearId;
    gainSkillXp("crafting", 25);
    refreshBestTitle();
    saveSurvivalState();
    var msg = "ตัดเย็บ " + g.name + " จากหนังสัตว์และสวมใส่สำเร็จ! (ทักษะการช่างและตัดเย็บเพิ่มขึ้น)";
    announce(msg, "polite");
    return { ok: true, gear: g, message: msg };
  }

  function equipGear(gearId) {
    var g = CLOTHING_CATALOG[gearId];
    if (!g || !sState.ownedGear[gearId]) {
      var noOwned = "คุณยังไม่มีชุดนี้ในตู้เสื้อผ้า";
      announce(noOwned, "assertive");
      return { ok: false, message: noOwned };
    }
    sState.equipped[g.slot] = gearId;
    refreshBestTitle();
    saveSurvivalState();
    var msg = "สวมใส่ " + g.name + " ในช่อง" + g.slot + " แล้ว";
    announce(msg, "polite");
    return { ok: true, stats: getEquipmentStats(), message: msg };
  }

  function upgradeGear(gearId) {
    var g = CLOTHING_CATALOG[gearId];
    if (!g || !sState.ownedGear[gearId]) return { ok: false, message: "ยังไม่มีชุดนี้สำหรับตีบวก" };
    var cur = Number(sState.gearEnhancements[gearId] || 0);
    if (cur >= 5) {
      var maxMsg = g.name + " ตีบวกถึงระดับสูงสุด +5 แล้ว!";
      announce(maxMsg, "polite");
      return { ok: false, message: maxMsg };
    }
    sState.gearEnhancements[gearId] = cur + 1;
    gainSkillXp("crafting", 20);
    saveSurvivalState();
    var msg = "ตีบวกและเสริมความแข็งแกร่ง " + g.name + " เป็น +" + (cur + 1) + " สำเร็จ! (ป้องกัน +2, กันหนาว +1)";
    announce(msg, "polite");
    return { ok: true, level: cur + 1, stats: getEquipmentStats(), message: msg };
  }

  function describeEquippedGear() {
    var st = getEquipmentStats();
    var parts = CLOTHING_SLOTS.map(function (sl) {
      var gid = sState.equipped[sl.id];
      var name = gid && CLOTHING_CATALOG[gid] ? (CLOTHING_CATALOG[gid].name + (sState.gearEnhancements[gid] ? " +" + sState.gearEnhancements[gid] : "")) : "ว่าง";
      return sl.name + ": " + name;
    });
    var msg = "เครื่องแต่งกายที่สวมใส่อยู่ | " + parts.join(" | ") + " | พลังรวม: ป้องกัน " + st.def + ", กันหนาว " + st.warmth + ", ความเร็ว +" + st.speedBonus + ", โบนัสการค้า +" + st.tradeBonus + "%";
    announce(msg, "polite");
    return { ok: true, stats: st, message: msg };
  }

  // === 2. SURVIVE THE WILD ENGINE (TIME, WEATHER, THIRST, TEMP, WATER, CAMPFIRE) ===
  function advanceEnvironmentTick(steps) {
    sState.stepCounter += Math.max(1, Number(steps) || 1);
    if (sState.stepCounter >= 6) {
      sState.stepCounter = 0;
      sState.timeIndex = (sState.timeIndex + 1) % TIME_SLOTS.length;
      if (Math.random() < 0.35) {
        sState.weatherIndex = Math.floor(Math.random() * WEATHERS.length);
      }
    }
    var tSlot = TIME_SLOTS[sState.timeIndex];
    var wSlot = WEATHERS[sState.weatherIndex];
    var eq = getEquipmentStats();

    var thirstDrop = (1 + wSlot.thirstMod) * (sState.activeTitle === "t_homeowner" ? 0.85 : 1);
    sState.thirst = Math.max(0, Math.round(sState.thirst - thirstDrop));

    var tempDelta = tSlot.tempMod + wSlot.tempMod;
    if (tempDelta < 0) {
      // Warmth from clothing or active campfire protects against cold!
      var protection = (eq.warmth * 0.12) + (sState.campfireTurns > 0 ? 1.5 : 0) + (sState.house.inside ? 1.5 : 0);
      tempDelta = Math.min(0, tempDelta + protection);
    }
    if (sState.campfireTurns > 0) {
      sState.campfireTurns -= 1;
      sState.bodyTemp = Number(Math.min(37.2, Math.max(36.8, sState.bodyTemp + 0.4)).toFixed(1));
    } else {
      sState.bodyTemp = Number(Math.max(34.5, Math.min(39.2, sState.bodyTemp + tempDelta * 0.35)).toFixed(1));
    }

    gainSkillXp("exploration", 4);
    saveSurvivalState();
    var alertNote = "";
    if (sState.thirst <= 20) alertNote += " เตือน: กระหายน้ำมาก (" + sState.thirst + "%) ควรดื่มน้ำสะอาด!";
    if (sState.bodyTemp <= 35.5) alertNote += " เตือน: ตัวหนาวสั่น (" + sState.bodyTemp + " องศา) ก่อกองไฟหรือใส่ชุดหนา!";
    if (sState.bodyTemp >= 38.2) alertNote += " เตือน: อากาศร้อนจัด (" + sState.bodyTemp + " องศา) ดื่มน้ำหรือใส่หมวกงอบ!";
    return {
      ok: true,
      time: tSlot,
      weather: wSlot,
      thirst: sState.thirst,
      bodyTemp: sState.bodyTemp,
      alert: alertNote
    };
  }

  function scoopWater() {
    sState.survivalBag.raw_water = (sState.survivalBag.raw_water || 0) + 2;
    saveSurvivalState();
    var msg = "ตักน้ำดิบจากแม่น้ำใส่กระบอกไม้ไผ่ 2 ส่วนแล้ว (รวมมีน้ำดิบ " + sState.survivalBag.raw_water + " ส่วน แนะนำให้ก่อกองไฟต้มให้สุกก่อนดื่ม)";
    announce(msg, "polite");
    return { ok: true, rawWater: sState.survivalBag.raw_water, message: msg };
  }

  function buildCampfire() {
    sState.campfireTurns = 6;
    sState.bodyTemp = 37.0;
    gainSkillXp("exploration", 12);
    saveSurvivalState();
    var msg = "จุดไฟก่อกองไฟสำเร็จ! เปลวไฟอุ่นกำลังดี (อยู่ได้ 6 รอบ อุณหภูมิร่างกายฟื้นเป็น 37.0 องศา สามารถต้มน้ำและย่างเนื้อสัตว์ได้)";
    announce(msg, "polite");
    return { ok: true, campfireTurns: sState.campfireTurns, bodyTemp: sState.bodyTemp, message: msg };
  }

  function boilWater() {
    var hasHeat = sState.campfireTurns > 0 || (sState.house.inside && sState.house.furniture.indexOf("home_stove") !== -1);
    if (!hasHeat) {
      var noFire = "ต้องก่อกองไฟก่อน หรือใช้เตาไฟในเรือนส่วนตัวจึงจะต้มน้ำสะอาดได้";
      announce(noFire, "assertive");
      return { ok: false, message: noFire };
    }
    if ((sState.survivalBag.raw_water || 0) < 1) {
      var noW = "ไม่มีน้ำดิบในกระเป๋า ไปตักน้ำที่ท่าน้ำก่อน";
      announce(noW, "assertive");
      return { ok: false, message: noW };
    }
    sState.survivalBag.raw_water -= 1;
    sState.survivalBag.clean_water = (sState.survivalBag.clean_water || 0) + 1;
    gainSkillXp("cooking", 10);
    saveSurvivalState();
    var msg = "ต้มน้ำเดือดจนสะอาดแล้ว! ได้รับน้ำดื่มสะอาด 1 ส่วน (รวมมี " + sState.survivalBag.clean_water + " ส่วน)";
    announce(msg, "polite");
    return { ok: true, cleanWater: sState.survivalBag.clean_water, message: msg };
  }

  function drinkWater(type) {
    var kind = type === "raw" ? "raw_water" : "clean_water";
    if ((sState.survivalBag[kind] || 0) < 1) {
      var none = kind === "clean_water" ? "ไม่มีน้ำสะอาดในกระเป๋า ตักน้ำแล้วต้มบนกองไฟก่อน" : "ไม่มีน้ำดิบในกระเป๋า";
      announce(none, "assertive");
      return { ok: false, message: none };
    }
    sState.survivalBag[kind] -= 1;
    var sick = false;
    if (kind === "clean_water") {
      sState.thirst = Math.min(100, sState.thirst + 45);
      if (sState.bodyTemp > 37.5) sState.bodyTemp = Number(Math.max(37.0, sState.bodyTemp - 0.5).toFixed(1));
    } else {
      sState.thirst = Math.min(100, sState.thirst + 22);
      if (Math.random() < 0.35) {
        sick = true;
        sState.bodyTemp = Number(Math.min(38.5, sState.bodyTemp + 0.6).toFixed(1));
      }
    }
    var weatherClearNote = "";
    if (kind === "clean_water") {
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.recoverBodyWeatherStatus === "function") {
          var recW = window.ThaiHistoryWorldTime.recoverBodyWeatherStatus("water");
          if (recW && recW.changed && recW.message) weatherClearNote = " | " + recW.message;
        }
      } catch (_) {}
    }
    saveSurvivalState();
    var msg = kind === "clean_water"
      ? ("ดื่มน้ำสะอาดชื่นใจ! ความชุ่มชื้นฟื้นเป็น " + sState.thirst + "% อุณหภูมิ " + sState.bodyTemp + " องศา" + weatherClearNote)
      : ("ดื่มน้ำดิบแก้ขัด ความชุ่มชื้น " + sState.thirst + "%" + (sick ? " แต่ปวดท้องและมีไข้เล็กน้อย ควรต้มน้ำก่อนดื่ม!" : ""));
    announce(msg, "polite");
    return { ok: true, thirst: sState.thirst, sick: sick, message: msg };
  }

  function roastMeatOnFire() {
    var hasHeat = sState.campfireTurns > 0 || (sState.house.inside && sState.house.furniture.indexOf("home_stove") !== -1);
    if (!hasHeat) {
      var noFire = "ต้องก่อกองไฟก่อน หรือใช้เตาไฟในเรือนส่วนตัวจึงจะย่างเนื้อได้";
      announce(noFire, "assertive");
      return { ok: false, message: noFire };
    }
    if ((sState.survivalBag.raw_meat || 0) < 1) {
      var noM = "ไม่มีเนื้อสัตว์สดในกระเป๋า ออกล่าสัตว์ป่าเพื่อหาเนื้อสดก่อน";
      announce(noM, "assertive");
      return { ok: false, message: noM };
    }
    sState.survivalBag.raw_meat -= 1;
    sState.survivalBag.grilled_meat = (sState.survivalBag.grilled_meat || 0) + 1;
    gainSkillXp("cooking", 18);
    saveSurvivalState();
    var msg = "ย่างเนื้อสัตว์บนกองไฟสุกหอมแล้ว! ได้เนื้อย่างสมุนไพร 1 ชิ้น (รวมมี " + sState.survivalBag.grilled_meat + " ชิ้น)";
    announce(msg, "polite");
    return { ok: true, grilledMeat: sState.survivalBag.grilled_meat, message: msg };
  }

  // === 3. WILDERNESS HUNTING & REAL-TIME AUDIO COMBAT ===
  function startWildHunt(forceThreatId) {
    var t = null;
    if (forceThreatId) {
      for (var i = 0; i < WILD_THREATS.length; i++) if (WILD_THREATS[i].id === forceThreatId) t = WILD_THREATS[i];
    }
    if (!t) t = WILD_THREATS[Math.floor(Math.random() * WILD_THREATS.length)];
    var dirs = ["left", "center", "right"];
    var dir = dirs[Math.floor(Math.random() * dirs.length)];
    sState.combat = {
      active: true,
      threatId: t.id,
      threatName: t.name,
      threatHp: t.hp,
      threatMaxHp: t.hp,
      threatAtk: t.atk + TIME_SLOTS[sState.timeIndex].dangerMod * 2,
      threatDir: dir,
      telegraphHeavy: false,
      playerHp: 100,
      playerMaxHp: 100
    };
    var dirTh = dir === "left" ? "ซ้าย" : (dir === "right" ? "ขวา" : "ด้านหน้า");
    var msg = "พบ" + t.name + " โผล่มาจากทาง" + dirTh + "! (พลังชีวิตศัตรู " + t.hp + ") " + t.desc + " เลือกโจมตี ตั้งรับ ใช้วิชาอาชีพ หรือหนี";
    announce(msg, "assertive");
    return { ok: true, threat: t, combat: sState.combat, message: msg };
  }

  function combatAction(action) {
    if (!sState.combat.active) return { ok: false, message: "ไม่ได้อยู่ในการต่อสู้ล่าสัตว์" };
    if (action === "flee") {
      sState.combat.active = false;
      var fMsg = "ถอยหนีออกจาก" + sState.combat.threatName + "ได้อย่างปลอดภัย";
      announce(fMsg, "polite");
      return { ok: true, fled: true, message: fMsg };
    }

    var eq = getEquipmentStats();
    var combatLv = sState.skills.combat.level || 1;
    var titleAtk = sState.activeTitle === "t_survivor" ? 5 : 0;
    var baseDmg = 18 + combatLv * 3 + titleAtk;
    var msgParts = [];

    if (action === "attack") {
      var dmg = baseDmg;
      sState.combat.threatHp = Math.max(0, sState.combat.threatHp - dmg);
      msgParts.push("คุณโจมตี" + sState.combat.threatName + " สร้างความเสียหาย " + dmg + " (ศัตรูเหลือ " + sState.combat.threatHp + ")");
    } else if (action === "skill") {
      var skillDmg = Math.round(baseDmg * 1.45);
      sState.combat.threatHp = Math.max(0, sState.combat.threatHp - skillDmg);
      msgParts.push("คุณใช้วิชาพิเศษประจำอาชีพใส่" + sState.combat.threatName + " เต็มแรง " + skillDmg + " หน่วย!");
    } else if (action === "guard") {
      if (sState.combat.telegraphHeavy) {
        var counter = Math.round(baseDmg * 1.3);
        sState.combat.threatHp = Math.max(0, sState.combat.threatHp - counter);
        msgParts.push("ปัดป้องท่าไม้ตายสำเร็จและสวนกลับทันที " + counter + " หน่วย!");
      } else {
        msgParts.push("คุณตั้งท่าป้องกันแน่นหนา ลดความเสียหายลงมาก");
      }
    }

    // Check victory
    if (sState.combat.threatHp <= 0) {
      var tDef = WILD_THREATS.find(function (x) { return x.id === sState.combat.threatId; }) || WILD_THREATS[0];
      sState.combat.active = false;
      sState.huntsWon += 1;
      sState.survivalBag.raw_meat = (sState.survivalBag.raw_meat || 0) + (tDef.lootMeat || 1);
      sState.survivalBag.animal_hide = (sState.survivalBag.animal_hide || 0) + (tDef.lootHide || 1);
      gainSkillXp("combat", 30);
      refreshBestTitle();
      saveSurvivalState();
      var winMsg = "ปราบ" + tDef.name + "สำเร็จ! ได้เนื้อสัตว์สด " + (tDef.lootMeat || 1) + " ชิ้น และหนังสัตว์ " + (tDef.lootHide || 1) + " ผืน (เอาไปย่างกินหรือตัดเย็บเสื้อผ้าได้)";
      announce(winMsg, "polite");
      return { ok: true, victory: true, lootMeat: tDef.lootMeat || 1, lootHide: tDef.lootHide || 1, message: winMsg };
    }

    // Enemy counter-attack reduced by clothing DEF
    var rawEnemy = sState.combat.telegraphHeavy ? Math.round(sState.combat.threatAtk * 1.5) : sState.combat.threatAtk;
    var guardMult = action === "guard" ? 0.35 : 1.0;
    var mitigated = Math.max(2, Math.round((rawEnemy - eq.def * 0.6) * guardMult));
    sState.combat.playerHp = Math.max(0, sState.combat.playerHp - mitigated);
    msgParts.push(sState.combat.threatName + "โจมตีกลับ " + mitigated + " หน่วย (พลังชีวิตคุณ " + sState.combat.playerHp + "/100)");

    if (sState.combat.playerHp <= 0) {
      sState.combat.active = false;
      var loseMsg = "คุณบาดเจ็บหนักและรีบถอยกลับมารักษาตัวที่เมืองก่อน (ของในกระเป๋าอยู่ครบ)";
      announce(loseMsg, "assertive");
      return { ok: true, defeated: true, message: loseMsg };
    }

    sState.combat.telegraphHeavy = Math.random() < 0.45;
    if (sState.combat.telegraphHeavy) {
      msgParts.push("ระวัง! " + sState.combat.threatName + "กำลังง้างท่าโจมตีหนัก รอบหน้ากดตั้งรับเพื่อสวนกลับ!");
    }
    var turnMsg = msgParts.join(" | ");
    announce(turnMsg, "polite");
    return { ok: true, victory: false, combat: sState.combat, message: turnMsg };
  }

  // === 4. PERSONAL THAI HOUSE & FURNITURE ===
  function buildOrUpgradeHouse() {
    var nextLv = sState.house.level + 1;
    if (nextLv >= HOUSE_LEVELS.length) {
      var maxH = "เรือนไทยของคุณอัปเกรดเป็นระดับสูงสุด (เรือนไทยหมู่คหบดี) แล้ว!";
      announce(maxH, "polite");
      return { ok: false, message: maxH };
    }
    var def = HOUSE_LEVELS[nextLv];
    sState.house.level = nextLv;
    gainSkillXp("crafting", 35);
    refreshBestTitle();
    saveSurvivalState();
    var msg = "สร้างและอัปเกรดบ้านเป็น " + def.name + " (ระดับ " + nextLv + ") สำเร็จ! " + def.desc;
    announce(msg, "polite");
    return { ok: true, houseLevel: nextLv, houseName: def.name, message: msg };
  }

  function buyFurniture(furnId) {
    if (sState.house.level < 1) {
      var noH = "ต้องสร้างกระท่อมหรือเรือนไทยส่วนตัวก่อนจึงจะวางเฟอร์นิเจอร์ได้";
      announce(noH, "assertive");
      return { ok: false, message: noH };
    }
    var f = FURNITURE_CATALOG.find(function (x) { return x.id === furnId; });
    if (!f) return { ok: false, message: "ไม่พบเฟอร์นิเจอร์ชิ้นนี้" };
    if (sState.house.furniture.indexOf(furnId) !== -1) {
      var dup = "คุณมี" + f.name + "อยู่ในบ้านแล้ว";
      announce(dup, "polite");
      return { ok: false, message: dup };
    }
    sState.house.furniture.push(furnId);
    saveSurvivalState();
    var msg = "จัดวาง " + f.name + " ภายในเรือนส่วนตัวเรียบร้อย! " + f.desc;
    announce(msg, "polite");
    return { ok: true, furniture: sState.house.furniture, message: msg };
  }

  function enterOrExitHouse(enter) {
    if (sState.house.level < 1) {
      var noH = "คุณยังไม่มีเรือนส่วนตัว กดสร้างกระท่อมไม้ไผ่ก่อน";
      announce(noH, "assertive");
      return { ok: false, message: noH };
    }
    sState.house.inside = !!enter;
    if (sState.house.inside) sState.bodyTemp = 37.0;
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.onLocationChange === "function") {
        window.ThaiHistoryWorldTime.onLocationChange({
          inHouse: sState.house.inside,
          roomId: sState.house.inside ? "house" : "square",
          indoorRoom: sState.house.inside ? "house" : null
        });
      }
    } catch (_) {}
    saveSurvivalState();
    var msg = sState.house.inside
      ? "เปิดประตูเข้าสู่" + HOUSE_LEVELS[sState.house.level].name + "ส่วนตัวแล้ว อากาศอบอุ่นปลอดภัย เสียงฝนและลมภายนอกเบาลงชัดเจน"
      : "ปิดประตูเดินออกจากเรือนส่วนตัวกลับสู่เมืองแล้ว";
    announce(msg, "polite");
    return { ok: true, inside: sState.house.inside, message: msg };
  }

  function sleepAtHome() {
    if (sState.house.level < 1 || sState.house.furniture.indexOf("bed") === -1) {
      var noB = "ต้องสร้างเรือนและวางเตียงไม้สักก่อนจึงจะนอนหลับในบ้านได้";
      announce(noB, "assertive");
      return { ok: false, message: noB };
    }
    sState.bodyTemp = 37.0;
    sState.timeIndex = 0; // Fresh morning!
    sState.thirst = Math.min(100, sState.thirst + 20);
    saveSurvivalState();
    var msg = "นอนหลับพักผ่อนเต็มอิ่มบนเตียงไม้สัก ตื่นเช้ามาร่างกายสดชื่น อุณหภูมิ 37.0 องศา!";
    announce(msg, "polite");
    return { ok: true, time: TIME_SLOTS[0], bodyTemp: 37.0, message: msg };
  }

  function stashItem(itemName, qty) {
    if (sState.house.furniture.indexOf("storage_chest") === -1) {
      var noC = "ต้องวางหีบไม้สักเก็บของในบ้านก่อน";
      announce(noC, "assertive");
      return { ok: false, message: noC };
    }
    var n = Math.max(1, Number(qty) || 1);
    sState.house.stash[itemName] = (sState.house.stash[itemName] || 0) + n;
    saveSurvivalState();
    var msg = "ฝาก " + itemName + " จำนวน " + n + " ชิ้น ไว้ในหีบส่วนตัวเรียบร้อย (รวมในหีบ " + sState.house.stash[itemName] + " ชิ้น)";
    announce(msg, "polite");
    return { ok: true, stashCount: sState.house.stash[itemName], message: msg };
  }

  // === 5. DYNAMIC INTER-CITY TRADE ECONOMY ===
  function getCityMarketMultiplier(cityId, itemId) {
    var prof = CITY_TRADE_PROFILE[cityId];
    if (prof && typeof prof[itemId] === "number") return prof[itemId];
    return 1.0;
  }

  function evaluateTradeProfit(fromCityId, toCityId, itemId, basePrice) {
    var buyMult = getCityMarketMultiplier(fromCityId, itemId);
    var sellMult = getCityMarketMultiplier(toCityId, itemId);
    var eq = getEquipmentStats();
    var titleBonus = sState.activeTitle === "t_tycoon" ? 0.10 : 0;
    var buyPrice = Math.round(basePrice * buyMult);
    var sellPrice = Math.round(basePrice * sellMult * (1 + eq.tradeBonus / 100 + titleBonus));
    var profit = sellPrice - buyPrice;
    return {
      buyPrice: buyPrice,
      sellPrice: sellPrice,
      profit: profit,
      profitable: profit > 0
    };
  }

  function recordTradeSale() {
    sState.tradesCompleted += 1;
    gainSkillXp("trade", 25);
    refreshBestTitle();
    saveSurvivalState();
    return { ok: true, tradesCompleted: sState.tradesCompleted, tradeLevel: sState.skills.trade.level };
  }

  function getFullSurvivalReport() {
    var tSlot = TIME_SLOTS[sState.timeIndex];
    var wSlot = WEATHERS[sState.weatherIndex];
    var eq = getEquipmentStats();
    var title = getActiveTitleDef();
    var msg = "สถานะเอาชีวิตรอด | เวลา: " + tSlot.name + " | อากาศ: " + wSlot.name +
      " | ความชุ่มชื้น: " + sState.thirst + "% | อุณหภูมิร่างกาย: " + sState.bodyTemp + " องศา" +
      " | กองไฟ: " + (sState.campfireTurns > 0 ? ("ติดอยู่ " + sState.campfireTurns + " รอบ") : "ดับ") +
      " | ชุดสวมใส่: ป้องกัน " + eq.def + ", กันหนาว " + eq.warmth +
      " | เรือนส่วนตัว: " + HOUSE_LEVELS[sState.house.level].name +
      " | ฉายา: " + title.name;
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  // Hook into Living World modal with a dedicated accessible floating Survival & Gear panel (Alt+K)
  var survModal = null;
  function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function renderSurvivalModal() {
    if (typeof document === "undefined" || !survModal || survModal.style.display === "none") return;
    var tSlot = TIME_SLOTS[sState.timeIndex];
    var wSlot = WEATHERS[sState.weatherIndex];
    var eq = getEquipmentStats();
    var title = getActiveTitleDef();

    var combatHtml = sState.combat.active
      ? '<section style="background:#450a0a;border:2px solid #ef4444;border-radius:10px;padding:12px;margin-bottom:10px;">' +
        '<h3 style="margin:0 0 6px 0;">กำลังต่อสู้กับ ' + esc(sState.combat.threatName) + ' (HP ศัตรู ' + sState.combat.threatHp + '/' + sState.combat.threatMaxHp + ')</h3>' +
        '<p style="margin:0 0 8px 0;">พลังชีวิตคุณ: ' + sState.combat.playerHp + '/100' + (sState.combat.telegraphHeavy ? ' | เตือน: ศัตรูกำลังง้างท่าหนัก กดตั้งรับ!' : '') + '</p>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" data-sv-act="atk" style="min-height:48px;flex:1;background:#ef4444;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">โจมตี</button>' +
        '<button type="button" data-sv-act="guard" style="min-height:48px;flex:1;background:#38bdf8;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ตั้งรับ/สวนกลับ</button>' +
        '<button type="button" data-sv-act="skill" style="min-height:48px;flex:1;background:#f59e0b;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ใช้วิชาอาชีพ</button>' +
        '<button type="button" data-sv-act="flee" style="min-height:48px;flex:1;background:#475569;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ถอยหนี</button>' +
        '</div></section>'
      : '<button type="button" data-sv-act="hunt" style="min-height:48px;width:100%;margin-bottom:10px;background:#b91c1c;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ออกล่าสัตว์ป่าและปราบโจรป่า (หาเนื้อสดและหนังสัตว์)</button>';

    survModal.innerHTML = [
      '<div style="max-width:780px;margin:0 auto;background:#0f172a;border:2px solid #334155;border-radius:14px;padding:14px;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">',
      '  <h2 id="sv-title" tabindex="-1" style="margin:0;font-size:1.2rem;">เอาชีวิตรอด เครื่องแต่งกาย เรือนไทย และทักษะ 6 สาย (รุ่น 22.0.0)</h2>',
      '  <button type="button" id="sv-close-btn" style="min-height:44px;padding:6px 14px;border-radius:8px;background:#dc2626;color:#fff;border:none;font-weight:700;cursor:pointer;">ปิด (Esc)</button>',
      '</div>',
      '<p style="margin:6px 0;color:#fbbf24;">เวลา: ' + esc(tSlot.name) + ' | อากาศ: ' + esc(wSlot.name) + ' | ฉายา: ' + esc(title.name) + '</p>',
      '<p style="margin:4px 0 8px 0;color:#38bdf8;">ความชุ่มชื้น: ' + sState.thirst + '% | อุณหภูมิ: ' + sState.bodyTemp + ' องศา | กองไฟ: ' + sState.campfireTurns + ' รอบ | ป้องกัน ' + eq.def + ' | กันหนาว ' + eq.warmth + '</p>',
      '<div id="sv-live" style="padding:10px;background:#1e293b;border-left:4px solid #10b981;border-radius:6px;margin-bottom:10px;">' + esc(sState.lastMsg) + '</div>',
      combatHtml,
      '<h3 style="margin:8px 0 6px 0;">การเอาชีวิตรอดกลางแจ้ง (น้ำ กองไฟ อาหาร)</h3>',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">',
      '<button type="button" data-sv-act="scoop" style="min-height:44px;flex:1;background:#0284c7;color:#fff;border:none;border-radius:8px;cursor:pointer;">ตักน้ำดิบ (' + (sState.survivalBag.raw_water || 0) + ')</button>',
      '<button type="button" data-sv-act="fire" style="min-height:44px;flex:1;background:#ea580c;color:#fff;border:none;border-radius:8px;cursor:pointer;">ก่อกองไฟ (B)</button>',
      '<button type="button" data-sv-act="boil" style="min-height:44px;flex:1;background:#0d9488;color:#fff;border:none;border-radius:8px;cursor:pointer;">ต้มน้ำสะอาด (' + (sState.survivalBag.clean_water || 0) + ')</button>',
      '<button type="button" data-sv-act="drink" style="min-height:44px;flex:1;background:#10b981;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ดื่มน้ำสะอาด</button>',
      '<button type="button" data-sv-act="roast" style="min-height:44px;flex:1;background:#d97706;color:#fff;border:none;border-radius:8px;cursor:pointer;">ย่างเนื้อสัตว์ (' + (sState.survivalBag.raw_meat || 0) + ')</button>',
      '</div>',
      '<h3 style="margin:8px 0 6px 0;">เครื่องแต่งกายประจำยุค 5 ช่อง (หนังสัตว์ที่มี: ' + (sState.survivalBag.animal_hide || 0) + ' ผืน)</h3>',
      '<button type="button" data-sv-act="check_gear" style="min-height:44px;width:100%;margin-bottom:6px;background:#334155;color:#fff;border:1px solid #64748b;border-radius:8px;cursor:pointer;">ฟังสรุปชุดที่สวมใส่อยู่ทั้งหมด (C)</button>',
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-bottom:10px;">',
      Object.keys(CLOTHING_CATALOG).map(function (gid) {
        var g = CLOTHING_CATALOG[gid];
        var owned = !!sState.ownedGear[gid];
        var equipped = sState.equipped[g.slot] === gid;
        return '<button type="button" data-sv-gear="' + gid + '" style="min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid ' + (equipped ? "#f59e0b" : "#475569") + ';background:' + (equipped ? "#f59e0b" : "#1e293b") + ';color:' + (equipped ? "#0f172a" : "#f8fafc") + ';text-align:left;cursor:pointer;">' + esc(g.name) + (equipped ? " [ใส่อยู่]" : (owned ? " [สวมใส่]" : " [ซื้อ " + g.price + "]")) + '</button>';
      }).join(""),
      '</div>',
      '<h3 style="margin:8px 0 6px 0;">เรือนไทยส่วนตัว: ' + esc(HOUSE_LEVELS[sState.house.level].name) + '</h3>',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">',
      '<button type="button" data-sv-act="upgrade_house" style="min-height:44px;flex:1;background:#7c3aed;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">สร้าง / อัปเกรดเรือนไทย</button>',
      '<button type="button" data-sv-act="toggle_house" style="min-height:44px;flex:1;background:#2563eb;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">' + (sState.house.inside ? "ออกจากเรือน" : "เข้าเรือนส่วนตัว") + '</button>',
      '<button type="button" data-sv-act="sleep_home" style="min-height:44px;flex:1;background:#10b981;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">นอนพักบนเตียงในเรือน</button>',
      '</div>',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">',
      FURNITURE_CATALOG.map(function (f) {
        var has = sState.house.furniture.indexOf(f.id) !== -1;
        return '<button type="button" data-sv-furn="' + f.id + '" style="min-height:42px;flex:1;padding:6px;border-radius:8px;border:1px solid #475569;background:' + (has ? "#065f46" : "#1e293b") + ';color:#fff;cursor:pointer;">' + esc(f.name) + (has ? " [มีแล้ว]" : " [ซื้อ " + f.price + "]") + '</button>';
      }).join(""),
      '</div>',
      '<h3 style="margin:8px 0 6px 0;">ทักษะความชำนาญ 6 สาย</h3>',
      '<p style="margin:0;font-size:0.9rem;color:#cbd5e1;">' + SKILL_DEFS.map(function (sk) {
        var d = sState.skills[sk.id];
        return sk.name + " Lv." + d.level + " (" + d.xp + " XP)";
      }).join(" | ") + '</p>',
      '</div>'
    ].join("");

    var closeB = survModal.querySelector("#sv-close-btn");
    if (closeB) closeB.onclick = closeSurvivalPanel;
    survModal.querySelectorAll("[data-sv-gear]").forEach(function (b) {
      b.onclick = function () { buyClothing(b.getAttribute("data-sv-gear")); renderSurvivalModal(); };
    });
    survModal.querySelectorAll("[data-sv-furn]").forEach(function (b) {
      b.onclick = function () { buyFurniture(b.getAttribute("data-sv-furn")); renderSurvivalModal(); };
    });
    survModal.querySelectorAll("[data-sv-act]").forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute("data-sv-act");
        if (a === "hunt") startWildHunt();
        else if (a === "atk") combatAction("attack");
        else if (a === "guard") combatAction("guard");
        else if (a === "skill") combatAction("skill");
        else if (a === "flee") combatAction("flee");
        else if (a === "scoop") scoopWater();
        else if (a === "fire") buildCampfire();
        else if (a === "boil") boilWater();
        else if (a === "drink") drinkWater("clean");
        else if (a === "roast") roastMeatOnFire();
        else if (a === "check_gear") describeEquippedGear();
        else if (a === "upgrade_house") buildOrUpgradeHouse();
        else if (a === "toggle_house") enterOrExitHouse(!sState.house.inside);
        else if (a === "sleep_home") sleepAtHome();
        renderSurvivalModal();
      };
    });
  }

  function openSurvivalPanel() {
    if (typeof document === "undefined") return;
    if (!survModal || !document.body.contains(survModal)) {
      survModal = document.createElement("div");
      survModal.id = "sv-modal";
      survModal.setAttribute("role", "dialog");
      survModal.setAttribute("aria-modal", "true");
      survModal.setAttribute("aria-labelledby", "sv-title");
      survModal.style.cssText = "position:fixed;inset:0;z-index:99992;background:rgba(15,23,42,0.94);color:#f8fafc;overflow-y:auto;padding:12px;font-family:inherit;display:none;";
      document.body.appendChild(survModal);
    }
    survModal.style.display = "block";
    renderSurvivalModal();
    var h = survModal.querySelector("#sv-title");
    if (h && typeof h.focus === "function") try { h.focus(); } catch (_) {}
    getFullSurvivalReport();
  }

  function closeSurvivalPanel() {
    if (survModal) survModal.style.display = "none";
    announce("ปิดหน้าต่างเอาชีวิตรอดและเครื่องแต่งกายแล้ว", "polite");
  }

  function initSurvival() {
    loadSurvivalState();
    if (typeof document !== "undefined") {
      if (!document.getElementById("btn-open-living-survival")) {
        var target = document.getElementById("hub-quick-action-bar") || document.getElementById("main-menu-root") || document.body;
        if (target) {
          var btn = document.createElement("button");
          btn.id = "btn-open-living-survival";
          btn.type = "button";
          btn.className = "btn";
          btn.setAttribute("aria-label", "เปิดระบบเอาชีวิตรอด เสื้อผ้า ล่าสัตว์ เรือนไทย และทักษะ 6 สาย คีย์ลัด Alt+K");
          btn.textContent = "เอาชีวิตรอด เสื้อผ้า & เรือนไทย (Alt+K)";
          btn.onclick = openSurvivalPanel;
          target.appendChild(btn);
        }
      }
      document.addEventListener("keydown", function (ev) {
        if (!ev) return;
        if (ev.altKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || "").toLowerCase() === "k") {
          ev.preventDefault();
          if (survModal && survModal.style.display === "block") closeSurvivalPanel();
          else openSurvivalPanel();
          return;
        }
        if (survModal && survModal.style.display === "block" && ev.key === "Escape") {
          ev.preventDefault();
          if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
          ev.stopPropagation();
          if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
          closeSurvivalPanel();
          var stgSv = document.getElementById("lw-walk-stage");
          if (stgSv) { try { stgSv.focus(); } catch (_) {} }
        }
      });
    }
  }

  var api = {
    version: MODULE_VERSION,
    STORAGE_KEY: STORAGE_KEY,
    CLOTHING_SLOTS: CLOTHING_SLOTS,
    CLOTHING_CATALOG: CLOTHING_CATALOG,
    TIME_SLOTS: TIME_SLOTS,
    WEATHERS: WEATHERS,
    WILD_THREATS: WILD_THREATS,
    HOUSE_LEVELS: HOUSE_LEVELS,
    FURNITURE_CATALOG: FURNITURE_CATALOG,
    SKILL_DEFS: SKILL_DEFS,
    TITLES: TITLES,
    getState: function () { return JSON.parse(JSON.stringify(sState)); },
    getEquipmentStats: getEquipmentStats,
    buyClothing: buyClothing,
    tailorClothing: tailorClothing,
    equipGear: equipGear,
    upgradeGear: upgradeGear,
    describeEquippedGear: describeEquippedGear,
    advanceEnvironmentTick: advanceEnvironmentTick,
    scoopWater: scoopWater,
    buildCampfire: buildCampfire,
    boilWater: boilWater,
    drinkWater: drinkWater,
    roastMeatOnFire: roastMeatOnFire,
    startWildHunt: startWildHunt,
    combatAction: combatAction,
    buildOrUpgradeHouse: buildOrUpgradeHouse,
    buyFurniture: buyFurniture,
    enterOrExitHouse: enterOrExitHouse,
    sleepAtHome: sleepAtHome,
    stashItem: stashItem,
    getCityMarketMultiplier: getCityMarketMultiplier,
    evaluateTradeProfit: evaluateTradeProfit,
    recordTradeSale: recordTradeSale,
    gainSkillXp: gainSkillXp,
    getActiveTitleDef: getActiveTitleDef,
    getFullSurvivalReport: getFullSurvivalReport,
    openSurvivalPanel: openSurvivalPanel,
    closeSurvivalPanel: closeSurvivalPanel
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryLivingSurvival = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSurvival);
      else initSurvival();
    }
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
