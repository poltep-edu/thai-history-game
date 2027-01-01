/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Real-Scale Living Historical World & Interactive RPG)
 * Proportional real-scale city maps (100x100 up to 400x400 across 8 eras / 32 historical cities),
 * closed indoor buildings with real doors (enter/exit), stride speed & vehicle speed multiplier with smart snap-stop,
 * target tracker & compass auto-walk, instant position (R) & status (H), reviewable log history ([ / ]),
 * Thai historical seasonal festival system with daily gifts, smooth mobile performance mode,
 * spatial audio radar & terrain footsteps, real (x,y) ground item pickup,
 * interactive tension & direction fishing, hunger/energy + cooking & crafting,
 * temple merit & historical fortune sticks, companion pet sanctuary,
 * ruins/sunken wreck exploration & mystery chests, 14 era-accurate vehicles,
 * travel weather/disasters & stereo supply defense minigame, collection encyclopedia,
 * 6 social classes with mandatory real equipment, and multi-step NPC quests.
 * 100% original code. 100% blind-accessible (iPhone VoiceOver, Android TalkBack, Windows NVDA, macOS VoiceOver).
 * Syncs automatically via game_online_account.js (STORAGE_KEY: th_living_world_v15_3). Spark free plan (0 THB).
 */
(function () {
  "use strict";

  var MODULE_VERSION = "19.1.0";
  var STORAGE_KEY = "th_living_world_v15_3";

  // 8 Historical Eras & 32 Cities with real-world proportional mapSize (100x100 up to 400x400)
  var ERAS = [
    {
      id: "sukhothai",
      name: "ยุคสุโขทัย (พ.ศ. 1792 - 1981)",
      cities: [
        { id: "skt_capital", name: "เมืองสุโขทัย", mapSize: 140, desc: "ราชธานีแห่งรุ่งอรุณ กำแพงเมือง 3 ชั้น ตลาดปสานคึกคัก (ขนาด 140x140 ก้าว)" },
        { id: "skt_sisatchanalai", name: "เมืองศรีสัชนาลัย", mapSize: 110, desc: "เมืองลูกหลวงริมแม่น้ำยม แหล่งผลิตเครื่องสังคโลก (ขนาด 110x110 ก้าว)" },
        { id: "skt_kamphaengphet", name: "เมืองกำแพงเพชร", mapSize: 100, desc: "เมืองหน้าด่านศิลาแลงแข็งแกร่งฝั่งตะวันตก (ขนาด 100x100 ก้าว)" },
        { id: "skt_songkhwae", name: "เมืองสองแคว (พิษณุโลก)", mapSize: 100, desc: "ชุมทางแม่น้ำน่านและแม่น้ำแควน้อย จุดรวมเสบียง (ขนาด 100x100 ก้าว)" }
      ]
    },
    {
      id: "ayutthaya_early",
      name: "ยุคอยุธยาตอนต้น (พ.ศ. 1893 - 1991)",
      cities: [
        { id: "aye_capital", name: "เกาะเมืองกรุงศรีอยุธยา", mapSize: 160, desc: "ราชธานีเกาะเมืองล้อมด้วยแม่น้ำสามสาย ท่าเรือเริ่มเฟื่องฟู (ขนาด 160x160 ก้าว)" },
        { id: "aye_lavo", name: "เมืองละโว้ (ลพบุรี)", mapSize: 120, desc: "เมืองโบราณสำคัญทางเหนือของกรุง ศูนย์รวมช่างฝีมือ (ขนาด 120x120 ก้าว)" },
        { id: "aye_suphan", name: "เมืองสุพรรณภูมิ (สุพรรณบุรี)", mapSize: 120, desc: "เมืองอู่ข้าวอู่น้ำและกองทัพสำคัญฝั่งตะวันตก (ขนาด 120x120 ก้าว)" },
        { id: "aye_phitsanulok", name: "เมืองพิษณุโลก", mapSize: 120, desc: "หัวเมืองเหนือยุทธศาสตร์เชื่อมต่ออาณาจักรสุโขทัยเดิม (ขนาด 120x120 ก้าว)" }
      ]
    },
    {
      id: "ayutthaya_mid",
      name: "ยุคอยุธยาตอนกลาง (พ.ศ. 1991 - 2231)",
      cities: [
        { id: "aym_bangkaja", name: "ท่าเรือบางกะจะ กรุงศรีอยุธยา", mapSize: 200, desc: "ศูนย์กลางเรือสำเภาและหมู่บ้านพ่อค้าต่างชาติจากทั่วโลก (ขนาด 200x200 ก้าว)" },
        { id: "aym_tenasserim", name: "เมืองตะนาวศรี-มะริด", mapSize: 140, desc: "เมืองท่าฝั่งตะวันตกจุดขนถ่ายสินค้าข้ามอ่าวเบงกอล (ขนาด 140x140 ก้าว)" },
        { id: "aym_nakhon", name: "เมืองนครศรีธรรมราช", mapSize: 150, desc: "หัวเมืองเอกปักษ์ใต้ แหล่งแร่ดีบุก พริกไทย และผ้าทอชั้นดี (ขนาด 150x150 ก้าว)" },
        { id: "aym_songkhwae", name: "เมืองพิษณุโลก (สองแคว)", mapSize: 140, desc: "ราชธานีฝ่ายเหนือ ศูนย์บัญชาการทัพและโรงเรียนช่างศึก (ขนาด 140x140 ก้าว)" }
      ]
    },
    {
      id: "ayutthaya_late",
      name: "ยุคอยุธยาตอนปลาย (พ.ศ. 2231 - 2310)",
      cities: [
        { id: "ayl_paphalueang", name: "ย่านป่าผ้าเหลือง กรุงศรีอยุธยา", mapSize: 240, desc: "มหานครใหญ่แห่งอุษาคเนย์ ย่านการค้าและช่างทองช่างผ้าเลื่องชื่อ (ขนาด 240x240 ก้าว)" },
        { id: "ayl_chanthaburi", name: "เมืองจันทบุรี", mapSize: 150, desc: "เมืองชายทะเลฝั่งตะวันออก อุดมด้วยพลอย เครื่องเทศ และอู่ต่อเรือ (ขนาด 150x150 ก้าว)" },
        { id: "ayl_ratchaburi", name: "เมืองราชบุรี", mapSize: 140, desc: "เมืองด่านสำคัญริมแม่น้ำแม่กลอง แหล่งเครื่องปั้นดินเผา (ขนาด 140x140 ก้าว)" },
        { id: "ayl_korat", name: "เมืองนครราชสีมา", mapSize: 150, desc: "เมืองปราการด่านสำคัญสู่ที่ราบสูงอีสาน เส้นทางเกวียนค้าขาย (ขนาด 150x150 ก้าว)" }
      ]
    },
    {
      id: "thonburi",
      name: "ยุคกรุงธนบุรี (พ.ศ. 2310 - 2325)",
      cities: [
        { id: "thb_capital", name: "กรุงธนบุรี (พระราชวังเดิม)", mapSize: 180, desc: "ราชธานีฝั่งตะวันตกของเจ้าพระยา กำลังฟื้นฟูบ้านเมืองและตลาดพลู (ขนาด 180x180 ก้าว)" },
        { id: "thb_chanthaburi", name: "เมืองจันทบุรี", mapSize: 150, desc: "ฐานที่มั่นรวมพลและอู่ต่อเรือรบสำคัญฝั่งตะวันออก (ขนาด 150x150 ก้าว)" },
        { id: "thb_phitsanulok", name: "เมืองพิษณุโลก", mapSize: 150, desc: "หัวเมืองเหนือที่ร่วมรวบรวมผู้คนและข้าวปลาอาหาร (ขนาด 150x150 ก้าว)" },
        { id: "thb_nakhon", name: "เมืองนครศรีธรรมราช", mapSize: 160, desc: "ศูนย์กลางการค้าและศิลปวิทยาการฝั่งภาคใต้ (ขนาด 160x160 ก้าว)" }
      ]
    },
    {
      id: "rattanakosin_early",
      name: "ยุครัตนโกสินทร์ตอนต้น (รัชกาลที่ 1 - 3)",
      cities: [
        { id: "rte_phranakhon", name: "พระนคร (ท่าเตียน-สำเพ็ง)", mapSize: 260, desc: "ขยายคูเมืองรอบกรุง ย่านเรือสำเภาและตลาดบกคึกคักริมเจ้าพระยา (ขนาด 260x260 ก้าว)" },
        { id: "rte_thonburi", name: "ฝั่งธนบุรี (ตลาดพลู)", mapSize: 180, desc: "ชุมชนสวนผลไม้และลำคลองเชื่อมต่อย่านค้าขายเก่าแก่ (ขนาด 180x180 ก้าว)" },
        { id: "rte_paknam", name: "เมืองสมุทรปราการ (ปากน้ำ)", mapSize: 160, desc: "ป้อมปราการปากอ่าวและท่าเรือประมงทะเล (ขนาด 160x160 ก้าว)" },
        { id: "rte_chiangmai", name: "นครเชียงใหม่", mapSize: 190, desc: "ศูนย์กลางล้านนาที่ฟื้นฟูศิลปหัตถกรรมและการค้าทางบก (ขนาด 190x190 ก้าว)" }
      ]
    },
    {
      id: "rattanakosin_reform",
      name: "ยุครัตนโกสินทร์ปฏิรูป (รัชกาลที่ 4 - 7)",
      cities: [
        { id: "rtr_charoenkrung", name: "พระนคร (ถนนเจริญกรุง-หัวลำโพง)", mapSize: 320, desc: "ถนนสายแรก รถรางไฟฟ้า โรงพิมพ์ และสถานีรถไฟสมัยใหม่ (ขนาด 320x320 ก้าว)" },
        { id: "rtr_nakhonpathom", name: "เมืองนครปฐม", mapSize: 200, desc: "เมืององค์พระปฐมเจดีย์และเส้นทางรถไฟสายใต้ (ขนาด 200x200 ก้าว)" },
        { id: "rtr_ayutthaya_rail", name: "เมืองอยุธยา (สถานีรถไฟสายเหนือ)", mapSize: 210, desc: "เมืองเก่าที่เชื่อมด้วยรถไฟไอน้ำและเรือกลไฟ (ขนาด 210x210 ก้าว)" },
        { id: "rtr_songkhla", name: "เมืองสงขลา", mapSize: 200, desc: "เมืองท่าทะเลสาบและศูนย์กลางการค้าภาคใต้ตอนล่าง (ขนาด 200x200 ก้าว)" }
      ]
    },
    {
      id: "modern",
      name: "ยุคสมัยใหม่และปัจจุบัน",
      cities: [
        { id: "mod_bkk", name: "กรุงเทพมหานคร", mapSize: 400, desc: "มหานครร่วมสมัยขนาดใหญ่ที่สุด เชื่อมด้วยรถไฟฟ้าและเรือด่วน (ขนาด 400x400 ก้าว)" },
        { id: "mod_cnx", name: "จังหวัดเชียงใหม่", mapSize: 280, desc: "เมืองเศรษฐกิจสร้างสรรค์และวัฒนธรรมล้านนาภาคเหนือ (ขนาด 280x280 ก้าว)" },
        { id: "mod_kkc", name: "จังหวัดขอนแก่น", mapSize: 260, desc: "ศูนย์กลางการคมนาคมและการศึกษาภาคอีสาน (ขนาด 260x260 ก้าว)" },
        { id: "mod_hkt", name: "จังหวัดภูเก็ต", mapSize: 250, desc: "เมืองท่าท่องเที่ยวและประมงทะเลอันดามันระดับนานาชาติ (ขนาด 250x250 ก้าว)" }
      ]
    }
  ];

  // Landmarks positioned proportionally (rx, ry in 0..1) inside each city's real mapSize x mapSize
  // hasDoor: true means it is a closed indoor building (walk to door -> press Enter to step inside -> press Exit to step back outside)
  var DISTRICTS = [
    { id: "square", name: "ลานกลางเมือง", rx: 0.50, ry: 0.50, terrain: "stone", hasDoor: false, desc: "ศูนย์รวมชาวบ้าน ป้ายภารกิจ และผู้ใหญ่บ้านประจำเมือง" },
    { id: "market", name: "เรือนตลาดและร้านค้าอุปกรณ์", rx: 0.25, ry: 0.50, terrain: "wood", hasDoor: true, desc: "อาคารตลาดกลาง ร้านแม่ค้าบัว ขายเบ็ด เหยื่อ อุปกรณ์ทุกอาชีพ และหีบปริศนา" },
    { id: "river", name: "ท่าน้ำและริมแม่น้ำ", rx: 0.50, ry: 0.12, terrain: "mud", hasDoor: false, desc: "ริมน้ำไหลเย็น ตกปลาแบบดึงสายคุมแรงตึงและทิศทางปลาจริงได้ที่นี่" },
    { id: "workshop", name: "โรงช่าง โรงตีเหล็ก และครัวไฟ", rx: 0.78, ry: 0.50, terrain: "stone", hasDoor: true, desc: "อาคารย่านช่าง ทำงานอาชีพ ปรุงอาหารจากปลาสด และสร้างเครื่องมือจากวัสดุจริง" },
    { id: "temple", name: "ศาลาวัด ศาลเจ้า และศูนย์เรียนรู้", rx: 0.24, ry: 0.78, terrain: "temple", hasDoor: true, desc: "ศาลาวัดเงียบสงบ พักฟื้นพลังงาน ทำบุญเสริมโชค เสี่ยงเซียมซี และคุยกับปราชญ์" },
    { id: "stable", name: "โรงคอกพาหนะ สถานีเดินทาง และเรือนสัตว์เลี้ยง", rx: 0.50, ry: 0.88, terrain: "dirt", hasDoor: true, desc: "โรงคอกและสถานี ซื้อเปลี่ยนยานพาหนะ ออกเดินทางข้ามเมือง และดูแลสัตว์เลี้ยงคู่ใจ" },
    { id: "wilds", name: "ทุ่งนาและป่าชานเมือง", rx: 0.80, ry: 0.80, terrain: "grass", hasDoor: false, desc: "พื้นที่กว้างชานเมือง เดินเก็บสมุนไพร แร่เหล็ก ไม้ไผ่ และชิ้นส่วนจารึกบนพื้นจริง" },
    { id: "ruins", name: "โบราณสถานและซากเรือล่ม", rx: 0.90, ry: 0.90, terrain: "ruins", hasDoor: true, desc: "ทางเข้าซากโบราณสถานและซากเรือสำเภาล่ม ค้นหาวัตถุโบราณและหีบปริศนา" },
    { id: "bank", name: "ธนาคาร พระคลังหลวง และหอสมุด", rx: 0.76, ry: 0.24, terrain: "stone", hasDoor: true, desc: "อาคารปิดเงียบสงบสำหรับฝากถอนทรัพย์สิน ศึกษาพงศาวดาร และติดต่อราชการ (เปิดทำการ 08:30–16:30 น.)" }
  ];

  // Thai Historical Seasonal Festivals (auto-activated by real calendar month)
  var FESTIVALS = [
    { id: "fest_newyear", name: "เทศกาลตรุษไทยและปีใหม่", months: [1, 12], giftGold: 45, giftItem: "shrimp_bait", giftQty: 2, luck: 3, desc: "รับถุงเงินมงคล 45 เหรียญ เหยื่อกุ้งฝอยสด 2 ชิ้น และพรโชคดี 3 ครั้ง" },
    { id: "fest_songkran", name: "ประเพณีสงกรานต์และรดน้ำดำหัว", months: [3, 4], giftGold: 50, giftItem: "herbal_elixir", giftQty: 1, luck: 4, desc: "รับเงินขวัญถุง 50 เหรียญ ยาต้มสมุนไพรหลวง 1 ขวด และพรโชคดี 4 ครั้ง" },
    { id: "fest_ploughing", name: "พระราชพิธีพืชมงคลแรกนาขวัญ", months: [5, 6], giftGold: 40, giftItem: "rice_seed", giftQty: 3, luck: 3, desc: "รับเมล็ดพันธุ์ข้าวพระราชทาน 3 ถุง เหรียญ 40 และพรโชคดี 3 ครั้ง" },
    { id: "fest_khao_phansa", name: "เทศกาลเข้าพรรษาและแห่เทียน", months: [7, 8, 9], giftGold: 35, giftItem: "wild_herb", giftQty: 2, luck: 5, desc: "รับพรบุญโชคดี 5 ครั้ง สมุนไพรป่า 2 ชิ้น และเหรียญ 35" },
    { id: "fest_loy_krathong", name: "ประเพณีลอยกระทงและจองเปรียง", months: [10, 11], giftGold: 55, giftItem: "mystery_chest", giftQty: 1, luck: 4, desc: "รับหีบปริศนาโบราณ 1 หีบ เหรียญ 55 และพรโชคดี 4 ครั้ง" }
  ];

  var STRIDE_MODES = [
    { id: "walk", name: "เดินปกติ (ทีละ 1 ก้าว)", baseSteps: 1 },
    { id: "brisk", name: "เดินเร็ว (ทีละ 5 ก้าว)", baseSteps: 5 },
    { id: "dash", name: "วิ่ง / เร่งพาหนะ (10 ก้าว + โบนัสพาหนะ)", baseSteps: 10 }
  ];

  var CLASSES = [
    { id: "farmer", name: "ไพร่ชาวนา / เกษตรกร", reqItems: ["iron_hoe", "rice_seed"], workName: "ทำนาและเก็บเกี่ยวพืชผล", rewardGold: 38, rewardXp: 24, produceItem: "rice_sack", desc: "เพาะปลูกและผลิตเสบียงหลักของเมือง ต้องมีจอบเหล็กและเมล็ดพันธุ์ข้าว" },
    { id: "fisher", name: "ชาวประมงพื้นบ้าน", reqItems: ["bamboo_rod", "earthworm_bait"], workName: "ออกเรือหาปลาและวางไซ", rewardGold: 35, rewardXp: 22, produceItem: "fish_tapian", desc: "เชี่ยวชาญการตกปลาและหาสัตว์น้ำ โอกาสได้ปลาตัวใหญ่สูงขึ้น" },
    { id: "merchant", name: "พ่อค้าวาณิช / ผู้ประกอบการ", reqItems: ["balance_scale", "trade_ledger"], workName: "ชั่งตวงและเจรจาค้าขาย", rewardGold: 48, rewardXp: 25, produceItem: "silk_bolt", desc: "ซื้อขายแลกเปลี่ยนสินค้าข้ามเมือง ขายของได้ราคาดีขึ้น 20%" },
    { id: "artisan", name: "ช่างฝีมือ / ช่างหลวง", reqItems: ["smith_hammer", "iron_ore"], workName: "ตีเครื่องมือและปั้นเครื่องเคลือบ", rewardGold: 46, rewardXp: 28, produceItem: "crafted_tool", desc: "สร้างเครื่องมือและงานศิลปะประจำยุค ต้องมีค้อนช่างและแร่เหล็ก" },
    { id: "soldier", name: "ทหารนักรบ / ผู้พิทักษ์เมือง", reqItems: ["era_weapon", "herb_balm"], workName: "ลาดตระเวนคุ้มกันเส้นทางค้าขาย", rewardGold: 44, rewardXp: 28, produceItem: "patrol_token", desc: "ปกป้องเมืองและขบวนสินค้า ได้เปรียบในมินิเกมป้องกันเสบียง" },
    { id: "scholar", name: "ขุนนาง / ปราชญ์ / หมอหลวง", reqItems: ["khoy_book", "mortar_pestle"], workName: "บันทึกพงศาวดารและปรุงยาหลวง", rewardGold: 50, rewardXp: 32, produceItem: "herbal_elixir", desc: "ดูแลความรู้ การปกครอง และการแพทย์ ต้องมีสมุดข่อยและโกร่งบดยา" }
  ];

  var ITEMS = {
    bamboo_rod: { id: "bamboo_rod", name: "เบ็ดไม้ไผ่", cat: "fishing", price: 25, sell: 12, durability: 14, bonus: 0, pullPower: 3, desc: "เบ็ดตกปลาพื้นฐานสำหรับจับปลาริมฝั่ง" },
    rattan_rod: { id: "rattan_rod", name: "เบ็ดหวายถักอย่างดี", cat: "fishing", price: 75, sell: 38, durability: 26, bonus: 15, pullPower: 4, desc: "เบ็ดเหนียวทน ดึงปลาแรงขึ้นและเพิ่มโอกาสจับปลาตัวใหญ่" },
    steel_rod: { id: "steel_rod", name: "เบ็ดเหล็กกล้า/คาร์บอน", cat: "fishing", price: 150, sell: 75, durability: 42, bonus: 30, pullPower: 5, desc: "เบ็ดระดับสูง คุมแรงตึงง่ายและตกปลาหายากได้ดีเยี่ยม" },
    earthworm_bait: { id: "earthworm_bait", name: "เหยื่อไส้เดือนดิน", cat: "bait", price: 8, sell: 3, consumable: true, bonus: 0, desc: "เหยื่อตกปลาพื้นฐาน ใช้ 1 ชิ้นต่อการหย่อนเบ็ด 1 ครั้ง" },
    rice_bait: { id: "rice_bait", name: "เหยื่อข้าวสุกปั้น", cat: "bait", price: 14, sell: 6, consumable: true, bonus: 12, desc: "เหยื่อหอมดึงดูดปลาตะเพียนและปลากราย" },
    shrimp_bait: { id: "shrimp_bait", name: "เหยื่อกุ้งฝอยสด", cat: "bait", price: 24, sell: 10, consumable: true, bonus: 26, desc: "เหยื่อชั้นเลิศ เพิ่มโอกาสเจอปลาช่อน ปลาเทพา และปลาบึกยักษ์" },

    iron_hoe: { id: "iron_hoe", name: "จอบเหล็กทำนา", cat: "tool", price: 35, sell: 16, desc: "อุปกรณ์บังคับสำหรับอาชีพชาวนา/เกษตรกร" },
    rice_seed: { id: "rice_seed", name: "เมล็ดพันธุ์ข้าวไทย", cat: "material", price: 12, sell: 5, consumable: true, desc: "ใช้เพาะปลูกในอาชีพชาวนาหรือหมักเหยื่อ" },
    balance_scale: { id: "balance_scale", name: "ตาชั่งคันชั่ง", cat: "tool", price: 45, sell: 20, desc: "อุปกรณ์บังคับสำหรับอาชีพพ่อค้าวาณิช" },
    trade_ledger: { id: "trade_ledger", name: "สมุดบัญชีและใบเบิกทาง", cat: "tool", price: 30, sell: 14, desc: "เอกสารสำคัญสำหรับค้าขายข้ามเมือง" },
    smith_hammer: { id: "smith_hammer", name: "ค้อนช่างฝีมือ", cat: "tool", price: 50, sell: 24, desc: "อุปกรณ์บังคับสำหรับอาชีพช่างตีเหล็กและช่างหลวง" },
    era_weapon: { id: "era_weapon", name: "อาวุธประจำยุค (ดาบ/ปืนตามสมัย)", cat: "tool", price: 65, sell: 30, desc: "อุปกรณ์บังคับสำหรับทหารและผู้พิทักษ์เมือง" },
    herb_balm: { id: "herb_balm", name: "ยาสมุนไพรห้ามเลือด", cat: "consumable", price: 18, sell: 8, consumable: true, energyRestore: 30, hungerRestore: 5, desc: "ฟื้นฟูพลังงาน 30 หน่วย และใช้ปฏิบัติหน้าที่ทหาร" },
    khoy_book: { id: "khoy_book", name: "สมุดข่อยและเครื่องเขียน", cat: "tool", price: 45, sell: 20, desc: "อุปกรณ์บังคับสำหรับปราชญ์ ขุนนาง และครู" },
    mortar_pestle: { id: "mortar_pestle", name: "โกร่งบดยาสมุนไพร", cat: "tool", price: 40, sell: 18, desc: "ใช้ปรุงยาหลวงและงานวิจัย" },

    fish_tapian: { id: "fish_tapian", name: "ปลาตะเพียนสด", cat: "fish", price: 22, sell: 18, energyRestore: 15, hungerRestore: 22, minKg: 0.5, maxKg: 2.2, diff: 1, desc: "ปลาน้ำจืดยอดนิยม ย่างเกลือ ขายตลาด หรือส่งภารกิจได้" },
    fish_chon: { id: "fish_chon", name: "ปลาช่อนนาตัวโต", cat: "fish", price: 38, sell: 32, energyRestore: 22, hungerRestore: 30, minKg: 1.0, maxKg: 4.5, diff: 2, desc: "ปลาเนื้อแน่นราคาดี ใช้ทำต้มยำสมุนไพรได้" },
    fish_krai: { id: "fish_krai", name: "ปลากรายแม่น้ำ", cat: "fish", price: 55, sell: 46, energyRestore: 28, hungerRestore: 35, minKg: 1.8, maxKg: 7.5, diff: 3, desc: "ปลาหายากเนื้ออร่อย แรงดึงสูง" },
    fish_kapong: { id: "fish_kapong", name: "ปลากะพงขาวปากน้ำ", cat: "fish", price: 68, sell: 58, energyRestore: 30, hungerRestore: 38, minKg: 2.5, maxKg: 11.0, diff: 3, desc: "ปลาสองน้ำรสเลิศ พบบ่อยเมื่อใช้เหยื่อดี" },
    fish_thepha: { id: "fish_thepha", name: "ปลาเทพาเจ้าพระยา", cat: "fish", price: 90, sell: 76, energyRestore: 35, hungerRestore: 42, minKg: 4.0, maxKg: 18.0, diff: 4, desc: "ปลาลุ่มน้ำเจ้าพระยาหายาก แรงสู้เบ็ดดุดัน" },
    fish_buek: { id: "fish_buek", name: "ปลาบึกยักษ์ลุ่มน้ำ", cat: "fish", price: 130, sell: 110, energyRestore: 45, hungerRestore: 50, minKg: 12.0, maxKg: 48.0, diff: 5, desc: "ปลาหายากระดับตำนาน ขายได้ราคาสูงมาก" },

    grilled_tapian: { id: "grilled_tapian", name: "ปลาตะเพียนย่างเกลือ", cat: "consumable", price: 36, sell: 30, consumable: true, energyRestore: 28, hungerRestore: 48, desc: "อาหารปรุงสุกหอมกรุ่น ฟื้นความอิ่ม 48 และพลังงาน 28" },
    tom_yum_chon: { id: "tom_yum_chon", name: "ต้มยำปลาช่อนสมุนไพร", cat: "consumable", price: 78, sell: 65, consumable: true, energyRestore: 52, hungerRestore: 78, desc: "อาหารไทยรสเด็ด ฟื้นความอิ่ม 78 และพลังงาน 52" },
    herbal_elixir: { id: "herbal_elixir", name: "ยาต้มสมุนไพรหลวง", cat: "consumable", price: 52, sell: 40, consumable: true, energyRestore: 55, hungerRestore: 20, desc: "ฟื้นฟูพลังงาน 55 หน่วย ลดความหิว 20 หน่วย และช่วยคลายอาการเหนื่อยแดด" },
    drinking_water: { id: "drinking_water", name: "น้ำดื่มสะอาด", cat: "consumable", price: 10, sell: 4, consumable: true, energyRestore: 15, hungerRestore: 5, curesWeather: "water", desc: "น้ำดื่มเย็นสะอาด ฟื้นพลังงาน 15 หน่วย และหายจากอาการเหนื่อยแดดได้ทันที" },
    thai_umbrella: { id: "thai_umbrella", name: "ร่มกระดาษสาและร่มกันแดดฝน", cat: "consumable", price: 35, sell: 16, consumable: false, energyRestore: 5, curesWeather: "umbrella", desc: "พกติดตัวช่วยกันแดดและฝนกลางแจ้ง หรือกดใช้เพื่อคลายอาการตัวเปียกและเหนื่อยแดดทันที" },
    food_thong_yip: { id: "food_thong_yip", name: "ทองหยิบและฝอยทอง", cat: "consumable", price: 30, sell: 18, consumable: true, energyRestore: 32, hungerRestore: 28, desc: "ขนมมงคลอิทธิพลโปรตุเกสสมัยอยุธยา ฟื้นพลังงาน 32 ความอิ่ม 28 และปลดล็อกความรู้พหุวัฒนธรรม" },
    food_khao_mok: { id: "food_khao_mok", name: "ข้าวหมกไก่และแกงมัสมั่น", cat: "consumable", price: 45, sell: 28, consumable: true, energyRestore: 48, hungerRestore: 65, desc: "อาหารเครื่องเทศอิทธิพลเปอร์เซีย–มุสลิม ฟื้นพลังงาน 48 ความอิ่ม 65 และปลดล็อกความรู้พหุวัฒนธรรม" },
    food_noodle_dimsum: { id: "food_noodle_dimsum", name: "ก๋วยเตี๋ยวและติ่มซำ", cat: "consumable", price: 35, sell: 20, consumable: true, energyRestore: 40, hungerRestore: 58, curesWeather: "shelter", desc: "อาหารไทย–จีนน้ำซุปร้อน ฟื้นพลังงาน 40 ความอิ่ม 58 คลายหนาว/ตัวเปียก และปลดล็อกความรู้" },
    food_khao_soi: { id: "food_khao_soi", name: "ข้าวซอยภาคเหนือ", cat: "consumable", price: 42, sell: 25, consumable: true, energyRestore: 46, hungerRestore: 62, curesWeather: "shelter", desc: "อาหารล้านนา–จีนยูนนานภาคเหนือ ฟื้นพลังงาน 46 ความอิ่ม 62 และปลดล็อกความรู้ภูมิภาค" },
    food_somtam_laab: { id: "food_somtam_laab", name: "ส้มตำและลาบอีสาน", cat: "consumable", price: 32, sell: 18, consumable: true, energyRestore: 38, hungerRestore: 54, curesWeather: "water", desc: "ภูมิปัญญาอาหารภาคอีสานรสจัดจ้าน ฟื้นพลังงาน 38 ความอิ่ม 54 คลายเหนื่อยแดด และปลดล็อกความรู้" },
    food_kaengsom_padthai: { id: "food_kaengsom_padthai", name: "แกงส้มและผัดไทย", cat: "consumable", price: 38, sell: 22, consumable: true, energyRestore: 44, hungerRestore: 60, curesWeather: "water", desc: "อาหารภาคกลางและร่วมสมัยไทย ฟื้นพลังงาน 44 ความอิ่ม 60 และปลดล็อกความรู้ประวัติศาสตร์" },
    food_taipla_khaoyam: { id: "food_taipla_khaoyam", name: "แกงไตปลาและข้าวยำปักษ์ใต้", cat: "consumable", price: 40, sell: 24, consumable: true, energyRestore: 45, hungerRestore: 60, curesWeather: "shelter", desc: "อาหารสมุนไพรและท้องทะเลภาคใต้ ฟื้นพลังงาน 45 ความอิ่ม 60 คลายเปียกฝน และปลดล็อกความรู้" },

    wild_herb: { id: "wild_herb", name: "สมุนไพรป่าหายาก", cat: "material", price: 20, sell: 15, desc: "เก็บได้จากการเดินสำรวจพื้นป่าชานเมือง ใช้ปรุงอาหารและยา" },
    iron_ore: { id: "iron_ore", name: "ก้อนแร่เหล็กดิบ", cat: "material", price: 24, sell: 16, desc: "เก็บได้จากชานเมืองหรือซื้อที่ตลาด ใช้ตีเครื่องมือ" },
    bamboo_stalk: { id: "bamboo_stalk", name: "ลำไม้ไผ่ตรง", cat: "material", price: 15, sell: 10, desc: "เก็บได้จากป่าชานเมือง ใช้เหลาเบ็ดและด้ามจอบ" },
    ancient_shard: { id: "ancient_shard", name: "ชิ้นส่วนจารึกและหลักฐานโบราณ", cat: "quest", price: 40, sell: 28, desc: "หลักฐานทางประวัติศาสตร์ที่พบระหว่างเดินสำรวจ" },
    rice_sack: { id: "rice_sack", name: "กระสอบข้าวสารใหม่", cat: "goods", price: 32, sell: 26, desc: "ผลผลิตจากอาชีพชาวนา ใช้ขายหรือเลี้ยงสัตว์เลี้ยง" },
    silk_bolt: { id: "silk_bolt", name: "พับผ้าไหมทอมือ", cat: "goods", price: 55, sell: 45, desc: "สินค้าค้าขายชั้นดี" },
    crafted_tool: { id: "crafted_tool", name: "เครื่องมือช่างชั้นเยี่ยม", cat: "goods", price: 60, sell: 48, desc: "ผลงานจากโรงตีเหล็ก" },
    patrol_token: { id: "patrol_token", name: "ตราเบิกทางลาดตระเวน", cat: "goods", price: 45, sell: 35, desc: "หลักฐานการคุ้มกันเมืองและขบวนเสบียง" },
    mystery_chest: { id: "mystery_chest", name: "หีบปริศนาโบราณ", cat: "special", price: 65, sell: 30, desc: "หีบปิดผนึกจากซากโบราณหรือตลาด เปิดลุ้นของหายากและสมบัติ" },

    relic_sukhothai_celadon: { id: "relic_sukhothai_celadon", name: "ถ้วยสังคโลกลายปลาสุโขทัย", cat: "relic", price: 120, sell: 95, desc: "เครื่องถ้วยโบราณสมบูรณ์จากซากเตาเผาและเรือสำเภา" },
    relic_ayutthaya_coin: { id: "relic_ayutthaya_coin", name: "เงินพดด้วงตราครุฑโบราณ", cat: "relic", price: 135, sell: 108, desc: "เงินตราประวัติศาสตร์หายากจากท้องพระคลังเก่า" },
    relic_royal_seal: { id: "relic_royal_seal", name: "ตราประทับใบเบิกทางสำเภาหลวง", cat: "relic", price: 150, sell: 120, desc: "ตราการค้าข้ามมหาสมุทรที่จมไปพร้อมซากเรือ" },
    relic_sunken_porcelain: { id: "relic_sunken_porcelain", name: "โถลายครามจากซากเรืออ่าวไทย", cat: "relic", price: 165, sell: 132, desc: "เครื่องกระเบื้องหายากที่กู้ขึ้นมาจากซากเรือล่ม" }
  };

  var FISH_SPECIES = ["fish_tapian", "fish_chon", "fish_krai", "fish_kapong", "fish_thepha", "fish_buek"];
  var RELIC_IDS = ["relic_sukhothai_celadon", "relic_ayutthaya_coin", "relic_royal_seal", "relic_sunken_porcelain"];

  var RECIPES = [
    { id: "cook_grilled_tapian", name: "ย่างปลาตะเพียนเกลือ", type: "cook", ingredients: { fish_tapian: 1 }, outputItem: "grilled_tapian", outputQty: 1, energyCost: 4, xp: 14, desc: "ใช้ปลาตะเพียนสด 1 ตัว ย่างสุกหอมฟื้นความอิ่มสูง" },
    { id: "cook_tom_yum_chon", name: "ต้มยำปลาช่อนสมุนไพร", type: "cook", ingredients: { fish_chon: 1, wild_herb: 1 }, outputItem: "tom_yum_chon", outputQty: 1, energyCost: 6, xp: 24, desc: "ใช้ปลาช่อนนา 1 ตัว และสมุนไพรป่า 1 ชิ้น ฟื้นอิ่มและแรงมหาศาล" },
    { id: "craft_bamboo_rod", name: "เหลาเบ็ดไม้ไผ่เอง", type: "craft", ingredients: { bamboo_stalk: 2 }, outputItem: "bamboo_rod", outputQty: 1, energyCost: 6, xp: 18, desc: "ใช้ลำไม้ไผ่ตรง 2 ลำ เหลาเป็นเบ็ดไม้ไผ่พร้อมใช้" },
    { id: "craft_rattan_rod", name: "ถักเบ็ดหวายอย่างดี", type: "craft", ingredients: { bamboo_rod: 1, bamboo_stalk: 2, iron_ore: 1 }, outputItem: "rattan_rod", outputQty: 1, energyCost: 8, xp: 30, desc: "อัปเกรดเบ็ดไม้ไผ่ด้วยไม้ไผ่ 2 และแร่เหล็ก 1" },
    { id: "forge_iron_hoe", name: "ตีจอบเหล็กทำนา", type: "craft", ingredients: { iron_ore: 2, bamboo_stalk: 1 }, outputItem: "iron_hoe", outputQty: 1, energyCost: 8, xp: 26, desc: "ใช้แร่เหล็กดิบ 2 ก้อน และลำไม้ไผ่ 1 ลำ ตีเป็นจอบเหล็ก" },
    { id: "brew_royal_elixir", name: "ปรุงยาต้มสมุนไพรหลวง", type: "cook", ingredients: { wild_herb: 2 }, outputItem: "herbal_elixir", outputQty: 1, energyCost: 5, xp: 22, desc: "ใช้สมุนไพรป่า 2 ชิ้น เคี่ยวเป็นยาฟื้นพลังงาน 55 หน่วย" },
    { id: "craft_shrimp_bait", name: "หมักเหยื่อชั้นเลิศ (ได้ 2 ชิ้น)", type: "craft", ingredients: { rice_seed: 1, wild_herb: 1 }, outputItem: "shrimp_bait", outputQty: 2, energyCost: 4, xp: 16, desc: "ใช้เมล็ดพันธุ์ข้าว 1 และสมุนไพรป่า 1 ได้เหยื่อกุ้งฝอยสด 2 ชิ้น" }
  ];

  var FORTUNES = [
    { id: "f1", title: "ใบที่ 1: น้ำขึ้นให้รีบตัก", text: "สมัยพ่อขุนรามคำแหงบ้านเมืองอุดมสมบูรณ์ ในน้ำมีปลาในนามีข้าว วันนี้โชคด้านการหาปลาและค้าขายเปิดกว้าง", effect: "luck", value: 4, bonusGold: 15 },
    { id: "f2", title: "ใบที่ 2: สำเภาทองเข้าท่า", text: "เรือสินค้าต่างแดนเทียบท่าบางกะจะ โชคลาภด้านทรัพย์สินกำลังไหลมาเทมา", effect: "gold", value: 40, bonusGold: 40 },
    { id: "f3", title: "ใบที่ 3: ปัญญาเป็นแสงสว่าง", text: "การบันทึกสมุดข่อยและเรียนรู้ประวัติศาสตร์ช่วยนำทางชีวิต รับค่าประสบการณ์พิเศษ", effect: "xp", value: 35, bonusGold: 10 },
    { id: "f4", title: "ใบที่ 4: ร่มโพธิ์ร่มไทร", text: "จิตใจสงบเย็น พลังกายฟื้นคืนเต็มเปี่ยม พร้อมเดินสำรวจทุกหัวเมือง", effect: "energy", value: 100, bonusGold: 0 },
    { id: "f5", title: "ใบที่ 5: เหยื่อดีปลากินเบ็ด", text: "ชาวประมงใจเย็นย่อมได้ปลาใหญ่ วัดมอบเหยื่อตกปลาชั้นดีเป็นของขวัญ", effect: "bait", value: 2, bonusGold: 0 },
    { id: "f6", title: "ใบที่ 6: เส้นทางไกลต้องระวังภัย", text: "การเดินทางข้ามหัวเมืองอาจเจอพายุหรือโจรป่า จงเตรียมเสบียงและสติให้พร้อม", effect: "luck", value: 2, bonusGold: 12 },
    { id: "f7", title: "ใบที่ 7: ช่างฝีมือไม่อดตาย", text: "มีวิชาและเครื่องมือติดตัวย่อมสร้างตัวได้ทุกยุคสมัย รับแร่เหล็กและไม้ไผ่เสริมทุน", effect: "mats", value: 1, bonusGold: 0 },
    { id: "f8", title: "ใบที่ 8: มหาโชคแห่งแผ่นดิน", text: "ดวงชะตารุ่งโรจน์ดุจราชธานียามสงบสุข รับทั้งโชคลาภและพลังเสริมความโชคดี", effect: "jackpot", value: 5, bonusGold: 55 }
  ];

  var PETS = [
    { id: "thai_cat", name: "แมววิเชียรมาศ", price: 45, food: "fish_tapian", desc: "แมวมงคลโบราณ ชอบกินปลา ช่วยหาเหยื่อตกปลาและเหรียญตกหล่น", foragePool: ["earthworm_bait", "rice_bait", "shrimp_bait"] },
    { id: "thai_dog", name: "สุนัขไทยหลังอาน", price: 55, food: "fish_tapian", desc: "คู่หูเฝ้าเรือนซื่อสัตย์ ช่วยดมกลิ่นหาสมุนไพรป่าและไม้ไผ่", foragePool: ["wild_herb", "bamboo_stalk", "iron_ore"] },
    { id: "thai_myna", name: "นกขุนทอง", price: 50, food: "rice_sack", desc: "นกแสนรู้ช่างเจรจา ชอบคาบชิ้นส่วนจารึกและเบาะแสสมบัติกลับมาฝาก", foragePool: ["ancient_shard", "wild_herb", "earthworm_bait"] }
  ];

  var VEHICLES = [
    { id: "foot", name: "เดินเท้า", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early", "rattanakosin_reform", "modern"], price: 0, energyCost: 14, strideBonus: 0, speedLabel: "ช้า (ใช้แรง 14)", sfx: "foot", desc: "เดินทางด้วยสองเท้า ฟรีทุกยุค" },
    { id: "ox_cart", name: "เกวียนเทียมวัว", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 80, energyCost: 9, strideBonus: 2, speedLabel: "ปานกลาง (ใช้แรง 9 | วิ่ง +2 ก้าว)", sfx: "cart", desc: "พาหนะบรรทุกของทางบกคู่สังคมไทยโบราณ" },
    { id: "buffalo_cart", name: "เกวียนเทียมควาย", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 95, energyCost: 8, strideBonus: 2, speedLabel: "ทนทานลุยโคลน (ใช้แรง 8 | วิ่ง +2 ก้าว)", sfx: "cart", desc: "ลุยทุ่งนาและทางดินชื้นได้ดีเยี่ยม" },
    { id: "rowboat", name: "เรือขุด / เรือพาย", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 70, energyCost: 8, strideBonus: 3, speedLabel: "ล่องน้ำคล่องตัว (ใช้แรง 8 | วิ่ง +3 ก้าว)", sfx: "boat", desc: "ลัดเลาะตามแม่น้ำลำคลองได้รวดเร็ว กันภัยน้ำหลากได้ดี" },
    { id: "horse", name: "ม้าเร็ว / ม้าศึก", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early", "rattanakosin_reform"], price: 160, energyCost: 5, strideBonus: 6, speedLabel: "เร็วมาก (ใช้แรง 5 | วิ่ง +6 ก้าว)", sfx: "horse", desc: "เดินทางข้ามหัวเมืองได้ไวและประหยัดแรง" },
    { id: "elephant", name: "ช้างทรง / ช้างพาหนะ", eras: ["sukhothai", "ayutthaya_early", "ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 240, energyCost: 4, strideBonus: 5, speedLabel: "สง่างามและบรรทุกหนัก (ใช้แรง 4 | วิ่ง +5 ก้าว)", sfx: "elephant", desc: "พาหนะชั้นสูง ลุยพายุป่าเขาและขนเสบียงได้มหาศาล" },
    { id: "junk_ship", name: "เรือสำเภาค้าขาย", eras: ["ayutthaya_mid", "ayutthaya_late", "thonburi", "rattanakosin_early"], price: 220, energyCost: 4, strideBonus: 6, speedLabel: "เดินทะเลและแม่น้ำใหญ่ (ใช้แรง 4 | วิ่ง +6 ก้าว)", sfx: "boat", desc: "เรือใบขนาดใหญ่สำหรับพ่อค้าข้ามเมืองท่า" },
    { id: "steamship", name: "เรือกลไฟ", eras: ["rattanakosin_reform"], price: 180, energyCost: 4, strideBonus: 8, speedLabel: "เร็วสม่ำเสมอ (ใช้แรง 4 | วิ่ง +8 ก้าว)", sfx: "train", desc: "เรือขับเคลื่อนด้วยไอน้ำแห่งยุคปฏิรูป" },
    { id: "tram_carriage", name: "รถม้าและรถรางไฟฟ้า", eras: ["rattanakosin_reform"], price: 140, energyCost: 5, strideBonus: 8, speedLabel: "คล่องตัวในพระนคร (ใช้แรง 5 | วิ่ง +8 ก้าว)", sfx: "cart", desc: "พาหนะประจำถนนเจริญกรุงและย่านการค้ายุคปฏิรูป" },
    { id: "steam_train", name: "รถไฟไอน้ำหลวง", eras: ["rattanakosin_reform"], price: 260, energyCost: 2, strideBonus: 12, speedLabel: "ด่วนพิเศษข้ามเมือง (ใช้แรง 2 | วิ่ง +12 ก้าว)", sfx: "train", desc: "ย่อระยะทางข้ามหัวเมืองจากหลายวันเหลือเพียงไม่กี่ชั่วโมง" },
    { id: "bicycle", name: "รถจักรยาน", eras: ["rattanakosin_reform", "modern"], price: 65, energyCost: 7, strideBonus: 5, speedLabel: "คล่องตัวประหยัด (ใช้แรง 7 | วิ่ง +5 ก้าว)", sfx: "cart", desc: "ปั่นเดินทางในเมืองและชานเมืองได้สะดวก" },
    { id: "motorcycle", name: "รถจักรยานยนต์", eras: ["modern"], price: 150, energyCost: 4, strideBonus: 10, speedLabel: "คล่องตัวสูง (ใช้แรง 4 | วิ่ง +10 ก้าว)", sfx: "car", desc: "ซอกแซกเดินทางในเมืองสมัยใหม่ได้รวดเร็ว" },
    { id: "car", name: "รถยนต์", eras: ["rattanakosin_reform", "modern"], price: 260, energyCost: 3, strideBonus: 12, speedLabel: "สะดวกสบายข้ามจังหวัด (ใช้แรง 3 | วิ่ง +12 ก้าว)", sfx: "car", desc: "เดินทางไกลได้รวดเร็วและบรรทุกของได้มาก" },
    { id: "electric_train", name: "รถไฟฟ้า / รถไฟความเร็วสูง", eras: ["modern"], price: 320, energyCost: 1, strideBonus: 15, speedLabel: "เร็วที่สุด (ใช้แรง 1 | วิ่ง +15 ก้าว)", sfx: "train", desc: "ระบบรางสมัยใหม่ เชื่อมต่อเมืองหลักแทบไม่เสียแรง" }
  ];

  var NPCS = {
    square: {
      id: "npc_headman",
      name: "ผู้ใหญ่บ้าน/นายด่านประจำเมือง",
      greeting: "ยินดีต้อนรับสู่เมืองของเรา! เมืองยุคนี้กว้างใหญ่ ลองปรับความเร็วการเดิน (F9) หรือล็อกเป้าเข็มทิศ (Shift+N) แล้วเดินสำรวจให้ทั่วเมืองนะ",
      questId: "q_herb_delivery"
    },
    market: {
      id: "npc_bua",
      name: "แม่ค้าบัว (ร้านตลาดกลาง)",
      greeting: "ยินดีต้อนรับเข้าสู่เรือนตลาดกลางจ้ะ! ร้านเรามีเบ็ดตกปลา เหยื่อ เครื่องมือทุกอาชีพ และหีบปริศนา ถ้าตกปลาสดจากท่าน้ำมาได้ แม่ค้ารับซื้อให้ราคาดีเลย",
      questId: "q_fresh_fish"
    },
    workshop: {
      id: "npc_man",
      name: "ช่างมั่น (หัวหน้าโรงช่าง)",
      greeting: "เข้ามาในโรงตีเหล็กและครัวไฟแล้ว! เก็บแร่เหล็ก ไม้ไผ่ หรือปลาสดมาตีเครื่องมือและทำอาหารกันได้เลย",
      questId: "q_iron_gather"
    },
    temple: {
      id: "npc_sage",
      name: "ปราชญ์ประจำเมือง",
      greeting: "ขอความสวัสดีจงมีแก่ท่านภายในศาลาวัด พักดื่มน้ำ ทำบุญ เสี่ยงเซียมซีประวัติศาสตร์ และนำชิ้นส่วนจารึกโบราณมามอบที่นี่ได้เสมอ",
      questId: "q_ancient_shard"
    }
  };

  var QUEST_DEFS = {
    q_fresh_fish: {
      id: "q_fresh_fish",
      title: "ภารกิจแม่ค้าบัว: ตกปลาสดจากท่าน้ำมาส่งที่เรือนตลาด",
      giverDistrict: "market",
      giverName: "แม่ค้าบัว",
      targetDistrict: "river",
      needItem: "fish_tapian",
      needQty: 1,
      stepText: "1) เข้าเรือนตลาดซื้อเบ็ดและเหยื่อ 2) เดินไปท่าน้ำแล้วตกปลาตะเพียนสดอย่างน้อย 1 ตัว 3) เดินกลับมาเข้าเรือนตลาดส่งมอบให้แม่ค้าบัว",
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
      stepText: "1) ใช้เรดาร์เสียง (S) หรือล็อกเป้าของใกล้สุด (Shift+A) 2) เดินไปเหยียบพิกัดสมุนไพรป่าแล้วกดหยิบใส่กระเป๋า 3) เดินกลับมาส่งที่ลานกลางเมือง",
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
      stepText: "1) เดินไปแถวป่าชานเมืองหาแร่เหล็กดิบบนพื้น 2) หยิบใส่กระเป๋า 3) เดินกลับมาเข้าโรงช่างส่งให้ช่างมั่น",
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
      stepText: "1) เดินสำรวจป่าชานเมืองหรือเข้าซากโบราณสถาน 2) หยิบชิ้นส่วนจารึกโบราณใส่กระเป๋า 3) เดินกลับมาเข้าศาลาวัดส่งให้ปราชญ์",
      rewardGold: 95,
      rewardXp: 60
    }
  };

  var state = {
    eraId: "sukhothai",
    cityId: "skt_capital",
    districtId: "square",
    posX: 70,
    posY: 70,
    indoorRoom: null, // null = outdoor city map, or landmark id (market/workshop/temple/stable/ruins)
    strideMode: "walk", // walk (1) | brisk (5) | dash (10 + vehicle bonus)
    trackedTarget: null, // { type: "landmark"|"item", id, name, x, y }
    smoothMode: true,
    lastFestivalClaimDay: "",
    classId: "fisher",
    gold: 120,
    xp: 0,
    level: 1,
    energy: 100,
    maxEnergy: 100,
    hunger: 100,
    maxHunger: 100,
    luckCharges: 0,
    vehicleId: "foot",
    ownedVehicles: ["foot"],
    inventory: {
      bamboo_rod: 1,
      earthworm_bait: 4,
      herb_balm: 1
    },
    rodDurability: 14,
    activeQuests: [],
    completedQuests: [],
    groundItems: [],
    pet: { id: null, affection: 0, fedToday: 0 },
    encyclopedia: {
      fish: {},
      cities: { skt_capital: true },
      recipes: {},
      relics: {},
      fortunes: {}
    },
    fishing: {
      phase: "idle",
      rodId: "bamboo_rod",
      baitId: "earthworm_bait",
      fishId: null,
      fishName: "",
      weightKg: 0,
      distance: 0,
      tension: 35,
      swimDir: "center",
      timerId: null
    },
    defense: {
      active: false,
      targetCityId: null,
      wave: 0,
      totalWaves: 3,
      hitsBlocked: 0,
      incomingDir: "center",
      threatName: ""
    },
    activeTab: "map",
    logHistory: [],
    logCursor: -1,
    lastLog: "คุณยืนอยู่ที่ลานกลางเมืองสุโขทัย (ขนาด 140x140 ก้าว พิกัด 70, 70) กดลูกศรเดินจริง, F9 ปรับความเร็ว, S เรดาร์เสียง, R เช็กพิกัด, N นำทาง"
  };

  var modalEl = null;
  var audioCtx = null;
  var lastFootstepTs = 0;

  function safeStorageGet(k) {
    try { return (typeof localStorage !== "undefined") ? localStorage.getItem(k) : null; } catch (_) { return null; }
  }
  function safeStorageSet(k, v) {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(k, v); } catch (_) {}
  }

  function getTodayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function getActiveFestival() {
    var m = (new Date()).getMonth() + 1;
    for (var i = 0; i < FESTIVALS.length; i++) {
      if (FESTIVALS[i].months.indexOf(m) !== -1) return FESTIVALS[i];
    }
    return FESTIVALS[0];
  }

  function getEra(eraId) {
    for (var i = 0; i < ERAS.length; i++) {
      if (ERAS[i].id === (eraId || state.eraId)) return ERAS[i];
    }
    return ERAS[0];
  }

  function getCity(cityId, eraId) {
    var era = getEra(eraId || state.eraId);
    for (var i = 0; i < era.cities.length; i++) {
      if (era.cities[i].id === (cityId || state.cityId)) return era.cities[i];
    }
    return era.cities[0];
  }

  function getCurrentMapSize() {
    var city = getCity();
    return (city && city.mapSize) ? city.mapSize : 100;
  }

  function getCityLandmarks(cityObj) {
    var size = (cityObj && cityObj.mapSize) ? cityObj.mapSize : getCurrentMapSize();
    return DISTRICTS.map(function (d) {
      return {
        id: d.id,
        name: d.name,
        x: Math.max(2, Math.min(size - 3, Math.round(d.rx * size))),
        y: Math.max(2, Math.min(size - 3, Math.round(d.ry * size))),
        terrain: d.terrain,
        hasDoor: !!d.hasDoor,
        desc: d.desc
      };
    });
  }

  function getDistrict(districtId) {
    var lms = getCityLandmarks();
    for (var i = 0; i < lms.length; i++) {
      if (lms[i].id === (districtId || state.districtId)) return lms[i];
    }
    return lms[0];
  }

  function getDistrictAt(x, y, tolerance) {
    var tol = typeof tolerance === "number" ? tolerance : 2;
    var lms = getCityLandmarks();
    var best = null;
    var bestDist = 999999;
    for (var i = 0; i < lms.length; i++) {
      var dist = Math.abs(lms[i].x - x) + Math.abs(lms[i].y - y);
      if (dist <= tol && dist < bestDist) {
        best = lms[i];
        bestDist = dist;
      }
    }
    return best;
  }

  function getTerrainAt(x, y) {
    var d = getDistrictAt(x, y, 3);
    if (d) return d.terrain;
    var sz = getCurrentMapSize();
    var rx = x / sz;
    var ry = y / sz;
    if (ry <= 0.20) return "mud";
    if (rx >= 0.70 && ry >= 0.70) return "grass";
    if (rx <= 0.35 && ry >= 0.68) return "temple";
    if (rx <= 0.35 && ry <= 0.65) return "wood";
    if (ry >= 0.80) return "dirt";
    return "stone";
  }

  function getTerrainLabel(terrain) {
    var map = {
      stone: "ถนนหินในเมือง",
      wood: "พื้นไม้ย่านตลาด",
      mud: "ดินชื้นริมแม่น้ำ",
      grass: "ทุ่งหญ้าชานเมือง",
      dirt: "ทางดินลูกรัง",
      temple: "ลานวัดเงียบสงบ",
      ruins: "ซากอิฐโบราณสถาน"
    };
    return map[terrain] || "ถนนในเมือง";
  }

  function getClassDef(classId) {
    for (var i = 0; i < CLASSES.length; i++) {
      if (CLASSES[i].id === (classId || state.classId)) return CLASSES[i];
    }
    return CLASSES[0];
  }

  function getVehicleDef(vehicleId) {
    for (var i = 0; i < VEHICLES.length; i++) {
      if (VEHICLES[i].id === (vehicleId || state.vehicleId)) return VEHICLES[i];
    }
    return VEHICLES[0];
  }

  function getEraVehicles(eraId) {
    var eid = eraId || state.eraId;
    return VEHICLES.filter(function (v) { return v.eras.indexOf(eid) !== -1; });
  }

  function getPetDef(petId) {
    for (var i = 0; i < PETS.length; i++) {
      if (PETS[i].id === petId) return PETS[i];
    }
    return null;
  }

  function getRecipeDef(recipeId) {
    for (var i = 0; i < RECIPES.length; i++) {
      if (RECIPES[i].id === recipeId) return RECIPES[i];
    }
    return null;
  }

  function getStrideStepCount() {
    var mode = state.strideMode || "brisk";
    if (mode === "walk") return 1;
    if (mode === "brisk") return 5;
    var veh = getVehicleDef();
    var gearBonus = (typeof window !== "undefined" && window.ThaiHistoryLivingSurvival && typeof window.ThaiHistoryLivingSurvival.getEquipmentStats === "function") ? (window.ThaiHistoryLivingSurvival.getEquipmentStats().speedBonus || 0) : 0;
    return 10 + (veh ? (veh.strideBonus || 0) : 0) + gearBonus;
  }

  function getItemCount(itemId) {
    return Math.max(0, Number((state.inventory && state.inventory[itemId]) || 0));
  }

  function addItem(itemId, qty) {
    var n = Math.max(1, Number(qty) || 1);
    if (!state.inventory) state.inventory = {};
    state.inventory[itemId] = getItemCount(itemId) + n;
    if (ITEMS[itemId] && ITEMS[itemId].cat === "fishing") {
      state.rodDurability = ITEMS[itemId].durability || 14;
    }
  }

  function removeItem(itemId, qty) {
    var n = Math.max(1, Number(qty) || 1);
    var cur = getItemCount(itemId);
    if (cur < n) return false;
    state.inventory[itemId] = cur - n;
    if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
    return true;
  }

  function getBestRodId() {
    if (getItemCount("steel_rod") > 0) return "steel_rod";
    if (getItemCount("rattan_rod") > 0) return "rattan_rod";
    if (getItemCount("bamboo_rod") > 0) return "bamboo_rod";
    return null;
  }

  function getBestBaitId() {
    if (getItemCount("shrimp_bait") > 0) return "shrimp_bait";
    if (getItemCount("rice_bait") > 0) return "rice_bait";
    if (getItemCount("earthworm_bait") > 0) return "earthworm_bait";
    return null;
  }

  // Smooth Mobile-Safe Stereo Web Audio
  function ensureAudioCtx() {
    if (typeof window === "undefined") return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) {
        try {
          audioCtx = new AC({ latencyHint: state.smoothMode ? "playback" : "interactive" });
        } catch (_) {
          audioCtx = new AC();
        }
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (_) { return null; }
  }

  function playStereoTone(freq, dur, type, vol, pan) {
    try {
      var ctx = ensureAudioCtx();
      if (!ctx) return;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.13));
      osc.connect(gain);
      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, Number(pan) || 0)), now);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      osc.start(now);
      osc.stop(now + (dur || 0.13) + 0.02);
    } catch (_) {}
  }

  var stepFootSide = -1;
  var lastTerrainSpoken = "";
  var lastLandmarkSpokenId = "";

  function mapTerrainToSurface(terrain) {
    if (terrain === "mud" || terrain === "water") return "water";
    if (terrain === "grass") return "grass";
    if (terrain === "wood") return "wood";
    if (terrain === "stone" || terrain === "temple" || terrain === "ruins") return "stone";
    return "dirt";
  }

  function syncLiveAmbience() {
    try {
      if (typeof window === "undefined" || !window.THRealAudio || typeof window.THRealAudio.setAmbienceLayer !== "function") return;
      var lms = getCityLandmarks();
      var river = lms.find(function (d) { return d.id === "river"; });
      var workshop = lms.find(function (d) { return d.id === "workshop"; });
      var sz = getCurrentMapSize();
      if (river) {
        var rDist = Math.hypot(river.x - state.posX, river.y - state.posY);
        var rVol = Math.max(0.03, Math.min(0.45, 0.45 * (1 - rDist / (sz * 0.55))));
        var rPan = Math.max(-0.9, Math.min(0.9, (river.x - state.posX) / Math.max(10, sz * 0.25)));
        window.THRealAudio.setAmbienceLayer("river", rVol, rPan);
      }
      if (workshop) {
        var wDist = Math.hypot(workshop.x - state.posX, workshop.y - state.posY);
        var wVol = wDist < sz * 0.28 ? Math.max(0.05, 0.35 * (1 - wDist / (sz * 0.28))) : 0;
        var wPan = Math.max(-0.9, Math.min(0.9, (workshop.x - state.posX) / Math.max(10, sz * 0.22)));
        window.THRealAudio.setAmbienceLayer("fire", wVol, wPan);
      }
      window.THRealAudio.setAmbienceLayer("wind", state.indoorRoom ? 0.02 : 0.14, 0);
    } catch (_) {}
  }

  function playTerrainFootstep(terrain) {
    var now = Date.now();
    if (state.smoothMode && (now - lastFootstepTs) < 95) return;
    lastFootstepTs = now;
    stepFootSide = -stepFootSide;
    var footPan = stepFootSide * 0.12;
    var playedReal = false;
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playSurfaceStep === "function") {
        window.THRealAudio.playSurfaceStep(mapTerrainToSurface(terrain), { pan: footPan, volume: 0.92, pitchJitter: 0.08 });
        playedReal = true;
      }
    } catch (_) {}
    if (!playedReal) {
      if (terrain === "mud") { playStereoTone(170, 0.09, "triangle", 0.22, footPan); return; }
      if (terrain === "grass") { playStereoTone(280, 0.08, "sine", 0.20, footPan); return; }
      if (terrain === "wood") { playStereoTone(240, 0.08, "square", 0.16, footPan); return; }
      if (terrain === "temple") { playStereoTone(360, 0.09, "sine", 0.18, footPan); return; }
      if (terrain === "ruins") { playStereoTone(150, 0.10, "sawtooth", 0.16, footPan); return; }
      playStereoTone(210, 0.08, "triangle", 0.20, footPan);
    }
  }

  function playWorldSfx(kind, pan) {
    var p = Number(pan) || 0;
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        var realMap = {
          door_open: "door_open",
          door_close: "door_close",
          pickup: "coins",
          success: "coins",
          temple: "bell_temple",
          festival: "bell_temple",
          fortune: "book",
          bump: "drum_hit",
          craft: "forge_hit"
        };
        if (realMap[kind]) {
          window.THRealAudio.playRealSfx(realMap[kind], { pan: p, volume: kind === "bump" ? 0.85 : 0.78 });
          return;
        }
      }
    } catch (_) {}
    if (kind === "door_open") {
      playStereoTone(290, 0.09, "triangle", 0.18, 0);
      if (typeof setTimeout === "function") setTimeout(function () { playStereoTone(440, 0.12, "triangle", 0.18, 0); }, 90);
      return;
    }
    if (kind === "door_close") {
      playStereoTone(410, 0.09, "triangle", 0.18, 0);
      if (typeof setTimeout === "function") setTimeout(function () { playStereoTone(260, 0.12, "triangle", 0.18, 0); }, 90);
      return;
    }
    if (kind === "bump") { playStereoTone(110, 0.16, "sawtooth", 0.24, p); return; }
    if (kind === "pickup") {
      playStereoTone(523, 0.09, "sine", 0.18, p);
      if (typeof setTimeout === "function") setTimeout(function () { playStereoTone(784, 0.12, "sine", 0.18, p); }, 85);
      return;
    }
    if (kind === "cast") { playStereoTone(390, 0.12, "sine", 0.18, 0); return; }
    if (kind === "bite") {
      playStereoTone(880, 0.10, "square", 0.10, p);
      if (typeof setTimeout === "function") setTimeout(function () { playStereoTone(1046, 0.13, "square", 0.10, p); }, 105);
      return;
    }
    if (kind === "reel") { playStereoTone(460, 0.07, "triangle", 0.08, p); return; }
    if (kind === "tension_warn") { playStereoTone(200, 0.16, "sawtooth", 0.11, p); return; }
    if (kind === "radar") { playStereoTone(620, 0.09, "sine", 0.07, p); return; }
    if (kind === "danger") {
      playStereoTone(300, 0.14, "sawtooth", 0.11, p);
      if (typeof setTimeout === "function") setTimeout(function () { playStereoTone(240, 0.15, "sawtooth", 0.11, p); }, 130);
      return;
    }
    if (kind === "success" || kind === "quest" || kind === "chest" || kind === "festival") {
      playStereoTone(523, 0.09, "sine", 0.08, 0);
      if (typeof setTimeout === "function") {
        setTimeout(function () { playStereoTone(659, 0.09, "sine", 0.08, 0); }, 95);
        setTimeout(function () { playStereoTone(784, 0.15, "sine", 0.09, 0); }, 190);
      }
      return;
    }
    if (kind === "temple" || kind === "fortune") {
      playStereoTone(440, 0.16, "sine", 0.08, 0);
      if (typeof setTimeout === "function") setTimeout(function () { playStereoTone(660, 0.20, "sine", 0.08, 0); }, 150);
      return;
    }
    if (kind === "pet") { playStereoTone(720, 0.10, "triangle", 0.08, 0); return; }
    playStereoTone(340, 0.10, "triangle", 0.08, p);
  }

  function announce(msg, priority, skipHistory) {
    state.lastLog = msg;
    if (!skipHistory) {
      state.logHistory.push(msg);
      if (state.logHistory.length > 30) state.logHistory.shift();
      state.logCursor = state.logHistory.length - 1;
    }
    if (typeof window !== "undefined") {
      var a11ySuite = window.TH_A11Y_SUITE || window.ThaiHistoryA11ySuite;
      if (a11ySuite && typeof a11ySuite.recordLog === "function") {
        a11ySuite.recordLog(msg, "โลกมีชีวิต");
      }
      if (typeof window.thAnnounce === "function") {
        window.thAnnounce(msg, priority || "polite");
      } else if (typeof document !== "undefined") {
        var live = document.getElementById("lw-live-region");
        if (live) {
          live.textContent = "";
          if (typeof setTimeout === "function") {
            setTimeout(function () { if (live) live.textContent = msg; }, 25);
          } else {
            live.textContent = msg;
          }
        }
      }
    }
  }

  function reviewLog(delta) {
    if (!state.logHistory || state.logHistory.length === 0) {
      var empty = "ยังไม่มีประวัติข้อความในรอบนี้";
      announce(empty, "polite", true);
      return { ok: false, message: empty };
    }
    var nextIdx = Math.max(0, Math.min(state.logHistory.length - 1, state.logCursor + (delta || 0)));
    state.logCursor = nextIdx;
    var text = "ข้อความที่ " + (nextIdx + 1) + "/" + state.logHistory.length + ": " + state.logHistory[nextIdx];
    announce(text, "polite", true);
    renderModal();
    return { ok: true, index: nextIdx, message: text };
  }

  function addXp(amount) {
    state.xp = (Number(state.xp) || 0) + (Number(amount) || 0);
    while (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level += 1;
      state.maxEnergy = Math.min(160, 100 + (state.level - 1) * 5);
      state.energy = state.maxEnergy;
      playWorldSfx("success");
    }
  }

  function consumeHunger(amount) {
    state.hunger = Math.max(0, (Number(state.hunger) || 0) - (Number(amount) || 0));
  }

  function saveState() {
    var payload = {
      eraId: state.eraId,
      cityId: state.cityId,
      districtId: state.districtId,
      posX: state.posX,
      posY: state.posY,
      indoorRoom: state.indoorRoom,
      strideMode: state.strideMode,
      smoothMode: state.smoothMode,
      lastFestivalClaimDay: state.lastFestivalClaimDay,
      classId: state.classId,
      gold: state.gold,
      xp: state.xp,
      level: state.level,
      hp: typeof state.hp === "number" ? state.hp : 100,
      maxHp: typeof state.maxHp === "number" ? state.maxHp : 100,
      energy: state.energy,
      maxEnergy: state.maxEnergy,
      hunger: state.hunger,
      maxHunger: state.maxHunger,
      luckCharges: state.luckCharges,
      vehicleId: state.vehicleId,
      ownedVehicles: state.ownedVehicles,
      inventory: state.inventory,
      rodDurability: state.rodDurability,
      activeQuests: state.activeQuests,
      completedQuests: state.completedQuests,
      groundItems: state.groundItems,
      pet: state.pet,
      encyclopedia: state.encyclopedia
    };
    safeStorageSet(STORAGE_KEY, JSON.stringify(payload));
    if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
      try { window.ThaiHistoryOnlineAccount.scheduleAutoSync("living_world"); } catch (_) {}
    }
  }

  var HISTORICAL_ENEMIES_BY_ERA = {
    sukhothai: [
      { id: "sk_bandit", name: "โจรป่าด่านแม่ละเมา", maxHp: 48, atk: 7, gold: 26, xp: 28, drop: "wild_herb", altDrop: "bamboo_stalk", lore: "ผู้ดักปล้นกองเกวียนสินค้าชายแดนเมืองสุโขทัย" },
      { id: "sk_scout", name: "ทหารลาดตระเวนต่างแคว้น", maxHp: 64, atk: 10, gold: 36, xp: 38, drop: "iron_ore", altDrop: "patrol_token", lore: "หน่วยสอดแนมริมกำแพงศิลาแลงสมัยพ่อขุน" },
      { id: "sk_tiger", name: "เสือโคร่งป่าศรีสัชนาลัย", maxHp: 56, atk: 9, gold: 30, xp: 34, drop: "ancient_shard", altDrop: "wild_herb", lore: "สัตว์ป่านักล่าบริเวณแนวเขาเตาทุเรียง" }
    ],
    ayutthaya: [
      { id: "ay_pirate", name: "โจรสลัดอ่าวไทย", maxHp: 64, atk: 10, gold: 38, xp: 42, drop: "iron_ore", altDrop: "ancient_shard", lore: "กองเรือสลัดที่ดักปล้นเรือสำเภาค้าขายปากน้ำเจ้าพระยา" },
      { id: "ay_vanguard", name: "กองสอดแนมค่ายข้าศึก", maxHp: 76, atk: 12, gold: 46, xp: 50, drop: "patrol_token", altDrop: "herb_balm", lore: "หน่วยลาดตระเวนนอกเกาะเมืองกรุงศรีอยุธยา" },
      { id: "ay_croc", name: "จระเข้แม่น้ำเจ้าพระยา", maxHp: 56, atk: 9, gold: 32, xp: 36, drop: "fish_tapian", altDrop: "wild_herb", lore: "สัตว์น้ำดุร้ายใกล้คุ้งน้ำท่าน้ำค้าขาย" }
    ],
    thonburi: [
      { id: "tb_raider", name: "กองโจรค่ายโพธิ์สามต้น", maxHp: 72, atk: 11, gold: 44, xp: 48, drop: "iron_ore", altDrop: "herb_balm", lore: "กองกำลังที่คอยซุ่มโจมตีขบวนเสบียงยามกู้ชาติ" },
      { id: "tb_spy", name: "สายลับริมป้อมวิไชย", maxHp: 66, atk: 10, gold: 40, xp: 44, drop: "bamboo_stalk", altDrop: "patrol_token", lore: "ผู้แฝงตัวสอดแนมแนวป้องกันปากแม่น้ำธนบุรี" },
      { id: "tb_river_thief", name: "โจรปล้นเรือข้าวธนบุรี", maxHp: 60, atk: 9, gold: 36, xp: 40, drop: "wild_herb", altDrop: "ancient_shard", lore: "โจรน้ำที่ดักปล้นเรือเสบียงช่วงตั้งกรุงธนบุรี" }
    ],
    rattanakosin: [
      { id: "rt_gang", name: "กลุ่มอั้งยี่ท่าเรือสำเพ็ง", maxHp: 74, atk: 11, gold: 46, xp: 50, drop: "iron_ore", altDrop: "ancient_shard", lore: "กลุ่มนักเลงคุมท่าเรือค้าขายย่านการค้าบางกอก" },
      { id: "rt_looter", name: "โจรขโมยโบราณวัตถุ", maxHp: 70, atk: 11, gold: 48, xp: 52, drop: "ancient_shard", altDrop: "mystery_chest", lore: "มิจฉาชีพลักลอบขุดค้นของเก่าในเขตพระนคร" },
      { id: "rt_smuggler", name: "แก๊งปล้นเรือสินค้าคลองบางกอก", maxHp: 64, atk: 10, gold: 42, xp: 46, drop: "herb_balm", altDrop: "wild_herb", lore: "โจรดักปล้นเรือสินค้าตามลำคลองเชื่อมต่อเจ้าพระยา" }
    ]
  };

  var ERA_SPECIAL_SKILL_NAME = {
    sukhothai: "ดาบพระร่วงผ่าศิลา",
    ayutthaya: "เพลงดาบสองมือกรุงเก่า",
    thonburi: "ทวนกู้ชาติตากสิน",
    rattanakosin: "กระบี่พิทักษ์พระนคร"
  };

  var combatRuntime = {
    skill2Until: 0,
    skill3Until: 0,
    gatherUntil: 0,
    guardActive: false,
    defeatedCount: 0
  };

  function getEraGroupKey(eraId) {
    var raw = String(eraId || state.eraId || "sukhothai").toLowerCase();
    if (raw.indexOf("sukhothai") === 0) return "sukhothai";
    if (raw.indexOf("ayutthaya") === 0) return "ayutthaya";
    if (raw.indexOf("thonburi") === 0) return "thonburi";
    return "rattanakosin";
  }

  function ensureFieldEnemies(forceRespawn) {
    if (!Array.isArray(state.fieldEnemies)) state.fieldEnemies = [];
    var cityId = state.cityId || "sukhothai_city";
    var valid = state.fieldEnemies.filter(function (e) { return e && e.hp > 0 && e.cityId === cityId; });
    if (!forceRespawn && valid.length >= 2) {
      state.fieldEnemies = valid;
      return state.fieldEnemies;
    }
    var sz = getCurrentMapSize();
    var group = getEraGroupKey(state.eraId);
    var roster = HISTORICAL_ENEMIES_BY_ERA[group] || HISTORICAL_ENEMIES_BY_ERA.sukhothai;
    var offsets = [
      { dx: 5, dy: -3 },
      { dx: -9, dy: 6 },
      { dx: 14, dy: 9 },
      { dx: -14, dy: -11 }
    ];
    var list = forceRespawn ? [] : valid.slice();
    var now = Date.now();
    for (var i = list.length; i < 4; i++) {
      var tpl = roster[i % roster.length];
      var off = offsets[i % offsets.length];
      var ex = Math.max(3, Math.min(sz - 4, Math.round((Number(state.posX) || Math.floor(sz / 2)) + off.dx)));
      var ey = Math.max(3, Math.min(sz - 4, Math.round((Number(state.posY) || Math.floor(sz / 2)) + off.dy)));
      var lvlScale = 1 + Math.max(0, (Number(state.level) || 1) - 1) * 0.08;
      var maxHp = Math.round(tpl.maxHp * lvlScale);
      list.push({
        uid: "fe_" + tpl.id + "_" + now + "_" + i,
        id: tpl.id,
        kind: "enemy",
        name: tpl.name,
        lore: tpl.lore,
        cityId: cityId,
        eraGroup: group,
        x: ex,
        y: ey,
        hp: maxHp,
        maxHp: maxHp,
        atk: Math.round(tpl.atk * lvlScale),
        gold: tpl.gold,
        xp: tpl.xp,
        drop: tpl.drop,
        altDrop: tpl.altDrop
      });
    }
    state.fieldEnemies = list;
    return state.fieldEnemies;
  }

  function getFieldEnemies() {
    var list = ensureFieldEnemies(false);
    return list.map(function (e) { return Object.assign({}, e); });
  }

  function notifyVisualCombatEffects(dmg, opts, celebText) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage) {
        if (dmg != null && typeof window.ThaiHistoryVisualStage.triggerDamageNumber === "function") {
          window.ThaiHistoryVisualStage.triggerDamageNumber(dmg, opts || {});
        }
        if (celebText && typeof window.ThaiHistoryVisualStage.triggerCelebration === "function") {
          window.ThaiHistoryVisualStage.triggerCelebration("combat", celebText);
        }
        if (typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
          window.ThaiHistoryVisualStage.refreshNow();
        }
      }
    } catch (_) {}
  }

  function huntOrAttackNearest(skillSlot) {
    var slot = Number(skillSlot) === 2 ? 2 : 1;
    if (typeof state.hp !== "number" || isNaN(state.hp)) state.hp = 100;
    if (typeof state.maxHp !== "number" || isNaN(state.maxHp)) state.maxHp = 100;
    var now = Date.now();
    var group = getEraGroupKey(state.eraId);
    var specialName = ERA_SPECIAL_SKILL_NAME[group] || "เพลงดาบพิทักษ์แผ่นดิน";

    if (slot === 2) {
      if (now < combatRuntime.skill2Until) {
        var rem2 = Math.ceil((combatRuntime.skill2Until - now) / 1000);
        var cdMsg = "ท่าไม้ตาย " + specialName + " กำลังคูลดาวน์อีก " + rem2 + " วินาที (กด 1 หรือ F โจมตีปกติได้เลย)";
        announce(cdMsg, "polite");
        updateWalkHudOnly(cdMsg);
        return { ok: false, cooldown: rem2, message: cdMsg };
      }
      if (state.energy < 8) {
        var lowEnMsg = "แรงกายไม่พอใช้ท่าไม้ตาย (ต้องการ 8 เหลือ " + state.energy + ") กด 3 ฟื้นพลัง หรือกด 4 ดื่มยา";
        announce(lowEnMsg, "assertive");
        updateWalkHudOnly(lowEnMsg);
        return { ok: false, message: lowEnMsg };
      }
    }

    // 1. If connected to VPS and a live room enemy is nearby, strike VPS room entity first!
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected() && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.strikeNearestRoomEntity === "function") {
        var vpsSt = window.ThaiHistoryVpsClient.getState();
        var liveEnemies = (vpsSt && Array.isArray(vpsSt.roomEntities)) ? vpsSt.roomEntities.filter(function (ent) {
          return ent && ent.kind !== "loot" && Number(ent.hp || 1) > 0;
        }) : [];
        if (liveEnemies.length > 0) {
          var vpsRes = window.ThaiHistoryAudioMMO.strikeNearestRoomEntity();
          if (vpsRes && vpsRes.ok) {
            notifyVisualCombatEffects(vpsRes.damage || (slot === 2 ? 32 : 18), { isCrit: slot === 2 }, null);
            return vpsRes;
          }
        }
      }
    } catch (_) {}

    // 2. Historical Field Combat on Live Stage
    var enemies = ensureFieldEnemies(false);
    if (!enemies.length) {
      enemies = ensureFieldEnemies(true);
    }
    enemies.sort(function (a, b) {
      return (Math.abs(a.x - state.posX) + Math.abs(a.y - state.posY)) - (Math.abs(b.x - state.posX) + Math.abs(b.y - state.posY));
    });
    var target = enemies[0];
    var dirInfo = describeDirection(state.posX, state.posY, target.x, target.y);

    // Smooth auto-dash if enemy is a bit far so pressing F / 1 / 2 feels crisp like an online RPG
    var dashNote = "";
    if (dirInfo.steps > 10) {
      state.posX = Math.max(1, Math.min(getCurrentMapSize() - 2, target.x + (state.posX >= target.x ? 2 : -2)));
      state.posY = Math.max(1, Math.min(getCurrentMapSize() - 2, target.y + (state.posY >= target.y ? 2 : -2)));
      dashNote = "พุ่งเข้าประชิด" + target.name + " และ";
    }

    var lvlBonus = Math.max(0, (Number(state.level) || 1) - 1) * 3;
    var classBonus = (state.classId === "noble" || state.classId === "soldier") ? 4 : 1;
    var gearBonus = (getItemCount("iron_ore") > 0 || getItemCount("patrol_token") > 0) ? 4 : 0;
    var baseDmg = 14 + lvlBonus + classBonus + gearBonus + Math.floor(Math.random() * 6);
    var isCrit = (slot === 2) || (Math.random() < 0.22);
    var dmg = slot === 2 ? Math.round(baseDmg * 1.75) : (isCrit ? Math.round(baseDmg * 1.35) : baseDmg);

    if (slot === 2) {
      state.energy = Math.max(0, state.energy - 8);
      combatRuntime.skill2Until = now + 4000;
    } else {
      state.energy = Math.max(0, state.energy - 2);
    }

    target.hp = Math.max(0, target.hp - dmg);
    state.trackedTarget = { type: "enemy", name: target.name, x: target.x, y: target.y };

    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(slot === 2 ? "combat_crit" : "combat_hit", { pan: dirInfo.pan, volume: 0.85 });
      } else {
        playWorldSfx("hit", dirInfo.pan);
      }
    } catch (_) {
      playWorldSfx("hit", dirInfo.pan);
    }

    var msg = "";
    var defeated = false;
    var droppedItemName = "";

    if (target.hp <= 0) {
      defeated = true;
      combatRuntime.defeatedCount += 1;
      state.gold = (Number(state.gold) || 0) + target.gold;
      var oldLvl = Number(state.level) || 1;
      addXp(target.xp);
      var leveledUp = (Number(state.level) || 1) > oldLvl;

      var dropId = Math.random() < 0.72 ? target.drop : target.altDrop;
      if (!ITEMS[dropId]) dropId = "wild_herb";
      addItem(dropId, 1);
      droppedItemName = ITEMS[dropId] ? ITEMS[dropId].name : dropId;

      var bonusChest = "";
      if (Math.random() < 0.22) {
        addItem("mystery_chest", 1);
        bonusChest = " และหีบสมบัติโบราณ 1 กล่อง!";
      }

      state.fieldEnemies = state.fieldEnemies.filter(function (e) { return e.uid !== target.uid; });
      if (state.fieldEnemies.length < 2) ensureFieldEnemies(false);
      state.trackedTarget = null;

      msg = dashNote + (slot === 2 ? ("ใช้ท่าไม้ตาย " + specialName + " ") : "โจมตี") + target.name + " แรง " + dmg + (isCrit ? " (คริติคอล!)" : "") +
        " ปราบสำเร็จ! รับ " + target.gold + " เหรียญ, +" + target.xp + " EXP และได้ " + droppedItemName + " 1 ชิ้น" + bonusChest +
        (leveledUp ? (" อัปเลเวลเป็น Lv." + state.level + "!") : "");

      playWorldSfx("success", 0);
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryUD && typeof window.ThaiHistoryUD.vibrate === "function") {
          window.ThaiHistoryUD.vibrate(bonusChest ? "rare" : "crit");
        }
      } catch (_) {}
      notifyVisualCombatEffects(dmg, { isCrit: true }, leveledUp ? ("อัปเลเวล Lv." + state.level + "!") : ("ปราบ " + target.name + " สำเร็จ!"));
    } else {
      var rawCounter = Math.max(3, target.atk - Math.floor((Number(state.level) || 1) / 3) + Math.floor(Math.random() * 3));
      var counterDmg = combatRuntime.guardActive ? Math.max(1, Math.floor(rawCounter / 2)) : rawCounter;
      var guardNote = combatRuntime.guardActive ? " (ตั้งรับลดดาเมจครึ่งหนึ่ง)" : "";
      combatRuntime.guardActive = false;
      state.hp = Math.max(0, state.hp - counterDmg);

      if (state.hp <= 0) {
        var temple = getDistrict("temple");
        state.posX = temple.x;
        state.posY = temple.y;
        state.hp = Math.round(state.maxHp * 0.65);
        state.energy = Math.max(state.energy, Math.round(state.maxEnergy * 0.5));
        msg = "คุณบาดเจ็บหนักจากการปะทะกับ " + target.name + " จึงถอยมาตั้งหลักที่ศาลาวัด พลังชีวิตฟื้นเป็น " + state.hp + "/" + state.maxHp + " ไม่เสียไอเทมในกระเป๋า";
        playWorldSfx("warn", 0);
        notifyVisualCombatEffects("-" + counterDmg, { color: "#f87171" }, null);
      } else {
        msg = dashNote + (slot === 2 ? ("ใช้ท่าไม้ตาย " + specialName + " ") : "ฟัน") + target.name + " แรง " + dmg + (isCrit ? " (คริติคอล!)" : "") +
          " (ศัตรูเหลือเลือด " + target.hp + "/" + target.maxHp + ") โดนสวน -" + counterDmg + " HP" + guardNote +
          " | เลือดคุณ " + state.hp + "/" + state.maxHp;
        if (isCrit) {
          try {
            if (typeof window !== "undefined" && window.ThaiHistoryUD && typeof window.ThaiHistoryUD.vibrate === "function") {
              window.ThaiHistoryUD.vibrate("crit");
            }
          } catch (_) {}
        }
        notifyVisualCombatEffects(dmg, { isCrit: isCrit }, null);
      }
    }

    saveState();
    publishWorldState("city", defeated ? "combat_victory" : "combat_hit");
    announce(msg, defeated ? "assertive" : "polite");
    updateWalkHudOnly(msg);
    renderModal();
    return {
      ok: true,
      defeated: defeated,
      damage: dmg,
      isCrit: isCrit,
      enemyName: target.name,
      enemyHp: target.hp,
      enemyMaxHp: target.maxHp,
      droppedItem: droppedItemName,
      playerHp: state.hp,
      message: msg
    };
  }

  function gatherResourceHere() {
    var now = Date.now();
    // 1. Pick up ground item within 4 steps immediately
    var nearGround = getGroundItemsHere(4);
    if (nearGround.length > 0) {
      var pickRes = pickUpGroundItem();
      notifyVisualCombatEffects("เก็บของ!", { color: "#4ade80" }, null);
      return pickRes;
    }

    if (now < combatRuntime.gatherUntil) {
      var rem = Math.ceil((combatRuntime.gatherUntil - now) / 1000);
      var waitMsg = "กำลังพักมือเก็บเกี่ยว รออีก " + rem + " วินาที";
      announce(waitMsg, "polite");
      updateWalkHudOnly(waitMsg);
      return { ok: false, cooldown: rem, message: waitMsg };
    }
    if (state.energy < 3) {
      var enMsg = "แรงกายไม่พอเก็บเกี่ยว (เหลือ " + state.energy + ") กด 3 ฟื้นพลัง หรือกด 4 กินอาหาร";
      announce(enMsg, "assertive");
      updateWalkHudOnly(enMsg);
      return { ok: false, message: enMsg };
    }

    state.energy = Math.max(0, state.energy - 3);
    combatRuntime.gatherUntil = now + 2200;

    var terrain = getTerrainAt(state.posX, state.posY);
    var pool = ["wild_herb", "bamboo_stalk", "iron_ore", "ancient_shard"];
    if (terrain === "water" || terrain === "mud") {
      pool = ["fish_tapian", "earthworm_bait", "wild_herb"];
    } else if (terrain === "stone" || terrain === "ruins" || terrain === "temple") {
      pool = ["ancient_shard", "iron_ore", "wild_herb"];
    } else if (terrain === "grass" || terrain === "dirt") {
      pool = ["wild_herb", "bamboo_stalk", "iron_ore"];
    }
    var itemId = (Math.random() < 0.12) ? "mystery_chest" : pool[Math.floor(Math.random() * pool.length)];
    if (!ITEMS[itemId]) itemId = "wild_herb";
    addItem(itemId, 1);
    var goldGain = 8 + Math.floor(Math.random() * 8);
    var xpGain = 12;
    state.gold = (Number(state.gold) || 0) + goldGain;
    addXp(xpGain);

    var itemName = ITEMS[itemId] ? ITEMS[itemId].name : itemId;
    var terrainLabel = getTerrainLabel(terrain);
    var msg = "เก็บเกี่ยวบริเวณ" + terrainLabel + " ได้ " + itemName + " 1 ชิ้น, +" + goldGain + " เหรียญ, +" + xpGain + " EXP (ในกระเป๋ามี " + getItemCount(itemId) + " ชิ้น)";

    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx("item_pickup", { volume: 0.85 });
      } else {
        playWorldSfx("pickup", 0);
      }
    } catch (_) {
      playWorldSfx("pickup", 0);
    }

    saveState();
    publishWorldState("city", "gather");
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    notifyVisualCombatEffects("+" + itemName, { color: "#4ade80" }, null);
    renderModal();
    return { ok: true, itemId: itemId, itemName: itemName, goldGain: goldGain, xpGain: xpGain, message: msg };
  }

  function useCombatSkill(slotNum) {
    var slot = Number(slotNum) || 1;
    if (typeof state.hp !== "number" || isNaN(state.hp)) state.hp = 100;
    if (typeof state.maxHp !== "number" || isNaN(state.maxHp)) state.maxHp = 100;

    if (slot === 1) return huntOrAttackNearest(1);
    if (slot === 2) return huntOrAttackNearest(2);
    if (slot === 3) {
      var now = Date.now();
      if (now < combatRuntime.skill3Until) {
        var rem3 = Math.ceil((combatRuntime.skill3Until - now) / 1000);
        var cd3 = "สกิลตั้งรับและฟื้นพลัง กำลังคูลดาวน์อีก " + rem3 + " วินาที";
        announce(cd3, "polite");
        updateWalkHudOnly(cd3);
        return { ok: false, cooldown: rem3, message: cd3 };
      }
      combatRuntime.skill3Until = now + 5000;
      combatRuntime.guardActive = true;
      var hpBefore = state.hp;
      var enBefore = state.energy;
      state.hp = Math.min(state.maxHp, state.hp + 22);
      state.energy = Math.min(state.maxEnergy, state.energy + 14);
      var msg3 = "ตั้งรับพร้อมลมปราณไทย! ฟื้นเลือด +" + (state.hp - hpBefore) + " (เป็น " + state.hp + "/" + state.maxHp + ") แรงกาย +" + (state.energy - enBefore) + " และการโจมตีครั้งถัดไปจะลดความเสียหายครึ่งหนึ่ง";
      playWorldSfx("success", 0);
      saveState();
      announce(msg3, "polite");
      updateWalkHudOnly(msg3);
      notifyVisualCombatEffects("+22 HP", { color: "#38bdf8" }, null);
      renderModal();
      return { ok: true, slot: 3, hp: state.hp, energy: state.energy, guardActive: true, message: msg3 };
    }
    if (slot === 4) {
      var inv = state.inventory || {};
      var priority = ["herbal_elixir", "herb_balm", "rice_pack", "grilled_fish", "coconut_water", "wild_herb"];
      var chosen = priority.find(function (k) { return (inv[k] || 0) > 0 && ITEMS[k]; });
      if (!chosen) {
        chosen = Object.keys(inv).find(function (k) { return inv[k] > 0 && ITEMS[k] && (ITEMS[k].energyRestore || ITEMS[k].hungerRestore); });
      }
      if (chosen && ITEMS[chosen] && (ITEMS[chosen].energyRestore || ITEMS[chosen].hungerRestore)) {
        var cRes = useConsumable(chosen);
        state.hp = Math.min(state.maxHp, state.hp + 28);
        saveState();
        var msg4 = (cRes && cRes.message ? cRes.message : ("ใช้ " + ITEMS[chosen].name)) + " และฟื้นเลือดเป็น " + state.hp + "/" + state.maxHp;
        announce(msg4, "polite");
        updateWalkHudOnly(msg4);
        notifyVisualCombatEffects("+28 HP", { color: "#4ade80" }, null);
        return { ok: true, slot: 4, itemId: chosen, hp: state.hp, message: msg4 };
      }
      if (chosen === "wild_herb" && (inv.wild_herb || 0) > 0) {
        state.inventory.wild_herb -= 1;
        state.hp = Math.min(state.maxHp, state.hp + 20);
        state.energy = Math.min(state.maxEnergy, state.energy + 10);
        saveState();
        var herbMsg = "บดสมุนไพรป่าประคบแผล ฟื้นเลือดเป็น " + state.hp + "/" + state.maxHp + " แรงกาย " + state.energy + "/" + state.maxEnergy;
        playWorldSfx("success", 0);
        announce(herbMsg, "polite");
        updateWalkHudOnly(herbMsg);
        notifyVisualCombatEffects("+20 HP", { color: "#4ade80" }, null);
        return { ok: true, slot: 4, itemId: "wild_herb", hp: state.hp, message: herbMsg };
      }
      state.hp = Math.min(state.maxHp, state.hp + 10);
      saveState();
      var noPotMsg = "ไม่มียาหรือเสบียงในกระเป๋า พักหายใจฟื้นเลือด +10 (เป็น " + state.hp + "/" + state.maxHp + ") กด E เก็บสมุนไพรหรือซื้อที่ตลาดได้";
      announce(noPotMsg, "polite");
      updateWalkHudOnly(noPotMsg);
      return { ok: true, slot: 4, fallback: true, hp: state.hp, message: noPotMsg };
    }
    if (slot === 5) return gatherResourceHere();
    return huntOrAttackNearest(1);
  }

  function spawnCityGroundItems() {
    var sz = getCurrentMapSize();
    var templates = [
      { itemId: "wild_herb", rx: 0.72, ry: 0.76 },
      { itemId: "iron_ore", rx: 0.86, ry: 0.68 },
      { itemId: "bamboo_stalk", rx: 0.68, ry: 0.62 },
      { itemId: "ancient_shard", rx: 0.82, ry: 0.88 },
      { itemId: "earthworm_bait", rx: 0.44, ry: 0.18 },
      { itemId: "wild_herb", rx: 0.34, ry: 0.68 },
      { itemId: "bamboo_stalk", rx: 0.62, ry: 0.28 }
    ];
    state.groundItems = templates.map(function (entry, idx) {
      var def = ITEMS[entry.itemId];
      return {
        uid: "gi_" + Date.now() + "_" + idx,
        itemId: entry.itemId,
        name: def ? def.name : entry.itemId,
        x: Math.max(2, Math.min(sz - 3, Math.round(entry.rx * sz))),
        y: Math.max(2, Math.min(sz - 3, Math.round(entry.ry * sz))),
        qty: 1
      };
    });
    ensureFieldEnemies(true);
  }

  function loadState() {
    var raw = safeStorageGet(STORAGE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (parsed.eraId) state.eraId = parsed.eraId;
          if (parsed.cityId) state.cityId = parsed.cityId;
          if (parsed.districtId) state.districtId = parsed.districtId;
          var sz = getCurrentMapSize();
          if (typeof parsed.posX === "number") state.posX = Math.max(0, Math.min(sz - 1, parsed.posX));
          if (typeof parsed.posY === "number") state.posY = Math.max(0, Math.min(sz - 1, parsed.posY));
          if (typeof parsed.indoorRoom === "string" || parsed.indoorRoom === null) state.indoorRoom = parsed.indoorRoom;
          if (parsed.strideMode) state.strideMode = parsed.strideMode;
          if (typeof parsed.smoothMode === "boolean") state.smoothMode = parsed.smoothMode;
          if (parsed.lastFestivalClaimDay) state.lastFestivalClaimDay = parsed.lastFestivalClaimDay;
          if (parsed.classId) state.classId = parsed.classId;
          if (typeof parsed.gold === "number") state.gold = parsed.gold;
          if (typeof parsed.xp === "number") state.xp = parsed.xp;
          if (typeof parsed.level === "number") state.level = parsed.level;
          if (typeof parsed.hp === "number") state.hp = parsed.hp;
          if (typeof parsed.maxHp === "number") state.maxHp = parsed.maxHp;
          if (typeof parsed.energy === "number") state.energy = parsed.energy;
          if (typeof parsed.maxEnergy === "number") state.maxEnergy = parsed.maxEnergy;
          if (typeof parsed.hunger === "number") state.hunger = parsed.hunger;
          if (typeof parsed.maxHunger === "number") state.maxHunger = parsed.maxHunger;
          if (typeof parsed.luckCharges === "number") state.luckCharges = parsed.luckCharges;
          if (parsed.vehicleId) state.vehicleId = parsed.vehicleId;
          if (Array.isArray(parsed.ownedVehicles)) state.ownedVehicles = parsed.ownedVehicles;
          if (parsed.inventory && typeof parsed.inventory === "object") state.inventory = parsed.inventory;
          if (typeof parsed.rodDurability === "number") state.rodDurability = parsed.rodDurability;
          if (Array.isArray(parsed.activeQuests)) state.activeQuests = parsed.activeQuests;
          if (Array.isArray(parsed.completedQuests)) state.completedQuests = parsed.completedQuests;
          if (Array.isArray(parsed.groundItems) && parsed.groundItems.length) {
            state.groundItems = parsed.groundItems.filter(function (g) { return g && typeof g.x === "number" && typeof g.y === "number"; });
          }
          if (parsed.pet && typeof parsed.pet === "object") state.pet = parsed.pet;
          if (parsed.encyclopedia && typeof parsed.encyclopedia === "object") {
            state.encyclopedia.fish = parsed.encyclopedia.fish || {};
            state.encyclopedia.cities = parsed.encyclopedia.cities || {};
            state.encyclopedia.recipes = parsed.encyclopedia.recipes || {};
            state.encyclopedia.relics = parsed.encyclopedia.relics || {};
            state.encyclopedia.fortunes = parsed.encyclopedia.fortunes || {};
          }
        }
      } catch (_) {}
    }
    state.encyclopedia.cities[state.cityId] = true;
    // Migrate old v15.4 small (<=10) ground items to real-scale city coordinates
    var curSz = getCurrentMapSize();
    if (!state.groundItems || !state.groundItems.length || state.groundItems.every(function (g) { return g.x <= 10 && g.y <= 10; })) {
      spawnCityGroundItems();
    }
    if (state.posX <= 10 && state.posY <= 10 && curSz >= 100 && state.districtId === "square") {
      var sq = getDistrict("square");
      state.posX = sq.x;
      state.posY = sq.y;
    }
  }

  function describeDirection(fromX, fromY, toX, toY) {
    var dx = toX - fromX;
    var dy = toY - fromY;
    var steps = Math.abs(dx) + Math.abs(dy);
    if (steps === 0) return { dirText: "ตรงจุดที่คุณยืนอยู่", steps: 0, pan: 0 };
    var parts = [];
    if (dy < 0) parts.push("เหนือ " + Math.abs(dy) + " ก้าว");
    if (dy > 0) parts.push("ใต้ " + Math.abs(dy) + " ก้าว");
    if (dx < 0) parts.push("ตะวันตก " + Math.abs(dx) + " ก้าว");
    if (dx > 0) parts.push("ตะวันออก " + Math.abs(dx) + " ก้าว");
    var pan = dx === 0 ? 0 : (dx < 0 ? -Math.min(1, Math.abs(dx) / 30) : Math.min(1, Math.abs(dx) / 30));
    return { dirText: parts.join(" และ "), steps: steps, pan: pan };
  }

  function getGroundItemsHere(tolerance) {
    var tol = typeof tolerance === "number" ? tolerance : 2;
    return (state.groundItems || []).filter(function (g) {
      return (Math.abs(g.x - state.posX) + Math.abs(g.y - state.posY)) <= tol;
    });
  }

  // === 1. STRIDE SPEED, SMOOTH MODE, POSITION (R) & STATUS (H) ===
  function cycleStrideMode(explicitMode) {
    var order = ["walk", "brisk", "dash"];
    if (explicitMode && order.indexOf(explicitMode) !== -1) {
      state.strideMode = explicitMode;
    } else {
      var idx = order.indexOf(state.strideMode);
      state.strideMode = order[(idx + 1) % order.length];
    }
    var steps = getStrideStepCount();
    var label = state.strideMode === "walk" ? "เดินปกติ (ทีละ 1 ก้าว)" : (state.strideMode === "brisk" ? "เดินเร็ว (ทีละ 5 ก้าว)" : "วิ่ง/เร่งพาหนะ (ทีละ " + steps + " ก้าว)");
    playWorldSfx("radar", 0);
    saveState();
    var msg = "ปรับความเร็วการเดินเป็น: " + label;
    announce(msg, "polite");
    renderModal();
    return { ok: true, strideMode: state.strideMode, stepsPerMove: steps, message: msg };
  }

  function toggleSmoothMode() {
    state.smoothMode = !state.smoothMode;
    saveState();
    var msg = state.smoothMode ? "เปิดโหมดลื่นสำหรับมือถือและเครื่องสเปกต่ำแล้ว (ลดเสียงสะดุดบน VoiceOver/TalkBack)" : "ปิดโหมดลื่น ใช้เสียงเต็มรูปแบบ";
    announce(msg, "polite");
    renderModal();
    return { ok: true, smoothMode: state.smoothMode, message: msg };
  }


  // =========================================================================
  // v20.0.0 LIVE ONLINE MMORPG ENGINE (DARK HORIZON PRO AUDIO-GAME BENCHMARK)
  // Real-time Firebase /presence, /chat_channels, /admin_broadcast, /world_boss
  // =========================================================================
  var LIVE_DB_URL = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var liveOnline = {
    timer: null,
    activeChannel: "world",
    players: [],
    knownCityPlayerUids: {},
    lastChatTs: Date.now(),
    lastBroadcastTs: 0,
    worldBoss: null,
    targetCycleIdx: -1,
    lastWalkTs: 0
  };

  function getLiveAuth() {
    var uid = "", token = "", alias = "ผู้เดินทาง";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount) {
        if (typeof window.ThaiHistoryOnlineAccount.getCurrentUid === "function") uid = window.ThaiHistoryOnlineAccount.getCurrentUid() || "";
        if (typeof window.ThaiHistoryOnlineAccount.getAccountName === "function") alias = window.ThaiHistoryOnlineAccount.getAccountName() || alias;
      }
      if (!uid && typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser) {
        uid = firebase.auth().currentUser.uid || "";
      }
      if (typeof window !== "undefined" && window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.loadCharacterProfile === "function") {
        var cp = window.ThaiHistoryCharAndOps.loadCharacterProfile();
        if (cp && cp.name) alias = cp.name;
      }
    } catch (_) {}
    var getTok = function () {
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.getIdToken === "function") {
          return Promise.resolve(window.ThaiHistoryOnlineAccount.getIdToken());
        }
        if (typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser) {
          return firebase.auth().currentUser.getIdToken();
        }
      } catch (_) {}
      return Promise.resolve("");
    };
    return { uid: String(uid || ""), alias: String(alias || "ผู้เดินทาง").slice(0, 40), getToken: getTok };
  }

  function syncLivingZoneAmbience(forceFlag) {
    try {
      var ra = (typeof window !== "undefined") ? (window.ThaiHistoryRealAudio || window.THRealAudio) : null;
      if (ra && typeof ra.transitionZoneAmbience === "function") {
        ra.transitionZoneAmbience({
          eraId: state.eraId,
          cityId: state.cityId,
          roomId: state.indoorRoom || state.districtId || "square",
          indoor: Boolean(state.indoorRoom),
          force: Boolean(forceFlag)
        });
      }
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.syncAudioWithSnapshot === "function") {
        window.ThaiHistoryWorldTime.syncAudioWithSnapshot(window.ThaiHistoryWorldTime.getSnapshot({
          eraId: state.eraId,
          cityId: state.cityId,
          roomId: state.indoorRoom || state.districtId || "square",
          districtId: state.districtId,
          indoorRoom: state.indoorRoom
        }));
      }
    } catch (_) {}
  }

  function publishWorldState(reason, extraActivity) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.update === "function") {
        var era = getEra();
        var city = getCity();
        var sz = (city && city.mapSize) ? city.mapSize : 120;
        var norm = (typeof window.ThaiHistoryWorldState.normalizeCoordinates === "function")
          ? window.ThaiHistoryWorldState.normalizeCoordinates(state.posX, state.posY, sz)
          : { x: Math.max(0, Math.min(sz - 1, Math.round(state.posX || 0))), y: Math.max(0, Math.min(sz - 1, Math.round(state.posY || 0))) };
        state.posX = norm.x;
        state.posY = norm.y;
        var roomId = state.indoorRoom || state.districtId || "square";
        var dist = getDistrict(roomId);
        var roomName = state.indoorRoom
          ? ("ภายใน" + dist.name)
          : (dist ? dist.name : "จัตุรัสกลางเมือง");
        window.ThaiHistoryWorldState.update({
          eraId: state.eraId,
          eraName: era ? era.name : state.eraId,
          cityId: state.cityId,
          cityName: city ? city.name : state.cityId,
          roomId: roomId,
          roomName: roomName,
          x: state.posX,
          y: state.posY,
          mapSize: sz,
          level: state.level,
          activity: extraActivity || (state.indoorRoom ? "indoor" : "walking")
        }, { source: "living_world", reason: reason || "sync" });
        if (reason === "city" || reason === "room") {
          syncLivingZoneAmbience(false);
        }
      }
    } catch (_) {}
  }

  function syncToCanonicalLocation(loc) {
    if (!loc || typeof loc !== "object") return { ok: false };
    var ws = (typeof window !== "undefined" && window.ThaiHistoryWorldState) ? window.ThaiHistoryWorldState : null;
    var targetEraId = loc.eraId || state.eraId;
    try {
      if (ws && typeof ws.mapEraForLivingWorld === "function") {
        targetEraId = ws.mapEraForLivingWorld(targetEraId) || targetEraId;
      }
    } catch (_) {}
    var targetEra = ERAS.find(function (e) { return e.id === targetEraId; }) || getEra();
    var targetCity = targetEra.cities.find(function (c) { return c.id === loc.cityId; }) || targetEra.cities[0];
    var changed = (state.eraId !== targetEra.id || state.cityId !== targetCity.id);
    state.eraId = targetEra.id;
    state.cityId = targetCity.id;
    var sz = targetCity.mapSize || 120;
    var sq = getDistrict("square");
    var fallbackX = sq ? sq.x : Math.floor(sz / 2);
    var fallbackY = sq ? sq.y : Math.floor(sz / 2);
    var desiredX = (typeof loc.x === "number" && isFinite(loc.x)) ? loc.x : (changed ? fallbackX : state.posX);
    var desiredY = (typeof loc.y === "number" && isFinite(loc.y)) ? loc.y : (changed ? fallbackY : state.posY);
    var clamped = (ws && typeof ws.normalizeCoordinates === "function")
      ? ws.normalizeCoordinates(desiredX, desiredY, sz)
      : { x: Math.max(0, Math.min(sz - 1, Math.round(desiredX))), y: Math.max(0, Math.min(sz - 1, Math.round(desiredY))) };
    state.posX = clamped.x;
    state.posY = clamped.y;

    var mappedRoom = loc.roomId || "square";
    if (ws && typeof ws.mapRoomForLivingWorld === "function" && !DISTRICTS.some(function (d) { return d.id === mappedRoom; })) {
      mappedRoom = ws.mapRoomForLivingWorld(mappedRoom);
    }
    if (mappedRoom && DISTRICTS.some(function (d) { return d.id === mappedRoom; })) {
      var dObj = getDistrict(mappedRoom);
      state.districtId = dObj.id;
      state.indoorRoom = dObj.hasDoor && loc.roomName && String(loc.roomName).indexOf("ภายใน") === 0 ? dObj.id : null;
    } else {
      state.districtId = "square";
      state.indoorRoom = null;
    }
    state.encyclopedia.cities[state.cityId] = true;
    if (changed) {
      spawnCityGroundItems();
      syncLivingZoneAmbience(true);
    }
    saveState();
    if (modalEl && modalEl.style.display === "block") {
      updateWalkHudOnly("เชื่อมตำแหน่งมายัง " + targetCity.name + " (" + state.posX + ", " + state.posY + ")");
    }
    return { ok: true, eraId: state.eraId, cityId: state.cityId, roomId: state.districtId, x: state.posX, y: state.posY };
  }

  function adjustGold(delta) {
    var d = Math.round(Number(delta) || 0);
    var next = (Number(state.gold) || 0) + d;
    if (next < 0) return { ok: false, gold: state.gold, message: "เหรียญไม่เพียงพอ" };
    state.gold = next;
    saveState();
    return { ok: true, gold: state.gold };
  }

  function getLiveChannelId() {
    if (liveOnline.activeChannel === "city") {
      var cid = String(state.cityId || "sukhothai_capital").toLowerCase().replace(/[^a-z0-9_]/g, "");
      return "room_" + (cid || "sukhothai_capital");
    }
    if (liveOnline.activeChannel === "era") {
      var eid = String(state.eraId || "sukhothai").toLowerCase().replace(/[^a-z_]/g, "");
      return "era_" + (eid || "sukhothai");
    }
    if (liveOnline.activeChannel === "help") return "help";
    return "world";
  }

  function getLiveChannelLabel() {
    if (liveOnline.activeChannel === "city") return "เมือง/ห้องนี้";
    if (liveOnline.activeChannel === "party") return "ปาร์ตี้";
    if (liveOnline.activeChannel === "whisper") return "ส่วนตัว";
    if (liveOnline.activeChannel === "era") return "ยุคนี้";
    if (liveOnline.activeChannel === "help") return "ช่วยเหลือ";
    return "โลก";
  }

  function cycleChatChannel(explicitCh) {
    var order = ["world", "city", "party", "whisper"];
    var allAllowed = ["world", "city", "party", "whisper", "era", "help"];
    if (explicitCh && allAllowed.indexOf(explicitCh) !== -1) liveOnline.activeChannel = explicitCh;
    else liveOnline.activeChannel = order[(order.indexOf(liveOnline.activeChannel) + 1) % order.length];
    liveOnline.lastChatTs = Date.now() - 60000;
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.setChannel === "function") {
        window.ThaiHistoryAudioMMO.setChannel(liveOnline.activeChannel);
      }
    } catch (_) {}
    refreshLiveChatFeedInPlace();
    announce("ช่องแชต " + getLiveChannelLabel(), "polite");
    return { ok: true, channel: liveOnline.activeChannel };
  }

  function getUnifiedOnlinePlayers() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.getOnlinePlayers === "function") {
        var wsList = window.ThaiHistoryAudioMMO.getOnlinePlayers();
        if (Array.isArray(wsList) && wsList.length > 0) return wsList;
      }
    } catch (_) {}
    return liveOnline.players || [];
  }

  function pushLivePresence() {
    publishWorldState("sync");
    if (typeof fetch !== "function") return;
    var auth = getLiveAuth();
    if (!auth.uid) return;
    var city = getCity();
    var era = getEra();
    var roomId = state.indoorRoom || "square";
    var roomName = state.indoorRoom ? getDistrict(state.indoorRoom).name : "จัตุรัสกลางเมือง";
    var centralPm = (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.presence)
      ? window.ThaiHistoryWorldState.presence
      : null;
    if (centralPm && typeof centralPm.isStarted === "function" && centralPm.isStarted() && typeof centralPm.writeNow === "function") {
      centralPm.writeNow({
        alias: auth.alias,
        eraId: state.eraId,
        eraName: era.name,
        cityId: state.cityId,
        cityName: city.name,
        roomId: roomId,
        roomName: roomName,
        x: state.posX,
        y: state.posY,
        level: state.level
      }, false);
      return;
    }
    var payload = (typeof window !== "undefined" && window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.buildPresencePayload === "function")
      ? window.ThaiHistoryWorldState.buildPresencePayload({
          alias: auth.alias,
          eraId: state.eraId,
          eraName: era.name,
          cityId: state.cityId,
          cityName: city.name,
          roomId: roomId,
          roomName: roomName,
          x: state.posX,
          y: state.posY,
          level: state.level,
          ts: Date.now()
        })
      : {
          alias: auth.alias,
          eraId: state.eraId,
          eraName: era.name,
          cityId: state.cityId,
          cityName: city.name,
          roomId: roomId,
          roomName: roomName,
          x: Math.max(0, Math.min(1000, Number(state.posX || 0) || 0)),
          y: Math.max(0, Math.min(1000, Number(state.posY || 0) || 0)),
          level: Math.max(1, Math.min(999, Number(state.level || 1) || 1)),
          locationHidden: false,
          ts: Date.now()
        };
    var connId = (centralPm && typeof centralPm.getConnectionId === "function") ? centralPm.getConnectionId() : "conn_rest0001";
    auth.getToken().then(function (tok) {
      if (!tok) return;
      fetch(LIVE_DB_URL + "/presence/" + encodeURIComponent(auth.uid) + "/" + encodeURIComponent(connId) + ".json?auth=" + encodeURIComponent(tok), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(function () {});
    }).catch(function () {});
  }

  function isMutedSender(alias, uid) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.isPlayerMuted === "function") {
        return window.ThaiHistoryAudioMMO.isPlayerMuted(alias, uid);
      }
    } catch (_) {}
    return false;
  }

  function pollLiveWorldState() {
    if (typeof fetch !== "function") return;
    var auth = getLiveAuth();
    var now = Date.now();
    var centralPm = (typeof window !== "undefined" && window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.presence)
      ? window.ThaiHistoryWorldState.presence
      : null;

    // 1. Online presence: reuse central Presence Manager cache when active (0 extra RTDB reads!)
    function applyPresenceList(active) {
      var curCityUids = {};
      active.forEach(function (p) {
        if (!p || !p.uid) return;
        if (p.uid !== auth.uid && !p.locationHidden && p.cityId === state.cityId) {
          curCityUids[p.uid] = p.alias || "ผู้เล่น";
          if (!liveOnline.knownCityPlayerUids[p.uid]) {
            playWorldSfx("radar", 0.3);
            announce((p.alias || "ผู้เล่น") + " เข้าสู่" + getCity().name, "polite");
          }
        }
      });
      liveOnline.players = active;
      liveOnline.knownCityPlayerUids = curCityUids;
      var badge = modalEl ? modalEl.querySelector("#lw-online-count") : null;
      if (badge) badge.textContent = "ออนไลน์ " + Math.max(1, active.length) + " คน";
    }

    if (centralPm && typeof centralPm.isStarted === "function" && centralPm.isStarted() && typeof centralPm.getPlayers === "function") {
      applyPresenceList(centralPm.getPlayers());
    } else {
      fetch(LIVE_DB_URL + "/presence.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || typeof data !== "object") return;
        var active = [];
        if (centralPm && typeof centralPm.normalizePresenceMap === "function") {
          active = centralPm.normalizePresenceMap(data, 90000);
        } else {
          Object.keys(data).forEach(function (uid) {
            var entry = data[uid];
            if (!entry || typeof entry !== "object") return;
            if (typeof entry.ts === "number") {
              if ((now - entry.ts) <= 90000) active.push(Object.assign({ uid: uid }, entry));
            } else {
              var best = null;
              Object.keys(entry).forEach(function (cid) {
                var c = entry[cid];
                if (c && typeof c === "object" && typeof c.ts === "number" && (now - c.ts) <= 90000) {
                  if (!best || c.ts >= best.ts) best = Object.assign({ uid: uid }, c);
                }
              });
              if (best) active.push(best);
            }
          });
        }
        applyPresenceList(active);
      }).catch(function () {});
    }

    // 2. Poll active live chat channel (limitToLast=50 + consistent Mute/Block filter)
    var chId = getLiveChannelId();
    fetch(LIVE_DB_URL + "/chat_channels/" + encodeURIComponent(chId) + ".json?orderBy=%22ts%22&limitToLast=50").then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (!data || typeof data !== "object") return;
      var msgs = Object.keys(data).map(function (k) { return data[k]; }).filter(function (m) {
        return m && typeof m.ts === "number" && m.text && !isMutedSender(m.alias, m.uid);
      });
      msgs.sort(function (a, b) { return a.ts - b.ts; });
      msgs.forEach(function (m) {
        if (m.ts > liveOnline.lastChatTs) {
          liveOnline.lastChatTs = m.ts;
          if (m.uid !== auth.uid) {
            playWorldSfx("pickup", 0);
            announce("[" + getLiveChannelLabel() + "] " + (m.alias || "ผู้เล่น") + ": " + m.text, "polite");
          }
        }
      });
    }).catch(function () {});

    // 3. Poll GM broadcast
    fetch(LIVE_DB_URL + "/admin_broadcast.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
      if (b && b.message && typeof b.ts === "number" && b.ts > liveOnline.lastBroadcastTs) {
        var isFirst = (liveOnline.lastBroadcastTs === 0);
        liveOnline.lastBroadcastTs = b.ts;
        if (!isFirst && (now - b.ts) < 300000) {
          playWorldSfx("quest", 0);
          announce("ประกาศจากผู้ดูแล: " + b.message, "assertive");
        }
      }
    }).catch(function () {});

    // 4. Poll World Boss
    fetch(LIVE_DB_URL + "/world_boss.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (wb) {
      if (wb && wb.name) liveOnline.worldBoss = wb;
    }).catch(function () {});
  }

  function sendLiveChatMessage(text) {
    var clean = String(text || "").trim().slice(0, 240);
    if (!clean) return { ok: false, message: "พิมพ์ข้อความก่อนส่ง" };
    if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.sendChat === "function") {
      var mappedCh = liveOnline.channel === "room" ? "city" : "world";
      var res = window.ThaiHistoryAudioMMO.sendChat(clean, mappedCh);
      if (res && res.ok) {
        updateWalkHudOnly(res.message || clean);
      }
      return res;
    }
    var auth = getLiveAuth();
    var chId = getLiveChannelId();
    var localLine = "[" + getLiveChannelLabel() + "] " + auth.alias + ": " + clean;
    announce(localLine, "polite");
    updateWalkHudOnly(localLine);
    if (typeof fetch !== "function" || !auth.uid) {
      return { ok: true, localOnly: true, message: localLine };
    }
    var payload = { alias: auth.alias, text: clean, ts: Date.now(), uid: auth.uid };
    auth.getToken().then(function (tok) {
      if (!tok) return;
      fetch(LIVE_DB_URL + "/chat_channels/" + encodeURIComponent(chId) + ".json?auth=" + encodeURIComponent(tok), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (r && r.ok) {
          fetch(LIVE_DB_URL + "/chat_rate_limit/" + encodeURIComponent(auth.uid) + ".json?auth=" + encodeURIComponent(tok), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ".sv": "timestamp" })
          }).catch(function () {});
        }
      }).catch(function () {});
    }).catch(function () {});
    return { ok: true, message: localLine };
  }

  function announceWhosOnline() {
    var auth = getLiveAuth();
    var all = getUnifiedOnlinePlayers();
    var total = Math.max(1, all.length);
    var inCity = all.filter(function (p) { return p.uid !== auth.uid && !p.locationHidden && p.cityId === state.cityId; });
    var others = all.filter(function (p) { return p.uid !== auth.uid; });
    var parts = ["ออนไลน์ทั้งหมด " + total + " คน"];
    if (inCity.length > 0) {
      var list = inCity.slice(0, 5).map(function (p) {
        var dir = describeDirection(state.posX, state.posY, Number(p.x || 0), Number(p.y || 0));
        var roomNote = p.roomName ? (" (" + p.roomName + ")") : "";
        return (p.alias || "ผู้เล่น") + roomNote + " " + dir.dirText;
      });
      parts.push("ในเมืองนี้: " + list.join(", "));
    } else if (others.length > 0) {
      var otherList = others.slice(0, 4).map(function (p) {
        if (p.locationHidden) return (p.alias || "ผู้เล่น") + " (ซ่อนตำแหน่ง)";
        return (p.alias || "ผู้เล่น") + " อยู่ที่ " + (p.cityName || p.eraName || "เมืองอื่น") + (p.roomName ? (" - " + p.roomName) : "");
      });
      parts.push("ในเมืองนี้มีคุณคนเดียว | ผู้เล่นอื่น: " + otherList.join(", "));
    } else {
      parts.push("ในเมืองนี้มีคุณคนเดียว");
    }
    if (others.length > 0) {
      parts.push("เปิดแท็บสังคมหรือกด F2 เพื่อโต้ตอบกับผู้เล่น");
    }
    var msg = parts.join(" | ");
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    return { ok: true, total: total, inCity: inCity.length, message: msg };
  }

  function announceWorldBossAndOnline() {
    var wb = liveOnline.worldBoss;
    var parts = [];
    if (wb && wb.name) {
      parts.push("บอสโลก: " + wb.name + " เลือด " + wb.hp + "/" + wb.maxHp);
    } else {
      parts.push("ยังไม่มีบอสโลกเกิด");
    }
    parts.push("ออนไลน์ " + Math.max(1, (liveOnline.players || []).length) + " คน");
    var msg = parts.join(" | ");
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    return { ok: true, message: msg };
  }

  var autoBeaconState = { active: false, timer: null };

  function emitTarget3DPing(targetObj, info) {
    if (!targetObj || !info) return;
    var played3D = false;
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.play3DSfx === "function") {
        played3D = Boolean(window.THRealAudio.play3DSfx("radar_beacon", {
          x: Number(targetObj.x || 0),
          y: Number(targetObj.y || 0),
          listenerX: Number(state.posX || 0),
          listenerY: Number(state.posY || 0),
          maxDistance: 45
        }, { volume: 0.72 }));
      }
    } catch (_) {}
    if (!played3D) {
      if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && window.ThaiHistoryAudioMMO.sfx) {
        window.ThaiHistoryAudioMMO.sfx.beaconPing(info.pan, info.steps);
      } else {
        playWorldSfx("radar", info.pan);
      }
    }
  }

  function stopAutoBeacon(silent) {
    var wasActive = autoBeaconState.active;
    autoBeaconState.active = false;
    if (autoBeaconState.timer) {
      clearTimeout(autoBeaconState.timer);
      autoBeaconState.timer = null;
    }
    if (wasActive && !silent) {
      announce("ปิดเสียงนำทาง 3 มิติอัตโนมัติแล้ว", "polite");
    }
    return { ok: true, active: false };
  }

  function scheduleNextAutoBeaconPulse() {
    if (!autoBeaconState.active) return;
    if (!state.trackedTarget) {
      stopAutoBeacon(true);
      return;
    }
    var info = describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y);
    if (info.steps <= 1) {
      var arrivedName = state.trackedTarget.name;
      stopAutoBeacon(true);
      playWorldSfx("pickup", 0);
      announce("ถึงเป้าหมาย " + arrivedName + " แล้ว ปิดเสียงนำทางอัตโนมัติ", "polite");
      return;
    }
    // Faster sonar pulse as player gets closer (classic STW/BGT tracker feel: 1100ms..2400ms)
    var delayMs = Math.max(1100, Math.min(2400, 950 + info.steps * 45));
    autoBeaconState.timer = setTimeout(function () {
      autoBeaconState.timer = null;
      if (!autoBeaconState.active || !state.trackedTarget) return;
      if (typeof document !== "undefined" && document.hidden) {
        // Sleep cleanly while tab is hidden to save battery, resume automatically later
        autoBeaconState.timer = setTimeout(scheduleNextAutoBeaconPulse, 2500);
        return;
      }
      var curInfo = describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y);
      if (curInfo.steps <= 1) {
        var doneName = state.trackedTarget.name;
        stopAutoBeacon(true);
        playWorldSfx("pickup", 0);
        announce("ถึงเป้าหมาย " + doneName + " แล้ว ปิดเสียงนำทางอัตโนมัติ", "polite");
        return;
      }
      emitTarget3DPing(state.trackedTarget, curInfo);
      scheduleNextAutoBeaconPulse();
    }, delayMs);
  }

  function toggleAutoBeacon() {
    if (autoBeaconState.active) {
      return stopAutoBeacon(false);
    }
    if (!state.trackedTarget || describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y).steps <= 1) {
      for (var tries = 0; tries < 6; tries++) {
        cycleNearbyTargetStereo();
        if (state.trackedTarget && describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y).steps > 1) {
          break;
        }
      }
    }
    if (!state.trackedTarget) {
      var noT = "ยังไม่มีเป้าหมายใกล้ตัวสำหรับเปิดเสียงนำทางอัตโนมัติ";
      announce(noT, "polite");
      return { ok: false, active: false, message: noT };
    }
    autoBeaconState.active = true;
    var info = describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y);
    emitTarget3DPing(state.trackedTarget, info);
    scheduleNextAutoBeaconPulse();
    var msg = "เปิดเสียงนำทาง 3 มิติอัตโนมัติไปยัง " + state.trackedTarget.name + " (" + info.dirText + ") กด V อีกครั้งเพื่อปิด";
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    return { ok: true, active: true, target: state.trackedTarget, message: msg };
  }

  function lookAroundHere() {
    var city = getCity();
    var terrain = getTerrainAt(state.posX, state.posY);
    var lmHere = getDistrictAt(state.posX, state.posY, 2);
    var spot = state.indoorRoom
      ? ("อยู่ใน" + getDistrict(state.indoorRoom).name)
      : (lmHere ? ("หน้า" + lmHere.name) : ("พื้น" + getTerrainLabel(terrain)));
    var parts = [spot + " " + city.name + " พิกัด " + state.posX + ", " + state.posY];

    var itemsHere = (state.groundItems || []).filter(function (g) {
      return Math.abs(g.x - state.posX) <= 2 && Math.abs(g.y - state.posY) <= 2;
    });
    if (itemsHere.length) {
      parts.push("บนพื้นมี " + itemsHere.slice(0, 3).map(function (i) { return i.name; }).join(", "));
    }

    var enemies = ensureFieldEnemies(false) || [];
    if (enemies.length) {
      var bestE = null;
      var bestED = 99999;
      enemies.forEach(function (fe) {
        var d = Math.abs(fe.x - state.posX) + Math.abs(fe.y - state.posY);
        if (d < bestED) { bestED = d; bestE = fe; }
      });
      if (bestE) {
        var eInfo = describeDirection(state.posX, state.posY, bestE.x, bestE.y);
        parts.push("ศัตรูใกล้สุด " + bestE.name + " " + eInfo.dirText);
      }
    }

    var auth = getLiveAuth();
    var samePlayers = (liveOnline.players || []).filter(function (p) {
      return p && p.uid !== auth.uid && p.cityId === state.cityId;
    });
    if (samePlayers.length) {
      var p0 = samePlayers[0];
      var pInfo = describeDirection(state.posX, state.posY, Number(p0.x || 0), Number(p0.y || 0));
      parts.push("ผู้เล่นใกล้สุด " + (p0.alias || "นักเดินทาง") + " " + pInfo.dirText);
    }

    var nearestLm = null;
    var bestLD = 99999;
    getCityLandmarks().forEach(function (lm) {
      var d = Math.abs(lm.x - state.posX) + Math.abs(lm.y - state.posY);
      if (d > 2 && d < bestLD) { bestLD = d; nearestLm = lm; }
    });
    if (nearestLm) {
      var lInfo = describeDirection(state.posX, state.posY, nearestLm.x, nearestLm.y);
      parts.push("สถานที่ใกล้สุด " + nearestLm.name + " " + lInfo.dirText);
    }

    var msg = parts.join(" | ");
    if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
      window.THRealAudio.playRealSfx("menu_tick", { volume: 0.42 });
    }
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    return { ok: true, message: msg };
  }

  function readSurvivalNeeds() {
    var hp = Math.max(0, Math.round(Number(state.hp) || 0));
    var maxHp = Math.max(1, Math.round(Number(state.maxHp) || 100));
    var en = Math.max(0, Math.round(Number(state.energy) || 0));
    var maxEn = Math.max(1, Math.round(Number(state.maxEnergy) || 100));
    var hunger = Math.max(0, Math.round(Number(state.hunger) || 0));
    var gold = Math.max(0, Math.round(Number(state.gold) || 0));
    var lv = Math.max(1, Math.round(Number(state.level) || 1));
    var timeNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.getSnapshot === "function") {
        var snap = window.ThaiHistoryWorldTime.getSnapshot();
        if (snap && snap.gameTime && snap.weather) {
          timeNote = " | เวลา " + (snap.gameTime.clockText || "") + " " + (snap.weather.label || "");
        }
      }
    } catch (_) {}
    var warn = "";
    if (hp <= Math.round(maxHp * 0.3)) warn += " เตือนเลือดต่ำ";
    if (hunger <= 25) warn += " เตือนกำลังหิว";
    if (en <= 20) warn += " เตือนอ่อนแรง";
    var msg = "เลือด " + hp + "/" + maxHp + " | แรงกาย " + en + "/" + maxEn + " | อิ่ม " + hunger + "/100 | เงิน " + gold + " เหรียญ | เลเวล " + lv + timeNote + warn;
    if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
      window.THRealAudio.playRealSfx("menu_tick", { volume: 0.4 });
    }
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    return { ok: true, hp: hp, maxHp: maxHp, energy: en, hunger: hunger, gold: gold, level: lv, message: msg };
  }

  function cycleNearbyTargetStereo() {
    var auth = getLiveAuth();
    var targets = [];
    (liveOnline.players || []).forEach(function (p) {
      if (p.uid !== auth.uid && p.cityId === state.cityId) {
        targets.push({ type: "player", name: "ผู้เล่น " + (p.alias || "ออนไลน์"), x: Number(p.x || 0), y: Number(p.y || 0) });
      }
    });
    (ensureFieldEnemies(false) || []).forEach(function (fe) {
      targets.push({ type: "enemy", name: "ศัตรู " + fe.name + " (เลือด " + fe.hp + "/" + fe.maxHp + ")", x: fe.x, y: fe.y });
    });
    (state.groundItems || []).forEach(function (g) {
      targets.push({ type: "item", name: g.name, x: g.x, y: g.y });
    });
    getCityLandmarks().forEach(function (lm) {
      targets.push({ type: "landmark", name: lm.name, x: lm.x, y: lm.y });
    });
    if (targets.length === 0) { announce("ไม่มีเป้าหมายรอบตัว", "polite"); return; }
    targets.sort(function (a, b) {
      return (Math.abs(a.x - state.posX) + Math.abs(a.y - state.posY)) - (Math.abs(b.x - state.posX) + Math.abs(b.y - state.posY));
    });
    liveOnline.targetCycleIdx = (liveOnline.targetCycleIdx + 1) % targets.length;
    var t = targets[liveOnline.targetCycleIdx];
    state.trackedTarget = { type: t.type, name: t.name, x: t.x, y: t.y };
    var info = describeDirection(state.posX, state.posY, t.x, t.y);
    emitTarget3DPing(t, info);
    var msg = t.name + " " + info.dirText;
    announce(msg, "polite");
    updateWalkHudOnly(msg);
    return { ok: true, target: t, message: msg };
  }

  function pingLockedBeacon() {
    if (!state.trackedTarget) { announce("ยังไม่ได้ล็อกเป้า กด J เพื่อวนหาเป้าใกล้ตัว", "polite"); return; }
    var info = describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y);
    emitTarget3DPing(state.trackedTarget, info);
    announce(state.trackedTarget.name + " " + info.dirText, "polite");
  }

  function quickConsumeEnergy() {
    var inv = state.inventory || {};
    var keys = Object.keys(inv).filter(function (k) { return inv[k] > 0 && ITEMS[k] && (ITEMS[k].energyRestore || ITEMS[k].hungerRestore); });
    if (keys.length > 0) return useConsumable(keys[0]);
    announce("ไม่มีอาหารหรือน้ำในกระเป๋า", "polite");
    return { ok: false };
  }

  function startLiveOnlineSync() {
    stopLiveOnlineSync();
    publishWorldState("city");
    var hasRealtimeWs = (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.startRealtime === "function");
    if (hasRealtimeWs) {
      try { window.ThaiHistoryAudioMMO.syncMyPresenceNow(true); } catch (_) {}
      // Event-driven WebSocket handles presence & chat with zero 6-second REST polling!
      return;
    }
    pushLivePresence();
    pollLiveWorldState();
    if (typeof setInterval === "function") {
      liveOnline.timer = setInterval(function () {
        if (typeof document !== "undefined" && document.hidden) return;
        if (!modalEl || modalEl.style.display !== "block") { stopLiveOnlineSync(); return; }
        pushLivePresence();
        pollLiveWorldState();
      }, 35000);
    }
  }

  function stopLiveOnlineSync() {
    if (liveOnline.timer && typeof clearInterval === "function") {
      clearInterval(liveOnline.timer);
      liveOnline.timer = null;
    }
  }

  function readPosition() {
    var city = getCity();
    var sz = getCurrentMapSize();
    var curLm = getDistrictAt(state.posX, state.posY, 2);
    var spot = state.indoorRoom ? ("ใน" + getDistrict(state.indoorRoom).name) : (curLm ? "หน้า" + curLm.name : getTerrainLabel(getTerrainAt(state.posX, state.posY)));
    var trackNote = "";
    if (state.trackedTarget) {
      var info = describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y);
      trackNote = " | เป้า " + state.trackedTarget.name + " " + info.dirText;
    }
    var msg = state.posX + ", " + state.posY + " " + spot + " " + city.name + trackNote;
    announce(msg, "polite");
    return { ok: true, x: state.posX, y: state.posY, mapSize: sz, indoorRoom: state.indoorRoom, message: msg };
  }

  function readQuickStatus() {
    var hpPart = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.getState === "function") {
        var rs = window.ThaiHistoryRPG.getState();
        var rds = window.ThaiHistoryRPG.getDerivedStats();
        hpPart = " เลือด " + rs.hp + "/" + rds.maxHp + " มานา " + rs.mp + "/" + rds.maxMp;
      }
    } catch (_) {}
    var onlineN = Math.max(1, (liveOnline.players || []).length);
    var msg = "Lv." + state.level + hpPart + " แรง " + state.energy + "/" + state.maxEnergy + " อิ่ม " + state.hunger + "% เหรียญ " + state.gold + " ออนไลน์ " + onlineN + " คน";
    announce(msg, "polite");
    return { ok: true, message: msg };
  }

  // === 2. REAL-SCALE 2D WALKING WITH SMART SNAP-STOP & CLOSED INDOOR ROOMS ===
  function syncVpsZoneNow() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected()) {
        window.ThaiHistoryVpsClient.changeZone({
          eraId: state.eraId || "sukhothai",
          cityId: state.cityId || "sukhothai_city",
          roomId: state.indoorRoom || state.districtId || "town_square",
          x: state.posX,
          y: state.posY
        });
      }
    } catch (_) {}
  }

  function enterBuilding(landmarkId) {
    var target = landmarkId ? getDistrict(landmarkId) : getDistrictAt(state.posX, state.posY, 3);
    if (!target || !target.hasDoor) {
      var noDoor = "ตรงพิกัด (" + state.posX + ", " + state.posY + ") ไม่มีประตูอาคารให้เข้า (สถานที่ที่มีประตูเข้าคือ เรือนตลาด โรงช่าง ศาลาวัด โรงคอกพาหนะ และซากโบราณสถาน)";
      announce(noDoor, "assertive");
      return { ok: false, message: noDoor };
    }
    var dist = Math.abs(target.x - state.posX) + Math.abs(target.y - state.posY);
    if (dist > 3) {
      var dir = describeDirection(state.posX, state.posY, target.x, target.y);
      var tooFar = "คุณยังอยู่ห่างจากประตู" + target.name + " (" + dir.dirText + ") ต้องเดินไปหน้าประตูก่อนจึงจะเปิดเข้าไปได้";
      announce(tooFar, "assertive");
      return { ok: false, message: tooFar };
    }
    state.posX = target.x;
    state.posY = target.y;
    state.districtId = target.id;
    state.indoorRoom = target.id;
    playWorldSfx("door_open", 0);
    saveState();
    publishWorldState("room", "indoor");
    syncVpsZoneNow();
    var envNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.onLocationChange === "function") {
        var locRes = window.ThaiHistoryWorldTime.onLocationChange({
          eraId: state.eraId,
          cityId: state.cityId,
          roomId: target.id,
          districtId: target.id,
          indoorRoom: target.id
        });
        if (locRes && locRes.snapshot && locRes.snapshot.facility && locRes.snapshot.facility.message) {
          envNote = " | " + locRes.snapshot.facility.message;
        }
      }
    } catch (_) {}
    var msg = "เปิดประตูเดินเข้าไปภายใน" + target.name + "แล้ว | " + target.desc + envNote + " (กดปุ่มออกจากอาคาร หรือ Backspace เพื่อกลับออกไปบนถนน)";
    announce(msg, "polite");
    renderModal();
    return { ok: true, indoorRoom: target.id, message: msg };
  }

  function exitBuilding() {
    if (!state.indoorRoom) {
      var alreadyOut = "คุณอยู่กลางแจ้งบนถนนในเมืองอยู่แล้ว";
      announce(alreadyOut, "polite");
      return { ok: false, message: alreadyOut };
    }
    var prev = getDistrict(state.indoorRoom);
    state.indoorRoom = null;
    playWorldSfx("door_close", 0);
    saveState();
    publishWorldState("room", "walking");
    syncVpsZoneNow();
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.onLocationChange === "function") {
        window.ThaiHistoryWorldTime.onLocationChange({
          eraId: state.eraId,
          cityId: state.cityId,
          roomId: state.districtId || "square",
          districtId: state.districtId || "square",
          indoorRoom: null
        });
      }
    } catch (_) {}
    var msg = "เปิดประตูเดินออกจาก" + prev.name + " กลับมาบนถนนพิกัด (" + state.posX + ", " + state.posY + ") แล้ว";
    announce(msg, "polite");
    renderModal();
    return { ok: true, indoorRoom: null, x: state.posX, y: state.posY, message: msg };
  }

  function moveStep(direction, customSteps) {
    if (state.defense.active) {
      var msgD = "คุณกำลังอยู่ในมินิเกมป้องกันขบวนเสบียง กดปุ่มป้องกันซ้าย กลาง หรือขวาให้จบก่อน";
      announce(msgD, "assertive");
      return { ok: false, message: msgD };
    }
    if (state.indoorRoom) {
      var inMsg = "คุณอยู่ภายในอาคาร" + getDistrict(state.indoorRoom).name + " กดปุ่มออกจากอาคาร (Backspace) ก่อนจึงจะเดินบนถนนเมืองต่อได้";
      announce(inMsg, "assertive");
      return { ok: false, blocked: true, indoor: true, message: inMsg };
    }
    if (state.fishing.phase !== "idle") cancelFishing();

    var dx = 0, dy = 0, dirName = "";
    if (direction === "north" || direction === "up") { dy = -1; dirName = "ทิศเหนือ"; }
    else if (direction === "south" || direction === "down") { dy = 1; dirName = "ทิศใต้"; }
    else if (direction === "west" || direction === "left") { dx = -1; dirName = "ทิศตะวันตก"; }
    else if (direction === "east" || direction === "right") { dx = 1; dirName = "ทิศตะวันออก"; }
    else return { ok: false, message: "ทิศทางไม่ถูกต้อง" };

    var sz = getCurrentMapSize();
    var maxSteps = typeof customSteps === "number" ? Math.max(1, customSteps) : getStrideStepCount();
    var moved = 0;
    var hitWall = false;
    var snappedReason = "";

    for (var s = 0; s < maxSteps; s++) {
      var nx = state.posX + dx;
      var ny = state.posY + dy;
      if (nx < 0 || nx >= sz || ny < 0 || ny >= sz) {
        hitWall = true;
        break;
      }
      state.posX = nx;
      state.posY = ny;
      moved += 1;

      // Smart snap-stop: if player passes right onto a landmark door or ground item while striding fast, stop there cleanly!
      if (maxSteps > 1) {
        var lmCheck = getDistrictAt(state.posX, state.posY, 0);
        if (lmCheck) { snappedReason = "หยุดตรงหน้า" + lmCheck.name; break; }
        var itemCheck = getGroundItemsHere(0);
        if (itemCheck.length > 0) { snappedReason = "หยุดตรงของตกบนพื้น"; break; }
      }
    }

    if (moved === 0 && hitWall) {
      playWorldSfx("bump", dx < 0 ? -0.85 : (dx > 0 ? 0.85 : 0));
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.playWallBumpCue === "function") {
          window.ThaiHistoryV34AudioStudio.playWallBumpCue(direction);
        }
      } catch (_) {}
      var wallMsg = "ชนกำแพงทาง" + dirName;
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryUD) {
          window.ThaiHistoryUD.showSoundCaption("ชนกำแพง", "เสียงชนกำแพงทาง" + dirName, "warn");
          window.ThaiHistoryUD.vibrate("wall");
        }
        if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerWallBump === "function") {
          window.ThaiHistoryVisualStage.triggerWallBump(direction);
        }
      } catch (_) {}
      updateWalkHudOnly(wallMsg);
      return { ok: false, blocked: true, x: state.posX, y: state.posY, message: wallMsg };
    }

    if (moved >= 5) consumeHunger(1);
    if (Number(state.hp) <= 25 || Number(state.hunger) <= 15) {
      if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.playLowVitalityCue === "function") {
        try { window.ThaiHistoryV34AudioStudio.playLowVitalityCue(); } catch (_) {}
      }
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryUD) {
          window.ThaiHistoryUD.showSoundCaption("เตือนพลังชีวิต", "เลือดหรือความอิ่มอยู่ในระดับต่ำมาก (" + state.hp + " HP / ความอิ่ม " + state.hunger + ")", "danger");
          window.ThaiHistoryUD.vibrate("warn");
        }
      } catch (_) {}
    }
    if (typeof window !== "undefined" && window.ThaiHistoryLivingSurvival && typeof window.ThaiHistoryLivingSurvival.advanceEnvironmentTick === "function") { window.ThaiHistoryLivingSurvival.advanceEnvironmentTick(moved); }
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.onWalkStep === "function") {
        window.ThaiHistoryWorldTime.onWalkStep({
          eraId: state.eraId,
          cityId: state.cityId,
          roomId: state.indoorRoom || state.districtId || "square",
          districtId: state.districtId || "square",
          indoorRoom: state.indoorRoom,
          hasUmbrella: getItemCount("thai_umbrella") > 0
        });
      }
    } catch (_) {}
    var terrain = getTerrainAt(state.posX, state.posY);
    playTerrainFootstep(terrain);
    syncLiveAmbience();

    var landmark = getDistrictAt(state.posX, state.posY, 2);
    if (landmark) state.districtId = landmark.id;
    var hereItems = getGroundItemsHere(2);

    // Survive the Wild / Dark Horizon audio-game rule:
    // NEVER spam coordinates on every step! Speak ONLY on terrain change, landmark arrival, item pickup, or wall bump.
    var spokenParts = [];
    if (terrain !== lastTerrainSpoken) {
      lastTerrainSpoken = terrain;
      spokenParts.push(getTerrainLabel(terrain));
    }
    if (landmark) {
      if (lastLandmarkSpokenId !== landmark.id) {
        lastLandmarkSpokenId = landmark.id;
        playWorldSfx("radar", 0);
        if (landmark.hasDoor) {
          spokenParts.push("หน้าประตู" + landmark.name);
        } else {
          spokenParts.push(landmark.name);
        }
      }
    } else {
      lastLandmarkSpokenId = "";
    }
    if (hereItems.length > 0) {
      playWorldSfx("pickup", 0);
      spokenParts.push("พบ" + hereItems.map(function (i) { return i.name; }).join(", "));
    }

    var quietLog = "พิกัด (" + state.posX + ", " + state.posY + ") " + getTerrainLabel(terrain);
    var spokenMsg = spokenParts.join(" | ");
    saveState();
    publishWorldState("walk", "walking");
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected()) {
        window.ThaiHistoryVpsClient.move({ dx: dx * moved, dy: dy * moved, x: state.posX, y: state.posY });
      }
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerPlayerMove === "function") {
        window.ThaiHistoryVisualStage.triggerPlayerMove(direction);
      }
    } catch (_) {}
    if (spokenMsg) {
      announce(spokenMsg, "polite");
      updateWalkHudOnly(spokenMsg);
    } else {
      state.lastLog = quietLog;
      updateWalkHudOnly("");
    }
    // Pro Audio-Game Mode (v19.3.0): NEVER destroy #lw-walk-stage via renderModal() while walking!
    // Keeps NVDA/VoiceOver focus 100% locked with zero re-announcement flicker.
    return {
      ok: true,
      moved: moved,
      x: state.posX,
      y: state.posY,
      terrain: terrain,
      landmark: landmark ? landmark.id : null,
      itemsHere: hereItems,
      message: spokenMsg || quietLog
    };
  }

  // === 3. TARGET TRACKER & COMPASS AUTO-WALK (N / Shift+A / Shift+N) ===
  function trackTarget(type, idOrIndex) {
    if (type === "nearest_item") {
      var best = null;
      var bestSteps = 999999;
      (state.groundItems || []).forEach(function (g) {
        var info = describeDirection(state.posX, state.posY, g.x, g.y);
        if (info.steps < bestSteps) { bestSteps = info.steps; best = g; }
      });
      if (!best) {
        var noI = "ไม่มีของบนพื้นเหลือให้ล็อกเป้า กดสำรวจพื้นที่เพื่อหาของรอบใหม่";
        announce(noI, "assertive");
        return { ok: false, message: noI };
      }
      state.trackedTarget = { type: "item", id: best.uid, name: best.name, x: best.x, y: best.y };
    } else {
      var lm = getDistrict(idOrIndex);
      if (!lm) return { ok: false, message: "ไม่พบสถานที่ที่จะล็อกเป้า" };
      state.trackedTarget = { type: "landmark", id: lm.id, name: lm.name, x: lm.x, y: lm.y };
    }
    var infoT = describeDirection(state.posX, state.posY, state.trackedTarget.x, state.trackedTarget.y);
    playWorldSfx("radar", infoT.pan);
    var msg = "ล็อกเป้าเข็มทิศไปที่ " + state.trackedTarget.name + " (พิกัด " + state.trackedTarget.x + ", " + state.trackedTarget.y + ") อยู่ทาง" + infoT.dirText + " กด Shift+N หรือปุ่มเดินตามเข็มทิศเพื่อก้าวไปหา";
    announce(msg, "polite");
    renderModal();
    return { ok: true, target: state.trackedTarget, steps: infoT.steps, message: msg };
  }

  function stepTowardTarget() {
    if (state.indoorRoom) {
      exitBuilding();
    }
    if (!state.trackedTarget) {
      var noT = "ยังไม่ได้ล็อกเป้าหมาย กด Shift+A เพื่อล็อกของใกล้สุด หรือเลือกสถานที่ในแถบนำทางก่อน";
      announce(noT, "assertive");
      return { ok: false, message: noT };
    }
    var tx = state.trackedTarget.x;
    var ty = state.trackedTarget.y;
    var budget = Math.max(15, getStrideStepCount() * 2);
    var moved = 0;

    while (moved < budget && (state.posX !== tx || state.posY !== ty)) {
      if (state.posX < tx) state.posX += 1;
      else if (state.posX > tx) state.posX -= 1;
      else if (state.posY < ty) state.posY += 1;
      else if (state.posY > ty) state.posY -= 1;
      moved += 1;
    }

    if (moved >= 10) consumeHunger(1);
    playTerrainFootstep(getTerrainAt(state.posX, state.posY));

    var info = describeDirection(state.posX, state.posY, tx, ty);
    var arrived = info.steps === 0;
    var lm = getDistrictAt(state.posX, state.posY, 2);
    if (lm) state.districtId = lm.id;

    var msg = "";
    if (arrived) {
      playWorldSfx("pickup", 0);
      if (state.trackedTarget.type === "landmark" && lm && lm.hasDoor) {
        msg = "เดินตามเข็มทิศมาถึงหน้าประตู" + lm.name + " (พิกัด " + state.posX + ", " + state.posY + ") แล้ว! กด Enter หรือปุ่มเข้าอาคารเพื่อเข้าไปข้างใน";
      } else if (state.trackedTarget.type === "item") {
        msg = "เดินตามเข็มทิศมาถึงจุดที่ " + state.trackedTarget.name + " ตกอยู่ (พิกัด " + state.posX + ", " + state.posY + ") แล้ว! กด Space หรือปุ่มหยิบของเพื่อเก็บ";
      } else {
        msg = "เดินตามเข็มทิศมาถึง" + state.trackedTarget.name + " (พิกัด " + state.posX + ", " + state.posY + ") แล้ว!";
      }
    } else {
      playWorldSfx("radar", info.pan);
      msg = "ก้าวตามเข็มทิศไป " + moved + " ก้าว (พิกัด " + state.posX + ", " + state.posY + ") เหลืออีก " + info.steps + " ก้าว (" + info.dirText + ") จะถึง " + state.trackedTarget.name;
    }

    saveState();
    publishWorldState("walk", "walking");
    announce(msg, "polite");
    renderModal();
    return { ok: true, arrived: arrived, moved: moved, remaining: info.steps, x: state.posX, y: state.posY, message: msg };
  }

  // Backward-compatible helper: moves to landmark and enters door if indoor building
  function walkToDistrict(districtId) {
    var target = getDistrict(districtId);
    if (!target) return { ok: false, message: "ไม่พบจุดหมายในเมืองนี้" };
    state.posX = target.x;
    state.posY = target.y;
    state.districtId = target.id;
    state.indoorRoom = target.hasDoor ? target.id : null;
    playTerrainFootstep(target.terrain);
    saveState();
    publishWorldState("room", state.indoorRoom ? "indoor" : "walking");
    syncVpsZoneNow();
    var msg = "เดินมาถึง" + target.name + " (พิกัด " + target.x + ", " + target.y + ") " + target.desc;
    announce(msg, "polite");
    renderModal();
    return { ok: true, district: target, x: target.x, y: target.y, indoorRoom: state.indoorRoom, message: msg };
  }

  // === 4. SPATIAL AUDIO RADAR & GROUND PICKUP ===
  function scanRadar() {
    var lines = [];
    var city = getCity();
    var sz = getCurrentMapSize();
    var curLm = getDistrictAt(state.posX, state.posY, 2);
    lines.push("เรดาร์เสียง" + city.name + " (" + sz + "x" + sz + ") พิกัด (" + state.posX + ", " + state.posY + ") " + (state.indoorRoom ? "อยู่ในอาคาร" + getDistrict(state.indoorRoom).name : (curLm ? "หน้า" + curLm.name : getTerrainLabel(getTerrainAt(state.posX, state.posY)))));

    var nearestEnemy = null;
    var bestEnemySteps = 999999;
    (ensureFieldEnemies(false) || []).forEach(function (fe) {
      var eInfo = describeDirection(state.posX, state.posY, fe.x, fe.y);
      if (eInfo.steps < bestEnemySteps) { bestEnemySteps = eInfo.steps; nearestEnemy = { enemy: fe, info: eInfo }; }
    });
    if (nearestEnemy) {
      lines.push("ศัตรูใกล้สุด: " + nearestEnemy.enemy.name + " (เลือด " + nearestEnemy.enemy.hp + "/" + nearestEnemy.enemy.maxHp + ") อยู่ทาง" + nearestEnemy.info.dirText + " กด F โจมตี");
    }

    var nearestItem = null;
    var bestItemSteps = 999999;
    (state.groundItems || []).forEach(function (g) {
      var info = describeDirection(state.posX, state.posY, g.x, g.y);
      if (info.steps < bestItemSteps) { bestItemSteps = info.steps; nearestItem = { item: g, info: info }; }
    });

    if (nearestItem) {
      playWorldSfx("radar", nearestItem.info.pan);
      lines.push("ของบนพื้นใกล้สุด: " + nearestItem.item.name + " อยู่ทาง" + nearestItem.info.dirText + " (พิกัด " + nearestItem.item.x + ", " + nearestItem.item.y + ") กด E เก็บ");
    } else {
      lines.push("กด E เพื่อเก็บเกี่ยวสมุนไพรและวัตถุดิบในพื้นที่นี้ได้ทันที");
    }

    var sortedLandmarks = getCityLandmarks().map(function (d) {
      return { d: d, info: describeDirection(state.posX, state.posY, d.x, d.y) };
    }).sort(function (a, b) { return a.info.steps - b.info.steps; }).slice(0, 4);

    sortedLandmarks.forEach(function (entry) {
      lines.push(entry.d.name + ": " + entry.info.dirText);
    });

    var authR = getLiveAuth();
    var seenUids = Object.create(null);
    var nearPlayers = [];
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected()) {
        var vpsState = window.ThaiHistoryVpsClient.getState();
        var myVpsUid = (vpsState && vpsState.player && vpsState.player.uid) || authR.uid;
        (vpsState.roomPlayers || []).forEach(function (vp) {
          if (!vp || !vp.uid || vp.uid === myVpsUid || seenUids[vp.uid]) return;
          seenUids[vp.uid] = true;
          nearPlayers.push({
            uid: vp.uid,
            alias: vp.displayName || "นักเดินทาง",
            x: Number(vp.x || 0),
            y: Number(vp.y || 0),
            cityId: vp.cityId || state.cityId,
            source: "vps"
          });
        });
      }
    } catch (_) {}
    (liveOnline.players || []).forEach(function (p) {
      if (!p || !p.uid || p.uid === authR.uid || seenUids[p.uid]) return;
      if (p.cityId === state.cityId) {
        seenUids[p.uid] = true;
        nearPlayers.push(p);
      }
    });
    if (nearPlayers.length > 0) {
      nearPlayers.slice(0, 4).forEach(function (p) {
        var pInfo = describeDirection(state.posX, state.posY, Number(p.x || 0), Number(p.y || 0));
        lines.push("ผู้เล่น " + (p.alias || "ออนไลน์") + ": " + pInfo.dirText);
      });
    } else {
      lines.push("ไม่พบผู้เล่นอื่นในโซนเดียวกันขณะนี้");
    }
    var text = lines.join(" | ");
    announce(text, "polite");
    updateWalkHudOnly(text);
    return { ok: true, nearestItem: nearestItem, landmarks: sortedLandmarks, onlinePlayers: nearPlayers, message: text };
  }

  function searchGroundForItems() {
    if (!state.groundItems || state.groundItems.length === 0) {
      if (state.energy < 4) {
        var low = "พลังงานไม่พอสำรวจพื้นที่ (ต้องการ 4 หน่วย)";
        announce(low, "assertive");
        return { ok: false, message: low };
      }
      state.energy -= 4;
      spawnCityGroundItems();
      saveState();
    }
    var here = getGroundItemsHere(2);
    if (here.length > 0) {
      playWorldSfx("pickup", 0);
      var mHere = "ใกล้เท้าคุณมี " + here.map(function (i) { return i.name; }).join(", ") + " กดปุ่มหยิบของใส่กระเป๋าได้เลย!";
      announce(mHere, "polite");
      renderModal();
      return { ok: true, items: state.groundItems, itemsHere: here, message: mHere };
    }
    return scanRadar();
  }

  function pickUpGroundItem(indexOrHere) {
    var idx = -1;
    if (typeof indexOrHere === "number") {
      if (indexOrHere >= 0 && indexOrHere < state.groundItems.length) idx = indexOrHere;
    } else {
      for (var i = 0; i < state.groundItems.length; i++) {
        var dist = Math.abs(state.groundItems[i].x - state.posX) + Math.abs(state.groundItems[i].y - state.posY);
        if (dist <= 2) { idx = i; break; }
      }
    }

    if (idx === -1) {
      var noItem = "ไม่มีของตกใกล้พิกัด (" + state.posX + ", " + state.posY + ") กดเรดาร์เสียง (S) หรือล็อกเป้าของใกล้สุด (Shift+A) เพื่อเดินไปเก็บ";
      announce(noItem, "assertive");
      return { ok: false, message: noItem };
    }

    var picked = state.groundItems[idx];
    state.groundItems.splice(idx, 1);
    if (state.trackedTarget && state.trackedTarget.id === picked.uid) state.trackedTarget = null;
    addItem(picked.itemId, picked.qty || 1);
    addXp(10);
    playWorldSfx("pickup", 0);
    saveState();
    var msg = "หยิบ " + picked.name + " ใส่กระเป๋าเรียบร้อย! (ตอนนี้มี " + getItemCount(picked.itemId) + " ชิ้น) รับ 10 XP";
    announce(msg, "polite");
    renderModal();
    return { ok: true, item: picked, message: msg };
  }

  // === 5. THAI SEASONAL FESTIVAL DAILY GIFT ===
  function claimFestivalGift() {
    var today = getTodayKey();
    var fest = getActiveFestival();
    if (state.lastFestivalClaimDay === today) {
      var already = "คุณรับของขวัญ" + fest.name + "ประจำวันนี้ไปแล้ว กลับมาใหม่วันพรุ่งนี้นะ";
      announce(already, "polite");
      return { ok: false, message: already };
    }
    state.lastFestivalClaimDay = today;
    state.gold += fest.giftGold;
    addItem(fest.giftItem, fest.giftQty);
    state.luckCharges = (Number(state.luckCharges) || 0) + fest.luck;
    addXp(25);
    playWorldSfx("festival", 0);
    saveState();
    var msg = "สุขสันต์" + fest.name + "! " + fest.desc + " (รับ 25 XP เพิ่มด้วย)";
    announce(msg, "polite");
    renderModal();
    return { ok: true, festival: fest, message: msg };
  }

  // === 6. INTERACTIVE TENSION & DIRECTION FISHING ===
  function cancelFishing() {
    if (state.fishing.timerId && typeof clearTimeout === "function") clearTimeout(state.fishing.timerId);
    state.fishing.phase = "idle";
    state.fishing.timerId = null;
    state.fishing.fishId = null;
  }

  function rollFishSpecies(rodBonus, baitBonus) {
    var luckBonus = state.luckCharges > 0 ? 18 : 0;
    var classBonus = state.classId === "fisher" ? 15 : 0;
    var roll = Math.random() * 100 + (rodBonus || 0) + (baitBonus || 0) + luckBonus + classBonus;
    if (roll >= 132) return "fish_buek";
    if (roll >= 112) return "fish_thepha";
    if (roll >= 92) return "fish_kapong";
    if (roll >= 72) return "fish_krai";
    if (roll >= 46) return "fish_chon";
    return "fish_tapian";
  }

  function triggerFishBiteNow() {
    if (state.fishing.phase !== "waiting") return { ok: false, message: "ยังไม่ได้หย่อนเบ็ด" };
    var rodDef = ITEMS[state.fishing.rodId] || ITEMS.bamboo_rod;
    var baitDef = ITEMS[state.fishing.baitId] || ITEMS.earthworm_bait;
    var fishId = rollFishSpecies(rodDef.bonus, baitDef.bonus);
    var fishDef = ITEMS[fishId];
    var weight = Number((fishDef.minKg + Math.random() * (fishDef.maxKg - fishDef.minKg)).toFixed(2));
    var dirs = ["left", "center", "right"];
    var swimDir = dirs[Math.floor(Math.random() * dirs.length)];
    var pan = swimDir === "left" ? -0.8 : (swimDir === "right" ? 0.8 : 0);

    state.fishing.phase = "battling";
    state.fishing.fishId = fishId;
    state.fishing.fishName = fishDef.name;
    state.fishing.weightKg = weight;
    state.fishing.distance = 8 + (fishDef.diff || 1) * 2;
    state.fishing.tension = 40;
    state.fishing.swimDir = swimDir;

    playWorldSfx("bite", pan);
    var dirTh = swimDir === "left" ? "ซ้าย" : (swimDir === "right" ? "ขวา" : "ตรงกลาง");
    var msg = "ปลากินเบ็ดแล้ว! น่าจะเป็น" + fishDef.name + " ระยะ " + state.fishing.distance + " เมตร แรงตึงสาย " + state.fishing.tension + "% ปลาว่ายไปทาง" + dirTh + " กด R ดึงรอก, ลูกศรขึ้นเพิ่มแรงตึง, ลูกศรลงผ่อนสาย!";
    announce(msg, "assertive");
    renderModal();
    return { ok: true, fishId: fishId, distance: state.fishing.distance, tension: state.fishing.tension, swimDir: swimDir, message: msg };
  }

  function castFishingLine(forceImmediateBite) {
    var curLm = getDistrictAt(state.posX, state.posY, 3);
    if (state.indoorRoom || !curLm || curLm.id !== "river") {
      var riv = getDistrict("river");
      var dir = describeDirection(state.posX, state.posY, riv.x, riv.y);
      var notRiver = "ต้องเดินไปยืนที่ท่าน้ำและริมแม่น้ำ (พิกัด " + riv.x + ", " + riv.y + ") ก่อนจึงจะหย่อนเบ็ดได้ ตอนนี้อยู่ทาง" + dir.dirText;
      announce(notRiver, "assertive");
      return { ok: false, message: notRiver };
    }
    var rodId = getBestRodId();
    if (!rodId) {
      var noRod = "คุณไม่มีเบ็ดตกปลาในกระเป๋า! เดินไปเข้าเรือนตลาดเพื่อซื้อ หรือเหลาเบ็ดเองที่โรงช่าง";
      announce(noRod, "assertive");
      return { ok: false, message: noRod };
    }
    var baitId = getBestBaitId();
    if (!baitId) {
      var noBait = "คุณไม่มีเหยื่อตกปลาในกระเป๋า! ซื้อที่เรือนตลาดหรือให้แมวช่วยหา";
      announce(noBait, "assertive");
      return { ok: false, message: noBait };
    }
    if (state.energy < 6) {
      var noEnergy = "พลังงานไม่พอตกปลา (ต้องการ 6 หน่วย) เดินไปพักที่ศาลาวัดหรือกินอาหารก่อน";
      announce(noEnergy, "assertive");
      return { ok: false, message: noEnergy };
    }

    removeItem(baitId, 1);
    state.energy -= 6;
    consumeHunger(3);
    state.fishing.phase = "waiting";
    state.fishing.rodId = rodId;
    state.fishing.baitId = baitId;
    playWorldSfx("cast", 0);
    saveState();

    if (forceImmediateBite) return triggerFishBiteNow();

    var waitMsg = "หย่อน" + ITEMS[rodId].name + "พร้อม" + ITEMS[baitId].name + "ลงแม่น้ำแล้ว กำลังรอปลากินเบ็ด...";
    announce(waitMsg, "polite");
    renderModal();

    if (typeof setTimeout === "function") {
      var delay = 1100 + Math.floor(Math.random() * 1400);
      state.fishing.timerId = setTimeout(function () {
        if (state.fishing.phase === "waiting") triggerFishBiteNow();
      }, delay);
    } else {
      return triggerFishBiteNow();
    }
    return { ok: true, phase: "waiting", message: waitMsg };
  }

  function adjustFishingTension(delta) {
    if (state.fishing.phase !== "battling") {
      var msg = "ยังไม่มีปลาติดเบ็ด หย่อนเบ็ดที่ท่าน้ำก่อน";
      announce(msg, "assertive");
      return { ok: false, message: msg };
    }
    state.fishing.tension = Math.max(5, Math.min(95, state.fishing.tension + delta));
    var pan = state.fishing.swimDir === "left" ? -0.7 : (state.fishing.swimDir === "right" ? 0.7 : 0);
    playWorldSfx(delta > 0 ? "reel" : "radar", pan);
    var resMsg = (delta > 0 ? "ดึงเพิ่มแรงตึงสาย" : "ผ่อนสายลดแรงตึง") + " ตอนนี้แรงตึงสาย " + state.fishing.tension + "% ระยะปลา " + state.fishing.distance + " เมตร";
    announce(resMsg, "polite");
    renderModal();
    return { ok: true, tension: state.fishing.tension, distance: state.fishing.distance, message: resMsg };
  }

  function getFishingStatus() {
    if (state.fishing.phase !== "battling") {
      var idleMsg = state.fishing.phase === "waiting" ? "กำลังรอปลากินเบ็ดอยู่ เตรียมกด R เมื่อได้ยินเสียงปลากัด" : "ยังไม่ได้ตกปลา";
      announce(idleMsg, "polite");
      return { ok: true, phase: state.fishing.phase, message: idleMsg };
    }
    var dirTh = state.fishing.swimDir === "left" ? "ซ้าย" : (state.fishing.swimDir === "right" ? "ขวา" : "ตรงกลาง");
    var pan = state.fishing.swimDir === "left" ? -0.8 : (state.fishing.swimDir === "right" ? 0.8 : 0);
    playWorldSfx("radar", pan);
    var msg = "สถานะปลา: " + state.fishing.fishName + " ระยะ " + state.fishing.distance + " เมตร แรงตึงสาย " + state.fishing.tension + "% ปลาว่ายไปทาง" + dirTh;
    announce(msg, "polite");
    return { ok: true, phase: "battling", distance: state.fishing.distance, tension: state.fishing.tension, swimDir: state.fishing.swimDir, message: msg };
  }

  function reelFishingLine() {
    if (state.fishing.phase === "idle") {
      var m0 = "ยังไม่ได้หย่อนเบ็ด กดปุ่มหย่อนเบ็ดตกปลาก่อน";
      announce(m0, "assertive");
      return { ok: false, message: m0 };
    }
    if (state.fishing.phase === "waiting") {
      cancelFishing();
      var earlyMsg = "รีบตวัดเบ็ดเร็วไปหน่อย ปลายังไม่ทันกินเหยื่อ! ลองหย่อนเบ็ดใหม่อีกครั้ง";
      announce(earlyMsg, "assertive");
      renderModal();
      return { ok: false, message: earlyMsg };
    }

    var rodDef = ITEMS[state.fishing.rodId] || ITEMS.bamboo_rod;
    var fishDef = ITEMS[state.fishing.fishId] || ITEMS.fish_tapian;
    var pull = (rodDef.pullPower || 3) + (state.classId === "fisher" ? 1 : 0);
    var tensionGain = 12 + (fishDef.diff || 1) * 3;
    var pan = state.fishing.swimDir === "left" ? -0.7 : (state.fishing.swimDir === "right" ? 0.7 : 0);

    state.fishing.tension += tensionGain;
    if (state.fishing.tension >= 100) {
      playWorldSfx("tension_warn", pan);
      cancelFishing();
      var snapMsg = "สายเบ็ดตึงเกิน 100% จนขาด! ปลาหลุดไปแล้ว คราวหน้าถ้าแรงตึงสูงกว่า 75% ให้กดผ่อนสาย (ลูกศรลง) ก่อนดึงรอก";
      announce(snapMsg, "assertive");
      renderModal();
      return { ok: false, snapped: true, message: snapMsg };
    }

    state.fishing.distance = Math.max(0, state.fishing.distance - pull);
    playWorldSfx("reel", pan);

    if (state.fishing.distance <= 0) {
      var caughtId = state.fishing.fishId;
      var caughtName = state.fishing.fishName;
      var weightKg = state.fishing.weightKg;
      addItem(caughtId, 1);
      addXp(20 + (fishDef.diff || 1) * 6);
      if (state.luckCharges > 0) state.luckCharges -= 1;

      var prevBest = state.encyclopedia.fish[caughtId] || 0;
      var isNewRecord = weightKg > prevBest;
      if (isNewRecord) state.encyclopedia.fish[caughtId] = weightKg;

      state.rodDurability = Math.max(0, (state.rodDurability || 1) - 1);
      var rodNote = "";
      if (state.rodDurability <= 0) {
        removeItem(state.fishing.rodId, 1);
        rodNote = " (เบ็ดชำรุดหลังใช้งานครบอายุแล้ว)";
      }

      cancelFishing();
      playWorldSfx("success", 0);
      saveState();
      var catchMsg = "เย้! ดึง" + caughtName + " หนัก " + weightKg + " กิโลกรัม ขึ้นฝั่งสำเร็จ!" + (isNewRecord ? " บันทึกสถิติใหม่ในสมุดสะสมแล้ว!" : "") + rodNote;
      announce(catchMsg, "polite");
      renderModal();
      return { ok: true, caught: true, fishId: caughtId, weightKg: weightKg, isNewRecord: isNewRecord, message: catchMsg };
    }

    var dirs = ["left", "center", "right"];
    state.fishing.swimDir = dirs[Math.floor(Math.random() * dirs.length)];
    var dirTh = state.fishing.swimDir === "left" ? "ซ้าย" : (state.fishing.swimDir === "right" ? "ขวา" : "ตรงกลาง");
    var warn = state.fishing.tension >= 75 ? " ระวังสายใกล้ขาด กดผ่อนสาย (ลูกศรลง)!" : "";
    var progMsg = "ดึงรอกเข้ามาได้! เหลือระยะ " + state.fishing.distance + " เมตร แรงตึงสาย " + state.fishing.tension + "% ปลาเปลี่ยนทิศไปทาง" + dirTh + warn;
    announce(progMsg, "polite");
    renderModal();
    return { ok: true, caught: false, distance: state.fishing.distance, tension: state.fishing.tension, swimDir: state.fishing.swimDir, message: progMsg };
  }

  // === 7. COOKING, CRAFTING, TEMPLE, PETS, RUINS & CHEST ===
  function craftRecipe(recipeId) {
    var rec = getRecipeDef(recipeId);
    if (!rec) return { ok: false, message: "ไม่พบสูตรที่ต้องการ" };
    if (state.energy < rec.energyCost) {
      var noE = "พลังงานไม่พอ (ต้องการ " + rec.energyCost + " หน่วย)";
      announce(noE, "assertive");
      return { ok: false, message: noE };
    }
    var missing = [];
    Object.keys(rec.ingredients).forEach(function (itemId) {
      var need = rec.ingredients[itemId];
      var have = getItemCount(itemId);
      if (have < need) missing.push((ITEMS[itemId] ? ITEMS[itemId].name : itemId) + " (ขาด " + (need - have) + ")");
    });
    if (missing.length > 0) {
      var missMsg = "วัตถุดิบไม่พอสำหรับ" + rec.name + ": ขาด " + missing.join(", ");
      announce(missMsg, "assertive");
      return { ok: false, missing: missing, message: missMsg };
    }

    Object.keys(rec.ingredients).forEach(function (itemId) { removeItem(itemId, rec.ingredients[itemId]); });
    state.energy -= rec.energyCost;
    addItem(rec.outputItem, rec.outputQty);
    addXp(rec.xp);
    state.encyclopedia.recipes[rec.id] = true;
    playWorldSfx("success", 0);
    saveState();

    var outName = ITEMS[rec.outputItem] ? ITEMS[rec.outputItem].name : rec.outputItem;
    var okMsg = "ทำ" + rec.name + "สำเร็จ! ได้รับ " + outName + " " + rec.outputQty + " ชิ้น และ " + rec.xp + " XP";
    announce(okMsg, "polite");
    renderModal();
    return { ok: true, outputItem: rec.outputItem, outputQty: rec.outputQty, message: okMsg };
  }

  function restAtTemple() {
    state.energy = state.maxEnergy;
    playWorldSfx("temple", 0);
    var bonusNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.getSnapshot === "function") {
        var wtSnap = window.ThaiHistoryWorldTime.getSnapshot({ eraId: state.eraId, cityId: state.cityId, roomId: "temple", indoorRoom: "temple" });
        if (wtSnap && wtSnap.lunar && wtSnap.lunar.isWanPhra) {
          addXp(wtSnap.lunar.templeXpBonusFlat || 25);
          bonusNote = " (วันพระรับโบนัสความรู้พิเศษ +" + (wtSnap.lunar.templeXpBonusFlat || 25) + " XP!)";
        }
        window.ThaiHistoryWorldTime.recoverBodyWeatherStatus("shelter");
      }
    } catch (_) {}
    saveState();
    var msg = "พักผ่อนและดื่มน้ำที่ศาลาวัด พลังงานฟื้นเต็ม " + state.energy + "/" + state.maxEnergy + " แล้ว!" + bonusNote;
    announce(msg, "polite");
    renderModal();
    return { ok: true, energy: state.energy, message: msg };
  }

  function makeMeritAtTemple() {
    if (state.gold < 20) {
      var noG = "เหรียญไม่พอทำบุญ (ต้องการ 20 เหรียญ)";
      announce(noG, "assertive");
      return { ok: false, message: noG };
    }
    state.gold -= 20;
    state.luckCharges = (Number(state.luckCharges) || 0) + 5;
    var xpEarned = 15;
    var wanPhraExtra = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.getSnapshot === "function") {
        var wtSnap2 = window.ThaiHistoryWorldTime.getSnapshot({ eraId: state.eraId, cityId: state.cityId, roomId: "temple", indoorRoom: "temple" });
        if (wtSnap2 && wtSnap2.lunar && wtSnap2.lunar.isWanPhra) {
          xpEarned += (wtSnap2.lunar.templeXpBonusFlat || 25);
          wanPhraExtra = " (โบนัสวันพระ +" + (wtSnap2.lunar.templeXpBonusFlat || 25) + " XP)";
        }
      }
    } catch (_) {}
    addXp(xpEarned);
    playWorldSfx("temple", 0);
    saveState();
    var msg = "ทำบุญถวายทานเรียบร้อย ได้รับพรเพิ่มโชค 5 ครั้ง (รวม " + state.luckCharges + " ครั้ง) และ " + xpEarned + " XP" + wanPhraExtra;
    announce(msg, "polite");
    renderModal();
    return { ok: true, luckCharges: state.luckCharges, xpEarned: xpEarned, message: msg };
  }

  function drawFortuneStick() {
    if (state.gold < 10) {
      var noG = "เหรียญไม่พอเสี่ยงเซียมซี (ต้องการ 10 เหรียญ)";
      announce(noG, "assertive");
      return { ok: false, message: noG };
    }
    state.gold -= 10;
    var f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    state.encyclopedia.fortunes[f.id] = true;
    var bonusDesc = "";
    if (f.bonusGold > 0) { state.gold += f.bonusGold; bonusDesc += " รับ " + f.bonusGold + " เหรียญ"; }
    if (f.effect === "luck" || f.effect === "jackpot") { state.luckCharges = (Number(state.luckCharges) || 0) + f.value; bonusDesc += " พรโชคดี +" + f.value; }
    else if (f.effect === "xp") { addXp(f.value); bonusDesc += " รับ " + f.value + " XP"; }
    else if (f.effect === "energy") { state.energy = state.maxEnergy; bonusDesc += " พลังงานฟื้นเต็ม"; }
    else if (f.effect === "bait") { addItem("shrimp_bait", f.value); bonusDesc += " รับเหยื่อกุ้งฝอย " + f.value + " ชิ้น"; }
    else if (f.effect === "mats") { addItem("iron_ore", 1); addItem("bamboo_stalk", 1); bonusDesc += " รับแร่เหล็กและไม้ไผ่"; }
    playWorldSfx("fortune", 0);
    saveState();
    var msg = "เสี่ยงเซียมซีได้ " + f.title + " | " + f.text + " |" + bonusDesc;
    announce(msg, "polite");
    renderModal();
    return { ok: true, fortune: f, message: msg };
  }

  function adoptPet(petId) {
    var petDef = getPetDef(petId);
    if (!petDef) return { ok: false, message: "ไม่พบสัตว์เลี้ยงชนิดนี้" };
    if (state.pet && state.pet.id === petId) {
      var same = "คุณเลี้ยง" + petDef.name + "อยู่แล้ว";
      announce(same, "polite");
      return { ok: true, message: same };
    }
    if (state.gold < petDef.price) {
      var noG = "เหรียญไม่พอรับเลี้ยง" + petDef.name + " (ราคา " + petDef.price + " เหรียญ)";
      announce(noG, "assertive");
      return { ok: false, message: noG };
    }
    state.gold -= petDef.price;
    state.pet = { id: petDef.id, affection: 20, fedToday: 0 };
    playWorldSfx("pet", 0);
    saveState();
    var msg = "รับเลี้ยง" + petDef.name + "มาอยู่ประจำเรือนแล้ว! ให้อาหารเพิ่มความสนิทและชวนออกหาของได้";
    announce(msg, "polite");
    renderModal();
    return { ok: true, pet: state.pet, message: msg };
  }

  function feedPet() {
    if (!state.pet || !state.pet.id) {
      var noP = "คุณยังไม่มีสัตว์เลี้ยงคู่ใจ เดินไปรับเลี้ยงได้ที่โรงคอกพาหนะและเรือนสัตว์เลี้ยง";
      announce(noP, "assertive");
      return { ok: false, message: noP };
    }
    var petDef = getPetDef(state.pet.id);
    var foodId = getItemCount(petDef.food) > 0 ? petDef.food : (getItemCount("fish_tapian") > 0 ? "fish_tapian" : (getItemCount("rice_sack") > 0 ? "rice_sack" : null));
    if (!foodId) {
      var noFood = "ไม่มีอาหารสำหรับ" + petDef.name + " (ต้องการ " + ITEMS[petDef.food].name + " หรือปลาตะเพียนสด)";
      announce(noFood, "assertive");
      return { ok: false, message: noFood };
    }
    removeItem(foodId, 1);
    state.pet.affection = Math.min(100, (Number(state.pet.affection) || 0) + 20);
    state.pet.fedToday = (Number(state.pet.fedToday) || 0) + 1;
    addXp(10);
    playWorldSfx("pet", 0);
    saveState();
    var msg = "ให้ " + ITEMS[foodId].name + " แก่" + petDef.name + " แล้ว! ความสนิทเพิ่มเป็น " + state.pet.affection + "/100";
    announce(msg, "polite");
    renderModal();
    return { ok: true, affection: state.pet.affection, message: msg };
  }

  function petForage() {
    if (!state.pet || !state.pet.id) {
      var noP = "คุณยังไม่มีสัตว์เลี้ยงคู่ใจ";
      announce(noP, "assertive");
      return { ok: false, message: noP };
    }
    if (state.energy < 4) {
      var noE = "พลังงานไม่พอพาสัตว์เลี้ยงออกหาของ (ต้องการ 4 หน่วย)";
      announce(noE, "assertive");
      return { ok: false, message: noE };
    }
    var petDef = getPetDef(state.pet.id);
    state.energy -= 4;
    var foundId = petDef.foragePool[Math.floor(Math.random() * petDef.foragePool.length)];
    addItem(foundId, 1);
    var bonusGold = 5 + Math.floor((state.pet.affection || 0) / 10);
    state.gold += bonusGold;
    playWorldSfx("pickup", 0);
    saveState();
    var msg = petDef.name + "วิ่งออกไปสำรวจแล้วคาบ " + ITEMS[foundId].name + " พร้อมเหรียญตกหล่น " + bonusGold + " เหรียญกลับมาให้!";
    announce(msg, "polite");
    renderModal();
    return { ok: true, itemId: foundId, bonusGold: bonusGold, message: msg };
  }

  function exploreRuins() {
    var curLm = getDistrictAt(state.posX, state.posY, 3);
    if (state.indoorRoom !== "ruins" && (!curLm || curLm.id !== "ruins")) {
      var rLm = getDistrict("ruins");
      var dir = describeDirection(state.posX, state.posY, rLm.x, rLm.y);
      var notRuins = "ต้องเดินไปเข้าโบราณสถานและซากเรือล่ม (พิกัด " + rLm.x + ", " + rLm.y + ") ก่อน ตอนนี้อยู่ทาง" + dir.dirText;
      announce(notRuins, "assertive");
      return { ok: false, message: notRuins };
    }
    if (state.energy < 12) {
      var noE = "พลังงานไม่พอสำรวจซากโบราณ (ต้องการ 12 หน่วย)";
      announce(noE, "assertive");
      return { ok: false, message: noE };
    }
    state.energy -= 12;
    consumeHunger(5);
    var luckBoost = state.luckCharges > 0 ? 15 : 0;
    if (state.luckCharges > 0) state.luckCharges -= 1;
    var roll = Math.random() * 100 + luckBoost;

    var rewardId;
    if (roll >= 75) {
      rewardId = RELIC_IDS[Math.floor(Math.random() * RELIC_IDS.length)];
      state.encyclopedia.relics[rewardId] = true;
    } else if (roll >= 45) {
      rewardId = "mystery_chest";
    } else {
      rewardId = "ancient_shard";
    }
    addItem(rewardId, 1);
    addXp(28);
    playWorldSfx("chest", 0);
    saveState();
    var msg = "สำรวจซากโบราณและซากเรือล่มสำเร็จ! ค้นพบ " + ITEMS[rewardId].name + " และรับ 28 XP";
    announce(msg, "polite");
    renderModal();
    return { ok: true, itemId: rewardId, message: msg };
  }

  function openMysteryChest() {
    if (getItemCount("mystery_chest") < 1) {
      var noC = "คุณไม่มีหีบปริศนาโบราณในกระเป๋า หาได้จากซากโบราณสถานหรือซื้อที่เรือนตลาด";
      announce(noC, "assertive");
      return { ok: false, message: noC };
    }
    removeItem("mystery_chest", 1);
    var roll = Math.random() * 100 + (state.luckCharges > 0 ? 12 : 0);
    var lootDesc = "";
    var rewardId = null;
    if (roll >= 78) {
      rewardId = RELIC_IDS[Math.floor(Math.random() * RELIC_IDS.length)];
      addItem(rewardId, 1);
      state.encyclopedia.relics[rewardId] = true;
      lootDesc = "วัตถุโบราณหายาก " + ITEMS[rewardId].name;
    } else if (roll >= 52) {
      rewardId = "rattan_rod";
      addItem(rewardId, 1);
      addItem("shrimp_bait", 2);
      lootDesc = ITEMS[rewardId].name + " พร้อมเหยื่อกุ้งฝอยสด 2 ชิ้น";
    } else if (roll >= 25) {
      var goldWin = 85 + Math.floor(Math.random() * 45);
      state.gold += goldWin;
      lootDesc = "ถุงเงินโบราณ " + goldWin + " เหรียญ";
    } else {
      addItem("herbal_elixir", 2);
      addItem("shrimp_bait", 2);
      lootDesc = "ยาต้มสมุนไพรหลวง 2 ขวด และเหยื่อกุ้งฝอยสด 2 ชิ้น";
    }
    addXp(25);
    playWorldSfx("chest", 0);
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryUD && typeof window.ThaiHistoryUD.vibrate === "function") {
        window.ThaiHistoryUD.vibrate(roll >= 78 ? "rare" : "correct");
      }
    } catch (_) {}
    saveState();
    var msg = "เปิดหีบปริศนาโบราณแล้ว! ข้างในมี " + lootDesc + " และรับ 25 XP";
    announce(msg, "polite");
    renderModal();
    return { ok: true, rewardId: rewardId, message: msg };
  }

  // === 8. VEHICLES, CITY TRAVEL, DISASTERS & SUPPLY DEFENSE ===
  function buyOrEquipVehicle(vehicleId) {
    var v = getVehicleDef(vehicleId);
    if (!v) return { ok: false, message: "ไม่พบยานพาหนะ" };
    if (v.eras.indexOf(state.eraId) === -1) {
      var eraMsg = v.name + " ยังไม่มีใช้ใน" + getEra().name + " กรุณาเลือกพาหนะที่ตรงกับยุคสมัย";
      announce(eraMsg, "assertive");
      return { ok: false, message: eraMsg };
    }
    if (state.ownedVehicles.indexOf(v.id) === -1) {
      if (state.gold < v.price) {
        var poor = "เหรียญไม่พอซื้อ" + v.name + " (ราคา " + v.price + " เหรียญ คุณมี " + state.gold + " เหรียญ)";
        announce(poor, "assertive");
        return { ok: false, message: poor };
      }
      state.gold -= v.price;
      state.ownedVehicles.push(v.id);
    }
    state.vehicleId = v.id;
    playWorldSfx(v.sfx, 0);
    saveState();
    var msg = "เปลี่ยนยานพาหนะเป็น " + v.name + " (" + v.speedLabel + ") เรียบร้อย";
    announce(msg, "polite");
    renderModal();
    return { ok: true, vehicle: v, message: msg };
  }

  function startSupplyDefense(targetCityId) {
    var dirs = ["left", "center", "right"];
    var d = dirs[Math.floor(Math.random() * dirs.length)];
    var pan = d === "left" ? -0.9 : (d === "right" ? 0.9 : 0);
    state.defense = {
      active: true,
      targetCityId: targetCityId,
      wave: 1,
      totalWaves: 3,
      hitsBlocked: 0,
      incomingDir: d,
      threatName: "โจรป่าและสัตว์ร้ายกลางทาง"
    };
    playWorldSfx("danger", pan);
    var dirTh = d === "left" ? "ซ้าย" : (d === "right" ? "ขวา" : "ตรงกลาง");
    var msg = "เหตุการณ์ไม่คาดฝันระหว่างเดินทาง! " + state.defense.threatName + "บุกเข้ามาทาง" + dirTh + " (รอบที่ 1 จาก 3) กดปุ่มป้องกันทาง" + dirTh + " หรือกดลูกศรให้ตรงทิศ!";
    announce(msg, "assertive");
    renderModal();
    return { ok: true, defenseStarted: true, incomingDir: d, message: msg };
  }

  function defendSupply(chosenDir) {
    if (!state.defense.active) return { ok: false, message: "ไม่ได้อยู่ในเหตุการณ์ป้องกันขบวนเสบียง" };
    var correct = (chosenDir === state.defense.incomingDir) || (state.classId === "soldier" && Math.random() < 0.25);
    if (correct) { state.defense.hitsBlocked += 1; playWorldSfx("pickup", 0); }
    else { playWorldSfx("bump", 0); }

    if (state.defense.wave < state.defense.totalWaves) {
      state.defense.wave += 1;
      var dirs = ["left", "center", "right"];
      var nextD = dirs[Math.floor(Math.random() * dirs.length)];
      state.defense.incomingDir = nextD;
      var pan = nextD === "left" ? -0.9 : (nextD === "right" ? 0.9 : 0);
      playWorldSfx("danger", pan);
      var dirTh = nextD === "left" ? "ซ้าย" : (nextD === "right" ? "ขวา" : "ตรงกลาง");
      var midMsg = (correct ? "ป้องกันสำเร็จ!" : "หลบไม่ทัน!") + " รอบที่ " + state.defense.wave + " จาก 3 ศัตรูพุ่งมาจากทาง" + dirTh + "!";
      announce(midMsg, "assertive");
      renderModal();
      return { ok: true, finished: false, correct: correct, incomingDir: nextD, message: midMsg };
    }

    var won = state.defense.hitsBlocked >= 2;
    var destId = state.defense.targetCityId;
    state.defense.active = false;
    state.defense.targetCityId = null;

    var outcomeText = "";
    if (won) {
      state.gold += 45;
      addXp(35);
      addItem("patrol_token", 1);
      playWorldSfx("success", 0);
      outcomeText = "ป้องกันขบวนเสบียงสำเร็จ (" + state.defense.hitsBlocked + "/3)! รับ 45 เหรียญ 35 XP และตราเบิกทางลาดตระเวน";
    } else {
      var loss = Math.min(state.gold, 15);
      state.gold -= loss;
      outcomeText = "ขบวนเสบียงเสียหายเล็กน้อย เสียเหรียญ " + loss + " เหรียญ แต่เดินทางต่อไปถึงเมืองปลายทางได้";
    }

    var destCity = getCity(destId);
    state.cityId = destCity.id;
    state.districtId = "square";
    state.indoorRoom = null;
    state.trackedTarget = null;
    var sq = getDistrict("square");
    state.posX = sq.x;
    state.posY = sq.y;
    state.encyclopedia.cities[destCity.id] = true;
    spawnCityGroundItems();
    saveState();

    var finalMsg = outcomeText + " | เดินทางมาถึง" + destCity.name + " (ขนาด " + destCity.mapSize + "x" + destCity.mapSize + " ก้าว พิกัด " + state.posX + ", " + state.posY + ") แล้ว";
    announce(finalMsg, "polite");
    renderModal();
    return { ok: true, finished: true, won: won, city: destCity, message: finalMsg };
  }

  function travelToCity(cityId, forceEncounter) {
    var era = getEra();
    var target = null;
    for (var i = 0; i < era.cities.length; i++) {
      if (era.cities[i].id === cityId) target = era.cities[i];
    }
    if (!target) return { ok: false, message: "ไม่พบเมืองนี้ในยุคปัจจุบัน" };
    if (target.id === state.cityId) {
      var same = "คุณอยู่ที่" + target.name + "อยู่แล้ว";
      announce(same, "polite");
      return { ok: true, message: same };
    }
    var v = getVehicleDef();
    if (v.eras.indexOf(state.eraId) === -1) { state.vehicleId = "foot"; v = getVehicleDef("foot"); }
    if (state.energy < v.energyCost) {
      var tired = "พลังงานไม่พอเดินทางด้วย" + v.name + " (ต้องการ " + v.energyCost + " หน่วย) พักที่ศาลาวัดหรือกินอาหารก่อน";
      announce(tired, "assertive");
      return { ok: false, message: tired };
    }

    state.energy -= v.energyCost;
    consumeHunger(6);
    playWorldSfx(v.sfx, 0);

    var roll = Math.random();
    if (forceEncounter === "defense" || (forceEncounter !== "none" && roll < 0.28)) {
      saveState();
      return startSupplyDefense(target.id);
    }

    var weatherNote = "";
    if (forceEncounter === "storm" || (forceEncounter !== "none" && roll < 0.50)) {
      var protectedVehicle = (v.id === "elephant" || v.id === "rowboat" || v.id === "junk_ship" || v.id === "steam_train" || v.id === "electric_train");
      if (protectedVehicle) weatherNote = " ระหว่างทางเจอพายุฝนและน้ำหลาก แต่" + v.name + "พาฝ่าไปได้อย่างปลอดภัย!";
      else {
        var extra = Math.min(state.energy, 4);
        state.energy -= extra;
        weatherNote = " ระหว่างทางเจอพายุฝนและทางลื่น เสียแรงเพิ่ม " + extra + " หน่วย";
      }
    }

    state.cityId = target.id;
    state.districtId = "square";
    state.indoorRoom = null;
    state.trackedTarget = null;
    var sq = getDistrict("square");
    state.posX = sq.x;
    state.posY = sq.y;
    state.encyclopedia.cities[target.id] = true;
    spawnCityGroundItems();
    addXp(12);
    saveState();
    publishWorldState("city", "travel");

    var msg = "เดินทางด้วย" + v.name + "มาถึง" + target.name + " (ขนาด " + target.mapSize + "x" + target.mapSize + " ก้าว พิกัด " + state.posX + ", " + state.posY + ")!" + weatherNote + " " + target.desc;
    announce(msg, "polite");
    renderModal();
    return { ok: true, city: target, vehicle: v, message: msg };
  }

  // === 9. ERA, CLASS, SHOP, PROFESSION, NPC & QUESTS ===
  function selectEra(eraId) {
    var era = getEra(eraId);
    state.eraId = era.id;
    state.cityId = era.cities[0].id;
    state.districtId = "square";
    state.indoorRoom = null;
    state.trackedTarget = null;
    var sq = getDistrict("square");
    state.posX = sq.x;
    state.posY = sq.y;
    state.encyclopedia.cities[state.cityId] = true;
    var curVeh = getVehicleDef(state.vehicleId);
    if (curVeh.eras.indexOf(state.eraId) === -1) state.vehicleId = "foot";
    cancelFishing();
    state.defense.active = false;
    spawnCityGroundItems();
    saveState();
    publishWorldState("city", "era_change");
    playWorldSfx("success", 0);
    var c = getCity();
    var msg = "เข้าสู่" + era.name + " เริ่มต้นที่" + c.name + " (ขนาด " + c.mapSize + "x" + c.mapSize + " ก้าว พิกัด " + state.posX + ", " + state.posY + ") มีเมืองประจำยุคให้เดินทาง " + era.cities.length + " เมือง";
    announce(msg, "polite");
    renderModal();
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
        window.ThaiHistoryVisualStage.refreshNow();
      }
    } catch (_) {}
    return { ok: true, era: era, city: c, message: msg };
  }

  function selectClass(classId) {
    var cls = getClassDef(classId);
    state.classId = cls.id;
    saveState();
    var reqNames = cls.reqItems.map(function (id) { return ITEMS[id] ? ITEMS[id].name : id; }).join(" และ ");
    var msg = "เลือกชนชั้นและอาชีพ: " + cls.name + " | อุปกรณ์บังคับที่ต้องมีในกระเป๋า: " + reqNames;
    announce(msg, "polite");
    renderModal();
    return { ok: true, classDef: cls, message: msg };
  }

  function buyItem(itemId, qty) {
    var def = ITEMS[itemId];
    var n = Math.max(1, Number(qty) || 1);
    if (!def) return { ok: false, message: "ไม่พบสินค้านี้" };
    var unitPrice = def.price;
    var econNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.getDynamicMarketPrice === "function") {
        var dyn = window.ThaiHistoryCultureHeritage.getDynamicMarketPrice(itemId, def.price, { eraId: state.eraId, cityId: state.cityId });
        if (dyn && dyn.dynamicPrice > 0) {
          unitPrice = dyn.dynamicPrice;
          if (dyn.multiplier !== 1.0) econNote = " | " + dyn.reason;
        }
      }
    } catch (_) {}
    var totalCost = unitPrice * n;
    if (state.gold < totalCost) {
      var noMoney = "เหรียญไม่พอซื้อ " + def.name + " (ต้องการ " + totalCost + " เหรียญ คุณมี " + state.gold + " เหรียญ)";
      announce(noMoney, "assertive");
      return { ok: false, message: noMoney };
    }
    state.gold -= totalCost;
    addItem(itemId, n);
    playWorldSfx("pickup", 0);
    saveState();
    var curDisplay = state.gold + " เหรียญ";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.formatCurrency === "function") {
        curDisplay = window.ThaiHistoryCultureHeritage.formatCurrency(state.gold, state.eraId);
      }
    } catch (_) {}
    var msg = "ซื้อ " + def.name + " จำนวน " + n + " ชิ้น เรียบร้อย (จ่าย " + totalCost + " เหรียญ คงเหลือ " + curDisplay + ")" + econNote;
    announce(msg, "polite");
    renderModal();
    return { ok: true, gold: state.gold, unitPrice: unitPrice, message: msg };
  }

  function sellItem(itemId, qty) {
    var def = ITEMS[itemId];
    var n = Math.max(1, Number(qty) || 1);
    if (!def || getItemCount(itemId) < n) {
      var none = "ไม่มี " + (def ? def.name : itemId) + " เพียงพอในกระเป๋า";
      announce(none, "assertive");
      return { ok: false, message: none };
    }
    var multiplier = state.classId === "merchant" ? 1.2 : 1.0;
    var baseSell = def.sell;
    var econNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.getDynamicMarketPrice === "function") {
        var dynSell = window.ThaiHistoryCultureHeritage.getDynamicMarketPrice(itemId, def.sell, { eraId: state.eraId, cityId: state.cityId });
        if (dynSell && dynSell.dynamicPrice > 0) {
          baseSell = dynSell.dynamicPrice;
          if (dynSell.multiplier !== 1.0) econNote = " | " + dynSell.reason;
        }
      }
    } catch (_) {}
    var earn = Math.round(baseSell * n * multiplier);
    removeItem(itemId, n);
    state.gold += earn;
    playWorldSfx("pickup", 0);
    saveState();
    var msg = "ขาย " + def.name + " จำนวน " + n + " ชิ้น ได้รับ " + earn + " เหรียญ (รวมมี " + state.gold + " เหรียญ)" + econNote;
    announce(msg, "polite");
    renderModal();
    return { ok: true, earned: earn, gold: state.gold, message: msg };
  }

  function useConsumable(itemId) {
    var def = ITEMS[itemId];
    if (!def || (!def.energyRestore && !def.hungerRestore && !def.curesWeather)) return { ok: false, message: "ไอเทมนี้ไม่สามารถกินหรือใช้ฟื้นพลังได้" };
    if (getItemCount(itemId) < 1) {
      var none = "ไม่มี " + def.name + " ในกระเป๋า";
      announce(none, "assertive");
      return { ok: false, message: none };
    }
    if (def.consumable !== false) {
      removeItem(itemId, 1);
    }
    if (def.energyRestore) state.energy = Math.min(state.maxEnergy, state.energy + def.energyRestore);
    if (def.hungerRestore) state.hunger = Math.min(state.maxHunger, state.hunger + def.hungerRestore);
    var weatherNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.recoverBodyWeatherStatus === "function") {
        if (def.curesWeather || itemId === "herbal_elixir") {
          var rec = window.ThaiHistoryWorldTime.recoverBodyWeatherStatus(def.curesWeather || "water");
          if (rec && rec.changed && rec.message) weatherNote = " | " + rec.message;
        }
      }
    } catch (_) {}
    var foodLoreNote = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.onFoodInspectOrConsume === "function") {
        var fdRes = window.ThaiHistoryCultureHeritage.onFoodInspectOrConsume(itemId, "consume");
        if (fdRes && fdRes.ok && fdRes.loreText) foodLoreNote = " | " + fdRes.loreText;
      }
    } catch (_) {}
    playWorldSfx("temple", 0);
    saveState();
    var msg = "ใช้ " + def.name + " แล้ว! พลังงาน " + state.energy + "/" + state.maxEnergy + " ความอิ่ม " + state.hunger + "%" + weatherNote + foodLoreNote;
    announce(msg, "polite");
    renderModal();
    return { ok: true, energy: state.energy, hunger: state.hunger, message: msg };
  }

  function doProfessionWork() {
    var cls = getClassDef();
    var missing = [];
    for (var i = 0; i < cls.reqItems.length; i++) {
      var reqId = cls.reqItems[i];
      if (getItemCount(reqId) < 1) missing.push(ITEMS[reqId] ? ITEMS[reqId].name : reqId);
    }
    if (missing.length > 0) {
      var missMsg = "ยังทำงานอาชีพ" + cls.name + "ไม่ได้! ขาดอุปกรณ์บังคับ: " + missing.join(" และ ") + " กรุณาไปซื้อที่เรือนตลาดหรือสร้างเอง";
      announce(missMsg, "assertive");
      return { ok: false, missing: missing, message: missMsg };
    }
    if (state.energy < 15) {
      var lowEnergy = "พลังงานไม่พอทำงาน (ต้องการ 15 หน่วย) พักที่ศาลาวัดหรือกินอาหารก่อน";
      announce(lowEnergy, "assertive");
      return { ok: false, message: lowEnergy };
    }
    state.energy -= 15;
    consumeHunger(8);
    for (var j = 0; j < cls.reqItems.length; j++) {
      var rId = cls.reqItems[j];
      if (ITEMS[rId] && (ITEMS[rId].consumable || ITEMS[rId].cat === "material")) removeItem(rId, 1);
    }
    state.gold += cls.rewardGold;
    addXp(cls.rewardXp);
    if (cls.produceItem) addItem(cls.produceItem, 1);
    playWorldSfx("success", 0);
    saveState();
    var prodName = cls.produceItem && ITEMS[cls.produceItem] ? ITEMS[cls.produceItem].name : "";
    var msg = "ลงมือ" + cls.workName + "สำเร็จ! รับ " + cls.rewardGold + " เหรียญ, " + cls.rewardXp + " XP" + (prodName ? " และผลผลิต " + prodName + " 1 ชิ้น" : "");
    announce(msg, "polite");
    renderModal();
    return { ok: true, gold: state.gold, xp: state.xp, produceItem: cls.produceItem, message: msg };
  }

  function talkToDistrictNpc() {
    try {
      if (window.THRealAudio && typeof window.THRealAudio.playNpcVoice === "function") {
        var did = (state && state.districtId) ? String(state.districtId).toLowerCase() : "";
        var vkey = "merchant";
        if (did.indexOf("port") >= 0 || did.indexOf("harbor") >= 0 || did.indexOf("ship") >= 0) vkey = "port_master";
        else if (did.indexOf("farm") >= 0 || did.indexOf("rice") >= 0 || did.indexOf("garden") >= 0) vkey = "farmer";
        else if (did.indexOf("river") >= 0 || did.indexOf("fish") >= 0 || did.indexOf("pier") >= 0) vkey = "fisherman";
        else if (did.indexOf("temple") >= 0 || did.indexOf("shrine") >= 0 || did.indexOf("wat") >= 0) vkey = "shrine_elder";
        else if (did.indexOf("forge") >= 0 || did.indexOf("smith") >= 0 || did.indexOf("armor") >= 0) vkey = "blacksmith";
        else if (did.indexOf("herb") >= 0 || did.indexOf("clinic") >= 0 || did.indexOf("alchem") >= 0) vkey = "herbalist";
        else if (did.indexOf("arena") >= 0 || did.indexOf("camp") >= 0 || did.indexOf("fort") >= 0) vkey = "arena_master";
        else if (did.indexOf("school") >= 0 || did.indexOf("blind") >= 0) vkey = "caulfield";
        window.THRealAudio.playNpcVoice(vkey);
      }
    } catch (_) {}
    var activeLocId = state.indoorRoom || (getDistrictAt(state.posX, state.posY, 3) ? getDistrictAt(state.posX, state.posY, 3).id : null);
    var npc = activeLocId ? NPCS[activeLocId] : null;
    if (!npc) {
      var noNpc = "ตรงนี้ไม่มีชาวเมืองให้คุย เดินไปที่ลานกลางเมือง หรือเข้าประตูเรือนตลาด โรงช่าง หรือศาลาวัด";
      announce(noNpc, "polite");
      return { ok: false, message: noNpc };
    }
    var qDef = QUEST_DEFS[npc.questId];
    var isActive = state.activeQuests.indexOf(npc.questId) !== -1;
    var isDone = state.completedQuests.indexOf(npc.questId) !== -1;
    var hasItem = qDef ? getItemCount(qDef.needItem) >= qDef.needQty : false;
    var extra = "";
    if (isDone) extra = " (คุณทำภารกิจของท่านนี้สำเร็จแล้ว)";
    else if (isActive && hasItem) extra = " | คุณมีของครบแล้ว! กดปุ่มส่งมอบภารกิจได้เลย";
    else if (isActive) extra = " | ภารกิจที่รับไว้: " + qDef.stepText;
    else if (qDef) extra = " | มีภารกิจใหม่: " + qDef.title + " กดปุ่มรับภารกิจเพื่อเริ่มต้น";
    var msg = npc.name + " กล่าวว่า: \"" + npc.greeting + "\"" + extra;
    announce(msg, "polite");
    renderModal();
    return { ok: true, npc: npc, quest: qDef, canComplete: isActive && hasItem, message: msg };
  }

  function acceptNpcQuest(questId) {
    var qDef = QUEST_DEFS[questId];
    if (!qDef) return { ok: false, message: "ไม่พบภารกิจนี้" };
    if (state.activeQuests.indexOf(questId) !== -1) {
      var already = "คุณรับภารกิจนี้ไว้แล้ว: " + qDef.stepText;
      announce(already, "polite");
      return { ok: false, message: already };
    }
    state.activeQuests.push(questId);
    playWorldSfx("quest", 0);
    saveState();
    var msg = "รับภารกิจแล้ว: " + qDef.title + " | ขั้นตอน: " + qDef.stepText;
    announce(msg, "polite");
    renderModal();
    return { ok: true, quest: qDef, message: msg };
  }

  function completeNpcQuest(questId) {
    var qDef = QUEST_DEFS[questId];
    if (!qDef) return { ok: false, message: "ไม่พบภารกิจนี้" };
    var idx = state.activeQuests.indexOf(questId);
    if (idx === -1) {
      var notAccepted = "ยังไม่ได้รับภารกิจนี้ กรุณาคุยกับ " + qDef.giverName + " เพื่อรับภารกิจก่อน";
      announce(notAccepted, "assertive");
      return { ok: false, message: notAccepted };
    }
    var activeLocId = state.indoorRoom || (getDistrictAt(state.posX, state.posY, 3) ? getDistrictAt(state.posX, state.posY, 3).id : null);
    if (activeLocId !== qDef.giverDistrict) {
      var gd = getDistrict(qDef.giverDistrict);
      var wrongPlace = "ต้องเดินกลับมาที่" + gd.name + " (พิกัด " + gd.x + ", " + gd.y + ") เพื่อส่งมอบของให้ " + qDef.giverName;
      announce(wrongPlace, "assertive");
      return { ok: false, message: wrongPlace };
    }
    if (getItemCount(qDef.needItem) < qDef.needQty) {
      var needName = ITEMS[qDef.needItem] ? ITEMS[qDef.needItem].name : qDef.needItem;
      var noItem = "ยังขาดไอเทมภารกิจ: " + needName + " จำนวน " + qDef.needQty + " ชิ้น";
      announce(noItem, "assertive");
      return { ok: false, message: noItem };
    }
    removeItem(qDef.needItem, qDef.needQty);
    state.activeQuests.splice(idx, 1);
    if (state.completedQuests.indexOf(questId) === -1) state.completedQuests.push(questId);
    state.gold += qDef.rewardGold;
    addXp(qDef.rewardXp);
    playWorldSfx("quest", 0);
    saveState();
    var msg = "ส่งมอบภารกิจ " + qDef.title + " สำเร็จ! รับรางวัล " + qDef.rewardGold + " เหรียญ และ " + qDef.rewardXp + " XP";
    announce(msg, "polite");
    renderModal();
    return { ok: true, gold: state.gold, xp: state.xp, message: msg };
  }

  function getEncyclopediaSummary() {
    var fishCount = Object.keys(state.encyclopedia.fish || {}).length;
    var cityCount = Object.keys(state.encyclopedia.cities || {}).length;
    var recipeCount = Object.keys(state.encyclopedia.recipes || {}).length;
    var relicCount = Object.keys(state.encyclopedia.relics || {}).length;
    var fortuneCount = Object.keys(state.encyclopedia.fortunes || {}).length;
    var totalFound = fishCount + cityCount + recipeCount + relicCount + fortuneCount;
    var totalMax = FISH_SPECIES.length + 32 + RECIPES.length + RELIC_IDS.length + FORTUNES.length;
    return {
      fishCount: fishCount, fishMax: FISH_SPECIES.length,
      cityCount: cityCount, cityMax: 32,
      recipeCount: recipeCount, recipeMax: RECIPES.length,
      relicCount: relicCount, relicMax: RELIC_IDS.length,
      fortuneCount: fortuneCount, fortuneMax: FORTUNES.length,
      completionPct: Math.round((totalFound / totalMax) * 100)
    };
  }

  function interactHere() {
    if (state.defense.active) return defendSupply("center");
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVpsClient && window.ThaiHistoryVpsClient.isConnected()) {
        var duel = window.ThaiHistoryVpsClient.getActiveDuel();
        if (duel && duel.duelId && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.strikePvpDuel === "function") {
          var duelStrikeRes = window.ThaiHistoryAudioMMO.strikePvpDuel();
          if (window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerDamageNumber === "function") {
            window.ThaiHistoryVisualStage.triggerDamageNumber((duelStrikeRes && duelStrikeRes.damage) || 22, {});
          }
          return duelStrikeRes;
        }
      }
    } catch (_) {}
    if (state.indoorRoom) {
      if (typeof window !== "undefined" && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.openNpcCounter === "function") {
        var npcRes = window.ThaiHistoryRPG.openNpcCounter(state.indoorRoom);
        if (npcRes && npcRes.ok) return npcRes;
      }
      if (state.indoorRoom === "ruins") return exploreRuins();
      if (NPCS[state.indoorRoom]) return talkToDistrictNpc();
      return readPosition();
    }
    var hereItems = getGroundItemsHere(4);
    if (hereItems.length > 0) return pickUpGroundItem();
    var fieldEnemies = ensureFieldEnemies(false);
    var closeEnemy = fieldEnemies.find(function (fe) {
      return (Math.abs(fe.x - state.posX) + Math.abs(fe.y - state.posY)) <= 8;
    });
    if (closeEnemy) return huntOrAttackNearest(1);
    var curLm = getDistrictAt(state.posX, state.posY, 3);
    if (!curLm) return gatherResourceHere();
    if (curLm.hasDoor) return enterBuilding(curLm.id);
    if (curLm.id === "river") {
      if (state.fishing.phase === "idle") return castFishingLine(false);
      return reelFishingLine();
    }
    if (NPCS[curLm.id]) return talkToDistrictNpc();
    return gatherResourceHere();
  }

  // === ACCESSIBLE UI MODAL ===
  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function ensureModal() {
    if (typeof document === "undefined") return null;
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "lw-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "lw-title");
    modalEl.style.cssText = "position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,0.92);color:#f8fafc;overflow-y:auto;padding:12px;font-family:inherit;display:none;";
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function buildScaledMiniMapHtml() {
    var sz = getCurrentMapSize();
    var cellsN = 11;
    var pBx = Math.min(cellsN - 1, Math.floor((state.posX / sz) * cellsN));
    var pBy = Math.min(cellsN - 1, Math.floor((state.posY / sz) * cellsN));
    var lms = getCityLandmarks();
    var rows = [];
    for (var y = 0; y < cellsN; y++) {
      var cells = [];
      for (var x = 0; x < cellsN; x++) {
        var isPlayer = (x === pBx && y === pBy);
        var lm = lms.find(function (d) { return Math.min(cellsN - 1, Math.floor((d.x / sz) * cellsN)) === x && Math.min(cellsN - 1, Math.floor((d.y / sz) * cellsN)) === y; });
        var hasItem = (state.groundItems || []).some(function (g) { return Math.min(cellsN - 1, Math.floor((g.x / sz) * cellsN)) === x && Math.min(cellsN - 1, Math.floor((g.y / sz) * cellsN)) === y; });
        var bg = "#1e293b", label = ".";
        if (lm) { bg = "#334155"; label = lm.id.charAt(0).toUpperCase(); }
        if (hasItem) { bg = "#065f46"; label = "*"; }
        if (isPlayer) { bg = "#f59e0b"; label = "@"; }
        cells.push('<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;margin:1px;border-radius:4px;background:' + bg + ';color:' + (isPlayer ? "#0f172a" : "#e2e8f0") + ';font-size:12px;font-weight:700;">' + label + '</span>');
      }
      rows.push('<div style="line-height:0;white-space:nowrap;">' + cells.join("") + '</div>');
    }
    return '<div aria-hidden="true" style="margin:8px 0;padding:8px;background:#020617;border-radius:8px;overflow-x:auto;text-align:center;">' + rows.join("") + '<div style="font-size:11px;color:#94a3b8;margin-top:4px;">แผนที่ย่อมาตราส่วน ' + sz + 'x' + sz + ' ก้าว (@ = คุณ | * = ของบนพื้น | ตัวอักษร = ประตูสถานที่)</div></div>';
  }

  function renderModal() {
    if (typeof document === "undefined" || !modalEl || modalEl.style.display === "none") return;
    var era = getEra();
    var city = getCity();
    var sz = getCurrentMapSize();
    var curLm = getDistrictAt(state.posX, state.posY, 3);
    var cls = getClassDef();
    var veh = getVehicleDef();
    var hereItems = getGroundItemsHere(2);
    var enc = getEncyclopediaSummary();
    var fest = getActiveFestival();
    var festClaimed = state.lastFestivalClaimDay === getTodayKey();

    var tabBtn = function (id, label) {
      var active = state.activeTab === id;
      return '<button type="button" data-lw-tab="' + id + '" aria-pressed="' + (active ? "true" : "false") + '" style="min-height:44px;padding:8px 10px;border-radius:8px;border:1px solid ' + (active ? "#f59e0b" : "#475569") + ';background:' + (active ? "#f59e0b" : "#1e293b") + ';color:' + (active ? "#0f172a" : "#f8fafc") + ';font-weight:700;cursor:pointer;">' + escHtml(label) + '</button>';
    };

    var contentHtml = "";

    if (state.defense.active) {
      var dirTh = state.defense.incomingDir === "left" ? "ซ้าย" : (state.defense.incomingDir === "right" ? "ขวา" : "ตรงกลาง");
      contentHtml = '<section style="background:#450a0a;border:2px solid #ef4444;border-radius:12px;padding:14px;margin-top:10px;">' +
        '<h3 style="margin:0 0 8px 0;color:#fecaca;">มินิเกมป้องกันขบวนเสบียง (รอบที่ ' + state.defense.wave + ' จาก ' + state.defense.totalWaves + ')</h3>' +
        '<p style="margin:0 0 10px 0;">ศัตรูพุ่งเข้ามาทาง: <strong>' + dirTh + '</strong> (ป้องกันได้แล้ว ' + state.defense.hitsBlocked + ' ครั้ง)</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" data-lw-defend="left" style="min-height:52px;flex:1;background:#b91c1c;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">ป้องกันซ้าย (ลูกศรซ้าย)</button>' +
        '<button type="button" data-lw-defend="center" style="min-height:52px;flex:1;background:#b91c1c;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">ป้องกันกลาง (ลูกศรขึ้น)</button>' +
        '<button type="button" data-lw-defend="right" style="min-height:52px;flex:1;background:#b91c1c;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">ป้องกันขวา (ลูกศรขวา)</button>' +
        '</div></section>';
    } else if (state.activeTab === "map") {
      var contextHtml = "";

      // Indoor room banner + Exit button if inside a closed building
      if (state.indoorRoom) {
        var inLm = getDistrict(state.indoorRoom);
        contextHtml += '<div style="background:#312e81;border:2px solid #818cf8;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h3 style="margin:0 0 6px 0;">ภายในอาคาร: ' + escHtml(inLm.name) + '</h3>' +
          '<p style="margin:0 0 8px 0;">' + escHtml(inLm.desc) + '</p>' +
          '<button type="button" data-lw-action="exit_building" style="min-height:48px;width:100%;background:#ef4444;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">เปิดประตูออกจากอาคารกลับสู่ถนน (Backspace)</button>' +
          '</div>';
      } else {
        // Outdoor door prompt if standing near a closed building entrance
        if (curLm && curLm.hasDoor) {
          contextHtml += '<div style="background:#1e3a8a;border:2px solid #60a5fa;border-radius:10px;padding:10px;margin-bottom:10px;">' +
            '<p style="margin:0 0 8px 0;">คุณยืนอยู่หน้าประตู <strong>' + escHtml(curLm.name) + '</strong></p>' +
            '<button type="button" data-lw-action="enter_building" style="min-height:48px;width:100%;background:#38bdf8;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">เปิดประตูเข้าไปใน' + escHtml(curLm.name) + ' (Enter)</button>' +
            '</div>';
        }
        if (hereItems.length > 0) {
          contextHtml += '<div style="background:#064e3b;border:1px solid #34d399;border-radius:10px;padding:10px;margin-bottom:10px;">' +
            '<p style="margin:0 0 8px 0;">พบของตกใกล้เท้า: <strong>' + escHtml(hereItems.map(function (i) { return i.name; }).join(", ")) + '</strong></p>' +
            '<button type="button" data-lw-action="pickup_here" style="min-height:48px;width:100%;background:#10b981;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">หยิบของใส่กระเป๋า (Space)</button>' +
            '</div>';
        }
      }

      // Contextual room / outdoor zone panels
      if (!state.indoorRoom && curLm && curLm.id === "river") {
        if (state.fishing.phase === "battling") {
          var fDir = state.fishing.swimDir === "left" ? "ซ้าย" : (state.fishing.swimDir === "right" ? "ขวา" : "ตรงกลาง");
          contextHtml += '<div style="background:#1e3a8a;border:2px solid #60a5fa;border-radius:10px;padding:12px;margin-bottom:10px;">' +
            '<h4 style="margin:0 0 6px 0;">กำลังสู้กับ ' + escHtml(state.fishing.fishName) + '</h4>' +
            '<p style="margin:0 0 8px 0;">ระยะ: ' + state.fishing.distance + ' เมตร | แรงตึงสาย: ' + state.fishing.tension + '% | ทิศปลา: ' + fDir + '</p>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" data-lw-action="fish_reel" style="min-height:48px;flex:1;background:#22c55e;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ดึงรอก (R)</button>' +
            '<button type="button" data-lw-action="fish_tension_up" style="min-height:48px;flex:1;background:#f59e0b;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">เพิ่มแรงตึง (+15%)</button>' +
            '<button type="button" data-lw-action="fish_tension_down" style="min-height:48px;flex:1;background:#38bdf8;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ผ่อนสาย (-18%)</button>' +
            '<button type="button" data-lw-action="fish_status" style="min-height:48px;flex:1;background:#334155;color:#fff;border:1px solid #94a3b8;border-radius:8px;font-weight:700;cursor:pointer;">ฟังสถานะปลา (S)</button>' +
            '</div></div>';
        } else {
          contextHtml += '<div style="background:#0c4a6e;border:1px solid #38bdf8;border-radius:10px;padding:12px;margin-bottom:10px;">' +
            '<h4 style="margin:0 0 6px 0;">ท่าน้ำและริมแม่น้ำ (ตกปลาจริง)</h4>' +
            '<p style="margin:0 0 8px 0;">เบ็ด: ' + escHtml(getBestRodId() ? ITEMS[getBestRodId()].name : "ยังไม่มี") + ' | เหยื่อ: ' + escHtml(getBestBaitId() ? ITEMS[getBestBaitId()].name : "ยังไม่มี") + '</p>' +
            '<button type="button" data-lw-action="fish_cast" style="min-height:48px;width:100%;background:#38bdf8;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">หย่อนเบ็ดตกปลา (Space)</button>' +
            '</div>';
        }
      }

      if (state.indoorRoom === "market") {
        var shopList = ["bamboo_rod", "rattan_rod", "steel_rod", "earthworm_bait", "rice_bait", "shrimp_bait", "iron_hoe", "rice_seed", "balance_scale", "trade_ledger", "smith_hammer", "era_weapon", "herb_balm", "khoy_book", "mortar_pestle", "mystery_chest"];
        contextHtml += '<div style="background:#1e293b;border:1px solid #f59e0b;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h4 style="margin:0 0 8px 0;">ร้านแม่ค้าบัว (ภายในเรือนตลาดกลาง)</h4>' +
          '<button type="button" data-lw-action="talk_npc" style="min-height:44px;width:100%;margin-bottom:8px;background:#f59e0b;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">คุยกับแม่ค้าบัว</button>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;">' +
          shopList.map(function (id) {
            var it = ITEMS[id];
            return '<button type="button" data-lw-buy="' + id + '" style="min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;cursor:pointer;text-align:left;">ซื้อ ' + escHtml(it.name) + ' (' + it.price + ' เหรียญ)</button>';
          }).join("") + '</div></div>';
      }

      if (state.indoorRoom === "workshop") {
        contextHtml += '<div style="background:#1e293b;border:1px solid #a855f7;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h4 style="margin:0 0 8px 0;">ภายในโรงช่าง โรงตีเหล็ก และครัวไฟ</h4>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<button type="button" data-lw-action="talk_npc" style="min-height:44px;flex:1;background:#a855f7;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">คุยกับช่างมั่น</button>' +
          '<button type="button" data-lw-action="do_work" style="min-height:44px;flex:1;background:#22c55e;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ทำงานอาชีพ: ' + escHtml(cls.workName) + '</button>' +
          '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;">' +
          RECIPES.map(function (r) {
            return '<button type="button" data-lw-craft="' + r.id + '" style="min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid #64748b;background:#0f172a;color:#f8fafc;cursor:pointer;text-align:left;">' + escHtml(r.name) + ' (' + escHtml(r.desc) + ')</button>';
          }).join("") + '</div></div>';
      }

      if (state.indoorRoom === "temple") {
        contextHtml += '<div style="background:#1e293b;border:1px solid #eab308;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h4 style="margin:0 0 8px 0;">ภายในศาลาวัด ศาลเจ้า และศูนย์เรียนรู้</h4>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" data-lw-action="talk_npc" style="min-height:44px;flex:1;background:#334155;color:#fff;border:1px solid #94a3b8;border-radius:8px;font-weight:700;cursor:pointer;">คุยกับปราชญ์ประจำเมือง</button>' +
          '<button type="button" data-lw-action="rest_temple" style="min-height:44px;flex:1;background:#22c55e;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">พักผ่อนฟื้นแรงเต็ม (ฟรี)</button>' +
          '<button type="button" data-lw-action="make_merit" style="min-height:44px;flex:1;background:#eab308;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ทำบุญเสริมโชค (20 เหรียญ)</button>' +
          '<button type="button" data-lw-action="draw_fortune" style="min-height:44px;flex:1;background:#f97316;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">เสี่ยงเซียมซีประวัติศาสตร์ (10 เหรียญ)</button>' +
          '</div></div>';
      }

      if (state.indoorRoom === "stable") {
        var eraVehs = getEraVehicles();
        var petHtml = (state.pet && state.pet.id)
          ? '<p style="margin:6px 0;">สัตว์เลี้ยงคู่ใจ: <strong>' + escHtml(getPetDef(state.pet.id).name) + '</strong> (ความสนิท ' + state.pet.affection + '/100)</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;"><button type="button" data-lw-action="feed_pet" style="min-height:44px;flex:1;background:#10b981;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ให้อาหารสัตว์เลี้ยง</button><button type="button" data-lw-action="pet_forage" style="min-height:44px;flex:1;background:#38bdf8;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ชวนสัตว์เลี้ยงออกหาของ</button></div>'
          : '<p style="margin:6px 0;">รับเลี้ยงสัตว์คู่ใจประจำเรือน:</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' + PETS.map(function (p) { return '<button type="button" data-lw-pet="' + p.id + '" style="min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid #38bdf8;background:#0f172a;color:#f8fafc;cursor:pointer;">รับเลี้ยง' + escHtml(p.name) + ' (' + p.price + ' เหรียญ)</button>'; }).join("") + '</div>';
        contextHtml += '<div style="background:#1e293b;border:1px solid #38bdf8;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h4 style="margin:0 0 8px 0;">ภายในโรงคอกพาหนะ สถานีเดินทาง และเรือนสัตว์เลี้ยง</h4>' + petHtml +
          '<p style="margin:6px 0;">ยานพาหนะประจำ' + escHtml(era.name) + ':</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
          eraVehs.map(function (v) {
            var owned = state.ownedVehicles.indexOf(v.id) !== -1;
            var equipped = state.vehicleId === v.id;
            return '<button type="button" data-lw-vehicle="' + v.id + '" style="min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid ' + (equipped ? "#f59e0b" : "#475569") + ';background:' + (equipped ? "#f59e0b" : "#0f172a") + ';color:' + (equipped ? "#0f172a" : "#f8fafc") + ';cursor:pointer;">' + escHtml(v.name) + (equipped ? " (ใช้อยู่)" : (owned ? " (เปลี่ยนใช้)" : " (ซื้อ " + v.price + ")")) + '</button>';
          }).join("") + '</div><p style="margin:6px 0;">ออกเดินทางข้ามเมืองในยุคนี้:</p><div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          era.cities.map(function (c) {
            return '<button type="button" data-lw-city="' + c.id + '" style="min-height:44px;padding:6px 10px;border-radius:8px;border:1px solid #64748b;background:#0f172a;color:#f8fafc;cursor:pointer;">เดินทางไป' + escHtml(c.name) + ' (' + c.mapSize + 'x' + c.mapSize + ')' + (c.id === state.cityId ? " [อยู่ที่นี่]" : "") + '</button>';
          }).join("") + '</div></div>';
      }

      if (state.indoorRoom === "ruins") {
        contextHtml += '<div style="background:#3b0764;border:1px solid #c084fc;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h4 style="margin:0 0 8px 0;">ภายในโบราณสถานและซากเรือล่ม</h4>' +
          '<button type="button" data-lw-action="explore_ruins" style="min-height:48px;width:100%;background:#c084fc;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">สำรวจซากโบราณและซากเรือล่ม (ใช้แรง 12)</button></div>';
      }

      if (!state.indoorRoom && curLm && curLm.id === "square") {
        contextHtml += '<div style="background:#1e293b;border:1px solid #94a3b8;border-radius:10px;padding:12px;margin-bottom:10px;">' +
          '<h4 style="margin:0 0 8px 0;">ลานกลางเมือง</h4>' +
          '<button type="button" data-lw-action="talk_npc" style="min-height:46px;width:100%;background:#f59e0b;color:#0f172a;border:none;border-radius:8px;font-weight:700;cursor:pointer;">คุยกับผู้ใหญ่บ้าน/นายด่านประจำเมือง</button></div>';
      }

      var walkPadHtml = state.indoorRoom ? "" : [
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:340px;margin:0 auto 10px auto;">',
        '<div></div>',
        '<button type="button" data-lw-move="north" aria-label="เดินไปทางทิศเหนือ" style="min-height:54px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">เดินเหนือ (ขึ้น)</button>',
        '<div></div>',
        '<button type="button" data-lw-move="west" aria-label="เดินไปทางทิศตะวันตก" style="min-height:54px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">ตะวันตก (ซ้าย)</button>',
        '<button type="button" data-lw-action="interact_here" aria-label="โต้ตอบ เปิดประตู หรือหยิบของ" style="min-height:54px;background:#f59e0b;color:#0f172a;border:none;border-radius:10px;font-weight:700;cursor:pointer;">โต้ตอบ (Space)</button>',
        '<button type="button" data-lw-move="east" aria-label="เดินไปทางทิศตะวันออก" style="min-height:54px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">ตะวันออก (ขวา)</button>',
        '<div></div>',
        '<button type="button" data-lw-move="south" aria-label="เดินไปทางทิศใต้" style="min-height:54px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">เดินใต้ (ลง)</button>',
        '<div></div></div>',
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">',
        '<button type="button" data-lw-action="cycle_stride" style="min-height:44px;flex:1;background:#7c3aed;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ความเร็ว: ' + getStrideStepCount() + ' ก้าว/ครั้ง (F9)</button>',
        '<button type="button" data-lw-action="radar" style="min-height:44px;flex:1;background:#0f766e;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">เรดาร์เสียง (S)</button>',
        '<button type="button" data-lw-action="track_nearest" style="min-height:44px;flex:1;background:#0369a1;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ล็อกของใกล้สุด (Shift+A)</button>',
        '<button type="button" data-lw-action="auto_step" style="min-height:44px;flex:1;background:#15803d;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ก้าวตามเข็มทิศ (Shift+N)</button>',
        '</div>'
      ].join("");

      contentHtml = '<section style="margin-top:10px;">' +
        '<p id="lw-pos-line" style="margin:0 0 8px 0;"><strong>ตำแหน่ง:</strong> พิกัด (' + state.posX + ', ' + state.posY + ') จากขนาดเมือง ' + sz + 'x' + sz + ' ก้าว | ' + escHtml(state.indoorRoom ? "อยู่ในอาคาร" + getDistrict(state.indoorRoom).name : (curLm ? "หน้า" + curLm.name : getTerrainLabel(getTerrainAt(state.posX, state.posY)))) + '</p>' +
        walkPadHtml + contextHtml +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<button type="button" data-lw-action="read_pos" style="min-height:44px;flex:1;background:#334155;color:#fff;border:1px solid #64748b;border-radius:8px;cursor:pointer;">เช็กพิกัด (R)</button>' +
        '<button type="button" data-lw-action="log_prev" style="min-height:44px;flex:1;background:#334155;color:#fff;border:1px solid #64748b;border-radius:8px;cursor:pointer;">ย้อนข้อความก่อนหน้า ([)</button>' +
        '<button type="button" data-lw-action="toggle_smooth" style="min-height:44px;flex:1;background:#334155;color:#fff;border:1px solid #64748b;border-radius:8px;cursor:pointer;">โหมดลื่น: ' + (state.smoothMode ? "เปิด" : "ปิด") + '</button>' +
        '</div>' +
        buildScaledMiniMapHtml() + '</section>';
    } else if (state.activeTab === "nav") {
      // Navigation & Landmark Tracker Tab
      var lms = getCityLandmarks();
      contentHtml = '<section style="margin-top:10px;"><h3>นำทางและล็อกเป้าเข็มทิศใน' + escHtml(city.name) + ' (' + sz + 'x' + sz + ' ก้าว)</h3>' +
        '<p>กดล็อกเป้าสถานที่ที่ต้องการ แล้วกดปุ่มเดินตามเข็มทิศ (Shift+N) หรือเดินด้วยลูกศรทีละก้าวได้เลย</p>' +
        '<button type="button" data-lw-action="track_nearest" style="min-height:46px;width:100%;margin-bottom:8px;background:#0369a1;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">ล็อกเป้าของตกบนพื้นที่ใกล้ที่สุด (Shift+A)</button>' +
        lms.map(function (d) {
          var info = describeDirection(state.posX, state.posY, d.x, d.y);
          return '<button type="button" data-lw-track="' + d.id + '" style="display:block;width:100%;min-height:48px;margin-bottom:6px;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;text-align:left;cursor:pointer;"><strong>' + escHtml(d.name) + '</strong> (พิกัด ' + d.x + ', ' + d.y + ' | ' + escHtml(info.dirText) + ')' + (d.hasDoor ? " [มีประตูอาคาร]" : " [กลางแจ้ง]") + '</button>';
        }).join("") + '</section>';
    } else if (state.activeTab === "bag") {
      var invKeys = Object.keys(state.inventory || {}).filter(function (k) { return state.inventory[k] > 0; });
      var invHtml = invKeys.length === 0 ? '<p>กระเป๋ายังว่างอยู่</p>' : invKeys.map(function (k) {
        var it = ITEMS[k];
        var qty = state.inventory[k];
        if (!it) return "";
        var usageHint = getItemFullDescription(k);
        var btns = [];
        btns.push('<button type="button" data-lw-bag-item="' + k + '" data-item-desc="' + escHtml(usageHint) + '" aria-keyshortcuts="Enter Shift+Enter" style="min-height:44px;padding:6px 12px;border-radius:6px;background:#10b981;color:#0f172a;border:none;font-weight:700;cursor:pointer;text-align:left;"><strong>' + escHtml(it.name) + '</strong> x' + qty + ' (กด Enter ใช้ | กด Shift+Enter ฟังคำอธิบาย)</button>');
        btns.push('<button type="button" data-lw-inspect="' + k + '" style="min-height:44px;padding:4px 10px;border-radius:6px;background:#0284c7;color:#fff;border:none;font-weight:700;cursor:pointer;">คำอธิบาย (Shift+Enter)</button>');
        btns.push('<button type="button" data-lw-sell="' + k + '" style="min-height:44px;padding:4px 10px;border-radius:6px;background:#475569;color:#fff;border:none;cursor:pointer;">ขาย 1 ชิ้น (' + it.sell + ' เหรียญ)</button>');
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;background:#1e293b;border-radius:8px;margin-bottom:6px;flex-wrap:wrap;"><div style="flex:1;min-width:220px;">' + btns[0] + '<div style="font-size:0.85rem;color:#cbd5e1;margin-top:4px;">' + escHtml(usageHint) + '</div></div><div style="display:flex;gap:6px;">' + btns[1] + btns[2] + '</div></div>';
      }).join("");
      contentHtml = '<section style="margin-top:10px;"><h3>กระเป๋าไอเทม (' + invKeys.length + ' รายการ) กด Shift+Enter ฟังคำอธิบายไอเทม หรือกด Enter เพื่อใช้ไอเทม</h3>' + invHtml +
        '<h3 style="margin-top:14px;">สูตรทำอาหารและสร้างอุปกรณ์</h3>' +
        RECIPES.map(function (r) {
          return '<button type="button" data-lw-craft="' + r.id + '" style="display:block;width:100%;min-height:46px;margin-bottom:6px;padding:8px 10px;border-radius:8px;border:1px solid #64748b;background:#1e293b;color:#f8fafc;text-align:left;cursor:pointer;"><strong>' + escHtml(r.name) + '</strong>: ' + escHtml(r.desc) + '</button>';
        }).join("") + '</section>';
    } else if (state.activeTab === "quests") {
      var qHtml = Object.keys(QUEST_DEFS).map(function (qid) {
        var q = QUEST_DEFS[qid];
        var active = state.activeQuests.indexOf(qid) !== -1;
        var done = state.completedQuests.indexOf(qid) !== -1;
        var status = done ? "สำเร็จแล้ว" : (active ? "กำลังทำอยู่" : "ยังไม่รับ");
        var actionBtn = done ? "" : (active
          ? '<button type="button" data-lw-complete-quest="' + qid + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#22c55e;color:#0f172a;border:none;font-weight:700;cursor:pointer;">ส่งมอบภารกิจ</button>'
          : '<button type="button" data-lw-accept-quest="' + qid + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#f59e0b;color:#0f172a;border:none;font-weight:700;cursor:pointer;">รับภารกิจนี้</button>');
        return '<div style="padding:10px;background:#1e293b;border-radius:8px;margin-bottom:8px;"><div><strong>' + escHtml(q.title) + '</strong> (' + status + ')</div><p style="margin:4px 0 8px 0;font-size:0.9rem;color:#cbd5e1;">' + escHtml(q.stepText) + '</p>' + actionBtn + '</div>';
      }).join("");
      var clsHtml = CLASSES.map(function (c) {
        var selected = c.id === state.classId;
        return '<button type="button" data-lw-class="' + c.id + '" style="display:block;width:100%;min-height:48px;margin-bottom:6px;padding:8px 10px;border-radius:8px;border:1px solid ' + (selected ? "#f59e0b" : "#475569") + ';background:' + (selected ? "#f59e0b" : "#1e293b") + ';color:' + (selected ? "#0f172a" : "#f8fafc") + ';text-align:left;cursor:pointer;"><strong>' + escHtml(c.name) + '</strong>' + (selected ? " (อาชีพปัจจุบัน)" : "") + ' - ' + escHtml(c.desc) + '</button>';
      }).join("");
      contentHtml = '<section style="margin-top:10px;"><h3>ภารกิจชาวเมือง</h3>' + qHtml + '<h3 style="margin-top:14px;">ชนชั้นและอาชีพ</h3>' + clsHtml + '</section>';
    } else if (state.activeTab === "social") {
      contentHtml = buildSocialTabHtml();
    } else if (state.activeTab === "book") {
      var fishRows = FISH_SPECIES.map(function (fid) {
        var best = state.encyclopedia.fish[fid];
        return '<li>' + escHtml(ITEMS[fid].name) + ': ' + (best ? ("จับได้แล้ว สถิติสูงสุด " + best + " กิโลกรัม") : "ยังไม่เคยจับได้") + '</li>';
      }).join("");
      var relicRows = RELIC_IDS.map(function (rid) {
        var found = state.encyclopedia.relics[rid];
        return '<li>' + escHtml(ITEMS[rid].name) + ': ' + (found ? "ค้นพบแล้ว" : "ยังไม่พบ") + '</li>';
      }).join("");
      contentHtml = '<section style="margin-top:10px;"><h3>สมุดสะสมประวัติศาสตร์ (' + enc.completionPct + '%)</h3>' +
        '<p>ปลา: ' + enc.fishCount + '/' + enc.fishMax + ' | เมือง: ' + enc.cityCount + '/' + enc.cityMax + ' | สูตรทำของ: ' + enc.recipeCount + '/' + enc.recipeMax + ' | วัตถุโบราณ: ' + enc.relicCount + '/' + enc.relicMax + ' | เซียมซี: ' + enc.fortuneCount + '/' + enc.fortuneMax + '</p>' +
        '<h4>บันทึกชนิดปลา</h4><ul>' + fishRows + '</ul><h4>บันทึกวัตถุโบราณ</h4><ul>' + relicRows + '</ul></section>';
    } else if (state.activeTab === "era") {
      contentHtml = '<section style="margin-top:10px;"><h3>เลือกยุคประวัติศาสตร์ (8 ยุค 32 เมือง ขนาดตามยุคจริง 100x100 ถึง 400x400)</h3>' +
        ERAS.map(function (e) {
          var isCur = e.id === state.eraId;
          return '<button type="button" data-lw-era="' + e.id + '" style="display:block;width:100%;min-height:48px;margin-bottom:6px;padding:8px 10px;border-radius:8px;border:1px solid ' + (isCur ? "#f59e0b" : "#475569") + ';background:' + (isCur ? "#f59e0b" : "#1e293b") + ';color:' + (isCur ? "#0f172a" : "#f8fafc") + ';text-align:left;cursor:pointer;"><strong>' + escHtml(e.name) + '</strong> (' + e.cities.map(function (c) { return c.name + " " + c.mapSize + "x" + c.mapSize; }).join(", ") + ')</button>';
        }).join("") + '</section>';
    }

    var festBanner = '<div style="background:#422006;border:1px solid #f59e0b;border-radius:8px;padding:8px 10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<span><strong>เทศกาลประจำฤดู:</strong> ' + escHtml(fest.name) + '</span>' +
      '<button type="button" data-lw-action="claim_festival" style="min-height:44px;padding:4px 12px;border-radius:6px;background:' + (festClaimed ? "#475569" : "#f59e0b") + ';color:' + (festClaimed ? "#e2e8f0" : "#0f172a") + ';border:none;font-weight:700;cursor:pointer;">' + (festClaimed ? "รับของขวัญวันนี้แล้ว" : "รับของขวัญเทศกาลฟรี") + '</button></div>';

    var activeEl = (typeof document !== "undefined") ? document.activeElement : null;
    var keepStageFocus = Boolean(activeEl && activeEl.id === "lw-walk-stage");
    var keepMoveDir = (activeEl && activeEl.getAttribute && activeEl.getAttribute("data-lw-move")) || "";
    var activeChNow = (typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.getActiveChannel === "function")
      ? window.ThaiHistoryAudioMMO.getActiveChannel()
      : (liveOnline.activeChannel || "world");
    var chBtn = function (chId, label) {
      var on = activeChNow === chId;
      return '<button type="button" data-lw-chat-ch="' + chId + '" aria-pressed="' + (on ? "true" : "false") + '" style="min-height:44px;padding:4px 10px;border-radius:8px;border:1px solid ' + (on ? "#38bdf8" : "#475569") + ';background:' + (on ? "#0284c7" : "#1e293b") + ';color:#fff;font-weight:700;cursor:pointer;">' + escHtml(label) + '</button>';
    };

    modalEl.innerHTML = [
      '<div style="max-width:780px;margin:0 auto;background:#0f172a;border:2px solid #334155;border-radius:14px;padding:14px;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">',
      '  <h2 id="lw-title" tabindex="-1" style="margin:0;font-size:1.2rem;">โลกมีชีวิตออนไลน์ (รุ่น 30.0.0) <span id="lw-online-count" style="font-size:0.85rem;color:#4ade80;margin-left:6px;">ออนไลน์สด ' + Math.max(1, getUnifiedOnlinePlayers().length) + ' คน</span></h2>',
      '  <div style="display:flex;gap:6px;"><button type="button" id="lw-open-audio-menu-btn" style="min-height:44px;padding:6px 14px;border-radius:8px;background:#d97706;color:#fff;border:none;font-weight:700;cursor:pointer;">เมนูเกมเสียง (F2)</button><button type="button" id="lw-close-btn" style="min-height:44px;padding:6px 14px;border-radius:8px;background:#dc2626;color:#fff;border:none;font-weight:700;cursor:pointer;">ออกจากโลก (Shift+Esc)</button></div>',
      '</div>',
      '<p style="margin:6px 0;font-size:0.95rem;color:#e2e8f0;">' + escHtml(era.name) + ' | ' + escHtml(city.name) + ' (' + sz + 'x' + sz + ' ก้าว) | พาหนะ: ' + escHtml(veh.name) + '</p>',
      '<p style="margin:4px 0 6px 0;font-size:0.95rem;color:#fbbf24;">เลเวล ' + state.level + ' | ' + escHtml((typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.formatCurrency === "function") ? window.ThaiHistoryCultureHeritage.formatCurrency(state.gold, state.eraId) : ("เหรียญ " + state.gold)) + ' | แรง ' + state.energy + '/' + state.maxEnergy + ' | อิ่ม ' + state.hunger + '% | พรโชค ' + state.luckCharges + '</p>',
      '<p id="lw-world-env-bar" style="margin:0 0 8px 0;padding:8px 10px;background:#111827;border:1px solid #60a5fa;border-radius:8px;font-size:0.92rem;color:#f8fafc;font-weight:600;">กำลังโหลดเวลาประเทศไทยและสภาพอากาศ...</p>',
      festBanner,
      '<div id="lw-live-region" style="padding:10px;background:#1e293b;border-left:4px solid #38bdf8;border-radius:6px;margin-bottom:10px;font-size:0.95rem;">' + escHtml(state.lastLog) + '</div>',
      '<div id="lw-walk-stage" tabindex="0" role="region" aria-roledescription="พื้นที่เดินสำรวจด้วยปุ่มลูกศร" aria-label="แผนที่ ' + escHtml(city.name) + '" style="padding:10px 12px;background:#0b1220;border:2px solid #22c55e;border-radius:10px;margin-bottom:8px;font-size:0.95rem;color:#bbf7d0;outline:none;"><span aria-hidden="true"><strong>โหมดเดินสด MMORPG:</strong> ลูกศรเดิน | T วันเวลาและอากาศ | K สมุดความรู้ 5 สาระ | N ข่าวสารและเทศกาล | W คนออนไลน์ | A โต้ตอบ | S เรดาร์ | D กระเป๋า | C พิกัด | V ขุดแร่ | Shift+K ต่อสู้ | P สกิล | Q ปราชญ์ | L แผนที่จริง | / แชต | ? คีย์ลัด</span></div>',
      (function () {
        var rpgSummary = "";
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.getState === "function") {
            var rs = window.ThaiHistoryRPG.getState();
            var rci = window.ThaiHistoryRPG.getCurrentClassInfo();
            var rds = window.ThaiHistoryRPG.getDerivedStats();
            rpgSummary = '<div id="lw-rpg-hud" style="padding:8px 12px;background:#1c1917;border:1px solid #d97706;border-radius:8px;margin-bottom:8px;font-size:0.9rem;color:#fde68a;display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><span><strong>' + escHtml(rci.tier.title) + '</strong> (คลาส ' + rs.classTier + ') Lv.' + rs.level + ' | HP ' + rs.hp + '/' + rds.maxHp + ' | MP ' + rs.mp + '/' + rds.maxMp + ' | ขุดแร่ Lv.' + rs.miningLevel + '</span> <button type="button" id="lw-btn-quick-mine" style="min-height:44px;padding:6px 10px;border-radius:8px;cursor:pointer;">ขุดแร่ (V)</button> <button type="button" id="lw-btn-quick-combat" style="min-height:44px;padding:6px 10px;border-radius:8px;cursor:pointer;">ลงด่าน (Shift+K)</button> <button type="button" id="lw-btn-quick-rpg" style="min-height:44px;padding:6px 10px;border-radius:8px;cursor:pointer;">สกิล/อาชีพ (P)</button> <button type="button" id="lw-btn-quick-gm" style="min-height:44px;padding:6px 10px;border-radius:8px;cursor:pointer;">GM/คำสั่ง (/)</button> <button type="button" id="lw-btn-quick-geo" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#0369a1;color:#fff;border:none;cursor:pointer;">แผนที่จริง/งาน/แสตมป์ (L)</button> <button type="button" id="lw-btn-quick-wisdom" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#b45309;color:#fff;border:none;cursor:pointer;">ปราชญ์ 5 สาระ/นักสืบ/มินิเกม (Q)</button></div>';
          }
        } catch (_) {}
        return rpgSummary +
          '<div role="group" aria-label="เลือกช่องแชต 4 ช่อง" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
            chBtn("world", "โลก") +
            chBtn("city", "เมือง/ห้องนี้") +
            chBtn("party", "ปาร์ตี้") +
            chBtn("whisper", "ส่วนตัว") +
            '<button type="button" id="lw-btn-repeat-chat" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#475569;color:#fff;border:none;font-weight:700;cursor:pointer;">อ่านข้อความล่าสุดซ้ำ</button>' +
          '</div>' +
          '<div id="lw-unified-chatbar" style="display:flex;gap:6px;margin-bottom:10px;"><label for="lw-unified-cmd-input" style="position:absolute;left:-9999px;">ช่องแชตและคำสั่ง (พิมพ์ /help หรือคำสั่ง GM)</label><input id="lw-unified-cmd-input" type="text" placeholder="พิมพ์แชตช่อง[' + escHtml(getLiveChannelLabel()) + '] หรือคำสั่ง /who, /w ชื่อ ข้อความ, /p ข้อความ" style="flex:1;min-height:44px;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;" /><button type="button" id="lw-unified-cmd-send" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#1d4ed8;color:#fff;font-weight:bold;border:none;cursor:pointer;">ส่ง</button></div>';
      })(),
      '<div id="lw-inline-cockpit-panel" style="display:none;margin:10px 0;padding:12px;background:#181410;border:2px solid #f2c14e;border-radius:10px;color:#f7f1e1;"></div>',
      '<div id="lw-sighted-map-wrap" style="margin-bottom:8px;text-align:center;"><canvas id="lw-sighted-map-canvas" width="460" height="200" aria-hidden="true" style="max-width:100%;height:auto;border:2px solid #38bdf8;border-radius:10px;background:#17202a;"></canvas></div>',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;" role="toolbar" aria-label="ปุ่มควบคุมเสียงและเศรษฐกิจด่วน">' +
        '<button type="button" id="lw-btn-world-time" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#1d4ed8;color:#fff;border:none;font-weight:700;cursor:pointer;" aria-label="ตรวจสอบวันเวลา ฤดูกาล สภาพอากาศ และสิ่งแวดล้อม คีย์ลัด T">วันเวลาและอากาศ (T)</button>' +
        '<button type="button" id="lw-btn-social-encyclopedia" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#ca8a04;color:#0f172a;border:none;font-weight:700;cursor:pointer;" aria-label="เปิดสมุดบันทึกคลังความรู้ 5 สาระสังคมศึกษาและพหุวัฒนธรรม คีย์ลัด K">สมุดความรู้ 5 สาระ (K)</button>' +
        '<button type="button" id="lw-btn-era-news" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#0369a1;color:#fff;border:none;font-weight:700;cursor:pointer;" aria-label="ฟังข่าวสารประจำยุคและเทศกาลปัจจุบัน คีย์ลัด N">ข่าวสารและเทศกาล (N)</button>' +
        '<button type="button" id="lw-btn-royal-econ" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#0f766e;color:#fff;border:none;font-weight:700;cursor:pointer;">บ้านเมืองและเศรษฐกิจ (Shift+E)</button>' +
        '<button type="button" id="lw-btn-repeat-last" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#334155;color:#fff;border:none;font-weight:700;cursor:pointer;">อ่านซ้ำ (Shift+R)</button>' +
        '<button type="button" id="lw-btn-vol-down" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#334155;color:#fff;border:none;font-weight:700;cursor:pointer;">เบาเสียง (-)</button>' +
        '<button type="button" id="lw-btn-vol-up" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#334155;color:#fff;border:none;font-weight:700;cursor:pointer;">ดังขึ้น (+)</button>' +
        '<button type="button" id="lw-btn-speech-mode" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#4338ca;color:#fff;border:none;font-weight:700;cursor:pointer;">โหมดเสียงพูด (Shift+V)</button>' +
        '<button type="button" data-lw-action="open_char_ops" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#0284c7;color:#fff;border:none;font-weight:700;cursor:pointer;">ตัวละครและแอดมิน (Alt+O)</button>' +
        '<button type="button" data-lw-action="open_dh_systems" style="min-height:44px;padding:4px 10px;border-radius:8px;background:#7c3aed;color:#fff;border:none;font-weight:700;cursor:pointer;">GPS พระคลัง และอีเวนต์ (Alt+D)</button>' +
      '</div>',
      '<nav aria-label="แถบเมนูโลกมีชีวิต" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">',
      tabBtn("map", "แผนที่เดินจริง"),
      tabBtn("social", "เพื่อน/ปาร์ตี้/แชต"),
      tabBtn("nav", "นำทาง/ล็อกเป้า"),
      tabBtn("bag", "กระเป๋าและทำของ"),
      tabBtn("quests", "ภารกิจและอาชีพ"),
      tabBtn("book", "สมุดสะสม (" + enc.completionPct + "%)"),
      tabBtn("era", "เปลี่ยนยุค/เมือง"),
      '</nav>',
      contentHtml,
      '</div>'
    ].join("");

    wireModalEvents();
    var wtBtn = modalEl.querySelector("#lw-btn-world-time");
    if (wtBtn) wtBtn.addEventListener("click", function () {
      if (window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.announceFullReport === "function") {
        window.ThaiHistoryWorldTime.announceFullReport();
      }
    });
    var seBtn = modalEl.querySelector("#lw-btn-social-encyclopedia");
    if (seBtn) seBtn.addEventListener("click", function () {
      if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.openEncyclopediaModal === "function") {
        window.ThaiHistoryCultureHeritage.openEncyclopediaModal("encyclopedia");
      }
    });
    var enBtn = modalEl.querySelector("#lw-btn-era-news");
    if (enBtn) enBtn.addEventListener("click", function () {
      if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.announceTownCrierNews === "function") {
        window.ThaiHistoryCultureHeritage.announceTownCrierNews({ manual: true });
      }
    });
    try {
      if (window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.renderEnvironmentPanels === "function") {
        window.ThaiHistoryWorldTime.renderEnvironmentPanels();
      }
    } catch (_) {}
    var amBtn = modalEl.querySelector("#lw-open-audio-menu-btn");
    if (amBtn) amBtn.addEventListener("click", function () { if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.openAudioMenu(); });
    var reBtn = modalEl.querySelector("#lw-btn-royal-econ");
    if (reBtn) reBtn.addEventListener("click", function () { if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.openRoyalEconomyMenu(); });
    var repBtn = modalEl.querySelector("#lw-btn-repeat-last");
    if (repBtn) repBtn.addEventListener("click", function () { if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.repeatLastSpoken(); });
    var vdBtn = modalEl.querySelector("#lw-btn-vol-down");
    if (vdBtn) vdBtn.addEventListener("click", function () { if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.adjustMasterVolume(-0.1); });
    var vuBtn = modalEl.querySelector("#lw-btn-vol-up");
    if (vuBtn) vuBtn.addEventListener("click", function () { if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.adjustMasterVolume(0.1); });
    var smBtn = modalEl.querySelector("#lw-btn-speech-mode");
    if (smBtn) smBtn.addEventListener("click", function () { if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.toggleSpeechMode(); });
    var repChatBtn = modalEl.querySelector("#lw-btn-repeat-chat");
    if (repChatBtn) repChatBtn.addEventListener("click", function () {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.repeatLatestChatMessage === "function") {
        window.ThaiHistoryAudioMMO.repeatLatestChatMessage();
      } else {
        reviewLog(-1);
      }
    });
    modalEl.querySelectorAll("[data-lw-chat-ch]").forEach(function (chEl) {
      chEl.addEventListener("click", function () {
        var targetCh = chEl.getAttribute("data-lw-chat-ch");
        cycleChatChannel(targetCh);
        modalEl.querySelectorAll("[data-lw-chat-ch]").forEach(function (b) {
          var isSel = b.getAttribute("data-lw-chat-ch") === liveOnline.activeChannel;
          b.setAttribute("aria-pressed", isSel ? "true" : "false");
          b.style.background = isSel ? "#0284c7" : "#1e293b";
          b.style.borderColor = isSel ? "#38bdf8" : "#475569";
        });
        var ci2 = modalEl.querySelector("#lw-unified-cmd-input");
        if (ci2) ci2.placeholder = "พิมพ์แชตช่อง[" + getLiveChannelLabel() + "] หรือคำสั่ง /who, /w, /p, /g, /guild, /mail, /rank, /redeem, /title";
        refreshLiveChatFeedInPlace();
      });
    });
    var cmdInp = modalEl.querySelector("#lw-unified-cmd-input");
    var cmdBtn = modalEl.querySelector("#lw-unified-cmd-send");
    var runUnifiedCmd = function () {
      if (!cmdInp) return;
      var val = String(cmdInp.value || "").trim();
      cmdInp.value = "";
      if (val) {
        var handled = handleLivingWorldSlashCommand(val);
        if (!handled && val.charAt(0) !== "/") {
          if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.sendChat(val);
          else sendLiveChatMessage(val);
        } else if (!handled && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.executeSlashCommand === "function") {
          var r = window.ThaiHistoryRPG.executeSlashCommand(val);
          updateWalkHudOnly(r.message || "");
        }
      }
      var stgBack = modalEl.querySelector("#lw-walk-stage");
      if (stgBack) { try { stgBack.focus(); } catch (_) {} }
    };
    if (cmdBtn) cmdBtn.addEventListener("click", runUnifiedCmd);
    if (cmdInp) {
      cmdInp.addEventListener("keydown", function (e2) {
        if (e2.key === "Enter") { e2.preventDefault(); runUnifiedCmd(); }
        else if (e2.key === "Escape") { e2.preventDefault(); if (e2.stopImmediatePropagation) e2.stopImmediatePropagation(); e2.stopPropagation(); if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now(); var stg2 = modalEl.querySelector("#lw-walk-stage"); if (stg2) stg2.focus(); }
      });
    }
    var qMine = modalEl.querySelector("#lw-btn-quick-mine");
    if (qMine) qMine.addEventListener("click", function () { if (window.ThaiHistoryRPG) { var mr2 = window.ThaiHistoryRPG.mineOre(); updateWalkHudOnly(mr2.message); } });
    var qComb = modalEl.querySelector("#lw-btn-quick-combat");
    if (qComb) qComb.addEventListener("click", function () { if (window.ThaiHistoryRPG) window.ThaiHistoryRPG.openRpgModal("combat"); });
    var qRpg = modalEl.querySelector("#lw-btn-quick-rpg");
    if (qRpg) qRpg.addEventListener("click", function () { if (window.ThaiHistoryRPG) window.ThaiHistoryRPG.openRpgModal("status"); });
    var qGm = modalEl.querySelector("#lw-btn-quick-gm");
    if (qGm) qGm.addEventListener("click", function () { if (window.ThaiHistoryRPG) window.ThaiHistoryRPG.openRpgModal("gm"); });
    var qGeo = modalEl.querySelector("#lw-btn-quick-geo");
    if (qGeo) qGeo.addEventListener("click", function () { if (window.ThaiHistoryGeoExplorer) window.ThaiHistoryGeoExplorer.openGeoPanel("map"); });
    var qWis = modalEl.querySelector("#lw-btn-quick-wisdom");
    if (qWis) qWis.addEventListener("click", function () { if (window.ThaiHistoryNpcWisdom) window.ThaiHistoryNpcWisdom.openPanel("temple_monk"); });
    try { var cv0 = modalEl.querySelector("#lw-sighted-map-canvas"); if (cv0 && window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.renderVisualMapCanvas === "function") { var gSt = window.ThaiHistoryGeoExplorer.getState(); cv0.parentNode.style.display = gSt.visualMapEnabled ? "block" : "none"; if (gSt.visualMapEnabled) window.ThaiHistoryGeoExplorer.renderVisualMapCanvas(cv0, { posX: state.posX, posY: state.posY, mapSize: getCurrentMapSize() }, getCityLandmarks()); } } catch (_) {}

    if (keepStageFocus) {
      var stg = modalEl.querySelector("#lw-walk-stage");
      if (stg && typeof stg.focus === "function") {
        try { stg.focus({ preventScroll: true }); } catch (_) { try { stg.focus(); } catch (__) {} }
      }
    } else if (keepMoveDir) {
      var mvBtn = modalEl.querySelector('[data-lw-move="' + keepMoveDir + '"]');
      if (mvBtn && typeof mvBtn.focus === "function") {
        try { mvBtn.focus({ preventScroll: true }); } catch (_) {}
      }
    }
  }

  function buildSocialTabHtml() {
    var mmo = (typeof window !== "undefined" && window.ThaiHistoryAudioMMO) ? window.ThaiHistoryAudioMMO : null;
    var onlinePlayers = getUnifiedOnlinePlayers();
    var auth = getLiveAuth();
    var friends = (mmo && typeof mmo.getFriendsWithStatus === "function") ? mmo.getFriendsWithStatus() : [];
    var friendReqs = (mmo && typeof mmo.getPendingFriendRequests === "function") ? mmo.getPendingFriendRequests() : [];
    var meetInvs = (mmo && typeof mmo.getPendingMeetInvites === "function") ? mmo.getPendingMeetInvites() : [];
    var partyInvs = (mmo && typeof mmo.getPendingPartyInvites === "function") ? mmo.getPendingPartyInvites() : [];
    var partyCode = (mmo && typeof mmo.getMyPartyCode === "function") ? mmo.getMyPartyCode() : "";
    var partyData = (mmo && typeof mmo.getMyPartyData === "function") ? mmo.getMyPartyData() : null;
    var partyMembers = (mmo && typeof mmo.getPartyMembers === "function") ? mmo.getPartyMembers() : [];
    var activeCh = (mmo && typeof mmo.getActiveChannel === "function") ? mmo.getActiveChannel() : (liveOnline.activeChannel || "world");
    var whisperTo = (mmo && typeof mmo.getWhisperTarget === "function") ? mmo.getWhisperTarget() : "";
    var chatRows = (mmo && typeof mmo.getChatLog === "function") ? mmo.getChatLog(activeCh) : [];
    var chatSoundOn = (mmo && typeof mmo.isChatSoundEnabled === "function") ? !!mmo.isChatSoundEnabled() : true;
    var hideLocOn = (mmo && typeof mmo.isLocationHidden === "function") ? !!mmo.isLocationHidden() : false;

    var reqHtml = friendReqs.length ? friendReqs.map(function (r) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:8px;background:#0f172a;border-radius:8px;margin-bottom:6px;">' +
        '<span><strong>' + escHtml(r.fromAlias) + '</strong> ขอเป็นเพื่อนกับคุณ</span>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" data-lw-social="accept_friend" data-val="' + escHtml(r.fromUid) + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#22c55e;color:#0f172a;border:none;font-weight:700;cursor:pointer;">รับเป็นเพื่อน</button>' +
          '<button type="button" data-lw-social="decline_friend" data-val="' + escHtml(r.fromUid) + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#475569;color:#fff;border:none;font-weight:700;cursor:pointer;">ปฏิเสธ</button>' +
        '</div></div>';
    }).join("") : '<p style="margin:4px 0;color:#cbd5e1;">ไม่มีคำขอเป็นเพื่อนที่ค้างอยู่</p>';

    var meetHtml = meetInvs.length ? meetInvs.map(function (m) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:8px;background:#1e3a8a;border-radius:8px;margin-bottom:6px;">' +
        '<span><strong>' + escHtml(m.fromAlias) + '</strong> ชวนไปพบกันที่ ' + escHtml(m.cityName || "เมืองเดียวกัน") + (m.roomName ? (" - " + escHtml(m.roomName)) : "") + '</span>' +
        '<button type="button" data-lw-social="accept_meet" data-val="' + escHtml(m.id) + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#facc15;color:#0f172a;border:none;font-weight:700;cursor:pointer;">เดินทางไปหาทันที</button>' +
        '</div>';
    }).join("") : "";

    var friendsHtml = friends.length ? friends.map(function (f) {
      return '<div style="padding:8px;background:#0f172a;border:1px solid ' + (f.online ? "#22c55e" : "#475569") + ';border-radius:8px;margin-bottom:6px;">' +
        '<div><strong>' + escHtml(f.name) + '</strong> — ' + (f.online ? ('<span style="color:#4ade80;">ออนไลน์</span> ที่ ' + escHtml(f.locationText)) : '<span style="color:#94a3b8;">ออฟไลน์</span>') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
          (f.online ? '<button type="button" data-lw-social="travel_friend" data-val="' + escHtml(f.name) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#0284c7;color:#fff;border:none;font-weight:700;cursor:pointer;">ไปหาเพื่อน</button>' : '') +
          (f.online ? '<button type="button" data-lw-social="greet_player" data-val="' + escHtml(f.name) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#059669;color:#fff;border:none;font-weight:700;cursor:pointer;">ทักทาย</button>' : '') +
          (f.online ? '<button type="button" data-lw-social="invite_meet" data-val="' + escHtml(f.name) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#0f766e;color:#fff;border:none;font-weight:700;cursor:pointer;">ชวนมาพบที่นี่</button>' : '') +
          (f.online ? '<button type="button" data-lw-social="invite_party" data-val="' + escHtml(f.name) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#7c3aed;color:#fff;border:none;font-weight:700;cursor:pointer;">เชิญเข้าปาร์ตี้</button>' : '') +
          '<button type="button" data-lw-social="whisper_friend" data-val="' + escHtml(f.name) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#b45309;color:#fff;border:none;font-weight:700;cursor:pointer;">แชตส่วนตัว</button>' +
          (f.online ? '<button type="button" data-lw-social="challenge_duel" data-val="' + escHtml(f.name) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#be123c;color:#fff;border:none;font-weight:700;cursor:pointer;">ชวนดวล PvP</button>' : '') +
        '</div></div>';
    }).join("") : '<p style="margin:4px 0;color:#cbd5e1;">ยังไม่มีรายชื่อเพื่อน พิมพ์ชื่อผู้เล่นด้านบนเพื่อส่งคำขอเป็นเพื่อนได้เลย</p>';

    var partyInvHtml = partyInvs.length ? partyInvs.map(function (inv) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:8px;background:#3b0764;border-radius:8px;margin-bottom:6px;">' +
        '<span><strong>' + escHtml(inv.fromAlias) + '</strong> ชวนเข้าปาร์ตี้ "' + escHtml(inv.partyName || inv.partyCode) + '"</span>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" data-lw-social="accept_party" data-val="' + escHtml(inv.id) + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#22c55e;color:#0f172a;border:none;font-weight:700;cursor:pointer;">ตอบรับเข้าปาร์ตี้</button>' +
          '<button type="button" data-lw-social="decline_party" data-val="' + escHtml(inv.id) + '" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#475569;color:#fff;border:none;font-weight:700;cursor:pointer;">ปฏิเสธ</button>' +
        '</div></div>';
    }).join("") : "";

    var partyBodyHtml = partyCode
      ? ('<p style="margin:4px 0;">ปาร์ตี้ปัจจุบัน: <strong>' + escHtml((partyData && partyData.name) || partyCode) + '</strong> | สมาชิก ' + partyMembers.length + ' คน' + ((partyData && partyData.detectiveCode) ? (' | รหัสสืบคดี: <strong>' + escHtml(partyData.detectiveCode) + '</strong>') : '') + '</p>' +
         '<ul style="margin:6px 0;padding-left:20px;">' + partyMembers.map(function (pm) {
           return '<li><strong>' + escHtml(pm.alias) + '</strong>' + (pm.isHost ? ' (หัวหน้า)' : '') + ' — ' + (pm.online ? ('ออนไลน์ที่ ' + escHtml(pm.locationText)) : 'ออฟไลน์') + '</li>';
         }).join("") + '</ul>' +
         '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
           '<button type="button" data-lw-social="open_party_detective" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#22c55e;color:#0f172a;border:none;font-weight:700;cursor:pointer;">เข้าห้องสืบคดีปาร์ตี้ร่วมกัน (Co-op)</button>' +
           '<button type="button" data-lw-social="leave_party" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#dc2626;color:#fff;border:none;font-weight:700;cursor:pointer;">ออกจากปาร์ตี้</button>' +
         '</div>')
      : ('<p style="margin:4px 0;color:#cbd5e1;">ยังไม่ได้อยู่ในปาร์ตี้ สร้างปาร์ตี้เพื่อรวมกลุ่มทำภารกิจและเปิดห้องสืบคดีร่วมกับเพื่อนได้เลย</p>' +
         '<button type="button" data-lw-social="create_party" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#7c3aed;color:#fff;border:none;font-weight:700;cursor:pointer;">สร้างปาร์ตี้ใหม่</button>');

    var onlineListHtml = onlinePlayers.filter(function (p) { return p.uid !== auth.uid; }).slice(0, 16).map(function (p) {
      var pName = p.alias || "ผู้เล่น";
      var isHidden = !!p.locationHidden;
      var loc = isHidden ? "ซ่อนตำแหน่ง (ส่วนตัว)" : ((p.cityName || p.eraName || "กำลังเดินทาง") + (p.roomName ? (" - " + p.roomName) : ""));
      return '<li style="margin-bottom:8px;padding:8px;background:#0f172a;border:1px solid #334155;border-radius:8px;list-style:none;">' +
        '<div><strong>' + escHtml(pName) + '</strong> — ' + escHtml(loc) + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
          '<button type="button" data-lw-social="travel_friend" data-val="' + escHtml(pName) + '"' + (isHidden ? ' aria-disabled="true"' : '') + ' aria-label="เดินทางไปเมืองของ ' + escHtml(pName) + (isHidden ? ' (ผู้เล่นนี้ซ่อนตำแหน่ง)' : '') + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:' + (isHidden ? '#334155' : '#0284c7') + ';color:#fff;border:none;font-weight:700;cursor:' + (isHidden ? 'not-allowed' : 'pointer') + ';">ไปหาเมืองนี้</button>' +
          '<button type="button" data-lw-social="greet_player" data-val="' + escHtml(pName) + '" aria-label="ทักทาย ' + escHtml(pName) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#059669;color:#fff;border:none;font-weight:700;cursor:pointer;">ทักทาย</button>' +
          '<button type="button" data-lw-social="send_friend_req" data-val="' + escHtml(pName) + '" aria-label="ส่งคำขอเป็นเพื่อนถึง ' + escHtml(pName) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#0369a1;color:#fff;border:none;font-weight:700;cursor:pointer;">ขอเป็นเพื่อน</button>' +
          '<button type="button" data-lw-social="invite_party" data-val="' + escHtml(pName) + '" aria-label="เชิญ ' + escHtml(pName) + ' เข้าปาร์ตี้" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#7c3aed;color:#fff;border:none;font-weight:700;cursor:pointer;">ชวนปาร์ตี้</button>' +
          '<button type="button" data-lw-social="whisper_friend" data-val="' + escHtml(pName) + '" aria-label="แชตส่วนตัวกับ ' + escHtml(pName) + '" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#b45309;color:#fff;border:none;font-weight:700;cursor:pointer;">แชตส่วนตัว</button>' +
          '<button type="button" data-lw-social="challenge_duel" data-val="' + escHtml(pName) + '" aria-label="ชวน ' + escHtml(pName) + ' ดวล PvP" style="min-height:44px;padding:6px 10px;border-radius:8px;background:#be123c;color:#fff;border:none;font-weight:700;cursor:pointer;">ชวนดวล PvP</button>' +
        '</div></li>';
    }).join("") || '<li style="color:#94a3b8;list-style:none;">ขณะนี้มีคุณออนไลน์อยู่คนเดียว</li>';

    var chatFeedHtml = chatRows.length ? chatRows.slice(-10).map(function (m) {
      return '<li style="margin-bottom:4px;"><strong>' + escHtml(m.alias || "ผู้เล่น") + ':</strong> ' + escHtml(m.text || "") + '</li>';
    }).join("") : '<li style="color:#94a3b8;">ยังไม่มีข้อความในช่องนี้</li>';

    return '<section style="margin-top:10px;" aria-labelledby="lw-social-heading">' +
      '<h3 id="lw-social-heading" tabindex="-1">ระบบเพื่อน ปาร์ตี้ แชต 4 ช่อง และความเป็นส่วนตัว</h3>' +
      '<div style="background:#1e293b;border-radius:10px;padding:10px;margin-bottom:10px;">' +
        '<h4 style="margin:0 0 6px 0;">ตั้งค่าเสียงแชตและความเป็นส่วนตัวออนไลน์</h4>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" data-lw-social="toggle_chat_sound" aria-pressed="' + (chatSoundOn ? 'true' : 'false') + '" style="min-height:44px;padding:8px 14px;border-radius:8px;background:' + (chatSoundOn ? '#047857' : '#475569') + ';color:#fff;border:none;font-weight:700;cursor:pointer;">เสียงแจ้งเตือนแชต: ' + (chatSoundOn ? 'เปิดอยู่' : 'ปิดอยู่') + '</button>' +
          '<button type="button" data-lw-social="toggle_hide_location" aria-pressed="' + (hideLocOn ? 'true' : 'false') + '" style="min-height:44px;padding:8px 14px;border-radius:8px;background:' + (hideLocOn ? '#b45309' : '#0369a1') + ';color:#fff;border:none;font-weight:700;cursor:pointer;">ตำแหน่งปัจจุบัน: ' + (hideLocOn ? 'ซ่อนตำแหน่ง (ส่วนตัว)' : 'แสดงให้ผู้เล่นอื่นเห็น') + '</button>' +
        '</div>' +
      '</div>' +
      '<div style="background:#1e293b;border-radius:10px;padding:10px;margin-bottom:10px;">' +
        '<h4 style="margin:0 0 6px 0;">1. เพื่อนและคำชวนพบกัน</h4>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<label for="lw-friend-req-input" style="position:absolute;left:-9999px;">ชื่อผู้เล่นที่ต้องการส่งคำขอเป็นเพื่อน</label>' +
          '<input id="lw-friend-req-input" type="text" placeholder="พิมพ์ชื่อผู้เล่นเพื่อส่งคำขอเป็นเพื่อน..." style="flex:1;min-height:44px;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;" />' +
          '<button type="button" data-lw-social="send_friend_input" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#0284c7;color:#fff;border:none;font-weight:700;cursor:pointer;">ส่งคำขอเป็นเพื่อน</button>' +
        '</div>' +
        meetHtml + reqHtml + friendsHtml +
      '</div>' +
      '<div style="background:#1e293b;border-radius:10px;padding:10px;margin-bottom:10px;">' +
        '<h4 style="margin:0 0 6px 0;">2. ปาร์ตี้และภารกิจ Co-op</h4>' +
        partyInvHtml + partyBodyHtml +
      '</div>' +
      '<div style="background:#1e293b;border-radius:10px;padding:10px;margin-bottom:10px;">' +
        '<h4 style="margin:0 0 6px 0;">3. ประวัติแชตช่อง: ' + escHtml(getLiveChannelLabel()) + (activeCh === "whisper" && whisperTo ? (" (คุยกับ " + escHtml(whisperTo) + ")") : "") + '</h4>' +
        '<ul id="lw-live-chat-feed" style="margin:4px 0 8px 0;padding-left:20px;max-height:200px;overflow-y:auto;">' + chatFeedHtml + '</ul>' +
        '<button type="button" data-lw-social="repeat_latest_chat" style="min-height:44px;padding:6px 12px;border-radius:8px;background:#475569;color:#fff;border:none;font-weight:700;cursor:pointer;">อ่านข้อความล่าสุดซ้ำ</button>' +
      '</div>' +
      '<div style="background:#1e293b;border-radius:10px;padding:10px;">' +
        '<h4 style="margin:0 0 6px 0;">4. ผู้เล่นออนไลน์ทั้งหมดในโลกเดียวกัน (' + Math.max(1, onlinePlayers.length) + ' คน)</h4>' +
        '<ul style="margin:4px 0;padding-left:0;">' + onlineListHtml + '</ul>' +
      '</div>' +
    '</section>';
  }

  function refreshLiveChatFeedInPlace() {
    if (!modalEl || modalEl.style.display !== "block") return;
    var badge = modalEl.querySelector("#lw-online-count");
    if (badge) badge.textContent = "ออนไลน์สด " + Math.max(1, getUnifiedOnlinePlayers().length) + " คน";
    var feed = modalEl.querySelector("#lw-live-chat-feed");
    if (feed && typeof window !== "undefined" && window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.getChatLog === "function") {
      var activeCh = window.ThaiHistoryAudioMMO.getActiveChannel();
      var rows = window.ThaiHistoryAudioMMO.getChatLog(activeCh) || [];
      feed.innerHTML = rows.length ? rows.slice(-10).map(function (m) {
        return '<li style="margin-bottom:4px;"><strong>' + escHtml(m.alias || "ผู้เล่น") + ':</strong> ' + escHtml(m.text || "") + '</li>';
      }).join("") : '<li style="color:#94a3b8;">ยังไม่มีข้อความในช่องนี้</li>';
    }
  }

  function rerenderKeepSocialFocus(actName, valStr) {
    renderModal();
    if (!modalEl) return;
    var target = null;
    if (actName) {
      var btns = modalEl.querySelectorAll('[data-lw-social="' + actName + '"]');
      for (var i = 0; i < btns.length; i++) {
        if (!valStr || (btns[i].getAttribute("data-val") || "") === valStr) {
          target = btns[i];
          break;
        }
      }
    }
    if (!target) target = modalEl.querySelector("#lw-social-heading") || modalEl.querySelector("#lw-walk-stage");
    if (target && typeof target.focus === "function") {
      try { target.focus(); } catch (_) {}
    }
  }

  function wireModalEvents() {
    if (!modalEl) return;
    var closeBtn = modalEl.querySelector("#lw-close-btn");
    if (closeBtn) closeBtn.onclick = closeWorld;

    modalEl.querySelectorAll("[data-lw-tab]").forEach(function (btn) {
      btn.onclick = function () {
        var nextTab = btn.getAttribute("data-lw-tab");
        state.activeTab = nextTab;
        renderModal();
        var nextBtn = modalEl.querySelector('[data-lw-tab="' + nextTab + '"]');
        if (nextBtn && typeof nextBtn.focus === "function") {
          try { nextBtn.focus(); } catch (_) {}
        }
      };
    });
    modalEl.querySelectorAll("[data-lw-move]").forEach(function (btn) {
      btn.onclick = function () { moveStep(btn.getAttribute("data-lw-move")); };
    });
    modalEl.querySelectorAll("[data-lw-track]").forEach(function (btn) {
      btn.onclick = function () { trackTarget("landmark", btn.getAttribute("data-lw-track")); state.activeTab = "map"; renderModal(); };
    });
    modalEl.querySelectorAll("[data-lw-defend]").forEach(function (btn) {
      btn.onclick = function () { defendSupply(btn.getAttribute("data-lw-defend")); };
    });
    modalEl.querySelectorAll("[data-lw-buy]").forEach(function (btn) {
      btn.onclick = function () { buyItem(btn.getAttribute("data-lw-buy"), 1); };
    });
    modalEl.querySelectorAll("[data-lw-sell]").forEach(function (btn) {
      btn.onclick = function () { sellItem(btn.getAttribute("data-lw-sell"), 1); };
    });
    modalEl.querySelectorAll("[data-lw-use]").forEach(function (btn) {
      btn.onclick = function () { useConsumable(btn.getAttribute("data-lw-use")); };
    });
    modalEl.querySelectorAll("[data-lw-craft]").forEach(function (btn) {
      btn.onclick = function () { craftRecipe(btn.getAttribute("data-lw-craft")); };
    });
    modalEl.querySelectorAll("[data-lw-pet]").forEach(function (btn) {
      btn.onclick = function () { adoptPet(btn.getAttribute("data-lw-pet")); };
    });
    modalEl.querySelectorAll("[data-lw-vehicle]").forEach(function (btn) {
      btn.onclick = function () { buyOrEquipVehicle(btn.getAttribute("data-lw-vehicle")); };
    });
    modalEl.querySelectorAll("[data-lw-city]").forEach(function (btn) {
      btn.onclick = function () { travelToCity(btn.getAttribute("data-lw-city")); };
    });
    modalEl.querySelectorAll("[data-lw-era]").forEach(function (btn) {
      btn.onclick = function () { selectEra(btn.getAttribute("data-lw-era")); };
    });
    modalEl.querySelectorAll("[data-lw-class]").forEach(function (btn) {
      btn.onclick = function () { selectClass(btn.getAttribute("data-lw-class")); };
    });
    modalEl.querySelectorAll("[data-lw-accept-quest]").forEach(function (btn) {
      btn.onclick = function () { acceptNpcQuest(btn.getAttribute("data-lw-accept-quest")); };
    });
    modalEl.querySelectorAll("[data-lw-complete-quest]").forEach(function (btn) {
      btn.onclick = function () { completeNpcQuest(btn.getAttribute("data-lw-complete-quest")); };
    });
    modalEl.querySelectorAll("[data-lw-action]").forEach(function (btn) {
      btn.onclick = function () {
        var act = btn.getAttribute("data-lw-action");
        if (act === "interact_here") interactHere();
        else if (act === "enter_building") enterBuilding();
        else if (act === "exit_building") exitBuilding();
        else if (act === "cycle_stride") cycleStrideMode();
        else if (act === "radar") scanRadar();
        else if (act === "track_nearest") { trackTarget("nearest_item"); state.activeTab = "map"; renderModal(); }
        else if (act === "auto_step") stepTowardTarget();
        else if (act === "read_pos") readPosition();
        else if (act === "log_prev") reviewLog(-1);
        else if (act === "toggle_smooth") toggleSmoothMode();
        else if (act === "claim_festival") claimFestivalGift();
        else if (act === "search_ground") searchGroundForItems();
        else if (act === "pickup_here") pickUpGroundItem();
        else if (act === "fish_cast") castFishingLine(false);
        else if (act === "fish_reel") reelFishingLine();
        else if (act === "fish_tension_up") adjustFishingTension(15);
        else if (act === "fish_tension_down") adjustFishingTension(-18);
        else if (act === "fish_status") getFishingStatus();
        else if (act === "talk_npc") talkToDistrictNpc();
        else if (act === "do_work") doProfessionWork();
        else if (act === "rest_temple") restAtTemple();
        else if (act === "make_merit") makeMeritAtTemple();
        else if (act === "draw_fortune") drawFortuneStick();
        else if (act === "feed_pet") feedPet();
        else if (act === "pet_forage") petForage();
        else if (act === "explore_ruins") exploreRuins();
        else if (act === "open_chest") openMysteryChest();
        else if (act === "open_char_ops") { if (window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.openSystemOpsModal === "function") window.ThaiHistoryCharAndOps.openSystemOpsModal(); }
        else if (act === "open_dh_systems") { if (window.ThaiHistoryDHSystems && typeof window.ThaiHistoryDHSystems.openDHModal === "function") window.ThaiHistoryDHSystems.openDHModal(); }
      };
    });

    modalEl.querySelectorAll("[data-lw-social]").forEach(function (btn) {
      btn.onclick = function () {
        var act = btn.getAttribute("data-lw-social");
        var val = btn.getAttribute("data-val") || "";
        var mmo = (typeof window !== "undefined" && window.ThaiHistoryAudioMMO) ? window.ThaiHistoryAudioMMO : null;
        if (!mmo) { announce("ระบบออนไลน์ยังไม่พร้อมใช้งาน", "polite"); return; }
        if (act === "toggle_chat_sound") {
          if (typeof mmo.toggleChatSound === "function") mmo.toggleChatSound();
          rerenderKeepSocialFocus("toggle_chat_sound", "");
        } else if (act === "toggle_hide_location") {
          if (typeof mmo.toggleHideLocation === "function") mmo.toggleHideLocation();
          rerenderKeepSocialFocus("toggle_hide_location", "");
        } else if (act === "send_friend_input") {
          var fi = modalEl.querySelector("#lw-friend-req-input");
          var nameVal = fi ? String(fi.value || "").trim() : "";
          if (fi) fi.value = "";
          Promise.resolve(mmo.sendFriendRequest(nameVal)).then(function () { rerenderKeepSocialFocus("send_friend_input", ""); });
        } else if (act === "send_friend_req") {
          Promise.resolve(mmo.sendFriendRequest(val)).then(function () { rerenderKeepSocialFocus("send_friend_req", val); });
        } else if (act === "greet_player") {
          if (typeof mmo.greetPlayer === "function") Promise.resolve(mmo.greetPlayer(val));
        } else if (act === "challenge_duel") {
          if (typeof mmo.challengePlayerToDuel === "function") Promise.resolve(mmo.challengePlayerToDuel(val));
        } else if (act === "accept_friend") {
          Promise.resolve(mmo.acceptFriendRequest(val)).then(function () { rerenderKeepSocialFocus("accept_friend", ""); });
        } else if (act === "decline_friend") {
          Promise.resolve(mmo.declineFriendRequest(val)).then(function () { rerenderKeepSocialFocus("decline_friend", ""); });
        } else if (act === "travel_friend") {
          var travelRes = mmo.travelToFriend(val);
          if (travelRes && travelRes.ok) {
            state.activeTab = "map";
            renderModal();
            var stg = modalEl.querySelector("#lw-walk-stage");
            if (stg && typeof stg.focus === "function") { try { stg.focus(); } catch (_) {} }
          }
        } else if (act === "invite_meet") {
          mmo.inviteFriendToMeet(val);
        } else if (act === "accept_meet") {
          Promise.resolve(mmo.acceptMeetInvite(val)).then(function () {
            state.activeTab = "map";
            renderModal();
            var stgM = modalEl.querySelector("#lw-walk-stage");
            if (stgM && typeof stgM.focus === "function") { try { stgM.focus(); } catch (_) {} }
          });
        } else if (act === "invite_party") {
          Promise.resolve(mmo.inviteFriendToParty(val)).then(function () { rerenderKeepSocialFocus("invite_party", val); });
        } else if (act === "accept_party") {
          Promise.resolve(mmo.acceptPartyInvite(val)).then(function () { rerenderKeepSocialFocus("open_party_detective", ""); });
        } else if (act === "decline_party") {
          Promise.resolve(mmo.declinePartyInvite(val)).then(function () { rerenderKeepSocialFocus("create_party", ""); });
        } else if (act === "create_party") {
          Promise.resolve(mmo.createBossParty("ปาร์ตี้" + getCity().name)).then(function () { rerenderKeepSocialFocus("open_party_detective", ""); });
        } else if (act === "leave_party") {
          Promise.resolve(mmo.leaveBossParty()).then(function () { rerenderKeepSocialFocus("create_party", ""); });
        } else if (act === "open_party_detective") {
          Promise.resolve(mmo.openPartyCoopDetective());
        } else if (act === "whisper_friend") {
          if (typeof mmo.setWhisperTarget === "function") mmo.setWhisperTarget(val);
          cycleChatChannel("whisper");
          var ciW = modalEl.querySelector("#lw-unified-cmd-input");
          if (ciW) { ciW.focus(); ciW.placeholder = "พิมพ์ข้อความส่วนตัวถึง " + val + "..."; }
          announce("พร้อมส่งข้อความส่วนตัวถึง " + val, "polite");
        } else if (act === "repeat_latest_chat") {
          if (typeof mmo.repeatLatestChatMessage === "function") mmo.repeatLatestChatMessage();
        }
      };
    });
  }



  function updateWalkHudOnly(spokenText) {
    try {
      if (modalEl && typeof window !== "undefined" && window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.renderVisualMapCanvas === "function") {
        var cvLive = modalEl.querySelector("#lw-sighted-map-canvas");
        if (cvLive && window.ThaiHistoryGeoExplorer.getState().visualMapEnabled) {
          window.ThaiHistoryGeoExplorer.renderVisualMapCanvas(cvLive, { posX: state.posX, posY: state.posY, mapSize: getCurrentMapSize() }, getCityLandmarks());
        }
      }
    } catch (_) {}
    if (!modalEl || modalEl.style.display !== "block") return;
    var sz = getCurrentMapSize();
    var terrain = getTerrainAt(state.posX, state.posY);
    var curLm = getDistrictAt(state.posX, state.posY, 2);
    var posEl = modalEl.querySelector("#lw-pos-line");
    if (posEl) {
      posEl.textContent = "ตำแหน่ง: พิกัด (" + state.posX + ", " + state.posY + ") จาก " + sz + "x" + sz + " ก้าว | " + (state.indoorRoom ? "อยู่ในอาคาร" + getDistrict(state.indoorRoom).name : (curLm ? "หน้า" + curLm.name : getTerrainLabel(terrain)));
    }
    if (spokenText) {
      var liveEl = modalEl.querySelector("#lw-live-region");
      if (liveEl) liveEl.textContent = spokenText;
    }
  }

  function setBackgroundInert(isOpen) {
    if (typeof window !== "undefined" && window.ThaiHistoryModalInert && modalEl) {
      if (isOpen) window.ThaiHistoryModalInert.acquire(modalEl);
      else window.ThaiHistoryModalInert.release(modalEl);
      if (window.ThaiHistoryUD && typeof window.ThaiHistoryUD.refreshTouchBarVisibility === "function") {
        window.ThaiHistoryUD.refreshTouchBarVisibility();
      }
      return;
    }
    if (typeof document === "undefined" || !document.body) return;
    var children = Array.prototype.slice.call(document.body.children || []);
    for (var i = 0; i < children.length; i++) {
      var node = children[i];
      if (!node || node === modalEl) continue;
      if (node.id === "th-audio-mmo-menu" || node.id === "v34-academy-drawer" || node.id === "th-live-captions" || node.id === "th-touch-control-bar" || node.id === "th-char-creator-modal" || node.id === "th-sys-ops-modal" || node.id === "th-dh-modal" || node.id === "th-rpg-core-modal" || node.id === "th-geo-modal" || node.id === "th-wisdom-modal" || node.id === "sv-modal" || node.id === "th-a11y-suite-modal" || node.id === "th-accessible-dialog" || node.id === "th-maintenance-overlay" || node.id === "th-hist-depth-modal") continue;
      if (node.getAttribute && (node.getAttribute("aria-live") || node.id === "sr-live" || node.id === "sr-live-assertive" || node.id === "sr-live-region" || node.id === "a11y-live-polite" || node.id === "a11y-live-assertive")) continue;
      if (isOpen) {
        if (node.getAttribute("aria-hidden") !== "true") {
          node.setAttribute("data-lw-bg-hidden", "1");
          node.setAttribute("aria-hidden", "true");
        }
        try { node.inert = true; } catch (_) {}
      } else {
        if (node.getAttribute("data-lw-bg-hidden") === "1") {
          node.removeAttribute("aria-hidden");
          node.removeAttribute("data-lw-bg-hidden");
        }
        try { node.inert = false; } catch (_) {}
      }
    }
  }

  function setStartingEraCity(eraId, cityId, bonusGold, bonusItem, bonusQty) {
    var targetEra = ERAS.find(function (e) { return e.id === eraId; }) || ERAS[0];
    var targetCity = targetEra.cities.find(function (c) { return c.id === cityId; }) || targetEra.cities[0];
    state.eraId = targetEra.id;
    state.cityId = targetCity.id;
    var mid = Math.floor((targetCity.mapSize || 140) / 2);
    state.posX = mid;
    state.posY = mid;
    state.indoorRoom = null;
    state.activeTab = "map";
    state.defense.active = false;
    if (typeof bonusGold === "number" && isFinite(bonusGold) && bonusGold > 0) {
      state.gold = (Number(state.gold) || 120) + bonusGold;
    }
    if (bonusItem && bonusQty > 0) {
      if (!state.inventory || typeof state.inventory !== "object") state.inventory = {};
      state.inventory[bonusItem] = (Number(state.inventory[bonusItem]) || 0) + Number(bonusQty);
    }
    state.lastLog = "เริ่มต้นการเดินทางใน" + targetCity.name + " (" + targetEra.name + ") พิกัด (" + state.posX + ", " + state.posY + ") กดลูกศรขึ้น ลง ซ้าย ขวา เพื่อออกเดินได้ทันทีครับ";
    saveState();
    publishWorldState("city", "start");
    if (modalEl && modalEl.style.display === "block") renderModal();
    return { ok: true, eraId: state.eraId, cityId: state.cityId, posX: state.posX, posY: state.posY, gold: state.gold };
  }

  function reloadState() {
    loadState();
    if (modalEl && modalEl.style.display === "block") renderModal();
    return state;
  }

  function openWorld() {
    ensureModal();
    if (!modalEl) return;
    state.activeTab = "map";
    modalEl.style.display = "block";
    setBackgroundInert(true);
    publishWorldState("city", "walking");
    renderModal();
    var stage = modalEl.querySelector("#lw-walk-stage") || modalEl.querySelector("#lw-title");
    if (stage && typeof stage.focus === "function") {
      try { stage.focus(); } catch (_) {}
    }
    try {
      if (window.THRealAudio && typeof window.THRealAudio.preloadCoreBank === "function") window.THRealAudio.preloadCoreBank();
      if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("online", 0.55);
      syncLiveAmbience();
    } catch (_) {}
    try { if (window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.checkMaintenanceGate === "function") window.ThaiHistoryRPG.checkMaintenanceGate(); } catch (_) {}
    startLiveOnlineSync();
    try { if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.startRealtime(); } catch (_) {}
    var e = getEra();
    var c = getCity();
    var auth = getLiveAuth();
    var allOnline = getUnifiedOnlinePlayers();
    var sameCityPlayers = allOnline.filter(function (p) { return p.uid !== auth.uid && !p.locationHidden && p.cityId === state.cityId; });
    var lms = getCityLandmarks().slice(0, 3).map(function (lm) { return lm.name; }).filter(Boolean);
    var roomTxt = state.indoorRoom ? (" ภายใน" + getDistrict(state.indoorRoom).name) : "";
    var arrivalSummary = "เข้าสู่โลกออนไลน์ " + e.name + " เมือง" + c.name + roomTxt +
      " พิกัด (" + state.posX + ", " + state.posY + ")" +
      " | ผู้เล่นในเมืองนี้ " + sameCityPlayers.length + " คน (ออนไลน์ทั้งหมด " + Math.max(1, allOnline.length) + " คน)" +
      (lms.length ? (" | จุดสำคัญใกล้เคียง: " + lms.join(", ")) : "") +
      " | กดลูกศรเพื่อเดิน กด W ดูคนออนไลน์ หรือกด F2 เปิดเมนู";
    announce(arrivalSummary, "polite");
    updateWalkHudOnly(arrivalSummary);
  }

  function openWorldTab(tabName) {
    openWorld();
    var allowed = { map: 1, nav: 1, bag: 1, quests: 1, social: 1, book: 1, era: 1 };
    if (tabName && allowed[tabName]) {
      state.activeTab = tabName;
      renderModal();
    }
  }

  function selectEraAndCity(eraId, cityId) {
    var targetEra = ERAS.find(function (e) { return e.id === eraId; }) || ERAS[0];
    var targetCity = targetEra.cities.find(function (c) { return c.id === cityId; }) || targetEra.cities[0];
    state.eraId = targetEra.id;
    state.cityId = targetCity.id;
    var mid = Math.floor((targetCity.mapSize || 140) / 2);
    state.posX = mid;
    state.posY = mid;
    state.indoorRoom = null;
    state.defense.active = false;
    spawnCityGroundItems();
    state.lastLog = "เดินทางมาถึง" + targetCity.name + " (" + targetEra.name + ") พิกัด (" + state.posX + ", " + state.posY + ") เรียบร้อยแล้วครับ";
    saveState();
    publishWorldState("city", "travel");
    syncVpsZoneNow();
    if (modalEl && modalEl.style.display === "block") renderModal();
    announce(state.lastLog, "polite");
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.refreshNow === "function") {
        window.ThaiHistoryVisualStage.refreshNow();
      }
    } catch (_) {}
    return { ok: true, eraId: state.eraId, cityId: state.cityId, cityName: targetCity.name, eraName: targetEra.name };
  }

  function closeWorld() {
    stopLiveOnlineSync();
    var postHubEl = (typeof document !== "undefined") ? document.getElementById("post-login-hub") : null;
    var stayingLoggedIn = !!(postHubEl && !postHubEl.hasAttribute("hidden") && !postHubEl.classList.contains("hidden"));
    if (!stayingLoggedIn) {
      try { if (typeof window !== "undefined" && window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.stopRealtime(); } catch (_) {}
    }
    cancelFishing();
    try { if (window.THRealAudio && typeof window.THRealAudio.stopAllAmbience === "function") window.THRealAudio.stopAllAmbience(); } catch (_) {}
    if (modalEl) modalEl.style.display = "none";
    setBackgroundInert(false);
    var mainBtn = (typeof document !== "undefined") ? (document.getElementById("btn-open-living-world") || document.getElementById("post-login-heading")) : null;
    if (mainBtn && typeof mainBtn.focus === "function") {
      try { mainBtn.focus(); } catch (_) {}
    }
    announce("กลับสู่หน้าเมืองออนไลน์หลักแล้วครับ", "polite");
  }

  function handleKeydown(ev) {
    if (!ev) return;
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || "").toLowerCase() === "j") {
      ev.preventDefault();
      if (modalEl && modalEl.style.display === "block") closeWorld();
      else openWorld();
      return;
    }
    if (!modalEl || modalEl.style.display !== "block") return;
    var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    var isVisibleEl = function (el) {
      if (!el) return false;
      if (el.hidden || (el.classList && el.classList.contains("hidden"))) return false;
      return el.style.display !== "none";
    };
    var inlinePanel = modalEl ? modalEl.querySelector("#lw-inline-cockpit-panel") : null;
    var geoPanel = typeof document !== "undefined" ? document.getElementById("th-geo-modal") : null;
    var rpgModal = typeof document !== "undefined" ? (document.getElementById("th-rpg-core-modal") || document.getElementById("th-rpg-modal")) : null;
    var wisModal = typeof document !== "undefined" ? document.getElementById("th-wisdom-modal") : null;
    var survModal = typeof document !== "undefined" ? document.getElementById("sv-modal") : null;
    var dhModal = typeof document !== "undefined" ? document.getElementById("th-dh-modal") : null;
    var sysOpsModal = typeof document !== "undefined" ? document.getElementById("th-sys-ops-modal") : null;
    var charModal = typeof document !== "undefined" ? document.getElementById("th-char-creator-modal") : null;
    var a11yModal = typeof document !== "undefined" ? document.getElementById("th-a11y-suite-modal") : null;
    var accDlg = typeof document !== "undefined" ? document.getElementById("th-accessible-dialog") : null;
    var audioMenuEl = typeof document !== "undefined" ? document.getElementById("th-audio-mmo-menu") : null;
    var v34DrawerEl = typeof document !== "undefined" ? document.getElementById("v34-academy-drawer") : null;
    var homesteadEl = typeof document !== "undefined" ? document.getElementById("th-homestead-farm-modal") : null;
    var staffPubEl = typeof document !== "undefined" ? document.getElementById("th-staff-public-modal") : null;
    var fishingEl = typeof document !== "undefined" ? document.getElementById("th-fishing-modal") : null;
    var onlineRpgEl = typeof document !== "undefined" ? document.getElementById("th-online-rpg-modal") : null;
    var subPanelOpen = (inlinePanel && inlinePanel.style.display !== "none" && inlinePanel.innerHTML.trim().length > 0) ||
                       isVisibleEl(audioMenuEl) || isVisibleEl(v34DrawerEl) || isVisibleEl(homesteadEl) || isVisibleEl(staffPubEl) ||
                       isVisibleEl(fishingEl) || isVisibleEl(onlineRpgEl) || isVisibleEl(geoPanel) || isVisibleEl(rpgModal) || isVisibleEl(wisModal) ||
                       isVisibleEl(survModal) || isVisibleEl(dhModal) || isVisibleEl(sysOpsModal) ||
                       isVisibleEl(charModal) || isVisibleEl(a11yModal) || isVisibleEl(accDlg);
    if (ev.key === "Control" && !ev.altKey && !ev.shiftKey && !ev.metaKey) {
      try { if (typeof window !== "undefined" && window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") window.speechSynthesis.cancel(); } catch (_) {}
      try { if (typeof window !== "undefined" && window.ThaiHistoryV34AudioStudio && typeof window.ThaiHistoryV34AudioStudio.stopNpcSpeech === "function") window.ThaiHistoryV34AudioStudio.stopNpcSpeech(); } catch (_) {}
      return;
    }
    if (ev.key === "Enter" && ev.target && ev.target.getAttribute) {
      var bagItemId = ev.target.getAttribute("data-lw-bag-item") || ev.target.getAttribute("data-lw-use") || ev.target.getAttribute("data-lw-inspect");
      if (bagItemId) {
        ev.preventDefault();
        if (ev.shiftKey) { inspectItem(bagItemId); }
        else { smartUseItem(bagItemId); renderModal(); }
        return;
      }
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      if (typeof window !== "undefined" && window.__thEscConsumedAt && (Date.now() - window.__thEscConsumedAt) < 120) {
        var stgGuard = modalEl ? modalEl.querySelector("#lw-walk-stage") : null;
        if (stgGuard) { try { stgGuard.focus(); } catch (_) {} }
        return;
      }
      if (subPanelOpen) {
        if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
        try { if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.closeDrawer === "function") window.ThaiHistoryV34Academy.closeDrawer(); } catch (_) {}
        try { if (window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.closeRpgModal === "function") window.ThaiHistoryRPG.closeRpgModal(); } catch (_) {}
        try { if (window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.closeGeoPanel === "function") window.ThaiHistoryGeoExplorer.closeGeoPanel(); } catch (_) {}
        try { if (window.ThaiHistoryNpcWisdom && typeof window.ThaiHistoryNpcWisdom.closePanel === "function") window.ThaiHistoryNpcWisdom.closePanel(); } catch (_) {}
        try { if (window.ThaiHistoryLivingSurvival && typeof window.ThaiHistoryLivingSurvival.closeModal === "function") window.ThaiHistoryLivingSurvival.closeModal(); } catch (_) {}
        try { if (window.ThaiHistoryDHSystems && typeof window.ThaiHistoryDHSystems.closeModal === "function") window.ThaiHistoryDHSystems.closeModal(); } catch (_) {}
        try { if (window.ThaiHistoryCharAndOps && typeof window.ThaiHistoryCharAndOps.closeAllModals === "function") window.ThaiHistoryCharAndOps.closeAllModals(); } catch (_) {}
        if (dhModal && dhModal.parentNode) try { dhModal.parentNode.removeChild(dhModal); } catch (_) {}
        if (sysOpsModal && sysOpsModal.parentNode) try { sysOpsModal.parentNode.removeChild(sysOpsModal); } catch (_) {}
        if (charModal && charModal.parentNode) try { charModal.parentNode.removeChild(charModal); } catch (_) {}
        if (survModal) survModal.style.display = "none";
        if (inlinePanel) inlinePanel.style.display = "none";
        var stgEsc = modalEl ? modalEl.querySelector("#lw-walk-stage") : null;
        if (stgEsc) { try { stgEsc.focus(); } catch (_) {} }
        return;
      }
      if (state.activeTab !== "map") {
        if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
        state.activeTab = "map";
        renderModal();
        var stgTab = modalEl ? modalEl.querySelector("#lw-walk-stage") : null;
        if (stgTab) { try { stgTab.focus(); } catch (_) {} }
        return;
      }
      if (state.indoorRoom) {
        if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
        exitBuilding();
        var stgOut = modalEl ? modalEl.querySelector("#lw-walk-stage") : null;
        if (stgOut) { try { stgOut.focus(); } catch (_) {} }
        return;
      }
      if (ev.shiftKey) {
        closeWorld();
        return;
      }
      var stgStay = modalEl ? modalEl.querySelector("#lw-walk-stage") : null;
      if (stgStay && document.activeElement !== stgStay) {
        try { stgStay.focus(); } catch (_) {}
      } else {
        announce("อยู่บนแผนที่แล้ว กด Shift+Esc หากต้องการออกจากโลกออนไลน์", "polite");
      }
      return;
    }
    if (subPanelOpen) return;
    if (ev.key === "Backspace" && state.indoorRoom) { ev.preventDefault(); exitBuilding(); return; }

    var k = (typeof window !== "undefined" && window.ThaiHistoryPlatform && typeof window.ThaiHistoryPlatform.normalizeKey === "function") ? window.ThaiHistoryPlatform.normalizeKey(ev) : String(ev.key || "").toLowerCase();

    if (ev.key === "Control" && !ev.altKey && !ev.metaKey && !ev.shiftKey) {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.stopSpeechNow === "function") {
        window.ThaiHistoryAudioMMO.stopSpeechNow();
      } else if (typeof window.speechSynthesis !== "undefined") {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      return;
    }

    if (state.defense.active) {
      if (ev.key === "ArrowLeft") { ev.preventDefault(); defendSupply("left"); return; }
      if (ev.key === "ArrowUp") { ev.preventDefault(); defendSupply("center"); return; }
      if (ev.key === "ArrowRight") { ev.preventDefault(); defendSupply("right"); return; }
      return;
    }

    if (state.fishing.phase === "battling") {
      if (k === "r") { ev.preventDefault(); reelFishingLine(); return; }
      if (ev.key === "ArrowUp") { ev.preventDefault(); adjustFishingTension(15); return; }
      if (ev.key === "ArrowDown") { ev.preventDefault(); adjustFishingTension(-18); return; }
      if (k === "s") { ev.preventDefault(); getFishingStatus(); return; }
      return;
    }

    if (ev.key === "F9") { ev.preventDefault(); cycleStrideMode(); return; }
    if (ev.shiftKey && k === "l") { ev.preventDefault(); toggleSmoothMode(); return; }
    if (ev.shiftKey && k === "a") { ev.preventDefault(); trackTarget("nearest_item"); return; }
    if (ev.shiftKey && k === "n") { ev.preventDefault(); stepTowardTarget(); return; }
    if (ev.key === "F2") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.openAudioMenu(); return; }
    if (ev.key === "F6" || (ev.shiftKey && (ev.key === "<" || ev.key === ">" || ev.key === "," || ev.key === "." || ev.key === "PageUp" || ev.key === "PageDown"))) {
      ev.preventDefault();
      if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.switchHistoryCategory((ev.key === "<" || ev.key === "," || ev.key === "PageUp") ? -1 : 1);
      return;
    }
    if (ev.shiftKey && k === "y") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.copyCurrentHistory(); return; }
    if (ev.key === "PageUp" || k === "[" || k === "," || ev.key === ",") {
      ev.preventDefault();
      if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("menu_tick", { volume: 0.4 });
      if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.stepHistory(-1); else reviewLog(-1);
      return;
    }
    if (ev.key === "PageDown" || k === "]" || k === "." || ev.key === ".") {
      ev.preventDefault();
      if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("menu_tick", { volume: 0.4 });
      if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.stepHistory(1); else reviewLog(1);
      return;
    }
    if (k === "j" && !ev.altKey) { ev.preventDefault(); cycleNearbyTargetStereo(); return; }
    if (k === "z") { ev.preventDefault(); pingLockedBeacon(); return; }
    if (ev.shiftKey && k === "w") { ev.preventDefault(); announceWhosOnline(); return; }
    if (ev.shiftKey && k === "c") { ev.preventDefault(); cycleChatChannel(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.setChannel(liveOnline.activeChannel); return; }
    if (ev.shiftKey && k === "b") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.strikeWorldBoss(); else announceWorldBossAndOnline(); return; }
    if (ev.shiftKey && k === "e") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.openRoyalEconomyMenu(); return; }
    if (ev.shiftKey && k === "r") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.repeatLastSpoken(); return; }
    if (ev.shiftKey && k === "v") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.toggleSpeechMode(); return; }
    if (ev.shiftKey && k === "t") { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.toggleVeteranBriefMode(); return; }
    if (!ev.ctrlKey && !ev.altKey && (k === "-" || ev.key === "-" || ev.key === "_")) { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.adjustMasterVolume(-0.1); return; }
    if (!ev.ctrlKey && !ev.altKey && (k === "=" || ev.key === "=" || ev.key === "+")) { ev.preventDefault(); if (window.ThaiHistoryAudioMMO) window.ThaiHistoryAudioMMO.adjustMasterVolume(0.1); return; }

    // Unified Dark Horizon / STW-aligned keymap (100% matching Main Live Stage in game_online.js)
    if (ev.key === "?" || k === "?" || (ev.code === "Slash" && ev.shiftKey)) {
      ev.preventDefault();
      announce("คีย์ลัดหลัก: ปุ่มลูกศรเดิน 4 ทิศ (Shift ค้างวิ่ง), F ล่าศัตรู, E เก็บของหรือขุดแร่, เลข 1 ถึง 5 สกิลและยา, A โต้ตอบ, Backspace ออกอาคาร, S สแกนรอบตัว, L สำรวจรอบจุดยืน, B ตรวจความหิวและแรงกาย, J วนล็อกเป้า 3 มิติ, Z ส่งเสียงเป้า, V เปิดปิดเสียงนำทางอัตโนมัติ, H สถานะ, C พิกัด, D หรือ I กระเป๋า (Shift+Enter ฟังคำอธิบายไอเทม), W คนออนไลน์, R ทวนเหตุการณ์ล่าสุด, T เวลาและอากาศ, K คลังความรู้ 5 สาระ, N ข่าวบ้านเมือง, G หลบสกิลบอสโลก, F2 เมนูหลัก v34 แบบ 8 หมวด (หรือกด M), ทับ (/) แชต, Control หยุดเสียงพูดทันที, ลบและบวกปรับเสียง, Shift+G ระบบเสริม, Esc กลับแผนที่, Shift+Esc ออก", "assertive");
      return;
    }
    if ((ev.key === "/" || k === "/" || ev.code === "Slash") && !ev.shiftKey) {
      ev.preventDefault();
      var ciEl = modalEl ? modalEl.querySelector("#lw-unified-cmd-input") : null;
      if (ciEl) {
        ciEl.focus();
        if (!ciEl.value) ciEl.value = "/";
        announce("แชต", "polite");
      }
      return;
    }
    if (/^[1-5]$/.test(k) && !ev.shiftKey && !ev.altKey) {
      ev.preventDefault();
      var skRes = useCombatSkill(Number(k));
      if (skRes && skRes.message) updateWalkHudOnly(skRes.message);
      return;
    }
    if (k === "f" && !ev.shiftKey) {
      ev.preventDefault();
      var huntRes = huntOrAttackNearest(1);
      if (huntRes && huntRes.message) updateWalkHudOnly(huntRes.message);
      return;
    }
    if (k === "e" && !ev.shiftKey) {
      ev.preventDefault();
      var gathRes = gatherResourceHere();
      if (gathRes && gathRes.message) updateWalkHudOnly(gathRes.message);
      return;
    }
    if (k === "r" && !ev.shiftKey) {
      ev.preventDefault();
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.repeatLastSpoken === "function") {
        window.ThaiHistoryAudioMMO.repeatLastSpoken();
      } else {
        announce(state.lastLog || "ยังไม่มีเหตุการณ์ล่าสุด", "polite");
      }
      return;
    }
    if (k === "m" && !ev.shiftKey) {
      ev.preventDefault();
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.openAudioMenu === "function") {
        window.ThaiHistoryAudioMMO.openAudioMenu();
      }
      return;
    }
    if (k === "h") { ev.preventDefault(); readQuickStatus(); return; }
    if (k === "c") { ev.preventDefault(); readPosition(); return; }
    if (k === "l" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) { ev.preventDefault(); lookAroundHere(); return; }
    if (k === "b" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) { ev.preventDefault(); readSurvivalNeeds(); return; }
    if (k === "v" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) { ev.preventDefault(); toggleAutoBeacon(); return; }
    if (k === "i") { ev.preventDefault(); state.activeTab = "bag"; renderModal(); var hBag = modalEl.querySelector("section h3"); if (hBag) { hBag.setAttribute("tabindex", "-1"); try { hBag.focus(); } catch (_) {} } announce("กระเป๋า", "polite"); return; }
    if (k === "g" && ev.shiftKey) { ev.preventDefault(); if (window.ThaiHistoryDHSystems && typeof window.ThaiHistoryDHSystems.openDHModal === "function") window.ThaiHistoryDHSystems.openDHModal(); return; }
    if (k === "k" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      ev.preventDefault();
      if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.openEncyclopediaModal === "function") {
        window.ThaiHistoryCultureHeritage.openEncyclopediaModal("encyclopedia");
      }
      return;
    }
    if (k === "t" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      ev.preventDefault();
      if (window.ThaiHistoryWorldTime && typeof window.ThaiHistoryWorldTime.announceFullReport === "function") {
        window.ThaiHistoryWorldTime.announceFullReport();
      }
      return;
    }
    if (k === "n" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      ev.preventDefault();
      if (window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.announceTownCrierNews === "function") {
        window.ThaiHistoryCultureHeritage.announceTownCrierNews({ manual: true });
      }
      return;
    }

    // Reassigned W / A / S / D to non-walking RPG/MMO actions (Arrow keys ONLY for walking!)
    if (!ev.ctrlKey && !ev.altKey && !ev.metaKey && !ev.shiftKey) {
      if (k === "w") { ev.preventDefault(); announceWhosOnline(); return; }
      if (k === "a") { ev.preventDefault(); interactHere(); return; }
      if (k === "s") { ev.preventDefault(); scanRadar(); return; }
      if (k === "d") {
        ev.preventDefault();
        state.activeTab = "bag";
        renderModal();
        var bagH = modalEl ? modalEl.querySelector("section h3") : null;
        if (bagH) { bagH.setAttribute("tabindex", "-1"); try { bagH.focus(); } catch (_) {} }
        announce("เปิดกระเป๋าไอเทมแล้ว เลือกไอเทมแล้วกด Shift+Enter เพื่อฟังคำอธิบายว่าใช้ทำอะไร หรือกด Enter เพื่อใช้ไอเทมทันที", "polite");
        return;
      }
      if (k === "g") {
        ev.preventDefault();
        if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.dodgeWorldBoss === "function") {
          window.ThaiHistoryAudioMMO.dodgeWorldBoss();
        }
        return;
      }
    }

    // Arrow-keys-ONLY walking: ArrowUp=เดินหน้า, ArrowDown=ถอยหลัง, ArrowLeft=ซ้าย, ArrowRight=ขวา (BGT/NVGT steady key-hold cadence)
    var isWalkKey = (ev.key === "ArrowUp" || ev.key === "ArrowDown" || ev.key === "ArrowLeft" || ev.key === "ArrowRight");
    if (isWalkKey) {
      ev.preventDefault();
      var nowWalk = Date.now();
      var minWalkGap = ev.shiftKey ? 110 : 180;
      if (ev.repeat && (nowWalk - liveOnline.lastWalkTs) < minWalkGap) return;
      if (ev.repeat && lwHeldWalk.key === ev.key && lwHeldWalk.timer) return;
      liveOnline.lastWalkTs = nowWalk;
      var runSteps = ev.shiftKey ? 5 : undefined;
      state.activeTab = "map";
      var dirNow = ev.key === "ArrowUp" ? "north" : (ev.key === "ArrowDown" ? "south" : (ev.key === "ArrowLeft" ? "west" : "east"));
      lwHeldWalk.key = ev.key;
      lwHeldWalk.dir = dirNow;
      lwHeldWalk.shift = !!ev.shiftKey;
      if (ev.key === "ArrowUp") moveStep("north", runSteps);
      else if (ev.key === "ArrowDown") moveStep("south", runSteps);
      else if (ev.key === "ArrowLeft") moveStep("west", runSteps);
      else if (ev.key === "ArrowRight") moveStep("east", runSteps);
      startLwHeldWalkLoop();
      return;
    }
    if (state.activeTab === "map") {
      if ((ev.key === " " || ev.key === "Enter") && tag !== "BUTTON") { ev.preventDefault(); interactHere(); return; }
    }
  }

  var lwHeldWalk = { key: "", dir: "", shift: false, timer: null };
  function stopLwHeldWalkLoop() {
    lwHeldWalk.key = "";
    lwHeldWalk.dir = "";
    lwHeldWalk.shift = false;
    if (lwHeldWalk.timer) {
      clearTimeout(lwHeldWalk.timer);
      lwHeldWalk.timer = null;
    }
  }
  function startLwHeldWalkLoop() {
    if (lwHeldWalk.timer) {
      clearTimeout(lwHeldWalk.timer);
      lwHeldWalk.timer = null;
    }
    if (!lwHeldWalk.dir) return;
    var gap = lwHeldWalk.shift ? 115 : 195;
    lwHeldWalk.timer = setTimeout(function () {
      lwHeldWalk.timer = null;
      if (!lwHeldWalk.dir || !modalEl || modalEl.style.display !== "block" || (typeof document !== "undefined" && document.hidden)) {
        stopLwHeldWalkLoop();
        return;
      }
      liveOnline.lastWalkTs = Date.now();
      moveStep(lwHeldWalk.dir, lwHeldWalk.shift ? 5 : undefined);
      startLwHeldWalkLoop();
    }, gap);
  }
  function handleKeyup(ev) {
    if (!ev) return;
    if (ev.key === "Shift") { lwHeldWalk.shift = false; return; }
    if (ev.key && ev.key === lwHeldWalk.key) stopLwHeldWalkLoop();
  }

  function injectEntryButton() {
    if (typeof document === "undefined") return;
    var existingBtn = document.getElementById("btn-open-living-world");
    if (existingBtn) { existingBtn.onclick = openWorld; return; }
    var target = document.getElementById("hub-quick-action-bar") || document.getElementById("main-menu-root") || document.body;
    if (!target) return;
    var btn = document.createElement("button");
    btn.id = "btn-open-living-world";
    btn.type = "button";
    btn.className = "btn";
    btn.setAttribute("aria-label", "เปิดโลกมีชีวิต เมืองขนาดจริง 100 ถึง 400 ก้าว 8 ยุค 32 เมือง คีย์ลัด Alt+J");
    btn.textContent = "โลกมีชีวิต 8 ยุค เมืองขนาดจริง (Alt+J)";
    btn.onclick = openWorld;
    target.appendChild(btn);
  }

  var _lwSubscribed = false;
  function initLivingWorld() {
    loadState();
    if (typeof state.hp !== "number" || isNaN(state.hp)) state.hp = 100;
    if (typeof state.maxHp !== "number" || isNaN(state.maxHp)) state.maxHp = 100;
    ensureFieldEnemies(false);
    publishWorldState("init", "idle");
    ensureWorldSubscriptions();
    if (typeof document !== "undefined") {
      injectEntryButton();
      if (typeof document.addEventListener === "function") {
        document.addEventListener("keydown", handleKeydown);
        document.addEventListener("keyup", handleKeyup);
        document.addEventListener("visibilitychange", function () { if (document.hidden) stopLwHeldWalkLoop(); });
      }
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("blur", stopLwHeldWalkLoop);
    }
  }


  function getItemFullDescription(itemId) {
    var it = ITEMS[itemId];
    if (!it) return "ไม่พบข้อมูลไอเทมนี้ในกระเป๋า";
    var parts = [it.name + ": " + (it.desc || "ไอเทมประวัติศาสตร์ไทย")];
    if (it.energyRestore) parts.push("ใช้ฟื้นฟูแรงกาย +" + it.energyRestore);
    if (it.hungerRestore) parts.push("ใช้ลดความหิว +" + it.hungerRestore);
    if (it.cat === "fishing") parts.push("ใช้เป็นอุปกรณ์ตกปลา (ความทนทาน " + (it.durability || 14) + ")");
    else if (it.cat === "bait") parts.push("ใช้เป็นเหยื่อตกปลาในแม่น้ำ");
    else if (it.cat === "material") parts.push("ใช้เป็นวัตถุดิบปรุงอาหาร ตีอาวุธ หรือส่งมอบภารกิจ");
    else if (it.cat === "relic") parts.push("โบราณวัตถุหายาก เก็บสะสมหรือขายได้ราคาสูง");
    if (it.sell) parts.push("ราคาขาย " + it.sell + " เหรียญ");
    return parts.join(" | ");
  }

  function inspectItem(itemId) {
    var qty = getItemCount(itemId);
    var desc = getItemFullDescription(itemId);
    var foodLore = "";
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.onFoodInspectOrConsume === "function") {
        var fd = window.ThaiHistoryCultureHeritage.onFoodInspectOrConsume(itemId, "inspect");
        if (fd && fd.ok && fd.loreText) foodLore = " | " + fd.loreText;
      }
    } catch (_) {}
    var msg = (qty > 0 ? ("มีจำนวน " + qty + " ชิ้น - ") : "") + desc + foodLore;
    try { if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("item_inspect", { volume: 0.8 }); } catch (_) {}
    announce(msg, "assertive");
    return { ok: !!ITEMS[itemId], itemId: itemId, qty: qty, description: msg };
  }

  function smartUseItem(itemId) {
    var it = ITEMS[itemId];
    if (!it || getItemCount(itemId) <= 0) {
      announce("ไม่มีไอเทมนี้ในกระเป๋าครับ", "assertive");
      return { ok: false, message: "ไม่มีไอเทม" };
    }
    try { if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("item_use", { volume: 0.8 }); } catch (_) {}
    if (itemId === "mystery_chest") return openMysteryChest();
    if (it.energyRestore || it.hungerRestore || it.curesWeather) return useConsumable(itemId);
    var info = it.name + " ไม่ใช่ของกินโดยตรง: " + getItemFullDescription(itemId);
    announce(info, "polite");
    return { ok: true, usedAsInfo: true, message: info };
  }

  var api = {
    getItemFullDescription: getItemFullDescription,
    inspectItem: inspectItem,
    smartUseItem: smartUseItem,
    version: MODULE_VERSION,
    STORAGE_KEY: STORAGE_KEY,
    ERAS: ERAS,
    DISTRICTS: DISTRICTS,
    FESTIVALS: FESTIVALS,
    STRIDE_MODES: STRIDE_MODES,
    CLASSES: CLASSES,
    ITEMS: ITEMS,
    FISH_SPECIES: FISH_SPECIES,
    RELIC_IDS: RELIC_IDS,
    RECIPES: RECIPES,
    FORTUNES: FORTUNES,
    PETS: PETS,
    VEHICLES: VEHICLES,
    QUEST_DEFS: QUEST_DEFS,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    getCurrentMapSize: getCurrentMapSize,
    getCityLandmarks: getCityLandmarks,
    getStrideStepCount: getStrideStepCount,
    getActiveFestival: getActiveFestival,
    selectEra: selectEra,
    selectClass: selectClass,
    cycleStrideMode: cycleStrideMode,
    toggleSmoothMode: toggleSmoothMode,
    readPosition: readPosition,
    readQuickStatus: readQuickStatus,
    announceWhosOnline: announceWhosOnline,
    sendLiveChatMessage: sendLiveChatMessage,
    cycleChatChannel: cycleChatChannel,
    cycleNearbyTargetStereo: cycleNearbyTargetStereo,
    pingLockedBeacon: pingLockedBeacon,
    toggleAutoBeacon: toggleAutoBeacon,
    stopAutoBeacon: stopAutoBeacon,
    isAutoBeaconActive: function () { return !!autoBeaconState.active; },
    lookAroundHere: lookAroundHere,
    readSurvivalNeeds: readSurvivalNeeds,
    announceWorldBossAndOnline: announceWorldBossAndOnline,
    closeWorld: closeWorld,
    reviewLog: reviewLog,
    moveStep: moveStep,
    enterBuilding: enterBuilding,
    exitBuilding: exitBuilding,
    trackTarget: trackTarget,
    stepTowardTarget: stepTowardTarget,
    scanRadar: scanRadar,
    interactHere: interactHere,
    getFieldEnemies: getFieldEnemies,
    ensureFieldEnemies: ensureFieldEnemies,
    huntOrAttackNearest: huntOrAttackNearest,
    gatherResourceHere: gatherResourceHere,
    useCombatSkill: useCombatSkill,
    walkToDistrict: walkToDistrict,
    claimFestivalGift: claimFestivalGift,
    buyOrEquipVehicle: buyOrEquipVehicle,
    travelToCity: travelToCity,
    defendSupply: defendSupply,
    buyItem: buyItem,
    sellItem: sellItem,
    useConsumable: useConsumable,
    craftRecipe: craftRecipe,
    restAtTemple: restAtTemple,
    makeMeritAtTemple: makeMeritAtTemple,
    drawFortuneStick: drawFortuneStick,
    adoptPet: adoptPet,
    feedPet: feedPet,
    petForage: petForage,
    exploreRuins: exploreRuins,
    openMysteryChest: openMysteryChest,
    doProfessionWork: doProfessionWork,
    castFishingLine: castFishingLine,
    triggerFishBiteNow: triggerFishBiteNow,
    adjustFishingTension: adjustFishingTension,
    getFishingStatus: getFishingStatus,
    reelFishingLine: reelFishingLine,
    searchGroundForItems: searchGroundForItems,
    pickUpGroundItem: pickUpGroundItem,
    talkToDistrictNpc: talkToDistrictNpc,
    acceptNpcQuest: acceptNpcQuest,
    completeNpcQuest: completeNpcQuest,
    getEncyclopediaSummary: getEncyclopediaSummary,
    setStartingEraCity: setStartingEraCity,
    syncToCanonicalLocation: syncToCanonicalLocation,
    adjustGold: adjustGold,
    publishWorldState: publishWorldState,
    reloadState: reloadState,
    handleSlashCommand: handleLivingWorldSlashCommand,
    openWorld: openWorld,
    openWorldTab: openWorldTab,
    selectEraAndCity: selectEraAndCity,
    closeWorld: closeWorld
  };

  function handleLivingWorldSlashCommand(rawInput) {
    var val = String(rawInput || "").trim();
    if (!val || val.charAt(0) !== "/") return false;
    var low = val.toLowerCase();
    var mmo = (typeof window !== "undefined" && window.ThaiHistoryAudioMMO) ? window.ThaiHistoryAudioMMO : null;

    if (typeof window !== "undefined" && window.ThaiHistoryOnlineRPG && typeof window.ThaiHistoryOnlineRPG.handleSlashCommand === "function") {
      if (window.ThaiHistoryOnlineRPG.handleSlashCommand(val)) return true;
    }
    if (typeof window !== "undefined" && window.ThaiHistoryFishing && typeof window.ThaiHistoryFishing.handleSlashCommand === "function") {
      if (window.ThaiHistoryFishing.handleSlashCommand(val)) return true;
    }
    if (typeof window !== "undefined" && window.ThaiHistoryHomestead && typeof window.ThaiHistoryHomestead.handleSlashCommand === "function") {
      if (window.ThaiHistoryHomestead.handleSlashCommand(val)) return true;
    }
    if (typeof window !== "undefined" && window.ThaiHistoryStaffRanks && typeof window.ThaiHistoryStaffRanks.handleSlashCommand === "function") {
      if (window.ThaiHistoryStaffRanks.handleSlashCommand(val)) return true;
    }

    if (low.indexOf("/p ") === 0) {
      if (mmo) mmo.sendPartyChat(val.slice(3));
      return true;
    }
    if (low === "/g" || low.indexOf("/g ") === 0) {
      var gMsg = val.slice(2).trim();
      if (!gMsg) {
        announce("วิธีใช้แชตกิลด์: /g ข้อความ", "polite");
      } else if (mmo && typeof mmo.sendGuildChat === "function") {
        var gSent = mmo.sendGuildChat(gMsg);
        if (!gSent || !gSent.ok) {
          announce("ส่งข้อความกิลด์ไม่ได้ กรุณาตรวจสอบว่าเชื่อมต่อ VPS และสังกัดกิลด์แล้ว", "assertive");
        }
      }
      return true;
    }
    if (low === "/guild" || low.indexOf("/guild ") === 0) {
      var gArg = val.slice(6).trim();
      var gArgLow = gArg.toLowerCase();
      if (!mmo) return true;
      if (!gArg) {
        var myG = typeof mmo.getMyGuild === "function" ? mmo.getMyGuild() : null;
        if (myG) {
          announce("กิลด์ของคุณ: " + myG.name + " [" + (myG.tag || "GLD") + "] สมาชิก " + Number(myG.memberCount || (Array.isArray(myG.members) ? myG.members.length : 1)) + " คน (ใช้ /g ข้อความ เพื่อแชตกิลด์ หรือ /guild leave เพื่อออก)", "assertive");
        } else {
          announce("คุณยังไม่ได้สังกัดกิลด์ออนไลน์ ใช้ /guild list ดูรายชื่อ, /guild create ชื่อกิลด์ แท็ก หรือ /guild join รหัสกิลด์", "polite");
        }
        return true;
      }
      if (gArgLow === "list") {
        if (typeof mmo.listGuilds === "function") mmo.listGuilds(30);
        var gl = typeof mmo.getGuildsList === "function" ? mmo.getGuildsList() : [];
        announce(gl.length ? ("กิลด์ออนไลน์ที่เปิดรับ " + gl.length + " กิลด์: " + gl.slice(0, 5).map(function (x) { return x.name + " [" + (x.tag || "GLD") + "] รหัส " + x.id; }).join(", ")) : "ส่งคำขอดึงรายชื่อกิลด์ออนไลน์จากเซิร์ฟเวอร์หลักแล้วครับ", "assertive");
        return true;
      }
      if (gArgLow === "leave") {
        if (typeof mmo.leaveGuild === "function") mmo.leaveGuild();
        return true;
      }
      if (gArgLow.indexOf("create ") === 0) {
        var cParts = gArg.slice(7).trim().split(/\s+/);
        var cTag = cParts.length >= 2 && /^[A-Za-z0-9]{2,6}$/.test(cParts[cParts.length - 1]) ? cParts.pop() : "THAI";
        var cName = cParts.join(" ").trim();
        if (cName.length < 2) {
          announce("วิธีสร้างกิลด์: /guild create ชื่อกิลด์ แท็ก (ชื่ออย่างน้อย 2 ตัวอักษร)", "assertive");
        } else if (typeof mmo.createGuild === "function") {
          mmo.createGuild(cName, cTag.toUpperCase(), "");
        }
        return true;
      }
      if (gArgLow.indexOf("join ") === 0) {
        var jQuery = gArg.slice(5).trim();
        var glAll = typeof mmo.getGuildsList === "function" ? mmo.getGuildsList() : [];
        var matched = glAll.find(function (x) {
          return x && (String(x.id || "") === jQuery || String(x.name || "").toLowerCase() === jQuery.toLowerCase() || String(x.tag || "").toLowerCase() === jQuery.toLowerCase());
        });
        if (typeof mmo.joinGuild === "function") mmo.joinGuild(matched ? matched.id : jQuery);
        return true;
      }
      if (gArgLow === "sukhothai" || gArgLow === "ayutthaya" || gArgLow === "thonburi" || gArgLow === "rattanakosin") {
        mmo.contributeEraGuild(gArgLow);
        return true;
      }
      announce("คำสั่งกิลด์: /guild list, /guild create ชื่อกิลด์ แท็ก, /guild join รหัส, /guild leave หรือ /g ข้อความ", "polite");
      return true;
    }
    if (low === "/mail" || low.indexOf("/mail ") === 0) {
      if (!mmo) return true;
      var mArg = val.slice(5).trim();
      if (!mArg) {
        if (typeof mmo.fetchPlayerMail === "function") {
          mmo.fetchPlayerMail(10).then(function (res) {
            if (!res || !res.ok || !res.data) {
              announce((res && res.message) || "ไม่สามารถโหลดกล่องจดหมายจากเซิร์ฟเวอร์หลักได้", "assertive");
              return;
            }
            var inbox = Array.isArray(res.data.inbox) ? res.data.inbox : [];
            var unread = Number(res.data.unreadCount || 0);
            if (!inbox.length) {
              announce("กล่องจดหมายข้ามเครื่องว่างอยู่ ไม่มีจดหมายค้างอ่านครับ", "polite");
            } else {
              var preview = inbox.slice(0, 3).map(function (m) {
                return (m.isRead ? "[อ่านแล้ว] " : "[ใหม่] ") + "จาก " + (m.fromName || "ผู้เล่น") + " เรื่อง " + (m.subject || "");
              }).join(" | ");
              announce("กล่องจดหมายมีทั้งหมด " + inbox.length + " ฉบับ (ยังไม่ได้อ่าน " + unread + " ฉบับ): " + preview, "assertive");
            }
          });
        }
        return true;
      }
      var mParts = mArg.split("|").map(function (s) { return s.trim(); });
      if (mParts.length < 3 || !mParts[0] || !mParts[1] || !mParts[2]) {
        announce("วิธีส่งจดหมาย: /mail ชื่อผู้รับ | หัวข้อ | ข้อความ (ใช้เครื่องหมาย | คั่น)", "assertive");
        return true;
      }
      if (typeof mmo.sendPlayerMail === "function") {
        mmo.sendPlayerMail({ toName: mParts[0], subject: mParts[1], body: mParts.slice(2).join(" | ") }).then(function (res) {
          if (res && res.ok) {
            announce("ส่งจดหมายถึง " + mParts[0] + " เรื่อง " + mParts[1] + " เรียบร้อยแล้ว", "assertive");
          } else {
            announce((res && (res.message || (res.data && res.data.message))) || "ส่งจดหมายไม่สำเร็จ กรุณาตรวจสอบชื่อผู้รับ", "assertive");
          }
        });
      }
      return true;
    }
    if (low === "/rank" || low.indexOf("/rank ") === 0) {
      if (!mmo || typeof mmo.fetchVpsLeaderboard !== "function") return true;
      var rkRaw = val.slice(5).trim().toLowerCase();
      var sortKey = "level";
      var sortThai = "เลเวลสูงสุด";
      if (rkRaw === "gold" || rkRaw === "เหรียญ") { sortKey = "gold"; sortThai = "เหรียญทองสูงสุด"; }
      else if (rkRaw === "civic" || rkRaw === "civic_rep" || rkRaw === "บารมี") { sortKey = "civic_rep"; sortThai = "บารมีพลเมืองสูงสุด"; }
      else if (rkRaw === "encyc" || rkRaw === "encyclopedia" || rkRaw === "encyclopedia_score" || rkRaw === "ความรู้" || rkRaw === "สาระ") { sortKey = "encyclopedia_score"; sortThai = "คลังความรู้ 5 สาระสูงสุด"; }
      mmo.fetchVpsLeaderboard(sortKey, 5).then(function (res) {
        var entries = (res && res.ok && res.data && Array.isArray(res.data.entries)) ? res.data.entries : [];
        if (!entries.length) {
          announce("ยังไม่มีข้อมูลกระดานอันดับในหมวด" + sortThai, "polite");
          return;
        }
        var lines = entries.map(function (e, idx) {
          return "อันดับ " + Number(e.rank || (idx + 1)) + " " + (e.displayName || "นักเดินทาง") + " (Lv." + Number(e.level || 1) + ", เหรียญ " + Number(e.gold || 0) + ")";
        }).join(" | ");
        announce("กระดานอันดับ " + sortThai + " 5 อันดับแรก: " + lines, "assertive");
      });
      return true;
    }
    if (low === "/redeem" || low.indexOf("/redeem ") === 0) {
      var rCode = val.slice(7).trim().toUpperCase();
      if (!rCode) {
        announce("วิธีแลกโค้ดกิจกรรม: /redeem รหัสโค้ด (เช่น /redeem THAIHERO)", "polite");
      } else if (mmo && typeof mmo.claimRedeemCode === "function") {
        mmo.claimRedeemCode(rCode);
      }
      return true;
    }
    if (low === "/title" || low.indexOf("/title ") === 0) {
      if (!mmo) return true;
      var tArg = val.slice(6).trim();
      var tArgLow = tArg.toLowerCase();
      if (!tArg) {
        var wd = typeof mmo.getRedeemedCollection === "function" ? mmo.getRedeemedCollection() : { equippedTitle: "", items: [] };
        announce(
          (wd.equippedTitle ? ("ฉายาที่สวมใส่อยู่ตอนนี้: " + wd.equippedTitle) : "ยังไม่ได้สวมใส่ฉายาใด") +
          " | มีในคลังทั้งหมด " + wd.items.length + " ชิ้น (ใช้ /title ชื่อหรือรหัส เพื่อสวมใส่ หรือ /title off เพื่อถอด)",
          "assertive"
        );
      } else if (tArgLow === "off" || tArgLow === "none" || tArg === "ถอด") {
        if (typeof mmo.unequipRedeemedTitle === "function") mmo.unequipRedeemedTitle();
      } else {
        if (typeof mmo.equipRedeemedTitle === "function") mmo.equipRedeemedTitle(tArg);
      }
      return true;
    }
    if (low.indexOf("/mute ") === 0) {
      if (mmo) mmo.mutePlayer(val.slice(6));
      return true;
    }
    if (low.indexOf("/unmute ") === 0) {
      if (mmo) mmo.unmutePlayer(val.slice(8));
      return true;
    }
    if (low.indexOf("/friend ") === 0) {
      if (mmo) mmo.addFriend(val.slice(8));
      return true;
    }
    if (low.indexOf("/unfriend ") === 0) {
      if (mmo) mmo.removeFriend(val.slice(10));
      return true;
    }
    if (low === "/who") {
      announceWhosOnline();
      return true;
    }
    if (low === "/boss") {
      if (mmo) mmo.strikeWorldBoss();
      else announceWorldBossAndOnline();
      return true;
    }
    if (low === "/dodge") {
      if (mmo && typeof mmo.dodgeWorldBoss === "function") mmo.dodgeWorldBoss();
      return true;
    }
    if (low === "/strike" || low === "/attack") {
      if (mmo && typeof mmo.strikeNearestRoomEntity === "function") mmo.strikeNearestRoomEntity();
      return true;
    }
    if (low === "/event") {
      if (mmo && typeof mmo.joinActiveWorldEvent === "function") mmo.joinActiveWorldEvent();
      return true;
    }
    if (low === "/gquest") {
      if (mmo && typeof mmo.checkGuildQuestStatus === "function") mmo.checkGuildQuestStatus();
      return true;
    }
    if (low === "/blessing" || low === "/newyear" || low === "/พร") {
      if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openBlessingDrawer === "function") {
        window.ThaiHistoryV34Academy.openBlessingDrawer();
        window.ThaiHistoryV34Academy.drawDailyBlessing(false);
      }
      return true;
    }
    if (low === "/chronicle" || low === "/recap" || low === "/บันทึก") {
      if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openChronicleDrawer === "function") {
        window.ThaiHistoryV34Academy.openChronicleDrawer();
      }
      return true;
    }
    if (low === "/ud" || low === "/a11y" || low === "/ตั้งค่า") {
      if (window.ThaiHistoryV34Academy && typeof window.ThaiHistoryV34Academy.openUniversalDesignDrawer === "function") {
        window.ThaiHistoryV34Academy.openUniversalDesignDrawer();
      }
      return true;
    }
    if (low === "/hunt" || low === "/attack" || low === "/ล่า") {
      huntOrAttackNearest(1);
      return true;
    }
    if (low === "/gather" || low === "/collect" || low === "/เก็บ") {
      gatherResourceHere();
      return true;
    }
    if (low.indexOf("/skill") === 0) {
      var sNum = Number(val.slice(6).trim()) || 2;
      useCombatSkill(sNum);
      return true;
    }
    if (low === "/admin" || low === "/แอดมิน" || low === "/gm") {
      closeWorld();
      if (typeof window.ThaiHistoryOpenAdmin === "function") {
        window.ThaiHistoryOpenAdmin();
      } else if (window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openHubSubPanel === "function") {
        window.ThaiHistoryNav.openHubSubPanel("hub-sub-staff");
      }
      return true;
    }
    if (low === "/raid" || low.indexOf("/raid ") === 0) {
      if (!mmo) return true;
      var raidArg = val.slice(5).trim().toLowerCase();
      if (raidArg === "leave") mmo.leaveCoopRaid();
      else if (raidArg === "strike" || raidArg === "guard" || raidArg === "heal") mmo.performRaidAction(raidArg);
      else if (raidArg === "yutthahatthi" || raidArg === "gulf") mmo.createCoopRaid(raidArg === "gulf" ? "gulf_pirates" : "yutthahatthi_vanguard", "warrior");
      else if (typeof mmo.openCoopRaidMenu === "function") mmo.openCoopRaidMenu();
      return true;
    }
    if (low === "/trade" || low.indexOf("/trade ") === 0) {
      if (!mmo) return true;
      var trArg = val.slice(6).trim().toLowerCase();
      if (trArg === "lock") mmo.lockActiveTrade();
      else if (trArg === "confirm") mmo.confirmActiveTrade();
      else if (trArg === "cancel") mmo.cancelActiveTrade();
      else if (typeof mmo.openEscrowTradeMenu === "function") mmo.openEscrowTradeMenu();
      return true;
    }
    if (low.indexOf("/party") === 0 && mmo) {
      var pArg = val.slice(6).trim();
      if (pArg.toLowerCase() === "leave") mmo.leaveBossParty();
      else mmo.createBossParty(pArg);
      return true;
    }
    if (low.indexOf("/gift ") === 0 && mmo) {
      var gp = val.slice(6).trim().split(/\s+/);
      mmo.sendGiftToPlayer(gp[0], Number(gp[1] || 50));
      return true;
    }
    if (low === "/pvp" && mmo) {
      mmo.createOrJoinPvpDuel();
      return true;
    }
    if (low.indexOf("/w ") === 0) {
      var wp = val.slice(3).trim();
      var spIdx = wp.indexOf(" ");
      if (spIdx > 0 && mmo) {
        mmo.sendWhisper(wp.slice(0, spIdx), wp.slice(spIdx + 1));
      } else {
        announce("วิธีใช้: /w ชื่อผู้เล่น ข้อความ", "polite");
      }
      return true;
    }
    if (low.indexOf("/ch ") === 0 || low === "/ch") {
      var chArg = low.split(/\s+/)[1] || "";
      cycleChatChannel(chArg);
      if (mmo) mmo.setChannel(liveOnline.activeChannel);
      return true;
    }
    return false;
  }

  function ensureWorldSubscriptions() {
    if (_lwSubscribed || typeof window === "undefined") return;
    _lwSubscribed = true;
    try {
      if (window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.subscribe === "function") {
        window.ThaiHistoryWorldState.subscribe(function (loc, meta) {
          if (!meta || meta.source === "living_world") return;
          syncToCanonicalLocation(loc);
        });
      }
    } catch (_) {}
    try {
      if (window.ThaiHistoryAudioMMO && typeof window.ThaiHistoryAudioMMO.subscribeUiEvents === "function") {
        window.ThaiHistoryAudioMMO.subscribeUiEvents(function (kind) {
          if (kind === "chat" || kind === "presence") {
            refreshLiveChatFeedInPlace();
          }
        });
      }
    } catch (_) {}
  }

  ensureWorldSubscriptions();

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
