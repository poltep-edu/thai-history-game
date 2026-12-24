/* THAI HISTORY – LIFE THROUGH TIME (v14.18 Realistic Thai Farming & Crop Care Simulator)
 * Full realistic crop lifecycle requested by players:
 * - Seed & Supply Shop (6 Thai historical/local crops + 2 organic fertilizers + herbal pest spray)
 * - 4 Independent Farm Plots with real Water/Thirst (0-100%), Soil Fertility (0-100%),
 *   Crop Health (0-100%), Growth (0-100%), Weeds, Pests, and Dynamic Weather
 * - Detailed per-plot status check with plain-Thai AI care advice & Web Audio SFX
 * - Harvest quality grades (ธรรมดา / ดีเยี่ยม / พรีเมียม) & automatic localStorage persistence
 * - 100% VoiceOver / TalkBack / NVDA linear accessible UI
 */
(function () {
  "use strict";

  var FARM_VERSION = "15.2.0";
  var FARM_SAVE_KEY = "th_farming_sim_v14";

  var CROPS = {
    rice: {
      id: "rice", name: "ข้าวหอมมะลินาปี", seedCost: 20, sellPrice: 65,
      growthPerDay: 26, waterUsePerDay: 26,
      desc: "ชอบน้ำมาก โตไวใน 4 วัน ขายได้ 65 เหรียญ (เกรดพรีเมียมสูงถึง 98 เหรียญ)"
    },
    herbs: {
      id: "herbs", name: "สมุนไพรฟ้าทะลายโจรและขมิ้น", seedCost: 25, sellPrice: 80,
      growthPerDay: 34, waterUsePerDay: 18,
      desc: "โตเร็วสุดใน 3 วัน ดูแลง่าย ทนแล้งได้ดี ขายได้ 80 เหรียญ"
    },
    sugarcane: {
      id: "sugarcane", name: "อ้อยน้ำตาลโบราณ", seedCost: 30, sellPrice: 95,
      growthPerDay: 25, waterUsePerDay: 20,
      desc: "พืชเศรษฐกิจสำคัญ ทนแดดได้ดี โตใน 4 วัน ขายได้ 95 เหรียญ"
    },
    pepper: {
      id: "pepper", name: "พริกไทยจันทบุรี", seedCost: 35, sellPrice: 120,
      growthPerDay: 21, waterUsePerDay: 22,
      desc: "เครื่องเทศส่งออกชื่อดังตั้งแต่สมัยอยุธยา โตใน 5 วัน ขายได้ 120 เหรียญ"
    },
    mango: {
      id: "mango", name: "มะม่วงน้ำดอกไม้พันธุ์ดี", seedCost: 45, sellPrice: 155,
      growthPerDay: 20, waterUsePerDay: 21,
      desc: "ผลไม้ยอดนิยม ต้องบำรุงปุ๋ยดี ๆ โตใน 5 วัน ขายได้ 155 เหรียญ"
    },
    durian: {
      id: "durian", name: "ทุเรียนทองคำเกรดส่งออก", seedCost: 70, sellPrice: 250,
      growthPerDay: 17, waterUsePerDay: 25,
      desc: "ราชินีผลไม้ ดูแลยากแต่ผลตอบแทนสูงมาก โตใน 6 วัน ขายได้ 250 เหรียญ (พรีเมียม 375 เหรียญ!)"
    }
  };

  var SUPPLIES = {
    manure: {
      id: "manure", name: "ปุ๋ยคอกอินทรีย์", cost: 15, fertilityGain: 32,
      desc: "เพิ่มความอุดมสมบูรณ์ดิน +32% และเร่งการเจริญเติบโต"
    },
    bio_fert: {
      id: "bio_fert", name: "ปุ๋ยหมักชีวภาพสูตรเข้มข้น", cost: 30, fertilityGain: 58,
      desc: "เพิ่มความอุดมสมบูรณ์ดิน +58% และเพิ่มโอกาสได้ผลผลิตเกรดพรีเมียม"
    },
    herb_spray: {
      id: "herb_spray", name: "น้ำหมักสมุนไพรไล่แมลง", cost: 20, healthGain: 28,
      desc: "กำจัดเพลี้ยและหนอนศัตรูพืชทันที พร้อมฟื้นสุขภาพต้นไม้ +28%"
    }
  };

  var WEATHERS = [
    { id: "sunny", name: "อากาศแจ่มใสเหมาะแก่การเพาะปลูก", waterDelta: 0, growthBonus: 5, pestChance: 0.15 },
    { id: "hot", name: "แดดจัดอากาศร้อน (น้ำในดินแห้งเร็วขึ้น)", waterDelta: -14, growthBonus: 2, pestChance: 0.2 },
    { id: "rain", name: "ฝนตกโปรยปราย (ช่วยเติมน้ำให้ทุกแปลงฟรี +25%)", waterDelta: 25, growthBonus: 4, pestChance: 0.12 },
    { id: "storm", name: "ลมแรงและฟ้าครึ้ม (ควรตรวจวัชพืชและสุขภาพต้นไม้)", waterDelta: 8, growthBonus: -2, pestChance: 0.28 }
  ];

  function createEmptyPlot(idx) {
    return {
      plotIndex: idx,
      cropId: null,
      growth: 0,      // 0..100
      water: 60,      // 0..100
      fertility: 50,  // 0..100
      health: 100,    // 0..100
      hasWeeds: false,
      hasPests: false,
      overwatered: false
    };
  }

  function createDefaultFarm() {
    return {
      day: 1,
      coins: 150,
      weatherId: "sunny",
      totalHarvested: 0,
      totalEarned: 0,
      seeds: { rice: 2, herbs: 1, sugarcane: 0, pepper: 0, mango: 0, durian: 0 },
      supplies: { manure: 2, bio_fert: 1, herb_spray: 1 },
      plots: [createEmptyPlot(0), createEmptyPlot(1), createEmptyPlot(2), createEmptyPlot(3)],
      lastMessage: "ยินดีต้อนรับสู่ไร่นาไทยสมจริง คุณมีเงินทุน 150 เหรียญ เมล็ดข้าว 2 ซอง เมล็ดสมุนไพร 1 ซอง และปุ๋ยเริ่มต้นพร้อมลงมือปลูกแล้ว"
    };
  }

  var farmState = createDefaultFarm();

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(v)));
  }

  function sfx() {
    return (typeof window !== "undefined" && window.ThaiHistoryCombatSFX) ? window.ThaiHistoryCombatSFX : null;
  }

  function announce(msg, priority) {
    if (!msg) return;
    farmState.lastMessage = msg;
    try {
      if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
        window.ThaiHistoryUI.announce(msg, priority || "assertive", undefined, { force: true });
        return;
      }
      var el = document.getElementById("sr-live-assertive");
      if (el) { el.textContent = ""; setTimeout(function () { el.textContent = msg; }, 30); }
    } catch (_) {}
  }

  function loadFarm() {
    try {
      var raw = localStorage.getItem(FARM_SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.plots) && parsed.plots.length === 4) {
          farmState = parsed;
          return farmState;
        }
      }
    } catch (_) {}
    farmState = createDefaultFarm();
    return farmState;
  }

  function saveFarm() {
    try {
      localStorage.setItem(FARM_SAVE_KEY, JSON.stringify(farmState));
    } catch (_) {}
  }

  function getWeatherObj(id) {
    for (var i = 0; i < WEATHERS.length; i++) {
      if (WEATHERS[i].id === id) return WEATHERS[i];
    }
    return WEATHERS[0];
  }

  function getGrowthStageLabel(growth) {
    if (growth >= 100) return "โตเต็มที่ พร้อมเก็บเกี่ยว!";
    if (growth >= 75) return "ออกดอกออกผลใกล้เก็บเกี่ยว";
    if (growth >= 50) return "แตกใบตั้งท้องกำลังงาม";
    if (growth >= 25) return "ต้นกล้าเริ่มแข็งแรง";
    return "เมล็ดเพิ่งลงดิน";
  }

  function getThirstLabel(water, overwatered) {
    if (overwatered || water > 95) return "ดินแฉะมาก (งดรดน้ำชั่วคราว ระวังรากเน่า)";
    if (water >= 60) return "ชุ่มชื้นดี ไม่หิวน้ำ";
    if (water >= 35) return "เริ่มหิวน้ำ (ควรรดน้ำเร็ว ๆ นี้)";
    if (water >= 15) return "หิวน้ำมาก! ดินแห้งควรรดน้ำทันที";
    return "วิกฤตขาดน้ำ! ต้นไม้กำลังเหี่ยวเฉา รดน้ำด่วน";
  }

  function describePlotDetailed(plotIdx) {
    var p = farmState.plots[plotIdx];
    if (!p) return "ไม่พบแปลงเพาะปลูกที่ระบุ";
    if (!p.cropId) {
      return "แปลงที่ " + (plotIdx + 1) + " ว่างอยู่ (ความชุ่มชื้นดิน " + p.water + "%, ความอุดมสมบูรณ์ " + p.fertility + "%) พร้อมเลือกเมล็ดลงปลูก";
    }
    var crop = CROPS[p.cropId] || CROPS.rice;
    var advice = [];
    if (p.growth >= 100) advice.push("พร้อมเก็บเกี่ยวขายได้ทันที");
    else {
      if (p.water < 40) advice.push("ควรรดน้ำด่วน");
      if (p.fertility < 45) advice.push("ควรใส่ปุ๋ยเพิ่มธาตุอาหาร");
      if (p.hasWeeds) advice.push("มีวัชพืชขึ้นรก ควรกดถอนหญ้าฟรี");
      if (p.hasPests) advice.push("มีแมลงศัตรูพืชเกาะ ควรฉีดน้ำหมักสมุนไพร");
      if (advice.length === 0) advice.push("สภาพสมบูรณ์ดีมาก กดผ่านไป 1 วันเพื่อให้ต้นไม้โตต่อได้เลย");
    }

    return "แปลงที่ " + (plotIdx + 1) + " ปลูก " + crop.name +
      " | ระยะ: " + getGrowthStageLabel(p.growth) + " (" + p.growth + "%)" +
      " | น้ำ: " + p.water + "% (" + getThirstLabel(p.water, p.overwatered) + ")" +
      " | ปุ๋ย/ดิน: " + p.fertility + "%" +
      " | สุขภาพต้นไม้: " + p.health + "%" +
      (p.hasWeeds ? " | พบวัชพืช" : "") +
      (p.hasPests ? " | พบแมลงศัตรูพืช" : "") +
      " | คำแนะนำ AI เกษตร: " + advice.join(", ");
  }

  function buyItem(category, itemId) {
    if (category === "seed") {
      var crop = CROPS[itemId];
      if (!crop) return { ok: false, msg: "ไม่พบเมล็ดพันธุ์นี้" };
      if (farmState.coins < crop.seedCost) {
        return { ok: false, msg: "เงินไม่พอซื้อเมล็ด " + crop.name + " (ต้องการ " + crop.seedCost + " เหรียญ แต่คุณมี " + farmState.coins + " เหรียญ)" };
      }
      farmState.coins -= crop.seedCost;
      farmState.seeds[itemId] = (farmState.seeds[itemId] || 0) + 1;
      saveFarm();
      var m1 = "ซื้อเมล็ด " + crop.name + " 1 ซองสำเร็จ คงเหลือเงิน " + farmState.coins + " เหรียญ (มีเมล็ดนี้ในคลัง " + farmState.seeds[itemId] + " ซอง)";
      if (sfx() && sfx().playHarvestChime) sfx().playHarvestChime();
      announce(m1, "assertive");
      renderFarmUI();
      return { ok: true, msg: m1 };
    }
    var sup = SUPPLIES[itemId];
    if (!sup) return { ok: false, msg: "ไม่พบอุปกรณ์นี้" };
    if (farmState.coins < sup.cost) {
      return { ok: false, msg: "เงินไม่พอซื้อ " + sup.name + " (ต้องการ " + sup.cost + " เหรียญ)" };
    }
    farmState.coins -= sup.cost;
    farmState.supplies[itemId] = (farmState.supplies[itemId] || 0) + 1;
    saveFarm();
    var m2 = "ซื้อ " + sup.name + " 1 ชุดสำเร็จ คงเหลือเงิน " + farmState.coins + " เหรียญ (มีในคลัง " + farmState.supplies[itemId] + " ชุด)";
    if (sfx() && sfx().playHarvestChime) sfx().playHarvestChime();
    announce(m2, "assertive");
    renderFarmUI();
    return { ok: true, msg: m2 };
  }

  function plantSeed(plotIdx, cropId) {
    var p = farmState.plots[plotIdx];
    var crop = CROPS[cropId];
    if (!p || !crop) return { ok: false, msg: "ข้อมูลแปลงหรือเมล็ดไม่ถูกต้อง" };
    if (p.cropId) return { ok: false, msg: "แปลงที่ " + (plotIdx + 1) + " มีต้นไม้ปลูกอยู่แล้ว" };
    if ((farmState.seeds[cropId] || 0) <= 0) {
      return { ok: false, msg: "คุณยังไม่มีเมล็ด " + crop.name + " ในคลัง กรุณาซื้อที่ร้านค้าเมล็ดพันธุ์ก่อน" };
    }
    farmState.seeds[cropId] -= 1;
    p.cropId = cropId;
    p.growth = 5;
    p.water = Math.max(p.water, 65);
    p.health = 100;
    p.hasWeeds = false;
    p.hasPests = false;
    p.overwatered = false;
    saveFarm();
    var msg = "ลงเมล็ด " + crop.name + " ในแปลงที่ " + (plotIdx + 1) + " เรียบร้อยแล้ว คอยรดน้ำและใส่ปุ๋ยให้สม่ำเสมอนะครับ";
    if (sfx() && sfx().playWaterSplash) sfx().playWaterSplash();
    announce(msg, "assertive");
    renderFarmUI();
    return { ok: true, msg: msg };
  }

  function waterPlot(plotIdx) {
    var p = farmState.plots[plotIdx];
    if (!p) return { ok: false, msg: "ไม่พบแปลงนี้" };
    if (p.water >= 92) {
      p.overwatered = true;
      p.health = clamp(p.health - 8, 10, 100);
      saveFarm();
      var warn = "เตือน! แปลงที่ " + (plotIdx + 1) + " น้ำชุ่มมากอยู่แล้ว การรดน้ำซ้ำทำให้ดินแฉะและสุขภาพต้นไม้ลดลงเล็กน้อย เหลือ " + p.health + "%";
      if (sfx() && sfx().playFarmAlert) sfx().playFarmAlert();
      announce(warn, "assertive");
      renderFarmUI();
      return { ok: true, overwatered: true, msg: warn };
    }
    p.water = clamp(p.water + 36, 0, 100);
    p.overwatered = false;
    if (p.cropId) p.health = clamp(p.health + 5, 0, 100);
    saveFarm();
    var msg = "รดน้ำแปลงที่ " + (plotIdx + 1) + " เรียบร้อย ความชุ่มชื้นเพิ่มเป็น " + p.water + "% (" + getThirstLabel(p.water, false) + ")";
    if (sfx() && sfx().playWaterSplash) sfx().playWaterSplash();
    announce(msg, "assertive");
    renderFarmUI();
    return { ok: true, msg: msg };
  }

  function fertilizePlot(plotIdx, fertId) {
    var p = farmState.plots[plotIdx];
    var sup = SUPPLIES[fertId];
    if (!p || !sup || (fertId !== "manure" && fertId !== "bio_fert")) {
      return { ok: false, msg: "เลือกชนิดปุ๋ยไม่ถูกต้อง" };
    }
    if ((farmState.supplies[fertId] || 0) <= 0) {
      return { ok: false, msg: "คุณไม่มี " + sup.name + " ในคลัง ซื้อเพิ่มได้ที่ร้านค้าอุปกรณ์เกษตร" };
    }
    farmState.supplies[fertId] -= 1;
    p.fertility = clamp(p.fertility + sup.fertilityGain, 0, 100);
    if (p.cropId && p.growth < 100) {
      p.growth = clamp(p.growth + (fertId === "bio_fert" ? 12 : 6), 0, 100);
    }
    saveFarm();
    var msg = "ใส่ " + sup.name + " ให้แปลงที่ " + (plotIdx + 1) + " แล้ว ความอุดมสมบูรณ์ดินเพิ่มเป็น " + p.fertility + "%";
    if (sfx() && sfx().playHarvestChime) sfx().playHarvestChime();
    announce(msg, "assertive");
    renderFarmUI();
    return { ok: true, msg: msg };
  }

  function weedPlot(plotIdx) {
    var p = farmState.plots[plotIdx];
    if (!p) return { ok: false, msg: "ไม่พบแปลงนี้" };
    if (!p.hasWeeds) {
      var noW = "แปลงที่ " + (plotIdx + 1) + " สะอาดดี ไม่มีวัชพืชให้ถอนครับ";
      announce(noW, "polite");
      return { ok: true, msg: noW };
    }
    p.hasWeeds = false;
    p.health = clamp(p.health + 8, 0, 100);
    saveFarm();
    var msg = "ถอนวัชพืชแปลงที่ " + (plotIdx + 1) + " สะอาดเรียบร้อย สุขภาพต้นไม้ฟื้นเป็น " + p.health + "%";
    announce(msg, "assertive");
    renderFarmUI();
    return { ok: true, msg: msg };
  }

  function treatPestsPlot(plotIdx) {
    var p = farmState.plots[plotIdx];
    if (!p) return { ok: false, msg: "ไม่พบแปลงนี้" };
    if ((farmState.supplies.herb_spray || 0) <= 0) {
      return { ok: false, msg: "คุณไม่มีน้ำหมักสมุนไพรไล่แมลงในคลัง ซื้อเพิ่มได้ที่ร้านค้าด้านบนครับ" };
    }
    farmState.supplies.herb_spray -= 1;
    p.hasPests = false;
    p.health = clamp(p.health + SUPPLIES.herb_spray.healthGain, 0, 100);
    saveFarm();
    var msg = "ฉีดน้ำหมักสมุนไพรไล่แมลงให้แปลงที่ " + (plotIdx + 1) + " เรียบร้อย แมลงศัตรูพืชหายหมดและสุขภาพต้นไม้ฟื้นเป็น " + p.health + "%";
    if (sfx() && sfx().playWaterSplash) sfx().playWaterSplash();
    announce(msg, "assertive");
    renderFarmUI();
    return { ok: true, msg: msg };
  }

  function harvestPlot(plotIdx) {
    var p = farmState.plots[plotIdx];
    if (!p || !p.cropId) return { ok: false, msg: "แปลงนี้ยังไม่มีพืชให้เก็บเกี่ยว" };
    if (p.growth < 100) {
      return { ok: false, msg: "พืชในแปลงที่ " + (plotIdx + 1) + " โตเพียง " + p.growth + "% ยังไม่พร้อมเก็บเกี่ยวครับ" };
    }
    var crop = CROPS[p.cropId];
    var qualityScore = (p.health * 0.6) + (p.fertility * 0.4);
    var grade = "ธรรมดา";
    var mult = 1.0;
    if (qualityScore >= 82) { grade = "พรีเมียม"; mult = 1.5; }
    else if (qualityScore >= 65) { grade = "ดีเยี่ยม"; mult = 1.25; }

    var payout = Math.round(crop.sellPrice * mult);
    farmState.coins += payout;
    var hubBonusNote = "";
    if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub) {
      try {
        window.ThaiHistoryPlayerHub.addReward(payout, 5, "harvest");
        if (crop.id === "herbs") {
          window.ThaiHistoryPlayerHub.grantConsumable("herb_potion", 1);
          hubBonusNote = " และส่งสมุนไพรเข้าคลังทัพ +1 ยาฟื้นพลัง!";
        } else if (crop.id === "rice") {
          window.ThaiHistoryPlayerHub.grantConsumable("war_ration", 1);
          hubBonusNote = " และส่งข้าวเข้าคลังทัพ +1 เสบียงฉุกเฉิน!";
        }
      } catch (_) {}
    }
    farmState.totalHarvested += 1;
    farmState.farmXp = (farmState.farmXp || 0) + 50;
    farmState.totalEarned += payout;

    p.cropId = null;
    p.growth = 0;
    p.fertility = clamp(p.fertility - 22, 15, 100);
    p.hasWeeds = false;
    p.hasPests = false;
    p.overwatered = false;
    saveFarm();

    var msg = "เก็บเกี่ยว " + crop.name + " แปลงที่ " + (plotIdx + 1) + " สำเร็จ! ได้ผลผลิตเกรด" + grade + " ขายได้ " + payout + " เหรียญ (เงินรวม " + farmState.coins + " เหรียญ)";
    if (sfx() && sfx().playHarvestChime) sfx().playHarvestChime();
    announce(msg, "assertive");
    renderFarmUI();
    return { ok: true, grade: grade, payout: payout, msg: msg };
  }

  function advanceDay(rngFn) {
    var rand = function () { return typeof rngFn === "function" ? rngFn() : Math.random(); };
    farmState.day += 1;
    var w = WEATHERS[Math.floor(rand() * WEATHERS.length) % WEATHERS.length];
    farmState.weatherId = w.id;

    var alerts = [];
    for (var i = 0; i < farmState.plots.length; i++) {
      var p = farmState.plots[i];
      if (!p.cropId) {
        p.water = clamp(p.water + w.waterDelta - 6, 10, 100);
        continue;
      }
      var crop = CROPS[p.cropId];
      p.water = clamp(p.water - crop.waterUsePerDay + w.waterDelta, 0, 100);
      p.overwatered = false;

      // Health & growth calculations based on real water/fertility/weeds/pests
      var growthGain = crop.growthPerDay + w.growthBonus;
      if (p.fertility >= 65) growthGain += 7;
      else if (p.fertility < 25) growthGain -= 6;

      if (p.water < 15) {
        p.health = clamp(p.health - 18, 5, 100);
        growthGain = Math.max(4, Math.round(growthGain * 0.4));
        alerts.push("แปลงที่ " + (i + 1) + " ขาดน้ำหนัก");
      } else if (p.water < 35) {
        p.health = clamp(p.health - 6, 5, 100);
        alerts.push("แปลงที่ " + (i + 1) + " เริ่มหิวน้ำ");
      }

      if (p.hasWeeds) {
        growthGain -= 5;
        p.fertility = clamp(p.fertility - 8, 0, 100);
      }
      if (p.hasPests) {
        p.health = clamp(p.health - 14, 5, 100);
        growthGain -= 6;
      }

      // Random weeds / pests
      if (!p.hasWeeds && rand() < 0.25) {
        p.hasWeeds = true;
        alerts.push("แปลงที่ " + (i + 1) + " มีวัชพืชขึ้น");
      }
      if (!p.hasPests && rand() < w.pestChance) {
        p.hasPests = true;
        alerts.push("แปลงที่ " + (i + 1) + " พบแมลงศัตรูพืช");
      }

      p.fertility = clamp(p.fertility - 8, 0, 100);
      p.growth = clamp(p.growth + Math.max(3, growthGain), 0, 100);
      if (p.growth >= 100) {
        alerts.push("แปลงที่ " + (i + 1) + " (" + crop.name + ") โตเต็มที่พร้อมเก็บเกี่ยวแล้ว!");
      }
    }

    saveFarm();
    var alertStr = alerts.length ? (" | แจ้งเตือนไร่นา: " + alerts.join(", ")) : " | ทุกแปลงเจริญเติบโตดีไม่มีปัญหา";
    var summary = "เช้าวันที่ " + farmState.day + " สภาพอากาศ: " + w.name + alertStr;
    if (alerts.length && sfx() && sfx().playFarmAlert) sfx().playFarmAlert();
    else if (sfx() && sfx().playHarvestChime) sfx().playHarvestChime();
    announce(summary, "assertive");
    renderFarmUI();
    return { day: farmState.day, weather: w, alerts: alerts, summary: summary };
  }

  function renderFarmUI() {
    if (typeof document === "undefined") return;
    var summaryEl = document.getElementById("farm-status-summary");
    var invEl = document.getElementById("farm-inventory-summary");
    var plotsEl = document.getElementById("farm-plots-container");
    var w = getWeatherObj(farmState.weatherId);

    if (summaryEl) {
      summaryEl.textContent = "วันที่ " + farmState.day + " | เงินทุน: " + farmState.coins + " เหรียญ | สภาพอากาศ: " + w.name +
        " | เก็บเกี่ยวแล้ว " + farmState.totalHarvested + " ครั้ง (รายได้สะสม " + farmState.totalEarned + " เหรียญ)";
    }
    if (invEl) {
      var seedParts = Object.keys(CROPS).map(function (k) {
        return CROPS[k].name + " " + (farmState.seeds[k] || 0) + " ซอง";
      });
      var supParts = Object.keys(SUPPLIES).map(function (k) {
        return SUPPLIES[k].name + " " + (farmState.supplies[k] || 0) + " ชุด";
      });
      invEl.textContent = "คลังเมล็ด: " + seedParts.join(", ") + " | คลังปุ๋ยและยาสมุนไพร: " + supParts.join(", ");
    }
    if (!plotsEl) return;
    plotsEl.innerHTML = "";

    for (var i = 0; i < farmState.plots.length; i++) {
      (function (idx, p) {
        var card = document.createElement("div");
        card.className = "scene-box";
        card.style.marginBottom = "12px";

        var h = document.createElement("h3");
        h.style.marginTop = "0";
        h.textContent = "แปลงเพาะปลูกที่ " + (idx + 1) + (p.cropId ? (" (" + CROPS[p.cropId].name + " โต " + p.growth + "%)") : " (ว่าง)");
        card.appendChild(h);

        var desc = document.createElement("p");
        desc.textContent = describePlotDetailed(idx);
        card.appendChild(desc);

        var btnGroup = document.createElement("div");
        btnGroup.className = "btn-group";
        btnGroup.style.flexWrap = "wrap";

        var checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "btn";
        checkBtn.textContent = "เช็กสถานะแปลงที่ " + (idx + 1);
        checkBtn.addEventListener("click", function () { announce(describePlotDetailed(idx), "assertive"); });
        btnGroup.appendChild(checkBtn);

        if (!p.cropId) {
          var sel = document.createElement("select");
          sel.id = "farm-plant-select-" + idx;
          sel.setAttribute("aria-label", "เลือกเมล็ดปลูกในแปลงที่ " + (idx + 1));
          var keys = Object.keys(CROPS);
          for (var k = 0; k < keys.length; k++) {
            var ck = CROPS[keys[k]];
            var opt = document.createElement("option");
            opt.value = ck.id;
            opt.textContent = ck.name + " (มี " + (farmState.seeds[ck.id] || 0) + " ซอง)";
            sel.appendChild(opt);
          }
          btnGroup.appendChild(sel);

          var plantBtn = document.createElement("button");
          plantBtn.type = "button";
          plantBtn.className = "btn btn-primary";
          plantBtn.textContent = "ปลูกเมล็ดลงแปลงที่ " + (idx + 1);
          plantBtn.addEventListener("click", function () { plantSeed(idx, sel.value); });
          btnGroup.appendChild(plantBtn);
        } else {
          if (p.growth >= 100) {
            var harvBtn = document.createElement("button");
            harvBtn.type = "button";
            harvBtn.className = "btn btn-primary";
            harvBtn.textContent = "เก็บเกี่ยวผลผลิตแปลงที่ " + (idx + 1);
            harvBtn.addEventListener("click", function () { harvestPlot(idx); });
            btnGroup.appendChild(harvBtn);
          }

          var waterBtn = document.createElement("button");
          waterBtn.type = "button";
          waterBtn.className = "btn";
          waterBtn.textContent = "รดน้ำแปลงที่ " + (idx + 1) + " (ฟรี)";
          waterBtn.addEventListener("click", function () { waterPlot(idx); });
          btnGroup.appendChild(waterBtn);

          var mBtn = document.createElement("button");
          mBtn.type = "button";
          mBtn.className = "btn";
          mBtn.textContent = "ใส่ปุ๋ยคอก (มี " + (farmState.supplies.manure || 0) + ")";
          mBtn.addEventListener("click", function () { fertilizePlot(idx, "manure"); });
          btnGroup.appendChild(mBtn);

          var bBtn = document.createElement("button");
          bBtn.type = "button";
          bBtn.className = "btn";
          bBtn.textContent = "ใส่ปุ๋ยชีวภาพ (มี " + (farmState.supplies.bio_fert || 0) + ")";
          bBtn.addEventListener("click", function () { fertilizePlot(idx, "bio_fert"); });
          btnGroup.appendChild(bBtn);

          if (p.hasWeeds) {
            var wBtn = document.createElement("button");
            wBtn.type = "button";
            wBtn.className = "btn btn-primary";
            wBtn.textContent = "ถอนวัชพืชแปลงที่ " + (idx + 1) + " (ฟรี)";
            wBtn.addEventListener("click", function () { weedPlot(idx); });
            btnGroup.appendChild(wBtn);
          }

          if (p.hasPests) {
            var pestBtn = document.createElement("button");
            pestBtn.type = "button";
            pestBtn.className = "btn btn-primary";
            pestBtn.textContent = "ฉีดน้ำหมักไล่แมลง (มี " + (farmState.supplies.herb_spray || 0) + ")";
            pestBtn.addEventListener("click", function () { treatPestsPlot(idx); });
            btnGroup.appendChild(pestBtn);
          }
        }

        card.appendChild(btnGroup);
        plotsEl.appendChild(card);
      })(i, farmState.plots[i]);
    }
  }

  function openFarmingScreen(triggerEl) {
    loadFarm();
    renderFarmUI();
    if (window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-farming-sim", triggerEl);
    }
  }

  function bindFarmUI() {
    if (typeof document === "undefined") return;
    loadFarm();

    var openBtn = document.getElementById("btn-open-farming-sim");
    if (openBtn) {
      openBtn.addEventListener("click", function () { openFarmingScreen(openBtn); });
    }

    var nextDayBtn = document.getElementById("btn-farm-next-day");
    if (nextDayBtn) {
      nextDayBtn.addEventListener("click", function () { advanceDay(); });
    }

    var repeatBtn = document.getElementById("btn-farm-repeat");
    if (repeatBtn) {
      repeatBtn.addEventListener("click", function () { announce(farmState.lastMessage, "assertive"); });
    }

    var buySeedBtn = document.getElementById("btn-farm-buy-seed");
    if (buySeedBtn) {
      buySeedBtn.addEventListener("click", function () {
        var sel = document.getElementById("farm-shop-seed-select");
        if (sel) buyItem("seed", sel.value);
      });
    }

    var buySupBtn = document.getElementById("btn-farm-buy-supply");
    if (buySupBtn) {
      buySupBtn.addEventListener("click", function () {
        var sel = document.getElementById("farm-shop-supply-select");
        if (sel) buyItem("supply", sel.value);
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindFarmUI);
    } else {
      bindFarmUI();
    }
  }


  var RARE_TRAITS = [
    { id: "normal", name: "ปกติ", minLv: 1, mult: 1.0 },
    { id: "sweet", name: "หวานฉ่ำ", minLv: 2, mult: 1.3 },
    { id: "golden", name: "ทองคำ", minLv: 3, mult: 1.6 },
    { id: "giant", name: "ยักษ์", minLv: 4, mult: 2.0 },
    { id: "ancient", name: "พันธุ์โบราณ", minLv: 5, mult: 2.5 }
  ];

  function getFarmLevel() {
    var xp = Number(farmState.farmXp || 0);
    return Math.min(10, 1 + Math.floor(xp / 100));
  }

  function applyOfflineProgress(nowMs) {
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var last = Number(farmState.lastRealTickMs || now);
    var elapsedMin = Math.max(0, Math.floor((now - last) / 60000));
    farmState.lastRealTickMs = now;
    if (elapsedMin <= 0) { saveFarm(); return { elapsedMin: 0, grewPlots: 0 }; }
    var grewPlots = 0;
    var stepGrowth = Math.min(45, elapsedMin * 3);
    farmState.plots.forEach(function (p) {
      if (p && p.cropId && p.growth < 100) {
        p.growth = clamp(p.growth + stepGrowth, 0, 100);
        // Cozy guarantee: crops NEVER die while offline (health floor >= 25)
        p.health = Math.max(25, p.health);
        grewPlots += 1;
      }
    });
    saveFarm();
    return { elapsedMin: elapsedMin, grewPlots: grewPlots };
  }

  var api = {
    version: FARM_VERSION,
    STORAGE_KEY: FARM_SAVE_KEY,
    CROPS: CROPS,
    SUPPLIES: SUPPLIES,
    WEATHERS: WEATHERS,
    getState: function () { return farmState; },
    resetFarm: function () { farmState = createDefaultFarm(); saveFarm(); return farmState; },
    buyItem: buyItem,
    plantSeed: plantSeed,
    waterPlot: waterPlot,
    fertilizePlot: fertilizePlot,
    weedPlot: weedPlot,
    treatPestsPlot: treatPestsPlot,
    harvestPlot: harvestPlot,
    advanceDay: advanceDay,
    describePlotDetailed: describePlotDetailed,
    openFarmingScreen: openFarmingScreen,
    RARE_TRAITS: RARE_TRAITS,
    getFarmLevel: getFarmLevel,
    applyOfflineProgress: applyOfflineProgress
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryFarming = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
