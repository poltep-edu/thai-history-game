# THAI HISTORY – LIFE THROUGH TIME (Development Version 15.0 | Public Version 1.0)

คู่มือสถาปัตยกรรม ความปลอดภัย การย้ายข้อมูล และการทดสอบสำหรับผู้ดูแลโครงการและคณะกรรมการตรวจรับ (TAB Games for All / 1414Plus)

## 1. ขอบเขตเวอร์ชันและข้อจำกัดของแพลตฟอร์ม

- Public Version: `1.0` (คงไว้จนกว่า TAB Games for All จะอนุมัติ)
- Development Version: `15.0`
- สถาปัตยกรรม: GitHub Pages + Vanilla JavaScript (20 โมดูล) + Firebase Realtime Database บนแผน **Spark ฟรีเท่านั้น** (ไม่ใช้ Blaze, ไม่ผูกบัตรเครดิต, ไม่ใช้ Cloud Functions)
- สถานะการเชื่อมต่อ TAB 1414Plus / Games for All: ฟังก์ชัน `window.onGames4AllJoinRoom`, `window.onGames4AllRoomEvent`, `window.onGames4AllSendChat` ยังอยู่ในสถานะ **`experimentalCallback: true`** ยังไม่ใช่การเชื่อมต่อ Production API ของ TAB 1414Plus จนกว่าจะมี Integration Contract และผลทดสอบจากระบบปลายทางจริง

## 2. ระบบห้องกลุ่มและรหัสเชิญ 128 บิต (v14.11)

- รูปแบบรหัสเชิญใหม่: สร้างด้วย Web Crypto API (`crypto.getRandomValues(new Uint8Array(16))`) เป็นรูปแบบ `GRP` ตามด้วยเลขฐานสิบหกตัวพิมพ์ใหญ่ 32 ตัวอักษร รวมความยาว **35 ตัวอักษร** (ความสุ่มจริง 128 บิต) และใช้คีย์ใน Firebase เป็น `GRP_<code >` ความยาว **39 ตัวอักษร** (`^GRP_GRP[0-9A-F]{32}$`)
- กฎความปลอดภัย (`firebase_rules_v14_11.json`):
  - ปิดการอ่านระดับ `duels` (`.read: false`)
  - การอ่านห้องส่วนตัวเปิดให้เฉพาะผู้ถือรหัสเชิญ 128 บิตความยาว 39 ตัวอักษร หรือหัวหน้าห้อง (`hostUid`) หรือสมาชิกเดิมที่อยู่ในโหนด `members`
  - การสร้างห้องใหม่ตรวจว่ารหัสใน Path (`$code`) ตรงกับ `'GRP_' + newData.child('code').val()` เพื่อป้องกันการสร้างห้องด้วย Path ปลอม
- นโยบาย Bearer Token: ภายใต้แผน Firebase Spark ฟรี ผู้ใดก็ตามที่ถือรหัสเชิญ 35 ตัวอักษรและผ่าน Anonymous Auth สามารถเข้าถึงห้องได้ หากต้องการเพิกถอนสิทธิ์การเข้าถึงห้องอย่างสมบูรณ์ ให้หัวหน้าห้องสร้างห้องใหม่และแจกจ่ายรหัสเชิญใหม่
- แผนรองรับข้อมูลห้องเก่า (Migration Plan จาก v14.10):
  - ไม่ลบข้อมูลห้องรุ่นเดิมในฐานข้อมูล Production โดยอัตโนมัติ
  - หัวหน้าห้องและสมาชิกเดิมที่มี UID อยู่ใน `members` ของห้องรุ่นเดิมยังเข้าอ่านห้องเดิมได้
  - รหัสห้องรุ่นเดิมที่มีความยาวสั้นกว่า 35 ตัวอักษร (เช่น รหัส 6 ตัวอักษรหรือ 12 ตัวอักษร) ไม่สามารถเปิดให้ผู้ใช้ใหม่ที่ไม่ได้เป็นสมาชิกเดิมเข้าอ่านห้องส่วนตัวได้อีกต่อไป หากต้องการชวนสมาชิกใหม่ให้สร้างห้องใหม่ในรุ่น 14.11
