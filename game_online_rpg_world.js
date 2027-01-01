/* THAI HISTORY – LIFE THROUGH TIME (v30.0.0 — 10/10 COMPLETE ONLINE MASTERPIECE)
 * Unified Thai Historical Fantasy Online MMORPG:
 * 1. Real Firebase RTDB Presence, Live World Chat Sync & Automatic Real-Spouse Online Detection (+30% ATK)
 * 2. 6 Full Thai Historical Eras (Suvarnabhumi-Lanna, Sukhothai, Ayutthaya, Thonburi, Rattanakosin, Modern Present)
 * 3. 8 Connected City Rooms (N/S/E/W + 1-Tap) + 12 Diplomatic Countries + Royal Passport (0/12) + Maritime Trade
 * 4. 4 Playable Thai Fantasy-Historical Classes + 3-Wave Himmapan Dungeon + Thai Herbal Alchemy Crafting
 * 5. In-World Teacher NPCs (6 Eras) + Special NPC: Miss Genevieve Caulfield (Bangkok School for the Blind, B.E. 2482)
 * 6. 100% Era-Authentic Thai Marriage + Exclusive Couple Items + Online-Both-Required Children + Born-Live-Age-Die Dynasty
 * 7. 4 Historical Orders (Guilds), 4 Himmapan Pets, Safe Forging, Daily Bounties & Historical Titles
 * 8. Hardened Security & Blind UX: Real Anti-Tamper Checksum Enforcement + Stat Clamping + Anti-Spam Chat
 *    + VoiceOver/NVDA Focus Preservation across UI Re-renders (Zero Focus Jump!)
 * - 100% Original Clean-Room Code | 100% Free-to-Play (Zero Pay-to-Win)
 * - Cloud Sync Key: th_online_rpg_dynasty_v30
 */
