/* THAI HISTORY – LIFE THROUGH TIME (v30.0.0)
 * Thai Historical River Fishing, Fish Codex & Accessible Tension/Reel Engine
 * - 100% Clean-Room Original Code | 100% Free-to-Play (Zero Pay-to-Win)
 * - 4 Thai Historical Fishing Spots (Sukhothai, Ayutthaya, Thonburi, Rattanakosin)
 * - 12 Authentic Thai Fish Codex (สมุดสะสมปลาประวัติศาสตร์ไทย 0/12)
 * - Interactive Cast / Tension / Reel / Pull / Relax / Status loop
 * - Full VoiceOver (iOS/macOS), TalkBack (Android), NVDA/JAWS (Windows) parity
 * - Seamless Economy Integration with Homestead (/sellall) & Cloud Sync (th_thai_fishing_v29)
 */
(function (root) {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_thai_fishing_v29";

  // ===== 1. ESCAPING & SAFE HELPERS =====
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeReadStorage(key) {
    try {
      if (root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.safeGetItem === "function") {
        return root.ThaiHistoryPlatform.safeGetItem(key);
      }
      return root.localStorage ? root.localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeWriteStorage(key, val) {
    try {
      if (root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.safeSetItem === "function") {
        return root.ThaiHistoryPlatform.safeSetItem(key, val);
      }
      if (root.localStorage) root.localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function announceResult(msg) {
    if (root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.announceResult === "function") {
      root.ThaiHistoryPlatform.announceResult(msg);
      return;
    }
    if (typeof root.announce === "function") {
      root.announce(msg, "assertive");
    }
  }

  function announceAlert(msg) {
    if (root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.announceAlert === "function") {
      root.ThaiHistoryPlatform.announceAlert(msg);
      return;
    }
    if (typeof root.announce === "function") {
      root.announce(msg, "assertive");
    }
  }

  function announcePolite(msg) {
    if (typeof root.announce === "function") {
      root.announce(msg, "polite");
    }
  }

  function playSfx(name) {
    try {
      if (root.ThaiHistoryRealAudio && typeof root.ThaiHistoryRealAudio.play === "function") {
        root.ThaiHistoryRealAudio.play(name);
      } else if (root.ThaiHistoryAudio && typeof root.ThaiHistoryAudio.playSfx === "function") {
        root.ThaiHistoryAudio.playSfx(name);
      }
    } catch (_) {}
  }

  // ===== 2. SHARED GOLD WALLET INTEGRATION =====
  function getGold() {
    try {
      if (root.ThaiHistoryHomestead && typeof root.ThaiHistoryHomestead.getGold === "function") {
        return root.ThaiHistoryHomestead.getGold();
      }
      if (root.ThaiHistoryRoyalEconomy && typeof root.ThaiHistoryRoyalEconomy.getGold === "function") {
        return root.ThaiHistoryRoyalEconomy.getGold();
      }
      if (root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw && typeof lw.gold === "number") return lw.gold;
      }
    } catch (_) {}
    return state.fallbackGold;
  }

  function addGold(delta) {
    var amount = Math.floor(Number(delta) || 0);
    if (!amount) return getGold();
    try {
      if (root.ThaiHistoryHomestead && typeof root.ThaiHistoryHomestead.addGold === "function") {
        return root.ThaiHistoryHomestead.addGold(amount);
      }
      if (root.ThaiHistoryRoyalEconomy && typeof root.ThaiHistoryRoyalEconomy.addGold === "function") {
        return root.ThaiHistoryRoyalEconomy.addGold(amount);
      }
      if (root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw) {
          lw.gold = Math.max(0, (Number(lw.gold) || 0) + amount);
          if (typeof root.ThaiHistoryLivingWorld.saveState === "function") root.ThaiHistoryLivingWorld.saveState();
          return lw.gold;
        }
      }
    } catch (_) {}
    state.fallbackGold = Math.max(0, state.fallbackGold + amount);
    saveState();
    return state.fallbackGold;
  }

  // ===== 3. STATIC GAME DATA (4 SPOTS, 12 FISH, 4 RODS, 4 LINES, 4 BAITS) =====
  var FISHING_SPOTS = [
    {
      id: "sukhothai_pier",
      name: "ท่าเรือไม้สุโขทัย",
      era: "ยุคสุโขทัย",
      desc: "น้ำจืดใสไหลเย็นริมแม่น้ำยม เหมาะสำหรับเริ่มต้นฝึกตกปลา",
      unlockCost: 0,
      unlockCaught: 0,
      fishIds: ["tapian", "chon", "duk", "krai", "salid"]
    },
    {
      id: "ayutthaya_bend",
      name: "คุ้งน้ำเจ้าพระยาอยุธยา",
      era: "ยุคอยุธยา",
      desc: "วังน้ำวนหน้าเกาะเมืองอยุธยา อุดมด้วยปลาแม่น้ำขนาดใหญ่",
      unlockCost: 120,
      unlockCaught: 3,
      fishIds: ["tapian", "krai", "salid", "nueaon", "yisok", "thepha"]
    },
    {
      id: "thonburi_canal",
      name: "คลองบางกอกน้อยธนบุรี",
      era: "ยุคธนบุรี",
      desc: "ลำคลองสวนผลไม้เชื่อมต่อน้ำจืดและน้ำกร่อย มีปลาชุกชุม",
      unlockCost: 240,
      unlockCaught: 6,
      fishIds: ["chon", "duk", "platu", "salid", "kapong", "nueaon"]
    },
    {
      id: "rattanakosin_estuary",
      name: "ปากน้ำอ่าวไทยรัตนโกสินทร์",
      era: "ยุครัตนโกสินทร์",
      desc: "ปากแม่น้ำเจ้าพระยาเชื่อมทะเล แหล่งรวมปลาหายากและปลาระดับตำนาน",
      unlockCost: 400,
      unlockCaught: 10,
      fishIds: ["platu", "kapong", "nueaon", "buk", "yisok", "thepha", "kraben"]
    }
  ];

  var THAI_FISH_CODEX = {
    tapian: { id: "tapian", name: "ปลาตะเพียนขาว", rarity: "ธรรมดา", tier: 1, sellPrice: 25, hungerRestore: 18, baseTension: 14, minKg: 0.4, maxKg: 1.5, lore: "ปลาน้ำจืดคู่ครัวไทย นิยมสานปลาตะเพียนใบลานแขวนเปลเด็ก" },
    chon:   { id: "chon",   name: "ปลาช่อนนา", rarity: "ธรรมดา", tier: 1, sellPrice: 35, hungerRestore: 22, baseTension: 18, minKg: 0.6, maxKg: 2.2, lore: "ปลาพื้นบ้านรสหวาน นิยมทำแกงส้มและปลาช่อนเผาเกลือ" },
    duk:    { id: "duk",    name: "ปลาดุกอุย", rarity: "ธรรมดา", tier: 1, sellPrice: 30, hungerRestore: 20, baseTension: 16, minKg: 0.5, maxKg: 1.8, lore: "ปลาดุกเนื้อเหลืองหอมมัน นิยมย่างกินกับน้ำปลาหวานสะเดา" },
    krai:   { id: "krai",   name: "ปลากรายเจ้าพระยา", rarity: "ปานกลาง", tier: 2, sellPrice: 55, hungerRestore: 26, baseTension: 24, minKg: 1.2, maxKg: 4.0, lore: "ปลารูปร่างแบนเงินแวววาว ขึ้นชื่อเรื่องเนื้อเหนียวนุ่มทำทอดมันปลากราย" },
    platu:  { id: "platu",  name: "ปลาทูแม่กลองหน้างอคอหัก", rarity: "ปานกลาง", tier: 2, sellPrice: 60, hungerRestore: 28, baseTension: 22, minKg: 0.2, maxKg: 0.6, lore: "ปลาทูอ่าวไทยเนื้อแน่นมัน คู่สำรับน้ำพริกกะปิมาแต่โบราณ" },
    salid:  { id: "salid",  name: "ปลาสลิดบางบ่อ", rarity: "ปานกลาง", tier: 2, sellPrice: 50, hungerRestore: 25, baseTension: 20, minKg: 0.3, maxKg: 0.9, lore: "ปลาลุ่มน้ำภาคกลาง นิยมทำปลาสลิดแดดเดียวทอดกรอบ" },
    kapong: { id: "kapong", name: "ปลากะพงขาวปากน้ำ", rarity: "หายาก", tier: 3, sellPrice: 95, hungerRestore: 34, baseTension: 30, minKg: 2.0, maxKg: 7.5, lore: "ปลานักล่าสองน้ำที่แรงดึงดีเยี่ยม เนื้อขาวหวานเป็นที่ต้องการของตลาด" },
    nueaon: { id: "nueaon", name: "ปลาเนื้ออ่อนแม่น้ำ", rarity: "หายาก", tier: 3, sellPrice: 110, hungerRestore: 32, baseTension: 28, minKg: 0.8, maxKg: 2.8, lore: "ปลาเนื้อเนียนละเอียดไม่มีเกล็ด นิยมทำฉู่ฉี่และทอดกระเทียม" },
    buk:    { id: "buk",    name: "ปลาบึกยักษ์ลุ่มน้ำโขง", rarity: "ตำนาน", tier: 4, sellPrice: 220, hungerRestore: 48, baseTension: 40, minKg: 25.0, maxKg: 120.0, lore: "ราชาปลาน้ำจืดไร้เกล็ดขนาดมหึมาแห่งสุวรรณภูมิ" },
    yisok:  { id: "yisok",  name: "ปลายี่สกไทยทองคำ", rarity: "ตำนาน", tier: 4, sellPrice: 185, hungerRestore: 42, baseTension: 36, minKg: 4.0, maxKg: 18.0, lore: "ปลาแม่น้ำเกล็ดสีทองแดงงามสง่า มีพละกำลังดึงสายสูงมาก" },
    thepha: { id: "thepha", name: "ปลาเทพาเจ้าพระยา", rarity: "ตำนาน", tier: 4, sellPrice: 200, hungerRestore: 44, baseTension: 38, minKg: 8.0, maxKg: 35.0, lore: "ปลาแม่น้ำหายากแห่งลุ่มน้ำเจ้าพระยาในประวัติศาสตร์" },
    kraben: { id: "kraben", name: "ปลากระเบนราหูน้ำจืด", rarity: "ตำนาน", tier: 4, sellPrice: 260, hungerRestore: 50, baseTension: 44, minKg: 30.0, maxKg: 180.0, lore: "ยักษ์ใหญ่ใต้ท้องน้ำเจ้าพระยา ต้องใช้ทักษะผ่อนสายและรอกอย่างใจเย็น" }
  };

  var FISH_ORDER = Object.keys(THAI_FISH_CODEX);

  var ROD_TIERS = [
    { level: 1, id: "rod_bamboo", name: "คันเบ็ดไม้ไผ่", cost: 0, reelBonus: 1.0, tensionReduce: 0 },
    { level: 2, id: "rod_teak",   name: "คันเบ็ดไม้สักทอง", cost: 180, reelBonus: 1.25, tensionReduce: 3 },
    { level: 3, id: "rod_royal",  name: "คันเบ็ดช่างหลวง", cost: 420, reelBonus: 1.5, tensionReduce: 6 },
    { level: 4, id: "rod_gold",   name: "คันเบ็ดทองคำโบราณ", cost: 850, reelBonus: 1.8, tensionReduce: 10 }
  ];

  var LINE_TIERS = [
    { level: 1, id: "line_hemp",     name: "สายป่านธรรมชาติ", cost: 0, tensionScale: 1.0 },
    { level: 2, id: "line_silk",     name: "สายไหมไทยเหนียว", cost: 150, tensionScale: 0.85 },
    { level: 3, id: "line_sinew",    name: "สายเอ็นถักโบราณ", cost: 350, tensionScale: 0.72 },
    { level: 4, id: "line_goldsilk", name: "สายไหมทองคำ", cost: 720, tensionScale: 0.58 }
  ];

  var BAITS = {
    bait_worm:   { id: "bait_worm",   name: "เหยื่อไส้เดือน", cost: 5, rarityBoost: 0, desc: "เหยื่อพื้นฐาน ราคาประหยัด ใช้ตกปลาได้ทุกชนิด" },
    bait_bran:   { id: "bait_bran",   name: "เหยื่อรำข้าวหอม", cost: 12, rarityBoost: 1, desc: "กลิ่นหอมกระจายใต้น้ำ เพิ่มโอกาสเจอปลาระดับปานกลาง" },
    bait_shrimp: { id: "bait_shrimp", name: "เหยื่อกุ้งฝอยสด", cost: 25, rarityBoost: 2, desc: "เหยื่อโปรดของปลานักล่า เพิ่มโอกาสเจอปลาหายาก" },
    bait_herb:   { id: "bait_herb",   name: "เหยื่อสมุนไพรสูตรโบราณ", cost: 45, rarityBoost: 3, desc: "สูตรลับลุ่มน้ำ เพิ่มโอกาสเจอปลาระดับตำนาน" }
  };

  var WEATHER_TYPES = [
    { id: "clear", name: "ฟ้าโปร่งน้ำใส", biteBonus: 1.0 },
    { id: "breeze", name: "ลมพัดเย็นสบาย", biteBonus: 1.1 },
    { id: "drizzle", name: "ฝนโปรยปรายปลาขึ้นน้ำ", biteBonus: 1.2 }
  ];

  var TIME_PHASES = ["ช่วงเช้าตรู่", "ช่วงสาย", "ช่วงบ่าย", "ช่วงเย็นพลบค่ำ"];

  // ===== 4. PERSISTENT STATE =====
  function createDefaultState() {
    return {
      version: VERSION,
      spotId: "sukhothai_pier",
      unlockedSpots: ["sukhothai_pier"],
      rodLevel: 1,
      lineLevel: 1,
      selectedBait: "bait_worm",
      baits: { bait_worm: 10, bait_bran: 2, bait_shrimp: 0, bait_herb: 0 },
      fishBag: {},
      codex: {},
      codexCompleteRewarded: false,
      totalCaught: 0,
      totalSoldGold: 0,
      stamina: 100,
      fallbackGold: 200
    };
  }

  var state = createDefaultState();

  // Transient active fishing session
  var session = {
    active: false,
    fishId: null,
    fishWeightKg: 0,
    tension: 0,
    reelProgress: 0,
    fishStamina: 100,
    pullLevel: 2, // 1=เบา, 2=ปานกลาง, 3=แรง
    weather: WEATHER_TYPES[0],
    timePhase: TIME_PHASES[0],
    lastActionMsg: "พร้อมเหวี่ยงเบ็ด กดปุ่มเหวี่ยงเบ็ดหรือกด Spacebar เพื่อเริ่มตกปลาครับ"
  };

  function loadState() {
    var raw = safeReadStorage(STORAGE_KEY);
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        var def = createDefaultState();
        state = Object.assign(def, parsed);
        if (!Array.isArray(state.unlockedSpots) || state.unlockedSpots.indexOf("sukhothai_pier") < 0) {
          state.unlockedSpots = ["sukhothai_pier"];
        }
        if (!state.baits || typeof state.baits !== "object") state.baits = def.baits;
        if (!state.fishBag || typeof state.fishBag !== "object") state.fishBag = {};
        if (!state.codex || typeof state.codex !== "object") state.codex = {};
        state.rodLevel = Math.max(1, Math.min(ROD_TIERS.length, Math.floor(Number(state.rodLevel) || 1)));
        state.lineLevel = Math.max(1, Math.min(LINE_TIERS.length, Math.floor(Number(state.lineLevel) || 1)));
        state.stamina = Math.max(0, Math.min(100, Math.floor(Number(state.stamina) || 100)));
      }
    } catch (_) {}
  }

  var __lastFishSyncTs = 0;
  function saveState() {
    state.version = VERSION;
    safeWriteStorage(STORAGE_KEY, JSON.stringify(state));
    try {
      if (root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        root.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
      if (root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.syncOnlineEvent === "function") {
        var now = Date.now();
        if (now - __lastFishSyncTs >= 8000) {
          __lastFishSyncTs = now;
          var codexN = Object.keys(state.codex || {}).length;
          root.ThaiHistoryOnline.syncOnlineEvent({
            presence: { era: state.spotId || "chao_phraya", room: "pier", activity: "fishing" },
            leaderboardPoints: codexN * 100 + (state.totalCaught || 0) * 10
          });
        }
      }
    } catch (_) {}
  }

  loadState();

  // ===== 5. CORE FISHING MECHANICS =====
  function getSpot(spotId) {
    var id = spotId || state.spotId;
    for (var i = 0; i < FISHING_SPOTS.length; i++) {
      if (FISHING_SPOTS[i].id === id) return FISHING_SPOTS[i];
    }
    return FISHING_SPOTS[0];
  }

  function getRod() {
    return ROD_TIERS[Math.max(0, Math.min(ROD_TIERS.length - 1, state.rodLevel - 1))];
  }

  function getLine() {
    return LINE_TIERS[Math.max(0, Math.min(LINE_TIERS.length - 1, state.lineLevel - 1))];
  }

  function getCodexCount() {
    return Object.keys(state.codex).filter(function (k) { return !!THAI_FISH_CODEX[k]; }).length;
  }

  function selectSpot(spotId) {
    var spot = getSpot(spotId);
    if (state.unlockedSpots.indexOf(spot.id) < 0) {
      if (state.totalCaught >= spot.unlockCaught) {
        state.unlockedSpots.push(spot.id);
      } else if (getGold() >= spot.unlockCost) {
        addGold(-spot.unlockCost);
        state.unlockedSpots.push(spot.id);
      } else {
        var lockMsg = "ยังไม่ปลดล็อก " + spot.name + " ต้องตกปลาครบ " + spot.unlockCaught + " ตัว หรือใช้ " + spot.unlockCost + " เหรียญครับ";
        announceAlert(lockMsg);
        return { ok: false, message: lockMsg };
      }
    }
    state.spotId = spot.id;
    session.active = false;
    session.tension = 0;
    session.reelProgress = 0;
    saveState();
    var msg = "ย้ายจุดตกปลามาที่ " + spot.name + " (" + spot.era + ") แล้วครับ";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, spot: spot, message: msg };
  }

  function selectBait(baitId) {
    if (!BAITS[baitId]) return { ok: false, message: "ไม่พบชนิดเหยื่อที่เลือกครับ" };
    state.selectedBait = baitId;
    saveState();
    var msg = "เปลี่ยนเหยื่อเป็น " + BAITS[baitId].name + " (คงเหลือ " + (state.baits[baitId] || 0) + " ชิ้น)";
    session.lastActionMsg = msg;
    announcePolite(msg);
    return { ok: true, message: msg };
  }

  function buyBait(baitId, qty) {
    var bait = BAITS[baitId];
    var count = Math.max(1, Math.floor(Number(qty) || 5));
    if (!bait) return { ok: false, message: "ไม่พบเหยื่อนี้ในร้านครับ" };
    var totalCost = bait.cost * count;
    if (getGold() < totalCost) {
      var noGold = "เหรียญไม่พอซื้อ " + bait.name + " " + count + " ชิ้น (ต้องใช้ " + totalCost + " เหรียญ คงเหลือ " + getGold() + " เหรียญ)";
      announceAlert(noGold);
      return { ok: false, message: noGold };
    }
    addGold(-totalCost);
    state.baits[baitId] = (state.baits[baitId] || 0) + count;
    state.selectedBait = baitId;
    saveState();
    playSfx("coins");
    var msg = "ซื้อ " + bait.name + " จำนวน " + count + " ชิ้น จ่าย " + totalCost + " เหรียญ (คงเหลือ " + state.baits[baitId] + " ชิ้น)";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, message: msg };
  }

  function upgradeRod() {
    if (state.rodLevel >= ROD_TIERS.length) {
      var maxMsg = "คันเบ็ดของคุณอยู่ที่ระดับสูงสุดแล้ว (" + getRod().name + ")";
      announcePolite(maxMsg);
      return { ok: false, message: maxMsg };
    }
    var nextRod = ROD_TIERS[state.rodLevel];
    if (getGold() < nextRod.cost) {
      var noGold = "เหรียญไม่พออัปเกรดเป็น " + nextRod.name + " (ต้องใช้ " + nextRod.cost + " เหรียญ คงเหลือ " + getGold() + " เหรียญ)";
      announceAlert(noGold);
      return { ok: false, message: noGold };
    }
    addGold(-nextRod.cost);
    state.rodLevel = nextRod.level;
    saveState();
    playSfx("bell_temple");
    var msg = "อัปเกรดคันเบ็ดสำเร็จ! ได้รับ " + nextRod.name + " ระดับ " + nextRod.level + " แล้วครับ";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, rod: nextRod, message: msg };
  }

  function upgradeLine() {
    if (state.lineLevel >= LINE_TIERS.length) {
      var maxMsg = "สายเบ็ดของคุณอยู่ที่ระดับสูงสุดแล้ว (" + getLine().name + ")";
      announcePolite(maxMsg);
      return { ok: false, message: maxMsg };
    }
    var nextLine = LINE_TIERS[state.lineLevel];
    if (getGold() < nextLine.cost) {
      var noGold = "เหรียญไม่พออัปเกรดเป็น " + nextLine.name + " (ต้องใช้ " + nextLine.cost + " เหรียญ คงเหลือ " + getGold() + " เหรียญ)";
      announceAlert(noGold);
      return { ok: false, message: noGold };
    }
    addGold(-nextLine.cost);
    state.lineLevel = nextLine.level;
    saveState();
    playSfx("bell_temple");
    var msg = "อัปเกรดสายเบ็ดสำเร็จ! ได้รับ " + nextLine.name + " ระดับ " + nextLine.level + " ทนแรงดึงได้ดีขึ้นครับ";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, line: nextLine, message: msg };
  }

  function pickFishForCast(spot, bait) {
    var pool = spot.fishIds.map(function (id) { return THAI_FISH_CODEX[id]; }).filter(Boolean);
    var boost = bait ? bait.rarityBoost : 0;
    var weighted = [];
    pool.forEach(function (f) {
      var weight = f.tier === 1 ? 45 : (f.tier === 2 ? 28 + boost * 8 : (f.tier === 3 ? 14 + boost * 10 : 6 + boost * 9));
      for (var w = 0; w < Math.max(1, Math.round(weight)); w++) weighted.push(f);
    });
    return weighted[Math.floor(Math.random() * weighted.length)] || pool[0];
  }

  function playFishSfx(k) { try { if (root.THRealAudio && typeof root.THRealAudio.playRealSfx === 'function') root.THRealAudio.playRealSfx(k, { volume: 0.8 }); } catch (_) {} }
  function castLine(forcedFishId) {
    if (session.active) {
      var busyMsg = "ปลากำลังกินเบ็ดอยู่แล้วครับ! กด R เพื่อหมุนรอก หรือกดลูกศรขึ้นลงเพื่อปรับแรงดึง";
      announcePolite(busyMsg);
      return { ok: false, message: busyMsg };
    }
    if (state.stamina < 10) {
      var tiredMsg = "เรี่ยวแรงเหลือต่ำกว่า 10% กรุณากดพักผ่อนริมท่า (ฟรี) หรือกินปลาเพื่อเติมแรงก่อนครับ";
      announceAlert(tiredMsg);
      return { ok: false, message: tiredMsg };
    }
    var baitId = BAITS[state.selectedBait] ? state.selectedBait : "bait_worm";
    if ((state.baits[baitId] || 0) <= 0) {
      // Zero soft-lock guarantee: auto-dig 3 free earthworms if out of all baits
      baitId = "bait_worm";
      state.selectedBait = "bait_worm";
      state.baits.bait_worm = (state.baits.bait_worm || 0) + 3;
      announcePolite("เหยื่อหมดพอดี ระบบช่วยขุดไส้เดือนริมตลิ่งให้ฟรี 3 ตัวครับ");
    }
    state.baits[baitId] = Math.max(0, (state.baits[baitId] || 0) - 1);
    state.stamina = Math.max(0, state.stamina - 6);

    var spot = getSpot();
    var bait = BAITS[baitId];
    var fish = (forcedFishId && THAI_FISH_CODEX[forcedFishId]) ? THAI_FISH_CODEX[forcedFishId] : pickFishForCast(spot, bait);
    var weightKg = Number((fish.minKg + Math.random() * (fish.maxKg - fish.minKg)).toFixed(2));

    session.active = true;
    playFishSfx('fishing_cast');
    session.fishId = fish.id;
    session.fishWeightKg = weightKg;
    session.tension = Math.max(10, Math.round(fish.baseTension * 0.5 * getLine().tensionScale));
    session.reelProgress = 0;
    session.fishStamina = 100;
    session.pullLevel = 2;
    session.weather = WEATHER_TYPES[Math.floor(Math.random() * WEATHER_TYPES.length)];
    session.timePhase = TIME_PHASES[Math.floor(Math.random() * TIME_PHASES.length)];

    saveState();
    playSfx("splash");
    var msg = "เหวี่ยงเบ็ดที่ " + spot.name + " (" + session.timePhase + ", " + session.weather.name + ") ปลากินเบ็ดแล้ว! สายตึง " + session.tension + "% กด R เพื่อหมุนรอก หรือกดลูกศรลงเพื่อผ่อนแรงดึง";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, fishId: fish.id, tension: session.tension, message: msg };
  }

  function adjustPull(delta) {
    var next = Math.max(1, Math.min(3, session.pullLevel + (Number(delta) || 0)));
    session.pullLevel = next;
    var labels = { 1: "ระดับ 1 (ดึงเบา ปลอดภัย สายตึงช้า)", 2: "ระดับ 2 (ดึงปานกลาง สมดุล)", 3: "ระดับ 3 (ดึงแรง รอกไวแต่สายตึงเร็ว)" };
    var msg = "ปรับแรงดึงเป็น " + labels[next];
    session.lastActionMsg = msg;
    announcePolite(msg);
    return { ok: true, pullLevel: next, message: msg };
  }

  function relaxLine() {
    if (!session.active) {
      var idleMsg = "ยังไม่ได้เหวี่ยงเบ็ดครับ กด Spacebar เพื่อเหวี่ยงเบ็ดก่อน";
      announcePolite(idleMsg);
      return { ok: false, message: idleMsg };
    }
    session.tension = Math.max(5, session.tension - 28);
    session.reelProgress = Math.max(0, session.reelProgress - 6);
    var msg = "ผ่อนสายเบ็ดแล้ว ความตึงลดเหลือ " + session.tension + "% ระยะดึงเข้าฝั่ง " + session.reelProgress + "%";
    session.lastActionMsg = msg;
    announcePolite(msg);
    return { ok: true, tension: session.tension, reelProgress: session.reelProgress, message: msg };
  }

  function reelIn() {
    if (!session.active || !session.fishId) {
      var noFish = "ยังไม่มีปลากินเบ็ดครับ กดปุ่มเหวี่ยงเบ็ด (Space) ก่อน";
      announcePolite(noFish);
      return { ok: false, message: noFish };
    }
    var fish = THAI_FISH_CODEX[session.fishId];
    var rod = getRod();
    var line = getLine();

    var pullMult = session.pullLevel === 1 ? 0.72 : (session.pullLevel === 3 ? 1.45 : 1.05);
    var reelGain = Math.round(24 * rod.reelBonus * pullMult);
    var tensionGain = Math.max(4, Math.round((fish.baseTension * pullMult - rod.tensionReduce) * line.tensionScale));

    session.tension = Math.min(100, session.tension + tensionGain);
    state.stamina = Math.max(0, state.stamina - 3);

    // Check line snap first
    if (session.tension >= 100) {
      session.active = false;
      session.fishId = null;
      session.reelProgress = 0;
      saveState();
      playSfx("error");
      var snapMsg = "สายเบ็ดขาด! ความตึงแตะ 100% ปลาหลุดไปแล้วครับ คราวหน้าลองกดผ่อนสายหรือปรับแรงดึงลงด้วยลูกศรลงนะครับ";
      session.lastActionMsg = snapMsg;
      announceAlert(snapMsg);
      return { ok: false, snapped: true, tension: 100, message: snapMsg };
    }

    session.reelProgress = Math.min(100, session.reelProgress + reelGain);
    session.fishStamina = Math.max(0, 100 - session.reelProgress);

    // Check catch!
    if (session.reelProgress >= 100) {
      var caughtWeight = session.fishWeightKg;
      session.active = false;
      session.fishId = null;
      session.tension = 0;
      session.reelProgress = 0;

      state.fishBag[fish.id] = (state.fishBag[fish.id] || 0) + 1;
      state.totalCaught += 1;

      var isNewCodex = !state.codex[fish.id];
      if (isNewCodex) {
        state.codex[fish.id] = { count: 1, maxKg: caughtWeight, firstCaughtAt: Date.now() };
      } else {
        state.codex[fish.id].count = (state.codex[fish.id].count || 0) + 1;
        if (caughtWeight > (state.codex[fish.id].maxKg || 0)) state.codex[fish.id].maxKg = caughtWeight;
      }

      var bonusText = "";
      if (isNewCodex) {
        addGold(40);
        bonusText += " ปลดล็อกสมุดสะสมปลาสายพันธุ์ใหม่ (" + getCodexCount() + "/" + FISH_ORDER.length + ") รับโบนัส 40 เหรียญ!";
      }
      if (!state.codexCompleteRewarded && getCodexCount() >= FISH_ORDER.length) {
        state.codexCompleteRewarded = true;
        addGold(500);
        bonusText += " สะสมปลาประวัติศาสตร์ไทยครบทั้ง 12 ชนิดแล้ว! รับรางวัลใหญ่ 500 เหรียญ!";
      }

      saveState();
      playSfx("bell_temple");
      var catchMsg = "ตกได้ " + fish.name + " (" + fish.rarity + ") น้ำหนัก " + caughtWeight + " กิโลกรัม มูลค่า " + fish.sellPrice + " เหรียญ!" + bonusText;
      session.lastActionMsg = catchMsg;
      announceResult(catchMsg);
      return { ok: true, caught: true, fish: fish, weightKg: caughtWeight, isNewCodex: isNewCodex, codexCount: getCodexCount(), message: catchMsg };
    }

    saveState();
    var statusMsg = "หมุนรอกแล้ว ระยะดึงเข้าฝั่ง " + session.reelProgress + "% ความตึงสาย " + session.tension + "%";
    if (session.tension >= 80) {
      statusMsg += " เตือน! สายเบ็ดตึงมากแล้ว กดผ่อนสายหรือกดลูกศรลงทันทีครับ";
      session.lastActionMsg = statusMsg;
      announceAlert(statusMsg);
    } else {
      session.lastActionMsg = statusMsg;
      announcePolite(statusMsg);
    }
    return { ok: true, caught: false, tension: session.tension, reelProgress: session.reelProgress, message: statusMsg };
  }

  function getFishStatusText() {
    var spot = getSpot();
    var rod = getRod();
    var line = getLine();
    var bait = BAITS[state.selectedBait] || BAITS.bait_worm;
    var baitCount = state.baits[bait.id] || 0;
    var base = "จุดตกปลา: " + spot.name + " | " + rod.name + " | " + line.name + " | " + bait.name + " " + baitCount + " ชิ้น | เรี่ยวแรง " + state.stamina + "% | สมุดสะสมปลา " + getCodexCount() + "/" + FISH_ORDER.length + " ชนิด | เงิน " + getGold() + " เหรียญ";
    if (session.active) {
      base += " | กำลังสู้ปลา: ความตึงสาย " + session.tension + "% (ระดับดึง " + session.pullLevel + ") ระยะดึงเข้าฝั่ง " + session.reelProgress + "%";
    } else {
      base += " | สถานะ: พร้อมเหวี่ยงเบ็ด (กด Space)";
    }
    return base;
  }

  function restAtPier() {
    state.stamina = 100;
    saveState();
    var msg = "นั่งพักรับลมริมท่าน้ำแล้ว เรี่ยวแรงฟื้นเต็ม 100% ฟรีครับ";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, stamina: 100, message: msg };
  }

  function eatFish(fishId) {
    var fish = THAI_FISH_CODEX[fishId];
    if (!fish || (state.fishBag[fishId] || 0) <= 0) {
      var noMsg = "ไม่มีปลานี้ในกระเป๋าสำหรับทำกินครับ";
      announceAlert(noMsg);
      return { ok: false, message: noMsg };
    }
    state.fishBag[fishId] -= 1;
    if (state.fishBag[fishId] <= 0) delete state.fishBag[fishId];
    state.stamina = Math.min(100, state.stamina + 35);
    var hungerMsg = "";
    try {
      if (root.ThaiHistoryHomestead && typeof root.ThaiHistoryHomestead.getState === "function") {
        var hs = root.ThaiHistoryHomestead.getState();
        if (hs && typeof hs.hunger === "number") {
          hs.hunger = Math.min(100, hs.hunger + fish.hungerRestore);
          if (typeof root.ThaiHistoryHomestead.saveState === "function") root.ThaiHistoryHomestead.saveState();
          hungerMsg = " และความอิ่มเพิ่มเป็น " + hs.hunger + "%";
        }
      }
    } catch (_) {}
    saveState();
    var msg = "ย่างกิน " + fish.name + " สดๆ ริมน้ำ เรี่ยวแรงเพิ่มเป็น " + state.stamina + "%" + hungerMsg;
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, stamina: state.stamina, message: msg };
  }

  function listSellableFish() {
    var list = [];
    Object.keys(state.fishBag).forEach(function (id) {
      var qty = state.fishBag[id] || 0;
      if (qty > 0 && THAI_FISH_CODEX[id]) {
        list.push({
          source: "fishing",
          id: id,
          name: THAI_FISH_CODEX[id].name,
          qty: qty,
          unitPrice: THAI_FISH_CODEX[id].sellPrice
        });
      }
    });
    return list;
  }

  function sellFish(fishId, qty) {
    var fish = THAI_FISH_CODEX[fishId];
    var have = state.fishBag[fishId] || 0;
    if (!fish || have <= 0) {
      var failMsg = "ไม่พบปลานี้ในกระเป๋าครับ";
      announceAlert(failMsg);
      return { ok: false, earned: 0, message: failMsg };
    }
    var count = Math.min(have, Math.max(1, Math.floor(Number(qty) || have)));
    state.fishBag[fishId] -= count;
    if (state.fishBag[fishId] <= 0) delete state.fishBag[fishId];
    var earned = fish.sellPrice * count;
    addGold(earned);
    state.totalSoldGold += earned;
    saveState();
    playSfx("coins");
    var okMsg = "ขาย " + fish.name + " จำนวน " + count + " ตัว รับเงิน " + earned + " เหรียญ (คงเหลือ " + getGold() + " เหรียญ)";
    session.lastActionMsg = okMsg;
    announceResult(okMsg);
    return { ok: true, earned: earned, soldCount: count, gold: getGold(), message: okMsg };
  }

  function sellAllFish() {
    var items = listSellableFish();
    if (!items.length) {
      var emptyMsg = "ไม่มีปลาในกระเป๋าให้ขายครับ";
      announcePolite(emptyMsg);
      return { ok: false, earned: 0, soldCount: 0, message: emptyMsg };
    }
    var totalEarned = 0;
    var totalCount = 0;
    items.forEach(function (it) {
      var qty = state.fishBag[it.id] || 0;
      if (qty > 0) {
        delete state.fishBag[it.id];
        totalEarned += it.unitPrice * qty;
        totalCount += qty;
      }
    });
    addGold(totalEarned);
    state.totalSoldGold += totalEarned;
    saveState();
    playSfx("coins");
    var msg = "ขายปลาทั้งหมด " + totalCount + " ตัว เรียบร้อยแล้ว รับเงินรวม " + totalEarned + " เหรียญ (คงเหลือ " + getGold() + " เหรียญ)";
    session.lastActionMsg = msg;
    announceResult(msg);
    return { ok: true, earned: totalEarned, soldCount: totalCount, gold: getGold(), message: msg };
  }

  // ===== 6. SLASH COMMANDS =====
  function handleSlashCommand(rawInput) {
    if (typeof rawInput !== "string") return null;
    var cmd = rawInput.trim().toLowerCase();
    if (cmd === "/fish" || cmd === "/ตกปลา") {
      openPanel();
      return { ok: true, message: "เปิดหน้าต่างตกปลาลุ่มน้ำไทยแล้วครับ" };
    }
    if (cmd === "/fishcodex" || cmd === "/สมุดปลา") {
      openPanel();
      var summary = "สมุดสะสมปลาประวัติศาสตร์ไทย: สะสมแล้ว " + getCodexCount() + " จาก " + FISH_ORDER.length + " ชนิด (ตกได้สะสมทั้งหมด " + state.totalCaught + " ตัว)";
      announceResult(summary);
      return { ok: true, codexCount: getCodexCount(), totalSpecies: FISH_ORDER.length, message: summary };
    }
    if (cmd === "/sellfish" || cmd === "/ขายปลา") {
      return sellAllFish();
    }
    return null;
  }

  // ===== 7. ACCESSIBLE MODAL UI (WCAG 2.2 AA + VOICEOVER/NVDA/TALKBACK) =====
  var modalEl = null;

  function ensureModal() {
    if (typeof document === "undefined") return null;
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "th-fishing-modal";
    modalEl.className = "th-modal-backdrop hidden";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "th-fishing-title");
    modalEl.innerHTML =
      '<div class="th-modal-card" style="max-width:740px; max-height:90vh; overflow-y:auto;">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">' +
          '<h2 id="th-fishing-title" tabindex="-1" style="margin:0;">ตกปลาลุ่มน้ำประวัติศาสตร์ไทย และสมุดสะสมปลา (Shift+L)</h2>' +
          '<button type="button" id="th-fishing-close" class="btn" style="min-height:44px; font-size:16px;">ปิดหน้าต่าง (Esc)</button>' +
        '</div>' +
        '<p id="th-fishing-live-msg" role="status" aria-live="polite" style="font-weight:700; margin:10px 0;"></p>' +
        '<div id="th-fishing-body"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.querySelector("#th-fishing-close").addEventListener("click", closePanel);
    modalEl.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closePanel(); return; }
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.code === "Space" || e.key === " ") {
        if (tag === "button") return;
        e.preventDefault(); castLine(); renderModal();
      } else if (e.key === "r" || e.key === "R" || e.key === "พ") {
        e.preventDefault(); reelIn(); renderModal();
      } else if (e.key === "ArrowUp") {
        e.preventDefault(); adjustPull(1); renderModal();
      } else if (e.key === "ArrowDown") {
        e.preventDefault(); adjustPull(-1); renderModal();
      } else if (e.key === "e" || e.key === "E" || e.key === "ำ") {
        e.preventDefault(); relaxLine(); renderModal();
      } else if (e.key === "s" || e.key === "S" || e.key === "ห") {
        e.preventDefault(); announceResult(getFishStatusText());
      }
    });
    return modalEl;
  }

  function renderModal() {
    var m = ensureModal();
    if (!m) return;
    var spot = getSpot();
    var rod = getRod();
    var line = getLine();
    var bait = BAITS[state.selectedBait] || BAITS.bait_worm;
    var codexCount = getCodexCount();

    var liveEl = m.querySelector("#th-fishing-live-msg");
    if (liveEl) liveEl.textContent = session.lastActionMsg;

    var tensionStatus = session.tension >= 80 ? "อันตราย! ใกล้ขาด" : (session.tension >= 50 ? "ตึงปานกลาง" : "ปลอดภัย");
    var nextRod = ROD_TIERS[state.rodLevel] || null;
    var nextLine = LINE_TIERS[state.lineLevel] || null;

    var spotBtns = FISHING_SPOTS.map(function (sp) {
      var unlocked = state.unlockedSpots.indexOf(sp.id) >= 0;
      var active = sp.id === state.spotId;
      var label = sp.name + (active ? " (อยู่ที่นี่)" : (unlocked ? " (ย้ายไป)" : " (ปลดล็อก " + sp.unlockCaught + " ตัว หรือ " + sp.unlockCost + " เหรียญ)"));
      return '<button type="button" class="btn ' + (active ? "btn-primary" : "") + '" data-fish-act="spot" data-val="' + escHtml(sp.id) + '" style="min-height:44px; font-size:16px;">' + escHtml(label) + '</button>';
    }).join(" ");

    var baitBtns = Object.keys(BAITS).map(function (bid) {
      var b = BAITS[bid];
      var have = state.baits[bid] || 0;
      var sel = bid === state.selectedBait;
      return '<div style="margin:6px 0; display:flex; gap:6px; flex-wrap:wrap; align-items:center;">' +
        '<button type="button" class="btn ' + (sel ? "btn-primary" : "") + '" data-fish-act="selectBait" data-val="' + escHtml(bid) + '" style="min-height:44px; font-size:16px;">ใช้ ' + escHtml(b.name) + ' (' + have + ' ชิ้น)</button>' +
        '<button type="button" class="btn" data-fish-act="buyBait" data-val="' + escHtml(bid) + '" style="min-height:44px; font-size:16px;">ซื้อเพิ่ม 5 ชิ้น (' + (b.cost * 5) + ' เหรียญ)</button>' +
        '<span class="muted">' + escHtml(b.desc) + '</span>' +
      '</div>';
    }).join("");

    var bagItems = listSellableFish();
    var bagHtml = bagItems.length ? bagItems.map(function (it) {
      return '<li style="margin:6px 0;">' +
        '<strong>' + escHtml(it.name) + '</strong> x' + it.qty + ' (ตัวละ ' + it.unitPrice + ' เหรียญ) ' +
        '<button type="button" class="btn" data-fish-act="eatFish" data-val="' + escHtml(it.id) + '" style="min-height:44px; font-size:16px;">ย่างกินเติมแรง</button> ' +
        '<button type="button" class="btn" data-fish-act="sellFish" data-val="' + escHtml(it.id) + '" style="min-height:44px; font-size:16px;">ขายทั้งหมด (' + (it.unitPrice * it.qty) + ' เหรียญ)</button>' +
      '</li>';
    }).join("") : '<li class="muted">ยังไม่มีปลาในกระเป๋า ลองเหวี่ยงเบ็ดดูครับ</li>';

    var codexHtml = FISH_ORDER.map(function (fid) {
      var f = THAI_FISH_CODEX[fid];
      var rec = state.codex[fid];
      if (rec) {
        return '<li><strong>' + escHtml(f.name) + '</strong> (' + escHtml(f.rarity) + ') - ตกได้ ' + rec.count + ' ตัว, ใหญ่สุด ' + rec.maxKg + ' กก. | ' + escHtml(f.lore) + '</li>';
      }
      return '<li class="muted">??? (' + escHtml(f.rarity) + ') - ยังไม่ค้นพบ</li>';
    }).join("");

    var body = m.querySelector("#th-fishing-body");
    body.innerHTML =
      '<section class="card" style="padding:12px; margin:8px 0;">' +
        '<h3 style="margin-top:0;">สถานะและจุดตกปลาปัจจุบัน</h3>' +
        '<p><strong>' + escHtml(spot.name) + '</strong> (' + escHtml(spot.era) + ') - ' + escHtml(spot.desc) + '</p>' +
        '<p>เงินคงเหลือ: <strong>' + getGold() + ' เหรียญ</strong> | เรี่ยวแรง: <strong>' + state.stamina + '%</strong> | คันเบ็ด: <strong>' + escHtml(rod.name) + '</strong> | สายเบ็ด: <strong>' + escHtml(line.name) + '</strong> | เหยื่อ: <strong>' + escHtml(bait.name) + ' (' + (state.baits[bait.id] || 0) + ')</strong></p>' +
        '<div style="margin:8px 0;">' +
          '<label for="th-fish-tension-bar" style="display:block; font-weight:700;">ความตึงสายเบ็ด: ' + session.tension + '% (' + escHtml(tensionStatus) + ')</label>' +
          '<progress id="th-fish-tension-bar" max="100" value="' + session.tension + '" style="width:100%; height:18px;"></progress>' +
          '<label for="th-fish-reel-bar" style="display:block; font-weight:700; margin-top:6px;">ระยะดึงปลาเข้าฝั่ง: ' + session.reelProgress + '%</label>' +
          '<progress id="th-fish-reel-bar" max="100" value="' + session.reelProgress + '" style="width:100%; height:18px;"></progress>' +
          '<label for="th-fish-stamina-bar" style="display:block; font-weight:700; margin-top:6px;">เรี่ยวแรงนักตกปลา: ' + state.stamina + '%</label>' +
          '<progress id="th-fish-stamina-bar" max="100" value="' + state.stamina + '" style="width:100%; height:18px;"></progress>' +
        '</div>' +
        '<div class="btn-group" style="margin-top:10px;">' +
          '<button type="button" class="btn btn-primary" data-fish-act="cast" style="min-height:44px; font-size:16px;">เหวี่ยงเบ็ด (Space)</button>' +
          '<button type="button" class="btn btn-primary" data-fish-act="reel" style="min-height:44px; font-size:16px;">หมุนรอก (R)</button>' +
          '<button type="button" class="btn" data-fish-act="relax" style="min-height:44px; font-size:16px;">ผ่อนสายเบ็ด (E)</button>' +
          '<button type="button" class="btn" data-fish-act="pullUp" style="min-height:44px; font-size:16px;">เพิ่มแรงดึง (↑) [ตอนนี้อยู่ระดับ ' + session.pullLevel + ']</button>' +
          '<button type="button" class="btn" data-fish-act="pullDown" style="min-height:44px; font-size:16px;">ลดแรงดึง (↓)</button>' +
          '<button type="button" class="btn" data-fish-act="status" style="min-height:44px; font-size:16px;">ฟังสถานะปลา (S)</button>' +
          '<button type="button" class="btn" data-fish-act="rest" style="min-height:44px; font-size:16px;">พักผ่อนริมท่า (ฟรี)</button>' +
        '</div>' +
      '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;">' +
        '<h3 style="margin-top:0;">เปลี่ยนท่าน้ำประวัติศาสตร์ (4 ยุค)</h3>' +
        '<div class="btn-group">' + spotBtns + '</div>' +
      '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;">' +
        '<h3 style="margin-top:0;">อัปเกรดคันเบ็ด สายเบ็ด และซื้อเหยื่อ (ใช้เหรียญในเกม 100%)</h3>' +
        '<div class="btn-group" style="margin-bottom:8px;">' +
          (nextRod ? '<button type="button" class="btn btn-primary" data-fish-act="upgradeRod" style="min-height:44px; font-size:16px;">อัปเกรดเป็น ' + escHtml(nextRod.name) + ' (' + nextRod.cost + ' เหรียญ)</button>' : '<span class="muted">คันเบ็ดสูงสุดแล้ว</span>') +
          (nextLine ? '<button type="button" class="btn btn-primary" data-fish-act="upgradeLine" style="min-height:44px; font-size:16px;">อัปเกรดเป็น ' + escHtml(nextLine.name) + ' (' + nextLine.cost + ' เหรียญ)</button>' : '<span class="muted">สายเบ็ดสูงสุดแล้ว</span>') +
        '</div>' +
        baitBtns +
      '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;">' +
        '<h3 style="margin-top:0;">กระเป๋าปลาที่ตกได้ <button type="button" class="btn btn-primary" data-fish-act="sellAllFish" style="min-height:44px; font-size:16px; margin-left:8px;">ขายปลาทั้งหมด (/sellfish)</button></h3>' +
        '<ul style="padding-left:20px;">' + bagHtml + '</ul>' +
      '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;">' +
        '<h3 style="margin-top:0;">สมุดสะสมปลาประวัติศาสตร์ไทย (' + codexCount + '/' + FISH_ORDER.length + ' ชนิด | ตกได้สะสม ' + state.totalCaught + ' ตัว)</h3>' +
        '<ol style="padding-left:22px;">' + codexHtml + '</ol>' +
      '</section>';

    body.querySelectorAll("[data-fish-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-fish-act");
        var val = btn.getAttribute("data-val");
        if (act === "cast") castLine();
        else if (act === "reel") reelIn();
        else if (act === "relax") relaxLine();
        else if (act === "pullUp") adjustPull(1);
        else if (act === "pullDown") adjustPull(-1);
        else if (act === "status") { announceResult(getFishStatusText()); return; }
        else if (act === "rest") restAtPier();
        else if (act === "spot") selectSpot(val);
        else if (act === "selectBait") selectBait(val);
        else if (act === "buyBait") buyBait(val, 5);
        else if (act === "upgradeRod") upgradeRod();
        else if (act === "upgradeLine") upgradeLine();
        else if (act === "eatFish") eatFish(val);
        else if (act === "sellFish") sellFish(val);
        else if (act === "sellAllFish") sellAllFish();
        renderModal();
      });
    });
  }

  function openPanel() {
    try { if (root.THRealAudio && root.THRealAudio.playNpcVoice) root.THRealAudio.playNpcVoice("fisherman"); } catch (_) {}
    var m = ensureModal();
    if (!m) return;
    renderModal();
    m.classList.remove("hidden");
    m.hidden = false;
    if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.acquire === "function") {
      root.ThaiHistoryModalInert.acquire(m);
    }
    var title = m.querySelector("#th-fishing-title");
    if (title && typeof title.focus === "function") title.focus();
    announceResult("เปิดหน้าต่างตกปลาลุ่มน้ำไทยแล้ว " + getFishStatusText());
  }

  function closePanel() {
    if (!modalEl) return;
    modalEl.classList.add("hidden");
    modalEl.hidden = true;
    if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.release === "function") {
      root.ThaiHistoryModalInert.release(modalEl);
    }
    if (root) root.__thEscConsumedAt = Date.now();
    announcePolite("ปิดหน้าต่างตกปลาแล้ว");
  }

  // Global keyboard shortcut: Shift+L
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("keydown", function (e) {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "L" || e.key === "l" || e.key === "ศ") {
        e.preventDefault();
        openPanel();
      }
    });
  }

  var api = {
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    FISHING_SPOTS: FISHING_SPOTS,
    THAI_FISH_CODEX: THAI_FISH_CODEX,
    ROD_TIERS: ROD_TIERS,
    LINE_TIERS: LINE_TIERS,
    BAITS: BAITS,
    getState: function () { return state; },
    getSession: function () { return session; },
    saveState: saveState,
    loadState: loadState,
    resetForTest: function () {
      state = createDefaultState();
      session.active = false;
      session.fishId = null;
      session.tension = 0;
      session.reelProgress = 0;
      session.pullLevel = 2;
      saveState();
    },
    getCodexCount: getCodexCount,
    selectSpot: selectSpot,
    selectBait: selectBait,
    buyBait: buyBait,
    upgradeRod: upgradeRod,
    upgradeLine: upgradeLine,
    castLine: castLine,
    adjustPull: adjustPull,
    relaxLine: relaxLine,
    reelIn: reelIn,
    restAtPier: restAtPier,
    eatFish: eatFish,
    listSellableFish: listSellableFish,
    sellFish: sellFish,
    sellAllFish: sellAllFish,
    getFishStatusText: getFishStatusText,
    handleSlashCommand: handleSlashCommand,
    openPanel: openPanel,
    closePanel: closePanel,
    escHtml: escHtml
  };

  root.ThaiHistoryFishing = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