- การคัดลอกรหัสสำหรับผู้ใช้โปรแกรมอ่านหน้าจอ: ปุ่มคัดลอกคำเชิญจะคัดลอกรหัส 35 ตัวอักษรลงคลิปบอร์ดและประกาศสรุปสั้น ๆ แทนการอ่านอักขระทีละตัว

## 3. สิทธิ์ผู้สังเกตการณ์ (Spectator), หัวหน้าห้อง (Host) และการออกจากห้อง

- โหนด `duels/$code/spectators/$uid` ควบคุมสิทธิ์ได้เฉพาะหัวหน้าห้อง (`hostUid`) หรือผู้ดูแลระบบ
- หัวหน้าห้องมีปุ่มจัดการสมาชิกในหน้าห้องกลุ่มจริง ได้แก่ `กำหนดเป็นผู้สังเกตการณ์`, `ยกเลิกผู้สังเกตการณ์` และ `นำออกจากห้อง`
- ทั้งการเข้าห้องปกติ (`joinGroupRoomByCode`) และ Experimental Callback (`onGames4AllJoinRoom`) จะตรวจ `room.spectators[uid]` และ `room.members[uid].spectator` ก่อนเขียนข้อมูลสมาชิกเสมอ
- ป้ายหัวหน้าห้องในหน้าเว็บคำนวณจาก `room.hostUid === memberUid` เท่านั้น ไม่เชื่อค่า `isHost` ที่สมาชิกเขียนเอง และ Firebase Rules ป้องกันไม่ให้สมาชิกทั่วไปเขียน `isHost: true`
- `toggleGroupReady()` ใช้ `PATCH` แก้เฉพาะฟิลด์ `ready` เพื่อรักษาฟิลด์ `spectator`, `role`, `uid`, `joinedAt`, `active` และซ่อน/ปิดปุ่มพร้อมเล่นสำหรับผู้สังเกตการณ์
- `leaveGroupRoom()` หยุดการเชื่อมต่อ Realtime Sync (`EventSource` ทั้งห้องและแชท รวมถึงตัวจับเวลา) และส่ง `PATCH` บันทึก `active: false, ready: false, leftAt` ลง Firebase โดยไม่ลบรายการสมาชิก เพื่อป้องกันผู้สังเกตการณ์ลบตัวเองแล้วกลับเข้ามาใหม่เป็นสมาชิกปกติ
- Firebase Rules ที่ `duels/$code/coop/votes/$uid` บังคับว่าผู้โหวตต้องเป็นสมาชิกที่ `active !== false` และไม่ได้เป็น `spectator` ทั้งใน `members/$uid` และ `spectators/$uid`

## 4. โพลล์สด (Live Poll) การย้ายข้อมูลและความเป็นส่วนตัว

- โครงสร้างรอบใหม่: `live_poll/rounds/$pollId/votes/$uid` โดยจำกัดสิทธิ์โหวต 1 ครั้งต่อ 1 Anonymous UID ต่อรอบ และบังคับว่า `$pollId` ต้องเป็น `round_1` หรือตรงกับ `live_poll/active_poll_id` ที่ผู้ดูแลกำหนดเท่านั้น (ป้องกันการสร้าง `$pollId` ปลอมไม่จำกัด)
- การย้ายข้อมูลรุ่นเดิม (v14.9 -> v14.11): ในรอบ `round_1` ฟังก์ชัน `mergeLivePollVotes()` จะรวมคะแนนเก่าจาก `live_poll/votes` กับคะแนนใหม่ใน `live_poll/rounds/round_1/votes` โดยใช้ UID เป็นตัวคัดซ้ำ (หาก UID เดียวกันมีข้อมูลทั้งสองที่ จะยึดคะแนนใน `rounds/round_1` เป็นหลัก) ทำให้คะแนนเก่าไม่สูญหายและไม่นับซ้ำ ส่วนรอบใหม่ (`round_2` เป็นต้นไป) จะนับเฉพาะข้อมูลของรอบนั้น
- ความเป็นส่วนตัว: เปลี่ยน `live_poll/.read` เป็น `auth != null` (ปิดการอ่านจากผู้ไม่ลงชื่อเข้าใช้) อย่างไรก็ตามต้องระบุตามข้อเท็จจริงว่า Anonymous UID เป็นรหัสนามแฝงแบบคงที่ (Persistent Pseudonymous Identifier) ซึ่งผู้เล่นที่ลงชื่อเข้าใช้รายอื่นสามารถอ่านคู่ UID กับตัวเลือกโหวตได้ จึงไม่ใช่ข้อมูลลับส่วนบุคคล และไม่มีการเก็บอีเมลหรือชื่อจริงในโหนดโหวต

