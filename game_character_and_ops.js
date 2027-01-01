/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Character Creation, Direct-to-Walk Login & System Operations)
 * 100% original blind-first accessible module.
 * Features:
 *   1. Blind-friendly 1-step Character Creation (Name, 8 Starting Eras, 4 Historical Social Classes, 4 Innate Talents)
 *   2. Direct-to-Walk-World post-login flow (new players create character -> enter walkable city; returning players enter walkable city directly)
 *   3. Self-Healing System Keeper with 3-in-10-minute loop protection (repairs corrupt/missing fields without ever deleting player inventory or coins)
 *   4. Safe Local Cache & Temp Cleaner (preserves all player saves)
 *   5. Admin Server Operations (Alt+O): Server Garbage Cleanup, Remote Restart & Force-Update, Maintenance Mode, and Client Broadcast Listener
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var SUPER_ADMIN_UID = "rlruYYwU5ZMJiVQYBv61oT87wPo1";

  var PROFILE_KEY = "th_character_profile_v15_9";
  var KEEPER_LOG_KEY = "th_sys_keeper_log_v15_9";
  var WORLD_KEY = "th_living_world_v15_3";
  var SURVIVAL_KEY = "th_living_survival_v15_6";
  var DEPTH_KEY = "th_historical_depth_v15_7";

  var BOOT_TS = Date.now();
  var lastHandledBroadcastTs = 0;
  var broadcastTimer = null;

  var ERAS_START_MAP = [
    { id: "sukhothai", cityId: "skt_capital", name: "ยุคสุโขทัย (พ.ศ. 1792 - 1981)", cityName: "เมืองสุโขทัย" },
    { id: "ayutthaya_early", cityId: "aye_capital", name: "ยุคอยุธยาตอนต้น (พ.ศ. 1893 - 1991)", cityName: "เกาะเมืองกรุงศรีอยุธยา" },
    { id: "ayutthaya_mid", cityId: "aym_bangkaja", name: "ยุคอยุธยาตอนกลาง (พ.ศ. 1991 - 2231)", cityName: "ท่าเรือบางกะจะ กรุงศรีอยุธยา" },
    { id: "ayutthaya_late", cityId: "ayl_paphalueang", name: "ยุคอยุธยาตอนปลาย (พ.ศ. 2231 - 2310)", cityName: "ย่านป่าผ้าเหลือง กรุงศรีอยุธยา" },
    { id: "thonburi", cityId: "thb_capital", name: "ยุคกรุงธนบุรี (พ.ศ. 2310 - 2325)", cityName: "กรุงธนบุรี (พระราชวังเดิม)" },
    { id: "rattanakosin_early", cityId: "rte_phranakhon", name: "ยุครัตนโกสินทร์ตอนต้น (รัชกาลที่ 1 - 3)", cityName: "พระนคร (ท่าเตียน-สำเพ็ง)" },
    { id: "rattanakosin_reform", cityId: "rtr_charoenkrung", name: "ยุครัตนโกสินทร์ปฏิรูป (รัชกาลที่ 4 - 7)", cityName: "พระนคร (ถนนเจริญกรุง-หัวลำโพง)" },
    { id: "modern", cityId: "mod_bkk", name: "ยุคสมัยใหม่และปัจจุบัน", cityName: "กรุงเทพมหานคร" }
  ];

  var SOCIAL_CLASSES = [
    {
      id: "commoner",
      name: "ไพร่สามัญชนคนขยัน",
      desc: "เริ่มพร้อมข้าวห่อ 3 ชิ้น และแรงกายเต็มร้อย เหมาะกับสายสำรวจและเอาตัวรอด",
      bonusCoins: 15,
      bonusItem: "rice_pack",
      bonusQty: 3
    },
    {
      id: "merchant",
      name: "พ่อค้าวาณิช",
      desc: "เริ่มพร้อมทุนค้าขายเพิ่ม 60 เหรียญ เหมาะกับสายซื้อขายข้ามเมืองและตลาดกลาง",
      bonusCoins: 60,
      bonusItem: null,
      bonusQty: 0
    },
    {
      id: "artisan",
      name: "ช่างฝีมือหลวง",
      desc: "เริ่มพร้อมไม้ไผ่ 4 ชิ้น และแร่เหล็ก 2 ชิ้น เหมาะกับสายตีเหล็กและตัดเย็บเสื้อผ้า",
      bonusCoins: 25,
      bonusItem: "bamboo",
      bonusQty: 4
    },
    {
      id: "scholar",
      name: "ศิษย์วัดและนักปราชญ์",
      desc: "เริ่มพร้อมสมุนไพร 3 ชิ้น และบุญบารมีเริ่มต้น เหมาะกับสายเควสต์และบันทึกพงศาวดาร",
      bonusCoins: 30,
      bonusItem: "herb",
      bonusQty: 3
    }
  ];

  var INNATE_TALENTS = [
    { id: "keen_ears", name: "หูทิพย์ฟังเสียงรอบทิศ", desc: "จับทิศทางเสียงเรดาร์และเสียงสัตว์ป่าได้แม่นยำขึ้น" },
    { id: "swift_feet", name: "ฝีเท้าไวเดินทางคล่อง", desc: "เดินสำรวจข้ามย่านและข้ามเมืองได้คล่องแคล่วประหยัดแรง" },
    { id: "silver_tongue", name: "วาจาดีค้าขายคล่อง", desc: "เจรจาซื้อขายและสร้างความสนิทกับชาวบ้านในยุคต่าง ๆ ได้ไว" },
    { id: "resilient", name: "ทรหดอดทนไม่เหนื่อยง่าย", desc: "ทนทานต่อความกระหาย สภาพอากาศ และภัยพิบัติทางประวัติศาสตร์" }
  ];

  function announce(msg, prio) {
    try {
      if (typeof window !== "undefined" && typeof window.announce === "function") {
        window.announce(String(msg || ""), prio || "polite");
      }
    } catch (_) {}
  }

  function playOpsRealSfx(id, vol) {
    try {
      var ra = (typeof window !== "undefined") ? (window.THRealAudio || window.ThaiHistoryRealAudio) : null;
      if (ra && typeof ra.playRealSfx === "function") {
        ra.playRealSfx(id, { volume: typeof vol === "number" ? vol : 0.85 });
      }
    } catch (_) {}
  }

  function ensureSuperAdminForOps(statusOut) {
    if (typeof window !== "undefined" && typeof window.ThaiHistoryEnsureSuperAdminSession === "function") {
      return window.ThaiHistoryEnsureSuperAdminSession({ interactive: true }).then(function (sess) {
        if (sess && sess.pendingRedirect) {
          if (statusOut) statusOut.textContent = sess.message || "กำลังเปลี่ยนหน้าไปยืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุด...";
          announce(statusOut ? statusOut.textContent : "กำลังเปลี่ยนหน้าไปยืนยันตัวตนบัญชี Google ครับ", "polite");
          return sess;
        }
        if (!sess || !sess.ok) {
          var errMsg = (sess && sess.message) || "กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุดก่อนส่งคำสั่งครับ";
          if (statusOut) statusOut.textContent = errMsg;
          announce(errMsg, "assertive");
          return sess || { ok: false, message: errMsg };
        }
        return sess;
      });
    }
    return Promise.resolve({ ok: true });
  }

  function safeGetStorage(key) {
    try {
      return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, val);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function safeRemoveStorage(key) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(key);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function parseJsonSafe(raw) {
    if (!raw || typeof raw !== "string") return null;
    try {
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object") ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function getEraMeta(eraId) {
    for (var i = 0; i < ERAS_START_MAP.length; i++) {
      if (ERAS_START_MAP[i].id === eraId) return ERAS_START_MAP[i];
    }
    return ERAS_START_MAP[0];
  }

  function getClassMeta(classId) {
    for (var i = 0; i < SOCIAL_CLASSES.length; i++) {
      if (SOCIAL_CLASSES[i].id === classId) return SOCIAL_CLASSES[i];
    }
    return SOCIAL_CLASSES[0];
  }

  function getTalentMeta(talentId) {
    for (var i = 0; i < INNATE_TALENTS.length; i++) {
      if (INNATE_TALENTS[i].id === talentId) return INNATE_TALENTS[i];
    }
    return INNATE_TALENTS[0];
  }

  function loadCharacterProfile() {
    var data = parseJsonSafe(safeGetStorage(PROFILE_KEY));
    if (!data || !data.createdAt) return null;
    return data;
  }

  function saveCharacterProfile(profile) {
    safeSetStorage(PROFILE_KEY, JSON.stringify(profile));
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.pushCloudSave === "function") {
        window.ThaiHistoryOnlineAccount.pushCloudSave();
      }
    } catch (_) {}
    return profile;
  }

  // =========================================================================
  // 1. SELF-HEALING SYSTEM KEEPER (Inspired by Game 2, 100% original code)
  // =========================================================================
  function getKeeperLog() {
    var parsed = parseJsonSafe(safeGetStorage(KEEPER_LOG_KEY));
    if (!parsed || !Array.isArray(parsed.autoRuns)) {
      return { autoRuns: [], totalRepairs: 0, lastReport: null };
    }
    return parsed;
  }

  function saveKeeperLog(log) {
    safeSetStorage(KEEPER_LOG_KEY, JSON.stringify(log));
  }

  function runSelfHeal(options) {
    var opts = options || {};
    var isAuto = !!opts.auto;
    var now = Date.now();
    var windowMs = 10 * 60 * 1000; // 10 minutes
    var log = getKeeperLog();

    // Filter recent auto runs within 10 minutes
    log.autoRuns = log.autoRuns.filter(function (ts) { return (now - Number(ts || 0)) < windowMs; });

    if (isAuto && log.autoRuns.length >= 3) {
      return {
        ok: true,
        repairedCount: 0,
        repairedKeys: [],
        skippedLoopGuard: true,
        summary: "ระบบซ่อมแซมอัตโนมัติพักการทำงานชั่วคราว (ครบ 3 ครั้งใน 10 นาที) เพื่อป้องกันการวนซ้ำ สามารถกดซ่อมแซมด้วยตนเองได้ครับ"
      };
    }

    var repairedKeys = [];

    // A. Inspect and repair Living World state without deleting existing inventory or coins
    var rawWorld = safeGetStorage(WORLD_KEY);
    if (rawWorld !== null) {
      var w = parseJsonSafe(rawWorld);
      var wChanged = false;
      if (!w) {
        w = { eraId: "sukhothai", cityId: "skt_capital", x: 70, y: 70, energy: 100, coins: 100, inv: {} };
        wChanged = true;
      } else {
        if (typeof w.eraId !== "string" || !w.eraId) { w.eraId = "sukhothai"; wChanged = true; }
        if (typeof w.cityId !== "string" || !w.cityId) { w.cityId = getEraMeta(w.eraId).cityId; wChanged = true; }
        if (typeof w.x !== "number" || !isFinite(w.x) || w.x < 0) { w.x = 50; wChanged = true; }
        if (typeof w.y !== "number" || !isFinite(w.y) || w.y < 0) { w.y = 50; wChanged = true; }
        if (typeof w.energy !== "number" || !isFinite(w.energy) || w.energy < 0) { w.energy = 100; wChanged = true; }
        if (typeof w.coins !== "number" || !isFinite(w.coins) || w.coins < 0) { w.coins = 0; wChanged = true; }
        if (!w.inv || typeof w.inv !== "object" || Array.isArray(w.inv)) { w.inv = {}; wChanged = true; }
      }
      if (wChanged) {
        safeSetStorage(WORLD_KEY, JSON.stringify(w));
        repairedKeys.push(WORLD_KEY);
      }
    }

    // B. Inspect and repair Living Survival state without deleting wardrobe/house
    var rawSurv = safeGetStorage(SURVIVAL_KEY);
    if (rawSurv !== null) {
      var s = parseJsonSafe(rawSurv);
      var sChanged = false;
      if (!s) {
        s = { thirst: 100, bodyTemp: 37, weather: "clear", wardrobe: {}, ownedClothes: [], house: { level: 0, furniture: [] }, skills: {} };
        sChanged = true;
      } else {
        if (typeof s.thirst !== "number" || !isFinite(s.thirst) || s.thirst < 0 || s.thirst > 100) { s.thirst = 100; sChanged = true; }
        if (typeof s.bodyTemp !== "number" || !isFinite(s.bodyTemp) || s.bodyTemp < 30 || s.bodyTemp > 43) { s.bodyTemp = 37; sChanged = true; }
        if (!s.wardrobe || typeof s.wardrobe !== "object") { s.wardrobe = {}; sChanged = true; }
        if (!Array.isArray(s.ownedClothes)) { s.ownedClothes = []; sChanged = true; }
        if (!s.house || typeof s.house !== "object") { s.house = { level: 0, furniture: [] }; sChanged = true; }
        if (!s.skills || typeof s.skills !== "object") { s.skills = {}; sChanged = true; }
      }
      if (sChanged) {
        safeSetStorage(SURVIVAL_KEY, JSON.stringify(s));
        repairedKeys.push(SURVIVAL_KEY);
      }
    }

    // C. Inspect and repair Historical Depth state without deleting chronicle or ledger
    var rawDepth = safeGetStorage(DEPTH_KEY);
    if (rawDepth !== null) {
      var d = parseJsonSafe(rawDepth);
      var dChanged = false;
      if (!d) {
        d = { factions: {}, chronicle: [], processedTx: {}, dynastyCount: 1 };
        dChanged = true;
      } else {
        if (!d.factions || typeof d.factions !== "object") { d.factions = {}; dChanged = true; }
        if (!Array.isArray(d.chronicle)) { d.chronicle = []; dChanged = true; }
        if (!d.processedTx || typeof d.processedTx !== "object") { d.processedTx = {}; dChanged = true; }
      }
      if (dChanged) {
        safeSetStorage(DEPTH_KEY, JSON.stringify(d));
        repairedKeys.push(DEPTH_KEY);
      }
    }

    // D. Inspect and repair Character Profile if present
    var rawProf = safeGetStorage(PROFILE_KEY);
    if (rawProf !== null) {
      var p = parseJsonSafe(rawProf);
      var pChanged = false;
      if (p) {
        if (typeof p.name !== "string" || !p.name.trim()) { p.name = safeGetStorage("th_online_alias_v1") || "นักเดินทางประวัติศาสตร์"; pChanged = true; }
        if (typeof p.eraId !== "string" || !p.eraId) { p.eraId = "sukhothai"; pChanged = true; }
        if (typeof p.cityId !== "string" || !p.cityId) { p.cityId = getEraMeta(p.eraId).cityId; pChanged = true; }
        if (typeof p.autoEnterWalkWorld !== "boolean") { p.autoEnterWalkWorld = true; pChanged = true; }
        if (pChanged) {
          safeSetStorage(PROFILE_KEY, JSON.stringify(p));
          repairedKeys.push(PROFILE_KEY);
        }
      }
    }

    if (repairedKeys.length > 0) {
      if (isAuto) log.autoRuns.push(now);
      log.totalRepairs = (log.totalRepairs || 0) + repairedKeys.length;
    } else if (!isAuto) {
      // Manual check clears loop guard
      log.autoRuns = [];
    }

    var summary = repairedKeys.length > 0
      ? ("ตรวจพบและซ่อมแซมข้อมูลที่เสียหายจำนวน " + repairedKeys.length + " ส่วนเรียบร้อยแล้ว โดยไม่ลบไอเทมหรือเงินในกระเป๋าครับ")
      : "ตรวจสอบข้อมูลเซฟทั้งหมดแล้ว ปกติสมบูรณ์ 100 เปอร์เซ็นต์ ไม่พบข้อมูลเสียหายครับ";

    log.lastReport = { ts: now, repairedKeys: repairedKeys, summary: summary };
    saveKeeperLog(log);

    return {
      ok: true,
      repairedCount: repairedKeys.length,
      repairedKeys: repairedKeys,
      skippedLoopGuard: false,
      summary: summary
    };
  }

  // =========================================================================
  // 2. CHARACTER CREATION & DIRECT-TO-WALK-WORLD FLOW
  // =========================================================================
  function hasExistingWorldOrCloudSave() {
    try {
      var raw = safeGetStorage(WORLD_KEY);
      var w = parseJsonSafe(raw);
      if (w && typeof w === "object" && (
        w.starterBonusApplied === true ||
        (typeof w.xp === "number" && w.xp > 0) ||
        (typeof w.level === "number" && w.level > 1) ||
        (Array.isArray(w.visitedCities) && w.visitedCities.length > 0) ||
        (typeof w.eraId === "string" && w.eraId.length > 0 && typeof w.gold === "number")
      )) {
        return true;
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getRevision === "function") {
        if (Number(window.ThaiHistoryOnlineAccount.getRevision()) > 0) return true;
      }
    } catch (_) {}
    return false;
  }

  function applyCharacterToWorld(profile, isFirstCreation) {
    var era = getEraMeta(profile.eraId);
    var cls = getClassMeta(profile.socialClass);
    var appliedLive = false;
    if (!isFirstCreation || profile.starterApplied || hasExistingWorldOrCloudSave()) {
      if (!profile.starterApplied) {
        profile.starterApplied = true;
        saveCharacterProfile(profile);
      }
      return;
    }
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.setStartingEraCity === "function") {
        window.ThaiHistoryLivingWorld.setStartingEraCity(era.id, era.cityId, cls.bonusCoins, cls.bonusItem, cls.bonusQty);
        appliedLive = true;
      }
    } catch (_) {}

    try {
      var raw = safeGetStorage(WORLD_KEY);
      var w = parseJsonSafe(raw) || {};
      if (!w.starterBonusApplied) {
        if (!appliedLive) {
          w.eraId = era.id;
          w.cityId = era.cityId;
          var baseGold = (typeof w.gold === "number" && isFinite(w.gold)) ? w.gold : ((typeof w.coins === "number" && isFinite(w.coins)) ? w.coins : 100);
          w.gold = baseGold + cls.bonusCoins;
          w.coins = w.gold;
          if (!w.inventory || typeof w.inventory !== "object") w.inventory = {};
          if (cls.bonusItem && cls.bonusQty > 0) {
            w.inventory[cls.bonusItem] = (Number(w.inventory[cls.bonusItem]) || 0) + cls.bonusQty;
          }
        }
        w.starterBonusApplied = true;
        safeSetStorage(WORLD_KEY, JSON.stringify(w));
      }
      profile.starterApplied = true;
      saveCharacterProfile(profile);
    } catch (_) {}
  }

  function createOrUpdateCharacter(opts) {
    var input = opts || {};
    var existing = loadCharacterProfile();
    var isFirst = !existing;
    var cleanName = String(input.name || (existing && existing.name) || safeGetStorage("th_online_alias_v1") || "นักเดินทาง").trim().slice(0, 28);
    if (!cleanName) cleanName = "นักเดินทาง";
    var era = getEraMeta(input.eraId || (existing && existing.eraId) || "sukhothai");
    var cls = getClassMeta(input.socialClass || input.classId || (existing && (existing.socialClass || existing.classId)) || "commoner");
    var tal = getTalentMeta(input.talent || (existing && existing.talent) || "keen_ears");
    var rawGender = String(input.gender || (existing && existing.gender) || "unspecified").trim().slice(0, 24) || "unspecified";
    var alreadyHasSave = (existing && !!existing.starterApplied) || input.skipStarterBonus === true || hasExistingWorldOrCloudSave();

    var profile = {
      version: VERSION,
      name: cleanName,
      gender: rawGender,
      eraId: era.id,
      cityId: era.cityId,
      socialClass: cls.id,
      classId: cls.id,
      talent: tal.id,
      autoEnterWalkWorld: typeof input.autoEnterWalkWorld === "boolean"
        ? input.autoEnterWalkWorld
        : (existing ? existing.autoEnterWalkWorld !== false : true),
      starterApplied: alreadyHasSave,
      createdAt: (existing && existing.createdAt) || Date.now(),
      updatedAt: Date.now()
    };

    saveCharacterProfile(profile);
    safeSetStorage("th_online_alias_v1", cleanName);
    if (!alreadyHasSave) {
      applyCharacterToWorld(profile, isFirst);
    }

    var msg = isFirst
      ? ("สร้างตัวละคร " + cleanName + " สาย " + cls.name + " เริ่มต้นที่ " + era.cityName + " เรียบร้อยแล้ว กำลังเข้าสู่โลกเดินเล่นครับ")
      : ("อัปเดตข้อมูลตัวละคร " + cleanName + " เรียบร้อยแล้วครับ");
    announce(msg, "assertive");

    if (input.enterWorldNow !== false) {
      enterWalkableWorldNow(profile);
    }
    return { ok: true, isFirst: isFirst, profile: profile, message: msg };
  }

  function enterWalkableWorldNow(profile) {
    var prof = profile || loadCharacterProfile();
    if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.openWorld === "function") {
      try {
        window.ThaiHistoryLivingWorld.openWorld();
        if (prof) {
          announce("เข้าสู่แผนที่เดินเล่นเรียบร้อยแล้ว ตัวละคร " + prof.name + " พร้อมออกเดินด้วยปุ่มลูกศรหรือปุ่มทิศทางได้ทันทีครับ", "polite");
        }
        return true;
      } catch (_) {}
    }
    return false;
  }

  function onPostLogin(displayName) {
    // Always run automatic self-healing first
    var healRes = runSelfHeal({ auto: true });
    if (healRes && healRes.repairedCount > 0) {
      announce(healRes.summary, "polite");
    }

    var cleanName = String(displayName || "").trim().slice(0, 24);
    var profile = loadCharacterProfile();
    if (!profile && cleanName) {
      var hasCloudOrWorld = hasExistingWorldOrCloudSave();
      var res = createOrUpdateCharacter({
        name: cleanName,
        gender: "female",
        socialClass: "scholar",
        classId: "scholar",
        eraId: "sukhothai",
        skipStarterBonus: hasCloudOrWorld,
        autoEnterWalkWorld: false,
        enterWorldNow: false
      });
      profile = (res && res.profile) || loadCharacterProfile();
    } else if (profile && cleanName && profile.name !== cleanName) {
      profile.name = cleanName;
      profile.updatedAt = Date.now();
      saveCharacterProfile(profile);
      safeSetStorage("th_online_alias_v1", cleanName);
    }

    return { action: "stay_hub", profile: profile };
  }

  // =========================================================================
  // 3. SAFE LOCAL CACHE & TEMP CLEANER (NEVER DELETES SAVES)
  // =========================================================================
  function runLocalCleanupKeepSaves() {
    var clearedTempKeys = 0;
    var preservedSaveCount = 0;
    var tempPrefixes = ["th_tmp_", "th_cache_", "th_diag_temp_", "th_debug_"];
    try {
      if (typeof localStorage !== "undefined") {
        var keys = [];
        for (var i = 0; i < localStorage.length; i++) {
          keys.push(localStorage.key(i));
        }
        for (var j = 0; j < keys.length; j++) {
          var k = keys[j];
          if (!k) continue;
          var isTemp = false;
          for (var p = 0; p < tempPrefixes.length; p++) {
            if (k.indexOf(tempPrefixes[p]) === 0) { isTemp = true; break; }
          }
          if (isTemp) {
            safeRemoveStorage(k);
            clearedTempKeys++;
          } else if (k.indexOf("th_") === 0) {
            preservedSaveCount++;
          }
        }
      }
    } catch (_) {}

    var cachePromise = Promise.resolve(0);
    if (typeof caches !== "undefined" && typeof caches.keys === "function") {
      cachePromise = caches.keys().then(function (names) {
        var oldCaches = names.filter(function (n) {
          return n.indexOf("19.1.0") === -1 && n.indexOf("v15-9") === -1 && n.indexOf("thg-real-audio") === -1;
        });
        return Promise.all(oldCaches.map(function (n) { return caches.delete(n); })).then(function () {
          return oldCaches.length;
        });
      }).catch(function () { return 0; });
    }

    return cachePromise.then(function (clearedCaches) {
      var summary = "ล้างไฟล์ชั่วคราว " + clearedTempKeys + " รายการ และแคชเวอร์ชันเก่า " + clearedCaches + " ชุดเรียบร้อยแล้ว โดยรักษาไฟล์เซฟผู้เล่นไว้ครบ " + preservedSaveCount + " รายการครับ";
      announce(summary, "polite");
      return {
        ok: true,
        clearedTempKeys: clearedTempKeys,
        clearedCaches: clearedCaches,
        preservedSaveCount: preservedSaveCount,
        summary: summary
      };
    });
  }

  // =========================================================================
  // 4. ADMIN SERVER OPERATIONS (GARBAGE CLEANUP, RESTART/UPDATE, MAINTENANCE)
  // =========================================================================
  function getAuthToken(forceRefresh) {
    try {
      if (typeof window !== "undefined" && typeof window.ThaiHistoryGetFreshAdminToken === "function") {
        return Promise.resolve(window.ThaiHistoryGetFreshAdminToken(!!forceRefresh)).then(function (t) {
          return typeof t === "string" ? t.trim() : "";
        });
      }
      if (typeof window !== "undefined" && window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        var u = window.firebase.auth().currentUser;
        if (u && typeof u.getIdToken === "function") {
          return u.getIdToken(!!forceRefresh).then(function (t) { return typeof t === "string" ? t.trim() : ""; }).catch(function () { return ""; });
        }
      }
      if (typeof window !== "undefined" && typeof window.ThaiHistoryGetAdminToken === "function") {
        var tAdm = window.ThaiHistoryGetAdminToken();
        if (tAdm) return Promise.resolve(String(tAdm).trim());
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getIdToken === "function") {
        var tAcc = window.ThaiHistoryOnlineAccount.getIdToken();
        if (tAcc) return Promise.resolve(String(tAcc).trim());
      }
    } catch (_) {}
    return Promise.resolve("");
  }

  function isCurrentUserAdmin() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getCurrentUid === "function") {
        if (window.ThaiHistoryOnlineAccount.getCurrentUid() === SUPER_ADMIN_UID) return true;
      }
      if (typeof window !== "undefined" && window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        var u = window.firebase.auth().currentUser;
        if (u && u.uid === SUPER_ADMIN_UID) return true;
      }
      if (safeGetStorage("th_admin_unlocked_v1") === "1") return true;
    } catch (_) {}
    return false;
  }

  function sanitizePayload(obj) {
    if (!obj || typeof obj !== "object") return obj;
    var clean = {};
    Object.keys(obj).forEach(function (k) {
      if (k === "auth" || obj[k] === undefined) return;
      clean[k] = obj[k];
    });
    return clean;
  }

  function getCurrentFirebaseUid() {
    try {
      if (typeof window !== "undefined" && window.firebase && window.firebase.auth && window.firebase.apps && window.firebase.apps.length) {
        var u = window.firebase.auth().currentUser;
        if (u && u.uid) return String(u.uid);
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getCurrentUid === "function") {
        var uidAcc = window.ThaiHistoryOnlineAccount.getCurrentUid();
        if (uidAcc) return String(uidAcc);
      }
    } catch (_) {}
    return "";
  }

  function buildAuthErrorMessage(status, rawDetail, tok) {
    var uid = getCurrentFirebaseUid();
    if (status === 401 || status === 403 || !tok) {
      if (!tok && !uid) {
        return "ยังไม่ได้ยืนยันตัวตนบัญชีผู้ดูแลระบบกับ Firebase กรุณากดปุ่ม ยืนยันตัวตนบัญชี Google ผู้ดูแลระบบ ด้านบนก่อน แล้วลองส่งคำสั่งอีกครั้งครับ";
      }
      if (uid && uid !== SUPER_ADMIN_UID) {
        return "บัญชีที่เข้าสู่ระบบอยู่ไม่ใช่บัญชีผู้ดูแลระบบหลัก กรุณากดปุ่ม ยืนยันตัวตนบัญชี Google ผู้ดูแลระบบ และเลือกบัญชีผู้ดูแลระบบหลักครับ";
      }
      return "โทเคนผู้ดูแลระบบหมดอายุ (HTTP " + status + ") กรุณากดปุ่ม ยืนยันตัวตนบัญชี Google ผู้ดูแลระบบ ด้านบนเพื่อรีเฟรชสิทธิ์ แล้วลองส่งคำสั่งอีกครั้งครับ";
    }
    return "HTTP " + status + (rawDetail ? (" (" + rawDetail + ")") : "");
  }

  function fbRequest(method, path, bodyObj, isRetry) {
    var cleanPath = String(path || "").replace(/^\/+|\/+$/g, "");
    var m = String(method || "GET").toUpperCase();
    var payload = bodyObj !== undefined ? sanitizePayload(bodyObj) : undefined;
    return getAuthToken(!!isRetry).then(function (tok) {
      if (!tok && !isRetry && m !== "GET") {
        return getAuthToken(true).then(function (freshTok) { return freshTok || ""; });
      }
      return tok || "";
    }).then(function (tok) {
      var url = DB_URL + "/" + cleanPath + ".json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
      var opts = { method: m, headers: {} };
      if (payload !== undefined) {
        opts.headers["Content-Type"] = "application/json";
        opts.body = JSON.stringify(payload);
      }
      return fetch(url, opts).then(function (res) {
        if (!res.ok) {
          return res.json().catch(function () { return null; }).then(function (errBody) {
            if (!isRetry && (res.status === 400 || res.status === 401)) {
              // Auto-refresh token and retry once, or fallback to live Firebase Database SDK
              return fbRequest(m, cleanPath, payload, true).catch(function (retryErr) {
                try {
                  if (typeof window !== "undefined" && window.firebase && window.firebase.database && window.firebase.apps && window.firebase.apps.length && m === "PUT" && payload !== undefined) {
                    return window.firebase.database().ref(cleanPath).set(payload).then(function () { return payload; });
                  }
                } catch (_) {}
                throw retryErr;
              });
            }
            var rawDetail = (errBody && errBody.error) ? String(errBody.error) : "";
            throw new Error(buildAuthErrorMessage(res.status, rawDetail, tok));
          });
        }
        return res.json().catch(function () { return null; });
      });
    });
  }

  function logAdminOp(action, target, detail) {
    var entry = {
      action: action,
      target: target || "server",
      detail: String(detail || "").slice(0, 220),
      version: VERSION,
      ts: Date.now()
    };
    return fbRequest("POST", "admin_audit_log", entry).catch(function () { return null; });
  }

  function runServerGarbageCleanup(customFetcher) {
    var req = typeof customFetcher === "function" ? customFetcher : fbRequest;
    var now = Date.now();
    var stalePresenceMs = 10 * 60 * 1000;      // 10 minutes
    var oldMarketMs = 7 * 24 * 60 * 60 * 1000; // 7 days
    var oldRoomMs = 24 * 60 * 60 * 1000;       // 24 hours
    var maxChatKeep = 60;

    var stats = { prunedPresence: 0, prunedChat: 0, prunedMarket: 0, prunedRooms: 0 };

    return Promise.all([
      req("GET", "presence").catch(function () { return null; }),
      req("GET", "free_table").catch(function () { return null; }),
      req("GET", "online_market").catch(function () { return null; }),
      req("GET", "public_rooms").catch(function () { return null; })
    ]).then(function (results) {
      var deletes = [];

      // 1. Stale presence (> 10 min)
      var presence = results[0];
      if (presence && typeof presence === "object") {
        Object.keys(presence).forEach(function (k) {
          var item = presence[k];
          var ts = Number((item && (item.ts || item.lastSeen || item.updatedAt)) || 0);
          if (!ts || (now - ts) > stalePresenceMs) {
            stats.prunedPresence++;
            deletes.push(req("DELETE", "presence/" + encodeURIComponent(k)).catch(function () {}));
          }
        });
      }

      // 2. Trim free_table chat to latest 60 messages
      var chat = results[1];
      if (chat && typeof chat === "object") {
        var chatList = Object.keys(chat).map(function (k) {
          var m = chat[k] || {};
          return { key: k, ts: Number(m.ts || m.createdAt || 0) };
        }).sort(function (a, b) { return b.ts - a.ts; });
        if (chatList.length > maxChatKeep) {
          var overflow = chatList.slice(maxChatKeep);
          overflow.forEach(function (entry) {
            stats.prunedChat++;
            deletes.push(req("DELETE", "free_table/" + encodeURIComponent(entry.key)).catch(function () {}));
          });
        }
      }

      // 3. Old sold/cancelled market listings (> 7 days)
      var market = results[2];
      if (market && typeof market === "object") {
        Object.keys(market).forEach(function (k) {
          var item = market[k];
          if (!item || typeof item !== "object") return;
          var st = String(item.status || "");
          var ts = Number(item.updatedAt || item.soldAt || item.createdAt || item.ts || 0);
          if ((st === "sold" || st === "cancelled") && ts > 0 && (now - ts) > oldMarketMs) {
            stats.prunedMarket++;
            deletes.push(req("DELETE", "online_market/" + encodeURIComponent(k)).catch(function () {}));
          }
        });
      }

      // 4. Stale public_rooms (> 24 hours)
      var rooms = results[3];
      if (rooms && typeof rooms === "object") {
        Object.keys(rooms).forEach(function (k) {
          var item = rooms[k];
          var ts = Number((item && (item.updatedAt || item.createdAt || item.ts)) || 0);
          if (!ts || (now - ts) > oldRoomMs) {
            stats.prunedRooms++;
            deletes.push(req("DELETE", "public_rooms/" + encodeURIComponent(k)).catch(function () {}));
          }
        });
      }

      return Promise.all(deletes).then(function () {
        var summary = "กวาดขยะเซิร์ฟเวอร์เสร็จสิ้น: ลบสถานะออนไลน์ค้าง " + stats.prunedPresence + " รายการ, ตัดแชทเก่าส่วนเกิน " + stats.prunedChat + " ข้อความ, ลบรายการตลาดที่ขายแล้วเกิน 7 วัน " + stats.prunedMarket + " รายการ, ลบห้องค้าง " + stats.prunedRooms + " ห้องครับ";
        if (typeof customFetcher !== "function") {
          logAdminOp("server_garbage_cleanup", "rtdb", summary);
        }
        try { if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("garbage", { volume: 0.8 }); } catch (_) {}
        announce(summary, "assertive");
        return Object.assign({ ok: true, summary: summary }, stats);
      });
    });
  }

  function purgeTempVoiceAndDetectiveData(customFetcher) {
    var req = typeof customFetcher === "function" ? customFetcher : fbRequest;
    var runPurge = function () {
      return Promise.all([
        req("DELETE", "voice_messages"),
        req("DELETE", "detective_rooms")
      ]).then(function () {
        var summary = "ล้างข้อมูลชั่วคราวใน voice_messages และ detective_rooms ทั้งหมดบนเซิร์ฟเวอร์เรียบร้อยแล้วครับ";
        if (typeof customFetcher !== "function") {
          logAdminOp("purge_temp_voice_detective", "voice_messages,detective_rooms", summary);
        }
        playOpsRealSfx("garbage", 0.85);
        announce(summary, "assertive");
        return { ok: true, cleared: ["voice_messages", "detective_rooms"], summary: summary };
      });
    };
    if (typeof customFetcher !== "function" && typeof window !== "undefined" && typeof window.ThaiHistoryEnsureSuperAdminSession === "function") {
      return window.ThaiHistoryEnsureSuperAdminSession({ interactive: true }).then(function (sess) {
        if (sess && sess.pendingRedirect) return { ok: false, pendingRedirect: true, message: sess.message };
        if (!sess || !sess.ok) throw new Error((sess && sess.message) || "กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุดก่อนล้างข้อมูลชั่วคราวครับ");
        return runPurge();
      });
    }
    return runPurge();
  }

  function triggerRemoteRestartAndUpdate(notice, customFetcher) {
    var req = typeof customFetcher === "function" ? customFetcher : fbRequest;
    var msg = String(notice || "ผู้ดูแลระบบกำลังอัปเดตเวอร์ชันใหม่ ระบบจะบันทึกเซฟและรีโหลดหน้าเกมอัตโนมัติใน 3 วินาทีครับ").trim().slice(0, 220);
    var payload = {
      action: "restart_and_update",
      message: msg,
      targetVersion: VERSION,
      ts: Date.now(),
      nonce: Math.random().toString(36).slice(2, 8)
    };
    var runSend = function () {
      return req("PUT", "admin_broadcast", payload).then(function () {
        if (typeof customFetcher !== "function") {
          logAdminOp("remote_restart_update", "all_players", msg);
        }
        playOpsRealSfx("restart", 0.85);
        announce("ส่งคำสั่งรีสตาร์ตและบังคับอัปเดตไปยังผู้เล่นทุกคนแล้วครับ", "assertive");
        return { ok: true, payload: payload };
      });
    };
    if (typeof customFetcher !== "function" && typeof window !== "undefined" && typeof window.ThaiHistoryEnsureSuperAdminSession === "function") {
      return window.ThaiHistoryEnsureSuperAdminSession({ interactive: true }).then(function (sess) {
        if (sess && sess.pendingRedirect) return { ok: false, pendingRedirect: true, message: sess.message };
        if (!sess || !sess.ok) throw new Error((sess && sess.message) || "กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุดก่อนส่งคำสั่งครับ");
        return runSend();
      });
    }
    return runSend();
  }

  function setMaintenanceMode(enabled, notice, customFetcher) {
    var req = typeof customFetcher === "function" ? customFetcher : fbRequest;
    var isOn = !!enabled;
    var msg = String(notice || (isOn
      ? "เซิร์ฟเวอร์เข้าสู่โหมดปิดปรับปรุงชั่วคราว กรุณาบันทึกเกมและรอประกาศเปิดให้บริการอีกครั้งครับ"
      : "เซิร์ฟเวอร์เปิดให้บริการตามปกติแล้วครับ ขอให้สนุกกับการเดินทางในประวัติศาสตร์ไทย")).trim().slice(0, 220);
    var payload = {
      action: isOn ? "maintenance_on" : "maintenance_off",
      maintenance: isOn,
      message: msg,
      version: VERSION,
      ts: Date.now()
    };
    var runSend = function () {
      return req("PUT", "admin_broadcast", payload).then(function () {
        if (typeof customFetcher !== "function") {
          logAdminOp(isOn ? "maintenance_on" : "maintenance_off", "server", msg);
        }
        playOpsRealSfx("newmotd", 0.85);
        announce(isOn ? "เปิดโหมดปิดปรับปรุงเซิร์ฟเวอร์แล้วครับ" : "ปิดโหมดปรับปรุงและเปิดเซิร์ฟเวอร์ตามปกติแล้วครับ", "assertive");
        return { ok: true, maintenance: isOn, payload: payload };
      });
    };
    if (typeof customFetcher !== "function" && typeof window !== "undefined" && typeof window.ThaiHistoryEnsureSuperAdminSession === "function") {
      return window.ThaiHistoryEnsureSuperAdminSession({ interactive: true }).then(function (sess) {
        if (sess && sess.pendingRedirect) return { ok: false, pendingRedirect: true, message: sess.message };
        if (!sess || !sess.ok) throw new Error((sess && sess.message) || "กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลสูงสุดก่อนส่งคำสั่งครับ");
        return runSend();
      });
    }
    return runSend();
  }

  function handleBroadcastCommand(payload, options) {
    if (!payload || typeof payload !== "object") return { handled: false };
    var ts = Number(payload.ts || 0);
    var opts = options || {};
    var ignoreBootCheck = !!opts.forceTest;

    if (payload.action === "restart_and_update") {
      if (!ignoreBootCheck && (ts <= BOOT_TS || ts <= lastHandledBroadcastTs)) {
        return { handled: false, reason: "stale_command" };
      }
      lastHandledBroadcastTs = ts;
      announce("ประกาศจากผู้ดูแลระบบ: " + (payload.message || "กำลังอัปเดตเวอร์ชันใหม่และรีโหลดเกมอัตโนมัติครับ"), "assertive");
      try {
        if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
          window.THRealAudio.playRealSfx("restart", { volume: 0.85 });
        }
      } catch (_) {}
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.pushCloudSaveNow === "function") {
          window.ThaiHistoryOnlineAccount.pushCloudSaveNow(true);
        }
      } catch (_) {}
      if (!opts.noReload && typeof window !== "undefined" && window.location && typeof window.location.reload === "function") {
        runLocalCleanupKeepSaves().finally(function () {
          setTimeout(function () {
            try { window.location.reload(); } catch (_) {}
          }, 3000);
        });
      }
      return { handled: true, action: "restart_and_update" };
    }

    if (payload.action === "maintenance_on") {
      if (ts > lastHandledBroadcastTs || ignoreBootCheck) {
        lastHandledBroadcastTs = ts;
        showMaintenanceBanner(payload.message);
        announce("แจ้งปิดปรับปรุงเซิร์ฟเวอร์: " + (payload.message || ""), "assertive");
      }
      return { handled: true, action: "maintenance_on" };
    }

    if (payload.action === "maintenance_off") {
      removeMaintenanceBanner();
      return { handled: true, action: "maintenance_off" };
    }

    return { handled: false };
  }

  function showMaintenanceBanner(message) {
    if (typeof document === "undefined") return;
    var existing = document.getElementById("th-maintenance-banner");
    if (!existing) {
      existing = document.createElement("div");
      existing.id = "th-maintenance-banner";
      existing.setAttribute("role", "alert");
      existing.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:100550;background:#7c2d12;color:#fff7ed;padding:12px 16px;font-weight:700;text-align:center;border-bottom:2px solid #f59e0b;";
      document.body.appendChild(existing);
    }
    existing.textContent = "โหมดปิดปรับปรุงเซิร์ฟเวอร์: " + String(message || "กำลังดูแลระบบชั่วคราวครับ");
  }

  function removeMaintenanceBanner() {
    if (typeof document === "undefined") return;
    var existing = document.getElementById("th-maintenance-banner");
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
  }

  function startBroadcastWatcher() {
    if (typeof fetch !== "function" || typeof window === "undefined") return;
    if (broadcastTimer) clearInterval(broadcastTimer);
    function poll() {
      fetch(DB_URL + "/admin_broadcast.json?t=" + Date.now())
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) { if (data) handleBroadcastCommand(data); })
        .catch(function () {});
    }
    poll();
    broadcastTimer = setInterval(poll, 45000);
  }

  // =========================================================================
  // 5. BLIND-FIRST ACCESSIBLE MODALS (CHARACTER CREATOR & SYSTEM OPS Alt+O)
  // =========================================================================
  function closeModalById(id) {
    if (typeof document === "undefined") return;
    var el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function openCharacterCreatorModal(defaultName) {
    if (typeof document === "undefined") return;
    closeModalById("th-char-creator-modal");
    var existing = loadCharacterProfile();
    var initialName = String(defaultName || (existing && existing.name) || safeGetStorage("th_online_alias_v1") || "").trim();

    var overlay = document.createElement("div");
    overlay.id = "th-char-creator-modal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "th-cc-title");
    overlay.style.cssText = "position:fixed;inset:0;z-index:100020;background:rgba(15,23,42,0.92);color:#f8fafc;overflow-y:auto;padding:20px;display:flex;justify-content:center;align-items:flex-start;";

    var card = document.createElement("div");
    card.style.cssText = "width:100%;max-width:620px;background:#1e293b;border:2px solid #f59e0b;border-radius:14px;padding:20px;margin-top:16px;";

    var h2 = document.createElement("h2");
    h2.id = "th-cc-title";
    h2.tabIndex = -1;
    h2.textContent = existing ? "แก้ไขข้อมูลตัวละคร (พร้อมเข้าโลกเดินเล่น)" : "สร้างตัวละครของคุณก่อนก้าวเข้าสู่โลกประวัติศาสตร์";
    h2.style.cssText = "margin:0 0 10px 0;font-size:1.35rem;color:#fbbf24;";
    card.appendChild(h2);

    var intro = document.createElement("p");
    intro.textContent = "กรอกชื่อ เลือกยุคเริ่มต้น เลือกสายอาชีพ และเลือกพรสวรรค์ติดตัว เมื่อกดยืนยัน ระบบจะพาคุณเข้าสู่แผนที่เดินเล่นในเมืองทันทีโดยไม่ต้องค้างที่หน้าเมนูเก่าครับ";
    intro.style.cssText = "margin:0 0 16px 0;line-height:1.55;color:#e2e8f0;";
    card.appendChild(intro);

    function makeField(labelText, inputEl) {
      var wrap = document.createElement("div");
      wrap.style.cssText = "margin-bottom:14px;";
      var lb = document.createElement("label");
      lb.htmlFor = inputEl.id;
      lb.textContent = labelText;
      lb.style.cssText = "display:block;font-weight:700;margin-bottom:6px;color:#fef08a;";
      inputEl.style.cssText = "width:100%;padding:10px 12px;border-radius:8px;border:1px solid #64748b;background:#0f172a;color:#f8fafc;font-size:1rem;box-sizing:border-box;";
      wrap.appendChild(lb);
      wrap.appendChild(inputEl);
      card.appendChild(wrap);
    }

    var nameInp = document.createElement("input");
    nameInp.id = "th-cc-name";
    nameInp.type = "text";
    nameInp.maxLength = 28;
    nameInp.value = initialName;
    nameInp.placeholder = "เช่น ขุนแผน พิมพ์ หรือชื่อเล่นของคุณ";
    makeField("1. ชื่อตัวละครในโลกประวัติศาสตร์", nameInp);

    var eraSel = document.createElement("select");
    eraSel.id = "th-cc-era";
    ERAS_START_MAP.forEach(function (e) {
      var opt = document.createElement("option");
      opt.value = e.id;
      opt.textContent = e.name + " - เริ่มที่ " + e.cityName;
      if (existing && existing.eraId === e.id) opt.selected = true;
      eraSel.appendChild(opt);
    });
    makeField("2. เลือกยุคสมัยเริ่มต้นที่อยากเกิด", eraSel);

    var clsSel = document.createElement("select");
    clsSel.id = "th-cc-class";
    SOCIAL_CLASSES.forEach(function (c) {
      var opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name + " (" + c.desc + ")";
      if (existing && existing.socialClass === c.id) opt.selected = true;
      clsSel.appendChild(opt);
    });
    makeField("3. เลือกสายอาชีพและสถานะเริ่มต้น", clsSel);

    var talSel = document.createElement("select");
    talSel.id = "th-cc-talent";
    INNATE_TALENTS.forEach(function (t) {
      var opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = t.name + " (" + t.desc + ")";
      if (existing && existing.talent === t.id) opt.selected = true;
      talSel.appendChild(opt);
    });
    makeField("4. เลือกพรสวรรค์ติดตัว", talSel);

    var btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;";

    var submitBtn = document.createElement("button");
    submitBtn.type = "button";
    submitBtn.id = "th-cc-submit";
    submitBtn.textContent = "ยืนยันสร้างตัวละครและเดินเข้าสู่เมืองทันที";
    submitBtn.style.cssText = "flex:1;min-width:220px;padding:12px 16px;border-radius:10px;border:none;background:#16a34a;color:#ffffff;font-weight:700;font-size:1.05rem;cursor:pointer;";
    submitBtn.addEventListener("click", function () {
      var chosenName = nameInp.value;
      var chosenEra = eraSel.value;
      var chosenClass = clsSel.value;
      var chosenTalent = talSel.value;
      closeModalById("th-char-creator-modal");
      createOrUpdateCharacter({
        name: chosenName,
        eraId: chosenEra,
        socialClass: chosenClass,
        talent: chosenTalent,
        autoEnterWalkWorld: true,
        enterWorldNow: true
      });
    });
    btnRow.appendChild(submitBtn);

    var hubBtn = document.createElement("button");
    hubBtn.type = "button";
    hubBtn.textContent = "ข้ามไปดูหน้าเมนูหลักก่อน";
    hubBtn.style.cssText = "padding:12px 16px;border-radius:10px;border:1px solid #94a3b8;background:#334155;color:#f8fafc;font-weight:600;cursor:pointer;";
    hubBtn.addEventListener("click", function () {
      closeModalById("th-char-creator-modal");
      announce("ปิดหน้าต่างสร้างตัวละครและอยู่ที่หน้าเมนูหลักแล้ว กด Alt+O เพื่อเปิดสร้างตัวละครใหม่ได้ทุกเมื่อครับ", "polite");
    });
    btnRow.appendChild(hubBtn);

    card.appendChild(btnRow);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    h2.focus();
    announce("เปิดหน้าต่างสร้างตัวละครแล้ว กรอกชื่อ เลือกยุค อาชีพ และพรสวรรค์ แล้วกดยืนยันเพื่อเข้าสู่แผนที่เดินเล่นทันทีครับ", "assertive");
  }

  function openSystemOpsModal() {
    if (typeof document === "undefined") return;
    closeModalById("th-sys-ops-modal");
    var prof = loadCharacterProfile();
    var isAdmin = isCurrentUserAdmin();

    var overlay = document.createElement("div");
    overlay.id = "th-sys-ops-modal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "th-ops-title");
    overlay.style.cssText = "position:fixed;inset:0;z-index:100030;background:rgba(15,23,42,0.92);color:#f8fafc;overflow-y:auto;padding:20px;display:flex;justify-content:center;align-items:flex-start;";

    var card = document.createElement("div");
    card.style.cssText = "width:100%;max-width:660px;background:#1e293b;border:2px solid #38bdf8;border-radius:14px;padding:20px;margin-top:16px;";

    var h2 = document.createElement("h2");
    h2.id = "th-ops-title";
    h2.tabIndex = -1;
    h2.textContent = "ศูนย์จัดการตัวละครและการดูแลระบบ (เวอร์ชัน " + VERSION + " - กด Alt+O)";
    h2.style.cssText = "margin:0 0 12px 0;font-size:1.3rem;color:#38bdf8;";
    card.appendChild(h2);

    var statusOut = document.createElement("div");
    statusOut.id = "th-ops-status";
    statusOut.setAttribute("aria-live", "polite");
    statusOut.style.cssText = "padding:10px 12px;border-radius:8px;background:#0f172a;border:1px solid #475569;margin-bottom:14px;color:#e2e8f0;";
    statusOut.textContent = prof
      ? ("ตัวละครปัจจุบัน: " + prof.name + " | ยุค: " + getEraMeta(prof.eraId).name + " | สาย: " + getClassMeta(prof.socialClass).name + " | พรสวรรค์: " + getTalentMeta(prof.talent).name)
      : "ยังไม่ได้สร้างข้อมูลตัวละคร กดปุ่มด้านล่างเพื่อสร้างและเข้าสู่โลกเดินเล่นได้ทันทีครับ";
    card.appendChild(statusOut);

    function addBtn(label, bg, onClick) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText = "display:block;width:100%;text-align:left;padding:11px 14px;margin-bottom:8px;border-radius:9px;border:none;background:" + bg + ";color:#ffffff;font-weight:700;font-size:0.98rem;cursor:pointer;";
      b.addEventListener("click", onClick);
      card.appendChild(b);
      return b;
    }

    addBtn("เข้าสู่หน้าแผนที่เดินเล่นทันที", "#16a34a", function () {
      closeModalById("th-sys-ops-modal");
      enterWalkableWorldNow();
    });

    addBtn(prof ? "แก้ไขข้อมูลตัวละคร (ชื่อ ยุค อาชีพ พรสวรรค์)" : "สร้างตัวละครใหม่ตอนนี้", "#0284c7", function () {
      closeModalById("th-sys-ops-modal");
      openCharacterCreatorModal();
    });

    var autoState = prof ? (prof.autoEnterWalkWorld !== false) : true;
    var toggleBtn = addBtn("เข้าหน้าโลกเดินเล่นอัตโนมัติหลังล็อกอิน: " + (autoState ? "เปิดอยู่" : "ปิดอยู่"), "#475569", function () {
      var cur = loadCharacterProfile();
      if (!cur) {
        statusOut.textContent = "กรุณาสร้างตัวละครก่อนตั้งค่าการเข้าโลกอัตโนมัติครับ";
        announce(statusOut.textContent, "polite");
        return;
      }
      cur.autoEnterWalkWorld = !cur.autoEnterWalkWorld;
      saveCharacterProfile(cur);
      toggleBtn.textContent = "เข้าหน้าโลกเดินเล่นอัตโนมัติหลังล็อกอิน: " + (cur.autoEnterWalkWorld ? "เปิดอยู่" : "ปิดอยู่");
      statusOut.textContent = cur.autoEnterWalkWorld
        ? "เปิดการเข้าหน้าแผนที่เดินเล่นอัตโนมัติหลังล็อกอินแล้วครับ"
        : "ปิดการเข้าอัตโนมัติแล้ว ครั้งหน้าหลังล็อกอินจะหยุดที่หน้าเมนูหลักก่อนครับ";
      announce(statusOut.textContent, "polite");
    });

    addBtn("ตรวจสอบและซ่อมแซมไฟล์เซฟอัตโนมัติ (Self-Healing ไม่ลบไอเทม)", "#0d9488", function () {
      var res = runSelfHeal({ auto: false });
      statusOut.textContent = res.summary;
      announce(res.summary, "assertive");
    });

    addBtn("ล้างแคชและไฟล์ชั่วคราวในเครื่อง (รักษาไฟล์เซฟครบ 100 เปอร์เซ็นต์)", "#6366f1", function () {
      playOpsRealSfx("garbage", 0.8);
      runLocalCleanupKeepSaves().then(function (res) {
        statusOut.textContent = res.summary;
      });
    });

    if (isAdmin) {
      var adminH3 = document.createElement("h3");
      adminH3.textContent = "คำสั่งดูแลเซิร์ฟเวอร์สำหรับผู้ดูแลระบบ";
      adminH3.style.cssText = "margin:16px 0 8px 0;color:#fbbf24;font-size:1.1rem;";
      card.appendChild(adminH3);

      addBtn("ยืนยันตัวตนบัญชี Google ผู้ดูแลระบบ (แก้ปัญหา HTTP 401 หรือโทเคนหมดอายุ)", "#2563eb", function () {
        statusOut.textContent = "กำลังเปิดหน้าต่างยืนยันตัวตนบัญชี Google ผู้ดูแลระบบ...";
        announce(statusOut.textContent, "polite");
        var signInFn = (typeof window !== "undefined" && typeof window.ThaiHistorySignInAdminGoogle === "function")
          ? window.ThaiHistorySignInAdminGoogle
          : null;
        if (!signInFn) {
          statusOut.textContent = "ไม่พบโมดูลยืนยันตัวตน Google กรุณารีโหลดหน้าเกมแล้วลองใหม่ครับ";
          announce(statusOut.textContent, "assertive");
          return;
        }
        signInFn().then(function (res) {
          if (res && res.pendingRedirect) {
            statusOut.textContent = "กำลังเปลี่ยนหน้าไปยืนยันตัวตน Google ครับ...";
            announce(statusOut.textContent, "polite");
            return;
          }
          if (res && res.ok) {
            if (res.uid === SUPER_ADMIN_UID) {
              statusOut.textContent = "ยืนยันตัวตนบัญชีผู้ดูแลระบบหลักสำเร็จแล้ว (" + (res.email || "Google") + ") พร้อมส่งคำสั่งเซิร์ฟเวอร์ได้ทันทีครับ";
            } else {
              statusOut.textContent = "เข้าสู่ระบบด้วย " + (res.email || "บัญชี Google") + " แล้ว แต่บัญชีนี้ไม่ใช่ผู้ดูแลระบบหลัก กรุณาเลือกบัญชีผู้ดูแลระบบหลักครับ";
            }
          } else {
            statusOut.textContent = "ยืนยันตัวตนไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ";
          }
          announce(statusOut.textContent, "assertive");
        }).catch(function (err) {
          statusOut.textContent = "ยืนยันตัวตนไม่สำเร็จ: " + ((err && err.message) || "กรุณาลองใหม่อีกครั้งครับ");
          announce(statusOut.textContent, "assertive");
        });
      });

      addBtn("ดูรายงานหุ่นยนต์ซ่อมระบบอัตโนมัติ (Auto-Healer Log เฉพาะผู้ดูแลระบบ)", "#0f766e", function () {
        statusOut.textContent = "กำลังดึงรายงานหุ่นยนต์ซ่อมระบบอัตโนมัติจากเซิร์ฟเวอร์และเครื่องนี้...";
        announce(statusOut.textContent, "polite");
        var localLogs = (typeof window !== "undefined" && window.ThaiHistoryAutoHealer && typeof window.ThaiHistoryAutoHealer.getLocalHealLogs === "function")
          ? window.ThaiHistoryAutoHealer.getLocalHealLogs()
          : [];
        fbRequest("GET", "bug_reports").then(function (cloudObj) {
          var items = [];
          if (cloudObj && typeof cloudObj === "object") {
            Object.keys(cloudObj).forEach(function (k) {
              var r = cloudObj[k];
              if (r && typeof r.msg === "string" && r.msg.indexOf("[AUTO-HEAL") !== -1) {
                items.push({ ts: Number(r.ts || 0), alias: r.alias || "player", msg: r.msg });
              }
            });
          }
          localLogs.forEach(function (l) {
            if (l && l.msg) items.push({ ts: Number(l.ts || 0), alias: l.alias || "local", msg: l.msg });
          });
          items.sort(function (a, b) { return b.ts - a.ts; });
          var dedup = [];
          var seen = {};
          items.forEach(function (it) {
            var k = it.msg + "_" + Math.floor(it.ts / 10000);
            if (!seen[k]) { seen[k] = 1; dedup.push(it); }
          });
          if (dedup.length === 0) {
            statusOut.textContent = "หุ่นยนต์ซ่อมระบบอัตโนมัติทำงานปกติ ยังไม่พบเหตุการณ์ที่ต้องซ่อมแซมครับ";
          } else {
            var top = dedup.slice(0, 8).map(function (it, idx) {
              var tStr = it.ts ? new Date(it.ts).toLocaleString("th-TH") : "-";
              return (idx + 1) + ". [" + tStr + "] (" + it.alias + ") " + it.msg;
            }).join(" | ");
            statusOut.textContent = "พบรายงานซ่อมอัตโนมัติ " + dedup.length + " รายการ ล่าสุด: " + top;
          }
          announce(statusOut.textContent, "assertive");
        }).catch(function (err) {
          if (localLogs.length > 0) {
            var topLoc = localLogs.slice(0, 5).map(function (it, idx) { return (idx + 1) + ". " + it.msg; }).join(" | ");
            statusOut.textContent = "ดึงรายงานคลาวด์ไม่สำเร็จ (" + ((err && err.message) || "HTTP 401") + ") แต่พบรายงานในเครื่องนี้ " + localLogs.length + " รายการ: " + topLoc;
          } else {
            statusOut.textContent = "ดึงรายงานหุ่นยนต์ซ่อมระบบไม่สำเร็จ: " + ((err && err.message) || "กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลระบบด้านบนก่อนครับ");
          }
          announce(statusOut.textContent, "assertive");
        });
      });

      addBtn("กวาดขยะเซิร์ฟเวอร์ (ล้างคนออนไลน์ค้าง แชทเก่าเกิน 60 ข้อความ และตลาดเก่า)", "#b45309", function () {
        playOpsRealSfx("garbage", 0.85);
        statusOut.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและกวาดขยะบนเซิร์ฟเวอร์ กรุณารอสักครู่ครับ...";
        ensureSuperAdminForOps(statusOut).then(function (sess) {
          if (!sess || !sess.ok) return;
          return runServerGarbageCleanup().then(function (res) {
            statusOut.textContent = res.summary;
          });
        }).catch(function (err) {
          statusOut.textContent = "กวาดขยะเซิร์ฟเวอร์ไม่สำเร็จ: " + ((err && err.message) || "กรุณาตรวจสอบสิทธิ์ผู้ดูแลครับ");
          announce(statusOut.textContent, "assertive");
        });
      });

      var purgeOrigLabel = "ล้างข้อมูลชั่วคราวทั้งหมด (ข้อความเสียง voice_messages & ทีมสืบคดี detective_rooms)";
      var purgeArmedUntil = 0;
      var purgeBtn = addBtn(purgeOrigLabel, "#9f1239", function () {
        playOpsRealSfx("garbage", 0.85);
        var nowMs = Date.now();
        if (purgeArmedUntil < nowMs) {
          purgeArmedUntil = nowMs + 15000;
          purgeBtn.textContent = "ยืนยันอีกครั้ง: ลบข้อความเสียงและห้องสืบคดีทั้งหมด (ภายใน 15 วินาที)";
          statusOut.textContent = "คำเตือนผู้ดูแลสูงสุด: การกดอีกครั้งจะลบข้อมูล voice_messages และ detective_rooms ทั้งหมดถาวร กดปุ่มนี้อีกครั้งภายใน 15 วินาทีเพื่อยืนยันครับ";
          announce(statusOut.textContent, "assertive");
          try { purgeBtn.focus(); } catch (_) {}
          setTimeout(function () {
            if (purgeArmedUntil && purgeArmedUntil <= Date.now()) {
              purgeArmedUntil = 0;
              purgeBtn.textContent = purgeOrigLabel;
            }
          }, 15200);
          return;
        }
        purgeArmedUntil = 0;
        purgeBtn.textContent = purgeOrigLabel;
        statusOut.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและล้างข้อมูลชั่วคราว (voice_messages & detective_rooms)...";
        ensureSuperAdminForOps(statusOut).then(function (sess) {
          if (!sess || !sess.ok) return;
          return purgeTempVoiceAndDetectiveData().then(function (res) {
            if (res && res.pendingRedirect) return;
            statusOut.textContent = (res && res.summary) || "ล้างข้อมูลชั่วคราวเรียบร้อยแล้วครับ";
            try { purgeBtn.focus(); } catch (_) {}
          });
        }).catch(function (err) {
          statusOut.textContent = "ล้างข้อมูลชั่วคราวไม่สำเร็จ: " + ((err && err.message) || "กรุณาตรวจสอบสิทธิ์ผู้ดูแลสูงสุดครับ");
          announce(statusOut.textContent, "assertive");
          try { purgeBtn.focus(); } catch (_) {}
        });
      });

      addBtn("สั่งรีสตาร์ตและบังคับอัปเดตเวอร์ชันผู้เล่นทุกคน (บันทึกเซฟอัตโนมัติก่อนรีโหลด)", "#dc2626", function () {
        playOpsRealSfx("restart", 0.85);
        statusOut.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและส่งคำสั่งรีสตาร์ตถึงผู้เล่นทุกคน...";
        ensureSuperAdminForOps(statusOut).then(function (sess) {
          if (!sess || !sess.ok) return;
          return triggerRemoteRestartAndUpdate().then(function (res) {
            if (res && res.pendingRedirect) return;
            statusOut.textContent = "ส่งคำสั่งรีสตาร์ตและอัปเดตเวอร์ชันเรียบร้อยแล้วครับ";
          });
        }).catch(function (err) {
          statusOut.textContent = "ส่งคำสั่งไม่สำเร็จ: " + ((err && err.message) || "กรุณาตรวจสอบสิทธิ์ผู้ดูแลครับ");
          announce(statusOut.textContent, "assertive");
        });
      });

      addBtn("เปิดโหมดปิดปรับปรุงเซิร์ฟเวอร์ชั่วคราว", "#9a3412", function () {
        playOpsRealSfx("newmotd", 0.85);
        statusOut.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดเพื่อเปิดโหมดปิดปรับปรุง...";
        ensureSuperAdminForOps(statusOut).then(function (sess) {
          if (!sess || !sess.ok) return;
          return setMaintenanceMode(true).then(function (res) {
            if (res && res.pendingRedirect) return;
            statusOut.textContent = "เปิดโหมดปิดปรับปรุงเซิร์ฟเวอร์แล้วครับ";
          });
        }).catch(function (err) {
          statusOut.textContent = "เปิดโหมดปรับปรุงไม่สำเร็จ: " + ((err && err.message) || "");
          announce(statusOut.textContent, "assertive");
        });
      });

      addBtn("ปิดโหมดปรับปรุงและเปิดเซิร์ฟเวอร์ตามปกติ", "#15803d", function () {
        playOpsRealSfx("newmotd", 0.85);
        statusOut.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดเพื่อเปิดเซิร์ฟเวอร์ตามปกติ...";
        ensureSuperAdminForOps(statusOut).then(function (sess) {
          if (!sess || !sess.ok) return;
          return setMaintenanceMode(false).then(function (res) {
            if (res && res.pendingRedirect) return;
            statusOut.textContent = "เปิดเซิร์ฟเวอร์ตามปกติแล้วครับ";
          });
        }).catch(function (err) {
          statusOut.textContent = "ปิดโหมดปรับปรุงไม่สำเร็จ: " + ((err && err.message) || "");
          announce(statusOut.textContent, "assertive");
        });
      });
    }

    addBtn("ปิดหน้าต่างนี้ (กด Esc ได้เช่นกัน)", "#334155", function () {
      closeModalById("th-sys-ops-modal");
      announce("ปิดศูนย์จัดการตัวละครและการดูแลระบบแล้วครับ", "polite");
    });

    overlay.appendChild(card);
    document.body.appendChild(overlay);
    h2.focus();
    announce("เปิดศูนย์จัดการตัวละครและการดูแลระบบแล้วครับ", "polite");
  }

  function bindGlobalHotkeys() {
    if (typeof document === "undefined") return;
    document.addEventListener("keydown", function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "o" || e.key === "O" || e.code === "KeyO")) {
        e.preventDefault();
        openSystemOpsModal();
      } else if (e.key === "Escape") {
        if (document.getElementById("th-sys-ops-modal") || document.getElementById("th-char-creator-modal")) {
          e.preventDefault();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          e.stopPropagation();
          if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
          if (document.getElementById("th-sys-ops-modal")) closeModalById("th-sys-ops-modal");
          else closeModalById("th-char-creator-modal");
          var stgOps = document.getElementById("lw-walk-stage");
          if (stgOps) { try { stgOps.focus(); } catch (_) {} }
        }
      }
    });
  }

  var api = {
    VERSION: VERSION,
    ERAS_START_MAP: ERAS_START_MAP,
    SOCIAL_CLASSES: SOCIAL_CLASSES,
    INNATE_TALENTS: INNATE_TALENTS,
    loadCharacterProfile: loadCharacterProfile,
    createOrUpdateCharacter: createOrUpdateCharacter,
    enterWalkableWorldNow: enterWalkableWorldNow,
    onPostLogin: onPostLogin,
    runSelfHeal: runSelfHeal,
    runLocalCleanupKeepSaves: runLocalCleanupKeepSaves,
    runServerGarbageCleanup: runServerGarbageCleanup,
    purgeTempVoiceAndDetectiveData: purgeTempVoiceAndDetectiveData,
    triggerRemoteRestartAndUpdate: triggerRemoteRestartAndUpdate,
    buildAuthErrorMessage: buildAuthErrorMessage,
    setMaintenanceMode: setMaintenanceMode,
    handleBroadcastCommand: handleBroadcastCommand,
    openCharacterCreatorModal: openCharacterCreatorModal,
    openSystemOpsModal: openSystemOpsModal
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryCharAndOps = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          runSelfHeal({ auto: true });
          bindGlobalHotkeys();
          startBroadcastWatcher();
        });
      } else {
        runSelfHeal({ auto: true });
        bindGlobalHotkeys();
        startBroadcastWatcher();
      }
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
