/* ==========================================================================
   THAI HISTORY – LIFE THROUGH TIME (v11.3)
   Modular Thai Language × History Integration Engine (game_thai_lang.js)
   For Primary & Secondary Thai Language Integrated with Thai History:
     1. Literature, Reigns & Royal Court Roles (วรรณคดีคู่ยุคและบทบาทในราชสำนัก)
     2. Royal Vocabulary, Language Registers & Idioms (ราชาศัพท์ ระดับภาษา และสำนวน)
     3. Thai Native Words & Historical Loanwords (นักสืบคำไทยแท้และคำยืมข้ามยุค)
     4. Blind-First Poetic Rhyme & Meter (เสียงสัมผัสและฉันทลักษณ์กลอนสุภาพ/กาพย์ยานี 11)
   100% Accessible for iOS VoiceOver & Windows NVDA
   ========================================================================== */
(function () {
  "use strict";

  var TL_SCORE_KEY = "th_history_thailang_scores_v11_3";
  var tlScores = { lit: 0, vocab: 0, loan: 0, poem: 0 };
  try {
    var saved = JSON.parse(localStorage.getItem(TL_SCORE_KEY) || "{}");
    if (saved && typeof saved === "object") {
      tlScores.lit = Number(saved.lit) || 0;
      tlScores.vocab = Number(saved.vocab) || 0;
      tlScores.loan = Number(saved.loan) || 0;
      tlScores.poem = Number(saved.poem) || 0;
    }
  } catch (_) {}

  function saveTlScores() {
    try { localStorage.setItem(TL_SCORE_KEY, JSON.stringify(tlScores)); } catch (_) {}
  }

  function getEl(id) { return document.getElementById(id); }

  function announceSR(msg, priority) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      try { window.announce(String(msg), priority || "polite"); return; } catch (_) {}
    }
  }

  function playSfx(name) {
    try {
      if (window.AudioEngine && typeof window.AudioEngine.playSfx === "function") {
        window.AudioEngine.playSfx(name);
      }
    } catch (_) {}
  }

  function addTlScore(key, pts) {
    tlScores[key] = (tlScores[key] || 0) + pts;
    saveTlScores();
    renderTlSummary();
  }

  function renderTlSummary() {
    var box = getEl("thai-lang-mastery-summary");
    if (!box) return;
    box.textContent =
      "คะแนนสะสมภาษาไทยคู่ประวัติศาสตร์: 1. วรรณคดีคู่ยุค " + tlScores.lit +
      " | 2. ราชาศัพท์และสำนวน " + tlScores.vocab +
      " | 3. คำไทยและคำยืม " + tlScores.loan +
      " | 4. สัมผัสและฉันทลักษณ์ " + tlScores.poem;
  }

  // =========================================================================
  // TAB 1: วรรณคดีและบทบาทในราชสำนัก (Literature × Reign & Royal Court)
  // =========================================================================
  var LIT_CASES = [
    {
      title: "ด่านที่ 1 (สุโขทัย): ไตรภูมิพระร่วง กับหลักธรรมราชา",
      scene: "คุณเดินทางย้อนสู่สมัยกรุงสุโขทัย ราว พ.ศ. 1888 พญาลิไท (พระมหาธรรมราชาที่ 1) ทรงพระราชนิพนธ์วรรณคดีพุทธศาสนาเรื่อง 'ไตรภูมิพระร่วง' คำถามคือ วรรณคดีเรื่องนี้มีบทบาทสำคัญต่อบ้านเมืองอย่างไร?",
      options: [
        {
          label: "สอนเรื่องกฎแห่งกรรมและหลักทศพิธราชธรรม เพื่อสร้างศีลธรรมและความสงบสุขในสังคม",
          ok: true,
          fb: "ถูกต้องครับ! ไตรภูมิพระร่วงเป็นวรรณคดีคำสอนเรื่องแรกๆ ของไทยที่เชื่อมโยงพุทธศาสนากับการปกครองแบบธรรมราชาสมัยสุโขทัย (+25 คะแนนวรรณคดี)"
        },
        {
          label: "ใช้เป็นคู่มือเดินเรือสำเภาค้าขายกับยุโรปในสมัยอยุธยาตอนปลาย",
          ok: false,
          fb: "ยังไม่ใช่ครับ ไตรภูมิพระร่วงแต่งในสมัยสุโขทัยเพื่อสั่งสอนศีลธรรมและหลักธรรมราชา ไม่ใช่คู่มือเดินเรือ"
        }
      ]
    },
    {
      title: "ด่านที่ 2 (อยุธยา): แบบเรียนภาษาไทยเล่มแรกสมัยสมเด็จพระนารายณ์มหาราช",
      scene: "ในรัชสมัยสมเด็จพระนารายณ์มหาราช กรุงศรีอยุธยามีชาวต่างชาติเข้ามาค้าขายและเผยแผ่ศาสนาจำนวนมาก พระโหราธิบดีจึงแต่งหนังสือเล่มหนึ่งขึ้นเพื่อวางรากฐานการอ่านเขียนภาษาไทยให้มั่นคง หนังสือเล่มนั้นคือเรื่องใด?",
      options: [
        {
          label: "จินดามณี ซึ่งเป็นแบบเรียนภาษาไทยเล่มแรกของไทย",
          ok: true,
          fb: "ยอดเยี่ยมครับ! จินดามณีแต่งโดยพระโหราธิบดีในสมัยสมเด็จพระนารายณ์มหาราช รวบรวมหลักอักขรวิธี การผันวรรณยุกต์ และฉันทลักษณ์ไว้เป็นแบบเรียนมาตรฐาน (+25 คะแนนวรรณคดี)"
        },
        {
          label: "นิราศลอนดอน ของหม่อมราโชทัย",
          ok: false,
          fb: "ยังไม่ใช่ครับ นิราศลอนดอนแต่งในสมัยรัชกาลที่ 4 กรุงรัตนโกสินทร์ ส่วนแบบเรียนภาษาไทยเล่มแรกสมัยสมเด็จพระนารายณ์ฯ คือ จินดามณี ครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 3 (ธนบุรี ถึง รัตนโกสินทร์ ร.1): บทละครเรื่องรามเกียรติ์ในราชสำนัก",
      scene: "หลังเหตุการณ์เสียกรุงศรีอยุธยาครั้งที่ 2 ทั้งสมเด็จพระเจ้าตากสินมหาราช และพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช (ร.1) ต่างทรงพระราชนิพนธ์บทละครเรื่องรามเกียรติ์ขึ้นใหม่ เหตุใดราชสำนักจึงให้ความสำคัญกับเรื่องนี้มาก?",
      options: [
        {
          label: "เพื่อฟื้นฟูขวัญกำลังใจ รักษาแบบแผนนาฏศิลป์ โขน และมรดกทางวัฒนธรรมของชาติไม่ให้สูญหาย",
          ok: true,
          fb: "ถูกต้องครับ! รามเกียรติ์เป็นทั้งวรรณคดีแสดงโขนของราชสำนักและเป็นศูนย์รวมจิตใจในการฟื้นฟูศิลปวัฒนธรรมหลังสงคราม (+25 คะแนนวรรณคดี)"
        },
        {
          label: "เพื่อใช้เป็นกฎหมายเก็บภาษีสินค้าขาเข้าที่ท่าเรือบางกอก",
          ok: false,
          fb: "ยังไม่ใช่ครับ กฎหมายในสมัย ร.1 คือกฎหมายตราสามดวง ส่วนรามเกียรติ์มีบทบาทด้านศิลปวัฒนธรรม โขน และขวัญกำลังใจของบ้านเมือง"
        }
      ]
    },
    {
      title: "ด่านที่ 4 (รัตนโกสินทร์ ร.2 ถึง ร.4): สุนทรภู่ กวีเอกแห่งยุคทองวรรณคดี",
      scene: "ในสมัยรัชกาลที่ 2 ถึงรัชกาลที่ 4 ท่านสุนทรภู่ได้แต่งวรรณคดีเรื่อง 'พระอภัยมณี' และ 'นิราศภูเขาทอง' ข้อใดกล่าวถึงลักษณะเด่นของผลงานสุนทรภู่ได้ถูกต้องที่สุด?",
      options: [
        {
          label: "ใช้กลอนสุภาพที่ไพเราะ มีสัมผัสในแพรวพราว สะท้อนคติสอนใจและจินตนาการกว้างไกลข้ามวัฒนธรรม",
          ok: true,
          fb: "ยอดเยี่ยมครับ! สุนทรภู่เป็นผู้วางแบบแผนกลอนสุภาพที่ไพเราะและได้รับการยกย่องจากยูเนสโกให้เป็นบุคคลสำคัญของโลกด้านวรรณกรรม (+25 คะแนนวรรณคดี)"
        },
        {
          label: "แต่งเป็นร้อยแก้วภาษาอังกฤษทั้งหมดเพื่อส่งไปตีพิมพ์ที่ยุโรป",
          ok: false,
          fb: "ยังไม่ใช่ครับ ผลงานของสุนทรภู่โดดเด่นที่สุดในร้อยกรองประเภทกลอนสุภาพ (กลอนแปด) ภาษาไทยครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 5 (รัตนโกสินทร์ ร.3): ลิลิตตะเลงพ่าย",
      scene: "ในสมัยรัชกาลที่ 3 สมเด็จพระมหาสมณเจ้า กรมพระปรมานุชิตชิโนรส ทรงนิพนธ์ 'ลิลิตตะเลงพ่าย' วรรณคดีเรื่องนี้เชื่อมโยงกับเหตุการณ์ประวัติศาสตร์สำคัญใด?",
      options: [
        {
          label: "สงครามยุทธหัตถีของสมเด็จพระนเรศวรมหาราช เพื่อเทิดพระเกียรติและปลูกฝังความรักชาติ",
          ok: true,
          fb: "ถูกต้องครับ! ลิลิตตะเลงพ่ายแต่งด้วยร่ายสุภาพสลับโคลงสี่สุภาพอย่างวิจิตร เพื่อยอพระเกียรติสมเด็จพระนเรศวรมหาราช (+25 คะแนนวรรณคดี)"
        },
        {
          label: "การเสด็จประพาสยุโรปของพระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว",
          ok: false,
          fb: "ยังไม่ใช่ครับ เรื่องการเสด็จประพาสยุโรป ร.5 อยู่ในพระราชนิพนธ์เรื่อง 'ไกลบ้าน' ส่วนลิลิตตะเลงพ่ายเป็นเรื่องยุทธหัตถีสมัยอยุธยาครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 6 (รัตนโกสินทร์ ร.5 และ ร.6): วรรณคดีกับการทูตและภาษาไทยสมัยใหม่",
      scene: "พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว (ร.5) ทรงพระราชนิพนธ์ 'ไกลบ้าน' เป็นพระราชหัตถเลขาถึงพระราชธิดาระหว่างเสด็จประพาสยุโรป งานเขียนนี้มีคุณค่าทั้งทางภาษาไทยและประวัติศาสตร์อย่างไร?",
      options: [
        {
          label: "เป็นทั้งต้นแบบจดหมายร้อยแก้วที่สละสลวยและเป็นหลักฐานชั้นต้นด้านการทูตเพื่อรักษาเอกราชของไทย",
          ok: true,
          fb: "ยอดเยี่ยมครับ! 'ไกลบ้าน' เป็นหลักฐานชั้นต้นที่ทรงคุณค่าทั้งทางประวัติศาสตร์การทูตและวรรณศิลป์ร้อยแก้วภาษาไทย (+25 คะแนนวรรณคดี)"
        },
        {
          label: "เป็นตำราแพทย์แผนโบราณที่จารึกไว้บนแผ่นศิลาที่วัดโพธิ์",
          ok: false,
          fb: "ยังไม่ใช่ครับ ตำราแพทย์แผนโบราณจารึกที่วัดพระเชตุพนฯ (วัดโพธิ์) จัดทำในสมัยรัชกาลที่ 3 ครับ"
        }
      ]
    }
  ];
  var litIdx = 0;

  function renderLitCase() {
    var c = LIT_CASES[litIdx % LIT_CASES.length];
    var titleEl = getEl("tl-lit-title");
    var sceneEl = getEl("tl-lit-scene");
    var optsEl = getEl("tl-lit-opts");
    var fbEl = getEl("tl-lit-fb");
    if (titleEl) titleEl.textContent = c.title;
    if (sceneEl) sceneEl.textContent = c.scene;
    if (fbEl) fbEl.textContent = "";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    c.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = (i + 1) + ". " + opt.label;
      b.addEventListener("click", function () {
        if (fbEl) fbEl.textContent = opt.fb;
        playSfx(opt.ok ? "victory" : "error");
        if (opt.ok) addTlScore("lit", 25);
        announceSR(opt.fb);
      });
      optsEl.appendChild(b);
    });
  }

  // =========================================================================
  // TAB 2: คำราชาศัพท์ ระดับภาษา และสำนวนไทย (Royal Vocab, Registers & Idioms)
  // =========================================================================
  var VOCAB_CASES = [
    {
      title: "ด่านที่ 1: เลือกใช้คำราชาศัพท์ให้ถูกบุคคล (ประถม-มัธยม)",
      scene: "ตัวละครของคุณรับหน้าที่เป็นทูตเชิญอาหารไปถวายพระมหากษัตริย์ในราชสำนักอยุธยา และอีกวันหนึ่งนำภัตตาหารไปถวายพระภิกษุสงฆ์ คำกริยา 'กิน' สำหรับสองโอกาสนี้ต้องใช้อย่างไรจึงจะถูกต้องตามระดับภาษา?",
      options: [
        {
          label: "พระมหากษัตริย์ใช้ 'เสวย' ส่วนพระภิกษุสงฆ์ใช้ 'ฉัน'",
          ok: true,
          fb: "ถูกต้องครับ! คำราชาศัพท์และคำสุภาพสำหรับพระสงฆ์ต้องแยกให้ถูกต้อง: พระมหากษัตริย์ใช้ 'เสวย' และพระสงฆ์ใช้ 'ฉัน' (+25 คะแนนราชาศัพท์)"
        },
        {
          label: "ใช้คำว่า 'ทรงเสวย' กับทั้งพระมหากษัตริย์และพระภิกษุสงฆ์",
          ok: false,
          fb: "ระวังจุดที่คนมักใช้ผิดครับ! คำว่า 'เสวย' เป็นคำกริยาราชาศัพท์อยู่แล้ว ห้ามเติม 'ทรง' นำหน้า และกับพระสงฆ์ต้องใช้คำว่า 'ฉัน' ครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 2: ข้อควรระวังในการใช้คำว่า 'ทรง'",
      scene: "คุณต้องเขียนใบบอกรายงานราชการสมัยรัตนโกสินทร์ว่า พระมหากษัตริย์กำลัง 'เขียนหนังสือ' และ 'เดินทางไปตรวจราชการ' ข้อใดใช้คำราชาศัพท์ได้ถูกต้องตามหลักภาษาไทย?",
      options: [
        {
          label: "ทรงพระอักษร และ เสด็จพระราชดำเนิน",
          ok: true,
          fb: "ยอดเยี่ยมครับ! 'ทรงพระอักษร' (เขียนหนังสือ) และ 'เสด็จพระราชดำเนิน' (ไม่ต้องเติมทรงหน้าเสด็จ) ถูกต้องตามหลักราชาศัพท์ทุกประการ (+25 คะแนนราชาศัพท์)"
        },
        {
          label: "ทรงเสด็จพระราชดำเนิน และ ทรงบรรทม",
          ok: false,
          fb: "ยังไม่ถูกครับ คำว่า 'เสด็จ' และ 'บรรทม' เป็นกริยาราชาศัพท์อยู่แล้ว ไม่ต้องเติมคำว่า 'ทรง' นำหน้าครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 3: สำนวนไทยจากวิถีชีวิตในประวัติศาสตร์",
      scene: "พ่อค้าสำเภาในสมัยอยุธยาเห็นว่าช่วงฤดูมรสุมนี้เรือต่างชาติเข้ามาซื้อพริกไทยจำนวนมาก จึงรีบนำสินค้าออกขายทันทีก่อนที่ฤดูจะเปลี่ยน การกระทำนี้ตรงกับสำนวนไทยข้อใด?",
      options: [
        {
          label: "น้ำขึ้นให้รีบตัก (เมื่อมีโอกาสดีควรรีบลงมือทำ)",
          ok: true,
          fb: "ถูกต้องครับ! สำนวน 'น้ำขึ้นให้รีบตัก' สะท้อนวิถีชีวิตชาวไทยริมน้ำและหลักการคว้าโอกาสทางเศรษฐกิจอย่างชาญฉลาด (+25 คะแนนราชาศัพท์)"
        },
        {
          label: "ตำน้ำพริกละลายแม่น้ำ (ลงทุนมากแต่ไม่ได้ผลตอบแทน)",
          ok: false,
          fb: "ยังไม่ใช่ครับ 'ตำน้ำพริกละลายแม่น้ำ' หมายถึงเสียทรัพย์สินแรงงานไปโดยเปล่าประโยชน์ ส่วนการรีบคว้าโอกาสดีคือ 'น้ำขึ้นให้รีบตัก' ครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 4: สำนวนต้านการทุจริตและความลับที่ไม่มิด",
      scene: "ขุนนางคนหนึ่งแอบยักยอกเงินก่อสร้างกำแพงเมืองก้อนใหญ่ แต่พยายามปิดข่าวไม่ให้ชาวบ้านรู้ สุดท้ายความจริงก็ถูกเปิดโปงไปทั่วเมือง เหตุการณ์นี้ตรงกับสำนวนไทยข้อใด?",
      options: [
        {
          label: "ช้างตายทั้งตัวเอาใบบัวปิด (ความผิดเรื่องใหญ่ไม่สามารถปิดบังได้มิด)",
          ok: true,
          fb: "ยอดเยี่ยมครับ! สำนวน 'ช้างตายทั้งตัวเอาใบบัวปิด' เตือนใจเรื่องความโปร่งใสและการไม่ปกปิดความผิด (+25 คะแนนราชาศัพท์)"
        },
        {
          label: "ปิดทองหลังพระ (ทำความดีโดยไม่หวังให้ใครเห็น)",
          ok: false,
          fb: "ยังไม่ใช่ครับ 'ปิดทองหลังพระ' หมายถึงการทำความดีอย่างไม่โอ้อวด ส่วนการปกปิดความผิดเรื่องใหญ่แต่ปิดไม่มิดคือ 'ช้างตายทั้งตัวเอาใบบัวปิด' ครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 5: ระดับภาษาในการสื่อสารจริง",
      scene: "คุณต้องการส่งหนังสือราชการขออนุญาตจัดกิจกรรมทัศนศึกษาไปยังผู้อำนวยการโรงเรียน ข้อใดใช้ 'ภาษาทางการ' ได้เหมาะสมที่สุด?",
      options: [
        {
          label: "จึงเรียนมาเพื่อโปรดพิจารณาอนุญาต",
          ok: true,
          fb: "ถูกต้องครับ! คำลงท้ายหนังสือราชการและจดหมายกิจธุระที่เป็นภาษาทางการควรใช้ถ้อยคำสุภาพ กระชับ และเป็นแบบแผน (+25 คะแนนราชาศัพท์)"
        },
        {
          label: "ยังไงฝากผอ.ช่วยโอเคให้พวกผมหน่อยนะครับ",
          ok: false,
          fb: "อันนี้เป็นภาษาปาก (ระดับกันเอง) ไม่เหมาะกับหนังสือราชการครับ ควรใช้ภาษาทางการ เช่น 'จึงเรียนมาเพื่อโปรดพิจารณาอนุญาต'"
        }
      ]
    }
  ];
  var vocabIdx = 0;

  function renderVocabCase() {
    var c = VOCAB_CASES[vocabIdx % VOCAB_CASES.length];
    var titleEl = getEl("tl-vocab-title");
    var sceneEl = getEl("tl-vocab-scene");
    var optsEl = getEl("tl-vocab-opts");
    var fbEl = getEl("tl-vocab-fb");
    if (titleEl) titleEl.textContent = c.title;
    if (sceneEl) sceneEl.textContent = c.scene;
    if (fbEl) fbEl.textContent = "";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    c.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = (i + 1) + ". " + opt.label;
      b.addEventListener("click", function () {
        if (fbEl) fbEl.textContent = opt.fb;
        playSfx(opt.ok ? "victory" : "error");
        if (opt.ok) addTlScore("vocab", 25);
        announceSR(opt.fb);
      });
      optsEl.appendChild(b);
    });
  }

  // =========================================================================
  // TAB 3: นักสืบคำไทยแท้และคำยืมข้ามยุค (Loanwords & Language Evolution)
  // =========================================================================
  var LOAN_ITEMS = [
    {
      word: "พ่อ, แม่, น้ำ, ข้าว, เดิน, กิน",
      hint: "คำพยางค์เดียว สะกดตรงตามมาตรา ไม่มีตัวการันต์ ใช้ในชีวิตประจำวันมาตั้งแต่ยุคสุโขทัย",
      ans: "thai",
      why: "เป็น 'คำไทยแท้' ครับ มักเป็นคำพยางค์เดียว สะกดตรงตามมาตรา และสื่อถึงเครือญาติ ธรรมชาติ หรือกิริยาพื้นฐาน"
    },
    {
      word: "เสด็จ, เสวย, บังคม, ดำเนิน, เจริญ",
      hint: "มักพบในคำราชาศัพท์และวรรณคดีราชสำนัก มีอักษรนำหรือคำแผลง (เช่น เดิน เป็น ดำเนิน)",
      ans: "khmer",
      why: "เป็น 'คำยืมภาษาเขมร' ครับ ไทยรับเข้ามาผ่านความสัมพันธ์ด้านราชสำนักและวัฒนธรรมตั้งแต่สมัยสุโขทัยและอยุธยา"
    },
    {
      word: "ธรรม, ศึกษา, ประวัติศาสตร์, รัฐธรรมนูญ, ศิลปะ",
      hint: "มักมีหลายพยางค์ สะกดไม่ตรงมาตรา มีตัวการันต์ หรือใช้พยัญชนะพิเศษ เช่น ศ ษ ฤ ฑ",
      ans: "pali",
      why: "เป็น 'คำยืมภาษาบาลี-สันสกฤต' ครับ เข้ามาพร้อมพระพุทธศาสนา พราหมณ์-ฮินดู และใช้บัญญัติศัพท์วิชาการในปัจจุบัน"
    },
    {
      word: "ก๋วยเตี๋ยว, เต้าหู้, เก้าอี้, โต๊ะ, ตะหลิว",
      hint: "มักใช้เสียงวรรณยุกต์ตรีหรือจัตวา เกี่ยวกับอาหาร เครื่องเรือน และการค้าขาย",
      ans: "chinese",
      why: "เป็น 'คำยืมภาษาจีน' ครับ เข้ามาจากการค้าขายทางเรือสำเภาและชุมชนชาวไทยเชื้อสายจีนตั้งแต่สมัยอยุธยาถึงรัตนโกสินทร์"
    },
    {
      word: "คอมพิวเตอร์, อินเทอร์เน็ต, เทคโนโลยี, แอปพลิเคชัน",
      hint: "คำทับศัพท์ที่เข้ามาจากการสื่อสาร วิทยาศาสตร์ และยุคดิจิทัลสมัยใหม่",
      ans: "english",
      why: "เป็น 'คำยืมภาษาอังกฤษ' ครับ สะท้อนการเปิดรับวิทยาการสมัยใหม่ตั้งแต่สมัยรัชกาลที่ 4 ถึง พ.ศ. 2569"
    }
  ];
  var loanIdx = 0;

  function renderLoanItem() {
    var item = LOAN_ITEMS[loanIdx % LOAN_ITEMS.length];
    var wordEl = getEl("tl-loan-word");
    var hintEl = getEl("tl-loan-hint");
    var fbEl = getEl("tl-loan-fb");
    if (wordEl) wordEl.textContent = "ชุดคำที่ต้องตรวจสอบ (" + ((loanIdx % LOAN_ITEMS.length) + 1) + "/" + LOAN_ITEMS.length + "): " + item.word;
    if (hintEl) hintEl.textContent = "เบาะแสทางภาษาและประวัติศาสตร์: " + item.hint;
    if (fbEl) fbEl.textContent = "";
  }

  function answerLoan(guess) {
    var item = LOAN_ITEMS[loanIdx % LOAN_ITEMS.length];
    var fbEl = getEl("tl-loan-fb");
    var ok = guess === item.ans;
    var msg = (ok ? "สืบค้นถูกต้อง! " : "ลองดูใหม่ครับ: ") + item.why + (ok ? " (+25 คะแนนคำไทยและคำยืม)" : "");
    if (fbEl) fbEl.textContent = msg;
    playSfx(ok ? "victory" : "error");
    if (ok) addTlScore("loan", 25);
    announceSR(msg);
  }

  // =========================================================================
  // TAB 4: เสียงสัมผัสและฉันทลักษณ์ (Blind-First Poetic Rhyme & Meter)
  // =========================================================================
  var POEM_CASES = [
    {
      title: "ด่านที่ 1 (กลอนสุภาพ สุนทรภู่): จับคู่สัมผัสสระระหว่างวรรค",
      verse: "วรรคที่ 1: แล้วสอนว่าอย่าไว้ใจมนุษย์ / วรรคที่ 2: มันแสนสุดลึกล้ำเหลือกำหนด — คำสุดท้ายของวรรคที่ 1 คือ 'มนุษย์' (สระอุ แม่กด) สัมผัสคล้องจองกับคำใดในวรรคที่ 2?",
      options: [
        {
          label: "คำว่า 'สุด' (สระอุ แม่กด เหมือนกัน)",
          ok: true,
          fb: "ถูกต้องครับ! 'มนุษย์' กับ 'สุด' ออกเสียงสระอุและตัวสะกดมาตราแม่กดเหมือนกัน จึงเป็นสัมผัสสระที่ไพเราะตามฉันทลักษณ์กลอนสุภาพ (+25 คะแนนฉันทลักษณ์)"
        },
        {
          label: "คำว่า 'กำหนด' (สระโอะ แม่กด)",
          ok: false,
          fb: "ยังไม่ใช่ครับ 'กำหนด' เป็นสระโอะ ส่วน 'มนุษย์' เป็นสระอุ จึงสัมผัสกับคำว่า 'สุด' ในวรรคที่ 2 ครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 2 (กาพย์ยานี 11): นับจังหวะคำและสัมผัส",
      verse: "กาพย์ยานี 11 หนึ่งบาทแบ่งเป็นวรรคหน้า 5 คำ และวรรคหลัง 6 คำ (รวม 11 คำ) เช่น 'วิชาเหมือนสินค้า / อันมีค่าอยู่เมืองไกล' — คำสุดท้ายของวรรคหน้าคือ 'ค้า' ต้องส่งสัมผัสสระไปที่คำใดในวรรคหลัง?",
      options: [
        {
          label: "คำว่า 'ค่า' (คำที่ 3 ของวรรคหลัง เสียงสระอาเหมือนกัน)",
          ok: true,
          fb: "ยอดเยี่ยมครับ! กาพย์ยานี 11 ส่งสัมผัสจากคำสุดท้ายของวรรคหน้า ('ค้า') ไปยังคำที่ 3 ของวรรคหลัง ('ค่า') ทำให้ฟังลื่นหูมากครับ (+25 คะแนนฉันทลักษณ์)"
        },
        {
          label: "คำว่า 'ไกล' (คำสุดท้ายของวรรคหลัง)",
          ok: false,
          fb: "ยังไม่ใช่ครับ 'ไกล' เป็นสระไอ จะส่งสัมผัสไปวรรคถัดไป ส่วน 'ค้า' สัมผัสกับ 'ค่า' ในวรรคหลังครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 3 (โคลงสี่สุภาพ): คำเอกและคำโท",
      verse: "ในวรรณคดีสมัยอยุธยาและรัตนโกสินทร์ เช่น โคลงโลกนิติ และลิลิตตะเลงพ่าย นิยมแต่งด้วยโคลงสี่สุภาพ ข้อใดอธิบายบังคับสำคัญของโคลงสี่สุภาพได้ถูกต้อง?",
      options: [
        {
          label: "บังคับตำแหน่งคำเอก 7 แห่ง และคำโท 4 แห่ง เพื่อให้เสียงสูงต่ำไพเราะเป็นจังหวะ",
          ok: true,
          fb: "ถูกต้องครับ! เอก 7 โท 4 คือหัวใจสำคัญของโคลงสี่สุภาพที่ทำให้เสียงอ่านมีท่วงทำนองสง่างาม (+25 คะแนนฉันทลักษณ์)"
        },
        {
          label: "ไม่ต้องมีสัมผัสบังคับและเขียนยาวเท่าไรก็ได้เหมือนร้อยแก้ว",
          ok: false,
          fb: "ยังไม่ใช่ครับ โคลงสี่สุภาพมีบังคับทั้งจำนวนคำ สัมผัส และตำแหน่งคำเอก 7 แห่ง คำโท 4 แห่งครับ"
        }
      ]
    },
    {
      title: "ด่านที่ 4 (แต่งกลอนประวัติศาสตร์ต่อให้จบ): เติมคำสัมผัสให้ลงตัว",
      verse: "วรรคที่ 1: กรุงสุโขทัยรุ่งเรืองประเทืองศรี / วรรคที่ 2: พ่อขุนรามสร้างลายสือไทยไว้ให้[... ] — ควรเติมคำใดในช่องว่างให้ทั้งมีความหมายดีและรับสัมผัสสระอีจากคำว่า 'ศรี' ได้ลงตัว?",
      options: [
        {
          label: "คำว่า 'ลูกหลานได้อ่านดี' (หรือขึ้นต้นวรรคด้วย 'มีอักษรไทยให้ลูกหลานดี' โดยให้คำที่ 3 หรือ 5 รับสัมผัสสระอี เช่น 'มี')",
          ok: true,
          fb: "เยี่ยมมากครับ! การเลือกคำสระอีมารับสัมผัสจาก 'ศรี' (เช่น มี ดี ทวี) ช่วยให้กลอนแปดลื่นไหลและจำง่ายขึ้นมาก (+25 คะแนนฉันทลักษณ์)"
        },
        {
          label: "คำว่า 'เดินตลาดซื้อขนม'",
          ok: false,
          fb: "ยังไม่รับสัมผัสสระอีจากคำว่า 'ศรี' และยังไม่ตรงความหมายเรื่องลายสือไทยครับ"
        }
      ]
    }
  ];
  var poemIdx = 0;

  function renderPoemCase() {
    var c = POEM_CASES[poemIdx % POEM_CASES.length];
    var titleEl = getEl("tl-poem-title");
    var verseEl = getEl("tl-poem-verse");
    var optsEl = getEl("tl-poem-opts");
    var fbEl = getEl("tl-poem-fb");
    if (titleEl) titleEl.textContent = c.title;
    if (verseEl) verseEl.textContent = c.verse;
    if (fbEl) fbEl.textContent = "";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    c.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = (i + 1) + ". " + opt.label;
      b.addEventListener("click", function () {
        if (fbEl) fbEl.textContent = opt.fb;
        playSfx(opt.ok ? "victory" : "error");
        if (opt.ok) addTlScore("poem", 25);
        announceSR(opt.fb);
      });
      optsEl.appendChild(b);
    });
  }

  // =========================================================================
  // TAB ROUTING & INITIALIZATION (Full ARIA tablist / tabpanel sync)
  // =========================================================================
  function switchTlTab(panelId) {
    var tabMap = {
      "tl-panel-lit": "btn-tl-tab-lit",
      "tl-panel-vocab": "btn-tl-tab-vocab",
      "tl-panel-loan": "btn-tl-tab-loan",
      "tl-panel-poem": "btn-tl-tab-poem"
    };
    Object.keys(tabMap).forEach(function (pid) {
      var active = pid === panelId;
      var el = getEl(pid);
      if (el) el.classList.toggle("hidden", !active);
      var tb = getEl(tabMap[pid]);
      if (tb) {
        tb.setAttribute("aria-selected", active ? "true" : "false");
        tb.classList.toggle("btn-primary", active);
      }
    });
    if (panelId === "tl-panel-lit") renderLitCase();
    if (panelId === "tl-panel-vocab") renderVocabCase();
    if (panelId === "tl-panel-loan") renderLoanItem();
    if (panelId === "tl-panel-poem") renderPoemCase();
  }

  function bindClick(id, fn) {
    var el = getEl(id);
    if (el && !el.dataset.tlBound) {
      el.dataset.tlBound = "1";
      el.addEventListener("click", fn);
    }
  }

  function initThaiLang() {
    bindClick("btn-open-thai-lang", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var sc = getEl("screen-thai-lang");
      if (sc) sc.classList.remove("hidden");
      var h = getEl("thai-lang-heading");
      if (h) h.focus();
      renderTlSummary();
      switchTlTab("tl-panel-lit");
      announceSR("เข้าสู่โหมดบูรณาการภาษาไทยคู่ประวัติศาสตร์แล้วครับ");
    });

    bindClick("btn-close-thai-lang", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var st = getEl("screen-start");
      if (st) st.classList.remove("hidden");
      var h = getEl("start-heading");
      if (h) h.focus();
      announceSR("กลับสู่หน้าแรกแล้วครับ");
    });

    bindClick("btn-tl-tab-lit", function () { switchTlTab("tl-panel-lit"); announceSR("แท็บที่ 1 วรรณคดีคู่ยุคและบทบาทในราชสำนัก"); });
    bindClick("btn-tl-tab-vocab", function () { switchTlTab("tl-panel-vocab"); announceSR("แท็บที่ 2 คำราชาศัพท์ ระดับภาษา และสำนวนไทย"); });
    bindClick("btn-tl-tab-loan", function () { switchTlTab("tl-panel-loan"); announceSR("แท็บที่ 3 นักสืบคำไทยแท้และคำยืมข้ามยุค"); });
    bindClick("btn-tl-tab-poem", function () { switchTlTab("tl-panel-poem"); announceSR("แท็บที่ 4 เสียงสัมผัสและฉันทลักษณ์"); });

    bindClick("btn-tl-lit-next", function () { litIdx++; renderLitCase(); announceSR("เปลี่ยนเป็นด่านวรรณคดีข้อถัดไป"); });
    bindClick("btn-tl-vocab-next", function () { vocabIdx++; renderVocabCase(); announceSR("เปลี่ยนเป็นด่านราชาศัพท์และสำนวนข้อถัดไป"); });

    bindClick("btn-tl-loan-thai", function () { answerLoan("thai"); });
    bindClick("btn-tl-loan-khmer", function () { answerLoan("khmer"); });
    bindClick("btn-tl-loan-pali", function () { answerLoan("pali"); });
    bindClick("btn-tl-loan-chinese", function () { answerLoan("chinese"); });
    bindClick("btn-tl-loan-english", function () { answerLoan("english"); });
    bindClick("btn-tl-loan-next", function () { loanIdx++; renderLoanItem(); announceSR("เปลี่ยนชุดคำตรวจสอบข้อถัดไป"); });

    bindClick("btn-tl-poem-next", function () { poemIdx++; renderPoemCase(); announceSR("เปลี่ยนด่านเสียงสัมผัสและฉันทลักษณ์ข้อถัดไป"); });
  }

  window.ThaiHistoryThaiLang = {
    version: "15.0.13",
    init: initThaiLang,
    getScores: function () { return tlScores; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThaiLang);
  } else {
    initThaiLang();
  }
})();