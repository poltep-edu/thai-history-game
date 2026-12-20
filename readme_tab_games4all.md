# THAI HISTORY – LIFE THROUGH TIME

เวอร์ชันเผยแพร่สาธารณะ: 1.0 (รุ่นทดสอบพัฒนา: 14.3)
เว็บไซต์ทดสอบจริง: https://poltep-edu.github.io/thai-history-game/

## 1. ภาพรวมโครงการ

เกมจำลองชีวิตและเรียนรู้ประวัติศาสตร์ไทยตั้งแต่ยุคสุโขทัยถึง พ.ศ. 2569 ออกแบบด้วยหลัก Accessibility First และ Blind User First เพื่อให้ผู้พิการทางสายตา (VoiceOver บน iOS/macOS, TalkBack บน Android, NVDA บน Windows) และผู้เล่นทั่วไปสามารถเล่นร่วมกันได้อย่างเท่าเทียม

## 2. โครงสร้างไฟล์ทั้งหมด (10 ไฟล์หลักที่ต้องอยู่บนโฮสติ้ง)

 1. `index.html` โครงสร้างหน้าเว็บ สไตล์ และหน้าจอทั้งหมด (ล็อกเวอร์ชัน 1.0 รุ่นทดสอบ 14.3)

 2. `game_audio.js` ระบบเสียงสังเคราะห์ Web Audio, Master/Music Gain, Audio Ducking และเสียงบอกทิศทาง

 3. `game_data.js` ฐานข้อมูล 12 ยุคสมัยและเหตุการณ์ประวัติศาสตร์หลัก

 4. `game_content_lore.js` ข้อมูลเนื้อเรื่อง คู่มือครู 50 นาที และหลักฐานอ้างอิง

 5. `game_content_world.js` ข้อมูลแผนที่ 4 ภูมิภาคและโลกจำลอง

 6. `game_engine.js` กลไกเกมหลัก 16 อาชีพ 6 วิกฤตการณ์ ระบบกู้คืนจุดเล่น ประวัติคำประกาศ Alt+R และ Central Save Manager

 7. `game_online.js` ระบบออนไลน์ Firebase (ห้องกลุ่ม, Live Quiz แยกเฉลย, Cloud Save 12 ตัวอักษรและตัวเลข (ขึ้นต้นด้วย TH), โพลล์, สถิติชุมชน)

 8. `game_social5.js` โมดูลบูรณาการสังคมศึกษา 5 สาระ (เชื่อมระบบประกาศส่วนกลางแล้ว)

 9. `game_thai_lang.js` โมดูลบูรณาการภาษาไทยและวรรณคดีประวัติศาสตร์

10. `game_story_npc.js` ระบบ NPC 4 ภูมิภาคและบันทึกความทรงจำ

## 3. ความปลอดภัยและการตั้งค่า Firebase Realtime Database

* ใช้ไฟล์กฎความปลอดภัย `firebase_rules_v14_2.json` บน Firebase Console (Realtime Database -> Rules -> Publish)

* เปิด Firebase Anonymous Sign-In พร้อม Auto clean-up (30 วัน) และเพิ่มโดเมน `poltep-edu.github.io` ใน Authorized Domains

* `platform_meta` ไม่อนุญาตให้เก็บฟิลด์ `auth` หรือ Admin Key

* `duels` ปิดการอ่านสาธารณะที่โหนดแม่ แยกบัญชีรายชื่อห้องสาธารณะไว้ที่ `public_rooms` และจำกัดแชทกับภารกิจร่วมมือเฉพาะสมาชิกที่มี `auth.uid` ตรงกัน

* `live_quiz/rooms` ไม่เก็บเฉลย `correctIndex` แบบข้อความเปลือย (เก็บเฉลยแยกไว้ที่ `live_quiz_keys` เฉพาะเจ้าของห้อง)

* `cloud_saves` ใช้รหัสสุ่มเชิงวิทยาการรหัสลับ 12 ตัวอักษรและตัวเลข (ขึ้นต้นด้วย TH) และตรวจ `ownerUid === auth.uid` ก่อนบันทึก

* ระบบสถิติ GoatCounter ปิดเป็นค่าเริ่มต้นตามหลัก PDPA

## 4. สถานะการเชื่อมต่อ Games for All (1414Plus / สมาคมคนตาบอดแห่งประเทศไทย)

ภายใน `game_engine.js` มีตัวเชื่อมภายในชื่อ `window.GamesForAllAdapter` เตรียม Callback พื้นฐานไว้แล้ว (เช่น `onGameStart`, `onScoreUpdate`, `onGameComplete`, `joinOnlineRoom`, `sendChatMessage`, `saveCloudSave`) ทั้งนี้เป็นการเตรียมจุดเชื่อมต่อฝั่งหน้าเกม ยังไม่ได้เชื่อมต่อ API ฝั่งเซิร์ฟเวอร์จริงของสมาคมฯ จนกว่าจะตกลงเอกสารสัญญาการเชื่อมต่อข้อมูล (Integration Contract) ร่วมกับทีมพัฒนา 1414Plus

## หมายเหตุชื่อไฟล์บน GitHub และขอบเขตความปลอดภัย (Spark vs Blaze)

* ชื่อไฟล์คู่มือบน GitHub repo ปัจจุบันใช้ตัวพิมพ์เล็ก `readme_tab_games4all.md` เพื่อให้ตรงกับลิงก์บนคลังโค้ด

* ระบบออนไลน์รุ่นทดสอบ 14.3 ทำงานบนแผน Firebase Spark (ฟรี) ซึ่งไม่มี Cloud Functions ดังนั้น:

  * แก้ไขได้เต็มที่แล้วบนฝั่งไคลเอนต์และ Firebase Rules ได้แก่ การลบฟิลด์ `auth` ออกจาก `admin_broadcast`, การแยก `live_quiz_keys`, การล็อก UID ใน `members/$uid` และ `toggleGroupReady`, การรวมข้อความจาก `chat_stream` แบบเรียลไทม์, การไม่กลืน error เมื่อบันทึกเฉลยห้องเรียนไม่สำเร็จ, การใช้ Web Crypto สร้างรหัส Cloud Save 12 ตัวอักษร (`TH...`) และรหัส Relic Trade 10 ตัวอักษร (`TR...`) โดยไม่มี `Math.random()` fallback, การกันโหวตซ้ำใน `live_poll/votes/$uid`, และ `.validate` ขอบเขตความยาวข้อมูลในทุกโหนดสาธารณะ

  * ข้อจำกัดที่ต้องใช้ฝั่งเซิร์ฟเวอร์ (Cloud Functions บนแผน Blaze) หากต้องการนำไปใช้แข่งขันหรือเก็บคะแนนจริงจัง ได้แก่ การตรวจเฉลย Live Quiz ฝั่งเซิร์ฟเวอร์เพื่อกันการเดาแฮชและการคำนวณคะแนนจากฝั่งผู้ใช้, การรวมยอดสถิติ `community_stats` / `choice_stats` / `live_poll` / `guilds` แบบอะตอมิกที่เชื่อถือได้ 100%, และการตรวจรหัสผ่านเข้าห้องกลุ่มส่วนตัว (`duels`) โดยไม่เปิดให้ไคลเอนต์อ่านข้อมูลห้องก่อนผ่านการตรวจสิทธิ์