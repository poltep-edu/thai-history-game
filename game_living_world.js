/* THAI HISTORY - LIFE THROUGH TIME (v15.3.0 Living Historical World & Interactive RPG)
 * Full era-accurate historical cities, real walking between city districts, era-accurate vehicles
 * (ox cart, buffalo cart, horse, elephant, rowboat, junk ship, steamship, tram, train, bicycle, car, electric train),
 * social classes & professions with mandatory real equipment/items, real fishing with rod + bait + bite timing,
 * real ground item discovery & pickup, and multi-step interactive NPC dialogue & delivery quests.
 * 100% blind-accessible (iPhone VoiceOver, Android TalkBack, Windows NVDA, macOS VoiceOver).
 * Syncs automatically via game_online_account.js (STORAGE_KEY: th_living_world_v15_3). Spark free plan (0 THB).
 */
(function () {
  "use strict";

  var MODULE_VERSION = "15.3.0";
  var STORAGE_KEY = "th_living_world_v15_3";

  var ERAS = [
    {
      id: "sukhothai",
      name: "ยุคสุโขทัย (พ.ศ. 1792 - 1981)",
      cities: [
        { id: "skt_capital", name: "เมืองสุโขทัย", desc: "ราชธานีแห่งรุ่งอรุณ ตลาดปสานคึกคัก เตาเผาทุเรียงและประตูเมืองใหญ่" },
        { id: "skt_sisatchanalai", name: "เมืองศรีสัชนาลัย", desc: "เมืองลูกหลวงริมแม่น้ำยม แหล่งผลิตเครื่องสังคโลกส่งออกไกล" },
        { id: "skt_kamphaengphet", name: "เมืองกำแพงเพชร", desc: "เมืองหน้าด่านศิลาแลงแข็งแกร่ง เฝ้าระวังเส้นทางตะวันตก" },
        { id: "skt_songkhwae", name: "เมืองสองแคว (พิษณุโลก)", desc: "ชุมทางแม่น้ำน่านและแม่น้ำแควน้อย จุดรวมเสบียงและเรือค้าขาย" }
      ]
    },
    {
      id: "ayutthaya_early",
      name: "ยุคอยุธยาตอนต้น (พ.ศ. 1893 - 1991)",
      cities: [
        { id: "aye_capital", name: "เกาะเมืองกรุงศรีอยุธยา", desc: "ราชธานีเกาะเมืองล้อมด้วยแม่น้ำสามสาย ท่าเรือและตลาดเริ่มเฟื่องฟู" },
        { id: "aye_lavo", name: "เมืองละโว้ (ลพบุรี)", desc: "เมืองโบราณสำคัญทางเหนือของกรุง ศูนย์รวมช่างฝีมือและเสบียง" },
        { id: "aye_suphan", name: "เมืองสุพรรณภูมิ (สุพรรณบุรี)", desc: "เมืองอู่ข้าวอู่น้ำและกองทัพสำคัญทางฝั่งตะวันตก" },
        { id: "aye_phitsanulok", name: "เมืองพิษณุโลก", desc: "หัวเมืองเหนือยุทธศาสตร์เชื่อมต่ออาณาจักรสุโขทัยเดิม" }
      ]
    },
    {
      id: "ayutthaya_mid",
      name: "ยุคอยุธยาตอนกลาง (พ.ศ. 1991 - 2231)",
      cities: [
        { id: "aym_bangkaja", name: "ท่าเรือบางกะจะ กรุงศรีอยุธยา", desc: "ศูนย์กลางเรือสำเภาและหมู่บ้านพ่อค้าต่างชาติจากทั่วโลก" },
        { id: "aym_tenasserim", name: "เมืองตะนาวศรี-มะริด", desc: "เมืองท่าฝั่งตะวันตกจุดขนถ่ายสินค้าข้ามอ่าวเบงกอล" },
        { id: "aym_nakhon", name: "เมืองนครศรีธรรมราช", desc: "หัวเมืองเอกปักษ์ใต้ แหล่งแร่ดีบุก พริกไทย และผ้าทอชั้นดี" },
        { id: "aym_songkhwae", name: "เมืองพิษณุโลก (สองแคว)", desc: "ราชธานีฝ่ายเหนือ ศูนย์บัญชาการทัพและโรงเรียนช่างศึก" }
      ]
    },
    {
      id: "ayutthaya_late",
      name: "ยุคอยุธยาตอนปลาย (พ.ศ. 2231 - 2310)",
      cities: [
        { id: "ayl_paphalueang", name: "ย่านป่าผ้าเหลือง กรุงศรีอยุธยา", desc: "ย่านการค้าและช่างทองช่างผ้าเลื่องชื่อริมคลองในเกาะเมือง" },
        { id: "ayl_chanthaburi", name: "เมืองจันทบุรี", desc: "เมืองชายทะเลฝั่งตะวันออก อุดมด้วยพลอย เครื่องเทศ และอู่ต่อเรือ" },
        { id: "ayl_ratchaburi", name: "เมืองราชบุรี", desc: "เมืองด่านสำคัญริมแม่น้ำแม่กลอง แหล่งเครื่องปั้นดินเผาและเสบียง" },
        { id: "ayl_korat", name: "เมืองนครราชสีมา", desc: "เมืองปราการด่านสำคัญสู่ที่ราบสูงอีสาน เส้นทางเกวียนค้าขาย" }
      ]
    },
    {
      id: "thonburi",
      name: "ยุคกรุงธนบุรี (พ.ศ. 2310 - 2325)",
      cities: [
        { id: "thb_capital", name: "กรุงธนบุรี (พระราชวังเดิม)", desc: "ราชธานีฝั่งตะวันตกของเจ้าพระยา กำลังฟื้นฟูบ้านเมืองและตลาดพลู" },
        { id: "thb_chanthaburi", name: "เมืองจันทบุรี", desc: "ฐานที่มั่นรวมพลและอู่ต่อเรือรบสำคัญฝั่งตะวันออก" },
        { id: "thb_phitsanulok", name: "เมืองพิษณุโลก", desc: "หัวเมืองเหนือที่ร่วมรวบรวมผู้คนและข้าวปลาอาหาร" },
        { id: "thb_nakhon", name: "เมืองนครศรีธรรมราช", desc: "ศูนย์กลางการค้าและศิลปวิทยาการฝั่งภาคใต้" }
      ]
    },
    {
      id: "rattanakosin_early",
      name: "ยุครัตนโกสินทร์ตอนต้น (รัชกาลที่ 1 - 3)",
      cities: [
        { id: "rte_phranakhon", name: "พระนคร (ท่าเตียน-สำเพ็ง)", desc: "ย่านการค้าเรือสำเภาและตลาดบกคึกคักริมแม่น้ำเจ้าพระยา" },
        { id: "rte_thonburi", name: "ฝั่งธนบุรี (ตลาดพลู)", desc: "ชุมชนสวนผลไม้และลำคลองเชื่อมต่อย่านค้าขายเก่าแก่" },
        { id: "rte_paknam", name: "เมืองสมุทรปราการ (ปากน้ำ)", desc: "ป้อมปราการปากอ่าวและท่าเรือประมงทะเล" },
        { id: "rte_chiangmai", name: "นครเชียงใหม่", desc: "ศูนย์กลางล้านนาที่ฟื้นฟูศิลปหัตถกรรมและการค้าทางบก" }
      ]
    },
    {
      id: "rattanakosin_reform",
      name: "ยุครัตนโกสินทร์ปฏิรูป (รัชกาลที่ 4 - 7)",
      cities: [
        { id: "rtr_charoenkrung", name: "พระนคร (ถนนเจริญกรุง-หัวลำโพง)", desc: "ถนนสายแรก รถรางไฟฟ้า โรงพิมพ์ และสถานีรถไฟสมัยใหม่" },
        { id: "rtr_nakhonpathom", name: "เมืองนครปฐม", desc: "เมืององค์พระปฐมเจดีย์และเส้นทางรถไฟสายใต้" },
        { id: "rtr_ayutthaya_rail", name: "เมืองอยุธยา (สถานีรถไฟสายเหนือ)", desc: "เมืองเก่าที่เชื่อมด้วยรถไฟไอน้ำและเรือกลไฟ" },
        { id: "rtr_songkhla", name: "เมืองสงขลา", desc: "เมืองท่าทะเลสาบและศูนย์กลางการค้าภาคใต้ตอนล่าง" }
      ]
    },
    {
      id: "modern",
      name: "ยุคสมัยใหม่และปัจจุบัน",
      cities: [
        { id: "mod_bkk", name: "กรุงเทพมหานคร", desc: "มหานครร่วมสมัย เชื่อมด้วยรถไฟฟ้า เรือด่วน และย่านวัฒนธรรม" },
        { id: "mod_cnx", name: "จังหวัดเชียงใหม่", desc: "เมืองเศรษฐกิจสร้างสรรค์และวัฒนธรรมล้านนาภาคเหนือ" },
        { id: "mod_kkc", name: "จังหวัดขอนแก่น", desc: "ศูนย์กลางการคมนาคมและการศึกษาภาคตะวันออกเฉียงเหนือ" },
        { id: "mod_hkt", name: "จังหวัดภูเก็ต", desc: "เมืองท่าท่องเที่ยวและประมงทะเลอันดามันระดับนานาชาติ" }
      ]
    }
  ];

  var DISTRICTS = [
    { id: "square", name: "ลานกลางเมือง", desc: "จุดศูนย์รวมชาวบ้าน บอร์ดภารกิจ และชาวเมืองที่พร้อมพูดคุย", exits: ["market", "river", "workshop", "temple", "stable"] },
    { id: "market", name: "ตลาดและร้านค้าอุปกรณ์", desc: "ร้านขายเบ็ดตกปลา เหยื่อตกปลา อุปกรณ์ทุกอาชีพ และจุดรับซื้อปลาหรือของป่า", exits: ["square", "river", "workshop"] },
    { id: "river", name: "ท่าน้ำและริมแม่น้ำ", desc: "น้ำไหลเย็น ปลาชุกชุม สามารถใช้เบ็ดและเหยื่อตกปลาจริงได้ที่นี่", exits: ["square", "market", "wilds"] },
    { id: "workshop", name: "ย่านช่างและศูนย์อาชีพ", desc: "โรงตีเหล็ก ลานเกษตร สำนักการค้า และจุดลงมือทำงานตามอาชีพโดยใช้อุปกรณ์จริง", exits: ["square", "market", "wilds"] },
    { id: "wilds", name: "ทุ่งนาและป่าชานเมือง", desc: "แหล่งเดินสำรวจหาของจริง มีสมุนไพร แร่เหล็ก ไม้ไผ่ และหลักฐานประวัติศาสตร์ให้เก็บ", exits: ["river", "workshop", "stable"] },
    { id: "temple", name: "วัด ศาลา และศูนย์เรียนรู้", desc: "สถานที่สงบ พักฟื้นพลังงาน และพูดคุยกับปราชญ์ประจำเมือง", exits: ["square"] },
    { id: "stable", name: "คอกสัตว์พาหนะและสถานีเดินทาง", desc: "จุดซื้อ เช่า เปลี่ยนยานพาหนะประจำยุค และออกเดินทางข้ามเมือง", exits: ["square", "wilds"] }
  ];

  var CLASSES = [
    { id: "farmer", name: "ไพร่ชาวนา / เกษตรกร", reqItems: ["iron_hoe", "rice_seed"], workName: "ทำนาและเก็บเกี่ยวพืชผล", rewardGold: 38, rewardXp: 24, produceItem: "rice_sack", desc: "เพาะปลูกและผลิตเสบียงหลักของเมือง ต้องมีจอบเหล็กและเมล็ดพันธุ์ข้าว" },
    { id: "fisher", name: "ชาวประมงพื้นบ้าน", reqItems: ["bamboo_rod", "earthworm_bait"], workName: "ออกเรือหาปลาและวางไซ", rewardGold: 35, rewardXp: 22, produceItem: "fish_tapian", desc: "เชี่ยวชาญการตกปลาและหาสัตว์น้ำ โอกาสได้ปลาหายากสูงขึ้น" },
    { id: "merchant", name: "พ่อค้าวาณิช / ผู้ประกอบการ", reqItems: ["balance_scale", "trade_ledger"], workName: "ชั่งตวงและเจรจาค้าขาย", rewardGold: 48, rewardXp: 25, produceItem: "silk_bolt", desc: "ซื้อขายแลกเปลี่ยนสินค้าข้ามเมือง ขายของได้ราคาดีขึ้น 20%" },
    { id: "artisan", name: "ช่างฝีมือ / ช่างหลวง", reqItems: ["smith_hammer", "iron_ore"], workName: "ตีเครื่องมือและปั้นเครื่องเคลือบ", rewardGold: 46, rewardXp: 28, produceItem: "crafted_tool", desc: "สร้างเครื่องมือและงานศิลปะประจำยุค ต้องมีค้อนช่างและแร่เหล็ก" },
    { id: "soldier", name: "ทหารนักรบ / ผู้พิทักษ์เมือง", reqItems: ["era_weapon", "herb_balm"], workName: "ลาดตระเวนคุ้มกันเส้นทางค้าขาย", rewardGold: 44, rewardXp: 28, produceItem: "patrol_token", desc: "ปกป้องเมืองและขบวนสินค้า ต้องมีอาวุธประจำยุคและยาสมุนไพร" },
    { id: "scholar", name: "ขุนนาง / ปราชญ์ / หมอหลวง", reqItems: ["khoy_book", "mortar_pestle"], workName: "บันทึกพงศาวดารและปรุงยาหลวง", rewardGold: 50, rewardXp: 32, produceItem: "herbal_elixir", desc: "ดูแลความรู้ การปกครอง และการแพทย์ ต้องมีสมุดข่อยและโกร่งบดยา" }
  ];

  var ITEMS = {
    // Fishing gear & bait
    bamboo_rod: { id: "bamboo_rod", name: "เบ็ดไม้ไผ่", cat: "fishing", price: 25, sell: 12, durability: 12, bonus: 0, desc: "เบ็ดตกปลาพื้นฐานสำหรับจับปลาริมฝั่ง" },
    rattan_rod: { id: "rattan_rod", name: "เบ็ดหวายถักอย่างดี", cat: "fishing", price: 75, sell: 38, durability: 24, bonus: 15, desc: "เบ็ดเหนียวทน เพิ่มโอกาสจับปลาตัวใหญ่และยืดเวลาตวัดเบ็ด" },
    steel_rod: { id: "steel_rod", name: "เบ็ดเหล็กกล้า/คาร์บอน", cat: "fishing", price: 150, sell: 75, durability: 40, bonus: 30, desc: "เบ็ดระดับสูง ตกปลาหายากได้ง่ายและทนทานมาก" },
    earthworm_bait: { id: "earthworm_bait", name: "เหยื่อไส้เดือนดิน", cat: "bait", price: 8, sell: 3, consumable: true, bonus: 0, desc: "เหยื่อตกปลาพื้นฐาน ใช้ 1 ชิ้นต่อการหย่อนเบ็ด 1 ครั้ง" },
    rice_bait: { id: "rice_bait", name: "เหยื่อข้าวสุกปั้น", cat: "bait", price: 14, sell: 6, consumable: true, bonus: 12, desc: "เหยื่อหอมดึงดูดปลาตะเพียนและปลากราย" },
    shrimp_bait: { id: "shrimp_bait", name: "เหยื่อกุ้งฝอยสด", cat: "bait", price: 24, sell: 10, consumable: true, bonus: 25, desc: "เหยื่อชั้นเลิศ เพิ่มโอกาสเจอปลาช่อนยักษ์และปลาบึก" },

    // Profession tools (mandatory for working)
    iron_hoe: { id: "iron_hoe", name: "จอบเหล็กทำนา", cat: "tool", price: 35, sell: 16, desc: "อุปกรณ์บังคับสำหรับอาชีพชาวนา/เกษตรกร" },
    rice_seed: { id: "rice_seed", name: "เมล็ดพันธุ์ข้าวไทย", cat: "material", price: 12, sell: 5, consumable: true, desc: "ใช้เพาะปลูกในอาชีพชาวนา" },
    balance_scale: { id: "balance_scale", name: "ตาชั่งคันชั่ง", cat: "tool", price: 45, sell: 20, desc: "อุปกรณ์บังคับสำหรับอาชีพพ่อค้าวาณิช" },
    trade_ledger: { id: "trade_ledger", name: "สมุดบัญชีและใบเบิกทาง", cat: "tool", price: 30, sell: 14, desc: "เอกสารสำคัญสำหรับค้าขายข้ามเมือง" },
    smith_hammer: { id: "smith_hammer", name: "ค้อนช่างฝีมือ", cat: "tool", price: 50, sell: 24, desc: "อุปกรณ์บังคับสำหรับอาชีพช่างตีเหล็กและช่างหลวง" },
    era_weapon: { id: "era_weapon", name: "อาวุธประจำยุค (ดาบ/ปืนตามสมัย)", cat: "tool", price: 65, sell: 30, desc: "อุปกรณ์บังคับสำหรับทหารและผู้พิทักษ์เมือง" },
    herb_balm: { id: "herb_balm", name: "ยาสมุนไพรห้ามเลือด", cat: "consumable", price: 18, sell: 8, consumable: true, energyRestore: 30, desc: "ฟื้นฟูพลังงาน 30 หน่วย และใช้ปฏิบัติหน้าที่ทหาร" },
    khoy_book: { id: "khoy_book", name: "สมุดข่อยและเครื่องเขียน", cat: "tool", price: 45, sell: 20, desc: "อุปกรณ์บังคับสำหรับปราชญ์ ขุนนาง และครู" },
    mortar_pestle: { id: "mortar_pestle", name: "โกร่งบดยาสมุนไพร", cat: "tool", price: 40, sell: 18, desc: "ใช้ปรุงยาหลวงและงานวิจัย" },

    // Fish & gathered/produced items
    fish_tapian: { id: "fish_tapian", name: "ปลาตะเพียนสด", cat: "fish", price: 22, sell: 18, energyRestore: 15, desc: "ปลาน้ำจืดยอดนิยม ขายตลาดหรือส่งภารกิจได้" },
    fish_chon: { id: "fish_chon", name: "ปลาช่อนนาตัวโต", cat: "fish", price: 38, sell: 32, energyRestore: 22, desc: "ปลาเนื้อแน่นราคาดี หาได้จากท่าน้ำ" },
    fish_krai: { id: "fish_krai", name: "ปลากรายแม่น้ำ", cat: "fish", price: 55, sell: 46, energyRestore: 28, desc: "ปลาหายากเนื้ออร่อย เป็นที่ต้องการของแม่ครัวในเมือง" },
    fish_buek: { id: "fish_buek", name: "ปลาบึกยักษ์ลุ่มน้ำ", cat: "fish", price: 110, sell: 92, energyRestore: 40, desc: "ปลาหายากระดับตำนาน ขายได้ราคาสูงมาก" },
    wild_herb: { id: "wild_herb", name: "สมุนไพรป่าหายาก", cat: "material", price: 20, sell: 15, desc: "เก็บได้จากการเดินสำรวจป่าชานเมือง" },
    iron_ore: { id: "iron_ore", name: "ก้อนแร่เหล็กดิบ", cat: "material", price: 24, sell: 16, desc: "เก็บได้จากชานเมืองหรือซื้อที่ตลาด ใช้ในงานช่างฝีมือ" },
    bamboo_stalk: { id: "bamboo_stalk", name: "ลำไม้ไผ่ตรง", cat: "material", price: 15, sell: 10, desc: "เก็บได้จากป่าชานเมือง ใช้ซ่อมเบ็ดและสร้างเครื่องมือ" },
    ancient_shard: { id: "ancient_shard", name: "ชิ้นส่วนจารึกและหลักฐานโบราณ", cat: "quest", price: 40, sell: 28, desc: "หลักฐานทางประวัติศาสตร์ที่พบระหว่างสำรวจพื้นที่" },
    rice_sack: { id: "rice_sack", name: "กระสอบข้าวสารใหม่", cat: "goods", price: 32, sell: 26, desc: "ผลผลิตจากอาชีพชาวนา" },
    silk_bolt: { id: "silk_bolt", name: "พับผ้าไหมทอมือ", cat: "goods", price: 55, sell: 45, desc: "สินค้าค้าขายชั้นดี" },
    crafted_tool: { id: "crafted_tool", name: "เครื่องมือช่างชั้นเยี่ยม", cat: "goods", price: 60, sell: 48, desc: "ผลงานจากโรงตีเหล็ก" },
    patrol_token: { id: "patrol_token", name: "ตราเบิกทางลาดตระเวน", cat: "goods", price: 45, sell: 35, desc: "หลักฐานการคุ้มกันเมือง" },
    herbal_elixir: { id: "herbal_elixir", name: "ยาต้มสมุนไพรหลวง", cat: "consumable", price: 52, sell: 40, energyRestore: 50, desc: "ฟื้นฟูพลังงาน 50 หน่วยทันที" }
  };

  var VEHICLES = [
    { id: "foot", name: "เดินเท้า", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early", "rattanakosin_reform", "modern"], price: 0, energyCost: 14, speedLabel: "ช้า (ใช้แรง 14)", sfx: "foot", desc: "เดินทางด้วยสองเท้า ฟรีทุกยุค" },
    { id: "ox_cart", name: "เกวียนเทียมวัว", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 80, energyCost: 9, speedLabel: "ปานกลาง (ใช้แรง 9)", sfx: "cart", desc: "พาหนะบรรทุกของทางบกคู่สังคมไทยโบราณ" },
    { id: "buffalo_cart", name: "เกวียนเทียมควาย", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 95, energyCost: 8, speedLabel: "ทนทานลุยโคลน (ใช้แรง 8)", sfx: "cart", desc: "ลุยทุ่งนาและทางดินชื้นได้ดีเยี่ยม" },
    { id: "rowboat", name: "เรือขุด / เรือพาย", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 70, energyCost: 8, speedLabel: "ล่องน้ำคล่องตัว (ใช้แรง 8)", sfx: "boat", desc: "ลัดเลาะตามแม่น้ำลำคลองได้รวดเร็ว" },
    { id: "horse", name: "ม้าเร็ว / ม้าศึก", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early", "rattanakosin_reform"], price: 160, energyCost: 5, speedLabel: "เร็วมาก (ใช้แรง 5)", sfx: "horse", desc: "เดินทางข้ามหัวเมืองได้ไวและประหยัดแรง" },
    { id: "elephant", name: "ช้างทรง / ช้างพาหนะ", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 240, energyCost: 4, speedLabel: "สง่างามและบรรทุกหนัก (ใช้แรง 4)", sfx: "elephant", desc: "พาหนะชั้นสูง ลุยป่าเขาและขนเสบียงได้มหาศาล" },
    { id: "junk_ship", name: "เรือสำเภาค้าขาย", eras: ["ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 220, energyCost: 4, speedLabel: "เดินทะเลและแม่น้ำใหญ่ (ใช้แรง 4)", sfx: "boat", desc: "เรือใบขนาดใหญ่สำหรับพ่อค้าข้ามเมืองท่า" },
    { id: "steamship", name: "เรือกลไฟ", eras: ["rattanakosin_reform"], price: 180, energyCost: 4, speedLabel: "เร็วสม่ำเสมอ (ใช้แรง 4)", sfx: "train", desc: "เรือขับเคลื่อนด้วยไอน้ำแห่งยุคปฏิรูป" },
    { id: "tram_carriage", name: "รถม้าและรถรางไฟฟ้า", eras: ["rattanakosin_reform"], price: 140, energyCost: 5, speedLabel: "คล่องตัวในพระนคร (ใช้แรง 5)", sfx: "cart", desc: "พาหนะประจำถนนเจริญกรุงและย่านการค้ายุคปฏิรูป" },
    { id: "steam_train", name: "รถไฟไอน้ำหลวง", eras: ["rattanakosin_reform"], price: 260, energyCost: 2, speedLabel: "ด่วนพิเศษข้ามเมือง (ใช้แรง 2)", sfx: "train", desc: "ย่อระยะทางข้ามหัวเมืองจากหลายวันเหลือเพียงไม่กี่ชั่วโมง" },
    { id: "bicycle", name: "รถจักรยาน", eras: ["rattanakosin_reform", "modern"], price: 65, energyCost: 7, speedLabel: "คล่องตัวประหยัด (ใช้แรง 7)", sfx: "cart", desc: "ปั่นเดินทางในเมืองและชานเมืองได้สะดวก" },
    { id: "motorcycle", name: "รถจักรยานยนต์", eras: ["modern"], price: 150, energyCost: 4, speedLabel: "คล่องตัวสูง (ใช้แรง 4)", sfx: "car", desc: "ซอกแซกเดินทางในเมืองสมัยใหม่ได้รวดเร็ว" },
    { id: "car", name: "รถยนต์", eras: ["rattanakosin_reform", "modern"], price: 260, energyCost: 3, speedLabel: "สะดวกสบายข้ามจังหวัด (ใช้แรง 3)", sfx: "car", desc: "เดินทางไกลได้รวดเร็วและบรรทุกของได้มาก" },
    { id: "electric_train", name: "รถไฟฟ้า / รถไฟความเร็วสูง", eras: ["modern"], price: 320, energyCost: 1, speedLabel: "เร็วที่สุด (ใช้แรง 1)", sfx: "train", desc: "ระบบรางสมัยใหม่ เชื่อมต่อเมืองหลักแทบไม่เสียแรง" }
  ];

  var NPCS = {
    square: {
      id: "npc_headman",
      name: "ผู้ใหญ่บ้าน/นายด่านประจำเมือง",
      greeting: "ยินดีต้อนรับสู่เมืองของเรา! ช่วงนี้ชาวเมืองมีงานหลายอย่างที่ต้องคนลงมือทำจริง อยากช่วยรับภารกิจไหนไหม?",
      questId: "q_herb_delivery"
    },
    market: {
      id: "npc_bua",
      name: "แม่ค้าบัว (ร้านตลาดกลาง)",
      greeting: "สวัสดีจ้ะ! ร้านเรามีทั้งเบ็ดตกปลา เหยื่อตกปลา และเครื่องมือครบทุกอาชีพ ถ้าตกปลาสดๆ มาได้ แม่ค้ารับซื้อให้ราคาดีเลยนะ",
      questId: "q_fresh_fish"
    },
    workshop: {
      id: "npc_man",
      name: "ช่างมั่น (หัวหน้าย่านช่าง)",
      greeting: "งานช่างต้องมีของจริงอยู่ในมือ! ถ้าไม่มีค้อนหรือแร่เหล็กก็ตีงานไม่ได้ ลองเดินไปหาแร่เหล็กที่ทุ่งนาป่าชานเมืองแล้วหยิบมาส่งให้ข้าหน่อยสิ",
      questId: "q_iron_gather"
    },
    temple: {
      id: "npc_sage",
      name: "ปราชญ์ประจำเมือง",
      greeting: "ขอความสวัสดีจงมีแก่ท่าน หากเหน็ดเหนื่อยพักดื่มน้ำที่นี่ได้เสมอ และหากท่านเดินสำรวจพบชิ้นส่วนจารึกโบราณ นำมามอบให้ศูนย์เรียนรู้ได้เลย",
      questId: "q_ancient_shard"
    }
  };

  var QUEST_DEFS = {
    q_fresh_fish: {
      id: "q_fresh_fish",
      title: "ภารกิจแม่ค้าบัว: ตกปลาสดจากท่าน้ำมาส่งที่ตลาด",
      giverDistrict: "market",
      giverName: "แม่ค้าบัว",
      targetDistrict: "river",
      needItem: "fish_tapian",
      needQty: 1,
      stepText: "1) ซื้อเบ็ดตกปลาและเหยื่อที่ตลาด 2) เดินไปท่าน้ำแล้วตกปลาให้ได้ปลาตะเพียนสดอย่างน้อย 1 ตัว 3) เดินกลับมาคุยกับแม่ค้าบัวที่ตลาดเพื่อส่งมอบ",
      rewardGold: 75,
      rewardXp: 45
    },
    q_herb_delivery: {
      id: "q_herb_delivery",
      title: "ภารกิจนายด่าน: เดินป่าชานเมืองเก็บสมุนไพรหายาก",
      giverDistrict: "square",
      giverName: "ผู้ใหญ่บ้าน/นายด่าน",
      targetDistrict: "wilds",
      needItem: "wild_herb",
      needQty: 1,
      stepText: "1) เดินไปทุ่งนาและป่าชานเมือง 2) กดสำรวจพื้นที่แล้วหยิบสมุนไพรป่าหายากใส่กระเป๋า 3) เดินกลับมาส่งที่ลานกลางเมือง",
      rewardGold: 65,
      rewardXp: 40
    },
    q_iron_gather: {
      id: "q_iron_gather",
      title: "ภารกิจช่างมั่น: หาแร่เหล็กดิบมาส่งโรงตีเหล็ก",
      giverDistrict: "workshop",
      giverName: "ช่างมั่น",
      targetDistrict: "wilds",
      needItem: "iron_ore",
      needQty: 1,
      stepText: "1) เดินไปทุ่งนาและป่าชานเมือง 2) สำรวจและหยิบก้อนแร่เหล็กดิบใส่กระเป๋า 3) เดินกลับมาส่งให้ช่างมั่นที่ย่านช่าง",
      rewardGold: 70,
      rewardXp: 45
    },
    q_ancient_shard: {
      id: "q_ancient_shard",
      title: "ภารกิจปราชญ์ประจำเมือง: ค้นหาชิ้นส่วนจารึกโบราณ",
      giverDistrict: "temple",
      giverName: "ปราชญ์ประจำเมือง",
      targetDistrict: "wilds",
      needItem: "ancient_shard",
      needQty: 1,
      stepText: "1) เดินไปทุ่งนาและป่าชานเมือง 2) กดสำรวจจนพบชิ้นส่วนจารึกแล้วหยิบใส่กระเป๋า 3) เดินกลับมาส่งที่วัดและศูนย์เรียนรู้",
      rewardGold: 95,
      rewardXp: 60
    }
  };

  var state = {
    eraId: "sukhothai",
    cityId: "skt_capital",
    districtId: "square",
    classId: "fisher",
    gold: 120,
    xp: 0,
    level: 1,
    energy: 100,
    maxEnergy: 100,
    vehicleId: "foot",
    ownedVehicles: ["foot"],
    inventory: {
      bamboo_rod: 1,
      earthworm_bait: 3,
      herb_balm: 1
    },
    rodDurability: 12,
    groundItems: [],
    activeQuestId: "",
    completedQuests: {},
    stats: { fishCaught: 0, itemsPicked: 0, citiesVisited: 1, questsDone: 0, workDone: 0 }
  };

  // Real fishing state
  var fishing = {
    phase: "idle", // idle | waiting | biting
    timer: null,
    biteTimer: null,
    currentFishId: "",
    biteSide: "center"
  };

  var lastTriggerEl = null;
  var audioCtx = null;

  function el(id) { return typeof document !== "undefined" ? document.getElementById(id) : null; }

  function speak(msg, prio) {
    var clean = String(msg || "").trim();
    if (!clean) return;
    var st = el("lw-live-status");
    if (st) st.textContent = clean;
    if (typeof window.announce === "function") {
      window.announce(clean, prio || "polite");
    }
  }

  function playSfx(kind) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
      var t = audioCtx.currentTime + 0.01;
      function tone(freq, dur, delay, type, panVal) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, t + (delay || 0));
        gain.gain.setValueAtTime(0.0001, t + (delay || 0));
        gain.gain.linearRampToValueAtTime(0.18, t + (delay || 0) + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (delay || 0) + dur);
        if (typeof audioCtx.createStereoPanner === "function" && typeof panVal === "number") {
          var panner = audioCtx.createStereoPanner();
          panner.pan.setValueAtTime(panVal, t + (delay || 0));
          osc.connect(gain);
          gain.connect(panner);
          panner.connect(audioCtx.destination);
        } else {
          osc.connect(gain);
          gain.connect(audioCtx.destination);
        }
        osc.start(t + (delay || 0));
        osc.stop(t + (delay || 0) + dur + 0.02);
      }

      if (kind === "foot") { tone(160, 0.06, 0, "triangle"); tone(140, 0.06, 0.14, "triangle"); }
      else if (kind === "horse") { tone(220, 0.05, 0, "square"); tone(260, 0.05, 0.08, "square"); tone(220, 0.05, 0.16, "square"); }
      else if (kind === "elephant") { tone(280, 0.14, 0, "sawtooth"); tone(420, 0.2, 0.12, "sawtooth"); }
      else if (kind === "boat") { tone(200, 0.12, 0, "sine"); tone(170, 0.14, 0.14, "sine"); }
      else if (kind === "train" || kind === "car" || kind === "cart") { tone(190, 0.09, 0, "sawtooth"); tone(240, 0.12, 0.1, "triangle"); }
      else if (kind === "cast") { tone(520, 0.08, 0, "sine"); tone(340, 0.14, 0.09, "sine"); }
      else if (kind === "bite_left") { tone(880, 0.12, 0, "triangle", -0.8); tone(1046, 0.14, 0.13, "triangle", -0.8); }
      else if (kind === "bite_right") { tone(880, 0.12, 0, "triangle", 0.8); tone(1046, 0.14, 0.13, "triangle", 0.8); }
      else if (kind === "pickup") { tone(587, 0.07, 0, "sine"); tone(880, 0.11, 0.08, "sine"); }
      else if (kind === "quest_done") { tone(523, 0.09, 0, "sine"); tone(659, 0.09, 0.1, "sine"); tone(784, 0.18, 0.2, "sine"); }
      else if (kind === "talk") { tone(440, 0.07, 0, "sine"); tone(494, 0.08, 0.08, "sine"); }
      else if (kind === "error") { tone(200, 0.14, 0, "triangle"); tone(160, 0.16, 0.15, "triangle"); }

      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        if (kind === "bite_left" || kind === "bite_right") navigator.vibrate([80, 40, 80]);
        else if (kind === "pickup" || kind === "quest_done") navigator.vibrate(35);
      }
    } catch (_) {}
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state = Object.assign({}, state, parsed);
        if (!state.inventory || typeof state.inventory !== "object") state.inventory = {};
        if (!Array.isArray(state.ownedVehicles) || !state.ownedVehicles.length) state.ownedVehicles = ["foot"];
        if (!Array.isArray(state.groundItems)) state.groundItems = [];
        if (!state.completedQuests || typeof state.completedQuests !== "object") state.completedQuests = {};
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
    } catch (_) {}
  }

  function getEra(eraId) {
    return ERAS.find(function (e) { return e.id === (eraId || state.eraId); }) || ERAS[0];
  }

  function getCity(cityId) {
    var era = getEra(state.eraId);
    return era.cities.find(function (c) { return c.id === (cityId || state.cityId); }) || era.cities[0];
  }

  function getDistrict(dId) {
    return DISTRICTS.find(function (d) { return d.id === (dId || state.districtId); }) || DISTRICTS[0];
  }

  function getClass(cId) {
    return CLASSES.find(function (c) { return c.id === (cId || state.classId); }) || CLASSES[0];
  }

  function getVehicle(vId) {
    return VEHICLES.find(function (v) { return v.id === (vId || state.vehicleId); }) || VEHICLES[0];
  }

  function getEraVehicles(eraId) {
    var eid = eraId || state.eraId;
    return VEHICLES.filter(function (v) { return v.eras.indexOf(eid) !== -1; });
  }

  function getItemQty(itemId) {
    return Number(state.inventory[itemId] || 0);
  }

  function addItem(itemId, qty) {
    var n = Number(qty) || 1;
    state.inventory[itemId] = Math.max(0, getItemQty(itemId) + n);
    if (state.inventory[itemId] === 0) delete state.inventory[itemId];
    saveState();
  }

  function addXp(amount) {
    state.xp += Number(amount) || 0;
    while (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level += 1;
      state.maxEnergy += 10;
      state.energy = state.maxEnergy;
      speak("ยินดีด้วย! เลื่อนระดับเป็นเลเวล " + state.level + " พลังงานสูงสุดเพิ่มเป็น " + state.maxEnergy + " แล้วครับ", "assertive");
    }
  }

  function addGold(amount) {
    var n = Number(amount) || 0;
    state.gold = Math.max(0, state.gold + n);
    try {
      if (n > 0 && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
        window.ThaiHistoryPlayerHub.awardReward(n, 0, "living_world");
      }
    } catch (_) {}
    saveState();
  }

  function selectEra(eraId) {
    var era = getEra(eraId);
    state.eraId = era.id;
    state.cityId = era.cities[0].id;
    state.districtId = "square";
    state.groundItems = [];
    // Ensure equipped vehicle is valid for the chosen era (no out-of-era vehicles!)
    var validVehs = getEraVehicles(era.id);
    var curValid = validVehs.some(function (v) { return v.id === state.vehicleId; });
    if (!curValid) state.vehicleId = "foot";
    saveState();
    playSfx("foot");
    speak("เปลี่ยนยุคเป็น " + era.name + " ตอนนี้คุณอยู่ที่ " + era.cities[0].name + " บริเวณลานกลางเมืองครับ", "assertive");
    renderUI();
    return { ok: true, eraId: state.eraId, cityId: state.cityId };
  }

  function selectClass(classId) {
    var cls = getClass(classId);
    state.classId = cls.id;
    saveState();
    speak("เลือกชนชั้นและอาชีพเป็น " + cls.name + " แล้วครับ อุปกรณ์ที่จำเป็นคือ " + cls.reqItems.map(function (id) { return ITEMS[id] ? ITEMS[id].name : id; }).join(" และ "), "assertive");
    renderUI();
    return { ok: true, classId: cls.id };
  }

  function walkToDistrict(targetId) {
    clearFishingTimers();
    var cur = getDistrict(state.districtId);
    var dest = getDistrict(targetId);
    if (cur.id === dest.id) {
      speak("คุณอยู่ที่ " + dest.name + " อยู่แล้วครับ", "polite");
      return { ok: false, reason: "same" };
    }
    if (state.energy < 2) {
      playSfx("error");
      speak("พลังงานหมดแล้วครับ กดพักผ่อนที่วัดหรือใช้ยาสมุนไพรเพื่อฟื้นแรงก่อนเดินต่อนะ", "assertive");
      return { ok: false, reason: "no_energy" };
    }
    state.energy = Math.max(0, state.energy - 2);
    state.districtId = dest.id;
    state.groundItems = [];
    saveState();
    playSfx("foot");
    speak("เดินมาถึง " + dest.name + " แล้วครับ " + dest.desc, "assertive");
    renderUI();
    return { ok: true, districtId: dest.id };
  }

  function buyOrEquipVehicle(vehicleId) {
    var valid = getEraVehicles(state.eraId);
    var veh = valid.find(function (v) { return v.id === vehicleId; });
    if (!veh) {
      playSfx("error");
      speak("ยานพาหนะนี้ยังไม่มีในยุค " + getEra().name + " ครับ ต้องเลือกพาหนะที่ตรงยุคสมัยเท่านั้น", "assertive");
      return { ok: false, reason: "wrong_era" };
    }
    if (state.ownedVehicles.indexOf(veh.id) === -1) {
      if (state.gold < veh.price) {
        playSfx("error");
        speak("ทองไม่พอซื้อ " + veh.name + " ครับ ต้องการ " + veh.price + " ทอง แต่คุณมี " + state.gold + " ทอง", "assertive");
        return { ok: false, reason: "no_gold" };
      }
      state.gold -= veh.price;
      state.ownedVehicles.push(veh.id);
      state.vehicleId = veh.id;
      saveState();
      playSfx(veh.sfx);
      speak("ซื้อและเปลี่ยนมาใช้ " + veh.name + " เรียบร้อยแล้วครับ เหลือทอง " + state.gold + " ทอง", "assertive");
      renderUI();
      return { ok: true, action: "bought", vehicleId: veh.id };
    }
    state.vehicleId = veh.id;
    saveState();
    playSfx(veh.sfx);
    speak("เปลี่ยนพาหนะเป็น " + veh.name + " แล้วครับ (" + veh.speedLabel + ")", "assertive");
    renderUI();
    return { ok: true, action: "equipped", vehicleId: veh.id };
  }

  function travelToCity(cityId) {
    clearFishingTimers();
    var era = getEra(state.eraId);
    var dest = era.cities.find(function (c) { return c.id === cityId; });
    if (!dest) {
      playSfx("error");
      speak("เมืองนี้ไม่ได้อยู่ในยุค " + era.name + " ครับ", "assertive");
      return { ok: false, reason: "wrong_era_city" };
    }
    if (dest.id === state.cityId) {
      speak("คุณอยู่ใน " + dest.name + " อยู่แล้วครับ", "polite");
      return { ok: false, reason: "same_city" };
    }
    var veh = getVehicle(state.vehicleId);
    if (veh.eras.indexOf(state.eraId) === -1) {
      state.vehicleId = "foot";
      veh = getVehicle("foot");
    }
    if (state.energy < veh.energyCost) {
      playSfx("error");
      speak("พลังงานไม่พอเดินทางด้วย " + veh.name + " (ต้องใช้ " + veh.energyCost + " หน่วย) กรุณาพักที่วัดหรือกินอาหาร/ยาสมุนไพรก่อนครับ", "assertive");
      return { ok: false, reason: "no_energy" };
    }
    state.energy -= veh.energyCost;
    state.cityId = dest.id;
    state.districtId = "square";
    state.groundItems = [];
    state.stats.citiesVisited += 1;
    saveState();
    playSfx(veh.sfx);
    speak("เดินทางด้วย " + veh.name + " มาถึง " + dest.name + " เรียบร้อยแล้วครับ " + dest.desc + " (เสียแรง " + veh.energyCost + " หน่วย)", "assertive");
    renderUI();
    return { ok: true, cityId: dest.id, vehicle: veh.id };
  }

  function buyItem(itemId) {
    var it = ITEMS[itemId];
    if (!it) return { ok: false, reason: "unknown_item" };
    if (state.gold < it.price) {
      playSfx("error");
      speak("ทองไม่พอซื้อ " + it.name + " ครับ ต้องการ " + it.price + " ทอง", "assertive");
      return { ok: false, reason: "no_gold" };
    }
    state.gold -= it.price;
    addItem(itemId, 1);
    if (it.cat === "fishing") {
      state.rodDurability = Math.max(state.rodDurability, it.durability || 12);
    }
    saveState();
    playSfx("pickup");
    speak("ซื้อ " + it.name + " ใส่กระเป๋าแล้วครับ เหลือทอง " + state.gold + " ทอง", "assertive");
    renderUI();
    return { ok: true, itemId: itemId };
  }

  function sellItem(itemId) {
    var it = ITEMS[itemId];
    if (!it || getItemQty(itemId) < 1) {
      playSfx("error");
      speak("คุณไม่มีไอเทมนี้ในกระเป๋าครับ", "assertive");
      return { ok: false, reason: "no_item" };
    }
    var bonus = (state.classId === "merchant") ? Math.round(it.sell * 0.2) : 0;
    var earn = (it.sell || 5) + bonus;
    addItem(itemId, -1);
    addGold(earn);
    playSfx("pickup");
    speak("ขาย " + it.name + " ได้รับ " + earn + " ทอง" + (bonus ? " (รวมโบนัสพ่อค้า +" + bonus + ")" : "") + " ตอนนี้มี " + state.gold + " ทองครับ", "assertive");
    renderUI();
    return { ok: true, earn: earn };
  }

  function useConsumable(itemId) {
    var it = ITEMS[itemId];
    if (!it || !it.energyRestore || getItemQty(itemId) < 1) return { ok: false };
    addItem(itemId, -1);
    state.energy = Math.min(state.maxEnergy, state.energy + it.energyRestore);
    saveState();
    playSfx("pickup");
    speak("ใช้ " + it.name + " ฟื้นฟูพลังงานเป็น " + state.energy + "/" + state.maxEnergy + " แล้วครับ", "assertive");
    renderUI();
    return { ok: true, energy: state.energy };
  }

  function restAtTemple() {
    state.energy = state.maxEnergy;
    saveState();
    playSfx("talk");
    speak("พักผ่อนที่วัดและศาลาจนหายเหนื่อยแล้ว พลังงานเต็ม " + state.energy + "/" + state.maxEnergy + " พร้อมลุยต่อครับ", "assertive");
    renderUI();
    return { ok: true, energy: state.energy };
  }

  // Real Profession Work (MUST own required items!)
  function doProfessionWork() {
    var cls = getClass(state.classId);
    var missing = cls.reqItems.filter(function (id) {
      if (id === "bamboo_rod") {
        return !(getItemQty("bamboo_rod") > 0 || getItemQty("rattan_rod") > 0 || getItemQty("steel_rod") > 0);
      }
      if (id === "earthworm_bait") {
        return !(getItemQty("earthworm_bait") > 0 || getItemQty("rice_bait") > 0 || getItemQty("shrimp_bait") > 0);
      }
      return getItemQty(id) < 1;
    });
    if (missing.length) {
      playSfx("error");
      var names = missing.map(function (id) { return ITEMS[id] ? ITEMS[id].name : id; }).join(" และ ");
      speak("ยังทำงานอาชีพ " + cls.name + " ไม่ได้ครับ เพราะในกระเป๋ายังขาดอุปกรณ์: " + names + " กรุณาเดินไปซื้อที่ตลาดหรือหาเก็บจากป่าชานเมืองก่อนครับ", "assertive");
      return { ok: false, reason: "missing_items", missing: missing };
    }
    if (state.energy < 15) {
      playSfx("error");
      speak("พลังงานไม่พอทำงาน (ต้องใช้ 15 หน่วย) กรุณาพักผ่อนก่อนครับ", "assertive");
      return { ok: false, reason: "no_energy" };
    }
    state.energy -= 15;
    // Consume consumable materials if required
    cls.reqItems.forEach(function (id) {
      if (ITEMS[id] && ITEMS[id].consumable && getItemQty(id) > 0) {
        addItem(id, -1);
      }
    });
    addGold(cls.rewardGold);
    addXp(cls.rewardXp);
    if (cls.produceItem) addItem(cls.produceItem, 1);
    state.stats.workDone += 1;
    saveState();
    playSfx("quest_done");
    var prodName = (cls.produceItem && ITEMS[cls.produceItem]) ? ITEMS[cls.produceItem].name : "";
    speak("ลงมือ " + cls.workName + " สำเร็จ! ได้รับ " + cls.rewardGold + " ทอง, XP +" + cls.rewardXp + (prodName ? (" และได้ " + prodName + " 1 ชิ้นเข้ากระเป๋า") : "") + " ครับ", "assertive");
    renderUI();
    return { ok: true, gold: cls.rewardGold, produced: cls.produceItem };
  }

  // Real Fishing (MUST have rod + bait, cast -> wait -> bite audio cue -> reel in!)
  function getBestRod() {
    if (getItemQty("steel_rod") > 0) return ITEMS.steel_rod;
    if (getItemQty("rattan_rod") > 0) return ITEMS.rattan_rod;
    if (getItemQty("bamboo_rod") > 0) return ITEMS.bamboo_rod;
    return null;
  }

  function getSelectedBait() {
    if (getItemQty("shrimp_bait") > 0) return ITEMS.shrimp_bait;
    if (getItemQty("rice_bait") > 0) return ITEMS.rice_bait;
    if (getItemQty("earthworm_bait") > 0) return ITEMS.earthworm_bait;
    return null;
  }

  function clearFishingTimers() {
    if (fishing.timer) { clearTimeout(fishing.timer); fishing.timer = null; }
    if (fishing.biteTimer) { clearTimeout(fishing.biteTimer); fishing.biteTimer = null; }
    fishing.phase = "idle";
  }

  function castFishingLine(instantForTest) {
    if (state.districtId !== "river") {
      playSfx("error");
      speak("ต้องเดินไปที่ ท่าน้ำและริมแม่น้ำ ก่อนจึงจะตกปลาได้ครับ", "assertive");
      return { ok: false, reason: "not_at_river" };
    }
    var rod = getBestRod();
    var bait = getSelectedBait();
    if (!rod) {
      playSfx("error");
      speak("คุณยังไม่มีเบ็ดตกปลาในกระเป๋าครับ กรุณาเดินไปซื้อเบ็ดตกปลาที่ตลาดก่อนนะ", "assertive");
      return { ok: false, reason: "no_rod" };
    }
    if (!bait) {
      playSfx("error");
      speak("เหยื่อตกปลาหมดกระเป๋าแล้วครับ กรุณาเดินไปซื้อเหยื่อที่ตลาดก่อนหย่อนเบ็ดนะ", "assertive");
      return { ok: false, reason: "no_bait" };
    }
    if (state.energy < 6) {
      playSfx("error");
      speak("พลังงานไม่พอตกปลาครับ กรุณาพักที่วัดหรือกินอาหารก่อน", "assertive");
      return { ok: false, reason: "no_energy" };
    }
    if (fishing.phase !== "idle") {
      speak("กำลังรอปลากินเบ็ดอยู่ครับ ฟังเสียงสัญญาณแล้วกดปุ่มตวัดเบ็ดได้เลย", "polite");
      return { ok: false, reason: "already_casting" };
    }

    state.energy -= 6;
    addItem(bait.id, -1);
    fishing.phase = "waiting";
    saveState();
    playSfx("cast");
    speak("หย่อน " + rod.name + " พร้อม " + bait.name + " ลงแม่น้ำแล้ว รอฟังเสียงทุ่นกระตุกแล้วกดปุ่มตวัดเบ็ดทันทีนะครับ", "assertive");
    renderUI();

    var roll = Math.random() * 100 + (rod.bonus || 0) + (bait.bonus || 0) + (state.classId === "fisher" ? 15 : 0);
    if (roll >= 120) fishing.currentFishId = "fish_buek";
    else if (roll >= 85) fishing.currentFishId = "fish_krai";
    else if (roll >= 45) fishing.currentFishId = "fish_chon";
    else fishing.currentFishId = "fish_tapian";

    fishing.biteSide = Math.random() < 0.5 ? "left" : "right";
    var waitMs = instantForTest ? 10 : (1400 + Math.floor(Math.random() * 1600));
    var biteWindowMs = instantForTest ? 2000 : (4500 + ((rod.bonus || 0) * 60)); // Generous accessible window for VoiceOver/TalkBack!

    fishing.timer = setTimeout(function () {
      fishing.phase = "biting";
      playSfx(fishing.biteSide === "left" ? "bite_left" : "bite_right");
      speak("ปลากินเบ็ดทางฝั่ง" + (fishing.biteSide === "left" ? "ซ้าย" : "ขวา") + "แล้ว! กดปุ่มตวัดเบ็ดดึงปลาขึ้นเลยครับ!", "assertive");
      renderUI();
      fishing.biteTimer = setTimeout(function () {
        if (fishing.phase === "biting") {
          fishing.phase = "idle";
          playSfx("error");
          speak("ปลาหลุดเบ็ดไปแล้วครับ ไม่เป็นไร ลองหย่อนเบ็ดใหม่อีกครั้งได้", "assertive");
          renderUI();
        }
      }, biteWindowMs);
    }, waitMs);

    return { ok: true, rod: rod.id, bait: bait.id };
  }

  function reelFishingLine() {
    if (fishing.phase === "idle") {
      speak("ยังไม่ได้หย่อนเบ็ดครับ กดปุ่มหย่อนเบ็ดตกปลาก่อนนะ", "polite");
      return { ok: false, reason: "idle" };
    }
    if (fishing.phase === "waiting") {
      clearFishingTimers();
      playSfx("error");
      speak("ตวัดเบ็ดเร็วเกินไป ปลายังไม่ทันฮุบเหยื่อครับ ลองรอเสียงสัญญาณก่อนนะ", "assertive");
      renderUI();
      return { ok: false, reason: "too_early" };
    }
    var caughtId = fishing.currentFishId || "fish_tapian";
    var fish = ITEMS[caughtId] || ITEMS.fish_tapian;
    clearFishingTimers();
    addItem(fish.id, 1);
    addXp(18);
    state.stats.fishCaught += 1;
    saveState();
    playSfx("pickup");
    speak("ตวัดเบ็ดสำเร็จ! จับได้ " + fish.name + " 1 ตัวใส่กระเป๋าเรียบร้อยแล้วครับ (มูลค่าขาย " + fish.sell + " ทอง)", "assertive");
    renderUI();
    return { ok: true, fishId: fish.id };
  }

  // Real Ground Exploration & Pickup (ต้องเดินหาของและหยิบใส่กระเป๋าจริง!)
  function searchGroundForItems() {
    if (state.districtId !== "wilds" && state.districtId !== "river") {
      playSfx("error");
      speak("จุดนี้เป็นเขตชุมชนครับ ลองเดินไป ทุ่งนาและป่าชานเมือง หรือ ท่าน้ำ เพื่อสำรวจหาของป่าและหลักฐานโบราณนะ", "assertive");
      return { ok: false, reason: "wrong_district" };
    }
    if (state.energy < 5) {
      playSfx("error");
      speak("พลังงานไม่พอสำรวจพื้นที่ครับ กรุณาพักผ่อนก่อน", "assertive");
      return { ok: false, reason: "no_energy" };
    }
    state.energy -= 5;
    var pool = state.districtId === "wilds"
      ? ["wild_herb", "iron_ore", "bamboo_stalk", "ancient_shard"]
      : ["bamboo_stalk", "earthworm_bait", "wild_herb"];
    var foundId = pool[Math.floor(Math.random() * pool.length)];
    // If active quest needs a wilds item, guarantee high discovery chance so player feels rewarded!
    var activeQ = state.activeQuestId ? QUEST_DEFS[state.activeQuestId] : null;
    if (activeQ && activeQ.targetDistrict === state.districtId && Math.random() < 0.7) {
      foundId = activeQ.needItem;
    }
    var uid = "g_" + Date.now() + "_" + Math.floor(Math.random() * 999);
    var it = ITEMS[foundId];
    state.groundItems.push({ uid: uid, itemId: foundId, name: it ? it.name : foundId });
    saveState();
    playSfx("foot");
    speak("เดินสำรวจพบ " + (it ? it.name : foundId) + " ตกอยู่บนพื้นครับ กดปุ่ม หยิบของใส่กระเป๋า เพื่อเก็บได้เลย", "assertive");
    renderUI();
    return { ok: true, found: foundId, uid: uid };
  }

  function pickUpGroundItem(uid) {
    var idx = state.groundItems.findIndex(function (g) { return g.uid === uid; });
    if (idx === -1) return { ok: false, reason: "not_found" };
    var g = state.groundItems.splice(idx, 1)[0];
    addItem(g.itemId, 1);
    addXp(10);
    state.stats.itemsPicked += 1;
    saveState();
    playSfx("pickup");
    speak("หยิบ " + g.name + " ใส่กระเป๋าเรียบร้อยแล้วครับ", "assertive");
    renderUI();
    return { ok: true, itemId: g.itemId };
  }

  // Real NPC Dialogue & Quest Acceptance / Delivery
  function talkToDistrictNpc() {
    var npc = NPCS[state.districtId];
    if (!npc) {
      speak("บริเวณนี้ไม่มี NPC ประจำจุด ลองเดินไปที่ ลานกลางเมือง ตลาด ย่านช่าง หรือ วัด เพื่อพูดคุยรับภารกิจครับ", "polite");
      return { ok: false, reason: "no_npc" };
    }
    playSfx("talk");
    var q = QUEST_DEFS[npc.questId];
    var msg = npc.name + " พูดว่า: " + npc.greeting;
    if (q) {
      if (state.activeQuestId === q.id) {
        var have = getItemQty(q.needItem);
        var needName = ITEMS[q.needItem] ? ITEMS[q.needItem].name : q.needItem;
        if (have >= q.needQty) {
          msg += " | คุณมี " + needName + " ครบแล้ว กดปุ่ม ส่งมอบภารกิจ ให้ " + npc.name + " ได้เลยครับ!";
        } else {
          msg += " | ภารกิจที่รับไว้: " + q.stepText;
        }
      } else {
        msg += " | มีภารกิจ: " + q.title + " (รางวัล " + q.rewardGold + " ทอง)";
      }
    }
    speak(msg, "assertive");
    renderUI();
    return { ok: true, npc: npc.id, questId: q ? q.id : "" };
  }

  function acceptNpcQuest(questId) {
    var q = QUEST_DEFS[questId];
    if (!q) return { ok: false };
    state.activeQuestId = q.id;
    saveState();
    playSfx("talk");
    speak("รับภารกิจ " + q.title + " แล้วครับ ขั้นตอน: " + q.stepText, "assertive");
    renderUI();
    return { ok: true, questId: q.id };
  }

  function completeNpcQuest(questId) {
    var q = QUEST_DEFS[questId || state.activeQuestId];
    if (!q) return { ok: false, reason: "no_quest" };
    if (state.districtId !== q.giverDistrict) {
      playSfx("error");
      var distName = getDistrict(q.giverDistrict).name;
      speak("ต้องเดินกลับไปหา " + q.giverName + " ที่ " + distName + " เพื่อส่งมอบของจริงครับ", "assertive");
      return { ok: false, reason: "wrong_district" };
    }
    if (getItemQty(q.needItem) < q.needQty) {
      playSfx("error");
      var needName = ITEMS[q.needItem] ? ITEMS[q.needItem].name : q.needItem;
      speak("ในกระเป๋ายังไม่มี " + needName + " ครบตามภารกิจครับ กรุณาไปหาหรือตกมาให้ได้จริงก่อนนะ", "assertive");
      return { ok: false, reason: "missing_quest_item" };
    }
    addItem(q.needItem, -q.needQty);
    addGold(q.rewardGold);
    addXp(q.rewardXp);
    state.activeQuestId = "";
    state.completedQuests[q.id] = (state.completedQuests[q.id] || 0) + 1;
    state.stats.questsDone += 1;
    saveState();
    playSfx("quest_done");
    speak("ส่งมอบภารกิจ " + q.title + " สำเร็จ! ได้รับรางวัล " + q.rewardGold + " ทอง และ XP +" + q.rewardXp + " ครับ", "assertive");
    renderUI();
    return { ok: true, rewardGold: q.rewardGold };
  }

  function ensureModal() {
    if (el("th-living-world-modal")) return el("th-living-world-modal");
    var overlay = document.createElement("div");
    overlay.id = "th-living-world-modal";
    overlay.className = "hidden";
    overlay.setAttribute("hidden", "");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "lw-title");
    overlay.style.cssText = "position:fixed;inset:0;z-index:9998;background:rgba(8,14,26,0.94);overflow-y:auto;padding:14px;display:flex;justify-content:center;align-items:flex-start;";

    var card = document.createElement("div");
    card.style.cssText = "background:#101b2e;color:#f5f8fc;border:2px solid #f4a261;border-radius:12px;max-width:860px;width:100%;padding:18px;box-sizing:border-box;margin:8px auto;";
    card.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">',
      '  <h2 id="lw-title" tabindex="-1" style="margin:0;font-size:1.3rem;">โลกมีชีวิตและวิถีไทยข้ามยุค (รุ่น 15.3.0)</h2>',
      '  <button type="button" id="btn-lw-close" class="btn" style="min-height:44px;min-width:96px;font-weight:700;">ปิดหน้าต่าง (Esc)</button>',
      '</div>',
      '<p id="lw-summary-line" style="background:#0a1220;padding:10px;border-radius:8px;border:1px solid #355070;font-weight:700;margin:0 0 10px 0;"></p>',
      '<p id="lw-live-status" role="status" aria-live="polite" style="background:#16243d;padding:10px;border-radius:8px;border:1px solid #5ba4ff;margin:0 0 12px 0;min-height:24px;"></p>',
      '<div id="lw-body"></div>'
    ].join("\n");
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    var closeBtn = el("btn-lw-close");
    if (closeBtn) closeBtn.addEventListener("click", closeWorld);
    overlay.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); closeWorld(); }
    });
    return overlay;
  }

  function renderUI() {
    var body = el("lw-body");
    var sum = el("lw-summary-line");
    if (!body || !sum) return;

    var era = getEra();
    var city = getCity();
    var dist = getDistrict();
    var cls = getClass();
    var veh = getVehicle();
    var activeQ = state.activeQuestId ? QUEST_DEFS[state.activeQuestId] : null;

    sum.textContent = "ยุค: " + era.name + " | เมือง: " + city.name + " | จุดปัจจุบัน: " + dist.name + " | ชนชั้น/อาชีพ: " + cls.name + " | พาหนะ: " + veh.name + " | ทอง: " + state.gold + " | พลังงาน: " + state.energy + "/" + state.maxEnergy + " | เลเวล: " + state.level;

    var html = [];

    // 1. Era & Class selectors
    html.push('<section style="margin-bottom:16px;padding:12px;background:#0a1220;border-radius:8px;border:1px solid #355070;">');
    html.push('<h3 style="margin-top:0;">1. เลือกยุคสมัยและชนชั้นอาชีพ</h3>');
    html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;">');
    html.push('<label for="lw-era-select" style="font-weight:700;">ยุคสมัย:</label>');
    html.push('<select id="lw-era-select" style="min-height:44px;padding:6px;flex:1;min-width:220px;">');
    ERAS.forEach(function (e) {
      html.push('<option value="' + e.id + '"' + (e.id === state.eraId ? ' selected' : '') + '>' + e.name + '</option>');
    });
    html.push('</select>');
    html.push('<label for="lw-class-select" style="font-weight:700;">ชนชั้น/อาชีพ:</label>');
    html.push('<select id="lw-class-select" style="min-height:44px;padding:6px;flex:1;min-width:220px;">');
    CLASSES.forEach(function (c) {
      html.push('<option value="' + c.id + '"' + (c.id === state.classId ? ' selected' : '') + '>' + c.name + '</option>');
    });
    html.push('</select>');
    html.push('</div>');
    html.push('<p style="margin:0;font-size:0.93rem;">รายละเอียดอาชีพ: ' + cls.desc + '</p>');
    html.push('</section>');

    // 2. Real Walking inside current city
    html.push('<section style="margin-bottom:16px;padding:12px;background:#0a1220;border-radius:8px;border:1px solid #355070;">');
    html.push('<h3 style="margin-top:0;">2. เดินสำรวจใน ' + city.name + ' (ตอนนี้คุณอยู่ที่ ' + dist.name + ')</h3>');
    html.push('<p style="margin:0 0 8px 0;">' + dist.desc + '</p>');
    html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;">');
    DISTRICTS.forEach(function (d) {
      var isHere = d.id === state.districtId;
      html.push('<button type="button" class="btn lw-walk-btn ' + (isHere ? 'btn-primary' : '') + '" data-dist="' + d.id + '" style="min-height:44px;"' + (isHere ? ' aria-current="location"' : '') + '>' + (isHere ? 'อยู่ที่นี่: ' : 'เดินไป ') + d.name + '</button>');
    });
    html.push('</div>');
    html.push('</section>');

    // 3. Location-specific Real Actions (Fishing, Searching/Picking up, Working, NPC, Temple, Vehicles)
    html.push('<section style="margin-bottom:16px;padding:12px;background:#0a1220;border-radius:8px;border:1px solid #f4a261;">');
    html.push('<h3 style="margin-top:0;">3. กิจกรรมที่ทำได้จริง ณ ' + dist.name + '</h3>');

    if (activeQ) {
      html.push('<p style="background:#1c2d4a;padding:8px;border-radius:6px;margin:0 0 10px 0;"><strong>ภารกิจปัจจุบัน:</strong> ' + activeQ.title + ' | ' + activeQ.stepText + '</p>');
    }

    // NPC at current district
    var npc = NPCS[state.districtId];
    if (npc) {
      var nq = QUEST_DEFS[npc.questId];
      html.push('<div style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px;">');
      html.push('<button type="button" id="btn-lw-talk-npc" class="btn btn-primary" style="min-height:44px;">คุยกับ ' + npc.name + '</button>');
      if (nq && state.activeQuestId !== nq.id) {
        html.push('<button type="button" class="btn lw-accept-quest" data-qid="' + nq.id + '" style="min-height:44px;">รับภารกิจ: ' + nq.title + '</button>');
      }
      if (nq && state.activeQuestId === nq.id) {
        html.push('<button type="button" class="btn btn-primary lw-complete-quest" data-qid="' + nq.id + '" style="min-height:44px;">ส่งมอบของภารกิจให้ ' + npc.name + '</button>');
      }
      html.push('</div>');
    }

    // Real Fishing at River
    if (state.districtId === "river") {
      var bestRod = getBestRod();
      var bestBait = getSelectedBait();
      html.push('<p style="margin:0 0 8px 0;">เบ็ดในกระเป๋า: ' + (bestRod ? bestRod.name : 'ยังไม่มีเบ็ด (ไปซื้อที่ตลาด)') + ' | เหยื่อ: ' + (bestBait ? (bestBait.name + ' (' + getItemQty(bestBait.id) + ')') : 'หมดแล้ว (ไปซื้อที่ตลาด)') + '</p>');
      html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">');
      html.push('<button type="button" id="btn-lw-cast" class="btn btn-primary" style="min-height:48px;">หย่อนเบ็ดตกปลาจริง (ใช้เหยื่อ 1 ชิ้น)</button>');
      html.push('<button type="button" id="btn-lw-reel" class="btn ' + (fishing.phase === "biting" ? 'btn-primary' : '') + '" style="min-height:48px;">ตวัดเบ็ดดึงปลาขึ้น' + (fishing.phase === "biting" ? ' (ปลากินเบ็ดแล้ว กดเลย!)' : '') + '</button>');
      html.push('</div>');
    }

    // Real Ground Search & Pickup at Wilds or River
    if (state.districtId === "wilds" || state.districtId === "river") {
      html.push('<div style="margin-bottom:10px;">');
      html.push('<button type="button" id="btn-lw-search-ground" class="btn btn-primary" style="min-height:46px;">เดินสำรวจพื้นที่หาของป่าและหลักฐาน (เสียแรง 5)</button>');
      html.push('</div>');
      if (state.groundItems.length) {
        html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">');
        state.groundItems.forEach(function (g) {
          html.push('<button type="button" class="btn btn-primary lw-pickup-btn" data-uid="' + g.uid + '" style="min-height:46px;">หยิบ ' + g.name + ' ใส่กระเป๋า</button>');
        });
        html.push('</div>');
      }
    }

    // Real Profession Work at Workshop
    if (state.districtId === "workshop") {
      html.push('<div style="margin-bottom:10px;">');
      html.push('<button type="button" id="btn-lw-work" class="btn btn-primary" style="min-height:48px;">ลงมือทำงานอาชีพ: ' + cls.workName + ' (ตรวจอุปกรณ์จริงในกระเป๋า)</button>');
      html.push('</div>');
    }

    // Rest at Temple
    if (state.districtId === "temple") {
      html.push('<button type="button" id="btn-lw-rest" class="btn btn-primary" style="min-height:48px;">พักผ่อนฟื้นฟูพลังงานเต็ม 100%</button>');
    }

    // Shop at Market
    if (state.districtId === "market") {
      html.push('<h4>ร้านขายเบ็ดตกปลา เหยื่อ และอุปกรณ์ทุกอาชีพ</h4>');
      html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">');
      ["bamboo_rod", "rattan_rod", "steel_rod", "earthworm_bait", "rice_bait", "shrimp_bait", "iron_hoe", "rice_seed", "balance_scale", "trade_ledger", "smith_hammer", "iron_ore", "era_weapon", "herb_balm", "khoy_book", "mortar_pestle"].forEach(function (id) {
        var it = ITEMS[id];
        html.push('<button type="button" class="btn lw-buy-btn" data-item="' + id + '" style="min-height:44px;">ซื้อ ' + it.name + ' (' + it.price + ' ทอง)</button>');
      });
      html.push('</div>');
    }

    // Vehicles & Inter-City Travel at Stable
    if (state.districtId === "stable") {
      html.push('<h4>เลือกหรือซื้อยานพาหนะประจำยุค ' + era.name + '</h4>');
      html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">');
      getEraVehicles(state.eraId).forEach(function (v) {
        var owned = state.ownedVehicles.indexOf(v.id) !== -1;
        var active = state.vehicleId === v.id;
        var label = active ? ('กำลังใช้: ' + v.name) : (owned ? ('เปลี่ยนไปใช้ ' + v.name) : ('ซื้อ ' + v.name + ' (' + v.price + ' ทอง)'));
        html.push('<button type="button" class="btn lw-veh-btn ' + (active ? 'btn-primary' : '') + '" data-veh="' + v.id + '" style="min-height:44px;">' + label + ' - ' + v.speedLabel + '</button>');
      });
      html.push('</div>');

      html.push('<h4>เดินทางข้ามเมืองในยุค ' + era.name + ' (ด้วย ' + veh.name + ' ใช้แรง ' + veh.energyCost + ')</h4>');
      html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;">');
      era.cities.forEach(function (c) {
        var here = c.id === state.cityId;
        html.push('<button type="button" class="btn lw-city-btn ' + (here ? 'btn-primary' : '') + '" data-city="' + c.id + '" style="min-height:44px;">' + (here ? 'อยู่ที่นี่: ' : 'เดินทางไป ') + c.name + '</button>');
      });
      html.push('</div>');
    }
    html.push('</section>');

    // 4. Inventory (always visible so player knows exact items)
    html.push('<section style="padding:12px;background:#0a1220;border-radius:8px;border:1px solid #355070;">');
    html.push('<h3 style="margin-top:0;">4. กระเป๋าอุปกรณ์และไอเทมของคุณ</h3>');
    var invKeys = Object.keys(state.inventory).filter(function (k) { return state.inventory[k] > 0 && ITEMS[k]; });
    if (!invKeys.length) {
      html.push('<p style="margin:0;">กระเป๋าว่างเปล่า เดินไปซื้ออุปกรณ์ที่ตลาดหรือสำรวจป่าชานเมืองเพื่อเก็บของครับ</p>');
    } else {
      html.push('<div style="display:flex;flex-wrap:wrap;gap:8px;">');
      invKeys.forEach(function (k) {
        var it = ITEMS[k];
        var qty = state.inventory[k];
        html.push('<div style="padding:8px;background:#16243d;border-radius:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">');
        html.push('<span><strong>' + it.name + '</strong> x' + qty + '</span>');
        if (it.energyRestore) {
          html.push('<button type="button" class="btn lw-use-btn" data-item="' + k + '" style="min-height:40px;">ใช้ (+' + it.energyRestore + ' แรง)</button>');
        }
        if (state.districtId === "market") {
          html.push('<button type="button" class="btn lw-sell-btn" data-item="' + k + '" style="min-height:40px;">ขาย (' + it.sell + ' ทอง)</button>');
        }
        html.push('</div>');
      });
      html.push('</div>');
    }
    html.push('</section>');

    body.innerHTML = html.join("\n");

    // Wire events
    var eraSel = el("lw-era-select");
    if (eraSel) eraSel.addEventListener("change", function () { selectEra(eraSel.value); });
    var clsSel = el("lw-class-select");
    if (clsSel) clsSel.addEventListener("change", function () { selectClass(clsSel.value); });

    body.querySelectorAll(".lw-walk-btn").forEach(function (b) {
      b.addEventListener("click", function () { walkToDistrict(b.getAttribute("data-dist")); });
    });
    body.querySelectorAll(".lw-buy-btn").forEach(function (b) {
      b.addEventListener("click", function () { buyItem(b.getAttribute("data-item")); });
    });
    body.querySelectorAll(".lw-sell-btn").forEach(function (b) {
      b.addEventListener("click", function () { sellItem(b.getAttribute("data-item")); });
    });
    body.querySelectorAll(".lw-use-btn").forEach(function (b) {
      b.addEventListener("click", function () { useConsumable(b.getAttribute("data-item")); });
    });
    body.querySelectorAll(".lw-veh-btn").forEach(function (b) {
      b.addEventListener("click", function () { buyOrEquipVehicle(b.getAttribute("data-veh")); });
    });
    body.querySelectorAll(".lw-city-btn").forEach(function (b) {
      b.addEventListener("click", function () { travelToCity(b.getAttribute("data-city")); });
    });
    body.querySelectorAll(".lw-pickup-btn").forEach(function (b) {
      b.addEventListener("click", function () { pickUpGroundItem(b.getAttribute("data-uid")); });
    });
    body.querySelectorAll(".lw-accept-quest").forEach(function (b) {
      b.addEventListener("click", function () { acceptNpcQuest(b.getAttribute("data-qid")); });
    });
    body.querySelectorAll(".lw-complete-quest").forEach(function (b) {
      b.addEventListener("click", function () { completeNpcQuest(b.getAttribute("data-qid")); });
    });

    var talkBtn = el("btn-lw-talk-npc");
    if (talkBtn) talkBtn.addEventListener("click", talkToDistrictNpc);
    var castBtn = el("btn-lw-cast");
    if (castBtn) castBtn.addEventListener("click", function () { castFishingLine(false); });
    var reelBtn = el("btn-lw-reel");
    if (reelBtn) reelBtn.addEventListener("click", reelFishingLine);
    var searchBtn = el("btn-lw-search-ground");
    if (searchBtn) searchBtn.addEventListener("click", searchGroundForItems);
    var workBtn = el("btn-lw-work");
    if (workBtn) workBtn.addEventListener("click", doProfessionWork);
    var restBtn = el("btn-lw-rest");
    if (restBtn) restBtn.addEventListener("click", restAtTemple);
  }

  function openWorld() {
    lastTriggerEl = document.activeElement;
    var modal = ensureModal();
    modal.classList.remove("hidden");
    modal.removeAttribute("hidden");
    renderUI();
    var title = el("lw-title");
    if (title) setTimeout(function () { try { title.focus(); } catch (_) {} }, 30);
    speak("เปิดโลกมีชีวิตและวิถีไทยข้ามยุคแล้วครับ ตอนนี้อยู่ที่ " + getCity().name + " บริเวณ " + getDistrict().name, "assertive");
  }

  function closeWorld() {
    clearFishingTimers();
    var modal = el("th-living-world-modal");
    if (modal) {
      modal.classList.add("hidden");
      modal.setAttribute("hidden", "");
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      try { lastTriggerEl.focus(); } catch (_) {}
    }
    speak("ปิดหน้าต่างโลกมีชีวิตกลับสู่หน้าหลักแล้วครับ", "polite");
  }

  function injectEntryButtons() {
    // 1. Add prominent button in #main-menu-root / quick play bar
    var hub = el("btn-quick-homestead");
    if (hub && hub.parentNode && !el("btn-open-living-world")) {
      var b = document.createElement("button");
      b.type = "button";
      b.id = "btn-open-living-world";
      b.className = "btn btn-primary";
      b.style.cssText = "min-height:46px;font-weight:700;";
      b.textContent = "โลกมีชีวิต: เดินเมือง ตกปลา อาชีพ พาหนะ ภารกิจจริง (Alt+J)";
      b.addEventListener("click", openWorld);
      hub.parentNode.insertBefore(b, hub.parentNode.firstChild);
    }
    // 2. Also add to #th-a11y-quick-bar so players can launch it right away from anywhere
    var qbar = el("th-a11y-quick-bar");
    if (qbar && !el("btn-quick-living-world")) {
      var qb = document.createElement("button");
      qb.type = "button";
      qb.id = "btn-quick-living-world";
      qb.className = "btn btn-primary";
      qb.style.cssText = "min-height:44px;font-weight:700;";
      qb.textContent = "โลกมีชีวิตข้ามยุค (Alt+J)";
      qb.addEventListener("click", openWorld);
      qbar.insertBefore(qb, qbar.firstChild);
    }
  }

  function initLivingWorld() {
    loadState();
    injectEntryButtons();
    setTimeout(injectEntryButtons, 600);
    document.addEventListener("keydown", function (ev) {
      if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (String(ev.key || "").toLowerCase() === "j") {
        ev.preventDefault();
        openWorld();
      }
    });
  }

  var api = {
    version: MODULE_VERSION,
    STORAGE_KEY: STORAGE_KEY,
    ERAS: ERAS,
    DISTRICTS: DISTRICTS,
    CLASSES: CLASSES,
    ITEMS: ITEMS,
    VEHICLES: VEHICLES,
    QUEST_DEFS: QUEST_DEFS,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    selectEra: selectEra,
    selectClass: selectClass,
    walkToDistrict: walkToDistrict,
    buyOrEquipVehicle: buyOrEquipVehicle,
    travelToCity: travelToCity,
    buyItem: buyItem,
    sellItem: sellItem,
    useConsumable: useConsumable,
    restAtTemple: restAtTemple,
    doProfessionWork: doProfessionWork,
    castFishingLine: castFishingLine,
    reelFishingLine: reelFishingLine,
    searchGroundForItems: searchGroundForItems,
    pickUpGroundItem: pickUpGroundItem,
    talkToDistrictNpc: talkToDistrictNpc,
    acceptNpcQuest: acceptNpcQuest,
    completeNpcQuest: completeNpcQuest,
    openWorld: openWorld,
    closeWorld: closeWorld
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryLivingWorld = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLivingWorld);
      } else {
        initLivingWorld();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
