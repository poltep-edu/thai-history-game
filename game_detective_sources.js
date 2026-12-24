/* THAI HISTORY – LIFE THROUGH TIME (v14.11 Historical Detective & 50-Min Missions)
 * Fixes double-scoring by tracking solvedIds per case in localStorage.
 * Uses a single screen-reader announcement channel (ThaiHistoryUIShell.announceOnce)
 * so #detective-feedback does not duplicate live-region announcements.
 * Validates teacher-edited missions_50min.json fields gracefully in Thai.
 */
(function () {
  "use strict";

  var SCORE_KEY = "th_detective_score_v145";
  var SOLVED_KEY = "th_detective_solved_v146";

  var CASES = [
    {
      id: "case_sukhothai_prosperity",
      era: "สุโขทัย",
      title: "คดีที่ 1: คำกล่าวเรื่อง \"ในน้ำมีปลา ในนามีข้าว\" เป็นความจริงทั้งหมดหรืออุดมคติทางการเมือง",
      clueA: "หลักฐาน ก. (ข้อความในศิลาจารึก): เล่าถึงความอุดมสมบูรณ์ของเมืองสุโขทัย การไม่เก็บภาษีผ่านทาง และการให้ประชาชนร้องทุกข์กับผู้ปกครองได้โดยตรง",
      clueB: "หลักฐาน ข. (มุมมองนักโบราณคดีและสภาพภูมิประเทศ): พื้นที่สุโขทัยมีทั้งฤดูฝนและฤดูแล้งยาวนาน จึงต้องสร้างระบบเขื่อนและตระพังเก็บน้ำจำนวนมากเพื่อรับมือภัยแล้ง",
      question: "ในฐานะนักสืบประวัติศาสตร์ ข้อสรุปใดน่าเชื่อถือที่สุด",
      choices: [
        { key: "A", text: "เชื่อหลักฐาน ก. อย่างเดียว เพราะเป็นคำพูดจากยุคนั้นจึงไม่มีอคติแน่นอน", correct: false, explain: "หลักฐานชั้นต้นมีค่ามาก แต่เอกสารทางการมักเน้นสร้างภาพลักษณ์ที่ดีของบ้านเมือง จึงควรอ่านควบคู่กับหลักฐานด้านอื่นเสมอครับ" },
        { key: "B", text: "นำทั้งสองชิ้นมาประกอบกัน: สุโขทัยอาจมีฐานการเกษตรและการค้าที่ดี แต่ก็ต้องใช้การจัดการน้ำอย่างหนักในหน้าแล้ง จึงไม่ควรตีความแบบตายตัว", correct: true, explain: "เยี่ยมมากครับ การชั่งน้ำหนักหลายหลักฐานช่วยให้เห็นทั้งความอุดมสมบูรณ์และข้อจำกัดจริงของชีวิตผู้คนสมัยนั้น" },
        { key: "C", text: "ปฏิเสธหลักฐาน ก. ทั้งหมด เพราะข้อความที่ฟังดูดีแปลว่าแต่งขึ้นแน่นอน", correct: false, explain: "การปัดทิ้งหลักฐานทั้งชิ้นทำให้เสียข้อมูลสำคัญเรื่องอุดมคติและค่านิยมของสังคมสุโขทัย ควรแยกแยะส่วนที่เป็นอุดมคติออกจากข้อเท็จจริงครับ" }
      ]
    },
    {
      id: "case_ayutthaya_foreigners",
      era: "อยุธยา",
      title: "คดีที่ 2: บันทึกชาวต่างชาติกับพงศาวดารไทย ทำไมเล่าเรื่องเดียวกันไม่เหมือนกัน",
      clueA: "หลักฐาน ก. (บันทึกพ่อค้าและทูตต่างชาติ): มักสนใจปริมาณสินค้า ภาษีท่าเรือ ความแปลกตาของราชสำนัก และเปรียบเทียบกับวัฒนธรรมยุโรปของตน",
      clueB: "หลักฐาน ข. (พงศาวดารกรุงศรีอยุธยา): ให้ความสำคัญกับราชประเพณี พระเกียรติยศของกษัตริย์ ลำดับรัชกาล และการเมืองภายใน",
      question: "ทำไมนักสืบประวัติศาสตร์จึงต้องอ่านทั้งสองมุมมองคู่กัน",
      choices: [
        { key: "A", text: "เพื่อดูว่าผู้เขียนแต่ละฝ่ายมีจุดประสงค์และอคติอะไร แล้วประกอบภาพเหตุการณ์ให้รอบด้านขึ้น", correct: true, explain: "ถูกต้องครับ ไม่มีบันทึกใดที่เป็นกระจกสะท้อนความจริงทั้งหมด การรู้ว่าผู้เขียนเป็นใครและเขียนให้ใครอ่าน คือกุญแจสำคัญของการเรียนประวัติศาสตร์" },
        { key: "B", text: "เพื่อเลือกเชื่อฝั่งที่เขียนยาวที่สุด เพราะรายละเอียดมากย่อมแม่นยำกว่า", correct: false, explain: "ความยาวไม่ได้รับประกันความถูกต้องเสมอไป ข้อความสั้นๆ ที่มีหลักฐานอื่นรองรับอาจน่าเชื่อถือกว่าก็ได้ครับ" },
        { key: "C", text: "เพื่อจับผิดว่าชาวต่างชาติเขียนผิดทั้งหมด", correct: false, explain: "บันทึกต่างชาติมักมีข้อมูลเศรษฐกิจและเวลาที่พงศาวดารไม่ได้บันทึกไว้ จึงควรใช้เสริมกันมากกว่าตัดทิ้งครับ" }
      ]
    },
    {
      id: "case_thonburi_recovery",
      era: "ธนบุรี",
      title: "คดีที่ 3: ทำไมต้องย้ายราชธานีมาที่ธนบุรีแทนการฟื้นฟูกรุงศรีอยุธยาเดิม",
      clueA: "หลักฐาน ก. (สภาพภูมิศาสตร์หลังสงคราม): ป้อมปราการและกำแพงเมืองอยุธยาเสียหายหนัก พื้นที่กว้างเกินกำลังทหารที่เหลืออยู่ในการป้องกัน",
      clueB: "หลักฐาน ข. (เส้นทางเศรษฐกิจทางน้ำ): ธนบุรีอยู่ใกล้ปากน้ำเจ้าพระยา ติดต่อค้าขายทางทะเลเพื่อนำเข้าอาวุธและเสบียงได้คล่องกว่า และคุมเส้นทางลำน้ำขึ้นเหนือได้",
      question: "เหตุผลหลักที่ช่วยให้เข้าใจการตัดสินใจเลือกธนบุรีคืออะไร",
      choices: [
        { key: "A", text: "เป็นการตัดสินใจตามความชอบส่วนตัวของผู้ปกครองเพียงอย่างเดียว", correct: false, explain: "แม้ความตัดสินใจของผู้นำจะมีบทบาท แต่หลักฐานภูมิศาสตร์และเศรษฐกิจชี้ชัดว่ามีเหตุผลเชิงยุทธศาสตร์สำคัญรองรับครับ" },
        { key: "B", text: "เป็นการแก้ปัญหาเชิงยุทธศาสตร์พร้อมกันทั้งด้านความมั่นคงและปากท้องในการฟื้นเมืองระยะสั้น", correct: true, explain: "ชัดเจนมากครับ ในภาวะหลังสงคราม การเลือกทำเลที่ป้องกันง่ายและเข้าถึงเสบียงจากทะเลได้เร็ว ช่วยให้อยู่รอดและตั้งตัวได้จริง" },
        { key: "C", text: "เพราะอยุธยาไม่มีแม่น้ำเชื่อมกับทะเล", correct: false, explain: "อยุธยาเชื่อมต่อทะเลผ่านแม่น้ำเจ้าพระยาได้เช่นกัน แต่ตั้งอยู่ลึกกว่าและใช้กำลังป้องกันมากกว่าธนบุรีครับ" }
      ]
    },
    {
      id: "case_rattanakosin_modernize",
      era: "รัตนโกสินทร์",
      title: "คดีที่ 4: การรับเทคโนโลยีตะวันตก เช่น รถไฟและโทรเลข เปลี่ยนชีวิตใครก่อน",
      clueA: "หลักฐาน ก. (มุมมองรัฐส่วนกลาง): ช่วยส่งคำสั่งและกำลังพลไปหัวเมืองได้เร็วขึ้น จากเดิมหลายสัปดาห์เหลือเพียงไม่กี่ชั่วโมงหรือกี่วัน",
      clueB: "หลักฐาน ข. (มุมมองชาวบ้านท้องถิ่น): บางพื้นที่เข้าถึงตลาดขายผลผลิตได้กว้างขึ้น แต่ชุมชนนอกแนวเส้นทางอาจรู้สึกถูกทิ้งห่างหรือต้องปรับวิถีชีวิตเดิม",
      question: "ข้อสรุปใดสะท้อนผลกระทบทางสังคมได้สมดุลที่สุด",
      choices: [
        { key: "A", text: "เทคโนโลยีใหม่ให้ประโยชน์เท่ากันทุกกลุ่มตั้งแต่วันแรกที่เปิดใช้", correct: false, explain: "ในความเป็นจริง ผลประโยชน์ของนวัตกรรมมักกระจายไม่เท่ากันตามทำเลและฐานะของแต่ละชุมชนครับ" },
        { key: "B", text: "เทคโนโลยีมีทั้งประโยชน์ต่อการบริหารและการค้า แต่ก็สร้างความเหลื่อมล้ำด้านการเข้าถึงระหว่างพื้นที่ได้", correct: true, explain: "ยอดเยี่ยมครับ มุมมองนี้ช่วยให้เราวิเคราะห์การเปลี่ยนแปลงทางเทคโนโลยีทั้งในอดีตและยุคปัจจุบันได้อย่างลึกซึ้ง" },
        { key: "C", text: "ไม่ควรรับเทคโนโลยีใหม่ใดๆ เพราะจะทำให้ชีวิตคนยุ่งยาก", correct: false, explain: "การปฏิเสธทั้งหมดอาจทำให้เสียโอกาสสำคัญ ประเด็นสำคัญคือจะออกแบบนโยบายให้ทุกกลุ่มได้ประโยชน์อย่างเป็นธรรมอย่างไรครับ" }
      ]
    },
    {
      id: "case_modern_2569_history",
      era: "ไทยยุคใหม่ 2569",
      title: "คดีที่ 5: ข้อมูลในโลกโซเชียลวันนี้ จะกลายเป็น \"หลักฐานประวัติศาสตร์\" ในอนาคตอย่างไร",
      clueA: "หลักฐาน ก. (โพสต์ไวรัลที่แชร์ต่อกันนับแสนครั้ง): แสดงให้เห็นอารมณ์และความสนใจของผู้คนในชั่วขณะหนึ่งได้ชัดเจน แต่อาจตัดต่อหรือขาดบริบทต้นทาง",
      clueB: "หลักฐาน ข. (ประกาศทางการ ข่าวจากหลายสำนัก และงานวิจัยที่ตรวจย้อนได้): ช้ากว่ากระแสไวรัล แต่ระบุแหล่งที่มาและตรวจสอบความถูกต้องย้อนหลังได้",
      question: "ถ้าอีก 50 ปีข้างหน้ามีคนมาศึกษาชีวิตคนไทยปี 2569 เขาควรใช้ข้อมูลเหล่านี้อย่างไร",
      choices: [
        { key: "A", text: "ดูแต่ยอดไลก์และยอดแชร์ เพราะอะไรที่คนแชร์เยอะแปลว่าจริงที่สุด", correct: false, explain: "ยอดแชร์สะท้อนความนิยมหรืออารมณ์ร่วม ไม่ได้รับประกันความถูกต้องของข้อเท็จจริงครับ" },
        { key: "B", text: "แยกแยะระหว่าง \"เสียงสะท้อนอารมณ์สังคม\" กับ \"ข้อเท็จจริงที่ตรวจแหล่งที่มาได้\" แล้วใช้ประกอบกัน", correct: true, explain: "แม่นยำมากครับ คุณกำลังคิดเหมือนนักประวัติศาสตร์มืออาชีพเลย นี่คือทักษะที่เอาไปใช้ได้จริงทั้งในห้องเรียนและชีวิตประจำวัน" },
        { key: "C", text: "ไม่เก็บข้อมูลจากอินเทอร์เน็ตเลยเพราะอาจมีข่าวปลอม", correct: false, explain: "หากตัดข้อมูลดิจิทัลทั้งหมด ประวัติศาสตร์ยุคใหม่จะขาดเสียงของคนธรรมดาไปอย่างน่าเสียดายครับ" }
      ]
    }
  ];

  var currentIndex = 0;

  function loadScore() {
    try { return Number(localStorage.getItem(SCORE_KEY)) || 0; } catch (_) { return 0; }
  }
  function saveScore(val) {
    try {
      localStorage.setItem(SCORE_KEY, String(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadSolvedIds() {
    try {
      var raw = localStorage.getItem(SOLVED_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  function saveSolvedIds(ids) {
    try {
      localStorage.setItem(SOLVED_KEY, JSON.stringify(ids));
      return true;
    } catch (_) {
      return false;
    }
  }

  function isValidCaseId(caseId) {
    return typeof caseId === "string" && CASES.some(function (c) { return c.id === caseId; });
  }

  function awardCaseOnce(caseId) {
    var solved = loadSolvedIds();
    var currentScore = loadScore();
    if (!isValidCaseId(caseId)) {
      return { awarded: false, persisted: false, invalidCase: true, score: currentScore, solvedCount: solved.length };
    }
    if (solved.indexOf(caseId) !== -1) {
      return { awarded: false, persisted: true, score: currentScore, solvedCount: solved.length };
    }
    var updated = solved.slice();
    updated.push(caseId);
    if (!saveSolvedIds(updated)) {
      return { awarded: false, persisted: false, rolledBack: true, score: currentScore, solvedCount: solved.length };
    }
    var nextScore = currentScore + 20;
    if (!saveScore(nextScore)) {
      // Roll back solved list and report whether rollback actually succeeded
      var rolledBack = saveSolvedIds(solved);
      return {
        awarded: false,
        persisted: false,
        rolledBack: rolledBack,
        score: currentScore,
        solvedCount: rolledBack ? solved.length : updated.length
      };
    }
    return { awarded: true, persisted: true, rolledBack: true, score: nextScore, solvedCount: updated.length };
  }

  function announce(msg) {
    if (window.ThaiHistoryUIShell && typeof window.ThaiHistoryUIShell.announceOnce === "function") {
      window.ThaiHistoryUIShell.announceOnce(msg, 600);
    }
  }

  function buildMetaText(item) {
    var solved = loadSolvedIds();
    var isSolved = solved.indexOf(item.id) !== -1;
    var stateLabel = isSolved ? "ผ่านและรับคะแนนแล้ว" : "ยังไม่ผ่าน";
    return "ยุค " + item.era + " | คดีที่ " + (currentIndex + 1) + " จาก " + CASES.length + " | สถานะ: " + stateLabel + " | คะแนนนักสืบสะสม: " + loadScore() + " แต้ม";
  }

  function renderCase(container) {
    var item = CASES[currentIndex];
    if (!item || !container) return;

    container.innerHTML = "";

    var meta = document.createElement("p");
    meta.style.fontWeight = "700";
    meta.style.margin = "0 0 6px 0";
    meta.textContent = buildMetaText(item);
    container.appendChild(meta);

    var title = document.createElement("h4");
    title.id = "detective-case-title";
    title.setAttribute("tabindex", "-1");
    title.style.margin = "0 0 8px 0";
    title.textContent = item.title;
    container.appendChild(title);

    var clueBox = document.createElement("div");
    clueBox.className = "scene-box";
    clueBox.style.marginBottom = "10px";

    var pA = document.createElement("p");
    pA.style.margin = "0 0 6px 0";
    pA.textContent = item.clueA;
    clueBox.appendChild(pA);

    var pB = document.createElement("p");
    pB.style.margin = "0";
    pB.textContent = item.clueB;
    clueBox.appendChild(pB);
    container.appendChild(clueBox);

    var qEl = document.createElement("p");
    qEl.style.fontWeight = "700";
    qEl.style.margin = "0 0 8px 0";
    qEl.textContent = item.question;
    container.appendChild(qEl);

    // Passive visible text only — screen-reader announcements go solely via ThaiHistoryUIShell.announceOnce()
    var feedback = document.createElement("p");
    feedback.id = "detective-feedback";
    feedback.style.fontWeight = "700";
    feedback.style.margin = "10px 0 0 0";

    var group = document.createElement("div");
    group.className = "btn-group";
    group.style.flexDirection = "column";
    group.style.alignItems = "stretch";

    item.choices.forEach(function (ch) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-block";
      btn.textContent = ch.key + ". " + ch.text;
      btn.addEventListener("click", function () {
        if (ch.correct) {
          var res = awardCaseOnce(item.id);
          meta.textContent = buildMetaText(item);
          if (res.persisted === false) {
            if (res.rolledBack === false) {
              feedback.textContent = "วิเคราะห์ถูกต้อง แต่บันทึกคะแนนและย้อนสถานะคดีไม่สำเร็จ กรุณาตรวจสอบพื้นที่เก็บข้อมูลของเบราว์เซอร์: " + ch.explain;
              announce("บันทึกคะแนนและย้อนสถานะคดีไม่สำเร็จ กรุณาตรวจสอบพื้นที่เก็บข้อมูลของเบราว์เซอร์ครับ");
            } else {
              feedback.textContent = "วิเคราะห์ถูกต้อง แต่เบราว์เซอร์บันทึกคะแนนลงเครื่องไม่สำเร็จในโหมดนี้: " + ch.explain;
              announce("วิเคราะห์ถูกต้อง แต่บันทึกคะแนนลงเครื่องไม่สำเร็จในโหมดนี้ครับ");
            }
          } else if (res.awarded) {
            feedback.textContent = "วิเคราะห์ได้เฉียบคม (+20 แต้ม): " + ch.explain;
            announce("วิเคราะห์ถูกต้อง ได้รับ 20 แต้ม " + ch.explain);
          } else {
            feedback.textContent = "คดีนี้คุณผ่านและรับคะแนนไปแล้ว (+20 แต้มไม่บวกซ้ำ): " + ch.explain;
            announce("คดีนี้ผ่านและรับคะแนนไปแล้ว ไม่บวกซ้ำครับ");
          }
        } else {
          feedback.textContent = "ลองพิจารณาเพิ่มอีกนิดครับ: " + ch.explain;
          announce("ลองพิจารณาเพิ่มอีกนิด " + ch.explain);
        }
      });
      group.appendChild(btn);
    });
    container.appendChild(group);
    container.appendChild(feedback);

    var nav = document.createElement("div");
    nav.className = "btn-group";
    nav.style.marginTop = "10px";

    var prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "btn";
    prevBtn.textContent = "คดีก่อนหน้า";
    prevBtn.addEventListener("click", function () {
      currentIndex = (currentIndex - 1 + CASES.length) % CASES.length;
      renderCase(container);
      if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.focusElement("detective-case-title", 40);
    });

    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "btn btn-primary";
    nextBtn.textContent = "คดีถัดไป";
    nextBtn.addEventListener("click", function () {
      currentIndex = (currentIndex + 1) % CASES.length;
      renderCase(container);
      if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.focusElement("detective-case-title", 40);
    });

    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);
    container.appendChild(nav);
  }

  function validateMissionsData(data) {
    var warnings = [];
    if (!data || !Array.isArray(data.missions)) {
      return { validMissions: [], warnings: ["ไม่พบรายการ missions ในไฟล์ missions_50min.json"] };
    }
    var validMissions = [];
    data.missions.forEach(function (m, idx) {
      if (!m || typeof m.title !== "string" || !m.title.trim()) {
        warnings.push("ข้ามภารกิจลำดับที่ " + (idx + 1) + " เพราะไม่มีชื่อภารกิจ (title)");
        return;
      }
      var validPhases = [];
      (Array.isArray(m.phases) ? m.phases : []).forEach(function (ph, pIdx) {
        var rawMins = ph ? ph.minutes : null;
        var validMins = (typeof rawMins === "number" && Number.isInteger(rawMins) && rawMins > 0);
        var validStage = (ph && typeof ph.stage === "string" && ph.stage.trim().length > 0);
        var validPrompt = (ph && typeof ph.prompt === "string" && ph.prompt.trim().length > 0);
        if (!ph || !validMins || !validStage || !validPrompt) {
          warnings.push("ภารกิจ " + m.title + " ช่วงที่ " + (pIdx + 1) + " ข้อมูลไม่ครบหรือเวลาไม่ใช่จำนวนเต็มบวก");
          return;
        }
        validPhases.push({
          stage: ph.stage.trim(),
          minutes: rawMins,
          prompt: ph.prompt.trim()
        });
      });
      if (validPhases.length === 0) {
        warnings.push("ข้ามภารกิจ " + m.title.trim() + " เพราะไม่มีช่วงกิจกรรมที่สมบูรณ์");
        return;
      }
      var totalMinutes = validPhases.reduce(function (sum, p) { return sum + p.minutes; }, 0);
      if (totalMinutes !== 50) {
        warnings.push("ภารกิจ " + m.title.trim() + " มีเวลารวม " + totalMinutes + " นาที (ไม่เท่ากับ 50 นาที)");
      }
      validMissions.push({
        era: typeof m.era === "string" && m.era.trim() ? m.era.trim() : "ทั่วไป",
        title: m.title.trim(),
        totalMinutes: totalMinutes,
        phases: validPhases
      });
    });
    return { validMissions: validMissions, warnings: warnings };
  }

  function renderMissions(container, data) {
    if (!container) return;
    var checked = validateMissionsData(data);
    container.innerHTML = "";

    if (data && data.note) {
      var note = document.createElement("p");
      note.className = "muted";
      note.style.margin = "0 0 8px 0";
      note.textContent = data.note;
      container.appendChild(note);
    }

    if (checked.warnings.length > 0) {
      var warn = document.createElement("p");
      warn.id = "missions-warning-summary";
      warn.setAttribute("tabindex", "-1");
      warn.style.fontWeight = "700";
      warn.textContent = "พบคำเตือน " + checked.warnings.length + " รายการ: " + checked.warnings.join(" | ");
      container.appendChild(warn);
    }

    if (checked.validMissions.length === 0) {
      var empty = document.createElement("p");
      empty.textContent = "ไม่พบภารกิจที่ข้อมูลครบถ้วน กรุณาตรวจสอบรูปแบบ JSON ใน missions_50min.json ครับ";
      container.appendChild(empty);
      return;
    }

    checked.validMissions.forEach(function (m, idx) {
      var box = document.createElement("div");
      box.className = "scene-box";
      box.style.marginBottom = "10px";

      var h = document.createElement("h4");
      h.style.margin = "0 0 6px 0";
      h.textContent = (idx + 1) + ". [" + m.era + "] " + m.title;
      box.appendChild(h);

      var ul = document.createElement("ul");
      ul.style.margin = "0";
      ul.style.paddingLeft = "20px";
      m.phases.forEach(function (ph) {
        var li = document.createElement("li");
        li.textContent = ph.stage + " (" + ph.minutes + " นาที): " + ph.prompt;
        ul.appendChild(li);
      });
      box.appendChild(ul);
      container.appendChild(box);
    });
  }

  function bindUI() {
    var detectiveBox = document.getElementById("detective-cases-container");
    var openDetectiveBtn = document.getElementById("btn-start-detective");
    if (detectiveBox && openDetectiveBtn) {
      openDetectiveBtn.addEventListener("click", function () {
        renderCase(detectiveBox);
        if (window.ThaiHistoryUIShell) {
          window.ThaiHistoryUIShell.setVisible(detectiveBox, true);
          window.ThaiHistoryUIShell.focusElement("detective-case-title", 50);
          window.ThaiHistoryUIShell.announceOnce("เปิดคดีนักสืบประวัติศาสตร์แล้วครับ", 900);
        }
      });
    }

    var missionsBox = document.getElementById("missions-50min-container");
    var loadMissionsBtn = document.getElementById("btn-load-missions-50min");
    if (missionsBox && loadMissionsBtn) {
      loadMissionsBtn.addEventListener("click", function () {
        missionsBox.innerHTML = "<p class=\"muted\">กำลังโหลดชุดภารกิจ 50 นาที...</p>";
        if (window.ThaiHistoryUIShell) window.ThaiHistoryUIShell.setVisible(missionsBox, true);
        fetch("./missions_50min.json")
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          })
          .then(function (data) {
            renderMissions(missionsBox, data);
            var checked = validateMissionsData(data);
            if (checked.warnings.length > 0) {
              announce("โหลดชุดภารกิจคาบเรียน 50 นาทีแล้ว " + checked.validMissions.length + " ภารกิจ พบคำเตือน " + checked.warnings.length + " รายการ กรุณาเลื่อนอ่านรายละเอียดคำเตือนด้านบนครับ");
            } else {
              announce("โหลดชุดภารกิจคาบเรียน 50 นาทีเรียบร้อยแล้ว " + checked.validMissions.length + " ภารกิจครับ");
            }
          })
          .catch(function () {
            missionsBox.innerHTML = "<p class=\"muted\">ไม่สามารถโหลดไฟล์ missions_50min.json ได้ในโหมดนี้ (เปิดผ่านเว็บ GitHub Pages หรือเซิร์ฟเวอร์ท้องถิ่นเพื่อใช้งานเต็มรูปแบบครับ)</p>";
            announce("ไม่สามารถโหลดชุดภารกิจได้ในโหมดนี้ครับ");
          });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindUI);
  } else {
    bindUI();
  }

  window.ThaiHistoryDetective = {
    version: "15.0.13",
    cases: CASES,
    getScore: loadScore,
    getSolvedIds: loadSolvedIds,
    awardCaseOnce: awardCaseOnce,
    validateMissionsData: validateMissionsData,
    renderCase: renderCase
  };
})();
