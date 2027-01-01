/* THAI HISTORY – LIFE THROUGH TIME (v19.1.0 Town NPC Wisdom, 5-Strand Social Studies, Detective Cases & Festival Minigames)
 * Weaves all 5 Social Studies Strands (Religion, Civics/Anti-Corruption/Disability Rights, Geography 6 Regions, Economics/Era Council, History),
 * 5 Historical Detective Source Cases, and Festival Minigames naturally into Living World Town NPCs with real MMORPG rewards (EXP, Gold, Protection Talismans).
 * Blind-First (NVDA / VoiceOver / TalkBack) + Sighted-Friendly Dual-Sensory Inline Cockpit.
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_npc_wisdom_v19_1";

  var NPC_GROUPS = [
    {
      id: "temple_monk",
      npcName: "พระอาจารย์และปราชญ์ประจำวัด",
      place: "วัดประจำเมือง (สาระศาสนาและพหุวัฒนธรรม)",
      intro: "สนทนาธรรมและไขปริศนาการอยู่ร่วมกันในสังคมไทย ผ่านแล้วรับ EXP และยันต์กันตีบวกแตก"
    },
    {
      id: "town_hall",
      npcName: "ขุนนางศาลากลางและสภาเมือง",
      place: "ศาลากลางและวังหลวง (หน้าที่พลเมือง ต้านโกง สิทธิคนพิการ และสภาเมือง 3 ยุค)",
      intro: "ช่วยตัดสินคดีบ้านเมือง นโยบายการค้า และสิทธิพลเมือง ผ่านแล้วรับ EXP เบี้ยทอง และยันต์กันตีบวกแตก"
    },
    {
      id: "market_elder",
      npcName: "เถ้าแก่ตลาดและนายท่าเรือ",
      place: "ตลาดและท่าเรือ 6 ภาค (ภูมิศาสตร์ เศรษฐศาสตร์ และรับมือภัยพิบัติ)",
      intro: "แก้โจทย์ภูมิประเทศและภัยธรรมชาติครบ 6 ภาคของไทย เพื่อช่วยกองคาราวานค้าขายปลอดภัย"
    },
    {
      id: "archivist",
      npcName: "อาลักษณ์หอจดหมายเหตุ (นักสืบประวัติศาสตร์)",
      place: "หอจดหมายเหตุและโบราณสถาน (5 คดีแยกแยะหลักฐานชั้นต้นกับชั้นรอง)",
      intro: "ช่วยสืบคดีประวัติศาสตร์ 5 คดีโดยเทียบหลักฐานหลายด้าน ผ่านแล้วรับ EXP ก้อนใหญ่และยันต์กันตีบวกแตก"
    },
    {
      id: "festival_stage",
      npcName: "นายโรงมหรสพประจำเมือง (ลานมินิเกม)",
      place: "ลานมหรสพกลางเมือง",
      intro: "พักรบมาเล่นมินิเกมประวัติศาสตร์ 4 เกม และมินิเกมจับคู่ยุคสมัย 10 คู่ได้ทันทีจากในเมือง"
    }
  ];

  var QUESTS = [
    // === 1. สาระศาสนาและพหุวัฒนธรรม (พระอาจารย์ประจำวัด) ===
    {
      id: "rel_sangaha",
      group: "temple_monk",
      title: "สังคหวัตถุ 4 ในชุมชนตลาดน้ำอยุธยา",
      story: "ชาวบ้านริมคลองตลาดน้ำเกิดข้อพิพาทเรื่องที่จอดเรือขายของ พ่อค้าสองฝ่ายเริ่มขึ้นเสียงใส่กัน พระอาจารย์ถามว่าหลักสังคหวัตถุ 4 ข้อใดช่วยคลี่คลายบรรยากาศได้ทันทีที่สุด",
      choices: [
        { key: "A", text: "ปิยวาจา (พูดจาไพเราะสุภาพรับฟังกัน) และสมานัตตตา (วางตัวเป็นกลางไม่เลือกปฏิบัติ)", correct: true },
        { key: "B", text: "ไล่พ่อค้าทั้งสองฝ่ายออกจากตลาดโดยไม่ถามเหตุผล", correct: false },
        { key: "C", text: "ให้ฝ่ายที่มีเงินมากกว่ายึดท่าเรือไปทั้งหมด", correct: false }
      ],
      explain: "ปิยวาจา (ถ้อยคำสุภาพสร้างสรรค์) และสมานัตตตา (ความเสมอต้นเสมอปลายเป็นธรรม) เป็นหัวใจของสังคหวัตถุ 4 ที่ช่วยลดความขัดแย้งและยึดเหนี่ยวน้ำใจชุมชนไทยมาแต่โบราณ",
      exp: 180, gold: 120, talisman: 1
    },
    {
      id: "rel_multiculture",
      group: "temple_monk",
      title: "พหุวัฒนธรรม 5 ศาสนาในสังคมไทย",
      story: "ในย่านท่าเรือการค้าโบราณมีทั้งชาวพุทธ อิสลาม คริสต์ พราหมณ์-ฮินดู และซิกข์ อาศัยอยู่ร่วมกัน เมื่อจัดงานบุญประจำปีของชุมชนควรปฏิบัติอย่างไร",
      choices: [
        { key: "A", text: "เคารพข้อปฏิบัติและอาหารของแต่ละศาสนา จัดพื้นที่ร่วมกิจกรรมที่ทุกคนเข้าถึงได้อย่างให้เกียรติกัน", correct: true },
        { key: "B", text: "บังคับให้ทุกบ้านประกอบพิธีกรรมแบบเดียวกันทั้งหมด", correct: false },
        { key: "C", text: "แยกย่านไม่ให้คนต่างศาสนาค้าขายร่วมกัน", correct: false }
      ],
      explain: "สังคมไทยเป็นสังคมพหุวัฒนธรรมตั้งแต่สมัยอยุธยา การเคารพความแตกต่างทางความเชื่อและข้อปฏิบัติทางศาสนาทำให้ชุมชนอยู่ร่วมกันอย่างสงบสุขและเข้มแข็ง",
      exp: 180, gold: 120, talisman: 1
    },
    {
      id: "rel_ariyasaj",
      group: "temple_monk",
      title: "อริยสัจ 4 แก้ปัญหาชีวิตอย่างมีเหตุผล",
      story: "หมู่บ้านประสบปัญหาผลผลิตตกต่ำติดต่อกันสองฤดู หากใช้หลักอริยสัจ 4 (ทุกข์ สมุทัย นิโรธ มรรค) ขั้นตอนแรกหลังเห็นปัญหาคืออะไร",
      choices: [
        { key: "A", text: "ค้นหาสาเหตุที่แท้จริง (สมุทัย) เช่น ดินเสื่อมหรือทางน้ำอุดตัน ก่อนวางแผนแก้ไข (มรรค)", correct: true },
        { key: "B", text: "โทษโชคชะตาแล้วปล่อยทิ้งไว้โดยไม่ตรวจสอบ", correct: false },
        { key: "C", text: "รีบกู้เงินนอกระบบมาใช้จ่ายก่อนหาสาเหตุ", correct: false }
      ],
      explain: "อริยสัจ 4 คือกระบวนการแก้ปัญหาแบบเป็นเหตุเป็นผล เริ่มจากระบุปัญหา (ทุกข์) หาสาเหตุ (สมุทัย) กำหนดเป้าหมาย (นิโรธ) และลงมือแก้ตามแนวทางที่ถูกต้อง (มรรค)",
      exp: 180, gold: 120, talisman: 1
    },

    // === 2. สาระหน้าที่พลเมือง ต้านโกง สิทธิคนพิการ & สภาเมือง 3 ยุค (ขุนนางศาลากลาง) ===
    {
      id: "civ_anticorrupt",
      group: "town_hall",
      title: "ด่านต้านโกง: แยกผลประโยชน์ส่วนตัวกับส่วนรวม",
      story: "เจ้าหน้าที่ดูแลคลังหลวงได้รับข้อเสนอจากญาติสนิทให้ช่วยอนุมัติซื้อไม้สร้างสะพานในราคาสูงกว่าตลาด 2 เท่า โดยแบ่งส่วนต่างให้ ควรตัดสินใจอย่างไร",
      choices: [
        { key: "A", text: "ปฏิเสธและเปิดประมูลอย่างโปร่งใสตามราคากลาง เพื่อไม่ให้เกิดผลประโยชน์ทับซ้อน", correct: true },
        { key: "B", text: "อนุมัติไปก่อนเพราะเป็นญาติกันและไม่มีใครรู้", correct: false },
        { key: "C", text: "รับข้อเสนอแล้วค่อยเอาเงินส่วนหนึ่งไปบริจาคทีหลัง", correct: false }
      ],
      explain: "การแยกแยะผลประโยชน์ส่วนตนออกจากประโยชน์ส่วนรวมคือรากฐานของการป้องกันการทุจริต การใช้งบส่วนรวมต้องโปร่งใส ตรวจสอบได้ และไม่เอื้อพวกพ้อง",
      exp: 220, gold: 150, talisman: 1
    },
    {
      id: "civ_disability",
      group: "town_hall",
      title: "กฎหมายสิทธิคนพิการและการเข้าถึงบริการสาธารณะ",
      story: "เทศบาลกำลังสร้างศูนย์บริการประชาชนและเว็บไซต์แจ้งข่าวใหม่ ตามหลักการเข้าถึงอย่างเท่าเทียม (Universal Design) และสิทธิคนพิการ ควรออกแบบอย่างไร",
      choices: [
        { key: "A", text: "จัดทำทางลาด ป้ายอักษรเบรลล์ และเว็บที่โปรแกรมอ่านหน้าจอ (NVDA/VoiceOver) ใช้งานได้ครบ 100 เปอร์เซ็นต์ตั้งแต่ต้น", correct: true },
        { key: "B", text: "สร้างเฉพาะบันไดและหน้าเว็บภาพกราฟิกล้วน แล้วค่อยให้คนตาดีมาช่วยอ่านให้ทีหลัง", correct: false },
        { key: "C", text: "จำกัดให้คนพิการเข้าใช้เฉพาะบางวันเท่านั้น", correct: false }
      ],
      explain: "สิทธิในการเข้าถึงสิ่งอำนวยความสะดวกและข้อมูลข่าวสารอย่างอิสระเป็นสิทธิขั้นพื้นฐานตามกฎหมายส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ การออกแบบเพื่อทุกคนตั้งแต่ต้นช่วยลดอุปสรรคให้ทุกคนในสังคม",
      exp: 220, gold: 150, talisman: 1
    },
    {
      id: "civ_consumer",
      group: "town_hall",
      title: "สิทธิผู้บริโภคเมื่อซื้อสินค้าออนไลน์",
      story: "ชาวเมืองสั่งซื้อเครื่องปั้นดินเผาออนไลน์แต่ได้รับของชำรุดไม่ตรงปก ผู้ขายปฏิเสธไม่รับคืนและไม่คืนเงิน ผู้บริโภคควรทำอย่างไร",
      choices: [
        { key: "A", text: "เก็บหลักฐานแชต สลิปโอนเงิน ภาพสินค้าชำรุด แล้วแจ้งแพลตฟอร์มและร้องเรียน สคบ. ตามสิทธิผู้บริโภค", correct: true },
        { key: "B", text: "ปล่อยผ่านไม่ต้องทำอะไรเพราะซื้อของออนไลน์เรียกร้องไม่ได้", correct: false },
        { key: "C", text: "โพสต์ข้อมูลส่วนตัวและเลขบัตรประชาชนผู้ขายประจานทันที", correct: false }
      ],
      explain: "ผู้บริโภคมีสิทธิได้รับข้อมูลถูกต้องและได้รับความเป็นธรรมเมื่อสินค้าชำรุดไม่ตรงปก การเก็บหลักฐานและใช้ช่องทางคุ้มครองผู้บริโภคอย่างถูกกฎหมายปลอดภัยและได้ผลที่สุด",
      exp: 200, gold: 140, talisman: 0
    },
    {
      id: "council_sukhothai",
      group: "town_hall",
      title: "สภาเมืองสุโขทัย: เปิดตลาดเสรีหรือคุมราคาสินค้า",
      story: "ในสภาเมืองสุโขทัย ชาวนา พ่อค้าต่างเมือง และขุนนางถกเถียงกันเรื่องนโยบายไม่เก็บภาษีจังกอบ (ภาษีผ่านด่าน) ข้อใดสะท้อนผลกระทบได้รอบด้านที่สุด",
      choices: [
        { key: "A", text: "การค้าเสรีช่วยดึงดูดพ่อค้าและสินค้าหลากหลาย แต่รัฐต้องดูแลมาตรฐานตราชั่งและไม่ให้พ่อค้าคนกลางผูกขาดเอาเปรียบชาวนา", correct: true },
        { key: "B", text: "การไม่เก็บภาษีผ่านด่านทำให้ชาวนาทุกคนรวยขึ้นเท่ากันหมดโดยไม่ต้องมีกติกาใดๆ", correct: false },
        { key: "C", text: "ควรปิดเมืองห้ามค้าขายกับต่างเมืองทั้งหมด", correct: false }
      ],
      explain: "นโยบายการค้าเสรีในสมัยสุโขทัยช่วยกระตุ้นเศรษฐกิจและทำให้เมืองคึกคัก แต่การวิเคราะห์ทางเศรษฐศาสตร์ต้องมองผลได้และผลเสียต่อทุกฝ่ายทั้งผู้ผลิต พ่อค้า และผู้บริโภค",
      exp: 220, gold: 160, talisman: 1
    },
    {
      id: "council_ayutthaya",
      group: "town_hall",
      title: "สภาเมืองอยุธยา: ทูตอยุธยากับการค้าระหว่างชาติ",
      story: "เรือสำเภาจีน พ่อค้าเปอร์เซีย และบริษัทการค้ายุโรปต่างเข้ามาขอตั้งสถานีการค้าที่อยุธยา ราชสำนักควรวางนโยบายการทูตอย่างไร",
      choices: [
        { key: "A", text: "รักษาสมดุลอำนาจ เปิดรับการค้าจากหลายชาติผ่านพระคลังสินค้า โดยไม่ยอมให้ชาติใดชาติหนึ่งผูกขาดอำนาจเหนือราชอาณาจักร", correct: true },
        { key: "B", text: "ยกสิทธิ์ผูกขาดการค้าทั้งหมดให้ชาติเดียวเพื่อความสะดวก", correct: false },
        { key: "C", text: "ยกเลิกการค้าทางทะเลทั้งหมด", correct: false }
      ],
      explain: "ความรุ่งเรืองของอยุธยามาจากการทูตแบบสมดุลและการจัดระบบพระคลังสินค้า ทำให้ไทยเป็นศูนย์กลางการค้านานาชาติและรักษาเอกราชไว้ได้ยาวนาน",
      exp: 220, gold: 160, talisman: 1
    },
    {
      id: "council_rattanakosin",
      group: "town_hall",
      title: "สภาเมืองรัตนโกสินทร์: ปรับตัวเมื่อโลกเปลี่ยนเร็ว",
      story: "ในยุคที่เทคโนโลยีใหม่และการค้าโลกเปลี่ยนแปลงอย่างรวดเร็ว ชุมชนและรัฐควรปรับตัวอย่างไรให้มั่นคง",
      choices: [
        { key: "A", text: "เรียนรู้และคัดเลือกรับเทคโนโลยีที่เหมาะสมมาต่อยอดภูมิปัญญาเดิม พร้อมกระจายโอกาสทางการศึกษาให้ทั่วถึง", correct: true },
        { key: "B", text: "ปฏิเสธเทคโนโลยีใหม่ทุกชนิดและไม่เปลี่ยนแปลงอะไรเลย", correct: false },
        { key: "C", text: "ทิ้งวัฒนธรรมและภูมิปัญญาไทยทั้งหมดเพื่อเลียนแบบต่างชาติ", correct: false }
      ],
      explain: "บทเรียนตั้งแต่สมัยรัชกาลที่ 4 ถึง 5 และยุคปัจจุบันคือการปรับตัวอย่างรู้เท่าทัน ผสานเทคโนโลยีสมัยใหม่เข้ากับรากฐานวัฒนธรรมและการศึกษาที่เข้มแข็ง",
      exp: 220, gold: 160, talisman: 1
    },

    // === 3. สาระภูมิศาสตร์ 6 ภาคและเศรษฐศาสตร์ (เถ้าแก่ตลาดและนายท่าเรือ) ===
    {
      id: "geo_north",
      group: "market_elder",
      title: "คาราวานภาคเหนือ: ภูมิประเทศภูเขาและลุ่มน้ำ",
      story: "กองคาราวานเดินทางผ่านภาคเหนือซึ่งมีทิวเขาสลับหุบเขาและป่าต้นน้ำ เหตุใดการรักษาป่าต้นน้ำในภาคเหนือจึงสำคัญต่อคนทั้งประเทศ",
      choices: [
        { key: "A", text: "ช่วยชะลอน้ำหลาก ป้องกันดินถล่ม และหล่อเลี้ยงแม่น้ำปิง วัง ยม น่าน ที่ไหลลงสู่แม่น้ำเจ้าพระยา", correct: true },
        { key: "B", text: "เพราะภาคเหนือไม่มีแม่น้ำสายสำคัญไหลผ่าน", correct: false },
        { key: "C", text: "เพราะภูเขาในภาคเหนือเป็นพื้นที่ทะเลทราย", correct: false }
      ],
      explain: "ภาคเหนือเป็นแหล่งต้นน้ำหลัก (ปิง วัง ยม น่าน) ที่รวมกันเป็นแม่น้ำเจ้าพระยา การอนุรักษ์ป่าต้นน้ำจึงช่วยลดน้ำท่วมฉับพลันและรักษาความชุ่มชื้นให้ภาคกลางด้วย",
      exp: 180, gold: 150, talisman: 0
    },
    {
      id: "geo_isan",
      group: "market_elder",
      title: "คาราวานอีสาน: จัดการน้ำในพื้นที่ดินปนทราย",
      story: "เนื่องจากดินในภาคตะวันออกเฉียงเหนือส่วนใหญ่เป็นดินปนทรายที่ไม่อุ้มน้ำและมักเกิดฝนทิ้งช่วง เกษตรกรควรจัดการน้ำอย่างไรตามหลักภูมิศาสตร์",
      choices: [
        { key: "A", text: "ขุดสระเก็บน้ำและทำฝายชะลอน้ำ ปรับปรุงดินด้วยอินทรียวัตถุ และเลือกปลูกพืชทนแล้งตามฤดูกาล", correct: true },
        { key: "B", text: "รอฝนธรรมชาติอย่างเดียวโดยไม่กักเก็บน้ำ", correct: false },
        { key: "C", text: "ปลูกเฉพาะพืชที่ต้องใช้น้ำท่วมขังตลอดปีในที่ดอน", correct: false }
      ],
      explain: "การกักเก็บน้ำในฤดูฝน (โคก หนอง นา / ฝายชะลอน้ำ) ควบคู่กับการเพิ่มอินทรียวัตถุในดินปนทราย ช่วยให้เกษตรกรอีสานรับมือฝนทิ้งช่วงได้อย่างยั่งยืน",
      exp: 180, gold: 150, talisman: 0
    },
    {
      id: "geo_central",
      group: "market_elder",
      title: "คาราวานภาคกลาง: รับมือฤดูน้ำหลากในที่ราบลุ่ม",
      story: "เมื่อเข้าสู่ฤดูน้ำหลากในพื้นที่ราบลุ่มแม่น้ำเจ้าพระยา การเตรียมรับมือน้ำท่วมข้อใดปลอดภัยและสอดคล้องกับภูมิปัญญาไทยที่สุด",
      choices: [
        { key: "A", text: "ติดตามประกาศระดับน้ำ ยกสิ่งของและปลั๊กไฟขึ้นที่สูง เตรียมเส้นทางอพยพ และไม่กีดขวางทางระบายน้ำ", correct: true },
        { key: "B", text: "ถมคลองระบายน้ำทั้งหมดเพื่อสร้างถนน", correct: false },
        { key: "C", text: "เดินลุยน้ำเชี่ยวใกล้เสาไฟฟ้าโดยไม่ตัดไฟ", correct: false }
      ],
      explain: "ภาคกลางเป็นที่ราบลุ่มแม่น้ำ การไม่กีดขวางทางน้ำ การออกแบบเรือนยกใต้ถุนสูง และความปลอดภัยด้านไฟฟ้าขณะน้ำท่วมช่วยลดความสูญเสียได้มาก",
      exp: 180, gold: 150, talisman: 0
    },
    {
      id: "geo_east",
      group: "market_elder",
      title: "คาราวานภาคตะวันออก: ชายฝั่งทะเลและสวนผลไม้",
      story: "ภาคตะวันออกมีทั้งชายฝั่งทะเลอ่าวไทย พื้นที่สวนผลไม้ และนิคมอุตสาหกรรม การพัฒนาพื้นที่อย่างสมดุลควรคำนึงถึงสิ่งใด",
      choices: [
        { key: "A", text: "จัดการน้ำจืดให้สมดุลระหว่างเกษตร ชุมชน และอุตสาหกรรม พร้อมบำบัดน้ำเสียก่อนลงทะเล", correct: true },
        { key: "B", text: "ปล่อยน้ำเสียลงชายฝั่งเพื่อลดต้นทุนโรงงาน", correct: false },
        { key: "C", text: "โค่นป่าชายเลนทั้งหมดเพื่อขยายท่าเรือ", correct: false }
      ],
      explain: "ภาคตะวันออกมีเศรษฐกิจหลากหลายทั้งประมง ผลไม้ ท่องเที่ยว และอุตสาหกรรม การรักษาป่าชายเลนและจัดการน้ำอย่างสมดุลทำให้ทุกภาคส่วนเติบโตไปพร้อมกันได้",
      exp: 180, gold: 150, talisman: 0
    },
    {
      id: "geo_west",
      group: "market_elder",
      title: "คาราวานภาคตะวันตก: รอยเลื่อนมีพลังและแผ่นดินไหว",
      story: "พื้นที่ภาคตะวันตกมีแนวรอยเลื่อนมีพลัง (เช่น รอยเลื่อนศรีสวัสดิ์และเจดีย์สามองค์) หากเกิดแผ่นดินไหวขณะอยู่ในอาคาร ควรทำอย่างไรทันที",
      choices: [
        { key: "A", text: "หมอบ ป้อง เกาะ (Drop, Cover, Hold On) หลบใต้โต๊ะแข็งแรง ห่างหน้าต่างกระจก แล้วค่อยอพยพออกที่โล่งเมื่อสั่นหยุด", correct: true },
        { key: "B", text: "รีบวิ่งเข้าลิฟต์เพื่อลงมาชั้นล่างทันทีขณะตึกสั่น", correct: false },
        { key: "C", text: "ยืนชิดกระจกหน้าต่างเพื่อมองดูด้านนอก", correct: false }
      ],
      explain: "หลักสากลขณะแผ่นดินไหวในอาคารคือ หมอบ ป้อง เกาะ หลีกเลี่ยงลิฟต์และกระจก เมื่อแรงสั่นสงบจึงอพยพไปจุดรวมพลที่โล่งแจ้งอย่างเป็นระเบียบ",
      exp: 180, gold: 150, talisman: 1
    },
    {
      id: "geo_south",
      group: "market_elder",
      title: "คาราวานภาคใต้: มรสุม 2 ฝั่งและเตือนภัยสึนามิ",
      story: "ภาคใต้มีลักษณะเป็นคาบสมุทรขนาบด้วยอ่าวไทยและทะเลอันดามัน ทำให้มีฝนตกชุกเกือบตลอดปี หากอยู่ชายฝั่งอันดามันแล้วพบน้ำทะเลลดลงผิดปกติอย่างรวดเร็วหลังแผ่นดินไหว ควรทำอย่างไร",
      choices: [
        { key: "A", text: "รีบอพยพขึ้นที่สูงหรืออาคารหลบภัยสึนามิทันทีโดยไม่รอลงไปเก็บปลาหรือถ่ายรูป", correct: true },
        { key: "B", text: "เดินลงไปกลางหาดทรายเพื่อเก็บสัตว์น้ำที่เกยตื้น", correct: false },
        { key: "C", text: "นั่งรอดูคลื่นริมชายหาดก่อนแล้วค่อยวิ่ง", correct: false }
      ],
      explain: "น้ำทะเลลดระดับอย่างรวดเร็วผิดปกติหลังแผ่นดินไหวเป็นสัญญาณเตือนภัยสึนามิ ต้องรีบอพยพขึ้นที่สูงตามเส้นทางเตือนภัยทันที",
      exp: 180, gold: 150, talisman: 1
    },

    // === 4. 5 คดีนักสืบประวัติศาสตร์ (อาลักษณ์หอจดหมายเหตุ) ===
    {
      id: "det_case1",
      group: "archivist",
      title: "คดีที่ 1: ศิลาจารึก 'ในน้ำมีปลา ในนามีข้าว' กับหลักฐานโบราณคดี",
      story: "หลักฐาน ก. ศิลาจารึกเล่าถึงความอุดมสมบูรณ์ของสุโขทัย ส่วนหลักฐาน ข. นักโบราณคดีพบระบบเขื่อนสรีดภงส์และตระพังเก็บน้ำจำนวนมากเพื่อรับมือหน้าแล้ง ข้อสรุปใดน่าเชื่อถือที่สุด",
      choices: [
        { key: "A", text: "ใช้หลักฐานทั้งสองประกอบกัน: สุโขทัยมุ่งสร้างความอุดมสมบูรณ์จริง แต่ต้องบริหารจัดการน้ำอย่างหนักเพื่อสู้ภัยแล้ง", correct: true },
        { key: "B", text: "เชื่อศิลาจารึกอย่างเดียวว่าฝนตกชุกตลอดทั้งปีไม่เคยแล้ง", correct: false },
        { key: "C", text: "สรุปว่าศิลาจารึกเป็นเรื่องแต่งทั้งหมดโดยไม่ตรวจบริบท", correct: false }
      ],
      explain: "นักสืบประวัติศาสตร์ที่ดีต้องเทียบหลักฐานลายลักษณ์อักษร (ชั้นต้น) กับหลักฐานโบราณคดี จะเห็นทั้งอุดมคติทางการเมืองและภูมิปัญญาการจัดการน้ำจริงของชาวสุโขทัย",
      exp: 250, gold: 200, talisman: 1
    },
    {
      id: "det_case2",
      group: "archivist",
      title: "คดีที่ 2: บันทึกชาวต่างชาติกับพงศาวดารไทย ทำไมเล่าไม่เหมือนกัน",
      story: "จดหมายเหตุทูตฝรั่งเศสสมัยอยุธยาเล่าเหตุการณ์ในราชสำนักต่างจากพระราชพงศาวดารไทยหลายจุด เพราะเหตุใดและควรศึกษาอย่างไร",
      choices: [
        { key: "A", text: "ผู้บันทึกมีมุมมอง วัฒนธรรม และจุดประสงค์ต่างกัน จึงต้องตรวจสอบผู้เขียน ช่วงเวลา และเปรียบเทียบหลายแหล่ง", correct: true },
        { key: "B", text: "บันทึกชาวต่างชาติถูกเสมอเพราะเป็นคนนอก", correct: false },
        { key: "C", text: "พงศาวดารไทยถูกเสมอไม่ต้องอ่านบันทึกอื่น", correct: false }
      ],
      explain: "ทุกหลักฐานมีมุมมองของผู้บันทึก การวิพากษ์หลักฐาน (Historical Criticism) โดยเปรียบเทียบหลายแหล่งช่วยให้เข้าใกล้ความจริงทางประวัติศาสตร์มากที่สุด",
      exp: 250, gold: 200, talisman: 1
    },
    {
      id: "det_case3",
      group: "archivist",
      title: "คดีที่ 3: ทำไมต้องย้ายราชธานีมาที่ธนบุรีแทนการฟื้นฟูอยุธยา",
      story: "หลังกรุงศรีอยุธยาเสียหายหนักในปี พ.ศ. 2310 สมเด็จพระเจ้าตากสินมหาราชทรงเลือกตั้งกรุงธนบุรีเป็นราชธานี เหตุผลเชิงยุทธศาสตร์และเศรษฐกิจข้อใดสำคัญที่สุด",
      choices: [
        { key: "A", text: "กรุงศรีอยุธยากว้างเกินกำลังไพร่พลที่มีอยู่ขณะนั้น ส่วนธนบุรีขนาดพอเหมาะ อยู่ใกล้ทะเล ค้าขายและถอยตั้งรับได้คล่องตัวกว่า", correct: true },
        { key: "B", text: "เพราะอยุธยาไม่มีแม่น้ำไหลผ่านแล้ว", correct: false },
        { key: "C", text: "เพราะธนบุรีอยู่บนยอดเขาสูง", correct: false }
      ],
      explain: "การตัดสินใจย้ายราชธานีมาธนบุรีอาศัยการประเมินกำลังคน สภาพเมืองเก่าที่ถูกทำลาย และทำเลติดแม่น้ำเจ้าพระยาใกล้ปากอ่าวเพื่อฟื้นฟูการค้ากับต่างประเทศอย่างรวดเร็ว",
      exp: 250, gold: 200, talisman: 1
    },
    {
      id: "det_case4",
      group: "archivist",
      title: "คดีที่ 4: รถไฟและโทรเลขในสมัยปฏิรูป เปลี่ยนชีวิตใครก่อน",
      story: "เมื่อเริ่มสร้างทางรถไฟและสายโทรเลขในสมัยรัชกาลที่ 5 ผลกระทบที่เกิดขึ้นต่อสังคมไทยคืออะไร",
      choices: [
        { key: "A", text: "ช่วยให้รัฐบริหารหัวเมืองได้รวดเร็วและขยายการค้าข้าว แต่พื้นที่ห่างไกลทางรถไฟยังได้รับผลช้ากว่า จึงเกิดความต่างระหว่างเมืองกับชนบท", correct: true },
        { key: "B", text: "เปลี่ยนชีวิตทุกหมู่บ้านพร้อมกันในวันเดียวทันที", correct: false },
        { key: "C", text: "ไม่ส่งผลต่อเศรษฐกิจหรือการปกครองเลย", correct: false }
      ],
      explain: "เทคโนโลยีคมนาคมและสื่อสารช่วยรวมศูนย์การปกครองและเชื่อมเศรษฐกิจภูมิภาค แต่การวิเคราะห์ทางประวัติศาสตร์ต้องมองทั้งผู้ที่ได้ประโยชน์เร็วและพื้นที่ที่เข้าถึงช้ากว่า",
      exp: 250, gold: 200, talisman: 1
    },
    {
      id: "det_case5",
      group: "archivist",
      title: "คดีที่ 5: ข้อมูลในโลกโซเชียลวันนี้ จะกลายเป็นหลักฐานประวัติศาสตร์ได้ไหม",
      story: "ในอีก 100 ปีข้างหน้า โพสต์ ข่าว และคลิปบนโซเชียลมีเดียในยุคปัจจุบันจะถูกนักประวัติศาสตร์มองอย่างไร",
      choices: [
        { key: "A", text: "เป็นหลักฐานชั้นต้นสะท้อนความคิดและชีวิตผู้คนในยุคนี้ได้ แต่ต้องตรวจสอบความจริง ข่าวปลอม และบริบทอย่างเข้มงวด", correct: true },
        { key: "B", text: "ใช้เป็นหลักฐานไม่ได้เลยเพราะไม่ได้สลักบนหิน", correct: false },
        { key: "C", text: "เชื่อถือได้ 100 เปอร์เซ็นต์ทุกโพสต์เพราะมีคนแชร์เยอะ", correct: false }
      ],
      explain: "สื่อดิจิทัลคือหลักฐานร่วมสมัย (ชั้นต้น) ของศตวรรษที่ 21 แต่ยิ่งมีข้อมูลมากและมีข่าวปลอมปะปน ยิ่งต้องใช้วิธีการทางประวัติศาสตร์และการตรวจสอบข้อเท็จจริงอย่างรอบคอบ",
      exp: 250, gold: 200, talisman: 1
    }
  ];

  function loadState() {
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var p = JSON.parse(raw);
          if (p && typeof p === "object") {
            return {
              solvedIds: Array.isArray(p.solvedIds) ? p.solvedIds : [],
              totalCorrect: Number(p.totalCorrect || 0),
              totalAttempts: Number(p.totalAttempts || 0)
            };
          }
        }
      }
    } catch (_) {}
    return { solvedIds: [], totalCorrect: 0, totalAttempts: 0 };
  }

  var state = loadState();
  var activeGroup = "temple_monk";
  var activeQuestId = null;
  var lastFeedback = "";
  var hostEl = null;

  var __lastWisSyncTs = 0;
  function saveState() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync("npc_wisdom");
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.syncOnlineEvent === "function") {
        var now = Date.now();
        if (now - __lastWisSyncTs >= 8000) {
          __lastWisSyncTs = now;
          window.ThaiHistoryOnline.syncOnlineEvent({
            presence: { era: "academy", room: "npc_wisdom", activity: "studying" },
            leaderboardPoints: Object.keys(state.solved || {}).length * 120
          });
        }
      }
    } catch (_) {}
  }

  function politeParticle() {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.politeParticle === "function") {
        return window.ThaiHistoryGeoExplorer.politeParticle();
      }
    } catch (_) {}
    return "ครับ";
  }

  function announce(msg, prio) {
    if (!msg) return;
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryGeoExplorer && typeof window.ThaiHistoryGeoExplorer.announceDual === "function") {
        window.ThaiHistoryGeoExplorer.announceDual(msg, prio || "polite");
        return;
      }
      if (typeof window !== "undefined" && typeof window.announce === "function") {
        window.announce(msg, prio || "polite");
      }
    } catch (_) {}
  }

  function playSfx(name) {
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(name, 0);
      }
    } catch (_) {}
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getQuest(qid) {
    for (var i = 0; i < QUESTS.length; i++) {
      if (QUESTS[i].id === qid) return QUESTS[i];
    }
    return null;
  }

  function grantQuestRewards(q) {
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryRPG) {
        if (typeof window.ThaiHistoryRPG.addExp === "function") {
          window.ThaiHistoryRPG.addExp(q.exp, "เควสต์ปราชญ์: " + q.title);
        }
        var rs = typeof window.ThaiHistoryRPG.getState === "function" ? window.ThaiHistoryRPG.getState() : null;
        if (rs && q.talisman > 0 && typeof rs.talismans === "number") {
          rs.talismans += q.talisman;
        }
      }
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
        var lw = window.ThaiHistoryLivingWorld.getState();
        if (lw && typeof lw.gold === "number") lw.gold += q.gold;
      }
    } catch (_) {}
  }

  function answerQuest(qid, choiceKey) {
    var q = getQuest(qid);
    if (!q) return { ok: false, message: "ไม่พบเควสต์ที่เลือก" };
    state.totalAttempts += 1;
    var chosen = null;
    for (var i = 0; i < q.choices.length; i++) {
      if (q.choices[i].key === choiceKey) { chosen = q.choices[i]; break; }
    }
    if (!chosen) return { ok: false, message: "ไม่พบตัวเลือกนี้" };

    if (chosen.correct) {
      var firstTime = state.solvedIds.indexOf(q.id) === -1;
      if (firstTime) {
        state.solvedIds.push(q.id);
        state.totalCorrect += 1;
        grantQuestRewards(q);
      }
      saveState();
      playSfx(firstTime ? "coins" : "bell_temple");
      var rewardTxt = firstTime
        ? ("ได้รับรางวัล +" + q.exp + " EXP, +" + q.gold + " เหรียญ" + (q.talisman ? (" และยันต์กันตีบวกแตก +" + q.talisman + " ชิ้น") : ""))
        : "คุณเคยรับรางวัลเควสต์นี้แล้ว ทบทวนความรู้สำเร็จ";
      lastFeedback = "ตอบถูกต้อง! " + rewardTxt + " | เกร็ดความรู้: " + q.explain;
      announce(lastFeedback, "assertive");
      return { ok: true, correct: true, firstTime: firstTime, message: lastFeedback };
    } else {
      saveState();
      playSfx("bell_temple");
      lastFeedback = "ยังไม่ตรงประเด็น ลองพิจารณาคำอธิบายแล้วเลือกใหม่ได้นะ" + politeParticle() + " | คำใบ้: ลองคิดถึงความเป็นธรรม รอบด้าน และตรวจสอบหลักฐานหลายแหล่ง";
      announce(lastFeedback, "polite");
      return { ok: true, correct: false, firstTime: false, message: lastFeedback };
    }
  }

  function launchMinigame(targetBtnId) {
    closePanel();
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.closeWorld === "function") {
        window.ThaiHistoryLivingWorld.closeWorld();
      }
      var btn = typeof document !== "undefined" ? document.getElementById(targetBtnId) : null;
      if (btn && typeof btn.click === "function") {
        btn.click();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function getHost() {
    if (typeof document === "undefined") return null;
    var inline = document.getElementById("lw-inline-cockpit-panel");
    var lwMod = document.getElementById("lw-modal");
    if (inline && lwMod && lwMod.style.display === "block") {
      hostEl = inline;
      return inline;
    }
    if (!hostEl || hostEl.id !== "th-wisdom-modal") {
      hostEl = document.getElementById("th-wisdom-modal") || document.createElement("div");
      hostEl.id = "th-wisdom-modal";
      hostEl.setAttribute("role", "dialog");
      hostEl.setAttribute("aria-modal", "true");
      hostEl.style.cssText = "display:none;position:fixed;inset:0;z-index:100055;background:rgba(12,16,24,0.96);color:#f8fafc;overflow-y:auto;padding:18px;font-family:sans-serif;";
      if (!document.body.contains(hostEl)) document.body.appendChild(hostEl);
    }
    return hostEl;
  }

  function openPanel(groupId) {
    try { if (window.THRealAudio && window.THRealAudio.playNpcVoice) window.THRealAudio.playNpcVoice(String(groupId || "").toLowerCase().indexOf("caulfield") >= 0 ? "caulfield" : "era_sukhothai"); } catch (_) {}
    if (groupId) activeGroup = groupId;
    activeQuestId = null;
    lastFeedback = "";
    var h = getHost();
    if (!h) return;
    h.style.display = "block";
    if (!h._thWisdomEscWired) {
      h._thWisdomEscWired = true;
      h.addEventListener("keydown", function (ev) {
        if (ev && ev.key === "Escape") {
          ev.preventDefault();
          if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
          ev.stopPropagation();
          if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
          closePanel();
        }
      });
    }
    renderPanel();
    var hd = h.querySelector("#th-wisdom-heading");
    if (hd) { try { hd.focus(); } catch (_) {} }
  }

  function closePanel() {
    if (hostEl) hostEl.style.display = "none";
    /* Pro Audio-Game Mode: silent clean return to walk stage */
    try {
      var stg = typeof document !== "undefined" ? document.getElementById("lw-walk-stage") : null;
      if (stg) stg.focus();
    } catch (_) {}
  }

  function renderPanel() {
    if (!hostEl) return;
    var tabs = NPC_GROUPS.map(function (g) {
      var act = activeGroup === g.id;
      return '<button type="button" data-wis-group="' + g.id + '" style="margin:4px;padding:8px 12px;border-radius:8px;border:2px solid ' + (act ? "#f59e0b" : "#475569") + ';background:' + (act ? "#451a03" : "#1e293b") + ';color:#fff;font-weight:bold;cursor:pointer;">' + esc(g.npcName) + "</button>";
    }).join("");

    var grp = NPC_GROUPS[0];
    for (var i = 0; i < NPC_GROUPS.length; i++) {
      if (NPC_GROUPS[i].id === activeGroup) { grp = NPC_GROUPS[i]; break; }
    }

    var body = "<h3>" + esc(grp.npcName) + "</h3>";
    body += "<p>สถานที่: " + esc(grp.place) + " | ผ่านเควสต์ความรู้แล้ว " + state.solvedIds.length + " / " + QUESTS.length + " เควสต์</p>";
    body += "<p>" + esc(grp.intro) + "</p>";

    if (lastFeedback) {
      body += '<div style="padding:10px;margin:10px 0;background:#1e293b;border-left:4px solid #38bdf8;border-radius:6px;">' + esc(lastFeedback) + "</div>";
    }

    if (activeGroup === "festival_stage") {
      body += '<div style="margin:12px 0;display:flex;flex-wrap:wrap;gap:10px;">';
      body += '<button type="button" id="th-wis-go-minigames" style="padding:10px 16px;background:#0369a1;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">เปิดมินิเกมประวัติศาสตร์ไทย (4 เกม)</button>';
      body += '<button type="button" id="th-wis-go-matching" style="padding:10px 16px;background:#7c3aed;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">เปิดมินิเกมจับคู่ยุคสมัย (10 คู่)</button>';
      body += "</div>";
    } else if (activeQuestId) {
      var q = getQuest(activeQuestId);
      if (q) {
        var done = state.solvedIds.indexOf(q.id) !== -1;
        body += '<div style="border:1px solid #f59e0b;padding:12px;border-radius:8px;margin-top:8px;">';
        body += "<h4>" + esc(q.title) + (done ? " (ผ่านแล้ว)" : " (รางวัล +" + q.exp + " EXP, +" + q.gold + " เหรียญ" + (q.talisman ? ", ยันต์ +" + q.talisman : "") + ")") + "</h4>";
        body += "<p>" + esc(q.story) + "</p>";
        q.choices.forEach(function (ch) {
          body += '<div style="margin:6px 0;"><button type="button" data-wis-ans="' + q.id + "|" + ch.key + '" style="width:100%;text-align:left;padding:10px 12px;background:#1e293b;color:#fff;border:1px solid #64748b;border-radius:8px;cursor:pointer;">' + esc(ch.key + ". " + ch.text) + "</button></div>";
        });
        body += '<button type="button" id="th-wis-back-list" style="margin-top:8px;padding:6px 12px;">กลับไปเลือกรายการเควสต์</button>';
        body += "</div>";
      }
    } else {
      var list = QUESTS.filter(function (q) { return q.group === activeGroup; });
      list.forEach(function (q) {
        var done = state.solvedIds.indexOf(q.id) !== -1;
        body += '<div style="border:1px solid #334155;padding:10px;margin:8px 0;border-radius:8px;">';
        body += "<strong>" + esc(q.title) + "</strong> " + (done ? "(ผ่านแล้ว)" : "(+" + q.exp + " EXP, +" + q.gold + " เหรียญ" + (q.talisman ? ", ยันต์กันแตก +1" : "") + ")") + " ";
        body += '<button type="button" data-wis-open="' + q.id + '" style="margin-left:8px;padding:6px 12px;background:#b45309;color:#fff;border:none;border-radius:6px;cursor:pointer;">' + (done ? "ทบทวน" : "รับเควสต์") + "</button>";
        body += "</div>";
      });
    }

    var prevWisSel = "";
    try {
      var aeW = (typeof document !== "undefined") ? document.activeElement : null;
      if (aeW && hostEl.contains(aeW)) {
        if (aeW.id) prevWisSel = "#" + aeW.id;
        else if (aeW.getAttribute("data-wis-group")) prevWisSel = '[data-wis-group="' + aeW.getAttribute("data-wis-group") + '"]';
        else if (aeW.getAttribute("data-wis-open")) prevWisSel = '[data-wis-open="' + aeW.getAttribute("data-wis-open") + '"]';
        else prevWisSel = "#th-wisdom-heading";
      }
    } catch (_) {}

    hostEl.innerHTML =
      '<div style="max-width:860px;margin:0 auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #475569;padding-bottom:8px;">' +
      '<h2 id="th-wisdom-heading" tabindex="-1" style="margin:0;color:#fbbf24;">เควสต์ปราชญ์ 5 สาระ นักสืบประวัติศาสตร์ และลานมินิเกม (คีย์ลัด Q)</h2>' +
      '<button type="button" id="th-wis-close" style="padding:8px 14px;background:#7f1d1d;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">ปิด (Esc)</button>' +
      "</div>" +
      '<div style="margin:10px 0;">' + tabs + "</div>" +
      "<div>" + body + "</div>" +
      "</div>";
    if (prevWisSel) {
      try {
        var nextW = hostEl.querySelector(prevWisSel) || hostEl.querySelector("#th-wisdom-heading");
        if (nextW && typeof nextW.focus === "function") nextW.focus();
      } catch (_) {}
    }

    var cb = hostEl.querySelector("#th-wis-close");
    if (cb) cb.onclick = closePanel;
    var bl = hostEl.querySelector("#th-wis-back-list");
    if (bl) bl.onclick = function () { activeQuestId = null; lastFeedback = ""; renderPanel(); };
    var mg1 = hostEl.querySelector("#th-wis-go-minigames");
    if (mg1) mg1.onclick = function () { launchMinigame("btn-open-minigames"); };
    var mg2 = hostEl.querySelector("#th-wis-go-matching");
    if (mg2) mg2.onclick = function () { launchMinigame("btn-view-matching-game"); };

    hostEl.querySelectorAll("[data-wis-group]").forEach(function (b) {
      b.onclick = function () { activeGroup = b.getAttribute("data-wis-group"); activeQuestId = null; lastFeedback = ""; renderPanel(); };
    });
    hostEl.querySelectorAll("[data-wis-open]").forEach(function (b) {
      b.onclick = function () { activeQuestId = b.getAttribute("data-wis-open"); lastFeedback = ""; renderPanel(); };
    });
    hostEl.querySelectorAll("[data-wis-ans]").forEach(function (b) {
      b.onclick = function () {
        var parts = b.getAttribute("data-wis-ans").split("|");
        answerQuest(parts[0], parts[1]);
        renderPanel();
      };
    });
  }

  var api = {
    version: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    NPC_GROUPS: NPC_GROUPS,
    QUESTS: QUESTS,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    openPanel: openPanel,
    closePanel: closePanel,
    answerQuest: answerQuest,
    launchMinigame: launchMinigame
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryNpcWisdom = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
