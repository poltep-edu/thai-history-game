/* THAI HISTORY – LIFE THROUGH TIME (v15.0.5 Adaptive Pattern-Learning AI & Smart Advisor)
 * 100% Free & Offline-Ready Intelligence:
 * 1. Adaptive Combat Pattern Tracker: learns player's recent move habits (attack/parry/flank/raid)
 *    and dynamically adjusts AI counter-tactics & contextual Thai commander taunts/responses.
 * 2. Smart In-Game Thai Advisor (#screen-smart-ai): answers player questions about war tactics,
 *    historical eras, weapons, farming crop care, and controls instantly offline.
 * 3. Optional User-Owned Key Mode (BYOK): strictly opt-in, stored ONLY in the user's own localStorage
 *    (never hardcoded in repo), with instant offline fallback if disabled or offline.
 */
(function () {
  "use strict";

  var AI_VERSION = "19.1.0";
  var PATTERN_KEY = "th_smart_ai_pattern_v14";
  var BYOK_KEY = "th_smart_ai_optional_key_v14";

  var playerHistory = [];

  function loadHistory() {
    try {
      var raw = localStorage.getItem(PATTERN_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) playerHistory = arr.slice(-20);
      }
    } catch (_) {}
    return playerHistory;
  }

  function saveHistory() {
    try {
      localStorage.setItem(PATTERN_KEY, JSON.stringify(playerHistory.slice(-20)));
    } catch (_) {}
  }

  function recordPlayerMove(moveType) {
    if (!moveType) return;
    loadHistory();
    playerHistory.push(String(moveType));
    if (playerHistory.length > 20) playerHistory = playerHistory.slice(-20);
    saveHistory();
  }

  // Returns adaptive counter bias & dynamic Thai commentary based on player's real habit
  function analyzePlayerPattern() {
    loadHistory();
    var recent = playerHistory.slice(-6);
    if (recent.length < 3) {
      return {
        dominantMove: null,
        counterMove: null,
        bonusWeight: 1.0,
        taunt: ""
      };
    }
    var counts = {};
    for (var i = 0; i < recent.length; i++) {
      counts[recent[i]] = (counts[recent[i]] || 0) + 1;
    }
    var topMove = null;
    var topCount = 0;
    var keys = Object.keys(counts);
    for (var k = 0; k < keys.length; k++) {
      if (counts[keys[k]] > topCount) {
        topCount = counts[keys[k]];
        topMove = keys[k];
      }
    }
    if (topCount < 3) {
      return { dominantMove: null, counterMove: null, bonusWeight: 1.0, taunt: "" };
    }

    var counterMap = {
      attack: {
        counterMove: "defend",
        taunt: "AI แม่ทัพอ่านทางออกแล้ว! เจ้าชอบบุกตรงซ้ำ ๆ ข้าจะตั้งค่ายโล่รอรับแล้วสวนกลับ!"
      },
      strike: {
        counterMove: "guard",
        taunt: "AI คู่ประลองจับทางได้แล้ว! เจ้าชอบฟันรัวซ้ำ ๆ ข้าจะตั้งการ์ดดักจังหวะ!"
      },
      defend: {
        counterMove: "supplyRaid",
        taunt: "AI แม่ทัพอ่านทางออกแล้ว! เจ้าเอาแต่ตั้งรับ ข้าจะส่งกองเร็วเผาเสบียงแทน!"
      },
      parry: {
        counterMove: "heavy_break",
        taunt: "AI คู่ประลองรู้ทัน! เจ้าชอบรอปัดป้อง ข้าจะเปลี่ยนจังหวะโจมตีให้คาดเดาไม่ได้!"
      },
      flank: {
        counterMove: "attack",
        taunt: "AI แม่ทัพปรับแผนทันควัน! เจ้าชอบส่งพาหนะตีโอบ ข้าจะบุกทะลวงกลางทัพสวนทันที!"
      },
      supplyRaid: {
        counterMove: "flank",
        taunt: "AI แม่ทัพรู้ทัน! เจ้าจ้องตัดเสบียงข้า ข้าจะสั่งทัพเร็วตีโอบตลบหลัง!"
      }
    };

    var info = counterMap[topMove];
    if (!info) return { dominantMove: topMove, counterMove: null, bonusWeight: 1.0, taunt: "" };
    return {
      dominantMove: topMove,
      counterMove: info.counterMove,
      bonusWeight: 1.32,
      taunt: info.taunt
    };
  }

  // Built-in offline Thai Smart Advisor (instant, zero cost, works without internet)
  function buildLivePlayerContextAdvice() {
    var parts = [];
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.getProfile === "function") {
        var prof = window.ThaiHistoryPlayerHub.getProfile();
        parts.push("ตอนนี้คุณมีเบี้ยทอง " + (prof.gold || 0) + " และเกียรติยศ " + (prof.honor || 0) + " (อาวุธ Lv." + (prof.weaponLv || 1) + " เกราะ Lv." + (prof.armorLv || 1) + ")");
        if ((prof.gold || 0) >= 120) {
          parts.push("แนะนำให้แวะโรงตีเหล็กอัปเกรดอาวุธหรือเกราะเพื่อเพิ่มดาเมจตีบอสโลกได้ทันที");
        } else {
          parts.push("แนะนำให้ช่วยเพื่อนตีบอสโลกหรือเก็บผลผลิตในไร่นาและเรือนไทยเพื่อสะสมเบี้ยทองก่อนครับ");
        }
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.isLoggedIn === "function") {
        if (!window.ThaiHistoryOnlineAccount.isLoggedIn()) {
          parts.push("อย่าลืมกดปุ่ม โลกออนไลน์ 100% (Alt+W) เพื่อตั้งชื่อบัญชีและรหัส PIN ให้เซฟซิงก์ขึ้นเซิร์ฟเวอร์ข้ามเครื่องอัตโนมัติครับ");
        } else {
          parts.push("บัญชีออนไลน์ของคุณ (" + window.ThaiHistoryOnlineAccount.getAccountName() + ") เชื่อมต่อและซิงก์เซฟขึ้นเซิร์ฟเวอร์เรียบร้อยแล้ว");
        }
      }
    } catch (_) {}
    if (!parts.length) {
      return "คำแนะนำแผนการเล่นออนไลน์ 100%: กด Alt+W เพื่อเข้าสู่โลกออนไลน์ ผูกบัญชีข้ามเครื่อง ช่วยเพื่อนตีบอสโลก และลงขายสินค้าในตลาดกลางได้เลยครับ";
    }
    return "คำแนะนำสดจากขุนปัญญา AI: " + parts.join(" | ");
  }

  function answerLocally(questionText) {
    var q = String(questionText || "").trim().toLowerCase();
    if (q.indexOf("ควรทำอะไร") !== -1 || q.indexOf("วางแผน") !== -1 || q.indexOf("เริ่มยังไง") !== -1) {
      return buildLivePlayerContextAdvice();
    }
    if (q.indexOf("บอสโลก") !== -1 || q.indexOf("world boss") !== -1) {
      return "กลยุทธ์ตีบอสโลกออนไลน์ (กด Alt+W): 1. อัปเกรดอาวุธในโรงตีเหล็กก่อนเพราะโบนัสอาวุธจะบวกดาเมจให้ทุกครั้งที่ตีบอสโลก 2. กดท่าไม้ตายรวมพลังทุกครั้งที่ครบคูลดาวน์ 15 วินาที 3. ชวนเพื่อนในลานหมู่บ้าน (Alt+V) มาช่วยกันรุมตีเพื่อแบ่งรางวัลเบี้ยทองและเกียรติยศก้อนใหญ่ครับ";
    }
    if (q.indexOf("ตลาด") !== -1 || q.indexOf("ขายของ") !== -1 || q.indexOf("หาเบี้ยทอง") !== -1 || q.indexOf("หาเงิน") !== -1) {
      return "วิธีหาเบี้ยทองเร็วที่สุดในรุ่นออนไลน์ 100%: 1. กดรับโบนัสรายวันและส่งกำลังใจให้เพื่อนในลานหมู่บ้าน (Alt+V) 2. ตกปลาและทำอาหารไทยในเรือนไทยแล้วนำไปลงขายในตลาดกลางออนไลน์ (Alt+W) เงินขายของจะโอนเข้ากล่องของขวัญอัตโนมัติ 3. ช่วยเพื่อนตีบอสโลกหรือชนะดวลสด PvP รับเบี้ยทองและเกียรติยศทันทีครับ";
    }
    if (q.indexOf("ดวลสด") !== -1 || q.indexOf("pvp") !== -1) {
      return "เทคนิคดวลสด PvP กับผู้เล่นจริง (กด Alt+W): หากคู่ต่อสู้ชอบกดทุ่มสุดแรง ให้สลับกดตั้งรับสวนกลับเพื่อลดความเสียหายและฟื้นพลังพร้อมกัน และเก็บท่าดื่มยาสมุนไพรไว้ใช้ตอนเลือดต่ำกว่า 50 หน่วยครับ";
    }
    if (q.indexOf("บัญชี") !== -1 || q.indexOf("ซิงก์") !== -1 || q.indexOf("ข้ามเครื่อง") !== -1) {
      return "ระบบบัญชีออนไลน์ 100% (กด Alt+A เช็กสถานะ, Alt+L ดูรายการบันทึก/ล็อกอิน หรือ Alt+W เข้าโลกออนไลน์): ตั้งชื่อบัญชีกับรหัส PIN 4 ถึง 6 หลักครั้งเดียว ระบบจะเข้ารหัส PIN และซิงก์เซฟทั้งหมดขึ้นเซิร์ฟเวอร์อัตโนมัติ หากมือถือความจำน้อยสามารถกดปุ่มล้างแคชชั่วคราวในเครื่องได้โดยเซฟบนเซิร์ฟเวอร์ยังอยู่ครบ 100% ครับ";
    }
    if (!q) {
      return "พิมพ์คำถามที่อยากรู้ได้เลยครับ เช่น วิธีชนะบอสสงคราม วิธีรดน้ำใส่ปุ๋ยต้นไม้ อาวุธยุคไหนแรงสุด หรือถามประวัติศาสตร์แต่ละศึก";
    }

    if (q.indexOf("@ขุนปัญญา") !== -1 || q.indexOf("ขุนปัญญา") !== -1 || q.indexOf("สวัสดี") !== -1) {
      return "สวัสดีครับ! ผมขุนปัญญา บอตผู้ช่วยอารมณ์ดีประจำเกมประวัติศาสตร์ไทย ถามได้หมดทั้งสงคราม 14 สมรภูมิ ตกปลาริมน้ำ เลี้ยงสัตว์ จัดสำรับอาหารไทย หรือประวัติศาสตร์ครับ (หมายเหตุ: ขุนปัญญาเป็น AI ผู้ช่วยในเกม ตัวเลขหรือข้อมูลวิชาการสำคัญควรตรวจทานซ้ำอีกครั้งนะครับ)";
    }
    if (q.indexOf("ตกปลา") !== -1 || q.indexOf("เบ็ด") !== -1 || q.indexOf("ปลา") !== -1) {
      return "เคล็ดลับตกปลาริมแม่น้ำเจ้าพระยา (ขุนปัญญาแนะนำ): ยิ่งกดเหวี่ยงเบ็ดแรงขึ้น (แรงเต็มกำลัง) ยิ่งรอนานน้อยลงและมีโอกาสเจอปลาหายากอย่างปลากรายและปลาบึกแม่น้ำโขง! รอฟังเสียงเตือนปลากินเบ็ดแล้วกดปุ่มดึงเบ็ดทันทีครับ";
    }
    if (q.indexOf("ครัว") !== -1 || q.indexOf("ทำอาหาร") !== -1 || q.indexOf("เครื่องเคียง") !== -1 || q.indexOf("เลี้ยงสัตว์") !== -1 || q.indexOf("เรือนไทย") !== -1 || q.indexOf("ปิดเกม") !== -1) {
      return "คำแนะนำเรือนไทยพอเพียง: พืช สัตว์ และกับดักในป่าทำงานต่อให้ตามเวลาจริงแม้ตอนปิดเกมและไม่มีอะไรตายครับ ให้อาหารโปรดแก่สัตว์จะได้ผลผลิตเพิ่ม 2 เท่า ส่วนในครัวไทยให้เลือกเครื่องเคียงให้เข้ากับประเภทอาหาร (ของหวานคู่กะทิหรือน้ำผึ้ง ของคาวคู่พริกไทย ใบมะกรูด หรือเกลือ) จะได้ระดับชาววังและแถมยาฟื้นพลังเข้าคลังทัพด้วย!";
    }
    if (q.indexOf("ตีบวก") !== -1 || q.indexOf("โรงตีเหล็ก") !== -1 || q.indexOf("บอสลับ") !== -1 || q.indexOf("ลายแทง") !== -1 || q.indexOf("ยาสมุนไพร") !== -1) {
      return "คำแนะนำคลังยุทธภัณฑ์และบอสลับ: นำเบี้ยทองจากการรบ ดวลบอท หรือเก็บเกี่ยวพืชในไร่นา มาตีบวกอาวุธ เกราะ และพาหนะในโรงตีเหล็ก (สูงสุดระดับ 5) เพื่อเพิ่มพลังจริงทุกโหมด ส่วนสมุนไพรและข้าวที่ปลูกเองจะแถมยาฟื้นพลัง (+35 HP) และเสบียงเข้าคลังทัพให้อัตโนมัติครับ";
    }
    if (q.indexOf("คีย์ลัด") !== -1 || q.indexOf("ปุ่มลัด") !== -1 || q.indexOf("แป้นพิมพ์") !== -1) {
      return "คีย์ลัดคนตาบอดเวอร์ชัน 15.0.5: กด Alt+S เพื่อฟังสรุปเบี้ยทอง ระดับอาวุธ และยาฟื้นพลังทันที กด Alt+R เพื่อฟังข้อความล่าสุดซ้ำ และกด Alt+H เพื่อย้อนกลับหน้าหลักอย่างปลอดภัยครับ";
    }
    if (q.indexOf("ปลูก") !== -1 || q.indexOf("ต้นไม้") !== -1 || q.indexOf("น้ำ") !== -1 || q.indexOf("ปุ๋ย") !== -1 || q.indexOf("แมลง") !== -1 || q.indexOf("เมล็ด") !== -1) {
      return "คำแนะนำจากที่ปรึกษา AI ด้านเกษตรกรรม: เริ่มจากซื้อเมล็ดพันธุ์และปุ๋ยที่ร้านค้า จากนั้นเลือกปลูกในแปลงที่ว่าง คอยเช็กความชุ่มชื้นอย่าให้ต่ำกว่า 30 เปอร์เซ็นต์ (รดน้ำฟรีได้ตลอด แต่อย่ารดเกิน 100 เปอร์เซ็นต์บ่อยเพราะรากจะแฉะ) ใส่ปุ๋ยคอกหรือปุ๋ยหมักชีวภาพเพื่อเร่งโตและลุ้นผลผลิตเกรดพรีเมียมราคาคูณ 1.5 เท่า หากมีวัชพืชให้กดถอนหญ้าฟรี และถ้ามีแมลงลงให้ฉีดน้ำหมักสมุนไพรเพื่อรักษาสุขภาพต้นไม้ครับ";
    }

    if (q.indexOf("บอส") !== -1 || q.indexOf("สวนกลับ") !== -1 || q.indexOf("ไม้ตาย") !== -1 || q.indexOf("ชนะ") !== -1 || q.indexOf("สู้") !== -1 || q.indexOf("อาวุธ") !== -1) {
      return "คำแนะนำจากที่ปรึกษา AI ยุทธศาสตร์: กุญแจสำคัญในการชนะแม่ทัพบอทคือฟังเสียงแตรเตือนตอนบอสกำลังชาร์จท่าใหญ่ แล้วกดข้อ 3 ยกโล่ตั้งรับสวนกลับ จะบล็อกดาเมจได้ถึง 75 เปอร์เซ็นต์พร้อมฟันสวนติดคริติคอลทันที หากบอสตั้งค่ายโล่ให้ใช้พาหนะศึกพุ่งชาร์จฉีกเกราะ สะสมเกจฮึกเหิมให้ครบ 100 เปอร์เซ็นต์แล้วกดท่าไม้ตายปิดเกม และระวังอย่าใช้ท่าเดิมซ้ำเกิน 3 ตา เพราะบอทอัจฉริยะจะจับทางและแก้ทางคุณได้ครับ";
    }

    if (q.indexOf("2569") !== -1 || q.indexOf("ปัจจุบัน") !== -1 || q.indexOf("ชายแดน") !== -1 || q.indexOf("ทูต") !== -1 || q.indexOf("ร.ศ.") !== -1) {
      return "คำแนะนำด้านการทูตและประวัติศาสตร์ร่วมสมัย: ในสมรภูมิวิกฤตการณ์ ร.ศ. 112 และสถานการณ์ชายแดนร่วมสมัย พ.ศ. 2564 ถึงปัจจุบัน คุณสามารถเลือกใช้การทูตควบคู่กับการป้องกันตามสัดส่วนได้ เมื่อคะแนนการทูตสะสมถึง 68 คะแนน คุณจะปิดเกมด้วยชัยชนะทางการทูตโดยลดความสูญเสียของพลเรือนและบ้านเมืองครับ";
    }

    if (q.indexOf("ช้าง") !== -1 || q.indexOf("สุโขทัย") !== -1 || q.indexOf("อยุธยา") !== -1 || q.indexOf("ธนบุรี") !== -1 || q.indexOf("เก้าทัพ") !== -1) {
      return "เกร็ดประวัติศาสตร์จากที่ปรึกษา AI: ในเกมนี้มีครบ 14 สมรภูมิตั้งแต่ศึกขุนสามชนสมัยสุโขทัย ศึกช้างเผือก ยุทธหัตถี เสียกรุงครั้งที่ 2 สมัยธนบุรี สงครามเก้าทัพ ท่าดินแดง อานามสยามยุทธ ร.ศ. 112 สงครามโลกครั้งที่ 1 และ 2 สงครามเย็น จนถึงยุคปัจจุบัน โดยช้างศึกมีบทบาทหลายยุคไม่ได้มีแค่ยุทธหัตถี และแต่ละยุคมีอาวุธกับพาหนะจริงต่างกันให้คุณเลือกจับถือครับ";
    }

    if (q.indexOf("บอท") !== -1 || q.indexOf("ออนไลน์") !== -1 || q.indexOf("เพื่อน") !== -1) {
      return "คำแนะนำระบบบอทคู่แข่ง: เวลาไม่มีเพื่อนออนไลน์ คุณเข้าได้ทันทีจากเมนู 3 ศูนย์กลางออนไลน์ หรือเมนู 2 เลือกโหมดการเล่น มีให้เลือก 3 แบบคือ ประลองยุทธ์ดวลอาวุธ 1 ต่อ 1 กับบอท ดวลตอบคำถาม 1 ต่อ 1 และห้องกลุ่มจำลองแข่งกับบอท 3 บุคลิกพร้อมกัน เล่นออนไลน์ 100 เปอร์เซ็นต์และบันทึกคะแนนขึ้นเซิร์ฟเวอร์ฟรีครับ";
    }

    var pat = analyzePlayerPattern();
    var habitTip = pat.dominantMove
      ? (" (หมายเหตุ: จากสถิติล่าสุด คุณมักใช้คำสั่ง " + pat.dominantMove + " บ่อย ลองสลับแผนเพื่อให้แม่ทัพบอทเดาทางยากขึ้นนะครับ)")
      : "";
    return "ที่ปรึกษา AI พร้อมช่วยวิเคราะห์ทั้งยุทธศาสตร์สงคราม การประลองกับบอท ประวัติศาสตร์ไทย และวิธีดูแลไร่นาเพาะปลูก ลองถามเจาะจง เช่น วิธีชนะบอส วิธีดูแลต้นไม้ หรือถามเรื่องสมรภูมิที่กำลังเล่นอยู่ได้เลยครับ" + habitTip;
  }

  // Optional external Gemini call ONLY if the user explicitly saved their own free key in localStorage
  function askAdvisor(questionText) {
    var localAns = answerLocally(questionText);
    var userKey = "";
    try { userKey = String(localStorage.getItem(BYOK_KEY) || "").trim(); } catch (_) {}

    if (!userKey || typeof fetch !== "function") {
      return Promise.resolve({ text: localAns, source: "offline_ai" });
    }

    var endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(userKey);
    var prompt = "คุณคือที่ปรึกษา AI อัจฉริยะในเกมประวัติศาสตร์ไทย THAI HISTORY สำหรับผู้เล่นตาบอด ตอบเป็นภาษาไทยธรรมชาติ กระชับ ไม่ใช้ตาราง ไม่ใช้อิโมจิ ไม่เกิน 4 ประโยค คำถามผู้เล่น: " + String(questionText || "");
    return fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        var reply = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
          data.candidates[0].content.parts && data.candidates[0].content.parts[0] &&
          data.candidates[0].content.parts[0].text;
        return { text: reply ? String(reply).trim() : localAns, source: reply ? "user_gemini_api" : "offline_ai" };
      })
      .catch(function () {
        return { text: localAns, source: "offline_ai_fallback" };
      });
  }

  function announce(msg, priority) {
    if (!msg) return;
    try {
      if (window.ThaiHistoryUI && typeof window.ThaiHistoryUI.announce === "function") {
        window.ThaiHistoryUI.announce(msg, priority || "assertive", undefined, { force: true });
        return;
      }
      var el = document.getElementById("sr-live-assertive");
      if (el) { el.textContent = ""; setTimeout(function () { el.textContent = msg; }, 30); }
    } catch (_) {}
  }

  function bindAdvisorUI() {
    if (typeof document === "undefined") return;
    var openBtn = document.getElementById("btn-open-smart-ai");
    if (openBtn) {
      openBtn.addEventListener("click", function () {
        if (window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
          window.ThaiHistoryNav.openScreen("screen-smart-ai", openBtn);
        }
      });
    }

    var askBtn = document.getElementById("btn-smart-ai-ask");
    if (askBtn) {
      askBtn.addEventListener("click", function () {
        var inp = document.getElementById("smart-ai-input");
        var out = document.getElementById("smart-ai-reply");
        var q = inp ? inp.value : "";
        if (out) out.textContent = "ที่ปรึกษา AI กำลังวิเคราะห์คำตอบ...";
        askAdvisor(q).then(function (res) {
          var modeLabel = res.source === "user_gemini_api" ? " (ตอบจากคีย์ AI ส่วนตัวของคุณ)" : " (ตอบจากสมอง AI ในระบบเกม)";
          var finalMsg = res.text + modeLabel;
          if (out) out.textContent = finalMsg;
          announce(finalMsg, "assertive");
        });
      });
    }

    var quickMap = [
      ["btn-ai-q-plan", "ตอนนี้ควรทำอะไรดี"],
      ["btn-ai-q-boss", "แนะนำวิธีตีบอสโลกให้แรง"],
      ["btn-ai-q-farm", "วิธีดูแลไร่นาและเรือนไทย"],
      ["btn-ai-q-gold", "วิธีหาเบี้ยทองเร็วที่สุด"]
    ];
    quickMap.forEach(function (pair) {
      var qb = document.getElementById(pair[0]);
      if (!qb) return;
      qb.addEventListener("click", function () {
        var inp = document.getElementById("smart-ai-input");
        var out = document.getElementById("smart-ai-reply");
        if (inp) inp.value = pair[1];
        askAdvisor(pair[1]).then(function (res) {
          var modeLabel = res.source === "user_gemini_api" ? " (ตอบจากคีย์ AI ส่วนตัวของคุณ)" : " (ตอบจากขุนปัญญา AI ในระบบเกม)";
          var finalMsg = res.text + modeLabel;
          if (out) out.textContent = finalMsg;
          announce(finalMsg, "assertive");
        });
      });
    });

    var saveKeyBtn = document.getElementById("btn-smart-ai-save-key");
    if (saveKeyBtn) {
      saveKeyBtn.addEventListener("click", function () {
        var kInp = document.getElementById("smart-ai-byok-input");
        var val = kInp ? String(kInp.value || "").trim() : "";
        try {
          if (val) localStorage.setItem(BYOK_KEY, val);
          else localStorage.removeItem(BYOK_KEY);
        } catch (_) {}
        var msg = val
          ? "บันทึกคีย์ AI ส่วนตัวไว้เฉพาะในเครื่องนี้เรียบร้อยแล้ว (ไม่ได้ส่งขึ้นเซิร์ฟเวอร์)"
          : "ล้างคีย์ AI ส่วนตัวแล้ว กลับไปใช้สมอง AI ฟรีในระบบเกมตามปกติ";
        var status = document.getElementById("smart-ai-key-status");
        if (status) status.textContent = msg;
        announce(msg, "polite");
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindAdvisorUI);
    } else {
      bindAdvisorUI();
    }
  }

  var api = {
    version: AI_VERSION,
    recordPlayerMove: recordPlayerMove,
    analyzePlayerPattern: analyzePlayerPattern,
    answerLocally: answerLocally,
    buildLivePlayerContextAdvice: buildLivePlayerContextAdvice,
    askAdvisor: askAdvisor,
    resetPattern: function () { playerHistory = []; saveHistory(); }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistorySmartAI = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
