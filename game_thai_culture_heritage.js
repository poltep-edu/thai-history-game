/**
 * THAI HISTORY – LIFE THROUGH TIME
 * v30.2.0 Thailand Multiculturalism, Regional Heritage, Historical Economy & 5-Strand Social Studies Capstone
 * 100% Original Code — Pure Vanilla JavaScript, Zero External Dependencies, Static Web App (Spark 0-Baht).
 *
 * Integrates cleanly on top of v30.1.0 (ThaiHistoryWorldTime & 4-Level Acoustics in THRealAudio):
 *  1. Era-Locked 12-Month Multicultural Calendar (Thai-Buddhist, Thai-Chinese, Thai-Muslim, Thai-Indian, Contemporary)
 *  2. Historical Multicultural Quarters with v30.1.0 Acoustics & Footstep Surfaces
 *  3. 4-Region & Multicultural Thai Food System (Shift+Enter / Enter knowledge unlock)
 *  4. 4-Region Thai Dialects & Respectful Greetings with Central Thai Translations
 *  5. Historical Thai Transport by Era
 *  6. Thai Local Wisdom & Heritage Craft
 *  7. Era-Aware Historical Thai Currency Display & Knowledge
 *  8. Seasonal & Festival Dynamic Economy (Supply & Demand)
 *  9. Thai Civic Duty & Community Reputation (บารมีพลเมือง)
 * 10. 100% Screen-Reader Accessible 5-Strand Social Studies Encyclopedia (Shortcut K + Linear Copy Report)
 * 11. Cross-Era Cultural Comparison Quests (Past vs 2569)
 * 12. Era Town Crier & News Feed (Shortcut N + Settings Toggle)
 */
