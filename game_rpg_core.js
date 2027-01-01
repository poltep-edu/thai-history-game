/**
 * THAI HISTORY - LIFE THROUGH TIME
 * Grand Thai Historical MMORPG Core, Mining, Gear +15, Guild, Slash Commands & GM/Dev Console (v19.1.0)
 * 100% Original Code — Blind-First Audio MMORPG Engine inspired by classic accessible audio games,
 * adapted 100% into Thai History across 12 Eras (Sukhothai to Present).
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_rpg_core_v17_0";
  var SUPER_ADMIN_UID = "rlruYYwU5ZMJiVQYBv61oT87wPo1";
  var FB_DB = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";

  // 4 Thai Historical Classes x 3 Tiers (Class 1 Lv.1 -> Class 2 Lv.30 -> Class 3 Lv.70)
  var CLASS_TREES = {
    warrior: {
      id: "warrior",
      name: "สายนักรบสยาม",
      tiers: [
        { tier: 1, minLv: 1, title: "พลทหารอาสา", bonus: { str: 4, vit: 3 } },
        { tier: 2, minLv: 30, title: "ขุนศึกแนวหน้า", bonus: { str: 10, vit: 8, agi: 4 } },
        { tier: 3, minLv: 70, title: "แม่ทัพใหญ่แห่งสยาม", bonus: { str: 20, vit: 16, agi: 10, luk: 6 } }
      ],
      skills: [
        { slot: 1, id: "w_slash", name: "ดาบฟาดสายฟ้า", tier: 1, mp: 6, cd: 1, power: 1.45, type: "dmg", sfx: "sword_slash", desc: "ฟันดาบหนักหน่วงเพิ่มพลังโจมตี" },
        { slot: 2, id: "w_guard", name: "ตั้งโล่ค่ายบางระจัน", tier: 1, mp: 8, cd: 2, power: 0.35, type: "shield", sfx: "drum_hit", desc: "ลดความเสียหายและเพิ่มเกราะชั่วคราว" },
        { slot: 3, id: "w_roar", name: "โห่เอาชัย", tier: 1, mp: 10, cd: 3, power: 0.25, type: "heal", sfx: "bell_temple", desc: "ปลุกขวัญฟื้นฟูเลือดตนเอง" },
        { slot: 4, id: "w_twin", name: "เพลงดาบสองมือ", tier: 2, mp: 16, cd: 2, power: 2.1, type: "dmg", sfx: "sword_slash", desc: "โจมตีสองจังหวะต่อเนื่องทะลวงเกราะ" },
        { slot: 5, id: "w_spear", name: "หอกซัดทะลุค่าย", tier: 2, mp: 18, cd: 3, power: 2.35, type: "dmg", sfx: "sword_draw", desc: "ซัดหอกความเร็วสูงเจาะเกราะศัตรู" },
        { slot: 6, id: "w_iron", name: "กายาเหล็กไหล", tier: 2, mp: 20, cd: 4, power: 0.5, type: "shield", sfx: "forge_hit", desc: "เสริมเกราะแกร่งและฟื้นพลังส่วนหนึ่ง" },
        { slot: 7, id: "w_elephant", name: "ยุทธหัตถีพิฆาต", tier: 3, mp: 30, cd: 4, power: 3.1, type: "dmg", sfx: "drum_hit", desc: "กระบวนท่าสูงสุดแห่งแม่ทัพสยาม" },
        { slot: 8, id: "w_rally", name: "กลองศึกปลุกทัพ", tier: 3, mp: 28, cd: 5, power: 0.55, type: "heal", sfx: "bell_temple", desc: "ฟื้นพลังชีวิตก้อนใหญ่และล้างอาการอ่อนแรง" },
        { slot: 9, id: "w_sovereign", name: "มหาดาบกู้แผ่นดิน", tier: 3, mp: 42, cd: 6, power: 4.0, type: "dmg", sfx: "thunder", desc: "ท่าไม้ตายขั้นสุดยอดสายนักรบ" }
      ]
    },
    scholar: {
      id: "scholar",
      name: "สายปราชญ์และอาคม",
      tiers: [
        { tier: 1, minLv: 1, title: "ศิษย์สำนักปราชญ์", bonus: { int: 5, luk: 2 } },
        { tier: 2, minLv: 30, title: "โหรหลวงและหมออาคม", bonus: { int: 12, vit: 5, luk: 6 } },
        { tier: 3, minLv: 70, title: "ราชบัณฑิตแห่งแผ่นดิน", bonus: { int: 24, vit: 10, agi: 8, luk: 12 } }
      ],
      skills: [
        { slot: 1, id: "s_fire", name: "คาถาไฟผลาญ", tier: 1, mp: 8, cd: 1, power: 1.55, type: "magic", sfx: "thunder", desc: "ร่ายอาคมเพลิงเผาผลาญศัตรู" },
        { slot: 2, id: "s_water", name: "น้ำมนต์ฟื้นพลัง", tier: 1, mp: 10, cd: 2, power: 0.35, type: "heal", sfx: "bell_temple", desc: "ประพรมน้ำมนต์ฟื้นฟูเลือดทันที" },
        { slot: 3, id: "s_talisman", name: "ยันต์เกราะเพชร", tier: 1, mp: 10, cd: 3, power: 0.4, type: "shield", sfx: "book", desc: "กางอาคมป้องกันความเสียหาย" },
        { slot: 4, id: "s_thunder", name: "พายุอัสนีบาต", tier: 2, mp: 18, cd: 2, power: 2.3, type: "magic", sfx: "thunder", desc: "เรียกสายฟ้าฟาดศัตรูอย่างรุนแรง" },
        { slot: 5, id: "s_bind", name: "มนต์สะกดไพรี", tier: 2, mp: 16, cd: 3, power: 1.9, type: "stun", sfx: "book", desc: "ร่ายมนต์ทำให้ศัตรูชะงัก 1 เทิร์นพร้อมสร้างความเสียหาย" },
        { slot: 6, id: "s_elixir", name: "โอสถสมุนไพรหลวง", tier: 2, mp: 20, cd: 4, power: 0.55, type: "heal", sfx: "bell_temple", desc: "ปรุงยาสมุนไพรหลวงฟื้นฟูพลังชีวิตมหาศาล" },
        { slot: 7, id: "s_eclipse", name: "สุริยคราสพิพากษา", tier: 3, mp: 32, cd: 4, power: 3.35, type: "magic", sfx: "thunder", desc: "คำนวณฤกษ์โหรหลวงเรียกพลังสุริยคราส" },
        { slot: 8, id: "s_revive", name: "คาถาชุบขวัญกองทัพ", tier: 3, mp: 30, cd: 5, power: 0.7, type: "heal", sfx: "bell_temple", desc: "ฟื้นฟูพลังชีวิตและเกราะอาคมเต็มกำลัง" },
        { slot: 9, id: "s_arcana", name: "มหาอาคมสยาม", tier: 3, mp: 45, cd: 6, power: 4.3, type: "magic", sfx: "thunder", desc: "สุดยอดอาคมแห่งราชบัณฑิต" }
      ]
    },
    merchant: {
      id: "merchant",
      name: "สายพ่อค้าสำเภา",
      tiers: [
        { tier: 1, minLv: 1, title: "พ่อค้าเร่", bonus: { luk: 5, agi: 2 } },
        { tier: 2, minLv: 30, title: "นายสำเภาหลวง", bonus: { luk: 12, agi: 8, int: 5 } },
        { tier: 3, minLv: 70, title: "เจ้าสัวคลังแผ่นดิน", bonus: { luk: 24, agi: 14, int: 12, vit: 8 } }
      ],
      skills: [
        { slot: 1, id: "m_coin", name: "ซัดพดด้วงนำโชค", tier: 1, mp: 6, cd: 1, power: 1.45, type: "dmg", sfx: "coins", desc: "ซัดเหรียญเงินแม่นยำพร้อมโอกาสได้เงินเพิ่ม" },
        { slot: 2, id: "m_tonic", name: "ยาหอมตรามังกร", tier: 1, mp: 9, cd: 2, power: 0.32, type: "heal", sfx: "cloth", desc: "จิบยาหอมหายากฟื้นฟูพลัง" },
        { slot: 3, id: "m_bargain", name: "วาทศิลป์ต่อรอง", tier: 1, mp: 10, cd: 3, power: 0.35, type: "shield", sfx: "coins", desc: "ลดพลังโจมตีศัตรูด้วยชั้นเชิงการเจรจา" },
        { slot: 4, id: "m_guard", name: "เรียกทหารคุ้มกันกองคาราวาน", tier: 2, mp: 18, cd: 2, power: 2.15, type: "dmg", sfx: "drum_hit", desc: "สั่งกองคุ้มกันรุมโจมตีศัตรู" },
        { slot: 5, id: "m_powder", name: "ดินปืนสำเภาจีน", tier: 2, mp: 20, cd: 3, power: 2.4, type: "magic", sfx: "thunder", desc: "จุดดินปืนสินค้านำเข้าสร้างแรงระเบิด" },
        { slot: 6, id: "m_feast", name: "สำรับโต๊ะจีนหลวง", tier: 2, mp: 22, cd: 4, power: 0.55, type: "heal", sfx: "coins", desc: "ฟื้นฟูพลังชีวิตและขวัญกำลังใจ" },
        { slot: 7, id: "m_cannon", name: "ปืนใหญ่เรือสำเภา", tier: 3, mp: 32, cd: 4, power: 3.25, type: "dmg", sfx: "thunder", desc: "ระดมยิงปืนใหญ่จากท่าเรือ" },
        { slot: 8, id: "m_vault", name: "เกราะคลังมหาสมบัติ", tier: 3, mp: 28, cd: 5, power: 0.65, type: "shield", sfx: "coins", desc: "สร้างเกราะทองคำสะท้อนความเสียหาย" },
        { slot: 9, id: "m_tycoon", name: "อำนาจเจ้าสัวสยาม", tier: 3, mp: 42, cd: 6, power: 4.1, type: "dmg", sfx: "coins", desc: "ท่าไม้ตายระดมกองกำลังและปืนใหญ่พร้อมโบนัสเงินทอง" }
      ]
    },
    farmer: {
      id: "farmer",
      name: "สายพรานและเกษตร",
      tiers: [
        { tier: 1, minLv: 1, title: "ชาวบ้านและพรานป่า", bonus: { agi: 4, vit: 3 } },
        { tier: 2, minLv: 30, title: "นายบ้านผู้พิทักษ์", bonus: { agi: 10, vit: 8, str: 6 } },
        { tier: 3, minLv: 70, title: "เจ้าเมืองแผ่นดินทอง", bonus: { agi: 18, vit: 16, str: 14, luk: 10 } }
      ],
      skills: [
        { slot: 1, id: "f_bow", name: "หน้าไม้พรานไพร", tier: 1, mp: 6, cd: 1, power: 1.5, type: "dmg", sfx: "sword_slash", desc: "ยิงลูกดอกแม่นยำโอกาสติดคริติคอลสูง" },
        { slot: 2, id: "f_herb", name: "พอกสมุนไพรป่า", tier: 1, mp: 9, cd: 2, power: 0.35, type: "heal", sfx: "cloth", desc: "ใช้สมุนไพรสดรักษาบาดแผล" },
        { slot: 3, id: "f_trap", name: "กับดักบ่วงแร้ว", tier: 1, mp: 10, cd: 3, power: 1.3, type: "stun", sfx: "chop", desc: "วางกับดักหยุดศัตรู 1 เทิร์น" },
        { slot: 4, id: "f_rain", name: "ห่าลูกดอกดงพญาไฟ", tier: 2, mp: 18, cd: 2, power: 2.2, type: "dmg", sfx: "sword_slash", desc: "ระดมยิงหน้าไม้ต่อเนื่อง" },
        { slot: 5, id: "f_vine", name: "เกราะเถาวัลย์ไพร", tier: 2, mp: 16, cd: 3, power: 0.45, type: "shield", sfx: "chop", desc: "ลดความเสียหายและเพิ่มความว่องไว" },
        { slot: 6, id: "f_harvest", name: "พลังข้าวใหม่ปลามัน", tier: 2, mp: 20, cd: 4, power: 0.58, type: "heal", sfx: "bell_temple", desc: "ฟื้นฟูเลือดและพลังงานอย่างรวดเร็ว" },
        { slot: 7, id: "f_tiger", name: "คมเขี้ยวพยัคฆ์ไพร", tier: 3, mp: 30, cd: 4, power: 3.2, type: "dmg", sfx: "sword_draw", desc: "จู่โจมจุดตายด้วยความเร็วเหนือมนุษย์" },
        { slot: 8, id: "f_guardian", name: "ปราการชุมชนเข้มแข็ง", tier: 3, mp: 28, cd: 5, power: 0.65, type: "shield", sfx: "drum_hit", desc: "ตั้งแนวป้องกันแน่นหนาพร้อมฟื้นพลัง" },
        { slot: 9, id: "f_lord", name: "พายุแผ่นดินทอง", tier: 3, mp: 42, cd: 6, power: 4.15, type: "dmg", sfx: "thunder", desc: "ท่าไม้ตายสูงสุดแห่งเจ้าเมืองแผ่นดินทอง" }
      ]
    }
  };

  // 4 Historical Field & Dungeon Zones (Lv.1-120)
  var COMBAT_ZONES = [
    {
      id: "zone_outskirts",
      name: "ทุ่งนอกกำแพงเมือง",
      minLv: 1,
      maxLv: 25,
      desc: "พื้นที่รอบเมืองหลวง เหมาะสำหรับฝึกฝีมือและเก็บเลเวลเริ่มต้น",
      enemies: [
        { id: "bandit_scout", name: "โจรป่าลาดตระเวน", lv: 3, hp: 75, atk: 12, exp: 42, gold: 18 },
        { id: "wild_boar", name: "หมูป่าเขี้ยวตัน", lv: 8, hp: 135, atk: 18, exp: 75, gold: 28 },
        { id: "raider_patrol", name: "ทหารข้าศึกลาดตระเวน", lv: 16, hp: 230, atk: 28, exp: 135, gold: 52 },
        { id: "bandit_chief", name: "หัวหน้าโจรชายทุ่ง (มินิบอส)", lv: 24, hp: 410, atk: 40, exp: 260, gold: 110, isBoss: true }
      ]
    },
    {
      id: "zone_dongphayafai",
      name: "ป่าดงพญาไฟ",
      minLv: 26,
      maxLv: 55,
      desc: "ผืนป่าดงดิบประวัติศาสตร์ เต็มไปด้วยสัตว์ดุร้ายและกองโจรภูเขา",
      enemies: [
        { id: "jungle_tiger", name: "เสือโคร่งดงดิบ", lv: 30, hp: 520, atk: 54, exp: 340, gold: 135 },
        { id: "mountain_brigand", name: "กองโจรภูเขา", lv: 40, hp: 740, atk: 72, exp: 510, gold: 190 },
        { id: "vanguard_captain", name: "นายกองข้าศึก", lv: 48, hp: 960, atk: 90, exp: 710, gold: 260 },
        { id: "tiger_king", name: "พญาเสือสมิงดงพญาไฟ (บอสโซน)", lv: 55, hp: 1450, atk: 115, exp: 1150, gold: 450, isBoss: true }
      ]
    },
    {
      id: "zone_ancient_ruins",
      name: "ซากเมืองโบราณและถ้ำศิลา",
      minLv: 56,
      maxLv: 85,
      desc: "โบราณสถานและถ้ำศิลาลึก แหล่งดรอปอาวุธหายากและเครื่องรางโบราณ",
      enemies: [
        { id: "stone_guardian", name: "ทหารเฝ้ากรุโบราณ", lv: 62, hp: 1620, atk: 132, exp: 1380, gold: 520 },
        { id: "shadow_commander", name: "แม่ทัพเงาอดีตกาล", lv: 72, hp: 2250, atk: 165, exp: 1950, gold: 740 },
        { id: "war_elephant_rogue", name: "พญาช้างศึกคลั่ง", lv: 80, hp: 2950, atk: 198, exp: 2600, gold: 980 },
        { id: "ruin_overlord", name: "จอมทัพผู้พิทักษ์กรุศิลา (บอสโซน)", lv: 85, hp: 3900, atk: 235, exp: 3800, gold: 1500, isBoss: true }
      ]
    },
    {
      id: "zone_grand_chronicle",
      name: "ด่านมหาสงครามประวัติศาสตร์ลับ",
      minLv: 86,
      maxLv: 120,
      desc: "สมรภูมิจำลองระดับตำนานสำหรับยอดฝีมือคลาส 3 เลเวล 86 ถึง 120",
      enemies: [
        { id: "legend_general", name: "ขุนศึกตำนานข้ามยุค", lv: 92, hp: 4600, atk: 270, exp: 4800, gold: 1900 },
        { id: "imperial_invader", name: "ราชันย์ผู้รุกราน", lv: 105, hp: 6200, atk: 330, exp: 6800, gold: 2700 },
        { id: "chronicle_emperor", name: "จักรพรรดิข้ามกาลเวลา (มหาบอส Lv.120)", lv: 120, hp: 9200, atk: 420, exp: 12000, gold: 5000, isBoss: true }
      ]
    }
  ];

  // Thai Historical Mining Ores (directly answering "ขุดแร่")
  var MINING_ORES = [
    { id: "ore_tin", name: "แร่ดีบุก", minMineLv: 1, exp: 18, value: 12, desc: "แร่ดีบุกหัวเมืองใต้ ใช้ตีอาวุธพื้นฐาน" },
    { id: "ore_copper", name: "แร่ทองแดง", minMineLv: 5, exp: 32, value: 24, desc: "แร่ทองแดงบริสุทธิ์ ใช้หล่อโล่และเครื่องประดับ" },
    { id: "ore_namphi", name: "แร่เหล็กน้ำพี้", minMineLv: 12, exp: 55, value: 48, desc: "เหล็กกล้าในตำนานจากอุตรดิตถ์ ใช้ตีบวกอาวุธระดับสูง" },
    { id: "ore_silver", name: "แร่เงินพดด้วงดิบ", minMineLv: 22, exp: 90, value: 95, desc: "แร่เงินเนื้อดี ใช้หลอมเงินตราและเครื่องราง" },
    { id: "ore_gold_bs", name: "ทองคำบางสะพาน", minMineLv: 35, exp: 150, value: 190, desc: "ทองนพคุณบางสะพานอันเลื่องชื่อ" },
    { id: "ore_ruby", name: "พลอยแดงจันทบุรี", minMineLv: 50, exp: 260, value: 380, desc: "อัญมณีล้ำค่า ใช้เสริมพลังตีบวก +10 ถึง +15" }
  ];

  var RARITIES = [
    { id: "common", name: "ธรรมดา", mult: 1.0, weight: 58 },
    { id: "rare", name: "หายาก", mult: 1.35, weight: 28 },
    { id: "epic", name: "มหากาพย์", mult: 1.75, weight: 11 },
    { id: "legendary", name: "ตำนาน", mult: 2.3, weight: 3 }
  ];

  var GEAR_TEMPLATES = [
    { slot: "weapon", baseName: "ดาบเหล็กน้ำพี้", baseAtk: 14, baseDef: 0 },
    { slot: "weapon", baseName: "คัมภีร์อาคมใบลาน", baseAtk: 16, baseDef: 0 },
    { slot: "weapon", baseName: "ง้าวศึกอยุธยา", baseAtk: 18, baseDef: 2 },
    { slot: "offhand", baseName: "โล่หวายลงรักปิดทอง", baseAtk: 2, baseDef: 12 },
    { slot: "offhand", baseName: "ลูกประคำโหรหลวง", baseAtk: 6, baseDef: 8 },
    { slot: "armor", baseName: "เกราะหนังลงยันต์", baseAtk: 0, baseDef: 16 },
    { slot: "armor", baseName: "อาภรณ์ขุนนางแพรไหม", baseAtk: 4, baseDef: 14 },
    { slot: "amulet", baseName: "ตะกรุดโทนคุ้มภัย", baseAtk: 5, baseDef: 9 },
    { slot: "ring", baseName: "แหวนนพเก้าโบราณ", baseAtk: 8, baseDef: 8 }
  ];

  function expNeededForLevel(lv) {
    return Math.floor(100 * Math.pow(Math.max(1, lv), 1.45));
  }

  function announce(msg, prio) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
        window.ThaiHistoryAnnouncer.announce(String(msg || ""), prio || "polite");
      }
    } catch (_) {}
  }

  function playSfx(id, pan) {
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(id, typeof pan === "number" ? pan : 0, 0.85, 0.06);
      }
    } catch (_) {}
  }

  function safeGet(k) {
    try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (_) { return null; }
  }
  function safeSet(k, v) {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(k, v); return true; } catch (_) { return false; }
  }

  function defaultState() {
    return {
      version: VERSION,
      classId: "scholar",
      classTier: 1,
      level: 1,
      exp: 0,
      statPoints: 5,
      skillPoints: 1,
      stats: { str: 10, agi: 10, int: 10, vit: 10, luk: 10 },
      skillLevels: {},
      hp: 160,
      mp: 100,
      miningLevel: 1,
      miningExp: 0,
      ores: { ore_tin: 3 },
      protectionTalismans: 2,
      potions: 5,
      equipped: {
        weapon: { id: "starter_wpn", slot: "weapon", name: "ดาบฝึกหัดสยาม", rarity: "common", rarityName: "ธรรมดา", plus: 0, atk: 10, def: 0 },
        offhand: null,
        armor: { id: "starter_arm", slot: "armor", name: "เสื้อผ้าฝ้ายชาวบ้าน", rarity: "common", rarityName: "ธรรมดา", plus: 0, atk: 0, def: 8 },
        amulet: null,
        ring: null
      },
      gearBag: [],
      guild: { name: "", role: "", members: [], vaultGold: 0, vaultItems: [], lastBuffDate: "", lastQuestDate: "" },
      mailInbox: [
        { id: "welcome_v17", from: "ระบบผู้ดูแล (GameMaster)", title: "ของขวัญต้อนรับระบบ MMORPG 17.0", gold: 100, item: "ore_namphi", qty: 2, claimed: false, ts: Date.now() }
      ],
      chatLog: [],
      combat: { active: false, zoneId: "zone_outskirts", enemy: null, enemyHp: 0, enemyMaxHp: 0, enemyStunned: false, playerShield: 0, cooldowns: {}, turn: 0 },
      gm: {
        godMode: false,
        excludeFromLeaderboard: false,
        expMultiplier: 1,
        maintenanceMode: false,
        maintenanceMsg: "",
        auditLog: []
      }
    };
  }

  function loadState() {
    var def = defaultState();
    try {
      var raw = safeGet(STORAGE_KEY);
      if (!raw) return syncClassFromCharacter(def);
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return syncClassFromCharacter(def);
      var merged = Object.assign({}, def, p);
      merged.stats = Object.assign({}, def.stats, p.stats || {});
      merged.equipped = Object.assign({}, def.equipped, p.equipped || {});
      merged.guild = Object.assign({}, def.guild, p.guild || {});
      merged.gm = Object.assign({}, def.gm, p.gm || {});
      merged.ores = Object.assign({}, def.ores, p.ores || {});
      merged.combat = Object.assign({}, def.combat, p.combat || {});
      if (!Array.isArray(merged.gearBag)) merged.gearBag = [];
      if (!Array.isArray(merged.mailInbox)) merged.mailInbox = [];
      if (!Array.isArray(merged.chatLog)) merged.chatLog = [];
      merged.version = VERSION;
      return syncClassFromCharacter(merged);
    } catch (_) {
      return syncClassFromCharacter(def);
    }
  }

  function syncClassFromCharacter(st) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.getCharacter === "function") {
        var ch = window.ThaiHistoryCharAndOps.getCharacter();
        if (ch && ch.role && CLASS_TREES[ch.role] && !safeGet(STORAGE_KEY)) {
          st.classId = ch.role;
        }
      }
    } catch (_) {}
    return st;
  }

  var state = loadState();

  function saveState() {
    safeSet(STORAGE_KEY, JSON.stringify(state));
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
    } catch (_) {}
  }

  function getWorldGold() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
        return Number(window.ThaiHistoryLivingWorld.getState().gold || 0);
      }
    } catch (_) {}
    try {
      var raw = safeGet("th_living_world_v15_3");
      if (raw) return Number(JSON.parse(raw).gold || 0);
    } catch (_) {}
    return 0;
  }

  function adjustWorldGold(delta) {
    var d = Math.floor(Number(delta) || 0);
    try {
      var raw = safeGet("th_living_world_v15_3");
      var w = raw ? JSON.parse(raw) : { gold: 0 };
      var next = Math.max(0, Number(w.gold || 0) + d);
      w.gold = next;
      safeSet("th_living_world_v15_3", JSON.stringify(w));
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.reloadState === "function") {
        window.ThaiHistoryLivingWorld.reloadState();
      }
      return next;
    } catch (_) {
      return 0;
    }
  }

  function getCurrentClassInfo() {
    var tree = CLASS_TREES[state.classId] || CLASS_TREES.scholar;
    var tierObj = tree.tiers[Math.max(0, Math.min(2, (state.classTier || 1) - 1))];
    return { tree: tree, tier: tierObj };
  }

  function getDerivedStats() {
    var ci = getCurrentClassInfo();
    var tb = ci.tier.bonus || {};
    var str = (state.stats.str || 10) + (tb.str || 0);
    var agi = (state.stats.agi || 10) + (tb.agi || 0);
    var intel = (state.stats.int || 10) + (tb.int || 0);
    var vit = (state.stats.vit || 10) + (tb.vit || 0);
    var luk = (state.stats.luk || 10) + (tb.luk || 0);

    var gearAtk = 0;
    var gearDef = 0;
    ["weapon", "offhand", "armor", "amulet", "ring"].forEach(function (sl) {
      var g = state.equipped[sl];
      if (g) {
        var enhanceMult = 1 + (Number(g.plus || 0) * 0.14);
        gearAtk += Math.round((Number(g.atk || 0)) * enhanceMult);
        gearDef += Math.round((Number(g.def || 0)) * enhanceMult);
      }
    });

    var maxHp = 100 + (state.level * 18) + (vit * 10) + (gearDef * 2);
    var maxMp = 60 + (state.level * 8) + (intel * 6);
    var physAtk = 12 + (state.level * 3) + (str * 2.4) + (agi * 0.8) + gearAtk;
    var magAtk = 12 + (state.level * 3) + (intel * 2.8) + (luk * 0.7) + gearAtk;
    var def = 6 + (state.level * 1.5) + (vit * 1.4) + gearDef;
    var critPct = Math.min(60, 8 + Math.floor((agi + luk) * 0.45));

    return {
      str: str, agi: agi, int: intel, vit: vit, luk: luk,
      maxHp: Math.round(maxHp),
      maxMp: Math.round(maxMp),
      physAtk: Math.round(physAtk),
      magAtk: Math.round(magAtk),
      def: Math.round(def),
      critPct: critPct,
      gearAtk: gearAtk,
      gearDef: gearDef
    };
  }

  function addExp(rawAmount, sourceLabel) {
    var mult = Number(state.gm.expMultiplier || 1);
    var guildBonus = (state.guild && state.guild.name && state.guild.lastBuffDate === new Date().toISOString().slice(0, 10)) ? 1.15 : 1.0;
    var gained = Math.max(1, Math.round(rawAmount * mult * guildBonus));
    state.exp += gained;
    var leveled = 0;
    while (state.level < 120 && state.exp >= expNeededForLevel(state.level)) {
      state.exp -= expNeededForLevel(state.level);
      state.level += 1;
      state.statPoints += 5;
      state.skillPoints += 1;
      leveled += 1;
    }
    if (leveled > 0) {
      var ds = getDerivedStats();
      state.hp = ds.maxHp;
      state.mp = ds.maxMp;
      playSfx("bell_temple", 0);
      var msg = "เลเวลอัพ! ตอนนี้เลเวล " + state.level + " ได้รับ +" + (leveled * 5) + " แต้มสเตตัส และ +" + leveled + " แต้มสกิล (ฟื้น HP/MP เต็ม)";
      if (state.level >= 30 && state.classTier === 1) msg += " พร้อมสอบเลื่อนเป็นคลาส 2 แล้ว!";
      if (state.level >= 70 && state.classTier === 2) msg += " พร้อมสอบเลื่อนเป็นคลาส 3 แล้ว!";
      saveState();
      announce(msg, "assertive");
      return { gained: gained, leveled: leveled, level: state.level, message: msg };
    }
    saveState();
    return { gained: gained, leveled: 0, level: state.level, message: "ได้รับค่าประสบการณ์ +" + gained + (sourceLabel ? " จาก" + sourceLabel : "") };
  }

  function allocateStat(statKey, amount) {
    var amt = Math.max(1, Math.floor(Number(amount) || 1));
    if (!state.stats.hasOwnProperty(statKey)) return { ok: false, message: "ไม่พบค่าพลังนี้" };
    if (state.statPoints < amt) return { ok: false, message: "แต้มสเตตัสไม่พอ (เหลือ " + state.statPoints + ")" };
    state.stats[statKey] += amt;
    state.statPoints -= amt;
    var ds = getDerivedStats();
    if (state.hp > ds.maxHp) state.hp = ds.maxHp;
    if (state.mp > ds.maxMp) state.mp = ds.maxMp;
    saveState();
    playSfx("coins", 0);
    var msg = "อัพค่า " + statKey.toUpperCase() + " +" + amt + " เป็น " + state.stats[statKey] + " (เหลือแต้ม " + state.statPoints + ")";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  function promoteClass() {
    var ci = getCurrentClassInfo();
    if (state.classTier >= 3) return { ok: false, message: "คุณอยู่ระดับคลาส 3 สูงสุดแล้ว (" + ci.tier.title + ")" };
    var nextTier = ci.tree.tiers[state.classTier];
    if (state.level < nextTier.minLv) {
      return { ok: false, message: "ต้องมีเลเวลอย่างน้อย " + nextTier.minLv + " จึงจะเลื่อนเป็นคลาส " + nextTier.tier + " (" + nextTier.title + ") ได้ (ตอนนี้เลเวล " + state.level + ")" };
    }
    state.classTier = nextTier.tier;
    state.statPoints += 10;
    state.skillPoints += 2;
    var ds = getDerivedStats();
    state.hp = ds.maxHp;
    state.mp = ds.maxMp;
    saveState();
    playSfx("bell_temple", 0);
    var msg = "ขอแสดงความยินดี! เลื่อนระดับเป็นคลาส " + nextTier.tier + " ตำแหน่ง " + nextTier.title + " ปลดล็อกสกิลใหม่ 3 ท่า +10 แต้มสเตตัส!";
    announce(msg, "assertive");
    return { ok: true, tier: state.classTier, title: nextTier.title, message: msg };
  }

  function upgradeSkill(skillId) {
    if (state.skillPoints < 1) return { ok: false, message: "แต้มสกิลไม่พอ" };
    var ci = getCurrentClassInfo();
    var sk = ci.tree.skills.find(function (s) { return s.id === skillId; });
    if (!sk) return { ok: false, message: "ไม่พบสกิลนี้ในสายอาชีพของคุณ" };
    if (sk.tier > state.classTier) return { ok: false, message: "ต้องเลื่อนเป็นคลาส " + sk.tier + " ก่อนจึงจะอัพสกิลนี้ได้" };
    var cur = Number(state.skillLevels[skillId] || 1);
    if (cur >= 10) return { ok: false, message: "สกิล " + sk.name + " เต็มระดับ 10 แล้ว" };
    state.skillLevels[skillId] = cur + 1;
    state.skillPoints -= 1;
    saveState();
    playSfx("book", 0);
    var msg = "อัปเกรดสกิล " + sk.name + " เป็นระดับ " + (cur + 1) + " แล้ว";
    announce(msg, "polite");
    return { ok: true, level: cur + 1, message: msg };
  }

  // ===== MINING SYSTEM ("ขุดแร่") =====
  function mineOre(oreId) {
    var target = oreId ? MINING_ORES.find(function (o) { return o.id === oreId; }) : null;
    if (!target) {
      // Auto-pick highest unlocked ore
      var unlocked = MINING_ORES.filter(function (o) { return state.miningLevel >= o.minMineLv; });
      target = unlocked[unlocked.length - 1] || MINING_ORES[0];
    }
    if (state.miningLevel < target.minMineLv) {
      return { ok: false, message: "ต้องมีเลเวลขุดแร่อย่างน้อย " + target.minMineLv + " จึงจะขุด " + target.name + " ได้" };
    }
    var ds = getDerivedStats();
    var qty = (Math.random() * 100 < ds.critPct) ? 2 : 1;
    state.ores[target.id] = Number(state.ores[target.id] || 0) + qty;
    state.miningExp += target.exp;
    var mineNeed = state.miningLevel * 65;
    var mineUp = false;
    while (state.miningExp >= mineNeed && state.miningLevel < 100) {
      state.miningExp -= mineNeed;
      state.miningLevel += 1;
      mineNeed = state.miningLevel * 65;
      mineUp = true;
    }
    playSfx("forge_hit", (Math.random() * 0.4) - 0.2);
    var expRes = addExp(Math.round(target.exp * 0.8), "การขุดแร่");
    var msg = "ขุดได้ " + target.name + " " + qty + " ก้อน (รวมมี " + state.ores[target.id] + " ก้อน) | +" + expRes.gained + " EXP";
    if (mineUp) msg += " | เลเวลขุดแร่ขึ้นเป็น Lv." + state.miningLevel + "!";
    saveState();
    announce(msg, "polite");
    return { ok: true, ore: target, qty: qty, miningLevel: state.miningLevel, message: msg };
  }

  function sellOre(oreId, qty) {
    var target = MINING_ORES.find(function (o) { return o.id === oreId; });
    if (!target) return { ok: false, message: "ไม่พบแร่ชนิดนี้" };
    var have = Number(state.ores[oreId] || 0);
    var count = Math.min(have, Math.max(1, Math.floor(Number(qty) || have)));
    if (count <= 0) return { ok: false, message: "ไม่มี " + target.name + " ให้ขาย" };
    var earn = count * target.value;
    state.ores[oreId] = have - count;
    var newGold = adjustWorldGold(earn);
    saveState();
    playSfx("coins", 0);
    var msg = "ขาย " + target.name + " " + count + " ก้อน ได้เงิน +" + earn + " เหรียญ (คงเหลือ " + newGold + " เหรียญ)";
    announce(msg, "polite");
    return { ok: true, earned: earn, gold: newGold, message: msg };
  }

  // ===== GEAR GENERATION, EQUIP & +15 ENHANCEMENT =====
  function rollGearDrop(enemyLv, guaranteedRare) {
    var roll = Math.random() * 100;
    var rarity = RARITIES[0];
    if (guaranteedRare && roll < 58) roll = 65;
    var acc = 0;
    for (var i = 0; i < RARITIES.length; i++) {
      acc += RARITIES[i].weight;
      if (roll <= acc) { rarity = RARITIES[i]; break; }
    }
    var tpl = GEAR_TEMPLATES[Math.floor(Math.random() * GEAR_TEMPLATES.length)];
    var scale = 1 + (enemyLv * 0.08);
    var item = {
      id: "gear_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      slot: tpl.slot,
      name: tpl.baseName + " (" + rarity.name + ")",
      rarity: rarity.id,
      rarityName: rarity.name,
      plus: 0,
      atk: Math.round(tpl.baseAtk * scale * rarity.mult),
      def: Math.round(tpl.baseDef * scale * rarity.mult)
    };
    state.gearBag.unshift(item);
    if (state.gearBag.length > 40) state.gearBag = state.gearBag.slice(0, 40);
    return item;
  }

  function equipGear(gearId) {
    var idx = state.gearBag.findIndex(function (g) { return g.id === gearId; });
    if (idx < 0) return { ok: false, message: "ไม่พบอุปกรณ์นี้ในกระเป๋า" };
    var item = state.gearBag.splice(idx, 1)[0];
    var old = state.equipped[item.slot];
    if (old) state.gearBag.unshift(old);
    state.equipped[item.slot] = item;
    saveState();
    playSfx("cloth", 0);
    var msg = "สวมใส่ " + item.name + (item.plus > 0 ? " +" + item.plus : "") + " (ATK " + item.atk + " / DEF " + item.def + ") เรียบร้อย";
    announce(msg, "polite");
    return { ok: true, item: item, message: msg };
  }

  function enhanceEquipped(slot, useProtection) {
    var g = state.equipped[slot];
    if (!g) return { ok: false, message: "ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้" };
    if ((g.plus || 0) >= 15) return { ok: false, message: g.name + " ตีบวกสูงสุด +15 แล้ว" };
    var nextPlus = (g.plus || 0) + 1;
    var oreId = nextPlus <= 5 ? "ore_tin" : (nextPlus <= 10 ? "ore_namphi" : "ore_ruby");
    var oreObj = MINING_ORES.find(function (o) { return o.id === oreId; });
    var goldCost = nextPlus * 35;
    if (Number(state.ores[oreId] || 0) < 1) {
      return { ok: false, message: "ต้องใช้ " + oreObj.name + " 1 ก้อนเพื่อตีบวก +" + nextPlus + " (กด V เพื่อไปขุดแร่)" };
    }
    if (getWorldGold() < goldCost) {
      return { ok: false, message: "ต้องใช้เงิน " + goldCost + " เหรียญเพื่อตีบวก +" + nextPlus };
    }
    if (useProtection && state.protectionTalismans < 1) {
      return { ok: false, message: "ยันต์กันแตกหมดแล้ว" };
    }
    state.ores[oreId] -= 1;
    adjustWorldGold(-goldCost);
    if (useProtection) state.protectionTalismans -= 1;

    var rate = Math.max(30, 100 - ((nextPlus - 1) * 5));
    var success = (Math.random() * 100 <= rate) || state.gm.godMode;
    playSfx("forge_hit", 0);
    if (success) {
      g.plus = nextPlus;
      saveState();
      playSfx("bell_temple", 0);
      var okMsg = "ตีบวกสำเร็จ! " + g.name + " เลื่อนเป็น +" + g.plus + " (โอกาส " + rate + "%)";
      announce(okMsg, "assertive");
      return { ok: true, enhanced: true, plus: g.plus, message: okMsg };
    }
    if (!useProtection && g.plus > 0) {
      g.plus = Math.max(0, g.plus - 1);
    }
    saveState();
    var failMsg = useProtection
      ? "ตีบวกพลาด แต่ยันต์กันแตกช่วยรักษาระดับ +" + g.plus + " ไว้ได้!"
      : "ตีบวกพลาด ระดับลดลงเหลือ +" + g.plus;
    announce(failMsg, "assertive");
    return { ok: true, enhanced: false, plus: g.plus, message: failMsg };
  }

  // ===== ZONE COMBAT WITH HOTBAR 1-9 =====
  function startZoneCombat(zoneId) {
    var z = COMBAT_ZONES.find(function (x) { return x.id === zoneId; }) || COMBAT_ZONES[0];
    var enemyTpl = z.enemies[Math.floor(Math.random() * z.enemies.length)];
    var ds = getDerivedStats();
    if (state.hp <= 0) state.hp = ds.maxHp;
    if (state.mp <= 0) state.mp = ds.maxMp;
    state.combat = {
      active: true,
      zoneId: z.id,
      enemy: Object.assign({}, enemyTpl),
      enemyHp: enemyTpl.hp,
      enemyMaxHp: enemyTpl.hp,
      enemyStunned: false,
      playerShield: 0,
      cooldowns: {},
      turn: 1
    };
    saveState();
    playSfx("drum_hit", 0);
    var msg = "เข้าสู่ " + z.name + " พบ " + enemyTpl.name + " (Lv." + enemyTpl.lv + " HP " + enemyTpl.hp + ")! กด 1 ถึง 9 ใช้สกิล, Space โจมตีปกติ, Q ดื่มยา, X หนี";
    announce(msg, "assertive");
    return { ok: true, enemy: enemyTpl, message: msg };
  }

  function tickCooldowns() {
    var cds = state.combat.cooldowns || {};
    Object.keys(cds).forEach(function (k) {
      if (cds[k] > 0) cds[k] -= 1;
    });
  }

  function resolveEnemyTurn(logParts) {
    var c = state.combat;
    var ds = getDerivedStats();
    if (c.enemyHp <= 0) {
      c.active = false;
      var expRes = addExp(c.enemy.exp, c.enemy.name);
      var goldEarned = c.enemy.gold;
      adjustWorldGold(goldEarned);
      playSfx("coins", 0);
      var dropMsg = "";
      if (c.enemy.isBoss || Math.random() < 0.42) {
        var dropped = rollGearDrop(c.enemy.lv, !!c.enemy.isBoss);
        dropMsg = " | ดรอปอุปกรณ์: " + dropped.name + "!";
      }
      saveState();
      var winMsg = logParts.join(" ") + " ชนะ " + c.enemy.name + "! +" + expRes.gained + " EXP, +" + goldEarned + " เหรียญ" + dropMsg + (expRes.leveled > 0 ? " | " + expRes.message : "");
      announce(winMsg, "assertive");
      return { ok: true, victory: true, message: winMsg };
    }

    if (c.enemyStunned) {
      c.enemyStunned = false;
      logParts.push(c.enemy.name + " ติดสถานะชะงัก โจมตีไม่ได้!");
    } else {
      var rawDmg = Math.max(4, Math.round(c.enemy.atk - (ds.def * 0.45)));
      if (c.playerShield > 0) {
        rawDmg = Math.max(1, Math.round(rawDmg * (1 - c.playerShield)));
        c.playerShield = 0;
      }
      if (state.gm.godMode) rawDmg = 0;
      state.hp = Math.max(0, state.hp - rawDmg);
      logParts.push(c.enemy.name + " สวนกลับ -" + rawDmg + " HP (เหลือ HP " + state.hp + "/" + ds.maxHp + ")");
      if (state.hp <= 0) {
        c.active = false;
        state.hp = Math.round(ds.maxHp * 0.5);
        state.mp = Math.round(ds.maxMp * 0.5);
        saveState();
        var loseMsg = logParts.join(" ") + " คุณพลาดท่า ถอยกลับมาพักฟื้นที่เมือง (ไม่เสียของ)";
        announce(loseMsg, "assertive");
        return { ok: true, defeat: true, message: loseMsg };
      }
    }
    c.turn += 1;
    state.mp = Math.min(ds.maxMp, state.mp + 6);
    saveState();
    var turnMsg = logParts.join(" ") + " | ศัตรูเหลือ " + c.enemyHp + "/" + c.enemyMaxHp + " HP";
    announce(turnMsg, "polite");
    return { ok: true, victory: false, enemyHp: c.enemyHp, hp: state.hp, mp: state.mp, message: turnMsg };
  }

  function combatBasicAttack() {
    if (!state.combat.active) return { ok: false, message: "ยังไม่ได้อยู่ในการต่อสู้ กด K เพื่อเลือกด่านต่อสู้" };
    tickCooldowns();
    var ds = getDerivedStats();
    var base = state.classId === "scholar" ? ds.magAtk : ds.physAtk;
    var crit = Math.random() * 100 < ds.critPct;
    var dmg = Math.max(5, Math.round(base * (crit ? 1.65 : 1.0) * (state.gm.godMode ? 5 : 1)));
    state.combat.enemyHp = Math.max(0, state.combat.enemyHp - dmg);
    playSfx("sword_slash", 0);
    return resolveEnemyTurn(["โจมตีปกติ" + (crit ? " (คริติคอล!)" : "") + " -" + dmg + " HP."]);
  }

  function useSkillSlot(slotNum) {
    var slot = Number(slotNum);
    if (!state.combat.active) return { ok: false, message: "ใช้สกิลได้ระหว่างต่อสู้ (กด K เข้าด่านก่อน)" };
    var ci = getCurrentClassInfo();
    var sk = ci.tree.skills.find(function (s) { return s.slot === slot; });
    if (!sk) return { ok: false, message: "ไม่พบสกิลช่อง " + slot };
    if (sk.tier > state.classTier && !state.gm.godMode) {
      return { ok: false, message: "สกิล " + sk.name + " ต้องเลื่อนเป็นคลาส " + sk.tier + " ก่อน" };
    }
    var cdLeft = Number(state.combat.cooldowns[sk.id] || 0);
    if (cdLeft > 0 && !state.gm.godMode) {
      return { ok: false, message: "สกิล " + sk.name + " ติดคูลดาวน์อีก " + cdLeft + " เทิร์น" };
    }
    if (state.mp < sk.mp && !state.gm.godMode) {
      return { ok: false, message: "มานาไม่พอสำหรับ " + sk.name + " (ต้องการ " + sk.mp + " MP, มี " + state.mp + ")" };
    }
    tickCooldowns();
    if (!state.gm.godMode) {
      state.mp -= sk.mp;
      state.combat.cooldowns[sk.id] = sk.cd;
    }
    var ds = getDerivedStats();
    var skLv = Number(state.skillLevels[sk.id] || 1);
    var lvMult = 1 + ((skLv - 1) * 0.12);
    playSfx(sk.sfx || "sword_slash", 0);

    var logs = [];
    if (sk.type === "heal") {
      var healAmt = Math.round(ds.maxHp * sk.power * lvMult);
      state.hp = Math.min(ds.maxHp, state.hp + healAmt);
      logs.push("ใช้ " + sk.name + " ฟื้นฟู +" + healAmt + " HP (เป็น " + state.hp + "/" + ds.maxHp + ").");
    } else if (sk.type === "shield") {
      state.combat.playerShield = Math.min(0.75, sk.power * lvMult);
      var smallHeal = Math.round(ds.maxHp * 0.12);
      state.hp = Math.min(ds.maxHp, state.hp + smallHeal);
      logs.push("ใช้ " + sk.name + " กางเกราะลดดาเมจ " + Math.round(state.combat.playerShield * 100) + "% และฟื้น +" + smallHeal + " HP.");
    } else {
      var baseAtk = (sk.type === "magic") ? ds.magAtk : ds.physAtk;
      var dmg = Math.round(baseAtk * sk.power * lvMult * (state.gm.godMode ? 5 : 1));
      state.combat.enemyHp = Math.max(0, state.combat.enemyHp - dmg);
      if (sk.type === "stun") state.combat.enemyStunned = true;
      logs.push("ใช้สกิล " + sk.name + " สร้างความเสียหาย -" + dmg + " HP" + (sk.type === "stun" ? " และทำให้ศัตรูชะงัก!" : "."));
    }
    return resolveEnemyTurn(logs);
  }

  function drinkCombatPotion() {
    if (state.potions <= 0) return { ok: false, message: "ยาฟื้นพลังหมดแล้ว" };
    var ds = getDerivedStats();
    state.potions -= 1;
    var heal = Math.round(ds.maxHp * 0.45);
    var mpHeal = Math.round(ds.maxMp * 0.35);
    state.hp = Math.min(ds.maxHp, state.hp + heal);
    state.mp = Math.min(ds.maxMp, state.mp + mpHeal);
    saveState();
    playSfx("bell_temple", 0);
    var msg = "ดื่มยาสมุนไพร ฟื้น +" + heal + " HP และ +" + mpHeal + " MP (เหลือยา " + state.potions + " ขวด)";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  function fleeCombat() {
    if (!state.combat.active) return { ok: false, message: "ไม่ได้อยู่ในการต่อสู้" };
    state.combat.active = false;
    saveState();
    playSfx("door_close", 0);
    var msg = "ถอยหนีออกจากการต่อสู้กลับสู่ความปลอดภัยแล้ว";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  // ===== GUILD (สำนัก) & MAIL INBOX =====
  function createOrJoinGuild(guildName) {
    var clean = String(guildName || "").trim().slice(0, 36);
    if (!clean) return { ok: false, message: "กรุณาระบุชื่อสำนักหรือกิลด์" };
    state.guild.name = clean;
    state.guild.role = "เจ้าสำนัก";
    if (state.guild.members.indexOf("คุณ") < 0) state.guild.members.push("คุณ");
    saveState();
    playSfx("bell_temple", 0);
    var msg = "ตั้งสำนัก " + clean + " เรียบร้อยแล้ว (ตำแหน่ง: เจ้าสำนัก)";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  function activateGuildBuff() {
    if (!state.guild.name) return { ok: false, message: "กรุณาตั้งหรือเข้าสำนักก่อน" };
    var today = new Date().toISOString().slice(0, 10);
    state.guild.lastBuffDate = today;
    saveState();
    playSfx("bell_temple", 0);
    var msg = "เปิดบัฟประจำสำนัก " + state.guild.name + " สำเร็จ! รับโบนัส EXP +15% ตลอดวันนี้";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  function guildVaultDeposit(amount) {
    if (!state.guild.name) return { ok: false, message: "กรุณาตั้งหรือเข้าสำนักก่อน" };
    var amt = Math.floor(Number(amount) || 0);
    if (amt <= 0 || getWorldGold() < amt) return { ok: false, message: "เงินในตัวไม่พอฝากเข้าคลังสำนัก" };
    adjustWorldGold(-amt);
    state.guild.vaultGold += amt;
    saveState();
    playSfx("coins", 0);
    var msg = "ฝากเงิน " + amt + " เหรียญเข้าคลังสำนัก " + state.guild.name + " (ยอดคลังรวม " + state.guild.vaultGold + " เหรียญ)";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  function completeDailyGuildQuest() {
    if (!state.guild.name) return { ok: false, message: "กรุณาตั้งหรือเข้าสำนักก่อนจึงจะทำเควสสำนักรายวันได้" };
    var today = new Date().toISOString().slice(0, 10);
    if (state.guild.lastQuestDate === today) {
      return { ok: false, message: "คุณทำเควสสำนักรายวันของวันนี้ครบแล้ว กลับมาทำใหม่ได้พรุ่งนี้" };
    }
    state.guild.lastQuestDate = today;
    state.guild.vaultGold += 120;
    var newGold = adjustWorldGold(80);
    var expRes = addExp(250, "เควสสำนักรายวัน");
    saveState();
    playSfx("bell_temple", 0);
    var msg = "ทำเควสสำนักรายวันสำเร็จ! สำนัก " + state.guild.name + " ได้ +120 เหรียญเข้าคลัง, คุณได้ +80 เหรียญ (รวม " + newGold + ") และ +" + expRes.gained + " EXP";
    announce(msg, "assertive");
    return { ok: true, vaultGold: state.guild.vaultGold, expGained: expRes.gained, message: msg };
  }

  function fetchOnlineWho(customFetch) {
    var fn = typeof customFetch === "function" ? customFetch : (typeof fetch === "function" ? fetch : null);
    if (!fn) return Promise.resolve({ ok: true, count: 1, names: ["คุณ"], message: "ออนไลน์ 1 คน: คุณ" });
    return fn(FB_DB + "/presence.json").then(function (r) {
      return r && typeof r.json === "function" ? r.json() : r;
    }).then(function (data) {
      var now = Date.now();
      var names = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (k) {
          var row = data[k];
          if (row && row.name && (now - Number(row.ts || 0) < 300000)) {
            names.push(String(row.name) + (row.era ? " (" + row.era + ")" : ""));
          }
        });
      }
      if (names.length === 0) names.push("คุณ");
      var msg = "ผู้เล่นออนไลน์จริงตอนนี้ " + names.length + " คน: " + names.slice(0, 15).join(", ");
      announce(msg, "polite");
      return { ok: true, count: names.length, names: names, message: msg };
    }).catch(function () {
      return { ok: true, count: 1, names: ["คุณ"], message: "ออนไลน์ตอนนี้: คุณ (ดึงรายชื่อสดไม่สำเร็จ)" };
    });
  }

  var cachedErrorLogs = [];
  function fetchLiveErrorLogs(customFetch) {
    var logs = [];
    try {
      var errLogApi = (typeof window !== "undefined") ? (window.TH_ERRLOG || window.ThaiHistoryErrLog) : null;
      var getter = errLogApi && (typeof errLogApi.getAll === "function" ? errLogApi.getAll : (typeof errLogApi.getLogs === "function" ? errLogApi.getLogs : null));
      if (getter) {
        var loc = getter() || [];
        loc.slice(0, 15).forEach(function (e) {
          logs.push({ source: "เครื่องนี้", ts: e.ts || Date.now(), msg: String(e.message || e.msg || e) });
        });
      }
    } catch (_) {}
    var fn = typeof customFetch === "function" ? customFetch : (typeof fetch === "function" ? fetch : null);
    var tok = getAdminToken();
    if (!fn || (!tok && typeof customFetch !== "function")) {
      cachedErrorLogs = logs;
      return Promise.resolve({ ok: true, logs: logs, message: "พบ Error Log ในเครื่อง " + logs.length + " รายการ" });
    }
    var url = FB_DB + "/bug_reports.json" + (tok ? ("?auth=" + encodeURIComponent(tok)) : "");
    return fn(url).then(function (r) {
      return r && typeof r.json === "function" ? r.json() : r;
    }).then(function (data) {
      if (data && typeof data === "object") {
        Object.keys(data).slice(-15).reverse().forEach(function (k) {
          var row = data[k];
          if (row) logs.push({ source: "ผู้เล่นออนไลน์", ts: row.ts || 0, msg: String(row.message || row.detail || row.text || JSON.stringify(row)).slice(0, 140) });
        });
      }
      cachedErrorLogs = logs;
      var m = "โหลด Error Log สดแล้วทั้งหมด " + logs.length + " รายการ";
      announce(m, "polite");
      return { ok: true, logs: logs, message: m };
    }).catch(function () {
      cachedErrorLogs = logs;
      return { ok: true, logs: logs, message: "พบ Error Log ในเครื่อง " + logs.length + " รายการ" };
    });
  }

  function showMaintenanceOverlay(msgText) {
    if (typeof document === "undefined") return;
    var ov = document.getElementById("th-maintenance-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "th-maintenance-overlay";
      ov.setAttribute("role", "alertdialog");
      ov.setAttribute("aria-modal", "true");
      ov.style.cssText = "position:fixed;inset:0;z-index:100999;background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;";
      document.body.appendChild(ov);
    }
    ov.innerHTML = '<div style="max-width:520px;border:2px solid #f59e0b;border-radius:12px;padding:24px;background:#1e293b;"><h2 tabindex="-1" id="th-maint-h2" style="color:#fbbf24;">เซิร์ฟเวอร์กำลังปิดปรับปรุงชั่วคราว</h2><p>' + esc(msgText || "กรุณารอสักครู่และลองเข้าใหม่อีกครั้ง") + '</p></div>';
    var h = ov.querySelector("#th-maint-h2");
    if (h) { try { h.focus(); } catch (_) {} }
  }

  function checkMaintenanceGate(customFetch, opts) {
    var options = opts || {};
    var fn = typeof customFetch === "function" ? customFetch : (typeof fetch === "function" ? fetch : null);
    if (!fn) return Promise.resolve({ blocked: false, isAdmin: isCurrentUserSuperAdmin() });
    return fn(FB_DB + "/platform_meta/server_maintenance.json").then(function (r) {
      return r && typeof r.json === "function" ? r.json() : r;
    }).then(function (data) {
      var enabled = !!(data && data.enabled === true);
      var isAdm = options.forceAdmin === true || isCurrentUserSuperAdmin();
      if (enabled && !isAdm) {
        var mText = String((data && data.message) || "เซิร์ฟเวอร์กำลังปิดปรับปรุงชั่วคราว");
        showMaintenanceOverlay(mText);
        announce("เซิร์ฟเวอร์กำลังปิดปรับปรุง: " + mText, "assertive");
        return { blocked: true, isAdmin: false, message: mText };
      }
      if (enabled && isAdm) {
        announce("โหมดปิดปรับปรุงเปิดอยู่ แต่บัญชี GameMaster เข้าทดสอบได้ปกติ", "polite");
      }
      return { blocked: false, isAdmin: isAdm, maintenanceActive: enabled };
    }).catch(function () {
      return { blocked: false, isAdmin: isCurrentUserSuperAdmin() };
    });
  }

  function openNpcCounter(districtId) {
    var d = String(districtId || "").toLowerCase();
    var map = {
      workshop: { tab: "gear", label: "เคาน์เตอร์ช่างตีเหล็ก (+1 ถึง +15)" },
      market: { tab: "mining", label: "เคาน์เตอร์พ่อค้ารับซื้อแร่และของหายาก" },
      ruins: { tab: "combat", label: "ปากทางดันเจี้ยนและด่านต่อสู้ (Lv.1-120)" },
      gate: { tab: "combat", label: "ประตูเมืองสู่ด่านต่อสู้ (Lv.1-120)" },
      temple: { tab: "status", label: "สำนักปราชญ์และแท่นเลื่อนคลาส (คลาส 1-3)" },
      palace: { tab: "status", label: "ท้องพระโรงเลื่อนยศและสกิล" }
    };
    var info = map[d];
    if (!info) return { ok: false, message: "ไม่มีเคาน์เตอร์ NPC ประจำจุดนี้" };
    openRpgModal(info.tab);
    announce("เปิด" + info.label + " เรียบร้อยแล้ว", "polite");
    return { ok: true, tab: info.tab, label: info.label };
  }

  function claimAllMail() {
    var totalGold = 0;
    var itemsClaimed = 0;
    state.mailInbox.forEach(function (m) {
      if (!m.claimed) {
        m.claimed = true;
        if (m.gold) totalGold += Number(m.gold);
        if (m.item) {
          var q = Number(m.qty || 1);
          if (m.item.indexOf("ore_") === 0) state.ores[m.item] = Number(state.ores[m.item] || 0) + q;
          else if (m.item === "talisman") state.protectionTalismans += q;
          else if (m.item === "potion") state.potions += q;
          itemsClaimed += q;
        }
      }
    });
    if (totalGold === 0 && itemsClaimed === 0) return { ok: false, message: "ไม่มีจดหมายที่ยังไม่ได้รับของ" };
    if (totalGold > 0) adjustWorldGold(totalGold);
    saveState();
    playSfx("coins", 0);
    var msg = "รับของจากกล่องจดหมายครบแล้ว! ได้เงิน +" + totalGold + " เหรียญ และไอเทม " + itemsClaimed + " ชิ้น";
    announce(msg, "assertive");
    return { ok: true, gold: totalGold, items: itemsClaimed, message: msg };
  }

  // ===== SUPER ADMIN CHECK & FIREBASE GM HELPER =====
  function getCurrentUidSafe() {
    try {
      if (typeof window !== "undefined") {
        if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getCurrentUid === "function") {
          var u1 = window.ThaiHistoryOnlineAccount.getCurrentUid();
          if (u1) return String(u1);
        }
        if (window.firebase && typeof window.firebase.auth === "function" && window.firebase.auth().currentUser && window.firebase.auth().currentUser.uid) {
          return String(window.firebase.auth().currentUser.uid);
        }
      }
      var u2 = safeGet("th_auth_uid_v15_8") || safeGet("th_admin_uid");
      if (u2) return String(u2);
    } catch (_) {}
    return "";
  }

  function isCurrentUserSuperAdmin() {
    try {
      if (getCurrentUidSafe() === SUPER_ADMIN_UID) return true;
      if (typeof window !== "undefined" && window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.getAuthUid === "function") {
        if (window.ThaiHistoryOnline.getAuthUid() === SUPER_ADMIN_UID) return true;
      }
      if (typeof window !== "undefined" && window.ThaiHistoryAdminMod && typeof window.ThaiHistoryAdminMod.isSuperAdmin === "function") {
        if (window.ThaiHistoryAdminMod.isSuperAdmin()) return true;
      }
    } catch (_) {}
    return false;
  }

  function getAdminToken() {
    try {
      if (typeof window !== "undefined") {
        if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getIdToken === "function") {
          var t1 = window.ThaiHistoryOnlineAccount.getIdToken();
          if (t1) return String(t1);
        }
        if (typeof window.ThaiHistoryGetAdminToken === "function") {
          var t2 = window.ThaiHistoryGetAdminToken();
          if (t2) return String(t2);
        }
        if (window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.getAdminIdToken === "function") {
          var t3 = window.ThaiHistoryOnline.getAdminIdToken();
          if (t3) return String(t3);
        }
      }
    } catch (_) {}
    return "";
  }

  function fbGmWrite(method, path, bodyObj, customReq) {
    if (typeof customReq === "function") return customReq(method, path, bodyObj);
    var tok = getAdminToken();
    if (!tok || typeof fetch !== "function") return Promise.resolve({ ok: false, localOnly: true });
    var url = FB_DB + "/" + path.replace(/^\/+/, "") + ".json?auth=" + encodeURIComponent(tok);
    return fetch(url, {
      method: method || "PUT",
      headers: { "Content-Type": "application/json" },
      body: bodyObj === undefined ? undefined : JSON.stringify(bodyObj)
    }).then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
      .catch(function () { return { ok: false }; });
  }

  function pushAudit(cmd, detail) {
    state.gm.auditLog.unshift({ ts: Date.now(), cmd: cmd, detail: detail });
    if (state.gm.auditLog.length > 50) state.gm.auditLog = state.gm.auditLog.slice(0, 50);
  }

  // ===== UNIFIED SLASH COMMAND PARSER (PLAYER + GM CONSOLE) =====
  function executeSlashCommand(rawInput, opts) {
    var options = opts || {};
    var text = String(rawInput || "").trim();
    if (!text) return { ok: false, message: "พิมพ์ข้อความหรือคำสั่งขึ้นต้นด้วย / (เช่น /help)" };

    if (text.charAt(0) !== "/") {
      state.chatLog.unshift({ ts: Date.now(), channel: "โลก", text: text });
      if (state.chatLog.length > 40) state.chatLog = state.chatLog.slice(0, 40);
      saveState();
      announce("ส่งแชตโลก: " + text, "polite");
      return { ok: true, channel: "world", message: "ส่งแชตโลก: " + text };
    }

    // --- v26.0.0: 5-RANK STAFF GOVERNANCE SLASH COMMANDS ---
    // --- v27.0.0: HOMESTEAD, FARMING, HUNGER & SELL-ALL SLASH COMMANDS ---
    if (typeof window !== "undefined" && window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.handleSlashCommand === "function") {
      var rpgWorldRes = window.ThaiHistoryOnlineRPG.handleSlashCommand(text);
      if (rpgWorldRes) return rpgWorldRes;
    }
    if (typeof window !== "undefined" && window.ThaiHistoryFishing && typeof window.ThaiHistoryFishing.handleSlashCommand === "function") {
      var fishRes = window.ThaiHistoryFishing.handleSlashCommand(text);
      if (fishRes) return fishRes;
    }
    if (typeof window !== "undefined" && window.ThaiHistoryHomestead && typeof window.ThaiHistoryHomestead.handleSlashCommand === "function") {
      var hfRes = window.ThaiHistoryHomestead.handleSlashCommand(text);
      if (hfRes) return hfRes;
    }

        if (typeof window !== "undefined" && window.ThaiHistoryStaffRanks && typeof window.ThaiHistoryStaffRanks.handleSlashCommand === "function") {
      var staffRes = window.ThaiHistoryStaffRanks.handleSlashCommand(text, options);
      if (staffRes) {
        if (staffRes.ok) { pushAudit("staff", text.slice(1)); saveState(); }
        return staffRes;
      }
    }

    var parts = text.slice(1).trim().split(/\s+/);
    var cmd = String(parts[0] || "").toLowerCase();
    var args = parts.slice(1);

    // --- PLAYER SLASH COMMANDS ---
    if (cmd === "help") {
      var helpMsg = "คำสั่งผู้เล่น: /who ดูคนออนไลน์, /w ชื่อ ข้อความ กระซิบ, /p ข้อความ แชตปาร์ตี้, /g ข้อความ แชตกิลด์, /party ชื่อ ชวนปาร์ตี้, /guild ชื่อสำนัก ตั้งสำนัก, /trade ชื่อ เงินหรือแร่ ส่งของ, /mail รับของจดหมาย, /heal ซ่อมเซฟและพักฟื้น, /backup สำรองเซฟทันที | คำสั่งแอดมิน (GM): /garbage ล้างขยะเซิร์ฟและแคช, /restart รีสตาร์ตทุกเครื่อง, /reboot ล้างขยะและรีบูตระบบ, /status ตรวจสุขภาพระบบ, /freeze และ /unfreeze อายัดธนาคาร, /announce /kick /ban /unban /mute /give /givegold /setlevel /setclass /tp /inspect /spawnboss /expmult /maintenance /servermail /godmode";
      announce(helpMsg, "polite");
      return { ok: true, message: helpMsg };
    }
    if (cmd === "who") {
      var ci = getCurrentClassInfo();
      var whoMsg = "กำลังดึงรายชื่อผู้เล่นออนไลน์จริงจากเซิร์ฟเวอร์... (คุณ: " + ci.tier.title + " Lv." + state.level + ")";
      announce(whoMsg, "polite");
      fetchOnlineWho(options.customFetch);
      return { ok: true, asyncFetch: true, message: whoMsg };
    }
    if (cmd === "w" || cmd === "whisper") {
      var targetName = args[0];
      var msgBody = args.slice(1).join(" ");
      if (!targetName || !msgBody) return { ok: false, message: "วิธีใช้: /w ชื่อผู้เล่น ข้อความ" };
      if (typeof window !== "undefined" && window.ThaiHistoryDHSystems && typeof window.ThaiHistoryDHSystems.sendPrivateMessage === "function") {
        window.ThaiHistoryDHSystems.sendPrivateMessage(targetName, msgBody);
      }
      state.chatLog.unshift({ ts: Date.now(), channel: "กระซิบถึง " + targetName, text: msgBody });
      saveState();
      var wMsg = "กระซิบถึง " + targetName + ": " + msgBody;
      announce(wMsg, "polite");
      return { ok: true, message: wMsg };
    }
    if (cmd === "p") {
      var pBody = args.join(" ");
      if (!pBody) return { ok: false, message: "วิธีใช้: /p ข้อความปาร์ตี้" };
      state.chatLog.unshift({ ts: Date.now(), channel: "ปาร์ตี้", text: pBody });
      saveState();
      announce("แชตปาร์ตี้: " + pBody, "polite");
      return { ok: true, message: "แชตปาร์ตี้: " + pBody };
    }
    if (cmd === "g") {
      var gBody = args.join(" ");
      if (!gBody) return { ok: false, message: "วิธีใช้: /g ข้อความสำนัก" };
      state.chatLog.unshift({ ts: Date.now(), channel: "สำนัก", text: gBody });
      saveState();
      announce("แชตสำนัก: " + gBody, "polite");
      return { ok: true, message: "แชตสำนัก: " + gBody };
    }
    if (cmd === "party") {
      var pName = args.join(" ") || "คณะผจญภัยสยาม";
      if (typeof window !== "undefined" && window.ThaiHistoryDHSystems && typeof window.ThaiHistoryDHSystems.createParty === "function") {
        var pr = window.ThaiHistoryDHSystems.createParty(pName);
        return { ok: pr.ok, message: pr.message };
      }
      return { ok: true, message: "ตั้งปาร์ตี้ " + pName + " แล้ว" };
    }
    if (cmd === "guild") return createOrJoinGuild(args.join(" "));
    if (cmd === "mail") return claimAllMail();
    if (cmd === "trade") {
      var trUser = args[0];
      var trArg = args[1] || "";
      if (!trUser || !trArg) return { ok: false, message: "วิธีใช้: /trade ชื่อผู้เล่น จำนวนเงินหรือรหัสแร่ (เช่น /trade สมชาย 100 หรือ /trade สมชาย ore_tin)" };
      var parcel = { id: "tr_" + Date.now(), from: "ผู้เล่นแลกเปลี่ยน", title: "พัสดุแลกเปลี่ยนจากเพื่อน", claimed: false, ts: Date.now() };
      var numGold = Number(trArg);
      if (isFinite(numGold) && numGold > 0) {
        if (getWorldGold() < numGold) return { ok: false, message: "เงินในตัวไม่พอส่ง " + numGold + " เหรียญ" };
        adjustWorldGold(-numGold);
        parcel.gold = Math.floor(numGold);
      } else if (trArg.indexOf("ore_") === 0) {
        if (Number(state.ores[trArg] || 0) < 1) return { ok: false, message: "ไม่มีแร่ " + trArg + " ในกระเป๋า" };
        state.ores[trArg] -= 1;
        parcel.item = trArg;
        parcel.qty = 1;
      } else {
        parcel.title = "คำขอแลกเปลี่ยน: " + args.slice(1).join(" ");
      }
      parcel.fromAlias = String(parcel.from || "ผู้เล่น").slice(0, 40); parcel.fromUid = getCurrentUidSafe() || "player_local"; parcel.kind = parcel.gold ? "trade_gold" : "trade_item"; fbGmWrite("POST", "player_inbox/" + encodeURIComponent(trUser), parcel, options.customReq);
      saveState();
      playSfx("coins", 0);
      var trMsg = "ส่งพัสดุแลกเปลี่ยน (" + trArg + ") เข้ากล่องจดหมายของ " + trUser + " เรียบร้อยแล้ว";
      announce(trMsg, "polite");
      return { ok: true, parcel: parcel, message: trMsg };
    }

    if (cmd === "heal" || cmd === "repair") {
      var healNote = "";
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.runSelfHeal === "function") {
          window.ThaiHistoryCharAndOps.runSelfHeal({ auto: false });
          healNote = " ตรวจซ่อมเซฟอัตโนมัติเรียบร้อยแล้ว";
        }
      } catch (_) {}
      if (!state.combat.active) {
        var dsH = getDerivedStats();
        state.hp = dsH.maxHp;
        state.mp = dsH.maxMp;
        saveState();
        playSfx("bell_temple", 0);
        var hMsg = "พักฟื้นพลัง HP/MP เต็มแล้ว" + healNote;
        announce(hMsg, "polite");
        return { ok: true, message: hMsg };
      }
      return { ok: true, message: "ซ่อมเซฟแล้ว (อยู่ระหว่างต่อสู้ กด Q ดื่มยาแทน)" };
    }
    if (cmd === "quest" || cmd === "wisdom" || cmd === "detective") {
      if (typeof window !== "undefined" && window.ThaiHistoryNpcWisdom && typeof window.ThaiHistoryNpcWisdom.openPanel === "function") {
        window.ThaiHistoryNpcWisdom.openPanel(cmd === "detective" ? "archivist" : "temple_monk");
      }
      return { ok: true, message: "เปิดแผงเควสต์ปราชญ์ 5 สาระ นักสืบประวัติศาสตร์ และลานมินิเกมแล้ว (คีย์ลัด Q)" };
    }
    if (cmd === "map" || cmd === "stamps" || cmd === "jobs") {
      var tab = cmd === "map" ? "map" : cmd;
      if (typeof window !== "undefined" && window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.openGeoPanel === "function") {
        window.ThaiHistoryGeoExplorer.openGeoPanel(tab);
      }
      return { ok: true, tab: tab, message: "เปิดแผง" + (tab === "map" ? "แผนที่จริงประเทศไทย" : (tab === "stamps" ? "แสตมป์ประวัติศาสตร์" : "งานแผนที่จริง")) + "แล้ว" };
    }
    if (cmd === "friend") {
      var fnName = args.join(" ").trim();
      if (!fnName) return { ok: false, message: "วิธีใช้: /friend ชื่อเพื่อน" };
      if (typeof window !== "undefined" && window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.addFriend === "function") {
        return window.ThaiHistoryGeoExplorer.addFriend(fnName);
      }
      return { ok: true, message: "เพิ่มเพื่อน " + fnName + " แล้ว" };
    }
    if (cmd === "backup") {
      saveState();
      safeSet("th_manual_backup_v17_2", JSON.stringify({ ts: Date.now(), rpg: state, worldGold: getWorldGold() }));
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
          window.ThaiHistoryOnlineAccount.scheduleAutoSync();
        }
      } catch (_) {}
      playSfx("coins", 0);
      var bkMsg = "สำรองข้อมูลตัวละคร เลเวล เงิน และไอเทมลงเครื่องและสั่งซิงก์ขึ้นคลาวด์ทันทีแล้ว";
      announce(bkMsg, "polite");
      return { ok: true, message: bkMsg };
    }

    // --- GM / DEVELOPER SLASH COMMANDS (SUPER ADMIN ONLY) ---
    var gmCmds = ["announce", "kick", "ban", "unban", "mute", "unmute", "give", "givegold", "setlevel", "setclass", "tp", "inspect", "spawnboss", "expmult", "maintenance", "servermail", "godmode", "garbage", "cleanup", "gc", "restart", "reboot", "status", "preflight", "freeze", "unfreeze"];
    if (gmCmds.indexOf(cmd) >= 0) {
      var isDev = options.forceAdmin === true || isCurrentUserSuperAdmin();
      var allowStaff = false;
      if (!isDev && typeof window !== "undefined" && window.ThaiHistoryStaffRanks && typeof window.ThaiHistoryStaffRanks.canRunCommand === "function") {
        allowStaff = window.ThaiHistoryStaffRanks.canRunCommand(cmd, options.actorUid || "", options);
      }
      var allowAdmin = isDev || allowStaff;
      if (!allowAdmin) {
        var denyMsg = "คำสั่ง /" + cmd + " สงวนสิทธิ์เฉพาะผู้พัฒนาสูงสุดหรือทีมงานที่ได้รับอนุญาตเท่านั้น";
        announce(denyMsg, "assertive");
        return { ok: false, message: denyMsg };
      }
      if ((cmd === "kick" || cmd === "ban" || cmd === "mute" || cmd === "freeze") && args[0] && String(args[0]).trim() === SUPER_ADMIN_UID) {
        var devProtect = "ไม่อนุญาต: ไม่สามารถใช้คำสั่ง /" + cmd + " กับบัญชีผู้พัฒนาสูงสุด (Developer) ได้ครับ";
        announce(devProtect, "assertive");
        return { ok: false, message: devProtect };
      }
      var req = options.customReq;

      if (cmd === "announce") {
        var ann = args.join(" ");
        if (!ann) return { ok: false, message: "วิธีใช้: /announce ข้อความประกาศทั่วเซิร์ฟเวอร์" };
        fbGmWrite("PUT", "admin_broadcast", { text: ann, ts: Date.now(), by: "GameMaster" }, req); fbGmWrite("PUT", "platform_meta/server_motd", { text: ann, ts: Date.now(), by: "GameMaster" }, req);
        pushAudit("announce", ann);
        saveState();
        playSfx("bell_temple", 0);
        var aMsg = "ประกาศทั่วเซิร์ฟเวอร์แล้ว: " + ann;
        announce(aMsg, "assertive");
        return { ok: true, message: aMsg };
      }
      if (cmd === "kick") {
        var ku = args[0];
        var kr = args.slice(1).join(" ") || "ผู้ดูแลเชิญออกจากห้องชั่วคราว";
        if (!ku) return { ok: false, message: "วิธีใช้: /kick ชื่อผู้เล่น [เหตุผล]" };
        fbGmWrite("PUT", "platform_meta/admin_kicks/" + encodeURIComponent(ku), { reason: kr, ts: Date.now() }, req);
        pushAudit("kick", ku + " (" + kr + ")");
        saveState();
        return { ok: true, message: "ส่งคำสั่งเตะผู้เล่น " + ku + " ออกจากห้องแล้ว (" + kr + ")" };
      }
      if (cmd === "ban" || cmd === "unban") {
        var bu = args[0];
        var br = args.slice(1).join(" ") || "ละเมิดกติกาชุมชน";
        if (!bu) return { ok: false, message: "วิธีใช้: /" + cmd + " รหัสหรือชื่อผู้เล่น [เหตุผล]" };
        fbGmWrite(cmd === "ban" ? "PUT" : "DELETE", "banned_users/" + encodeURIComponent(bu), cmd === "ban" ? { uid: String(bu), reason: String(br).slice(0, 200), ts: Date.now() } : undefined, req);
        pushAudit(cmd, bu + " " + br);
        saveState();
        return { ok: true, message: (cmd === "ban" ? "แบน " : "ปลดแบน ") + bu + " เรียบร้อยแล้ว" };
      }
      if (cmd === "mute" || cmd === "unmute") {
        var mu = args[0];
        var mins = Number(args[1] || 30);
        if (!mu) return { ok: false, message: "วิธีใช้: /mute ชื่อผู้เล่น [นาที]" };
        var until = Date.now() + (Math.max(1, mins) * 60000);
        fbGmWrite(cmd === "mute" ? "PUT" : "DELETE", "muted_users/" + encodeURIComponent(mu), cmd === "mute" ? { uid: String(mu), untilTs: until, minutes: mins, ts: Date.now() } : undefined, req);
        pushAudit(cmd, mu + " " + mins + "m");
        saveState();
        return { ok: true, message: cmd === "mute" ? ("ปิดเสียงแชต " + mu + " เป็นเวลา " + mins + " นาทีแล้ว") : ("ปลดใบ้ " + mu + " แล้ว") };
      }
      if (cmd === "give") {
        var gu = args[0] || "self";
        var itemKey = args[1] || "ore_namphi";
        var qty = Math.max(1, Math.floor(Number(args[2] || 1)));
        var mailObj = { id: "gm_" + Date.now(), from: "GameMaster", title: "ของขวัญจากผู้ดูแล", item: itemKey, qty: qty, claimed: false, ts: Date.now() };
        if (gu === "self" || gu === "me") {
          state.mailInbox.unshift(mailObj);
        }
        mailObj.fromAlias = "GameMaster"; mailObj.fromUid = getCurrentUidSafe() || SUPER_ADMIN_UID; mailObj.kind = "gm_gift"; fbGmWrite("POST", "player_inbox/" + encodeURIComponent(gu), mailObj, req);
        pushAudit("give", gu + " " + itemKey + " x" + qty);
        saveState();
        playSfx("coins", 0);
        return { ok: true, message: "เสก " + itemKey + " จำนวน " + qty + " ส่งเข้ากล่องจดหมายของ " + gu + " แล้ว" };
      }
      if (cmd === "givegold") {
        var ggu = args[0] || "self";
        var gAmt = Math.max(1, Math.floor(Number(args[1] || 500)));
        if (ggu === "self" || ggu === "me") {
          adjustWorldGold(gAmt);
        } else {
          fbGmWrite("POST", "player_inbox/" + encodeURIComponent(ggu), { id: "gmgold_" + Date.now(), from: "GameMaster", fromAlias: "GameMaster", fromUid: getCurrentUidSafe() || SUPER_ADMIN_UID, kind: "gm_gold", title: "เงินชดเชยจากผู้ดูแล", gold: gAmt, claimed: false, ts: Date.now() }, req);
        }
        pushAudit("givegold", ggu + " +" + gAmt);
        saveState();
        playSfx("coins", 0);
        return { ok: true, message: "แจกเงิน " + gAmt + " เหรียญให้ " + ggu + " เรียบร้อยแล้ว" };
      }
      if (cmd === "setlevel") {
        var lvTarget = Number(args.length >= 2 ? args[1] : args[0]);
        if (!isFinite(lvTarget) || lvTarget < 1 || lvTarget > 120) return { ok: false, message: "วิธีใช้: /setlevel [ชื่อ] <1-120>" };
        state.level = Math.floor(lvTarget);
        state.statPoints += 15;
        state.skillPoints += 3;
        var dsLv = getDerivedStats();
        state.hp = dsLv.maxHp;
        state.mp = dsLv.maxMp;
        pushAudit("setlevel", "Lv." + state.level);
        saveState();
        playSfx("bell_temple", 0);
        return { ok: true, level: state.level, message: "ปรับเลเวลเป็น Lv." + state.level + " เรียบร้อยแล้ว" };
      }
      if (cmd === "setclass") {
        var cls = String(args[0] || "scholar").toLowerCase();
        var tier = Math.max(1, Math.min(3, Math.floor(Number(args[1] || state.classTier))));
        if (!CLASS_TREES[cls]) return { ok: false, message: "สายอาชีพที่ใช้ได้: warrior, scholar, merchant, farmer" };
        state.classId = cls;
        state.classTier = tier;
        pushAudit("setclass", cls + " T" + tier);
        saveState();
        return { ok: true, classId: cls, classTier: tier, message: "ปรับสายอาชีพเป็น " + getCurrentClassInfo().tier.title + " (คลาส " + tier + ") แล้ว" };
      }
      if (cmd === "tp") {
        var cityId = args[0] || "sukhothai_capital";
        if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.setStartingEraCity === "function") {
          window.ThaiHistoryLivingWorld.setStartingEraCity("sukhothai", cityId);
        }
        pushAudit("tp", cityId);
        saveState();
        playSfx("door_open", 0);
        return { ok: true, message: "วาร์ป GM ไปยัง " + cityId + " เรียบร้อยแล้ว" };
      }
      if (cmd === "inspect") {
        var iu = args[0] || "คุณ";
        var dsI = getDerivedStats();
        var ciI = getCurrentClassInfo();
        var insMsg = "ตรวจข้อมูล " + iu + ": " + ciI.tier.title + " (คลาส " + state.classTier + ") Lv." + state.level + " | เงินในตัว " + getWorldGold() + " เหรียญ | HP " + state.hp + "/" + dsI.maxHp + " | อาวุธ " + (state.equipped.weapon ? state.equipped.weapon.name + " +" + state.equipped.weapon.plus : "ไม่มี") + " | ขุดแร่ Lv." + state.miningLevel;
        pushAudit("inspect", iu);
        saveState();
        announce(insMsg, "polite");
        return { ok: true, message: insMsg };
      }
      if (cmd === "spawnboss") {
        var bName = args.join(" ") || "มหาบอสจักรพรรดิข้ามกาลเวลา";
        fbGmWrite("PUT", "world_boss", { bossIndex: 0, name: bName, hp: 50000, maxHp: 50000, updatedAt: Date.now(), lastAttackerUid: getCurrentUidSafe() || SUPER_ADMIN_UID }, req); fbGmWrite("PUT", "platform_meta/gm_world_boss", { active: true, name: bName, hp: 50000, ts: Date.now() }, req);
        pushAudit("spawnboss", bName);
        saveState();
        playSfx("drum_hit", 0);
        return { ok: true, message: "เสกบอสโลก " + bName + " ลงเซิร์ฟเวอร์แล้ว!" };
      }
      if (cmd === "expmult") {
        var mx = Math.max(1, Math.min(5, Number(args[0] || 2)));
        state.gm.expMultiplier = mx;
        fbGmWrite("PUT", "platform_meta/exp_multiplier", { multiplier: mx, ts: Date.now() }, req);
        pushAudit("expmult", "x" + mx);
        saveState();
        return { ok: true, expMultiplier: mx, message: "ตั้งค่าคูณ EXP เซิร์ฟเวอร์เป็น x" + mx + " แล้ว" };
      }
      if (cmd === "maintenance") {
        var onOff = String(args[0] || "on").toLowerCase() === "on";
        var mText = args.slice(1).join(" ") || "เซิร์ฟเวอร์กำลังปิดปรับปรุงชั่วคราว เฉพาะผู้ดูแลเข้าทดสอบได้";
        state.gm.maintenanceMode = onOff;
        state.gm.maintenanceMsg = mText;
        fbGmWrite("PUT", "platform_meta/server_maintenance", { enabled: onOff, message: mText, ts: Date.now() }, req);
        pushAudit("maintenance", onOff ? "ON" : "OFF");
        saveState();
        return { ok: true, maintenanceMode: onOff, message: onOff ? ("เปิดโหมดปิดปรับปรุงแล้ว: " + mText) : "ปิดโหมดปิดปรับปรุง เปิดให้ผู้เล่นทุกคนเข้าตามปกติแล้ว" };
      }
      if (cmd === "servermail") {
        var rawPipe = args.join(" ").split("|");
        var smTitle = String(rawPipe[0] || "ของขวัญชดเชยจากผู้พัฒนา").trim();
        var smGold = Math.max(0, Math.floor(Number(rawPipe[1] || 300)));
        var smItem = String(rawPipe[2] || "talisman").trim();
        var smObj = { id: "srv_" + Date.now(), from: "GameMaster (ทั้งเซิร์ฟเวอร์)", title: smTitle, gold: smGold, item: smItem, qty: 2, claimed: false, ts: Date.now() };
        state.mailInbox.unshift(smObj);
        fbGmWrite("PUT", "platform_meta/server_compensation_mail", smObj, req);
        pushAudit("servermail", smTitle + " +" + smGold);
        saveState();
        playSfx("bell_temple", 0);
        return { ok: true, message: "ส่งจดหมายชดเชยทั้งเซิร์ฟเวอร์ '" + smTitle + "' (+" + smGold + " เหรียญ + " + smItem + ") แล้ว" };
      }
      if (cmd === "godmode") {
        var gOn = args[0] ? String(args[0]).toLowerCase() === "on" : !state.gm.godMode;
        state.gm.godMode = gOn;
        state.gm.excludeFromLeaderboard = gOn;
        pushAudit("godmode", gOn ? "ON" : "OFF");
        saveState();
        return { ok: true, godMode: gOn, excludeFromLeaderboard: state.gm.excludeFromLeaderboard, message: gOn ? "เปิดโหมดผู้พัฒนาอมตะ (God Mode) แล้ว ระบบจะไม่นำคะแนนทดสอบไปปนอันดับผู้เล่นจริง" : "ปิดโหมดอมตะ กลับสู่โหมดผู้เล่นปกติแล้ว" };
      }
      if (cmd === "garbage" || cmd === "cleanup" || cmd === "gc") {
        var localClean = null;
        var serverCleanCalled = false;
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryCharAndOps) {
            if (typeof window.ThaiHistoryCharAndOps.runLocalCleanupKeepSaves === "function") {
              localClean = window.ThaiHistoryCharAndOps.runLocalCleanupKeepSaves();
            }
            if (typeof window.ThaiHistoryCharAndOps.runServerGarbageCleanup === "function") {
              window.ThaiHistoryCharAndOps.runServerGarbageCleanup();
              serverCleanCalled = true;
            }
          }
        } catch (_) {}
        fbGmWrite("PUT", "platform_meta/last_garbage_cleanup", { ts: Date.now(), by: "GameMaster" }, req);
        pushAudit("garbage", "local+server cleanup");
        saveState();
        playSfx("bell_temple", 0);
        var gcMsg = "รันคำสั่ง /garbage ล้างขยะแคชชั่วคราวและขยะฐานข้อมูลเซิร์ฟเวอร์ (ห้องร้าง แชตเก่า และสถานะค้าง) เรียบร้อยแล้วโดยไม่กระทบเซฟผู้เล่น";
        announce(gcMsg, "assertive");
        return { ok: true, localClean: localClean, serverCleanCalled: serverCleanCalled, message: gcMsg };
      }
      if (cmd === "restart" || cmd === "reboot") {
        var rReason = args.join(" ") || (cmd === "reboot" ? "ผู้ดูแลสั่งล้างขยะและรีบูตระบบทุกเครื่อง" : "ผู้ดูแลสั่งรีสตาร์ตและอัปเดตเวอร์ชันใหม่ทุกเครื่อง");
        var didGc = false;
        try {
          if (cmd === "reboot" && typeof window !== "undefined" && window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.runServerGarbageCleanup === "function") {
            window.ThaiHistoryCharAndOps.runServerGarbageCleanup();
            didGc = true;
          }
          if (typeof window !== "undefined" && window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.triggerRemoteRestartAndUpdate === "function") {
            window.ThaiHistoryCharAndOps.triggerRemoteRestartAndUpdate(rReason);
          }
        } catch (_) {}
        fbGmWrite("PUT", "platform_meta/restart_and_update", { action: cmd, reason: rReason, ts: Date.now(), by: "GameMaster", version: VERSION }, req);
        pushAudit(cmd, rReason);
        saveState();
        playSfx("drum_hit", 0);
        var rbMsg = (cmd === "reboot" ? "ส่งคำสั่ง /reboot (ล้างขยะ + เซฟคลาวด์ + รีบูตทุกเครื่อง)" : "ส่งคำสั่ง /restart (เซฟคลาวด์ + รีสตาร์ตอัปเดตทุกเครื่อง)") + " เรียบร้อยแล้ว: " + rReason;
        announce(rbMsg, "assertive");
        return { ok: true, action: cmd, didGarbageCleanup: didGc, reason: rReason, message: rbMsg };
      }
      if (cmd === "status" || cmd === "preflight") {
        var pfOk = true;
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryDHSystems && window.ThaiHistoryDHSystems.adminMaster && typeof window.ThaiHistoryDHSystems.adminMaster.runPreflightCheck === "function") {
            var pfRes = window.ThaiHistoryDHSystems.adminMaster.runPreflightCheck();
            pfOk = !!(pfRes && pfRes.ok);
          }
        } catch (_) {}
        var stMsg = "ตรวจสุขภาพระบบ (v" + VERSION + "): " + (pfOk ? "ปกติทุกโมดูล" : "พบจุดควรตรวจ") + " | EXP คูณ x" + state.gm.expMultiplier + " | ปิดปรับปรุง: " + (state.gm.maintenanceMode ? "เปิด" : "ปิด") + " | God Mode: " + (state.gm.godMode ? "เปิด" : "ปิด");
        pushAudit("status", stMsg);
        saveState();
        announce(stMsg, "polite");
        return { ok: true, healthy: pfOk, message: stMsg };
      }
      if (cmd === "freeze" || cmd === "unfreeze") {
        var fu = args[0];
        var fr = args.slice(1).join(" ") || (cmd === "freeze" ? "ตรวจสอบความผิดปกติทางบัญชี" : "ปลดอายัดบัญชีธนาคาร");
        if (!fu) return { ok: false, message: "วิธีใช้: /" + cmd + " ชื่อหรือรหัสผู้เล่น [เหตุผล]" };
        var isFr = cmd === "freeze";
        fbGmWrite("PUT", "platform_meta/bank_frozen/" + encodeURIComponent(fu), { frozen: isFr, reason: fr, ts: Date.now(), by: "GameMaster" }, req);
        pushAudit(cmd, fu + " " + fr);
        saveState();
        return { ok: true, frozen: isFr, message: (isFr ? "อายัดบัญชีธนาคารของ " : "ปลดอายัดบัญชีธนาคารของ ") + fu + " เรียบร้อยแล้ว (" + fr + ")" };
      }
    }

    return { ok: false, message: "ไม่รู้จักคำสั่ง /" + cmd + " พิมพ์ /help เพื่อดูคำสั่งทั้งหมด" };
  }

  // ===== ACCESSIBLE FULL-SCREEN RPG / MINING / GM MODAL =====
  var modalEl = null;
  var activeTab = "status"; // status | combat | mining | gear | guild | gm

  function ensureModal() {
    if (typeof document === "undefined") return null;
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "th-rpg-core-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-label", "ศูนย์เกม RPG ขุดแร่ ดันเจี้ยน และคำสั่งผู้ดูแล");
    modalEl.style.cssText = "display:none;position:fixed;inset:0;z-index:100040;background:rgba(12,10,8,0.96);color:#f7f1e1;overflow-y:auto;padding:18px;font-family:sans-serif;";
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var inlineHostEl = null;

  function getActiveContainer() {
    if (typeof document !== "undefined") {
      var inline = document.getElementById("lw-inline-cockpit-panel");
      var lwMod = document.getElementById("lw-modal");
      if (inline && lwMod && lwMod.style.display === "block") {
        inlineHostEl = inline;
        return inline;
      }
    }
    inlineHostEl = null;
    return ensureModal();
  }

  function openRpgModal(tabName) {
    if (tabName) activeTab = tabName;
    var el = getActiveContainer();
    if (!el) return;
    el.style.display = "block";
    renderModal();
    var h = el.querySelector("#th-rpg-heading");
    if (h) { try { h.focus(); } catch (_) {} }
  }

  function closeRpgModal() {
    if (inlineHostEl) inlineHostEl.style.display = "none";
    if (modalEl) modalEl.style.display = "none";
    playSfx("click", 0);
    try {
      var st = typeof document !== "undefined" ? document.getElementById("lw-walk-stage") : null;
      if (st) st.focus();
    } catch (_) {}
  }

  function renderModal() {
    var host = inlineHostEl || modalEl;
    if (!host) return;
    var ci = getCurrentClassInfo();
    var ds = getDerivedStats();
    var needExp = expNeededForLevel(state.level);
    var unreadMail = state.mailInbox.filter(function (m) { return !m.claimed; }).length;

    var tabBtns = [
      ["status", "ตัวละครและสกิล"],
      ["combat", "ด่านต่อสู้ (1-9)"],
      ["mining", "ขุดแร่ประวัติศาสตร์"],
      ["gear", "อุปกรณ์และตีบวก +15"],
      ["guild", "สำนักและจดหมาย (" + unreadMail + ")"],
      ["gm", "คำสั่งแชต / GM Console"]
    ].map(function (t) {
      var active = activeTab === t[0];
      return '<button type="button" data-rpg-tab="' + t[0] + '" style="margin:4px;padding:9px 14px;border-radius:8px;border:2px solid ' + (active ? "#f2c14e" : "#665c4a") + ';background:' + (active ? "#3b2c12" : "#1e1a14") + ';color:#fff;font-weight:bold;cursor:pointer;">' + esc(t[1]) + "</button>";
    }).join("");

    var body = "";
    if (activeTab === "status") {
      body += "<h3>ข้อมูลตัวละครและสายอาชีพ 3 ขั้น</h3>";
      body += "<p>อาชีพ: <strong>" + esc(ci.tier.title) + "</strong> (คลาส " + state.classTier + " / " + esc(ci.tree.name) + ") | เลเวล <strong>" + state.level + "</strong> / 120 | EXP " + state.exp + "/" + needExp + "</p>";
      body += "<p>HP " + state.hp + "/" + ds.maxHp + " | MP " + state.mp + "/" + ds.maxMp + " | โจมตีกายภาพ " + ds.physAtk + " | โจมตีอาคม " + ds.magAtk + " | ป้องกัน " + ds.def + " | คริติคอล " + ds.critPct + "%</p>";
      body += "<p>แต้มสเตตัสคงเหลือ: <strong>" + state.statPoints + "</strong> | แต้มสกิลคงเหลือ: <strong>" + state.skillPoints + "</strong></p>";
      body += '<div style="margin:10px 0;">';
      ["str", "agi", "int", "vit", "luk"].forEach(function (k) {
        body += '<button type="button" data-rpg-stat="' + k + '" style="margin:4px;padding:8px 12px;">อัพ ' + k.toUpperCase() + " (" + state.stats[k] + ") +1</button>";
      });
      body += '<button type="button" data-rpg-act="promote" style="margin:4px;padding:8px 14px;background:#5b3b0c;color:#fff;">สอบเลื่อนคลาส (คลาส 2 ที่ Lv.30 / คลาส 3 ที่ Lv.70)</button>';
      body += "</div>";
      body += "<h4>สมุดสกิลประจำอาชีพ 9 ท่า (กดปุ่มเลข 1 ถึง 9 ในการต่อสู้)</h4><ul>";
      ci.tree.skills.forEach(function (sk) {
        var unlocked = sk.tier <= state.classTier;
        var skLv = Number(state.skillLevels[sk.id] || 1);
        body += '<li style="margin:6px 0;"><strong>[' + sk.slot + "] " + esc(sk.name) + "</strong> (คลาส " + sk.tier + " | Lv." + skLv + " | MP " + sk.mp + ") - " + esc(sk.desc) + (unlocked ? ' <button type="button" data-rpg-upskill="' + sk.id + '">อัปเกรดสกิล</button>' : " (ล็อกจนกว่าจะถึงคลาส " + sk.tier + ")") + "</li>";
      });
      body += "</ul>";
    } else if (activeTab === "combat") {
      body += "<h3>ด่านผจญภัยและดันเจี้ยนแบ่งตามเลเวล (Lv.1 - 120)</h3>";
      if (!state.combat.active) {
        COMBAT_ZONES.forEach(function (z) {
          body += '<div style="border:1px solid #5a4d3a;padding:10px;margin:8px 0;border-radius:8px;"><strong>' + esc(z.name) + " (Lv." + z.minLv + "-" + z.maxLv + ")</strong><p>" + esc(z.desc) + '</p><button type="button" data-rpg-zone="' + z.id + '" style="padding:8px 14px;">เข้าต่อสู้ในด่านนี้</button></div>';
        });
      } else {
        var en = state.combat.enemy;
        body += '<div style="border:2px solid #d97706;padding:12px;border-radius:8px;">';
        body += "<h4>กำลังสู้กับ: " + esc(en.name) + " (Lv." + en.lv + ") | HP ศัตรู: " + state.combat.enemyHp + "/" + state.combat.enemyMaxHp + "</h4>";
        body += "<p>คุณ: HP " + state.hp + "/" + ds.maxHp + " | MP " + state.mp + "/" + ds.maxMp + " | ยาสมุนไพร " + state.potions + " ขวด</p>";
        body += '<div style="margin:8px 0;"><button type="button" data-rpg-act="basic" style="margin:4px;padding:10px 14px;">โจมตีปกติ (Space)</button>';
        body += '<button type="button" data-rpg-act="potion" style="margin:4px;padding:10px 14px;">ดื่มยาฟื้นพลัง (Q)</button>';
        body += '<button type="button" data-rpg-act="flee" style="margin:4px;padding:10px 14px;">ถอยหนี (X)</button></div>';
        body += "<div>";
        ci.tree.skills.forEach(function (sk) {
          if (sk.tier <= state.classTier || state.gm.godMode) {
            body += '<button type="button" data-rpg-useskill="' + sk.slot + '" style="margin:4px;padding:8px 10px;">[' + sk.slot + "] " + esc(sk.name) + " (" + sk.mp + " MP)</button>";
          }
        });
        body += "</div></div>";
      }
    } else if (activeTab === "mining") {
      body += "<h3>เหมืองแร่ประวัติศาสตร์ไทย (ขุดแร่)</h3>";
      body += "<p>เลเวลขุดแร่: <strong>Lv." + state.miningLevel + "</strong> (EXP " + state.miningExp + "/" + (state.miningLevel * 65) + ") | เงินในตัว: " + getWorldGold() + " เหรียญ</p>";
      MINING_ORES.forEach(function (o) {
        var have = Number(state.ores[o.id] || 0);
        var okLv = state.miningLevel >= o.minMineLv;
        body += '<div style="border:1px solid #5a4d3a;padding:10px;margin:8px 0;border-radius:8px;"><strong>' + esc(o.name) + "</strong> (ต้องการขุดแร่ Lv." + o.minMineLv + " | มี " + have + " ก้อน | ขายก้อนละ " + o.value + " เหรียญ)<p>" + esc(o.desc) + "</p>";
        if (okLv) body += '<button type="button" data-rpg-mine="' + o.id + '" style="margin-right:8px;padding:8px 14px;">ขุดแร่ชนิดนี้</button>';
        if (have > 0) body += '<button type="button" data-rpg-sellore="' + o.id + '" style="padding:8px 14px;">ขายทั้งหมด (' + (have * o.value) + " เหรียญ)</button>";
        body += "</div>";
      });
    } else if (activeTab === "gear") {
      body += "<h3>อุปกรณ์สวมใส่ 5 ช่องและโรงตีบวก (+1 ถึง +15)</h3>";
      body += "<p>ยันต์กันแตกที่มี: <strong>" + state.protectionTalismans + "</strong> ชิ้น | เงินในตัว: " + getWorldGold() + " เหรียญ</p>";
      ["weapon", "offhand", "armor", "amulet", "ring"].forEach(function (sl) {
        var g = state.equipped[sl];
        body += '<div style="border:1px solid #5a4d3a;padding:8px;margin:6px 0;border-radius:8px;"><strong>ช่อง ' + sl + ":</strong> " + (g ? esc(g.name) + " +" + (g.plus || 0) + " (ATK " + g.atk + " / DEF " + g.def + ') <button type="button" data-rpg-enh="' + sl + '" style="margin-left:8px;">ตีบวก</button> <button type="button" data-rpg-enhsafe="' + sl + '">ตีบวก (ใช้ยันต์กันแตก)</button>' : "ว่าง") + "</div>";
      });
      body += "<h4>กระเป๋าอุปกรณ์ที่ดรอปได้ (" + state.gearBag.length + " ชิ้น)</h4>";
      if (state.gearBag.length === 0) body += "<p>ยังไม่มีอุปกรณ์สำรอง ไปลงด่านต่อสู้เพื่อหาของแรร์ได้เลย</p>";
      state.gearBag.forEach(function (g) {
        body += '<div style="margin:4px 0;">' + esc(g.name) + " (ATK " + g.atk + " / DEF " + g.def + ') <button type="button" data-rpg-equip="' + esc(g.id) + '">สวมใส่</button></div>';
      });
    } else if (activeTab === "guild") {
      body += "<h3>ระบบสำนัก (Guild) และกล่องจดหมาย (Mail Inbox)</h3>";
      body += "<p>สำนักปัจจุบัน: <strong>" + esc(state.guild.name || "ยังไม่มีสำนัก") + "</strong> | คลังสำนัก: " + state.guild.vaultGold + " เหรียญ</p>";
      body += '<div style="margin:8px 0;"><input id="th-rpg-guild-input" type="text" placeholder="ตั้งชื่อสำนัก..." style="padding:8px;width:220px;" /> <button type="button" data-rpg-act="createGuild" style="padding:8px 12px;">ตั้งหรือเข้าสำนัก</button> <button type="button" data-rpg-act="guildBuff" style="padding:8px 12px;">เปิดบัฟสำนัก (+15% EXP)</button> <button type="button" data-rpg-act="guildDep" style="padding:8px 12px;">ฝากคลัง 100 เหรียญ</button> <button type="button" data-rpg-act="guildQuest" style="padding:8px 12px;background:#166534;color:#fff;">ทำเควสสำนักรายวัน (+250 EXP)</button></div>';
      body += '<h4>กล่องจดหมาย (' + state.mailInbox.length + ' ฉบับ) <button type="button" data-rpg-act="claimMail" style="margin-left:8px;padding:6px 12px;">รับของทั้งหมด</button></h4><ul>';
      state.mailInbox.forEach(function (m) {
        body += "<li>[" + (m.claimed ? "รับแล้ว" : "รอรับ") + "] " + esc(m.title) + " จาก " + esc(m.from) + (m.gold ? " | +" + m.gold + " เหรียญ" : "") + (m.item ? " | " + esc(m.item) + " x" + (m.qty || 1) : "") + "</li>";
      });
      body += "</ul>";
    } else if (activeTab === "gm") {
      body += "<h3>ช่องคำสั่งแชต (/) และแผงคำสั่งผู้ดูแลระบบสูงสุด (GM / Developer Console)</h3>";
      body += "<p>สิทธิ์ปัจจุบัน: <strong>" + (isCurrentUserSuperAdmin() ? "GameMaster (Super Admin ยืนยันแล้ว)" : "ผู้เล่นทั่วไป (ใช้คำสั่งผู้เล่น /who /w /p /g /guild /mail /help ได้)") + "</strong> | EXP คูณ x" + state.gm.expMultiplier + " | God Mode: " + (state.gm.godMode ? "เปิด (ไม่ปนอันดับ)" : "ปิด") + "</p>";
      body += '<div style="margin:10px 0;"><input id="th-rpg-cmd-input" type="text" placeholder="พิมพ์คำสั่ง เช่น /help หรือ /announce สวัสดี หรือ /godmode on" style="padding:10px;width:72%;" /> <button type="button" data-rpg-act="runCmd" style="padding:10px 16px;font-weight:bold;">ส่งคำสั่ง</button></div>';
      body += '<div style="margin:8px 0;">';
      body += '<button type="button" data-rpg-quickcmd="/help" style="margin:4px;padding:7px 10px;">ดูคำสั่งทั้งหมด (/help)</button>';
      body += '<button type="button" data-rpg-quickcmd="/inspect" style="margin:4px;padding:7px 10px;">ส่องตัวละคร (/inspect)</button>';
      body += '<button type="button" data-rpg-quickcmd="/godmode" style="margin:4px;padding:7px 10px;">สลับโหมดอมตะ GM (/godmode)</button>';
      body += '<button type="button" data-rpg-quickcmd="/expmult 2" style="margin:4px;padding:7px 10px;">เปิด EXP x2 (/expmult 2)</button>';
      body += '<button type="button" data-rpg-quickcmd="/servermail ของขวัญจากผู้พัฒนา | 500 | talisman" style="margin:4px;padding:7px 10px;">แจกจดหมายชดเชยทั้งเซิร์ฟ</button> <button type="button" data-rpg-act="loadErrLogs" style="margin:4px;padding:7px 10px;background:#7c2d12;color:#fff;">โหลด Error Log สดจากผู้เล่น</button> <button type="button" data-rpg-quickcmd="/garbage" style="margin:4px;padding:7px 10px;background:#0f766e;color:#fff;">ล้างขยะเซิร์ฟและแคช (/garbage)</button> <button type="button" data-rpg-quickcmd="/restart อัปเดตระบบจากผู้ดูแล" style="margin:4px;padding:7px 10px;background:#b45309;color:#fff;">รีสตาร์ตทุกเครื่อง (/restart)</button> <button type="button" data-rpg-quickcmd="/reboot ล้างขยะและรีบูตระบบ" style="margin:4px;padding:7px 10px;background:#991b1b;color:#fff;">ล้างขยะ+รีบูต (/reboot)</button> <button type="button" data-rpg-quickcmd="/status" style="margin:4px;padding:7px 10px;background:#1e3a8a;color:#fff;">ตรวจสุขภาพระบบ (/status)</button> <button type="button" data-rpg-quickcmd="/stafflist" style="margin:4px;padding:7px 10px;background:#065f46;color:#fff;">รายชื่อทีมงาน 5 แรงค์ (/stafflist)</button> <button type="button" data-rpg-quickcmd="/rankhelp" style="margin:4px;padding:7px 10px;background:#4338ca;color:#fff;">คู่มือแต่งตั้ง/ปลดแรงค์ (/rankhelp)</button> <button type="button" data-rpg-quickcmd="/myrank" style="margin:4px;padding:7px 10px;">ดูตำแหน่งตัวเอง (/myrank)</button>';
      body += "</div>";
      if (cachedErrorLogs.length > 0) { body += "<h4>บันทึกข้อผิดพลาดสด (Live Error Log: " + cachedErrorLogs.length + " รายการ)</h4><ul>"; cachedErrorLogs.slice(0, 10).forEach(function (er) { body += "<li>[" + esc(er.source) + "] " + esc(er.msg) + "</li>"; }); body += "</ul>"; }
      body += "<h4>บันทึกคำสั่งล่าสุด</h4><ul>";
      state.gm.auditLog.slice(0, 10).forEach(function (a) {
        body += "<li>/" + esc(a.cmd) + " : " + esc(a.detail) + "</li>";
      });
      body += "</ul>";
    }

    var prevFocusSel = "";
    try {
      var ae = (typeof document !== "undefined") ? document.activeElement : null;
      if (ae && host.contains(ae)) {
        if (ae.id) prevFocusSel = "#" + ae.id;
        else {
          var attrs = ["data-rpg-tab", "data-rpg-act", "data-rpg-useskill", "data-rpg-zone", "data-rpg-mine", "data-rpg-stat", "data-rpg-upskill", "data-rpg-enh", "data-rpg-enhsafe", "data-rpg-equip", "data-rpg-sellore", "data-rpg-quickcmd"];
          for (var ai = 0; ai < attrs.length; ai++) {
            var av = ae.getAttribute && ae.getAttribute(attrs[ai]);
            if (av !== null) { prevFocusSel = "[" + attrs[ai] + '="' + av + '"]'; break; }
          }
        }
      }
    } catch (_) {}

    host.innerHTML =
      '<div style="max-width:920px;margin:0 auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
      '<h2 id="th-rpg-heading" tabindex="-1" style="margin:0;color:#f2c14e;">ศูนย์เกม MMORPG ประวัติศาสตร์ไทย (v' + VERSION + ")</h2>" +
      '<button type="button" data-rpg-act="close" style="padding:9px 16px;background:#7f1d1d;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">ปิดกลับไปเดิน (Esc)</button>' +
      "</div>" +
      '<div style="margin:12px 0;">' + tabBtns + "</div>" +
      '<div id="th-rpg-feedback" style="padding:8px 12px;background:#231e16;border-radius:8px;margin-bottom:10px;color:#fde68a;">พร้อมใช้งาน กด 1 ถึง 9 ใช้สกิลระหว่างสู้ หรือกด V ขุดแร่ได้ทันที</div>' +
      body +
      "</div>";

    wireModalEvents();
    if (prevFocusSel) {
      try {
        var nextF = host.querySelector(prevFocusSel) || host.querySelector("#th-rpg-heading");
        if (nextF && typeof nextF.focus === "function") nextF.focus();
      } catch (_) {}
    }
  }

  function showFb(res) {
    var host = inlineHostEl || modalEl;
    if (!host) return;
    var fb = host.querySelector("#th-rpg-feedback");
    if (fb && res && res.message) fb.textContent = res.message;
  }

  function wireModalEvents() {
    var host = inlineHostEl || modalEl;
    if (!host) return;
    host.querySelectorAll("[data-rpg-tab]").forEach(function (b) {
      b.addEventListener("click", function () { activeTab = b.getAttribute("data-rpg-tab"); renderModal(); });
    });
    host.querySelectorAll("[data-rpg-stat]").forEach(function (b) {
      b.addEventListener("click", function () { var r = allocateStat(b.getAttribute("data-rpg-stat"), 1); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-upskill]").forEach(function (b) {
      b.addEventListener("click", function () { var r = upgradeSkill(b.getAttribute("data-rpg-upskill")); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-zone]").forEach(function (b) {
      b.addEventListener("click", function () { var r = startZoneCombat(b.getAttribute("data-rpg-zone")); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-useskill]").forEach(function (b) {
      b.addEventListener("click", function () { var r = useSkillSlot(Number(b.getAttribute("data-rpg-useskill"))); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-mine]").forEach(function (b) {
      b.addEventListener("click", function () { var r = mineOre(b.getAttribute("data-rpg-mine")); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-sellore]").forEach(function (b) {
      b.addEventListener("click", function () { var r = sellOre(b.getAttribute("data-rpg-sellore")); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-enh]").forEach(function (b) {
      b.addEventListener("click", function () { var r = enhanceEquipped(b.getAttribute("data-rpg-enh"), false); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-enhsafe]").forEach(function (b) {
      b.addEventListener("click", function () { var r = enhanceEquipped(b.getAttribute("data-rpg-enhsafe"), true); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-equip]").forEach(function (b) {
      b.addEventListener("click", function () { var r = equipGear(b.getAttribute("data-rpg-equip")); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-quickcmd]").forEach(function (b) {
      b.addEventListener("click", function () { var r = executeSlashCommand(b.getAttribute("data-rpg-quickcmd")); renderModal(); showFb(r); });
    });
    host.querySelectorAll("[data-rpg-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var act = b.getAttribute("data-rpg-act");
        if (act === "close") { closeRpgModal(); return; }
        if (act === "promote") { var r1 = promoteClass(); renderModal(); showFb(r1); return; }
        if (act === "basic") { var r2 = combatBasicAttack(); renderModal(); showFb(r2); return; }
        if (act === "potion") { var r3 = drinkCombatPotion(); renderModal(); showFb(r3); return; }
        if (act === "flee") { var r4 = fleeCombat(); renderModal(); showFb(r4); return; }
        if (act === "createGuild") {
          var inp = host.querySelector("#th-rpg-guild-input");
          var r5 = createOrJoinGuild(inp ? inp.value : "");
          renderModal(); showFb(r5); return;
        }
        if (act === "guildBuff") { var r6 = activateGuildBuff(); renderModal(); showFb(r6); return; }
        if (act === "guildDep") { var r7 = guildVaultDeposit(100); renderModal(); showFb(r7); return; }
        if (act === "guildQuest") { var rq7 = completeDailyGuildQuest(); renderModal(); showFb(rq7); return; }
        if (act === "loadErrLogs") { fetchLiveErrorLogs().then(function (re) { renderModal(); showFb(re); }); return; }
        if (act === "claimMail") { var r8 = claimAllMail(); renderModal(); showFb(r8); return; }
        if (act === "runCmd") {
          var cInp = host.querySelector("#th-rpg-cmd-input");
          var r9 = executeSlashCommand(cInp ? cInp.value : "");
          renderModal(); showFb(r9); return;
        }
      });
    });
  }

  // Keyboard hotkeys while RPG modal is open (1-9 skills, Space attack, Q potion, X flee, Escape close)
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("keydown", function (ev) {
      var activeHost = (inlineHostEl && inlineHostEl.style.display === "block") ? inlineHostEl : ((modalEl && modalEl.style.display === "block") ? modalEl : null);
      if (!activeHost) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (ev.key === "Escape") { ev.preventDefault(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); ev.stopPropagation(); if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now(); closeRpgModal(); return; }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        if (ev.key === "Enter" && ev.target.id === "th-rpg-cmd-input") {
          ev.preventDefault();
          var r = executeSlashCommand(ev.target.value);
          renderModal(); showFb(r);
        }
        return;
      }
      var k = String(ev.key || "").toLowerCase();
      if (state.combat.active) {
        if (k >= "1" && k <= "9") { ev.preventDefault(); var rs = useSkillSlot(Number(k)); renderModal(); showFb(rs); return; }
        if (ev.key === " ") { ev.preventDefault(); var rb = combatBasicAttack(); renderModal(); showFb(rb); return; }
        if (k === "q") { ev.preventDefault(); var rq = drinkCombatPotion(); renderModal(); showFb(rq); return; }
        if (k === "x") { ev.preventDefault(); var rx = fleeCombat(); renderModal(); showFb(rx); return; }
      }
    });
  }

  var api = {
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    CLASS_TREES: CLASS_TREES,
    COMBAT_ZONES: COMBAT_ZONES,
    MINING_ORES: MINING_ORES,
    getState: function () { return state; },
    reloadState: function () { state = loadState(); return state; },
    getCurrentClassInfo: getCurrentClassInfo,
    getDerivedStats: getDerivedStats,
    expNeededForLevel: expNeededForLevel,
    addExp: addExp,
    allocateStat: allocateStat,
    promoteClass: promoteClass,
    upgradeSkill: upgradeSkill,
    mineOre: mineOre,
    sellOre: sellOre,
    rollGearDrop: rollGearDrop,
    equipGear: equipGear,
    enhanceEquipped: enhanceEquipped,
    startZoneCombat: startZoneCombat,
    combatBasicAttack: combatBasicAttack,
    useSkillSlot: useSkillSlot,
    drinkCombatPotion: drinkCombatPotion,
    fleeCombat: fleeCombat,
    createOrJoinGuild: createOrJoinGuild,
    activateGuildBuff: activateGuildBuff,
    guildVaultDeposit: guildVaultDeposit,
    completeDailyGuildQuest: completeDailyGuildQuest,
    fetchOnlineWho: fetchOnlineWho,
    fetchLiveErrorLogs: fetchLiveErrorLogs,
    checkMaintenanceGate: checkMaintenanceGate,
    openNpcCounter: openNpcCounter,
    claimAllMail: claimAllMail,
    executeSlashCommand: executeSlashCommand,
    isCurrentUserSuperAdmin: isCurrentUserSuperAdmin,
    openRpgModal: openRpgModal,
    closeRpgModal: closeRpgModal
  };

  api.getCurrentUidSafe = getCurrentUidSafe;
  api.getAdminToken = getAdminToken;

  if (typeof window !== "undefined") {
    var legacyRpg = window.ThaiHistoryRPG && window.ThaiHistoryRPG !== api ? window.ThaiHistoryRPG : null;
    if (legacyRpg) {
      api.legacyRpg = legacyRpg;
      ["useSkill", "startCrisis", "getCrisisState", "getClasses", "getClassDetail", "startCareerSim", "getCareerSimState", "getCareerMechanics", "getCrisisScenarios", "restoreState"].forEach(function (m) {
        if (typeof legacyRpg[m] === "function" && typeof api[m] !== "function") {
          api[m] = legacyRpg[m].bind(legacyRpg);
        }
      });
      if (typeof legacyRpg.getState === "function") {
        api.legacyGetState = legacyRpg.getState.bind(legacyRpg);
      }
      api.awardXp = function (amt, reason) {
        var lr = typeof legacyRpg.awardXp === "function" ? legacyRpg.awardXp(amt, reason) : null;
        if (typeof amt === "number" && amt > 0) addExp(amt, reason || "เนื้อเรื่องประวัติศาสตร์");
        return lr;
      };
    }
    window.ThaiHistoryRPG = api;
  }
})();
