/* THAI HISTORY – LIFE THROUGH TIME (v14.16 Fair AI Bot Opponent & Bot Arena Module)
 * Provides:
 * 1. Four distinct bot personalities (defender, logistics, diplomat, decisive)
 * 2. Three fair difficulty levels (easy, medium, hard) using transparent utility scoring
 *    and lightweight 1-ply lookahead (zero stat cheating, zero hidden player knowledge)
 * 3. Playable Offline/Online Bot Arena (#screen-bot-arena):
 *    - 1v1 Historical Quiz Duel against an AI Bot
 *    - Group Bot Room (Player + 3 AI Bots competing on a live scoreboard)
 * 4. War Commander AI API (window.ThaiHistoryBotAI.chooseWarMove) used by game_war_strategy.js
 * 5. Full VoiceOver / TalkBack / NVDA linear screen-reader accessibility
 */
(function () {
  "use strict";

  var BOT_VERSION = "15.3.0";
  var BOT_STATS_KEY = "th_bot_arena_stats_v14";

  var BOT_PROFILES = {
    defender: {
      id: "defender",
      name: "ขุนศึกสายตั้งรับ",
      shortName: "สายตั้งรับ",
      description: "เน้นรักษากำลังพล สร้างค่ายมั่นคง ลดความเสี่ยง และรอจังหวะสวนกลับเมื่อฝ่ายตรงข้ามเสบียงพร่อง",
      weights: { attack: 0.85, flank: 0.9, defend: 1.45, supplyRaid: 1.05, diplomacy: 1.05 },
      quizSpeedMs: 1400,
      quizAccuracyBonus: 0.0
    },
    logistics: {
      id: "logistics",
      name: "แม่ทัพสายวางแผนเสบียง",
      shortName: "สายเสบียง",
      description: "ให้ความสำคัญกับเสบียง เส้นทางลำเลียง และความอึดระยะยาว มักตัดกำลังบำรุงคู่แข่งก่อนเปิดศึกใหญ่",
      weights: { attack: 0.95, flank: 1.05, defend: 1.15, supplyRaid: 1.45, diplomacy: 1.0 },
      quizSpeedMs: 1250,
      quizAccuracyBonus: 0.03
    },
    diplomat: {
      id: "diplomat",
      name: "นักการทูตสายเจรจา",
      shortName: "สายเจรจา",
      description: "เน้นข่าวกรอง พันธมิตร และการเจรจาเพื่อลดความสูญเสีย แต่พร้อมป้องกันเมืองอย่างเหนียวแน่นหากถูกบีบ",
      weights: { attack: 0.75, flank: 0.95, defend: 1.2, supplyRaid: 1.0, diplomacy: 1.5 },
      quizSpeedMs: 1300,
      quizAccuracyBonus: 0.04
    },
    decisive: {
      id: "decisive",
      name: "แม่ทัพสายตัดสินใจเด็ดขาด",
      shortName: "สายเด็ดขาด",
      description: "เน้นรุกเร็ว ชิงความได้เปรียบพื้นที่ด้วยกำลังหลักและพาหนะประจำยุค กล้าแลกเพื่อปิดเกมไว",
      weights: { attack: 1.45, flank: 1.35, defend: 0.8, supplyRaid: 1.05, diplomacy: 0.7 },
      quizSpeedMs: 950,
      quizAccuracyBonus: 0.02
    }
  };

  var BOT_DIFFICULTIES = {
    easy: {
      id: "easy",
      label: "ง่าย",
      description: "บอทตัดสินใจแบบผ่อนคลาย เหมาะสำหรับฝึกเล่นหรือทำความเข้าใจกติกา",
      baseQuizAccuracy: 0.54,
      warNoise: 14,
      lookahead: false
    },
    medium: {
      id: "medium",
      label: "ปานกลาง",
      description: "บอทประเมินสถานการณ์สมดุล สู้ได้สนุกโดยไม่กดดันเกินไป",
      baseQuizAccuracy: 0.72,
      warNoise: 6,
      lookahead: false
    },
    hard: {
      id: "hard",
      label: "ยาก",
      description: "บอทประเมินความคุ้มค่าและคาดการณ์การโต้ตอบล่วงหน้า 1 ตา โดยใช้กติกาและข้อมูลเท่าเทียมกับผู้เล่น",
      baseQuizAccuracy: 0.85,
      warNoise: 1.5,
      lookahead: true
    }
  };

  var QUIZ_BANK = [
    {
      id: "q-sukhothai-1",
      era: "สุโขทัย",
      q: "ในศึกขุนสามชนเจ้าเมืองฉอด สมัยสุโขทัยตอนต้น พระโอรสองค์ใดทรงขับช้างเข้าชนช้างกับขุนสามชนจนได้รับชัยชนะ",
      choices: ["พ่อขุนรามคำแหงมหาราช", "พ่อขุนผาเมือง", "พระมหาธรรมราชาที่ 1 (ลิไท)", "พญางำเมือง"],
      answerIndex: 0,
      explain: "จารึกหลักที่ 1 ระบุว่าเมื่อพระชนมายุ 19 พรรษา พ่อขุนรามคำแหงทรงขับช้างเบกพลเข้าชนช้างกับขุนสามชนจนข้าศึกพ่ายหนี จึงได้พระนามว่ารามคำแหง"
    },
    {
      id: "q-sukhothai-2",
      era: "สุโขทัย",
      q: "การรบบนหลังช้างในประวัติศาสตร์ไทยเกิดขึ้นเฉพาะในสงครามยุทธหัตถี พ.ศ. 2135 เท่านั้นหรือไม่",
      choices: ["ไม่ใช่ เกิดขึ้นหลายครั้งตั้งแต่สมัยสุโขทัยจนถึงอยุธยา", "ใช่ เกิดขึ้นเพียงครั้งเดียวในประวัติศาสตร์", "เกิดขึ้นครั้งแรกในสมัยรัชกาลที่ 1", "เกิดขึ้นเฉพาะในกองทัพเรือ"],
      answerIndex: 0,
      explain: "หลักฐานทางประวัติศาสตร์และงานของกรมศิลปากรยืนยันว่าการชนช้างและการรบบนหลังช้างเกิดหลายครั้ง เช่น ศึกขุนสามชน และศึกพระสุริโยทัย"
    },
    {
      id: "q-ayutthaya-1",
      era: "อยุธยา",
      q: "สมเด็จพระสุริโยทัยทรงสละพระชนม์ชีพบนหลังช้างเพื่อปกป้องพระราชสวามีในเหตุการณ์ใด",
      choices: ["ศึกพระเจ้าตะเบ็งชเวตี้ พ.ศ. 2091", "สงครามเก้าทัพ พ.ศ. 2328", "ศึกอะแซหวุ่นกี้ พ.ศ. 2318", "วิกฤตการณ์ ร.ศ. 112"],
      answerIndex: 0,
      explain: "ในสงครามสมัยสมเด็จพระมหาจักรพรรดิ พ.ศ. 2091 สมเด็จพระสุริโยทัยทรงไสช้างเข้าขวางพระเจ้าแปรเพื่อช่วยพระราชสวามี ณ ทุ่งภูเขาทอง"
    },
    {
      id: "q-ayutthaya-2",
      era: "อยุธยา",
      q: "ยุทธศาสตร์สำคัญที่กรุงศรีอยุธยามักใช้ป้องกันพระนครในช่วงฤดูฝนคือข้อใด",
      choices: ["อาศัยน้ำหลากท่วมทุ่งรอบเกาะเมืองและใช้กองเรือรบ", "รื้อกำแพงเมืองออกทั้งหมด", "ย้ายเมืองหลวงไปตั้งกลางทะเลทราย", "ใช้รถไฟลำเลียงกำลังพล"],
      answerIndex: 0,
      explain: "ทำเลเกาะเมืองอยุธยามีแม่น้ำสามสายล้อมรอบ เมื่อถึงฤดูน้ำหลากทุ่งรอบเมืองจะจมน้ำ ทำให้ข้าศึกตั้งค่ายลำบากและฝ่ายอยุธยาใช้เรือรบตอบโต้ได้"
    },
    {
      id: "q-ayutthaya-3",
      era: "อยุธยา",
      q: "สงครามยุทธหัตถีระหว่างสมเด็จพระนเรศวรมหาราชกับพระมหาอุปราชาเกิดขึ้นที่ใด",
      choices: ["หนองสาหร่าย เมืองสุพรรณบุรี", "ทุ่งลาดหญ้า เมืองกาญจนบุรี", "ค่ายโพธิ์สามต้น อยุธยา", "ปากน้ำ สมุทรปราการ"],
      answerIndex: 0,
      explain: "สงครามยุทธหัตถีเกิดขึ้นเมื่อ พ.ศ. 2135 ณ ตำบลหนองสาหร่าย แขวงเมืองสุพรรณบุรี"
    },
    {
      id: "q-ayutthaya-4",
      era: "อยุธยา",
      q: "อาวุธดินปืนที่เริ่มเข้ามามีบทบาทสำคัญในกองทัพสมัยอยุธยาตอนกลางถึงตอนปลายคือข้อใด",
      choices: ["ปืนคาบศิลาและปืนใหญ่สำริด", "ขีปนาวุธนำวิถี", "รถถังหุ้มเกราะ", "โดรนลาดตระเวน"],
      answerIndex: 0,
      explain: "ตั้งแต่ติดต่อค้าขายกับโปรตุเกสและชาติตะวันตก อยุธยารับเทคโนโลยีปืนคาบศิลาและปืนใหญ่มาใช้ร่วมกับกองช้างและเรือรบ"
    },
    {
      id: "q-thonburi-1",
      era: "ธนบุรี",
      q: "สมเด็จพระเจ้าตากสินมหาราชทรงใช้เมืองใดเป็นฐานที่มั่นหลักในการรวบรวมกำลังพลและต่อเรือรบก่อนยกทัพมากู้กรุง",
      choices: ["เมืองจันทบุรี", "เมืองเชียงใหม่", "เมืองสงขลา", "เมืองนครราชสีมา"],
      answerIndex: 0,
      explain: "หลังตีฝ่าวงล้อมออกจากอยุธยา สมเด็จพระเจ้าตากสินมหาราชทรงรวบรวมผู้คน เสบียง และต่อเรือรบที่จันทบุรี แล้วยกทัพเรือเข้าปากน้ำเจ้าพระยาตีค่ายโพธิ์สามต้น"
    },
    {
      id: "q-thonburi-2",
      era: "ธนบุรี",
      q: "ลักษณะสำคัญของสงครามในสมัยกรุงธนบุรีตามงานศึกษาประวัติศาสตร์จำแนกออกเป็นด้านใดบ้าง",
      choices: ["การปราบชุมนุมทางการเมือง การป้องกันราชอาณาจักร และการขยายอำนาจ", "มีเพียงการรบทางทะเลอย่างเดียว", "ไม่มีสงครามเกิดขึ้นเลยตลอด 15 ปี", "เป็นการรบด้วยเครื่องบินรบทั้งหมด"],
      answerIndex: 0,
      explain: "ตลอด 15 ปีแห่งกรุงธนบุรี มีทั้งการรวมแผ่นดินจากชุมนุมต่างๆ การป้องกันศึกพม่า (เช่น บางแก้ว อะแซหวุ่นกี้) และการฟื้นฟูอำนาจในภูมิภาค"
    },
    {
      id: "q-thonburi-3",
      era: "ธนบุรี",
      q: "ในศึกบางแก้ว พ.ศ. 2317 กองทัพธนบุรีใช้กลยุทธ์หลักใดจนฝ่ายข้าศึกยอมจำนน",
      choices: ["ล้อมค่ายและตัดเส้นทางลำเลียงเสบียงอย่างเด็ดขาด", "ใช้เรือดำน้ำโจมตี", "เจรจาแลกเปลี่ยนทางรถไฟ", "ถอยทัพกลับโดยไม่ตั้งค่าย"],
      answerIndex: 0,
      explain: "ศึกบางแก้ว เมืองราชบุรี เป็นตัวอย่างเด่นของการล้อมค่ายและตัดเสบียงจนข้าศึกขาดอาหารและยอมจำนนโดยลดการสูญเสียจากการตีหักด่าน"
    },
    {
      id: "q-thonburi-4",
      era: "ธนบุรี",
      q: "แม่ทัพพม่าที่ยกทัพมาล้อมเมืองพิษณุโลกใน พ.ศ. 2318 และขอดูตัวเจ้าพระยาจักรีคือผู้ใด",
      choices: ["อะแซหวุ่นกี้", "พระเจ้าตะเบ็งชเวตี้", "มังมหานรธา", "เนเมียวสีหบดี"],
      answerIndex: 0,
      explain: "ศึกอะแซหวุ่นกี้ พ.ศ. 2318 ที่เมืองพิษณุโลก แสดงถึงการตั้งรับอย่างมีวินัยและการเจรจาเชิงจิตวิทยาระหว่างแม่ทัพทั้งสองฝ่าย"
    },
    {
      id: "q-r1-1",
      era: "รัตนโกสินทร์ตอนต้น",
      q: "สมรภูมิหลักทางด้านตะวันตกในสงครามเก้าทัพ พ.ศ. 2328 ที่กรมพระราชวังบวรมหาสุรสิงหนาททรงบัญชาการคือที่ใด",
      choices: ["ทุ่งลาดหญ้า เมืองกาญจนบุรี", "ป้อมพระจุลจอมเกล้า สมุทรปราการ", "ช่องบก อุบลราชธานี", "เกาะภูเก็ต"],
      answerIndex: 0,
      explain: "ทุ่งลาดหญ้า กาญจนบุรี เป็นแนวรับสำคัญที่ฝ่ายไทยใช้กลยุทธ์ตั้งรับ ตัดเสบียง และลวงกำลังจนทัพหลวงพม่าต้องถอยกลับ"
    },
    {
      id: "q-r1-2",
      era: "รัตนโกสินทร์ตอนต้น",
      q: "ในสงครามเก้าทัพ พ.ศ. 2328 เมื่อกำลังพลฝ่ายไทยน้อยกว่าข้าศึกมาก กลยุทธ์สำคัญที่ช่วยให้ชนะศึกคือข้อใด",
      choices: ["ส่งกองโจรตัดเส้นทางเสบียงและลวงให้ข้าศึกประเมินกำลังผิด", "เปิดประตูเมืองรับข้าศึกโดยไม่ตั้งค่าย", "ใช้กำลังทั้งหมดรบในจุดเดียวโดยไม่ป้องกันหัวเมืองอื่น", "ยกเลิกการลำเลียงเสบียงของฝ่ายตนเอง"],
      answerIndex: 0,
      explain: "การตัดเสบียงข้าศึกที่ด่านเจดีย์สามองค์และการแสร้งเดินทัพเข้าค่ายทุกวันช่วยตรึงกำลังและลดขวัญของข้าศึกได้อย่างมีประสิทธิภาพ"
    },
    {
      id: "q-r1-3",
      era: "รัตนโกสินทร์ตอนต้น",
      q: "ศึกท่าดินแดงและสามสบ พ.ศ. 2329 แตกต่างจากสงครามเก้าทัพอย่างไร",
      choices: ["ฝ่ายไทยเป็นฝ่ายรุกเข้าตีค่ายข้าศึกในพื้นที่ภูเขาอย่างรวดเร็ว", "เกิดขึ้นทางทะเลอ่าวไทยทั้งหมด", "เกิดในสมัยรัชกาลที่ 5", "ไม่มีการใช้ปืนใหญ่เลย"],
      answerIndex: 0,
      explain: "ศึกท่าดินแดงในสมัยรัชกาลที่ 1 เป็นปฏิบัติการเชิงรุกที่กองทัพไทยบุกตีค่ายข้าศึกจนแตกพ่ายภายในเวลาไม่กี่วัน"
    },
    {
      id: "q-r3-1",
      era: "รัตนโกสินทร์ตอนต้น",
      q: "ในสมัยรัชกาลที่ 3 สงครามยืดเยื้อระหว่างสยามกับเวียดนามเพื่อชิงอิทธิพลในกัมพูชาเรียกว่าอะไร",
      choices: ["อานามสยามยุทธ", "สงครามเก้าทัพ", "ศึกบางแก้ว", "วิกฤตการณ์ ร.ศ. 112"],
      answerIndex: 0,
      explain: "อานามสยามยุทธ (พ.ศ. 2376 ถึง 2390) เป็นสงครามยืดเยื้อทั้งทางบกและทางน้ำที่จบลงด้วยการเจรจาประนีประนอม"
    },
    {
      id: "q-r5-1",
      era: "รัชกาลที่ 5",
      q: "ป้อมปราการสำคัญปากแม่น้ำเจ้าพระยาที่ติดตั้งปืนเสือหมอบ (อาร์มสตรอง) ในเหตุการณ์ ร.ศ. 112 คือป้อมใด",
      choices: ["ป้อมพระจุลจอมเกล้า", "ป้อมมหากาฬ", "ป้อมพระสุเมรุ", "ป้อมวิไชยประสิทธิ์"],
      answerIndex: 0,
      explain: "ป้อมพระจุลจอมเกล้า จังหวัดสมุทรปราการ เป็นป้อมทันสมัยที่ติดตั้งปืนเสือหมอบและมีบทบาทสำคัญในเหตุการณ์ปากน้ำ ร.ศ. 112"
    },
    {
      id: "q-r5-2",
      era: "รัชกาลที่ 5",
      q: "เหตุการณ์วิกฤตการณ์ ร.ศ. 112 (พ.ศ. 2436) สอนบทเรียนสำคัญเรื่องใดในการรักษาเอกราชของสยาม",
      choices: ["การประสานระหว่างการป้องกันประเทศกับการทูตอย่างรอบคอบเมื่อเผชิญมหาอำนาจ", "การรบด้วยอาวุธโบราณเพียงอย่างเดียวโดยไม่เจรจา", "การปิดประเทศไม่ติดต่อกับต่างชาติอีกต่อไป", "การยกเลิกกองทัพเรือทั้งหมด"],
      answerIndex: 0,
      explain: "สยามต้องใช้ทั้งการป้องกันปากน้ำและการทูตที่สุขุมเพื่อประคับประคองเอกราชไว้ได้ในยุคจักรวรรดินิยมตะวันตก"
    },
    {
      id: "q-r6-1",
      era: "รัชกาลที่ 6",
      q: "การส่งกองทหารอาสาสยาม (กองบินและกองรถยนต์) เข้าร่วมสงครามโลกครั้งที่ 1 ใน พ.ศ. 2461 ส่งผลดีสำคัญอย่างไรต่อไทย",
      choices: ["ไทยได้สิทธิเข้าร่วมเจรจาในเวทีสันติภาพและปูทางสู่การแก้ไขสนธิสัญญาไม่เสมอภาค", "ไทยได้ดินแดนในทวีปยุโรป", "ไทยเปลี่ยนไปใช้ระบบกษัตริย์ในยุโรป", "ไม่มีผลต่อสถานะระหว่างประเทศเลย"],
      answerIndex: 0,
      explain: "การเข้าร่วมฝ่ายสัมพันธมิตรทำให้สยามได้นั่งในที่ประชุมสันติภาพแวร์ซายส์และเป็นจุดเริ่มต้นสำคัญของการแก้ไขสิทธิสภาพนอกอาณาเขต"
    },
    {
      id: "q-ww2-1",
      era: "สงครามโลกครั้งที่ 2",
      q: "ขบวนการเสรีไทยในสมัยสงครามโลกครั้งที่ 2 มีบทบาทสำคัญที่สุดในด้านใด",
      choices: ["งานข่าวกรองและประสานงานกับฝ่ายสัมพันธมิตรเพื่อยืนยันว่าไทยไม่ต้องการทำสงคราม", "การสร้างเรือบรรทุกเครื่องบินขนาดใหญ่", "การยึดครองทวีปยุโรป", "การรบด้วยช้างศึก"],
      answerIndex: 0,
      explain: "ขบวนการเสรีไทยทั้งในและต่างประเทศช่วยส่งข่าวกรองและแสดงเจตจำนงของคนไทย ทำให้หลังสงครามไทยไม่ต้องตกเป็นประเทศผู้แพ้สงครามอย่างสมบูรณ์"
    },
    {
      id: "q-coldwar-1",
      era: "สงครามเย็น",
      q: "ยุทธการบ้านร่มเกล้า (พ.ศ. 2530 ถึง 2531) จบลงด้วยแนวทางใด",
      choices: ["การเจรจาหยุดยิงและการตั้งคณะกรรมาธิการเขตแดนร่วม", "สงครามยืดเยื้อต่อเนื่องจนถึงปัจจุบัน", "การย้ายเมืองหลวงไปภาคเหนือ", "การยุติความสัมพันธ์ทางการทูตถาวร"],
      answerIndex: 0,
      explain: "หลังการปะทะหนักในพื้นที่สูง ทั้งสองฝ่ายตกลงหยุดยิงในเดือนกุมภาพันธ์ พ.ศ. 2531 และใช้กลไกเจรจาเขตแดนร่วมแก้ปัญหาต่อ"
    },
    {
      id: "q-2569-1",
      era: "ร่วมสมัย พ.ศ. 2564 ถึง 2569",
      q: "การวิเคราะห์สถานการณ์ชายแดนร่วมสมัย พ.ศ. 2564 ถึง 2569 อย่างถูกต้องตามหลักฐานควรแยกแยะเรื่องใดออกจากกัน",
      choices: ["แยกการปะทะเฉพาะจุด ผลกระทบข้ามพรมแดน และการเจรจาทางการทูตออกจากกัน", "เหมารวมทุกเหตุการณ์ว่าเป็นสงครามใหญ่ต่อเนื่องตลอดทั้งปี", "ตัดเรื่องการเจรจาและผลกระทบประชาชนออกทั้งหมด", "ใช้ข้อมูลจากยุคอยุธยามาตัดสินเหตุการณ์ปัจจุบัน"],
      answerIndex: 0,
      explain: "เหตุการณ์ร่วมสมัยมีความซับซ้อน ทั้งเหตุปะทะเฉพาะพื้นที่ ผลกระทบต่อการค้าและด่านชายแดน และความคืบหน้าการเจรจาทางการทูต จึงต้องแยกแยะตามข้อเท็จจริง"
    }
  ];

  // Runtime state for Bot Arena
  var arenaState = {
    active: false,
    mode: "duel", // "duel" | "group"
    botProfileId: "logistics",
    difficultyId: "medium",
    totalQuestions: 5,
    currentIdx: 0,
    questions: [],
    playerScore: 0,
    playerCorrect: 0,
    bots: [],
    answeredCurrent: false,
    lastStatusMessage: "",
    pendingTimers: []
  };

  function clearArenaTimers() {
    while (arenaState.pendingTimers.length) {
      clearTimeout(arenaState.pendingTimers.pop());
    }
  }

  function announce(msg, priority, opts) {
    if (!msg) return;
    arenaState.lastStatusMessage = msg;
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

  function safeReadStats() {
    try {
      var raw = localStorage.getItem(BOT_STATS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return { duelWins: 0, duelPlayed: 0, groupWins: 0, groupPlayed: 0 };
  }

  function safeSaveStats(stats) {
    try {
      localStorage.setItem(BOT_STATS_KEY, JSON.stringify(stats));
    } catch (_) {}
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Deterministic/fair helper for war strategy bot move selection
  // ONLY reads public stateView (never hidden player choices or secret flags)
  function evaluateWarMoveScore(stateView, move, profile, diff, rngFn) {
    var bot = stateView.bot || { troops: 100, supply: 100, morale: 100, control: 50 };
    var player = stateView.player || { troops: 100, supply: 100, morale: 100, control: 50 };
    var weight = (profile.weights && profile.weights[move.type]) ? profile.weights[move.type] : 1.0;

    var base = 50;
    if (move.type === "attack") {
      base += (bot.troops - player.troops) * 0.35;
      base += (bot.morale - 60) * 0.3;
      if (bot.supply < 35) base -= 20;
      if (player.troops < 45) base += 18;
    } else if (move.type === "flank") {
      base += (bot.supply - 45) * 0.25;
      base += (55 - bot.control) * 0.35;
      if (bot.troops < 40) base -= 12;
    } else if (move.type === "defend") {
      base += (75 - bot.troops) * 0.45;
      base += (65 - bot.supply) * 0.3;
      if (bot.morale < 50) base += 15;
    } else if (move.type === "supplyRaid") {
      base += (player.supply - 40) * 0.35;
      base += (60 - bot.supply) * 0.2;
      if (player.supply < 40) base += 14;
    } else if (move.type === "diplomacy") {
      base += (stateView.diplomacyLevel || 0) * 0.55;
      if (bot.troops < 55 && player.troops < 65) base += 16;
      if (stateView.isContemporaryDiplomacy) base += 22;
    }

    var score = base * weight;
    if (typeof window !== "undefined" && window.ThaiHistorySmartAI && typeof window.ThaiHistorySmartAI.analyzePlayerPattern === "function") {
      var pat = window.ThaiHistorySmartAI.analyzePlayerPattern();
      if (pat && pat.counterMove === move.type) {
        score = score * (pat.bonusWeight || 1.25);
      }
    }

    // Lightweight 1-ply counter-projection on Hard difficulty (still 100% public info only)
    if (diff.lookahead) {
      var projectedSupplyAfter = bot.supply - (move.supplyCost || 8);
      if (projectedSupplyAfter < 20 && move.type !== "defend" && move.type !== "diplomacy") {
        score -= 16;
      }
      if (player.supply < 30 && move.type === "supplyRaid") {
        score += 12;
      }
      if (bot.troops < 35 && move.type === "attack") {
        score -= 14;
      }
    }

    var rand = typeof rngFn === "function" ? rngFn() : Math.random();
    var noise = (rand - 0.5) * 2 * (diff.warNoise || 5);
    return score + noise;
  }

  function chooseWarMove(stateView, availableMoves, profileId, difficultyId, rngFn) {
    var profile = BOT_PROFILES[profileId] || BOT_PROFILES.defender;
    var diff = BOT_DIFFICULTIES[difficultyId] || BOT_DIFFICULTIES.medium;
    var moves = Array.isArray(availableMoves) && availableMoves.length ? availableMoves : [
      { id: "attack", type: "attack", label: "รุกเข้าตีด้วยกำลังหลัก", supplyCost: 14 },
      { id: "flank", type: "flank", label: "ตีโอบชิงพื้นที่สำคัญ", supplyCost: 12 },
      { id: "defend", type: "defend", label: "ตั้งค่ายรับและฟื้นฟูเสบียง", supplyCost: 4 },
      { id: "supplyRaid", type: "supplyRaid", label: "ส่งกองเร็วตัดเสบียง", supplyCost: 10 },
      { id: "diplomacy", type: "diplomacy", label: "ยื่นข้อเสนอเจรจา", supplyCost: 5 }
    ];

    var best = moves[0];
    var bestScore = -99999;

    for (var i = 0; i < moves.length; i++) {
      var sc = evaluateWarMoveScore(stateView || {}, moves[i], profile, diff, rngFn);
      if (sc > bestScore) {
        bestScore = sc;
        best = moves[i];
      }
    }

    var reasonMap = {
      attack: profile.name + " ประเมินว่ากำลังและขวัญพร้อม จึงสั่งรุกเข้าตีเพื่อกดดันแนวหน้า",
      flank: profile.name + " เลือกใช้ความคล่องตัวตีโอบเพื่อชิงความได้เปรียบพื้นที่",
      defend: profile.name + " เห็นว่าควรรักษากำลังพลและประหยัดเสบียง จึงสั่งตั้งค่ายรับอย่างรัดกุม",
      supplyRaid: profile.name + " มุ่งตัดเส้นทางลำเลียงเพื่อลดความอึดของฝ่ายตรงข้าม",
      diplomacy: profile.name + " ประเมินว่าการเจรจาจะลดความสูญเสียได้มากกว่า จึงส่งทูตยื่นข้อเสนอ"
    };

    return {
      moveId: best.id,
      moveType: best.type,
      moveLabel: best.label,
      score: Math.round(bestScore * 10) / 10,
      reasoningText: reasonMap[best.type] || (profile.name + " ตัดสินใจเลือก " + best.label),
      profileId: profile.id,
      difficultyId: diff.id,
      usedHiddenInfo: false
    };
  }

  // Fair quiz answer simulator for bots: uses ONLY difficulty + profile accuracy, never hidden player choice
  function simulateBotQuizAnswer(questionObj, profileId, difficultyId, rngFn) {
    var profile = BOT_PROFILES[profileId] || BOT_PROFILES.defender;
    var diff = BOT_DIFFICULTIES[difficultyId] || BOT_DIFFICULTIES.medium;
    var rand = typeof rngFn === "function" ? rngFn() : Math.random();
    var targetAcc = clamp(diff.baseQuizAccuracy + (profile.quizAccuracyBonus || 0), 0.35, 0.9);
    var isCorrect = rand < targetAcc;
    var totalChoices = (questionObj && Array.isArray(questionObj.choices)) ? questionObj.choices.length : 4;
    var correctIdx = (questionObj && typeof questionObj.answerIndex === "number") ? questionObj.answerIndex : 0;

    var pickedIdx = correctIdx;
    if (!isCorrect) {
      var wrongPool = [];
      for (var i = 0; i < totalChoices; i++) {
        if (i !== correctIdx) wrongPool.push(i);
      }
      var r2 = typeof rngFn === "function" ? rngFn() : Math.random();
      pickedIdx = wrongPool[Math.floor(r2 * wrongPool.length) % wrongPool.length];
    }

    return {
      isCorrect: isCorrect,
      pickedIndex: pickedIdx,
      pointsEarned: isCorrect ? 10 : 0,
      profileId: profile.id,
      difficultyId: diff.id
    };
  }

  function pickShuffledQuestions(count) {
    var copy = QUIZ_BANK.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy.slice(0, Math.min(count, copy.length));
  }

  function renderArenaSetupView() {
    var setupBox = document.getElementById("bot-arena-setup");
    var playBox = document.getElementById("bot-arena-play");
    var resultBox = document.getElementById("bot-arena-result");
    if (setupBox) { setupBox.hidden = false; setupBox.classList.remove("hidden"); setupBox.setAttribute("aria-hidden", "false"); }
    if (playBox) { playBox.hidden = true; playBox.classList.add("hidden"); playBox.setAttribute("aria-hidden", "true"); }
    if (resultBox) { resultBox.hidden = true; resultBox.classList.add("hidden"); resultBox.setAttribute("aria-hidden", "true"); }

    var statsEl = document.getElementById("bot-arena-stats-summary");
    if (statsEl) {
      var st = safeReadStats();
      statsEl.textContent = "สถิติของคุณ: ดวล 1 ต่อ 1 ชนะ " + st.duelWins + " จาก " + st.duelPlayed + " ครั้ง, ห้องกลุ่มกับบอท ชนะอันดับ 1 จำนวน " + st.groupWins + " จาก " + st.groupPlayed + " ครั้ง";
    }
  }

  function buildScoreboardText() {
    var rows = [{ name: "คุณ", score: arenaState.playerScore }];
    for (var i = 0; i < arenaState.bots.length; i++) {
      rows.push({ name: arenaState.bots[i].name, score: arenaState.bots[i].score });
    }
    rows.sort(function (a, b) { return b.score - a.score; });
    return rows.map(function (r, idx) {
      return "อันดับ " + (idx + 1) + " " + r.name + " " + r.score + " คะแนน";
    }).join(" | ");
  }

  function renderArenaQuestion() {
    var qObj = arenaState.questions[arenaState.currentIdx];
    if (!qObj) {
      finishArenaMatch();
      return;
    }
    arenaState.answeredCurrent = false;

    var progressEl = document.getElementById("bot-arena-progress");
    var scoreEl = document.getElementById("bot-arena-scoreboard");
    var qHeading = document.getElementById("bot-arena-question-text");
    var choicesBox = document.getElementById("bot-arena-choices");
    var feedbackBox = document.getElementById("bot-arena-round-feedback");
    var nextBtn = document.getElementById("btn-bot-arena-next");

    if (progressEl) {
      progressEl.textContent = "ข้อที่ " + (arenaState.currentIdx + 1) + " จาก " + arenaState.totalQuestions + " (ยุค: " + qObj.era + ")";
    }
    if (scoreEl) {
      scoreEl.textContent = "คะแนนปัจจุบัน: " + buildScoreboardText();
    }
    if (qHeading) {
      qHeading.textContent = qObj.q;
    }
    if (feedbackBox) {
      feedbackBox.textContent = "";
      feedbackBox.hidden = true;
      feedbackBox.classList.add("hidden");
    }
    if (nextBtn) {
      nextBtn.hidden = true;
      nextBtn.classList.add("hidden");
    }
    if (choicesBox) {
      choicesBox.innerHTML = "";
      for (var i = 0; i < qObj.choices.length; i++) {
        (function (idx, label) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn btn-block";
          btn.style.textAlign = "left";
          btn.textContent = (idx + 1) + ". " + label;
          btn.setAttribute("data-choice-idx", String(idx));
          btn.addEventListener("click", function () {
            handlePlayerAnswer(idx);
          });
          choicesBox.appendChild(btn);
        })(i, qObj.choices[i]);
      }
    }

    announce("ข้อที่ " + (arenaState.currentIdx + 1) + " ยุค " + qObj.era + ": " + qObj.q, "polite");
    if (qHeading && typeof qHeading.focus === "function") {
      try { qHeading.focus(); } catch (_) {}
    }
  }

  function handlePlayerAnswer(choiceIdx) {
    if (!arenaState.active || arenaState.answeredCurrent) return;
    arenaState.answeredCurrent = true;

    var qObj = arenaState.questions[arenaState.currentIdx];
    var isPlayerRight = (choiceIdx === qObj.answerIndex);
    if (isPlayerRight) {
      arenaState.playerScore += 10;
      arenaState.playerCorrect += 1;
    }

    var choicesBox = document.getElementById("bot-arena-choices");
    if (choicesBox) {
      var btns = choicesBox.querySelectorAll("button");
      for (var b = 0; b < btns.length; b++) {
        btns[b].disabled = true;
      }
    }

    var botReports = [];
    for (var i = 0; i < arenaState.bots.length; i++) {
      var bot = arenaState.bots[i];
      var res = simulateBotQuizAnswer(qObj, bot.profileId, arenaState.difficultyId);
      bot.score += res.pointsEarned;
      if (res.isCorrect) bot.correct += 1;
      botReports.push(bot.name + (res.isCorrect ? " ตอบถูก (+10)" : " ตอบพลาด (+0)"));
    }

    var playerMsg = isPlayerRight
      ? "คุณตอบถูกต้อง รับ 10 คะแนน"
      : "คุณตอบยังไม่ตรง คำตอบที่ถูกต้องคือข้อ " + (qObj.answerIndex + 1) + " " + qObj.choices[qObj.answerIndex];

    var fullSummary = playerMsg + " | ผลของบอท: " + botReports.join(", ") + " | เกร็ดประวัติศาสตร์: " + qObj.explain;

    var scoreEl = document.getElementById("bot-arena-scoreboard");
    if (scoreEl) {
      scoreEl.textContent = "คะแนนล่าสุด: " + buildScoreboardText();
    }

    var feedbackBox = document.getElementById("bot-arena-round-feedback");
    if (feedbackBox) {
      feedbackBox.hidden = false;
      feedbackBox.classList.remove("hidden");
      feedbackBox.textContent = fullSummary;
    }

    var nextBtn = document.getElementById("btn-bot-arena-next");
    if (nextBtn) {
      nextBtn.hidden = false;
      nextBtn.classList.remove("hidden");
      nextBtn.textContent = (arenaState.currentIdx + 1 >= arenaState.totalQuestions)
        ? "ดูสรุปผลการแข่งขัน"
        : "ไปข้อถัดไป";
    }

    announce(fullSummary, "assertive", { force: true });
    if (nextBtn && typeof nextBtn.focus === "function") {
      try { nextBtn.focus(); } catch (_) {}
    }
  }

  function finishArenaMatch() {
    clearArenaTimers();
    arenaState.active = false;

    var playBox = document.getElementById("bot-arena-play");
    var resultBox = document.getElementById("bot-arena-result");
    if (playBox) { playBox.hidden = true; playBox.classList.add("hidden"); playBox.setAttribute("aria-hidden", "true"); }
    if (resultBox) { resultBox.hidden = false; resultBox.classList.remove("hidden"); resultBox.setAttribute("aria-hidden", "false"); }

    var rows = [{ name: "คุณ", score: arenaState.playerScore, isPlayer: true }];
    for (var i = 0; i < arenaState.bots.length; i++) {
      rows.push({ name: arenaState.bots[i].name, score: arenaState.bots[i].score, isPlayer: false });
    }
    rows.sort(function (a, b) { return b.score - a.score; });

    var playerRank = 1;
    for (var r = 0; r < rows.length; r++) {
      if (rows[r].isPlayer) { playerRank = r + 1; break; }
    }
    var playerWon = (rows[0].isPlayer && (rows.length === 1 || rows[0].score > rows[1].score));
    var isTieTop = (rows[0].score === arenaState.playerScore && !playerWon);

    var st = safeReadStats();
    if (arenaState.mode === "duel") {
      st.duelPlayed += 1;
      if (playerWon) st.duelWins += 1;
    } else {
      st.groupPlayed += 1;
      if (playerWon) st.groupWins += 1;
    }
    safeSaveStats(st);

    var headline = playerWon
      ? "ยินดีด้วย คุณคว้าอันดับ 1 ชนะบอทคู่แข่งได้สำเร็จ"
      : (isTieTop ? "คุณทำคะแนนเสมอกับบอทในอันดับ 1 สูสีมาก" : "จบการแข่งขัน คุณได้อันดับ " + playerRank + " ลองปรับแผนแล้วแก้มือใหม่ได้");

    var summaryText = headline + " | ตารางคะแนนสุดท้าย: " + buildScoreboardText() + " | คุณตอบถูก " + arenaState.playerCorrect + " จาก " + arenaState.totalQuestions + " ข้อ";

    var resultTextEl = document.getElementById("bot-arena-result-text");
    if (resultTextEl) {
      resultTextEl.textContent = summaryText;
    }

    announce(summaryText, "assertive", { force: true });
    var resultHeading = document.getElementById("bot-arena-result-heading");
    if (resultHeading && typeof resultHeading.focus === "function") {
      try { resultHeading.focus(); } catch (_) {}
    }
  }

  function startArenaMatch(mode, profileId, difficultyId, totalQuestions) {
    clearArenaTimers();
    arenaState.active = true;
    arenaState.mode = (mode === "group") ? "group" : "duel";
    arenaState.botProfileId = BOT_PROFILES[profileId] ? profileId : "logistics";
    arenaState.difficultyId = BOT_DIFFICULTIES[difficultyId] ? difficultyId : "medium";
    arenaState.totalQuestions = (totalQuestions === 8) ? 8 : 5;
    arenaState.currentIdx = 0;
    arenaState.playerScore = 0;
    arenaState.playerCorrect = 0;
    arenaState.questions = pickShuffledQuestions(arenaState.totalQuestions);

    if (arenaState.mode === "duel") {
      var prof = BOT_PROFILES[arenaState.botProfileId];
      arenaState.bots = [{
        id: "bot-1",
        name: prof.name,
        profileId: prof.id,
        score: 0,
        correct: 0
      }];
    } else {
      var keys = ["defender", "logistics", "diplomat", "decisive"];
      arenaState.bots = [];
      for (var k = 0; k < 3; k++) {
        var pk = BOT_PROFILES[keys[k]];
        arenaState.bots.push({
          id: "bot-" + (k + 1),
          name: pk.name,
          profileId: pk.id,
          score: 0,
          correct: 0
        });
      }
    }

    var setupBox = document.getElementById("bot-arena-setup");
    var playBox = document.getElementById("bot-arena-play");
    var resultBox = document.getElementById("bot-arena-result");
    if (setupBox) { setupBox.hidden = true; setupBox.classList.add("hidden"); setupBox.setAttribute("aria-hidden", "true"); }
    if (playBox) { playBox.hidden = false; playBox.classList.remove("hidden"); playBox.setAttribute("aria-hidden", "false"); }
    if (resultBox) { resultBox.hidden = true; resultBox.classList.add("hidden"); resultBox.setAttribute("aria-hidden", "true"); }

    renderArenaQuestion();
  }

  function openBotArenaScreen(triggerEl) {
    renderArenaSetupView();
    if (window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-bot-arena", triggerEl);
    } else {
      var screens = document.querySelectorAll("section.screen");
      for (var i = 0; i < screens.length; i++) {
        var isTarget = screens[i].id === "screen-bot-arena";
        screens[i].hidden = !isTarget;
        screens[i].classList.toggle("hidden", !isTarget);
        screens[i].setAttribute("aria-hidden", isTarget ? "false" : "true");
      }
      var h = document.getElementById("bot-arena-heading");
      if (h && typeof h.focus === "function") {
        try { h.focus(); } catch (_) {}
      }
    }
  }

  function bindBotArenaUI() {
    var openers = [
      document.getElementById("btn-open-bot-arena"),
      document.getElementById("btn-online-play-with-bots")
    ];
    for (var i = 0; i < openers.length; i++) {
      if (openers[i]) {
        (function (btn) {
          btn.addEventListener("click", function () {
            openBotArenaScreen(btn);
          });
        })(openers[i]);
      }
    }

    var startCombatBtn = document.getElementById("btn-bot-start-combat");
    if (startCombatBtn) {
      startCombatBtn.addEventListener("click", function () {
        var wSel = document.getElementById("bot-select-weapon");
        var profSel = document.getElementById("bot-select-profile");
        var diffSel = document.getElementById("bot-select-difficulty");
        startCombatDuel(
          wSel ? wSel.value : "twin_blade",
          profSel ? profSel.value : "decisive",
          diffSel ? diffSel.value : "medium"
        );
      });
    }

    var startDuelBtn = document.getElementById("btn-bot-start-duel");
    if (startDuelBtn) {
      startDuelBtn.addEventListener("click", function () {
        var profSel = document.getElementById("bot-select-profile");
        var diffSel = document.getElementById("bot-select-difficulty");
        var countSel = document.getElementById("bot-select-count");
        startArenaMatch(
          "duel",
          profSel ? profSel.value : "logistics",
          diffSel ? diffSel.value : "medium",
          countSel ? Number(countSel.value) : 5
        );
      });
    }

    var startGroupBtn = document.getElementById("btn-bot-start-group");
    if (startGroupBtn) {
      startGroupBtn.addEventListener("click", function () {
        var diffSel = document.getElementById("bot-select-difficulty");
        var countSel = document.getElementById("bot-select-count");
        startArenaMatch(
          "group",
          "defender",
          diffSel ? diffSel.value : "medium",
          countSel ? Number(countSel.value) : 5
        );
      });
    }

    var nextBtn = document.getElementById("btn-bot-arena-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        arenaState.currentIdx += 1;
        if (arenaState.currentIdx >= arenaState.totalQuestions) {
          finishArenaMatch();
        } else {
          renderArenaQuestion();
        }
      });
    }

    var repeatBtn = document.getElementById("btn-bot-arena-repeat");
    if (repeatBtn) {
      repeatBtn.addEventListener("click", function () {
        var msg = arenaState.lastStatusMessage || ("คะแนนปัจจุบัน: " + buildScoreboardText());
        announce(msg, "assertive", { force: true });
      });
    }

    var playAgainBtn = document.getElementById("btn-bot-arena-again");
    if (playAgainBtn) {
      playAgainBtn.addEventListener("click", function () {
        renderArenaSetupView();
        var h = document.getElementById("bot-arena-heading");
        if (h && typeof h.focus === "function") {
          try { h.focus(); } catch (_) {}
        }
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindBotArenaUI);
    } else {
      bindBotArenaUI();
    }
  }


  // === v14.16 Quick 1v1 Weapon Combat Duel vs Bot ===
  var ARENA_WEAPONS = [
    { id: "twin_blade", name: "ดาบสองมือเหล็กน้ำพี้", atk: 22, crit: 0.34, sfx: "sword" },
    { id: "ngao", name: "พระแสงของ้าวศึก", atk: 26, crit: 0.22, sfx: "sword" },
    { id: "spear", name: "หอกซัดทะลวงเกราะ", atk: 24, crit: 0.28, sfx: "sword" },
    { id: "musket", name: "ปืนคาบศิลาประจัญบาน", atk: 28, crit: 0.24, sfx: "gun" }
  ];

  var combatDuel = {
    active: false,
    turn: 1,
    weapon: ARENA_WEAPONS[0],
    botProfile: BOT_PROFILES.decisive,
    difficultyId: "medium",
    playerHp: 110,
    playerMaxHp: 110,
    playerRage: 20,
    botHp: 110,
    botMaxHp: 110,
    botIntent: "strike",
    botIntentText: ""
  };

  function getSfx() {
    return (typeof window !== "undefined" && window.ThaiHistoryCombatSFX) ? window.ThaiHistoryCombatSFX : null;
  }

  function rollDuelIntent(rngFn) {
    var r = typeof rngFn === "function" ? rngFn() : Math.random();
    if (r < 0.38) {
      combatDuel.botIntent = "heavy";
      combatDuel.botIntentText = "คำเตือน! " + combatDuel.botProfile.name + " กำลังเงื้ออาวุธชาร์จท่าหนัก (กดข้อ 2 ยกโล่สวนกลับตานี้จะบล็อกและฟันสวนติดคริติคอล!)";
      if (getSfx()) getSfx().playEnemyWarning();
    } else if (r < 0.72) {
      combatDuel.botIntent = "strike";
      combatDuel.botIntentText = combatDuel.botProfile.name + " ตั้งท่าบุกเข้าประชิดระยะประจัญบาน!";
    } else {
      combatDuel.botIntent = "guard";
      combatDuel.botIntentText = combatDuel.botProfile.name + " ยกโล่ตั้งรับแน่น (เหมาะสำหรับกดข้อ 3 ฟาดทะลวงเกราะ!)";
    }
  }

  function getBotHubBonus() {
    if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.getCombatBonuses === "function") {
      try { return window.ThaiHistoryPlayerHub.getCombatBonuses(); } catch (_) {}
    }
    return { atkBonus: 0, hpBonus: 0, defBonus: 0, critBonus: 0 };
  }
  function rewardHubAfterBotDuel(playerWon) {
    if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.addReward === "function") {
      try {
        window.ThaiHistoryPlayerHub.addReward(playerWon ? 85 : 25, playerWon ? 20 : 5, "battle");
      } catch (_) {}
    }
  }

  function startCombatDuel(weaponId, profileId, difficultyId, rngFn) {
    clearArenaTimers();
    arenaState.active = true;
    combatDuel.active = true;
    combatDuel.turn = 1;
    combatDuel.weapon = ARENA_WEAPONS[0];
    for (var i = 0; i < ARENA_WEAPONS.length; i++) {
      if (ARENA_WEAPONS[i].id === weaponId) { combatDuel.weapon = ARENA_WEAPONS[i]; break; }
    }
    combatDuel.botProfile = BOT_PROFILES[profileId] || BOT_PROFILES.decisive;
    combatDuel.difficultyId = BOT_DIFFICULTIES[difficultyId] ? difficultyId : "medium";
    combatDuel.playerMaxHp = 110;
    combatDuel.playerHp = 110;
    combatDuel.playerRage = 25;
    combatDuel.botMaxHp = difficultyId === "hard" ? 130 : (difficultyId === "easy" ? 95 : 115);
    combatDuel.botHp = combatDuel.botMaxHp;
    rollDuelIntent(rngFn);
    if (getSfx()) getSfx().playWarDrum();
    renderCombatDuelUI("เริ่มประลองยุทธ์! คุณถือ " + combatDuel.weapon.name + " ปะทะ " + combatDuel.botProfile.name);
    return combatDuel;
  }

  function resolveCombatDuelTurn(actionType, rngFn) {
    if (!combatDuel.active) return null;
    if (typeof window !== "undefined" && window.ThaiHistorySmartAI && typeof window.ThaiHistorySmartAI.recordPlayerMove === "function") {
      window.ThaiHistorySmartAI.recordPlayerMove(actionType);
    }
    var rand = function () { return typeof rngFn === "function" ? rngFn() : Math.random(); };
    var sound = getSfx();
    var lines = [];
    var counterHit = false;
    var guarded = (actionType === "parry");

    if (actionType === "ultimate" && combatDuel.playerRage >= 100) {
      combatDuel.playerRage = 0;
      var udmg = Math.round(combatDuel.weapon.atk * 2.1);
      combatDuel.botHp -= udmg;
      if (sound) sound.playCriticalHit();
      lines.push("ท่าไม้ตายประจัญบาน! คุณกระหน่ำ " + combatDuel.weapon.name + " ทะลุเกราะใส่บอทเต็มๆ " + udmg + " หน่วย!");
    } else if (actionType === "heavy_break") {
      var bdmg = Math.round(combatDuel.weapon.atk * (combatDuel.botIntent === "guard" ? 1.45 : 1.05));
      combatDuel.botHp -= bdmg;
      combatDuel.playerRage = clamp(combatDuel.playerRage + 25, 0, 100);
      if (sound) { if (combatDuel.weapon.sfx === "gun") sound.playCannonOrGun(0.35); else sound.playMountCharge(0.35); }
      lines.push("คุณฟาดทะลวงเกราะด้วย " + combatDuel.weapon.name + " เข้าเป้า " + bdmg + " หน่วย!");
    } else if (actionType === "parry") {
      combatDuel.playerRage = clamp(combatDuel.playerRage + 22, 0, 100);
      if (combatDuel.botIntent === "heavy") {
        counterHit = true;
        var cdmg = Math.round(combatDuel.weapon.atk * 1.55);
        combatDuel.botHp -= cdmg;
        combatDuel.playerRage = clamp(combatDuel.playerRage + 20, 0, 100);
        if (sound) { sound.playShieldBlock(-0.2); sound.playCriticalHit(); }
        lines.push("ปัดป้องสวนกลับขั้นเทพ! คุณบล็อกท่าหนักแล้วฟันสวนติดคริติคอล " + cdmg + " หน่วย!");
      } else {
        combatDuel.playerHp = clamp(combatDuel.playerHp + 8, 0, combatDuel.playerMaxHp);
        if (sound) sound.playShieldBlock(-0.2);
        lines.push("คุณตั้งการ์ดรัดกุม ฟื้นกำลัง +8 และสะสมเกจไม้ตาย");
      }
    } else {
      var isCrit = rand() < combatDuel.weapon.crit;
      var dmg = Math.round(combatDuel.weapon.atk * (isCrit ? 1.6 : 1.0) * (combatDuel.botIntent === "guard" ? 0.65 : 1.0));
      combatDuel.botHp -= dmg;
      combatDuel.playerRage = clamp(combatDuel.playerRage + (isCrit ? 35 : 25), 0, 100);
      if (sound) {
        if (isCrit) sound.playCriticalHit();
        else if (combatDuel.weapon.sfx === "gun") sound.playCannonOrGun(0.35);
        else sound.playSwordClash(0.35);
      }
      lines.push("คุณฟัน/ยิงด้วย " + combatDuel.weapon.name + (isCrit ? " ติดคริติคอล! " : " เข้าเป้า ") + dmg + " หน่วย");
    }

    if (combatDuel.botHp > 0) {
      var diffMult = combatDuel.difficultyId === "hard" ? 1.15 : (combatDuel.difficultyId === "easy" ? 0.8 : 1.0);
      if (combatDuel.botIntent === "guard") {
        combatDuel.botHp = clamp(combatDuel.botHp + 6, 0, combatDuel.botMaxHp);
        lines.push(combatDuel.botProfile.name + " ตั้งโล่ฟื้นกำลัง +6");
      } else {
        var edmg = Math.round((combatDuel.botIntent === "heavy" ? 28 : 18) * diffMult);
        if (guarded) edmg = Math.max(2, Math.round(edmg * (counterHit ? 0.2 : 0.45)));
        combatDuel.playerHp -= edmg;
        combatDuel.playerRage = clamp(combatDuel.playerRage + 12, 0, 100);
        if (sound && !counterHit) sound.playSwordClash(-0.45);
        lines.push(combatDuel.botProfile.name + " ตอบโต้ใส่คุณ " + edmg + " หน่วย");
      }
    }

    combatDuel.playerHp = clamp(combatDuel.playerHp, 0, combatDuel.playerMaxHp);
    combatDuel.botHp = clamp(combatDuel.botHp, 0, combatDuel.botMaxHp);

    var summary = "ตาที่ " + combatDuel.turn + ": " + lines.join(" | ");
    if (combatDuel.botHp <= 0 || combatDuel.playerHp <= 0) {
      combatDuel.active = false;
      rewardHubAfterBotDuel(combatDuel.botHp <= 0);
      arenaState.active = false;
      var won = combatDuel.botHp <= 0;
      if (sound) { if (won) sound.playVictoryFanfare(); else sound.playDefeatHorn(); }
      var st = safeReadStats();
      st.duelPlayed += 1;
      if (won) st.duelWins += 1;
      safeSaveStats(st);
      var endText = (won ? "ชนะน็อกเด็ดขาด! คุณเอาชนะ " + combatDuel.botProfile.name + " ได้สำเร็จ!" : "พ่ายแพ้ในการประลองรอบนี้ ลองจับจังหวะยกโล่สวนกลับแล้วแก้มือใหม่!") + " | " + summary;
      renderCombatDuelFinish(endText);
      return { ended: true, won: won, summary: endText };
    }

    combatDuel.turn += 1;
    rollDuelIntent(rand);
    renderCombatDuelUI(summary);
    return { ended: false, summary: summary, counterHit: counterHit };
  }

  function renderCombatDuelUI(note) {
    if (typeof document === "undefined") return;
    var setupBox = document.getElementById("bot-arena-setup");
    var playBox = document.getElementById("bot-arena-play");
    var resultBox = document.getElementById("bot-arena-result");
    if (setupBox) { setupBox.hidden = true; setupBox.classList.add("hidden"); setupBox.setAttribute("aria-hidden", "true"); }
    if (playBox) { playBox.hidden = false; playBox.classList.remove("hidden"); playBox.setAttribute("aria-hidden", "false"); }
    if (resultBox) { resultBox.hidden = true; resultBox.classList.add("hidden"); resultBox.setAttribute("aria-hidden", "true"); }

    var progressEl = document.getElementById("bot-arena-progress");
    var scoreEl = document.getElementById("bot-arena-scoreboard");
    var qHeading = document.getElementById("bot-arena-question-text");
    var choicesBox = document.getElementById("bot-arena-choices");
    var feedbackBox = document.getElementById("bot-arena-round-feedback");
    var nextBtn = document.getElementById("btn-bot-arena-next");

    if (nextBtn) { nextBtn.hidden = true; nextBtn.classList.add("hidden"); }
    if (progressEl) progressEl.textContent = "ประลองยุทธ์ 1 ต่อ 1 ตาที่ " + combatDuel.turn + " (อาวุธ: " + combatDuel.weapon.name + ")";
    if (scoreEl) {
      var ultStr = combatDuel.playerRage >= 100 ? "พร้อมปลดปล่อย!" : (combatDuel.playerRage + "%");
      scoreEl.textContent = "พลังชีวิตคุณ: " + combatDuel.playerHp + "/" + combatDuel.playerMaxHp + " | เกจไม้ตาย: " + ultStr + " | พลังชีวิต " + combatDuel.botProfile.name + ": " + combatDuel.botHp + "/" + combatDuel.botMaxHp;
    }
    if (qHeading) qHeading.textContent = "สัญญาณคู่ต่อสู้: " + combatDuel.botIntentText;
    if (feedbackBox) {
      feedbackBox.hidden = false;
      feedbackBox.classList.remove("hidden");
      feedbackBox.textContent = note;
    }
    if (choicesBox) {
      choicesBox.innerHTML = "";
      var acts = [
        { id: "strike", label: "1. โจมตีเร็วด้วย " + combatDuel.weapon.name + " (ลุ้นคริติคอล +25% เกจไม้ตาย)" },
        { id: "parry", label: "2. ยกโล่ตั้งรับและสวนกลับ (กันท่าหนักบอทแล้วฟันสวนคริติคอล!)" },
        { id: "heavy_break", label: "3. ฟาดหนักทะลวงเกราะ (เจาะทะลุท่าตั้งโล่ของบอทแรงพิเศษ)" },
        { id: "ultimate", label: combatDuel.playerRage >= 100 ? "4. [พร้อมใช้!] ปลดปล่อยท่าไม้ตายประจัญบาน!" : ("4. ท่าไม้ตายประจัญบาน (เกจ " + combatDuel.playerRage + "% ต้องครบ 100%)"), disabled: combatDuel.playerRage < 100 }
      ];
      for (var i = 0; i < acts.length; i++) {
        (function (a) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = (a.id === "ultimate" && !a.disabled) ? "btn btn-primary btn-block" : "btn btn-block";
          b.style.textAlign = "left";
          b.textContent = a.label;
          b.disabled = !!a.disabled;
          b.addEventListener("click", function () { resolveCombatDuelTurn(a.id); });
          choicesBox.appendChild(b);
        })(acts[i]);
      }
    }
    announce(note + " | " + combatDuel.botIntentText, "assertive", { force: true });
    if (qHeading && typeof qHeading.focus === "function") { try { qHeading.focus(); } catch (_) {} }
  }

  function renderCombatDuelFinish(endText) {
    if (typeof document === "undefined") return;
    var playBox = document.getElementById("bot-arena-play");
    var resultBox = document.getElementById("bot-arena-result");
    if (playBox) { playBox.hidden = true; playBox.classList.add("hidden"); playBox.setAttribute("aria-hidden", "true"); }
    if (resultBox) { resultBox.hidden = false; resultBox.classList.remove("hidden"); resultBox.setAttribute("aria-hidden", "false"); }
    var resultTextEl = document.getElementById("bot-arena-result-text");
    if (resultTextEl) resultTextEl.textContent = endText;
    announce(endText, "assertive", { force: true });
    var h = document.getElementById("bot-arena-result-heading");
    if (h && typeof h.focus === "function") { try { h.focus(); } catch (_) {} }
  }

  var api = {
    version: BOT_VERSION,
    STORAGE_KEY: BOT_STATS_KEY,
    BOT_PROFILES: BOT_PROFILES,
    BOT_DIFFICULTIES: BOT_DIFFICULTIES,
    QUIZ_BANK: QUIZ_BANK,
    chooseWarMove: chooseWarMove,
    simulateBotQuizAnswer: simulateBotQuizAnswer,
    ARENA_WEAPONS: ARENA_WEAPONS,
    startArenaMatch: startArenaMatch,
    startCombatDuel: startCombatDuel,
    resolveCombatDuelTurn: resolveCombatDuelTurn,
    openBotArenaScreen: openBotArenaScreen,
    isMatchActive: function () { return !!(arenaState.active || combatDuel.active); },
    abortMatch: function () { clearArenaTimers(); arenaState.active = false; combatDuel.active = false; }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryBotAI = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
