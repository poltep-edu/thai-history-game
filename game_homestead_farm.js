/* THAI HISTORY - LIFE THROUGH TIME (v27.0.0 Homestead, Land Ownership, Thai Farming, Hunger & Universal Sell-All Market)
 * 100% Original Clean-Room Code | 0 THB Free-to-Play (Zero Pay-to-Win)
 * Full Screen Reader Accessibility (VoiceOver iOS/macOS, TalkBack Android, NVDA/JAWS Windows, Orca Linux)
 *
 * Features:
 * - Buy up to 6 Land Plots & Build/Upgrade 4 Tiers of Thai Homestead Houses
 * - 7 Authentic Thai Crops with Watering (ความชุ่มชื้น), 3 Fertilizer Tiers (ปุ๋ยคอก/ปุ๋ยหมัก/ปุ๋ยหลวง), Weed/Pest Care, Growth & Harvest
 * - Player Hunger / Fullness System (0-100%) + Eating Crops & Cooking 5 Thai Dishes
 * - Universal Sell-Everything Market: Sell any crop, cooked dish, Living World item/fish, RPG ore, or spare gear for gold (NPC instant sell or Player Market listing)
 * - Slash commands: /farm, /house, /hunger, /eat, /sellall
 * - Shortcut: Shift+F or F2 Audio Menu -> Homestead & Farm
 */
