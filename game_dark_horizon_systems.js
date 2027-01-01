/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Dark Horizon Deep-Adapted Blind-First Systems)
 * 100% original code adapted conceptually for Thai History education & accessibility.
 * Zero gambling mechanics; focused on blind-first navigation, economy, crafting, cultural events,
 * social party/PM/ignore/emotes, palace quests, rebirth, multi-tab guard, and Admin Master Ops.
 * Shortcut: Alt+D | Cloud Sync Key: th_dh_systems_v16_0
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_dh_systems_v16_0";
  var WORLD_KEY = "th_living_world_v15_3";
  var TAB_LOCK_KEY = "th_active_tab_lock_v16";
  var DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var SUPER_ADMIN_UID = "rlruYYwU5ZMJiVQYBv61oT87wPo1";

  var TAB_ID = "tab_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  var multiTabConflict = false;
  var sleepTimer = null;

  var EMOTE_SOUNDS = [
    { id: "clap", name: "เสียงปรบมือยินดี", text: "ปรบมือแสดงความยินดีดังกึกก้อง", sfx: "victory_chime" },
    { id: "laugh", name: "เสียงหัวเราะร่าเริง", text: "หัวเราะอย่างเบิกบานใจ", sfx: "ui_confirm" },
    { id: "drum", name: "เสียงกลองชัย", text: "ตีกลองชัยปลุกขวัญกำลังใจ", sfx: "war_drum" },
    { id: "bell", name: "เสียงระฆังวัด", text: "เคาะระฆังวัดกังวานสงบเย็น", sfx: "temple_bell" },
    { id: "greet", name: "เสียงทักทายสวัสดี", text: "ยกมือไหว้ทักทายอย่างสุภาพ", sfx: "ui_confirm" },
    { id: "conch", name: "เสียงเป่าสังข์มงคล", text: "เป่าสังข์มงคลประกาศข่าวดี", sfx: "victory_chime" }
  ];

  var PALACE_QUESTS = [
    { id: "pq_diplomat", name: "ราชโองการ: นำสาส์นสันติไมตรีข้ามเมือง", rewardCoins: 180, rewardHonor: 25, desc: "ส่งพระราชสาส์นเชื่อมสัมพันธไมตรีระหว่างหัวเมืองอย่างปลอดภัย" },
    { id: "pq_archive", name: "ราชโองการ: ชำระพงศาวดารหลวง", rewardCoins: 150, rewardHonor: 30, desc: "รวบรวมบันทึกเหตุการณ์บ้านเมืองถวายหอหลวง" },
    { id: "pq_granary", name: "ราชโองการ: ตรวจฉางข้าวหลวงรับฤดูแล้ง", rewardCoins: 200, rewardHonor: 20, desc: "สำรวจเสบียงและจัดสรรข้าวสารช่วยเหลือราษฎร" }
  ];

  var BLUEPRINT_RECIPES = [
    { id: "bp_siam_blade", name: "แบบแปลนดาบเหล็กน้ำพี้ชั้นครู", ironCost: 3, woodCost: 1, bonusAtk: 14 },
    { id: "bp_royal_armor", name: "แบบแปลนเสื้อเกราะผ้าลงยันต์", ironCost: 2, woodCost: 2, bonusDef: 16 },
    { id: "bp_golden_rod", name: "แบบแปลนคันเบ็ดไม้ไผ่สีสุก", ironCost: 1, woodCost: 3, bonusLuck: 12 }
  ];

  var LAND_PLOTS = [
    { id: "land_riverside", name: "โฉนดที่ดินริมแม่น้ำ (เหมาะทำนาและท่าค้า)", price: 220, dailyYield: 25 },
    { id: "land_market_front", name: "โฉนดห้องแถวหน้าตลาดหลวง (เหมาะเปิดร้านค้า)", price: 320, dailyYield: 40 },
    { id: "land_orchard", name: "โฉนดสวนผลไม้ฝั่งธนบุรี (เหมาะปลูกสมุนไพรและผลไม้)", price: 260, dailyYield: 30 }
  ];

  var TREASURE_CLUES = [
    { step: 1, hint: "คำใบ้ที่ 1: เดินไปทางลานกลางเมืองแล้วฟังเสียงลมประวัติศาสตร์", targetDistrict: "square" },
    { step: 2, hint: "คำใบ้ที่ 2: มุ่งหน้าสู่ท่าน้ำริมแม่น้ำที่เรือสำเภาเคยจอดเทียบท่า", targetDistrict: "river" },
    { step: 3, hint: "คำใบ้ที่ 3: สำรวจใกล้โบราณสถานเพื่อขุดหีบสมบัติหลวง", targetDistrict: "ruins" }
  ];

  function announce(msg, prio) {
    try {
      if (typeof window !== "undefined" && typeof window.announce === "function") {
        window.announce(String(msg || ""), prio || "polite");
      }
    } catch (_) {}
  }

  function safeGet(key) {
    try { return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null; } catch (_) { return null; }
  }

  function safeSet(key, val) {
    try { if (typeof localStorage !== "undefined") { localStorage.setItem(key, val); return true; } } catch (_) {}
    return false;
  }

  function defaultState() {
    return {
      version: VERSION,
      bankBalance: 0,
      bankFrozen: false,
      landDeeds: [],
      gearDurability: 100,
      gearEnhanceLevel: 0,
      rawMaterials: { iron: 2, wood: 2, cloth: 1 },
      craftedBlueprints: [],
      krathongCount: 0,
      treasureStep: 1,
      treasuresFound: 0,
      party: null,
      ignoredPlayers: [],
      pmInbox: [],
      auctions: [],
      activePalaceQuest: null,
      completedPalaceQuests: [],
      honorPoints: 0,
      rebirthCount: 0,
      permanentBonusPct: 0,
      sleepMode: false,
      gpsTarget: null,
      gpsPausedForCombat: false
    };
  }

  function loadState() {
    var raw = safeGet(STORAGE_KEY);
    if (!raw) return defaultState();
    try {
      var parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed || {});
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(st) {
    st.version = VERSION;
    safeSet(STORAGE_KEY, JSON.stringify(st));
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
    } catch (_) {}
    return st;
  }

  function readWorldCoins() {
    try {
      var w = JSON.parse(safeGet(WORLD_KEY) || "{}");
      return (typeof w.gold === "number" && isFinite(w.gold)) ? w.gold : ((typeof w.coins === "number" && isFinite(w.coins)) ? w.coins : 100);
    } catch (_) {
      return 100;
    }
  }

  function adjustWorldCoins(delta) {
    try {
      var w = JSON.parse(safeGet(WORLD_KEY) || "{}");
      var cur = (typeof w.gold === "number" && isFinite(w.gold)) ? w.gold : ((typeof w.coins === "number" && isFinite(w.coins)) ? w.coins : 100);
      var next = Math.max(0, cur + Number(delta || 0));
      w.gold = next;
      w.coins = next;
      safeSet(WORLD_KEY, JSON.stringify(w));
      try { if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.reloadState === "function") window.ThaiHistoryLivingWorld.reloadState(); } catch (_) {}
      return next;
    } catch (_) {
      return 0;
    }
  }

  // =========================================================================
  // 1. MULTI-TAB GUARD (Prevents 2 browser tabs from overwriting saves)
  // =========================================================================
  function initMultiTabGuard() {
    safeSet(TAB_LOCK_KEY, JSON.stringify({ tabId: TAB_ID, ts: Date.now() }));
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("storage", function (ev) {
        if (ev && ev.key === TAB_LOCK_KEY && ev.newValue) {
          try {
            var info = JSON.parse(ev.newValue);
            if (info && info.tabId && info.tabId !== TAB_ID) {
              multiTabConflict = true;
              announce("คำเตือน: ตรวจพบว่ามีการเปิดหน้าเกมซ้อนกันมากกว่า 1 แท็บ กรุณาปิดแท็บเก่าเพื่อป้องกันเซฟทับกันครับ", "assertive");
            }
          } catch (_) {}
        }
      });
    }
    return { ok: true, tabId: TAB_ID, conflict: multiTabConflict };
  }

  function isMultiTabConflict() {
    return multiTabConflict;
  }

  // =========================================================================
  // 2. A* SMART GPS TURN-BY-TURN VOICE NAVIGATION
  // =========================================================================
  var DISTRICT_COORDS_RATIO = {
    square: { name: "ลานกลางเมือง", rx: 0.50, ry: 0.50 },
    market: { name: "เรือนตลาดและร้านค้า", rx: 0.25, ry: 0.50 },
    river: { name: "ท่าน้ำและริมแม่น้ำ", rx: 0.50, ry: 0.12 },
    workshop: { name: "โรงช่างและโรงตีเหล็ก", rx: 0.78, ry: 0.50 },
    temple: { name: "ศาลาวัดและศูนย์เรียนรู้", rx: 0.24, ry: 0.78 },
    stable: { name: "โรงคอกพาหนะและสถานีเดินทาง", rx: 0.50, ry: 0.88 },
    wilds: { name: "ทุ่งนาและป่าชานเมือง", rx: 0.80, ry: 0.80 },
    ruins: { name: "โบราณสถานและซากเรือล่ม", rx: 0.90, ry: 0.90 }
  };

  function getGpsGuidance(fromX, fromY, targetDistrictId, mapSize) {
    var meta = DISTRICT_COORDS_RATIO[targetDistrictId];
    if (!meta) return { ok: false, message: "ไม่พบจุดหมายที่ระบุครับ" };
    var size = Math.max(100, Number(mapSize) || 140);
    var tx = Math.round(size * meta.rx);
    var ty = Math.round(size * meta.ry);
    var dx = tx - Number(fromX || 0);
    var dy = ty - Number(fromY || 0);
    var dist = Math.abs(dx) + Math.abs(dy);

    if (dist <= 2) {
      return { ok: true, arrived: true, distance: dist, targetName: meta.name, message: "ถึงจุดหมาย " + meta.name + " เรียบร้อยแล้วครับ" };
    }

    var steps = [];
    if (dy < 0) steps.push("เดินไปทางเหนือ " + Math.abs(dy) + " ก้าว");
    else if (dy > 0) steps.push("เดินไปทางใต้ " + Math.abs(dy) + " ก้าว");
    if (dx > 0) steps.push("เดินไปทางตะวันออก " + Math.abs(dx) + " ก้าว");
    else if (dx < 0) steps.push("เดินไปทางตะวันตก " + Math.abs(dx) + " ก้าว");

    var msg = "นำทาง GPS ไปยัง " + meta.name + " (ระยะห่างรวม " + dist + " ก้าว): " + steps.join(" จากนั้น");
    return { ok: true, arrived: false, distance: dist, targetName: meta.name, tx: tx, ty: ty, message: msg };
  }

  function startGpsNav(districtId) {
    var st = loadState();
    var w = {};
    try { w = JSON.parse(safeGet(WORLD_KEY) || "{}"); } catch (_) {}
    var res = getGpsGuidance(typeof w.posX === "number" ? w.posX : (w.x || 70), typeof w.posY === "number" ? w.posY : (w.y || 70), districtId, w.mapSize || 140);
    if (!res.ok) return res;
    st.gpsTarget = districtId;
    st.gpsPausedForCombat = false;
    saveState(st);
    announce(res.message, "assertive");
    return res;
  }

  function cancelGpsNav() {
    var st = loadState();
    st.gpsTarget = null;
    st.gpsPausedForCombat = false;
    saveState(st);
    announce("ยกเลิกการนำทาง GPS แล้วครับ", "polite");
    return { ok: true };
  }

  // =========================================================================
  // 3. SLEEP / REST MODE (Safe AFK Energy Recovery)
  // =========================================================================
  function toggleSleepMode(forceVal) {
    var st = loadState();
    st.sleepMode = typeof forceVal === "boolean" ? forceVal : !st.sleepMode;
    saveState(st);
    if (sleepTimer) { clearInterval(sleepTimer); sleepTimer = null; }
    if (st.sleepMode) {
      announce("เข้าสู่โหมดพักผ่อนแล้ว ระบบจะค่อย ๆ ฟื้นฟูพลังงานและล็อกปุ่มเดินเพื่อกันกดพลาด กดอีกครั้งเพื่อตื่นครับ", "assertive");
      if (typeof setInterval === "function") {
        sleepTimer = setInterval(function () {
          try {
            var w = JSON.parse(safeGet(WORLD_KEY) || "{}");
            if (typeof w.energy === "number" && w.energy < 100) {
              w.energy = Math.min(100, w.energy + 5);
              safeSet(WORLD_KEY, JSON.stringify(w));
            }
          } catch (_) {}
        }, 15000);
      }
    } else {
      announce("ออกจากโหมดพักผ่อนแล้ว พร้อมออกเดินทางต่อครับ", "polite");
    }
    return { ok: true, sleepMode: st.sleepMode };
  }

  // =========================================================================
  // 4. ROYAL TREASURY BANK & LAND DEEDS
  // =========================================================================
  function bankDeposit(amount) {
    var st = loadState();
    if (st.bankFrozen) return { ok: false, message: "บัญชีพระคลังของคุณถูกอายัดชั่วคราวโดยผู้ดูแลระบบครับ" };
    var amt = Math.floor(Number(amount) || 0);
    var pocket = readWorldCoins();
    if (amt <= 0 || amt > pocket) {
      return { ok: false, message: "จำนวนเงินไม่ถูกต้องหรือเงินในกระเป๋าไม่พอฝากครับ (มี " + pocket + " เหรียญ)" };
    }
    adjustWorldCoins(-amt);
    st.bankBalance += amt;
    saveState(st);
    var msg = "ฝากเงินเข้าพระคลัง " + amt + " เหรียญเรียบร้อย ยอดเงินฝากรวม " + st.bankBalance + " เหรียญครับ";
    announce(msg, "polite");
    return { ok: true, bankBalance: st.bankBalance, pocketCoins: readWorldCoins(), message: msg };
  }

  function bankWithdraw(amount) {
    var st = loadState();
    if (st.bankFrozen) return { ok: false, message: "บัญชีพระคลังของคุณถูกอายัดชั่วคราวโดยผู้ดูแลระบบครับ" };
    var amt = Math.floor(Number(amount) || 0);
    if (amt <= 0 || amt > st.bankBalance) {
      return { ok: false, message: "ยอดเงินฝากไม่พอถอนครับ (ยอดคงเหลือ " + st.bankBalance + " เหรียญ)" };
    }
    st.bankBalance -= amt;
    adjustWorldCoins(amt);
    saveState(st);
    var msg = "ถอนเงินจากพระคลัง " + amt + " เหรียญเรียบร้อย ยอดฝากคงเหลือ " + st.bankBalance + " เหรียญครับ";
    announce(msg, "polite");
    return { ok: true, bankBalance: st.bankBalance, pocketCoins: readWorldCoins(), message: msg };
  }

  function buyLandDeed(plotId) {
    var st = loadState();
    var plot = null;
    for (var i = 0; i < LAND_PLOTS.length; i++) {
      if (LAND_PLOTS[i].id === plotId) { plot = LAND_PLOTS[i]; break; }
    }
    if (!plot) return { ok: false, message: "ไม่พบโฉนดที่ดินนี้ครับ" };
    var already = st.landDeeds.some(function (d) { return d.id === plot.id; });
    if (already) return { ok: false, message: "คุณถือครอง" + plot.name + "อยู่แล้วครับ" };
    var pocket = readWorldCoins();
    if (pocket < plot.price) {
      return { ok: false, message: "เงินไม่พอซื้อโฉนดนี้ครับ (ต้องใช้ " + plot.price + " เหรียญ มี " + pocket + " เหรียญ)" };
    }
    adjustWorldCoins(-plot.price);
    st.landDeeds.push({ id: plot.id, name: plot.name, dailyYield: plot.dailyYield, acquiredAt: Date.now() });
    saveState(st);
    var msg = "ซื้อ" + plot.name + "สำเร็จแล้ว รับผลตอบแทนบำรุงเมืองได้วันละ " + plot.dailyYield + " เหรียญครับ";
    announce(msg, "assertive");
    return { ok: true, deedCount: st.landDeeds.length, message: msg };
  }

  // =========================================================================
  // 5. BLACKSMITH REPAIR, ENHANCE, SALVAGE & CUSTOM BLUEPRINTS
  // =========================================================================
  function repairGear() {
    var st = loadState();
    var cost = 20;
    if (st.gearDurability >= 100) return { ok: true, durability: 100, message: "อุปกรณ์ของคุณยังสมบูรณ์ 100 เปอร์เซ็นต์ ไม่ต้องซ่อมครับ" };
    if (readWorldCoins() < cost) return { ok: false, message: "ต้องใช้ 20 เหรียญในการซ่อมอุปกรณ์ครับ" };
    adjustWorldCoins(-cost);
    st.gearDurability = 100;
    saveState(st);
    var msg = "ซ่อมแซมอุปกรณ์ที่โรงตีเหล็กเรียบร้อย ความทนทานกลับมาเต็ม 100 เปอร์เซ็นต์แล้วครับ";
    announce(msg, "polite");
    return { ok: true, durability: 100, message: msg };
  }

  function salvageToMaterials() {
    var st = loadState();
    st.rawMaterials.iron = (st.rawMaterials.iron || 0) + 1;
    st.rawMaterials.wood = (st.rawMaterials.wood || 0) + 1;
    saveState(st);
    var msg = "หลอมแยกชิ้นส่วนสำเร็จ ได้แร่เหล็กเพิ่ม 1 และไม้เพิ่ม 1 ชิ้นครับ";
    announce(msg, "polite");
    return { ok: true, rawMaterials: st.rawMaterials, message: msg };
  }

  function craftBlueprint(blueprintId) {
    var st = loadState();
    var bp = null;
    for (var i = 0; i < BLUEPRINT_RECIPES.length; i++) {
      if (BLUEPRINT_RECIPES[i].id === blueprintId) { bp = BLUEPRINT_RECIPES[i]; break; }
    }
    if (!bp) return { ok: false, message: "ไม่พบแบบแปลนนี้ครับ" };
    if ((st.rawMaterials.iron || 0) < bp.ironCost || (st.rawMaterials.wood || 0) < bp.woodCost) {
      return { ok: false, message: "วัตถุดิบไม่พอครับ ต้องใช้เหล็ก " + bp.ironCost + " และไม้ " + bp.woodCost + " ชิ้น" };
    }
    st.rawMaterials.iron -= bp.ironCost;
    st.rawMaterials.wood -= bp.woodCost;
    st.craftedBlueprints.push({ id: bp.id, name: bp.name, craftedAt: Date.now() });
    st.gearEnhanceLevel += 1;
    saveState(st);
    var msg = "ตีขึ้นรูป" + bp.name + "สำเร็จแล้ว ระดับอุปกรณ์ช่างฝีมือเพิ่มเป็น +" + st.gearEnhanceLevel + " ครับ";
    announce(msg, "assertive");
    return { ok: true, gearEnhanceLevel: st.gearEnhanceLevel, message: msg };
  }

  // =========================================================================
  // 6. CULTURAL EVENTS: LOY KRATHONG & TREASURE HUNT
  // =========================================================================
  function craftAndFloatKrathong(wishText) {
    var st = loadState();
    var cleanWish = String(wishText || "ขอให้บ้านเมืองสงบสุขและเรียนรู้ประวัติศาสตร์อย่างมีความสุข").trim().slice(0, 100);
    st.krathongCount += 1;
    st.honorPoints += 10;
    adjustWorldCoins(25);
    saveState(st);
    var msg = "ประดิษฐ์กระทงใบตองและลอยลงแม่น้ำสำเร็จแล้ว คำอธิษฐาน: " + cleanWish + " ได้รับเกียรติคุณเพิ่ม 10 แต้ม และรางวัลเทศกาล 25 เหรียญครับ";
    announce(msg, "assertive");
    return { ok: true, krathongCount: st.krathongCount, honorPoints: st.honorPoints, message: msg };
  }

  function advanceTreasureHunt() {
    var st = loadState();
    var idx = Math.max(0, Math.min(TREASURE_CLUES.length - 1, (st.treasureStep || 1) - 1));
    var clue = TREASURE_CLUES[idx];
    if (st.treasureStep < TREASURE_CLUES.length) {
      st.treasureStep += 1;
      saveState(st);
      var stepMsg = "ไขเบาะแสสำเร็จ: " + clue.hint + " กำลังเข้าใกล้หีบสมบัติแล้วครับ";
      announce(stepMsg, "polite");
      return { ok: true, completed: false, nextStep: st.treasureStep, message: stepMsg };
    }
    st.treasureStep = 1;
    st.treasuresFound += 1;
    st.honorPoints += 20;
    adjustWorldCoins(120);
    saveState(st);
    var winMsg = "ขุดพบหีบสมบัติโบราณสำเร็จแล้ว รับ 120 เหรียญ และเกียรติคุณเพิ่ม 20 แต้มครับ";
    announce(winMsg, "assertive");
    return { ok: true, completed: true, treasuresFound: st.treasuresFound, message: winMsg };
  }

  // =========================================================================
  // 7. PARTY, PRIVATE MESSAGE (PM), IGNORE/MUTE LIST & EMOTE SOUNDS (VPS LIVE)
  // =========================================================================
  function getVps() {
    return (typeof window !== "undefined" && window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected())
      ? window.ThaiHistoryVpsClient
      : null;
  }

  function createParty(partyName) {
    var st = loadState();
    var clean = String(partyName || "คณะเดินทางประวัติศาสตร์").trim().slice(0, 32);
    var vps = getVps();
    if (vps) {
      vps.createParty();
    }
    st.party = { id: "pty_" + Date.now().toString(36), name: clean, members: [safeGet("th_online_alias_v1") || "หัวหน้าคณะ"], createdAt: Date.now() };
    saveState(st);
    var msg = "ตั้งหมู่คณะเดินทางชื่อ " + clean + " เรียบร้อยแล้วครับ";
    announce(msg, "polite");
    return { ok: true, vps: Boolean(vps), party: st.party, message: msg };
  }

  function joinParty(partyId) {
    var id = String(partyId || "").trim().slice(0, 80);
    if (!id) return { ok: false, message: "กรุณาระบุรหัสปาร์ตี้ที่ต้องการเข้าร่วมครับ" };
    var vps = getVps();
    if (vps) {
      vps.joinParty(id);
    }
    var st = loadState();
    st.party = { id: id, name: "ปาร์ตี้ " + id, members: [safeGet("th_online_alias_v1") || "สมาชิก"], createdAt: Date.now() };
    saveState(st);
    var msg = "เข้าร่วมหมู่คณะเดินทางรหัส " + id + " เรียบร้อยแล้วครับ";
    announce(msg, "polite");
    return { ok: true, vps: Boolean(vps), party: st.party, message: msg };
  }

  function leaveParty() {
    var vps = getVps();
    if (vps) {
      vps.leaveParty();
    }
    var st = loadState();
    st.party = null;
    saveState(st);
    announce("ออกจากหมู่คณะเดินทางแล้วครับ", "polite");
    return { ok: true, vps: Boolean(vps) };
  }

  function toggleIgnorePlayer(playerName, targetUid) {
    var clean = String(playerName || "").trim().slice(0, 32);
    var uid = String(targetUid || clean || "").trim().slice(0, 64);
    if (!clean) return { ok: false, message: "กรุณาระบุชื่อผู้เล่นที่ต้องการปิดกั้นข้อความครับ" };
    var st = loadState();
    var idx = st.ignoredPlayers.indexOf(clean);
    var ignored = false;
    if (idx === -1) {
      st.ignoredPlayers.push(clean);
      ignored = true;
    } else {
      st.ignoredPlayers.splice(idx, 1);
      ignored = false;
    }
    saveState(st);
    var vps = getVps();
    if (vps && uid) {
      if (ignored) vps.blockUser(uid);
      else vps.unblockUser(uid);
    }
    var msg = ignored ? ("ปิดกั้นข้อความจาก " + clean + " แล้วครับ") : ("ยกเลิกการปิดกั้นข้อความจาก " + clean + " แล้วครับ");
    announce(msg, "polite");
    return { ok: true, ignored: ignored, vps: Boolean(vps), list: st.ignoredPlayers, message: msg };
  }

  function mutePlayer(targetUidOrName) {
    var uid = String(targetUidOrName || "").trim().slice(0, 64);
    if (!uid) return { ok: false, message: "กรุณาระบุผู้เล่นที่ต้องการปิดเสียงครับ" };
    var vps = getVps();
    if (vps) vps.muteUser(uid);
    var msg = "ปิดเสียงผู้เล่น " + uid + " เรียบร้อยแล้วครับ";
    announce(msg, "polite");
    return { ok: true, vps: Boolean(vps), message: msg };
  }

  function unmutePlayer(targetUidOrName) {
    var uid = String(targetUidOrName || "").trim().slice(0, 64);
    if (!uid) return { ok: false, message: "กรุณาระบุผู้เล่นที่ต้องการยกเลิกปิดเสียงครับ" };
    var vps = getVps();
    if (vps) vps.unmuteUser(uid);
    var msg = "ยกเลิกปิดเสียงผู้เล่น " + uid + " เรียบร้อยแล้วครับ";
    announce(msg, "polite");
    return { ok: true, vps: Boolean(vps), message: msg };
  }

  function sendGiftGold(targetUid, amount, note) {
    var uid = String(targetUid || "").trim().slice(0, 64);
    var amt = Math.max(1, Math.min(100000, Math.floor(Number(amount || 0))));
    if (!uid || amt <= 0) return { ok: false, message: "กรุณาระบุผู้รับและจำนวนทองที่ถูกต้องครับ" };
    var vps = getVps();
    if (vps) {
      vps.giftGold(uid, amt, String(note || "").trim().slice(0, 120));
      var msg = "ส่งคำสั่งโอนของขวัญทองคำ " + amt + " เหรียญให้ " + uid + " บนเซิร์ฟเวอร์หลักแล้วครับ";
      announce(msg, "assertive");
      return { ok: true, vps: true, message: msg };
    }
    var offMsg = "ระบบส่งของขวัญทองคำข้ามผู้เล่นพร้อมใช้งานเมื่อเชื่อมต่อเซิร์ฟเวอร์หลัก VPS ครับ";
    announce(offMsg, "polite");
    return { ok: false, vps: false, message: offMsg };
  }

  function isPlayerIgnored(playerName) {
    var st = loadState();
    return st.ignoredPlayers.indexOf(String(playerName || "").trim()) !== -1;
  }

  function sendPrivateMessage(toPlayer, text, targetUid) {
    var to = String(toPlayer || "").trim().slice(0, 32);
    var body = String(text || "").trim().slice(0, 200);
    if (!to || !body) return { ok: false, message: "กรุณาระบุชื่อผู้รับและข้อความส่วนตัวครับ" };
    var vps = getVps();
    if (vps) {
      vps.sendChat("whisper", body, String(targetUid || to).trim());
    }
    var st = loadState();
    st.pmInbox.unshift({ to: to, text: body, ts: Date.now() });
    if (st.pmInbox.length > 30) st.pmInbox = st.pmInbox.slice(0, 30);
    saveState(st);
    var msg = "ส่งข้อความส่วนตัวถึง " + to + " เรียบร้อยแล้วครับ";
    announce(msg, "polite");
    return { ok: true, vps: Boolean(vps), message: msg };
  }

  function playEmoteSound(emoteId) {
    var em = null;
    for (var i = 0; i < EMOTE_SOUNDS.length; i++) {
      if (EMOTE_SOUNDS[i].id === emoteId) { em = EMOTE_SOUNDS[i]; break; }
    }
    if (!em) return { ok: false, message: "ไม่พบเสียงท่าทางนี้ครับ" };
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        var sfxMap = { victory_chime: "bell_temple", ui_confirm: "coins", war_drum: "drum_hit", temple_bell: "bell_temple" };
        window.THRealAudio.playRealSfx(sfxMap[em.sfx] || "coins", { volume: 0.8 });
      }
    } catch (_) {}
    announce("ท่าทางเสียง: " + em.text, "polite");
    return { ok: true, emote: em };
  }

  // =========================================================================
  // 8. HISTORICAL AUCTION HOUSE
  // =========================================================================
  function startAuction(itemName, startPrice) {
    var clean = String(itemName || "ถ้วยชามสังคโลกโบราณ").trim().slice(0, 48);
    var price = Math.max(10, Math.floor(Number(startPrice) || 50));
    var st = loadState();
    var rec = { id: "auc_" + Date.now().toString(36), itemName: clean, currentBid: price, highestBidder: "ราคาเปิดประมูล", ts: Date.now() };
    st.auctions.unshift(rec);
    if (st.auctions.length > 10) st.auctions = st.auctions.slice(0, 10);
    saveState(st);
    var msg = "เปิดประมูล " + clean + " ที่ราคาเริ่มต้น " + price + " เหรียญแล้วครับ";
    announce(msg, "polite");
    return { ok: true, auction: rec, message: msg };
  }

  function placeAuctionBid(auctionId, bidAmount) {
    var st = loadState();
    var auc = null;
    for (var i = 0; i < st.auctions.length; i++) {
      if (st.auctions[i].id === auctionId) { auc = st.auctions[i]; break; }
    }
    if (!auc) return { ok: false, message: "ไม่พบรายการประมูลนี้ครับ" };
    var bid = Math.floor(Number(bidAmount) || 0);
    if (bid <= auc.currentBid) {
      return { ok: false, message: "ต้องเสนอราคาสูงกว่า " + auc.currentBid + " เหรียญครับ" };
    }
    if (readWorldCoins() < bid) {
      return { ok: false, message: "เงินในกระเป๋าไม่พอเสนอราคานี้ครับ" };
    }
    auc.currentBid = bid;
    auc.highestBidder = safeGet("th_online_alias_v1") || "คุณ";
    saveState(st);
    var msg = "เสนอราคาประมูล " + auc.itemName + " ที่ " + bid + " เหรียญสำเร็จแล้วครับ";
    announce(msg, "assertive");
    return { ok: true, auction: auc, message: msg };
  }

  // =========================================================================
  // 9. ROYAL PALACE QUESTS & CHARACTER REBIRTH (จุติย้อนกาล)
  // =========================================================================
  function acceptPalaceQuest(questId) {
    var q = null;
    for (var i = 0; i < PALACE_QUESTS.length; i++) {
      if (PALACE_QUESTS[i].id === questId) { q = PALACE_QUESTS[i]; break; }
    }
    if (!q) return { ok: false, message: "ไม่พบราชโองการนี้ครับ" };
    var st = loadState();
    st.activePalaceQuest = q.id;
    saveState(st);
    var msg = "รับ" + q.name + "เรียบร้อยแล้ว (" + q.desc + ")";
    announce(msg, "assertive");
    return { ok: true, quest: q, message: msg };
  }

  function completePalaceQuest() {
    var st = loadState();
    if (!st.activePalaceQuest) return { ok: false, message: "คุณยังไม่ได้รับราชโองการหลวงครับ" };
    var q = null;
    for (var i = 0; i < PALACE_QUESTS.length; i++) {
      if (PALACE_QUESTS[i].id === st.activePalaceQuest) { q = PALACE_QUESTS[i]; break; }
    }
    if (!q) return { ok: false, message: "ไม่พบข้อมูลราชโองการครับ" };
    adjustWorldCoins(q.rewardCoins);
    st.honorPoints += q.rewardHonor;
    if (st.completedPalaceQuests.indexOf(q.id) === -1) st.completedPalaceQuests.push(q.id);
    st.activePalaceQuest = null;
    saveState(st);
    var msg = "ปฏิบัติ" + q.name + "สำเร็จแล้ว รับรางวัล " + q.rewardCoins + " เหรียญ และเกียรติคุณเพิ่ม " + q.rewardHonor + " แต้มครับ";
    announce(msg, "assertive");
    return { ok: true, honorPoints: st.honorPoints, message: msg };
  }

  function performRebirth() {
    var st = loadState();
    if (st.honorPoints < 50) {
      return { ok: false, message: "ต้องมีแต้มเกียรติคุณอย่างน้อย 50 แต้มจึงจะจุติย้อนกาลได้ครับ (ตอนนี้มี " + st.honorPoints + " แต้ม)" };
    }
    st.honorPoints -= 50;
    st.rebirthCount += 1;
    st.permanentBonusPct = st.rebirthCount * 10;
    saveState(st);
    var msg = "จุติย้อนกาลรอบที่ " + st.rebirthCount + " สำเร็จแล้ว ได้รับโบนัสถาวร +" + st.permanentBonusPct + " เปอร์เซ็นต์ทุกกิจกรรมครับ";
    announce(msg, "assertive");
    return { ok: true, rebirthCount: st.rebirthCount, permanentBonusPct: st.permanentBonusPct, message: msg };
  }

  // =========================================================================
  // 10. EXPANDED ADMIN MASTER COMMAND CENTER (Adapted from Dark Horizon)
  // =========================================================================
  function getAdminToken() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getGoogleIdToken === "function") {
        return window.ThaiHistoryOnlineAccount.getGoogleIdToken() || "";
      }
    } catch (_) {}
    return "";
  }

  function fbAdminReq(method, path, bodyObj) {
    var tok = getAdminToken();
    var url = DB_URL + "/" + path + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
    var opts = { method: method || "GET", headers: {} };
    if (bodyObj !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(bodyObj);
    }
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json().catch(function () { return null; });
    });
  }

  var adminMaster = {
    VERSION: VERSION,
    setMotd: function (text, customReq) {
      var req = typeof customReq === "function" ? customReq : fbAdminReq;
      var clean = String(text || "").trim().slice(0, 240);
      if (!clean) return Promise.reject(new Error("กรุณากรอกข้อความต้อนรับประจำวันครับ"));
      var payload = { message: clean, ts: Date.now(), version: VERSION };
      return req("PUT", "server_motd", payload).then(function () {
        announce("บันทึกข้อความต้อนรับประจำวัน (MOTD) เรียบร้อยแล้วครับ", "polite");
        return { ok: true, payload: payload };
      });
    },
    toggleServerEvent: function (eventId, enabled, customReq) {
      var req = typeof customReq === "function" ? customReq : fbAdminReq;
      var allowed = { loy_krathong: true, treasure_hunt: true };
      if (!allowed[eventId]) return Promise.reject(new Error("ไม่พบชื่ออีเวนต์ที่รองรับครับ"));
      var payload = { enabled: !!enabled, updatedAt: Date.now(), version: VERSION };
      return req("PUT", "server_events/" + eventId, payload).then(function () {
        announce((enabled ? "เปิด" : "ปิด") + "อีเวนต์ " + eventId + " ทั้งเซิร์ฟเวอร์เรียบร้อยแล้วครับ", "assertive");
        return { ok: true, eventId: eventId, enabled: !!enabled };
      });
    },
    freezeBank: function (uid, freeze, reason, customReq) {
      var req = typeof customReq === "function" ? customReq : fbAdminReq;
      var cleanUid = String(uid || "").trim();
      if (!cleanUid || cleanUid === SUPER_ADMIN_UID) return Promise.reject(new Error("ไม่สามารถอายัดรหัสผู้ดูแลสูงสุดหรือรหัสว่างได้ครับ"));
      var payload = { frozen: !!freeze, reason: String(reason || "ตรวจสอบความผิดปกติ").slice(0, 160), ts: Date.now() };
      return req("PUT", "bank_frozen/" + encodeURIComponent(cleanUid), payload).then(function () {
        announce((freeze ? "อายัด" : "ปลดอายัด") + "บัญชีพระคลังของผู้เล่น " + cleanUid + " แล้วครับ", "assertive");
        return { ok: true, uid: cleanUid, frozen: !!freeze };
      });
    },
    runPreflightCheck: function () {
      var checks = {
        livingWorldLoaded: typeof window !== "undefined" && Boolean(window.ThaiHistoryLivingWorld),
        survivalLoaded: typeof window !== "undefined" && Boolean(window.ThaiHistoryLivingSurvival),
        charAndOpsLoaded: typeof window !== "undefined" && Boolean(window.ThaiHistoryCharAndOps),
        multiTabConflict: multiTabConflict,
        storageWritable: safeSet("th_preflight_probe", "1")
      };
      try { if (typeof localStorage !== "undefined") localStorage.removeItem("th_preflight_probe"); } catch (_) {}
      var ok = checks.storageWritable && !checks.multiTabConflict;
      return {
        ok: ok,
        version: VERSION,
        checks: checks,
        summary: ok ? "ตรวจความพร้อมก่อนอัปเดต (Preflight Check) ผ่านสมบูรณ์ครับ" : "พบข้อควรระวังก่อนอัปเดต กรุณาปิดแท็บซ้อนหรือตรวจพื้นที่จัดเก็บครับ"
      };
    }
  };

  // =========================================================================
  // 11. BLIND-FIRST UI MODAL (Alt+D)
  // =========================================================================
  function closeModal() {
    if (typeof document === "undefined") return;
    var el = document.getElementById("th-dh-modal");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function openDHModal() {
    if (typeof document === "undefined") return;
    closeModal();
    var st = loadState();

    var overlay = document.createElement("div");
    overlay.id = "th-dh-modal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "th-dh-title");
    overlay.style.cssText = "position:fixed;inset:0;z-index:100035;background:rgba(15,23,42,0.92);color:#f8fafc;overflow-y:auto;padding:20px;display:flex;justify-content:center;align-items:flex-start;";

    var card = document.createElement("div");
    card.style.cssText = "width:100%;max-width:680px;background:#1e293b;border:2px solid #a855f7;border-radius:14px;padding:20px;margin-top:16px;";

    var h2 = document.createElement("h2");
    h2.id = "th-dh-title";
    h2.tabIndex = -1;
    h2.textContent = "ศูนย์ระบบเมืองขั้นสูง พระคลัง อีเวนต์ไทย และนำทาง GPS (กด Alt+D)";
    h2.style.cssText = "margin:0 0 10px 0;font-size:1.3rem;color:#d8b4fe;";
    card.appendChild(h2);

    var out = document.createElement("div");
    out.style.cssText = "padding:10px 12px;border-radius:8px;background:#0f172a;border:1px solid #475569;margin-bottom:14px;";
    out.textContent = "เงินฝากพระคลัง: " + st.bankBalance + " เหรียญ | โฉนดที่ดิน: " + st.landDeeds.length + " แปลง | เกียรติคุณ: " + st.honorPoints + " แต้ม | จุติย้อนกาล: รอบที่ " + st.rebirthCount + " (โบนัสถาวร +" + st.permanentBonusPct + "%)";
    card.appendChild(out);

    function addBtn(label, bg, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText = "display:block;width:100%;text-align:left;padding:11px 14px;margin-bottom:8px;border-radius:9px;border:none;background:" + bg + ";color:#ffffff;font-weight:700;cursor:pointer;";
      b.addEventListener("click", function () {
        var r = fn();
        if (r && r.message) {
          out.textContent = r.message;
          if (typeof window !== "undefined" && typeof window.announce === "function") window.announce(r.message, "polite");
        }
      });
      card.appendChild(b);
    }

    addBtn("นำทาง GPS เสียงพูดไปยังเรือนตลาด", "#0284c7", function () { return startGpsNav("market"); });
    addBtn("นำทาง GPS เสียงพูดไปยังท่าน้ำริมแม่น้ำ", "#0284c7", function () { return startGpsNav("river"); });
    addBtn("เปิดหรือปิดโหมดพักผ่อนฟื้นฟูพลังงาน (Sleep Mode)", "#475569", function () {
      var r = toggleSleepMode();
      return { message: r.sleepMode ? "เข้าโหมดพักผ่อนแล้วครับ" : "ออกจากโหมดพักผ่อนแล้วครับ" };
    });
    addBtn("ฝากเงินเข้าพระคลัง 50 เหรียญ", "#0d9488", function () { return bankDeposit(50); });
    addBtn("ถอนเงินจากพระคลัง 50 เหรียญ", "#0f766e", function () { return bankWithdraw(50); });
    addBtn("ซื้อโฉนดที่ดินริมแม่น้ำ (220 เหรียญ)", "#b45309", function () { return buyLandDeed("land_riverside"); });
    addBtn("ซ่อมแซมอุปกรณ์ที่โรงตีเหล็ก (20 เหรียญ)", "#7c3aed", function () { return repairGear(); });
    addBtn("หลอมแยกชิ้นส่วนรับเหล็กและไม้ (+1)", "#6d28d9", function () { return salvageToMaterials(); });
    addBtn("ตีขึ้นรูปแบบแปลนดาบเหล็กน้ำพี้ชั้นครู", "#9333ea", function () { return craftBlueprint("bp_siam_blade"); });
    addBtn("เทศกาลลอยกระทง: ประดิษฐ์และลอยกระทงรับเกียรติคุณ", "#16a34a", function () { return craftAndFloatKrathong(); });
    addBtn("อีเวนต์ล่าขุมทรัพย์ประวัติศาสตร์: ตามเบาะแสขั้นถัดไป", "#ca8a04", function () { return advanceTreasureHunt(); });
    addBtn("รับหรือส่งราชโองการหลวง", "#dc2626", function () {
      var cur = loadState();
      return cur.activePalaceQuest ? completePalaceQuest() : acceptPalaceQuest("pq_diplomat");
    });
    addBtn("จุติย้อนกาลรับโบนัสถาวร +10 เปอร์เซ็นต์ (ใช้ 50 เกียรติคุณ)", "#be185d", function () { return performRebirth(); });
    addBtn("กดเสียงท่าทาง: ตีกลองชัยปลุกขวัญ", "#2563eb", function () {
      playEmoteSound("drum");
      return { message: "ตีกลองชัยปลุกขวัญกำลังใจแล้วครับ" };
    });
    addBtn("ปิดหน้าต่างนี้ (กด Esc ได้เช่นกัน)", "#334155", function () {
      closeModal();
      announce("ปิดศูนย์ระบบเมืองขั้นสูงแล้วครับ", "polite");
      return {};
    });

    overlay.appendChild(card);
    document.body.appendChild(overlay);
    h2.focus();
    announce("เปิดศูนย์ระบบเมืองขั้นสูง พระคลัง อีเวนต์ไทย และนำทาง GPS แล้วครับ", "polite");
  }

  function bindHotkeys() {
    if (typeof document === "undefined") return;
    document.addEventListener("keydown", function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "d" || e.key === "D" || e.code === "KeyD")) {
        e.preventDefault();
        openDHModal();
      } else if (e.key === "Escape" && document.getElementById("th-dh-modal")) {
        e.preventDefault();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        e.stopPropagation();
        if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
        closeModal();
        var stgDh = document.getElementById("lw-walk-stage");
        if (stgDh) { try { stgDh.focus(); } catch (_) {} }
      }
    });
  }

  var api = {
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    EMOTE_SOUNDS: EMOTE_SOUNDS,
    PALACE_QUESTS: PALACE_QUESTS,
    BLUEPRINT_RECIPES: BLUEPRINT_RECIPES,
    LAND_PLOTS: LAND_PLOTS,
    loadState: loadState,
    initMultiTabGuard: initMultiTabGuard,
    isMultiTabConflict: isMultiTabConflict,
    getGpsGuidance: getGpsGuidance,
    startGpsNav: startGpsNav,
    cancelGpsNav: cancelGpsNav,
    toggleSleepMode: toggleSleepMode,
    bankDeposit: bankDeposit,
    bankWithdraw: bankWithdraw,
    buyLandDeed: buyLandDeed,
    repairGear: repairGear,
    salvageToMaterials: salvageToMaterials,
    craftBlueprint: craftBlueprint,
    craftAndFloatKrathong: craftAndFloatKrathong,
    advanceTreasureHunt: advanceTreasureHunt,
    createParty: createParty,
    joinParty: joinParty,
    leaveParty: leaveParty,
    toggleIgnorePlayer: toggleIgnorePlayer,
    mutePlayer: mutePlayer,
    unmutePlayer: unmutePlayer,
    sendGiftGold: sendGiftGold,
    isPlayerIgnored: isPlayerIgnored,
    sendPrivateMessage: sendPrivateMessage,
    playEmoteSound: playEmoteSound,
    startAuction: startAuction,
    placeAuctionBid: placeAuctionBid,
    acceptPalaceQuest: acceptPalaceQuest,
    completePalaceQuest: completePalaceQuest,
    performRebirth: performRebirth,
    adminMaster: adminMaster,
    openDHModal: openDHModal
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryDHSystems = api;
    window.ThaiHistoryAdminMaster = adminMaster;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          initMultiTabGuard();
          bindHotkeys();
        });
      } else {
        initMultiTabGuard();
        bindHotkeys();
      }
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