## 5. ความถูกต้องของสถิติชุมชนและสำนัก (ETag / If-Match)

- `incrementCommunityStat()`, `joinGuildAndContribute()` และ `choice_stats` ใช้คำขอแบบมีเงื่อนไข (`X-Firebase-ETag: true` ร่วมกับ `If-Match`) และลองใหม่อัตโนมัติสูงสุด 5 ครั้งเมื่อเกิด `HTTP 412` เพื่อลดปัญหาการเขียนทับเมื่อมีผู้เล่นหลายคนอัปเดตพร้อมกัน
- `joinGuildAndContribute()` บันทึกสิทธิ์บริจาคต้อนรับแบบสร้างครั้งเดียวที่ `guild_contributions/$gid/$uid` (`!data.exists()`) ร่วมกับกฎจำกัดการเพิ่มคะแนนใน `guilds/$gid` ไม่เกิน +50 ต่อครั้ง
- ข้อจำกัดที่ต้องเปิดเผยตรงไปตรงมา: ETag แก้ปัญหาการแข่งขันของคำขอ (Concurrent Overwrite) เท่านั้น ไม่ได้ยืนยันความถูกต้องของคะแนนจากฝั่งเซิร์ฟเวอร์ และ Anonymous UID 1 บัญชีไม่เท่ากับ 1 คนจริง (ผู้ใช้ล้างข้อมูลเบราว์เซอร์เพื่อสร้างบัญชีใหม่ได้) คะแนนสำนัก โพลล์ และสถิติตัวเลือกจึงเป็น **สถิติฝึกซ้อมชุมชนที่ผู้เล่นส่งเอง (Community Practice Statistic)** ไม่ใช่คะแนนสอบรับรอง

## 6. แชทกลุ่มและเหตุการณ์ Games4All (duels_chat & Event Whitelist)

- แยกแชทกลุ่มรุ่นใหม่ไปที่โหนด `duels_chat/$code/$msgId` พร้อม `.indexOn: ["ts"]` และดึงเฉพาะ 50 ข้อความล่าสุดด้วย `orderBy="ts"&limitToLast=50` ทำให้การอัปเดตสมาชิกหรือภารกิจร่วมมือไม่ต้องดาวน์โหลดประวัติแชททั้งหมดซ้ำทุกครั้ง (ยังคงอ่าน `room.chat_stream` รุ่น v14.10 แบบอ่านอย่างเดียวโดยไม่ลบข้อมูลเก่า)
- แนวทางจัดการหรือเก็บถาวรข้อมูลเก่าโดยไม่ใช้ Cloud Functions: ผู้ดูแลระบบสามารถส่งออก JSON จาก Firebase Console (`duels_chat`) เพื่อสำรองข้อมูลเป็นระยะก่อนล้างห้องที่หมดอายุแล้วด้วยสิทธิ์ Admin UID
- `onGames4AllRoomEvent()` และกฎ `duels/$code/events/$evId` อนุญาตเฉพาะชนิดเหตุการณ์ใน Whitelist (`sync_ping`, `ready_ack`, `stage_hint`, `cheer`) กำหนด `uid`, `sender`, `ts` จากฝั่งระบบที่เชื่อถือได้ ตรวจขนาดฟิลด์ และปฏิเสธฟิลด์นอก Schema (`$other: false`)

## 7. สถาปัตยกรรมระบบประกาศข้อความกลาง (Central Announcement Dispatcher)