(function (root) {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_homestead_farm_v27";

  var LAND_PLOTS_CATALOG = [
    { id: "plot_1", name: "แปลงนาเริ่มต้นริมคลอง", cost: 0, bonusYield: 1.0, desc: "แปลงที่ดินเริ่มต้นฟรีสำหรับทำกินเอง" },
    { id: "plot_2", name: "ไร่นาลุ่มน้ำเจ้าพระยา", cost: 250, bonusYield: 1.15, desc: "ดินตะกอนอุดมสมบูรณ์ เหมาะปลูกข้าวและผัก" },
    { id: "plot_3", name: "สวนผลไม้นนทบุรี", cost: 600, bonusYield: 1.3, desc: "ดินดีเยี่ยม เหมาะปลูกทุเรียนนนท์และมะม่วงอกร่อง" },
    { id: "plot_4", name: "แปลงสมุนไพรล้านนา", cost: 1100, bonusYield: 1.4, desc: "อากาศเย็นชุ่มชื้น เหมาะปลูกชาเมี่ยงและสมุนไพร" },
    { id: "plot_5", name: "สวนเกษตรผสมผสานสุโขทัย", cost: 1800, bonusYield: 1.55, desc: "มีคลองชลประทาน ลดการแห้งของดิน" },
    { id: "plot_6", name: "ไร่หลวงครบวงจร", cost: 3000, bonusYield: 1.8, desc: "แปลงเกษตรระดับสูงสุด ผลผลิตงอกงามทุกฤดู" }
  ];

  var HOUSE_TIERS = [
    { level: 0, name: "ยังไม่มีเรือน (พักค้างกลางแจ้ง)", cost: 0, yieldBonus: 0, restRestore: 25 },
    { level: 1, name: "กระท่อมไม้ไผ่ริมคลอง", cost: 200, yieldBonus: 0.10, restRestore: 45 },
    { level: 2, name: "เรือนไทยพื้นถิ่นใต้ถุนสูง", cost: 650, yieldBonus: 0.25, restRestore: 65 },
    { level: 3, name: "เรือนไทยหมู่ริมน้ำพร้อมครัวใหญ่", cost: 1500, yieldBonus: 0.45, restRestore: 85 },
    { level: 4, name: "คฤหาสน์เจ้าพระยาและยุ้งฉางหลวง", cost: 3200, yieldBonus: 0.70, restRestore: 100 }
  ];

  var CROPS = {
    crop_pakbung: { id: "crop_pakbung", name: "ผักบุ้งริมคลอง", seedCost: 15, sellPrice: 45, growPerTick: 34, waterUse: 18, hungerRestore: 18, hpRestore: 8 },
    crop_rice:    { id: "crop_rice",    name: "ข้าวหอมสุโขทัย", seedCost: 30, sellPrice: 95, growPerTick: 26, waterUse: 22, hungerRestore: 30, hpRestore: 14 },
    crop_chili:   { id: "crop_chili",   name: "พริกขี้หนูสวน", seedCost: 40, sellPrice: 125, growPerTick: 24, waterUse: 20, hungerRestore: 12, hpRestore: 10 },
    crop_herb:    { id: "crop_herb",    name: "สมุนไพรฟ้าทะลายโจร", seedCost: 55, sellPrice: 170, growPerTick: 22, waterUse: 20, hungerRestore: 15, hpRestore: 35 },
    crop_mango:   { id: "crop_mango",   name: "มะม่วงอกร่อง", seedCost: 80, sellPrice: 250, growPerTick: 20, waterUse: 24, hungerRestore: 38, hpRestore: 18 },
    crop_tea:     { id: "crop_tea",     name: "ชาเมี่ยงล้านนา", seedCost: 110, sellPrice: 340, growPerTick: 18, waterUse: 22, hungerRestore: 22, hpRestore: 28 },
    crop_durian:  { id: "crop_durian",  name: "ทุเรียนนนท์ก้านยาว", seedCost: 180, sellPrice: 580, growPerTick: 15, waterUse: 28, hungerRestore: 55, hpRestore: 30 }
  };

  var FERTILIZERS = {
    fert_manure:  { id: "fert_manure",  name: "ปุ๋ยคอกธรรมชาติ", cost: 20, fertilityAdd: 35, growMult: 1.3, yieldMult: 1.2 },
    fert_compost: { id: "fert_compost", name: "ปุ๋ยหมักชีวภาพ", cost: 45, fertilityAdd: 60, growMult: 1.6, yieldMult: 1.5 },
    fert_royal:   { id: "fert_royal",   name: "ปุ๋ยหลวงสูตรพิเศษ", cost: 90, fertilityAdd: 100, growMult: 2.0, yieldMult: 2.0 }
  };

  var DISHES = {
    dish_steamed_rice: { id: "dish_steamed_rice", name: "ข้าวสวยหอมสุโขทัย", needs: { crop_rice: 1 }, sellPrice: 130, hungerRestore: 50, hpRestore: 25 },
    dish_stir_pakbung: { id: "dish_stir_pakbung", name: "ผัดผักบุ้งไฟแดง", needs: { crop_pakbung: 1, crop_chili: 1 }, sellPrice: 210, hungerRestore: 60, hpRestore: 30 },
    dish_mango_rice:   { id: "dish_mango_rice",   name: "ข้าวเหนียวมะม่วงอกร่อง", needs: { crop_rice: 1, crop_mango: 1 }, sellPrice: 410, hungerRestore: 75, hpRestore: 40 },
    dish_herb_tea:     { id: "dish_herb_tea",     name: "น้ำสมุนไพรชาเมี่ยงบำรุงกำลัง", needs: { crop_herb: 1, crop_tea: 1 }, sellPrice: 590, hungerRestore: 45, hpRestore: 70 },
    dish_durian_feast: { id: "dish_durian_feast", name: "สำรับทุเรียนนนท์ข้าวเหนียวมูน", needs: { crop_rice: 1, crop_durian: 1 }, sellPrice: 780, hungerRestore: 100, hpRestore: 65 }
  };

  var FALLBACK_ITEM_PRICES = {
    ore_tin: 60, ore_copper: 85, ore_iron: 120, ore_silver: 220, ore_gold: 380, ore_namphi: 650,
    fish_tapian: 55, fish_buek: 260, rice_sack: 75, silk_bolt: 180, wild_herb: 50,
    relic_sukhothai_celadon: 320, relic_ayutthaya_coin: 350
  };

  var state = null;
  var modalEl = null;

  function defaultState() {
    return {
      version: VERSION,
      localGold: 300, // used only if Living World gold bridge is unavailable
      hunger: 100,
      houseLevel: 0,
      ownedPlots: 1,
      plots: [
        { id: "plot_1", cropId: null, growth: 0, water: 100, fertility: 40, fertType: null, weeds: false, plantedAt: 0 }
      ],
      fertilizers: { fert_manure: 2, fert_compost: 0, fert_royal: 0 },
      harvestBag: {}, // cropId -> qty
      dishBag: {},    // dishId -> qty
      totalHarvested: 0,
      totalSoldGold: 0,
      lastTickTs: Date.now()
    };
  }

  function safeGet(key) {
    try {
      if (root && root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.safeStorageGet === "function") {
        return root.ThaiHistoryPlatform.safeStorageGet(key);
      }
      if (typeof localStorage !== "undefined" && localStorage) return localStorage.getItem(key);
    } catch (_) {}
    return null;
  }

  function safeSet(key, val) {
    try {
      if (root && root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.safeStorageSet === "function") {
        root.ThaiHistoryPlatform.safeStorageSet(key, val);
        return;
      }
      if (typeof localStorage !== "undefined" && localStorage) localStorage.setItem(key, val);
    } catch (_) {}
  }

  function loadState() {
    var def = defaultState();
    try {
      var raw = safeGet(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state = Object.assign(def, parsed);
          if (!Array.isArray(state.plots) || state.plots.length < 1) state.plots = def.plots;
          if (!state.fertilizers || typeof state.fertilizers !== "object") state.fertilizers = def.fertilizers;
          if (!state.harvestBag || typeof state.harvestBag !== "object") state.harvestBag = {};
          if (!state.dishBag || typeof state.dishBag !== "object") state.dishBag = {};
          state.hunger = Math.max(0, Math.min(100, Number(state.hunger != null ? state.hunger : 100)));
          return state;
        }
      }
    } catch (_) {}
    state = def;
    return state;
  }

  var __lastFarmSyncTs = 0;
  function saveState() {
    if (!state) return;
    safeSet(STORAGE_KEY, JSON.stringify(state));
    try {
      if (root && root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        root.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
      if (root && root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.syncOnlineEvent === "function") {
        var now = Date.now();
        if (now - __lastFarmSyncTs >= 8000) {
          __lastFarmSyncTs = now;
          root.ThaiHistoryOnline.syncOnlineEvent({
            presence: { era: "homestead", room: "farm", activity: "homestead_farm" },
            leaderboardPoints: (state.houseLevel || 1) * 150 + (state.landPlots ? state.landPlots.length * 40 : 0)
          });
        }
      }
    } catch (_) {}
  }

  function announce(msg, prio) {
    try {
      if (root && typeof root.announce === "function") root.announce(msg, prio || "polite");
    } catch (_) {}
  }

  function playSfx(name) {
    try {
      if (root && root.ThaiHistoryAudio && typeof root.ThaiHistoryAudio.playSfx === "function") {
        root.ThaiHistoryAudio.playSfx(name, 0);
      }
    } catch (_) {}
  }

  function getGold() {
    try {
      if (root && root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw && typeof lw.gold === "number") return lw.gold;
      }
    } catch (_) {}
    return state ? state.localGold : 0;
  }

  function addGold(delta) {
    var amt = Math.floor(Number(delta) || 0);
    try {
      if (root && root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw && typeof lw.gold === "number") {
          lw.gold = Math.max(0, lw.gold + amt);
          if (typeof root.ThaiHistoryLivingWorld.saveState === "function") root.ThaiHistoryLivingWorld.saveState();
          return lw.gold;
        }
      }
    } catch (_) {}
    state.localGold = Math.max(0, (state.localGold || 0) + amt);
    saveState();
    return state.localGold;
  }

  function spendHunger(amount) {
    state.hunger = Math.max(0, state.hunger - Math.max(0, Number(amount) || 0));
    if (state.hunger <= 15) {
      announce("คำเตือน: ความอิ่มเหลือเพียง " + state.hunger + " เปอร์เซ็นต์ ควรกินผักผลไม้หรือทำอาหารเติมพลังครับ", "assertive");
    }
  }

  // ===== 1. LAND & HOUSE OWNERSHIP =====
  function playFarmSfx(k) { try { if (root && root.THRealAudio && typeof root.THRealAudio.playRealSfx === 'function') root.THRealAudio.playRealSfx(k, { volume: 0.8 }); } catch (_) {} }
  function buyNextLandPlot() {
    try { if (root.THRealAudio && root.THRealAudio.playNpcVoice) root.THRealAudio.playNpcVoice("farmer"); } catch (_) {}
    if (state.ownedPlots >= LAND_PLOTS_CATALOG.length) {
      var mx = "คุณครอบครองที่ดินครบทั้ง " + LAND_PLOTS_CATALOG.length + " แปลงสูงสุดแล้วครับ";
      announce(mx, "polite");
      return { ok: false, message: mx };
    }
    var nextPlot = LAND_PLOTS_CATALOG[state.ownedPlots];
    if (getGold() < nextPlot.cost) {
      var lack = "เงินไม่พอซื้อที่ดิน " + nextPlot.name + " (ต้องการ " + nextPlot.cost + " เหรียญ แต่มี " + getGold() + " เหรียญ)";
      announce(lack, "assertive");
      return { ok: false, message: lack };
    }
    addGold(-nextPlot.cost);
    state.ownedPlots += 1;
    state.plots.push({
      id: nextPlot.id,
      cropId: null,
      growth: 0,
      water: 100,
      fertility: 50,
      fertType: null,
      weeds: false,
      plantedAt: 0
    });
    saveState();
    playSfx("coins");
    var msg = "ซื้อโฉนดที่ดิน " + nextPlot.name + " สำเร็จแล้ว ตอนนี้คุณมีที่ดินทำกินทั้งหมด " + state.ownedPlots + " แปลงครับ";
    announce(msg, "assertive");
    return { ok: true, ownedPlots: state.ownedPlots, plot: nextPlot, message: msg };
  }

  function upgradeHouse() {
    var nextLv = state.houseLevel + 1;
    if (nextLv >= HOUSE_TIERS.length) {
      var mx = "บ้านของคุณอัปเกรดถึงระดับสูงสุด (" + HOUSE_TIERS[HOUSE_TIERS.length - 1].name + ") แล้วครับ";
      announce(mx, "polite");
      return { ok: false, message: mx };
    }
    var tier = HOUSE_TIERS[nextLv];
    if (getGold() < tier.cost) {
      var lack = "เงินไม่พอสร้าง " + tier.name + " (ต้องการ " + tier.cost + " เหรียญ มี " + getGold() + " เหรียญ)";
      announce(lack, "assertive");
      return { ok: false, message: lack };
    }
    addGold(-tier.cost);
    state.houseLevel = nextLv;
    // Sync with game_living_survival if available
    try {
      if (root && root.ThaiHistoryLivingSurvival && typeof root.ThaiHistoryLivingSurvival.getState === "function") {
        var sv = root.ThaiHistoryLivingSurvival.getState();
        if (sv && sv.house && sv.house.level < nextLv) sv.house.level = nextLv;
      }
    } catch (_) {}
    saveState();
    playSfx("bell_temple");
    var msg = "สร้างและอัปเกรดบ้านเป็น " + tier.name + " สำเร็จแล้ว ได้โบนัสผลผลิตไร่นาเพิ่ม " + Math.round(tier.yieldBonus * 100) + " เปอร์เซ็นต์ครับ";
    announce(msg, "assertive");
    return { ok: true, houseLevel: nextLv, houseName: tier.name, message: msg };
  }

  function restAtHome() {
    var tier = HOUSE_TIERS[state.houseLevel] || HOUSE_TIERS[0];
    state.hunger = Math.min(100, state.hunger + Math.floor(tier.restRestore / 2));
    saveState();
    playSfx("bell_temple");
    var msg = "พักผ่อนที่ " + tier.name + " เรียบร้อยแล้ว ความอิ่มและเรี่ยวแรงฟื้นฟูเป็น " + state.hunger + " เปอร์เซ็นต์ครับ";
    announce(msg, "polite");
    return { ok: true, hunger: state.hunger, message: msg };
  }

  // ===== 2. FARMING: PLANT, WATER, FERTILIZE, WEED, TICK, HARVEST =====
  function buyFertilizer(fertId, qty) {
    var f = FERTILIZERS[fertId];
    var n = Math.max(1, Math.floor(Number(qty) || 1));
    if (!f) return { ok: false, message: "ไม่พบชนิดปุ๋ยที่เลือกครับ" };
    var total = f.cost * n;
    if (getGold() < total) {
      var lack = "เงินไม่พอซื้อ " + f.name + " จำนวน " + n + " ถุง (ต้องการ " + total + " เหรียญ)";
      announce(lack, "assertive");
      return { ok: false, message: lack };
    }
    addGold(-total);
    state.fertilizers[fertId] = (state.fertilizers[fertId] || 0) + n;
    saveState();
    playSfx("coins");
    var msg = "ซื้อ " + f.name + " จำนวน " + n + " ถุงเรียบร้อยแล้ว (มีในคลัง " + state.fertilizers[fertId] + " ถุง)";
    announce(msg, "polite");
    return { ok: true, qty: state.fertilizers[fertId], message: msg };
  }

  function plantCrop(plotIndex, cropId) {
    var idx = Number(plotIndex) || 0;
    var plot = state.plots[idx];
    if (!plot) return { ok: false, message: "ไม่พบแปลงที่ดินหมายเลข " + (idx + 1) + " ครับ" };
    if (plot.cropId) return { ok: false, message: "แปลงที่ " + (idx + 1) + " มีพืชปลูกอยู่แล้วครับ" };
    var crop = CROPS[cropId];
    if (!crop) return { ok: false, message: "ไม่พบเมล็ดพันธุ์พืชที่เลือกครับ" };
    if (state.hunger < 5) {
      var hMsg = "หิวเกินกว่าจะลงแปลงปลูกได้ (ความอิ่ม " + state.hunger + "%) กรุณากินอาหารก่อนครับ";
      announce(hMsg, "assertive");
      return { ok: false, message: hMsg };
    }
    if (getGold() < crop.seedCost) {
      var lack = "เงินไม่พอซื้อเมล็ด " + crop.name + " (ราคา " + crop.seedCost + " เหรียญ)";
      announce(lack, "assertive");
      return { ok: false, message: lack };
    }
    addGold(-crop.seedCost);
    spendHunger(5);
    plot.cropId = crop.id;
    plot.growth = 0;
    plot.water = Math.max(plot.water, 75);
    plot.weeds = false;
    plot.plantedAt = Date.now();
    saveState();
    playSfx("step");
    var msg = "ปลูก " + crop.name + " ลงในแปลงที่ " + (idx + 1) + " เรียบร้อยแล้ว อย่าลืมรดน้ำและใส่ปุ๋ยนะครับ";
    announce(msg, "polite");
    return { ok: true, plot: plot, message: msg };
  }

  function waterPlot(plotIndex) {
    var idx = Number(plotIndex) || 0;
    var plot = state.plots[idx];
    if (!plot) return { ok: false, message: "ไม่พบแปลงที่ดินหมายเลข " + (idx + 1) + " ครับ" };
    plot.water = 100;
    spendHunger(2);
    saveState();
    var msg = "รดน้ำแปลงที่ " + (idx + 1) + " จนชุ่มชื้น 100 เปอร์เซ็นต์แล้วครับ";
    announce(msg, "polite");
    return { ok: true, water: plot.water, message: msg };
  }

  function fertilizePlot(plotIndex, fertId) {
    var idx = Number(plotIndex) || 0;
    var plot = state.plots[idx];
    if (!plot) return { ok: false, message: "ไม่พบแปลงที่ดินหมายเลข " + (idx + 1) + " ครับ" };
    var f = FERTILIZERS[fertId];
    if (!f) return { ok: false, message: "ไม่พบชนิดปุ๋ยครับ" };
    if ((state.fertilizers[fertId] || 0) < 1) {
      var noF = "ไม่มี " + f.name + " ในคลัง กรุณาซื้อปุ๋ยก่อนครับ";
      announce(noF, "assertive");
      return { ok: false, message: noF };
    }
    state.fertilizers[fertId] -= 1;
    plot.fertility = Math.min(100, (plot.fertility || 0) + f.fertilityAdd);
    plot.fertType = fertId;
    spendHunger(2);
    saveState();
    var msg = "ใส่ " + f.name + " ลงแปลงที่ " + (idx + 1) + " แล้ว ความอุดมสมบูรณ์เพิ่มเป็น " + plot.fertility + " เปอร์เซ็นต์ครับ";
    announce(msg, "polite");
    return { ok: true, fertility: plot.fertility, message: msg };
  }

  function clearWeeds(plotIndex) {
    var idx = Number(plotIndex) || 0;
    var plot = state.plots[idx];
    if (!plot) return { ok: false, message: "ไม่พบแปลงที่ดินครับ" };
    if (!plot.weeds) return { ok: true, message: "แปลงที่ " + (idx + 1) + " สะอาดไม่มีวัชพืชอยู่แล้วครับ" };
    plot.weeds = false;
    spendHunger(3);
    saveState();
    var msg = "ถอนวัชพืชและไล่แมลงในแปลงที่ " + (idx + 1) + " เรียบร้อยแล้ว พืชจะโตเต็มที่ครับ";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  function advanceFarmTick(ticks) {
    var n = Math.max(1, Math.min(10, Math.floor(Number(ticks) || 1)));
    var readyNames = [];
    for (var t = 0; t < n; t++) {
      state.hunger = Math.max(0, state.hunger - 3);
      for (var i = 0; i < state.plots.length; i++) {
        var pl = state.plots[i];
        if (!pl.cropId) continue;
        var crop = CROPS[pl.cropId];
        if (!crop) continue;
        if (pl.growth >= 100) continue;
        var fert = pl.fertType ? FERTILIZERS[pl.fertType] : null;
        var growMult = fert ? fert.growMult : (pl.fertility >= 50 ? 1.15 : 1.0);
        if (pl.water < 20) growMult *= 0.35; // dry soil slows growth
        if (pl.weeds) growMult *= 0.65;      // weeds slow growth
        var gain = Math.round(crop.growPerTick * growMult);
        pl.growth = Math.min(100, pl.growth + Math.max(4, gain));
        pl.water = Math.max(0, pl.water - crop.waterUse);
        pl.fertility = Math.max(10, pl.fertility - 10);
        if (!pl.weeds && ((i + t + pl.growth) % 7 === 0) && pl.growth < 100) {
          pl.weeds = true;
        }
        if (pl.growth >= 100) readyNames.push("แปลง " + (i + 1) + " (" + crop.name + ")");
      }
    }
    state.lastTickTs = Date.now();
    saveState();
    var msg = readyNames.length
      ? ("ผ่านไป " + n + " ช่วงเวลา ผลผลิตพร้อมเก็บเกี่ยวแล้ว: " + readyNames.join(", "))
      : ("ผ่านไป " + n + " ช่วงเวลา พืชกำลังเติบโต ความอิ่มปัจจุบัน " + state.hunger + "%");
    announce(msg, "polite");
    return { ok: true, readyCount: readyNames.length, hunger: state.hunger, message: msg };
  }

  function harvestPlot(plotIndex) {
    var idx = Number(plotIndex) || 0;
    var plot = state.plots[idx];
    if (!plot || !plot.cropId) return { ok: false, message: "แปลงที่ " + (idx + 1) + " ยังไม่ได้ปลูกพืชครับ" };
    var crop = CROPS[plot.cropId];
    if (plot.growth < 100) {
      var waitMsg = crop.name + " ในแปลงที่ " + (idx + 1) + " โตแล้ว " + plot.growth + " เปอร์เซ็นต์ (น้ำ " + plot.water + "%, ปุ๋ย " + plot.fertility + "%) ยังไม่พร้อมเก็บเกี่ยวครับ";
      announce(waitMsg, "polite");
      return { ok: false, growth: plot.growth, message: waitMsg };
    }
    var plotDef = LAND_PLOTS_CATALOG[idx] || LAND_PLOTS_CATALOG[0];
    var houseDef = HOUSE_TIERS[state.houseLevel] || HOUSE_TIERS[0];
    var fertDef = plot.fertType ? FERTILIZERS[plot.fertType] : null;
    var baseQty = 2;
    var mult = plotDef.bonusYield * (1 + houseDef.yieldBonus) * (fertDef ? fertDef.yieldMult : 1.0);
    var qty = Math.max(2, Math.round(baseQty * mult));

    state.harvestBag[crop.id] = (state.harvestBag[crop.id] || 0) + qty;
    state.totalHarvested += qty;
    plot.cropId = null;
    plot.growth = 0;
    plot.fertType = null;
    plot.weeds = false;
    spendHunger(4);
    saveState();
    playSfx("coins");
    var msg = "เก็บเกี่ยว " + crop.name + " จากแปลงที่ " + (idx + 1) + " ได้จำนวน " + qty + " หน่วย (รวมในคลัง " + state.harvestBag[crop.id] + " หน่วย)";
    announce(msg, "assertive");
    return { ok: true, cropId: crop.id, qty: qty, message: msg };
  }

  // ===== 3. COOKING & EATING (HUNGER SYSTEM) =====
  function cookDish(dishId) {
    var d = DISHES[dishId];
    if (!d) return { ok: false, message: "ไม่พบสูตรอาหารที่เลือกครับ" };
    var needKeys = Object.keys(d.needs);
    for (var i = 0; i < needKeys.length; i++) {
      var ck = needKeys[i];
      if ((state.harvestBag[ck] || 0) < d.needs[ck]) {
        var cName = CROPS[ck] ? CROPS[ck].name : ck;
        var lack = "วัตถุดิบไม่พอทำ " + d.name + " (ต้องการ " + cName + " " + d.needs[ck] + " หน่วย)";
        announce(lack, "assertive");
        return { ok: false, message: lack };
      }
    }
    needKeys.forEach(function (ck) {
      state.harvestBag[ck] -= d.needs[ck];
      if (state.harvestBag[ck] <= 0) delete state.harvestBag[ck];
    });
    state.dishBag[dishId] = (state.dishBag[dishId] || 0) + 1;
    saveState();
    playSfx("bell_temple");
    var msg = "ปรุงอาหาร " + d.name + " สำเร็จ 1 สำรับ กินเพิ่มความอิ่ม +" + d.hungerRestore + "% หรือขายได้ " + d.sellPrice + " เหรียญครับ";
    announce(msg, "polite");
    return { ok: true, dishId: dishId, message: msg };
  }

  function eatFood(itemId) {
    if (DISHES[itemId] && (state.dishBag[itemId] || 0) > 0) {
      var d = DISHES[itemId];
      state.dishBag[itemId] -= 1;
      if (state.dishBag[itemId] <= 0) delete state.dishBag[itemId];
      state.hunger = Math.min(100, state.hunger + d.hungerRestore);
      saveState();
      var mD = "รับประทาน " + d.name + " แล้ว ความอิ่มเพิ่มเป็น " + state.hunger + " เปอร์เซ็นต์ครับ";
      announce(mD, "polite");
      return { ok: true, hunger: state.hunger, message: mD };
    }
    if (CROPS[itemId] && (state.harvestBag[itemId] || 0) > 0) {
      var c = CROPS[itemId];
      state.harvestBag[itemId] -= 1;
      if (state.harvestBag[itemId] <= 0) delete state.harvestBag[itemId];
      state.hunger = Math.min(100, state.hunger + c.hungerRestore);
      saveState();
      var mC = "กิน " + c.name + " สดๆ แล้ว ความอิ่มเพิ่มเป็น " + state.hunger + " เปอร์เซ็นต์ครับ";
      announce(mC, "polite");
      return { ok: true, hunger: state.hunger, message: mC };
    }
    // Auto-pick any available food if itemId omitted
    if (!itemId) {
      var anyDish = Object.keys(state.dishBag).find(function (k) { return state.dishBag[k] > 0; });
      if (anyDish) return eatFood(anyDish);
      var anyCrop = Object.keys(state.harvestBag).find(function (k) { return state.harvestBag[k] > 0; });
      if (anyCrop) return eatFood(anyCrop);
    }
    var noFood = "ไม่มีอาหารหรือผลผลิตในคลังสำหรับรับประทาน ลองเก็บเกี่ยวผักผลไม้ก่อนครับ";
    announce(noFood, "assertive");
    return { ok: false, message: noFood };
  }

  // ===== 4. UNIVERSAL SELL-EVERYTHING MARKET (SELL ANY GAME ITEM FOR GOLD) =====
  function listAllSellableItems() {
    var list = [];
    // 1. Harvested crops
    Object.keys(state.harvestBag).forEach(function (cid) {
      var q = Number(state.harvestBag[cid] || 0);
      if (q > 0 && CROPS[cid]) {
        list.push({ source: "crop", id: cid, name: CROPS[cid].name, qty: q, unitPrice: CROPS[cid].sellPrice });
      }
    });
    // 2. Cooked dishes
    Object.keys(state.dishBag).forEach(function (did) {
      var q = Number(state.dishBag[did] || 0);
      if (q > 0 && DISHES[did]) {
        list.push({ source: "dish", id: did, name: DISHES[did].name, qty: q, unitPrice: DISHES[did].sellPrice });
      }
    });
    // 3. Living World inventory items (fish, herbs, silk, relics, etc.)
    try {
      if (root && root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw && lw.inventory && typeof lw.inventory === "object") {
          Object.keys(lw.inventory).forEach(function (iid) {
            var q = Number(lw.inventory[iid] || 0);
            if (q > 0) {
              var price = FALLBACK_ITEM_PRICES[iid] || 50;
              list.push({ source: "living_world", id: iid, name: iid, qty: q, unitPrice: price });
            }
          });
        }
      }
    } catch (_) {}
    // 4. RPG Core ores & spare gear
    try {
      if (root && root.ThaiHistoryRpgCore && typeof root.ThaiHistoryRpgCore.getState === "function") {
        var rpg = root.ThaiHistoryRpgCore.getState();
        if (rpg && rpg.ores && typeof rpg.ores === "object") {
          Object.keys(rpg.ores).forEach(function (oid) {
            var q = Number(rpg.ores[oid] || 0);
            if (q > 0) {
              list.push({ source: "rpg_ore", id: oid, name: "แร่ " + oid, qty: q, unitPrice: FALLBACK_ITEM_PRICES[oid] || 80 });
            }
          });
        }
        if (rpg && Array.isArray(rpg.gearBag)) {
          rpg.gearBag.forEach(function (g) {
            if (g && g.id) {
              var gPrice = Math.max(60, ((Number(g.atk) || 0) + (Number(g.def) || 0)) * 12);
              list.push({ source: "rpg_gear", id: g.id, name: g.name || "อุปกรณ์สำรอง", qty: 1, unitPrice: gPrice });
            }
          });
        }
      }
    } catch (_) {}
    try {
      if (root && root.ThaiHistoryFishing && typeof root.ThaiHistoryFishing.listSellableFish === "function") {
        var fishItems = root.ThaiHistoryFishing.listSellableFish();
        fishItems.forEach(function (fi) { list.push(fi); });
      }
    } catch (_) {}
    return list;
  }

  function sellItem(source, itemId, qty) {
    var sellQty = Math.max(1, Math.floor(Number(qty) || 1));
    var earned = 0;
    var itemName = itemId;

    if (source === "crop" && CROPS[itemId] && (state.harvestBag[itemId] || 0) > 0) {
      sellQty = Math.min(sellQty, state.harvestBag[itemId]);
      state.harvestBag[itemId] -= sellQty;
      if (state.harvestBag[itemId] <= 0) delete state.harvestBag[itemId];
      earned = CROPS[itemId].sellPrice * sellQty;
      itemName = CROPS[itemId].name;
    } else if (source === "dish" && DISHES[itemId] && (state.dishBag[itemId] || 0) > 0) {
      sellQty = Math.min(sellQty, state.dishBag[itemId]);
      state.dishBag[itemId] -= sellQty;
      if (state.dishBag[itemId] <= 0) delete state.dishBag[itemId];
      earned = DISHES[itemId].sellPrice * sellQty;
      itemName = DISHES[itemId].name;
    } else if (source === "living_world" && root && root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
      var lw = root.ThaiHistoryLivingWorld.getState();
      if (lw && lw.inventory && (lw.inventory[itemId] || 0) > 0) {
        sellQty = Math.min(sellQty, lw.inventory[itemId]);
        lw.inventory[itemId] -= sellQty;
        if (lw.inventory[itemId] <= 0) delete lw.inventory[itemId];
        earned = (FALLBACK_ITEM_PRICES[itemId] || 50) * sellQty;
        if (typeof root.ThaiHistoryLivingWorld.saveState === "function") root.ThaiHistoryLivingWorld.saveState();
      }
    } else if (source === "rpg_ore" && root && root.ThaiHistoryRpgCore && typeof root.ThaiHistoryRpgCore.getState === "function") {
      var rpg = root.ThaiHistoryRpgCore.getState();
      if (rpg && rpg.ores && (rpg.ores[itemId] || 0) > 0) {
        sellQty = Math.min(sellQty, rpg.ores[itemId]);
        rpg.ores[itemId] -= sellQty;
        if (rpg.ores[itemId] <= 0) delete rpg.ores[itemId];
        earned = (FALLBACK_ITEM_PRICES[itemId] || 80) * sellQty;
        if (typeof root.ThaiHistoryRpgCore.saveState === "function") root.ThaiHistoryRpgCore.saveState();
      }
    } else if (source === "rpg_gear" && root && root.ThaiHistoryRpgCore && typeof root.ThaiHistoryRpgCore.getState === "function") {
      var rpg2 = root.ThaiHistoryRpgCore.getState();
      if (rpg2 && Array.isArray(rpg2.gearBag)) {
        var gIdx = rpg2.gearBag.findIndex(function (g) { return g && g.id === itemId; });
        if (gIdx >= 0) {
          var gObj = rpg2.gearBag.splice(gIdx, 1)[0];
          itemName = gObj.name || itemId;
          earned = Math.max(60, ((Number(gObj.atk) || 0) + (Number(gObj.def) || 0)) * 12);
          sellQty = 1;
          if (typeof root.ThaiHistoryRpgCore.saveState === "function") root.ThaiHistoryRpgCore.saveState();
        }
      }
    } else if (source === "fishing" && root && root.ThaiHistoryFishing && typeof root.ThaiHistoryFishing.getState === "function") {
      var fs = root.ThaiHistoryFishing.getState();
      var fInfo = root.ThaiHistoryFishing.THAI_FISH_CODEX && root.ThaiHistoryFishing.THAI_FISH_CODEX[itemId];
      if (fs && fs.fishBag && fInfo && (fs.fishBag[itemId] || 0) > 0) {
        sellQty = Math.min(sellQty, fs.fishBag[itemId]);
        fs.fishBag[itemId] -= sellQty;
        if (fs.fishBag[itemId] <= 0) delete fs.fishBag[itemId];
        earned = fInfo.sellPrice * sellQty;
        itemName = fInfo.name;
        if (typeof root.ThaiHistoryFishing.saveState === "function") root.ThaiHistoryFishing.saveState();
      }
    }

    if (earned <= 0) {
      var failMsg = "ไม่พบสินค้าที่ต้องการขายในกระเป๋าครับ";
      announce(failMsg, "assertive");
      return { ok: false, message: failMsg };
    }
    addGold(earned);
    state.totalSoldGold += earned;
    saveState();
    playSfx("coins");
    var okMsg = "ขาย " + itemName + " จำนวน " + sellQty + " ชิ้น รับเงิน " + earned + " เหรียญ (ยอดเงินรวม " + getGold() + " เหรียญ)";
    announce(okMsg, "assertive");
    return { ok: true, earned: earned, gold: getGold(), message: okMsg };
  }

  function sellAllItems() {
    var items = listAllSellableItems();
    if (!items.length) {
      var emptyMsg = "ไม่มีผลผลิต อาหาร แร่ หรือของสำรองเหลือให้ขายในกระเป๋าครับ";
      announce(emptyMsg, "polite");
      return { ok: false, earned: 0, message: emptyMsg };
    }
    var totalEarned = 0;
    var totalCount = 0;
    items.forEach(function (it) {
      var res = sellItem(it.source, it.id, it.qty);
      if (res && res.ok) {
        totalEarned += res.earned;
        totalCount += it.qty;
      }
    });
    var msg = "ขายของในกระเป๋าทั้งหมด " + totalCount + " ชิ้น เรียบร้อยแล้ว รับเงินรวม " + totalEarned + " เหรียญ (คงเหลือ " + getGold() + " เหรียญ)";
    announce(msg, "assertive");
    return { ok: true, soldCount: totalCount, earned: totalEarned, gold: getGold(), message: msg };
  }

  // ===== 4.5 THAI HISTORICAL SEASONAL FESTIVAL (DAILY FREE GIFT & CELEBRATION) =====
  var THAI_FESTIVALS = [
    { months: [12, 1], name: "เทศกาลส่งท้ายปีเก่าต้อนรับปีใหม่และทำบุญตักบาตร", giftGold: 120, giftFert: "fert_compost", desc: "รับของขวัญปีใหม่ฟรีวันละ 1 ครั้ง พร้อมปุ๋ยหมักชีวภาพ 1 ถุง" },
    { months: [2, 3],  name: "เทศกาลมาฆบูชาและประเพณีบุญผะเหวด", giftGold: 120, giftFert: "fert_compost", desc: "ร่วมทำบุญประจำเดือน รับเหรียญทองและปุ๋ยบำรุงไร่นาฟรีวันละ 1 ครั้ง" },
    { months: [4],     name: "เทศกาลสงกรานต์ปีใหม่ไทยและรดน้ำดำหัว", giftGold: 150, giftFert: "fert_royal", desc: "สุขสันต์วันสงกรานต์ รับเหรียญทอง 150 เหรียญ และปุ๋ยหลวงฟรีวันละ 1 ครั้ง" },
    { months: [5, 6],  name: "ประเพณีบุญบั้งไฟและแรกนาขวัญ", giftGold: 130, giftFert: "fert_compost", desc: "ฤดูทำนาเริ่มต้นแล้ว รับทุนเกษตรและปุ๋ยหมักฟรีวันละ 1 ครั้ง" },
    { months: [7, 8, 9, 10], name: "เทศกาลเข้าพรรษาและตักบาตรเทโว", giftGold: 120, giftFert: "fert_compost", desc: "ฤดูฝนชุ่มฉ่ำ รับของขวัญประจำวันและปุ๋ยหมักฟรีวันละ 1 ครั้ง" },
    { months: [11],    name: "เทศกาลลอยกระทงสายน้ำประวัติศาสตร์", giftGold: 150, giftFert: "fert_royal", desc: "สุขสันต์วันลอยกระทง รับเหรียญทอง 150 เหรียญ และปุ๋ยหลวงฟรีวันละ 1 ครั้ง" }
  ];

  function getActiveFestival(dateObj) {
    var d = dateObj || new Date();
    var m = d.getMonth() + 1;
    for (var i = 0; i < THAI_FESTIVALS.length; i++) {
      if (THAI_FESTIVALS[i].months.indexOf(m) >= 0) return THAI_FESTIVALS[i];
    }
    return THAI_FESTIVALS[0];
  }

  function getTodayKey(dateObj) {
    var d = dateObj || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function claimDailyFestivalGift(dateObj) {
    var today = getTodayKey(dateObj);
    var fest = getActiveFestival(dateObj);
    if (state.lastFestivalClaimDay === today) {
      var already = "วันนี้คุณรับของขวัญ " + fest.name + " ไปแล้วครับ กลับมารับได้ใหม่พรุ่งนี้นะครับ";
      announce(already, "polite");
      return { ok: false, alreadyClaimed: true, festival: fest, message: already };
    }
    state.lastFestivalClaimDay = today;
    addGold(fest.giftGold);
    state.fertilizers[fest.giftFert] = (state.fertilizers[fest.giftFert] || 0) + 1;
    state.hunger = Math.min(100, state.hunger + 20);
    saveState();
    playSfx("bell_temple");
    var fertName = FERTILIZERS[fest.giftFert] ? FERTILIZERS[fest.giftFert].name : "ปุ๋ยบำรุงดิน";
    var msg = "สุขสันต์ " + fest.name + "! คุณได้รับของขวัญประจำวันฟรี: เงิน " + fest.giftGold + " เหรียญ, " + fertName + " 1 ถุง และความอิ่มเพิ่มเป็น " + state.hunger + "%";
    announce(msg, "assertive");
    return { ok: true, festival: fest, gold: fest.giftGold, fert: fest.giftFert, message: msg };
  }

  // ===== 5. SLASH COMMANDS =====
  function handleSlashCommand(rawInput) {
    var text = String(rawInput || "").trim();
    if (!text || text.charAt(0) !== "/") return null;
    var parts = text.slice(1).trim().split(/\s+/);
    var cmd = String(parts[0] || "").toLowerCase();
    if (cmd === "farm" || cmd === "house" || cmd === "homestead") {
      openPanel();
      return { ok: true, message: "เปิดหน้าต่างบ้าน ที่ดิน ไร่นา และตลาดขายของแล้วครับ (คีย์ลัด Shift+F)" };
    }
    if (cmd === "hunger") {
      var h = "ความอิ่มปัจจุบันของคุณคือ " + state.hunger + " เปอร์เซ็นต์ | เงิน " + getGold() + " เหรียญ | ที่ดิน " + state.ownedPlots + " แปลง";
      announce(h, "polite");
      return { ok: true, hunger: state.hunger, message: h };
    }
    if (cmd === "eat") {
      return eatFood(parts[1] || "");
    }
    if (cmd === "sellall") {
      return sellAllItems();
    }
    if (cmd === "festival" || cmd === "giftday") {
      return claimDailyFestivalGift();
    }
    return null;
  }

  // ===== 6. ACCESSIBLE MODAL UI (VOICEOVER / TALKBACK / NVDA) =====
  function escHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderModal() {
    if (typeof document === "undefined" || !modalEl) return;
    var house = HOUSE_TIERS[state.houseLevel] || HOUSE_TIERS[0];
    var nextHouse = HOUSE_TIERS[state.houseLevel + 1] || null;
    var nextPlot = LAND_PLOTS_CATALOG[state.ownedPlots] || null;
    var sellables = listAllSellableItems();

    var plotsHtml = state.plots.map(function (pl, idx) {
      var def = LAND_PLOTS_CATALOG[idx] || LAND_PLOTS_CATALOG[0];
      var crop = pl.cropId ? CROPS[pl.cropId] : null;
      var statusTxt = crop
        ? (crop.name + " | โตแล้ว " + pl.growth + "% | น้ำ " + pl.water + "% | ปุ๋ย " + pl.fertility + "%" + (pl.weeds ? " | มีวัชพืช!" : ""))
        : "แปลงว่าง (น้ำ " + pl.water + "% | ปุ๋ย " + pl.fertility + "%)";
      var btns = "";
      if (!crop) {
        btns += '<select data-hf-crop-sel="' + idx + '" aria-label="เลือกพืชสำหรับแปลงที่ ' + (idx + 1) + '">' +
          Object.keys(CROPS).map(function (ck) {
            return '<option value="' + ck + '">' + escHtml(CROPS[ck].name) + " (" + CROPS[ck].seedCost + " เหรียญ)</option>";
          }).join("") +
          '</select> <button type="button" data-hf-plant="' + idx + '" class="btn btn-primary">ปลูกพืช</button>';
      } else {
        btns += '<button type="button" data-hf-water="' + idx + '" class="btn">รดน้ำ</button> ';
        btns += '<button type="button" data-hf-fert="' + idx + '" data-fert="fert_manure" class="btn">ใส่ปุ๋ยคอก (' + (state.fertilizers.fert_manure || 0) + ')</button> ';
        btns += '<button type="button" data-hf-fert="' + idx + '" data-fert="fert_compost" class="btn">ใส่ปุ๋ยหมัก (' + (state.fertilizers.fert_compost || 0) + ')</button> ';
        btns += '<button type="button" data-hf-fert="' + idx + '" data-fert="fert_royal" class="btn">ใส่ปุ๋ยหลวง (' + (state.fertilizers.fert_royal || 0) + ')</button> ';
        if (pl.weeds) btns += '<button type="button" data-hf-weed="' + idx + '" class="btn">ถอนวัชพืช</button> ';
        if (pl.growth >= 100) btns += '<button type="button" data-hf-harvest="' + idx + '" class="btn btn-primary">เก็บเกี่ยวผลผลิต</button>';
      }
      return '<li style="margin-bottom:10px;padding:8px;border:1px solid #555;border-radius:8px;"><strong>แปลงที่ ' + (idx + 1) + ": " + escHtml(def.name) + "</strong> - " + escHtml(statusTxt) + '<div style="margin-top:6px;">' + btns + "</div></li>";
    }).join("");

    var sellHtml = sellables.length === 0
      ? "<li>ยังไม่มีผลผลิตหรือสิ่งของพร้อมขายในกระเป๋า</li>"
      : sellables.map(function (it) {
        return '<li style="margin-bottom:6px;">' + escHtml(it.name) + " จำนวน " + it.qty + " ชิ้น (ชิ้นละ " + it.unitPrice + ' เหรียญ) <button type="button" class="btn" data-hf-sell-src="' + escHtml(it.source) + '" data-hf-sell-id="' + escHtml(it.id) + '" data-hf-sell-qty="' + it.qty + '">ขายทั้งหมด (' + (it.unitPrice * it.qty) + " เหรียญ)</button></li>";
      }).join("");

    modalEl.innerHTML =
      '<div style="max-width:860px;margin:0 auto;padding:16px;background:#151821;color:#fff;border:2px solid #f2c14e;border-radius:12px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<h2 id="hf-modal-title" tabindex="-1" style="margin:0;color:#f2c14e;">บ้าน ที่ดิน ไร่นา ครัวไทย และตลาดขายของ (เล่นฟรี 100% ไม่มีระบบเปย์)</h2>' +
      '<button type="button" data-hf-act="close" class="btn" style="background:#7f1d1d;color:#fff;">ปิดหน้าต่าง (Esc)</button>' +
      "</div>" +
      '<p style="margin:10px 0;"><strong>เงิน:</strong> ' + getGold() + " เหรียญ | <strong>ความอิ่ม:</strong> " + state.hunger + "% | <strong>บ้าน:</strong> " + escHtml(house.name) + " | <strong>ที่ดิน:</strong> " + state.ownedPlots + "/" + LAND_PLOTS_CATALOG.length + " แปลง</p>" +
      '<div class="btn-group" style="margin-bottom:12px;">' +
      (nextHouse ? '<button type="button" data-hf-act="upgradeHouse" class="btn btn-primary">สร้าง/อัปเกรดบ้าน: ' + escHtml(nextHouse.name) + " (" + nextHouse.cost + " เหรียญ)</button>" : "") +
      (nextPlot ? '<button type="button" data-hf-act="buyPlot" class="btn btn-primary">ซื้อที่ดินเพิ่ม: ' + escHtml(nextPlot.name) + " (" + nextPlot.cost + " เหรียญ)</button>" : "") +
      '<button type="button" data-hf-act="rest" class="btn">พักผ่อนที่บ้าน</button><button type="button" data-hf-act="festival" class="btn btn-primary">รับของขวัญเทศกาลประจำวันฟรี (/festival)</button>' +
      '<button type="button" data-hf-act="tick" class="btn btn-primary">เร่งเวลา 1 ช่วง (ให้พืชโต)</button>' +
      '<button type="button" data-hf-act="eat" class="btn">กินอาหารเติมความอิ่ม</button>' +
      '<button type="button" data-hf-act="buyFertManure" class="btn">ซื้อปุ๋ยคอก (20 เหรียญ)</button>' +
      '<button type="button" data-hf-act="buyFertCompost" class="btn">ซื้อปุ๋ยหมัก (45 เหรียญ)</button>' +
      '<button type="button" data-hf-act="buyFertRoyal" class="btn">ซื้อปุ๋ยหลวง (90 เหรียญ)</button>' +
      "</div>" +
      "<h3>แปลงที่ดินและพืชผักของคุณ</h3>" +
      '<ul style="list-style:none;padding:0;">' + plotsHtml + "</ul>" +
      "<h3>ครัวไทย (ทำอาหารเพิ่มความอิ่มและขายได้ราคาสูง)</h3>" +
      '<div class="btn-group" style="margin-bottom:12px;">' +
      Object.keys(DISHES).map(function (dk) {
        var d = DISHES[dk];
        return '<button type="button" class="btn" data-hf-cook="' + dk + '">ทำ ' + escHtml(d.name) + " (อิ่ม +" + d.hungerRestore + "%, ขาย " + d.sellPrice + ")</button>";
      }).join("") +
      "</div>" +
      '<h3>ตลาดรับซื้อของทุกชนิดในเกม <button type="button" data-hf-act="sellAll" class="btn btn-primary" style="margin-left:8px;">ขายของในกระเป๋าทั้งหมดทันที (/sellall)</button></h3>' +
      "<ul>" + sellHtml + "</ul>" +
      "</div>";

    modalEl.querySelectorAll("[data-hf-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-hf-act");
        if (a === "close") closePanel();
        else if (a === "upgradeHouse") { upgradeHouse(); renderModal(); }
        else if (a === "buyPlot") { buyNextLandPlot(); renderModal(); }
        else if (a === "rest") { restAtHome(); renderModal(); }
        else if (a === "festival") { claimDailyFestivalGift(); renderModal(); }
        else if (a === "tick") { advanceFarmTick(1); renderModal(); }
        else if (a === "eat") { eatFood(); renderModal(); }
        else if (a === "buyFertManure") { buyFertilizer("fert_manure", 1); renderModal(); }
        else if (a === "buyFertCompost") { buyFertilizer("fert_compost", 1); renderModal(); }
        else if (a === "buyFertRoyal") { buyFertilizer("fert_royal", 1); renderModal(); }
        else if (a === "sellAll") { sellAllItems(); renderModal(); }
      });
    });
    modalEl.querySelectorAll("[data-hf-plant]").forEach(function (b) {
      b.addEventListener("click", function () {
        var idx = Number(b.getAttribute("data-hf-plant"));
        var sel = modalEl.querySelector('[data-hf-crop-sel="' + idx + '"]');
        plantCrop(idx, sel ? sel.value : "crop_pakbung");
        renderModal();
      });
    });
    modalEl.querySelectorAll("[data-hf-water]").forEach(function (b) {
      b.addEventListener("click", function () { waterPlot(Number(b.getAttribute("data-hf-water"))); renderModal(); });
    });
    modalEl.querySelectorAll("[data-hf-fert]").forEach(function (b) {
      b.addEventListener("click", function () { fertilizePlot(Number(b.getAttribute("data-hf-fert")), b.getAttribute("data-fert")); renderModal(); });
    });
    modalEl.querySelectorAll("[data-hf-weed]").forEach(function (b) {
      b.addEventListener("click", function () { clearWeeds(Number(b.getAttribute("data-hf-weed"))); renderModal(); });
    });
    modalEl.querySelectorAll("[data-hf-harvest]").forEach(function (b) {
      b.addEventListener("click", function () { harvestPlot(Number(b.getAttribute("data-hf-harvest"))); renderModal(); });
    });
    modalEl.querySelectorAll("[data-hf-cook]").forEach(function (b) {
      b.addEventListener("click", function () { cookDish(b.getAttribute("data-hf-cook")); renderModal(); });
    });
    modalEl.querySelectorAll("[data-hf-sell-src]").forEach(function (b) {
      b.addEventListener("click", function () {
        sellItem(b.getAttribute("data-hf-sell-src"), b.getAttribute("data-hf-sell-id"), Number(b.getAttribute("data-hf-sell-qty")));
        renderModal();
      });
    });
  }

  function openPanel() {
    if (typeof document === "undefined") return;
    if (!modalEl) {
      modalEl = document.createElement("div");
      modalEl.id = "th-homestead-farm-modal";
      modalEl.setAttribute("role", "dialog");
      modalEl.setAttribute("aria-modal", "true");
      modalEl.setAttribute("aria-labelledby", "hf-modal-title");
      modalEl.style.cssText = "position:fixed;inset:0;z-index:100045;background:rgba(0,0,0,0.88);overflow-y:auto;padding:16px;";
      document.body.appendChild(modalEl);
    }
    modalEl.hidden = false;
    modalEl.style.display = "block";
    if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.acquire === "function") {
      root.ThaiHistoryModalInert.acquire(modalEl);
    }
    renderModal();
    var h = modalEl.querySelector("#hf-modal-title");
    if (h && typeof h.focus === "function") h.focus();
    announce("เปิดหน้าต่างบ้าน ที่ดิน ไร่นา และตลาดขายของแล้วครับ", "polite");
  }

  function closePanel() {
    if (!modalEl) return;
    modalEl.hidden = true;
    modalEl.style.display = "none";
    if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.release === "function") {
      root.ThaiHistoryModalInert.release(modalEl);
    }
    if (root) root.__thEscConsumedAt = Date.now();
    announce("ปิดหน้าต่างบ้านและไร่นาแล้วครับ", "polite");
  }

  // Bind Shift+F shortcut cleanly
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("keydown", function (ev) {
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (ev.key === "Escape" && modalEl && !modalEl.hidden) {
        ev.preventDefault();
        closePanel();
        return;
      }
      var norm = (root && root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.normalizeKey === "function")
        ? root.ThaiHistoryPlatform.normalizeKey(ev)
        : String(ev.key || "").toLowerCase();
      if (ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey && norm === "f") {
        ev.preventDefault();
        openPanel();
      }
    });
  }

  loadState();

  var api = {
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    LAND_PLOTS_CATALOG: LAND_PLOTS_CATALOG,
    HOUSE_TIERS: HOUSE_TIERS,
    CROPS: CROPS,
    FERTILIZERS: FERTILIZERS,
    DISHES: DISHES,
    getState: function () { return state; },
    saveState: saveState,
    buyNextLandPlot: buyNextLandPlot,
    upgradeHouse: upgradeHouse,
    restAtHome: restAtHome,
    buyFertilizer: buyFertilizer,
    plantCrop: plantCrop,
    waterPlot: waterPlot,
    fertilizePlot: fertilizePlot,
    clearWeeds: clearWeeds,
    advanceFarmTick: advanceFarmTick,
    harvestPlot: harvestPlot,
    cookDish: cookDish,
    eatFood: eatFood,
    listAllSellableItems: listAllSellableItems,
    sellItem: sellItem,
    sellAllItems: sellAllItems,
    getActiveFestival: getActiveFestival,
    claimDailyFestivalGift: claimDailyFestivalGift,
    handleSlashCommand: handleSlashCommand,
    openPanel: openPanel,
    closePanel: closePanel
  };

  if (root) root.ThaiHistoryHomestead = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