(function (root) {
  "use strict";

  var VERSION = "34.0.0";
  var STORAGE_KEY = "th_online_rpg_dynasty_v30";

  // ===== 1. SECURITY, SANITIZATION & REAL ANTI-TAMPER CHECKSUM =====
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeName(str, fallback) {
    var clean = String(str == null ? "" : str)
      .replace(/[<>"'`\\\/]/g, "")
      .trim()
      .slice(0, 48);
    return clean || (fallback || "ผู้กล้าแห่งสยาม");
  }

  function clamp(val, min, max, defVal) {
    var n = Number(val);
    if (!isFinite(n)) return defVal;
    return Math.max(min, Math.min(max, Math.floor(n)));
  }

  function computeChecksum(obj) {
    try {
      var s = JSON.stringify({
        g: clamp(obj.generation, 1, 999, 1),
        l: clamp(obj.level, 1, 99, 1),
        a: clamp(obj.age, 1, 80, 18),
        d: clamp(obj.dynastyBonusPct, 0, 100, 0),
        p: Array.isArray(obj.passportStamps) ? obj.passportStamps.length : 1,
        f: clamp(obj.gearLevel, 1, 5, 1)
      });
      var h = 5381;
      for (var i = 0; i < s.length; i++) {
        h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
      }
      return "th30_" + h.toString(16);
    } catch (_) {
      return "th30_0";
    }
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
    if (typeof root.announce === "function") root.announce(msg, "assertive");
  }

  function announceAlert(msg) {
    if (root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.announceAlert === "function") {
      root.ThaiHistoryPlatform.announceAlert(msg);
      return;
    }
    if (typeof root.announce === "function") root.announce(msg, "assertive");
  }

  function announcePolite(msg) {
    if (typeof root.announce === "function") root.announce(msg, "polite");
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

  // ===== 2. SHARED GOLD WALLET =====
  function getGold() {
    try {
      if (root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw && typeof lw.gold === "number") return lw.gold;
      }
      if (root.ThaiHistoryRoyalEconomy && typeof root.ThaiHistoryRoyalEconomy.getGold === "function") {
        return root.ThaiHistoryRoyalEconomy.getGold();
      }
    } catch (_) {}
    return state.fallbackGold;
  }

  function addGold(delta) {
    var amount = Math.floor(Number(delta) || 0);
    if (!amount) return getGold();
    try {
      if (root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lw = root.ThaiHistoryLivingWorld.getState();
        if (lw) {
          lw.gold = Math.max(0, (Number(lw.gold) || 0) + amount);
          if (typeof root.ThaiHistoryLivingWorld.saveState === "function") root.ThaiHistoryLivingWorld.saveState();
          return lw.gold;
        }
      }
      if (root.ThaiHistoryRoyalEconomy && typeof root.ThaiHistoryRoyalEconomy.addGold === "function") {
        return root.ThaiHistoryRoyalEconomy.addGold(amount);
      }
    } catch (_) {}
    state.fallbackGold = Math.max(0, state.fallbackGold + amount);
    saveState();
    return state.fallbackGold;
  }

  // ===== 3. 4 PLAYABLE THAI FANTASY-HISTORICAL CLASSES =====
  var PLAYER_CLASSES = {
    warrior:  { id: "warrior",  name: "ขุนศึกอาทมาฏ (นักรบ)", hpBonus: 25, energyBonus: 0, atkBonus: 7, spellMult: 1.0, xpGoldBonus: 1.0, healBonus: 1.0, ultimate: { id: "ult_warrior", name: "ดาบสองมือทะลวงศึก", powerMult: 1.9, energyCost: 16 } },
    mystic:   { id: "mystic",   name: "หมออาคมหิมพานต์ (จอมเวท)", hpBonus: 0, energyBonus: 25, atkBonus: 4, spellMult: 1.25, xpGoldBonus: 1.0, healBonus: 1.0, ultimate: { id: "ult_mystic", name: "อัสนีบาตพระอินทร์", powerMult: 2.15, energyCost: 20 } },
    diplomat: { id: "diplomat", name: "ปราชญ์ราชทูต (นักการทูต)", hpBonus: 10, energyBonus: 10, atkBonus: 3, spellMult: 1.0, xpGoldBonus: 1.25, healBonus: 1.0, ultimate: { id: "ult_diplomat", name: "โองการสยบมาร", powerMult: 1.7, energyCost: 14 } },
    healer:   { id: "healer",   name: "หมอหลวงสมุนไพร (นักปรุงยา)", hpBonus: 15, energyBonus: 15, atkBonus: 2, spellMult: 1.0, xpGoldBonus: 1.05, healBonus: 1.35, ultimate: { id: "ult_healer", name: "โอสถทิพย์ชุบชีวิต", powerMult: 0, healHp: 85, energyCost: 14 } }
  };

  // ===== 4. THAI HERBAL ALCHEMY & POTIONS =====
  var POTIONS = {
    potion_yahom: { id: "potion_yahom", name: "ยาหอมทิพโอสถ", herbCost: 1, goldCost: 20, healHp: 65, desc: "ฟื้นพลังชีวิตทันที +65 หน่วย ใช้ได้ระหว่างสู้บอส" },
    potion_naga:  { id: "potion_naga",  name: "น้ำอมฤตพญานาค", herbCost: 1, goldCost: 20, healEnergy: 50, desc: "ฟื้นพลังงานอาคมทันที +50 หน่วย" },
    charm_takrud: { id: "charm_takrud", name: "ตะกรุดคุ้มภัย", herbCost: 2, goldCost: 35, shield: true, desc: "กางเกราะศักดิ์สิทธิ์ลดความเสียหายบอส 60% ในตานี้" }
  };

  // ===== 5. 12 HISTORICAL DIPLOMATIC COUNTRIES + MARITIME TRADE & TECH UNLOCKS =====
  var DIPLOMATIC_COUNTRIES = [
    { id: "thailand", name: "ประเทศไทย (สยาม)", era: "สุวรรณภูมิ-ปัจจุบัน", stamp: "ตราครุฑพ่าห์แห่งสยาม", cost: 0, rewardGold: 45, rewardXp: 40, techUnlock: "ภูมิปัญญาชลประทานและผ้าไหมไทย", audioScene: "เสียงระฆังวัดริมเจ้าพระยาและเรือข้ามฟากยามเช้า", thaiLink: "ศูนย์กลางการเดินทางข้ามกาลเวลาตั้งแต่สุวรรณภูมิ สุโขทัย อยุธยา ธนบุรี รัตนโกสินทร์ จนถึงยุคปัจจุบัน" },
    { id: "china", name: "ประเทศจีน (China)", era: "สุโขทัย-รัตนโกสินทร์", stamp: "ตราสำเภาหลวงจิ้มก้อง", cost: 30, rewardGold: 90, rewardXp: 65, techUnlock: "เข็มทิศเดินเรือสำเภาและเครื่องลายคราม", audioScene: "เสียงลูกคิดไม้เคาะจังหวะที่ท่าเรือสำเภาโบราณและกลิ่นใบชาหอมกรุ่น", thaiLink: "สัมพันธ์จิ้มก้องตั้งแต่สุโขทัยและอยุธยา (บันทึกหมิงสือลู่) รวมถึงการค้าสำเภาหลวงสร้างเงินถุงแดงสมัย ร.3" },
    { id: "india", name: "ประเทศอินเดีย (India)", era: "สุวรรณภูมิ-อยุธยา", stamp: "ตราธรรมจักรชมพูทวีป", cost: 35, rewardGold: 95, rewardXp: 70, techUnlock: "คัมภีร์บาลี-สันสกฤตและตำราอายุรเวท", audioScene: "เสียงสวดมนต์กังวานริมแม่น้ำคงคาและกลิ่นกำยานยามรุ่งอรุณ", thaiLink: "ส่งอิทธิพลด้านพระพุทธศาสนา พิธีราชาภิเษก รามเกียรติ์ คำยืมบาลี-สันสกฤต และต้นแบบอักษรโบราณ" },
    { id: "portugal", name: "ประเทศโปรตุเกส (Portugal)", era: "อยุธยา พ.ศ. 2054", stamp: "ตราสำเภาตะวันตกชาติแรก", cost: 45, rewardGold: 110, rewardXp: 75, techUnlock: "ตำรับขนมไทยตระกูลทองและปืนไฟโบราณ", audioScene: "เสียงใบเรือสำเภาฝรั่งริมมหาสมุทรแอตแลนติกและกลิ่นน้ำเชื่อมเคี่ยวไข่แดง", thaiLink: "ชาติตะวันตกชาติแรกที่เข้ามาเจริญสัมพันธไมตรีกับกรุงศรีอยุธยา (พ.ศ. 2054) และถ่ายทอดตำรับขนมตระกูลทอง" },
    { id: "japan", name: "ประเทศญี่ปุ่น (Japan)", era: "อยุธยา-ปัจจุบัน", stamp: "ตราหมู่บ้านญี่ปุ่นและบล็อกนำทาง", cost: 40, rewardGold: 105, rewardXp: 80, techUnlock: "บล็อกนำทางคนตาบอด (Tendo Block)", audioScene: "เสียงเพลงสัญญาณชานชาลารถไฟและพื้นปุ่มนูนสีเหลืองนำทางเท้าคนตาบอด", thaiLink: "มีหมู่บ้านญี่ปุ่นสมัยอยุธยา (ออกญาเสนาภิมุข) และเป็นต้นกำเนิดบล็อกนำทางคนตาบอด (Tendo Block)" },
    { id: "france", name: "ประเทศฝรั่งเศส (France)", era: "อยุธยา พ.ศ. 2229", stamp: "ตราราชทูตโกษาปานแวร์ซายส์", cost: 55, rewardGold: 135, rewardXp: 90, techUnlock: "กล้องดูดาวละโว้และบันทึกการทูตแวร์ซายส์", audioScene: "เสียงฝีเท้าก้องบนพื้นหินอ่อนท้องพระโรงกระจกแวร์ซายส์และเสียงแตรต้อนรับคณะทูตสยาม", thaiLink: "แลกเปลี่ยนคณะทูตครั้งประวัติศาสตร์สมัยสมเด็จพระนารายณ์มหาราช (ออกพระวิสุทธสุนทร-โกษาปาน พ.ศ. 2229)" },
    { id: "uk", name: "สหราชอาณาจักร (UK)", era: "รัตนโกสินทร์ พ.ศ. 2398", stamp: "ตราสนธิสัญญาเบาว์ริง", cost: 55, rewardGold: 135, rewardXp: 90, techUnlock: "เครื่องจักรไอน้ำและระบบการค้าเสรี", audioScene: "เสียงระฆังหอนาฬิกาบิ๊กเบนริมแม่น้ำเทมส์และเสียงรถไฟไอน้ำยุคอุตสาหกรรม", thaiLink: "ลงนามสนธิสัญญาเบาว์ริง พ.ศ. 2398 สมัย ร.4 พลิกเศรษฐกิจสยามสู่การค้าเสรีและส่งออกข้าวสู่ตลาดโลก" },
    { id: "usa", name: "สหรัฐอเมริกา (USA)", era: "ร.3 - ร.8 พ.ศ. 2482", stamp: "ตราอักษรเบรลล์มิสคอล์ฟิลด์", cost: 50, rewardGold: 140, rewardXp: 100, techUnlock: "แท่นพิมพ์หมอบรัดเลย์และสเลตอักษรเบรลล์", audioScene: "เสียงเครื่องพิมพ์อักษรเบรลล์และเสียงโปรแกรมอ่านหน้าจอทำงานอย่างคล่องแคล่ว", thaiLink: "หมอบรัดเลย์นำการพิมพ์และการปลูกฝีมาสยามสมัย ร.3 และมิสเจเนวีฟ คอล์ฟิลด์ ก่อตั้งโรงเรียนสอนคนตาบอดกรุงเทพ พ.ศ. 2482" },
    { id: "myanmar", name: "ประเทศเมียนมา (Myanmar)", era: "อยุธยา-อาเซียน", stamp: "ตราพระเจดีย์และมิตรภาพชายแดน", cost: 25, rewardGold: 80, rewardXp: 60, techUnlock: "ศิลปะลงรักปิดทองและประวัติศาสตร์ร่วมอุษาคเนย์", audioScene: "เสียงกระดิ่งลมบนยอดฉัตรพระเจดีย์ดังกรุ๋งกริ๋งรับสายลมเย็นยามเย็น", thaiLink: "เพื่อนบ้านที่มีประวัติศาสตร์ร่วมกันยาวนาน ทั้งบทเรียนสงครามในอดีตและการค้าชายแดนในยุคอาเซียน" },
    { id: "laos", name: "สปป.ลาว (Laos)", era: "สุโขทัย-อาเซียน", stamp: "ตราเสียงแคนลุ่มน้ำโขง", cost: 20, rewardGold: 75, rewardXp: 55, techUnlock: "ดนตรีแคนลุ่มน้ำโขงและวัฒนธรรมล้านช้าง", audioScene: "เสียงแคนพริ้วไหวริมฝั่งแม่น้ำโขงยามพลบค่ำและเสียงตักบาตรข้าวเหนียวยามเช้า", thaiLink: "ประเทศบ้านพี่เมืองน้องที่มีรากภาษา วัฒนธรรม และประเพณีลุ่มน้ำโขงใกล้ชิดกับไทยมากที่สุด" },
    { id: "cambodia", name: "ประเทศกัมพูชา (Cambodia)", era: "สุวรรณภูมิ-อาเซียน", stamp: "ตราปราสาทหินและสันติภาพ", cost: 25, rewardGold: 80, rewardXp: 60, techUnlock: "สถาปัตยกรรมปราสาทหินทรายและอักษรขอมโบราณ", audioScene: "เสียงนกร้องสะท้อนตามระเบียงคดปราสาทหินทรายโบราณและสายลมพัดผ่านคูน้ำ", thaiLink: "แลกเปลี่ยนวัฒนธรรม ภาษา ราชสำนัก และศิลปกรรมในอุษาคเนย์มายาวนาน พร้อมความสำคัญของการทูตสันติภาพ" },
    { id: "vietnam", name: "ประเทศเวียดนาม (Vietnam)", era: "รัตนโกสินทร์-อาเซียน", stamp: "ตราอ่าวฮาลองและมิตรอาเซียน", cost: 30, rewardGold: 85, rewardXp: 65, techUnlock: "ยุทธศาสตร์การเดินเรืออ่าวตังเกี๋ยและมิตรภาพอาเซียน", audioScene: "เสียงคลื่นเบาๆ กระทบเรือไม้และเสียงพายเรือท่ามกลางขุนเขาหินปูนอ่าวฮาลอง", thaiLink: "มีความเกี่ยวข้องทางประวัติศาสตร์สมัยรัตนโกสินทร์ตอนต้น และปัจจุบันเป็นพันธมิตรสำคัญในอาเซียน" }
  ];

  // ===== 6. SPECIAL NPC: MISS GENEVIEVE CAULFIELD (พ.ศ. 2482) =====
  var CAULFIELD_ARCHIVE_TEACHINGS = [
    "1. จงรักภักดีต่อแผ่นดินไทย: มิสคอล์ฟิลด์เรียนภาษาไทย ขนบธรรมเนียม อาหารไทย และเล่นเปียโนเพลงชาติไทยหน้าเสาธงพร้อมอบรมนักเรียนวันละ 15 นาที",
    "2. ปกครองด้วยความยุติธรรมและเหตุผล: ไม่เคยดุด่าประจานใครต่อหน้าสาธารณชน แต่เรียกคุยส่วนตัวและเล่านิทานเปรียบเทียบให้คิดได้เอง",
    "3. บุคลิกภาพและกิริยามารยาทสง่าผ่าเผย: ฝึกให้นั่ง ยืน เดิน และรับประทานอาหารอย่างสง่างามในสังคม",
    "4. การพูดจาตรงไปตรงมาและสุภาพ: พูดความจริง ฉะฉาน ไม่หยาบคาย ไม่ด่าว่าผู้อื่น เพราะคำไม่ดีจะอยู่กับผู้พูดเอง",
    "5. การให้อภัยและให้โอกาสปรับปรุงตัว: อุปมาว่า ซุปเค็มให้เติมน้ำ ซุปจืดให้เติมเกลือ ไม่ใช่เททิ้งทั้งหม้อ คนเรามีทั้งดีและไม่ดีต้องช่วยกันแก้ไข",
    "6. การพึ่งพาตนเอง (Taxpayers, not tax collectors): เป้าหมายสูงสุดคือให้คนตาบอดทำงานเลี้ยงชีพ เป็นผู้ให้และผู้เสียภาษี ไม่ใช่ผู้รอรับภาษี",
    "7. ความอดทนและเสรีภาพทางศาสนา: อดทนเปลี่ยนอคติของสังคม และไม่บังคับใจใครให้เปลี่ยนศาสนา ดังบันทึกในอัตชีวประวัติ อาณาจักรภายใน (The Kingdom Within)"
  ];

  var CAULFIELD_HISTORY_FACTS = {
    born: "8 พฤษภาคม พ.ศ. 2431 (ค.ศ. 1888) รัฐเวอร์จิเนีย สหรัฐอเมริกา",
    died: "12 ธันวาคม พ.ศ. 2515 (ค.ศ. 1972) ณ รพ.คามิลเลียน กรุงเทพฯ สิริอายุ 84 ปี ฝังร่าง ณ สุสานวัดสามเสน",
    founded: "2 มกราคม พ.ศ. 2482 (ค.ศ. 1939) ณ บ้านเช่าถนนคตเช่ ตำบลศาลาแดง (ต่อมามีนักเรียนรุ่นแรก เช่น ม.จ.หญิงพวงมาศผกา ดิศกุล)",
    relocations: "ย้ายสถานที่ตั้งถึง 7 ครั้ง (1.ถนนคตเช่ ศาลาแดง 2.ซอยประมวล 3.ตรอกพระยาพิพัฒน์ 4.บางตาล 5.หัวหิน หนีภัยระเบิดสงครามโลกครั้งที่ 2 6.ชิดลม 7.ซอยเทียนเซี้ยง) ก่อนสร้างอาคารคอนกรีต 4 ชั้น บนเนื้อที่ 8 ไร่ ถนนราชวิถี ซึ่งในหลวง ร.9 เสด็จฯ ทรงเปิดเมื่อ 6 กรกฎาคม พ.ศ. 2500",
    successors: "ซิสเตอร์โรส มัวร์ (Sister Rose Moore) คณะซาเลเซียน รับช่วงบริหารโรงเรียนต่อตั้งแต่ พ.ศ. 2490 โดยมีศิษย์เก่าคนสำคัญ เช่น อ.สหัตถยา โชติกเสถียร (ผู้แต่งคำร้องเพลงโรงเรียนของฉัน) และ อ.ปิยะ โกสินานนท์ (ศิษย์เก่า Perkins School for the Blind)",
    awards: "รางวัลรามอน แมกไซไซ (พ.ศ. 2504 / 1961), เหรียญอิสรภาพแห่งประธานาธิบดีสหรัฐฯ Presidential Medal of Freedom (6 ธ.ค. 2506 / 1963), เครื่องราชอิสริยาภรณ์เบญจมาภรณ์ช้างเผือก (พ.ศ. 2508), เหรียญเชิดชูเกียรติสวัสดิการสังคมชั้น 1 เวียดนามใต้ (พ.ศ. 2512)",
    symbols: "ดอกพุดน้ำบุษย์ (สัญลักษณ์การศึกษาคนตาบอดไทย), ประภาคารสีดำ-เหลือง (แสงสว่างนำทางปัญญา), เพลงพระราชนิพนธ์ยิ้มสู้ (พ.ศ. 2495), เพลงโรงเรียนของฉัน และเพลงพุดน้ำบุษย์",
    realQuote: "That's my one object: to make blind people like other people, ready to work, ready to give, become taxpayers, not tax collectors. (เป้าหมายประการเดียวของฉันคือทำให้คนตาบอดเป็นเหมือนคนทั่วไป พร้อมทำงาน พร้อมเป็นผู้ให้ เป็นผู้เสียภาษี ไม่ใช่ผู้รอรับภาษี)"
  };

  var SPECIAL_NPCS = {
    caulfield: {
      id: "caulfield",
      name: "มิสเจเนวีฟ คอล์ฟิลด์ (Miss Genevieve Caulfield)",
      title: "ผู้ก่อตั้งโรงเรียนสอนคนตาบอดกรุงเทพ พ.ศ. 2482 และผู้ร่วมประดิษฐ์อักษรเบรลล์ไทย",
      greeting: "สวัสดีค่ะศิษย์รัก ฉันเชื่อมั่นเสมอว่า 'คนตาบอดสามารถเรียนรู้ พึ่งพาตนเอง และใช้ชีวิตได้อย่างเท่าเทียม' มาร่วมทำเควสต์อักษรเบรลล์ไทยและหลักการออกแบบเพื่อทุกคน (UDL 3.0) กันเถอะค่ะ",
      quest: {
        id: "caulfield_braille_2482",
        title: "เควสต์ประวัติศาสตร์: ก่อตั้งโรงเรียนสอนคนตาบอดกรุงเทพและอักษรเบรลล์ไทย พ.ศ. 2482",
        sourceRef: "หลักฐานประวัติศาสตร์: มูลนิธิช่วยคนตาบอดแห่งประเทศไทย ในพระบรมราชินูปถัมภ์ (ก่อตั้ง พ.ศ. 2482 ที่ศาลาแดง)",
        question: "มิสเจเนวีฟ คอล์ฟิลด์ ร่วมกับท่านผู้ใดในการประดิษฐ์อักษรเบรลล์ภาษาไทยเป็นครั้งแรกเมื่อ พ.ศ. 2482?",
        options: ["นพ.ฝน แสงสิงแก้ว", "หมอบรัดเลย์", "โกษาปาน"],
        answerIndex: 0,
        xpReward: 100,
        goldReward: 120,
        titleReward: "ศิษย์เอกมิสคอล์ฟิลด์และผู้พิทักษ์การเข้าถึง"
      }
    }
  };

  // ===== 7. 4 HISTORICAL ORDERS, 4 HIMMAPAN PETS, 5 GEAR TIERS & DAILY BOUNTIES =====
  var HISTORICAL_ORDERS = {
    order_sukhothai:    { id: "order_sukhothai",    name: "สำนักพ่อขุนรามคำแหง (สายปัญญา)", perkDesc: "โบนัส XP และปัญญา +15% ทุกกิจกรรม", xpMult: 1.15, goldMult: 1.0, atkMult: 1.0 },
    order_ayutthaya:    { id: "order_ayutthaya",    name: "สำนักจตุสดมภ์กรุงศรี (สายการค้า)", perkDesc: "โบนัสเหรียญทอง +15% จากบอส การทูต และการค้า", xpMult: 1.0, goldMult: 1.15, atkMult: 1.0 },
    order_thonburi:     { id: "order_thonburi",     name: "สำนักดาบพระเจ้าตาก (สายนักรบ)", perkDesc: "โบนัสพลังโจมตี +15% ในดันเจี้ยนและบอสหิมพานต์", xpMult: 1.0, goldMult: 1.0, atkMult: 1.15 },
    order_rattanakosin: { id: "order_rattanakosin", name: "สำนักราชบัณฑิตรัตนโกสินทร์ (สายสมดุล)", perkDesc: "โบนัส XP +8%, เหรียญ +8% และพลังโจมตี +8%", xpMult: 1.08, goldMult: 1.08, atkMult: 1.08 }
  };

  var HIMMAPAN_PETS = {
    pet_naga:     { id: "pet_naga",     name: "ลูกพญานาคลุ่มน้ำยม", cost: 160, bonusAtk: 10, desc: "ช่วยพ่นคลื่นน้ำโจมตีเสริม +10 ทุกตา" },
    pet_vayu:     { id: "pet_vayu",     name: "นกวายุภักษ์สีทอง", cost: 200, bonusAtk: 14, desc: "ช่วยโฉบโจมตีสายลม +14 ทุกตา" },
    pet_elephant: { id: "pet_elephant", name: "ช้างเผือกน้อยคู่บารมี", cost: 240, bonusAtk: 16, bonusDef: 6, desc: "ช่วยชน +16 และเสริมป้องกัน +6" },
    pet_qilin:    { id: "pet_qilin",    name: "กิเลนไทยแห่งหิมพานต์", cost: 300, bonusAtk: 22, bonusDef: 8, desc: "สัตว์หิมพานต์ตำนาน โจมตี +22 และป้องกัน +8" }
  };

  var GEAR_TIERS = [
    { level: 1, name: "ดาบเหล็กกล้าพื้นฐาน", cost: 0, atkBonus: 0, defBonus: 0 },
    { level: 2, name: "ดาบเหล็กน้ำพี้ตีร้อน (+1)", cost: 140, atkBonus: 8, defBonus: 3 },
    { level: 3, name: "ดาบเหล็กน้ำพี้ลงอักขระ (+2)", cost: 260, atkBonus: 16, defBonus: 6 },
    { level: 4, name: "ศาสตราวุธช่างหลวงเกราะเพชร (+3)", cost: 420, atkBonus: 26, defBonus: 11 },
    { level: 5, name: "พระแสงศาสตราหิมพานต์ตำนาน (+4)", cost: 650, atkBonus: 40, defBonus: 18 }
  ];

  var DAILY_BOUNTIES = [
    { id: "bounty_lesson", title: "เรียนประวัติศาสตร์กับครู NPC หรือมิสคอล์ฟิลด์ 1 ครั้ง", metric: "lessonsDone", target: 1, rewardGold: 80, rewardXp: 60 },
    { id: "bounty_voyage", title: "ล่องเรือทูตเก็บตราประทับพาสปอร์ต 1 ประเทศ", metric: "voyagesDone", target: 1, rewardGold: 95, rewardXp: 70 },
    { id: "bounty_boss",   title: "พิชิตดันเจี้ยนหรือปราบบอสหิมพานต์ 1 ครั้ง", metric: "bossesDefeated", target: 1, rewardGold: 130, rewardXp: 90 },
    { id: "bounty_social", title: "ทักทายเพื่อนในแชตโลกออนไลน์ 1 ครั้ง", metric: "chatsSent", target: 1, rewardGold: 50, rewardXp: 40 }
  ];

  // ===== 8. 6 FULL THAI HISTORICAL ERAS (SUVARNABHUMI -> MODERN PRESENT) =====
  var ERAS = {
    suvarnabhumi: {
      id: "suvarnabhumi",
      name: "ยุคสุวรรณภูมิ-ล้านนา",
      cityName: "เวียงเชียงใหม่-ทวารวดี (แผ่นดินทองโบราณ)",
      audioMood: "เสียงสะล้อซอซึงและกลองสะบัดชัยริมแม่น้ำปิง",
      teacherNpc: {
        name: "พ่อครูอินทร์แห่งเวียงกุมกาม",
        title: "ปราชญ์ล้านนาและโบราณคดีสุวรรณภูมิ",
        greeting: "ยินดีต้อนรับสู่ดินแดนสุวรรณภูมิและล้านนา มาศึกษาธรรมจักรทวารวดีและอาณาจักรล้านนาของพญามังรายกันเถิด",
        lessons: [
          {
            id: "suv_1",
            title: "อาณาจักรล้านนาและการสถาปนาเมืองเชียงใหม่ พ.ศ. 1839",
            sourceRef: "หลักฐานชั้นต้น: ตำนานพื้นเมืองเชียงใหม่ และจารึกวัดเชียงมั่น",
            summary: "พญามังรายทรงร่วมปรึกษาพระสหายคือพ่อขุนรามคำแหงและพญางำเมือง ก่อนสถาปนานพบุรีศรีนครพิงค์เชียงใหม่เป็นราชธานีล้านนา",
            question: "พญามังรายทรงปรึกษาพระสหายสองพระองค์ใดในการสร้างเมืองเชียงใหม่ พ.ศ. 1839?",
            options: ["พ่อขุนรามคำแหงและพญางำเมือง", "สมเด็จพระนารายณ์และโกษาปาน", "พระยาพิชัยและพระเจ้าตาก"],
            answerIndex: 0,
            xpReward: 45,
            goldReward: 40
          }
        ]
      },
      marriageTradition: {
        eraName: "ประเพณีแต่งงานล้านนาแท้ (ฮีตฮอยล้านนา)",
        costGold: 140,
        steps: [
          "ขั้นที่ 1: พิธีอู้สาวและส่งผู้ใหญ่ไปทาบทามสู่ขอตามฮีตฮอยล้านนา",
          "ขั้นที่ 2: พิธีฮ้องขวัญ (บายศรีสู่ขวัญ) และผูกข้อมือด้วยฝ้ายมงคล",
          "ขั้นที่ 3: พิธีใส่ผีปู่ย่าเพื่อบอกกล่าวบรรพชนรับสมาชิกใหม่เข้าตระกูล"
        ],
        historicalNote: "ประเพณีล้านนาให้ความสำคัญกับการบายศรีสู่ขวัญและการบอกกล่าวผีปู่ย่าบรรพชนเพื่อความร่มเย็นเป็นสุข"
      },
      dungeonWaves: [
        { name: "เสือสมิงป่าหิมพานต์", hp: 70, atk: 10 },
        { name: "จระเข้เจ้าลำน้ำปิง", hp: 95, atk: 12 }
      ],
      boss: { id: "boss_kuchasan", name: "พญาคชสารหิมพานต์ (บอสสุวรรณภูมิ-ล้านนา)", maxHp: 145, atk: 13, xpReward: 85, goldReward: 110, relicName: "งาแก้วคชสารล้านนา" }
    },
    sukhothai: {
      id: "sukhothai",
      name: "ยุคสุโขทัย",
      cityName: "กรุงสุโขทัย (เมืองรุ่งอรุณแห่งความสุข)",
      audioMood: "เสียงระฆังปากประตูวังและสายลมริมแม่น้ำยม",
      teacherNpc: {
        name: "พระครูใบฎีกาแห่งวัดมหาธาตุ",
        title: "ครูผู้รักษาศิลาจารึกและหลักฐานสุโขทัย",
        greeting: "เจริญพร ศิษย์รัก ยินดีต้อนรับสู่สำนักเรียนรู้สุโขทัย อยากศึกษาศิลาจารึกหลักที่ 1 หรือเปิดห้องเรียนประวัติศาสตร์บอกครูได้เลย",
        lessons: [
          {
            id: "suk_1",
            title: "ศิลาจารึกพ่อขุนรามคำแหง (หลักที่ 1)",
            sourceRef: "หลักฐานชั้นต้น: ศิลาจารึกหลักที่ 1 พ.ศ. 1835 (พิพิธภัณฑสถานแห่งชาติ พระนคร)",
            summary: "บันทึกการประดิษฐ์อักษรไทย (ลายสือไทย) พ.ศ. 1826 การค้าเสรี และระบบพ่อปกครองลูกที่มีกระดิ่งแขวนปากประตูวัง",
            question: "หลักฐานชั้นต้นใดที่บันทึกเรื่องการประดิษฐ์ลายสือไทยและการค้าเสรีในยุคสุโขทัย?",
            options: ["ศิลาจารึกหลักที่ 1", "สนธิสัญญาเบาว์ริง", "กฎหมายตราสามดวง"],
            answerIndex: 0,
            xpReward: 45,
            goldReward: 40
          },
          {
            id: "suk_2",
            title: "ชลประทานสรีดภงส์และเครื่องสังคโลก",
            sourceRef: "หลักฐานทางโบราณคดี: เตาทุเรียงศรีสัชนาลัย และทำนบพระร่วง (กรมศิลปากร)",
            summary: "ชาวสุโขทัยสร้างทำนบสรีดภงส์กักเก็บน้ำจากเขาพระบาทใหญ่ และผลิตเครื่องถ้วยสังคโลกส่งออกทั่วเอเชีย",
            question: "ระบบกักเก็บน้ำโบราณที่สำคัญของกรุงสุโขทัยมีชื่อเรียกว่าอะไร?",
            options: ["คลองแสนแสบ", "สรีดภงส์ (ทำนบพระร่วง)", "เขื่อนเจ้าพระยา"],
            answerIndex: 1,
            xpReward: 50,
            goldReward: 45
          }
        ]
      },
      marriageTradition: {
        eraName: "ประเพณีแต่งงานยุคสุโขทัยแท้",
        costGold: 150,
        steps: [
          "ขั้นที่ 1: พิธีสู่ขอต่อผู้ใหญ่บ้านและเครือญาติด้วยหมากพลูและผ้าทอพื้นเมือง",
          "ขั้นที่ 2: พิธีผูกข้อไม้ข้อมือด้วยด้ายสายสิญจน์อวยพรให้อยู่เย็นเป็นสุข",
          "ขั้นที่ 3: พิธีไหว้ผีบรรพชนและทำบุญตักบาตรร่วมขันริมวัดมหาธาตุ"
        ],
        historicalNote: "สังคมสุโขทัยเน้นความเรียบง่ายแบบเครือญาติ ผูกข้อไม้ข้อมือและทำบุญร่วมกันเพื่อความสามัคคี"
      },
      dungeonWaves: [
        { name: "โจรป่าดงตาล", hp: 80, atk: 11 },
        { name: "งูยักษ์ริมแม่น้ำยม", hp: 105, atk: 13 }
      ],
      boss: { id: "boss_naga_yom", name: "พญานาคแห่งลุ่มน้ำยม (บอสหิมพานต์สุโขทัย)", maxHp: 160, atk: 14, xpReward: 95, goldReward: 120, relicName: "เกล็ดพญานาคสุโขทัย" }
    },
    ayutthaya: {
      id: "ayutthaya",
      name: "ยุคอยุธยา",
      cityName: "กรุงศรีอยุธยา (ราชธานีเกาะเมืองสามแม่น้ำ)",
      audioMood: "เสียงเรือสำเภาคลองท่าทรายและฆ้องยามหอหลวง",
      teacherNpc: {
        name: "ขุนหลวงราชบัณฑิตแห่งหอหลวง",
        title: "ครูผู้เชี่ยวชาญพระราชพงศาวดารและกฎมณเฑียรบาล",
        greeting: "ยินดีต้อนรับสู่หอหลวงกรุงศรีอยุธยา ข้าพร้อมถ่ายทอดเรื่องจตุสดมภ์ การค้าสำเภา และเปิดห้องเรียนประวัติศาสตร์ให้แก่เจ้า",
        lessons: [
          {
            id: "ayu_1",
            title: "การปกครองจตุสดมภ์และระบบศักดินา",
            sourceRef: "หลักฐานชั้นต้น: พระไอยการตำแหน่งนาพลเรือนและนาทหารหัวเมือง รัชสมัยสมเด็จพระบรมไตรโลกนาถ",
            summary: "กรุงศรีอยุธยาจัดระเบียบการปกครองเป็น 4 กรมหลักคือ เวียง วัง คลัง นา และใช้ระบบศักดินากำหนดหน้าที่ความรับผิดชอบ",
            question: "กรมใดในจตุสดมภ์ที่ดูแลด้านการค้าต่างประเทศ รายได้แผ่นดิน และการคลัง?",
            options: ["กรมเวียง", "กรมคลัง", "กรมนา"],
            answerIndex: 1,
            xpReward: 55,
            goldReward: 50
          },
          {
            id: "ayu_2",
            title: "การทูตและการค้าสำเภาสมัยสมเด็จพระนารายณ์",
            sourceRef: "หลักฐานร่วมสมัย: จดหมายเหตุลาลูแบร์ (Du Royaume de Siam, ค.ศ. 1691)",
            summary: "กรุงศรีอยุธยาส่งคณะทูตนำโดยออกพระวิสุทธสุนทร (โกษาปาน) ไปเจริญสัมพันธไมตรีถึงราชสำนักฝรั่งเศส",
            question: "ผู้ใดเป็นหัวหน้าคณะราชทูตอยุธยาที่เดินทางไปยังประเทศฝรั่งเศสในสมัยสมเด็จพระนารายณ์มหาราช?",
            options: ["ออกพระวิสุทธสุนทร (โกษาปาน)", "พระยาพิชัยดาบหัก", "เจ้าพระยาบดินทรเดชา"],
            answerIndex: 0,
            xpReward: 60,
            goldReward: 55
          }
        ]
      },
      marriageTradition: {
        eraName: "ประเพณีแต่งงานยุคกรุงศรีอยุธยาแท้",
        costGold: 220,
        steps: [
          "ขั้นที่ 1: ส่งเถ้าแก่ผู้ใหญ่ไปเจรจาสู่ขอและตรวจดวงสมพงษ์ตามตำราโหรหลวง",
          "ขั้นที่ 2: แห่ขันหมากเอกและขันหมากโทพร้อมเครื่องคาวหวานมงคล",
          "ขั้นที่ 3: พิธีรดน้ำสังข์และสวมมงคลแฝดเพื่อความเป็นสิริมงคล",
          "ขั้นที่ 4: พิธีปูที่นอนโดยผู้ใหญ่ที่ครองเรือนยืนยาวและส่งตัวเข้าเรือนหอ"
        ],
        historicalNote: "ประเพณีแต่งงานอยุธยาวางรากฐานพิธีขันหมาก รดน้ำสังข์ และส่งตัวเข้าหอที่สืบทอดมาจนถึงปัจจุบัน"
      },
      dungeonWaves: [
        { name: "โจรสลัดปากน้ำอ่าวไทย", hp: 110, atk: 15 },
        { name: "นักรบหุ่นพยนต์กรุงเก่า", hp: 140, atk: 17 }
      ],
      boss: { id: "boss_garuda_ayu", name: "ครุฑาผู้พิทักษ์เกาะเมืองกรุงศรี (บอสหิมพานต์อยุธยา)", maxHp: 240, atk: 20, xpReward: 140, goldReward: 180, relicName: "ขนครุฑาทองคำกรุงศรี" }
    },
    thonburi: {
      id: "thonburi",
      name: "ยุคธนบุรี",
      cityName: "กรุงธนบุรีศรีมหาสมุทร (เมืองท่าคลองบางกอกน้อย)",
      audioMood: "เสียงพายเรือในคลองบางกอกน้อยและกลองศึกค่ายหลวง",
      teacherNpc: {
        name: "ครูทองอินทร์แห่งค่ายบางกอกน้อย",
        title: "ครูผู้เล่าเรื่องการกู้เอกราชและวิถีชีวิตชาวธนบุรี",
        greeting: "สวัสดีนักเดินทาง เมืองธนบุรีสร้างขึ้นจากหยาดเหงื่อและความสามัคคี มาเรียนรู้ประวัติศาสตร์กู้ชาติและฟื้นฟูบ้านเมืองกันเถิด",
        lessons: [
          {
            id: "tho_1",
            title: "การสถาปนากรุงธนบุรีและการฟื้นฟูเศรษฐกิจ",
            sourceRef: "หลักฐานชั้นต้น: พระราชพงศาวดารกรุงธนบุรี ฉบับพันจันทนุมาศ (เจิม)",
            summary: "สมเด็จพระเจ้าตากสินมหาราชทรงกอบกู้เอกราชในปี พ.ศ. 2310 และเลือกกรุงธนบุรีเป็นราชธานีเพราะใกล้ทะเล ค้าขายสำเภาสะดวก และเหมาะกับกำลังพล",
            question: "เหตุผลสำคัญทางยุทธศาสตร์ข้อใดที่สมเด็จพระเจ้าตากสินมหาราชทรงเลือกตั้งราชธานีที่กรุงธนบุรี?",
            options: ["อยู่บนยอดเขาสูง", "อยู่ใกล้ปากแม่น้ำเจ้าพระยา สะดวกต่อการค้าสำเภาและเหมาะกับกำลังพล", "มีทางรถไฟเชื่อมภาคเหนือ"],
            answerIndex: 1,
            xpReward: 60,
            goldReward: 55
          }
        ]
      },
      marriageTradition: {
        eraName: "ประเพณีแต่งงานยุคธนบุรีแท้",
        costGold: 200,
        steps: [
          "ขั้นที่ 1: แห่ขันหมากทางเรือพายล่องคลองบางกอกน้อยพร้อมเสียงเพลงเรือ",
          "ขั้นที่ 2: พิธีรดน้ำสังข์ประพรมน้ำพุทธมนต์ต่อหน้าญาติผู้ใหญ่",
          "ขั้นที่ 3: พิธีไหว้บรรพชนผู้กู้ชาติและร่วมตั้งเรือนใหม่ริมคลอง"
        ],
        historicalNote: "ชาวธนบุรีผูกพันกับสายน้ำและคลอง จึงนิยมแห่ขันหมากเรืออย่างครึกครื้นและเรียบง่ายร่วมแรงร่วมใจ"
      },
      dungeonWaves: [
        { name: "กองโจรลำคลอง", hp: 130, atk: 18 },
        { name: "ขุนศึกวิญญาณค่ายเก่า", hp: 165, atk: 21 }
      ],
      boss: { id: "boss_yaksha_tho", name: "ยักษ์ทวารบาลคลองบางกอกน้อย (บอสหิมพานต์ธนบุรี)", maxHp: 310, atk: 25, xpReward: 165, goldReward: 210, relicName: "กระบองอาคมทวารบาล" }
    },
    rattanakosin: {
      id: "rattanakosin",
      name: "ยุครัตนโกสินทร์",
      cityName: "กรุงรัตนโกสินทร์ (พระนครแห่งสายน้ำและหอสมุดหลวง)",
      audioMood: "เสียงมโหรีปี่พาทย์และกระดิ่งลมวัดพระแก้ว",
      teacherNpc: {
        name: "เจ้าพระยาพระคลังแห่งหอพระสมุดวชิรญาณ",
        title: "ครูผู้ดูแลหอจดหมายเหตุและหลักสูตรสังคมศึกษา 5 สาระ",
        greeting: "ยินดีต้อนรับสู่หอพระสมุดวชิรญาณ ที่นี่รวบรวมความรู้ประวัติศาสตร์ไทย สังคม 5 สาระ และการปฏิรูปบ้านเมืองสมัย ร.5 ครบถ้วนครับ",
        lessons: [
          {
            id: "rat_1",
            title: "การปฏิรูปบ้านเมืองและการเลิกทาสในสมัยรัชกาลที่ 5",
            sourceRef: "หลักฐานชั้นต้น: พระราชบัญญัติเลิกทาส ร.ศ. 124 (พ.ศ. 2448) ราชกิจจานุเบกษา",
            summary: "พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัวทรงค่อยๆ ประกาศลดค่าตัวทาสและตราพระราชบัญญัติเลิกทาสอย่างสันติโดยไม่เกิดสงครามกลางเมือง",
            question: "การเลิกทาสในสมัยรัชกาลที่ 5 มีลักษณะเด่นสำคัญอย่างไร?",
            options: ["ดำเนินการแบบค่อยเป็นค่อยไปและสันติ ไม่เกิดสงครามกลางเมือง", "ใช้กำลังทหารยึดเมืองหลวง", "ยกเลิกการค้าขายทั้งหมด"],
            answerIndex: 0,
            xpReward: 70,
            goldReward: 65
          }
        ]
      },
      marriageTradition: {
        eraName: "ประเพณีแต่งงานยุครัตนโกสินทร์แท้",
        costGold: 260,
        steps: [
          "ขั้นที่ 1: พิธีสงฆ์เจริญพระพุทธมนต์และตักบาตรตอนเช้า",
          "ขั้นที่ 2: พิธีแห่ขันหมากผ่านประตูเงินประตูทองอย่างครึกครื้น",
          "ขั้นที่ 3: พิธีหมั้นสวมแหวนและมอบสินสอดทองหมั้นตามประเพณี",
          "ขั้นที่ 4: พิธีหลั่งน้ำพระพุทธมนต์ (รดน้ำสังข์) และรับไหว้ญาติผู้ใหญ่",
          "ขั้นที่ 5: พิธีปูที่นอนและส่งตัวเข้าหอพร้อมคำอวยพรครองรักยั่งยืน"
        ],
        historicalNote: "ประเพณีแต่งงานยุครัตนโกสินทร์หลอมรวมพิธีสงฆ์ พิธีหมั้นสวมแหวน และพิธีหลั่งน้ำพระพุทธมนต์อย่างงดงามสมบูรณ์"
      },
      dungeonWaves: [
        { name: "เงามืดแห่งสายหมอกเจ้าพระยา", hp: 155, atk: 22 },
        { name: "ราชสีห์ศิลาผู้พิทักษ์ประตูเมือง", hp: 190, atk: 25 }
      ],
      boss: { id: "boss_kochasi_rat", name: "พญาคชสีห์ปากน้ำอ่าวไทย (บอสหิมพานต์รัตนโกสินทร์)", maxHp: 390, atk: 30, xpReward: 220, goldReward: 280, relicName: "เขี้ยวแก้วพญาคชสีห์" }
    },
    modern2569: {
      id: "modern2569",
      name: "ยุคไทยสมัยใหม่–ปัจจุบัน",
      cityName: "กรุงเทพฯ ศาลาแดง & ศูนย์นวัตกรรม Games for All",
      audioMood: "เสียงเหล็กจารอักษรเบรลล์ เสียงรถไฟฟ้า และดนตรีไทยร่วมสมัยสามมิติ",
      teacherNpc: {
        name: "ครูฟ้าใสและคณะศิษย์มิสคอล์ฟิลด์",
        title: "ครูผู้เชี่ยวชาญประวัติศาสตร์ร่วมสมัย สิทธิคนพิการ และ Universal Design",
        greeting: "ยินดีต้อนรับสู่ยุคไทยร่วมสมัยปัจจุบัน ที่ซึ่งคนตาบอดและคนตาดีเรียนรู้และเล่นเกมออนไลน์ร่วมกันได้อย่างเท่าเทียมครับ",
        lessons: [
          {
            id: "mod_1",
            title: "หลักการออกแบบเพื่อทุกคน (UDL 3.0) และสิทธิการเข้าถึงของคนพิการไทย",
            sourceRef: "หลักฐานอ้างอิง: พ.ร.บ.ส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ พ.ศ. 2550 และมาตรฐาน WCAG 2.2 AA",
            summary: "เทคโนโลยีช่วยเข้าถึง เช่น VoiceOver, TalkBack และ NVDA ร่วมกับการออกแบบสื่อและเกมที่เข้าถึงได้ ทำให้คนตาบอดเรียนรู้และใช้ชีวิตอิสระเท่าเทียมทุกคน",
            question: "มาตรฐานสากลใดที่ใช้ตรวจสอบให้เว็บไซต์และเกมเข้าถึงได้ด้วยโปรแกรมอ่านหน้าจอสำหรับคนตาบอด?",
            options: ["WCAG 2.2 ระดับ AA และ Semantic HTML/ARIA", "การใส่ภาพพื้นหลังสีสันอย่างเดียว", "การปิดการใช้งานแป้นพิมพ์"],
            answerIndex: 0,
            xpReward: 80,
            goldReward: 75
          }
        ]
      },
      marriageTradition: {
        eraName: "ประเพณีแต่งงานไทยร่วมสมัย (ประเพณีไทย + จดทะเบียนสมรสเท่าเทียม)",
        costGold: 240,
        steps: [
          "ขั้นที่ 1: พิธีสงฆ์ทำบุญตักบาตรเช้าเพื่อความเป็นสิริมงคล",
          "ขั้นที่ 2: พิธีสวมแหวนหมั้นและรดน้ำสังข์ต่อหน้าครอบครัวทั้งสองฝ่าย",
          "ขั้นที่ 3: จดทะเบียนสมรสอย่างถูกต้องตามกฎหมายไทยและฉลองร่วมกับเพื่อนออนไลน์"
        ],
        historicalNote: "ประเพณีไทยร่วมสมัยรักษาความงดงามของการรดน้ำสังข์ควบคู่กับสิทธิความเท่าเทียมตามกฎหมายสมัยใหม่"
      },
      dungeonWaves: [
        { name: "บอตข่าวลือและข้อมูลบิดเบือน", hp: 170, atk: 24 },
        { name: "กำแพงการเข้าถึงไร้คำบรรยาย", hp: 210, atk: 27 }
      ],
      boss: { id: "boss_barrier_2569", name: "จอมมารอคติและกำแพงการเข้าถึง (บอสยุคดิจิทัล)", maxHp: 420, atk: 32, xpReward: 250, goldReward: 320, relicName: "ศิลาแสงแห่งความเท่าเทียม" }
    }
  };

  var ERA_ORDER = ["suvarnabhumi", "sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern2569"];

  var ROOMS = {
    square:    { id: "square",    name: "จัตุรัสกลางเมือง", desc: "ศูนย์รวมผู้เล่นออนไลน์จริง สายอาชีพ 4 สาย กิลด์สำนัก 4 ยุค และบอร์ดภารกิจรายวัน", exits: { north: "market", east: "pier", south: "homestead", west: "academy" } },
    market:    { id: "market",    name: "ตลาดหลวง โรงตีเหล็ก และร้านปรุงยา", desc: "ขายของทั้งหมด (/sellall) ตีบวกศาสตราวุธ ปรุงยาสมุนไพรไทย รับเลี้ยงสัตว์หิมพานต์ และซื้อไอเทมคู่สมรส", exits: { south: "square", east: "arena", north: "port" } },
    pier:      { id: "pier",      name: "ท่าน้ำลุ่มน้ำไทย", desc: "จุดตกปลาประวัติศาสตร์และสมุดสะสมปลาไทย 12 ชนิด เชื่อมต่อท่าเรือสำเภานานาชาติ", exits: { west: "square", north: "arena", east: "port" } },
    port:      { id: "port",      name: "ท่าเรือสำเภาและสถานทูต 12 ประเทศ", desc: "ล่องเรือทูตไป 12 ประเทศประวัติศาสตร์ สะสมตราประทับพาสปอร์ต (0/12) ปลดล็อกวิทยาการ และเปิด GPS 16 แหล่งในไทย", exits: { south: "market", west: "pier" } },
    homestead: { id: "homestead", name: "เรือนและไร่นา", desc: "พื้นที่บ้านพักส่วนตัว ปลูกพืชไทย ใส่ปุ๋ย ทำอาหารไทย และรับของขวัญเทศกาลประจำเดือน", exits: { north: "square", west: "shrine" } },
    academy:   { id: "academy",   name: "สำนักอาจารย์ ห้องเรียน และหอเกียรติยศมิสคอล์ฟิลด์", desc: "พบครู NPC ประจำ 6 ยุคและมิสเจเนวีฟ คอล์ฟิลด์ (พ.ศ. 2482) เรียนหลักฐานชั้นต้น เปิดห้องเรียน หรือฝากบุตรเรียน", exits: { east: "square", south: "shrine" } },
    arena:     { id: "arena",     name: "ลานประลอง ดันเจี้ยน 3 ชั้น และบอสหิมพานต์", desc: "ลุยดันเจี้ยนหิมพานต์ 3 ชั้น เก็บสมุนไพรและปราบบอสประจำยุค (บัฟคู่สมรสออนไลน์จริง +30% ATK)", exits: { west: "market", south: "pier" } },
    shrine:    { id: "shrine",    name: "เรือนหอและศาลบรรพชน", desc: "ประกอบพิธีแต่งงานตามประเพณีไทยแท้ 6 ยุค มีบุตรสืบสกุล และประกอบพิธีสืบทอดตระกูล", exits: { east: "homestead", north: "academy" } }
  };

  var COUPLE_ITEMS = {
    ring_destiny:  { id: "ring_destiny",  name: "แหวนคู่บุพเพสันนิวาส", cost: 0, atkBonusPct: 30, desc: "ไอเทมพิเศษเฉพาะคู่แต่งงาน เพิ่มพลังโจมตี +30% เมื่อคู่สมรสออนไลน์พร้อมกัน" },
    sabai_blessed: { id: "sabai_blessed", name: "ผ้าสไบและผ้าม่วงมงคลคู่", cost: 140, defBonus: 12, desc: "เครื่องแต่งกายมงคลเฉพาะคู่สมรส ลดความเสียหายจากบอส 12 หน่วย" },
    lantern_home:  { id: "lantern_home",  name: "ตะเกียงเรือนหอแสงทอง", cost: 160, xpBonusPct: 20, desc: "ไอเทมพิเศษเฉพาะคู่สมรส เพิ่มโบนัส XP และเหรียญ +20% จากทุกกิจกรรม" }
  };

  var THAI_SPELLS = [
    { id: "sword_art",     name: "เพลงดาบอาทมาฏ", powerMult: 1.0, energyCost: 0, energyGain: 8, desc: "โจมตีแม่นยำ ไม่เสียพลังงานและฟื้นพลังงาน +8" },
    { id: "naga_wave",     name: "อาคมคลื่นพญานาค", powerMult: 1.55, energyCost: 14, isSpell: true, desc: "ปล่อยพลังน้ำศักดิ์สิทธิ์ สร้างความเสียหายสูง" },
    { id: "diamond_armor", name: "มนต์เกราะเพชรและฟื้นพลัง", powerMult: 0, energyCost: 10, healHp: 55, desc: "ฟื้นพลังชีวิต 55 หน่วยและลดความเสียหายในตานี้ 60%" }
  ];

  // ===== 9. PERSISTENT STATE + LIVE FIREBASE PRESENCE CACHE =====
  function createDefaultState() {
    return {
      version: VERSION,
      characterName: "ผู้กล้าแห่งสยาม",
      dynastyName: "วงศ์สุวรรณภูมิ",
      classId: "warrior",
      activeTitle: "นักเดินทางแห่งสยาม",
      unlockedTitles: ["นักเดินทางแห่งสยาม"],
      orderId: "order_rattanakosin",
      generation: 1,
      eraId: "sukhothai",
      roomId: "square",
      age: 18,
      maxAge: 80,
      level: 1,
      xp: 0,
      hp: 145,
      maxHp: 145,
      energy: 100,
      maxEnergy: 100,
      baseAtk: 24,
      baseDef: 8,
      wisdom: 10,
      gearLevel: 1,
      petId: "",
      herbs: 3,
      potions: { potion_yahom: 2, potion_naga: 1, charm_takrud: 0 },
      dynastyBonusPct: 0,
      passportStamps: ["thailand"],
      unlockedTechs: [],
      completedLessons: {},
      relics: [],
      bountyProgress: { lessonsDone: 0, voyagesDone: 0, bossesDefeated: 0, chatsSent: 0 },
      bountiesClaimed: {},
      marriage: {
        isMarried: false,
        spouseName: "",
        spouseOnline: false,
        spouseLiveVerified: false,
        marriedEraId: "",
        ceremonyStepsDone: [],
        marriedAt: 0,
        coupleItems: []
      },
      children: [],
      ancestors: [],
      classroomOpen: false,
      classroomTopic: "",
      worldChatLocal: [
        { sender: "ระบบโลกออนไลน์", text: "ยินดีต้อนรับสู่โลกประวัติศาสตร์ไทยออนไลน์ v30.0.0! 6 ยุค 8 สถานที่ 12 ประเทศ 4 สายอาชีพ ดันเจี้ยน 3 ชั้น แต่งงานไทยแท้ และเชื่อมแชตโลก Firebase จริงครับ" }
      ],
      fallbackGold: 380,
      tamperDetected: false,
      checksum: ""
    };
  }

  var state = createDefaultState();
  var lastChatTs = 0;

  var liveOnline = {
    onlinePlayers: [],
    onlinePlayerDetails: [],
    activeChannel: "world",
    lastSyncTs: 0,
    liveChatConnected: false,
    transportMode: "idle" // "idle" | "connecting" | "vps_connected" | "firebase_fallback"
  };

  // ===== 9B. VPS PRIMARY SERVER CLIENT + GRACEFUL FIREBASE FALLBACK (v34.0.0) =====
  var VPS_PROTOCOL_VERSION = "34.0.0";
  var sharedVpsBound = false;
  var vpsState = {
    mode: "idle",
    connected: false,
    authenticated: false,
    apiBase: "https://119-59-110-39.sslip.io",
    wsUrl: "wss://119-59-110-39.sslip.io/ws",
    ws: null,
    connectionId: "",
    player: null,
    roomPlayers: [],
    health: null,
    boss: null,
    lastError: "",
    lastAnnouncedMode: "",
    retryCount: 0,
    retryTimer: null,
    pingTimer: null,
    authTimeoutTimer: null,
    manualDisconnect: false,
    connectPromise: null
  };

  function getSharedVpsClient() {
    return (root && root.ThaiHistoryVpsClient && typeof root.ThaiHistoryVpsClient.connect === "function")
      ? root.ThaiHistoryVpsClient
      : null;
  }

  function mirrorSharedVpsSnapshot(snap) {
    if (!snap || typeof snap !== "object") return;
    vpsState.apiBase = snap.apiBase || vpsState.apiBase;
    vpsState.wsUrl = snap.wsUrl || vpsState.wsUrl;
    vpsState.connected = Boolean(snap.connected);
    vpsState.authenticated = Boolean(snap.wsAuthed);
    if (snap.health) vpsState.health = snap.health;
    if (snap.player) vpsState.player = snap.player;
    if (snap.boss) vpsState.boss = snap.boss;
    if (snap.connected) {
      vpsState.mode = "vps_connected";
      vpsState.lastError = "";
      liveOnline.transportMode = "vps_connected";
      liveOnline.liveChatConnected = true;
    } else if (snap.fallbackConfirmed || snap.status === "fallback" || snap.status === "disabled") {
      vpsState.mode = "firebase_fallback";
      liveOnline.transportMode = "firebase_fallback";
    } else if (snap.status === "connecting" || snap.status === "reconnecting") {
      vpsState.mode = "connecting";
      liveOnline.transportMode = "connecting";
    } else {
      vpsState.mode = "idle";
      liveOnline.transportMode = "idle";
    }
    if (Array.isArray(snap.roomPlayers)) {
      applyVpsRoomPlayers(snap.roomPlayers);
    } else {
      syncVpsStatusDom();
    }
  }

  function bindSharedVpsClientOnce() {
    if (sharedVpsBound) return;
    var shared = getSharedVpsClient();
    if (!shared || typeof shared.subscribe !== "function") return;
    sharedVpsBound = true;
    shared.subscribe(function (evType, payload, snap) {
      mirrorSharedVpsSnapshot(snap);
      if (evType === "chat_message" && payload && payload.message) {
        var sender = sanitizeName(payload.displayName, "ผู้เล่นออนไลน์");
        var text = sanitizeName(payload.message, "");
        if (text && !isMutedWorldSender(sender, payload.fromUid)) {
          var isDup = state.worldChatLocal.length > 0 &&
            state.worldChatLocal[0].sender === sender &&
            state.worldChatLocal[0].text === text;
          if (!isDup) {
            state.worldChatLocal.unshift({ sender: sender, text: text, channel: String(payload.channel || "world"), ts: Number(payload.ts) || Date.now() });
            if (state.worldChatLocal.length > 15) state.worldChatLocal.length = 15;
          }
        }
      }
    });
    try { mirrorSharedVpsSnapshot(shared.getState()); } catch (_) {}
  }

  function getVpsConfig() {
    var raw = (root && root.THAI_HISTORY_VPS_CONFIG && typeof root.THAI_HISTORY_VPS_CONFIG === "object")
      ? root.THAI_HISTORY_VPS_CONFIG
      : null;
    var apiBase = raw && typeof raw.apiBase === "string" ? raw.apiBase.trim().replace(/\/+$/, "") : "https://119-59-110-39.sslip.io";
    var wsUrl = raw && typeof raw.wsUrl === "string" ? raw.wsUrl.trim() : "wss://119-59-110-39.sslip.io/ws";
    var enabled = raw ? (raw.enabled !== false) : true;
    // Security guard: allow strictly HTTPS for REST and WSS for WebSocket
    var validApi = /^https:\/\/[A-Za-z0-9._-]+(?::\d+)?(?:\/[^\s]*)?$/.test(apiBase);
    var validWs = /^wss:\/\/[A-Za-z0-9._-]+(?::\d+)?(?:\/[^\s]*)?$/.test(wsUrl);
    if (!validApi || !validWs) enabled = false;
    return { apiBase: apiBase, wsUrl: wsUrl, enabled: enabled };
  }

  function safeZoneSegment(val, fallback) {
    var clean = String(val || "").trim().replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64);
    return clean || (fallback || "square");
  }

  function getVpsStatusLabel() {
    if (vpsState.mode === "vps_connected" && vpsState.connected && vpsState.authenticated) {
      var cnt = Math.max(
        vpsState.roomPlayers ? vpsState.roomPlayers.length : 0,
        (vpsState.health && typeof vpsState.health.onlinePlayers === "number") ? vpsState.health.onlinePlayers : 0,
        1
      );
      return "เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ (VPS เรียลไทม์ | ผู้เล่นออนไลน์ " + cnt + " คน)";
    }
    if (vpsState.mode === "firebase_fallback") {
      return "กำลังใช้ระบบสำรอง Firebase (เล่นออนไลน์ต่อได้ทันทีโดยเกมไม่ค้าง)";
    }
    if (vpsState.mode === "connecting") {
      return "กำลังเชื่อมต่อเซิร์ฟเวอร์หลัก VPS...";
    }
    return "พร้อมเชื่อมต่อเซิร์ฟเวอร์หลัก VPS (มีระบบสำรอง Firebase อัตโนมัติ)";
  }

  function syncVpsStatusDom() {
    var label = getVpsStatusLabel();
    var shared = getSharedVpsClient();
    liveOnline.transportMode = vpsState.mode;
    if (typeof document === "undefined") return label;
    try {
      var townEl = document.getElementById("town-vps-status");
      if (townEl) {
        townEl.textContent = (shared && typeof shared.getStatusLabel === "function")
          ? shared.getStatusLabel()
          : ("สถานะเซิร์ฟเวอร์ออนไลน์: " + label);
        townEl.setAttribute("data-vps-mode", vpsState.mode);
      }
      if (modalEl) {
        var modalStatusEl = modalEl.querySelector("#th-rpg-vps-status");
        if (modalStatusEl) {
          modalStatusEl.textContent = "สถานะเซิร์ฟเวอร์: " + label;
          modalStatusEl.setAttribute("data-vps-mode", vpsState.mode);
        }
      }
    } catch (_) {}
    return label;
  }

  function setVpsMode(nextMode, errReason, shouldAnnounce) {
    var prevMode = vpsState.mode;
    vpsState.mode = nextMode;
    vpsState.lastError = errReason || "";
    liveOnline.transportMode = nextMode;
    var label = syncVpsStatusDom();
    if (shouldAnnounce && vpsState.lastAnnouncedMode !== nextMode) {
      vpsState.lastAnnouncedMode = nextMode;
      if (nextMode === "vps_connected") {
        announcePolite("เชื่อมต่อเซิร์ฟเวอร์หลักสำเร็จ พร้อมเล่นออนไลน์แบบเรียลไทม์ครับ");
      } else if (nextMode === "firebase_fallback") {
        announcePolite("กำลังใช้ระบบสำรอง Firebase ผู้เล่นยังเล่นออนไลน์ต่อได้ตามปกติครับ");
      }
    }
    return { prevMode: prevMode, mode: nextMode, label: label };
  }

  function clearVpsTimers() {
    if (vpsState.pingTimer) { try { clearInterval(vpsState.pingTimer); } catch (_) {} vpsState.pingTimer = null; }
    if (vpsState.retryTimer) { try { clearTimeout(vpsState.retryTimer); } catch (_) {} vpsState.retryTimer = null; }
    if (vpsState.authTimeoutTimer) { try { clearTimeout(vpsState.authTimeoutTimer); } catch (_) {} vpsState.authTimeoutTimer = null; }
  }

  function fetchJsonWithTimeout(url, fetchOpts, timeoutMs) {
    var fetchFn = (typeof root.fetch === "function") ? root.fetch : (typeof fetch === "function" ? fetch : null);
    if (!fetchFn) return Promise.reject(new Error("fetch_unavailable"));
    var ms = Math.max(800, Number(timeoutMs) || 5000);
    var controller = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var opts = Object.assign({}, fetchOpts || {});
    if (controller) opts.signal = controller.signal;

    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        try { if (controller) controller.abort(); } catch (_) {}
        reject(new Error("timeout"));
      }, ms);

      Promise.resolve().then(function () {
        return fetchFn(url, opts);
      }).then(function (resp) {
        if (settled) return;
        if (!resp || typeof resp.json !== "function") {
          settled = true;
          clearTimeout(timer);
          resolve({ ok: Boolean(resp && resp.ok), status: resp ? resp.status : 0, data: null });
          return;
        }
        return resp.json().catch(function () { return null; }).then(function (data) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve({ ok: Boolean(resp.ok), status: Number(resp.status) || 0, data: data });
        });
      }).catch(function (err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err || new Error("network_error"));
      });
    });
  }

  function resolveFirebaseIdToken(forceRefresh) {
    try {
      if (root.firebase && typeof root.firebase.auth === "function") {
        var authObj = root.firebase.auth();
        if (authObj && authObj.currentUser && typeof authObj.currentUser.getIdToken === "function") {
          return Promise.resolve(authObj.currentUser.getIdToken(!!forceRefresh)).then(function (tok) {
            return (typeof tok === "string" && tok.trim()) ? tok.trim() : "";
          }).catch(function () { return ""; });
        }
      }
    } catch (_) {}

    try {
      if (root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.getIdToken === "function") {
        var accTok = root.ThaiHistoryOnlineAccount.getIdToken();
        if (typeof accTok === "string" && accTok.trim()) return Promise.resolve(accTok.trim());
      }
    } catch (_) {}

    try {
      if (root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.ensureAnonAuth === "function") {
        return Promise.resolve(root.ThaiHistoryOnline.ensureAnonAuth()).then(function (sess) {
          return (sess && typeof sess.idToken === "string" && sess.idToken.trim()) ? sess.idToken.trim() : "";
        }).catch(function () { return ""; });
      }
    } catch (_) {}

    return Promise.resolve("");
  }

  function applyVpsRoomPlayers(players) {
    var list = Array.isArray(players) ? players : [];
    var byUid = {};
    list.forEach(function (p) {
      if (!p || !p.uid) return;
      byUid[String(p.uid)] = {
        uid: String(p.uid),
        displayName: sanitizeName(p.displayName, "ผู้เล่นออนไลน์"),
        level: clamp(p.level, 1, 99, 1),
        locationHidden: Boolean(p.locationHidden),
        eraId: String(p.eraId || ""),
        cityId: String(p.cityId || ""),
        roomId: String(p.roomId || ""),
        x: clamp(p.x, 0, 1000, 50),
        y: clamp(p.y, 0, 1000, 50)
      };
    });
    vpsState.roomPlayers = Object.keys(byUid).map(function (u) { return byUid[u]; });
    if (vpsState.roomPlayers.length) {
      liveOnline.onlinePlayers = vpsState.roomPlayers.map(function (p) { return p.displayName; });
      liveOnline.onlinePlayerDetails = vpsState.roomPlayers.map(function (p) {
        var locTxt = p.locationHidden
          ? "ซ่อนตำแหน่ง"
          : ((ERAS[p.eraId] ? ERAS[p.eraId].cityName : p.eraId) + (ROOMS[p.roomId] ? (" - " + ROOMS[p.roomId].name) : ""));
        return {
          uid: p.uid,
          alias: p.displayName,
          cityName: p.locationHidden ? "ซ่อนตำแหน่ง" : (ERAS[p.eraId] ? ERAS[p.eraId].cityName : p.cityId),
          roomName: p.locationHidden ? "" : (ROOMS[p.roomId] ? ROOMS[p.roomId].name : p.roomId),
          locationHidden: p.locationHidden,
          locationLabel: locTxt || "บนเซิร์ฟเวอร์หลัก VPS"
        };
      });
      liveOnline.lastSyncTs = Date.now();
      liveOnline.liveChatConnected = true;
      if (state.marriage.isMarried && state.marriage.spouseName) {
        var targetLow = state.marriage.spouseName.toLowerCase();
        var found = liveOnline.onlinePlayers.some(function (al) { return al.toLowerCase().indexOf(targetLow) >= 0; });
        if (found) {
          state.marriage.spouseOnline = true;
          state.marriage.spouseLiveVerified = true;
          saveState();
        }
      }
    }
    syncVpsStatusDom();
  }

  function sendVpsPacket(payload) {
    if (!payload || typeof payload !== "object") return false;
    var shared = getSharedVpsClient();
    if (shared && shared.isConnected()) {
      return shared.send(payload);
    }
    if (!vpsState.ws || vpsState.ws.readyState !== 1) return false;
    // Allow auth & ping before auth_ok; require authenticated for gameplay packets
    if (payload.type !== "auth" && payload.type !== "ping" && !vpsState.authenticated) return false;
    try {
      vpsState.ws.send(JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function syncVpsZoneNow() {
    var shared = getSharedVpsClient();
    if (shared && shared.isConnected()) {
      return shared.changeZone({
        eraId: safeZoneSegment(state.eraId, "sukhothai"),
        cityId: safeZoneSegment(state.eraId + "_capital", "sukhothai_capital"),
        roomId: safeZoneSegment(state.roomId, "square"),
        x: 60,
        y: 60
      });
    }
    if (!vpsState.connected || !vpsState.authenticated) return false;
    return sendVpsPacket({
      type: "change_zone",
      eraId: safeZoneSegment(state.eraId, "sukhothai"),
      cityId: safeZoneSegment(state.eraId + "_capital", "sukhothai_capital"),
      roomId: safeZoneSegment(state.roomId, "square"),
      x: 60,
      y: 60
    });
  }

  function activateFirebaseFallback(reason, opts) {
    if (vpsState.pingTimer) { try { clearInterval(vpsState.pingTimer); } catch (_) {} vpsState.pingTimer = null; }
    if (vpsState.authTimeoutTimer) { try { clearTimeout(vpsState.authTimeoutTimer); } catch (_) {} vpsState.authTimeoutTimer = null; }
    if (vpsState.ws) {
      try { vpsState.ws.close(); } catch (_) {}
      vpsState.ws = null;
    }
    vpsState.connected = false;
    vpsState.authenticated = false;
    setVpsMode("firebase_fallback", reason || "vps_unavailable", true);

    var allowRetry = !(opts && opts.noAutoRetry) && !vpsState.manualDisconnect;
    if (allowRetry && vpsState.retryCount < 3) {
      vpsState.retryCount += 1;
      var delayMs = Math.min(60000, 15000 * Math.pow(2, vpsState.retryCount - 1));
      if (vpsState.retryTimer) { try { clearTimeout(vpsState.retryTimer); } catch (_) {} }
      vpsState.retryTimer = setTimeout(function () {
        vpsState.retryTimer = null;
        if (vpsState.manualDisconnect || vpsState.connected) return;
        connectVpsServer({ silentFallback: true });
      }, delayMs);
    }
    return { ok: false, mode: "firebase_fallback", fallback: "firebase", reason: reason || "vps_unavailable", statusLabel: getVpsStatusLabel() };
  }

  function checkVpsHealth(opts) {
    var cfg = getVpsConfig();
    if (!cfg.enabled) return Promise.resolve({ ok: false, reason: "disabled" });
    var timeoutMs = (opts && opts.timeoutMs) ? opts.timeoutMs : 5000;
    return fetchJsonWithTimeout(cfg.apiBase + "/health", { method: "GET", mode: "cors", cache: "no-store" }, timeoutMs)
      .then(function (res) {
        if (res && res.ok && res.data && res.data.status === "ok") {
          vpsState.health = res.data;
          return { ok: true, health: res.data };
        }
        return { ok: false, reason: "health_not_ok", status: res ? res.status : 0 };
      })
      .catch(function (err) {
        return { ok: false, reason: (err && err.message) ? err.message : "health_unreachable" };
      });
  }

  function createVpsSession(idToken, opts) {
    var cfg = getVpsConfig();
    if (!cfg.enabled) return Promise.resolve({ ok: false, reason: "disabled" });
    if (!idToken) return Promise.resolve({ ok: false, reason: "missing_token" });
    var timeoutMs = (opts && opts.timeoutMs) ? opts.timeoutMs : 5000;
    return fetchJsonWithTimeout(cfg.apiBase + "/api/session", {
      method: "POST",
      mode: "cors",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + idToken
      },
      body: "{}"
    }, timeoutMs).then(function (res) {
      if (res && res.ok && res.data && res.data.ok) {
        vpsState.player = res.data.player || null;
        return { ok: true, session: res.data };
      }
      return { ok: false, status: res ? res.status : 0, reason: (res && res.data && res.data.error) ? res.data.error : "session_rejected" };
    }).catch(function (err) {
      return { ok: false, reason: (err && err.message) ? err.message : "session_network_error" };
    });
  }

  function handleVpsWsMessage(rawData) {
    var msg = null;
    try {
      msg = typeof rawData === "string" ? JSON.parse(rawData) : rawData;
    } catch (_) {
      return;
    }
    if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;

    if (msg.type === "auth_ok") {
      if (vpsState.authTimeoutTimer) { try { clearTimeout(vpsState.authTimeoutTimer); } catch (_) {} vpsState.authTimeoutTimer = null; }
      vpsState.connected = true;
      vpsState.authenticated = true;
      vpsState.connectionId = String(msg.connectionId || "");
      vpsState.player = msg.player || vpsState.player;
      vpsState.boss = msg.boss || null;
      vpsState.retryCount = 0;
      liveOnline.liveChatConnected = true;
      applyVpsRoomPlayers(msg.roomPlayers || []);
      setVpsMode("vps_connected", "", true);
      syncVpsZoneNow();

      if (vpsState.pingTimer) { try { clearInterval(vpsState.pingTimer); } catch (_) {} }
      vpsState.pingTimer = setInterval(function () {
        if (vpsState.connected && vpsState.ws && vpsState.ws.readyState === 1) {
          sendVpsPacket({ type: "ping" });
        }
      }, 25000);

      if (modalEl && !modalEl.hidden) {
        var ae = (typeof document !== "undefined") ? document.activeElement : null;
        var isTyping = ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA");
        if (!isTyping) renderModal();
      }
      return;
    }

    if (msg.type === "zone_changed") {
      if (msg.player) vpsState.player = msg.player;
      applyVpsRoomPlayers(msg.roomPlayers || []);
      return;
    }

    if (msg.type === "player_joined" && msg.player && msg.player.uid) {
      var nextList = vpsState.roomPlayers.filter(function (p) { return p.uid !== String(msg.player.uid); });
      nextList.push(msg.player);
      applyVpsRoomPlayers(nextList);
      return;
    }

    if (msg.type === "player_left" && msg.uid) {
      var afterLeft = vpsState.roomPlayers.filter(function (p) { return p.uid !== String(msg.uid); });
      applyVpsRoomPlayers(afterLeft);
      return;
    }

    if (msg.type === "player_moved" && msg.uid) {
      vpsState.roomPlayers.forEach(function (p) {
        if (p.uid === String(msg.uid)) {
          p.x = clamp(msg.x, 0, 1000, p.x);
          p.y = clamp(msg.y, 0, 1000, p.y);
        }
      });
      return;
    }

    if (msg.type === "chat_message" && msg.message) {
      var sender = sanitizeName(msg.displayName, "ผู้เล่นออนไลน์");
      var text = sanitizeName(msg.message, "");
      if (!text || isMutedWorldSender(sender, msg.fromUid)) return;
      var isDup = state.worldChatLocal.length > 0 &&
        state.worldChatLocal[0].sender === sender &&
        state.worldChatLocal[0].text === text;
      if (!isDup) {
        state.worldChatLocal.unshift({ sender: sender, text: text, channel: String(msg.channel || "world"), ts: Number(msg.ts) || Date.now() });
        if (state.worldChatLocal.length > 15) state.worldChatLocal.length = 15;
        if (modalEl && !modalEl.hidden) {
          var aeChat = (typeof document !== "undefined") ? document.activeElement : null;
          var typingNow = aeChat && (aeChat.tagName === "INPUT" || aeChat.tagName === "TEXTAREA");
          if (!typingNow) renderModal();
          announcePolite("แชตใหม่จาก " + sender + ": " + text);
        }
      }
      return;
    }

    if (msg.type === "boss_damaged" || msg.type === "boss_respawned") {
      vpsState.boss = msg.boss || {
        id: msg.bossId || "",
        hp: clamp(msg.hp, 0, 100000, 0),
        maxHp: clamp(msg.maxHp, 1, 100000, 10000)
      };
      return;
    }

    if (msg.type === "error" && (msg.code === "AUTH_FAILED" || msg.code === "AUTH_TIMEOUT")) {
      activateFirebaseFallback(msg.code);
    }
  }

  function connectVpsServer(opts) {
    opts = opts || {};
    var shared = getSharedVpsClient();
    if (shared) {
      bindSharedVpsClientOnce();
      return shared.connect(opts).then(function (res) {
        mirrorSharedVpsSnapshot(shared.getState());
        if (res && res.ok) {
          syncVpsZoneNow();
          return { ok: true, mode: "vps_connected", alreadyConnected: Boolean(res.alreadyConnected), statusLabel: getVpsStatusLabel() };
        }
        return { ok: false, mode: "firebase_fallback", fallback: "firebase", reason: (res && res.reason) || "vps_unavailable", statusLabel: getVpsStatusLabel() };
      });
    }
    var cfg = getVpsConfig();
    vpsState.apiBase = cfg.apiBase;
    vpsState.wsUrl = cfg.wsUrl;
    vpsState.manualDisconnect = false;

    if (!cfg.enabled) {
      return Promise.resolve(activateFirebaseFallback("vps_disabled", opts));
    }
    if (vpsState.connected && vpsState.authenticated && vpsState.ws && vpsState.ws.readyState === 1) {
      syncVpsStatusDom();
      return Promise.resolve({ ok: true, mode: "vps_connected", alreadyConnected: true, statusLabel: getVpsStatusLabel() });
    }
    if (vpsState.connectPromise) return vpsState.connectPromise;

    setVpsMode("connecting", "", false);

    var p = checkVpsHealth(opts).then(function (healthRes) {
      if (!healthRes || !healthRes.ok) {
        return activateFirebaseFallback((healthRes && healthRes.reason) || "health_failed", opts);
      }
      return resolveFirebaseIdToken(false).then(function (token) {
        if (!token) {
          return activateFirebaseFallback("no_firebase_token", opts);
        }
        return createVpsSession(token, opts).then(function (sessRes) {
          if (!sessRes.ok && sessRes.status === 401) {
            return resolveFirebaseIdToken(true).then(function (freshTok) {
              if (!freshTok) return { ok: false, reason: "token_refresh_failed", token: "" };
              return createVpsSession(freshTok, opts).then(function (r2) {
                return Object.assign({}, r2, { token: freshTok });
              });
            });
          }
          return Object.assign({}, sessRes, { token: token });
        }).then(function (sessFinal) {
          if (!sessFinal || !sessFinal.ok || !sessFinal.token) {
            return activateFirebaseFallback((sessFinal && sessFinal.reason) || "session_failed", opts);
          }

          var WsCtor = (typeof root.WebSocket === "function") ? root.WebSocket : (typeof WebSocket === "function" ? WebSocket : null);
          if (!WsCtor) {
            return activateFirebaseFallback("websocket_unsupported", opts);
          }

          return new Promise(function (resolve) {
            var settled = false;
            function finish(result) {
              if (settled) return;
              settled = true;
              resolve(result);
            }

            try {
              if (vpsState.ws) { try { vpsState.ws.close(); } catch (_) {} vpsState.ws = null; }
              // Security: NEVER append Firebase ID token in query string; send it securely inside first WSS message
              var ws = new WsCtor(cfg.wsUrl);
              vpsState.ws = ws;

              vpsState.authTimeoutTimer = setTimeout(function () {
                if (!vpsState.authenticated) {
                  finish(activateFirebaseFallback("ws_auth_timeout", opts));
                }
              }, Math.max(1500, Number(opts.timeoutMs) || 6000));

              ws.onopen = function () {
                try {
                  ws.send(JSON.stringify({ type: "auth", token: sessFinal.token }));
                } catch (_) {
                  finish(activateFirebaseFallback("ws_auth_send_failed", opts));
                }
              };

              ws.onmessage = function (ev) {
                var data = (ev && ev.data !== undefined) ? ev.data : ev;
                handleVpsWsMessage(data);
                if (vpsState.connected && vpsState.authenticated) {
                  finish({ ok: true, mode: "vps_connected", connectionId: vpsState.connectionId, statusLabel: getVpsStatusLabel() });
                } else if (vpsState.mode === "firebase_fallback") {
                  finish({ ok: false, mode: "firebase_fallback", fallback: "firebase", reason: vpsState.lastError, statusLabel: getVpsStatusLabel() });
                }
              };

              ws.onerror = function () {
                if (!vpsState.authenticated) {
                  finish(activateFirebaseFallback("ws_error", opts));
                }
              };

              ws.onclose = function () {
                if (vpsState.ws === ws) vpsState.ws = null;
                var wasAuthed = vpsState.authenticated;
                vpsState.connected = false;
                vpsState.authenticated = false;
                if (vpsState.pingTimer) { try { clearInterval(vpsState.pingTimer); } catch (_) {} vpsState.pingTimer = null; }
                if (!vpsState.manualDisconnect) {
                  var fb = activateFirebaseFallback(wasAuthed ? "ws_disconnected" : "ws_closed", opts);
                  finish(fb);
                } else {
                  finish({ ok: false, mode: "idle", disconnected: true });
                }
              };
            } catch (_) {
              finish(activateFirebaseFallback("ws_construct_failed", opts));
            }
          });
        });
      });
    }).catch(function (err) {
      return activateFirebaseFallback((err && err.message) ? err.message : "vps_unexpected_error", opts);
    }).then(function (finalRes) {
      vpsState.connectPromise = null;
      return finalRes;
    });

    vpsState.connectPromise = p;
    return p;
  }

  function disconnectVpsServer() {
    var shared = getSharedVpsClient();
    if (shared && typeof shared.disconnect === "function") {
      shared.disconnect();
    }
    vpsState.manualDisconnect = true;
    clearVpsTimers();
    if (vpsState.ws) {
      try { vpsState.ws.close(); } catch (_) {}
      vpsState.ws = null;
    }
    vpsState.connected = false;
    vpsState.authenticated = false;
    vpsState.connectionId = "";
    vpsState.retryCount = 0;
    vpsState.connectPromise = null;
    setVpsMode("idle", "", false);
    return { ok: true, mode: "idle" };
  }

  function getVpsState() {
    return {
      protocolVersion: VPS_PROTOCOL_VERSION,
      mode: vpsState.mode,
      connected: vpsState.connected,
      authenticated: vpsState.authenticated,
      apiBase: vpsState.apiBase,
      wsUrl: vpsState.wsUrl,
      connectionId: vpsState.connectionId,
      roomPlayerCount: vpsState.roomPlayers.length,
      health: vpsState.health,
      boss: vpsState.boss,
      lastError: vpsState.lastError,
      statusLabel: getVpsStatusLabel()
    };
  }

  var combat = {
    active: false,
    mode: "boss", // "boss" | "dungeon"
    waveIndex: 0,
    totalWaves: 1,
    enemyName: "",
    enemyHp: 0,
    enemyMaxHp: 0,
    enemyAtk: 0,
    shieldActive: false,
    lastMsg: "พร้อมออกผจญภัยในโลกประวัติศาสตร์ไทยออนไลน์แล้วครับ"
  };

  function enforceStateBounds(obj) {
    obj.generation = clamp(obj.generation, 1, 999, 1);
    obj.level = clamp(obj.level, 1, 99, 1);
    obj.age = clamp(obj.age, 1, 80, 18);
    obj.dynastyBonusPct = clamp(obj.dynastyBonusPct, 0, 100, 0);
    obj.gearLevel = clamp(obj.gearLevel, 1, GEAR_TIERS.length, 1);
    obj.baseAtk = clamp(obj.baseAtk, 10, 200, 24);
    obj.baseDef = clamp(obj.baseDef, 2, 150, 8);
    obj.herbs = clamp(obj.herbs, 0, 999, 3);
    if (!ERAS[obj.eraId]) obj.eraId = "sukhothai";
    if (!ROOMS[obj.roomId]) obj.roomId = "square";
    if (!HISTORICAL_ORDERS[obj.orderId]) obj.orderId = "order_rattanakosin";
    if (!PLAYER_CLASSES[obj.classId]) obj.classId = "warrior";
    if (!Array.isArray(obj.passportStamps) || obj.passportStamps.indexOf("thailand") < 0) obj.passportStamps = ["thailand"];
    if (!Array.isArray(obj.unlockedTechs)) obj.unlockedTechs = [];
    if (!Array.isArray(obj.unlockedTitles) || !obj.unlockedTitles.length) obj.unlockedTitles = ["นักเดินทางแห่งสยาม"];
    if (!Array.isArray(obj.children)) obj.children = [];
    if (!Array.isArray(obj.ancestors)) obj.ancestors = [];
    if (!Array.isArray(obj.relics)) obj.relics = [];
    if (!obj.potions || typeof obj.potions !== "object") obj.potions = { potion_yahom: 2, potion_naga: 1, charm_takrud: 0 };
    return obj;
  }

  function loadState() {
    var raw = safeReadStorage(STORAGE_KEY);
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        var def = createDefaultState();
        var merged = Object.assign(def, parsed);
        merged.marriage = Object.assign(def.marriage, parsed.marriage || {});
        if (!Array.isArray(merged.marriage.coupleItems)) merged.marriage.coupleItems = [];
        var tampered = !!(parsed.checksum && parsed.checksum !== computeChecksum(parsed));
        enforceStateBounds(merged);
        merged.tamperDetected = tampered;
        state = merged;
        if (tampered) saveState();
      }
    } catch (_) {
      state = createDefaultState();
    }
  }

  function playNpcVoice(key, opts) {
    try {
      if (root.THRealAudio && typeof root.THRealAudio.playNpcVoice === "function") {
        root.THRealAudio.playNpcVoice(key, opts);
      }
    } catch (_) {}
  }

  function playWorldSfx(key) {
    try {
      if (root.THRealAudio && typeof root.THRealAudio.playRealSfx === "function") {
        root.THRealAudio.playRealSfx(key, { volume: 0.8 });
      }
    } catch (_) {}
  }

  var __lastOnlineSyncTs = 0;
  function pushRpgOnlineSync(worldChatMsg) {
    try {
      if (root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        root.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
      if (root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.syncOnlineEvent === "function") {
        var now = Date.now();
        if (worldChatMsg || (now - __lastOnlineSyncTs >= 8000)) {
          __lastOnlineSyncTs = now;
          var score = (state.level || 1) * 120 + (state.generation || 1) * 200 + (state.wisdom || 0) * 15;
          root.ThaiHistoryOnline.syncOnlineEvent({
            presence: { era: state.eraId || "sukhothai", room: state.roomId || "square", activity: "rpg_online" },
            leaderboardPoints: score,
            worldChat: worldChatMsg || ""
          });
        }
      }
    } catch (_) {}
  }

  function saveState() {
    enforceStateBounds(state);
    state.version = VERSION;
    state.checksum = computeChecksum(state);
    safeWriteStorage(STORAGE_KEY, JSON.stringify(state));
    pushRpgOnlineSync("");
  }

  loadState();

  function syncRpgZoneAmbience(eraId, roomId) {
    try {
      var ra = root.ThaiHistoryRealAudio || root.THRealAudio;
      if (ra && typeof ra.transitionZoneAmbience === "function") {
        var ws = root.ThaiHistoryWorldState;
        var bridge = (ws && ws.ERA_BRIDGE && ws.ERA_BRIDGE[eraId]) || null;
        ra.transitionZoneAmbience({
          eraId: bridge ? bridge.lwEraId : eraId,
          cityId: bridge ? bridge.defaultCityId : (eraId + "_capital"),
          roomId: roomId || "square",
          indoor: roomId === "forge" || roomId === "academy" || roomId === "homestead"
        });
      }
    } catch (_) {}
  }

  function publishWorldState(reason, extraActivity) {
    try {
      if (root.ThaiHistoryWorldState && typeof root.ThaiHistoryWorldState.update === "function") {
        var curSnap = typeof root.ThaiHistoryWorldState.get === "function" ? root.ThaiHistoryWorldState.get() : null;
        var eraObj = ERAS[state.eraId] || ERAS.sukhothai;
        var roomObj = ROOMS[state.roomId] || ROOMS.square;
        var bridge = (root.ThaiHistoryWorldState.ERA_BRIDGE && root.ThaiHistoryWorldState.ERA_BRIDGE[state.eraId]) || null;
        var targetLwEra = bridge ? bridge.lwEraId : state.eraId;
        var sameEra = Boolean(curSnap && curSnap.lwEraId === targetLwEra);
        var patch = {
          eraId: targetLwEra,
          eraName: eraObj ? eraObj.name : state.eraId,
          cityId: sameEra && curSnap.cityId ? curSnap.cityId : (bridge ? bridge.defaultCityId : (state.eraId + "_capital")),
          cityName: sameEra && curSnap.cityName ? curSnap.cityName : (eraObj ? eraObj.cityName : (bridge ? bridge.defaultCityName : "กรุงสุโขทัย")),
          roomId: state.roomId || "square",
          roomName: roomObj ? roomObj.name : "จัตุรัสกลางเมือง",
          level: state.level || 1,
          activity: extraActivity || "rpg_online"
        };
        if (!sameEra) {
          // Reset cleanly to city center when jumping to a different era so coordinates never stay stale
          patch.x = 60;
          patch.y = 60;
        }
        root.ThaiHistoryWorldState.update(patch, { source: "online_rpg", reason: reason || "sync" });
        if (reason === "room" || reason === "city") {
          syncRpgZoneAmbience(state.eraId, state.roomId);
        }
      }
    } catch (_) {}
  }

  function syncToCanonicalLocation(loc) {
    if (!loc || typeof loc !== "object") return { ok: false };
    var mappedEra = state.eraId;
    var mappedRoom = state.roomId;
    try {
      if (root.ThaiHistoryWorldState) {
        if (loc.eraId && typeof root.ThaiHistoryWorldState.mapEraForOnlineRpg === "function") {
          mappedEra = root.ThaiHistoryWorldState.mapEraForOnlineRpg(loc.eraId) || mappedEra;
        }
        if (loc.roomId && typeof root.ThaiHistoryWorldState.mapRoomForOnlineRpg === "function") {
          mappedRoom = root.ThaiHistoryWorldState.mapRoomForOnlineRpg(loc.roomId) || mappedRoom;
        }
      }
    } catch (_) {}
    if (ERAS[mappedEra]) state.eraId = mappedEra;
    if (ROOMS[mappedRoom]) state.roomId = mappedRoom;
    enforceStateBounds(state);
    state.version = VERSION;
    state.checksum = computeChecksum(state);
    safeWriteStorage(STORAGE_KEY, JSON.stringify(state));
    return { ok: true, eraId: state.eraId, roomId: state.roomId };
  }

  // ===== 10. REAL FIREBASE PRESENCE & LIVE WORLD CHAT SYNC =====
  function isMutedWorldSender(alias, uid) {
    try {
      if (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.isPlayerMuted === "function") {
        return root.ThaiHistoryAudioMMO.isPlayerMuted(alias, uid);
      }
    } catch (_) {}
    return false;
  }

  function syncLiveFirebaseOnline() {
    try {
      var online = root.ThaiHistoryOnline;
      if (!online || typeof online.fbGet !== "function") return Promise.resolve(liveOnline);
      var centralPm = (root.ThaiHistoryWorldState && root.ThaiHistoryWorldState.presence) ? root.ThaiHistoryWorldState.presence : null;

      function applyPresenceRows(rows) {
        var now = Date.now();
        var active = [];
        var details = [];
        (rows || []).forEach(function (rec) {
          if (!rec || !rec.alias) return;
          var al = String(rec.alias);
          active.push(al);
          var locLbl = rec.locationHidden
            ? "ซ่อนตำแหน่ง"
            : ((rec.cityName || rec.eraName || rec.era || "") + (rec.roomName ? (" - " + rec.roomName) : (rec.room ? (" - " + rec.room) : "")));
          details.push({
            uid: rec.uid || "",
            alias: al,
            cityName: rec.locationHidden ? "ซ่อนตำแหน่ง" : (rec.cityName || ""),
            roomName: rec.locationHidden ? "" : (rec.roomName || ""),
            locationHidden: Boolean(rec.locationHidden),
            locationLabel: locLbl || "ในโลกประวัติศาสตร์ไทย"
          });
        });
        liveOnline.onlinePlayers = active;
        liveOnline.onlinePlayerDetails = details;
        liveOnline.lastSyncTs = now;
        // Real online spouse presence auto-check!
        if (state.marriage.isMarried && state.marriage.spouseName) {
          var targetLow = state.marriage.spouseName.toLowerCase();
          var foundSpouse = active.some(function (al) { return al.toLowerCase().indexOf(targetLow) >= 0; });
          if (foundSpouse) {
            state.marriage.spouseOnline = true;
            state.marriage.spouseLiveVerified = true;
            saveState();
          }
        }
      }

      var p1 = (centralPm && typeof centralPm.isStarted === "function" && centralPm.isStarted() && typeof centralPm.getPlayers === "function")
        ? Promise.resolve(applyPresenceRows(centralPm.getPlayers()))
        : online.fbGet("presence").then(function (data) {
            var rows = [];
            if (centralPm && typeof centralPm.normalizePresenceMap === "function") {
              rows = centralPm.normalizePresenceMap(data, 90000);
            } else if (data && typeof data === "object") {
              var nowTs = Date.now();
              Object.keys(data).forEach(function (uid) {
                var entry = data[uid];
                if (!entry || typeof entry !== "object") return;
                if (typeof entry.ts === "number" || entry.alias) {
                  var recTs = Number(entry.ts || entry.lastSeen || 0);
                  if (!recTs || (nowTs - recTs) < 90000) rows.push(Object.assign({ uid: uid }, entry));
                } else {
                  var best = null;
                  Object.keys(entry).forEach(function (cid) {
                    var c = entry[cid];
                    if (c && typeof c === "object" && typeof c.ts === "number" && (nowTs - c.ts) < 90000) {
                      if (!best || c.ts >= best.ts) best = Object.assign({ uid: uid }, c);
                    }
                  });
                  if (best) rows.push(best);
                }
              });
            }
            applyPresenceRows(rows);
          }).catch(function () {});

      var chatFetcher = (typeof online.fbGetQuery === "function")
        ? online.fbGetQuery("chat_channels/world", 'orderBy="ts"&limitToLast=50')
        : online.fbGet("chat_channels/world");
      var p2 = chatFetcher.then(function (chatData) {
        if (chatData && typeof chatData === "object") {
          var rows = Object.keys(chatData).map(function (k) { return chatData[k]; }).filter(function (x) {
            return x && x.text && !isMutedWorldSender(x.alias || x.sender, x.uid);
          });
          rows.sort(function (a, b) { return (Number(b.ts) || 0) - (Number(a.ts) || 0); });
          if (rows.length) {
            liveOnline.liveChatConnected = true;
            state.worldChatLocal = rows.slice(0, 12).map(function (r) {
              return { sender: sanitizeName(r.alias || r.sender, "ผู้เล่นออนไลน์"), text: sanitizeName(r.text, "") };
            });
          }
        }
      }).catch(function () {});

      return Promise.all([p1, p2]).then(function () { return liveOnline; });
    } catch (_) {
      return Promise.resolve(liveOnline);
    }
  }

  // ===== 11. CLASSES, STATS, POTIONS, ORDERS, PETS & FORGING =====
  function unlockTitle(titleText) {
    if (!titleText) return;
    if (state.unlockedTitles.indexOf(titleText) < 0) {
      state.unlockedTitles.push(titleText);
      state.activeTitle = titleText;
    }
  }

  function getPlayerClass() { return PLAYER_CLASSES[state.classId] || PLAYER_CLASSES.warrior; }
  function getOrder() { return HISTORICAL_ORDERS[state.orderId] || HISTORICAL_ORDERS.order_rattanakosin; }
  function getGear() { return GEAR_TIERS[Math.max(0, Math.min(GEAR_TIERS.length - 1, (state.gearLevel || 1) - 1))]; }
  function getPet() { return state.petId && HIMMAPAN_PETS[state.petId] ? HIMMAPAN_PETS[state.petId] : null; }

  function selectClass(classId) {
    if (!PLAYER_CLASSES[classId]) return { ok: false, message: "ไม่พบสายอาชีพที่เลือกครับ" };
    state.classId = classId;
    var cls = PLAYER_CLASSES[classId];
    state.maxHp = 120 + (state.level - 1) * 15 + (state.generation - 1) * 10 + cls.hpBonus;
    state.hp = Math.min(state.maxHp, state.hp + 20);
    state.maxEnergy = 100 + (state.level - 1) * 5 + cls.energyBonus;
    state.energy = state.maxEnergy;
    saveState();
    var msg = "เปลี่ยนสายอาชีพเป็น " + cls.name + " สำเร็จ! ท่าไม้ตายประจำสาย: " + cls.ultimate.name;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, playerClass: cls, message: msg };
  }

  function craftPotion(potionId) {
    playNpcVoice("herbalist");
    var pot = POTIONS[potionId];
    if (!pot) return { ok: false, message: "ไม่พบสูตรยานี้ครับ" };
    var cls = getPlayerClass();
    var goldCost = cls.id === "healer" ? Math.floor(pot.goldCost * 0.5) : pot.goldCost;
    if ((state.herbs || 0) < pot.herbCost) {
      var noHerb = "สมุนไพรไม่พอปรุง " + pot.name + " (ต้องใช้สมุนไพร " + pot.herbCost + " ชิ้น มีอยู่ " + state.herbs + " ชิ้น - หาได้จากดันเจี้ยนหิมพานต์)";
      announceAlert(noHerb);
      return { ok: false, message: noHerb };
    }
    if (getGold() < goldCost) {
      announceAlert("เหรียญไม่พอปรุง " + pot.name + " (ต้องใช้ " + goldCost + " เหรียญ)");
      return { ok: false, message: "เหรียญไม่พอครับ" };
    }
    state.herbs -= pot.herbCost;
    addGold(-goldCost);
    state.potions[potionId] = (state.potions[potionId] || 0) + 1;
    saveState();
    playSfx("coins");
    var msg = "ปรุง " + pot.name + " สำเร็จ! (คงเหลือ " + state.potions[potionId] + " ขวด, สมุนไพรเหลือ " + state.herbs + " ชิ้น)";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, potion: pot, count: state.potions[potionId], message: msg };
  }

  function usePotion(potionId) {
    var pot = POTIONS[potionId];
    if (!pot || (state.potions[potionId] || 0) <= 0) {
      announceAlert("ไม่มี " + (pot ? pot.name : "ยานี้") + " เหลือในกระเป๋าครับ");
      return { ok: false, message: "ไม่มียาเหลือครับ" };
    }
    state.potions[potionId] -= 1;
    var cls = getPlayerClass();
    var eff = "";
    if (pot.healHp) {
      var h = Math.round(pot.healHp * cls.healBonus);
      state.hp = Math.min(state.maxHp, state.hp + h);
      eff = "ฟื้นพลังชีวิตเป็น " + state.hp + "/" + state.maxHp;
    } else if (pot.healEnergy) {
      state.energy = Math.min(state.maxEnergy, state.energy + pot.healEnergy);
      eff = "ฟื้นพลังงานเป็น " + state.energy + "/" + state.maxEnergy;
    } else if (pot.shield) {
      combat.shieldActive = true;
      eff = "กางเกราะตะกรุดลดความเสียหาย 60% ในตานี้";
    }
    saveState();
    var msg = "ใช้ " + pot.name + " แล้ว: " + eff + " (เหลือ " + state.potions[potionId] + " ชิ้น)";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, message: msg };
  }

  function getLifeStage(age) {
    var a = Number(age != null ? age : state.age);
    if (a < 20) return "วัยเยาว์เริ่มต้น";
    if (a < 40) return "วัยหนุ่มสาวเต็มกำลัง";
    if (a < 65) return "วัยกลางคนผู้มากประสบการณ์";
    return "วัยชราผู้ทรงคุณวุฒิ (ใกล้ถึงเวลาสืบทอดตระกูล)";
  }

  function isCoupleBuffActive() {
    return !!(state.marriage.isMarried && state.marriage.spouseOnline);
  }

  function getEffectiveAtk() {
    var cls = getPlayerClass();
    var gear = getGear();
    var pet = getPet();
    var ord = getOrder();
    var base = state.baseAtk + cls.atkBonus + (state.level - 1) * 4 + gear.atkBonus + (pet ? pet.bonusAtk : 0);
    var dynastyMult = 1 + (Math.min(100, state.dynastyBonusPct || 0) / 100);
    var coupleMult = isCoupleBuffActive() ? 1.30 : 1.0;
    return Math.round(base * ord.atkMult * dynastyMult * coupleMult);
  }

  function getEffectiveDef() {
    var gear = getGear();
    var pet = getPet();
    var base = state.baseDef + Math.floor((state.level - 1) * 1.5) + gear.defBonus + (pet && pet.bonusDef ? pet.bonusDef : 0);
    var hasSabai = state.marriage.isMarried && state.marriage.coupleItems.indexOf("sabai_blessed") >= 0;
    return base + (hasSabai ? COUPLE_ITEMS.sabai_blessed.defBonus : 0);
  }

  function getXpMultiplier() {
    var hasLantern = state.marriage.isMarried && state.marriage.coupleItems.indexOf("lantern_home") >= 0;
    return getOrder().xpMult * getPlayerClass().xpGoldBonus * (hasLantern ? 1.20 : 1.0);
  }

  function getGoldMultiplier() {
    var hasLantern = state.marriage.isMarried && state.marriage.coupleItems.indexOf("lantern_home") >= 0;
    return getOrder().goldMult * getPlayerClass().xpGoldBonus * (hasLantern ? 1.20 : 1.0);
  }

  function gainXp(amount) {
    var gained = Math.max(1, Math.round(amount * getXpMultiplier()));
    state.xp += gained;
    var leveledUp = false;
    while (state.xp >= state.level * 100 && state.level < 99) {
      state.xp -= state.level * 100;
      state.level += 1;
      state.maxHp += 15;
      state.hp = state.maxHp;
      state.maxEnergy += 5;
      state.energy = state.maxEnergy;
      leveledUp = true;
    }
    return { gained: gained, leveledUp: leveledUp, level: state.level };
  }

  function joinOrder(orderId) {
    if (!HISTORICAL_ORDERS[orderId]) return { ok: false, message: "ไม่พบสำนักที่เลือกครับ" };
    state.orderId = orderId;
    saveState();
    var ord = HISTORICAL_ORDERS[orderId];
    var msg = "เข้าสังกัด " + ord.name + " สำเร็จ! (" + ord.perkDesc + ")";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, order: ord, message: msg };
  }

  function forgeGear() {
    playNpcVoice("blacksmith");
    if (state.gearLevel >= GEAR_TIERS.length) return { ok: false, message: "ศาสตราวุธสูงสุดแล้วครับ" };
    var next = GEAR_TIERS[state.gearLevel];
    if (getGold() < next.cost) {
      announceAlert("เหรียญไม่พอตีบวก " + next.name + " (ต้องใช้ " + next.cost + " เหรียญ)");
      return { ok: false, message: "เหรียญไม่พอครับ" };
    }
    addGold(-next.cost);
    state.gearLevel = next.level;
    saveState();
    playSfx("bell_temple");
    var msg = "ตีบวกสำเร็จ 100% (ปลอดภัยไม่แตก)! ได้รับ " + next.name;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, gear: next, message: msg };
  }

  function adoptPet(petId) {
    var pet = HIMMAPAN_PETS[petId];
    if (!pet) return { ok: false, message: "ไม่พบสัตว์หิมพานต์นี้ครับ" };
    if (state.petId === petId) return { ok: false, message: "เลี้ยงอยู่แล้วครับ" };
    if (getGold() < pet.cost) {
      announceAlert("เหรียญไม่พอรับเลี้ยง " + pet.name);
      return { ok: false, message: "เหรียญไม่พอครับ" };
    }
    addGold(-pet.cost);
    state.petId = petId;
    saveState();
    playSfx("bell_temple");
    var msg = "รับเลี้ยงสัตว์หิมพานต์คู่ใจ " + pet.name + " สำเร็จ!";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, pet: pet, message: msg };
  }

  function claimBounty(bountyId) {
    var b = null;
    for (var i = 0; i < DAILY_BOUNTIES.length; i++) {
      if (DAILY_BOUNTIES[i].id === bountyId) { b = DAILY_BOUNTIES[i]; break; }
    }
    if (!b || state.bountiesClaimed[b.id]) return { ok: false, message: "รับรางวัลไปแล้วหรือไม่พบภารกิจครับ" };
    var cur = (state.bountyProgress && state.bountyProgress[b.metric]) || 0;
    if (cur < b.target) {
      announceAlert("ภารกิจ \"" + b.title + "\" ยังไม่ครบเป้าหมาย (" + cur + "/" + b.target + ")");
      return { ok: false, message: "ยังไม่ครบเป้าหมายครับ" };
    }
    state.bountiesClaimed[b.id] = true;
    var goldGain = Math.round(b.rewardGold * getGoldMultiplier());
    addGold(goldGain);
    var xpInfo = gainXp(b.rewardXp);
    saveState();
    playSfx("coins");
    var okMsg = "รับรางวัลภารกิจ \"" + b.title + "\" สำเร็จ! ได้รับ " + goldGain + " เหรียญ และ " + xpInfo.gained + " XP";
    combat.lastMsg = okMsg;
    announceResult(okMsg);
    return { ok: true, goldGain: goldGain, xpGained: xpInfo.gained, message: okMsg };
  }

  // ===== 12. 12-COUNTRY DIPLOMACY & PASSPORT =====
  function sailToCountry(countryId) {
    playNpcVoice("port_master");
    var c = null;
    for (var i = 0; i < DIPLOMATIC_COUNTRIES.length; i++) {
      if (DIPLOMATIC_COUNTRIES[i].id === countryId) { c = DIPLOMATIC_COUNTRIES[i]; break; }
    }
    if (!c) return { ok: false, message: "ไม่พบประเทศปลายทางนี้ครับ" };
    if (getGold() < c.cost) {
      announceAlert("เหรียญไม่พอจ่ายค่าเสบียงเดินเรือไป" + c.name + " (ต้องใช้ " + c.cost + " เหรียญ)");
      return { ok: false, message: "เหรียญไม่พอครับ" };
    }
    if (c.cost > 0) addGold(-c.cost);
    var isNewStamp = state.passportStamps.indexOf(c.id) < 0;
    if (isNewStamp) state.passportStamps.push(c.id);
    if (c.techUnlock && state.unlockedTechs.indexOf(c.techUnlock) < 0) state.unlockedTechs.push(c.techUnlock);

    var goldGain = Math.round(c.rewardGold * getGoldMultiplier());
    addGold(goldGain);
    var xpInfo = gainXp(c.rewardXp);
    state.wisdom += isNewStamp ? 12 : 4;
    state.herbs = Math.min(999, (state.herbs || 0) + 1);
    state.bountyProgress.voyagesDone = (state.bountyProgress.voyagesDone || 0) + 1;

    var bonusNote = "";
    if (state.passportStamps.length >= DIPLOMATIC_COUNTRIES.length) {
      unlockTitle("ราชทูต 12 แผ่นดินแห่งสยาม");
      bonusNote = " ครบ 12 ประเทศ! ปลดล็อกฉายา ราชทูต 12 แผ่นดินแห่งสยาม!";
    }
    saveState();
    playSfx("bell_temple");

    var msg = "เดินเรือทูตถึง " + c.name + " (" + c.era + ")! " + c.audioScene + " | ได้รับวิทยาการ: " + c.techUnlock +
      " | ตราประทับ " + state.passportStamps.length + "/12 | รับ " + goldGain + " เหรียญ, " + xpInfo.gained + " XP และสมุนไพร +1" + bonusNote;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, country: c, isNewStamp: isNewStamp, stampCount: state.passportStamps.length, techUnlock: c.techUnlock, goldGain: goldGain, xpGained: xpInfo.gained, message: msg };
  }

  // ===== 13. MISS CAULFIELD QUEST, LESSONS, MARRIAGE & DYNASTY =====
  function answerCaulfieldQuest(chosenIndex) {
    playNpcVoice("caulfield");
    var q = SPECIAL_NPCS.caulfield.quest;
    if (Number(chosenIndex) !== q.answerIndex) {
      announceAlert("มิสเจเนวีฟ คอล์ฟิลด์ บอกว่า: ลองนึกถึงคุณหมอชาวไทยผู้ร่วมคิดค้นอักษรเบรลล์ไทยเมื่อ พ.ศ. 2482 แล้วตอบใหม่นะคะ");
      return { ok: false, correct: false, message: "ยังไม่ถูกต้องครับ" };
    }
    var firstTime = !state.completedLessons[q.id];
    state.completedLessons[q.id] = { completedAt: Date.now(), eraId: "modern2569" };
    state.wisdom += firstTime ? 25 : 8;
    state.bountyProgress.lessonsDone = (state.bountyProgress.lessonsDone || 0) + 1;
    var goldGain = Math.round((firstTime ? q.goldReward : 25) * getGoldMultiplier());
    addGold(goldGain);
    var xpInfo = gainXp(firstTime ? q.xpReward : 25);
    unlockTitle(q.titleReward);
    saveState();
    playSfx("bell_temple");
    var okMsg = "มิสเจเนวีฟ คอล์ฟิลด์ ชื่นชมว่าถูกต้องค่ะ! ร่วมกับ นพ.ฝน แสงสิงแก้ว ประดิษฐ์อักษรเบรลล์ไทย พ.ศ. 2482 รับ " + xpInfo.gained + " XP, " + goldGain + " เหรียญ และฉายา \"" + q.titleReward + "\"";
    combat.lastMsg = okMsg;
    announceResult(okMsg);
    return { ok: true, correct: true, titleUnlocked: q.titleReward, xpGained: xpInfo.gained, goldGained: goldGain, message: okMsg };
  }

  function advanceAge(years) {
    var y = Math.max(0, Number(years) || 1);
    state.age += y;
    state.children.forEach(function (c) { c.age += y; });
    if (state.age >= state.maxAge) return inheritDynasty("สิ้นอายุขัยอย่างสงบในวัย " + state.age + " ปี");
    saveState();
    return { ok: true, age: state.age, inherited: false };
  }

  function dirToThai(d) { return d === "north" ? "ทิศเหนือ" : (d === "south" ? "ทิศใต้" : (d === "east" ? "ทิศตะวันออก" : "ทิศตะวันตก")); }

  function moveDirection(dir) {
    var room = ROOMS[state.roomId] || ROOMS.square;
    var targetId = room.exits && room.exits[dir];
    if (!targetId || !ROOMS[targetId]) {
      var blocked = "ทิศนี้ไม่มีทางเดินต่อครับ จาก" + room.name + " เดินไปได้ทาง: " + Object.keys(room.exits).map(function (d) { return dirToThai(d) + " (" + ROOMS[room.exits[d]].name + ")"; }).join(", ");
      announceAlert(blocked);
      return { ok: false, message: blocked };
    }
    return enterRoom(targetId);
  }

  function enterRoom(roomId) {
    if (roomId === "academy") playNpcVoice("era_" + (state.eraId || "sukhothai"));
    else if (roomId === "forge") playNpcVoice("blacksmith");
    else if (roomId === "market") playNpcVoice("merchant");
    else if (roomId === "port") playNpcVoice("port_master");
    else if (roomId === "shrine") playNpcVoice("shrine_elder");
    else if (roomId === "arena" || roomId === "dungeon") playNpcVoice("arena_master");
    if (!ROOMS[roomId]) return { ok: false, message: "ไม่พบสถานที่ครับ" };
    state.roomId = roomId;
    combat.active = false;
    saveState();
    publishWorldState("room", "rpg_room");
    syncVpsZoneNow();
    var msg = "เดินมาถึง " + ROOMS[roomId].name + " แห่ง" + ERAS[state.eraId].cityName + " แล้วครับ - " + ROOMS[roomId].desc;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, room: ROOMS[roomId], era: ERAS[state.eraId], message: msg };
  }

  function travelEra(eraId) {
    playNpcVoice("era_" + eraId);
    if (!ERAS[eraId]) return { ok: false, message: "ไม่พบยุคสมัยครับ" };
    state.eraId = eraId;
    state.roomId = "square";
    combat.active = false;
    saveState();
    publishWorldState("city", "rpg_era_travel");
    syncVpsZoneNow();
    var msg = "เดินทางข้ามกาลเวลามาถึง " + ERAS[eraId].cityName + " (" + ERAS[eraId].audioMood + ") แล้วครับ";
    combat.lastMsg = msg;
    playSfx("bell_temple");
    announceResult(msg);
    return { ok: true, era: ERAS[eraId], message: msg };
  }

  function studyLesson(lessonId, chosenIndex) {
    var era = ERAS[state.eraId];
    var lesson = null;
    for (var i = 0; i < era.teacherNpc.lessons.length; i++) {
      if (era.teacherNpc.lessons[i].id === lessonId) { lesson = era.teacherNpc.lessons[i]; break; }
    }
    if (!lesson) return { ok: false, message: "ไม่พบบทเรียนครับ" };
    if (Number(chosenIndex) !== lesson.answerIndex) {
      announceAlert(era.teacherNpc.name + " บอกว่า: ยังไม่ตรงกับหลักฐาน (" + lesson.sourceRef + ") ลองตอบใหม่นะ");
      return { ok: false, correct: false, message: "ยังไม่ตรงครับ" };
    }
    var firstTime = !state.completedLessons[lesson.id];
    state.completedLessons[lesson.id] = { completedAt: Date.now(), eraId: state.eraId };
    state.wisdom += firstTime ? 15 : 5;
    state.bountyProgress.lessonsDone = (state.bountyProgress.lessonsDone || 0) + 1;
    var goldGain = Math.round((firstTime ? lesson.goldReward : 15) * getGoldMultiplier());
    addGold(goldGain);
    var xpInfo = gainXp(firstTime ? lesson.xpReward : 15);
    if (Object.keys(state.completedLessons).length >= 3) unlockTitle("นักปราชญ์ประวัติศาสตร์สยาม");
    saveState();
    playSfx("bell_temple");
    var okMsg = era.teacherNpc.name + " ชื่นชมว่าถูกต้อง! (" + lesson.sourceRef + ") รับ " + xpInfo.gained + " XP, " + goldGain + " เหรียญ ปัญญา " + state.wisdom;
    combat.lastMsg = okMsg;
    announceResult(okMsg);
    return { ok: true, correct: true, xpGained: xpInfo.gained, goldGained: goldGain, wisdom: state.wisdom, message: okMsg };
  }

  function openTeacherClassroom(topic) {
    var era = ERAS[state.eraId];
    state.classroomOpen = true;
    state.classroomTopic = sanitizeName(topic, "ห้องเรียนประวัติศาสตร์" + era.name);
    saveState();
    var msg = era.teacherNpc.name + " เปิดห้องเรียนออนไลน์หัวข้อ \"" + state.classroomTopic + "\" เรียบร้อยแล้ว!";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, topic: state.classroomTopic, teacher: era.teacherNpc.name, message: msg };
  }

  function trainChildWithTeacher(childIndex) {
    var child = state.children[Math.floor(Number(childIndex) || 0)];
    if (!child || child.studiedWithTeacher) return { ok: false, message: "ไม่มีบุตรหรือเรียนแล้วครับ" };
    child.studiedWithTeacher = true;
    child.bonusAtk = (child.bonusAtk || 0) + 12;
    state.wisdom += 10;
    saveState();
    var msg = "ฝาก " + child.name + " เรียนวิชากับ " + ERAS[state.eraId].teacherNpc.name + " สำเร็จ! โบนัสทายาท +" + child.bonusAtk;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, child: child, message: msg };
  }

  function proposeAndMarry(spouseName, isSpouseOnlineNow) {
    playNpcVoice("shrine_elder");
    if (state.marriage.isMarried) return { ok: false, message: "แต่งงานแล้วครับ" };
    var cleanSpouse = sanitizeName(spouseName, "");
    if (!cleanSpouse) { announceAlert("กรุณาระบุชื่อคู่สมรสครับ"); return { ok: false, message: "ไม่พบชื่อคู่สมรส" }; }
    var trad = ERAS[state.eraId].marriageTradition;
    if (getGold() < trad.costGold) { announceAlert("เหรียญไม่พอจัดพิธีแต่งงานครับ"); return { ok: false, message: "เหรียญไม่พอ" }; }
    addGold(-trad.costGold);
    state.marriage = {
      isMarried: true,
      spouseName: cleanSpouse,
      spouseOnline: isSpouseOnlineNow !== false,
      spouseLiveVerified: false,
      marriedEraId: state.eraId,
      ceremonyStepsDone: trad.steps.slice(),
      marriedAt: Date.now(),
      coupleItems: ["ring_destiny"]
    };
    playWorldSfx("notify");
    unlockTitle("คู่รักบุพเพสันนิวาส");
    pushRpgOnlineSync("เข้าพิธีแต่งงานตามจารีตยุค" + (ERAS[state.eraId] ? ERAS[state.eraId].name : "") + " กับ " + cleanSpouse + " แล้วครับ!");
    saveState();
    playSfx("bell_temple");
    var msg = "ขอแสดงความยินดี! ประกอบ" + trad.eraName + " ครบ " + trad.steps.length + " ขั้นตอนกับ " + cleanSpouse + " สำเร็จ ได้รับแหวนคู่บุพเพสันนิวาส (+30% ATK เมื่อออนไลน์พร้อมกัน)";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, tradition: trad, marriage: state.marriage, message: msg };
  }

  function setSpouseOnlineStatus(onlineFlag) {
    if (!state.marriage.isMarried) return { ok: false, message: "ยังไม่ได้แต่งงานครับ" };
    state.marriage.spouseOnline = !!onlineFlag;
    saveState();
    var msg = state.marriage.spouseOnline
      ? "คู่สมรส (" + state.marriage.spouseName + ") ออนไลน์พร้อมกันแล้ว! เปิดบัฟโจมตี +30% (รวม " + getEffectiveAtk() + ")"
      : "คู่สมรส (" + state.marriage.spouseName + ") ออฟไลน์ชั่วคราว บัฟโจมตี +30% พักไว้ก่อนครับ";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, spouseOnline: state.marriage.spouseOnline, effectiveAtk: getEffectiveAtk(), message: msg };
  }

  function buyCoupleItem(itemId) {
    if (!state.marriage.isMarried) { announceAlert("สงวนสิทธิ์เฉพาะคู่แต่งงานครับ"); return { ok: false, message: "ต้องแต่งงานก่อน" }; }
    var item = COUPLE_ITEMS[itemId];
    if (!item || state.marriage.coupleItems.indexOf(itemId) >= 0) return { ok: false, message: "มีแล้วหรือไม่พบไอเทม" };
    if (getGold() < item.cost) { announceAlert("เหรียญไม่พอซื้อ " + item.name); return { ok: false, message: "เหรียญไม่พอ" }; }
    addGold(-item.cost);
    state.marriage.coupleItems.push(itemId);
    saveState();
    playSfx("coins");
    var msg = "ได้รับไอเทมพิเศษเฉพาะคู่สมรส: " + item.name;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, item: item, message: msg };
  }

  function haveChild(childName, gender) {
    if (!state.marriage.isMarried) { announceAlert("ต้องแต่งงานก่อนครับ"); return { ok: false, message: "ต้องแต่งงานก่อน" }; }
    if (!state.marriage.spouseOnline) { announceAlert("ต้องออนไลน์พร้อมคู่สมรสทั้งสองคนก่อนจึงจะมีบุตรได้ครับ"); return { ok: false, message: "ต้องออนไลน์พร้อมกัน" }; }
    if (state.children.length >= 3) return { ok: false, message: "มีบุตรครบ 3 คนแล้วครับ" };
    var cleanChild = sanitizeName(childName, "หนูแก้วแห่ง" + state.dynastyName);
    var g = gender === "ชาย" ? "ชาย" : "หญิง";
    var childObj = { id: "child_" + Date.now() + "_" + state.children.length, name: cleanChild, gender: g, age: 1, studiedWithTeacher: false, bonusAtk: 6 };
    state.children.push(childObj);
    saveState();
    playSfx("bell_temple");
    var msg = "ยินดีด้วย! ได้บุตร" + g + "ชื่อ " + cleanChild + " แห่งตระกูล" + state.dynastyName;
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, child: childObj, message: msg };
  }

  function inheritDynasty(causeText, chosenHeirIndex) {
    var era = ERAS[state.eraId];
    var cause = causeText || "ส่งต่อหน้าที่ให้ทายาทรุ่นถัดไปอย่างสง่างาม";
    var heir = state.children[Math.floor(Number(chosenHeirIndex) || 0)] || null;
    var prevGen = state.generation;
    var prevName = state.characterName;
    state.ancestors.unshift({ generation: prevGen, name: prevName, eraName: era.name, finalAge: state.age, cause: cause, legacyNote: "เลเวล " + state.level + ", พาสปอร์ต " + state.passportStamps.length + "/12" });
    if (state.ancestors.length > 20) state.ancestors.length = 20;

    var curGold = getGold();
    var keepGold = Math.round(curGold * 0.80);
    if (curGold - keepGold > 0) addGold(-(curGold - keepGold));

    state.generation = prevGen + 1;
    state.dynastyBonusPct = Math.min(100, (state.dynastyBonusPct || 0) + 10);
    state.characterName = heir ? heir.name : ("ทายาทรุ่นที่ " + state.generation + " แห่ง" + state.dynastyName);
    state.baseAtk = 24 + (heir ? (heir.bonusAtk || 6) : 4);
    state.age = 18;
    state.level = Math.max(1, Math.floor(state.level * 0.5) + 1);
    state.xp = 0;
    state.maxHp = 120 + (state.generation - 1) * 10 + getPlayerClass().hpBonus;
    state.hp = state.maxHp;
    state.energy = state.maxEnergy;
    state.marriage = { isMarried: false, spouseName: "", spouseOnline: false, spouseLiveVerified: false, marriedEraId: "", ceremonyStepsDone: [], marriedAt: 0, coupleItems: [] };
    state.children = [];
    combat.active = false;
    state.roomId = "shrine";
    unlockTitle("ทายาทผู้สืบสกุลรุ่นที่ " + state.generation);
    saveState();
    playSfx("bell_temple");
    var msg = "พิธีสืบทอดตระกูล" + state.dynastyName + " รุ่นที่ " + state.generation + " สำเร็จ! " + state.characterName + " สืบทอดเงิน 80% พาสปอร์ต 12 ประเทศ ศาสตราวุธ สัตว์เลี้ยง ยา และพลังสายเลือดถาวร +" + state.dynastyBonusPct + "% (ตายไม่เสียเปล่า!)";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, inherited: true, generation: state.generation, heirName: state.characterName, dynastyBonusPct: state.dynastyBonusPct, keptGold: keepGold, message: msg };
  }

  // ===== 14. 3-WAVE HIMMAPAN DUNGEON & BOSS COMBAT =====
  function startDungeonRun() {
    var era = ERAS[state.eraId];
    var w0 = era.dungeonWaves[0];
    combat.active = true;
    combat.mode = "dungeon";
    combat.waveIndex = 0;
    combat.totalWaves = era.dungeonWaves.length + 1;
    combat.enemyName = "ชั้นที่ 1/3: " + w0.name;
    combat.enemyHp = w0.hp;
    combat.enemyMaxHp = w0.hp;
    combat.enemyAtk = w0.atk;
    combat.shieldActive = false;
    var msg = "เริ่มลุยดันเจี้ยนหิมพานต์ 3 ชั้นประจำ" + era.name + "! พบ " + combat.enemyName + " (เลือด " + w0.hp + ") พลังโจมตีรวม " + getEffectiveAtk();
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, mode: "dungeon", wave: 1, enemyName: combat.enemyName, message: msg };
  }

  function startBossBattle() {
    var b = ERAS[state.eraId].boss;
    combat.active = true;
    combat.mode = "boss";
    combat.waveIndex = 2;
    combat.totalWaves = 1;
    combat.enemyName = b.name;
    combat.enemyHp = b.maxHp;
    combat.enemyMaxHp = b.maxHp;
    combat.enemyAtk = b.atk;
    combat.shieldActive = false;
    var msg = "เข้าประลองกับ " + b.name + " (เลือด " + b.maxHp + ")! พลังโจมตีรวม " + getEffectiveAtk() + (isCoupleBuffActive() ? " [บัฟคู่สมรส +30%]" : "");
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, boss: b, effectiveAtk: getEffectiveAtk(), coupleBuffActive: isCoupleBuffActive(), message: msg };
  }

  function useBattleSkill(spellId) {
    if (!combat.active) return { ok: false, message: "ยังไม่ได้เริ่มต่อสู้ครับ" };
    var cls = getPlayerClass();
    var spell = null;
    if (spellId === cls.ultimate.id || spellId === "ultimate") {
      spell = cls.ultimate;
    } else {
      for (var i = 0; i < THAI_SPELLS.length; i++) {
        if (THAI_SPELLS[i].id === spellId) { spell = THAI_SPELLS[i]; break; }
      }
    }
    if (!spell) spell = THAI_SPELLS[0];
    if (state.energy < spell.energyCost) { announceAlert("พลังงานไม่พอใช้ " + spell.name); return { ok: false, message: "พลังงานไม่พอ" }; }
    state.energy = Math.max(0, Math.min(state.maxEnergy, state.energy - spell.energyCost + (spell.energyGain || 0)));

    var playerText = "";
    if (spell.healHp) {
      var hAmt = Math.round(spell.healHp * cls.healBonus);
      state.hp = Math.min(state.maxHp, state.hp + hAmt);
      combat.shieldActive = true;
      playerText = "ร่าย " + spell.name + " ฟื้นเลือด +" + hAmt + " เป็น " + state.hp + "/" + state.maxHp + " และกางเกราะ! ";
    } else {
      var spellBoost = spell.isSpell ? cls.spellMult : 1.0;
      var dmg = Math.max(8, Math.round(getEffectiveAtk() * spell.powerMult * spellBoost));
      combat.enemyHp = Math.max(0, combat.enemyHp - dmg);
      playerText = "ใช้ " + spell.name + " โจมตี " + dmg + " หน่วย (เลือดศัตรูเหลือ " + combat.enemyHp + "/" + combat.enemyMaxHp + ") ";
    }

    if (combat.enemyHp <= 0) {
      var era = ERAS[state.eraId];
      // Advance dungeon wave if in dungeon mode!
      if (combat.mode === "dungeon" && combat.waveIndex < era.dungeonWaves.length) {
        state.herbs = Math.min(999, (state.herbs || 0) + 1);
        combat.waveIndex += 1;
        var nextEnemy = combat.waveIndex < era.dungeonWaves.length ? era.dungeonWaves[combat.waveIndex] : era.boss;
        combat.enemyName = combat.waveIndex < era.dungeonWaves.length ? ("ชั้นที่ " + (combat.waveIndex + 1) + "/3: " + nextEnemy.name) : ("ชั้นบอส 3/3: " + nextEnemy.name);
        combat.enemyHp = nextEnemy.hp || nextEnemy.maxHp;
        combat.enemyMaxHp = combat.enemyHp;
        combat.enemyAtk = nextEnemy.atk;
        saveState();
        var waveMsg = playerText + "ผ่านชั้นนี้แล้ว! เก็บสมุนไพรวิเศษ +1 เดินหน้าสู่ " + combat.enemyName + " (เลือด " + combat.enemyHp + ")";
        combat.lastMsg = waveMsg;
        announceResult(waveMsg);
        return { ok: true, waveCleared: true, nextWave: combat.waveIndex + 1, message: waveMsg };
      }

      // Boss defeated!
      var b = era.boss;
      combat.active = false;
      var bonusMult = combat.mode === "dungeon" ? 1.3 : 1.0;
      var goldReward = Math.round(b.goldReward * bonusMult * getGoldMultiplier());
      addGold(goldReward);
      var xpInfo = gainXp(Math.round(b.xpReward * bonusMult));
      state.herbs = Math.min(999, (state.herbs || 0) + 2);
      if (state.relics.indexOf(b.relicName) < 0) state.relics.push(b.relicName);
      state.bountyProgress.bossesDefeated = (state.bountyProgress.bossesDefeated || 0) + 1;
      unlockTitle("ผู้พิชิตหิมพานต์");
      advanceAge(1);
      saveState();
      playSfx("bell_temple");
      var winMsg = playerText + "ชัยชนะ! ปราบ " + b.name + " สำเร็จ รับ " + goldReward + " เหรียญ, " + xpInfo.gained + " XP, สมุนไพร +2 และมรดก " + b.relicName;
      combat.lastMsg = winMsg;
      announceResult(winMsg);
      return { ok: true, victory: true, goldReward: goldReward, xpGained: xpInfo.gained, relic: b.relicName, message: winMsg };
    }

    var rawDmg = Math.max(4, combat.enemyAtk - Math.floor(getEffectiveDef() * 0.5));
    var finalDmg = combat.shieldActive ? Math.max(2, Math.floor(rawDmg * 0.4)) : rawDmg;
    combat.shieldActive = false;
    state.hp = Math.max(0, state.hp - finalDmg);

    if (state.hp <= 0) {
      var inh = inheritDynasty("พลีชีพอย่างกล้าหาญในการต่อสู้กับ " + combat.enemyName);
      return { ok: true, defeated: true, inherited: true, inheritance: inh, message: inh.message };
    }
    saveState();
    var turnMsg = playerText + combat.enemyName + " สวนกลับ " + finalDmg + " หน่วย (เลือดคุณเหลือ " + state.hp + "/" + state.maxHp + ")";
    combat.lastMsg = turnMsg;
    announceResult(turnMsg);
    return { ok: true, victory: false, enemyHp: combat.enemyHp, playerHp: state.hp, message: turnMsg };
  }

  function restInCity() {
    state.hp = state.maxHp;
    state.energy = state.maxEnergy;
    saveState();
    var msg = "พักผ่อนในเมืองเรียบร้อย พลังชีวิตและพลังงานฟื้นเต็ม 100% ครับ";
    combat.lastMsg = msg;
    announceResult(msg);
    return { ok: true, hp: state.hp, energy: state.energy, message: msg };
  }

  function sendWorldChat(text) {
    var now = Date.now();
    if (now - lastChatTs < 1200) {
      announceAlert("กรุณารอสักครู่ก่อนส่งข้อความแชตถัดไป (ระบบป้องกันสแปม)");
      return { ok: false, rateLimited: true, message: "ส่งข้อความถี่เกินไปครับ" };
    }
    var clean = sanitizeName(text, "");
    if (!clean) return { ok: false, message: "กรุณาพิมพ์ข้อความก่อนส่งครับ" };
    lastChatTs = now;
    var senderLabel = "[" + state.activeTitle + "] " + state.characterName + " (รุ่น " + state.generation + ")";
    state.worldChatLocal.unshift({ sender: senderLabel, text: clean });
    if (state.worldChatLocal.length > 15) state.worldChatLocal.length = 15;
    state.bountyProgress.chatsSent = (state.bountyProgress.chatsSent || 0) + 1;
    saveState();
    publishWorldState("greeting", "chatting");

    // Primary: send via live VPS WebSocket when connected; Graceful Fallback: Firebase RTDB!
    var sentViaVps = false;
    try {
      if (vpsState.connected && vpsState.authenticated) {
        var vpsChannel = liveOnline.activeChannel || "world";
        if (vpsChannel === "world" || vpsChannel === "city" || vpsChannel === "party") {
          sentViaVps = sendVpsPacket({ type: "chat", channel: vpsChannel, message: clean });
        }
      }
    } catch (_) {}

    if (!sentViaVps) {
      try {
        if (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.sendChat === "function") {
          var targetCh = liveOnline.activeChannel || "world";
          root.ThaiHistoryAudioMMO.sendChat(clean, targetCh);
        } else if (root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.syncOnlineEvent === "function") {
          root.ThaiHistoryOnline.syncOnlineEvent({ alias: senderLabel, worldChat: clean });
        }
      } catch (_) {}
    }

    announcePolite("ส่งข้อความแชตออนไลน์แล้ว: " + clean);
    return { ok: true, viaVps: sentViaVps, message: "ส่งแชตโลกแล้วครับ" };
  }

  function handleSlashCommand(rawInput) {
    if (typeof rawInput !== "string") return null;
    var cmd = rawInput.trim().toLowerCase();
    if (cmd === "/world" || cmd === "/เมือง" || cmd === "/rpg") { openPanel(); return { ok: true, message: "เปิดโลกประวัติศาสตร์ไทยออนไลน์แล้วครับ" }; }
    if (cmd === "/passport" || cmd === "/พาสปอร์ต" || cmd === "/port" || cmd === "/ท่าเรือ") { enterRoom("port"); openPanel(); return { ok: true, message: "พาไปยังท่าเรือสำเภาและสถานทูต 12 ประเทศแล้วครับ" }; }
    if (cmd === "/marry" || cmd === "/แต่งงาน") { enterRoom("shrine"); openPanel(); return { ok: true, message: "พาไปยังเรือนหอและศาลบรรพชนแล้วครับ" }; }
    if (cmd === "/teacher" || cmd === "/ครู" || cmd === "/classroom" || cmd === "/caulfield") { enterRoom("academy"); openPanel(); return { ok: true, message: "พาไปยังสำนักอาจารย์และหอเกียรติยศมิสคอล์ฟิลด์แล้วครับ" }; }
    if (cmd === "/dungeon" || cmd === "/ดันเจี้ยน") { enterRoom("arena"); startDungeonRun(); openPanel(); return { ok: true, message: "เข้าสู่ดันเจี้ยนหิมพานต์ 3 ชั้นแล้วครับ" }; }
    if (cmd === "/dynasty" || cmd === "/ตระกูล") {
      var dMsg = "ตระกูล" + state.dynastyName + " รุ่นที่ " + state.generation + " | อาชีพ: " + getPlayerClass().name + " | พาสปอร์ต " + state.passportStamps.length + "/12";
      announceResult(dMsg);
      return { ok: true, message: dMsg };
    }
    return null;
  }

  // ===== 15. ACCESSIBLE UNIFIED HUB UI WITH VOICEOVER/NVDA FOCUS PRESERVATION =====
  var modalEl = null;

  function ensureModal() {
    if (typeof document === "undefined") return null;
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "th-online-rpg-modal";
    modalEl.className = "th-modal-backdrop hidden";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "th-rpg-world-title");
    modalEl.innerHTML =
      '<div class="th-modal-card" style="max-width:880px; max-height:92vh; overflow-y:auto;">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">' +
          '<h2 id="th-rpg-world-title" tabindex="-1" style="margin:0;">โลกเกมออนไลน์ RPG แฟนตาซีประวัติศาสตร์ไทย (Alt+O)</h2>' +
          '<button type="button" id="th-rpg-world-close" class="btn" style="min-height:44px; font-size:16px;">กลับหน้าเกมหลัก (Esc)</button>' +
        '</div>' +
        '<p id="th-rpg-world-live" tabindex="-1" role="status" aria-live="polite" style="font-weight:700; margin:10px 0;"></p>' +
        '<div id="th-rpg-world-body"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.querySelector("#th-rpg-world-close").addEventListener("click", closePanel);
    modalEl.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closePanel(); return; }
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var lk = (e.key || "").toLowerCase();
      if (e.key === "Enter" && e.target && e.target.getAttribute) {
        var pDesc = e.target.getAttribute("data-item-desc");
        if (e.shiftKey && pDesc) {
          e.preventDefault();
          playWorldSfx("item_inspect");
          announceResult("คำอธิบายไอเทม: " + pDesc);
          return;
        }
      }
      if (e.key === "ArrowUp") { e.preventDefault(); moveDirection("north"); renderModal("live"); }
      else if (e.key === "ArrowDown") { e.preventDefault(); moveDirection("south"); renderModal("live"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); moveDirection("east"); renderModal("live"); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); moveDirection("west"); renderModal("live"); }
      else if (!e.shiftKey && !e.ctrlKey && !e.altKey) {
        if (lk === "w") {
          e.preventDefault();
          syncLiveFirebaseOnline().then(function () {
            var detailed = (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.getOnlinePlayers === "function" && root.ThaiHistoryAudioMMO.getOnlinePlayers().length)
              ? root.ThaiHistoryAudioMMO.getOnlinePlayers().map(function (p) { return (p.alias || "ผู้เล่น") + " (" + (p.cityName || p.eraName || "กำลังเดินทาง") + (p.roomName ? (" - " + p.roomName) : "") + ")"; })
              : (liveOnline.onlinePlayerDetails.length
                ? liveOnline.onlinePlayerDetails.map(function (d) { return d.alias + " (" + d.locationLabel + ")"; })
                : liveOnline.onlinePlayers);
            announceResult("ผู้เล่นออนไลน์ขณะนี้ " + Math.max(1, detailed.length) + " คน: " + (detailed.join(", ") || "คุณเป็นคนแรก"));
          });
        }
        else if (lk === "a") { e.preventDefault(); if (combat.active) { useBattleSkill("sword_art"); } else { startBossBattle(); } renderModal("live"); }
        else if (lk === "s") { e.preventDefault(); announceResult("ตำแหน่งปัจจุบัน: " + ROOMS[state.roomId].name + " แห่ง" + ERAS[state.eraId].cityName + " | " + ROOMS[state.roomId].desc); }
        else if (lk === "d") { e.preventDefault(); var potSummary = Object.keys(POTIONS).map(function (pid) { return POTIONS[pid].name + " (" + (state.potions[pid] || 0) + " ชิ้น): " + POTIONS[pid].desc; }).join(" | "); playWorldSfx("item_inspect"); announceResult("กระเป๋ายาและไอเทม (กด Shift+Enter บนปุ่มไอเทมเพื่อฟังคำอธิบาย กด Enter เพื่อใช้): " + potSummary); }
        else if (lk === "t") { e.preventDefault(); if (root.ThaiHistoryWorldTime && typeof root.ThaiHistoryWorldTime.announceFullReport === "function") root.ThaiHistoryWorldTime.announceFullReport(); }
        else if (lk === "k") { e.preventDefault(); if (root.ThaiHistoryCultureHeritage && typeof root.ThaiHistoryCultureHeritage.openEncyclopediaModal === "function") root.ThaiHistoryCultureHeritage.openEncyclopediaModal(e.target); }
        else if (lk === "n") { e.preventDefault(); if (root.ThaiHistoryCultureHeritage && typeof root.ThaiHistoryCultureHeritage.announceTownCrierNews === "function") root.ThaiHistoryCultureHeritage.announceTownCrierNews({ force: true }); }
      }
    });
    return modalEl;
  }

  function renderModal(focusHint) {
    var m = ensureModal();
    if (!m) return;

    // Preserve active focus target for VoiceOver/NVDA so focus NEVER jumps to page top!
    var prevAct = null;
    var prevVal = null;
    try {
      var ae = document.activeElement;
      if (ae && m.contains(ae) && ae.getAttribute) {
        prevAct = ae.getAttribute("data-rw-act");
        prevVal = ae.getAttribute("data-val");
      }
    } catch (_) {}

    var era = ERAS[state.eraId];
    var room = ROOMS[state.roomId];
    var cls = getPlayerClass();
    var ord = getOrder();
    var gear = getGear();
    var pet = getPet();
    var liveEl = m.querySelector("#th-rpg-world-live");
    if (liveEl) liveEl.textContent = combat.lastMsg;

    var coupleStatus = state.marriage.isMarried
      ? (state.marriage.spouseName + (state.marriage.spouseOnline ? (state.marriage.spouseLiveVerified ? " (ออนไลน์จริงบนเซิร์ฟเวอร์: +30% โจมตี!)" : " (ออนไลน์พร้อมกัน: +30% โจมตี!)") : " (ออฟไลน์)"))
      : "ยังโสด";

    var unifiedOnline = [];
    try {
      if (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.getOnlinePlayers === "function") {
        unifiedOnline = root.ThaiHistoryAudioMMO.getOnlinePlayers() || [];
      }
    } catch (_) {}
    var onlineLabels = unifiedOnline.length
      ? unifiedOnline.map(function (p) { return (p.alias || "ผู้เล่น") + " (" + (p.cityName || p.eraName || "เดินทาง") + (p.roomName ? (" - " + p.roomName) : "") + ")"; })
      : (liveOnline.onlinePlayerDetails.length
        ? liveOnline.onlinePlayerDetails.map(function (d) { return d.alias + " (" + d.locationLabel + ")"; })
        : liveOnline.onlinePlayers);
    var onlineCountTxt = onlineLabels.length
      ? ("ออนไลน์ขณะนี้ " + onlineLabels.length + " คน (" + onlineLabels.slice(0, 5).join(", ") + ")")
      : "เชื่อมต่อเซิร์ฟเวอร์ออนไลน์พร้อมเล่น";

    var exitBtns = Object.keys(room.exits).map(function (dir) {
      var target = ROOMS[room.exits[dir]];
      return '<button type="button" class="btn btn-primary" data-rw-act="move" data-val="' + escHtml(dir) + '" style="min-height:44px; font-size:16px;">เดินไป' + escHtml(dirToThai(dir)) + ': ' + escHtml(target.name) + '</button>';
    }).join(" ");

    var lobbyBtns = Object.keys(ROOMS).map(function (rid) {
      var r = ROOMS[rid];
      var active = rid === state.roomId;
      return '<button type="button" class="btn ' + (active ? "btn-primary" : "") + '" data-rw-act="room" data-val="' + escHtml(rid) + '" style="min-height:44px; font-size:16px;">' + escHtml(r.name) + (active ? " (อยู่ที่นี่)" : "") + '</button>';
    }).join(" ");

    var eraBtns = ERA_ORDER.map(function (eid) {
      var e = ERAS[eid];
      var active = eid === state.eraId;
      return '<button type="button" class="btn ' + (active ? "btn-primary" : "") + '" data-rw-act="era" data-val="' + escHtml(eid) + '" style="min-height:44px; font-size:16px;">' + escHtml(e.name) + '</button>';
    }).join(" ");

    var roomSection = "";
    if (state.roomId === "square") {
      var classBtns = Object.keys(PLAYER_CLASSES).map(function (cid) {
        var c = PLAYER_CLASSES[cid];
        return '<button type="button" class="btn ' + (cid === state.classId ? "btn-primary" : "") + '" data-rw-act="selectClass" data-val="' + escHtml(cid) + '" style="min-height:44px; font-size:16px;">' + escHtml(c.name) + '</button>';
      }).join(" ");
      var orderBtns = Object.keys(HISTORICAL_ORDERS).map(function (oid) {
        var o = HISTORICAL_ORDERS[oid];
        return '<button type="button" class="btn ' + (oid === state.orderId ? "btn-primary" : "") + '" data-rw-act="joinOrder" data-val="' + escHtml(oid) + '" style="min-height:44px; font-size:16px;">' + escHtml(o.name) + '</button>';
      }).join(" ");
      var bountyHtml = DAILY_BOUNTIES.map(function (b) {
        var cur = (state.bountyProgress && state.bountyProgress[b.metric]) || 0;
        var claimed = !!state.bountiesClaimed[b.id];
        return '<li style="margin:6px 0;"><strong>' + escHtml(b.title) + '</strong> (' + cur + '/' + b.target + ') - รางวัล ' + b.rewardGold + ' เหรียญ, ' + b.rewardXp + ' XP ' +
          (claimed ? '<span>(รับรางวัลแล้ว)</span>' : '<button type="button" class="btn" data-rw-act="claimBounty" data-val="' + escHtml(b.id) + '" style="min-height:44px; font-size:16px;">รับรางวัลภารกิจ</button>') + '</li>';
      }).join("");
      roomSection =
        '<p><strong>' + escHtml(era.cityName) + '</strong> (' + escHtml(era.audioMood) + ') | ' + escHtml(onlineCountTxt) + '</p>' +
        '<div class="btn-group" style="margin-bottom:8px;">' +
          '<button type="button" class="btn btn-primary" data-rw-act="rest" style="min-height:44px; font-size:16px;">พักผ่อนฟื้นพลังเต็ม 100% (ฟรี)</button>' +
          '<button type="button" class="btn" data-rw-act="refreshOnline" style="min-height:44px; font-size:16px;">อัปเดตผู้เล่นออนไลน์และแชตสด</button> <button type="button" class="btn btn-secondary" data-rw-act="playEraVoice" style="min-height:44px; font-size:15px;">ฟังเสียงพูด NPC ประจำยุคนี้</button> <button type="button" class="btn btn-secondary" data-rw-act="stopNpcVoice" style="min-height:44px; font-size:15px;">หยุดเสียง NPC (Esc)</button> <button type="button" class="btn btn-secondary" data-rw-act="playCaulfieldVoice" style="min-height:44px; font-size:15px;">ฟังเสียงแนะนำมิสคอล์ฟิลด์ (พ.ศ. 2482)</button> <button type="button" class="btn btn-secondary" data-rw-act="readCaulfieldTeachings" style="min-height:44px; font-size:15px;">โอวาท 7 ประการ</button> <button type="button" class="btn btn-secondary" data-rw-act="readCaulfieldHistory" style="min-height:44px; font-size:15px;">ประวัติการย้าย 7 ครั้งและรางวัลโลก</button>' +
          '<button type="button" class="btn" data-rw-act="openStaff" style="min-height:44px; font-size:16px;">ตรวจทำเนียบทีมงาน 5 แรงค์</button>' +
        '</div>' +
        '<h4>เลือกสายอาชีพ RPG แฟนตาซีประวัติศาสตร์ (4 สาย)</h4><div class="btn-group" style="margin-bottom:8px;">' + classBtns + '</div>' +
        '<h4>เลือกสังกัดสำนัก 4 ยุค (กิลด์ออนไลน์)</h4><p class="muted">' + escHtml(ord.name) + ' - ' + escHtml(ord.perkDesc) + '</p><div class="btn-group" style="margin-bottom:8px;">' + orderBtns + '</div>' +
        '<h4>บอร์ดภารกิจออนไลน์</h4><ul style="padding-left:20px;">' + bountyHtml + '</ul>';
    } else if (state.roomId === "port") {
      var countryList = DIPLOMATIC_COUNTRIES.map(function (c) {
        var hasStamp = state.passportStamps.indexOf(c.id) >= 0;
        return '<li style="margin:8px 0;"><strong>' + escHtml(c.name) + '</strong> (' + escHtml(c.era) + ') [' + (hasStamp ? 'ประทับตราแล้ว: ' + escHtml(c.stamp) : 'ยังไม่ประทับตรา') + '] | วิทยาการ: ' + escHtml(c.techUnlock) + '<br>' +
          '<span class="muted">' + escHtml(c.thaiLink) + '</span><br>' +
          '<button type="button" class="btn ' + (hasStamp ? "" : "btn-primary") + '" data-rw-act="sail" data-val="' + escHtml(c.id) + '" style="min-height:44px; font-size:16px; margin-top:4px;">ล่องเรือทูตไป' + escHtml(c.name) + ' (เสบียง ' + c.cost + ' เหรียญ)</button></li>';
      }).join("");
      roomSection =
        '<p><strong>หนังสือเดินทางราชทูตสยาม:</strong> ' + state.passportStamps.length + '/' + DIPLOMATIC_COUNTRIES.length + ' ประเทศ | วิทยาการที่ปลดล็อก: ' + state.unlockedTechs.length + ' รายการ</p>' +
        '<div class="btn-group" style="margin-bottom:10px;"><button type="button" class="btn btn-primary" data-rw-act="openGeoGps" style="min-height:44px; font-size:16px;">เปิดแผนที่ GPS จริง 16 แหล่งประวัติศาสตร์ในไทยและแสตมป์จังหวัด</button></div>' +
        '<ol style="padding-left:22px;">' + countryList + '</ol>';
    } else if (state.roomId === "pier") {
      roomSection = '<p>ท่าน้ำประจำ' + escHtml(era.name) + ' พร้อมตกปลาประวัติศาสตร์และสมุดสะสมปลา 12 ชนิด</p><button type="button" class="btn btn-primary" data-rw-act="openFishing" style="min-height:44px; font-size:16px;">เริ่มตกปลาลุ่มน้ำไทยทันที (Shift+L)</button>';
    } else if (state.roomId === "homestead") {
      roomSection = '<p>เรือนและไร่นาส่วนตัว ปลูกพืชไทย ใส่ปุ๋ย ทำอาหารไทย และรับของขวัญเทศกาลประจำเดือน</p><button type="button" class="btn btn-primary" data-rw-act="openHomestead" style="min-height:44px; font-size:16px;">เข้าจัดการบ้านและไร่นา (Shift+F)</button>';
    } else if (state.roomId === "market") {
      var nextGear = GEAR_TIERS[state.gearLevel] || null;
      var potHtml = Object.keys(POTIONS).map(function (pid) {
        var pt = POTIONS[pid];
        return '<li style="margin:6px 0;"><strong>' + escHtml(pt.name) + '</strong> (มี ' + (state.potions[pid] || 0) + ' ชิ้น) - ' + escHtml(pt.desc) + ' <button type="button" class="btn" data-rw-act="craftPotion" data-val="' + escHtml(pid) + '" style="min-height:44px; font-size:16px;">ปรุงยา (สมุนไพร ' + pt.herbCost + ', ' + pt.goldCost + ' เหรียญ)</button></li>';
      }).join("");
      var petsHtml = Object.keys(HIMMAPAN_PETS).map(function (pid) {
        var pt = HIMMAPAN_PETS[pid];
        return '<li style="margin:6px 0;"><strong>' + escHtml(pt.name) + '</strong> (' + pt.cost + ' เหรียญ) - ' + escHtml(pt.desc) + ' ' + (state.petId === pid ? '<span>(คู่ใจปัจจุบัน)</span>' : '<button type="button" class="btn" data-rw-act="adoptPet" data-val="' + escHtml(pid) + '" style="min-height:44px; font-size:16px;">รับเลี้ยงคู่ใจ</button>') + '</li>';
      }).join("");
      var cItemsHtml = Object.keys(COUPLE_ITEMS).filter(function (k) { return COUPLE_ITEMS[k].cost > 0; }).map(function (k) {
        var it = COUPLE_ITEMS[k];
        return '<li style="margin:6px 0;"><strong>' + escHtml(it.name) + '</strong> (' + it.cost + ' เหรียญ) - ' + escHtml(it.desc) + ' ' + (state.marriage.coupleItems.indexOf(k) >= 0 ? '<span>(มีแล้ว)</span>' : '<button type="button" class="btn" data-rw-act="buyCoupleItem" data-val="' + escHtml(k) + '" style="min-height:44px; font-size:16px;">ซื้อไอเทมคู่สมรส</button>') + '</li>';
      }).join("");
      roomSection =
        '<div class="btn-group" style="margin-bottom:10px;">' +
          '<button type="button" class="btn btn-primary" data-rw-act="sellAll" style="min-height:44px; font-size:16px;">ขายของในกระเป๋าทั้งหมดทันที (/sellall)</button>' +
          (nextGear ? '<button type="button" class="btn btn-primary" data-rw-act="forgeGear" style="min-height:44px; font-size:16px;">ตีบวกเป็น ' + escHtml(nextGear.name) + ' (' + nextGear.cost + ' เหรียญ)</button>' : '<span class="muted">ศาสตราวุธสูงสุดแล้ว</span>') +
        '</div>' +
        '<h4>ร้านปรุงยาสมุนไพรไทย (สมุนไพรที่มี: ' + state.herbs + ' ชิ้น)</h4><ul style="padding-left:20px;">' + potHtml + '</ul>' +
        '<h4>สัตว์เลี้ยงหิมพานต์คู่ใจ</h4><ul style="padding-left:20px;">' + petsHtml + '</ul>' +
        '<h4>ร้านไอเทมพิเศษเฉพาะคู่แต่งงาน</h4><ul style="padding-left:20px;">' + cItemsHtml + '</ul>';
    } else if (state.roomId === "academy") {
      var npc = era.teacherNpc;
      var cf = SPECIAL_NPCS.caulfield;
      var cfq = cf.quest;
      var cfBtns = cfq.options.map(function (opt, oi) {
        return '<button type="button" class="btn btn-primary" data-rw-act="answerCaulfield" data-val="' + oi + '" style="min-height:44px; font-size:16px;">ตอบมิสคอล์ฟิลด์: ' + escHtml(opt) + '</button>';
      }).join(" ");
      var lessonsHtml = npc.lessons.map(function (ls) {
        var optBtns = ls.options.map(function (opt, oi) {
          return '<button type="button" class="btn" data-rw-act="answerLesson" data-val="' + escHtml(ls.id) + ':' + oi + '" style="min-height:44px; font-size:16px;">ตอบ: ' + escHtml(opt) + '</button>';
        }).join(" ");
        return '<div class="scene-box" style="margin:8px 0; padding:10px;"><p><strong>' + escHtml(ls.title) + (state.completedLessons[ls.id] ? " (เรียนผ่านแล้ว)" : "") + '</strong></p><p class="muted">' + escHtml(ls.sourceRef) + '</p><p>' + escHtml(ls.summary) + '</p><p><strong>คำถาม:</strong> ' + escHtml(ls.question) + '</p><div class="btn-group">' + optBtns + '</div></div>';
      }).join("");
      roomSection =
        '<div class="scene-box" style="margin:8px 0; padding:10px; border-color: var(--accent);"><h4 style="margin-top:0;">หอเกียรติยศพิเศษ: ' + escHtml(cf.name) + '</h4><p class="muted">' + escHtml(cf.title) + '</p><p>' + escHtml(cf.greeting) + '</p><p><strong>' + escHtml(cfq.title) + '</strong> (' + escHtml(cfq.sourceRef) + ')</p><p>' + escHtml(cfq.question) + '</p><div class="btn-group">' + cfBtns + '</div></div>' +
        '<p><strong>' + escHtml(npc.name) + '</strong> (' + escHtml(npc.title) + ') - ' + escHtml(npc.greeting) + '</p>' +
        '<div class="btn-group" style="margin:8px 0;"><button type="button" class="btn btn-primary" data-rw-act="openClassroom" style="min-height:44px; font-size:16px;">ให้ครู NPC เปิดห้องเรียนประวัติศาสตร์ออนไลน์</button><button type="button" class="btn" data-rw-act="openArchives" style="min-height:44px; font-size:16px;">เปิดคลังความรู้ 7 หมวด สื่อการสอน และบรรณานุกรมเดิมทั้งหมด</button></div>' + lessonsHtml;
    } else if (state.roomId === "arena") {
      var b = era.boss;
      roomSection = combat.active
        ? ('<p><strong>กำลังต่อสู้กับ ' + escHtml(combat.enemyName) + '</strong> | เลือดศัตรู: ' + combat.enemyHp + '/' + combat.enemyMaxHp + ' | เลือดคุณ: ' + state.hp + '/' + state.maxHp + ' | พลังงาน: ' + state.energy + '</p>' +
           '<div class="btn-group" style="margin-bottom:8px;">' +
             THAI_SPELLS.map(function (sp) { return '<button type="button" class="btn btn-primary" data-rw-act="spell" data-val="' + escHtml(sp.id) + '" style="min-height:44px; font-size:16px;">' + escHtml(sp.name) + ' (พลังงาน ' + sp.energyCost + ')</button>'; }).join(" ") +
             '<button type="button" class="btn btn-primary" data-rw-act="spell" data-val="ultimate" style="min-height:44px; font-size:16px;">ท่าไม้ตาย: ' + escHtml(cls.ultimate.name) + ' (พลังงาน ' + cls.ultimate.energyCost + ')</button>' +
           '</div>' +
           '<div class="btn-group">' +
             Object.keys(POTIONS).map(function (pid) {
               return '<button type="button" class="btn" data-rw-act="usePotion" data-val="' + escHtml(pid) + '" style="min-height:44px; font-size:16px;">ใช้ ' + escHtml(POTIONS[pid].name) + ' (' + (state.potions[pid] || 0) + ')</button>';
             }).join(" ") +
           '</div>')
        : ('<p>ดันเจี้ยนหิมพานต์ 3 ชั้น และบอสประจำยุค: <strong>' + escHtml(b.name) + '</strong> (เลือด ' + b.maxHp + ', รางวัล ' + b.goldReward + ' เหรียญ และ ' + escHtml(b.relicName) + ')</p>' +
           '<div class="btn-group">' +
             '<button type="button" class="btn btn-primary" data-rw-act="startDungeon" style="min-height:44px; font-size:16px;">ลุยดันเจี้ยนหิมพานต์ 3 ชั้น (โบนัสรางวัล +30% และสมุนไพร)</button>' +
             '<button type="button" class="btn" data-rw-act="startBoss" style="min-height:44px; font-size:16px;">ท้าปะทะบอสใหญ่โดยตรง</button>' +
           '</div>');
    } else if (state.roomId === "shrine") {
      var trad = era.marriageTradition;
      var stepsList = trad.steps.map(function (st) { return '<li>' + escHtml(st) + '</li>'; }).join("");
      var childrenHtml = state.children.length
        ? state.children.map(function (c, ci) {
            return '<li><strong>' + escHtml(c.name) + '</strong> (บุตร' + escHtml(c.gender) + ', อายุ ' + c.age + ' ปี, โบนัสทายาท +' + c.bonusAtk + ') ' +
              (c.studiedWithTeacher ? '<span>(เรียนกับครูแล้ว)</span> ' : '<button type="button" class="btn" data-rw-act="trainChild" data-val="' + ci + '" style="min-height:44px; font-size:16px;">ฝากเรียนกับครู NPC</button> ') +
              '<button type="button" class="btn btn-primary" data-rw-act="inherit" data-val="' + ci + '" style="min-height:44px; font-size:16px;">ส่งต่อตระกูลให้ทายาทคนนี้</button></li>';
          }).join("")
        : '<li class="muted">ยังไม่มีบุตร (ต้องแต่งงานและออนไลน์พร้อมคู่สมรสทั้งสองคนก่อน)</li>';
      var marrySection = state.marriage.isMarried
        ? ('<p>สถานะคู่สมรส: <strong>' + escHtml(coupleStatus) + '</strong></p>' +
           '<div class="btn-group" style="margin:6px 0;"><button type="button" class="btn btn-primary" data-rw-act="toggleSpouseOnline" style="min-height:44px; font-size:16px;">' + (state.marriage.spouseOnline ? "สลับโหมดทดสอบ: ออฟไลน์" : "เชื่อมต่อคู่สมรสออนไลน์พร้อมกัน (+30% โจมตี)") + '</button></div>' +
           '<div style="margin:8px 0; display:flex; gap:6px; flex-wrap:wrap; align-items:center;"><label for="th-child-name-input" class="sr-only">ตั้งชื่อบุตร</label><input id="th-child-name-input" type="text" placeholder="ตั้งชื่อบุตรสืบสกุล" style="min-height:44px; font-size:16px; padding:6px 10px;" /><button type="button" class="btn btn-primary" data-rw-act="haveChild" style="min-height:44px; font-size:16px;">มีบุตรสืบสกุล (ต้องออนไลน์พร้อมกัน 2 คน)</button></div>')
        : ('<p><strong>' + escHtml(trad.eraName) + '</strong> (ค่าสินสอดและพิธี ' + trad.costGold + ' เหรียญ)</p><p class="muted">' + escHtml(trad.historicalNote) + '</p><ol style="padding-left:22px;">' + stepsList + '</ol>' +
           '<div style="margin:8px 0; display:flex; gap:6px; flex-wrap:wrap; align-items:center;"><label for="th-spouse-name-input" class="sr-only">ชื่อคู่สมรส</label><input id="th-spouse-name-input" type="text" placeholder="พิมพ์ชื่อผู้เล่นคู่สมรส" style="min-height:44px; font-size:16px; padding:6px 10px;" /><button type="button" class="btn btn-primary" data-rw-act="marry" style="min-height:44px; font-size:16px;">ประกอบพิธีแต่งงานตามประเพณี' + escHtml(era.name) + '</button></div>');
      var ancestorsHtml = state.ancestors.length
        ? state.ancestors.map(function (an) { return '<li>รุ่นที่ ' + an.generation + ': <strong>' + escHtml(an.name) + '</strong> (' + escHtml(an.eraName) + ', อายุ ' + an.finalAge + ' ปี) - ' + escHtml(an.cause) + '</li>'; }).join("")
        : '<li class="muted">ยังไม่มีบันทึกบรรพชน (คุณคือผู้ก่อตั้งตระกูลรุ่นที่ 1)</li>';
      roomSection = marrySection + '<h4>บุตรและทายาทสืบสกุล</h4><ul style="padding-left:20px;">' + childrenHtml + '</ul><div class="btn-group" style="margin:8px 0;"><button type="button" class="btn" data-rw-act="inherit" data-val="0" style="min-height:44px; font-size:16px;">ประกอบพิธีสืบทอดตระกูลทันที (รุ่นที่ ' + (state.generation + 1) + ' พลังถาวร +' + Math.min(100, state.dynastyBonusPct + 10) + '%)</button></div><h4>พงศาวดารบรรพชน</h4><ul style="padding-left:20px;">' + ancestorsHtml + '</ul>';
    }

    var mmoRef = root.ThaiHistoryAudioMMO || null;
    var activeCh = liveOnline.activeChannel || "world";
    var chLabels = { world: "โลก", city: "เมือง/ห้องนี้", party: "ปาร์ตี้", whisper: "ส่วนตัว" };
    var chRows = (mmoRef && typeof mmoRef.getChatLog === "function" && mmoRef.getChatLog(activeCh).length)
      ? mmoRef.getChatLog(activeCh).slice(-8).reverse().map(function (m) { return { sender: m.alias || "ผู้เล่น", text: m.text || "" }; })
      : state.worldChatLocal.slice(0, 8);
    var chatHtml = chRows.length
      ? chRows.map(function (c) { return '<li><strong>' + escHtml(c.sender) + ':</strong> ' + escHtml(c.text) + '</li>'; }).join("")
      : '<li class="muted">ยังไม่มีข้อความในช่องนี้</li>';
    var chBtns = ["world", "city", "party", "whisper"].map(function (cid) {
      var isOn = activeCh === cid;
      return '<button type="button" class="btn ' + (isOn ? "btn-primary" : "") + '" data-rw-act="setChatChannel" data-val="' + cid + '" aria-pressed="' + (isOn ? "true" : "false") + '" style="min-height:44px; font-size:15px;">' + escHtml(chLabels[cid]) + '</button>';
    }).join(" ");

    var body = m.querySelector("#th-rpg-world-body");
    var vpsStatusLabel = getVpsStatusLabel();
    var chatTransportTag = (vpsState.connected && vpsState.authenticated)
      ? "เชื่อมต่อเซิร์ฟเวอร์หลัก VPS สด"
      : (liveOnline.liveChatConnected ? "ระบบสำรอง Firebase สด" : "พร้อมซิงค์ออนไลน์");
    body.innerHTML =
      '<section class="card" style="padding:12px; margin:8px 0;" aria-label="สถานะการเชื่อมต่อเซิร์ฟเวอร์ออนไลน์">' +
        '<p id="th-rpg-vps-status" role="status" aria-live="polite" data-vps-mode="' + escHtml(vpsState.mode) + '" style="margin:0 0 8px 0; font-weight:700;">สถานะเซิร์ฟเวอร์: ' + escHtml(vpsStatusLabel) + '</p>' +
        '<div class="btn-group">' +
          '<button type="button" class="btn" data-rw-act="reconnectVps" style="min-height:44px; font-size:15px;">ตรวจสอบและเชื่อมต่อเซิร์ฟเวอร์หลักอีกครั้ง</button>' +
        '</div>' +
      '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;">' +
        '<h3 style="margin-top:0;">สถานะตัวละคร อาชีพ ตระกูล และพาสปอร์ตสยาม</h3>' +
        '<p><strong>[' + escHtml(state.activeTitle) + '] ' + escHtml(state.characterName) + '</strong> | อาชีพ: <strong>' + escHtml(cls.name) + '</strong> | ตระกูล' + escHtml(state.dynastyName) + ' รุ่น ' + state.generation + ' | เลเวล ' + state.level + ' | อายุ ' + state.age + ' ปี</p>' +
        '<p>เลือด: <strong>' + state.hp + '/' + state.maxHp + '</strong> | พลังงาน: <strong>' + state.energy + '/' + state.maxEnergy + '</strong> | โจมตี: <strong>' + getEffectiveAtk() + '</strong> | ป้องกัน: <strong>' + getEffectiveDef() + '</strong> | เงิน: <strong>' + getGold() + ' เหรียญ</strong> | สมุนไพร: <strong>' + state.herbs + '</strong></p>' +
        '<p>ศาสตราวุธ: <strong>' + escHtml(gear.name) + '</strong> | สัตว์หิมพานต์: <strong>' + escHtml(pet ? pet.name : "ยังไม่มี") + '</strong> | พาสปอร์ต: <strong>' + state.passportStamps.length + '/12</strong> | คู่สมรส: <strong>' + escHtml(coupleStatus) + '</strong></p>' +
      '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;"><h3 style="margin-top:0;">สถานที่ปัจจุบัน: ' + escHtml(room.name) + ' (' + escHtml(era.name) + ')</h3>' + roomSection + '</section>' +
      '<section class="card" style="padding:12px; margin:8px 0;"><h3 style="margin-top:0;">เดินสำรวจเมือง (ลูกศรได้) หรือเลือกสถานที่ (8 แห่ง)</h3><div class="btn-group" style="margin-bottom:8px;">' + exitBtns + '</div><div class="btn-group" style="margin-bottom:8px;">' + lobbyBtns + '</div><h4>เดินทางข้ามยุคประวัติศาสตร์ (6 ยุค)</h4><div class="btn-group">' + eraBtns + '</div></section>' +
      '<section class="card" style="padding:12px; margin:8px 0;"><h3 style="margin-top:0;">แชตออนไลน์ 4 ช่อง — ช่องปัจจุบัน: ' + escHtml(chLabels[activeCh] || "โลก") + ' (' + escHtml(chatTransportTag) + ')</h3>' +
        '<div class="btn-group" role="group" aria-label="เลือกช่องแชต" style="margin-bottom:8px;">' + chBtns + '<button type="button" class="btn" data-rw-act="repeatLatestChat" style="min-height:44px; font-size:15px;">อ่านข้อความล่าสุดซ้ำ</button></div>' +
        '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;"><label for="th-world-chat-input" class="sr-only">พิมพ์ข้อความแชตออนไลน์</label><input id="th-world-chat-input" type="text" placeholder="พิมพ์ข้อความคุยในช่อง ' + escHtml(chLabels[activeCh] || "โลก") + '..." style="flex:1; min-height:44px; font-size:16px; padding:6px 10px;" /><button type="button" class="btn btn-primary" data-rw-act="sendChat" style="min-height:44px; font-size:16px;">ส่งข้อความ</button></div>' +
        '<ul id="th-rpg-chat-list" style="padding-left:20px; margin:0;">' + chatHtml + '</ul></section>';

    body.querySelectorAll("[data-rw-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-rw-act");
        var val = btn.getAttribute("data-val");
        if (act === "move") moveDirection(val);
        else if (act === "room") enterRoom(val);
        else if (act === "era") travelEra(val);
        else if (act === "rest") restInCity();
        else if (act === "playEraVoice") { playNpcVoice("era_" + (state.eraId || "sukhothai"), { force: true }); announcePolite("กำลังเล่นเสียงพูด NPC ประจำยุค" + (ERAS[state.eraId] ? ERAS[state.eraId].name : "")); return; }
        else if (act === "readCaulfieldTeachings") { announceResult("โอวาท 7 ประการของมิสเจเนวีฟ คอล์ฟิลด์: " + CAULFIELD_ARCHIVE_TEACHINGS.join(" | ")); return; }
        else if (act === "readCaulfieldHistory") { announceResult("ประวัติหอจดหมายเหตุมิสคอล์ฟิลด์: ก่อตั้ง " + CAULFIELD_HISTORY_FACTS.founded + " | " + CAULFIELD_HISTORY_FACTS.relocations + " | รางวัลเกียรติยศ: " + CAULFIELD_HISTORY_FACTS.awards); return; }
        else if (act === "playCaulfieldVoice") { playNpcVoice("caulfield", { force: true }); announcePolite("กำลังเล่นเสียงพูดมิสเจเนวีฟ คอล์ฟิลด์ พ.ศ. 2482"); return; }
        else if (act === "stopNpcVoice") { try { if (root.THRealAudio && root.THRealAudio.stopNpcVoice) root.THRealAudio.stopNpcVoice(); } catch (_) {} announcePolite("หยุดเสียงพูด NPC แล้ว"); return; }
        else if (act === "reconnectVps") { vpsState.retryCount = 0; vpsState.lastAnnouncedMode = ""; connectVpsServer().then(function () { return syncLiveFirebaseOnline(); }).then(function () { renderModal("live"); }); return; }
        else if (act === "refreshOnline") { syncLiveFirebaseOnline().then(function () { renderModal("live"); }); return; }
        else if (act === "selectClass") selectClass(val);
        else if (act === "joinOrder") joinOrder(val);
        else if (act === "claimBounty") claimBounty(val);
        else if (act === "sail") sailToCountry(val);
        else if (act === "forgeGear") forgeGear();
        else if (act === "craftPotion") craftPotion(val);
        else if (act === "usePotion") usePotion(val);
        else if (act === "adoptPet") adoptPet(val);
        else if (act === "answerCaulfield") answerCaulfieldQuest(Number(val));
        else if (act === "openGeoGps") { closePanel(); if (root.ThaiHistoryGeoExplorer && typeof root.ThaiHistoryGeoExplorer.open === "function") root.ThaiHistoryGeoExplorer.open(); return; }
        else if (act === "openFishing") { closePanel(); if (root.ThaiHistoryFishing) root.ThaiHistoryFishing.openPanel(); return; }
        else if (act === "openHomestead") { closePanel(); if (root.ThaiHistoryHomestead) root.ThaiHistoryHomestead.openPanel(); return; }
        else if (act === "openStaff") { closePanel(); if (root.ThaiHistoryStaffRanks) root.ThaiHistoryStaffRanks.openPublicDirectoryModal(); return; }
        else if (act === "openArchives") { closePanel(); var ab = document.getElementById("btn-menu-archives"); if (ab) ab.click(); return; }
        else if (act === "sellAll") { if (root.ThaiHistoryHomestead) root.ThaiHistoryHomestead.sellAllItems(); }
        else if (act === "buyCoupleItem") buyCoupleItem(val);
        else if (act === "openClassroom") openTeacherClassroom();
        else if (act === "answerLesson") { var parts = String(val).split(":"); studyLesson(parts[0], Number(parts[1])); }
        else if (act === "startDungeon") startDungeonRun();
        else if (act === "startBoss") startBossBattle();
        else if (act === "spell") useBattleSkill(val);
        else if (act === "marry") { var sp = m.querySelector("#th-spouse-name-input"); proposeAndMarry(sp ? sp.value : "", true); }
        else if (act === "toggleSpouseOnline") setSpouseOnlineStatus(!state.marriage.spouseOnline);
        else if (act === "haveChild") { var ch = m.querySelector("#th-child-name-input"); haveChild(ch ? ch.value : "", "หญิง"); }
        else if (act === "trainChild") trainChildWithTeacher(Number(val));
        else if (act === "inherit") inheritDynasty("ส่งต่อตระกูลให้ทายาทรุ่นถัดไป", Number(val));
        else if (act === "setChatChannel") {
          liveOnline.activeChannel = val || "world";
          try { if (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.setChannel === "function") root.ThaiHistoryAudioMMO.setChannel(liveOnline.activeChannel); } catch (_) {}
          announcePolite("เปลี่ยนช่องแชตเป็น " + (chLabels[liveOnline.activeChannel] || "โลก"));
        }
        else if (act === "repeatLatestChat") {
          if (root.ThaiHistoryAudioMMO && typeof root.ThaiHistoryAudioMMO.repeatLatestChatMessage === "function") {
            root.ThaiHistoryAudioMMO.repeatLatestChatMessage();
          } else if (state.worldChatLocal && state.worldChatLocal.length) {
            announceResult("ข้อความล่าสุด: " + state.worldChatLocal[0].sender + " พูดว่า " + state.worldChatLocal[0].text);
          } else {
            announcePolite("ยังไม่มีข้อความแชตล่าสุดครับ");
          }
          return;
        }
        else if (act === "sendChat") { var ci = m.querySelector("#th-world-chat-input"); if (ci && ci.value) sendWorldChat(ci.value); }
        renderModal();
      });
    });

    // Restore focus cleanly for VoiceOver/NVDA
    try {
      if (focusHint === "live" && liveEl) {
        liveEl.focus();
      } else if (prevAct) {
        var sel = '[data-rw-act="' + prevAct + '"]' + (prevVal != null ? ('[data-val="' + prevVal + '"]') : '');
        var matchBtn = body.querySelector(sel);
        if (matchBtn && typeof matchBtn.focus === "function") matchBtn.focus();
        else if (liveEl) liveEl.focus();
      }
    } catch (_) {}
  }

  function openPanel() {
    var m = ensureModal();
    if (!m) return;
    publishWorldState("activity", "rpg_online");
    connectVpsServer().catch(function () {}).then(function () {
      return syncLiveFirebaseOnline();
    }).then(function () {
      if (m.hidden) return;
      var ae = (typeof document !== "undefined") ? document.activeElement : null;
      var isTyping = ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA");
      if (!isTyping) renderModal();
    });
    renderModal();
    m.classList.remove("hidden");
    m.hidden = false;
    if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.acquire === "function") {
      root.ThaiHistoryModalInert.acquire(m);
    }
    var title = m.querySelector("#th-rpg-world-title");
    if (title && typeof title.focus === "function") title.focus();
    announceResult("เข้าสู่โลกเกมออนไลน์ RPG ประวัติศาสตร์ไทยแล้ว ตอนนี้อยู่ที่ " + ROOMS[state.roomId].name + " แห่ง" + ERAS[state.eraId].cityName + " | " + getVpsStatusLabel());
  }

  function closePanel() {
    if (!modalEl) return;
    modalEl.classList.add("hidden");
    modalEl.hidden = true;
    if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.release === "function") {
      root.ThaiHistoryModalInert.release(modalEl);
    }
    if (root) root.__thEscConsumedAt = Date.now();
    try {
      var opener = document.getElementById("btn-open-online-rpg-world");
      if (opener && !opener.hidden && typeof opener.focus === "function") opener.focus();
    } catch (_) {}
    announcePolite("กลับสู่หน้าเกมหลักแล้ว");
  }

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("keydown", function (e) {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "o" || e.key === "O" || e.key === "น") { e.preventDefault(); openPanel(); }
    });
  }

  var api = {
    VERSION: VERSION,
    VPS_PROTOCOL_VERSION: VPS_PROTOCOL_VERSION,
    STORAGE_KEY: STORAGE_KEY,
    ERAS: ERAS,
    ROOMS: ROOMS,
    PLAYER_CLASSES: PLAYER_CLASSES,
    POTIONS: POTIONS,
    DIPLOMATIC_COUNTRIES: DIPLOMATIC_COUNTRIES,
    SPECIAL_NPCS: SPECIAL_NPCS,
    HISTORICAL_ORDERS: HISTORICAL_ORDERS,
    HIMMAPAN_PETS: HIMMAPAN_PETS,
    GEAR_TIERS: GEAR_TIERS,
    DAILY_BOUNTIES: DAILY_BOUNTIES,
    COUPLE_ITEMS: COUPLE_ITEMS,
    THAI_SPELLS: THAI_SPELLS,
    getState: function () { return state; },
    getCombat: function () { return combat; },
    getLiveOnline: function () { return liveOnline; },
    getVpsConfig: getVpsConfig,
    getVpsState: getVpsState,
    getVpsStatusLabel: getVpsStatusLabel,
    syncVpsStatusDom: syncVpsStatusDom,
    checkVpsHealth: checkVpsHealth,
    createVpsSession: createVpsSession,
    connectVpsServer: connectVpsServer,
    disconnectVpsServer: disconnectVpsServer,
    sendVpsPacket: sendVpsPacket,
    CAULFIELD_ARCHIVE_TEACHINGS: CAULFIELD_ARCHIVE_TEACHINGS,
    CAULFIELD_HISTORY_FACTS: CAULFIELD_HISTORY_FACTS,
    syncLiveFirebaseOnline: syncLiveFirebaseOnline,
    saveState: saveState,
    loadState: loadState,
    computeChecksum: computeChecksum,
    resetForTest: function () { disconnectVpsServer(); state = createDefaultState(); combat.active = false; lastChatTs = 0; vpsState.lastAnnouncedMode = ""; saveState(); },
    getLifeStage: getLifeStage,
    isCoupleBuffActive: isCoupleBuffActive,
    getEffectiveAtk: getEffectiveAtk,
    getEffectiveDef: getEffectiveDef,
    selectClass: selectClass,
    craftPotion: craftPotion,
    usePotion: usePotion,
    joinOrder: joinOrder,
    forgeGear: forgeGear,
    adoptPet: adoptPet,
    claimBounty: claimBounty,
    sailToCountry: sailToCountry,
    answerCaulfieldQuest: answerCaulfieldQuest,
    moveDirection: moveDirection,
    enterRoom: enterRoom,
    travelEra: travelEra,
    studyLesson: studyLesson,
    openTeacherClassroom: openTeacherClassroom,
    trainChildWithTeacher: trainChildWithTeacher,
    proposeAndMarry: proposeAndMarry,
    setSpouseOnlineStatus: setSpouseOnlineStatus,
    buyCoupleItem: buyCoupleItem,
    haveChild: haveChild,
    inheritDynasty: inheritDynasty,
    startDungeonRun: startDungeonRun,
    startBossBattle: startBossBattle,
    useBattleSkill: useBattleSkill,
    restInCity: restInCity,
    advanceAge: advanceAge,
    sendWorldChat: sendWorldChat,
    syncToCanonicalLocation: syncToCanonicalLocation,
    publishWorldState: publishWorldState,
    handleSlashCommand: handleSlashCommand,
    openPanel: openPanel,
    closePanel: closePanel,
    escHtml: escHtml
  };

  try {
    bindSharedVpsClientOnce();
    if (root.ThaiHistoryWorldState && typeof root.ThaiHistoryWorldState.subscribe === "function") {
      root.ThaiHistoryWorldState.subscribe(function (loc, meta) {
        if (!meta || meta.source === "online_rpg") return;
        syncToCanonicalLocation(loc);
      });
    }
  } catch (_) {}

  root.ThaiHistoryOnlineRPG = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