- ระบบประกาศข้อความใช้ตัวจัดการกลาง `window.ThaiHistoryAnnouncer` (ร่วมกับ `window.announce` ใน `game_engine.js` และ `window.ThaiHistoryUIShell` ใน `game_ui_shell.js`) โดยไม่สร้าง Live Region ซ้ำซ้อน (`#th-ui-shell-live` ถูกนำออกแล้ว)
- คงการแบ่งระดับความสำคัญครบ 4 ช่องทางตามการใช้งานจริง ได้แก่:
  - `polite` (`#sr-live`) สำหรับข้อมูลทั่วไปและสถานะที่ไม่เร่งด่วน
  - `assertive` (`#sr-live-assertive` / `#sr-live-assertive-b`) สำหรับคำเตือนและสถานะเร่งด่วน
  - `result` (`#sr-live-result`) สำหรับผลลัพธ์การตอบคำถามและคะแนนพร้อมระบบล็อกป้องกันข้อความทั่วไปมากลบ
  - `modal` (`#th-dialog-live`) สำหรับข้อความขณะเปิดหน้าต่างโต้ตอบ
- ทุกโมดูล (`game_online.js`, `game_social5.js`, `game_thai_lang.js`, `game_story_npc.js`, `game_detective_sources.js`, `game_soundscapes.js`) เรียกผ่านตัวจัดการกลาง พร้อมประวัติฟังซ้ำ (`Alt+R` / `Alt+Shift+R`) และการย้ายโฟกัสหลัง Join/Leave Room และเมื่อเกิด Error

## 8. วิธีรันชุดทดสอบ (Smoke Test, Offline Test และ Firebase Rules Emulator)

### 8.1 Smoke Test และ Node VM Unit Tests
```bash
node smoke_check.mjs
```
ตรวจสอบความสอดคล้องของเวอร์ชัน 14.11, ID ไม่ซ้ำ, การจำลอง Service Worker (`cache.addAll` ผ่าน Fetch Mock, โหมดออฟไลน์ครบ 15 ไฟล์บังคับรวม `./`, `503 JSON` สำหรับไฟล์ JSON), รหัสเชิญ 128 บิต, สิทธิ์ผู้สังเกตการณ์, `toggleGroupReady`, `leaveGroupRoom`, `mergeLivePollVotes`, ETag/412 Retry, Event Whitelist และตัวตรวจภารกิจ 50 นาทีแบบเข้มงวด

### 8.2 Firebase Realtime Database Rules Emulator Test Suite
ต้องติดตั้ง Node.js 18+, Java 17+ และแพ็กเกจทดสอบก่อนรันในเครื่อง (ไม่เขียนข้อมูลลง Production):
```bash
npm install
npx firebase emulators:exec --only database --project demo-thai-history-game "node rules_emulator_test.mjs"
```

## 9. รายการตรวจการเข้าถึงด้วยตนเองบนอุปกรณ์จริง (Manual Accessibility Test Checklist)

การผ่าน Smoke Test และ Rules Emulator **ไม่ถือว่าเป็นการผ่านการทดสอบโปรแกรมอ่านหน้าจอบนอุปกรณ์จริง** ต้องทดสอบด้วยตนเองก่อนเผยแพร่สาธารณะ:

- iOS / iPadOS VoiceOver (Safari): ตรวจลำดับปัดหน้าแรก (`#screen-start`), การเข้า-ออกห้องกลุ่ม, ปุ่มคัดลอกรหัสเชิญ 128 บิต (ไม่อ่านอักขระ 35 ตัวทีละตัว), ปุ่มจัดการผู้สังเกตการณ์ของหัวหน้าห้อง, การโหวต Co-op และคีย์ลัด/หน้าต่างโต้ตอบ
- Android TalkBack (Chrome): ตรวจ Explore by Touch, การประกาศ Live Region ทั้ง 4 ช่องทางไม่พูดซ้ำหรือกลบกัน, การสลับโหมดออฟไลน์ และเสียงบรรยากาศ
- Windows NVDA (Firefox / Chrome): ตรวจคีย์ลัด `Alt+W`, `Alt+R`, `Alt+S`, `Alt+H`, `Escape`, ลำดับโฟกัสหลัง Join/Leave Room และการเล่นร่วมกันระหว่างผู้เล่นตาบอดกับผู้เล่นตาดี


## อัปเดตเวอร์ชัน 14.13 ถึง 14.14

