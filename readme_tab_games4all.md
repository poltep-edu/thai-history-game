# THAI HISTORY – LIFE THROUGH TIME (v30.0.0 | Public Version 1.0)

คู่มือสถาปัตยกรรม ความปลอดภัย การประหยัดโควตา และการทดสอบสำหรับผู้ดูแลโครงการและคณะกรรมการตรวจรับ (TAB Games for All / 1414Plus)

## 1. ขอบเขตเวอร์ชันและสถาปัตยกรรมปัจจุบัน (v30.0.0)

- Public Version: `1.0` (คงไว้จนกว่า TAB Games for All จะอนุมัติ)
- Development Version: `v30.0.0` (`CACHE_VERSION = CACHE_PREFIX + "v30.0.0"` ใน `sw.js`)
- สถาปัตยกรรม: Static Web App ล้วนสำหรับ GitHub Pages (HTML, CSS, Vanilla JavaScript จำนวน 40 โมดูลที่โหลดจาก `index.html`) + Firebase Realtime Database บนแผน **Spark ฟรี 0 บาท**
- ไม่มี `server.js`, ไม่มี Express, ไม่ใช้ Cloud Functions และไม่ผูกบัตรเครดิต (Spark free tier: รองรับสูงสุด 100 การเชื่อมต่อพร้อมกัน, พื้นที่เก็บข้อมูล 1 GB และปริมาณดาวน์โหลด 10 GB ต่อเดือน)
- ไฟล์เสียงต้นฉบับครบถ้วน: `sounds/real/` (46 ไฟล์) และ `sounds/npc/` (16 ไฟล์)
- ระบบควบคุม: ปุ่มเดินใช้ลูกศร (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) เท่านั้น ส่วน `W` ดูคนออนไลน์, `A` โจมตี/โต้ตอบไว, `S` สแกนรอบตัว, `D` เปิดกระเป๋าไอเทม
- สถานะการเชื่อมต่อ TAB 1414Plus / Games for All: ฟังก์ชัน `window.onGames4AllJoinRoom`, `window.onGames4AllRoomEvent`, `window.onGames4AllSendChat` ยังอยู่ในสถานะ **`experimentalCallback: true`** ยังไม่ใช่การเชื่อมต่อ Production API ของ TAB 1414Plus จนกว่าจะมี Integration Contract และผลทดสอบจากระบบปลายทางจริง

## 2. ความปลอดภัยบัญชีผู้ใช้ ระบบเซฟ และ Firebase Rules (`firebase_rules_v15_8.json`)

- **บัญชีหลักสำหรับซิงก์ข้ามเครื่อง**: ใช้ **Google Sign-In** หรือ **อีเมล/รหัสผ่าน (Firebase Auth)** เก็บเซฟส่วนตัวผูกกับ UID ที่ `player_saves/$uid`
- **ป้องกันการเขียนเซฟทับข้ามเครื่อง (Concurrent Save Protection)**: กฎ `firebase_rules_v15_8.json` ที่ `player_saves/$uid` บังคับเลข `revision` ต้องเพิ่มขึ้นอย่างเคร่งครัด (`newData.child('revision').val() > data.child('revision').val()`) ร่วมกับระบบ Compare-and-Swap (`fbConditionalUpdate` ผ่าน ETag / `If-Match`) ใน `game_online_account.js` หากพบความขัดแย้งระบบจะสำรองเซฟลงในเครื่อง (`saveRollingBackup()`) และแจ้งเตือนผู้เล่นทันที
- **สถานะระบบชื่อ+PIN**: ระบบชื่อผู้ใช้ + รหัส PIN (`player_accounts/$acctKey`) เป็น **บัญชีสำรองผูกอุปกรณ์/UID เดิมเท่านั้น** ไม่รับรองการย้ายข้ามเครื่องหาก UID เปลี่ยน และไม่ใช้เป็นหลักฐานยืนยันการแก้ไขเหรียญหรือธุรกรรมสำคัญ ทั้งนี้กฎ `player_accounts/$acctKey` ล็อกการอ่านและเขียนไว้เฉพาะเจ้าของ (`ownerUid === auth.uid`) หรือผู้ดูแลสูงสุด เพื่อไม่ให้ผู้อื่นอ่าน `pinHash`
- **ปิดช่องโหว่กล่องข้อความเสกเหรียญ (`player_inbox`)**: กฎ `firebase_rules_v15_8.json` ที่ `player_inbox/$targetKey/$giftId` อนุญาตเฉพาะชนิดข้อความสังคมใน Allowlist (`greeting`, `friend_invite`, `party_invite`, `meet_invite`) ปฏิเสธฟิลด์ `gold` (`!newData.hasChild('gold')`) และจำกัดความยาวข้อความไม่เกิน 240 ตัวอักษร ส่วนฝั่งไคลเอนต์ใน `game_audio_mmo_engine.js` และ `game_online_account.js` พักการโอนเหรียญข้ามผู้เล่นไว้ชั่วคราวจนกว่าจะมี Server-authoritative backend

## 3. ระบบ Presence แบบ Multi-Tab และประหยัดโควตา Spark (`presence/$uid/$connectionId`)

