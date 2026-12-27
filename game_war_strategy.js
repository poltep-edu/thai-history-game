/* THAI HISTORY – LIFE THROUGH TIME (v14.16 Action-Tactical Historical War Strategy Engine)
 * Upgraded from v14.14 with:
 * 1. Real Era Weapon & War Mount/Vehicle Loadout Selection (ancient, gunpowder, modern)
 * 2. Visceral Blow-by-Blow Combat: HP, Armor, Supply, Ultimate Rage Gauge (0-100%)
 * 3. Enemy Telegraph & Counter-Play (read enemy boss wind-up & Parry/Counter for Critical Hit!)
 * 4. Dynamic Battlefield Events & Boss Enrage Phase (<40% HP)
 * 5. Stereo Web Audio Combat SFX & Haptics via ThaiHistoryCombatSFX
 * 6. Commander Rank Progression (พลทหาร -> เจ้าพระยาแม่ทัพใหญ่)
 * 7. Full 14 Historical Campaigns (Sukhothai to B.E. 2569) & 100% VoiceOver/NVDA Accessibility
 */
(function () {
  "use strict";

  var WAR_VERSION = "19.1.0";
  var WAR_RECORDS_KEY = "th_war_strategy_records_v14";

  var WEAPONS_BY_ERA = {
    ancient: [
      { id: "twin_swords", name: "ดาบสองมือเหล็กน้ำพี้", atk: 24, crit: 0.32, pierce: 6, sfx: "sword", desc: "ฟันรัวดุดัน โอกาสติดคริติคอลสูง 32%" },
      { id: "ngao_halberd", name: "พระแสงของ้าวศึก", atk: 27, crit: 0.22, pierce: 14, sfx: "sword", desc: "ฟาดหนักเจาะเกราะช้างศึกและโล่ได้ยอดเยี่ยม" },
      { id: "fire_spears", name: "หอกซัดและธนูไฟ", atk: 21, crit: 0.26, pierce: 10, sfx: "sword", desc: "โจมตีระยะกลาง เผาเสบียงและลดขวัญข้าศึกได้ดี" }
    ],
    gunpowder: [
      { id: "musket_volley", name: "ปืนคาบศิลาชุดยิงประสาน", atk: 26, crit: 0.28, pierce: 12, sfx: "gun", desc: "ยิงทะลุแนวโล่ แม่นยำและกดดันแนวหน้าต่อเนื่อง" },
      { id: "field_cannon", name: "ปืนใหญ่สนามและปืนเสือหมอบ", atk: 31, crit: 0.20, pierce: 18, sfx: "gun", desc: "อานุภาพทำลายล้างสูง ระเบิดเกราะค่ายศัตรูกระจุย" },
      { id: "athamat_blades", name: "ดาบอาทมาตคู่ประจัญบาน", atk: 24, crit: 0.36, pierce: 8, sfx: "sword", desc: "คล่องตัวสูง จังหวะสวนกลับและคริติคอลโหดที่สุด" }
    ],
    modern: [
      { id: "service_rifle", name: "ปืนเล็กยาวและหน่วยรบเคลื่อนที่เร็ว", atk: 25, crit: 0.30, pierce: 10, sfx: "gun", desc: "ยิงคุมพื้นที่ต่อเนื่อง ปรับแผนได้ไวทุกสถานการณ์" },
      { id: "artillery_support", name: "ปืนใหญ่สนับสนุนและแนวป้องกัน", atk: 30, crit: 0.22, pierce: 18, sfx: "gun", desc: "อำนาจการยิงหนัก ทำลายที่มั่นและเกราะฝ่ายตรงข้าม" },
      { id: "radar_drone", name: "ระบบเรดาร์ตรวจการณ์และโดรนชี้เป้า", atk: 23, crit: 0.38, pierce: 14, sfx: "gun", desc: "ชี้เป้าจุดอ่อนแม่นยำ เพิ่มโอกาสคริติคอลและสนับสนุนการทูต" }
    ]
  };

  var MOUNTS_BY_ERA = {
    ancient: [
      { id: "war_elephant", name: "ช้างศึกหุ้มเกราะ", hpBonus: 25, armorBonus: 22, chargeDmg: 28, dodge: 0.08, desc: "เลือดและเกราะหนา พุ่งชนฉีกแนวรับศัตรูสะเทือนแผ่นดิน" },
      { id: "war_horse", name: "ม้าศึกเร็วลาดตระเวน", hpBonus: 10, armorBonus: 10, chargeDmg: 24, dodge: 0.24, desc: "หลบหลีกการโจมตีได้สูง ตีโอบเร็วและประหยัดเสบียง" },
      { id: "war_boat", name: "กองเรือรบพายแม่น้ำ", hpBonus: 15, armorBonus: 16, chargeDmg: 25, dodge: 0.16, desc: "สมดุลทั้งรุกและรับ ลำเลียงเสบียงไม่ขาดมือ" }
    ],
    gunpowder: [
      { id: "cannon_elephant", name: "ช้างศึกบรรทุกปืนใหญ่", hpBonus: 25, armorBonus: 22, chargeDmg: 30, dodge: 0.08, desc: "เกราะแข็งแกร่ง พุ่งชาร์จพร้อมยิงถล่มแนวค่าย" },
      { id: "raider_cavalry", name: "กองม้าเร็วกองโจร", hpBonus: 10, armorBonus: 10, chargeDmg: 24, dodge: 0.26, desc: "หลบหลีกสูงมาก ตัดเสบียงและลอบตีโอบได้เฉียบขาด" },
      { id: "gunboat", name: "เรือกำปั่นรบและเรือปืน", hpBonus: 18, armorBonus: 18, chargeDmg: 28, dodge: 0.14, desc: "อำนาจการยิงสนับสนุนสูง ปกป้องลำน้ำและปากอ่าว" }
    ],
    modern: [
      { id: "armored_vehicle", name: "รถหุ้มเกราะยุทธวิธี", hpBonus: 26, armorBonus: 24, chargeDmg: 28, dodge: 0.10, desc: "เกราะหนาสุดขีด ลดความเสียหายจากการปะทะหนัก" },
      { id: "helicopter_unit", name: "เฮลิคอปเตอร์และกำลังทางอากาศ", hpBonus: 14, armorBonus: 12, chargeDmg: 29, dodge: 0.22, desc: "เคลื่อนที่ข้ามภูมิประเทศเร็ว ส่งเสบียงและโจมตีแม่นยำ" },
      { id: "patrol_unit", name: "ขบวนรถลาดตระเวนเร็ว", hpBonus: 12, armorBonus: 14, chargeDmg: 24, dodge: 0.25, desc: "หลบหลีกสูง คล่องตัว และดูแลพื้นที่พลเรือนได้ทั่วถึง" }
    ]
  };

  var COMMANDER_RANKS = [
    { minXp: 0, title: "พลทหารอาสา" },
    { minXp: 100, title: "นายกองหน้า" },
    { minXp: 250, title: "หมื่นพิทักษ์เขต" },
    { minXp: 450, title: "ขุนศึกผู้กล้า" },
    { minXp: 700, title: "หลวงณรงค์เดช" },
    { minXp: 1000, title: "พระยอดยุทธศาสตร์" },
    { minXp: 1400, title: "พระยาพิชัยสงคราม" },
    { minXp: 1900, title: "เจ้าพระยาแม่ทัพใหญ่" }
  ];

  var WAR_CAMPAIGNS = [
    {
      id: "khun_samchon", order: 1, eraTier: "ancient",
      era: "สมัยสุโขทัยตอนต้น", yearLabel: "พุทธศตวรรษที่ 19",
      title: "1. ศึกขุนสามชนเจ้าเมืองฉอด",
      cities: "เมืองตาก และกรุงสุโขทัย",
      terrain: "แนวป่าเขาชายแดนตะวันตกและทุ่งเชิงเขาเมืองตาก",
      weapons: "หอก ดาบ แหลน และโล่หนัง",
      animalsAndVehicles: "ช้างศึก (ช้างทรงเบกพล) ม้าศึก และเกวียนลำเลียงเสบียง",
      enemyCommander: "ขุนสามชนเจ้าเมืองฉอด",
      botProfileId: "decisive",
      ultimateName: "ขับช้างเบกพลชนช้างผ่ากลางทัพ",
      isContemporaryDiplomacy: false,
      briefing: "เสียงกลองศึกดังสนั่นเชิงเขาเมืองตาก ขุนสามชนเจ้าเมืองฉอดขับทัพช้างบุกประชิดแนวหน้า คุณต้องจับอาวุธ คุมขบวนช้างศึก และปะทะชี้ชะตาเพื่อปกป้องเมืองตากให้ได้",
      historicalLesson: "จารึกหลักที่ 1 บันทึกว่าพ่อขุนรามคำแหงมหาราชขณะพระชนมายุ 19 พรรษาทรงขับช้างเบกพลเข้าชนช้างกับขุนสามชนจนข้าศึกแตกพ่าย แสดงให้เห็นบทบาทของช้างศึกในประวัติศาสตร์ไทยตั้งแต่ยุคสุโขทัย"
    },
    {
      id: "chang_phueak", order: 2, eraTier: "ancient",
      era: "สมัยกรุงศรีอยุธยาตอนต้นถึงกลาง", yearLabel: "พ.ศ. 2091 ถึง 2112",
      title: "2. ศึกช้างเผือกและยุทธการกรุงศรีอยุธยาครั้งแรก",
      cities: "กรุงศรีอยุธยา ทุ่งภูเขาทอง และเมืองพิษณุโลก",
      terrain: "ทุ่งราบลุ่มแม่น้ำเจ้าพระยา ป้อมกำแพงเมือง และคลองรอบพระนคร",
      weapons: "ง้าว ดาบสองมือ ปืนคาบศิลาชุดแรก และปืนใหญ่สำริด",
      animalsAndVehicles: "ช้างทรง ช้างศึก ม้าศึก และเรือรบพายแม่น้ำ",
      enemyCommander: "แม่ทัพหงสาวดี",
      botProfileId: "decisive",
      ultimateName: "กระบวนช้างศึกฝ่าวงล้อมทุ่งภูเขาทอง",
      isContemporaryDiplomacy: false,
      briefing: "กองทัพหงสาวดียกประชิดทุ่งภูเขาทองจนฝุ่นตลบ คุณต้องคุมทัพช้างและกองเรือแม่น้ำต้านทานการบุกทะลวงและป้องกันแนวกำแพงพระนครสุดกำลัง",
      historicalLesson: "ในศึก พ.ศ. 2091 สมเด็จพระสุริโยทัยทรงสละพระชนม์ชีพบนหลังช้างเพื่อปกป้องพระราชสวามี และต่อมาการรักษากำแพงเมืองกับความร่วมมือของหัวเมืองกลายเป็นหัวใจสำคัญของการป้องกันกรุงศรีอยุธยา"
    },
    {
      id: "yutthahatthi", order: 3, eraTier: "ancient",
      era: "สมัยสมเด็จพระนเรศวรมหาราช", yearLabel: "พ.ศ. 2135",
      title: "3. สงครามยุทธหัตถี ณ หนองสาหร่าย",
      cities: "ตำบลหนองสาหร่าย เมืองสุพรรณบุรี และค่ายหลวง",
      terrain: "ทุ่งกว้างสลับป่าโปร่งและลำน้ำหนองสาหร่าย",
      weapons: "พระแสงของ้าว ดาบ หอกซัด และปืนคาบศิลา",
      animalsAndVehicles: "ช้างทรง (เจ้าพระยาไชยานุภาพ) ม้าเร็วลาดตระเวน และเกวียนเสบียง",
      enemyCommander: "พระมหาอุปราชาแห่งหงสาวดี",
      botProfileId: "decisive",
      ultimateName: "ยุทธหัตถีฟาดพระแสงของ้าวสะท้านแผ่นดิน",
      isContemporaryDiplomacy: false,
      briefing: "ช้างทรงตกมันบุกฝ่ากลางวงล้อมข้าศึก ณ หนองสาหร่าย เสียงปืนคาบศิลาและเสียงช้างร้องก้องทุ่ง ถึงเวลาจับพระแสงของ้าววัดฝีมือตัดสินชะตาบ้านเมืองแบบตัวต่อตัว",
      historicalLesson: "ชัยชนะในสงครามยุทธหัตถี พ.ศ. 2135 สร้างความมั่นคงให้กรุงศรีอยุธยายาวนานกว่าศตวรรษ และสะท้อนทั้งความกล้าหาญและการจัดกระบวนทัพช้าง ม้า และพลเดินเท้าอย่างเป็นระบบ"
    },
    {
      id: "ayutthaya_2", order: 4, eraTier: "gunpowder",
      era: "สมัยกรุงศรีอยุธยาตอนปลาย", yearLabel: "พ.ศ. 2308 ถึง 2310",
      title: "4. สงครามเสียกรุงศรีอยุธยาครั้งที่ 2",
      cities: "เกาะเมืองกรุงศรีอยุธยา ค่ายบางระจัน และคลองรอบกรุง",
      terrain: "เกาะเมืองล้อมด้วยแม่น้ำสามสายและทุ่งน้ำหลาก",
      weapons: "ปืนใหญ่ประจำป้อม ปืนคาบศิลา หอก ดาบ และไฟเผาค่าย",
      animalsAndVehicles: "เรือรบพาย เรือลำเลียงเสบียง ช้าง และม้าสื่อสาร",
      enemyCommander: "แม่ทัพเนเมียวสีหบดีและมังมหานรธา",
      botProfileId: "logistics",
      ultimateName: "ระดมปืนใหญ่ป้อมพระนครและตีฝ่าวงล้อม",
      isContemporaryDiplomacy: false,
      briefing: "ข้าศึกตั้งค่ายล้อมรอบกรุงพร้อมยิงปืนใหญ่ถล่มกำแพงไม่หยุด คุณต้องคุมปืนใหญ่และกองเรือตีโต้ หรือเจาะวงล้อมรักษาไพร่พลให้รอดเพื่อกอบกู้แผ่นดิน",
      historicalLesson: "การล้อมกรุง พ.ศ. 2308 ถึง 2310 แสดงให้เห็นว่าการตั้งรับในเมืองโดยขาดการส่งกำลังบำรุงและการประสานงานหัวเมืองย่อมเสียเปรียบในระยะยาว ซึ่งกลายเป็นบทเรียนสำคัญในยุคธนบุรีและรัตนโกสินทร์"
    },
    {
      id: "thonburi_unification", order: 5, eraTier: "gunpowder",
      era: "สมัยกรุงธนบุรี", yearLabel: "พ.ศ. 2310 ถึง 2313",
      title: "5. สงครามกู้เอกราชและปราบชุมนุมสมัยธนบุรี",
      cities: "เมืองจันทบุรี ปากน้ำเจ้าพระยา กรุงธนบุรี และค่ายโพธิ์สามต้น",
      terrain: "ชายฝั่งทะเลตะวันออก ลำน้ำเจ้าพระยา และค่ายริมแม่น้ำ",
      weapons: "ปืนคาบศิลา ปืนใหญ่เรือ ดาบ และหอก",
      animalsAndVehicles: "กองเรือรบต่อใหม่จากจันทบุรี เรือลำเลียง และม้าศึก",
      enemyCommander: "กองกำลังค่ายโพธิ์สามต้นและชุมนุมคู่แข่ง",
      botProfileId: "defender",
      ultimateName: "ทุบหม้อข้าวบุกตะลุยตีค่ายโพธิ์สามต้น",
      isContemporaryDiplomacy: false,
      briefing: "กองเรือรบจากจันทบุรีแล่นทวนน้ำเจ้าพระยาเข้าประชิดค่ายโพธิ์สามต้น เสียงปืนใหญ่เรือคำรามก้องลำน้ำ คุณต้องบุกยึดค่ายข้าศึกให้แตกในศึกเดียวเพื่อกอบกู้เอกราช",
      historicalLesson: "งานศึกษาประวัติศาสตร์จำแนกสงครามสมัยธนบุรีเป็น 3 ด้าน คือ การปราบชุมนุมทางการเมือง การป้องกันราชอาณาจักร และการขยายอำนาจ โดยความเร็วในการรวมกำลังทางน้ำและเสบียงคือหัวใจความสำเร็จ"
    },
    {
      id: "bangkhaeo_asaewunki", order: 6, eraTier: "gunpowder",
      era: "สมัยกรุงธนบุรี", yearLabel: "พ.ศ. 2317 ถึง 2318",
      title: "6. ศึกบางแก้วและศึกอะแซหวุ่นกี้",
      cities: "ค่ายบางแก้ว เมืองราชบุรี และเมืองพิษณุโลก",
      terrain: "ค่ายระเนียดริมแม่น้ำแม่กลอง และป้อมกำแพงเมืองพิษณุโลก",
      weapons: "ปืนคาบศิลา ปืนใหญ่สนาม ดาบ และค่ายสนาม",
      animalsAndVehicles: "ช้างลำเลียง ม้าเร็วสื่อสาร และเรือลำเลียงแม่น้ำ",
      enemyCommander: "อะแซหวุ่นกี้",
      botProfileId: "logistics",
      ultimateName: "ปิดล้อมตัดเสบียงบางแก้วและตีโต้หน้าค่ายพิษณุโลก",
      isContemporaryDiplomacy: false,
      briefing: "ขุนศึกเฒ่าอะแซหวุ่นกี้ยกทัพเชี่ยวชาญศึกเข้าประชิดเมืองพิษณุโลก ปืนใหญ่คำรามรอบกำแพงเมือง คุณต้องอ่านเกมให้ขาด คุมแนวรับและตีสวนให้ข้าศึกสะท้าน",
      historicalLesson: "ศึกบางแก้วพิสูจน์ว่าการล้อมตัดเสบียงเอาชนะได้โดยลดการสูญเสีย ส่วนศึกอะแซหวุ่นกี้ที่พิษณุโลกแสดงถึงวินัยการรบและการเจรจาเชิงจิตวิทยาที่สร้างชื่อเสียงให้เจ้าพระยาจักรี"
    },
    {
      id: "nine_armies", order: 7, eraTier: "gunpowder",
      era: "สมัยรัตนโกสินทร์ตอนต้น (รัชกาลที่ 1)", yearLabel: "พ.ศ. 2328",
      title: "7. สงครามเก้าทัพ ณ ทุ่งลาดหญ้า",
      cities: "ทุ่งลาดหญ้า เมืองกาญจนบุรี กรุงรัตนโกสินทร์ เมืองถลาง และหัวเมืองเหนือ",
      terrain: "ช่องเขาชายแดนด่านเจดีย์สามองค์ ทุ่งลาดหญ้า และแนวรบหลายทิศทาง",
      weapons: "ปืนใหญ่สนาม ปืนคาบศิลา ดาบ และหอก",
      animalsAndVehicles: "ช้างศึก ม้าเร็วกองโจร และเกวียนลำเลียงเสบียง",
      enemyCommander: "พระเจ้าปดุง (ทัพหลวง 9 ทัพ)",
      botProfileId: "decisive",
      ultimateName: "กองโจรตัดเสบียงและปืนใหญ่ถล่มทุ่งลาดหญ้า",
      isContemporaryDiplomacy: false,
      briefing: "ข้าศึก 9 ทัพนับแสนคนบุกทะลักข้ามด่านเจดีย์สามองค์ ขณะที่กำลังฝ่ายเราน้อยกว่าหลายเท่า คุณต้องใช้ปืนใหญ่ ม้าเร็วกองโจร และกลยุทธ์สุดเฉียบขยี้ทัพหลวงที่ทุ่งลาดหญ้า",
      historicalLesson: "สงครามเก้าทัพเป็นต้นแบบยุทธศาสตร์การรบแบบกำลังน้อยชนะกำลังมาก ด้วยการตั้งรับจุดยุทธศาสตร์ การลวงกำลัง และการตัดเส้นทางลำเลียงเสบียงจนข้าศึกต้องถอยทัพ"
    },
    {
      id: "tha_din_daeng", order: 8, eraTier: "gunpowder",
      era: "สมัยรัตนโกสินทร์ตอนต้น (รัชกาลที่ 1)", yearLabel: "พ.ศ. 2329",
      title: "8. ศึกท่าดินแดงและสามสบ",
      cities: "ท่าดินแดง สามสบ และลุ่มน้ำแควน้อย กาญจนบุรี",
      terrain: "ป่าทึบ หุบเขา และลำน้ำแควน้อย",
      weapons: "ปืนใหญ่สนาม ปืนคาบศิลา ดาบ และค่ายสนามเคลื่อนที่",
      animalsAndVehicles: "ช้างบรรทุกปืนใหญ่ ม้าศึก และเรือลำเลียงแควน้อย",
      enemyCommander: "แม่ทัพหน้าฝ่ายอังวะ",
      botProfileId: "defender",
      ultimateName: "จู่โจมสายฟ้าแลบตีค่ายท่าดินแดงแตกในสามวัน",
      isContemporaryDiplomacy: false,
      briefing: "คราวนี้เราไม่รอตั้งรับ แต่ยกทัพใหญ่ลากปืนใหญ่บุกขึ้นหุบเขาแควน้อยเข้าตีค่ายข้าศึกที่ท่าดินแดงและสามสบก่อนที่อีกฝ่ายจะตั้งตัวทัน",
      historicalLesson: "ศึกท่าดินแดงและสามสบแสดงถึงความยืดหยุ่นทางยุทธศาสตร์ของรัตนโกสินทร์ตอนต้น ที่สามารถปรับจากฝ่ายตั้งรับมาเป็นฝ่ายรุกเร็วและปิดเกมได้อย่างเด็ดขาด"
    },
    {
      id: "anam_siam", order: 9, eraTier: "gunpowder",
      era: "สมัยรัตนโกสินทร์ตอนต้น (รัชกาลที่ 3)", yearLabel: "พ.ศ. 2369 ถึง 2390",
      title: "9. ศึกเจ้าอนุวงศ์และอานามสยามยุทธ",
      cities: "เมืองนครราชสีมา เวียงจันทน์ พนมเปญ และชายฝั่งอ่าวไทย",
      terrain: "ที่ราบสูงโคราช แม่น้ำโขง และพื้นที่ชุ่มน้ำกัมพูชา",
      weapons: "ปืนคาบศิลา ปืนใหญ่เรือ และปืนใหญ่ป้อมค่าย",
      animalsAndVehicles: "ช้างลำเลียง ม้าศึก เรือกำปั่นรบ และเรือป้อม",
      enemyCommander: "แม่ทัพฝ่ายตรงข้ามในสมรภูมิภาคพื้นและทางน้ำ",
      botProfileId: "logistics",
      ultimateName: "ประสานทัพเรือกำปั่นและทัพบกตีโอบสองแนวรบ",
      isContemporaryDiplomacy: false,
      briefing: "ศึกยืดเยื้อดุเดือดทั้งกลางแม่น้ำและบนบก คุณต้องคุมปืนใหญ่เรือกำปั่นและขบวนช้างลำเลียงให้สอดประสานกันเพื่อชิงความได้เปรียบในสมรภูมิระยะไกล",
      historicalLesson: "สงครามยาวนานในสมัยรัชกาลที่ 3 สะท้อนข้อจำกัดของการส่งกำลังบำรุงระยะไกล และลงเอยด้วยการเจรจาทางการทูตเพื่อรักษาดุลอำนาจในภูมิภาค"
    },
    {
      id: "rs112", order: 10, eraTier: "gunpowder",
      era: "สมัยปฏิรูปประเทศ (รัชกาลที่ 5)", yearLabel: "พ.ศ. 2436",
      title: "10. วิกฤตการณ์ ร.ศ. 112 ณ ป้อมพระจุลจอมเกล้า",
      cities: "ป้อมพระจุลจอมเกล้า ปากน้ำสมุทรปราการ และกรุงเทพมหานคร",
      terrain: "ปากแม่น้ำเจ้าพระยา ร่องน้ำเดินเรือ และป้อมชายฝั่ง",
      weapons: "ปืนเสือหมอบ (อาร์มสตรอง 6 นิ้ว) ปืนใหญ่ป้อม และทุ่นระเบิดร่องน้ำ",
      animalsAndVehicles: "เรือปืนกลไฟ เรือรบราชนาวีสยาม และสายโทรเลขสื่อสาร",
      enemyCommander: "กองเรือปืนมหาอำนาจตะวันตก",
      botProfileId: "diplomat",
      ultimateName: "ยิงปืนเสือหมอบเต็มพิกัดประสานการทูตพิทักษ์ปากน้ำ",
      isContemporaryDiplomacy: false,
      briefing: "เรือปืนเหล็กต่างชาติแล่นฝ่าร่องน้ำเข้าประชิดป้อมพระจุลจอมเกล้า เสียงปืนเสือหมอบดังกึกก้องท่ามกลางสายฝน คุณต้องยืนหยัดป้องกันปากน้ำและประคองเกมการทูตเพื่อรักษาอธิปไตย",
      historicalLesson: "วิกฤตการณ์ ร.ศ. 112 เป็นจุดเปลี่ยนสำคัญที่ผลักดันให้สยามเร่งปฏิรูปกองทัพ กฎหมาย และการทูต เพื่อประคับประคองเอกราชในยุคจักรวรรดินิยม"
    },
    {
      id: "ww1_siam", order: 11, eraTier: "modern",
      era: "สมัยสงครามโลกครั้งที่ 1 (รัชกาลที่ 6)", yearLabel: "พ.ศ. 2461",
      title: "11. กองทหารอาสาสยามในสงครามโลกครั้งที่ 1",
      cities: "กรุงเทพมหานคร มาร์กเซย และแนวรบฝรั่งเศส",
      terrain: "ถนนส่งกำลังบำรุงยุโรป สนามบินทหาร และเวทีประชุมนานาชาติ",
      weapons: "ปืนเล็กยาวมาตรฐานยุคใหม่ และเครื่องมือช่างการบิน",
      animalsAndVehicles: "รถบรรทุกทหาร กองรถยนต์ส่งกำลังบำรุง เครื่องบินฝึก และเรือเดินสมุทร",
      enemyCommander: "ภาวะวิกฤตแนวรบและแรงกดดันทางการทูต",
      botProfileId: "diplomat",
      ultimateName: "ขบวนรถยนต์ทหารฝ่าแนวกระสุนส่งกำลังบำรุงสำเร็จ",
      isContemporaryDiplomacy: false,
      briefing: "กองทหารอาสาสยามเดินทางข้ามทวีปสู่สมรภูมิยุโรป คุณต้องคุมขบวนรถยนต์ทหารฝ่าแนวอันตรายส่งกำลังบำรุงให้ทันเวลาและสร้างศักดิ์ศรีให้สยามในเวทีโลก",
      historicalLesson: "การส่งกองทหารอาสาสยาม พ.ศ. 2461 ทำให้ไทยได้สถานะผู้ชนะสงคราม เข้าร่วมสันนิบาตชาติ และเปิดประตูสู่การแก้ไขสนธิสัญญาไม่เสมอภาคกับนานาชาติ"
    },
    {
      id: "ww2_serithai", order: 12, eraTier: "modern",
      era: "สมัยสงครามโลกครั้งที่ 2", yearLabel: "พ.ศ. 2484 ถึง 2488",
      title: "12. สงครามโลกครั้งที่ 2 ในไทยและขบวนการเสรีไทย",
      cities: "ประจวบคีรีขันธ์ สงขลา ปัตตานี พระนคร และค่ายลับเสรีไทย",
      terrain: "ชายฝั่งอ่าวไทย เส้นทางรถไฟ เมืองหลวง และพื้นที่ภูเขาภาคเหนือ",
      weapons: "ปืนเล็กยาว ปืนต่อสู้อากาศยาน และวิทยุสื่อสารรหัสลับ",
      animalsAndVehicles: "รถไฟลำเลียง เรือตรวจการณ์ เครื่องบินขับไล่ และรถยนต์ทหาร",
      enemyCommander: "กองกำลังต่างชาติและแรงกดดันสงครามโลก",
      botProfileId: "diplomat",
      ultimateName: "ปฏิบัติการข่าวกรองเสรีไทยและแนวต้านอ่าวมะนาว",
      isContemporaryDiplomacy: false,
      briefing: "เสียงไซเรนเตือนภัยดังทั่วชายฝั่งอ่าวไทย คุณต้องตัดสินใจทั้งการยิงต้านทานเฉพาะหน้า การคุ้มครองประชาชน และการเดินเกมข่าวกรองเสรีไทยเพื่อรักษาเอกราชหลังสงคราม",
      historicalLesson: "การประสานงานลับของขบวนการเสรีไทยทั้งในและต่างประเทศช่วยให้ประเทศไทยรอดพ้นจากการตกเป็นประเทศผู้แพ้สงครามและรักษาเอกราชไว้ได้หลัง พ.ศ. 2488"
    },
    {
      id: "cold_war_border", order: 13, eraTier: "modern",
      era: "สมัยสงครามเย็น", yearLabel: "พ.ศ. 2510 ถึง 2531",
      title: "13. ยุทธการชายแดนยุคสงครามเย็น (ช่องบกและบ้านร่มเกล้า)",
      cities: "ช่องบก จังหวัดอุบลราชธานี และบ้านร่มเกล้า จังหวัดพิษณุโลก",
      terrain: "เนินเขาสูง ป่าดิบเขา และแนวสันปันน้ำชายแดน",
      weapons: "ปืนใหญ่สนาม ปืนเล็กยาวอัตโนมัติ และระบบสื่อสารวิทยุยุทธวิธี",
      animalsAndVehicles: "รถหุ้มเกราะ รถบรรทุกทหาร และเฮลิคอปเตอร์ลำเลียงผู้บาดเจ็บและเสบียง",
      enemyCommander: "ผู้บัญชาการแนวรบชายแดน",
      botProfileId: "defender",
      ultimateName: "ยิงปืนใหญ่สนับสนุนและเฮลิคอปเตอร์ยึดคืนเนินยุทธศาสตร์",
      isContemporaryDiplomacy: false,
      briefing: "การปะทะดุเดือดบนเนินสูงชายแดนที่มีหมอกหนาและปืนใหญ่ยิงโต้ตอบตลอดแนว คุณต้องประสานรถหุ้มเกราะ เฮลิคอปเตอร์ และปืนใหญ่เพื่อยึดคืนพื้นที่สำคัญและบีบให้เปิดโต๊ะเจรจาหยุดยิง",
      historicalLesson: "ยุทธการชายแดนยุคสงครามเย็นจบลงด้วยข้อตกลงหยุดยิงและการตั้งกลไกคณะกรรมาธิการเขตแดนร่วม เพื่อเปลี่ยนสนามรบให้กลับเป็นพื้นที่เจรจาและพัฒนา"
    },
    {
      id: "contemporary_2569", order: 14, eraTier: "modern",
      era: "สมัยร่วมสมัย", yearLabel: "พ.ศ. 2564 ถึง 2569",
      title: "14. สถานการณ์ชายแดนร่วมสมัยและการทูตทวิภาคี",
      cities: "แนวชายแดนภาคตะวันตก ภาคตะวันออก และเวทีประชุมทวิภาคี",
      terrain: "ด่านพรมแดน พื้นที่การค้าชายแดน และชุมชนใกล้แนวเขตแดน",
      weapons: "ระบบตรวจการณ์เรดาร์ อุปกรณ์สื่อสารดิจิทัล และมาตรการป้องกันตามสัดส่วน",
      animalsAndVehicles: "รถยนต์ลาดตระเวน โดรนตรวจการณ์ และระบบขนส่งช่วยเหลือด้านมนุษยธรรม",
      enemyCommander: "ความตึงเครียดข้ามพรมแดนและข้อพิพาทระดับพื้นที่",
      botProfileId: "diplomat",
      ultimateName: "โดรนตรวจการณ์คุมพื้นที่พร้อมปิดดีลเจรจาทวิภาคี",
      isContemporaryDiplomacy: true,
      briefing: "สถานการณ์ชายแดน พ.ศ. 2564 ถึง 2569 ไม่ใช่สงครามใหญ่ต่อเนื่องตลอดเวลา แต่ประกอบด้วยเหตุปะทะเฉพาะจุด ผลกระทบต่อประชาชนและการค้าข้ามพรมแดน การพิจารณาเปิดหรือปิดด่าน และการเจรจาทางการทูต คุณต้องแยกแยะสถานการณ์ ใช้เทคโนโลยีตรวจการณ์ป้องกันอย่างได้สัดส่วน และคุมโต๊ะเจรจาให้สำเร็จ",
      historicalLesson: "การจัดการสถานการณ์ชายแดนยุคใหม่ต้องแยกข้อเท็จจริงระหว่างเหตุปะทะเฉพาะพื้นที่ ผลกระทบข้ามพรมแดน และความคืบหน้าการเจรจาทางการทูต เช่น การหารือเรื่องด่านชายแดนในเดือนธันวาคม พ.ศ. 2569 ที่ยังต้องอาศัยกลไกทวิภาคีอย่างต่อเนื่อง"
    }
  ];

  var DIPLO_OPTIONS = [
    {
      id: "diplo_envoy",
      label: "1. ส่งคณะทูตเจรจาและตั้งช่องทางสื่อสาร (+22 คะแนนการทูต, +10 เกจฮึกเหิม)",
      effect: { hp: 0, armor: 4, supply: 6, diplomacy: 22, rage: 10, enemyHp: 0, enemySupply: 0 },
      note: "คณะทูตเปิดช่องทางสื่อสารได้สำเร็จ ลดความตึงเครียดและเพิ่มแต้มต่อทางการทูต"
    },
    {
      id: "diplo_ally",
      label: "2. เรียกทัพเสริมจากหัวเมืองพันธมิตร (+20 พลังชีวิตกองทัพ, +15 เสบียง, +15 เกจฮึกเหิม)",
      effect: { hp: 20, armor: 8, supply: 15, diplomacy: 6, rage: 15, enemyHp: 0, enemySupply: 0 },
      note: "กองทัพพันธมิตรยกพลพร้อมเสบียงมาสมทบ เสียงโห่ร้องปลุกขวัญดังกึกก้องค่าย"
    },
    {
      id: "diplo_scout",
      label: "3. ส่งหน่วยลอบจู่โจมเผาคลังเสบียงศัตรู (ลดพลังชีวิตศัตรู 15, ลดเสบียงศัตรู 20, +20 เกจฮึกเหิม)",
      effect: { hp: 0, armor: 0, supply: -4, diplomacy: 0, rage: 20, enemyHp: -15, enemySupply: -20 },
      note: "หน่วยสอดแนมลอบวางเพลิงคลังเสบียงข้าศึกสำเร็จ ข้าศึกชะงักและเสียขวัญก่อนเปิดศึก"
    }
  ];

  var TACTICAL_MOVES = [
    { id: "attack", type: "attack", label: "1. บุกฟัน/ยิงด้วยอาวุธประจำมือ (ดาเมจแรง มีโอกาสคริติคอล +25% เกจไม้ตาย)", supplyCost: 10 },
    { id: "flank", type: "flank", label: "2. สั่งพาหนะ/สัตว์ศึกพุ่งชาร์จทะลวงแนว (ฉีกเกราะศัตรูหนัก +20% เกจไม้ตาย)", supplyCost: 12 },
    { id: "defend", type: "defend", label: "3. ยกโล่ตั้งรับและสวนกลับ (กันท่าใหญ่บอสได้ 75% พร้อมสวนคริติคอล และฟื้นเสบียง)", supplyCost: 0 },
    { id: "supplyRaid", type: "supplyRaid", label: "4. ส่งกองเร็วตัดเสบียงและป่วนจุดอ่อน (ตัดเสบียงศัตรูหนัก +15% เกจไม้ตาย)", supplyCost: 8 },
    { id: "ultimate", type: "ultimate", label: "5. ปลดปล่อยท่าไม้ตายประจำสมรภูมิ (ใช้เมื่อเกจฮึกเหิมครบ 100%)", supplyCost: 6 },
    { id: "diplomacy", type: "diplomacy", label: "6. ยื่นข้อเสนอเจรจาสงบศึกและคุ้มครองพลเรือน", supplyCost: 4 }
  ];

  var RECOVERY_OPTIONS = [
    {
      id: "rec_people",
      label: "1. ฟื้นฟูราษฎร แจกจ่ายเสบียง และปูนบำเหน็จทหารกล้า (+40 แต้มยศแม่ทัพ)",
      xpBonus: 40,
      summary: "ประชาชนกลับมาตั้งหลักทำมาหากินได้รวดเร็ว และทหารพร้อมรบเคียงข้างคุณในศึกหน้า"
    },
    {
      id: "rec_trade",
      label: "2. ซ่อมแซมเมือง คลังอาวุธ และฟื้นฟูการค้าชายแดน (+40 แต้มยศแม่ทัพ)",
      xpBonus: 40,
      summary: "เส้นทางลำเลียงและคลังอาวุธฟื้นตัวสมบูรณ์ เศรษฐกิจท้องถิ่นกลับมาคึกคัก"
    },
    {
      id: "rec_peace",
      label: "3. บันทึกตำราพิชัยสงครามและวางกลไกความมั่นคงควบคู่การทูต (+40 แต้มยศแม่ทัพ)",
      xpBonus: 40,
      summary: "บ้านเมืองมีทั้งเขี้ยวเล็บทางยุทธศาสตร์และช่องทางเจรจาเพื่อป้องกันความสูญเสียซ้ำ"
    }
  ];

  var BATTLEFIELD_EVENTS = [
    { id: "rain", text: "พายุฝนกระหน่ำกลางสนามรบ! พื้นลื่นและควันดินปืนคลุ้ง ทั้งสองฝ่ายเสียเสบียงเพิ่ม 6 หน่วย", playerSupply: -6, botSupply: -6, playerRage: 10 },
    { id: "reinforce", text: "เสียงแตรทัพหนุนดังจากแนวหลัง! กำลังเสริมฝ่ายคุณเข้ามาเติมพลังชีวิต +14 และเกจฮึกเหิม +15%", playerHp: 14, playerRage: 15 },
    { id: "ambush", text: "หน่วยซุ่มโจมตีของข้าศึกโผล่ข้างปีก! ฝ่ายคุณเสียเกราะแนวรับ 8 หน่วย แต่ทหารโกรธจัด เกจฮึกเหิมพุ่ง +20%", playerArmor: -8, playerRage: 20 },
    { id: "wind", text: "ลมเปลี่ยนทิศพัดควันไฟเข้าใส่ค่ายข้าศึก! ข้าศึกเสียขวัญและเกราะลดลง 10 หน่วย", botArmor: -10, playerRage: 10 }
  ];

  var warState = {
    active: false,
    phase: "select", // select | loadout | diplo | battle | outcome | recovery | done
    campaign: null,
    difficultyId: "medium",
    weapon: null,
    mount: null,
    turn: 1,
    maxTurns: 7,
    player: { hp: 120, maxHp: 120, armor: 20, supply: 100, rage: 20 },
    bot: { hp: 130, maxHp: 130, armor: 20, supply: 100, enraged: false, intent: "attack", intentText: "" },
    diplomacyLevel: 15,
    outcomeType: "",
    logs: [],
    lastStatusMessage: ""
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(v)));
  }

  function sfx() {
    return (typeof window !== "undefined" && window.ThaiHistoryCombatSFX) ? window.ThaiHistoryCombatSFX : null;
  }

  function announce(msg, priority, opts) {
    if (!msg) return;
    warState.lastStatusMessage = msg;
    try {
      if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
        window.ThaiHistoryUI.announce(msg, priority || "polite", undefined, opts);
        return;
      }
      var el = document.getElementById(priority === "assertive" ? "sr-live-assertive" : "sr-live");
      if (el) {
        el.textContent = "";
        setTimeout(function () { el.textContent = msg; }, 30);
      }
    } catch (_) {}
  }

  function getRankTitle(xp) {
    var title = COMMANDER_RANKS[0].title;
    for (var i = 0; i < COMMANDER_RANKS.length; i++) {
      if (xp >= COMMANDER_RANKS[i].minXp) title = COMMANDER_RANKS[i].title;
    }
    return title;
  }

  function readRecords() {
    try {
      var raw = localStorage.getItem(WAR_RECORDS_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === "object") {
          if (typeof obj.xp !== "number") obj.xp = (obj.wins || 0) * 120;
          if (!Array.isArray(obj.completedIds)) obj.completedIds = [];
          return obj;
        }
      }
    } catch (_) {}
    return { played: 0, wins: 0, diplomacyWins: 0, xp: 0, completedIds: [] };
  }

  function saveRecord(campaignId, outcomeType, xpBonus) {
    var rec = readRecords();
    rec.played += 1;
    var earned = (xpBonus || 0);
    if (outcomeType === "victory") {
      rec.wins += 1;
      earned += 120;
    } else if (outcomeType === "diplomatic_victory") {
      rec.wins += 1;
      rec.diplomacyWins += 1;
      earned += 110;
    } else if (outcomeType === "stalemate") {
      earned += 60;
    } else {
      earned += 30;
    }
    rec.xp = (rec.xp || 0) + earned;
    if (campaignId && rec.completedIds.indexOf(campaignId) === -1) {
      rec.completedIds.push(campaignId);
    }
    try {
      localStorage.setItem(WAR_RECORDS_KEY, JSON.stringify(rec));
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.syncOnlineEvent === "function") {
        window.ThaiHistoryOnline.syncOnlineEvent({
          presence: { era: "war_strategy", room: String(campaignId || "battle"), activity: "war_victory" },
          leaderboardPoints: Number(rec.xp) || 0,
          worldChat: "พิชิตสมรภูมิประวัติศาสตร์ไทยสำเร็จ (ยศ " + getRankTitle(rec.xp) + ")"
        });
      }
    } catch (_) {}
    return { rec: rec, earnedXp: earned, rankTitle: getRankTitle(rec.xp) };
  }

  function getCampaignById(id) {
    for (var i = 0; i < WAR_CAMPAIGNS.length; i++) {
      if (WAR_CAMPAIGNS[i].id === id) return WAR_CAMPAIGNS[i];
    }
    return WAR_CAMPAIGNS[0];
  }

  function rollEnemyIntent(rngFn) {
    var r = typeof rngFn === "function" ? rngFn() : Math.random();
    var b = warState.bot;
    var c = warState.campaign;
    if (b.enraged && r < 0.55) {
      b.intent = "heavy";
      b.intentText = "คำเตือนเสียงแตรศึก! " + c.enemyCommander + " กำลังชาร์จท่าไม้ตายเต็มแรง (กดข้อ 3 ยกโล่สวนกลับตานี้จะบล็อกได้ 75% และฟันสวนติดคริติคอลทันที!)";
      if (sfx()) sfx().playEnemyWarning();
    } else if (r < 0.36) {
      b.intent = "heavy";
      b.intentText = "คำเตือนเสียงกลองรัว! " + c.enemyCommander + " กำลังตั้งขบวนเตรียมพุ่งชนแนวหน้า (เหมาะสำหรับกดข้อ 3 ยกโล่ตั้งรับแล้วสวนกลับ!)";
      if (sfx()) sfx().playEnemyWarning();
    } else if (r < 0.68) {
      b.intent = "flank";
      b.intentText = c.enemyCommander + " กำลังกระจายแนวเพื่อตีโอบปีก แนวกลางเปิดช่องว่าง (เหมาะสำหรับกดข้อ 1 บุกด้วยอาวุธประจำมือ!)";
    } else if (r < 0.88) {
      b.intent = "guard";
      b.intentText = c.enemyCommander + " กำลังตั้งค่ายโล่หนาเพื่อตั้งรับ (เหมาะสำหรับกดข้อ 2 สั่งพาหนะศึกพุ่งชาร์จฉีกเกราะ หรือข้อ 4 ตัดเสบียง!)";
    } else {
      b.intent = "raid";
      b.intentText = c.enemyCommander + " กำลังส่งกองม้าเร็วมาป่วนเสบียงแนวหลังของคุณ!";
    }
  }

  function buildStatusText() {
    var p = warState.player;
    var b = warState.bot;
    var ultTag = p.rage >= 100 ? "พร้อมปลดปล่อยท่าไม้ตาย!" : (p.rage + "%");
    var enrageTag = b.enraged ? " (บอสกำลังฮึดสู้เต็มพิกัด!)" : "";
    return "ฝ่ายคุณ: พลังชีวิต " + p.hp + "/" + p.maxHp + ", เกราะ " + p.armor + ", เสบียง " + p.supply + ", เกจไม้ตาย " + ultTag +
      " | ฝ่ายศัตรู: พลังชีวิต " + b.hp + "/" + b.maxHp + ", เกราะ " + b.armor + ", เสบียง " + b.supply + enrageTag +
      " | การทูต: " + warState.diplomacyLevel;
  }

  function resolveTacticalRound(playerMoveType, rngFn) {
    var c = warState.campaign;
    var p = warState.player;
    var b = warState.bot;
    var w = warState.weapon || WEAPONS_BY_ERA.ancient[0];
    var m = warState.mount || MOUNTS_BY_ERA.ancient[0];
    var rand = function () { return typeof rngFn === "function" ? rngFn() : Math.random(); };
    var sound = sfx();

    // Consult Bot AI fairly for strategic flavoring while honoring telegraphed intent
    var botAI = window.ThaiHistoryBotAI;
    var botDecision = (botAI && typeof botAI.chooseWarMove === "function")
      ? botAI.chooseWarMove(
          {
            player: { troops: p.hp, supply: p.supply, morale: p.rage, control: 50 },
            bot: { troops: b.hp, supply: b.supply, morale: b.enraged ? 90 : 70, control: 50 },
            diplomacyLevel: warState.diplomacyLevel,
            isContemporaryDiplomacy: !!c.isContemporaryDiplomacy
          },
          TACTICAL_MOVES.slice(0, 4), c.botProfileId, warState.difficultyId, rand
        )
      : { moveType: "attack", reasoningText: c.enemyCommander + " โต้ตอบอย่างดุเดือด" };

    var actionLines = [];
    if (typeof window !== "undefined" && window.ThaiHistorySmartAI && typeof window.ThaiHistorySmartAI.recordPlayerMove === "function") {
      window.ThaiHistorySmartAI.recordPlayerMove(playerMoveType);
      var adapt = window.ThaiHistorySmartAI.analyzePlayerPattern();
      if (adapt && adapt.taunt) {
        actionLines.push(adapt.taunt);
      }
    }
    var counterTriggered = false;
    var playerBlocked = (playerMoveType === "defend");

    // 1. Player Action Resolution
    if (playerMoveType === "ultimate" && p.rage >= 100) {
      p.rage = 0;
      p.supply -= 6;
      var ultDmg = Math.round((w.atk + m.chargeDmg) * 1.15);
      b.hp -= ultDmg;
      b.armor = Math.max(0, b.armor - 15);
      if (sound) sound.playCriticalHit();
      actionLines.push("ท่าไม้ตายทำงาน! [" + c.ultimateName + "] ทะลุเกราะฟาดใส่ " + c.enemyCommander + " เต็มแรง " + ultDmg + " หน่วย!");
    } else if (playerMoveType === "attack" || (playerMoveType === "ultimate" && p.rage < 100)) {
      p.supply -= 10;
      var isCrit = rand() < w.crit;
      var raw = w.atk + (b.intent === "flank" ? 8 : 0);
      var effArmor = Math.max(0, b.armor - w.pierce);
      var dmg = Math.max(8, Math.round((raw - effArmor * 0.35) * (isCrit ? 1.6 : 1.0)));
      if (b.intent === "guard") dmg = Math.round(dmg * 0.72);
      b.hp -= dmg;
      p.rage = clamp(p.rage + (isCrit ? 35 : 25), 0, 100);
      if (sound) {
        if (isCrit) sound.playCriticalHit();
        else if (w.sfx === "gun") sound.playCannonOrGun(0.35);
        else sound.playSwordClash(0.35);
      }
      actionLines.push("คุณบุกด้วย " + w.name + (isCrit ? " ติดคริติคอลสุดแรง! " : " เข้าเป้า ") + dmg + " หน่วย");
    } else if (playerMoveType === "flank") {
      p.supply -= 12;
      var chargeBonus = (b.intent === "guard") ? 12 : 0;
      var cdmg = Math.max(10, m.chargeDmg + chargeBonus - Math.round(b.armor * 0.2));
      b.hp -= cdmg;
      b.armor = Math.max(0, b.armor - 14);
      p.rage = clamp(p.rage + 22, 0, 100);
      if (sound) sound.playMountCharge(0.35);
      actionLines.push("คุณสั่ง " + m.name + " พุ่งชาร์จฉีกแนวรับ สร้างความเสียหาย " + cdmg + " หน่วย และทำลายเกราะศัตรูลง 14 หน่วย!");
    } else if (playerMoveType === "defend") {
      p.supply = clamp(p.supply + 14, 0, 140);
      p.armor = clamp(p.armor + 8, 0, 45);
      p.rage = clamp(p.rage + 18, 0, 100);
      if (b.intent === "heavy") {
        counterTriggered = true;
        var counterDmg = Math.round(w.atk * 1.45);
        b.hp -= counterDmg;
        p.rage = clamp(p.rage + 20, 0, 100);
        if (sound) { sound.playShieldBlock(-0.2); sound.playCriticalHit(); }
        actionLines.push("จังหวะสวนกลับสมบูรณ์แบบ! คุณยกโล่รับท่าใหญ่ของ " + c.enemyCommander + " แล้วฟันสวนด้วย " + w.name + " ติดคริติคอล " + counterDmg + " หน่วย!");
      } else {
        if (sound) sound.playShieldBlock(-0.2);
        actionLines.push("คุณตั้งโล่ค่ายรับอย่างเหนียวแน่น ฟื้นเสบียง +14 และเสริมเกราะ +8");
      }
    } else if (playerMoveType === "supplyRaid") {
      p.supply -= 8;
      b.supply = Math.max(0, b.supply - 24);
      b.hp -= 10;
      p.rage = clamp(p.rage + 18, 0, 100);
      if (sound) sound.playMountCharge(0.25);
      actionLines.push("กองเร็วของคุณบุกเผาขบวนเสบียงศัตรู! เสบียงข้าศึกลดฮวบ 24 หน่วย และบาดเจ็บ 10 หน่วย");
    } else if (playerMoveType === "diplomacy") {
      p.supply -= 4;
      var dGain = c.isContemporaryDiplomacy ? 26 : 18;
      warState.diplomacyLevel = clamp(warState.diplomacyLevel + dGain, 0, 100);
      p.rage = clamp(p.rage + 10, 0, 100);
      actionLines.push("คุณยื่นข้อเสนอเจรจาพร้อมตรึงกำลังคุมเชิง คะแนนการทูตพุ่งขึ้น +" + dGain);
    }

    // 2. Enemy Counter-Attack Resolution (if still standing)
    if (b.hp > 0) {
      var diffMult = warState.difficultyId === "hard" ? 1.15 : (warState.difficultyId === "easy" ? 0.82 : 1.0);
      var enrageMult = b.enraged ? 1.2 : 1.0;
      var dodged = (!playerBlocked && rand() < m.dodge);

      if (b.intent === "guard") {
        b.armor = clamp(b.armor + 10, 0, 45);
        b.supply = clamp(b.supply + 10, 0, 140);
        actionLines.push(c.enemyCommander + " ตั้งค่ายโล่เสริมเกราะและเติมเสบียง");
      } else if (b.intent === "raid") {
        p.supply = Math.max(0, p.supply - 16);
        var rdmg = Math.round(10 * diffMult);
        p.hp -= rdmg;
        actionLines.push(c.enemyCommander + " ส่งกองเร็วป่วนแนวหลัง คุณเสียเสบียง 16 และพลังชีวิต " + rdmg);
      } else if (dodged) {
        actionLines.push(m.name + " ของคุณพาหลบการโจมตีของ " + c.enemyCommander + " ได้หวุดหวิด!");
      } else {
        var baseEnemy = (b.intent === "heavy" ? 32 : 21) * diffMult * enrageMult;
        var reduced = Math.max(5, Math.round(baseEnemy - p.armor * 0.32));
        if (playerBlocked) {
          reduced = Math.max(3, Math.round(reduced * (counterTriggered ? 0.25 : 0.45)));
        }
        p.hp -= reduced;
        p.rage = clamp(p.rage + 14, 0, 100);
        if (sound && !counterTriggered) {
          if (c.eraTier === "ancient") sound.playSwordClash(-0.45);
          else sound.playCannonOrGun(-0.45);
        }
        actionLines.push(c.enemyCommander + " โต้กลับใส่แนวหน้าของคุณ " + reduced + " หน่วย (" + botDecision.reasoningText + ")");
      }
    }

    // 3. Boss Enrage Check (<40% HP)
    if (b.hp > 0 && !b.enraged && b.hp <= Math.round(b.maxHp * 0.4)) {
      b.enraged = true;
      if (sound) sound.playWarDrum();
      actionLines.push("เดือดแล้ว! " + c.enemyCommander + " เลือดต่ำกว่า 40% เข้าสู่โหมดฮึดสู้ครั้งสุดท้าย โจมตีแรงขึ้น 20%!");
    }

    // 4. Dynamic Battlefield Event on Turn 2 or 4
    if (b.hp > 0 && p.hp > 0 && (warState.turn === 2 || warState.turn === 4)) {
      var ev = BATTLEFIELD_EVENTS[Math.floor(rand() * BATTLEFIELD_EVENTS.length) % BATTLEFIELD_EVENTS.length];
      if (ev.playerSupply) p.supply = clamp(p.supply + ev.playerSupply, 0, 140);
      if (ev.botSupply) b.supply = clamp(b.supply + ev.botSupply, 0, 140);
      if (ev.playerHp) p.hp = clamp(p.hp + ev.playerHp, 0, p.maxHp);
      if (ev.playerArmor) p.armor = clamp(p.armor + ev.playerArmor, 0, 45);
      if (ev.botArmor) b.armor = clamp(b.armor + ev.botArmor, 0, 45);
      if (ev.playerRage) p.rage = clamp(p.rage + ev.playerRage, 0, 100);
      actionLines.push("เหตุการณ์กลางสมรภูมิ: " + ev.text);
    }

    // Supply shortage attrition
    if (p.supply <= 5) { p.hp -= 8; actionLines.push("เสบียงฝ่ายคุณใกล้หมด! กำลังพลอ่อนล้าเสียพลังชีวิต 8"); }
    if (b.supply <= 5) { b.hp -= 10; actionLines.push("เสบียงฝ่ายศัตรูหมดเกลี้ยง! ข้าศึกอ่อนแรงเสียพลังชีวิต 10"); }

    p.hp = clamp(p.hp, 0, p.maxHp);
    b.hp = clamp(b.hp, 0, b.maxHp);

    var roundReport = "ตาที่ " + warState.turn + ": " + actionLines.join(" | ");
    warState.logs.push(roundReport);

    // 5. Outcome Check
    var ended = false;
    if (b.hp <= 0) {
      warState.outcomeType = "victory";
      ended = true;
      if (sound) sound.playVictoryFanfare();
    } else if (p.hp <= 0) {
      warState.outcomeType = "defeat";
      ended = true;
      if (sound) sound.playDefeatHorn();
    } else if (warState.diplomacyLevel >= 68) {
      warState.outcomeType = "diplomatic_victory";
      ended = true;
      if (sound) sound.playVictoryFanfare();
    } else if (warState.turn >= warState.maxTurns) {
      if (warState.diplomacyLevel >= 55 && p.hp >= b.hp - 15) {
        warState.outcomeType = "diplomatic_victory";
        if (sound) sound.playVictoryFanfare();
      } else if (p.hp >= b.hp + 10) {
        warState.outcomeType = "victory";
        if (sound) sound.playVictoryFanfare();
      } else if (b.hp >= p.hp + 15) {
        warState.outcomeType = "defeat";
        if (sound) sound.playDefeatHorn();
      } else {
        warState.outcomeType = "stalemate";
      }
      ended = true;
    }

    if (ended) {
      warState.phase = "outcome";
      rewardPlayerHubOnWarWin(warState.outcome);
    } else {
      warState.turn += 1;
      rollEnemyIntent(rand);
    }

    return { roundReport: roundReport, ended: ended, outcomeType: warState.outcomeType, counterTriggered: counterTriggered };
  }

  function getOutcomeCopy(outcomeType, campaign) {
    if (outcomeType === "victory") {
      return {
        title: "ชัยชนะเด็ดขาดกลางสมรภูมิ!",
        detail: "คุณนำทัพพร้อมอาวุธและพาหนะประจำยุคบดขยี้ " + campaign.enemyCommander + " ใน " + campaign.title + " จนแตกพ่าย เสียงโห่ร้องแห่งชัยชนะดังสนั่นทั่ว " + campaign.cities
      };
    }
    if (outcomeType === "diplomatic_victory") {
      return {
        title: "ชนะเกมการทูตและคุมพื้นที่สำเร็จ!",
        detail: "คุณใช้ทั้งเขี้ยวเล็บทางยุทธศาสตร์และการเจรจาที่เฉียบคม ทำให้ " + campaign.title + " คลี่คลายลงได้อย่างสง่างามและลดความสูญเสียของบ้านเมือง"
      };
    }
    if (outcomeType === "stalemate") {
      return {
        title: "ยันทัพใหญ่และรักษาเมืองไว้ได้",
        detail: "การปะทะดุเดือดจนทั้งสองฝ่ายต่างอ่อนล้า แต่คุณรักษาจุดยุทธศาสตร์สำคัญใน " + campaign.cities + " ไว้ไม่ให้ข้าศึกยึดได้"
      };
    }
    return {
      title: "จำต้องตีฝ่าวงล้อมถอยร่น",
      detail: "ศึกครั้งนี้ " + campaign.enemyCommander + " รุกหนักจนแนวรับแตก คุณต้องสั่งถอยร่นอย่างมีระเบียบเพื่อรวบรวมกำลังและกลับมาล้างตาในรอบหน้า"
    };
  }

  function getHubCombatBonuses() {
    if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.getCombatBonuses === "function") {
      try { return window.ThaiHistoryPlayerHub.getCombatBonuses(); } catch (_) {}
    }
    return { atkBonus: 0, hpBonus: 0, defBonus: 0, critBonus: 0 };
  }
  function rewardPlayerHubOnWarWin(outcome) {
    if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.addReward === "function") {
      try {
        var isWin = outcome === "victory" || outcome === "strategic_victory" || outcome === "diplomatic_peace";
        if (isWin) window.ThaiHistoryPlayerHub.addReward(120, 35, "battle");
        else window.ThaiHistoryPlayerHub.addReward(35, 10, "battle");
      } catch (_) {}
    }
  }

  function startCampaign(campaignId, difficultyId) {
    var c = getCampaignById(campaignId);
    var tier = c.eraTier || "ancient";
    warState.active = true;
    warState.phase = "loadout";
    warState.campaign = c;
    warState.difficultyId = difficultyId || "medium";
    warState.weapon = WEAPONS_BY_ERA[tier][0];
    warState.mount = MOUNTS_BY_ERA[tier][0];
    warState.turn = 1;
    warState.maxTurns = 7;
    warState.player = { hp: 120, maxHp: 120, armor: 18, supply: 100, rage: 25 };
    warState.bot = {
      hp: difficultyId === "hard" ? 145 : (difficultyId === "easy" ? 110 : 130),
      maxHp: difficultyId === "hard" ? 145 : (difficultyId === "easy" ? 110 : 130),
      armor: 18,
      supply: 100,
      enraged: false,
      intent: "attack",
      intentText: ""
    };
    warState.diplomacyLevel = c.isContemporaryDiplomacy ? 30 : 12;
    warState.outcomeType = "";
    warState.logs = [];
    if (sfx()) sfx().playWarDrum();
    renderWarStage();
    return warState;
  }

  function applyLoadout(weaponId, mountId) {
    if (warState.phase !== "loadout") return;
    var tier = warState.campaign.eraTier || "ancient";
    var wList = WEAPONS_BY_ERA[tier];
    var mList = MOUNTS_BY_ERA[tier];
    for (var i = 0; i < wList.length; i++) {
      if (wList[i].id === weaponId) { warState.weapon = wList[i]; break; }
    }
    for (var j = 0; j < mList.length; j++) {
      if (mList[j].id === mountId) { warState.mount = mList[j]; break; }
    }
    warState.player.maxHp = 110 + warState.mount.hpBonus;
    warState.player.hp = warState.player.maxHp;
    warState.player.armor = 10 + warState.mount.armorBonus;
    var note = "คุณสวมอาวุธ " + warState.weapon.name + " และขึ้นบัญชาการบน " + warState.mount.name + " พร้อมลุยสมรภูมิแล้ว!";
    warState.logs.push(note);
    warState.phase = "diplo";
    if (sfx()) sfx().playSwordClash(0);
    renderWarStage(note);
  }

  // Backward-compatible alias for tests calling applyPrep
  function applyPrep(prepId) {
    if (warState.phase === "loadout") {
      var tier = warState.campaign.eraTier || "ancient";
      var idx = (prepId === "prep_supply") ? 1 : ((prepId === "prep_fort") ? 2 : 0);
      applyLoadout(WEAPONS_BY_ERA[tier][idx].id, MOUNTS_BY_ERA[tier][idx].id);
    }
  }

  function applyDiplo(diploId) {
    if (warState.phase !== "diplo") return;
    var opt = DIPLO_OPTIONS[0];
    for (var i = 0; i < DIPLO_OPTIONS.length; i++) {
      if (DIPLO_OPTIONS[i].id === diploId) { opt = DIPLO_OPTIONS[i]; break; }
    }
    warState.player.hp = clamp(warState.player.hp + opt.effect.hp, 0, warState.player.maxHp + 20);
    warState.player.armor = clamp(warState.player.armor + opt.effect.armor, 0, 45);
    warState.player.supply = clamp(warState.player.supply + opt.effect.supply, 0, 140);
    warState.player.rage = clamp(warState.player.rage + opt.effect.rage, 0, 100);
    warState.diplomacyLevel = clamp(warState.diplomacyLevel + opt.effect.diplomacy, 0, 100);
    warState.bot.hp = clamp(warState.bot.hp + (opt.effect.enemyHp || 0), 10, warState.bot.maxHp);
    warState.bot.supply = clamp(warState.bot.supply + (opt.effect.enemySupply || 0), 0, 140);
    warState.logs.push("ช่วงเตรียมการก่อนปะทะ: " + opt.note);
    warState.phase = "battle";
    rollEnemyIntent();
    renderWarStage(opt.note + " | " + warState.bot.intentText);
  }

  function applyRecovery(recId) {
    if (warState.phase !== "recovery") return;
    var opt = RECOVERY_OPTIONS[0];
    for (var i = 0; i < RECOVERY_OPTIONS.length; i++) {
      if (RECOVERY_OPTIONS[i].id === recId) { opt = RECOVERY_OPTIONS[i]; break; }
    }
    var saved = saveRecord(warState.campaign.id, warState.outcomeType, opt.xpBonus);
    warState.logs.push("ช่วงฟื้นฟูหลังศึก: " + opt.summary);
    warState.phase = "done";
    warState.active = false;
    renderWarStage(
      "จบสมรภูมิเรียบร้อย! " + opt.summary +
      " | ได้รับแต้มยศ +" + saved.earnedXp + " (ยศปัจจุบัน: " + saved.rankTitle + " รวม " + saved.rec.xp + " แต้ม)" +
      " | ผ่านสมรภูมิแล้ว " + saved.rec.completedIds.length + " จาก " + WAR_CAMPAIGNS.length + " เหตุการณ์"
    );
  }

  function renderSelectView() {
    if (typeof document === "undefined") return;
    var selBox = document.getElementById("war-strategy-select");
    var playBox = document.getElementById("war-strategy-play");
    if (selBox) { selBox.hidden = false; selBox.classList.remove("hidden"); selBox.setAttribute("aria-hidden", "false"); }
    if (playBox) { playBox.hidden = true; playBox.classList.add("hidden"); playBox.setAttribute("aria-hidden", "true"); }

    var recEl = document.getElementById("war-strategy-records-summary");
    if (recEl) {
      var rec = readRecords();
      recEl.textContent = "ยศแม่ทัพของคุณ: " + getRankTitle(rec.xp) + " (" + rec.xp + " แต้ม) | พิชิตแล้ว " + rec.completedIds.length + " จาก " + WAR_CAMPAIGNS.length + " สมรภูมิ | ชนะ " + rec.wins + " จาก " + rec.played + " ศึก";
    }

    var listBox = document.getElementById("war-campaign-list");
    if (listBox && !listBox.getAttribute("data-rendered")) {
      listBox.innerHTML = "";
      for (var i = 0; i < WAR_CAMPAIGNS.length; i++) {
        (function (c) {
          var card = document.createElement("div");
          card.className = "scene-box";
          card.style.marginBottom = "10px";

          var h = document.createElement("h3");
          h.style.marginTop = "0";
          h.textContent = c.title + " (" + c.yearLabel + ")";
          card.appendChild(h);

          var p1 = document.createElement("p");
          p1.textContent = "สมรภูมิ: " + c.cities + " | อาวุธ: " + c.weapons + " | พาหนะและสัตว์ศึก: " + c.animalsAndVehicles + " | ท่าไม้ตาย: " + c.ultimateName;
          card.appendChild(p1);

          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn btn-primary btn-block";
          btn.textContent = "ออกศึก " + c.title;
          btn.addEventListener("click", function () {
            var diffSel = document.getElementById("war-strategy-difficulty");
            startCampaign(c.id, diffSel ? diffSel.value : "medium");
          });
          card.appendChild(btn);

          listBox.appendChild(card);
        })(WAR_CAMPAIGNS[i]);
      }
      listBox.setAttribute("data-rendered", "1");
    }
  }

  function renderWarStage(latestNote) {
    if (typeof document === "undefined") return;
    var selBox = document.getElementById("war-strategy-select");
    var playBox = document.getElementById("war-strategy-play");
    if (selBox) { selBox.hidden = true; selBox.classList.add("hidden"); selBox.setAttribute("aria-hidden", "true"); }
    if (playBox) { playBox.hidden = false; playBox.classList.remove("hidden"); playBox.setAttribute("aria-hidden", "false"); }

    var c = warState.campaign;
    var titleEl = document.getElementById("war-stage-title");
    var metaEl = document.getElementById("war-stage-meta");
    var statusEl = document.getElementById("war-stage-status");
    var logEl = document.getElementById("war-stage-latest-log");
    var actionsEl = document.getElementById("war-stage-actions");

    if (metaEl) {
      var eqText = warState.weapon && warState.mount
        ? (" | อาวุธที่ถือ: " + warState.weapon.name + " | พาหนะศึก: " + warState.mount.name)
        : "";
      metaEl.textContent = "สมรภูมิ: " + c.cities + " (" + c.terrain + ")" + eqText;
    }
    if (statusEl) {
      statusEl.textContent = buildStatusText();
    }
    if (logEl) {
      logEl.textContent = latestNote || c.briefing;
    }
    if (!actionsEl) return;
    actionsEl.innerHTML = "";

    var phaseHeadline = "";
    if (warState.phase === "loadout") {
      phaseHeadline = c.title + " ช่วงที่ 1 เลือกอาวุธและพาหนะออกศึก";
      var tier = c.eraTier || "ancient";
      var wList = WEAPONS_BY_ERA[tier];
      var mList = MOUNTS_BY_ERA[tier];

      var wWrap = document.createElement("div");
      wWrap.className = "form-row";
      var wLbl = document.createElement("label");
      wLbl.setAttribute("for", "war-pick-weapon");
      wLbl.textContent = "เลือกอาวุธประจำมือ:";
      var wSel = document.createElement("select");
      wSel.id = "war-pick-weapon";
      for (var wi = 0; wi < wList.length; wi++) {
        var wo = document.createElement("option");
        wo.value = wList[wi].id;
        wo.textContent = wList[wi].name + " (โจมตี " + wList[wi].atk + ", " + wList[wi].desc + ")";
        wSel.appendChild(wo);
      }
      wWrap.appendChild(wLbl);
      wWrap.appendChild(wSel);
      actionsEl.appendChild(wWrap);

      var mWrap = document.createElement("div");
      mWrap.className = "form-row";
      var mLbl = document.createElement("label");
      mLbl.setAttribute("for", "war-pick-mount");
      mLbl.textContent = "เลือกสัตว์ศึกหรือยานพาหนะประจำยุค:";
      var mSel = document.createElement("select");
      mSel.id = "war-pick-mount";
      for (var mi = 0; mi < mList.length; mi++) {
        var mo = document.createElement("option");
        mo.value = mList[mi].id;
        mo.textContent = mList[mi].name + " (เกราะ +" + mList[mi].armorBonus + ", " + mList[mi].desc + ")";
        mSel.appendChild(mo);
      }
      mWrap.appendChild(mLbl);
      mWrap.appendChild(mSel);
      actionsEl.appendChild(mWrap);

      var goBtn = document.createElement("button");
      goBtn.type = "button";
      goBtn.className = "btn btn-primary btn-block";
      goBtn.textContent = "ยืนยันอาวุธและพาหนะ เคลื่อนทัพเข้าสู่แนวหน้า!";
      goBtn.addEventListener("click", function () {
        applyLoadout(wSel.value, mSel.value);
      });
      actionsEl.appendChild(goBtn);
    } else if (warState.phase === "diplo") {
      phaseHeadline = c.title + " ช่วงที่ 2 ชิงความได้เปรียบก่อนเปิดศึก";
      for (var j = 0; j < DIPLO_OPTIONS.length; j++) {
        (function (opt) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn btn-block";
          b.style.textAlign = "left";
          b.textContent = opt.label;
          b.addEventListener("click", function () { applyDiplo(opt.id); });
          actionsEl.appendChild(b);
        })(DIPLO_OPTIONS[j]);
      }
    } else if (warState.phase === "battle") {
      phaseHeadline = c.title + " ยุทธการปะทะ ตาที่ " + warState.turn + " จาก " + warState.maxTurns;
      if (logEl && warState.bot.intentText) {
        logEl.textContent = (latestNote ? latestNote + " | " : "") + "สัญญาณจากแนวหน้า: " + warState.bot.intentText;
      }
      for (var k = 0; k < TACTICAL_MOVES.length; k++) {
        (function (mv) {
          var b = document.createElement("button");
          b.type = "button";
          var isUlt = (mv.type === "ultimate");
          var ultReady = warState.player.rage >= 100;
          b.className = (isUlt && ultReady) ? "btn btn-primary btn-block" : "btn btn-block";
          b.style.textAlign = "left";
          if (isUlt) {
            b.disabled = !ultReady;
            b.textContent = ultReady
              ? ("5. [พร้อมใช้!] ปลดปล่อยท่าไม้ตาย: " + c.ultimateName)
              : ("5. ท่าไม้ตาย " + c.ultimateName + " (เกจฮึกเหิม " + warState.player.rage + "% ต้องครบ 100%)");
          } else {
            b.textContent = mv.label;
          }
          b.addEventListener("click", function () {
            var res = resolveTacticalRound(mv.type);
            renderWarStage(res.roundReport);
          });
          actionsEl.appendChild(b);
        })(TACTICAL_MOVES[k]);
      }
    } else if (warState.phase === "outcome") {
      var out = getOutcomeCopy(warState.outcomeType, c);
      phaseHeadline = c.title + " ช่วงที่ 4 สรุปผลศึก: " + out.title;
      if (logEl) {
        logEl.textContent = out.detail + " | บทเรียนประวัติศาสตร์: " + c.historicalLesson + (latestNote ? " | จังหวะสุดท้าย: " + latestNote : "");
      }
      var toRecBtn = document.createElement("button");
      toRecBtn.type = "button";
      toRecBtn.className = "btn btn-primary btn-block";
      toRecBtn.textContent = "ไปต่อช่วงที่ 5 ฟื้นฟูบ้านเมืองและรับแต้มยศแม่ทัพ";
      toRecBtn.addEventListener("click", function () {
        warState.phase = "recovery";
        renderWarStage("เลือกแนวทางฟื้นฟูบ้านเมืองหลังศึกเพื่อรับแต้มยศแม่ทัพ");
      });
      actionsEl.appendChild(toRecBtn);
    } else if (warState.phase === "recovery") {
      phaseHeadline = c.title + " ช่วงที่ 5 ฟื้นฟูบ้านเมืองหลังศึก";
      for (var r = 0; r < RECOVERY_OPTIONS.length; r++) {
        (function (opt) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn btn-block";
          b.style.textAlign = "left";
          b.textContent = opt.label;
          b.addEventListener("click", function () { applyRecovery(opt.id); });
          actionsEl.appendChild(b);
        })(RECOVERY_OPTIONS[r]);
      }
    } else {
      phaseHeadline = c.title + " เสร็จสิ้นภารกิจเรียบร้อย";
      var againBtn = document.createElement("button");
      againBtn.type = "button";
      againBtn.className = "btn btn-primary btn-block";
      againBtn.textContent = "กลับไปเลือกสมรภูมิประวัติศาสตร์อื่น";
      againBtn.addEventListener("click", function () {
        warState.phase = "select";
        renderSelectView();
        var h = document.getElementById("war-strategy-heading");
        if (h && typeof h.focus === "function") { try { h.focus(); } catch (_) {} }
      });
      actionsEl.appendChild(againBtn);
    }

    if (titleEl) {
      titleEl.textContent = phaseHeadline;
      if (typeof titleEl.focus === "function") {
        try { titleEl.focus(); } catch (_) {}
      }
    }

    announce(phaseHeadline + " | " + (logEl ? logEl.textContent : ""), "assertive", { force: true });
  }

  function openWarStrategyScreen(triggerEl) {
    warState.phase = "select";
    warState.active = false;
    renderSelectView();
    if (window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-war-strategy", triggerEl);
    } else {
      var screens = document.querySelectorAll("section.screen");
      for (var i = 0; i < screens.length; i++) {
        var isTarget = screens[i].id === "screen-war-strategy";
        screens[i].hidden = !isTarget;
        screens[i].classList.toggle("hidden", !isTarget);
        screens[i].setAttribute("aria-hidden", isTarget ? "false" : "true");
      }
      var h = document.getElementById("war-strategy-heading");
      if (h && typeof h.focus === "function") { try { h.focus(); } catch (_) {} }
    }
  }

  function bindWarStrategyUI() {
    var openBtn = document.getElementById("btn-open-war-strategy");
    if (openBtn) {
      openBtn.addEventListener("click", function () {
        openWarStrategyScreen(openBtn);
      });
    }

    var repeatBtn = document.getElementById("btn-war-strategy-repeat");
    if (repeatBtn) {
      repeatBtn.addEventListener("click", function () {
        var msg = warState.lastStatusMessage || buildStatusText();
        announce(msg, "assertive", { force: true });
      });
    }

    var sfxToggleBtn = document.getElementById("btn-war-sfx-toggle");
    if (sfxToggleBtn) {
      sfxToggleBtn.addEventListener("click", function () {
        if (!sfx()) return;
        var next = !sfx().isEnabled();
        sfx().setEnabled(next);
        sfxToggleBtn.textContent = next ? "เสียงเอฟเฟกต์สงคราม: เปิดอยู่" : "เสียงเอฟเฟกต์สงคราม: ปิดอยู่";
        if (next) sfx().playSwordClash(0);
        announce(next ? "เปิดเสียงเอฟเฟกต์สงครามแล้ว" : "ปิดเสียงเอฟเฟกต์สงครามแล้ว", "polite");
      });
    }

    var backSelectBtn = document.getElementById("btn-war-strategy-back-list");
    if (backSelectBtn) {
      backSelectBtn.addEventListener("click", function () {
        warState.active = false;
        warState.phase = "select";
        renderSelectView();
        var h = document.getElementById("war-strategy-heading");
        if (h && typeof h.focus === "function") { try { h.focus(); } catch (_) {} }
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindWarStrategyUI);
    } else {
      bindWarStrategyUI();
    }
  }

  var api = {
    version: WAR_VERSION,
    STORAGE_KEY: WAR_RECORDS_KEY,
    WAR_CAMPAIGNS: WAR_CAMPAIGNS,
    WEAPONS_BY_ERA: WEAPONS_BY_ERA,
    MOUNTS_BY_ERA: MOUNTS_BY_ERA,
    COMMANDER_RANKS: COMMANDER_RANKS,
    DIPLO_OPTIONS: DIPLO_OPTIONS,
    TACTICAL_MOVES: TACTICAL_MOVES,
    RECOVERY_OPTIONS: RECOVERY_OPTIONS,
    startCampaign: startCampaign,
    applyLoadout: applyLoadout,
    applyPrep: applyPrep,
    applyDiplo: applyDiplo,
    resolveTacticalRound: resolveTacticalRound,
    applyRecovery: applyRecovery,
    openWarStrategyScreen: openWarStrategyScreen,
    getRankTitle: getRankTitle,
    getState: function () { return warState; },
    isCampaignActive: function () { return !!warState.active; },
    abortCampaign: function () { warState.active = false; warState.phase = "select"; }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryWarStrategy = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
