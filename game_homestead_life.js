/* ============================================================================
 * THAI HISTORY – LIFE THROUGH TIME
 * Module: game_homestead_life.js (v15.0.5)
 * Role:
 *   - Real-Time Idle Thai Homestead (Nothing dies while offline + Catch-Up summary)
 *   - 4 Thai Historical Livestock with Favorite-Feed Production Boost
 *   - Audio-Timing River Fishing Mini-Game (3 cast powers + bite audio cue)
 *   - Thai Historical Kitchen (5 dishes) + Dish Garnish Pairing Table (up to 3 garnishes)
 *   - Forest Trail Exploration & Passive Offline Traps
 *   - Unified Economy Sync with ThaiHistoryPlayerHub (Gold, Honor, Healing Meals)
 * ============================================================================ */
(function () {
  "use strict";

  var LIFE_VERSION = "17.2.0";
  var STORAGE_KEY = "th_homestead_life_v14";

  var ANIMALS = {
    chicken: {
      id: "chicken",
      name: "ไก่บ้านพื้นเมือง",
      buyPrice: 90,
      favFeed: "rice",
      favFeedLabel: "ข้าวเปลือก",
      productId: "egg",
      productName: "ไข่ไก่สด",
      cycleMinutes: 5,
      baseSell: 35
    },
    bee: {
      id: "bee",
      name: "ผึ้งหลวงป่าไทย",
      buyPrice: 130,
      favFeed: "herbs",
      favFeedLabel: "สมุนไพรไทย",
      productId: "honey",
      productName: "น้ำผึ้งป่าแท้",
      cycleMinutes: 8,
      baseSell: 55
    },
    silkworm: {
      id: "silkworm",
      name: "หนอนไหมพื้นบ้าน",
      buyPrice: 160,
      favFeed: "herbs",
      favFeedLabel: "สมุนไพรไทย",
      productId: "silk",
      productName: "เส้นไหมทอง",
      cycleMinutes: 10,
      baseSell: 75
    },
    buffalo: {
      id: "buffalo",
      name: "กระบือคู่ใจชาวนา",
      buyPrice: 220,
      favFeed: "sugarcane",
      favFeedLabel: "อ้อยสด",
      productId: "manure_pack",
      productName: "ปุ๋ยคอกธรรมชาติ",
      cycleMinutes: 12,
      baseSell: 65
    }
  };

  var FISH_POOL = [
    { id: "carp", name: "ปลาตะเพียนเงิน", rarity: "ธรรมดา", minPower: 1, price: 35 },
    { id: "snakehead", name: "ปลาช่อนแม่น้ำ", rarity: "ดี", minPower: 1, price: 55 },
    { id: "featherback", name: "ปลากรายเจ้าพระยา", rarity: "หายาก", minPower: 2, price: 95 },
    { id: "giant_catfish", name: "ปลาบึกแม่น้ำโขง", rarity: "ตำนาน", minPower: 3, price: 185 }
  ];

  var RECIPES = {
    tom_khao: {
      id: "tom_khao",
      name: "ข้าวต้มมัดโบราณ",
      type: "sweet",
      ingredients: { honey: 1 },
      basePrice: 85,
      healBonus: 40
    },
    fish_curry: {
      id: "fish_curry",
      name: "แกงส้มปลาแม่น้ำ",
      type: "savory",
      ingredients: { fish: 1 },
      basePrice: 110,
      healBonus: 45
    },
    grilled_fish: {
      id: "grilled_fish",
      name: "ปลาย่างเกลือสมุนไพร",
      type: "savory",
      ingredients: { fish: 1 },
      basePrice: 95,
      healBonus: 40
    },
    royal_egg: {
      id: "royal_egg",
      name: "ไข่พะโล้ชาววัง",
      type: "savory",
      ingredients: { egg: 2 },
      basePrice: 120,
      healBonus: 50
    },
    honey_tonic: {
      id: "honey_tonic",
      name: "น้ำสมุนไพรน้ำผึ้งป่า",
      type: "sweet",
      ingredients: { honey: 1 },
      basePrice: 100,
      healBonus: 55
    }
  };

  var GARNISHES = {
    coconut_milk: { id: "coconut_milk", name: "กะทิสด", style: "sweet" },
    wild_honey: { id: "wild_honey", name: "น้ำผึ้งป่า", style: "sweet" },
    black_pepper: { id: "black_pepper", name: "พริกไทยดำ", style: "savory" },
    kaffir_lime: { id: "kaffir_lime", name: "ใบมะกรูดซอย", style: "savory" },
    sea_salt: { id: "sea_salt", name: "เกลือสินเธาว์", style: "both" }
  };

  function safeRead() {
    try {
      if (typeof localStorage === "undefined") return null;
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function safeWrite(obj) {
    try {
      if (typeof localStorage === "undefined") return false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
      return true;
    } catch (_) {
      return false;
    }
  }

  function createDefaultState() {
    var now = Date.now();
    return {
      version: LIFE_VERSION,
    STORAGE_KEY: STORAGE_KEY,
      lastTickMs: now,
      animals: {
        chicken: { owned: 1, favFed: false, readyCount: 1 },
        bee: { owned: 0, favFed: false, readyCount: 0 },
        silkworm: { owned: 0, favFed: false, readyCount: 0 },
        buffalo: { owned: 0, favFed: false, readyCount: 0 }
      },
      pantry: {
        egg: 2,
        honey: 1,
        silk: 0,
        manure_pack: 0,
        fish: 1,
        wild_herb: 1,
        river_ore: 0
      },
      trap: {
        active: false,
        setAtMs: 0,
        readyLoot: 0
      },
      fishing: {
        casting: false,
        biting: false,
        power: 1,
        totalCaught: 0
      },
      cookedMeals: [],
      lastCatchUpNote: "ยินดีต้อนรับสู่เรือนไทยพอเพียง! สัตว์เลี้ยงและกับดักจะทำงานให้แม้ตอนคุณปิดเกม โดยไม่มีอะไรตายหรือหายไปครับ"
    };
  }

  function loadState() {
    var def = createDefaultState();
    var saved = safeRead();
    if (!saved || typeof saved !== "object") return def;
    var s = Object.assign({}, def, saved);
    s.animals = Object.assign({}, def.animals, saved.animals || {});
    s.pantry = Object.assign({}, def.pantry, saved.pantry || {});
    s.trap = Object.assign({}, def.trap, saved.trap || {});
    s.fishing = Object.assign({}, def.fishing, saved.fishing || {});
    s.cookedMeals = Array.isArray(saved.cookedMeals) ? saved.cookedMeals : [];
    return s;
  }

  var state = loadState();
  var fishTimer = null;

  function saveState() {
    return safeWrite(state);
  }

  function getHub() {
    return typeof window !== "undefined" ? window.ThaiHistoryPlayerHub : null;
  }

  function getSFX() {
    return typeof window !== "undefined" ? window.ThaiHistoryCombatSFX : null;
  }

  function announce(msg, priority) {
    if (typeof window !== "undefined" && typeof window.announceScreenReader === "function") {
      window.announceScreenReader(msg, priority || "polite", { force: true });
    }
  }

  function applyOfflineCatchUp(nowMs) {
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var elapsedMin = Math.max(0, Math.floor((now - (state.lastTickMs || now)) / 60000));
    if (elapsedMin <= 0) return { elapsedMin: 0, summary: state.lastCatchUpNote };

    var notes = [];
    Object.keys(ANIMALS).forEach(function (aid) {
      var a = ANIMALS[aid];
      var slot = state.animals[aid];
      if (slot && slot.owned > 0) {
        var cycles = Math.min(8, Math.floor(elapsedMin / a.cycleMinutes));
        if (cycles > 0) {
          var mult = slot.favFed ? 2 : 1;
          var gained = cycles * slot.owned * mult;
          slot.readyCount = Math.min(30, (slot.readyCount || 0) + gained);
          if (slot.favFed) slot.favFed = false;
          notes.push(a.name + " ออก" + a.productName + "เพิ่ม +" + gained);
        }
      }
    });

    if (state.trap.active && state.trap.setAtMs > 0) {
      var trapMin = Math.floor((now - state.trap.setAtMs) / 60000);
      if (trapMin >= 5) {
        var loot = Math.min(5, Math.floor(trapMin / 5));
        state.trap.readyLoot = Math.min(10, (state.trap.readyLoot || 0) + loot);
        state.trap.setAtMs = now;
        notes.push("กับดักในป่าเก็บของป่าได้ +" + loot + " ชุด");
      }
    }

    state.lastTickMs = now;
    if (notes.length > 0) {
      state.lastCatchUpNote = "ยินดีต้อนรับกลับมา! ระหว่างที่คุณไม่อยู่ (" + elapsedMin + " นาที): " + notes.join(", ") + " (ไม่มีสัตว์หรือพืชใดตายครับ)";
    }
    saveState();
    return { elapsedMin: elapsedMin, summary: state.lastCatchUpNote };
  }

  function buyAnimal(animalId) {
    var a = ANIMALS[animalId];
    if (!a) return { ok: false, msg: "ไม่พบชนิดสัตว์นี้" };
    var hub = getHub();
    if (hub && typeof hub.getProfile === "function") {
      var prof = hub.getProfile();
      if (prof.gold < a.buyPrice) {
        return { ok: false, msg: "เบี้ยทองไม่พอครับ ต้องการ " + a.buyPrice + " เบี้ย (ตอนนี้มี " + prof.gold + " เบี้ย)" };
      }
      prof.gold -= a.buyPrice;
      hub.refreshQuickStatusUI();
    }
    state.animals[animalId].owned += 1;
    state.animals[animalId].readyCount += 1;
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playAnimalChime === "function") sfx.playAnimalChime();
    var msg = "รับเลี้ยง " + a.name + " เพิ่ม 1 ตัวสำเร็จ! (ตอนนี้มี " + state.animals[animalId].owned + " ตัว อาหารโปรดคือ " + a.favFeedLabel + ")";
    renderUI();
    announce(msg, "polite");
    return { ok: true, owned: state.animals[animalId].owned, msg: msg };
  }

  function feedFavorite(animalId) {
    var a = ANIMALS[animalId];
    var slot = state.animals[animalId];
    if (!a || !slot || slot.owned <= 0) {
      return { ok: false, msg: "คุณยังไม่ได้เลี้ยง " + (a ? a.name : "สัตว์ชนิดนี้") + " ครับ" };
    }
    slot.favFed = true;
    slot.readyCount += slot.owned;
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playAnimalChime === "function") sfx.playAnimalChime();
    var msg = "ให้อาหารโปรด (" + a.favFeedLabel + ") แก่ " + a.name + " แล้ว! อารมณ์ดีมาก ออกผลผลิตเพิ่มทันที +" + slot.owned + " " + a.productName;
    renderUI();
    announce(msg, "polite");
    return { ok: true, readyCount: slot.readyCount, msg: msg };
  }

  function collectAnimal(animalId) {
    var a = ANIMALS[animalId];
    var slot = state.animals[animalId];
    if (!a || !slot || slot.readyCount <= 0) {
      return { ok: false, msg: "ยังไม่มีผลผลิตพร้อมเก็บจาก " + (a ? a.name : "สัตว์นี้") + " ครับ" };
    }
    var qty = slot.readyCount;
    slot.readyCount = 0;
    state.pantry[a.productId] = (state.pantry[a.productId] || 0) + qty;
    var earn = qty * a.baseSell;
    var hub = getHub();
    if (hub && typeof hub.addReward === "function") {
      hub.addReward(earn, 4, "harvest");
    }
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playHarvestChime === "function") sfx.playHarvestChime();
    var msg = "เก็บ " + a.productName + " ได้ " + qty + " ชิ้น เข้าครัวและรับโบนัส +" + earn + " เบี้ยทอง!";
    renderUI();
    announce(msg, "polite");
    return { ok: true, qty: qty, earn: earn, msg: msg };
  }

  function castFishingLine(powerLevel) {
    var p = Math.max(1, Math.min(3, Number(powerLevel) || 1));
    if (fishTimer) { clearTimeout(fishTimer); fishTimer = null; }
    state.fishing.casting = true;
    state.fishing.biting = false;
    state.fishing.power = p;
    var powerLabel = p === 3 ? "เหวี่ยงเต็มแรง (ลุ้นปลาตำนาน)" : p === 2 ? "เหวี่ยงแรงกลาง" : "เหวี่ยงเบาๆ";
    var sfx = getSFX();
    if (sfx && typeof sfx.playFishCast === "function") sfx.playFishCast();

    var waitMs = p === 3 ? 1200 : p === 2 ? 1700 : 2200;
    if (typeof setTimeout === "function") {
      fishTimer = setTimeout(function () {
        if (!state.fishing.casting) return;
        state.fishing.biting = true;
        if (sfx && typeof sfx.playFishBite === "function") sfx.playFishBite();
        renderUI();
        announce("ปลากินเบ็ดแล้ว! กดปุ่มดึงเบ็ดขึ้นทันที!", "assertive");
      }, waitMs);
    }
    renderUI();
    var msg = powerLabel + " ลงแม่น้ำเจ้าพระยาแล้ว ตั้งใจฟังเสียงปลากินเบ็ดนะครับ...";
    announce(msg, "polite");
    return { ok: true, power: p, msg: msg };
  }

  function pullFishingLine(forceBiteForTest) {
    if (!state.fishing.casting) {
      return { ok: false, msg: "ยังไม่ได้เหวี่ยงเบ็ดครับ กดเลือกแรงเหวี่ยงเบ็ดก่อนนะ" };
    }
    if (forceBiteForTest) state.fishing.biting = true;
    if (!state.fishing.biting) {
      state.fishing.casting = false;
      if (fishTimer) { clearTimeout(fishTimer); fishTimer = null; }
      renderUI();
      var missMsg = "ดึงเบ็ดเร็วไปนิดครับ ปลายังไม่ทันฮุบเหยื่อ ลองเหวี่ยงใหม่แล้วรอฟังเสียงเตือนนะ";
      announce(missMsg, "polite");
      return { ok: false, early: true, msg: missMsg };
    }
    state.fishing.casting = false;
    state.fishing.biting = false;
    if (fishTimer) { clearTimeout(fishTimer); fishTimer = null; }

    var eligible = FISH_POOL.filter(function (f) { return f.minPower <= state.fishing.power; });
    var caught = eligible[Math.floor(Math.random() * eligible.length)] || FISH_POOL[0];
    state.pantry.fish = (state.pantry.fish || 0) + 1;
    state.fishing.totalCaught += 1;
    var hub = getHub();
    if (hub && typeof hub.addReward === "function") {
      hub.addReward(caught.price, caught.minPower * 5, "harvest");
    }
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playHarvestChime === "function") sfx.playHarvestChime();
    var msg = "ดึงเบ็ดตรงจังหวะ! ตกได้ " + caught.name + " (ระดับ" + caught.rarity + ") เก็บเข้าครัว +1 และรับ +" + caught.price + " เบี้ยทอง!";
    renderUI();
    announce(msg, "assertive");
    return { ok: true, fish: caught, msg: msg };
  }

  function cookDishWithGarnishes(recipeId, garnishIds) {
    var recipe = RECIPES[recipeId];
    if (!recipe) return { ok: false, msg: "ไม่พบสูตรอาหารนี้" };
    var neededKeys = Object.keys(recipe.ingredients);
    for (var i = 0; i < neededKeys.length; i++) {
      var k = neededKeys[i];
      var req = recipe.ingredients[k];
      if ((state.pantry[k] || 0) < req) {
        return { ok: false, msg: "วัตถุดิบไม่พอทำ " + recipe.name + " (ขาด " + k + " จำนวน " + req + ") ลองเก็บผลผลิตหรือตกปลาก่อนนะครับ" };
      }
    }
    neededKeys.forEach(function (k) { state.pantry[k] -= recipe.ingredients[k]; });

    var chosen = Array.isArray(garnishIds) ? garnishIds.slice(0, 3) : [];
    var goodMatches = 0;
    var badMatches = 0;
    var gNames = [];
    chosen.forEach(function (gid) {
      var g = GARNISHES[gid];
      if (!g) return;
      gNames.push(g.name);
      if (g.style === "both" || g.style === recipe.type) goodMatches += 1;
      else badMatches += 1;
    });

    var quality = "อร่อยมาตรฐาน";
    var mult = 1.0;
    var flavorNote = "";
    if (badMatches > 0) {
      quality = "รสชาติแปลกประหลาด";
      mult = 0.65;
      flavorNote = "โอ้โห! เอา " + gNames.join(" กับ ") + " มาใส่ใน " + recipe.name + " รสชาติชวนอึ้งมาก แต่ก็กินประทังหิวได้ขำๆ ครับ";
    } else if (goodMatches >= 2) {
      quality = "รสเลิศระดับชาววัง";
      mult = 1.8;
      flavorNote = "เข้ากันสุดๆ! กลิ่นหอมฟุ้งไปทั้งเรือนไทย มูลค่าและพลังฟื้นฟูพุ่งสูงมาก!";
    } else if (goodMatches === 1) {
      quality = "หอมกลมกล่อม";
      mult = 1.3;
      flavorNote = "เครื่องเคียงช่วยชูรสได้ดีเยี่ยมเลยครับ";
    }

    var sellValue = Math.round(recipe.basePrice * mult);
    var hub = getHub();
    if (hub && typeof hub.addReward === "function") {
      hub.addReward(sellValue, goodMatches >= 2 ? 15 : 5, "harvest");
      if (badMatches === 0 && typeof hub.grantConsumable === "function") {
        hub.grantConsumable("herb_potion", 1);
      }
    }
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playCookingSizzle === "function") sfx.playCookingSizzle();
    var msg =
      "ปรุง " + recipe.name + (gNames.length ? " โรยหน้าด้วย " + gNames.join(", ") : "") +
      " เสร็จแล้ว! ระดับ: " + quality + " (+" + sellValue + " เบี้ยทอง" +
      (badMatches === 0 ? " และส่งเป็นเสบียงฟื้นพลัง +1 เข้าคลังทัพ!" : "") + ") " + flavorNote;
    renderUI();
    announce(msg, "assertive");
    return { ok: true, quality: quality, sellValue: sellValue, badMatches: badMatches, msg: msg };
  }

  function exploreForest() {
    var roll = Math.random();
    var msg = "";
    var hub = getHub();
    if (roll < 0.35) {
      state.pantry.wild_herb += 1;
      if (hub && typeof hub.grantConsumable === "function") hub.grantConsumable("herb_potion", 1);
      msg = "เดินสำรวจป่าไทยพบสมุนไพรหายาก! ได้รับสมุนไพรป่า +1 และยาฟื้นพลังเข้าคลังทัพ +1 ขวด";
    } else if (roll < 0.7) {
      state.pantry.honey += 1;
      msg = "พบรังผึ้งป่าบนต้นไม้ใหญ่! เก็บน้ำผึ้งป่าแท้ +1 เข้าครัวเรียบร้อย";
    } else {
      state.pantry.river_ore += 1;
      if (hub && typeof hub.addReward === "function") hub.addReward(65, 10, "harvest");
      msg = "ทุบหินริมลำธารพบแร่เหล็กน้ำพี้ชั้นดี! ขายให้ช่างตีเหล็กได้ +65 เบี้ยทอง";
    }
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playHarvestChime === "function") sfx.playHarvestChime();
    renderUI();
    announce(msg, "polite");
    return { ok: true, msg: msg };
  }

  function setOrCollectTrap() {
    if (!state.trap.active) {
      state.trap.active = true;
      state.trap.setAtMs = Date.now();
      state.trap.readyLoot = 1; // give 1 starter find so player can test immediately
      saveState();
      var msg = "วางกับดักหาของป่าเรียบร้อย! กับดักจะทำงานให้แม้ตอนคุณปิดเกม กลับมาเก็บเมื่อไหร่ก็ได้ครับ";
      renderUI();
      announce(msg, "polite");
      return { ok: true, action: "set", msg: msg };
    }
    var loot = state.trap.readyLoot || 0;
    if (loot <= 0) {
      return { ok: false, msg: "กับดักกำลังทำงานอยู่ครับ รอสักครู่หรือไปลุยศึกก่อนแล้วค่อยกลับมาเก็บนะ" };
    }
    state.trap.readyLoot = 0;
    state.trap.setAtMs = Date.now();
    state.pantry.fish += loot;
    state.pantry.wild_herb += loot;
    var earn = loot * 40;
    var hub = getHub();
    if (hub && typeof hub.addReward === "function") hub.addReward(earn, 5, "harvest");
    saveState();
    var sfx = getSFX();
    if (sfx && typeof sfx.playHarvestChime === "function") sfx.playHarvestChime();
    var msg2 = "เก็บของจากกับดักป่าได้ " + loot + " ชุด (ปลา +" + loot + ", สมุนไพรป่า +" + loot + ", +" + earn + " เบี้ยทอง)! กับดักยังคงตั้งทำงานต่อให้อัตโนมัติ";
    renderUI();
    announce(msg2, "polite");
    return { ok: true, action: "collect", loot: loot, msg: msg2 };
  }

  function renderUI() {
    if (typeof document === "undefined") return;
    var catchEl = document.getElementById("homestead-catchup-text");
    if (catchEl) catchEl.textContent = state.lastCatchUpNote;

    var pantryEl = document.getElementById("homestead-pantry-text");
    if (pantryEl) {
      pantryEl.textContent =
        "วัตถุดิบในครัว: ไข่ไก่ " + state.pantry.egg +
        " | น้ำผึ้งป่า " + state.pantry.honey +
        " | ปลาแม่น้ำ " + state.pantry.fish +
        " | เส้นไหมทอง " + state.pantry.silk +
        " | สมุนไพรป่า " + state.pantry.wild_herb +
        " | แร่เหล็กน้ำพี้ " + state.pantry.river_ore;
    }

    var fishEl = document.getElementById("homestead-fish-status");
    if (fishEl) {
      fishEl.textContent = state.fishing.biting
        ? "ปลากินเบ็ดแล้ว! กดปุ่มดึงเบ็ดขึ้นทันที!"
        : state.fishing.casting
          ? "เบ็ดอยู่ในน้ำแล้ว รอฟังเสียงปลากินเบ็ด..."
          : "ตกปลาสะสมแล้ว " + state.fishing.totalCaught + " ตัว เลือกแรงเหวี่ยงเบ็ดเพื่อเริ่มตกปลา";
    }

    var animalBox = document.getElementById("homestead-animal-list");
    if (animalBox) {
      animalBox.innerHTML = "";
      Object.keys(ANIMALS).forEach(function (aid) {
        var a = ANIMALS[aid];
        var slot = state.animals[aid];
        var card = document.createElement("div");
        card.className = "scene-box";
        card.style.marginBottom = "8px";
        card.innerHTML =
          "<p style='margin:0 0 6px 0; font-weight:700;'>" + a.name + " (เลี้ยงไว้ " + slot.owned + " ตัว | ผลผลิตพร้อมเก็บ: " + slot.readyCount + " " + a.productName + ")</p>" +
          "<p class='muted' style='margin:0 0 6px 0;'>อาหารโปรด: " + a.favFeedLabel + " | ราคาซื้อเพิ่ม: " + a.buyPrice + " เบี้ย</p>";
        var grp = document.createElement("div");
        grp.className = "btn-group";

        var bBuy = document.createElement("button");
        bBuy.type = "button"; bBuy.className = "btn"; bBuy.textContent = "ซื้อเพิ่ม (" + a.buyPrice + " เบี้ย)";
        bBuy.addEventListener("click", function () { var r = buyAnimal(aid); if (!r.ok) announce(r.msg, "polite"); });

        var bFeed = document.createElement("button");
        bFeed.type = "button"; bFeed.className = "btn"; bFeed.textContent = "ให้อาหารโปรด (" + a.favFeedLabel + ")";
        bFeed.addEventListener("click", function () { var r = feedFavorite(aid); if (!r.ok) announce(r.msg, "polite"); });

        var bCol = document.createElement("button");
        bCol.type = "button"; bCol.className = "btn btn-primary"; bCol.textContent = "เก็บผลผลิต (" + slot.readyCount + ")";
        bCol.addEventListener("click", function () { var r = collectAnimal(aid); if (!r.ok) announce(r.msg, "polite"); });

        grp.appendChild(bBuy); grp.appendChild(bFeed); grp.appendChild(bCol);
        card.appendChild(grp);
        animalBox.appendChild(card);
      });
    }
  }

  function openHomesteadScreen() {
    applyOfflineCatchUp();
    if (typeof window !== "undefined" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-homestead-life");
    }
    renderUI();
    announce("เปิดเรือนไทยพอเพียง เลี้ยงสัตว์ ตกปลาริมน้ำ ครัวไทย และเดินป่าแล้วครับ " + state.lastCatchUpNote, "polite");
  }

  function bindUI() {
    if (typeof document === "undefined") return;
    var bind = function (id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };
    bind("btn-quick-homestead", openHomesteadScreen);
    bind("btn-open-homestead-life", openHomesteadScreen);
    bind("btn-fish-cast-1", function () { castFishingLine(1); });
    bind("btn-fish-cast-2", function () { castFishingLine(2); });
    bind("btn-fish-cast-3", function () { castFishingLine(3); });
    bind("btn-fish-pull", function () { pullFishingLine(false); });
    bind("btn-forest-explore", function () { exploreForest(); });
    bind("btn-forest-trap", function () { setOrCollectTrap(); });
    bind("btn-kitchen-cook", function () {
      var rSel = document.getElementById("kitchen-recipe-select");
      var g1 = document.getElementById("kitchen-garnish-1");
      var g2 = document.getElementById("kitchen-garnish-2");
      var garnishes = [];
      if (g1 && g1.value) garnishes.push(g1.value);
      if (g2 && g2.value && g2.value !== (g1 ? g1.value : "")) garnishes.push(g2.value);
      var res = cookDishWithGarnishes(rSel ? rSel.value : "fish_curry", garnishes);
      var out = document.getElementById("kitchen-result-text");
      if (out) out.textContent = res.msg;
      if (!res.ok) announce(res.msg, "polite");
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindUI);
    } else {
      bindUI();
    }
  }

  var api = {
    version: LIFE_VERSION,
    ANIMALS: ANIMALS,
    FISH_POOL: FISH_POOL,
    RECIPES: RECIPES,
    GARNISHES: GARNISHES,
    getState: function () { return state; },
    resetState: function () { state = createDefaultState(); saveState(); return state; },
    applyOfflineCatchUp: applyOfflineCatchUp,
    buyAnimal: buyAnimal,
    feedFavorite: feedFavorite,
    collectAnimal: collectAnimal,
    castFishingLine: castFishingLine,
    pullFishingLine: pullFishingLine,
    cookDishWithGarnishes: cookDishWithGarnishes,
    exploreForest: exploreForest,
    setOrCollectTrap: setOrCollectTrap,
    openHomesteadScreen: openHomesteadScreen
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryHomestead = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