(function () {
  "use strict";

  var VERSION = "30.2.0";
  var STORAGE_KEY = "th_culture_heritage_v30_2";
  var SETTINGS_KEY = "th_culture_news_settings_v30_2";

  // Helper: Era group normalization
  function getEraGroup(eraId) {
    var e = String(eraId || "sukhothai").toLowerCase();
    if (e.indexOf("suvarnabhumi") === 0 || e.indexOf("sukhothai") === 0) return "sukhothai";
    if (e.indexOf("ayutthaya") === 0) return "ayutthaya";
    if (e.indexOf("thonburi") === 0) return "thonburi";
    if (e.indexOf("rattanakosin") === 0) return "rattanakosin";
    if (e.indexOf("modern") === 0) return "modern";
    return "sukhothai";
  }

  // ===== 1. ERA-LOCKED 12-MONTH MULTICULTURAL CALENDAR =====
  // Respectful, historically accurate cultural calendar locked to each Thai era
  var MULTICULTURAL_FESTIVALS = [
    // Thai-Buddhist & Local Thai (All eras: Sukhothai -> Modern)
    {
      id: "mc_makha_bucha",
      name: "วันมาฆบูชา",
      tradition: "ไทย-พุทธ",
      months: [2, 3],
      lunarHint: "ขึ้น 15 ค่ำ เดือน 3",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "วันสำคัญทางพระพุทธศาสนารำลึกโอวาทปาติโมกข์ ละชั่ว ทำดี ทำจิตใจให้บริสุทธิ์ มีการทำบุญตักบาตรและเวียนเทียนอย่างสงบ"
    },
    {
      id: "mc_songkran",
      name: "ประเพณีสงกรานต์ (ปีใหม่ไทย)",
      tradition: "ไทย-พุทธ และประเพณีพื้นถิ่น",
      months: [4],
      lunarHint: "13–15 เมษายน",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand2_civics",
      sfx: "water_splash",
      desc: "ประเพณีขึ้นปีใหม่ไทยที่เน้นความกตัญญู รดน้ำขอพรผู้ใหญ่ ก่อพระเจดีย์ทราย และสรงน้ำพระพุทธรูปเพื่อความเป็นสิริมงคล"
    },
    {
      id: "mc_visakha_bucha",
      name: "วันวิสาขบูชา",
      tradition: "ไทย-พุทธ",
      months: [5],
      lunarHint: "ขึ้น 15 ค่ำ เดือน 6",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "วันประสูติ ตรัสรู้ และปรินิพพานของพระพุทธเจ้า องค์การสหประชาชาติยกย่องเป็นวันสำคัญสากลของโลก"
    },
    {
      id: "mc_asalha_khao_phansa",
      name: "วันอาสาฬหบูชาและวันเข้าพรรษา",
      tradition: "ไทย-พุทธ",
      months: [7],
      lunarHint: "ขึ้น 15 ค่ำ และแรม 1 ค่ำ เดือน 8",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "รำลึกพระธรรมเทศนาปฐมเทศนาและพระรัตนตรัยครบองค์สาม ชาวบ้านร่วมหล่อเทียนพรรษาและถวายผ้าอาบน้ำฝนช่วงฤดูฝน"
    },
    {
      id: "mc_ok_phansa",
      name: "วันออกพรรษาและประเพณีตักบาตรเทโว",
      tradition: "ไทย-พุทธ",
      months: [10],
      lunarHint: "ขึ้น 15 ค่ำ เดือน 11",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "วันสิ้นสุดการจำพรรษา 3 เดือนของพระสงฆ์ มีการทำบุญตักบาตรเทโวโรหณะ ทอดกฐิน และไหลเรือไฟในหลายภูมิภาค"
    },
    {
      id: "mc_loy_krathong",
      name: "ประเพณีลอยกระทงและเผาเทียนเล่นไฟ",
      tradition: "ไทย-พุทธ และวัฒนธรรมลุ่มน้ำ",
      months: [11],
      lunarHint: "ขึ้น 15 ค่ำ เดือน 12",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand2_civics",
      sfx: "water_splash",
      desc: "ประเพณีขอขมาพระแม่คงคาในฤดูน้ำหลาก สืบสานตั้งแต่เผาเทียนเล่นไฟสุโขทัย จองเปรียงอยุธยา จนถึงลอยกระทงรักษ์สิ่งแวดล้อมยุคปัจจุบัน"
    },

    // Thai-Chinese (Ayutthaya -> Modern)
    {
      id: "mc_chinese_new_year",
      name: "เทศกาลตรุษจีน",
      tradition: "ไทย-จีน",
      months: [1, 2],
      lunarHint: "วันขึ้น 1 ค่ำ เดือน 1 ตามปฏิทินจันทรคติจีน",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand2_civics",
      sfx: "drum_hit",
      desc: "เทศกาลขึ้นปีใหม่ของชาวไทยเชื้อสายจีน เน้นความกตัญญูไหว้บรรพบุรุษ การรวมญาติ และคำอวยพรอันเป็นมงคล"
    },
    {
      id: "mc_qingming",
      name: "เทศกาลเชงเม้ง",
      tradition: "ไทย-จีน",
      months: [4],
      lunarHint: "ต้นเดือนเมษายน",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand2_civics",
      sfx: "cloth",
      desc: "ประเพณีทำความสะอาดสุสานและเคารพบรรพบุรุษของชุมชนไทย-จีน แสดงความกตัญญูและความสามัคคีในครอบครัว"
    },
    {
      id: "mc_vegetarian",
      name: "เทศกาลกินเจ (ถือศีลกินผัก)",
      tradition: "ไทย-จีน",
      months: [10],
      lunarHint: "ขึ้น 1–9 ค่ำ เดือน 9 ตามปฏิทินจีน",
      eras: ["rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "ประเพณีถือศีลกินผักงดเว้นเนื้อสัตว์เพื่อเมตตาธรรมและชำระกายใจ โด่งดังทั้งที่เยาวราช ภูเก็ต ตรัง และทั่วประเทศ"
    },

    // Thai-Muslim & Persian-Muslim (Ayutthaya -> Modern)
    {
      id: "mc_ramadan",
      name: "เดือนรอมฎอนอันประเสริฐ",
      tradition: "ไทย-มุสลิม",
      months: [3],
      lunarHint: "เดือนที่ 9 ตามปฏิทินอิสลาม (ฮิจเราะห์ศักราช)",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "cloth",
      desc: "เดือนแห่งการถือศีลอด ฝึกความอดทน เห็นอกเห็นใจผู้ขาดแคลน ทำความดี บริจาคทานซะกาต และละศีลอดร่วมกันในชุมชน"
    },
    {
      id: "mc_eid_al_fitr",
      name: "วันอีดิลฟิตรี (วันฮารีรายอปอซอ)",
      tradition: "ไทย-มุสลิม",
      months: [4],
      lunarHint: "วันที่ 1 เดือนเชาวาล",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "notify",
      desc: "วันเฉลิมฉลองหลังสิ้นสุดการถือศีลอดเดือนรอมฎอน ชาวมุสลิมร่วมละหมาด ขออภัยซึ่งกันและกัน เยี่ยมเยียนญาติมิตร และแบ่งปันอาหาร"
    },
    {
      id: "mc_eid_al_adha",
      name: "วันอีดิลอัฎฮา (วันฮารีรายอฮัจญี)",
      tradition: "ไทย-มุสลิม",
      months: [6],
      lunarHint: "วันที่ 10 เดือนซุลฮิจญะห์",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "notify",
      desc: "วันแห่งการเสียสละและแบ่งปัน ชาวมุสลิมร่วมละหมาดและแบ่งปันอาหารแก่เพื่อนบ้านและผู้ยากไร้ด้วยจิตใจเมตตา"
    },

    // Thai-Indian (Rattanakosin -> Modern; also Indian merchants in Ayutthaya)
    {
      id: "mc_diwali",
      name: "เทศกาลดิวาลี (เทศกาลแห่งแสงสว่าง)",
      tradition: "ไทย-อินเดีย",
      months: [11],
      lunarHint: "ตุลาคม–พฤศจิกายน",
      eras: ["rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "เทศกาลแห่งแสงสว่างของชุมชนไทยเชื้อสายอินเดีย ย่านพาหุรัดและคลองโอ่งอ่าง สื่อถึงชัยชนะของแสงสว่างและปัญญาเหนือความมืดมิด"
    },

    // Portuguese Christian in Ayutthaya/Thonburi + Contemporary Global in Thailand (Rattanakosin -> Modern)
    {
      id: "mc_christmas",
      name: "วันคริสต์มาสและประเพณีชุมชนคริสต์",
      tradition: "คริสต์และพหุวัฒนธรรมสากล",
      months: [12],
      lunarHint: "25 ธันวาคม",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      strand: "strand1_religion",
      sfx: "bell_temple",
      desc: "เทศกาลแห่งความรักและสันติสุขของชาวคริสต์ ตั้งแต่วัดซางตาครู้สย่านกุฎีจีนและหมู่บ้านโปรตุเกสอยุธยา จนถึงการเฉลิมฉลองอย่างกลมกลืนในสังคมไทยปัจจุบัน"
    },
    {
      id: "mc_intl_newyear",
      name: "วันขึ้นปีใหม่สากล (1 มกราคม)",
      tradition: "สากลร่วมสมัยในไทย",
      months: [1],
      lunarHint: "1 มกราคม",
      eras: ["rattanakosin", "modern"],
      strand: "strand2_civics",
      sfx: "notify",
      desc: "ประเทศไทยเริ่มใช้วันที่ 1 มกราคมเป็นวันขึ้นปีใหม่ทางราชการตั้งแต่ พ.ศ. 2484 ผสานทั้งการสวดมนต์ข้ามปี ทำบุญตักบาตร และส่งความสุขสากล"
    },
    {
      id: "mc_valentine",
      name: "วันวาเลนไทน์ (วันแห่งความรัก)",
      tradition: "สากลร่วมสมัยในไทย",
      months: [2],
      lunarHint: "14 กุมภาพันธ์",
      eras: ["modern"],
      strand: "strand2_civics",
      sfx: "notify",
      desc: "เทศกาลสากลร่วมสมัยที่สังคมไทยนำมาแสดงความปรารถนาดีต่อครอบครัว เพื่อน และคนรัก พร้อมประเพณีจดทะเบียนสมรสเขตบางรัก"
    },
    {
      id: "mc_halloween",
      name: "เทศกาลฮาโลวีนร่วมสมัย",
      tradition: "สากลร่วมสมัยในไทย",
      months: [10],
      lunarHint: "31 ตุลาคม",
      eras: ["modern"],
      strand: "strand2_civics",
      sfx: "cloth",
      desc: "กิจกรรมสร้างสรรค์ด้านศิลปะและการแต่งกายร่วมสมัยในย่านเมืองยุคใหม่ สะท้อนการเปิดรับและแลกเปลี่ยนวัฒนธรรมโลกของไทย"
    }
  ];

  // ===== 2. MULTICULTURAL QUARTERS & HISTORICAL COMMUNITIES =====
  var MULTICULTURAL_QUARTERS = [
    {
      id: "q_sukhothai_thuriang",
      name: "ชุมชนเตาทุเรียงและย่านช่างสุโขทัย",
      eras: ["sukhothai"],
      regionId: "sukhothai_north",
      dialectRegion: "north",
      acousticLevel: "roofed",
      surface: "dirt",
      npcName: "ครูช่างปั้นเตาทุเรียง",
      strand: "strand4_history",
      desc: "ย่านช่างปั้นเครื่องสังคโลกริมแม่น้ำยมที่แลกเปลี่ยนเทคนิคการเคลือบเซรามิกกับช่างจีนโบราณ ส่งออกไปทั่วเอเชียตะวันออกเฉียงใต้"
    },
    {
      id: "q_ayu_portuguese",
      name: "หมู่บ้านโปรตุเกส กรุงศรีอยุธยา",
      eras: ["ayutthaya"],
      regionId: "ayutthaya_basin",
      dialectRegion: "central",
      acousticLevel: "indoor_house",
      surface: "wood",
      npcName: "แม่ครัวขนมหวานบ้านโปรตุเกส",
      strand: "strand4_history",
      desc: "ชุมชนชาวตะวันตกแห่งแรกในกรุงศรีอยุธยาตั้งแต่ พ.ศ. 2054 เป็นจุดเริ่มต้นการแลกเปลี่ยนสถาปัตยกรรม การค้า และขนมไข่แดงอย่างทองหยิบฝอยทอง"
    },
    {
      id: "q_ayu_japanese",
      name: "หมู่บ้านญี่ปุ่น กรุงศรีอยุธยา",
      eras: ["ayutthaya"],
      regionId: "ayutthaya_basin",
      dialectRegion: "central",
      acousticLevel: "roofed",
      surface: "wood",
      npcName: "ล่ามการค้าชุมชนญี่ปุ่น",
      strand: "strand4_history",
      desc: "ชุมชนการค้าและอาสาญี่ปุ่นริมแม่น้ำเจ้าพระยาใต้เกาะเมือง สะท้อนความสัมพันธ์ทางการทูตและการค้าเรือตราแดงระหว่างอยุธยากับญี่ปุ่น"
    },
    {
      id: "q_ayu_persian",
      name: "ชุมชนเปอร์เซียและมุสลิม กรุงศรีอยุธยา",
      eras: ["ayutthaya"],
      regionId: "ayutthaya_basin",
      dialectRegion: "central",
      acousticLevel: "indoor_house",
      surface: "stone",
      npcName: "พ่อค้าเครื่องเทศสายเปอร์เซีย",
      strand: "strand2_civics",
      desc: "ย่านพ่อค้าและขุนนางมุสลิมเชื้อสายเปอร์เซียในราชสำนักอยุธยา เช่น ตระกูลเฉกอะหมัด นำความรู้การเดินเรือ เครื่องเทศ และอาหารอย่างแกงมัสมั่นเข้ามาผสานกับครัวไทย"
    },
    {
      id: "q_ayu_chinese",
      name: "ย่านจีนคลองสวนพลู กรุงศรีอยุธยา",
      eras: ["ayutthaya"],
      regionId: "ayutthaya_basin",
      dialectRegion: "central",
      acousticLevel: "roofed",
      surface: "stone",
      npcName: "นายสำเภาย่านคลองสวนพลู",
      strand: "strand3_economics",
      desc: "ศูนย์กลางการค้าสำเภา ผ้าไหม และเครื่องถ้วยจีนในอยุธยา เชื่อมเศรษฐกิจลุ่มน้ำเจ้าพระยากับตลาดเอเชียตะวันออก"
    },
    {
      id: "q_kudeejeen",
      name: "ชุมชนกุฎีจีน (ธนบุรี)",
      eras: ["thonburi", "rattanakosin", "modern"],
      regionId: "thonburi_estuary",
      dialectRegion: "central",
      acousticLevel: "roofed",
      surface: "wood",
      npcName: "ป้าเจ้าของเตาขนมฝรั่งกุฎีจีน",
      strand: "strand2_civics",
      desc: "ชุมชน 3 ศาสนา 4 ความเชื่อ (พุทธ คริสต์ อิสลาม และศาลเจ้าจีน) ที่อยู่ร่วมกันอย่างสมานฉันท์ริมเจ้าพระยาฝั่งธนบุรีมาตั้งแต่สมัยสมเด็จพระเจ้าตากสินมหาราช"
    },
    {
      id: "q_yaowarat",
      name: "ย่านเยาวราชและสำเพ็ง",
      eras: ["rattanakosin", "modern"],
      regionId: "bangkok_metro",
      dialectRegion: "central",
      acousticLevel: "outdoor",
      surface: "stone",
      npcName: "เถ้าแก่ร้านสมุนไพรและติ่มซำเยาวราช",
      strand: "strand3_economics",
      desc: "ย่านการค้าไทย-จีนอันคึกคัก ศูนย์รวมร้านทอง สมุนไพรจีน อาหารก๋วยเตี๋ยว ติ่มซำ และงานเทศกาลตรุษจีนกับเทศกาลกินเจ"
    },
    {
      id: "q_phahurat",
      name: "ย่านพาหุรัด (ลิตเติลอินเดีย)",
      eras: ["rattanakosin", "modern"],
      regionId: "bangkok_metro",
      dialectRegion: "central",
      acousticLevel: "roofed",
      surface: "stone",
      npcName: "พ่อค้าผ้าไหมและเครื่องเทศพาหุรัด",
      strand: "strand2_civics",
      desc: "ศูนย์กลางชุมชนชาวไทยเชื้อสายอินเดีย ซิกข์ และฮินดู ย่านค้าผ้า เครื่องเทศ และสถานที่จัดงานดิวาลีแห่งแสงสว่างริมคลองโอ่งอ่าง"
    },
    {
      id: "q_banglamphu",
      name: "ย่านบางลำพูและมัสยิดจักรพงษ์",
      eras: ["rattanakosin", "modern"],
      regionId: "bangkok_metro",
      dialectRegion: "central",
      acousticLevel: "outdoor",
      surface: "stone",
      npcName: "ผู้อาวุโสชุมชนบางลำพู",
      strand: "strand2_civics",
      desc: "ย่านเก่าแก่ที่ผสานชุมชนไทย-พุทธ ไทย-มุสลิม และงานศิลปหัตถกรรมปักชุดโขน มีทั้งวัดชนะสงคราม มัสยิดจักรพงษ์ และแหล่งเรียนรู้ภูมิปัญญาเมือง"
    }
  ];

  // ===== 3. 4-REGION & MULTICULTURAL THAI FOOD SYSTEM =====
  var CULTURAL_FOODS = {
    food_thong_yip: {
      id: "food_thong_yip",
      name: "ทองหยิบและฝอยทอง",
      origin: "ไทย–โปรตุเกส (สมัยอยุธยา)",
      region: "ภาคกลาง / อยุธยา",
      energyRestore: 32,
      hungerRestore: 28,
      curesWeather: null,
      price: 30,
      sell: 18,
      strand: "strand4_history",
      culturalLore: "ดัดแปลงจากขนมตระกูลไข่แดงและน้ำตาลของโปรตุเกสในสมัยสมเด็จพระนารายณ์มหาราช โดยท้าวทองกีบม้า (มารี กีมาร์) จนกลายเป็นขนมมงคลคู่สังคมไทย"
    },
    food_khao_mok: {
      id: "food_khao_mok",
      name: "ข้าวหมกไก่และแกงมัสมั่น",
      origin: "ไทย–เปอร์เซีย–มุสลิม",
      region: "อยุธยา / บางลำพู / ภาคใต้",
      energyRestore: 48,
      hungerRestore: 65,
      curesWeather: null,
      price: 45,
      sell: 28,
      strand: "strand2_civics",
      culturalLore: "สืบทอดภูมิปัญญาเครื่องเทศจากชุมชนเปอร์เซียและไทย-มุสลิมตั้งแต่สมัยอยุธยา แกงมัสมั่นยังได้รับการยกย่องให้เป็นหนึ่งในอาหารอร่อยระดับโลก"
    },
    food_noodle_dimsum: {
      id: "food_noodle_dimsum",
      name: "ก๋วยเตี๋ยวและติ่มซำ",
      origin: "ไทย–จีน",
      region: "เยาวราช / ทั่วประเทศไทย",
      energyRestore: 40,
      hungerRestore: 58,
      curesWeather: "wet",
      price: 35,
      sell: 20,
      strand: "strand2_civics",
      culturalLore: "อาหารเส้นและนึ่งร้อนจากวัฒนธรรมไทย-จีนที่ผสานกับสมุนไพรและรสชาติไทย น้ำซุปร้อนช่วยคลายหนาวและอาการตัวเปียกฝนได้ดี"
    },
    food_khao_soi: {
      id: "food_khao_soi",
      name: "ข้าวซอยภาคเหนือ",
      origin: "ล้านนา–จีนยูนนาน (ภาคเหนือ)",
      region: "ภาคเหนือ",
      energyRestore: 46,
      hungerRestore: 62,
      curesWeather: "wet",
      price: 42,
      sell: 25,
      strand: "strand5_geography",
      culturalLore: "อาหารเส้นน้ำแกงกะทิหอมเครื่องเทศของภาคเหนือ เกิดจากการแลกเปลี่ยนวัฒนธรรมการค้าคาราวานในล้านนา กินคู่ผักกาดดองและหอมแดง"
    },
    food_somtam_laab: {
      id: "food_somtam_laab",
      name: "ส้มตำและลาบอีสาน",
      origin: "ภูมิปัญญาอาหารภาคอีสาน",
      region: "ภาคตะวันออกเฉียงเหนือ",
      energyRestore: 38,
      hungerRestore: 54,
      curesWeather: "sun_fatigue",
      price: 32,
      sell: 18,
      strand: "strand5_geography",
      culturalLore: "สะท้อนภูมิปัญญาการถนอมอาหารและการใช้สมุนไพรพื้นถิ่นภาคอีสาน รสเปรี้ยวสดชื่นช่วยคลายอาการเหนื่อยแดดได้ดี"
    },
    food_kaengsom_padthai: {
      id: "food_kaengsom_padthai",
      name: "แกงส้มและผัดไทย",
      origin: "อาหารภาคกลางและร่วมสมัยไทย",
      region: "ภาคกลาง",
      energyRestore: 44,
      hungerRestore: 60,
      curesWeather: "sun_fatigue",
      price: 38,
      sell: 22,
      strand: "strand4_history",
      culturalLore: "แกงส้มใช้ผักริมคลองและปลาน้ำจืดภาคกลาง ส่วนผัดไทยได้รับความนิยมในสมัยรัตนโกสินทร์ตอนกลางจนเป็นสัญลักษณ์อาหารไทยระดับโลก"
    },
    food_taipla_khaoyam: {
      id: "food_taipla_khaoyam",
      name: "แกงไตปลาและข้าวยำปักษ์ใต้",
      origin: "ภูมิปัญญาอาหารภาคใต้",
      region: "ภาคใต้",
      energyRestore: 45,
      hungerRestore: 60,
      curesWeather: "wet",
      price: 40,
      sell: 24,
      strand: "strand5_geography",
      culturalLore: "ผสานสมุนไพรสดหลากชนิดกับผลผลิตจากท้องทะเลภาคใต้ ให้ความอบอุ่นแก่ร่างกายท่ามกลางลมมรสุมและฝนชายฝั่ง"
    }
  };

  // ===== 4. 4-REGION THAI DIALECTS & GREETINGS =====
  var REGIONAL_DIALECTS = {
    north: {
      id: "north",
      regionName: "ภาคเหนือ (คำเมือง)",
      greeting: "สวัสดีเจ้า ยินดีต้อนฮับสู่เมืองเหนือเจ้า (สวัสดีค่ะ ยินดีต้อนรับสู่ภาคเหนือ)",
      phrases: [
        { dialect: "กิ๋นข้าวแลงละกา", centralThai: "กินข้าวเย็นหรือยัง" },
        { dialect: "ม่วนอกม่วนใจ๋", centralThai: "สนุกสนานเบิกบานใจ" },
        { dialect: "อู้คำเมือง", centralThai: "พูดภาษาเหนือ" }
      ],
      strand: "strand2_civics"
    },
    isan: {
      id: "isan",
      regionName: "ภาคตะวันออกเฉียงเหนือ (ภาษาอีสาน)",
      greeting: "ซำบายดีบ่ เชิญแวะพักให้ซื่นใจเด้อ (สบายดีไหม เชิญแวะพักให้สดชื่นนะ)",
      phrases: [
        { dialect: "แซ่บอีหลี", centralThai: "อร่อยมากจริงๆ" },
        { dialect: "เฮ็ดเวียกม่วนซื่น", centralThai: "ทำงานอย่างมีความสุข" },
        { dialect: "ฮักแพงแบ่งปัน", centralThai: "รักใคร่ห่วงใยและแบ่งปัน" }
      ],
      strand: "strand2_civics"
    },
    central: {
      id: "central",
      regionName: "ภาคกลาง (ภาษากลาง)",
      greeting: "สวัสดีขอรับ อยู่เย็นเป็นสุขสบายดีไหมขอรับ (คำทักทายสุภาพภาคกลาง)",
      phrases: [
        { dialect: "เชิญแวะชมของดีในย่านนี้", centralThai: "เชิญแวะชมสินค้าและเรื่องราวในย่านนี้" },
        { dialect: "น้ำใจไมตรี", centralThai: "ความเอื้อเฟื้อเผื่อแผ่" }
      ],
      strand: "strand2_civics"
    },
    south: {
      id: "south",
      regionName: "ภาคใต้ (ภาษาใต้)",
      greeting: "บายดีม้าย ยินดีต้อนรับสู่ปักษ์ใต้บ้านเรา (สบายดีไหม ยินดีต้อนรับสู่ภาคใต้)",
      phrases: [
        { dialect: "หรอยจังฮู้", centralThai: "อร่อยมาก" },
        { dialect: "แลต๊ะ", centralThai: "ดูสิ" },
        { dialect: "เดินให้บายใจ", centralThai: "เดินเที่ยวให้สบายใจ" }
      ],
      strand: "strand2_civics"
    }
  };

  // ===== 5. HISTORICAL THAI TRANSPORT BY ERA =====
  var ERA_TRANSPORTS = [
    {
      id: "tr_foot",
      name: "เดินเท้าตามเส้นทางโบราณ",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      travelMinutes: 35,
      energyCost: 10,
      sfx: "footstep_dirt",
      strand: "strand4_history",
      desc: "เดินเท้าลัดเลาะตามคันนาและถนนดิน ฟังเสียงลมและผู้คนอย่างใกล้ชิด"
    },
    {
      id: "tr_ox_cart",
      name: "เกวียนเทียมวัว",
      eras: ["sukhothai", "ayutthaya", "thonburi"],
      travelMinutes: 22,
      energyCost: 6,
      sfx: "creak",
      strand: "strand4_history",
      desc: "เสียงล้อเกวียนไม้บดถนนดินเป็นจังหวะ พาหนะคู่เกษตรกรรมและการขนส่งเสบียงสมัยสุโขทัยถึงธนบุรี"
    },
    {
      id: "tr_rowboat",
      name: "เรือพายและเรือขุดลุ่มน้ำ",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin"],
      travelMinutes: 18,
      energyCost: 5,
      sfx: "water_splash",
      strand: "strand5_geography",
      desc: "ล่องเรือพายไปตามแม่น้ำลำคลอง หลบแดดใต้ร่มไม้ริมตลิ่ง สะท้อนวิถีชีวิตชาวน้ำของไทย"
    },
    {
      id: "tr_junk_ship",
      name: "เรือสำเภาค้าขาย",
      eras: ["ayutthaya", "thonburi", "rattanakosin"],
      travelMinutes: 14,
      energyCost: 4,
      sfx: "water_splash",
      strand: "strand3_economics",
      desc: "กางใบเรือสำเภาอาศัยลมมรสุม เชื่อมหัวเมืองชายฝั่งและเส้นทางการค้านานาชาติ"
    },
    {
      id: "tr_tram",
      name: "รถรางไฟฟ้าพระนคร",
      eras: ["rattanakosin"],
      travelMinutes: 10,
      energyCost: 3,
      sfx: "bell_temple",
      strand: "strand4_history",
      desc: "เสียงกระดิ่งรถรางกังวานไปตามถนนเจริญกรุง สัญลักษณ์การปฏิรูปคมนาคมสมัยรัชกาลที่ 5"
    },
    {
      id: "tr_chao_phraya_express",
      name: "เรือด่วนเจ้าพระยา",
      eras: ["modern"],
      travelMinutes: 10,
      energyCost: 2,
      sfx: "water_splash",
      strand: "strand5_geography",
      desc: "ล่องเรือด่วนเจ้าพระยาชมสองฝั่งพระนครและธนบุรีอย่างรวดเร็ว สืบสานการคมนาคมทางน้ำสู่ยุคปัจจุบัน"
    },
    {
      id: "tr_tuktuk",
      name: "รถตุ๊กตุ๊กสามล้อไทย",
      eras: ["modern"],
      travelMinutes: 9,
      energyCost: 2,
      sfx: "notify",
      strand: "strand2_civics",
      desc: "รถสามล้อเครื่องเอกลักษณ์ของเมืองไทย พาลัดเลาะเยาวราช พาหุรัด และบางลำพูได้คล่องตัว"
    },
    {
      id: "tr_bts_mrt",
      name: "รถไฟฟ้า BTS และ MRT",
      eras: ["modern"],
      travelMinutes: 5,
      energyCost: 1,
      sfx: "notify",
      strand: "strand5_geography",
      desc: "ระบบขนส่งมวลชนรางไฟฟ้าที่รวดเร็ว มีเสียงประกาศสถานี ทางลาด และลิฟต์รองรับผู้พิการและทุกคน"
    },
    {
      id: "tr_intercity_rail",
      name: "รถไฟทางไกลข้ามภูมิภาค",
      eras: ["rattanakosin", "modern"],
      travelMinutes: 12,
      energyCost: 2,
      sfx: "drum_hit",
      strand: "strand5_geography",
      desc: "รถไฟเชื่อมภาคเหนือ อีสาน กลาง และใต้เข้าด้วยกัน ตั้งแต่สายแรกสมัยรัชกาลที่ 5 จนถึงขบวนด่วนพิเศษยุคปัจจุบัน"
    }
  ];

  // ===== 6. THAI LOCAL WISDOM & HERITAGE CRAFT =====
  var LOCAL_WISDOM_CRAFTS = [
    {
      id: "wis_sangkhalok",
      name: "เครื่องปั้นดินเผาสังคโลกสุโขทัย",
      eras: ["sukhothai", "ayutthaya", "rattanakosin", "modern"],
      xpReward: 24,
      goldReward: 25,
      strand: "strand4_history",
      sfx: "forge_hit",
      desc: "ปั้นดินเหนียวและเคลือบสีเขียวไข่กาด้วยเตาทุเรียง สินค้าส่งออกลือชื่อแห่งอาณาจักรสุโขทัย"
    },
    {
      id: "wis_shipbuilding",
      name: "ภูมิปัญญาการต่อเรือและค้าสำเภาอยุธยา",
      eras: ["ayutthaya", "thonburi", "rattanakosin", "modern"],
      xpReward: 26,
      goldReward: 30,
      strand: "strand3_economics",
      sfx: "chop",
      desc: "คัดไม้สักและไม้ตะเคียนทองต่อเรือสำเภาและจัดทำบัญชีสินค้าส่งออกตามฤดูมรสุม"
    },
    {
      id: "wis_local_weaving",
      name: "การทอผ้าพื้นเมือง 4 ภาค",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      xpReward: 22,
      goldReward: 28,
      strand: "strand2_civics",
      sfx: "cloth",
      desc: "ทอลวดลายเอกลักษณ์ท้องถิ่น เช่น ผ้าตีนจกภาคเหนือ ผ้าไหมมัดหมี่ภาคอีสาน และผ้ายกเมืองนครภาคใต้"
    },
    {
      id: "wis_thai_herbs",
      name: "ตำรับสมุนไพรไทยและลูกประคบแผนโบราณ",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      xpReward: 22,
      goldReward: 24,
      strand: "strand5_geography",
      sfx: "item_use",
      desc: "นำไพล ขมิ้น ตะไคร้ และใบมะกรูดปรุงเป็นลูกประคบและยาต้มสมุนไพร ภูมิปัญญาการแพทย์แผนไทย"
    },
    {
      id: "wis_folk_games",
      name: "การละเล่นพื้นบ้านไทย (มอญซ่อนผ้าและว่าวไทย)",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      xpReward: 18,
      goldReward: 15,
      strand: "strand2_civics",
      sfx: "notify",
      desc: "การละเล่นที่ฝึกความสามัคคี ไหวพริบ และการรู้จักรอคอยตามจังหวะฤดูลมว่าวของไทย"
    }
  ];

  // ===== 7. ERA-AWARE HISTORICAL THAI CURRENCY =====
  var ERA_CURRENCIES = {
    sukhothai: {
      id: "cur_sukhothai",
      unitName: "พดด้วง (และเบี้ยหอย)",
      subUnit: "เบี้ยหอย / เฟื้อง / สลึง",
      strand: "strand3_economics",
      contextText: "ยุคสุโขทัยใช้เงินพดด้วงตีตราประจำแผ่นดินสำหรับสินค้าราคาสูง และใช้เบี้ยหอยแทนเงินปลีกในตลาดปสาน"
    },
    ayutthaya: {
      id: "cur_ayutthaya",
      unitName: "พดด้วง (และเบี้ยหอย)",
      subUnit: "เบี้ยหอย / อัฐ / เฟื้อง / ตำลึง",
      strand: "strand3_economics",
      contextText: "ยุคอยุธยาใช้เงินพดด้วงเป็นเงินตราหลักและใช้เบี้ยหอยนำเข้าจากมหาสมุทรอินเดียเป็นหน่วยย่อยเพื่อค้าขายในตลาดน้ำ"
    },
    thonburi: {
      id: "cur_thonburi",
      unitName: "พดด้วงกรุงธนบุรี (และเบี้ยหอย)",
      subUnit: "เบี้ยหอย / เฟื้อง / บาทพดด้วง",
      strand: "strand3_economics",
      contextText: "ยุคธนบุรีใช้เงินพดด้วงตราตรีศูลและเบี้ยหอยเพื่อฟื้นฟูการค้าหลังสงครามและซื้อข้าวสารช่วยราษฎร"
    },
    rattanakosin: {
      id: "cur_rattanakosin",
      unitName: "บาทและสตางค์ (พร้อมธนบัตรสยาม)",
      subUnit: "สตางค์ / เหรียญกษาปณ์ / ธนบัตร",
      strand: "strand3_economics",
      contextText: "ยุครัตนโกสินทร์เปลี่ยนจากเงินพดด้วงสู่เหรียญกษาปณ์แบน ระบบทศนิยม 100 สตางค์เท่ากับ 1 บาท และเริ่มพิมพ์ธนบัตรสยามในสมัยรัชกาลที่ 5"
    },
    modern: {
      id: "cur_modern",
      unitName: "บาท (เงินสดและพร้อมเพย์ไร้เงินสด)",
      subUnit: "สตางค์ / บาท / QR พร้อมเพย์",
      strand: "strand3_economics",
      contextText: "ยุคปัจจุบัน พ.ศ. 2569 ใช้สกุลเงินบาทไทยควบคู่ระบบชำระเงินดิจิทัลพร้อมเพย์ (PromptPay) และตู้ ATM ที่สะดวกรวดเร็ว"
    }
  };

  // ===== 9. THAI CIVIC DUTY & COMMUNITY REPUTATION =====
  var CIVIC_ACTIVITIES = [
    {
      id: "civic_long_khaek",
      name: "ลงแขกเกี่ยวข้าวช่วยเพื่อนบ้าน",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      baseRep: 15,
      xpReward: 20,
      strand: "strand2_civics",
      desc: "ร่วมแรงร่วมใจช่วยชาวบ้านเก็บเกี่ยวข้าวโดยไม่คิดค่าจ้าง สะท้อนจิตวิญญาณการพึ่งพาอาศัยกันของชุมชนไทย"
    },
    {
      id: "civic_wan_phra_kitchen",
      name: "ช่วยงานโรงทานวันพระแบ่งปันอาหาร",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      baseRep: 18,
      xpReward: 22,
      strand: "strand1_religion",
      wanPhraBonusRep: 12,
      desc: "ช่วยจัดเตรียมและแจกจ่ายอาหารที่โรงทานวัดแก่ผู้ยากไร้และผู้เดินทาง (ได้รับบารมีพลเมืองพิเศษในวันพระ)"
    },
    {
      id: "civic_flood_relief",
      name: "จิตอาสาช่วยเหลือผู้ประสบภัยหน้าน้ำหลาก",
      eras: ["sukhothai", "ayutthaya", "thonburi", "rattanakosin", "modern"],
      baseRep: 20,
      xpReward: 25,
      strand: "strand5_geography",
      rainyBonusRep: 12,
      desc: "ช่วยขนย้ายสิ่งของ ทำแนวป้องกันน้ำ และส่งมอบน้ำดื่มเสบียงให้บ้านเรือนริมน้ำช่วงน้ำหลาก"
    },
    {
      id: "civic_a11y_inclusion",
      name: "กิจกรรมส่งเสริมการเข้าถึงสำหรับคนพิการและทุกคน",
      eras: ["rattanakosin", "modern"],
      baseRep: 24,
      xpReward: 30,
      strand: "strand2_civics",
      desc: "ร่วมปรับปรุงทางลาด ป้ายอักษรเบรลล์ และเสียงบรรยายในพื้นที่สาธารณะ เพื่อให้คนตาบอด คนพิการ และทุกคนเข้าถึงสังคมได้อย่างเท่าเทียม"
    }
  ];

  // ===== 10. 5-STRAND SOCIAL STUDIES CURRICULUM DEFINITIONS =====
  var SOCIAL_STRANDS = [
    { id: "strand1_religion",  number: 1, title: "สาระที่ 1 ศาสนา ศีลธรรม จริยธรรม" },
    { id: "strand2_civics",    number: 2, title: "สาระที่ 2 หน้าที่พลเมือง วัฒนธรรม และการดำเนินชีวิตในสังคม" },
    { id: "strand3_economics", number: 3, title: "สาระที่ 3 เศรษฐศาสตร์" },
    { id: "strand4_history",   number: 4, title: "สาระที่ 4 ประวัติศาสตร์" },
    { id: "strand5_geography", number: 5, title: "สาระที่ 5 ภูมิศาสตร์" }
  ];

  // ===== 11. CROSS-ERA CULTURAL COMPARISON QUESTS =====
  var CROSS_ERA_QUESTS = [
    {
      id: "cmp_multiculture",
      title: "เปรียบเทียบการอยู่ร่วมกันแบบพหุวัฒนธรรม (อยุธยา เทียบกับ พ.ศ. 2569)",
      strand: "strand2_civics",
      pastFact: "สมัยอยุธยา: ชุมชนไทย โปรตุเกส ญี่ปุ่น เปอร์เซีย-มุสลิม และจีนตั้งถิ่นฐานรอบเกาะเมือง ประกอบศาสนกิจและค้าขายร่วมกันได้อย่างเสรี",
      presentFact: "พ.ศ. 2569: ชุมชนกุฎีจีน เยาวราช พาหุรัด และบางลำพูยังคงสืบสานประเพณีหลากหลายศาสนาและชาติพันธุ์อย่างเคารพซึ่งกันและกัน",
      question: "ปัจจัยใดสำคัญที่สุดที่ทำให้สังคมพหุวัฒนธรรมไทยอยู่ร่วมกันอย่างสงบสุขตั้งแต่อยุธยาถึงปัจจุบัน?",
      options: [
        "การเคารพความแตกต่างทางศาสนา ภาษา และวัฒนธรรม พร้อมเปิดใจแลกเปลี่ยนเรียนรู้ร่วมกัน",
        "การบังคับให้ทุกชุมชนเปลี่ยนมาใช้ประเพณีแบบเดียวกันทั้งหมด",
        "การปิดกั้นไม่ให้ชุมชนต่างวัฒนธรรมติดต่อค้าขายกัน"
      ],
      correctIndex: 0,
      xpReward: 40,
      repReward: 15,
      explanation: "ความเคารพซึ่งกันและกันและการเปิดรับการแลกเปลี่ยนวัฒนธรรมคือรากฐานสำคัญของพหุวัฒนธรรมไทยตั้งแต่อดีตถึงปัจจุบัน"
    },
    {
      id: "cmp_transport",
      title: "เปรียบเทียบการคมนาคมไทย (เกวียนและเรือพาย เทียบกับ เรือด่วนและรถไฟฟ้า)",
      strand: "strand5_geography",
      pastFact: "สุโขทัย–อยุธยา: อาศัยแม่น้ำลำคลองด้วยเรือพายและเรือสำเภา ส่วนทางบกใช้เดินเท้าและเกวียนเทียมวัวตามสภาพภูมิประเทศ",
      presentFact: "พ.ศ. 2569: ใช้เรือด่วนเจ้าพระยา รถตุ๊กตุ๊ก รถไฟทางไกล และรถไฟฟ้า BTS/MRT ที่ประหยัดเวลาและรองรับการเข้าถึงสำหรับทุกคน",
      question: "การเปลี่ยนแปลงการคมนาคมจากเรือพายและเกวียนมาสู่รถไฟฟ้าและเรือด่วนมีผลต่อวิถีชีวิตอย่างไร?",
      options: [
        "ย่นระยะเวลาเดินทาง เชื่อมโยงเศรษฐกิจภูมิภาค และเพิ่มความสะดวกแก่ผู้โดยสารทุกกลุ่ม",
        "ทำให้แม่น้ำเจ้าพระยาไม่สามารถใช้สัญจรทางน้ำได้อีกต่อไป",
        "ทำให้ระยะทางระหว่างจังหวัดในแผนที่ประเทศไทยสั้นลงทางกายภาพ"
      ],
      correctIndex: 0,
      xpReward: 40,
      repReward: 15,
      explanation: "เทคโนโลยีคมนาคมช่วยลดเวลาและต้นทุนการเดินทาง เชื่อมต่อเมืองและภูมิภาค ขณะที่ไทยยังคงรักษาการสัญจรทางน้ำควบคู่ระบบราง"
    },
    {
      id: "cmp_economy",
      title: "เปรียบเทียบเงินตราและการค้าไทย (เบี้ยหอยและพดด้วง เทียบกับ พร้อมเพย์)",
      strand: "strand3_economics",
      pastFact: "สุโขทัย–อยุธยา: ใช้เบี้ยหอยและเงินพดด้วงเป็นสื่อกลางแลกเปลี่ยนในตลาดปสานและตลาดน้ำ ราคาสินค้าผันผวนตามฤดูเก็บเกี่ยวและลมมรสุม",
      presentFact: "พ.ศ. 2569: ใช้เงินบาทและระบบโอนเงินไร้เงินสดพร้อมเพย์ แต่กลไกราคาตลาดยังคงขับเคลื่อนด้วยอุปสงค์และอุปทานตามฤดูกาลและเทศกาล",
      question: "เหตุใดช่วงเทศกาลกินเจราคาผักสดมักปรับตัวสูงขึ้นทั้งในอดีตและปัจจุบัน?",
      options: [
        "ความต้องการซื้อ (อุปสงค์) เพิ่มสูงขึ้นมากในช่วงเวลาเดียวกัน ขณะที่ปริมาณผลผลิตมีจำกัด",
        "เพราะเปลี่ยนจากการใช้เบี้ยหอยมาใช้พร้อมเพย์",
        "เพราะตลาดปิดทำการตลอดทั้งเดือนตุลาคม"
      ],
      correctIndex: 0,
      xpReward: 45,
      repReward: 15,
      explanation: "ตามหลักเศรษฐศาสตร์ เมื่ออุปสงค์ (ความต้องการซื้อ) เพิ่มสูงกว่าอุปทาน (ปริมาณสินค้าที่มี) ราคาตลาดจะปรับตัวสูงขึ้น"
    },
    {
      id: "cmp_civic",
      title: "เปรียบเทียบจิตอาสาไทย (ลงแขกเกี่ยวข้าว เทียบกับ การออกแบบเพื่อทุกคนยุค 2569)",
      strand: "strand1_religion",
      pastFact: "อดีต: ชาวบ้านช่วยเหลือกันผ่านการลงแขกเกี่ยวข้าวและการตั้งโรงทานวันพระด้วยหลักเมตตาธรรมและสังคหวัตถุ 4",
      presentFact: "พ.ศ. 2569: สืบสานน้ำใจไทยสู่การช่วยภัยพิบัติน้ำท่วม และการพัฒนาเทคโนโลยีกับพื้นที่สาธารณะที่คนตาบอดและคนพิการเข้าถึงได้จริง",
      question: "การทำจิตอาสาลงแขกเกี่ยวข้าวในอดีตกับการส่งเสริมการเข้าถึงสำหรับคนพิการในปัจจุบันมีจุดร่วมใด?",
      options: [
        "ต่างมุ่งสร้างสังคมที่เกื้อกูล ไม่ทอดทิ้งใครไว้ข้างหลัง และเคารพศักดิ์ศรีความเป็นมนุษย์",
        "ทั้งสองกิจกรรมทำได้เฉพาะช่วงฤดูหนาวเท่านั้น",
        "ต้องใช้เครื่องจักรขนาดใหญ่เหมือนกันทั้งหมด"
      ],
      correctIndex: 0,
      xpReward: 45,
      repReward: 20,
      explanation: "หัวใจของหน้าที่พลเมืองและจริยธรรมไทยคือความเมตตา การช่วยเหลือเกื้อกูล และการเปิดโอกาสให้ทุกคนอยู่ร่วมกันอย่างเท่าเทียม"
    }
  ];

  // ===== STATE & PERSISTENCE =====
  function makeDefaultState() {
    return {
      civicRep: 0,
      discovered: {}, // entryId -> { id, strand, title, category, summary, discoveredAt }
      completedQuests: {}, // questId -> { answeredAt, score }
      civicCounts: {},
      craftCounts: {},
      visitedQuarters: {}
    };
  }

  var state = makeDefaultState();
  var newsSettings = {
    autoEraNewsAnnounce: true
  };
  var lastNewsAnnounceKey = "";
  var modalEl = null;
  var lastTriggerEl = null;
  var activeEncyclopediaTab = "encyclopedia";

  function loadState() {
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var p = JSON.parse(raw);
          if (p && typeof p === "object") {
            state = Object.assign(makeDefaultState(), p);
            if (!state.discovered || typeof state.discovered !== "object") state.discovered = {};
            if (!state.completedQuests || typeof state.completedQuests !== "object") state.completedQuests = {};
            if (!state.civicCounts || typeof state.civicCounts !== "object") state.civicCounts = {};
            if (!state.craftCounts || typeof state.craftCounts !== "object") state.craftCounts = {};
            if (!state.visitedQuarters || typeof state.visitedQuarters !== "object") state.visitedQuarters = {};
          }
        }
        var nsRaw = localStorage.getItem(SETTINGS_KEY);
        if (nsRaw) {
          var np = JSON.parse(nsRaw);
          if (np && typeof np.autoEraNewsAnnounce === "boolean") {
            newsSettings.autoEraNewsAnnounce = np.autoEraNewsAnnounce;
          }
        }
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(newsSettings));
      }
    } catch (_) {}
  }

  loadState();

  function getWorldSnapshot(opts) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.getSnapshot === "function") {
        return window.ThaiHistoryWorldTime.getSnapshot(opts);
      }
    } catch (_) {}
    var eraId = (opts && opts.eraId) ? opts.eraId : "sukhothai";
    var cityId = (opts && opts.cityId) ? opts.cityId : "skt_capital";
    return {
      eraId: eraId,
      eraName: eraId,
      cityId: cityId,
      cityName: cityId,
      roomId: (opts && opts.roomId) ? opts.roomId : "square",
      gameTime: { month: 4, day: 13, hour: 10, minute: 0, dayKey: "GD-0" },
      season: { id: "summer", name: "ฤดูร้อน" },
      region: { id: "sukhothai_north", regionName: "ภาคเหนือตอนล่าง" },
      weather: { id: "clear", label: "ท้องฟ้าโปร่ง", isRain: false },
      lunar: { phaseLabel: "ขึ้น 15 ค่ำ", isWanPhra: true },
      tempC: 35,
      acoustic: { level: "outdoor", shortLabel: "กลางแจ้ง" }
    };
  }

  function announcePolite(text, priority) {
    if (!text) return;
    try {
      if (typeof window !== "undefined") {
        if (typeof window.thAnnounce === "function") {
          window.thAnnounce(text, priority || "polite");
          return;
        }
        if (typeof document !== "undefined") {
          var live = document.getElementById("sr-live") || document.getElementById("th-live-polite");
          if (live) {
            live.textContent = "";
            setTimeout(function () { if (live) live.textContent = text; }, 25);
          }
        }
      }
    } catch (_) {}
  }

  function playSfxSafe(id, vol) {
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(id, 0, typeof vol === "number" ? vol : 0.65);
      }
    } catch (_) {}
  }

  function grantLivingXpAndGold(xpAmt, goldAmt) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
        // Non-invasive bonus via RPG if present
        if (xpAmt > 0 && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.addExp === "function") {
          window.ThaiHistoryRPG.addExp(xpAmt, "ความรู้สังคมศึกษา 5 สาระ");
        }
      }
    } catch (_) {}
  }

  // ===== DISCOVERY CATALOG & AUTO-RECORDING (SYSTEM 10) =====
  function getAllCatalogEntries() {
    var list = [];
    MULTICULTURAL_FESTIVALS.forEach(function (f) {
      list.push({ id: "fest:" + f.id, strand: f.strand, category: "เทศกาลพหุวัฒนธรรม", title: f.name + " (" + f.tradition + ")", summary: f.desc });
    });
    MULTICULTURAL_QUARTERS.forEach(function (q) {
      list.push({ id: "quarter:" + q.id, strand: q.strand, category: "ย่านพหุวัฒนธรรม", title: q.name, summary: q.desc });
    });
    Object.keys(CULTURAL_FOODS).forEach(function (k) {
      var fd = CULTURAL_FOODS[k];
      list.push({ id: "food:" + fd.id, strand: fd.strand, category: "อาหารภูมิภาคและพหุวัฒนธรรม", title: fd.name + " (" + fd.origin + ")", summary: fd.culturalLore });
    });
    Object.keys(REGIONAL_DIALECTS).forEach(function (dk) {
      var d = REGIONAL_DIALECTS[dk];
      list.push({ id: "dialect:" + d.id, strand: d.strand, category: "ภาษาถิ่น 4 ภาค", title: d.regionName, summary: d.greeting });
    });
    ERA_TRANSPORTS.forEach(function (t) {
      list.push({ id: "transport:" + t.id, strand: t.strand, category: "คมนาคมไทยตามยุค", title: t.name, summary: t.desc });
    });
    LOCAL_WISDOM_CRAFTS.forEach(function (w) {
      list.push({ id: "wisdom:" + w.id, strand: w.strand, category: "ภูมิปัญญาไทย", title: w.name, summary: w.desc });
    });
    Object.keys(ERA_CURRENCIES).forEach(function (ck) {
      var c = ERA_CURRENCIES[ck];
      list.push({ id: "currency:" + c.id, strand: c.strand, category: "สกุลเงินประวัติศาสตร์", title: c.unitName, summary: c.contextText });
    });
    CIVIC_ACTIVITIES.forEach(function (cv) {
      list.push({ id: "civic:" + cv.id, strand: cv.strand, category: "จิตอาสาและบารมีพลเมือง", title: cv.name, summary: cv.desc });
    });
    CROSS_ERA_QUESTS.forEach(function (cq) {
      list.push({ id: "quest:" + cq.id, strand: cq.strand, category: "ภารกิจเปรียบเทียบข้ามยุค", title: cq.title, summary: cq.explanation });
    });
    return list;
  }

  function recordDiscovery(entryId) {
    if (!entryId) return false;
    var catalog = getAllCatalogEntries();
    var match = null;
    for (var i = 0; i < catalog.length; i++) {
      if (catalog[i].id === entryId) { match = catalog[i]; break; }
    }
    if (!match) return false;
    var isNew = !state.discovered[entryId];
    state.discovered[entryId] = {
      id: match.id,
      strand: match.strand,
      category: match.category,
      title: match.title,
      summary: match.summary,
      discoveredAt: state.discovered[entryId] ? state.discovered[entryId].discoveredAt : Date.now()
    };
    saveState();
    return isNew;
  }

  // ===== 1. MULTICULTURAL CALENDAR API =====
  function getFestivalsForEraAndMonth(eraId, month) {
    var eg = getEraGroup(eraId);
    var m = Number(month) || 1;
    var active = MULTICULTURAL_FESTIVALS.filter(function (f) {
      return f.eras.indexOf(eg) !== -1 && f.months.indexOf(m) !== -1;
    });
    var nextMonth = (m % 12) + 1;
    var upcoming = MULTICULTURAL_FESTIVALS.filter(function (f) {
      return f.eras.indexOf(eg) !== -1 && f.months.indexOf(nextMonth) !== -1 && active.indexOf(f) === -1;
    });
    var eraSynthesisNote = "";
    if (eg === "sukhothai") {
      eraSynthesisNote = "ยุคสุโขทัยเน้นประเพณีไทย-พุทธและวิถีท้องถิ่น เช่น สงกรานต์ วิสาขบูชา เข้าพรรษา และเผาเทียนเล่นไฟ";
    } else if (eg === "ayutthaya" || eg === "thonburi") {
      eraSynthesisNote = "ยุคอยุธยาและธนบุรีเปิดรับชุมชนการค้าต่างชาติ จึงมีประเพณีไทย-พุทธควบคู่ชุมชนจีน มุสลิม เปอร์เซีย และคริสต์โปรตุเกส";
    } else {
      eraSynthesisNote = "ยุครัตนโกสินทร์ถึงยุคปัจจุบัน พ.ศ. 2569 สะท้อนพหุวัฒนธรรมไทยครบถ้วน ทั้งพุทธ จีน มุสลิม อินเดีย คริสต์ และเทศกาลสากลที่อยู่ร่วมกันอย่างเคารพ";
    }
    return {
      eraGroup: eg,
      month: m,
      active: active,
      upcoming: upcoming,
      eraSynthesisNote: eraSynthesisNote
    };
  }

  function getActiveFestivals(opts) {
    var snap = getWorldSnapshot(opts);
    var m = (opts && typeof opts.month === "number") ? opts.month : (snap.gameTime ? snap.gameTime.month : 4);
    var res = getFestivalsForEraAndMonth(snap.eraId, m);
    res.active.forEach(function (f) { recordDiscovery("fest:" + f.id); });
    return res;
  }

  // ===== 2. MULTICULTURAL QUARTERS API =====
  function getQuartersForEra(eraId) {
    var eg = getEraGroup(eraId);
    return MULTICULTURAL_QUARTERS.filter(function (q) {
      return q.eras.indexOf(eg) !== -1;
    });
  }

  function visitQuarter(quarterId, opts) {
    var q = null;
    for (var i = 0; i < MULTICULTURAL_QUARTERS.length; i++) {
      if (MULTICULTURAL_QUARTERS[i].id === quarterId) { q = MULTICULTURAL_QUARTERS[i]; break; }
    }
    if (!q) return { ok: false, message: "ไม่พบย่านพหุวัฒนธรรมที่ระบุ" };

    state.visitedQuarters[q.id] = (state.visitedQuarters[q.id] || 0) + 1;
    var isNew = recordDiscovery("quarter:" + q.id);

    // Sync with v30.1.0 4-Level Environmental Acoustics & Surface Footsteps!
    try {
      if (typeof window !== "undefined" && window.THRealAudio) {
        if (typeof window.THRealAudio.setAcousticSpace === "function") {
          window.THRealAudio.setAcousticSpace(q.acousticLevel);
        }
        if (typeof window.THRealAudio.playSurfaceStep === "function") {
          window.THRealAudio.playSurfaceStep(q.surface, { volume: 0.85 });
        }
      }
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.onLocationChange === "function") {
        var roomAlias = q.acousticLevel === "indoor_house" ? "house" : (q.acousticLevel === "roofed" ? "market" : "square");
        window.ThaiHistoryWorldTime.onLocationChange({
          eraId: (opts && opts.eraId) ? opts.eraId : q.eras[0],
          roomId: roomAlias,
          indoorRoom: q.acousticLevel === "outdoor" ? null : roomAlias,
          inHouse: q.acousticLevel === "indoor_house"
        });
      }
    } catch (_) {}

    var dial = REGIONAL_DIALECTS[q.dialectRegion] || REGIONAL_DIALECTS.central;
    recordDiscovery("dialect:" + dial.id);
    var acousticLabel = q.acousticLevel === "outdoor" ? "กลางแจ้ง" : (q.acousticLevel === "roofed" ? "ใต้หลังคา" : (q.acousticLevel === "indoor_house" ? "ภายในเรือน" : "ภายในอาคารปิด"));
    var msg = "เดินทางเข้าสู่" + q.name + " (พื้นที่เสียง: " + acousticLabel + " | พื้นผิว: " + q.surface + ") | " + q.npcName + " ทักทายว่า \"" + dial.greeting + "\" | " + q.desc + (isNew ? " [บันทึกลงสมุดคลังความรู้ 5 สาระแล้ว]" : "");
    announcePolite(msg, "polite");
    saveState();
    return {
      ok: true,
      quarter: q,
      dialect: dial,
      acousticLevel: q.acousticLevel,
      surface: q.surface,
      discoveredNew: isNew,
      message: msg
    };
  }

  // ===== 3. CULTURAL FOOD INSPECT / EAT API =====
  function onFoodInspectOrConsume(foodId, mode) {
    var fd = CULTURAL_FOODS[foodId];
    if (!fd) return { ok: false, message: "" };
    var isNew = recordDiscovery("food:" + fd.id);
    var weatherMsg = "";
    if (mode === "consume" && fd.curesWeather) {
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.recoverBodyWeatherStatus === "function") {
          var rec = window.ThaiHistoryWorldTime.recoverBodyWeatherStatus(fd.curesWeather === "sun_fatigue" ? "water" : "shelter");
          if (rec && rec.changed && rec.message) weatherMsg = " | " + rec.message;
        }
      } catch (_) {}
    }
    var loreText = "ที่มาทางวัฒนธรรม (" + fd.origin + "): " + fd.culturalLore + weatherMsg + (isNew ? " [ปลดล็อกเกร็ดความรู้ลงสมุด 5 สาระแล้ว]" : "");
    return { ok: true, food: fd, discoveredNew: isNew, loreText: loreText };
  }

  // ===== 4. 4-REGION DIALECT RESOLVER API =====
  function resolveDialectForContext(opts) {
    var snap = getWorldSnapshot(opts);
    var rId = (opts && opts.dialectRegion) ? String(opts.dialectRegion).toLowerCase() : (snap.region ? snap.region.id : "sukhothai_north");
    if (rId === "north" || rId === "lanna_north" || rId === "sukhothai_north") return REGIONAL_DIALECTS.north;
    if (rId === "isan" || rId === "isan_plateau") return REGIONAL_DIALECTS.isan;
    if (rId === "south" || rId === "south_coastal") return REGIONAL_DIALECTS.south;
    return REGIONAL_DIALECTS.central;
  }

  function greetWithDialect(regionOrOpts) {
    var dial = typeof regionOrOpts === "string"
      ? (REGIONAL_DIALECTS[regionOrOpts] || resolveDialectForContext({ dialectRegion: regionOrOpts }))
      : resolveDialectForContext(regionOrOpts);
    var isNew = recordDiscovery("dialect:" + dial.id);
    var samplePhrase = dial.phrases[0] ? (" สำนวนท้องถิ่น: \"" + dial.phrases[0].dialect + "\" (แปลว่า " + dial.phrases[0].centralThai + ")") : "";
    var msg = dial.regionName + " — " + dial.greeting + samplePhrase + (isNew ? " [บันทึกลงสมุดความรู้ 5 สาระแล้ว]" : "");
    announcePolite(msg, "polite");
    return { ok: true, dialect: dial, discoveredNew: isNew, message: msg };
  }

  // ===== 5. HISTORICAL THAI TRANSPORT API =====
  function getTransportsForEra(eraId) {
    var eg = getEraGroup(eraId);
    return ERA_TRANSPORTS.filter(function (t) {
      return t.eras.indexOf(eg) !== -1;
    });
  }

  function travelWithEraTransport(transportId, destinationName, opts) {
    var snap = getWorldSnapshot(opts);
    var eg = getEraGroup(snap.eraId);
    var tr = null;
    for (var i = 0; i < ERA_TRANSPORTS.length; i++) {
      if (ERA_TRANSPORTS[i].id === transportId) { tr = ERA_TRANSPORTS[i]; break; }
    }
    if (!tr) return { ok: false, message: "ไม่พบพาหนะที่เลือก" };
    if (tr.eras.indexOf(eg) === -1) {
      var err = tr.name + " ยังไม่ปรากฏในยุคนี้ กรุณาเลือกการคมนาคมที่ตรงตามยุคสมัย";
      announcePolite(err, "assertive");
      return { ok: false, eraMismatch: true, message: err };
    }
    var isNew = recordDiscovery("transport:" + tr.id);
    playSfxSafe(tr.sfx, 0.7);
    var dest = destinationName || "ย่านสำคัญในเมือง";
    var msg = "ออกเดินทางสู่" + dest + "ด้วย" + tr.name + " (ใช้เวลาเดินทางประมาณ " + tr.travelMinutes + " นาทีในเกม | ใช้พลังงาน " + tr.energyCost + ") — " + tr.desc + (isNew ? " [บันทึกลงสมุดความรู้ 5 สาระแล้ว]" : "");
    announcePolite(msg, "polite");
    return { ok: true, transport: tr, travelMinutes: tr.travelMinutes, energyCost: tr.energyCost, discoveredNew: isNew, message: msg };
  }

  // ===== 6. THAI LOCAL WISDOM & HERITAGE CRAFT API =====
  function performLocalWisdom(wisdomId, opts) {
    var snap = getWorldSnapshot(opts);
    var eg = getEraGroup(snap.eraId);
    var wis = null;
    for (var i = 0; i < LOCAL_WISDOM_CRAFTS.length; i++) {
      if (LOCAL_WISDOM_CRAFTS[i].id === wisdomId) { wis = LOCAL_WISDOM_CRAFTS[i]; break; }
    }
    if (!wis) return { ok: false, message: "ไม่พบกิจกรรมภูมิปัญญาที่ระบุ" };
    if (wis.eras.indexOf(eg) === -1) {
      var noEra = "ภูมิปัญญา" + wis.name + "เหมาะกับการเรียนรู้ในยุคที่เกี่ยวข้องมากกว่า";
      announcePolite(noEra, "assertive");
      return { ok: false, message: noEra };
    }
    state.craftCounts[wis.id] = (state.craftCounts[wis.id] || 0) + 1;
    var isNew = recordDiscovery("wisdom:" + wis.id);
    playSfxSafe(wis.sfx, 0.7);
    grantLivingXpAndGold(wis.xpReward, wis.goldReward);
    saveState();
    var msg = "เรียนรู้และลงมือทำ" + wis.name + "สำเร็จ! " + wis.desc + " (ได้รับ +" + wis.xpReward + " XP ความรู้" + (isNew ? " และบันทึกลงสมุดคลังความรู้ 5 สาระแล้ว" : "") + ")";
    announcePolite(msg, "polite");
    return { ok: true, wisdom: wis, count: state.craftCounts[wis.id], xpReward: wis.xpReward, discoveredNew: isNew, message: msg };
  }

  // ===== 7. ERA-AWARE HISTORICAL THAI CURRENCY API =====
  function getCurrencyInfo(eraId) {
    var eg = getEraGroup(eraId);
    var info = ERA_CURRENCIES[eg] || ERA_CURRENCIES.sukhothai;
    recordDiscovery("currency:" + info.id);
    return info;
  }

  function formatCurrency(baseAmount, eraId) {
    var n = Math.max(0, Math.round(Number(baseAmount) || 0));
    var info = getCurrencyInfo(eraId);
    var eg = getEraGroup(eraId);
    if (eg === "sukhothai" || eg === "ayutthaya" || eg === "thonburi") {
      return n + " พดด้วง (" + (n * 100) + " เบี้ยหอย | ฐาน " + n + " เหรียญ)";
    }
    if (eg === "rattanakosin") {
      return n + " บาท (" + (n * 100) + " สตางค์ / ธนบัตรสยาม)";
    }
    return n + " บาท (รองรับเงินสดและพร้อมเพย์)";
  }

  // ===== 8. SEASONAL & FESTIVAL DYNAMIC ECONOMY API =====
  function getDynamicMarketPrice(itemId, basePrice, opts) {
    var base = Math.max(1, Number(basePrice) || 20);
    var snap = getWorldSnapshot(opts);
    var m = (opts && typeof opts.month === "number") ? opts.month : (snap.gameTime ? snap.gameTime.month : 4);
    var seasonId = (opts && opts.seasonId) ? opts.seasonId : (snap.season ? snap.season.id : "summer");
    var regionId = (opts && opts.regionId) ? opts.regionId : (snap.region ? snap.region.id : "sukhothai_north");
    var festBundle = getFestivalsForEraAndMonth(snap.eraId, m);
    var activeIds = festBundle.active.map(function (f) { return f.id; });
    var id = String(itemId || "").toLowerCase();

    var multiplier = 1.0;
    var reason = "ราคาปกติตามกลไกตลาด";
    var lesson = "หลักอุปสงค์และอุปทานสมดุล ราคาสินค้าอยู่ในระดับมาตรฐาน";

    // Vegetarian Festival (Month 10 in Rattanakosin/Modern or explicit)
    if (activeIds.indexOf("mc_vegetarian") !== -1 && (id === "wild_herb" || id === "rice_seed" || id === "food_somtam_laab" || id === "food_noodle_dimsum")) {
      multiplier = 1.35;
      reason = "เทศกาลกินเจ — ความต้องการผักสดและอาหารเจสูงขึ้น";
      lesson = "เมื่ออุปสงค์ (ความต้องการซื้อผักและอาหารเจ) เพิ่มสูงขึ้นในช่วงเทศกาลกินเจ ราคาจึงปรับตัวสูงขึ้น 35%";
    }
    // Songkran Festival (Month 4)
    else if (activeIds.indexOf("mc_songkran") !== -1 && (id === "drinking_water" || id === "herbal_elixir" || id === "food_kaengsom_padthai" || id === "food_thong_yip")) {
      multiplier = 1.30;
      reason = "เทศกาลสงกรานต์ — ขันน้ำ น้ำดื่ม ดอกมะลิ และขนมมงคลขายดีเป็นพิเศษ";
      lesson = "ช่วงสงกรานต์และอากาศร้อนจัด อุปสงค์ต่อน้ำดื่มและของไหว้ผู้ใหญ่พุ่งสูง ทำให้ราคาขยับขึ้น 30%";
    }
    // Northern Winter (Dec–Jan / Winter in Sukhothai or Lanna)
    else if (seasonId === "winter" && (regionId === "sukhothai_north" || regionId === "lanna_north") && (id === "silk_bolt" || id === "crafted_tool" || id === "food_khao_soi")) {
      multiplier = 1.35;
      reason = "ฤดูหนาวภาคเหนือ — ผ้าทอ เครื่องนุ่งห่มกันหนาว และอาหารอุ่นเป็นที่ต้องการสูง";
      lesson = "สภาพอากาศหนาวเย็นในภาคเหนือเพิ่มอุปสงค์ต่อผ้าทอพื้นเมืองและเครื่องนุ่งห่ม มูลค่าตลาดจึงสูงขึ้น 35%";
    }
    // Rainy / Flood Season
    else if (seasonId === "rainy" && (id === "thai_umbrella" || id === "shrimp_bait" || id === "earthworm_bait")) {
      multiplier = 1.25;
      reason = "ฤดูฝนและหน้าน้ำหลาก — ร่มกันฝนและอุปกรณ์ประมงเป็นที่ต้องการมาก";
      lesson = "ฤดูฝนเพิ่มความต้องการอุปกรณ์กันฝนและเหยื่อจับปลาน้ำหลาก ทำให้ราคาปรับเพิ่มขึ้น 25%";
    }

    var dynamicPrice = Math.max(1, Math.round(base * multiplier));
    return {
      itemId: itemId,
      basePrice: base,
      dynamicPrice: dynamicPrice,
      multiplier: multiplier,
      pctChange: Math.round((multiplier - 1) * 100),
      reason: reason,
      economicsLesson: lesson
    };
  }

  function getMarketTrendSummary(opts) {
    var snap = getWorldSnapshot(opts);
    var probes = [
      { id: "wild_herb", label: "สมุนไพรและผักสด", base: 20 },
      { id: "drinking_water", label: "น้ำดื่มและเครื่องสงกรานต์", base: 10 },
      { id: "silk_bolt", label: "ผ้าทอพื้นเมือง", base: 55 },
      { id: "thai_umbrella", label: "ร่มกันแดดฝน", base: 35 }
    ];
    var highlighted = [];
    for (var i = 0; i < probes.length; i++) {
      var pr = getDynamicMarketPrice(probes[i].id, probes[i].base, opts);
      if (pr.multiplier > 1.0) {
        highlighted.push(probes[i].label + " (+" + pr.pctChange + "% — " + pr.reason + ")");
      }
    }
    if (highlighted.length === 0) {
      return "ราคาตลาดวันนี้อยู่ในภาวะสมดุล (" + (snap.season ? snap.season.name : "ปกติ") + ") เหมาะแก่การซื้อสะสมวัตถุดิบ";
    }
    return "แนวโน้มราคาตลาด: " + highlighted.join(" | ");
  }

  // ===== 9. THAI CIVIC DUTY & COMMUNITY REPUTATION API =====
  function getCivicRank(rep) {
    var r = Number(rep) || 0;
    if (r >= 150) return "เสาหลักแผ่นดินและผู้นำจิตอาสา";
    if (r >= 90) return "ปราชญ์ชุมชนผู้เปี่ยมเมตตา";
    if (r >= 40) return "พลเมืองจิตอาสาดีเด่น";
    if (r >= 15) return "พลเมืองผู้มีน้ำใจ";
    return "ผู้เริ่มต้นเรียนรู้หน้าที่พลเมือง";
  }

  function performCivicDuty(civicId, opts) {
    var snap = getWorldSnapshot(opts);
    var eg = getEraGroup(snap.eraId);
    var act = null;
    for (var i = 0; i < CIVIC_ACTIVITIES.length; i++) {
      if (CIVIC_ACTIVITIES[i].id === civicId) { act = CIVIC_ACTIVITIES[i]; break; }
    }
    if (!act) return { ok: false, message: "ไม่พบกิจกรรมจิตอาสาที่ระบุ" };
    if (act.eras.indexOf(eg) === -1) {
      var noEra = "กิจกรรม \"" + act.name + "\" เปิดให้ทำในยุครัตนโกสินทร์ถึงยุคปัจจุบัน พ.ศ. 2569";
      announcePolite(noEra, "assertive");
      return { ok: false, message: noEra };
    }

    var earnedRep = act.baseRep;
    var bonusNote = "";
    if (act.wanPhraBonusRep && snap.lunar && snap.lunar.isWanPhra) {
      earnedRep += act.wanPhraBonusRep;
      bonusNote = " (โบนัสวันพระ +" + act.wanPhraBonusRep + " บารมี)";
    }
    if (act.rainyBonusRep && snap.season && snap.season.id === "rainy") {
      earnedRep += act.rainyBonusRep;
      bonusNote = " (โบนัสช่วยภัยหน้าน้ำหลาก +" + act.rainyBonusRep + " บารมี)";
    }

    state.civicRep = (Number(state.civicRep) || 0) + earnedRep;
    state.civicCounts[act.id] = (state.civicCounts[act.id] || 0) + 1;
    var isNew = recordDiscovery("civic:" + act.id);
    playSfxSafe("bell_temple", 0.6);
    grantLivingXpAndGold(act.xpReward, 0);
    saveState();

    var rank = getCivicRank(state.civicRep);
    var msg = "ร่วมกิจกรรมจิตอาสา \"" + act.name + "\" สำเร็จ! ได้รับบารมีพลเมือง +" + earnedRep + bonusNote + " (รวม " + state.civicRep + " แต้ม | ระดับ: " + rank + ")" + (isNew ? " [บันทึกลงสมุดคลังความรู้ 5 สาระแล้ว]" : "");
    announcePolite(msg, "polite");
    return {
      ok: true,
      activity: act,
      earnedRep: earnedRep,
      totalCivicRep: state.civicRep,
      rank: rank,
      discoveredNew: isNew,
      message: msg
    };
  }

  // ===== 10. 5-STRAND SOCIAL STUDIES ENCYCLOPEDIA PROGRESS & LINEAR REPORT =====
  function getEncyclopediaProgress() {
    var all = getAllCatalogEntries();
    var byStrand = {};
    SOCIAL_STRANDS.forEach(function (s) {
      byStrand[s.id] = { id: s.id, number: s.number, title: s.title, total: 0, found: 0, pct: 0, entries: [] };
    });
    var foundTotal = 0;
    all.forEach(function (entry) {
      var bucket = byStrand[entry.strand];
      if (!bucket) return;
      bucket.total += 1;
      var isDisc = Boolean(state.discovered[entry.id]);
      if (isDisc) {
        bucket.found += 1;
        foundTotal += 1;
      }
      bucket.entries.push(Object.assign({}, entry, { discovered: isDisc }));
    });
    SOCIAL_STRANDS.forEach(function (s) {
      var b = byStrand[s.id];
      b.pct = b.total > 0 ? Math.round((b.found / b.total) * 100) : 0;
    });
    var overallPct = all.length > 0 ? Math.round((foundTotal / all.length) * 100) : 0;
    return {
      totalEntries: all.length,
      discoveredCount: foundTotal,
      overallPct: overallPct,
      civicRep: state.civicRep,
      civicRank: getCivicRank(state.civicRep),
      completedQuestCount: Object.keys(state.completedQuests || {}).length,
      totalQuestCount: CROSS_ERA_QUESTS.length,
      strands: SOCIAL_STRANDS.map(function (s) { return byStrand[s.id]; })
    };
  }

  function buildLinearLearningReport(opts) {
    var prog = getEncyclopediaProgress();
    var snap = getWorldSnapshot(opts);
    var lines = [
      "รายงานสรุปผลการเรียนรู้ 5 สาระสังคมศึกษา — THAI HISTORY: LIFE THROUGH TIME (v" + VERSION + ")",
      "ยุคปัจจุบันที่สำรวจ: " + (snap.eraName || snap.eraId) + " | เมือง: " + (snap.cityName || snap.cityId),
      "ความคืบหน้ารวม: ค้นพบแล้ว " + prog.discoveredCount + " จาก " + prog.totalEntries + " รายการ (" + prog.overallPct + "%)",
      "บารมีพลเมืองและจิตอาสา: " + prog.civicRep + " แต้ม (ระดับ: " + prog.civicRank + ")",
      "ภารกิจเปรียบเทียบข้ามยุคที่ผ่านแล้ว: " + prog.completedQuestCount + " จาก " + prog.totalQuestCount + " ภารกิจ",
      ""
    ];
    prog.strands.forEach(function (st) {
      lines.push(st.title + " — ค้นพบ " + st.found + "/" + st.total + " รายการ (" + st.pct + "%)");
      var foundItems = st.entries.filter(function (e) { return e.discovered; });
      if (foundItems.length === 0) {
        lines.push("- ยังไม่ได้บันทึกรายการในสาระนี้ (สำรวจเทศกาล ย่านพหุวัฒนธรรม อาหาร ภาษาถิ่น หรือทำภารกิจเพื่อปลดล็อก)");
      } else {
        foundItems.forEach(function (item) {
          lines.push("- [" + item.category + "] " + item.title + ": " + item.summary);
        });
      }
      lines.push("");
    });
    return lines.join("\n");
  }

  function copyLinearReport() {
    var text = buildLinearLearningReport();
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(function () {
          announcePolite("คัดลอกสรุปผลการเรียนรู้ 5 สาระสังคมศึกษาแบบข้อความเส้นตรงลงคลิปบอร์ดเรียบร้อยแล้ว สามารถวางส่งครูหรือทำรายงานได้ทันที", "polite");
        }).catch(function () {
          announcePolite("สร้างสรุปผลการเรียนรู้ 5 สาระสังคมศึกษาพร้อมแล้ว (" + text.length + " ตัวอักษร)", "polite");
        });
        return { ok: true, text: text };
      }
    } catch (_) {}
    announcePolite("สร้างสรุปผลการเรียนรู้ 5 สาระสังคมศึกษาเรียบร้อยแล้ว", "polite");
    return { ok: true, text: text };
  }

  // ===== 11. CROSS-ERA CULTURAL COMPARISON QUESTS API =====
  function answerComparisonQuest(questId, optionIndex) {
    var q = null;
    for (var i = 0; i < CROSS_ERA_QUESTS.length; i++) {
      if (CROSS_ERA_QUESTS[i].id === questId) { q = CROSS_ERA_QUESTS[i]; break; }
    }
    if (!q) return { ok: false, message: "ไม่พบภารกิจเปรียบเทียบข้ามยุคนี้" };
    var idx = Number(optionIndex);
    var isCorrect = (idx === q.correctIndex);
    if (!isCorrect) {
      var wrongMsg = "ยังไม่ตรงประเด็น ลองทบทวนข้อมูลเปรียบเทียบอดีตกับปัจจุบันแล้วตอบอีกครั้งครับ";
      announcePolite(wrongMsg, "assertive");
      return { ok: false, correct: false, message: wrongMsg };
    }
    var alreadyDone = Boolean(state.completedQuests[q.id]);
    state.completedQuests[q.id] = { answeredAt: Date.now(), score: 100 };
    if (!alreadyDone) {
      state.civicRep = (Number(state.civicRep) || 0) + q.repReward;
      grantLivingXpAndGold(q.xpReward, 0);
    }
    recordDiscovery("quest:" + q.id);
    playSfxSafe("levelup", 0.7);
    saveState();
    var okMsg = "ตอบถูกต้อง! " + q.explanation + (alreadyDone ? " (ทบทวนความรู้สำเร็จ)" : (" ได้รับ +" + q.xpReward + " XP และบารมีพลเมือง +" + q.repReward + " แต้ม พร้อมบันทึกลงสมุด 5 สาระแล้ว!"));
    announcePolite(okMsg, "polite");
    return { ok: true, correct: true, alreadyDone: alreadyDone, xpReward: alreadyDone ? 0 : q.xpReward, repReward: alreadyDone ? 0 : q.repReward, message: okMsg };
  }

  // ===== 12. ERA TOWN CRIER & NEWS FEED API =====
  function getEraNewsFeed(opts) {
    var snap = getWorldSnapshot(opts);
    var eg = getEraGroup(snap.eraId);
    var festBundle = getFestivalsForEraAndMonth(snap.eraId, snap.gameTime ? snap.gameTime.month : 4);
    var marketSummary = getMarketTrendSummary(opts);
    var currencyInfo = getCurrencyInfo(snap.eraId);

    var mediumTitle = "คนตีฆ้องป่าวประกาศประจำเมือง";
    var opener = "ตุ้งแช่! คนตีฆ้องประจำเมืองป่าวประกาศข่าวบ้านเมือง:";
    var sfx = "drum_hit";
    if (eg === "rattanakosin") {
      mediumTitle = "หนังสือพิมพ์สยามและวิทยุกระจายเสียง";
      opener = "ข่าวสารจากหนังสือพิมพ์สยามและวิทยุกระจายเสียงประจำพระนคร:";
      sfx = "notify";
    } else if (eg === "modern") {
      mediumTitle = "ฟีดข่าวสังคมไทยและประกาศกรมอุตุนิยมวิทยา";
      opener = "ฟีดข่าวสังคมและประกาศกรมอุตุนิยมวิทยา พ.ศ. 2569:";
      sfx = "notify";
    }

    var activeFestNames = festBundle.active.map(function (f) { return f.name + " (" + f.tradition + ")"; });
    var upcomingFestNames = festBundle.upcoming.slice(0, 2).map(function (f) { return f.name; });

    var festLine = activeFestNames.length > 0
      ? ("เทศกาลช่วงนี้: " + activeFestNames.join(", "))
      : "ช่วงนี้เป็นวันธรรมดาในปฏิทินพหุวัฒนธรรม";
    if (upcomingFestNames.length > 0) {
      festLine += " | กำลังจะมาถึงเดือนหน้า: " + upcomingFestNames.join(", ");
    }

    var civicHint = (snap.lunar && snap.lunar.isWanPhra)
      ? "ชวนจิตอาสา: วันนี้เป็นวันพระ เชิญร่วมช่วยงานโรงทานวัดเพื่อรับบารมีพลเมืองพิเศษ"
      : (snap.season && snap.season.id === "rainy"
        ? "ชวนจิตอาสา: ช่วงฤดูฝนและน้ำหลาก เชิญร่วมช่วยผู้ประสบภัยริมน้ำ"
        : (eg === "modern"
          ? "ชวนจิตอาสา: ร่วมกิจกรรมส่งเสริมการเข้าถึงสำหรับคนพิการและทุกคนในชุมชน"
          : "ชวนจิตอาสา: ชาวบ้านชวนลงแขกเกี่ยวข้าวและช่วยงานสาธารณะในเมือง"));

    var weatherAlert = "อากาศ" + (snap.weather ? snap.weather.label : "ปกติ") + " " + (snap.tempC || 30) + " องศาเซลเซียส (" + (snap.season ? snap.season.name : "") + ")";

    var fullMessage = [
      opener,
      festLine,
      marketSummary,
      weatherAlert,
      "สกุลเงินยุคนี้: " + currencyInfo.unitName,
      civicHint
    ].join(" | ");

    return {
      eraGroup: eg,
      mediumTitle: mediumTitle,
      sfx: sfx,
      festivals: festBundle,
      marketSummary: marketSummary,
      civicHint: civicHint,
      weatherAlert: weatherAlert,
      currency: currencyInfo,
      message: fullMessage
    };
  }

  function announceTownCrierNews(opts) {
    var news = getEraNewsFeed(opts);
    // Auto-record active festivals on news check
    news.festivals.active.forEach(function (f) { recordDiscovery("fest:" + f.id); });
    if (newsSettings.autoEraNewsAnnounce || (opts && opts.manual !== false)) {
      playSfxSafe(news.sfx, 0.55);
      announcePolite(news.message, "polite");
    }
    renderTownCultureBanner();
    return { ok: true, news: news, message: news.message };
  }

  function setAutoEraNewsAnnounce(enabled) {
    newsSettings.autoEraNewsAnnounce = !!enabled;
    saveState();
    syncNewsSettingsButton();
    announcePolite(newsSettings.autoEraNewsAnnounce
      ? "เปิดการประกาศข่าวสารบ้านเมืองและเสียงตามสายประจำยุคอัตโนมัติแล้ว"
      : "ปิดการประกาศข่าวสารประจำยุคอัตโนมัติแล้ว ยังสามารถกดปุ่ม N เพื่อฟังข่าวและเทศกาลได้ตลอดเวลา", "polite");
    return newsSettings.autoEraNewsAnnounce;
  }

  function syncNewsSettingsButton() {
    if (typeof document === "undefined") return;
    var btn = document.getElementById("btn-toggle-era-news-feed");
    if (btn) {
      btn.setAttribute("aria-pressed", newsSettings.autoEraNewsAnnounce ? "true" : "false");
      btn.textContent = newsSettings.autoEraNewsAnnounce
        ? "ประกาศข่าวสารบ้านเมืองและเสียงตามสายประจำยุค: เปิดอยู่ (กดเพื่อปิด)"
        : "ประกาศข่าวสารบ้านเมืองและเสียงตามสายประจำยุค: ปิดอยู่ (กดเพื่อเปิด)";
    }
  }

  // ===== HIGH-CONTRAST ACCESSIBLE UI BANNER & 5-STRAND ENCYCLOPEDIA MODAL =====
  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderTownCultureBanner() {
    if (typeof document === "undefined") return;
    var snap = getWorldSnapshot();
    var news = getEraNewsFeed();
    var prog = getEncyclopediaProgress();
    var cur = getCurrencyInfo(snap.eraId);

    var lineNews = document.getElementById("town-culture-news-line");
    var lineProg = document.getElementById("town-culture-progress-line");
    if (lineNews) {
      var activeNames = news.festivals.active.map(function (f) { return f.name; });
      lineNews.textContent = news.mediumTitle + ": " + (activeNames.length ? ("เทศกาล" + activeNames.join(", ")) : "วันปกติ") + " | " + news.marketSummary;
    }
    if (lineProg) {
      lineProg.textContent = "สกุลเงินยุคนี้: " + cur.unitName + " | สมุดความรู้ 5 สาระ: " + prog.discoveredCount + "/" + prog.totalEntries + " (" + prog.overallPct + "%) | บารมีพลเมือง: " + prog.civicRep + " แต้ม";
    }
    syncNewsSettingsButton();
  }

  function ensureEncyclopediaModal() {
    if (typeof document === "undefined") return null;
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "th-social-encyclopedia-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "th-enc-heading");
    modalEl.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(10,15,28,0.94);color:#f8fafc;overflow-y:auto;padding:14px;font-family:inherit;display:none;";
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function closeEncyclopediaModal() {
    if (modalEl) {
      modalEl.style.display = "none";
      modalEl.setAttribute("aria-hidden", "true");
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      try { lastTriggerEl.focus(); } catch (_) {}
    }
    announcePolite("ปิดสมุดบันทึกคลังความรู้ 5 สาระสังคมศึกษาแล้ว", "polite");
  }

  function renderEncyclopediaModal() {
    if (typeof document === "undefined" || !modalEl) return;
    var snap = getWorldSnapshot();
    var eg = getEraGroup(snap.eraId);
    var prog = getEncyclopediaProgress();
    var news = getEraNewsFeed();
    var quarters = getQuartersForEra(snap.eraId);
    var transports = getTransportsForEra(snap.eraId);
    var dial = resolveDialectForContext();

    var tabStyle = function (id) {
      var on = activeEncyclopediaTab === id;
      return "min-height:44px;padding:8px 12px;border-radius:8px;border:2px solid " + (on ? "#facc15" : "#475569") + ";background:" + (on ? "#facc15" : "#1e293b") + ";color:" + (on ? "#0f172a" : "#f8fafc") + ";font-weight:700;cursor:pointer;";
    };

    var bodyHtml = "";

    if (activeEncyclopediaTab === "encyclopedia") {
      var strandBlocks = prog.strands.map(function (st) {
        var itemsHtml = st.entries.map(function (e) {
          var badge = e.discovered ? "ค้นพบแล้ว" : "ยังไม่ค้นพบ";
          var borderCol = e.discovered ? "#22c55e" : "#475569";
          return '<li style="padding:8px 10px;margin-bottom:6px;background:#1e293b;border-left:4px solid ' + borderCol + ';border-radius:6px;">' +
            '<strong>[' + escHtml(badge) + '] ' + escHtml(e.title) + '</strong> (' + escHtml(e.category) + ')' +
            '<div style="color:#cbd5e1;font-size:0.92rem;margin-top:2px;">' + escHtml(e.summary) + '</div>' +
          '</li>';
        }).join("");
        return '<section style="margin-bottom:14px;padding:10px;background:#0f172a;border:1px solid #334155;border-radius:10px;">' +
          '<h3 style="margin:0 0 8px 0;color:#fde047;">' + escHtml(st.title) + ' — ' + st.found + '/' + st.total + ' (' + st.pct + '%)</h3>' +
          '<ul style="list-style:none;padding:0;margin:0;">' + itemsHtml + '</ul>' +
        '</section>';
      }).join("");

      bodyHtml = '<div style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
        '<button type="button" id="th-enc-copy-report" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#0284c7;color:#fff;border:none;font-weight:700;cursor:pointer;">คัดลอกสรุปผลการเรียนรู้ส่งครู (ข้อความเส้นตรง)</button>' +
        '<button type="button" id="th-enc-read-news" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#0f766e;color:#fff;border:none;font-weight:700;cursor:pointer;">ฟังข่าวสารและเทศกาลยุคนี้ (N)</button>' +
      '</div>' + strandBlocks;
    } else if (activeEncyclopediaTab === "quarters") {
      var qHtml = quarters.map(function (q) {
        return '<div style="padding:10px;margin-bottom:8px;background:#1e293b;border:1px solid #60a5fa;border-radius:8px;">' +
          '<h4 style="margin:0 0 4px 0;color:#93c5fd;">' + escHtml(q.name) + '</h4>' +
          '<p style="margin:0 0 8px 0;color:#e2e8f0;">' + escHtml(q.desc) + '</p>' +
          '<button type="button" data-ch-quarter="' + escHtml(q.id) + '" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#2563eb;color:#fff;border:none;font-weight:700;cursor:pointer;">เดินเข้าสำรวจย่านนี้และคุยกับ ' + escHtml(q.npcName) + '</button>' +
        '</div>';
      }).join("");
      var dialHtml = Object.keys(REGIONAL_DIALECTS).map(function (dk) {
        var d = REGIONAL_DIALECTS[dk];
        return '<button type="button" data-ch-dialect="' + escHtml(d.id) + '" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#334155;color:#fff;border:1px solid #64748b;font-weight:700;cursor:pointer;">ฟังคำทักทาย' + escHtml(d.regionName) + '</button>';
      }).join("");
      bodyHtml = '<section style="margin-bottom:14px;"><h3 style="margin:0 0 8px 0;color:#fde047;">ย่านพหุวัฒนธรรมประจำยุค (' + escHtml(snap.eraName || snap.eraId) + ')</h3>' + qHtml + '</section>' +
        '<section style="margin-bottom:14px;"><h3 style="margin:0 0 8px 0;color:#fde047;">ภาษาถิ่นและคำทักทาย 4 ภาค (ปัจจุบัน: ' + escHtml(dial.regionName) + ')</h3>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' + dialHtml + '</div></section>';
    } else if (activeEncyclopediaTab === "wisdom_civic") {
      var wisHtml = LOCAL_WISDOM_CRAFTS.filter(function (w) { return w.eras.indexOf(eg) !== -1; }).map(function (w) {
        return '<div style="padding:10px;margin-bottom:8px;background:#1e293b;border:1px solid #f59e0b;border-radius:8px;">' +
          '<strong>' + escHtml(w.name) + '</strong><p style="margin:4px 0 8px 0;color:#e2e8f0;">' + escHtml(w.desc) + '</p>' +
          '<button type="button" data-ch-wisdom="' + escHtml(w.id) + '" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#d97706;color:#fff;border:none;font-weight:700;cursor:pointer;">เรียนรู้และสร้างผลงาน (+' + w.xpReward + ' XP)</button>' +
        '</div>';
      }).join("");
      var civHtml = CIVIC_ACTIVITIES.filter(function (c) { return c.eras.indexOf(eg) !== -1; }).map(function (c) {
        return '<div style="padding:10px;margin-bottom:8px;background:#1e293b;border:1px solid #22c55e;border-radius:8px;">' +
          '<strong>' + escHtml(c.name) + '</strong><p style="margin:4px 0 8px 0;color:#e2e8f0;">' + escHtml(c.desc) + '</p>' +
          '<button type="button" data-ch-civic="' + escHtml(c.id) + '" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#16a34a;color:#fff;border:none;font-weight:700;cursor:pointer;">ร่วมกิจกรรมจิตอาสา (+' + c.baseRep + ' บารมีพลเมือง)</button>' +
        '</div>';
      }).join("");
      var trHtml = transports.map(function (t) {
        return '<button type="button" data-ch-transport="' + escHtml(t.id) + '" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:none;font-weight:700;cursor:pointer;">เดินทางด้วย ' + escHtml(t.name) + ' (' + t.travelMinutes + ' นาที)</button>';
      }).join("");
      bodyHtml = '<section style="margin-bottom:14px;"><h3 style="margin:0 0 8px 0;color:#fde047;">ภูมิปัญญาไทยและการละเล่นพื้นบ้าน</h3>' + wisHtml + '</section>' +
        '<section style="margin-bottom:14px;"><h3 style="margin:0 0 8px 0;color:#fde047;">กิจกรรมจิตอาสาและบารมีพลเมือง (ปัจจุบัน ' + prog.civicRep + ' แต้ม — ' + escHtml(prog.civicRank) + ')</h3>' + civHtml + '</section>' +
        '<section style="margin-bottom:14px;"><h3 style="margin:0 0 8px 0;color:#fde047;">คมนาคมไทยประจำยุค</h3><div style="display:flex;flex-wrap:wrap;gap:8px;">' + trHtml + '</div></section>';
    } else if (activeEncyclopediaTab === "compare_quests") {
      var cqHtml = CROSS_ERA_QUESTS.map(function (cq) {
        var done = Boolean(state.completedQuests[cq.id]);
        var optBtns = cq.options.map(function (opt, idx) {
          return '<button type="button" data-ch-quest="' + escHtml(cq.id) + '" data-ch-opt="' + idx + '" style="display:block;width:100%;text-align:left;min-height:44px;padding:8px 12px;margin-top:6px;border-radius:8px;background:#334155;color:#fff;border:1px solid #64748b;font-weight:600;cursor:pointer;">' + (idx + 1) + '. ' + escHtml(opt) + '</button>';
        }).join("");
        return '<article style="padding:12px;margin-bottom:10px;background:#1e293b;border:2px solid ' + (done ? "#22c55e" : "#a855f7") + ';border-radius:10px;">' +
          '<h4 style="margin:0 0 6px 0;color:#fde047;">' + (done ? "[ผ่านแล้ว] " : "") + escHtml(cq.title) + '</h4>' +
          '<p style="margin:0 0 4px 0;color:#cbd5e1;"><strong>อดีต:</strong> ' + escHtml(cq.pastFact) + '</p>' +
          '<p style="margin:0 0 8px 0;color:#cbd5e1;"><strong>พ.ศ. 2569:</strong> ' + escHtml(cq.presentFact) + '</p>' +
          '<p style="margin:0 0 6px 0;font-weight:700;color:#f8fafc;">คำถามชวนคิด: ' + escHtml(cq.question) + '</p>' +
          optBtns +
        '</article>';
      }).join("");
      bodyHtml = '<section><h3 style="margin:0 0 8px 0;color:#fde047;">ภารกิจเปรียบเทียบข้ามยุคสมัย (อดีต กับ พ.ศ. 2569)</h3>' + cqHtml + '</section>';
    }

    modalEl.innerHTML = [
      '<div style="max-width:820px;margin:0 auto;background:#0b1220;border:2px solid #facc15;border-radius:14px;padding:16px;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">',
      '  <h2 id="th-enc-heading" tabindex="-1" style="margin:0;font-size:1.25rem;color:#fde047;">สมุดบันทึกคลังความรู้ 5 สาระสังคมศึกษาและพหุวัฒนธรรม (v' + VERSION + ')</h2>',
      '  <button type="button" id="th-enc-close" style="min-height:44px;padding:8px 16px;border-radius:8px;background:#dc2626;color:#fff;border:none;font-weight:700;cursor:pointer;">ปิดหน้าต่าง (Esc)</button>',
      '</div>',
      '<p style="margin:0 0 8px 0;color:#e2e8f0;font-weight:700;">ความคืบหน้าคลังความรู้: ' + prog.discoveredCount + '/' + prog.totalEntries + ' รายการ (' + prog.overallPct + '%) | บารมีพลเมือง: ' + prog.civicRep + ' แต้ม (' + escHtml(prog.civicRank) + ') | สกุลเงินยุคนี้: ' + escHtml(news.currency.unitName) + '</p>',
      '<p style="margin:0 0 10px 0;padding:8px 10px;background:#1e293b;border-left:4px solid #38bdf8;border-radius:6px;color:#f8fafc;">' + escHtml(news.festivals.eraSynthesisNote) + ' | ' + escHtml(news.marketSummary) + '</p>',
      '<nav aria-label="หมวดคลังความรู้และกิจกรรมสังคมศึกษา" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">',
      '  <button type="button" data-ch-tab="encyclopedia" aria-pressed="' + (activeEncyclopediaTab === "encyclopedia" ? "true" : "false") + '" style="' + tabStyle("encyclopedia") + '">คลังความรู้ 5 สาระ (' + prog.overallPct + '%)</button>',
      '  <button type="button" data-ch-tab="quarters" aria-pressed="' + (activeEncyclopediaTab === "quarters" ? "true" : "false") + '" style="' + tabStyle("quarters") + '">ย่านพหุวัฒนธรรมและภาษาถิ่น</button>',
      '  <button type="button" data-ch-tab="wisdom_civic" aria-pressed="' + (activeEncyclopediaTab === "wisdom_civic" ? "true" : "false") + '" style="' + tabStyle("wisdom_civic") + '">ภูมิปัญญา จิตอาสา และคมนาคม</button>',
      '  <button type="button" data-ch-tab="compare_quests" aria-pressed="' + (activeEncyclopediaTab === "compare_quests" ? "true" : "false") + '" style="' + tabStyle("compare_quests") + '">ภารกิจเปรียบเทียบข้ามยุค (' + prog.completedQuestCount + '/' + prog.totalQuestCount + ')</button>',
      '</nav>',
      bodyHtml,
      '</div>'
    ].join("");

    var closeBtn = modalEl.querySelector("#th-enc-close");
    if (closeBtn) closeBtn.addEventListener("click", closeEncyclopediaModal);
    var copyBtn = modalEl.querySelector("#th-enc-copy-report");
    if (copyBtn) copyBtn.addEventListener("click", copyLinearReport);
    var newsBtn = modalEl.querySelector("#th-enc-read-news");
    if (newsBtn) newsBtn.addEventListener("click", function () { announceTownCrierNews({ manual: true }); });

    modalEl.querySelectorAll("[data-ch-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        activeEncyclopediaTab = b.getAttribute("data-ch-tab") || "encyclopedia";
        renderEncyclopediaModal();
        var h = modalEl.querySelector("#th-enc-heading");
        if (h) { try { h.focus(); } catch (_) {} }
      });
    });
    modalEl.querySelectorAll("[data-ch-quarter]").forEach(function (b) {
      b.addEventListener("click", function () {
        visitQuarter(b.getAttribute("data-ch-quarter"));
        renderEncyclopediaModal();
        renderTownCultureBanner();
      });
    });
    modalEl.querySelectorAll("[data-ch-dialect]").forEach(function (b) {
      b.addEventListener("click", function () {
        greetWithDialect(b.getAttribute("data-ch-dialect"));
        renderEncyclopediaModal();
      });
    });
    modalEl.querySelectorAll("[data-ch-wisdom]").forEach(function (b) {
      b.addEventListener("click", function () {
        performLocalWisdom(b.getAttribute("data-ch-wisdom"));
        renderEncyclopediaModal();
        renderTownCultureBanner();
      });
    });
    modalEl.querySelectorAll("[data-ch-civic]").forEach(function (b) {
      b.addEventListener("click", function () {
        performCivicDuty(b.getAttribute("data-ch-civic"));
        renderEncyclopediaModal();
        renderTownCultureBanner();
      });
    });
    modalEl.querySelectorAll("[data-ch-transport]").forEach(function (b) {
      b.addEventListener("click", function () {
        travelWithEraTransport(b.getAttribute("data-ch-transport"), "ย่านสำคัญประจำยุค");
        renderEncyclopediaModal();
      });
    });
    modalEl.querySelectorAll("[data-ch-quest]").forEach(function (b) {
      b.addEventListener("click", function () {
        answerComparisonQuest(b.getAttribute("data-ch-quest"), Number(b.getAttribute("data-ch-opt")));
        renderEncyclopediaModal();
        renderTownCultureBanner();
      });
    });
  }

  function openEncyclopediaModal(initialTab) {
    if (typeof document === "undefined") return { ok: false };
    try { lastTriggerEl = document.activeElement; } catch (_) {}
    if (initialTab) activeEncyclopediaTab = initialTab;
    ensureEncyclopediaModal();
    if (!modalEl) return { ok: false };
    // Auto-record current era currency & active festivals on open
    getActiveFestivals();
    getCurrencyInfo(getWorldSnapshot().eraId);
    renderEncyclopediaModal();
    modalEl.style.display = "block";
    modalEl.setAttribute("aria-hidden", "false");
    var h = modalEl.querySelector("#th-enc-heading");
    if (h) { try { h.focus(); } catch (_) {} }
    var prog = getEncyclopediaProgress();
    announcePolite("เปิดสมุดบันทึกคลังความรู้ 5 สาระสังคมศึกษาแล้ว ค้นพบแล้ว " + prog.discoveredCount + " จาก " + prog.totalEntries + " รายการ (" + prog.overallPct + "%) กด Escape เพื่อปิด", "polite");
    return { ok: true, progress: prog };
  }

  function bindGlobalUi() {
    if (typeof document === "undefined") return;
    var btnK = document.getElementById("btn-town-social-encyclopedia");
    if (btnK && !btnK.__thBound) {
      btnK.__thBound = true;
      btnK.addEventListener("click", function () { openEncyclopediaModal("encyclopedia"); });
    }
    var btnN = document.getElementById("btn-town-era-news");
    if (btnN && !btnN.__thBound) {
      btnN.__thBound = true;
      btnN.addEventListener("click", function () { announceTownCrierNews({ manual: true }); });
    }
    var btnNewsToggle = document.getElementById("btn-toggle-era-news-feed");
    if (btnNewsToggle && !btnNewsToggle.__thBound) {
      btnNewsToggle.__thBound = true;
      btnNewsToggle.addEventListener("click", function () { setAutoEraNewsAnnounce(!newsSettings.autoEraNewsAnnounce); });
    }
    if (!window.__thCultureEscBound) {
      window.__thCultureEscBound = true;
      document.addEventListener("keydown", function (ev) {
        if (ev && ev.key === "Escape" && modalEl && modalEl.style.display === "block") {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          try { window.__thEscConsumedAt = Date.now(); } catch (_) {}
          closeEncyclopediaModal();
        }
      }, true);
    }
    renderTownCultureBanner();
  }

  function resetForTest() {
    state = makeDefaultState();
    newsSettings = { autoEraNewsAnnounce: true };
    lastNewsAnnounceKey = "";
  }

  var api = {
    version: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    MULTICULTURAL_FESTIVALS: MULTICULTURAL_FESTIVALS,
    MULTICULTURAL_QUARTERS: MULTICULTURAL_QUARTERS,
    CULTURAL_FOODS: CULTURAL_FOODS,
    REGIONAL_DIALECTS: REGIONAL_DIALECTS,
    ERA_TRANSPORTS: ERA_TRANSPORTS,
    LOCAL_WISDOM_CRAFTS: LOCAL_WISDOM_CRAFTS,
    ERA_CURRENCIES: ERA_CURRENCIES,
    CIVIC_ACTIVITIES: CIVIC_ACTIVITIES,
    SOCIAL_STRANDS: SOCIAL_STRANDS,
    CROSS_ERA_QUESTS: CROSS_ERA_QUESTS,
    getEraGroup: getEraGroup,
    getFestivalsForEraAndMonth: getFestivalsForEraAndMonth,
    getActiveFestivals: getActiveFestivals,
    getQuartersForEra: getQuartersForEra,
    visitQuarter: visitQuarter,
    onFoodInspectOrConsume: onFoodInspectOrConsume,
    resolveDialectForContext: resolveDialectForContext,
    greetWithDialect: greetWithDialect,
    getTransportsForEra: getTransportsForEra,
    travelWithEraTransport: travelWithEraTransport,
    performLocalWisdom: performLocalWisdom,
    getCurrencyInfo: getCurrencyInfo,
    formatCurrency: formatCurrency,
    getDynamicMarketPrice: getDynamicMarketPrice,
    getMarketTrendSummary: getMarketTrendSummary,
    getCivicRank: getCivicRank,
    performCivicDuty: performCivicDuty,
    getAllCatalogEntries: getAllCatalogEntries,
    recordDiscovery: recordDiscovery,
    getEncyclopediaProgress: getEncyclopediaProgress,
    buildLinearLearningReport: buildLinearLearningReport,
    copyLinearReport: copyLinearReport,
    answerComparisonQuest: answerComparisonQuest,
    getEraNewsFeed: getEraNewsFeed,
    announceTownCrierNews: announceTownCrierNews,
    getNewsSettings: function () { return Object.assign({}, newsSettings); },
    setAutoEraNewsAnnounce: setAutoEraNewsAnnounce,
    openEncyclopediaModal: openEncyclopediaModal,
    closeEncyclopediaModal: closeEncyclopediaModal,
    renderTownCultureBanner: renderTownCultureBanner,
    bindGlobalUi: bindGlobalUi,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    resetForTest: resetForTest
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryCultureHeritage = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindGlobalUi);
      } else {
        bindGlobalUi();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
