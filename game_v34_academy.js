/* ============================================================================
 * THAI HISTORY – LIFE THROUGH TIME (v34.0.0)
 * 8 Educational & Accessibility Systems Modal Drawer Engine (game_v34_academy.js)
 * ----------------------------------------------------------------------------
 * 1. Era & 5-Strand Mastery Certificates (PNG Canvas + Copy + cert_unlock.mp3)
 * 2. Daily History Challenge & Streak (Asia/Bangkok 5 Q/day, VPS + local fallback)
 * 3. Comprehensive Social Studies & History Exam Arena (6 Real Arenas, 96 Q)
 * 4. 60-Second 1-Button Spoken Audio Onboarding Guide (Pause/Resume/Skip/Transcript)
 * 5. Creator Profile & Game Info Drawer (พลเทพ เทพูปถัมภ์, WCAG 2.2 AA, CC0 Credits)
 * 6. Live Teacher Classroom Arena (6-digit code, linear scoreboard, UTF-8 BOM CSV)
 * 7. Interactive 3D Historical Audio Museum (4 Eras x 3 Exhibits = 12, Stereo + NPC)
 * 8. Blind-Sighted Co-op Chronicle (4 Era Missions, Online 2P VPS + Voice NPC Partner)
 *
 * Accessibility & Iron Rules:
 * - Opens exclusively as focus-trapped Modal Drawer; restores focus on Escape
 * - Strict WCAG 2.2 AA compliance: no application-role traps, no inline click handlers, no blocking browser dialogs
 * - ZERO unlabeled buttons; calm centralized screen-reader announcements
 * - Graceful 404/offline fallback to Local Practice / Simulation / NPC Partner Mode
 * ============================================================================ */