- รวมศูนย์ระบบ Presence ไว้ที่เดียวใน `game_platform_compat.js` (`window.ThaiHistoryWorldState.presence` / `window.ThaiHistoryPresenceManager`) โดย `game_audio_mmo_engine.js`, `game_online.js`, `game_living_world.js` และ `game_online_rpg_world.js` ใช้ร่วมกันโดยไม่สร้าง Listener ซ้ำซ้อน
- โครงสร้างข้อมูลใหม่ `presence/$uid/$connectionId`:
  - แต่ละแท็บสร้าง `connectionId` เฉพาะด้วย `crypto.getRandomValues()`
  - เชื่อม `/.info/connected` ร่วมกับ `ServerValue.TIMESTAMP` และผูก `onDisconnect().remove()` เฉพาะ `presence/$uid/$connectionId` ของแท็บนั้น (ปิด 1 แท็บไม่ทำให้แท็บอื่นของ UID เดียวกันหลุดสถานะออนไลน์)
  - ฝั่งรับฟังใช้ `child_added`, `child_changed`, `child_removed` แทนการฟัง `on("value")` ทั้งโหนด `/presence` เพื่อประหยัดแบนด์วิดท์บนแผน Spark ฟรี
  - รวมรายชื่อผู้เล่นออนไลน์ตาม `uid` (ถือว่าออนไลน์เมื่อมีอย่างน้อย 1 connection อัปเดตภายใน 90 วินาที) และเคารพสถานะ `locationHidden: true` ทุกหน้าจอ (กฎบังคับ `eraId`, `cityId`, `roomId` เป็น `'hidden'` และ `x=0, y=0`)
  - เมื่อการเชื่อมต่อหลุดชั่วคราว จะประกาศสถานะ `กำลังเชื่อมต่อใหม่ (Reconnecting)` ผ่าน `aria-live="polite"` และยกเลิก Listener/Timer ทั้งหมดทันทีเมื่อออกจากระบบ

## 4. ระบบแชต ป้องกันสแปม ปาร์ตี้ และ Mute/Block

- **Server-enforced Chat Rate Limit**: กฎ `firebase_rules_v15_8.json` ผูกเงื่อนไข `chat_rate_limit/$uid` (1 ข้อความต่อ 2 วินาที) เข้ากับ `chat_channels`, `free_table` และ `parties/$partyId/chat` ฝั่งไคลเอนต์ส่งอัปเดต `chat_rate_limit/$uid` พร้อม `ServerValue.TIMESTAMP`
- **จำกัดการอ่านแชต**: ทุกช่องแชตดึงเฉพาะ 50 ข้อความล่าสุด (`limitToLast(50)`) พร้อม `.indexOn: ["ts"]`
- **Mute/Block สม่ำเสมอ**: ฟังก์ชัน `isPlayerMuted(alias, uid)` กรองทั้งชื่อและ UID ครอบคลุมทุกช่องแชต (โลก, เมือง, ปาร์ตี้, กระซิบ/โต๊ะเสรี) รวมถึงคำเชิญและ `friend_requests`
- **ปาร์ตี้และรหัส 128 บิต**: `make35CharCode()` ใช้ `crypto.getRandomValues()` สร้างรหัสตามรูปแบบ `^GRP_GRP[0-9A-F]{32}$` บันทึก `public_rooms` และ `parties` แบบ Atomic Multi-Location Update พร้อม `onDisconnect().remove()` ทั้งสองโหนด และแจ้งเตือนสมาชิกอัตโนมัติหากหัวหน้าปาร์ตี้หลุดการเชื่อมต่อหรือยุบห้องเพื่อไม่ให้สมาชิกค้างในห้องผี

## 5. โหมดฝึกซ้อม (Practice Mode) และข้อจำกัดที่เปิดเผยอย่างตรงไปตรงมา

- **กระดานอันดับ (Leaderboard)**, **บอสโลก (World Boss)**, **ลานประลอง PvP** และตลาดกลาง ระบุอย่างชัดเจนว่าเป็น **โหมดฝึกซ้อม (Practice Mode)** เนื่องจากรันบน Static Web App + Firebase Spark ฟรีโดยไม่มี Dedicated Game Server สำหรับตรวจความถูกต้องของคะแนนและธุรกรรมแบบ Server-authoritative
- **มาตรฐานการเข้าถึง (Accessibility)**: ออกแบบตามแนวทาง **WCAG 2.2 ระดับ AA** มีระบบประกาศกลาง (`window.ThaiHistoryAnnouncer`) ครบ 4 ระดับ (`polite`, `assertive`, `result`, `modal`) โดยยัง **อยู่ระหว่างการทดสอบยืนยันบนอุปกรณ์จริง** (iOS VoiceOver, Android TalkBack, Windows NVDA) ก่อนเผยแพร่สาธารณะ

## 6. ชุดทดสอบอัตโนมัติและ GitHub Actions CI

- **GitHub Actions CI** (`.github/workflows/ci.yml`): รันอัตโนมัติทุก `push` และ `pull_request` บน `main` (แยกจาก GitHub Pages Deploy และไม่แตะฐานข้อมูล Production) ประกอบด้วย:
  1. ตรวจสอบไวยากรณ์ JS ทุกไฟล์ (`npm run lint`)
  2. รันชุดตรวจสอบ Smoke Test และ Runtime VM (`node smoke_check.mjs`)
  3. ติดตั้ง Java 17 และรัน `npm run test:rules` ทดสอบ `firebase_rules_v15_8.json` บน Firebase Local Emulator Suite
- **วิธีรันในเครื่องพัฒนา** (ต้องมี Node.js 20+ และ Java 17+ สำหรับ Rules Emulator):
```bash
npm run lint
node smoke_check.mjs
npm run test:rules
```
- **หมายเหตุสำคัญหลังอัปเดตกฎ**: ทุกครั้งที่แก้ไข `firebase_rules_v15_8.json` ต้องนำไฟล์ไป **Publish** ใน Firebase Console (Realtime Database -> Rules) เพื่อให้กฎมีผลจริงบนเซิร์ฟเวอร์