- รุ่น 14.13: ปรับโครงสร้างเมนูหลักเป็น 7 หัวข้อแบบไม่ซ้อนทับ ลบข้อความ CSS ที่รบกวนโปรแกรมอ่านหน้าจอ เพิ่ม `game_nav_menu.js` สำหรับปุ่มย้อนกลับและการคืนโฟกัส พร้อมระบบป้องกันการเขียนทับเซฟเดิม
- รุ่น 14.14: เพิ่ม 2 โมดูลใหม่แยกอิสระ ได้แก่ `game_bot_ai.js` (บอทคู่แข่ง 4 บุคลิก 3 ระดับความยาก สำหรับดวล 1 ต่อ 1 และห้องกลุ่มจำลองเมื่อไม่มีเพื่อนออนไลน์) และ `game_war_strategy.js` (ยุทธศาสตร์สงครามประวัติศาสตร์แบบผลัดตา 14 สมรภูมิตั้งแต่สมัยสุโขทัยถึง พ.ศ. 2569 ครบ 5 ช่วง พร้อมเมือง อาวุธ สัตว์พาหนะ และยานพาหนะประจำยุค) โดยคงแผนฟรี Firebase Spark, กฎความปลอดภัยเดิม และ `publicVersion: "1.0"` ไว้ทั้งหมด
- รุ่น 14.15: ยกระดับความมันและความตื่นเต้นของโหมดต่อสู้และสงคราม เพิ่มระบบเสียงเอฟเฟกต์สงครามแบบสเตอริโอ (`game_war_combat_sfx.js`), ระบบเลือกอาวุธและพาหนะศึกจริงตามยุค, เกจท่าไม้ตาย, การอ่านท่าบอสแล้วกดยกโล่สวนกลับติดคริติคอล, เหตุการณ์พลิกเกมกลางสนามรบ, ระบบสะสมยศแม่ทัพ และโหมดประลองยุทธ์ดวลอาวุธ 1 ต่อ 1 กับบอท
- รุ่น 15.0: เพิ่ม `game_smart_ai.js` (AI อัจฉริยะเรียนรู้สไตล์การต่อสู้ของผู้เล่นเพื่อแก้ทางจริง + ที่ปรึกษา AI ในเกมแบบออฟไลน์ฟรีและรองรับคีย์ส่วนตัวแบบไม่ฝังในโค้ด) และ `game_farming_sim.js` (ระบบเกษตรกรรมและเพาะปลูกสมจริง 4 แปลง ซื้อเมล็ดพันธุ์ 6 ชนิด เช็กความหิวน้ำ รดน้ำ ใส่ปุ๋ย ถอนหญ้า ไล่แมลง สภาพอากาศ และเก็บเกี่ยวขายตามเกรด)


## v15.0 Live Online Village Square & Presence System (Spark Free Plan)
- Added `game_online_village.js` (Module #21): real-time join/leave sound and screen-reader announcements, live online friends roster with current activity, 1-tap cheers, global Village Square chat with 6 blind-friendly quick phrases, community co-op goal, and Alt+L / Alt+V shortcuts.
- 100% compatible with Firebase RTDB Rules v14.11 on the free Spark plan (0 THB cost, zero Rules changes required).


## อัปเดตเวอร์ชัน 15.0 (โลกออนไลน์ 100% บน Firebase ฟรี)
- เพิ่มบัญชีออนไลน์ 100% (`game_online_account.js`, คีย์ลัด Alt+A) ผูกชื่อบัญชีและรหัส PIN เข้ารหัส ซิงก์เซฟข้ามเครื่องอัตโนมัติพร้อมกล่องของขวัญออนไลน์
- เพิ่มโลกออนไลน์ 100% (`game_online_world.js`, คีย์ลัด Alt+W): บอสโลกช่วยกันตีทั้งเซิร์ฟเวอร์ 4 ตัว ตลาดกลางซื้อขายสินค้าพื้นบ้าน ส่งเบี้ยทองให้เพื่อน และลานดวลสด PvP ระหว่างผู้เล่นจริง
- เพิ่มกฎความปลอดภัย `firebase_rules_v15_0.json` (คงโครงสร้างเดิมครบ 23 โหนด + เพิ่ม 5 โหนดใหม่สำหรับ v15.0)