(function (root) {
  "use strict";

  var VERSION = "34.0.0";
  var STORAGE_CERTS_KEY = "th_v34_certificates_v1";
  var STORAGE_DAILY_KEY = "th_v34_daily_streak_v1";
  var STORAGE_MUSEUM_KEY = "th_v34_museum_journal_v1";
  var STORAGE_COOP_KEY = "th_v34_coop_progress_v1";
  var STORAGE_BLESSING_KEY = "th_v34_blessing_v1";

  var DRAWER_ID = "v34-academy-drawer";
  var activeFeature = null;
  var lastFocusedBeforeOpen = null;
  var drawerEl = null;
  var examTimerHandle = null;
  var onboardingTimerHandle = null;
  var classroomPollHandle = null;
  var coopPollHandle = null;

  // ===== 12 AUTHENTIC MUSEUM EXHIBITS (4 ERAS x 3 EXHIBITS) =====
  var MUSEUM_GALLERIES = [
    {
      eraId: "sukhothai",
      eraName: "ยุคอาณาจักรสุโขทัย (พ.ศ. 1792–1981)",
      guideRole: "guide_sukhothai",
      guideName: "พ่อครูราม (มัคคุเทศก์ยุคสุโขทัย)",
      greeting: "ยินดีต้อนรับสู่ห้องจัดแสดงกรุงสุโขทัยครับ ใช้ลูกศรซ้ายหรือขวาเดินเข้าหาจุดจัดแสดง เสียงระฆังและลมเมืองเก่าจะชัดขึ้นเมื่อเข้าใกล้ แล้วกด Enter เพื่อฟังเรื่องราวหลักฐานจริง",
      exhibits: [
        {
          id: "mus_skt_1",
          pos: -6,
          title: "ศิลาจารึกพ่อขุนรามคำแหง (หลักที่ 1)",
          year: "พ.ศ. 1826 (ประดิษฐ์ลายสือไทย) / จารึกหลักฐานราว พ.ศ. 1835",
          source: "พิพิธภัณฑสถานแห่งชาติ พระนคร / มรดกความทรงจำแห่งโลก ยูเนสโก พ.ศ. 2546",
          narration: "ศิลาจารึกหลักที่ 1 แกะสลักบนหินชนวนสีเขียวรูปสี่เหลี่ยมยอดมน บันทึกการประดิษฐ์ลายสือไทยเมื่อมหาศักราช 1205 ตรงกับ พ.ศ. 1826 พร้อมเล่าเรื่องการค้าเสรี การแขวนกระดิ่งร้องทุกข์หน้าประตูวัง และคำสอนเรื่องความยุติธรรมในสังคมสุโขทัย"
        },
        {
          id: "mus_skt_2",
          pos: 0,
          title: "เตาทุเรียงและเครื่องสังคโลกศรีสัชนาลัย",
          year: "พุทธศตวรรษที่ 19–21",
          source: "อุทยานประวัติศาสตร์ศรีสัชนาลัย กรมศิลปากร",
          narration: "เครื่องสังคโลกเคลือบสีเขียวไข่กาจากเตาทุเรียงเมืองศรีสัชนาลัยและสุโขทัย เป็นสินค้าส่งออกสำคัญทางเรือสำเภาไปยังหมู่เกาะอินโดนีเซีย ฟิลิปปินส์ และญี่ปุ่น แสดงให้เห็นภูมิปัญญาการเผาอุณหภูมิสูงและเครือข่ายการค้านานาชาติของไทยโบราณ"
        },
        {
          id: "mus_skt_3",
          pos: 6,
          title: "ทำนบพระร่วง (สรีดภงส์)",
          year: "สมัยสุโขทัย (พุทธศตวรรษที่ 19–20)",
          source: "อุทยานประวัติศาสตร์สุโขทัย กรมศิลปากร",
          narration: "สรีดภงส์หรือทำนบพระร่วงคือคันดินกักเก็บน้ำจากซอกเขาพระบาทใหญ่ แล้วผันน้ำผ่านคลองเสาหอเข้าสู่คูเมืองและตระพังทั้งสี่ในเมืองสุโขทัย เป็นภูมิปัญญาวิศวกรรมชลประทานที่ช่วยให้เมืองบนที่ดอนมีน้ำอุปโภคบริโภคตลอดปี"
        }
      ]
    },
    {
      eraId: "ayutthaya",
      eraName: "ยุคกรุงศรีอยุธยา (พ.ศ. 1893–2310)",
      guideRole: "guide_ayutthaya",
      guideName: "แม่ครูมณีจันทร์ (มัคคุเทศก์ยุคกรุงศรีอยุธยา)",
      greeting: "ขอต้อนรับสู่โถงประวัติศาสตร์กรุงศรีอยุธยาเจ้าค่ะ เดินซ้ายขวาฟังเสียงสายน้ำเจ้าพระยาและระนาดเอก เมื่อเข้าใกล้แท่นจัดแสดงแล้วกด Enter เพื่อรับฟังหลักฐานสำคัญ",
      exhibits: [
        {
          id: "mus_ayu_1",
          pos: -6,
          title: "พระไอยการตำแหน่งนาพลเรือนและนาทหารหัวเมือง",
          year: "พ.ศ. 1998 (รัชสมัยสมเด็จพระบรมไตรโลกนาถ)",
          source: "กฎหมายตราสามดวง / หอสมุดแห่งชาติ",
          narration: "พระไอยการฉบับนี้วางรากฐานการปฏิรูปการปกครองครั้งใหญ่ แยกฝ่ายทหารภายใต้สมุหกลาโหมออกจากฝ่ายพลเรือนภายใต้สมุหนายก และกำหนดระบบศักดินาอย่างเป็นลายลักษณ์อักษรเพื่อจัดระเบียบสิทธิ หน้าที่ และการยุติธรรมในราชอาณาจักร"
        },
        {
          id: "mus_ayu_2",
          pos: 0,
          title: "จดหมายเหตุลาลูแบร์ (Du Royaume de Siam)",
          year: "พ.ศ. 2230 (รัชสมัยสมเด็จพระนารายณ์มหาราช)",
          source: "บันทึกชั้นต้นโดย ซีมง เดอ ลาลูแบร์ ราชทูตฝรั่งเศส",
          narration: "ซีมง เดอ ลาลูแบร์ ราชทูตจากราชสำนักพระเจ้าหลุยส์ที่ 14 บันทึกสภาพบ้านเมือง การค้า ย่านชุมชนนานาชาติ ศาลยุติธรรม ดนตรี และการศึกษาของชาวสยามอย่างละเอียด เป็นหลักฐานชั้นต้นชิ้นเอกของประวัติศาสตร์อยุธยา"
        },
        {
          id: "mus_ayu_3",
          pos: 6,
          title: "หนังสือจินดามณี (แบบเรียนภาษาไทยเล่มแรก)",
          year: "สมัยสมเด็จพระนารายณ์มหาราช (พ.ศ. 2199–2231)",
          source: "พระโหราธิบดี / หอสมุดแห่งชาติ กรมศิลปากร",
          narration: "จินดามณีแต่งโดยพระโหราธิบดี รวบรวมหลักอักษรศาสตร์ การผันวรรณยุกต์ และฉันทลักษณ์โคลงฉันท์กาพย์กลอน เป็นตำราเรียนภาษาไทยเล่มแรกที่ช่วยวางมาตรฐานการใช้ภาษาไทยให้สืบทอดมาจนถึงปัจจุบัน"
        }
      ]
    },
    {
      eraId: "thonburi",
      eraName: "ยุคกรุงธนบุรี (พ.ศ. 2310–2325)",
      guideRole: "guide_thonburi",
      guideName: "ขุนศึกสมุทร (มัคคุเทศก์ยุคกรุงธนบุรี)",
      greeting: "สวัสดีสหายผู้มาเยือนห้องกรุงธนบุรีครับ ฟังเสียงสายลมริมป้อมยามค่ำและกลองสัญญาณ เดินซ้ายขวาเข้าใกล้แท่นจัดแสดงแล้วกด Enter เพื่อศึกษาการกอบกู้แผ่นดิน",
      exhibits: [
        {
          id: "mus_thb_1",
          pos: -6,
          title: "ป้อมวิไชยประสิทธิ์ (ป้อมวิไชยเยนทร์) ปากคลองบางกอกใหญ่",
          year: "สร้างตั้งแต่ พ.ศ. 2231 และเป็นปราการหลักกรุงธนบุรี พ.ศ. 2310",
          source: "กองทัพเรือ / กรมศิลปากร",
          narration: "ป้อมวิไชยประสิทธิ์ตั้งอยู่จุดยุทธศาสตร์ปากคลองบางกอกใหญ่ริมฝั่งตะวันตกแม่น้ำเจ้าพระยา สมเด็จพระเจ้าตากสินมหาราชทรงใช้เป็นปราการสำคัญป้องกันพระนครและควบคุมการเดินเรือค้าขายเข้าออกปากอ่าว"
        },
        {
          id: "mus_thb_2",
          pos: 0,
          title: "สมุดภาพไตรภูมิฉบับหลวงกรุงธนบุรี",
          year: "พ.ศ. 2319 (รัชสมัยสมเด็จพระเจ้าตากสินมหาราช)",
          source: "หอสมุดแห่งชาติ กรมศิลปากร",
          narration: "แม้บ้านเมืองเพิ่งผ่านศึกสงคราม สมเด็จพระเจ้าตากสินมหาราชทรงพระกรุณาโปรดเกล้าฯ ให้ช่างหลวงวาดสมุดภาพไตรภูมิฉบับกรุงธนบุรีขนาดใหญ่ใน พ.ศ. 2319 เพื่อฟื้นฟูพระพุทธศาสนา จิตรกรรม และอักษรศาสตร์ของชาติ"
        },
        {
          id: "mus_thb_3",
          pos: 6,
          title: "พระราชวังเดิมกรุงธนบุรีและการค้าสำเภาจีน",
          year: "พ.ศ. 2310–2325",
          source: "มูลนิธิอนุรักษ์โบราณสถานในพระราชวังเดิม",
          narration: "พระราชวังเดิมเป็นศูนย์กลางการกอบกู้เอกราชและฟื้นฟูเศรษฐกิจหลังเสียกรุง ทรงส่งเสริมการค้าสำเภากับจีนเพื่อนำเข้าข้าวสารและสิ่งของจำเป็นมาแจกจ่ายราษฎร จนบ้านเมืองกลับคืนสู่ความมั่นคงภายในเวลาเพียง 15 ปี"
        }
      ]
    },
    {
      eraId: "rattanakosin",
      eraName: "ยุคกรุงรัตนโกสินทร์ (พ.ศ. 2325–ปัจจุบัน)",
      guideRole: "guide_rattanakosin",
      guideName: "คุณหญิงรัตนา (มัคคุเทศก์หอจดหมายเหตุรัตนโกสินทร์)",
      greeting: "ยินดีต้อนรับสู่โถงประวัติศาสตร์กรุงรัตนโกสินทร์ค่ะ เดินซ้ายขวาฟังเสียงระฆังประสานในโถงจดหมายเหตุ เมื่อถึงแท่นจัดแสดงแล้วกด Enter เพื่อรับฟังคำบรรยาย",
      exhibits: [
        {
          id: "mus_rtk_1",
          pos: -6,
          title: "กฎหมายตราสามดวง",
          year: "พ.ศ. 2347 (รัชสมัยพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช)",
          source: "หอสมุดแห่งชาติ กรมศิลปากร",
          narration: "รัชกาลที่ 1 ทรงตั้งคณะกรรมการชำระกฎหมายเก่าที่กระจัดกระจายจากสมัยอยุธยาใน พ.ศ. 2347 แล้วประทับตราพระราชสีห์ พระคชสีห์ และบัวแก้วไว้เป็นหลักฐาน ใช้เป็นแม่บทความยุติธรรมของสยามยาวนานกว่าหนึ่งศตวรรษ"
        },
        {
          id: "mus_rtk_2",
          pos: 0,
          title: "พระราชบัญญัติทาส ร.ศ. 124 (การเลิกทาสโดยสันติวิธี)",
          year: "1 เมษายน พ.ศ. 2448 (รัชสมัยพระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว)",
          source: "ราชกิจจานุเบกษา ร.ศ. 124",
          narration: "รัชกาลที่ 5 ทรงดำเนินการเลิกทาสแบบค่อยเป็นค่อยไปตั้งแต่ พ.ศ. 2417 จนตรา พ.ร.บ.ทาส ร.ศ. 124 ในวันที่ 1 เมษายน พ.ศ. 2448 ทำให้ประเทศไทยเลิกทาสสำเร็จโดยไม่เกิดสงครามกลางเมืองและมอบอิสรภาพแก่พลเมืองทุกคน"
        },
        {
          id: "mus_rtk_3",
          pos: 6,
          title: "รัฐธรรมนูญแห่งราชอาณาจักรสยามฉบับถาวร พ.ศ. 2475",
          year: "10 ธันวาคม พ.ศ. 2475 (รัชสมัยพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว)",
          source: "พิพิธภัณฑ์รัฐสภา / สถาบันพระปกเกล้า",
          narration: "ภายหลังการเปลี่ยนแปลงการปกครองเมื่อ 24 มิถุนายน พ.ศ. 2475 พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัวพระราชทานรัฐธรรมนูญฉบับถาวรเมื่อวันที่ 10 ธันวาคม พ.ศ. 2475 ณ พระที่นั่งอนันตสมาคม เป็นหมุดหมายสำคัญของระบอบประชาธิปไตยไทย"
        }
      ]
    }
  ];

  // ===== 4 BLIND-SIGHTED CO-OP CHRONICLE MISSIONS (1 PER ERA) =====
  var COOP_MISSIONS = [
    {
      id: "coop_sukhothai",
      eraId: "sukhothai",
      eraName: "ภารกิจที่ 1: รหัสศิลาจารึกแห่งสุโขทัย",
      description: "ร่วมมือกันค้นหาหีบจารึกโบราณในเมืองเก่าสุโขทัย หน่วยฟังเสียงจับทิศทางบีคอน นักจดหมายเหตุไขรหัสปี พ.ศ. เพื่อเปิดกลไก",
      stages: [
        {
          beaconDir: "left",
          beaconPan: -0.85,
          scoutPrompt: "ฟังเสียงบีคอนสเตอริโอเพื่อหาทิศของแท่นศิลาจารึก แล้วส่งพิกัดให้คู่หู",
          archivistClue: "ศิลาจารึกหลักที่ 1 ระบุปีที่พ่อขุนรามคำแหงทรงประดิษฐ์ลายสือไทยตรงกับปี พ.ศ. ใด?",
          archivistChoices: ["พ.ศ. 1792", "พ.ศ. 1826", "พ.ศ. 1893", "พ.ศ. 2310"],
          archivistAnswerIndex: 1,
          successNote: "กลไกศิลาเปิดออก! พบหลักฐานลายสือไทย พ.ศ. 1826"
        },
        {
          beaconDir: "right",
          beaconPan: 0.85,
          scoutPrompt: "เสียงน้ำไหลจากทำนบพระร่วงดังมาจากอีกด้าน ฟังเสียงบีคอนแล้วระบุทิศให้คู่หู",
          archivistClue: "ชื่อระบบชลประทานโบราณของสุโขทัยที่กักเก็บน้ำจากเขาพระบาทใหญ่คือข้อใด?",
          archivistChoices: ["สรีดภงส์ (ทำนบพระร่วง)", "คลองแสนแสบ", "เขื่อนป่าสักชลสิทธิ์", "ป้อมวิไชยประสิทธิ์"],
          archivistAnswerIndex: 0,
          successNote: "ประตูชลประทานเปิดสำเร็จ! ภารกิจสุโขทัยลุล่วง 100%"
        }
      ]
    },
    {
      id: "coop_ayutthaya",
      eraId: "ayutthaya",
      eraName: "ภารกิจที่ 2: หอจดหมายเหตุราชทูตกรุงศรีอยุธยา",
      description: "ตามหาพระราชสาส์นเจริญสัมพันธไมตรีสมัยสมเด็จพระนารายณ์มหาราช",
      stages: [
        {
          beaconDir: "center",
          beaconPan: 0,
          scoutPrompt: "เสียงบีคอนจากห้องเก็บพระราชสาส์นดังขึ้น จับทิศทางซ้าย กลาง หรือขวา แล้วส่งให้คู่หู",
          archivistClue: "หัวหน้าคณะราชทูตไทยที่เดินทางไปเข้าเฝ้าพระเจ้าหลุยส์ที่ 14 แห่งฝรั่งเศสใน พ.ศ. 2229 คือผู้ใด?",
          archivistChoices: ["ออกพระวิสุทธสุนทร (โกษาปาน)", "พระโหราธิบดี", "เจ้าพระยาบดินทรเดชา", "พ่อขุนผาเมือง"],
          archivistAnswerIndex: 0,
          successNote: "รหัสโกษาปานถูกต้อง! ตู้พระราชสาส์นปลดล็อกแล้ว"
        },
        {
          beaconDir: "left",
          beaconPan: -0.85,
          scoutPrompt: "เสียงบีคอนชุดที่สองดังจากฝั่งคลังตำรา ฟังทิศแล้วแจ้งคู่หู",
          archivistClue: "แบบเรียนภาษาไทยเล่มแรกที่แต่งโดยพระโหราธิบดีในสมัยอยุธยาคือเรื่องใด?",
          archivistChoices: ["ไตรภูมิพระร่วง", "จินดามณี", "กฎหมายตราสามดวง", "พระราชพงศาวดารกรุงธนบุรี"],
          archivistAnswerIndex: 1,
          successNote: "พบต้นฉบับจินดามณีครบสมบูรณ์! ภารกิจอยุธยาสำเร็จ 100%"
        }
      ]
    },
    {
      id: "coop_thonburi",
      eraId: "thonburi",
      eraName: "ภารกิจที่ 3: สัญญาณป้อมวิไชยประสิทธิ์กรุงธนบุรี",
      description: "ประสานงานนำเรือเสบียงผ่านปากคลองบางกอกใหญ่ในยามค่ำคืน",
      stages: [
        {
          beaconDir: "right",
          beaconPan: 0.85,
          scoutPrompt: "ฟังเสียงสัญญาณบีคอนจากแนวป้อมริมน้ำ แล้วส่งทิศให้คู่หูเปิดไฟสัญญาณ",
          archivistClue: "สมเด็จพระเจ้าตากสินมหาราชทรงกอบกู้เอกราชและสถาปนากรุงธนบุรีขึ้นในปี พ.ศ. ใด?",
          archivistChoices: ["พ.ศ. 1893", "พ.ศ. 2135", "พ.ศ. 2310", "พ.ศ. 2325"],
          archivistAnswerIndex: 2,
          successNote: "ไฟสัญญาณ พ.ศ. 2310 สว่างขึ้น เรือเสบียงเข้าสู่คลองปลอดภัย!"
        },
        {
          beaconDir: "center",
          beaconPan: 0,
          scoutPrompt: "บีคอนนำทางสู่พระราชวังเดิมดังขึ้นแล้ว ฟังทิศทางให้แม่นยำ",
          archivistClue: "วรรณกรรมภาพจิตรกรรมล้ำค่าที่โปรดเกล้าฯ ให้จัดทำใน พ.ศ. 2319 สมัยกรุงธนบุรีคือข้อใด?",
          archivistChoices: ["สมุดภาพไตรภูมิฉบับกรุงธนบุรี", "สนธิสัญญาเบาว์ริง", "ศิลาจารึกวัดศรีชุม", "พ.ร.บ.ทาส ร.ศ. 124"],
          archivistAnswerIndex: 0,
          successNote: "ภารกิจกรุงธนบุรีสำเร็จสมบูรณ์! ปกป้องคลังศิลปวัฒนธรรมได้ครบถ้วน"
        }
      ]
    },
    {
      id: "coop_rattanakosin",
      eraId: "rattanakosin",
      eraName: "ภารกิจที่ 4: หอเกียรติยศการปฏิรูปกรุงรัตนโกสินทร์",
      description: "ไขรหัสเอกสารประวัติศาสตร์สำคัญแห่งกรุงรัตนโกสินทร์เพื่อปลดล็อกหอจดหมายเหตุ",
      stages: [
        {
          beaconDir: "left",
          beaconPan: -0.85,
          scoutPrompt: "เสียงบีคอนจากห้องเอกสารปฏิรูปสมัยรัชกาลที่ 5 ดังขึ้น ระบุทิศทางให้คู่หู",
          archivistClue: "พระราชบัญญัติทาส ร.ศ. 124 ซึ่งเป็นการเลิกทาสอย่างสมบูรณ์โดยสันติวิธีประกาศใช้ในปี พ.ศ. ใด?",
          archivistChoices: ["พ.ศ. 2347", "พ.ศ. 2398", "พ.ศ. 2448", "พ.ศ. 2475"],
          archivistAnswerIndex: 2,
          successNote: "ปลดล็อกหอเอกสารการเลิกทาส พ.ศ. 2448 สำเร็จ!"
        },
        {
          beaconDir: "right",
          beaconPan: 0.85,
          scoutPrompt: "ฟังเสียงบีคอนสุดท้ายที่โถงรัฐธรรมนูญแล้วส่งพิกัดให้คู่หู",
          archivistClue: "พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัวพระราชทานรัฐธรรมนูญแห่งราชอาณาจักรสยามฉบับถาวรเมื่อวันใด?",
          archivistChoices: ["6 เมษายน พ.ศ. 2325", "18 เมษายน พ.ศ. 2398", "10 ธันวาคม พ.ศ. 2475", "1 เมษายน พ.ศ. 2472"],
          archivistAnswerIndex: 2,
          successNote: "ปลดล็อกหอเกียรติยศรัตนโกสินทร์สำเร็จ 100%! ยินดีด้วยกับทีมคู่หูต่างสาย"
        }
      ]
    }
  ];

  // ===== 60-SECOND SPOKEN AUDIO ONBOARDING CHAPTERS =====
  var ONBOARDING_CHAPTERS = [
    {
      id: "ob_1",
      sec: 12,
      sfx: "exam_open",
      title: "ตอนที่ 1 (0–12 วินาที): ยินดีต้อนรับสู่ THAI HISTORY",
      script: "ยินดีต้อนรับสู่เกม THAI HISTORY LIFE THROUGH TIME รุ่น 34.0.0 เกมออนไลน์ประวัติศาสตร์ไทยและสังคมศึกษาแบบเรียนร่วม ออกแบบให้ผู้เล่นตาบอดและตาดีเล่นด้วยกันได้เต็มรูปแบบผ่านเสียงสามมิติและโปรแกรมอ่านหน้าจอ"
    },
    {
      id: "ob_2",
      sec: 12,
      sfx: "coop_beacon",
      title: "ตอนที่ 2 (12–24 วินาที): วิธีเดินและฟังโลกสด",
      script: "วิธีเดินในโลกเกม ใช้ปุ่มลูกศรขึ้น ลง ซ้าย และขวาสำหรับเดิน 4 ทิศทางเท่านั้น ฟังเสียงฝีเท้าและเสียงสิ่งแวดล้อมรอบตัว และกดปุ่ม S เพื่อสแกนสำรวจบุคคลและสถานที่ใกล้เคียงได้ทุกเมื่อ"
    },
    {
      id: "ob_3",
      sec: 12,
      sfx: "exam_correct",
      title: "ตอนที่ 3 (24–36 วินาที): ปุ่มลัดหัวใจหลัก W A S D G",
      script: "จำปุ่มลัดหลักง่ายๆ ครับ ปุ่ม W ดูรายชื่อผู้เล่นออนไลน์ ปุ่ม A โจมตี ปุ่ม S สแกนรอบตัว ปุ่ม D เปิดกระเป๋า กด Shift+Enter ฟังรายละเอียดไอเทม กด Enter เพื่อใช้ และกดปุ่ม G เพื่อหลบและสวนกลับเมื่อบอสโลกส่งสัญญาณเตือน"
    },
    {
      id: "ob_4",
      sec: 12,
      sfx: "classroom_join",
      title: "ตอนที่ 4 (36–48 วินาที): ข่าวสารยุคสมัยและเมนูหลัก F2",
      script: "กดปุ่ม T ฟังเวลาและฤดูกาล กด K เปิดคลังความรู้ 5 สาระ กด N ฟังข่าวสารประจำยุค และกดปุ่ม F2 เพื่อเปิดเมนูหลักซึ่งรวมสนามประลองข้อสอบ 6 สนาม ห้องเรียนสดครู 6 หลัก พิพิธภัณฑ์เสียง และภารกิจคู่หูไว้ครบในที่เดียว"
    },
    {
      id: "ob_5",
      sec: 12,
      sfx: "cert_unlock",
      title: "ตอนที่ 5 (48–60 วินาที): เป้าหมายและพร้อมออกเดินทาง",
      script: "เป้าหมายของคุณคือผจญภัยข้าม 4 ยุคประวัติศาสตร์ไทย ทำภารกิจรายวัน สะสมเกียรติบัตรดิจิทัล และเรียนรู้ร่วมกับเพื่อนๆ กดปุ่ม Escape ได้ทุกเมื่อเพื่อปิดหน้าต่างกลับสู่เกม ขอให้สนุกกับการเดินทางข้ามกาลเวลาครับ"
    }
  ];

  // ===== SHARED HELPERS =====
  function escHtml(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeJsonParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function lsGet(key, fallback) {
    try {
      if (!root || !root.localStorage) return fallback;
      var v = root.localStorage.getItem(key);
      return v === null ? fallback : safeJsonParse(v, fallback);
    } catch (_) {
      return fallback;
    }
  }

  function lsSet(key, val) {
    try {
      if (!root || !root.localStorage) return false;
      root.localStorage.setItem(key, JSON.stringify(val));
      try {
        if (root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.syncCloudSaveSoon === "function") {
          root.ThaiHistoryOnline.syncCloudSaveSoon();
        }
      } catch (_) {}
      return true;
    } catch (_) {
      return false;
    }
  }

  function getExamBank() {
    return (root && root.ThaiHistoryExamBank) || null;
  }

  function getStudio() {
    return (root && root.ThaiHistoryV34AudioStudio) || null;
  }

  function getVps() {
    return (root && root.ThaiHistoryVpsClient) || null;
  }

  function getUD() {
    return (root && root.ThaiHistoryUD) || null;
  }

  function notifySoundVisual(tag, text, level, hapticKind) {
    var ud = getUD();
    if (!ud) return;
    if (text && typeof ud.showSoundCaption === "function") {
      try { ud.showSoundCaption(tag, text, level || "info"); } catch (_) {}
    }
    if (hapticKind && typeof ud.vibrate === "function") {
      try { ud.vibrate(hapticKind); } catch (_) {}
    }
  }

  function announcePolite(msg, priority) {
    var clean = String(msg || "").trim();
    if (!clean) return;
    var mode = (priority === "assertive" || priority === "emergency") ? priority : "polite";
    try {
      if (root && root.ThaiHistoryAnnouncer && typeof root.ThaiHistoryAnnouncer.announce === "function") {
        root.ThaiHistoryAnnouncer.announce(clean, mode, mode === "polite" ? 250 : 0, mode === "emergency" ? { emergency: true, force: true } : undefined);
        return;
      }
      if (root && typeof root.thAnnounce === "function") {
        root.thAnnounce(clean, mode);
        return;
      }
      if (root && typeof root.announce === "function") {
        root.announce(clean, mode);
        return;
      }
    } catch (_) {}
    var live = drawerEl ? drawerEl.querySelector("#v34-drawer-live") : null;
    if (live) live.textContent = clean;
  }

  function getPlayerDisplayName() {
    try {
      if (root && root.gameState && root.gameState.playerName) return String(root.gameState.playerName);
      var vps = getVps();
      if (vps && typeof vps.getState === "function") {
        var st = vps.getState();
        if (st && st.player && st.player.displayName) return String(st.player.displayName);
      }
      if (root && root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.getDisplayName === "function") {
        var dn = root.ThaiHistoryOnlineAccount.getDisplayName();
        if (dn) return String(dn);
      }
    } catch (_) {}
    return "นักผจญภัยประวัติศาสตร์ไทย";
  }

  function awardNonP2WExp(expAmount, reason) {
    var amt = Math.max(0, Math.min(500, Number(expAmount || 0)));
    if (!amt) return;
    try {
      if (root && root.ThaiHistoryRPG && typeof root.ThaiHistoryRPG.addExp === "function") {
        root.ThaiHistoryRPG.addExp(amt, reason || "v34_academy");
      } else if (root && root.gameState && typeof root.gameState.exp === "number") {
        root.gameState.exp += amt;
      }
    } catch (_) {}
  }

  function formatThaiDate(tsOrIso) {
    var d = tsOrIso ? new Date(tsOrIso) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    var beYear = d.getFullYear() + 543;
    return d.getDate() + " " + months[d.getMonth()] + " พ.ศ. " + beYear;
  }

  function copyPlainText(text, onDone) {
    var str = String(text || "");
    if (root && root.navigator && root.navigator.clipboard && typeof root.navigator.clipboard.writeText === "function") {
      root.navigator.clipboard.writeText(str).then(
        function () { if (onDone) onDone(true); },
        function () { if (onDone) onDone(false); }
      );
      return;
    }
    try {
      var doc = root && root.document;
      if (!doc || !doc.body) { if (onDone) onDone(false); return; }
      var ta = doc.createElement("textarea");
      ta.value = str;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      doc.body.appendChild(ta);
      ta.select();
      var ok = doc.execCommand && doc.execCommand("copy");
      doc.body.removeChild(ta);
      if (onDone) onDone(Boolean(ok));
    } catch (_) {
      if (onDone) onDone(false);
    }
  }

  function downloadBlobFile(filename, blob) {
    try {
      var doc = root && root.document;
      var URLApi = root && root.URL;
      if (!doc || !URLApi || typeof URLApi.createObjectURL !== "function") return false;
      var href = URLApi.createObjectURL(blob);
      var a = doc.createElement("a");
      a.href = href;
      a.download = filename;
      doc.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { doc.body.removeChild(a); } catch (_) {}
        try { URLApi.revokeObjectURL(href); } catch (_) {}
      }, 250);
      return true;
    } catch (_) {
      return false;
    }
  }

  // ===== 1. DIGITAL MASTERY CERTIFICATES =====
  function listCertificates() {
    var arr = lsGet(STORAGE_CERTS_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function makeCertCode(categoryId, scorePct, dateKey) {
    var base = String(categoryId || "GEN").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    var fallbackDay = new Date(Date.now() + 7 * 3600000).toISOString().slice(2, 10).replace(/-/g, "");
    var dayPart = String(dateKey || "").replace(/-/g, "").slice(2, 8) || fallbackDay;
    var sum = 0;
    var seed = base + ":" + scorePct + ":" + dayPart + ":" + getPlayerDisplayName();
    for (var i = 0; i < seed.length; i++) sum = ((sum * 31) + seed.charCodeAt(i)) >>> 0;
    return "TH-CERT-" + base + "-" + dayPart + "-" + (sum % 9000 + 1000);
  }

  function unlockCertificate(opts) {
    var o = opts || {};
    var categoryId = String(o.categoryId || "general");
    var title = String(o.title || "เกียรติบัตรพิชิตความรู้ประวัติศาสตร์ไทย");
    var scorePct = Math.max(0, Math.min(100, Math.round(Number(o.scorePct || 0))));
    if (scorePct < 80) {
      return { ok: false, unlocked: false, reason: "SCORE_BELOW_80" };
    }
    var bank = getExamBank();
    var dateKey = bank ? bank.getBangkokDateString() : new Date().toISOString().slice(0, 10);
    var certs = listCertificates();
    var existingIdx = -1;
    for (var i = 0; i < certs.length; i++) {
      if (certs[i].categoryId === categoryId) { existingIdx = i; break; }
    }
    var certObj = {
      id: existingIdx >= 0 ? certs[existingIdx].id : makeCertCode(categoryId, scorePct, dateKey),
      categoryId: categoryId,
      title: title,
      playerName: String(o.playerName || getPlayerDisplayName()),
      scorePct: existingIdx >= 0 ? Math.max(certs[existingIdx].scorePct, scorePct) : scorePct,
      dateKey: dateKey,
      dateThai: formatThaiDate(Date.now()),
      detail: String(o.detail || "ผ่านเกณฑ์มาตรฐาน 80% ขึ้นไปในเกม THAI HISTORY – LIFE THROUGH TIME v34.0.0"),
      unlockedAt: Date.now()
    };
    if (existingIdx >= 0) {
      certs[existingIdx] = certObj;
    } else {
      certs.unshift(certObj);
    }
    lsSet(STORAGE_CERTS_KEY, certs);
    var studio = getStudio();
    if (studio) studio.playSfx("cert_unlock");
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerCelebration === "function") {
        window.ThaiHistoryVisualStage.triggerCelebration("cert", "ปลดล็อกเกียรติบัตร: " + certObj.title);
      }
    } catch (_) {}
    return { ok: true, unlocked: true, isNew: existingIdx < 0, certificate: certObj };
  }

  function buildCertificateText(cert) {
    if (!cert) return "";
    return [
      "เกียรติบัตรดิจิทัล — THAI HISTORY: LIFE THROUGH TIME (v34.0.0)",
      "ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า: " + cert.playerName,
      "ได้ผ่านเกณฑ์การเรียนรู้ระดับดีเยี่ยมในหมวด: " + cert.title,
      "ผลคะแนน: ร้อยละ " + cert.scorePct,
      "วันที่ผ่านเกณฑ์: " + cert.dateThai,
      "รหัสยืนยันเกียรติบัตร (Certificate ID): " + cert.id,
      "รายละเอียด: " + cert.detail
    ].join("\n");
  }

  function renderCertificateCanvas(canvasEl, cert) {
    if (!canvasEl || !cert || typeof canvasEl.getContext !== "function") return false;
    var ctx = canvasEl.getContext("2d");
    if (!ctx) return false;
    var w = canvasEl.width || 960;
    var h = canvasEl.height || 640;
    // Parchment & gold ceremonial border
    ctx.fillStyle = "#fcf8ee";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#b8860b";
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = "#5c3d0c";
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, w - 76, h - 76);

    ctx.textAlign = "center";
    ctx.fillStyle = "#5c3d0c";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("เกียรติบัตรดิจิทัลพิชิตประวัติศาสตร์และสังคมศึกษา", w / 2, 118);

    ctx.fillStyle = "#8a5a00";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("THAI HISTORY – LIFE THROUGH TIME (v34.0.0)", w / 2, 158);

    ctx.fillStyle = "#222222";
    ctx.font = "22px sans-serif";
    ctx.fillText("ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า", w / 2, 224);

    ctx.fillStyle = "#1b3a5c";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(cert.playerName, w / 2, 286);

    ctx.fillStyle = "#222222";
    ctx.font = "24px sans-serif";
    ctx.fillText("ได้ผ่านเกณฑ์การทดสอบและเรียนรู้ในระดับดีเยี่ยม (ร้อยละ " + cert.scorePct + ")", w / 2, 348);

    ctx.fillStyle = "#7a2e00";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(cert.title, w / 2, 404);

    ctx.fillStyle = "#333333";
    ctx.font = "20px sans-serif";
    ctx.fillText("ให้ไว้ ณ วันที่ " + cert.dateThai, w / 2, 474);
    ctx.fillText("รหัสยืนยันเกียรติบัตร: " + cert.id, w / 2, 514);

    ctx.fillStyle = "#5c3d0c";
    ctx.font = "18px sans-serif";
    ctx.fillText("พัฒนาเพื่อการศึกษาแบบเรียนร่วมสำหรับทุกคน โดย พลเทพ เทพูปถัมภ์", w / 2, 570);
    return true;
  }

  function downloadCertificatePng(cert) {
    try {
      var doc = root && root.document;
      if (!doc) return false;
      var canvas = doc.createElement("canvas");
      canvas.width = 960;
      canvas.height = 640;
      if (!renderCertificateCanvas(canvas, cert)) return false;
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob(function (blob) {
          if (blob) downloadBlobFile("thai-history-cert-" + cert.id + ".png", blob);
        }, "image/png");
        return true;
      }
      var dataUrl = canvas.toDataURL("image/png");
      var a = doc.createElement("a");
      a.href = dataUrl;
      a.download = "thai-history-cert-" + cert.id + ".png";
      doc.body.appendChild(a);
      a.click();
      doc.body.removeChild(a);
      return true;
    } catch (_) {
      return false;
    }
  }

  // ===== 2. DAILY HISTORY CHALLENGE & STREAK =====
  var dailyState = {
    mode: "local",
    notice: "",
    dateKey: "",
    questions: [],
    currentIndex: 0,
    answers: [],
    submitted: false,
    streak: 0,
    bestStreak: 0,
    totalScore: 0,
    completedToday: false,
    lastResult: null
  };

  function getLocalDailyRecord() {
    var rec = lsGet(STORAGE_DAILY_KEY, { streak: 0, bestStreak: 0, totalScore: 0, lastDateKey: "", history: {} });
    return rec && typeof rec === "object" ? rec : { streak: 0, bestStreak: 0, totalScore: 0, lastDateKey: "", history: {} };
  }

  function isConsecutiveDay(prevDateKey, currDateKey) {
    if (!prevDateKey || !currDateKey) return false;
    var p = Date.parse(prevDateKey + "T00:00:00Z");
    var c = Date.parse(currDateKey + "T00:00:00Z");
    if (isNaN(p) || isNaN(c)) return false;
    return Math.round((c - p) / 86400000) === 1;
  }

  function loadDailyChallenge() {
    var bank = getExamBank();
    var localPack = bank ? bank.getDailyChallengeQuestions() : { dateKey: new Date().toISOString().slice(0, 10), questions: [] };
    var localRec = getLocalDailyRecord();

    dailyState.dateKey = localPack.dateKey;
    dailyState.questions = localPack.questions.slice();
    dailyState.currentIndex = 0;
    dailyState.answers = [];
    dailyState.submitted = Boolean(localRec.history && localRec.history[localPack.dateKey]);
    dailyState.completedToday = dailyState.submitted;
    dailyState.streak = Number(localRec.streak || 0);
    dailyState.bestStreak = Number(localRec.bestStreak || 0);
    dailyState.totalScore = Number(localRec.totalScore || 0);
    dailyState.mode = "local";
    dailyState.notice = "";

    var vps = getVps();
    if (!vps || typeof vps.getDailyChallenge !== "function") {
      dailyState.notice = "โหมดซ้อมในเครื่อง (บันทึกสถิติลงเครื่องอัตโนมัติ)";
      return Promise.resolve({ ok: true, mode: "local", state: dailyState });
    }
    return vps.getDailyChallenge().then(function (res) {
      if (res && res.ok && res.data && res.data.ok) {
        var d = res.data;
        dailyState.mode = "vps";
        dailyState.notice = "เชื่อมต่อภารกิจรายวันบนเซิร์ฟเวอร์ VPS สำเร็จ (ตรวจคะแนนโดยเซิร์ฟเวอร์)";
        if (d.dateKey) {
          dailyState.dateKey = d.dateKey;
        }
        if (Array.isArray(d.questions) && d.questions.length > 0) {
          dailyState.questions = d.questions.map(function (q) {
            var qid = q.questionId || q.id;
            return Object.assign({}, q, { id: qid, questionId: qid });
          });
        } else if (d.dateKey && bank) {
          dailyState.questions = bank.getDailyChallengeQuestions(d.dateKey).questions;
        }
        dailyState.streak = Math.max(dailyState.streak, Number(d.streak || 0));
        dailyState.bestStreak = Math.max(dailyState.bestStreak, Number(d.bestStreak || 0));
        dailyState.totalScore = Math.max(dailyState.totalScore, Number(d.totalScore || 0));
        dailyState.completedToday = Boolean(d.completedToday || dailyState.completedToday);
        dailyState.submitted = dailyState.completedToday;
        return { ok: true, mode: "vps", state: dailyState };
      }
      dailyState.mode = "local";
      dailyState.notice = "เซิร์ฟเวอร์ยังไม่ได้อัปเดตภารกิจรายวันรุ่น v34.0.0 จึงสลับเข้าสู่โหมดซ้อมในเครื่องให้อัตโนมัติครับ";
      return { ok: true, mode: "local", fallback: true, state: dailyState };
    }).catch(function () {
      dailyState.mode = "local";
      dailyState.notice = "กำลังทำงานในโหมดซ้อมในเครื่อง (บันทึกสถิติต่อเนื่องลงเครื่องให้เรียบร้อย)";
      return { ok: true, mode: "local", fallback: true, state: dailyState };
    });
  }

  function submitDailyChallenge() {
    var qs = dailyState.questions;
    var dateKey = dailyState.dateKey;
    var submittedAnswers = qs.map(function (q, idx) {
      var picked = dailyState.answers[idx];
      var choiceIndex = (picked === undefined || picked === null) ? -1 : Number(picked);
      return {
        questionId: q.questionId || q.id,
        choiceIndex: Number.isInteger(choiceIndex) ? choiceIndex : -1
      };
    });

    function finalizeDailyOutcome(correctCount, total, overrides) {
      var ov = overrides && typeof overrides === "object" ? overrides : {};
      var safeTotal = Math.max(1, Number(total || qs.length || 1));
      var safeCorrect = Math.max(0, Math.min(safeTotal, Number(correctCount || 0)));
      var pct = Math.round((safeCorrect / safeTotal) * 100);

      var rec = getLocalDailyRecord();
      if (!rec.history) rec.history = {};
      var alreadyDone = Boolean(rec.history[dateKey]);
      if (!alreadyDone) {
        if (typeof ov.streak === "number") {
          rec.streak = ov.streak;
        } else if (isConsecutiveDay(rec.lastDateKey, dateKey)) {
          rec.streak = Number(rec.streak || 0) + 1;
        } else {
          rec.streak = 1;
        }
        rec.bestStreak = typeof ov.bestStreak === "number"
          ? Math.max(Number(rec.bestStreak || 0), ov.bestStreak)
          : Math.max(Number(rec.bestStreak || 0), rec.streak);
        rec.totalScore = typeof ov.totalScore === "number"
          ? Math.max(Number(rec.totalScore || 0), ov.totalScore)
          : (Number(rec.totalScore || 0) + safeCorrect * 20);
        rec.lastDateKey = dateKey;
        rec.history[dateKey] = { correct: safeCorrect, total: safeTotal, pct: pct, ts: Date.now() };
        lsSet(STORAGE_DAILY_KEY, rec);
        if (!ov.fromServer) {
          awardNonP2WExp(safeCorrect * 30 + 25, "daily_history_challenge");
        }
      } else if (ov.fromServer) {
        if (typeof ov.streak === "number") rec.streak = ov.streak;
        if (typeof ov.bestStreak === "number") rec.bestStreak = ov.bestStreak;
        if (typeof ov.totalScore === "number") rec.totalScore = ov.totalScore;
        lsSet(STORAGE_DAILY_KEY, rec);
      }

      dailyState.streak = typeof ov.streak === "number" ? ov.streak : rec.streak;
      dailyState.bestStreak = typeof ov.bestStreak === "number" ? ov.bestStreak : rec.bestStreak;
      dailyState.totalScore = typeof ov.totalScore === "number" ? ov.totalScore : rec.totalScore;
      dailyState.submitted = true;
      dailyState.completedToday = true;

      var certMsg = "";
      if (pct >= 80) {
        var cRes = unlockCertificate({
          categoryId: "daily_challenge",
          title: "ภารกิจท้าทายประวัติศาสตร์รายวัน",
          scorePct: pct,
          detail: "ตอบถูก " + safeCorrect + " จาก " + safeTotal + " ข้อ ประจำวันที่ " + dateKey
        });
        if (cRes && cRes.unlocked) {
          certMsg = " ปลดล็อกเกียรติบัตรดิจิทัลรหัส " + cRes.certificate.id + " แล้ว!";
        }
      }

      var titleBadge = dailyState.streak >= 7 ? "นักประวัติศาสตร์ผู้ไม่เคยหยุดเรียนรู้ (7 วันติด)"
        : (dailyState.streak >= 3 ? "ผู้รักษาคลังความจำสยาม (3 วันติด)" : "ผู้พิชิตภารกิจรายวัน");

      dailyState.lastResult = {
        correct: safeCorrect,
        total: safeTotal,
        pct: pct,
        streak: dailyState.streak,
        bestStreak: dailyState.bestStreak,
        totalScore: dailyState.totalScore,
        scoreEarned: typeof ov.scoreEarned === "number" ? ov.scoreEarned : (safeCorrect * 20),
        expEarned: typeof ov.expEarned === "number" ? ov.expEarned : (safeCorrect * 30 + 25),
        results: Array.isArray(ov.results) ? ov.results : null,
        titleBadge: titleBadge,
        certMsg: certMsg
      };
      return { ok: true, result: dailyState.lastResult };
    }

    function computeLocalFallback() {
      var bank = getExamBank();
      var localCorrect = 0;
      for (var i = 0; i < qs.length; i++) {
        var qItem = qs[i];
        var ansIdx = typeof qItem.answerIndex === "number" ? qItem.answerIndex : null;
        if (ansIdx === null && bank && Array.isArray(bank.QUESTIONS)) {
          var qid = qItem.questionId || qItem.id;
          var found = bank.QUESTIONS.find(function (x) { return x.id === qid; });
          if (found) ansIdx = found.answerIndex;
        }
        if (ansIdx !== null && dailyState.answers[i] === ansIdx) localCorrect += 1;
      }
      return finalizeDailyOutcome(localCorrect, Math.max(1, qs.length), { fromServer: false });
    }

    var vps = getVps();
    if (vps && typeof vps.submitDailyChallenge === "function" && dailyState.mode === "vps") {
      return vps.submitDailyChallenge({
        dateKey: dateKey,
        answers: submittedAnswers
      }).then(function (res) {
        if (res && res.ok && res.data && res.data.ok) {
          var d = res.data;
          return finalizeDailyOutcome(
            Number(d.correctCount || 0),
            Number(d.totalQuestions || qs.length || 1),
            {
              fromServer: true,
              streak: Number(d.streak || 0),
              bestStreak: Number(d.bestStreak || 0),
              totalScore: Number(d.totalScore || 0),
              scoreEarned: Number(d.scoreEarned || 0),
              expEarned: Number(d.expEarned || 0),
              results: Array.isArray(d.results) ? d.results : null
            }
          );
        }
        if (res && res.data && res.data.code === "DAILY_DATE_MISMATCH") {
          dailyState.notice = "ขึ้นวันใหม่ตามเวลาไทยแล้ว กรุณารีเฟรชภารกิจประจำวันเพื่อทำชุดข้อสอบของวันนี้ครับ";
          return { ok: false, error: "DAILY_DATE_MISMATCH", message: dailyState.notice };
        }
        if (res && res.data && res.data.code === "DAILY_ALREADY_COMPLETED") {
          dailyState.completedToday = true;
          dailyState.submitted = true;
          dailyState.notice = res.data.message || "วันนี้คุณทำภารกิจท้าทายประวัติศาสตร์รายวันครบแล้วครับ";
          return { ok: false, error: "DAILY_ALREADY_COMPLETED", message: dailyState.notice };
        }
        dailyState.mode = "local";
        dailyState.notice = "บันทึกสถิติลงเครื่องเรียบร้อยแล้ว (โหมดซ้อมในเครื่อง)";
        return computeLocalFallback();
      }).catch(function () {
        dailyState.mode = "local";
        dailyState.notice = "บันทึกสถิติลงเครื่องเรียบร้อยแล้ว (โหมดซ้อมในเครื่อง)";
        return computeLocalFallback();
      });
    }
    return Promise.resolve(computeLocalFallback());
  }

  // ===== 3. COMPREHENSIVE SOCIAL STUDIES & HISTORY EXAM ARENA =====
  var examState = {
    arenaId: "onet",
    strandId: "all",
    mode: "practice", // practice | timed
    questionLimit: 10,
    active: false,
    finished: false,
    questions: [],
    currentIndex: 0,
    correctCount: 0,
    selectedIndex: null,
    showHint: false,
    remainingSec: 0,
    lastFeedback: "",
    unlockedCert: null
  };

  function stopExamTimer() {
    if (examTimerHandle) {
      clearInterval(examTimerHandle);
      examTimerHandle = null;
    }
  }

  function startExamSession(opts) {
    var o = opts || {};
    var bank = getExamBank();
    if (!bank) return { ok: false, error: "EXAM_BANK_MISSING" };
    stopExamTimer();
    examState.arenaId = o.arenaId || examState.arenaId || "onet";
    examState.strandId = o.strandId || examState.strandId || "all";
    examState.mode = o.mode === "timed" ? "timed" : "practice";
    examState.questionLimit = Math.max(3, Math.min(20, Number(o.limit || examState.questionLimit || 10)));

    var qs = bank.getQuestionsByArena(examState.arenaId, {
      strand: examState.strandId,
      shuffle: o.shuffle !== false,
      limit: examState.questionLimit
    });
    if (qs.length === 0) {
      qs = bank.getQuestionsByArena("all", { strand: examState.strandId, shuffle: true, limit: examState.questionLimit });
    }

    examState.questions = qs;
    examState.active = true;
    examState.finished = false;
    examState.currentIndex = 0;
    examState.correctCount = 0;
    examState.selectedIndex = null;
    examState.showHint = false;
    examState.remainingSec = examState.mode === "timed" ? qs.length * 45 : 0;
    examState.lastFeedback = "";
    examState.unlockedCert = null;

    var studio = getStudio();
    if (studio) studio.playSfx("exam_open");

    if (examState.mode === "timed") {
      examTimerHandle = setInterval(function () {
        if (!examState.active || examState.finished) { stopExamTimer(); return; }
        examState.remainingSec -= 1;
        var timerEl = drawerEl ? drawerEl.querySelector("#v34-exam-timer") : null;
        if (timerEl) timerEl.textContent = "เวลาที่เหลือ: " + examState.remainingSec + " วินาที";
        var stStudio = getStudio();
        if (examState.remainingSec === 30 || examState.remainingSec === 15 || (examState.remainingSec > 0 && examState.remainingSec <= 5)) {
          if (stStudio && typeof stStudio.playTimerWarningTick === "function") {
            stStudio.playTimerWarningTick(examState.remainingSec);
          }
          if (examState.remainingSec <= 15) {
            notifySoundVisual("นับถอยหลังสอบ", "เสียงเตือนเวลาสอบ เหลือ " + examState.remainingSec + " วินาที", examState.remainingSec <= 5 ? "danger" : "warn", "warn");
          }
        }
        if (examState.remainingSec === 30 || examState.remainingSec === 15 || examState.remainingSec === 10) {
          announcePolite("เหลือเวลาทำข้อสอบอีก " + examState.remainingSec + " วินาทีครับ", examState.remainingSec <= 15 ? "emergency" : "polite");
        }
        if (examState.remainingSec <= 0) {
          notifySoundVisual("หมดเวลาสอบ", "หมดเวลาทำข้อสอบแล้ว กำลังสรุปคะแนน", "danger", "wrong");
          finishExamSession();
          renderActiveDrawer();
        }
      }, 1000);
    }
    return { ok: true, count: qs.length };
  }

  function finishExamSession() {
    stopExamTimer();
    examState.active = false;
    examState.finished = true;
    var total = Math.max(1, examState.questions.length);
    var pct = Math.round((examState.correctCount / total) * 100);
    var bank = getExamBank();
    var arenaMeta = bank ? bank.getArenaMeta(examState.arenaId) : { name: examState.arenaId };
    awardNonP2WExp(examState.correctCount * 20 + 20, "exam_arena_" + examState.arenaId);
    if (pct >= 80) {
      var res = unlockCertificate({
        categoryId: "exam_" + examState.arenaId,
        title: "สนามประลอง " + arenaMeta.shortName,
        scorePct: pct,
        detail: "ทำคะแนนได้ " + examState.correctCount + "/" + total + " ข้อ (" + arenaMeta.name + ")"
      });
      if (res && res.unlocked) examState.unlockedCert = res.certificate;
    }
    return { ok: true, correct: examState.correctCount, total: total, pct: pct, cert: examState.unlockedCert };
  }

  function answerExamQuestion(choiceIdx) {
    if (!examState.active || examState.finished || examState.selectedIndex !== null) {
      return { ok: false };
    }
    var q = examState.questions[examState.currentIndex];
    if (!q) return { ok: false };
    var idx = Number(choiceIdx);
    if (idx < 0 || idx > 3) return { ok: false };
    examState.selectedIndex = idx;
    var isCorrect = idx === q.answerIndex;
    if (isCorrect) examState.correctCount += 1;

    var studio = getStudio();
    if (studio) studio.playSfx(isCorrect ? "exam_correct" : "exam_wrong");
    if (isCorrect) {
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerCelebration === "function") {
          window.ThaiHistoryVisualStage.triggerCelebration("exam", "ตอบถูก! เยี่ยมมาก");
        }
      } catch (_) {}
    }
    notifySoundVisual(isCorrect ? "ตอบถูก" : "ตอบผิด", isCorrect ? "เสียงตอบถูก! รับคะแนนสะสม" : "เสียงตอบผิด เฉลยคือข้อ " + (q.answerIndex + 1), isCorrect ? "success" : "warn", isCorrect ? "correct" : "wrong");

    examState.lastFeedback = (isCorrect ? "ถูกต้อง! " : "ยังไม่ถูก คำตอบที่ถูกคือข้อ " + (q.answerIndex + 1) + " (" + q.choices[q.answerIndex] + ") — ") +
      q.explanation + " (อ้างอิง: " + q.reference + ")";

    return { ok: true, correct: isCorrect, feedback: examState.lastFeedback };
  }

  function nextExamQuestion() {
    if (!examState.active || examState.finished) return;
    if (examState.currentIndex + 1 >= examState.questions.length) {
      finishExamSession();
    } else {
      examState.currentIndex += 1;
      examState.selectedIndex = null;
      examState.showHint = false;
      examState.lastFeedback = "";
    }
  }

  // ===== 4. 60-SECOND 1-BUTTON SPOKEN AUDIO ONBOARDING GUIDE =====
  var onboardingState = {
    playing: false,
    paused: false,
    chapterIndex: 0
  };

  function stopOnboardingTimers() {
    if (onboardingTimerHandle) {
      clearTimeout(onboardingTimerHandle);
      onboardingTimerHandle = null;
    }
    var studio = getStudio();
    if (studio) studio.stopNpcSpeech();
  }

  function playOnboardingChapter(index) {
    stopOnboardingTimers();
    if (index < 0 || index >= ONBOARDING_CHAPTERS.length) {
      onboardingState.playing = false;
      onboardingState.paused = false;
      onboardingState.chapterIndex = 0;
      announcePolite("จบคู่มือเสียง 60 วินาทีเรียบร้อยแล้วครับ พร้อมออกผจญภัยได้เลย");
      renderActiveDrawer();
      return;
    }
    onboardingState.playing = true;
    onboardingState.paused = false;
    onboardingState.chapterIndex = index;
    var ch = ONBOARDING_CHAPTERS[index];
    var studio = getStudio();
    if (studio) {
      studio.playSfx(ch.sfx);
      studio.speakNpcRole("onboarding", ch.title + " — " + ch.script, {
        onEnd: function () {
          if (onboardingState.playing && !onboardingState.paused && activeFeature === "onboarding") {
            onboardingTimerHandle = setTimeout(function () {
              playOnboardingChapter(index + 1);
            }, 400);
          }
        }
      });
    }
    // Safety timer in case SpeechSynthesis is unavailable or muted
    if (!studio || !studio.isNpcVoiceEnabled() || !(root && root.speechSynthesis)) {
      onboardingTimerHandle = setTimeout(function () {
        if (onboardingState.playing && !onboardingState.paused && activeFeature === "onboarding") {
          playOnboardingChapter(index + 1);
        }
      }, ch.sec * 1000);
    }
    renderActiveDrawer();
    announcePolite(ch.title + ": " + ch.script);
  }

  // ===== 6. LIVE TEACHER CLASSROOM ARENA (6-DIGIT CODE + UTF-8 BOM CSV) =====
  var classroomState = {
    role: "home", // home | teacher | student
    mode: "local",
    notice: "",
    roomCode: "",
    arenaId: "onet",
    questionCount: 5,
    studentName: "",
    room: null,
    currentQIndex: 0,
    answeredCount: 0,
    localCorrect: 0,
    lastFeedback: ""
  };

  function stopClassroomPolling() {
    if (classroomPollHandle) {
      clearInterval(classroomPollHandle);
      classroomPollHandle = null;
    }
  }

  function makeSixDigitCode() {
    return String(100000 + Math.floor(Math.random() * 900000));
  }

  function neutralizeCsvCell(val) {
    var s = String(val == null ? "" : val).replace(/[\r\n]+/g, " ");
    if (/^[=+\-@\t]/.test(s)) {
      s = "'" + s;
    }
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function buildClassroomCsv(room) {
    var targetRoom = room || classroomState.room;
    var rows = [["ลำดับ", "ชื่อนักเรียน", "ตอบถูก", "จำนวนข้อที่ตอบ", "คะแนนรวม", "ร้อยละ"]];
    var parts = (targetRoom && Array.isArray(targetRoom.participants)) ? targetRoom.participants : [];
    var totalQ = Math.max(1, Number((targetRoom && targetRoom.questionCount) || 5));
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var pct = Math.round((Number(p.correct || 0) / totalQ) * 100);
      rows.push([
        String(i + 1),
        neutralizeCsvCell(p.name || ""),
        String(p.correct || 0),
        String(p.answered || 0),
        String(p.score || 0),
        pct + "%"
      ]);
    }
    // Prepend UTF-8 BOM (\uFEFF) so Thai characters render cleanly in Microsoft Excel
    return "\uFEFF" + rows.map(function (r) { return r.join(","); }).join("\r\n");
  }

  function createClassroomRoom(opts) {
    var o = opts || {};
    var bank = getExamBank();
    var arenaId = o.arenaId || classroomState.arenaId || "onet";
    var qCount = Math.max(3, Math.min(15, Number(o.questionCount || classroomState.questionCount || 5)));
    var qs = bank ? bank.getQuestionsByArena(arenaId, { shuffle: true, limit: qCount }) : [];
    var qIds = qs.map(function (q) { return q.id; });
    var vps = getVps();

    function activateLocalRoom(notice) {
      var code = makeSixDigitCode();
      classroomState.role = "teacher";
      classroomState.mode = "local";
      classroomState.notice = notice;
      classroomState.roomCode = code;
      classroomState.arenaId = arenaId;
      classroomState.questionCount = qs.length;
      classroomState.room = {
        code: code,
        arenaId: arenaId,
        arenaName: bank ? bank.getArenaMeta(arenaId).shortName : arenaId,
        questionCount: qs.length,
        questionIds: qIds,
        questions: qs,
        participants: [
          { id: "sim_1", name: "นักเรียนจำลอง 1 (สมชาย)", correct: 0, answered: 0, score: 0 },
          { id: "sim_2", name: "นักเรียนจำลอง 2 (มณี)", correct: 0, answered: 0, score: 0 }
        ],
        createdAt: Date.now()
      };
      var studio = getStudio();
      if (studio) studio.playSfx("classroom_join");
      return { ok: true, mode: "local", code: code, room: classroomState.room };
    }

    if (!vps || typeof vps.createClassroom !== "function") {
      return Promise.resolve(activateLocalRoom("โหมดห้องเรียนจำลองในเครื่องพร้อมใช้งาน (รหัส 6 หลัก)"));
    }

    return vps.createClassroom({ arenaId: arenaId, questionCount: qs.length, questionIds: qIds }).then(function (res) {
      if (res && res.ok && res.data && res.data.ok && res.data.room) {
        classroomState.role = "teacher";
        classroomState.mode = "vps";
        classroomState.notice = "เปิดห้องเรียนสดบนเซิร์ฟเวอร์ VPS สำเร็จ แจ้งรหัส 6 หลักให้นักเรียนเข้าร่วมได้เลย";
        classroomState.roomCode = res.data.room.code;
        classroomState.arenaId = arenaId;
        classroomState.questionCount = res.data.room.questionCount;
        classroomState.room = Object.assign({}, res.data.room, { questions: qs });
        var studio = getStudio();
        if (studio) studio.playSfx("classroom_join");
        return { ok: true, mode: "vps", code: classroomState.roomCode, room: classroomState.room };
      }
      return activateLocalRoom("เซิร์ฟเวอร์ VPS ยังไม่เปิดเส้นทางห้องเรียนสด v34 จึงเปิดโหมดจำลองห้องเรียนในเครื่องให้ใช้งานได้ทันทีครับ");
    }).catch(function () {
      return activateLocalRoom("เปิดโหมดจำลองห้องเรียนในเครื่อง (ออฟไลน์) พร้อมส่งออกไฟล์ CSV ได้เต็มรูปแบบ");
    });
  }

  function joinClassroomRoom(codeInput, nickname) {
    var cleanCode = String(codeInput || "").replace(/\D/g, "").slice(0, 6);
    var cleanName = String(nickname || getPlayerDisplayName()).trim().slice(0, 32) || "นักเรียน";
    if (cleanCode.length !== 6) {
      return Promise.resolve({ ok: false, message: "กรุณากรอกรหัสห้องเรียนตัวเลข 6 หลักให้ครบครับ" });
    }
    var bank = getExamBank();
    var vps = getVps();

    function activateLocalStudent(notice) {
      var qs = (classroomState.room && classroomState.room.code === cleanCode && classroomState.room.questions)
        ? classroomState.room.questions
        : (bank ? bank.getQuestionsByArena("onet", { shuffle: true, limit: 5 }) : []);
      if (!classroomState.room || classroomState.room.code !== cleanCode) {
        classroomState.room = {
          code: cleanCode,
          arenaId: "onet",
          arenaName: "O-NET สังคมศึกษา",
          questionCount: qs.length,
          questions: qs,
          participants: []
        };
      }
      var existing = classroomState.room.participants.find(function (p) { return p.name === cleanName; });
      if (!existing) {
        classroomState.room.participants.push({ id: "stu_" + Date.now(), name: cleanName, correct: 0, answered: 0, score: 0 });
      }
      classroomState.role = "student";
      classroomState.mode = "local";
      classroomState.notice = notice;
      classroomState.roomCode = cleanCode;
      classroomState.studentName = cleanName;
      classroomState.currentQIndex = 0;
      classroomState.answeredCount = 0;
      classroomState.localCorrect = 0;
      classroomState.lastFeedback = "";
      var studio = getStudio();
      if (studio) studio.playSfx("classroom_join");
      return { ok: true, mode: "local", room: classroomState.room };
    }

    if (!vps || typeof vps.joinClassroom !== "function") {
      return Promise.resolve(activateLocalStudent("เข้าร่วมห้องเรียนจำลองในเครื่องรหัส " + cleanCode + " สำเร็จ"));
    }
    return vps.joinClassroom({ code: cleanCode, nickname: cleanName }).then(function (res) {
      if (res && res.ok && res.data && res.data.ok && res.data.room) {
        var r = res.data.room;
        var mappedQs = [];
        if (Array.isArray(r.questions) && r.questions.length > 0) {
          mappedQs = r.questions.map(function (q) {
            var qid = q.questionId || q.id;
            return Object.assign({}, q, { id: qid, questionId: qid });
          });
        } else if (bank && Array.isArray(r.questionIds) && r.questionIds.length > 0) {
          r.questionIds.forEach(function (qid) {
            var found = bank.QUESTIONS.find(function (x) { return x.id === qid; });
            if (found) mappedQs.push(found);
          });
        }
        if (mappedQs.length === 0 && bank) {
          mappedQs = bank.getQuestionsByArena(r.arenaId || "onet", { limit: r.questionCount || 5 });
        }
        classroomState.role = "student";
        classroomState.mode = "vps";
        classroomState.notice = "เข้าร่วมห้องเรียนสดบน VPS รหัส " + cleanCode + " สำเร็จ! (ตรวจคะแนนโดยเซิร์ฟเวอร์)";
        classroomState.roomCode = cleanCode;
        classroomState.studentName = cleanName;
        classroomState.room = Object.assign({}, r, { questions: mappedQs, questionCount: mappedQs.length || r.questionCount });
        classroomState.currentQIndex = 0;
        classroomState.answeredCount = 0;
        classroomState.localCorrect = 0;
        classroomState.lastFeedback = "";
        var studio = getStudio();
        if (studio) studio.playSfx("classroom_join");
        return { ok: true, mode: "vps", room: classroomState.room };
      }
      if (res && res.status === 404 && !(res.data && res.data.code === "CLASSROOM_NOT_FOUND")) {
        return activateLocalStudent("เซิร์ฟเวอร์ยังไม่รองรับห้องเรียนสด v34 จึงเปิดห้องเรียนซ้อมในเครื่องรหัส " + cleanCode + " ให้แทนครับ");
      }
      return { ok: false, message: (res && res.data && res.data.message) || "ไม่พบห้องเรียนรหัสนี้ครับ" };
    }).catch(function () {
      return activateLocalStudent("เข้าร่วมห้องเรียนซ้อมในเครื่องรหัส " + cleanCode + " เรียบร้อยแล้ว");
    });
  }

  function submitClassroomAnswer(choiceIdx) {
    var r = classroomState.room;
    if (!r || !Array.isArray(r.questions)) return Promise.resolve({ ok: false });
    var q = r.questions[classroomState.currentQIndex];
    if (!q) return Promise.resolve({ ok: false });
    var cleanChoice = Number(choiceIdx);
    var questionId = q.questionId || q.id;

    function applyClassroomGradingFeedback(isCorrect, correctIndex, explanation) {
      var correctChoiceText = (Array.isArray(q.choices) && typeof correctIndex === "number" && q.choices[correctIndex])
        ? q.choices[correctIndex]
        : ("ข้อ " + (Number(correctIndex || 0) + 1));
      var expText = explanation ? (" " + explanation) : "";
      classroomState.lastFeedback = (isCorrect ? "ตอบถูกต้อง! (+20 คะแนน)" : "ยังไม่ถูก คำตอบคือ " + correctChoiceText + " —") + expText;

      var studio = getStudio();
      if (studio) studio.playSfx(isCorrect ? "exam_correct" : "exam_wrong");
      if (isCorrect) {
        try {
          if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerCelebration === "function") {
            window.ThaiHistoryVisualStage.triggerCelebration("exam", "ห้องเรียนสด: ตอบถูก +20!");
          }
        } catch (_) {}
      }
      notifySoundVisual(
        isCorrect ? "ห้องเรียนสด: ถูก" : "ห้องเรียนสด: ผิด",
        isCorrect ? "ตอบถูก +20 คะแนน" : "ตอบผิด เฉลยคือ " + correctChoiceText,
        isCorrect ? "success" : "warn",
        isCorrect ? "correct" : "wrong"
      );
    }

    var vps = getVps();
    if (classroomState.mode === "vps" && vps && typeof vps.submitClassroomAnswer === "function") {
      return vps.submitClassroomAnswer({
        roomCode: classroomState.roomCode,
        code: classroomState.roomCode,
        nickname: classroomState.studentName,
        questionId: questionId,
        choiceIndex: cleanChoice
      }).then(function (res) {
        if (res && res.ok && res.data && res.data.ok) {
          var grading = res.data.grading || {};
          var isCorrect = Boolean(res.data.correct !== undefined ? res.data.correct : grading.correct);
          var correctIndex = typeof grading.correctIndex === "number" ? grading.correctIndex : q.answerIndex;
          var explanation = grading.explanation || q.explanation || "";
          classroomState.answeredCount += 1;
          if (isCorrect) classroomState.localCorrect += 1;
          if (res.data.room && Array.isArray(res.data.room.participants)) {
            classroomState.room.participants = res.data.room.participants;
            var meServer = res.data.room.participants.find(function (p) { return p.name === classroomState.studentName; });
            if (meServer) {
              classroomState.answeredCount = Number(meServer.answered || classroomState.answeredCount);
              classroomState.localCorrect = Number(meServer.correct || classroomState.localCorrect);
            }
          }
          applyClassroomGradingFeedback(isCorrect, correctIndex, explanation);
          classroomState.currentQIndex += 1;
          return { ok: true, correct: isCorrect, grading: grading };
        }
        if (res && res.data && res.data.code === "CLASSROOM_DUPLICATE_ANSWER") {
          classroomState.lastFeedback = res.data.message || "คุณส่งคำตอบข้อนี้ในห้องเรียนไปแล้วครับ";
          classroomState.currentQIndex += 1;
          return { ok: false, duplicate: true, message: classroomState.lastFeedback };
        }
        classroomState.lastFeedback = (res && res.data && res.data.message) || "ส่งคำตอบไปยังเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองอีกครั้งครับ";
        return { ok: false, message: classroomState.lastFeedback };
      }).catch(function () {
        classroomState.lastFeedback = "การเชื่อมต่อเซิร์ฟเวอร์ขัดข้อง กรุณาลองส่งคำตอบอีกครั้งครับ";
        return { ok: false, message: classroomState.lastFeedback };
      });
    }

    var isCorrectLocal = cleanChoice === q.answerIndex;
    classroomState.answeredCount += 1;
    if (isCorrectLocal) classroomState.localCorrect += 1;
    applyClassroomGradingFeedback(isCorrectLocal, q.answerIndex, q.explanation || "");

    if (Array.isArray(r.participants)) {
      var me = r.participants.find(function (p) { return p.name === classroomState.studentName; });
      if (me) {
        me.answered = classroomState.answeredCount;
        me.correct = classroomState.localCorrect;
        me.score = classroomState.localCorrect * 20;
      }
    }
    classroomState.currentQIndex += 1;
    return Promise.resolve({ ok: true, correct: isCorrectLocal });
  }

  // ===== 7. INTERACTIVE 3D HISTORICAL AUDIO MUSEUM =====
  var museumState = {
    eraIndex: 0,
    posX: -10, // Corridor -10..+10; exhibits at -6, 0, +6
    inspectedExhibit: null,
    journal: lsGet(STORAGE_MUSEUM_KEY, {})
  };

  function getMuseumGallery() {
    return MUSEUM_GALLERIES[museumState.eraIndex] || MUSEUM_GALLERIES[0];
  }

  function findNearestMuseumExhibit(gallery, posX) {
    var best = null;
    var bestDist = 999;
    for (var i = 0; i < gallery.exhibits.length; i++) {
      var ex = gallery.exhibits[i];
      var d = Math.abs(ex.pos - posX);
      if (d < bestDist) { bestDist = d; best = ex; }
    }
    return { exhibit: best, distance: bestDist };
  }

  function syncMuseumSpatialAudio() {
    var gallery = getMuseumGallery();
    var near = findNearestMuseumExhibit(gallery, museumState.posX);
    var delta = near.exhibit ? (near.exhibit.pos - museumState.posX) : 0;
    var pan = Math.max(-1, Math.min(1, delta / 6));
    var gain = Math.max(0.16, Math.min(0.75, 0.72 - (near.distance / 14) * 0.5));
    var studio = getStudio();
    if (studio) {
      studio.updateEraAmbienceSpatial(pan, gain);
    }
    return { pan: pan, gain: gain, nearest: near.exhibit, distance: near.distance };
  }

  function enterMuseumEra(eraIndex) {
    museumState.eraIndex = Math.max(0, Math.min(MUSEUM_GALLERIES.length - 1, Number(eraIndex || 0)));
    museumState.posX = -10;
    museumState.inspectedExhibit = null;
    var gallery = getMuseumGallery();
    var studio = getStudio();
    if (studio) {
      studio.startEraAmbience(gallery.eraId, { pan: 0.65, gain: 0.32 });
      studio.speakNpcRole(gallery.guideRole, gallery.guideName + " กล่าวว่า: " + gallery.greeting);
    }
    notifySoundVisual("พิพิธภัณฑ์เสียง 3 มิติ", "บรรยากาศเสียง: " + gallery.eraName + " (" + gallery.guideName + ")", "spatial", "tap");
    return gallery;
  }

  function moveMuseumStep(deltaX) {
    museumState.posX = Math.max(-10, Math.min(10, museumState.posX + Number(deltaX || 0)));
    var spatial = syncMuseumSpatialAudio();
    var dirWord = spatial.nearest
      ? (spatial.nearest.pos < museumState.posX ? "ทางซ้าย" : (spatial.nearest.pos > museumState.posX ? "ทางขวา" : "ตรงหน้าพอดี! กด Enter เพื่อฟังคำบรรยาย"))
      : "";
    var summary = "ตำแหน่ง " + museumState.posX + " | ใกล้ที่สุด: " + (spatial.nearest ? spatial.nearest.title : "") +
      " (ห่าง " + spatial.distance + " ก้าว " + dirWord + ")";
    notifySoundVisual("เสียง 3 มิติ", (spatial.nearest ? spatial.nearest.title + " " + dirWord : summary), "spatial");
    announcePolite(summary);
    return { ok: true, posX: museumState.posX, spatial: spatial, summary: summary };
  }

  function inspectCurrentMuseumExhibit() {
    var gallery = getMuseumGallery();
    var near = findNearestMuseumExhibit(gallery, museumState.posX);
    if (!near.exhibit || near.distance > 2) {
      var msg = "ยังอยู่ห่างจากจุดจัดแสดง " + (near.exhibit ? near.exhibit.title : "") + " อีก " + near.distance + " ก้าว กดลูกศรซ้ายหรือขวาเดินเข้าไปอีกนิดครับ";
      announcePolite(msg);
      return { ok: false, message: msg };
    }
    museumState.inspectedExhibit = near.exhibit;
    museumState.journal[near.exhibit.id] = {
      id: near.exhibit.id,
      eraId: gallery.eraId,
      title: near.exhibit.title,
      visitedAt: Date.now()
    };
    lsSet(STORAGE_MUSEUM_KEY, museumState.journal);
    awardNonP2WExp(35, "museum_exhibit_" + near.exhibit.id);

    var studio = getStudio();
    if (studio) {
      studio.playSfx("exam_open");
      studio.speakNpcRole(gallery.guideRole, near.exhibit.title + " (" + near.exhibit.year + ") — " + near.exhibit.narration);
    }
    notifySoundVisual("พิพิธภัณฑ์เสียง 3 มิติ", "กำลังบรรยาย: " + near.exhibit.title + " (" + gallery.eraName + ")", "spatial", "correct");

    // Check if all 3 exhibits in this era are discovered -> unlock Era Museum Mastery Certificate!
    var eraDoneCount = gallery.exhibits.filter(function (ex) { return Boolean(museumState.journal[ex.id]); }).length;
    var certUnlocked = null;
    if (eraDoneCount >= gallery.exhibits.length) {
      var cRes = unlockCertificate({
        categoryId: "era_" + gallery.eraId,
        title: "พิชิตพิพิธภัณฑ์ประวัติศาสตร์ " + gallery.eraName,
        scorePct: 100,
        detail: "สำรวจและบันทึกหลักฐานทางประวัติศาสตร์ครบทั้ง 3 จุดจัดแสดงใน" + gallery.eraName
      });
      if (cRes && cRes.unlocked) certUnlocked = cRes.certificate;
    }

    return { ok: true, exhibit: near.exhibit, eraDoneCount: eraDoneCount, certificate: certUnlocked };
  }

  // ===== 8. BLIND-SIGHTED CO-OP CHRONICLE =====
  var coopState = {
    missionIndex: 0,
    playMode: "npc", // npc | online
    role: "scout", // scout | archivist
    partyCode: "",
    stageIndex: 0,
    scoutDone: false,
    archivistDone: false,
    completed: false,
    notice: "",
    log: [],
    completedMissions: lsGet(STORAGE_COOP_KEY, {})
  };

  function getCurrentCoopMission() {
    return COOP_MISSIONS[coopState.missionIndex] || COOP_MISSIONS[0];
  }

  function startCoopNpcMission(missionIdx, roleChoice) {
    coopState.missionIndex = Math.max(0, Math.min(COOP_MISSIONS.length - 1, Number(missionIdx || 0)));
    coopState.playMode = "npc";
    coopState.role = roleChoice === "archivist" ? "archivist" : "scout";
    coopState.partyCode = "";
    coopState.stageIndex = 0;
    coopState.scoutDone = false;
    coopState.archivistDone = false;
    coopState.completed = false;
    coopState.notice = "โหมดคู่หู NPC พร้อมเสียงโต้ตอบ";
    var mission = getCurrentCoopMission();
    coopState.log = [
      "เริ่มภารกิจ: " + mission.eraName + " (บทบาทของคุณ: " + (coopState.role === "scout" ? "หน่วยฟังเสียงนำทาง" : "นักจดหมายเหตุ") + ")"
    ];
    var studio = getStudio();
    if (studio) {
      studio.speakNpcRole("coop_partner", "สวัสดีคู่หู! เริ่มภารกิจ " + mission.eraName + " กันเลย " + (coopState.role === "scout" ? "กดฟังเสียงบีคอนแล้วส่งทิศมาให้ฉันไขรหัสนะ" : "ฉันจับเสียงบีคอนให้แล้ว ส่งรหัสประวัติศาสตร์มาเปิดประตูได้เลย!"));
    }
    if (coopState.role === "archivist") {
      // NPC Scout automatically locates beacon after brief cue
      var st = mission.stages[0];
      coopState.scoutDone = true;
      coopState.log.push("คู่หู NPC (หน่วยฟังเสียง): จับสัญญาณบีคอนได้ทาง" + (st.beaconDir === "left" ? "ซ้าย" : (st.beaconDir === "right" ? "ขวา" : "ตรงกลาง")) + "แล้ว! ส่งต่อให้นักจดหมายเหตุไขรหัสเปิดประตูเลย");
    }
    return { ok: true, mission: mission };
  }

  function createCoopOnlineParty(missionIdx, roleChoice) {
    var mIdx = Math.max(0, Math.min(COOP_MISSIONS.length - 1, Number(missionIdx || 0)));
    var mission = COOP_MISSIONS[mIdx];
    var role = roleChoice === "archivist" ? "archivist" : "scout";
    var vps = getVps();
    if (!vps || typeof vps.createCoopParty !== "function") {
      startCoopNpcMission(mIdx, role);
      coopState.notice = "สลับเป็นโหมดคู่หู NPC ในเครื่องให้อัตโนมัติ (VPS ไม่พร้อมใช้งาน)";
      return Promise.resolve({ ok: true, mode: "npc" });
    }
    return vps.createCoopParty({ missionId: mission.id, role: role, displayName: getPlayerDisplayName() }).then(function (res) {
      if (res && res.ok && res.data && res.data.ok && res.data.party) {
        coopState.missionIndex = mIdx;
        coopState.playMode = "online";
        coopState.role = role;
        coopState.partyCode = res.data.party.code;
        coopState.stageIndex = 0;
        coopState.scoutDone = false;
        coopState.archivistDone = false;
        coopState.completed = false;
        coopState.notice = "สร้างปาร์ตี้คู่หูออนไลน์สำเร็จ! แจ้งรหัส " + res.data.party.code + " ให้เพื่อนเข้าร่วม";
        coopState.log = ["สร้างปาร์ตี้คู่หูรหัส " + res.data.party.code + " (" + mission.eraName + ")"];
        var studio = getStudio();
        if (studio) studio.playSfx("classroom_join");
        return { ok: true, mode: "online", code: res.data.party.code };
      }
      startCoopNpcMission(mIdx, role);
      coopState.notice = "เซิร์ฟเวอร์ยังไม่เปิดเส้นทางคู่หู v34 จึงสลับเป็นโหมดคู่หู NPC เสียงโต้ตอบให้เล่นจบได้ทันทีครับ";
      return { ok: true, mode: "npc", fallback: true };
    }).catch(function () {
      startCoopNpcMission(mIdx, role);
      coopState.notice = "สลับเป็นโหมดคู่หู NPC เสียงโต้ตอบให้อัตโนมัติครับ";
      return { ok: true, mode: "npc", fallback: true };
    });
  }

  function joinCoopOnlineParty(partyCodeInput) {
    var code = String(partyCodeInput || "").trim().toUpperCase().slice(0, 12);
    if (code.length < 4) return Promise.resolve({ ok: false, message: "กรุณากรอกรหัสปาร์ตี้คู่หูให้ถูกต้องครับ" });
    var vps = getVps();
    if (!vps || typeof vps.joinCoopParty !== "function") {
      startCoopNpcMission(0, "archivist");
      coopState.notice = "สลับเป็นโหมดคู่หู NPC ในเครื่องให้อัตโนมัติ";
      return Promise.resolve({ ok: true, mode: "npc" });
    }
    return vps.joinCoopParty({ code: code, displayName: getPlayerDisplayName() }).then(function (res) {
      if (res && res.ok && res.data && res.data.ok && res.data.party) {
        var p = res.data.party;
        var foundIdx = COOP_MISSIONS.findIndex(function (m) { return m.id === p.missionId; });
        coopState.missionIndex = foundIdx >= 0 ? foundIdx : 0;
        coopState.playMode = "online";
        coopState.role = p.assignedRole || "archivist";
        coopState.partyCode = p.code;
        coopState.stageIndex = Number(p.stageIndex || 0);
        coopState.scoutDone = Boolean(p.scoutDone);
        coopState.archivistDone = Boolean(p.archivistDone);
        coopState.completed = Boolean(p.completed);
        coopState.notice = "เข้าร่วมปาร์ตี้ " + p.code + " สำเร็จในบทบาท" + (coopState.role === "scout" ? "หน่วยฟังเสียงนำทาง" : "นักจดหมายเหตุ");
        coopState.log = [coopState.notice];
        var studio = getStudio();
        if (studio) studio.playSfx("classroom_join");
        return { ok: true, mode: "online", party: p };
      }
      if (res && res.status === 404 && !(res.data && res.data.code === "COOP_PARTY_NOT_FOUND")) {
        startCoopNpcMission(0, "archivist");
        coopState.notice = "เซิร์ฟเวอร์ยังไม่รองรับปาร์ตี้คู่หู v34 จึงเปิดโหมดคู่หู NPC ให้แทนครับ";
        return { ok: true, mode: "npc", fallback: true };
      }
      return { ok: false, message: (res && res.data && res.data.message) || "ไม่พบรหัสปาร์ตี้คู่หูนี้ครับ" };
    }).catch(function () {
      startCoopNpcMission(0, "archivist");
      coopState.notice = "สลับเป็นโหมดคู่หู NPC ในเครื่องให้อัตโนมัติ";
      return { ok: true, mode: "npc", fallback: true };
    });
  }

  function pingCoopStereoBeacon() {
    var mission = getCurrentCoopMission();
    var st = mission.stages[coopState.stageIndex];
    if (!st) return { ok: false };
    var studio = getStudio();
    if (studio) studio.playCoopBeacon(st.beaconPan, 0.15);
    var dirHint = st.beaconDir === "left" ? "เสียงบีคอนดังเด่นฝั่งหูซ้าย" : (st.beaconDir === "right" ? "เสียงบีคอนดังเด่นฝั่งหูขวา" : "เสียงบีคอนดังสมดุลตรงกลาง");
    var visualDir = st.beaconDir === "left" ? "ทิศทางบีคอน: ทางซ้าย (ซ้ายเด่น)" : (st.beaconDir === "right" ? "ทิศทางบีคอน: ทางขวา (ขวาเด่น)" : "ทิศทางบีคอน: ตรงกลาง (สมดุล)");
    notifySoundVisual("บีคอนสเตอริโอ Co-op", visualDir, "spatial", "tap");
    announcePolite("ส่งสัญญาณบีคอนแล้ว (" + dirHint + ")");
    return { ok: true, pan: st.beaconPan, dir: st.beaconDir };
  }

  function advanceCoopStageIfReady() {
    var mission = getCurrentCoopMission();
    var st = mission.stages[coopState.stageIndex];
    if (!st || !coopState.scoutDone || !coopState.archivistDone) return false;
    coopState.log.push(st.successNote);
    if (coopState.stageIndex + 1 >= mission.stages.length) {
      coopState.completed = true;
      coopState.completedMissions[mission.id] = { completedAt: Date.now() };
      lsSet(STORAGE_COOP_KEY, coopState.completedMissions);
      awardNonP2WExp(120, "coop_chronicle_" + mission.id);
      unlockCertificate({
        categoryId: "coop_" + mission.eraId,
        title: "คู่หูต่างสาย: " + mission.eraName,
        scorePct: 100,
        detail: "ผ่านภารกิจร่วมมือ 2 บทบาท (หน่วยฟังเสียง + นักจดหมายเหตุ) ครบทุกด่าน"
      });
      var studio = getStudio();
      if (studio) studio.speakNpcRole("coop_partner", "ยอดเยี่ยมมากคู่หู! เราผ่าน" + mission.eraName + "สำเร็จแล้ว!");
    } else {
      coopState.stageIndex += 1;
      coopState.scoutDone = false;
      coopState.archivistDone = false;
      if (coopState.playMode === "npc" && coopState.role === "archivist") {
        var nextSt = mission.stages[coopState.stageIndex];
        coopState.scoutDone = true;
        coopState.log.push("คู่หู NPC (หน่วยฟังเสียง): จับพิกัดด่านถัดไปทาง" + (nextSt.beaconDir === "left" ? "ซ้าย" : (nextSt.beaconDir === "right" ? "ขวา" : "กลาง")) + "เรียบร้อย ส่งให้นักจดหมายเหตุไขรหัสเลย!");
      }
    }
    return true;
  }

  function syncCoopStateFromServerParty(party, mission) {
    if (!party || typeof party !== "object") return;
    var prevCompleted = Boolean(coopState.completed);
    coopState.stageIndex = Number(party.stageIndex || 0);
    coopState.scoutDone = Boolean(party.scoutDone);
    coopState.archivistDone = Boolean(party.archivistDone);
    coopState.completed = Boolean(party.completed);
    if (!prevCompleted && coopState.completed && mission) {
      coopState.completedMissions[mission.id] = { completedAt: Date.now() };
      lsSet(STORAGE_COOP_KEY, coopState.completedMissions);
      unlockCertificate({
        categoryId: "coop_" + mission.eraId,
        title: "คู่หูต่างสาย: " + mission.eraName,
        scorePct: 100,
        detail: "ผ่านภารกิจร่วมมือ 2 บทบาท (หน่วยฟังเสียง + นักจดหมายเหตุ) ครบทุกด่าน"
      });
      var studio = getStudio();
      if (studio) studio.speakNpcRole("coop_partner", "ยอดเยี่ยมมากคู่หู! เราผ่าน" + mission.eraName + "สำเร็จแล้ว!");
    }
  }

  function submitCoopScoutDirection(dirChoice) {
    var mission = getCurrentCoopMission();
    var st = mission.stages[coopState.stageIndex];
    if (!st || coopState.completed) return Promise.resolve({ ok: false });
    var cleanDir = String(dirChoice || "").trim().toLowerCase();
    var studio = getStudio();

    if (coopState.playMode === "online") {
      var vps = getVps();
      if (vps && typeof vps.sendCoopAction === "function") {
        return vps.sendCoopAction({
          code: coopState.partyCode,
          role: coopState.role,
          stageIndex: coopState.stageIndex,
          direction: cleanDir
        }).then(function (res) {
          if (res && res.ok && res.data && res.data.ok && res.data.party) {
            if (studio) studio.playSfx("exam_correct");
            notifySoundVisual("Co-op", "ส่งพิกัดบีคอนถูกต้อง!", "success", "correct");
            coopState.log.push("หน่วยฟังเสียงส่งพิกัดถูกต้อง (" + (cleanDir === "left" ? "ซ้าย" : (cleanDir === "right" ? "ขวา" : "กลาง")) + ")!");
            syncCoopStateFromServerParty(res.data.party, mission);
            return { ok: true, correct: true, party: res.data.party };
          }
          if (studio) studio.playSfx("exam_wrong");
          var errMsg = (res && res.data && res.data.message) || "พิกัดยังไม่ตรง ลองกดฟังเสียงบีคอนสเตอริโออีกครั้งครับ";
          notifySoundVisual("Co-op", errMsg, "warn", "wrong");
          coopState.log.push(errMsg);
          return { ok: false, correct: false, error: res && res.data && res.data.code, message: errMsg };
        }).catch(function () {
          var netMsg = "เชื่อมต่อเซิร์ฟเวอร์คู่หูขัดข้อง กรุณาลองส่งพิกัดอีกครั้งครับ";
          coopState.log.push(netMsg);
          return { ok: false, correct: false, message: netMsg };
        });
      }
    }

    var isRight = cleanDir === st.beaconDir;
    if (!isRight) {
      if (studio) studio.playSfx("exam_wrong");
      notifySoundVisual("Co-op", "พิกัดยังไม่ตรง ลองกดฟังบีคอนอีกครั้ง", "warn", "wrong");
      coopState.log.push("ทิศยังไม่ตรงบีคอน ลองกดฟังเสียงบีคอนสเตอริโออีกครั้งครับ");
      return Promise.resolve({ ok: false, correct: false });
    }
    if (studio) studio.playSfx("exam_correct");
    notifySoundVisual("Co-op", "ส่งพิกัดบีคอนถูกต้อง!", "success", "correct");
    coopState.scoutDone = true;
    coopState.log.push("หน่วยฟังเสียงส่งพิกัดถูกต้อง (" + (cleanDir === "left" ? "ซ้าย" : (cleanDir === "right" ? "ขวา" : "กลาง")) + ")!");

    if (coopState.playMode === "npc") {
      // NPC Archivist decodes historical clue automatically and announces the real history fact!
      coopState.archivistDone = true;
      var ansText = st.archivistChoices[st.archivistAnswerIndex];
      var npcLine = "คู่หู NPC (นักจดหมายเหตุ): รับพิกัดแล้ว! จากหลักฐาน '" + st.archivistClue + "' รหัสที่ถูกต้องคือ " + ansText + " เปิดประตูให้แล้ว!";
      coopState.log.push(npcLine);
      if (studio) studio.speakNpcRole("coop_partner", npcLine);
      advanceCoopStageIfReady();
      return Promise.resolve({ ok: true, correct: true, stageAdvanced: true });
    }
    return Promise.resolve({ ok: true, correct: true });
  }

  function submitCoopArchivistAnswer(choiceIdx) {
    var mission = getCurrentCoopMission();
    var st = mission.stages[coopState.stageIndex];
    if (!st || coopState.completed) return Promise.resolve({ ok: false });
    var cleanChoice = Number(choiceIdx);
    var studio = getStudio();

    if (coopState.playMode === "online") {
      var vps = getVps();
      if (vps && typeof vps.sendCoopAction === "function") {
        return vps.sendCoopAction({
          code: coopState.partyCode,
          role: coopState.role,
          stageIndex: coopState.stageIndex,
          choiceIndex: cleanChoice
        }).then(function (res) {
          if (res && res.ok && res.data && res.data.ok && res.data.party) {
            if (studio) studio.playSfx("exam_correct");
            notifySoundVisual("Co-op", "ไขรหัสประวัติศาสตร์ถูกต้อง!", "success", "correct");
            var pickedText = (Array.isArray(st.archivistChoices) && st.archivistChoices[cleanChoice]) ? st.archivistChoices[cleanChoice] : ("ข้อ " + (cleanChoice + 1));
            coopState.log.push("นักจดหมายเหตุไขรหัสถูกต้อง (" + pickedText + ")!");
            syncCoopStateFromServerParty(res.data.party, mission);
            return { ok: true, correct: true, party: res.data.party };
          }
          if (studio) studio.playSfx("exam_wrong");
          var errMsg = (res && res.data && res.data.message) || "รหัสประวัติศาสตร์ยังไม่ถูกต้อง ลองอ่านเบาะแสอีกครั้งครับ";
          notifySoundVisual("Co-op", errMsg, "warn", "wrong");
          coopState.log.push(errMsg);
          return { ok: false, correct: false, error: res && res.data && res.data.code, message: errMsg };
        }).catch(function () {
          var netMsg = "เชื่อมต่อเซิร์ฟเวอร์คู่หูขัดข้อง กรุณาลองส่งคำตอบอีกครั้งครับ";
          coopState.log.push(netMsg);
          return { ok: false, correct: false, message: netMsg };
        });
      }
    }

    var isRight = cleanChoice === st.archivistAnswerIndex;
    if (!isRight) {
      if (studio) studio.playSfx("exam_wrong");
      notifySoundVisual("Co-op", "รหัสประวัติศาสตร์ยังไม่ถูกต้อง", "warn", "wrong");
      coopState.log.push("รหัสประวัติศาสตร์ยังไม่ถูกต้อง ลองอ่านเบาะแสอีกครั้งครับ");
      return Promise.resolve({ ok: false, correct: false });
    }
    if (studio) studio.playSfx("exam_correct");
    notifySoundVisual("Co-op", "ไขรหัสประวัติศาสตร์ถูกต้อง!", "success", "correct");
    coopState.archivistDone = true;
    coopState.log.push("นักจดหมายเหตุไขรหัสถูกต้อง (" + st.archivistChoices[st.archivistAnswerIndex] + ")!");

    if (coopState.playMode === "npc") {
      coopState.scoutDone = true;
      advanceCoopStageIfReady();
      return Promise.resolve({ ok: true, correct: true, stageAdvanced: true });
    }
    return Promise.resolve({ ok: true, correct: true });
  }

  // ===== NEW YEAR GIFT 1: TIMELESS THAI HISTORICAL BLESSING BELL & ANNUAL TITLE =====
  var HISTORICAL_BLESSINGS = [
    {
      id: "bls_phraruang",
      era: "สมัยสุโขทัย",
      source: "สุภาษิตพระร่วง",
      quote: "เมื่อน้อยให้เรียนวิชา ให้หาสินเมื่อใหญ่",
      blessing: "ขอให้ปีนี้เป็นปีแห่งปัญญาที่งอกงาม การเรียนรู้ที่สนุกสนาน และความมั่นคงในทุกเส้นทางชีวิตครับ"
    },
    {
      id: "bls_inscription1",
      era: "สมัยสุโขทัย (พ.ศ. 1835)",
      source: "ศิลาจารึกพ่อขุนรามคำแหง หลักที่ 1",
      quote: "ในน้ำมีปลา ในนามีข้าว",
      blessing: "ขอให้ชีวิตอุดมสมบูรณ์ ร่มเย็นเป็นสุข และมีอิสรภาพในการเรียนรู้และสร้างสรรค์สิ่งดีงามตลอดปีครับ"
    },
    {
      id: "bls_lokaniti",
      era: "สมัยอยุธยา–รัตนโกสินทร์",
      source: "โคลงโลกนิติ",
      quote: "ความรู้ดูยิ่งล้ำ สินทรัพย์ คิดค่าควรเมืองนับ ยิ่งไซร้",
      blessing: "ขอให้วิชาความรู้และความดีงามที่คุณสั่งสมไว้เป็นสมบัติอันล้ำค่าคอยคุ้มครองและนำทางคุณเสมอครับ"
    },
    {
      id: "bls_thonburi",
      era: "สมัยกรุงธนบุรี",
      source: "จิตวิญญาณแห่งการกอบกู้และฟื้นฟู",
      quote: "ความสามัคคีและความไม่ย่อท้อคือพลังที่พลิกวิกฤตเป็นชัยชนะ",
      blessing: "ขอให้หัวใจของคุณเข้มแข็ง ก้าวข้ามทุกอุปสรรคได้อย่างสง่างาม และพบแต่มิตรแท้เคียงข้างเสมอครับ"
    },
    {
      id: "bls_sunthornphu",
      era: "รัตนโกสินทร์ตอนต้น",
      source: "กลอนสอนใจสุนทรภู่",
      quote: "รู้อะไรไม่สู้รู้วิชา รู้รักษาตัวรอดเป็นยอดดี",
      blessing: "ขอให้มีสติปัญญาเฉลียวฉลาด รู้เท่าทันทุกสถานการณ์ และแคล้วคลาดปลอดภัยในทุกย่างก้าวครับ"
    },
    {
      id: "bls_watpho",
      era: "รัตนโกสินทร์ (วัดพระเชตุพนฯ)",
      source: "ภูมิปัญญาจารึกวัดโพธิ์ มรดกความทรงจำแห่งโลก",
      quote: "สุขภาพกายที่แข็งแรงคู่กับจิตใจที่ผ่องใสคือพรอันประเสริฐที่สุด",
      blessing: "ขอให้สุขภาพกายแข็งแรง สุขภาพใจเบิกบาน พักผ่อนเต็มอิ่ม และมีพลังทำสิ่งที่รักทุกวันครับ"
    },
    {
      id: "bls_r4_wako",
      era: "สมัยรัชกาลที่ 4 (หว้ากอ พ.ศ. 2411)",
      source: "วิถีแห่งวิทยาศาสตร์และเหตุผล",
      quote: "ความใฝ่รู้และเหตุผลคือแสงสว่างที่ทำให้มองเห็นอนาคตได้กว้างไกล",
      blessing: "ขอให้ค้นพบแรงบันดาลใจใหม่ๆ กล้าทดลอง กล้าตั้งคำถาม และประสบความสำเร็จตามที่ตั้งใจครับ"
    },
    {
      id: "bls_r5_reform",
      era: "สมัยรัชกาลที่ 5",
      source: "ปณิธานแห่งการเลิกทาสและการศึกษาเพื่อทุกคน",
      quote: "เมื่อทุกคนได้รับโอกาสและศักดิ์ศรีที่เท่าเทียม สังคมย่อมก้าวไปข้างหน้าอย่างยั่งยืน",
      blessing: "ขอให้ปีนี้เปิดประตูโอกาสใหม่ๆ ที่ดีงามให้คุณ และได้แบ่งปันความหวังดีแก่ผู้คนรอบข้างครับ"
    },
    {
      id: "bls_caulfield",
      era: "พ.ศ. 2482 (โรงเรียนสอนคนตาบอดกรุงเทพ)",
      source: "คำสอนมิสเจเนวีฟ คอล์ฟิลด์",
      quote: "พร้อมเรียนรู้ พร้อมทำงาน พร้อมพึ่งพาตนเอง และพร้อมเป็นผู้ให้แก่สังคม",
      blessing: "ขอให้เชื่อมั่นในศักยภาพของตนเองเสมอ ทุกความฝันของคุณมีคุณค่าและเป็นจริงได้ด้วยความเพียรครับ"
    },
    {
      id: "bls_yimsu",
      era: "พ.ศ. 2495",
      source: "แรงบันดาลใจจากบทเพลงพระราชนิพนธ์ยิ้มสู้",
      quote: "โลกจะสุขสบายนั้นเป็นได้หลายทาง ต้องหลบสิ่งกีดขวางหนทางให้พ้นไป",
      blessing: "ขอให้มีรอยยิ้มที่อบอุ่น เสียงหัวเราะที่สดใส และกำลังใจเต็มเปี่ยมในทุกเช้าของปีใหม่ครับ"
    },
    {
      id: "bls_puey",
      era: "สังคมไทยร่วมสมัย",
      source: "แนวคิดคุณภาพชีวิต ศ.ดร.ป๋วย อึ๊งภากรณ์",
      quote: "สันติสุข ความยุติธรรม และชุมชนที่เกื้อกูลกันคือรากฐานของชีวิตที่ดี",
      blessing: "ขอให้ได้พบแต่สังคมที่อบอุ่น กัลยาณมิตรที่จริงใจ และความสงบสุขในทุกวันครับ"
    },
    {
      id: "bls_udl",
      era: "ยุคปัจจุบัน (Universal Design)",
      source: "ปณิธานโลกที่ทุกคนเดินไปด้วยกัน",
      quote: "ไม่มีใครถูกทิ้งไว้ข้างหลัง เมื่อเราออกแบบโลกด้วยหัวใจแห่งความเท่าเทียม",
      blessing: "ขอให้การเดินทางในเกมและในชีวิตจริงเต็มไปด้วยความสุข มิตรภาพ และความภาคภูมิใจตลอดไปครับ"
    }
  ];

  var blessingState = {
    activeBlessing: null,
    notice: ""
  };

  function getBangkokYearInfo() {
    var bank = getExamBank();
    var dateKey = bank && typeof bank.getBangkokDateString === "function"
      ? bank.getBangkokDateString()
      : new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    var parts = String(dateKey).split("-");
    var ceYear = Number(parts[0]) || new Date().getFullYear();
    var month = Number(parts[1]) || 1;
    var day = Number(parts[2]) || 1;
    var beYear = ceYear + 543;
    var isNewYearWeek = (month === 1 && day >= 1 && day <= 7);
    return { dateKey: dateKey, ceYear: ceYear, beYear: beYear, month: month, day: day, isNewYearWeek: isNewYearWeek };
  }

  function getBlessingRecord() {
    var rec = lsGet(STORAGE_BLESSING_KEY, { totalDraws: 0, lastDrawDate: "", lastBlessingId: "", claimedYears: {}, annualTitle: "" });
    if (!rec || typeof rec !== "object") rec = { totalDraws: 0, lastDrawDate: "", lastBlessingId: "", claimedYears: {}, annualTitle: "" };
    if (!rec.claimedYears || typeof rec.claimedYears !== "object") rec.claimedYears = {};
    return rec;
  }

  function hashBlessingSeed(str) {
    var h = 2166136261;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function drawDailyBlessing(isRandom) {
    var info = getBangkokYearInfo();
    var rec = getBlessingRecord();
    var chosen;
    if (isRandom) {
      var rIdx = Math.floor(Math.random() * HISTORICAL_BLESSINGS.length);
      if (blessingState.activeBlessing && HISTORICAL_BLESSINGS[rIdx].id === blessingState.activeBlessing.id) {
        rIdx = (rIdx + 1) % HISTORICAL_BLESSINGS.length;
      }
      chosen = HISTORICAL_BLESSINGS[rIdx];
    } else {
      var idx = hashBlessingSeed("blessing:" + info.dateKey) % HISTORICAL_BLESSINGS.length;
      chosen = HISTORICAL_BLESSINGS[idx];
    }
    blessingState.activeBlessing = chosen;

    var gainedExp = 0;
    if (rec.lastDrawDate !== info.dateKey) {
      rec.lastDrawDate = info.dateKey;
      rec.totalDraws = Number(rec.totalDraws || 0) + 1;
      gainedExp = 15;
      awardNonP2WExp(15, "daily_historical_blessing");
    } else if (isRandom) {
      rec.totalDraws = Number(rec.totalDraws || 0) + 1;
    }
    rec.lastBlessingId = chosen.id;
    lsSet(STORAGE_BLESSING_KEY, rec);

    var studio = getStudio();
    if (studio && typeof studio.playFestiveBellChime === "function") {
      studio.playFestiveBellChime();
    }
    notifySoundVisual("ระฆังอวยพรปีใหม่", "เสียงระฆังกังวาน — รับพรจาก " + chosen.source + " (" + chosen.era + ")", "success", "bell");
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerCelebration === "function") {
        window.ThaiHistoryVisualStage.triggerCelebration("bell", "ระฆังอวยพรปีใหม่: " + chosen.source);
      }
    } catch (_) {}
    var speakText = "ระฆังพรข้ามกาลเวลา (" + chosen.source + " · " + chosen.era + "): \"" + chosen.quote + "\" — " + chosen.blessing + (gainedExp > 0 ? " (รับพรประจำวัน +" + gainedExp + " EXP)" : "");
    blessingState.notice = gainedExp > 0 ? "ตีระฆังรับพรประจำวันสำเร็จ! ได้รับ +" + gainedExp + " EXP" : "ตีระฆังรับพรเรียบร้อยแล้ว ขอให้โชคดีมีความสุขตลอดวันครับ";
    if (studio && typeof studio.speakNpcRole === "function") {
      studio.speakNpcRole("onboarding", speakText);
    }
    announcePolite(speakText);
    return { ok: true, blessing: chosen, gainedExp: gainedExp, totalDraws: rec.totalDraws, beYear: info.beYear };
  }

  function claimAnnualNewYearTitle() {
    var info = getBangkokYearInfo();
    var rec = getBlessingRecord();
    var yearKey = String(info.beYear);
    var titleText = "ผู้พิทักษ์กาลเวลา พ.ศ. " + info.beYear;
    if (rec.claimedYears[yearKey]) {
      blessingState.notice = "คุณได้รับฉายาที่ระลึก \"" + titleText + "\" ของปีนี้เรียบร้อยแล้วครับ";
      announcePolite(blessingState.notice);
      return { ok: true, alreadyClaimed: true, title: titleText, beYear: info.beYear };
    }
    rec.claimedYears[yearKey] = { title: titleText, claimedAt: Date.now(), dateKey: info.dateKey };
    rec.annualTitle = titleText;
    lsSet(STORAGE_BLESSING_KEY, rec);
    awardNonP2WExp(100, "annual_newyear_gift_" + yearKey);
    var studio = getStudio();
    if (studio && typeof studio.playFestiveBellChime === "function") {
      studio.playFestiveBellChime();
    }
    notifySoundVisual("ระฆังอวยพรปีใหม่", "เสียงระฆังฉลองปีใหม่ พ.ศ. " + info.beYear + " — รับฉายา " + titleText, "success", "bell");
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryVisualStage && typeof window.ThaiHistoryVisualStage.triggerCelebration === "function") {
        window.ThaiHistoryVisualStage.triggerCelebration("bell", "สวัสดีปีใหม่ พ.ศ. " + info.beYear + "!");
      }
    } catch (_) {}
    blessingState.notice = "สวัสดีปีใหม่ พ.ศ. " + info.beYear + "! ได้รับฉายาที่ระลึก \"" + titleText + "\" และโบนัสความรู้ +100 EXP ฟรี (ซิงก์ข้ามเครื่องอัตโนมัติ)";
    announcePolite(blessingState.notice);
    return { ok: true, alreadyClaimed: false, title: titleText, beYear: info.beYear, expAwarded: 100 };
  }

  function buildBlessingShareText() {
    var info = getBangkokYearInfo();
    var rec = getBlessingRecord();
    var b = blessingState.activeBlessing || HISTORICAL_BLESSINGS[hashBlessingSeed("blessing:" + info.dateKey) % HISTORICAL_BLESSINGS.length];
    return [
      "สวัสดีปีใหม่ พ.ศ. " + info.beYear + " จากเกม THAI HISTORY – LIFE THROUGH TIME",
      "พรจากปราชญ์ไทย (" + b.source + " · " + b.era + "): \"" + b.quote + "\"",
      b.blessing,
      rec.annualTitle ? ("ฉายาผู้ส่งพร: " + getPlayerDisplayName() + " [" + rec.annualTitle + "]") : ("ผู้ส่งพร: " + getPlayerDisplayName())
    ].join("\n");
  }

  // ===== NEW YEAR GIFT 2: PERSONAL HISTORICAL CHRONICLE & AUDIO RECAP =====
  function gatherPersonalChronicle() {
    var info = getBangkokYearInfo();
    var certs = listCertificates();
    var dailyRec = getLocalDailyRecord();
    var museumRec = lsGet(STORAGE_MUSEUM_KEY, { visited: {} });
    var museumVisited = (museumRec && museumRec.visited && typeof museumRec.visited === "object")
      ? Object.keys(museumRec.visited).length
      : 0;
    var coopRec = lsGet(STORAGE_COOP_KEY, { completedMissions: {} });
    var coopDone = (coopRec && coopRec.completedMissions && typeof coopRec.completedMissions === "object")
      ? Object.keys(coopRec.completedMissions).length
      : 0;
    var blessingRec = getBlessingRecord();

    var geoRec = lsGet("th_geo_explorer_v18_0", null);
    var geoStamps = (geoRec && Array.isArray(geoRec.stamps)) ? geoRec.stamps.length : 0;

    var encProg = { discoveredCount: 0, totalEntries: 0, overallPct: 0, civicRep: 0, civicRank: "ผู้เริ่มต้นเรียนรู้หน้าที่พลเมือง" };
    try {
      if (root && root.ThaiHistoryCultureHeritage && typeof root.ThaiHistoryCultureHeritage.getEncyclopediaProgress === "function") {
        var ep = root.ThaiHistoryCultureHeritage.getEncyclopediaProgress();
        if (ep) encProg = ep;
      }
    } catch (_) {}

    var rpgLevel = 1;
    try {
      if (root && root.ThaiHistoryOnlineRPG && typeof root.ThaiHistoryOnlineRPG.getState === "function") {
        var rs = root.ThaiHistoryOnlineRPG.getState();
        if (rs && rs.level) rpgLevel = Number(rs.level) || 1;
      } else if (root && root.ThaiHistoryLivingWorld && typeof root.ThaiHistoryLivingWorld.getState === "function") {
        var lws = root.ThaiHistoryLivingWorld.getState();
        if (lws && lws.level) rpgLevel = Number(lws.level) || 1;
      }
    } catch (_) {}

    return {
      playerName: getPlayerDisplayName(),
      beYear: info.beYear,
      dateThai: formatThaiDate(Date.now()),
      annualTitle: blessingRec.annualTitle || "",
      rpgLevel: rpgLevel,
      civicRep: Number(encProg.civicRep || 0),
      civicRank: encProg.civicRank || "ผู้เริ่มต้นเรียนรู้หน้าที่พลเมือง",
      encyclopediaFound: Number(encProg.discoveredCount || 0),
      encyclopediaTotal: Number(encProg.totalEntries || 0),
      encyclopediaPct: Number(encProg.overallPct || 0),
      dailyStreak: Number(dailyRec.streak || 0),
      dailyBestStreak: Number(dailyRec.bestStreak || 0),
      dailyTotalScore: Number(dailyRec.totalScore || 0),
      certCount: certs.length,
      certTitles: certs.slice(0, 6).map(function (c) { return c.title + " (" + c.scorePct + "%)"; }),
      museumVisited: museumVisited,
      museumTotal: 12,
      coopCompleted: coopDone,
      coopTotal: COOP_MISSIONS.length,
      geoStamps: geoStamps,
      geoTotal: 16,
      blessingCount: Number(blessingRec.totalDraws || 0)
    };
  }

  function buildPersonalChronicleText(summary) {
    var s = summary || gatherPersonalChronicle();
    var lines = [
      "สมุดบันทึกเกียรติยศการเดินทาง — THAI HISTORY – LIFE THROUGH TIME (พ.ศ. " + s.beYear + ")",
      "นักเดินทาง: " + s.playerName + (s.annualTitle ? (" | ฉายาที่ระลึก: " + s.annualTitle) : ""),
      "วันที่บันทึก: " + s.dateThai,
      "ระดับตัวละครโลกประวัติศาสตร์: เลเวล " + s.rpgLevel + " | บารมีพลเมือง: " + s.civicRep + " แต้ม (" + s.civicRank + ")",
      "ภารกิจท้าทายประวัติศาสตร์รายวัน: สถิติต่อเนื่องปัจจุบัน " + s.dailyStreak + " วัน (สูงสุด " + s.dailyBestStreak + " วัน | คะแนนสะสม " + s.dailyTotalScore + ")",
      "เกียรติบัตรดิจิทัลที่ปลดล็อกแล้ว: " + s.certCount + " ใบ" + (s.certTitles.length ? (" — " + s.certTitles.join(", ")) : ""),
      "พิพิธภัณฑ์เสียง 3 มิติ: สำรวจแล้ว " + s.museumVisited + " จาก " + s.museumTotal + " โบราณวัตถุ",
      "ภารกิจคู่หูต่างสาย (Co-op Chronicle): สำเร็จแล้ว " + s.coopCompleted + " จาก " + s.coopTotal + " ภารกิจ",
      "สมุดคลังความรู้ 5 สาระสังคมศึกษา: ค้นพบแล้ว " + s.encyclopediaFound + "/" + s.encyclopediaTotal + " รายการ (" + s.encyclopediaPct + "%)",
      "ตราประทับแผนที่ประวัติศาสตร์ไทยจริง (GPS): สะสมแล้ว " + s.geoStamps + " จาก " + s.geoTotal + " แหล่ง",
      "จำนวนครั้งที่ตีระฆังรับพรปราชญ์ไทย: " + s.blessingCount + " ครั้ง"
    ];
    return lines.join("\n");
  }

  function narratePersonalChronicle() {
    var s = gatherPersonalChronicle();
    var script = "สวัสดีปีใหม่ พ.ศ. " + s.beYear + " คุณ " + s.playerName +
      (s.annualTitle ? (" เจ้าของฉายา " + s.annualTitle) : "") +
      " ขอสรุปเส้นทางเกียรติยศของคุณในเกม THAI HISTORY ครับ " +
      "ปัจจุบันคุณอยู่ที่เลเวล " + s.rpgLevel +
      " มีบารมีพลเมือง " + s.civicRep + " แต้ม ระดับ " + s.civicRank +
      " ปลดล็อกเกียรติบัตรดิจิทัลแล้ว " + s.certCount + " ใบ " +
      "ทำภารกิจท้าทายประวัติศาสตร์รายวันต่อเนื่องสูงสุด " + s.dailyBestStreak + " วัน " +
      "สำรวจโบราณวัตถุในพิพิธภัณฑ์เสียง 3 มิติแล้ว " + s.museumVisited + " จาก " + s.museumTotal + " จุด " +
      "และค้นพบคลังความรู้ 5 สาระสังคมศึกษาแล้ว " + s.encyclopediaPct + " เปอร์เซ็นต์ " +
      "ขอบคุณที่ร่วมเดินทางผ่านประวัติศาสตร์ไทยไปด้วยกัน ขอให้ปี พ.ศ. " + s.beYear + " เต็มไปด้วยความสุขและความสำเร็จครับ";
    var studio = getStudio();
    if (studio && typeof studio.playFestiveBellChime === "function") {
      studio.playFestiveBellChime();
    }
    if (studio && typeof studio.speakNpcRole === "function") {
      studio.speakNpcRole("onboarding", script);
    }
    announcePolite(script);
    return { ok: true, summary: s, script: script };
  }

  // ===== MODAL DRAWER SHELL + FOCUS TRAP + ESCAPE RESTORE =====
  function ensureDrawerElement() {
    var doc = root && root.document;
    if (!doc || !doc.body) return null;
    var existing = doc.getElementById(DRAWER_ID);
    if (existing) {
      drawerEl = existing;
      return drawerEl;
    }
    var wrapper = doc.createElement("div");
    wrapper.id = DRAWER_ID;
    wrapper.setAttribute("role", "dialog");
    wrapper.setAttribute("aria-modal", "true");
    wrapper.setAttribute("aria-labelledby", "v34-drawer-title");
    wrapper.hidden = true;
    wrapper.style.position = "fixed";
    wrapper.style.inset = "0";
    wrapper.style.zIndex = "9600";
    wrapper.style.background = "rgba(8, 12, 22, 0.86)";
    wrapper.style.overflowY = "auto";
    wrapper.style.padding = "18px 12px";

    wrapper.innerHTML =
      '<div id="v34-drawer-card" style="max-width:760px;margin:0 auto;background:#101726;color:#f5f7fa;border:2px solid #d4af37;border-radius:12px;padding:18px 20px;box-shadow:0 12px 36px rgba(0,0,0,0.65);">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid rgba(212,175,55,0.35);padding-bottom:12px;margin-bottom:14px;">' +
      '    <h2 id="v34-drawer-title" tabindex="-1" style="margin:0;font-size:1.25rem;color:#ffd86b;">ศูนย์การเรียนรู้ THAI HISTORY v34.0.0</h2>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '      <button type="button" id="v34-btn-toggle-npc-voice" data-v34-action="toggle-npc-voice" style="min-height:44px;padding:8px 12px;border-radius:8px;border:1px solid #88a4c7;background:#1b2a44;color:#ffffff;cursor:pointer;">เสียงบรรยาย NPC: เปิด</button>' +
      '      <button type="button" id="v34-btn-close-drawer" data-v34-action="close-drawer" style="min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid #f08080;background:#3a1919;color:#ffffff;cursor:pointer;">ปิดหน้าต่าง (Escape)</button>' +
      '    </div>' +
      '  </div>' +
      '  <div id="v34-drawer-live" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;"></div>' +
      '  <div id="v34-drawer-body"></div>' +
      '</div>';

    doc.body.appendChild(wrapper);
    drawerEl = wrapper;
    wireDrawerEvents(wrapper);
    return drawerEl;
  }

  function getFocusableInDrawer() {
    if (!drawerEl) return [];
    var list = drawerEl.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    return Array.prototype.slice.call(list).filter(function (el) {
      return !el.hidden && el.offsetParent !== null;
    });
  }

  function closeDrawer() {
    stopExamTimer();
    stopOnboardingTimers();
    stopClassroomPolling();
    if (coopPollHandle) { clearInterval(coopPollHandle); coopPollHandle = null; }
    var studio = getStudio();
    if (studio) {
      studio.stopEraAmbience();
      studio.stopNpcSpeech();
    }
    activeFeature = null;
    if (drawerEl) {
      drawerEl.hidden = true;
      if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.release === "function") {
        root.ThaiHistoryModalInert.release(drawerEl);
      }
    }
    if (lastFocusedBeforeOpen && typeof lastFocusedBeforeOpen.focus === "function") {
      try { lastFocusedBeforeOpen.focus(); } catch (_) {}
    }
    lastFocusedBeforeOpen = null;
  }

  function openDrawer(featureId, openerEl) {
    var el = ensureDrawerElement();
    var doc = root && root.document;
    lastFocusedBeforeOpen = openerEl || (doc && doc.activeElement) || null;
    activeFeature = String(featureId || "exam");
    if (el) {
      el.hidden = false;
      if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.acquire === "function") {
        root.ThaiHistoryModalInert.acquire(el);
      }
    }

    if (activeFeature === "daily") {
      renderActiveDrawer();
      loadDailyChallenge().then(function () {
        if (activeFeature === "daily") renderActiveDrawer();
      });
    } else if (activeFeature === "museum") {
      enterMuseumEra(museumState.eraIndex);
      renderActiveDrawer();
    } else if (activeFeature === "onboarding") {
      renderActiveDrawer();
      playOnboardingChapter(0);
    } else {
      renderActiveDrawer();
    }

    if (el) {
      var titleEl = el.querySelector("#v34-drawer-title");
      if (titleEl && typeof titleEl.focus === "function") {
        setTimeout(function () { try { titleEl.focus(); } catch (_) {} }, 30);
      }
    }
    return { ok: true, feature: activeFeature };
  }

  // ===== RENDERERS FOR ALL 8 SYSTEMS =====
  function renderCertificatesHtml() {
    var certs = listCertificates();
    var html = '<p>เกียรติบัตรดิจิทัลจะปลดล็อกอัตโนมัติเมื่อทำคะแนนสอบผ่านร้อยละ 80 ขึ้นไป หรือสำรวจพิพิธภัณฑ์และภารกิจคู่หูครบตามเกณฑ์</p>';
    if (certs.length === 0) {
      html += '<p style="padding:12px;border:1px solid #485b7a;border-radius:8px;background:#162238;">ยังไม่มีเกียรติบัตรที่ปลดล็อก ลองเข้าสอบในสนามประลอง 6 สนาม ทำภารกิจรายวัน หรือเดินชมพิพิธภัณฑ์เสียงให้ครบ 3 จุดในยุคใดก็ได้ครับ</p>';
      html += '<button type="button" data-v34-action="switch-feature" data-feature="exam" style="min-height:44px;padding:10px 14px;border-radius:8px;background:#22553c;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">ไปที่สนามประลองข้อสอบเลย</button>';
      return html;
    }
    html += '<p>ปลดล็อกแล้วทั้งหมด ' + certs.length + ' ฉบับ</p><ul style="list-style:none;padding:0;margin:0;display:grid;gap:12px;">';
    certs.forEach(function (c, idx) {
      html += '<li style="border:1px solid #d4af37;border-radius:10px;padding:14px;background:#162033;">' +
        '<h3 style="margin:0 0 6px 0;color:#ffd86b;">' + escHtml(c.title) + '</h3>' +
        '<p style="margin:4px 0;">ผู้ได้รับเกียรติบัตร: ' + escHtml(c.playerName) + ' | คะแนน: ร้อยละ ' + escHtml(c.scorePct) + '</p>' +
        '<p style="margin:4px 0;">วันที่ผ่านเกณฑ์: ' + escHtml(c.dateThai) + ' | รหัสยืนยัน: <strong>' + escHtml(c.id) + '</strong></p>' +
        '<p style="margin:4px 0 10px 0;color:#cbd5e1;">' + escHtml(c.detail) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '  <button type="button" data-v34-action="cert-download" data-index="' + idx + '" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">ดาวน์โหลดภาพเกียรติบัตร PNG</button>' +
        '  <button type="button" data-v34-action="cert-copy" data-index="' + idx + '" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#2a3b55;color:#fff;border:1px solid #cbd5e1;cursor:pointer;">คัดลอกข้อความรับรอง</button>' +
        '</div>' +
        '</li>';
    });
    html += '</ul>';
    return html;
  }

  function renderDailyHtml() {
    var html = '<p>วันที่ปัจจุบัน (เวลาไทย Asia/Bangkok): <strong>' + escHtml(dailyState.dateKey) + '</strong> | สถิติต่อเนื่อง (Streak): <strong>' + dailyState.streak + ' วัน</strong> (สูงสุด ' + dailyState.bestStreak + ' วัน) | คะแนนสะสม: <strong>' + dailyState.totalScore + '</strong></p>';
    if (dailyState.notice) {
      html += '<p style="padding:8px 10px;border-radius:8px;background:#1a2942;border-left:4px solid #60a5fa;">' + escHtml(dailyState.notice) + '</p>';
    }
    if (dailyState.submitted && dailyState.lastResult) {
      var r = dailyState.lastResult;
      html += '<div style="padding:14px;border:1px solid #6ee7b7;border-radius:10px;background:#122b23;">' +
        '<h3 style="margin:0 0 8px 0;color:#6ee7b7;">สรุปผลภารกิจรายวัน</h3>' +
        '<p>ตอบถูก ' + r.correct + ' จาก ' + r.total + ' ข้อ (ร้อยละ ' + r.pct + ')</p>' +
        '<p>สถิติต่อเนื่อง: ' + r.streak + ' วัน | ฉายาที่ได้รับ: ' + escHtml(r.titleBadge) + '</p>' +
        (r.certMsg ? '<p><strong>' + escHtml(r.certMsg) + '</strong></p>' : '') +
        '</div>';
      if (Array.isArray(r.results) && r.results.length > 0) {
        html += '<ol style="margin-top:12px;padding-left:20px;display:grid;gap:8px;">';
        r.results.forEach(function (item, idx) {
          var qRef = dailyState.questions[idx] || {};
          var correctText = (Array.isArray(qRef.choices) && typeof item.correctIndex === "number" && qRef.choices[item.correctIndex])
            ? qRef.choices[item.correctIndex]
            : ('ข้อ ' + (Number(item.correctIndex || 0) + 1));
          html += '<li style="padding:10px;border-radius:8px;background:' + (item.correct ? '#122b23' : '#331a1a') + ';">' +
            '<strong>' + (item.correct ? 'ตอบถูกต้อง' : 'ยังไม่ถูก (เฉลย: ' + escHtml(correctText) + ')') + '</strong>' +
            (item.explanation ? '<p style="margin:4px 0 0 0;">' + escHtml(item.explanation) + '</p>' : '') +
            '</li>';
        });
        html += '</ol>';
      }
      return html;
    }
    if (dailyState.completedToday && !dailyState.lastResult) {
      html += '<p style="padding:12px;border:1px solid #6ee7b7;border-radius:8px;background:#122b23;">คุณทำภารกิจท้าทายประวัติศาสตร์ประจำวันที่ ' + escHtml(dailyState.dateKey) + ' เรียบร้อยแล้วครับ กลับมาท้าทายชุดใหม่ในวันพรุ่งนี้เวลาเที่ยงคืน (เวลาไทย) นะครับ</p>';
      return html;
    }
    var q = dailyState.questions[dailyState.currentIndex];
    if (!q) return html + '<p>กำลังเตรียมคำถามรายวัน 5 ข้อ...</p>';
    var answered = dailyState.answers[dailyState.currentIndex] !== undefined;
    var hasLocalKey = typeof q.answerIndex === "number";
    html += '<p>ข้อที่ ' + (dailyState.currentIndex + 1) + ' จาก ' + dailyState.questions.length + ' (' + escHtml(q.level || "") + ' · กดเลข 1–4 ตอบ, R ฟังซ้ำ)</p>' +
      '<h3 tabindex="-1" data-v34-question-anchor="1" style="margin:6px 0 12px 0;">' + escHtml(q.prompt) + '</h3>' +
      '<div style="display:grid;gap:8px;">';
    q.choices.forEach(function (ch, idx) {
      var isPicked = dailyState.answers[dailyState.currentIndex] === idx;
      var borderCol = "#64748b";
      if (isPicked) {
        borderCol = hasLocalKey ? (idx === q.answerIndex ? "#34d399" : "#f87171") : "#ffd86b";
      }
      html += '<button type="button" class="v34-choice-btn" data-v34-action="daily-answer" data-choice="' + idx + '" ' + (answered ? 'disabled' : '') +
        ' style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid ' + borderCol + ';background:#1a2438;color:#fff;cursor:pointer;">' +
        (idx + 1) + '. ' + escHtml(ch) + '</button>';
    });
    html += '</div>';
    if (answered) {
      if (hasLocalKey) {
        var ok = dailyState.answers[dailyState.currentIndex] === q.answerIndex;
        html += '<div tabindex="-1" data-v34-feedback-anchor="1" style="margin-top:12px;padding:12px;border-radius:8px;background:' + (ok ? '#122b23' : '#331a1a') + ';">' +
          '<p style="margin:0 0 6px 0;"><strong>' + (ok ? 'ตอบถูกต้อง!' : 'เฉลย: ข้อ ' + (q.answerIndex + 1) + ' ' + escHtml(q.choices[q.answerIndex])) + '</strong></p>' +
          '<p style="margin:0 0 6px 0;">' + escHtml(q.explanation || "") + '</p>' +
          (q.reference ? '<p style="margin:0;color:#cbd5e1;">แหล่งอ้างอิง: ' + escHtml(q.reference) + '</p>' : '') +
          '</div>';
      } else {
        html += '<div tabindex="-1" data-v34-feedback-anchor="1" style="margin-top:12px;padding:12px;border-radius:8px;background:#162238;border-left:4px solid #ffd86b;">' +
          '<p style="margin:0;"><strong>บันทึกคำตอบข้อ ' + (dailyState.answers[dailyState.currentIndex] + 1) + ' เรียบร้อยแล้ว</strong> — เซิร์ฟเวอร์จะตรวจคะแนนและแสดงเฉลยครบทุกข้อเมื่อส่งคำตอบครบทั้งชุดครับ</p>' +
          '</div>';
      }
      html += '<div style="margin-top:12px;">' +
        (dailyState.currentIndex + 1 < dailyState.questions.length
          ? '<button type="button" data-v34-action="daily-next" style="min-height:44px;padding:10px 16px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">ไปข้อถัดไป (Enter)</button>'
          : '<button type="button" data-v34-action="daily-submit" style="min-height:44px;padding:10px 16px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">ส่งคำตอบและบันทึกสถิติรายวัน (Enter)</button>') +
        '</div>';
    }
    return html;
  }

  function renderExamArenaHtml() {
    var bank = getExamBank();
    if (!bank) return '<p>ไม่พบโมดูลคลังข้อสอบ</p>';
    if (!examState.active && !examState.finished) {
      var arenaOpts = bank.ARENAS.map(function (a) {
        return '<option value="' + escHtml(a.id) + '"' + (a.id === examState.arenaId ? ' selected' : '') + '>' + escHtml(a.name) + '</option>';
      }).join("");
      var strandOpts = '<option value="all"' + (examState.strandId === "all" ? ' selected' : '') + '>ครบทุกกลุ่มสาระ (5 สาระ)</option>' +
        bank.STRANDS.map(function (s) {
          return '<option value="' + escHtml(s.id) + '"' + (s.id === examState.strandId ? ' selected' : '') + '>' + escHtml(s.code + ' ' + s.name) + '</option>';
        }).join("");
      return '<p>คลังข้อสอบต้นฉบับที่ตรวจสอบความถูกต้องทางวิชาการแล้วทั้งหมด <strong>' + bank.QUESTIONS.length + ' ข้อ</strong> ครบ 6 สนามสอบจริง และ 5 กลุ่มสาระสังคมศึกษา (กดเลข 1 ถึง 4 บนคีย์บอร์ดเพื่อเลือกคำตอบได้ทันที)</p>' +
        '<div style="display:grid;gap:10px;margin:12px 0;">' +
        '  <label for="v34-exam-arena-select">เลือกสนามสอบ (6 สนามจริง):</label>' +
        '  <select id="v34-exam-arena-select" style="min-height:44px;padding:8px;border-radius:8px;background:#1a2438;color:#fff;border:1px solid #64748b;">' + arenaOpts + '</select>' +
        '  <label for="v34-exam-strand-select">กรองตามกลุ่มสาระสังคมศึกษา:</label>' +
        '  <select id="v34-exam-strand-select" style="min-height:44px;padding:8px;border-radius:8px;background:#1a2438;color:#fff;border:1px solid #64748b;">' + strandOpts + '</select>' +
        '  <label for="v34-exam-count-select">จำนวนข้อสอบ:</label>' +
        '  <select id="v34-exam-count-select" style="min-height:44px;padding:8px;border-radius:8px;background:#1a2438;color:#fff;border:1px solid #64748b;">' +
        '    <option value="5"' + (examState.questionLimit === 5 ? ' selected' : '') + '>5 ข้อ (ทบทวนด่วน)</option>' +
        '    <option value="10"' + (examState.questionLimit === 10 ? ' selected' : '') + '>10 ข้อ (มาตรฐาน)</option>' +
        '    <option value="16"' + (examState.questionLimit === 16 ? ' selected' : '') + '>16 ข้อ (ครบชุดเต็มสนาม)</option>' +
        '  </select>' +
        '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">' +
        '  <button type="button" data-v34-action="exam-start-practice" style="min-height:46px;padding:10px 16px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">เริ่มโหมดฝึกฝน (ไม่จับเวลา มีคำใบ้และเฉลย)</button>' +
        '  <button type="button" data-v34-action="exam-start-timed" style="min-height:46px;padding:10px 16px;border-radius:8px;background:#7c2d12;color:#fff;border:1px solid #fdba74;cursor:pointer;">เริ่มโหมดประลองจับเวลา</button>' +
        '</div>';
    }

    if (examState.finished) {
      var total = Math.max(1, examState.questions.length);
      var pct = Math.round((examState.correctCount / total) * 100);
      return '<div style="padding:14px;border:1px solid #d4af37;border-radius:10px;background:#162238;">' +
        '<h3 style="margin:0 0 8px 0;color:#ffd86b;">สรุปผลการสอบสนามประลอง</h3>' +
        '<p>ทำคะแนนได้: <strong>' + examState.correctCount + ' จาก ' + total + ' ข้อ (ร้อยละ ' + pct + ')</strong></p>' +
        (examState.unlockedCert
          ? '<p style="color:#6ee7b7;"><strong>ยินดีด้วย! คุณผ่านเกณฑ์ 80% และปลดล็อกเกียรติบัตรดิจิทัลรหัส ' + escHtml(examState.unlockedCert.id) + ' เรียบร้อยแล้ว</strong></p>'
          : '<p>สะสมคะแนนให้ถึงร้อยละ 80 ขึ้นไปเพื่อปลดล็อกเกียรติบัตรดิจิทัลของสนามสอบนี้ครับ</p>') +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">' +
        '  <button type="button" data-v34-action="exam-reset" style="min-height:44px;padding:10px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">เลือกสนามสอบใหม่</button>' +
        (examState.unlockedCert ? '<button type="button" data-v34-action="switch-feature" data-feature="certificates" style="min-height:44px;padding:10px 14px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">ดูและดาวน์โหลดเกียรติบัตร</button>' : '') +
        '</div>' +
        '</div>';
    }

    var q = examState.questions[examState.currentIndex];
    var strandMeta = bank.getStrandMeta(q.strand);
    var html = '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
      '<span>ข้อที่ ' + (examState.currentIndex + 1) + ' / ' + examState.questions.length + ' | ' + escHtml(q.level) + ' | ' + escHtml(strandMeta.name) + '</span>' +
      (examState.mode === "timed" ? '<strong id="v34-exam-timer">เวลาที่เหลือ: ' + examState.remainingSec + ' วินาที</strong>' : '<span>โหมดฝึกฝน (กดเลข 1–4 ตอบ, R ฟังโจทย์ซ้ำ)</span>') +
      '</div>' +
      '<h3 tabindex="-1" data-v34-question-anchor="1" style="margin:6px 0 12px 0;">' + escHtml(q.prompt) + '</h3>' +
      '<div style="display:grid;gap:8px;">';
    q.choices.forEach(function (ch, idx) {
      var answered = examState.selectedIndex !== null;
      var borderCol = "#64748b";
      if (answered) {
        if (idx === q.answerIndex) borderCol = "#34d399";
        else if (idx === examState.selectedIndex) borderCol = "#f87171";
      }
      html += '<button type="button" class="v34-choice-btn" data-v34-action="exam-answer" data-choice="' + idx + '" ' + (answered ? 'disabled' : '') +
        ' style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid ' + borderCol + ';background:#1a2438;color:#fff;cursor:pointer;">' +
        (idx + 1) + '. ' + escHtml(ch) + '</button>';
    });
    html += '</div>';

    if (examState.mode === "practice" && examState.selectedIndex === null) {
      html += '<div style="margin-top:10px;">' +
        '<button type="button" data-v34-action="exam-hint" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#2a3b55;color:#fff;border:1px solid #93c5fd;cursor:pointer;">ขอดูคำใบ้</button>' +
        (examState.showHint ? '<p style="margin-top:8px;padding:10px;border-radius:8px;background:#1e293b;">คำใบ้: ' + escHtml(q.hint) + '</p>' : '') +
        '</div>';
    }
    if (examState.selectedIndex !== null) {
      html += '<div tabindex="-1" data-v34-feedback-anchor="1" style="margin-top:12px;padding:12px;border-radius:8px;background:#162238;border-left:4px solid #ffd86b;">' +
        '<p style="margin:0;">' + escHtml(examState.lastFeedback) + '</p>' +
        '</div>' +
        '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">' +
        '  <button type="button" data-v34-action="exam-next" style="min-height:44px;padding:10px 16px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">' +
        (examState.currentIndex + 1 >= examState.questions.length ? 'ดูสรุปคะแนนและรับเกียรติบัตร (Enter)' : 'ไปข้อถัดไป (Enter)') +
        '  </button>' +
        '  <button type="button" data-v34-action="exam-reset" style="min-height:44px;padding:10px 14px;border-radius:8px;background:#2a3b55;color:#fff;border:1px solid #cbd5e1;cursor:pointer;">ยกเลิกและกลับหน้าเลือกสนาม</button>' +
        '</div>';
    }
    return html;
  }

  function renderOnboardingHtml() {
    var cur = ONBOARDING_CHAPTERS[onboardingState.chapterIndex] || ONBOARDING_CHAPTERS[0];
    var html = '<p>สถานะคู่มือเสียง 60 วินาที: <strong>' +
      (onboardingState.playing ? (onboardingState.paused ? 'หยุดชั่วคราว' : 'กำลังบรรยายตอนที่ ' + (onboardingState.chapterIndex + 1) + ' / ' + ONBOARDING_CHAPTERS.length) : 'พร้อมเริ่มบรรยาย') +
      '</strong></p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px 0;">' +
      '  <button type="button" data-v34-action="ob-play" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">เริ่มเล่นตั้งแต่ต้น</button>' +
      '  <button type="button" data-v34-action="ob-pause" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#78350f;color:#fff;border:1px solid #fcd34d;cursor:pointer;">' + (onboardingState.paused ? 'เล่นต่อ' : 'หยุดชั่วคราว') + '</button>' +
      '  <button type="button" data-v34-action="ob-prev" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">หัวข้อก่อนหน้า</button>' +
      '  <button type="button" data-v34-action="ob-next" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">ข้ามหัวข้อถัดไป</button>' +
      '</div>' +
      '<div style="padding:12px;border:1px solid #d4af37;border-radius:8px;background:#162238;margin-bottom:14px;">' +
      '  <h3 style="margin:0 0 6px 0;color:#ffd86b;">' + escHtml(cur.title) + '</h3>' +
      '  <p style="margin:0;">' + escHtml(cur.script) + '</p>' +
      '</div>' +
      '<h3 style="margin:12px 0 8px 0;">บทบรรยายเต็มรูปแบบ (สำหรับอ่านด้วย NVDA / VoiceOver / TalkBack / อักษรเบรลล์)</h3>' +
      '<ol style="padding-left:20px;display:grid;gap:8px;">';
    ONBOARDING_CHAPTERS.forEach(function (ch) {
      html += '<li><strong>' + escHtml(ch.title) + ':</strong> ' + escHtml(ch.script) + '</li>';
    });
    html += '</ol>';
    return html;
  }

  function renderAboutCreatorHtml() {
    var studio = getStudio();
    var soundListHtml = "";
    if (studio && studio.SOUND_MANIFEST) {
      Object.keys(studio.SOUND_MANIFEST).forEach(function (k) {
        var item = studio.SOUND_MANIFEST[k];
        soundListHtml += '<li><code>' + escHtml(item.file) + '</code> — ' + escHtml(item.label) + ' (สัญญาอนุญาต: CC0 1.0 Public Domain / Original Generated)</li>';
      });
    }
    return '<div style="display:grid;gap:12px;">' +
      '<section style="padding:12px;border:1px solid #d4af37;border-radius:10px;background:#162238;">' +
      '  <h3 style="margin:0 0 6px 0;color:#ffd86b;">THAI HISTORY – LIFE THROUGH TIME รุ่น v34.0.0</h3>' +
      '  <p style="margin:4px 0;">เกมออนไลน์เพื่อการศึกษาประวัติศาสตร์ไทยและสังคมศึกษา 5 สาระ ออกแบบตามแนวคิดการเรียนร่วม (Inclusive Education) ให้ผู้เล่นตาบอดและผู้เล่นตาดีเรียนรู้และผจญภัยร่วมกันได้อย่างเท่าเทียม</p>' +
      '</section>' +
      '<section style="padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;">' +
      '  <h3 style="margin:0 0 6px 0;color:#93c5fd;">ประวัติและเครดิตผู้พัฒนา</h3>' +
      '  <p style="margin:4px 0;"><strong>ผู้พัฒนาและผู้ออกแบบระบบ:</strong> พลเทพ เทพูปถัมภ์</p>' +
      '  <p style="margin:4px 0;"><strong>ช่องทางติดต่อและสนับสนุนโครงการเพื่อการศึกษา:</strong> อีเมล poltep05@gmail.com | ชุมชนผู้เล่นผ่านเมนูจดหมายในเกม</p>' +
      '  <p style="margin:4px 0;"><strong>นโยบายความเป็นธรรม:</strong> เกมฟรีเพื่อการศึกษา ไม่มีระบบจ่ายเงินเพื่อความได้เปรียบ (Zero Pay-to-Win)</p>' +
      '</section>' +
      '<section style="padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;">' +
      '  <h3 style="margin:0 0 6px 0;color:#6ee7b7;">มาตรฐานการเข้าถึงที่รองรับ (WCAG 2.2 AA & Blind-First)</h3>' +
      '  <ul style="margin:4px 0;padding-left:20px;">' +
      '    <li>รองรับโปรแกรมอ่านหน้าจอ NVDA, JAWS, VoiceOver (iOS/macOS) และ TalkBack (Android)</li>' +
      '    <li>โครงสร้างหน้าเว็บเชิงเส้น สะอาดตา ควบคุมด้วยคีย์บอร์ดเต็มรูปแบบ ปุ่มลูกศรสำหรับเดินเท่านั้น ปุ่มลัด W A S D G T K N F2 และปุ่ม Escape คืนโฟกัส</li>' +
      '    <li>ปุ่มสัมผัสขนาดไม่ต่ำกว่า 44 พิกเซล ไม่มีปุ่มว่างไม่มีชื่อ ไม่มีกับดักโฟกัส และรองรับระบบเสียงสเตอริโอสามมิติ</li>' +
      '  </ul>' +
      '</section>' +
      '<section style="padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;">' +
      '  <h3 style="margin:0 0 6px 0;color:#ffd86b;">เครดิตและสัญญาอนุญาตไฟล์เสียง v34.0.0</h3>' +
      '  <p style="margin:4px 0;">ไฟล์เสียงชุดใหม่ทั้งหมดในโฟลเดอร์ sounds/v34/ เผยแพร่ภายใต้สัญญาอนุญาต CC0 1.0 Public Domain ถูกลิขสิทธิ์ 100% <a href="sounds/v34/LICENSE_CREDITS.md" target="_blank" rel="noopener noreferrer" style="color:#93c5fd;text-decoration:underline;">เปิดอ่านไฟล์ LICENSE_CREDITS.md ฉบับเต็ม</a></p>' +
      '  <ul style="margin:6px 0 0 0;padding-left:20px;">' + soundListHtml + '</ul>' +
      '</section>' +
      '</div>';
  }

  function renderClassroomHtml() {
    var bank = getExamBank();
    var html = '';
    if (classroomState.notice) {
      html += '<p style="padding:8px 10px;border-radius:8px;background:#1a2942;border-left:4px solid #60a5fa;">' + escHtml(classroomState.notice) + '</p>';
    }
    if (classroomState.role === "home") {
      var arenaOpts = bank ? bank.ARENAS.map(function (a) {
        return '<option value="' + escHtml(a.id) + '">' + escHtml(a.shortName) + '</option>';
      }).join("") : "";
      html += '<div style="display:grid;gap:14px;">' +
        '<section style="padding:14px;border:1px solid #d4af37;border-radius:10px;background:#162238;">' +
        '  <h3 style="margin:0 0 8px 0;color:#ffd86b;">สำหรับครูผู้สอน: สร้างห้องเรียนสดรหัส 6 หลัก</h3>' +
        '  <div style="display:grid;gap:8px;">' +
        '    <label for="v34-cls-arena">เลือกสนามสอบหรือชุดคำถาม:</label>' +
        '    <select id="v34-cls-arena" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' + arenaOpts + '</select>' +
        '    <label for="v34-cls-qcount">จำนวนคำถาม:</label>' +
        '    <select id="v34-cls-qcount" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' +
        '      <option value="5">5 ข้อ</option><option value="10">10 ข้อ</option><option value="15">15 ข้อ</option>' +
        '    </select>' +
        '    <button type="button" data-v34-action="cls-create" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">สร้างห้องเรียนสดรับรหัส 6 หลัก</button>' +
        '  </div>' +
        '</section>' +
        '<section style="padding:14px;border:1px solid #60a5fa;border-radius:10px;background:#131d2e;">' +
        '  <h3 style="margin:0 0 8px 0;color:#93c5fd;">สำหรับนักเรียน: เข้าร่วมห้องเรียนด้วยรหัส 6 หลัก</h3>' +
        '  <div style="display:grid;gap:8px;">' +
        '    <label for="v34-cls-code">รหัสห้องเรียน 6 หลัก:</label>' +
        '    <input id="v34-cls-code" type="text" inputmode="numeric" maxlength="6" placeholder="เช่น 482910" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' +
        '    <label for="v34-cls-name">ชื่อเล่นนักเรียน:</label>' +
        '    <input id="v34-cls-name" type="text" maxlength="32" value="' + escHtml(getPlayerDisplayName()) + '" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' +
        '    <button type="button" data-v34-action="cls-join" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">เข้าร่วมห้องเรียนสด</button>' +
        '  </div>' +
        '</section>' +
        '</div>';
      return html;
    }

    if (classroomState.role === "teacher" && classroomState.room) {
      var rm = classroomState.room;
      var parts = Array.isArray(rm.participants) ? rm.participants : [];
      html += '<div style="padding:14px;border:2px solid #ffd86b;border-radius:10px;background:#162238;margin-bottom:12px;">' +
        '<p style="margin:0;font-size:1.15rem;">รหัสห้องเรียนสด 6 หลัก: <strong style="font-size:1.5rem;letter-spacing:3px;color:#ffd86b;">' + escHtml(rm.code) + '</strong></p>' +
        '<p style="margin:6px 0 0 0;">ชุดคำถาม: ' + escHtml(rm.arenaName || rm.arenaId) + ' | จำนวน ' + rm.questionCount + ' ข้อ | ผู้เข้าร่วม ' + parts.length + ' คน</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
        '  <button type="button" data-v34-action="cls-refresh" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">อัปเดตคะแนนสด</button>' +
        '  <button type="button" data-v34-action="cls-export-csv" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">ส่งออกไฟล์ CSV (เปิดใน Excel ไทยไม่เพี้ยน)</button>' +
        '  <button type="button" data-v34-action="cls-copy-summary" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#2a3b55;color:#fff;border:1px solid #cbd5e1;cursor:pointer;">คัดลอกข้อความสรุปคะแนน</button>' +
        '  <button type="button" data-v34-action="cls-leave" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#3a1919;color:#fff;border:1px solid #f08080;cursor:pointer;">ออกจากห้องเรียน</button>' +
        '</div>' +
        '<h3>รายชื่อผู้เข้าร่วมและคะแนนสด (รูปแบบเส้นตรงสำหรับ NVDA / VoiceOver)</h3>';
      if (parts.length === 0) {
        html += '<p>ยังไม่มีนักเรียนเข้าร่วมห้องเรียน แจ้งรหัส ' + escHtml(rm.code) + ' ให้นักเรียนกรอกเข้าร่วมได้เลยครับ</p>';
      } else {
        html += '<ol style="padding-left:20px;display:grid;gap:6px;">';
        parts.forEach(function (p) {
          html += '<li><strong>' + escHtml(p.name) + '</strong> — คะแนน ' + Number(p.score || 0) + ' (ตอบถูก ' + Number(p.correct || 0) + '/' + Number(p.answered || 0) + ' ข้อ)</li>';
        });
        html += '</ol>';
      }
      return html;
    }

    if (classroomState.role === "student" && classroomState.room) {
      var r = classroomState.room;
      var q = r.questions && r.questions[classroomState.currentQIndex];
      html += '<p>ห้องเรียนรหัส <strong>' + escHtml(r.code) + '</strong> | นักเรียน: <strong>' + escHtml(classroomState.studentName) + '</strong> | คะแนนปัจจุบัน: ' + (classroomState.localCorrect * 20) + '</p>';
      if (classroomState.lastFeedback) {
        html += '<p style="padding:10px;border-radius:8px;background:#162238;border-left:4px solid #ffd86b;">' + escHtml(classroomState.lastFeedback) + '</p>';
      }
      if (!q) {
        html += '<div style="padding:14px;border:1px solid #6ee7b7;border-radius:10px;background:#122b23;">' +
          '<h3>ตอบคำถามครบทุกข้อในห้องเรียนแล้ว!</h3>' +
          '<p>ตอบถูก ' + classroomState.localCorrect + ' จาก ' + r.questionCount + ' ข้อ (รวม ' + (classroomState.localCorrect * 20) + ' คะแนน)</p>' +
          '<button type="button" data-v34-action="cls-leave" style="min-height:44px;padding:10px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">กลับหน้าห้องเรียน</button>' +
          '</div>';
        return html;
      }
      html += '<p>คำถามข้อที่ ' + (classroomState.currentQIndex + 1) + ' / ' + r.questionCount + ' (กดเลข 1–4 ตอบ, R ฟังโจทย์ซ้ำ)</p>' +
        '<h3 tabindex="-1" data-v34-question-anchor="1">' + escHtml(q.prompt) + '</h3><div style="display:grid;gap:8px;">';
      q.choices.forEach(function (ch, idx) {
        html += '<button type="button" class="v34-choice-btn" data-v34-action="cls-answer" data-choice="' + idx + '" style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid #64748b;background:#1a2438;color:#fff;cursor:pointer;">' +
          (idx + 1) + '. ' + escHtml(ch) + '</button>';
      });
      html += '</div><div style="margin-top:12px;"><button type="button" data-v34-action="cls-leave" style="min-height:44px;padding:8px 12px;border-radius:8px;background:#3a1919;color:#fff;border:1px solid #f08080;cursor:pointer;">ออกจากห้องเรียน</button></div>';
      return html;
    }
    return html;
  }

  function renderMuseumHtml() {
    var gallery = getMuseumGallery();
    var near = findNearestMuseumExhibit(gallery, museumState.posX);
    var totalFound = Object.keys(museumState.journal).length;
    var eraTabs = MUSEUM_GALLERIES.map(function (g, idx) {
      var active = idx === museumState.eraIndex;
      return '<button type="button" data-v34-action="museum-era" data-era-index="' + idx + '" aria-pressed="' + (active ? 'true' : 'false') +
        '" style="min-height:44px;padding:8px 12px;border-radius:8px;border:2px solid ' + (active ? '#ffd86b' : '#475569') + ';background:' + (active ? '#293954' : '#131d2e') + ';color:#fff;cursor:pointer;">' +
        escHtml(g.eraName.split(" ")[0]) + '</button>';
    }).join("");

    var exList = gallery.exhibits.map(function (ex) {
      var visited = Boolean(museumState.journal[ex.id]);
      var dist = Math.abs(ex.pos - museumState.posX);
      return '<li>' + escHtml(ex.title) + ' (ตำแหน่ง ' + ex.pos + ', ห่าง ' + dist + ' ก้าว) — ' + (visited ? 'บันทึกเข้าสมุดความรู้แล้ว' : 'ยังไม่สำรวจ') + '</li>';
    }).join("");

    var html = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' + eraTabs + '</div>' +
      '<p><strong>' + escHtml(gallery.eraName) + '</strong> | มัคคุเทศก์: ' + escHtml(gallery.guideName) + ' | สมุดความรู้พิพิธภัณฑ์: ' + totalFound + '/12 จุด</p>' +
      '<p style="padding:10px;border-radius:8px;background:#162238;">ตำแหน่งปัจจุบันในโถงทางเดิน: <strong>' + museumState.posX + '</strong> (ช่วง -10 ถึง +10) | จุดจัดแสดงที่ใกล้ที่สุด: <strong>' +
      escHtml(near.exhibit ? near.exhibit.title : '') + '</strong> (ห่าง ' + near.distance + ' ก้าว)</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;">' +
      '  <button type="button" data-v34-action="museum-step" data-delta="-2" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">เดินไปทางซ้าย (ลูกศรซ้าย)</button>' +
      '  <button type="button" data-v34-action="museum-step" data-delta="2" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">เดินไปทางขวา (ลูกศรขวา)</button>' +
      '  <button type="button" data-v34-action="museum-inspect" style="min-height:46px;padding:10px 16px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">ฟังคำบรรยายและบันทึกหลักฐาน (Enter)</button>' +
      '</div>' +
      '<ul style="padding-left:20px;display:grid;gap:6px;">' + exList + '</ul>';

    if (museumState.inspectedExhibit) {
      var ex = museumState.inspectedExhibit;
      html += '<article style="margin-top:12px;padding:14px;border:1px solid #ffd86b;border-radius:10px;background:#1b263b;">' +
        '<h3 style="margin:0 0 6px 0;color:#ffd86b;">' + escHtml(ex.title) + '</h3>' +
        '<p style="margin:4px 0;"><strong>ช่วงเวลา:</strong> ' + escHtml(ex.year) + ' | <strong>แหล่งอ้างอิง:</strong> ' + escHtml(ex.source) + '</p>' +
        '<p style="margin:8px 0 0 0;">' + escHtml(ex.narration) + '</p>' +
        '</article>';
    }
    return html;
  }

  function renderCoopHtml() {
    var mission = getCurrentCoopMission();
    var st = mission.stages[coopState.stageIndex];
    var mOpts = COOP_MISSIONS.map(function (m, idx) {
      var done = Boolean(coopState.completedMissions[m.id]);
      return '<option value="' + idx + '"' + (idx === coopState.missionIndex ? ' selected' : '') + '>' + escHtml(m.eraName) + (done ? ' (ผ่านแล้ว)' : '') + '</option>';
    }).join("");

    var html = '<p>ภารกิจร่วมมือ 2 บทบาทสำหรับผู้เล่นตาบอดและตาดี (รองรับทั้งออนไลน์ 2 คนผ่านรหัสปาร์ตี้ และเล่นเดี่ยวร่วมกับ NPC คู่หูมีเสียงโต้ตอบ)</p>';
    if (coopState.notice) {
      html += '<p style="padding:8px 10px;border-radius:8px;background:#1a2942;border-left:4px solid #60a5fa;">' + escHtml(coopState.notice) + '</p>';
    }
    html += '<div style="display:grid;gap:8px;padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;margin-bottom:12px;">' +
      '  <label for="v34-coop-mission">เลือกภารกิจยุคประวัติศาสตร์ (4 ยุค):</label>' +
      '  <select id="v34-coop-mission" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' + mOpts + '</select>' +
      '  <label for="v34-coop-role">เลือกบทบาทของคุณ:</label>' +
      '  <select id="v34-coop-role" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' +
      '    <option value="scout"' + (coopState.role === "scout" ? ' selected' : '') + '>บทบาทที่ 1: หน่วยฟังเสียงนำทาง (จับทิศบีคอนสเตอริโอซ้าย-ขวา)</option>' +
      '    <option value="archivist"' + (coopState.role === "archivist" ? ' selected' : '') + '>บทบาทที่ 2: นักจดหมายเหตุ (ไขรหัสเหตุการณ์และปี พ.ศ.)</option>' +
      '  </select>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '    <button type="button" data-v34-action="coop-start-npc" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#1f6f4a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">เริ่มเล่นกับ NPC คู่หูทันที</button>' +
      '    <button type="button" data-v34-action="coop-create-online" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#1f4e79;color:#fff;border:1px solid #93c5fd;cursor:pointer;">สร้างปาร์ตี้คู่หูออนไลน์ (VPS)</button>' +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:4px;">' +
      '    <label for="v34-coop-join-code">หรือเข้าร่วมด้วยรหัสปาร์ตี้:</label>' +
      '    <input id="v34-coop-join-code" type="text" maxlength="12" placeholder="กรอกรหัสปาร์ตี้" style="min-height:44px;padding:8px;border-radius:8px;background:#101726;color:#fff;border:1px solid #64748b;">' +
      '    <button type="button" data-v34-action="coop-join-online" style="min-height:44px;padding:8px 14px;border-radius:8px;background:#2a3b55;color:#fff;border:1px solid #cbd5e1;cursor:pointer;">เข้าร่วมปาร์ตี้</button>' +
      '  </div>' +
      '</div>';

    if (coopState.completed) {
      html += '<div style="padding:14px;border:1px solid #6ee7b7;border-radius:10px;background:#122b23;margin-bottom:12px;">' +
        '<h3 style="margin:0 0 6px 0;color:#6ee7b7;">ภารกิจคู่หูสำเร็จ 100%!</h3>' +
        '<p style="margin:0;">ปลดล็อกเกียรติบัตรดิจิทัลสำหรับ ' + escHtml(mission.eraName) + ' เรียบร้อยแล้ว</p>' +
        '</div>';
    } else if (st) {
      html += '<div style="padding:14px;border:1px solid #d4af37;border-radius:10px;background:#162238;margin-bottom:12px;">' +
        '<h3 style="margin:0 0 6px 0;color:#ffd86b;">' + escHtml(mission.eraName) + ' — ด่านที่ ' + (coopState.stageIndex + 1) + '/' + mission.stages.length + '</h3>' +
        '<p style="margin:4px 0;">โหมด: ' + (coopState.playMode === "online" ? 'ออนไลน์รหัส ' + escHtml(coopState.partyCode) : 'คู่หู NPC เสียงโต้ตอบ') +
        ' | บทบาทของคุณ: <strong>' + (coopState.role === "scout" ? 'หน่วยฟังเสียงนำทาง' : 'นักจดหมายเหตุ') + '</strong></p>';

      if (coopState.role === "scout") {
        html += '<p>' + escHtml(st.scoutPrompt) + '</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '  <button type="button" class="v34-choice-btn" data-v34-action="coop-ping" style="min-height:52px;width:100%;padding:12px 16px;border-radius:10px;background:#78350f;color:#fff;border:2px solid #fcd34d;cursor:pointer;">ฟังเสียงบีคอนสเตอริโอ</button>' +
          '  <button type="button" class="v34-choice-btn" data-v34-action="coop-dir" data-dir="left" style="min-height:52px;width:100%;padding:12px 16px;border-radius:10px;background:#1f4e79;color:#fff;border:2px solid #93c5fd;cursor:pointer;">ส่งพิกัด: ทางซ้าย</button>' +
          '  <button type="button" class="v34-choice-btn" data-v34-action="coop-dir" data-dir="center" style="min-height:52px;width:100%;padding:12px 16px;border-radius:10px;background:#1f4e79;color:#fff;border:2px solid #93c5fd;cursor:pointer;">ส่งพิกัด: ตรงกลาง</button>' +
          '  <button type="button" class="v34-choice-btn" data-v34-action="coop-dir" data-dir="right" style="min-height:52px;width:100%;padding:12px 16px;border-radius:10px;background:#1f4e79;color:#fff;border:2px solid #93c5fd;cursor:pointer;">ส่งพิกัด: ทางขวา</button>' +
          '</div>';
      } else {
        html += '<p><strong>เบาะแสประวัติศาสตร์:</strong> ' + escHtml(st.archivistClue) + '</p>' +
          '<div style="display:grid;gap:8px;margin-top:8px;">';
        st.archivistChoices.forEach(function (ch, idx) {
          html += '<button type="button" class="v34-choice-btn" data-v34-action="coop-archivist" data-choice="' + idx + '" style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid #64748b;background:#1a2438;color:#fff;cursor:pointer;">' +
            (idx + 1) + '. ' + escHtml(ch) + '</button>';
        });
        html += '</div>';
      }
      html += '</div>';
    }

    if (coopState.log.length > 0) {
      html += '<h4>บันทึกการสื่อสารของทีมคู่หู</h4><ul style="padding-left:20px;display:grid;gap:4px;">' +
        coopState.log.slice(-6).map(function (line) { return '<li>' + escHtml(line) + '</li>'; }).join("") +
        '</ul>';
    }
    return html;
  }

  function renderBlessingHtml() {
    var info = getBangkokYearInfo();
    var rec = getBlessingRecord();
    var active = blessingState.activeBlessing || HISTORICAL_BLESSINGS[hashBlessingSeed("blessing:" + info.dateKey) % HISTORICAL_BLESSINGS.length];
    var yearClaimed = Boolean(rec.claimedYears && rec.claimedYears[String(info.beYear)]);
    var titleText = "ผู้พิทักษ์กาลเวลา พ.ศ. " + info.beYear;

    var html = '<p style="font-size:1.05rem;color:#fde68a;"><strong>สวัสดีปีใหม่ พ.ศ. ' + info.beYear + '!</strong> ระฆังพรข้ามกาลเวลาและคำอวยพรจากปราชญ์ไทย 12 บท ตั้งแต่สุโขทัยถึงยุคปัจจุบัน (กดปุ่ม R เพื่อฟังซ้ำ หรือ Ctrl เพื่อหยุดเสียง)</p>';
    if (blessingState.notice) {
      html += '<p style="padding:10px;border-left:4px solid #6ee7b7;background:#122b23;border-radius:6px;color:#ecfdf5;">' + escHtml(blessingState.notice) + '</p>';
    }
    html += '<article style="border:2px solid #d4af37;border-radius:10px;padding:14px;background:#182235;margin-bottom:12px;">' +
      '<h3 style="margin:0 0 6px;color:#ffd86b;">' + escHtml(active.source) + ' (' + escHtml(active.era) + ')</h3>' +
      '<p style="margin:0 0 8px;font-size:1.08rem;color:#ffffff;"><strong>"' + escHtml(active.quote) + '"</strong></p>' +
      '<p style="margin:0;color:#dbeafe;">' + escHtml(active.blessing) + '</p>' +
      '</article>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
      '  <button type="button" data-v34-action="blessing-draw-daily" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#2563eb;color:#fff;border:1px solid #93c5fd;cursor:pointer;font-weight:700;">ตีระฆังรับพรประจำวันนี้ (+15 EXP/วัน)</button>' +
      '  <button type="button" data-v34-action="blessing-draw-random" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1e3a5f;color:#fff;border:1px solid #93c5fd;cursor:pointer;">สุ่มรับพรปราชญ์ไทยบทใหม่</button>' +
      '  <button type="button" data-v34-action="blessing-copy" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1f5c3a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">คัดลอกคำอวยพรส่งให้เพื่อน</button>' +
      '</div>' +
      '<div style="border:1px solid #3d5070;border-radius:10px;padding:12px;background:#141e30;">' +
      '  <h4 style="margin:0 0 6px;color:#ffd86b;">ของขวัญฉายาที่ระลึกประจำปี พ.ศ. ' + info.beYear + ' (ฟรีสำหรับทุกคน)</h4>' +
      '  <p style="margin:0 0 8px;">ฉายา: <strong>' + escHtml(titleText) + '</strong> | ตีระฆังรับพรสะสมแล้ว: <strong>' + Number(rec.totalDraws || 0) + ' ครั้ง</strong></p>' +
      '  <button type="button" data-v34-action="blessing-claim-title" style="min-height:46px;padding:10px 14px;border-radius:8px;background:' + (yearClaimed ? "#2d4a3e" : "#854d0e") + ';color:#fff;border:1px solid #ffd86b;cursor:pointer;font-weight:700;">' +
      (yearClaimed ? ("ได้รับฉายา " + escHtml(titleText) + " เรียบร้อยแล้ว") : ("กดรับฉายา " + escHtml(titleText) + " (+100 EXP ฟรี)")) +
      '</button>' +
      '</div>';
    return html;
  }

  function renderChronicleHtml() {
    var s = gatherPersonalChronicle();
    var html = '<p>รวมความสำเร็จทุกย่างก้าวของคุณในเกม <strong>THAI HISTORY – LIFE THROUGH TIME</strong> ประจำปี <strong>พ.ศ. ' + s.beYear + '</strong> แบบอ่านเรียงเส้นตรงสำหรับโปรแกรมอ่านหน้าจอ (กด R ฟังสรุปเสียงซ้ำ หรือ Ctrl หยุดเสียง)</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
      '  <button type="button" data-v34-action="chronicle-narrate" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#2563eb;color:#fff;border:1px solid #93c5fd;cursor:pointer;font-weight:700;">ฟังเสียงสรุปการเดินทางของฉัน (Audio Recap)</button>' +
      '  <button type="button" data-v34-action="chronicle-stop-speech" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#475569;color:#fff;border:1px solid #cbd5e1;cursor:pointer;">หยุดเสียงบรรยาย (Ctrl)</button>' +
      '  <button type="button" data-v34-action="chronicle-copy" style="min-height:46px;padding:10px 14px;border-radius:8px;background:#1f5c3a;color:#fff;border:1px solid #6ee7b7;cursor:pointer;">คัดลอกสมุดบันทึกเกียรติยศ (ข้อความเส้นตรง)</button>' +
      '</div>' +
      '<ul style="list-style:none;padding:0;margin:0;display:grid;gap:8px;">' +
      '  <li style="padding:10px;border-radius:8px;background:#162033;border-left:4px solid #ffd86b;"><strong>นักเดินทาง:</strong> ' + escHtml(s.playerName) + (s.annualTitle ? (' · <strong>ฉายาที่ระลึก:</strong> ' + escHtml(s.annualTitle)) : ' · (ยังไม่ได้รับฉายาปีใหม่ กดรับฟรีได้ที่เมนูระฆังพรข้ามกาลเวลา)') + '</li>' +
      '  <li style="padding:10px;border-radius:8px;background:#162033;border-left:4px solid #60a5fa;"><strong>ระดับโลกประวัติศาสตร์และบารมีพลเมือง:</strong> เลเวล ' + s.rpgLevel + ' · บารมีพลเมือง ' + s.civicRep + ' แต้ม (' + escHtml(s.civicRank) + ')</li>' +
      '  <li style="padding:10px;border-radius:8px;background:#162033;border-left:4px solid #34d399;"><strong>ภารกิจท้าทายประวัติศาสตร์รายวัน:</strong> ต่อเนื่องปัจจุบัน ' + s.dailyStreak + ' วัน · สถิติสูงสุด ' + s.dailyBestStreak + ' วัน · คะแนนสะสม ' + s.dailyTotalScore + ' คะแนน</li>' +
      '  <li style="padding:10px;border-radius:8px;background:#162033;border-left:4px solid #f472b6;"><strong>เกียรติบัตรดิจิทัล:</strong> ปลดล็อกแล้ว ' + s.certCount + ' ใบ' + (s.certTitles.length ? (' (' + escHtml(s.certTitles.join(", ")) + ')') : '') + '</li>' +
      '  <li style="padding:10px;border-radius:8px;background:#162033;border-left:4px solid #a78bfa;"><strong>พิพิธภัณฑ์เสียง 3 มิติ และภารกิจคู่หูต่างสาย:</strong> สำรวจโบราณวัตถุ ' + s.museumVisited + '/' + s.museumTotal + ' จุด · คู่หูต่างสาย ' + s.coopCompleted + '/' + s.coopTotal + ' ภารกิจ</li>' +
      '  <li style="padding:10px;border-radius:8px;background:#162033;border-left:4px solid #fbbf24;"><strong>สมุดคลังความรู้ 5 สาระและแผนที่ GPS ไทยจริง:</strong> คลังความรู้ ' + s.encyclopediaFound + '/' + s.encyclopediaTotal + ' รายการ (' + s.encyclopediaPct + '%) · ตราประทับ GPS ' + s.geoStamps + '/' + s.geoTotal + ' แหล่ง · ตีระฆังรับพร ' + s.blessingCount + ' ครั้ง</li>' +
      '</ul>';
    return html;
  }

  function renderActiveDrawer() {
    if (!drawerEl || !activeFeature) return;
    var titleEl = drawerEl.querySelector("#v34-drawer-title");
    var bodyEl = drawerEl.querySelector("#v34-drawer-body");
    var voiceBtn = drawerEl.querySelector("#v34-btn-toggle-npc-voice");
    var studio = getStudio();
    if (voiceBtn && studio) {
      voiceBtn.textContent = "เสียงบรรยาย NPC: " + (studio.isNpcVoiceEnabled() ? "เปิด" : "ปิด");
      voiceBtn.setAttribute("aria-pressed", studio.isNpcVoiceEnabled() ? "true" : "false");
    }

    var titles = {
      certificates: "1. เกียรติบัตรดิจิทัลพิชิตประวัติศาสตร์และ 5 สาระ",
      daily: "2. ภารกิจท้าทายประวัติศาสตร์รายวันและสถิติต่อเนื่อง",
      exam: "3. สนามประลองข้อสอบสังคมศึกษาและประวัติศาสตร์ (6 สนามจริง)",
      onboarding: "4. คู่มือเสียงปุ่มเดียว 60 วินาที",
      about: "5. เกี่ยวกับเกมและผู้พัฒนา (THAI HISTORY v34.0.0)",
      classroom: "6. ห้องเรียนสดรหัส 6 หลักสำหรับครูสังคมศึกษา",
      museum: "7. พิพิธภัณฑ์เสียงประวัติศาสตร์ไทย 3 มิติพร้อม NPC มัคคุเทศก์",
      coop: "8. ภารกิจคู่หูต่างสาย ตาบอดและตาดีเล่นด้วยกัน",
      blessing: "ของขวัญปีใหม่: ระฆังพรข้ามกาลเวลาและคำอวยพรจากปราชญ์ไทย",
      chronicle: "ของขวัญปีใหม่: สมุดบันทึกเกียรติยศการเดินทางของฉัน",
      ud_settings: "ศูนย์ตั้งค่า Universal Design (WCAG 2.2 AA)"
    };
    if (titleEl) titleEl.textContent = titles[activeFeature] || "ศูนย์การเรียนรู้ THAI HISTORY v34.0.0";
    if (!bodyEl) return;

    if (activeFeature === "certificates") bodyEl.innerHTML = renderCertificatesHtml();
    else if (activeFeature === "daily") bodyEl.innerHTML = renderDailyHtml();
    else if (activeFeature === "exam") bodyEl.innerHTML = renderExamArenaHtml();
    else if (activeFeature === "onboarding") bodyEl.innerHTML = renderOnboardingHtml();
    else if (activeFeature === "about") bodyEl.innerHTML = renderAboutCreatorHtml();
    else if (activeFeature === "classroom") bodyEl.innerHTML = renderClassroomHtml();
    else if (activeFeature === "museum") bodyEl.innerHTML = renderMuseumHtml();
    else if (activeFeature === "coop") bodyEl.innerHTML = renderCoopHtml();
    else if (activeFeature === "blessing") bodyEl.innerHTML = renderBlessingHtml();
    else if (activeFeature === "chronicle") bodyEl.innerHTML = renderChronicleHtml();
    else if (activeFeature === "ud_settings") bodyEl.innerHTML = renderUniversalDesignHtml();
  }

  function renderUniversalDesignHtml() {
    var ud = getUD();
    var p = (ud && typeof ud.getPrefs === "function") ? ud.getPrefs() : { ultraContrast: false, fontScale: 100, reduceMotion: false, liveCaptions: true, haptics: true, touchBarMode: "auto" };
    var touchInfo = (ud && typeof ud.detectTouchCapableDevice === "function" && ud.detectTouchCapableDevice()) ? "ตรวจพบอุปกรณ์จอสัมผัส (รองรับ Hybrid คีย์บอร์ด/เบรลล์ร่วมกัน)" : "อุปกรณ์คีย์บอร์ด/เมาส์ (สามารถเปิดแถบสัมผัสเพิ่มได้)";
    var scaleBtns = [100, 125, 150, 175, 200].map(function (sc) {
      var active = Number(p.fontScale) === sc;
      return '<button type="button" data-v34-action="ud-font-scale" data-scale="' + sc + '" aria-pressed="' + (active ? "true" : "false") + '" style="min-height:48px;padding:10px 14px;border-radius:8px;border:2px solid ' + (active ? '#ffd86b' : '#64748b') + ';background:' + (active ? '#1f4e79' : '#1a2438') + ';color:#fff;cursor:pointer;font-weight:700;">' + sc + '%</button>';
    }).join("");
    return '<div style="display:grid;gap:12px;">' +
      '<p style="margin:0;">ตั้งค่าการมองเห็น เสียง คำบรรยายเสียงสด การสั่น และแถบควบคุมสัมผัสมือถือ/iPad บันทึกอัตโนมัติและซิงก์ข้ามเครื่องครับ</p>' +
      '<section style="padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;">' +
      '  <h3 style="margin:0 0 8px 0;color:#ffd86b;">1. ขนาดตัวอักษรทั้งเกม (Reflow ไม่ล้นหน้าจอแนวนอน) — ปัจจุบัน ' + escHtml(p.fontScale) + '%</h3>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' + scaleBtns + '</div>' +
      '</section>' +
      '<section style="padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;display:grid;gap:8px;">' +
      '  <h3 style="margin:0 0 4px 0;color:#ffd86b;">2. สวิตช์ช่วยการมองเห็น การได้ยิน และการสั่น</h3>' +
      '  <button type="button" class="v34-choice-btn" data-v34-action="ud-toggle" data-key="ultraContrast" aria-pressed="' + (p.ultraContrast ? "true" : "false") + '" style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid ' + (p.ultraContrast ? '#ffd86b' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">โหมดความเปรียบต่างสูงพิเศษ 7:1 (สายตาเลือนราง): ' + (p.ultraContrast ? 'เปิดอยู่' : 'ปิดอยู่') + '</button>' +
      '  <button type="button" class="v34-choice-btn" data-v34-action="ud-toggle" data-key="liveCaptions" aria-pressed="' + (p.liveCaptions ? "true" : "false") + '" style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid ' + (p.liveCaptions ? '#6ee7b7' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">คำบรรยายเสียงสดและสัญญาณภาพ (ผู้เล่นหูหนวก/หูตึง): ' + (p.liveCaptions ? 'เปิดอยู่' : 'ปิดอยู่') + '</button>' +
      '  <button type="button" class="v34-choice-btn" data-v34-action="ud-toggle" data-key="haptics" aria-pressed="' + (p.haptics ? "true" : "false") + '" style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid ' + (p.haptics ? '#6ee7b7' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">การสั่นตอบสนองปลอดภัย (ชนกำแพง/ตอบคำถาม/บอส/ระฆัง): ' + (p.haptics ? 'เปิดอยู่' : 'ปิดอยู่') + '</button>' +
      '  <button type="button" class="v34-choice-btn" data-v34-action="ud-toggle" data-key="reduceMotion" aria-pressed="' + (p.reduceMotion ? "true" : "false") + '" style="min-height:52px;width:100%;text-align:left;padding:12px 16px;border-radius:10px;border:2px solid ' + (p.reduceMotion ? '#6ee7b7' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">โหมดลดการเคลื่อนไหวหน้าจอ (Reduce Motion): ' + (p.reduceMotion ? 'เปิดอยู่' : 'ปิดอยู่') + '</button>' +
      '</section>' +
      '<section style="padding:12px;border:1px solid #485b7a;border-radius:10px;background:#131d2e;display:grid;gap:8px;">' +
      '  <h3 style="margin:0 0 4px 0;color:#ffd86b;">3. แถบปุ่มควบคุมสัมผัสด้านล่างจอ (มือถือ / iPad / แท็บเล็ต)</h3>' +
      '  <p style="margin:0;color:#cbd5e1;">' + escHtml(touchInfo) + '</p>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '    <button type="button" data-v34-action="ud-touch-mode" data-mode="auto" aria-pressed="' + (p.touchBarMode === "auto" ? "true" : "false") + '" style="min-height:48px;padding:10px 14px;border-radius:8px;border:2px solid ' + (p.touchBarMode === "auto" ? '#ffd86b' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">อัตโนมัติตามจอสัมผัส</button>' +
      '    <button type="button" data-v34-action="ud-touch-mode" data-mode="on" aria-pressed="' + (p.touchBarMode === "on" ? "true" : "false") + '" style="min-height:48px;padding:10px 14px;border-radius:8px;border:2px solid ' + (p.touchBarMode === "on" ? '#ffd86b' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">เปิดแสดงตลอดเวลา</button>' +
      '    <button type="button" data-v34-action="ud-touch-mode" data-mode="off" aria-pressed="' + (p.touchBarMode === "off" ? "true" : "false") + '" style="min-height:48px;padding:10px 14px;border-radius:8px;border:2px solid ' + (p.touchBarMode === "off" ? '#ffd86b' : '#64748b') + ';background:#1a2438;color:#fff;cursor:pointer;">ซ่อนแถบสัมผัส</button>' +
      '  </div>' +
      '</section>' +
      '<div><button type="button" data-v34-action="ud-reset" style="min-height:48px;padding:10px 16px;border-radius:8px;background:#3a1919;color:#fff;border:1px solid #f08080;cursor:pointer;">คืนค่า Universal Design ทั้งหมดเป็นค่าเริ่มต้น</button></div>' +
      '</div>';
  }

  // ===== EVENT DELEGATION & KEYBOARD ACCESSIBILITY (ZERO INLINE ONCLICK) =====
  function wireDrawerEvents(wrapper) {
    wrapper.addEventListener("click", function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest("[data-v34-action]") : null;
      if (!target) return;
      var action = target.getAttribute("data-v34-action");
      if (action === "close-drawer") { closeDrawer(); return; }
      if (action === "toggle-npc-voice") {
        var studio = getStudio();
        if (studio) {
          var on = studio.toggleNpcVoice();
          renderActiveDrawer();
          announcePolite(on ? "เปิดเสียงบรรยาย NPC แล้ว" : "ปิดเสียงบรรยาย NPC แล้ว");
        }
        return;
      }
      if (action === "switch-feature") {
        openDrawer(target.getAttribute("data-feature"), lastFocusedBeforeOpen);
        return;
      }
      if (action === "cert-download") {
        var certs = listCertificates();
        var c = certs[Number(target.getAttribute("data-index") || 0)];
        if (c && downloadCertificatePng(c)) {
          announcePolite("กำลังดาวน์โหลดภาพเกียรติบัตร " + c.title + " เป็นไฟล์ PNG ครับ");
        }
        return;
      }
      if (action === "cert-copy") {
        var certs2 = listCertificates();
        var c2 = certs2[Number(target.getAttribute("data-index") || 0)];
        if (c2) {
          copyPlainText(buildCertificateText(c2), function (ok) {
            announcePolite(ok ? "คัดลอกข้อความรับรองเกียรติบัตรเรียบร้อยแล้วครับ" : "ไม่สามารถคัดลอกข้อความได้ กรุณาคัดลอกด้วยตนเอง");
          });
        }
        return;
      }
      if (action === "daily-answer") {
        var chIdx = Number(target.getAttribute("data-choice"));
        var qd = dailyState.questions[dailyState.currentIndex];
        if (qd && dailyState.answers[dailyState.currentIndex] === undefined) {
          dailyState.answers[dailyState.currentIndex] = chIdx;
          var st = getStudio();
          if (typeof qd.answerIndex === "number") {
            var ok = chIdx === qd.answerIndex;
            if (st) st.playSfx(ok ? "exam_correct" : "exam_wrong");
            notifySoundVisual(ok ? "ภารกิจรายวัน: ถูก" : "ภารกิจรายวัน: ผิด", ok ? "ตอบถูกต้อง!" : "เฉลยคือข้อ " + (qd.answerIndex + 1), ok ? "success" : "warn", ok ? "correct" : "wrong");
            renderActiveDrawer();
            focusDrawerAnchor("[data-v34-feedback-anchor]");
            announcePolite((ok ? "ตอบถูกต้อง! " : "ยังไม่ถูก เฉลยคือข้อ " + (qd.answerIndex + 1) + " ") + (qd.explanation || ""));
          } else {
            if (st) st.playSfx("ui_click");
            notifySoundVisual("ภารกิจรายวัน", "บันทึกคำตอบข้อ " + (chIdx + 1) + " แล้ว รอเซิร์ฟเวอร์ตรวจตอนส่ง", "info", "select");
            renderActiveDrawer();
            focusDrawerAnchor("[data-v34-feedback-anchor]");
            announcePolite("บันทึกคำตอบข้อ " + (chIdx + 1) + " แล้ว กด Enter เพื่อดำเนินการต่อ");
          }
        }
        return;
      }
      if (action === "daily-next") {
        dailyState.currentIndex += 1;
        renderActiveDrawer();
        focusDrawerAnchor("[data-v34-question-anchor]");
        return;
      }
      if (action === "daily-submit") {
        submitDailyChallenge().then(function () {
          renderActiveDrawer();
          focusDrawerAnchor("#v34-drawer-title");
          if (dailyState.lastResult) {
            announcePolite("บันทึกภารกิจรายวันแล้ว ตอบถูก " + dailyState.lastResult.correct + " จาก " + dailyState.lastResult.total + " ข้อ สถิติต่อเนื่อง " + dailyState.lastResult.streak + " วัน");
          }
        });
        return;
      }
      if (action === "exam-start-practice" || action === "exam-start-timed") {
        var aSel = wrapper.querySelector("#v34-exam-arena-select");
        var sSel = wrapper.querySelector("#v34-exam-strand-select");
        var cSel = wrapper.querySelector("#v34-exam-count-select");
        startExamSession({
          arenaId: aSel ? aSel.value : "onet",
          strandId: sSel ? sSel.value : "all",
          limit: cSel ? Number(cSel.value) : 10,
          mode: action === "exam-start-timed" ? "timed" : "practice"
        });
        renderActiveDrawer();
        focusDrawerAnchor("[data-v34-question-anchor]");
        announcePolite("เริ่มทำข้อสอบแล้ว จำนวน " + examState.questions.length + " ข้อ กดเลข 1 ถึง 4 เพื่อตอบ หรือกด R ฟังโจทย์ซ้ำ");
        return;
      }
      if (action === "exam-answer") {
        var r = answerExamQuestion(Number(target.getAttribute("data-choice")));
        if (r.ok) {
          renderActiveDrawer();
          focusDrawerAnchor("[data-v34-feedback-anchor]");
          announcePolite(r.feedback);
        }
        return;
      }
      if (action === "exam-hint") {
        examState.showHint = true;
        renderActiveDrawer();
        var qh = examState.questions[examState.currentIndex];
        if (qh) announcePolite("คำใบ้: " + qh.hint);
        return;
      }
      if (action === "exam-next") {
        nextExamQuestion();
        renderActiveDrawer();
        focusDrawerAnchor(examState.finished ? "#v34-drawer-title" : "[data-v34-question-anchor]");
        return;
      }
      if (action === "exam-reset") {
        stopExamTimer();
        examState.active = false;
        examState.finished = false;
        renderActiveDrawer();
        focusDrawerAnchor("#v34-drawer-title");
        return;
      }
      if (action === "ob-play") { playOnboardingChapter(0); return; }
      if (action === "ob-pause") {
        if (onboardingState.paused) {
          playOnboardingChapter(onboardingState.chapterIndex);
        } else {
          onboardingState.paused = true;
          stopOnboardingTimers();
          renderActiveDrawer();
          announcePolite("หยุดคู่มือเสียงชั่วคราวแล้ว");
        }
        return;
      }
      if (action === "ob-prev") { playOnboardingChapter(Math.max(0, onboardingState.chapterIndex - 1)); return; }
      if (action === "ob-next") { playOnboardingChapter(onboardingState.chapterIndex + 1); return; }
      if (action === "cls-create") {
        var ca = wrapper.querySelector("#v34-cls-arena");
        var cq = wrapper.querySelector("#v34-cls-qcount");
        createClassroomRoom({ arenaId: ca ? ca.value : "onet", questionCount: cq ? Number(cq.value) : 5 }).then(function () {
          renderActiveDrawer();
          announcePolite("สร้างห้องเรียนสดสำเร็จ รหัส 6 หลักคือ " + classroomState.roomCode);
        });
        return;
      }
      if (action === "cls-join") {
        var ci = wrapper.querySelector("#v34-cls-code");
        var cn = wrapper.querySelector("#v34-cls-name");
        joinClassroomRoom(ci ? ci.value : "", cn ? cn.value : "").then(function (res) {
          if (!res.ok) {
            announcePolite(res.message || "เข้าร่วมห้องเรียนไม่สำเร็จ");
            return;
          }
          renderActiveDrawer();
          focusDrawerAnchor("[data-v34-question-anchor]");
          announcePolite("เข้าร่วมห้องเรียนรหัส " + classroomState.roomCode + " สำเร็จแล้ว");
        });
        return;
      }
      if (action === "cls-answer") {
        submitClassroomAnswer(Number(target.getAttribute("data-choice"))).then(function () {
          renderActiveDrawer();
          focusDrawerAnchor("[data-v34-question-anchor]");
          announcePolite(classroomState.lastFeedback);
        });
        return;
      }
      if (action === "cls-refresh") {
        var vps = getVps();
        if (classroomState.mode === "vps" && vps && typeof vps.getClassroomState === "function") {
          vps.getClassroomState(classroomState.roomCode).then(function (res) {
            if (res && res.ok && res.data && res.data.room) {
              classroomState.room.participants = res.data.room.participants || [];
            }
            renderActiveDrawer();
            announcePolite("อัปเดตรายชื่อและคะแนนสดเรียบร้อยแล้ว");
          });
        } else {
          renderActiveDrawer();
          announcePolite("อัปเดตข้อมูลห้องเรียนเรียบร้อยแล้ว");
        }
        return;
      }
      if (action === "cls-export-csv") {
        if (!classroomState.room) return;
        var csvText = buildClassroomCsv(classroomState.room);
        var blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
        downloadBlobFile("thai-history-classroom-" + classroomState.room.code + ".csv", blob);
        announcePolite("ส่งออกไฟล์คะแนน CSV ภาษาไทยพร้อม UTF-8 BOM เรียบร้อยแล้ว");
        return;
      }
      if (action === "cls-copy-summary") {
        if (!classroomState.room) return;
        var rm = classroomState.room;
        var lines = ["สรุปผลห้องเรียนสด THAI HISTORY รหัส " + rm.code + " (" + (rm.arenaName || rm.arenaId) + ")"];
        (rm.participants || []).forEach(function (p, i) {
          lines.push((i + 1) + ". " + p.name + ": " + Number(p.score || 0) + " คะแนน (ถูก " + Number(p.correct || 0) + "/" + rm.questionCount + ")");
        });
        copyPlainText(lines.join("\n"), function (ok) {
          announcePolite(ok ? "คัดลอกข้อความสรุปคะแนนห้องเรียนแล้ว" : "ไม่สามารถคัดลอกข้อความได้");
        });
        return;
      }
      if (action === "cls-leave") {
        classroomState.role = "home";
        classroomState.notice = "";
        renderActiveDrawer();
        return;
      }
      if (action === "museum-era") {
        enterMuseumEra(Number(target.getAttribute("data-era-index") || 0));
        renderActiveDrawer();
        return;
      }
      if (action === "museum-step") {
        moveMuseumStep(Number(target.getAttribute("data-delta") || 0));
        renderActiveDrawer();
        return;
      }
      if (action === "museum-inspect") {
        var ins = inspectCurrentMuseumExhibit();
        renderActiveDrawer();
        if (ins.ok && ins.certificate) {
          announcePolite("บันทึกหลักฐานครบ 3 จุดในยุคนี้! ปลดล็อกเกียรติบัตรดิจิทัลรหัส " + ins.certificate.id);
        }
        return;
      }
      if (action === "coop-start-npc") {
        var cm = wrapper.querySelector("#v34-coop-mission");
        var cr = wrapper.querySelector("#v34-coop-role");
        startCoopNpcMission(cm ? Number(cm.value) : 0, cr ? cr.value : "scout");
        renderActiveDrawer();
        return;
      }
      if (action === "coop-create-online") {
        var cm2 = wrapper.querySelector("#v34-coop-mission");
        var cr2 = wrapper.querySelector("#v34-coop-role");
        createCoopOnlineParty(cm2 ? Number(cm2.value) : 0, cr2 ? cr2.value : "scout").then(function () {
          renderActiveDrawer();
        });
        return;
      }
      if (action === "coop-join-online") {
        var cj = wrapper.querySelector("#v34-coop-join-code");
        joinCoopOnlineParty(cj ? cj.value : "").then(function (res) {
          if (!res.ok) announcePolite(res.message || "เข้าร่วมปาร์ตี้ไม่สำเร็จ");
          renderActiveDrawer();
        });
        return;
      }
      if (action === "coop-ping") { pingCoopStereoBeacon(); return; }
      if (action === "coop-dir") {
        submitCoopScoutDirection(target.getAttribute("data-dir")).then(function () { renderActiveDrawer(); });
        return;
      }
      if (action === "coop-archivist") {
        submitCoopArchivistAnswer(Number(target.getAttribute("data-choice"))).then(function () { renderActiveDrawer(); });
        return;
      }
      if (action === "blessing-draw-daily") {
        drawDailyBlessing(false);
        renderActiveDrawer();
        return;
      }
      if (action === "blessing-draw-random") {
        drawDailyBlessing(true);
        renderActiveDrawer();
        return;
      }
      if (action === "blessing-claim-title") {
        claimAnnualNewYearTitle();
        renderActiveDrawer();
        return;
      }
      if (action === "blessing-copy") {
        copyPlainText(buildBlessingShareText(), function (ok) {
          announcePolite(ok ? "คัดลอกคำอวยพรปราชญ์ไทยเรียบร้อยแล้ว ส่งให้เพื่อนได้เลยครับ" : "ไม่สามารถคัดลอกข้อความได้");
        });
        return;
      }
      if (action === "chronicle-narrate") {
        narratePersonalChronicle();
        return;
      }
      if (action === "chronicle-stop-speech") {
        var stStop = getStudio();
        if (stStop) stStop.stopNpcSpeech();
        announcePolite("หยุดเสียงบรรยายสรุปการเดินทางแล้ว");
        return;
      }
      if (action === "chronicle-copy") {
        copyPlainText(buildPersonalChronicleText(), function (ok) {
          announcePolite(ok ? "คัดลอกสมุดบันทึกเกียรติยศการเดินทางเรียบร้อยแล้วครับ" : "ไม่สามารถคัดลอกข้อความได้");
        });
        return;
      }
      if (action === "ud-font-scale") {
        var udFs = getUD();
        var scVal = Number(target.getAttribute("data-scale") || 100);
        if (udFs && typeof udFs.setPref === "function") {
          udFs.setPref("fontScale", scVal, "ตั้งขนาดตัวอักษรทั้งเกมเป็น " + scVal + " เปอร์เซ็นต์แล้วครับ");
        }
        renderActiveDrawer();
        return;
      }
      if (action === "ud-toggle") {
        var udTg = getUD();
        var kName = target.getAttribute("data-key");
        if (udTg && typeof udTg.getPrefs === "function" && typeof udTg.setPref === "function" && kName) {
          var curP = udTg.getPrefs();
          var nextV = !curP[kName];
          var labelMap = {
            ultraContrast: nextV ? "เปิดโหมดความเปรียบต่างสูงพิเศษ 7 ต่อ 1 แล้วครับ" : "ปิดโหมดความเปรียบต่างสูงพิเศษแล้วครับ",
            liveCaptions: nextV ? "เปิดคำบรรยายเสียงสดแล้วครับ" : "ปิดคำบรรยายเสียงสดแล้วครับ",
            haptics: nextV ? "เปิดการสั่นตอบสนองแล้วครับ" : "ปิดการสั่นตอบสนองแล้วครับ",
            reduceMotion: nextV ? "เปิดโหมดลดการเคลื่อนไหวแล้วครับ" : "ปิดโหมดลดการเคลื่อนไหวแล้วครับ"
          };
          udTg.setPref(kName, nextV, labelMap[kName] || "บันทึกการตั้งค่าแล้วครับ");
          if (kName === "liveCaptions" && nextV) notifySoundVisual("คำบรรยายเสียงสด", "เปิดใช้งานคำบรรยายเสียงและสัญญาณภาพแล้ว", "success");
          if (kName === "haptics" && nextV) notifySoundVisual("", "", "info", "tap");
        }
        renderActiveDrawer();
        return;
      }
      if (action === "ud-touch-mode") {
        var udTm = getUD();
        var mVal = target.getAttribute("data-mode") || "auto";
        if (udTm && typeof udTm.setPref === "function") {
          udTm.setPref("touchBarMode", mVal, "อัปเดตโหมดแถบปุ่มสัมผัสเรียบร้อยแล้วครับ");
        }
        renderActiveDrawer();
        return;
      }
      if (action === "ud-reset") {
        var udRs = getUD();
        if (udRs && typeof udRs.resetPrefs === "function") udRs.resetPrefs();
        renderActiveDrawer();
        return;
      }
    });

    function focusDrawerAnchor(selector) {
      if (!drawerEl) return;
      var targetEl = (selector && drawerEl.querySelector(selector)) || drawerEl.querySelector("#v34-drawer-title");
      if (targetEl && typeof targetEl.focus === "function") {
        setTimeout(function () { try { targetEl.focus(); } catch (_) {} }, 25);
      }
    }

    function resolveDigit1To4(ev) {
      var codeMatch = /^Digit([1-4])$/.exec(String(ev.code || ""));
      if (codeMatch) return Number(codeMatch[1]);
      var keyStr = String(ev.key || "");
      if (keyStr === "1" || keyStr === "2" || keyStr === "3" || keyStr === "4") return Number(keyStr);
      // Thai Kedmanee top-row fallback (ๅ / - ภ)
      if (keyStr === "ๅ") return 1;
      if (keyStr === "/") return 2;
      if (keyStr === "-") return 3;
      if (keyStr === "ภ") return 4;
      return 0;
    }

    function repeatActiveDrawerContext() {
      var studio = getStudio();
      if (activeFeature === "exam" && examState.active && !examState.finished) {
        var qe = examState.questions[examState.currentIndex];
        if (qe) {
          var txt = "ข้อที่ " + (examState.currentIndex + 1) + ": " + qe.prompt + " ตัวเลือก 1 " + qe.choices[0] + " ตัวเลือก 2 " + qe.choices[1] + " ตัวเลือก 3 " + qe.choices[2] + " ตัวเลือก 4 " + qe.choices[3];
          announcePolite(txt);
        }
        return;
      }
      if (activeFeature === "daily" && !dailyState.submitted && dailyState.questions[dailyState.currentIndex]) {
        var qd2 = dailyState.questions[dailyState.currentIndex];
        announcePolite("ข้อรายวันที่ " + (dailyState.currentIndex + 1) + ": " + qd2.prompt + " 1 " + qd2.choices[0] + " 2 " + qd2.choices[1] + " 3 " + qd2.choices[2] + " 4 " + qd2.choices[3]);
        return;
      }
      if (activeFeature === "classroom" && classroomState.role === "student" && classroomState.room && classroomState.room.questions) {
        var qc2 = classroomState.room.questions[classroomState.currentQIndex];
        if (qc2) {
          announcePolite("คำถามห้องเรียนข้อที่ " + (classroomState.currentQIndex + 1) + ": " + qc2.prompt + " 1 " + qc2.choices[0] + " 2 " + qc2.choices[1] + " 3 " + qc2.choices[2] + " 4 " + qc2.choices[3]);
        }
        return;
      }
      if (activeFeature === "museum") {
        var gal = getMuseumGallery();
        var nr = findNearestMuseumExhibit(gal, museumState.posX);
        var mTxt = museumState.inspectedExhibit
          ? (museumState.inspectedExhibit.title + " — " + museumState.inspectedExhibit.narration)
          : ("ตำแหน่ง " + museumState.posX + " ใน" + gal.eraName + " จุดจัดแสดงที่ใกล้ที่สุดคือ " + (nr.exhibit ? nr.exhibit.title : "") + " ห่าง " + nr.distance + " ก้าว");
        announcePolite(mTxt);
        if (studio && museumState.inspectedExhibit) studio.speakNpcRole(gal.guideRole, mTxt);
        return;
      }
      if (activeFeature === "coop") {
        var cmNow = getCurrentCoopMission();
        var stNow = cmNow.stages[coopState.stageIndex];
        if (stNow) {
          announcePolite(cmNow.eraName + " ด่านที่ " + (coopState.stageIndex + 1) + " เบาะแสนักจดหมายเหตุ: " + stNow.archivistClue);
        }
        return;
      }
      if (activeFeature === "onboarding") {
        playOnboardingChapter(onboardingState.chapterIndex);
        return;
      }
      if (activeFeature === "blessing") {
        drawDailyBlessing(false);
        renderActiveDrawer();
        return;
      }
      if (activeFeature === "chronicle") {
        narratePersonalChronicle();
      }
    }

    wrapper.addEventListener("keydown", function (ev) {
      if (wrapper.hidden) return;
      // Dark Horizon-style instant speech cut on bare Control key
      if (ev.key === "Control" && !ev.altKey && !ev.shiftKey && !ev.metaKey) {
        var stCut = getStudio();
        if (stCut) stCut.stopNpcSpeech();
        return;
      }
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (root) root.__thEscConsumedAt = Date.now();
        closeDrawer();
        return;
      }
      // Focus Trap inside Modal Drawer
      if (ev.key === "Tab") {
        var focusables = getFocusableInDrawer();
        if (focusables.length === 0) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        var active = root && root.document ? root.document.activeElement : null;
        if (ev.shiftKey && (active === first || !wrapper.contains(active))) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && active === last) {
          ev.preventDefault();
          first.focus();
        }
        return;
      }

      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      // Universal 'R' Repeat Shortcut (works on both Thai & English keyboard layouts via ev.code)
      if (!ev.ctrlKey && !ev.altKey && !ev.metaKey && (ev.code === "KeyR" || ev.key === "r" || ev.key === "R")) {
        ev.preventDefault();
        ev.stopPropagation();
        repeatActiveDrawerContext();
        return;
      }

      var digit14 = (!ev.ctrlKey && !ev.altKey && !ev.metaKey) ? resolveDigit1To4(ev) : 0;

      // 1) Exam Arena: 1-4 rapid answer + Enter to advance when answered
      if (activeFeature === "exam" && examState.active && !examState.finished) {
        if (examState.selectedIndex === null && digit14 >= 1 && digit14 <= 4) {
          ev.preventDefault();
          ev.stopPropagation();
          var res = answerExamQuestion(digit14 - 1);
          if (res.ok) {
            renderActiveDrawer();
            focusDrawerAnchor("[data-v34-feedback-anchor]");
            announcePolite(res.feedback);
          }
          return;
        }
        if (examState.selectedIndex !== null && ev.key === "Enter" && tag !== "BUTTON") {
          ev.preventDefault();
          ev.stopPropagation();
          nextExamQuestion();
          renderActiveDrawer();
          focusDrawerAnchor(examState.finished ? "#v34-drawer-title" : "[data-v34-question-anchor]");
          return;
        }
      }

      // 2) Daily History Challenge: 1-4 rapid answer + Enter to advance/submit
      if (activeFeature === "daily" && !dailyState.submitted && dailyState.questions[dailyState.currentIndex]) {
        var qDailyNow = dailyState.questions[dailyState.currentIndex];
        var dailyAnswered = dailyState.answers[dailyState.currentIndex] !== undefined;
        if (!dailyAnswered && digit14 >= 1 && digit14 <= 4) {
          ev.preventDefault();
          ev.stopPropagation();
          dailyState.answers[dailyState.currentIndex] = digit14 - 1;
          var isRightD = (digit14 - 1) === qDailyNow.answerIndex;
          var stD = getStudio();
          if (stD) stD.playSfx(isRightD ? "exam_correct" : "exam_wrong");
          renderActiveDrawer();
          focusDrawerAnchor("[data-v34-feedback-anchor]");
          announcePolite((isRightD ? "ตอบถูกต้อง! " : "ยังไม่ถูก เฉลยคือข้อ " + (qDailyNow.answerIndex + 1) + " ") + qDailyNow.explanation);
          return;
        }
        if (dailyAnswered && ev.key === "Enter" && tag !== "BUTTON") {
          ev.preventDefault();
          ev.stopPropagation();
          if (dailyState.currentIndex + 1 < dailyState.questions.length) {
            dailyState.currentIndex += 1;
            renderActiveDrawer();
            focusDrawerAnchor("[data-v34-question-anchor]");
          } else {
            submitDailyChallenge().then(function () {
              renderActiveDrawer();
              focusDrawerAnchor("#v34-drawer-title");
              if (dailyState.lastResult) {
                announcePolite("บันทึกภารกิจรายวันแล้ว ตอบถูก " + dailyState.lastResult.correct + " จาก " + dailyState.lastResult.total + " ข้อ สถิติต่อเนื่อง " + dailyState.lastResult.streak + " วัน");
              }
            });
          }
          return;
        }
      }

      // 3) Live Classroom Student: 1-4 rapid answer
      if (activeFeature === "classroom" && classroomState.role === "student" && classroomState.room && classroomState.room.questions && classroomState.room.questions[classroomState.currentQIndex]) {
        if (digit14 >= 1 && digit14 <= 4) {
          ev.preventDefault();
          ev.stopPropagation();
          submitClassroomAnswer(digit14 - 1).then(function () {
            renderActiveDrawer();
            focusDrawerAnchor("[data-v34-question-anchor]");
            announcePolite(classroomState.lastFeedback);
          });
          return;
        }
      }

      // 4) Blind-Sighted Co-op Chronicle: Space pings stereo beacon (Scout), 1-3 Scout direction, 1-4 Archivist choice
      if (activeFeature === "coop" && !coopState.completed) {
        if (ev.key === " " && tag !== "BUTTON" && coopState.role === "scout") {
          ev.preventDefault();
          ev.stopPropagation();
          pingCoopStereoBeacon();
          return;
        }
        if (coopState.role === "scout" && digit14 >= 1 && digit14 <= 3) {
          ev.preventDefault();
          ev.stopPropagation();
          var dirMap = ["left", "center", "right"];
          submitCoopScoutDirection(dirMap[digit14 - 1]).then(function () { renderActiveDrawer(); });
          return;
        }
        if (coopState.role === "archivist" && digit14 >= 1 && digit14 <= 4) {
          ev.preventDefault();
          ev.stopPropagation();
          submitCoopArchivistAnswer(digit14 - 1).then(function () { renderActiveDrawer(); });
          return;
        }
      }

      // 5) 60s Audio Onboarding Guide: Space toggles Pause/Resume
      if (activeFeature === "onboarding" && ev.key === " " && tag !== "BUTTON") {
        ev.preventDefault();
        ev.stopPropagation();
        if (onboardingState.paused) {
          playOnboardingChapter(onboardingState.chapterIndex);
        } else {
          onboardingState.paused = true;
          stopOnboardingTimers();
          renderActiveDrawer();
          announcePolite("หยุดคู่มือเสียงชั่วคราวแล้ว");
        }
        return;
      }

      // 6) Interactive 3D Audio Museum ArrowLeft / ArrowRight walk + Enter inspect
      if (activeFeature === "museum") {
        if (ev.key === "ArrowLeft") {
          ev.preventDefault();
          ev.stopPropagation();
          moveMuseumStep(-2);
          renderActiveDrawer();
          return;
        }
        if (ev.key === "ArrowRight") {
          ev.preventDefault();
          ev.stopPropagation();
          moveMuseumStep(2);
          renderActiveDrawer();
          return;
        }
        if (ev.key === "Enter" && tag !== "BUTTON") {
          ev.preventDefault();
          ev.stopPropagation();
          inspectCurrentMuseumExhibit();
          renderActiveDrawer();
        }
      }
    });
  }

  // Subscribe to real-time VPS WebSocket pushes for Classroom & Co-op Chronicle
  var vpsRealtimeWired = false;
  function wireVpsRealtimeListeners() {
    if (vpsRealtimeWired) return;
    var vps = getVps();
    if (!vps || typeof vps.on !== "function") return;
    vpsRealtimeWired = true;
    vps.on("classroom_update", function (payload) {
      if (!payload || !payload.room || !classroomState.room) return;
      if (String(payload.room.code) !== String(classroomState.room.code)) return;
      classroomState.room.participants = Array.isArray(payload.room.participants) ? payload.room.participants : classroomState.room.participants;
      var studio = getStudio();
      if (payload.event === "student_joined") {
        if (studio) studio.playSfx("classroom_join");
        announcePolite("นักเรียน " + String(payload.nickname || "") + " เข้าร่วมห้องเรียนสดแล้ว (รวม " + classroomState.room.participants.length + " คน)");
      } else if (payload.event === "answer_submitted") {
        if (studio) studio.playSfx(payload.correct ? "exam_correct" : "exam_wrong", { gain: 0.3 });
      }
      if (activeFeature === "classroom" && drawerEl && !drawerEl.hidden) {
        renderActiveDrawer();
      }
    });
    vps.on("coop_chronicle_update", function (payload) {
      if (!payload || !payload.party || !coopState.partyCode) return;
      if (String(payload.party.code) !== String(coopState.partyCode)) return;
      var p = payload.party;
      coopState.stageIndex = Number(p.stageIndex || 0);
      coopState.scoutDone = Boolean(p.scoutDone);
      coopState.archivistDone = Boolean(p.archivistDone);
      coopState.completed = Boolean(p.completed);
      var studio = getStudio();
      if (payload.event === "partner_joined") {
        coopState.log.push("คู่หู " + String(p.partnerName || "") + " เข้าร่วมปาร์ตี้เรียบร้อยแล้ว! เริ่มประสานงานได้เลย");
        if (studio) studio.playSfx("classroom_join");
        announcePolite("คู่หูเข้าร่วมปาร์ตี้ " + p.code + " แล้ว เริ่มภารกิจได้เลย!");
      } else if (p.completed) {
        coopState.log.push("ภารกิจคู่หูต่างสายสำเร็จ 100%! ได้รับค่าประสบการณ์ +120 EXP");
        if (studio) studio.playSfx("cert_unlock");
        announcePolite("ภารกิจคู่หูต่างสายสำเร็จครบทุกด่านแล้ว!");
      } else {
        coopState.log.push("คู่หูอัปเดตความคืบหน้าด่านที่ " + (coopState.stageIndex + 1));
        if (studio) studio.playSfx("coop_beacon", { gain: 0.4 });
        announcePolite("คู่หูส่งสัญญาณประสานงานแล้ว ด่านปัจจุบันคือด่านที่ " + (coopState.stageIndex + 1));
      }
      if (activeFeature === "coop" && drawerEl && !drawerEl.hidden) {
        renderActiveDrawer();
      }
    });
  }

  // Wire secondary 60-second Audio Guide button inside Help Modal if present in DOM
  function wireHelpModalButton() {
    wireVpsRealtimeListeners();
    try {
      var doc = root && root.document;
      if (!doc) return;
      var btn = doc.getElementById("btn-help-audio-guide-60s");
      if (btn && !btn._thV34Wired) {
        btn._thV34Wired = true;
        btn.addEventListener("click", function () {
          openDrawer("onboarding", btn);
        });
      }
    } catch (_) {}
  }

  if (root && root.document) {
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", wireHelpModalButton);
    } else {
      wireHelpModalButton();
    }
  }

  var api = {
    VERSION: VERSION,
    MUSEUM_GALLERIES: MUSEUM_GALLERIES,
    COOP_MISSIONS: COOP_MISSIONS,
    ONBOARDING_CHAPTERS: ONBOARDING_CHAPTERS,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    openCertificatesDrawer: function (op) { return openDrawer("certificates", op); },
    openDailyChallengeDrawer: function (op) { return openDrawer("daily", op); },
    openExamArenaDrawer: function (op) { return openDrawer("exam", op); },
    openOnboardingGuideDrawer: function (op) { return openDrawer("onboarding", op); },
    openAboutCreatorDrawer: function (op) { return openDrawer("about", op); },
    openClassroomDrawer: function (op) { return openDrawer("classroom", op); },
    openAudioMuseumDrawer: function (op) { return openDrawer("museum", op); },
    openCoopChronicleDrawer: function (op) { return openDrawer("coop", op); },
    openBlessingDrawer: function (op) { return openDrawer("blessing", op); },
    openChronicleDrawer: function (op) { return openDrawer("chronicle", op); },
    openUniversalDesignDrawer: function (op) { return openDrawer("ud_settings", op); },
    // Programmatic APIs for integration & automated testing
    HISTORICAL_BLESSINGS: HISTORICAL_BLESSINGS,
    drawDailyBlessing: drawDailyBlessing,
    claimAnnualNewYearTitle: claimAnnualNewYearTitle,
    buildBlessingShareText: buildBlessingShareText,
    gatherPersonalChronicle: gatherPersonalChronicle,
    buildPersonalChronicleText: buildPersonalChronicleText,
    narratePersonalChronicle: narratePersonalChronicle,
    unlockCertificate: unlockCertificate,
    listCertificates: listCertificates,
    buildCertificateText: buildCertificateText,
    renderCertificateCanvas: renderCertificateCanvas,
    loadDailyChallenge: loadDailyChallenge,
    submitDailyChallenge: submitDailyChallenge,
    getDailyState: function () { return dailyState; },
    startExamSession: startExamSession,
    answerExamQuestion: answerExamQuestion,
    nextExamQuestion: nextExamQuestion,
    finishExamSession: finishExamSession,
    getExamState: function () { return examState; },
    createClassroomRoom: createClassroomRoom,
    joinClassroomRoom: joinClassroomRoom,
    submitClassroomAnswer: submitClassroomAnswer,
    buildClassroomCsv: buildClassroomCsv,
    getClassroomState: function () { return classroomState; },
    enterMuseumEra: enterMuseumEra,
    moveMuseumStep: moveMuseumStep,
    inspectCurrentMuseumExhibit: inspectCurrentMuseumExhibit,
    getMuseumState: function () { return museumState; },
    startCoopNpcMission: startCoopNpcMission,
    createCoopOnlineParty: createCoopOnlineParty,
    joinCoopOnlineParty: joinCoopOnlineParty,
    pingCoopStereoBeacon: pingCoopStereoBeacon,
    submitCoopScoutDirection: submitCoopScoutDirection,
    submitCoopArchivistAnswer: submitCoopArchivistAnswer,
    getCoopState: function () { return coopState; }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ThaiHistoryV34Academy = api;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null));
