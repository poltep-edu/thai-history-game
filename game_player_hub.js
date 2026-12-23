/* ============================================================================
 * THAI HISTORY – LIFE THROUGH TIME
 * Module: game_player_hub.js (v15.0.5)
 * Role:
 *   - Unified Shared Economy (Gold, Honor, Consumables) across War, Bot Arena, Farming
 *   - Armory & Forge Upgrade System (Weapon / Armor / Mount Lv 1–5)
 *   - 4 Secret Tactical Bosses (clearly labeled as historical-inspired tactical challenges)
 *   - Daily Streak & Quick Mission Bonus
 *   - Blind-First Keyboard Shortcuts (Alt+S Status, Alt+R Repeat, Alt+H Home)
 *   - Global Runtime Stability Guard (safe localStorage + graceful error recovery)
 * ============================================================================ */
(function () {
  "use strict";

  var HUB_VERSION = "15.0.5";
  var STORAGE_KEY = "th_player_hub_v14";

  function safeGetJSON(key, fallback) {
    try {
      if (typeof localStorage === "undefined") return fallback;
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSetJSON(key, obj) {
    try {
      if (typeof localStorage === "undefined") return false;
      localStorage.setItem(key, JSON.stringify(obj));
      return true;
    } catch (_) {
      return false;
    }
  }

  function todayStamp() {
    try {
      var d = new Date();
      return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    } catch (_) {
      return "2026-12-23";
    }
  }

  function createDefaultProfile() {
    return {
      version: HUB_VERSION,
      gold: 300,
      honor: 0,
      weaponLv: 1,
      armorLv: 1,
      mountLv: 1,
      battlesWon: 0,
      bossesDefeated: [],
      consumables: {
        herb_potion: 2,
        war_ration: 1,
        boss_map: 0
      },
      lastActiveDay: todayStamp(),
      streakDays: 1,
      dailyClaimedDay: "",
      dailyProgress: {
        day: todayStamp(),
        battles: 0,
        harvests: 0
      }
    };
  }

  function loadProfile() {
    var def = createDefaultProfile();
    var saved = safeGetJSON(STORAGE_KEY, null);
    if (!saved) return def;
    var p = Object.assign({}, def, saved);
    p.consumables = Object.assign({}, def.consumables, saved.consumables || {});
    p.bossesDefeated = Array.isArray(saved.bossesDefeated) ? saved.bossesDefeated.slice() : [];
    p.dailyProgress = Object.assign({}, def.dailyProgress, saved.dailyProgress || {});
    var today = todayStamp();
    if (p.dailyProgress.day !== today) {
      p.dailyProgress = { day: today, battles: 0, harvests: 0 };
    }
    if (p.lastActiveDay !== today) {
      p.streakDays = Math.min(365, (Number(p.streakDays) || 0) + 1);
      p.lastActiveDay = today;
    }
    return p;
  }

  var profile = loadProfile();

  function saveProfile() {
    var ok = safeSetJSON(STORAGE_KEY, profile);
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
    } catch (_) {}
    return ok;
  }

  function spendGold(amount, reason) {
    var cost = Math.max(0, Math.round(Number(amount) || 0));
    if (cost <= 0) return { ok: true, gold: profile.gold };
    if (profile.gold < cost) {
      return { ok: false, gold: profile.gold, message: "เบี้ยทองไม่พอครับ" };
    }
    profile.gold -= cost;
    saveProfile();
    refreshQuickStatusUI();
    return { ok: true, gold: profile.gold, reason: reason || "" };
  }

  var UPGRADE_COSTS = {
    1: 120,
    2: 240,
    3: 420,
    4: 680
  };

  var ITEM_SHOP = {
    herb_potion: {
      id: "herb_potion",
      name: "ยาสมุนไพรฟื้นพลัง (+35 HP ในศึก)",
      price: 60
    },
    war_ration: {
      id: "war_ration",
      name: "เสบียงทัพฉุกเฉิน (+25 เสบียง)",
      price: 55
    },
    boss_map: {
      id: "boss_map",
      name: "ลายแทงบอสลับ (ปลดล็อกบอสลับทุกด่านทันที)",
      price: 220
    }
  };

  var SECRET_BOSSES = [
    {
      id: "boss_northern_tiger",
      title: "ขุนศึกพยัคฆ์แดนเหนือ",
      eraTag: "แรงบันดาลใจยุคสุโขทัย-ล้านนา",
      disclaimer: "ด่านท้าทายสมมติเชิงยุทธวิธี (ได้รับแรงบันดาลใจจากประวัติศาสตร์ไทย)",
      unlockWins: 1,
      maxHp: 135,
      atk: 20,
      rewardGold: 180,
      rewardHonor: 45,
      taunt: "เสียงกลองศึกดังก้องจากแนวเขา! เจ้ากล้าท้าชิงคมดาบกับพยัคฆ์แดนเหนือเชียวรึ"
    },
    {
      id: "boss_siam_corsair",
      title: "จอมทัพเรือสลัดอ่าวสยาม",
      eraTag: "แรงบันดาลใจยุคอยุธยาตอนปลาย",
      disclaimer: "ด่านท้าทายสมมติเชิงยุทธวิธี (ได้รับแรงบันดาลใจจากประวัติศาสตร์ไทย)",
      unlockWins: 2,
      maxHp: 160,
      atk: 24,
      rewardGold: 240,
      rewardHonor: 60,
      taunt: "ปืนใหญ่หน้าเรือพร้อมยิง! ฟังเสียงทิศทางกระสุนให้ดี อย่าหลบผิดฝั่งล่ะ"
    },
    {
      id: "boss_fortress_lion",
      title: "ราชสีห์ป้อมปราการบูรพา",
      eraTag: "แรงบันดาลใจยุครัตนโกสินทร์ตอนต้น",
      disclaimer: "ด่านท้าทายสมมติเชิงยุทธวิธี (ได้รับแรงบันดาลใจจากประวัติศาสตร์ไทย)",
      unlockWins: 3,
      maxHp: 190,
      atk: 27,
      rewardGold: 320,
      rewardHonor: 80,
      taunt: "กำแพงป้อมนี้ไม่เคยแตก! หากเจ้าปัดป้องจังหวะสายฟ้าไม่ทัน ก็เตรียมถอยทัพได้เลย"
    },
    {
      id: "boss_cyber_2569",
      title: "เงาจักรกลยุทธวิธี พ.ศ. 2569",
      eraTag: "ด่านพิเศษสมมติยุคปัจจุบัน",
      disclaimer: "ด่านท้าทายสมมติเชิงยุทธวิธี (ไม่ใช่เหตุการณ์จริง สร้างเพื่อฝึกไหวพริบ)",
      unlockWins: 4,
      maxHp: 225,
      atk: 31,
      rewardGold: 450,
      rewardHonor: 120,
      taunt: "ระบบเรดาร์ล็อกเป้าแล้ว! ฝูงโดรนยุทธวิธีจะสลับทิศโจมตีซ้าย กลาง ขวา จงฟังเสียงให้แม่น"
    }
  ];

  var bossFight = {
    active: false,
    boss: null,
    turn: 0,
    playerHp: 100,
    playerMaxHp: 100,
    bossHp: 100,
    bossMaxHp: 100,
    rage: 0,
    telegraphDir: "center",
    telegraphActive: false,
    lastLog: ""
  };

  function getSFX() {
    return typeof window !== "undefined" ? window.ThaiHistoryCombatSFX : null;
  }

  function announce(msg, priority) {
    if (typeof window !== "undefined" && typeof window.announceScreenReader === "function") {
      window.announceScreenReader(msg, priority || "polite", { force: true });
    }
  }

  function getCombatBonuses() {
    return {
      atkBonus: (profile.weaponLv - 1) * 4,
      hpBonus: (profile.armorLv - 1) * 12,
      defBonus: (profile.armorLv - 1) * 3,
      critBonus: (profile.mountLv - 1) * 5
    };
  }

  function addReward(goldDelta, honorDelta, sourceType) {
    var g = Math.max(0, Math.round(Number(goldDelta) || 0));
    var h = Math.max(0, Math.round(Number(honorDelta) || 0));
    profile.gold += g;
    profile.honor += h;
    var today = todayStamp();
    if (profile.dailyProgress.day !== today) {
      profile.dailyProgress = { day: today, battles: 0, harvests: 0 };
    }
    if (sourceType === "battle") {
      profile.battlesWon += 1;
      profile.dailyProgress.battles += 1;
    } else if (sourceType === "harvest") {
      profile.dailyProgress.harvests += 1;
    }
    saveProfile();
    refreshQuickStatusUI();
    return { gold: profile.gold, honor: profile.honor };
  }

  function grantConsumable(itemId, qty) {
    var n = Math.max(1, Math.round(Number(qty) || 1));
    if (!profile.consumables) profile.consumables = {};
    profile.consumables[itemId] = (profile.consumables[itemId] || 0) + n;
    saveProfile();
    refreshQuickStatusUI();
    return profile.consumables[itemId];
  }

  function useConsumable(itemId) {
    if (!profile.consumables || (profile.consumables[itemId] || 0) <= 0) {
      return { ok: false, message: "ไม่มีไอเทมนี้ในคลังแล้วครับ" };
    }
    profile.consumables[itemId] -= 1;
    saveProfile();
    refreshQuickStatusUI();
    return { ok: true, remaining: profile.consumables[itemId] };
  }

  function upgradeGear(slot) {
    var keyMap = { weapon: "weaponLv", armor: "armorLv", mount: "mountLv" };
    var labelMap = { weapon: "อาวุธคู่กาย", armor: "ชุดเกราะป้องกัน", mount: "พาหนะศึก" };
    var prop = keyMap[slot];
    if (!prop) return { ok: false, message: "ไม่พบช่องอัปเกรดนี้" };
    var lv = profile[prop] || 1;
    if (lv >= 5) {
      return { ok: false, message: labelMap[slot] + " อยู่ที่ระดับสูงสุด (ระดับ 5) แล้วครับ" };
    }
    var cost = UPGRADE_COSTS[lv] || 680;
    if (profile.gold < cost) {
      return { ok: false, message: "เบี้ยทองไม่พอครับ ต้องการ " + cost + " เบี้ย (ตอนนี้มี " + profile.gold + " เบี้ย)" };
    }
    profile.gold -= cost;
    profile[prop] = lv + 1;
    saveProfile();
    var sfx = getSFX();
    if (sfx && typeof sfx.playForgeUpgrade === "function") sfx.playForgeUpgrade();
    var msg = "ตีบวกสำเร็จ! " + labelMap[slot] + " เลื่อนเป็นระดับ " + profile[prop] + " แล้ว (เหลือเบี้ยทอง " + profile.gold + " เบี้ย)";
    refreshQuickStatusUI();
    renderArmoryUI();
    announce(msg, "polite");
    return { ok: true, level: profile[prop], gold: profile.gold, message: msg };
  }

  function buyShopItem(itemId) {
    var item = ITEM_SHOP[itemId];
    if (!item) return { ok: false, message: "ไม่พบสินค้านี้ในคลัง" };
    if (profile.gold < item.price) {
      return { ok: false, message: "เบี้ยทองไม่พอครับ ต้องการ " + item.price + " เบี้ย (ตอนนี้มี " + profile.gold + " เบี้ย)" };
    }
    profile.gold -= item.price;
    profile.consumables[itemId] = (profile.consumables[itemId] || 0) + 1;
    saveProfile();
    var sfx = getSFX();
    if (sfx && typeof sfx.playHarvestChime === "function") sfx.playHarvestChime();
    var msg = "ซื้อ " + item.name + " สำเร็จ! ตอนนี้มี " + profile.consumables[itemId] + " ชิ้น (เหลือเบี้ยทอง " + profile.gold + " เบี้ย)";
    refreshQuickStatusUI();
    renderArmoryUI();
    announce(msg, "polite");
    return { ok: true, qty: profile.consumables[itemId], gold: profile.gold, message: msg };
  }

  function claimDailyBonus() {
    var today = todayStamp();
    if (profile.dailyClaimedDay === today) {
      return { ok: false, message: "วันนี้รับโบนัสภารกิจประจำวันไปแล้วครับ" };
    }
    var done = (profile.dailyProgress.battles || 0) >= 1 || (profile.dailyProgress.harvests || 0) >= 1;
    if (!done) {
      return { ok: false, message: "ยังไม่ครบเงื่อนไขครับ แค่ชนะศึกหรือดวลบอท 1 ครั้ง หรือเก็บเกี่ยวพืช 1 แปลงวันนี้ก็รับได้ทันที" };
    }
    profile.dailyClaimedDay = today;
    profile.gold += 150;
    profile.honor += 25;
    saveProfile();
    var sfx = getSFX();
    if (sfx && typeof sfx.playVictoryFanfare === "function") sfx.playVictoryFanfare();
    var msg = "รับโบนัสประจำวันสำเร็จ! ได้รับ +150 เบี้ยทอง และ +25 เกียรติยศ (ต่อเนื่อง " + profile.streakDays + " วัน)";
    refreshQuickStatusUI();
    renderArmoryUI();
    announce(msg, "polite");
    return { ok: true, gold: profile.gold, honor: profile.honor, message: msg };
  }

  function isBossUnlocked(bossId) {
    var b = SECRET_BOSSES.find(function (x) { return x.id === bossId; });
    if (!b) return false;
    if ((profile.consumables.boss_map || 0) > 0) return true;
    return (profile.battlesWon || 0) >= b.unlockWins;
  }

  function dirToThai(dir) {
    if (dir === "left") return "ฝั่งซ้าย";
    if (dir === "right") return "ฝั่งขวา";
    return "ตรงกลาง";
  }

  function pickNextDir() {
    var dirs = ["left", "center", "right"];
    return dirs[Math.floor(Math.random() * dirs.length)];
  }

  function startSecretBoss(bossId) {
    var b = SECRET_BOSSES.find(function (x) { return x.id === bossId; });
    if (!b) return { ok: false, message: "ไม่พบด่านบอสลับนี้" };
    if (!isBossUnlocked(bossId)) {
      return {
        ok: false,
        message: "ด่าน " + b.title + " ยังล็อกอยู่ครับ ต้องชนะศึกหรือดวลบอทครบ " + b.unlockWins + " ครั้ง หรือซื้อลายแทงบอสลับก่อน"
      };
    }
    var bonus = getCombatBonuses();
    var maxHp = 110 + bonus.hpBonus;
    bossFight = {
      active: true,
      boss: b,
      turn: 1,
      playerHp: maxHp,
      playerMaxHp: maxHp,
      bossHp: b.maxHp,
      bossMaxHp: b.maxHp,
      rage: 0,
      telegraphDir: pickNextDir(),
      telegraphActive: false,
      lastLog: "เริ่มศึกบอสลับ: " + b.title + "! " + b.taunt
    };
    var sfx = getSFX();
    if (sfx && typeof sfx.playWarDrum === "function") sfx.playWarDrum();
    renderArmoryUI();
    announce(bossFight.lastLog, "assertive");
    return { ok: true, state: bossFight };
  }

  function resolveBossAction(action) {
    if (!bossFight.active || !bossFight.boss) {
      return { ok: false, message: "ยังไม่ได้เริ่มศึกบอสลับครับ" };
    }
    var sfx = getSFX();
    var bonus = getCombatBonuses();
    var b = bossFight.boss;
    var logs = [];
    var dmgToBoss = 0;
    var dmgToPlayer = 0;

    if (action === "heal") {
      var used = useConsumable("herb_potion");
      if (!used.ok) {
        announce(used.message, "polite");
        return used;
      }
      bossFight.playerHp = Math.min(bossFight.playerMaxHp, bossFight.playerHp + 35);
      if (sfx && typeof sfx.playHealChime === "function") sfx.playHealChime();
      logs.push("คุณดื่มยาสมุนไพรฟื้นพลัง +35 HP (เหลือยา " + used.remaining + " ขวด)");
    } else if (action === "ultimate") {
      if (bossFight.rage < 100) {
        var msgRage = "เกจไม้ตายยังไม่เต็มครับ (ตอนนี้ " + bossFight.rage + "%)";
        announce(msgRage, "polite");
        return { ok: false, message: msgRage };
      }
      dmgToBoss = 52 + bonus.atkBonus * 2;
      bossFight.rage = 0;
      if (sfx && typeof sfx.playCriticalHit === "function") sfx.playCriticalHit();
      logs.push("ปลดปล่อยท่าไม้ตายราชสีห์พิฆาต! สร้างความเสียหายรุนแรง " + dmgToBoss + " หน่วย!");
    } else if (action === "parry_left" || action === "parry_center" || action === "parry_right") {
      var chosenDir = action.replace("parry_", "");
      if (bossFight.telegraphActive && chosenDir === bossFight.telegraphDir) {
        dmgToBoss = 34 + bonus.atkBonus + bonus.critBonus;
        bossFight.rage = Math.min(100, bossFight.rage + 35);
        if (sfx && typeof sfx.playCriticalHit === "function") sfx.playCriticalHit();
        logs.push("ปัดป้องถูกทิศ (" + dirToThai(chosenDir) + ") สำเร็จ! สวนกลับคริติคอล " + dmgToBoss + " หน่วย และบล็อกท่าไม้ตายบอสได้หมด!");
        bossFight.telegraphActive = false;
      } else {
        dmgToBoss = 12 + Math.floor(bonus.atkBonus / 2);
        bossFight.rage = Math.min(100, bossFight.rage + 20);
        if (sfx && typeof sfx.playShieldBlock === "function") sfx.playShieldBlock();
        logs.push("ตั้งรับทาง" + dirToThai(chosenDir) + " ลดแรงปะทะและสวนเบาๆ " + dmgToBoss + " หน่วย");
      }
    } else {
      // standard strike
      dmgToBoss = 20 + bonus.atkBonus + Math.floor(Math.random() * 8);
      bossFight.rage = Math.min(100, bossFight.rage + 25);
      if (sfx && typeof sfx.playSwordClash === "function") sfx.playSwordClash();
      logs.push("คุณบุกฟันใส่ " + b.title + " ทำดาเมจ " + dmgToBoss + " หน่วย!");
    }

    bossFight.bossHp = Math.max(0, bossFight.bossHp - dmgToBoss);

    if (bossFight.bossHp <= 0) {
      bossFight.active = false;
      if (profile.bossesDefeated.indexOf(b.id) === -1) {
        profile.bossesDefeated.push(b.id);
      }
      addReward(b.rewardGold, b.rewardHonor, "battle");
      if (sfx && typeof sfx.playVictoryFanfare === "function") sfx.playVictoryFanfare();
      logs.push("ชัยชนะเด็ดขาด! คุณปราบ " + b.title + " ได้สำเร็จ รับรางวัล +" + b.rewardGold + " เบี้ยทอง และ +" + b.rewardHonor + " เกียรติยศ!");
      bossFight.lastLog = logs.join(" ");
      renderArmoryUI();
      announce(bossFight.lastLog, "assertive");
      return { ok: true, finished: true, won: true, log: bossFight.lastLog };
    }

    // Boss turn
    var rawAtk = b.atk + (bossFight.bossHp < bossFight.bossMaxHp * 0.4 ? 6 : 0);
    if (bossFight.telegraphActive) {
      dmgToPlayer = Math.max(6, Math.round(rawAtk * 1.45) - bonus.defBonus);
      bossFight.telegraphActive = false;
      logs.push(b.title + " ฟาดท่าหนักจาก" + dirToThai(bossFight.telegraphDir) + "! คุณเสียพลัง " + dmgToPlayer + " หน่วย");
    } else if (action && action.indexOf("parry_") === 0) {
      dmgToPlayer = Math.max(2, Math.round(rawAtk * 0.45) - bonus.defBonus);
      logs.push("บอสโจมตีสวนแต่ติดโล่ป้องกัน คุณเสียพลังเพียง " + dmgToPlayer + " หน่วย");
    } else {
      dmgToPlayer = Math.max(4, rawAtk - bonus.defBonus);
      logs.push(b.title + " ตอบโต้กลับ คุณเสียพลัง " + dmgToPlayer + " หน่วย");
    }

    bossFight.playerHp = Math.max(0, bossFight.playerHp - dmgToPlayer);

    if (bossFight.playerHp <= 0) {
      bossFight.active = false;
      if (sfx && typeof sfx.playDefeatHorn === "function") sfx.playDefeatHorn();
      logs.push("พลังชีวิตหมดลง! แนะนำให้อัปเกรดอาวุธหรือเกราะในโรงตีเหล็กแล้วกลับมาแก้มือใหม่ครับ");
      bossFight.lastLog = logs.join(" ");
      renderArmoryUI();
      announce(bossFight.lastLog, "assertive");
      return { ok: true, finished: true, won: false, log: bossFight.lastLog };
    }

    bossFight.turn += 1;
    // Every even turn, telegraph a directional heavy strike!
    if (bossFight.turn % 2 === 0) {
      bossFight.telegraphActive = true;
      bossFight.telegraphDir = pickNextDir();
      if (sfx && typeof sfx.playDirectionalWarning === "function") {
        sfx.playDirectionalWarning(bossFight.telegraphDir);
      } else if (sfx && typeof sfx.playEnemyWarning === "function") {
        sfx.playEnemyWarning();
      }
      logs.push("คำเตือน! บอสกำลังชาร์จท่าหนักจาก" + dirToThai(bossFight.telegraphDir) + " ให้กดปัดป้องทาง" + dirToThai(bossFight.telegraphDir) + " เพื่อสวนคริติคอล!");
    }

    bossFight.lastLog = logs.join(" ");
    renderArmoryUI();
    announce(bossFight.lastLog, "assertive");
    return { ok: true, finished: false, state: bossFight, log: bossFight.lastLog };
  }

  function refreshQuickStatusUI() {
    if (typeof document === "undefined") return;
    var el = document.getElementById("hub-quick-status-line");
    if (el) {
      el.textContent =
        "คลังกลาง: " + profile.gold + " เบี้ยทอง | เกียรติยศ " + profile.honor +
        " | อาวุธ Lv." + profile.weaponLv + " เกราะ Lv." + profile.armorLv + " พาหนะ Lv." + profile.mountLv +
        " | ยาฟื้นพลัง " + (profile.consumables.herb_potion || 0) + " | ต่อเนื่อง " + profile.streakDays + " วัน";
    }
  }

  function renderArmoryUI() {
    if (typeof document === "undefined") return;
    var summary = document.getElementById("armory-status-summary");
    var bonus = getCombatBonuses();
    if (summary) {
      summary.textContent =
        "เบี้ยทอง: " + profile.gold + " เบี้ย | เกียรติยศ: " + profile.honor +
        " | อาวุธระดับ " + profile.weaponLv + " (+" + bonus.atkBonus + " โจมตี)" +
        " | เกราะระดับ " + profile.armorLv + " (+" + bonus.hpBonus + " เลือด, +" + bonus.defBonus + " ป้องกัน)" +
        " | พาหนะระดับ " + profile.mountLv + " (+" + bonus.critBonus + " สวนคริติคอล)" +
        " | ยาสมุนไพร: " + (profile.consumables.herb_potion || 0) +
        " | เสบียง: " + (profile.consumables.war_ration || 0);
    }

    var wBtn = document.getElementById("btn-upg-weapon");
    if (wBtn) {
      wBtn.textContent = profile.weaponLv >= 5
        ? "อาวุธคู่กาย ระดับ 5 (สูงสุดแล้ว)"
        : "ตีบวกอาวุธ เป็นระดับ " + (profile.weaponLv + 1) + " (" + UPGRADE_COSTS[profile.weaponLv] + " เบี้ย)";
    }
    var aBtn = document.getElementById("btn-upg-armor");
    if (aBtn) {
      aBtn.textContent = profile.armorLv >= 5
        ? "ชุดเกราะป้องกัน ระดับ 5 (สูงสุดแล้ว)"
        : "ตีบวกเกราะ เป็นระดับ " + (profile.armorLv + 1) + " (" + UPGRADE_COSTS[profile.armorLv] + " เบี้ย)";
    }
    var mBtn = document.getElementById("btn-upg-mount");
    if (mBtn) {
      mBtn.textContent = profile.mountLv >= 5
        ? "พาหนะศึก ระดับ 5 (สูงสุดแล้ว)"
        : "ฝึกพาหนะศึก เป็นระดับ " + (profile.mountLv + 1) + " (" + UPGRADE_COSTS[profile.mountLv] + " เบี้ย)";
    }

    var dailyInfo = document.getElementById("armory-daily-status");
    if (dailyInfo) {
      var today = todayStamp();
      if (profile.dailyClaimedDay === today) {
        dailyInfo.textContent = "ภารกิจประจำวัน: รับโบนัสวันนี้เรียบร้อยแล้ว (เข้าเล่นต่อเนื่อง " + profile.streakDays + " วัน)";
      } else {
        dailyInfo.textContent =
          "ภารกิจประจำวัน: ชนะศึกหรือดวลบอท " + (profile.dailyProgress.battles || 0) + "/1 ครั้ง หรือ เก็บเกี่ยวพืช " +
          (profile.dailyProgress.harvests || 0) + "/1 แปลง เพื่อรับ +150 เบี้ยทอง";
      }
    }

    var bossList = document.getElementById("secret-boss-list");
    if (bossList) {
      bossList.innerHTML = "";
      SECRET_BOSSES.forEach(function (b) {
        var unlocked = isBossUnlocked(b.id);
        var defeated = profile.bossesDefeated.indexOf(b.id) !== -1;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = unlocked ? "btn btn-primary btn-block" : "btn btn-block";
        btn.textContent =
          b.title + " (" + b.eraTag + ") - รางวัล " + b.rewardGold + " เบี้ย" +
          (defeated ? " [พิชิตแล้ว]" : unlocked ? " [พร้อมท้าสู้]" : " [ล็อก: ชนะ " + b.unlockWins + " ศึก หรือใช้ลายแทง]");
        btn.addEventListener("click", function () {
          var res = startSecretBoss(b.id);
          if (!res.ok) announce(res.message, "polite");
        });
        bossList.appendChild(btn);
      });
    }

    var arenaBox = document.getElementById("secret-boss-arena");
    if (arenaBox) {
      if (bossFight.active && bossFight.boss) {
        arenaBox.classList.remove("hidden");
        arenaBox.removeAttribute("hidden");
        arenaBox.setAttribute("aria-hidden", "false");
        var hud = document.getElementById("secret-boss-hud");
        if (hud) {
          hud.textContent =
            "เทิร์น " + bossFight.turn + " | คุณ HP: " + bossFight.playerHp + "/" + bossFight.playerMaxHp +
            " | เกจไม้ตาย: " + bossFight.rage + "% | " + bossFight.boss.title +
            " HP: " + bossFight.bossHp + "/" + bossFight.bossMaxHp +
            (bossFight.telegraphActive ? " | คำเตือนบอสเตรียมฟาดจาก" + dirToThai(bossFight.telegraphDir) + "!" : "");
        }
        var logEl = document.getElementById("secret-boss-log");
        if (logEl) logEl.textContent = bossFight.lastLog;
      } else {
        var logEl2 = document.getElementById("secret-boss-log");
        if (logEl2 && bossFight.lastLog) logEl2.textContent = bossFight.lastLog;
      }
    }
  }

  function openArmoryScreen() {
    if (typeof window !== "undefined" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-armory-hub");
    }
    refreshQuickStatusUI();
    renderArmoryUI();
    announce("เปิดโรงตีเหล็ก คลังยุทธภัณฑ์ และด่านบอสลับแล้วครับ", "polite");
  }

  function bindArmoryAndHotkeys() {
    if (typeof document === "undefined") return;
    refreshQuickStatusUI();

    var bindClick = function (id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };

    bindClick("btn-quick-armory", openArmoryScreen);
    bindClick("btn-open-armory-hub", openArmoryScreen);
    bindClick("btn-quick-war", function () {
      if (window.ThaiHistoryWarStrategy && typeof window.ThaiHistoryWarStrategy.openWarStrategyScreen === "function") {
        window.ThaiHistoryWarStrategy.openWarStrategyScreen();
      }
    });
    bindClick("btn-quick-bot", function () {
      if (window.ThaiHistoryBotAI && typeof window.ThaiHistoryBotAI.openBotArenaScreen === "function") {
        window.ThaiHistoryBotAI.openBotArenaScreen();
      }
    });
    bindClick("btn-quick-farm", function () {
      if (window.ThaiHistoryFarming && typeof window.ThaiHistoryFarming.openFarmingScreen === "function") {
        window.ThaiHistoryFarming.openFarmingScreen();
      }
    });

    bindClick("btn-upg-weapon", function () { upgradeGear("weapon"); });
    bindClick("btn-upg-armor", function () { upgradeGear("armor"); });
    bindClick("btn-upg-mount", function () { upgradeGear("mount"); });
    bindClick("btn-buy-herb-potion", function () { buyShopItem("herb_potion"); });
    bindClick("btn-buy-war-ration", function () { buyShopItem("war_ration"); });
    bindClick("btn-buy-boss-map", function () { buyShopItem("boss_map"); });
    bindClick("btn-claim-daily-hub", function () {
      var r = claimDailyBonus();
      if (!r.ok) announce(r.message, "polite");
    });

    bindClick("btn-boss-strike", function () { resolveBossAction("strike"); });
    bindClick("btn-boss-parry-left", function () { resolveBossAction("parry_left"); });
    bindClick("btn-boss-parry-center", function () { resolveBossAction("parry_center"); });
    bindClick("btn-boss-parry-right", function () { resolveBossAction("parry_right"); });
    bindClick("btn-boss-ultimate", function () { resolveBossAction("ultimate"); });
    bindClick("btn-boss-heal", function () { resolveBossAction("heal"); });

    // Non-conflicting Blind-First Keyboard Shortcuts (Alt+S, Alt+R, Alt+H)
    document.addEventListener("keydown", function (ev) {
      if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      var k = String(ev.key || "").toLowerCase();
      if (k === "s") {
        ev.preventDefault();
        var bonus = getCombatBonuses();
        announce(
          "สถานะปัจจุบัน: เบี้ยทอง " + profile.gold + " เบี้ย เกียรติยศ " + profile.honor +
          " อาวุธระดับ " + profile.weaponLv + " (+" + bonus.atkBonus + " โจมตี) เกราะระดับ " + profile.armorLv +
          " ยาสมุนไพร " + (profile.consumables.herb_potion || 0) + " ขวด",
          "assertive"
        );
      } else if (k === "r") {
        ev.preventDefault();
        var repeatBtn = document.getElementById("btn-repeat-last-speech");
        if (repeatBtn) repeatBtn.click();
      } else if (k === "h") {
        ev.preventDefault();
        var backBtn = document.querySelector("section.screen:not(.hidden) .btn-standard-back");
        if (backBtn) backBtn.click();
      }
    });

    // Global Runtime Stability Guard: never silently freeze on uncaught async errors
    if (typeof window !== "undefined") {
      window.addEventListener("unhandledrejection", function (ev) {
        try {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        } catch (_) {}
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindArmoryAndHotkeys);
    } else {
      bindArmoryAndHotkeys();
    }
  }

  var api = {
    version: HUB_VERSION,
    SECRET_BOSSES: SECRET_BOSSES,
    ITEM_SHOP: ITEM_SHOP,
    UPGRADE_COSTS: UPGRADE_COSTS,
    safeGetJSON: safeGetJSON,
    safeSetJSON: safeSetJSON,
    getProfile: function () { return profile; },
    resetProfile: function () { profile = createDefaultProfile(); saveProfile(); return profile; },
    getCombatBonuses: getCombatBonuses,
    addReward: addReward,
    awardReward: addReward,
    spendGold: spendGold,
    grantConsumable: grantConsumable,
    useConsumable: useConsumable,
    upgradeGear: upgradeGear,
    buyShopItem: buyShopItem,
    claimDailyBonus: claimDailyBonus,
    isBossUnlocked: isBossUnlocked,
    startSecretBoss: startSecretBoss,
    resolveBossAction: resolveBossAction,
    isBossFightActive: function () { return !!bossFight.active; },
    abortBossFight: function () { bossFight.active = false; },
    openArmoryScreen: openArmoryScreen,
    refreshQuickStatusUI: refreshQuickStatusUI
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryPlayerHub = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
