# THAI HISTORY – LIFE THROUGH TIME (v30.0.0)

เกมผจญภัยเรียนรู้ประวัติศาสตร์ไทยออนไลน์ที่ออกแบบเพื่อการเข้าถึงทุกคน (Blind-First & Accessible for All) **ออกแบบตามแนวทางมาตรฐาน WCAG 2.2 ระดับ AA และอยู่ระหว่างทดสอบบนอุปกรณ์จริง** บน **VoiceOver (iOS/macOS)**, **NVDA (Windows)** และ **TalkBack (Android)**

- **Public Version:** `1.0`
- **Development Version:** `30.0.0`
- **Service Worker Cache:** `thai-history-life-through-time-v30.0.0` (Network-First)
- **นโยบายเกม:** เล่นฟรี 100% ไม่มีระบบเติมเงินและไม่มี Pay-to-Win

---

## สถาปัตยกรรม Static Web App + Firebase Spark (0 บาท)

โปรเจกต์นี้ทำงานแบบ **Static Web App ล้วน 100%** ไม่ต้องมี `server.js` หรือเซิร์ฟเวอร์ Node.js หลังบ้าน สามารถโฮสต์บน **GitHub Pages** ได้โดยตรงทันที:

- **ฝั่งหน้าเว็บ (Client):** `index.html` + โมดูล Vanilla JavaScript จำนวน 40 ไฟล์ (`game_*.js`) + `sw.js` (Network-First Service Worker) + `manifest.webmanifest`
- **ฝั่งฐานข้อมูลและการยืนยันตัวตน:** **Firebase Realtime Database + Firebase Authentication แผนฟรี Spark (0 บาท/เดือน)** ไม่ใช้ Cloud Functions และไม่ผูกบัตรเครดิต โดยมีโควตาแผนฟรีดังนี้: **จำกัด 100 การเชื่อมต่อพร้อมกัน, พื้นที่เก็บข้อมูล 1 GB และปริมาณดาวน์โหลด 10 GB ต่อเดือน**
- **สถานะระบบเศรษฐกิจข้ามผู้เล่น:** ระบบตลาดกลางออนไลน์และการโอนเหรียญ/ส่งของขวัญข้ามผู้เล่นอยู่ใน**โหมดฝึกซ้อม/รอระบบตรวจสอบธุรกรรมฝั่งเซิร์ฟเวอร์ (Server-authoritative)** โดยปิดการโอนเหรียญผ่านกล่องข้อความ (`player_inbox`) เพื่อป้องกันการปลอมแปลงเหรียญ ขณะที่ระบบเศรษฐกิจส่วนตัวในเกมทำงานตามปกติ
- **ไฟล์เสียงจริง:** เก็บไฟล์เสียงบรรยากาศ เอฟเฟกต์ และเสียงตัวละครไว้ในโฟลเดอร์ `sounds/`, `sounds/real/` และ `sounds/npc/`

---

## โครงสร้างไฟล์หลักในโปรเจกต์

### ไฟล์หลักและ PWA
- `index.html` — หน้าหลักของเกม โครงสร้าง Landmark / ARIA / Live Regions และสคริปต์ทั้งหมดในรุ่น `v30.0.0`
- `sw.js` — Service Worker รุ่น `v30.0.0` แบบ Network-First
- `manifest.webmanifest`, `icon.svg`, `robots.txt`, `sitemap.xml` — ไฟล์ PWA และ SEO

### ความปลอดภัยและระบบออนไลน์ (Firebase Spark)
- `firebase_rules_v15_8.json` — กฎความปลอดภัย Firebase Realtime Database (ล็อกสิทธิ์บัญชีผู้เล่น `player_accounts` ตาม `ownerUid === auth.uid`, แยกเซฟส่วนตัว `player_saves/$uid` สำหรับบัญชี Google และอีเมล/รหัสผ่าน, และรองรับการลบขยะอัตโนมัติใน `voice_messages` > 24 ชม. กับ `detective_rooms` > 7 วัน)
- `firebase.json` — การตั้งค่าเชื่อมไฟล์กฎและ Emulator สำหรับทดสอบในเครื่อง
- `game_online.js` — แกนเชื่อมต่อ Firebase RTDB, Auth, ห้องกลุ่ม, แชท และระบบยืนยันสิทธิ์ผู้ดูแลสูงสุด
- `game_online_account.js` — ระบบบัญชีออนไลน์ (Google, อีเมล/รหัสผ่าน, PIN) และซิงก์คลาวด์อัตโนมัติ 58 คีย์ (`Universal Online Sync Bridge`)
- `game_start_auth.js` — หน้าล็อกอินที่รองรับโปรแกรมอ่านหน้าจอ (Google, อีเมล/รหัสผ่าน, ลืมรหัสผ่าน, จำบัญชีอัตโนมัติ)
- `game_admin_dashboard.js`, `game_character_and_ops.js`, `game_staff_ranks.js` — ศูนย์ควบคุมผู้ดูแลสูงสุด, ระบบทีมงาน 5 แรงค์, กวาดขยะเซิร์ฟเวอร์ และปุ่มล้างข้อมูลชั่วคราว (`voice_messages` & `detective_rooms`) ในคลิกเดียว

### โลกประวัติศาสตร์ โหมดการเล่น และมินิเกม
- `game_engine.js`, `game_data.js`, `game_content_lore.js`, `game_content_world.js`, `game_historical_depth.js` — เนื้อเรื่องและข้อมูลประวัติศาสตร์ไทยตั้งแต่สมัยสุวรรณภูมิ สุโขทัย อยุธยา ธนบุรี รัตนโกสินทร์ ถึงยุคปัจจุบัน
- `game_living_world.js`, `game_living_survival.js`, `game_dark_horizon_systems.js`, `game_rpg_core.js`, `game_online_rpg_world.js` — แผนที่เดินสำรวจแบบเสียง 3 มิติ ระบบเอาชีวิตรอด RPG และโลกออนไลน์
- `game_homestead_farm.js`, `game_thai_fishing.js`, `game_royal_economy.js`, `game_war_strategy.js`, `game_geo_explorer.js` — บ้านและไร่นา ตกปลาไทย เศรษฐกิจหลวง ยุทธศาสตร์สงคราม และการเดินทาง 12 ประเทศ
- `game_thai_lang.js`, `game_story_npc.js`, `game_npc_wisdom.js`, `game_smart_ai.js` — ภาษาไทย บทสนทนา NPC และระบบช่วยเรียนรู้
- `game_daily_year.js`, `game_timeline_sort.js`, `game_detective.js`, `game_voice_chat.js` — มินิเกมทายปีประวัติศาสตร์ เรียงลำดับเวลา ทีมสืบคดีประวัติศาสตร์ (ลบบันทึกเก่าเกิน 7 วันอัตโนมัติ + ปุ่มลบบันทึกของฉัน) และข้อความเสียงกลุ่ม (ลบข้อความเก่าเกิน 24 ชั่วโมงอัตโนมัติ)

### เสียง การเข้าถึง และการดูแลระบบ
- `game_audio.js`, `game_real_audio.js`, `game_audio_mmo_engine.js`, `game_soundscapes.js`, `game_war_combat_sfx.js` — ระบบเสียงจริงและเสียงบรรยากาศสเตอริโอ (`sounds/real/`, `sounds/npc/`)
- `game_ui_shell.js`, `game_nav_menu.js`, `game_a11y_suite.js`, `game_platform_compat.js` — ส่วนติดต่อผู้ใช้ ออกแบบตามแนวทางมาตรฐาน WCAG 2.2 ระดับ AA และอยู่ระหว่างทดสอบบนอุปกรณ์จริง การจัดการโฟกัส และการรองรับข้ามแพลตฟอร์ม
- `game_errlog.js`, `game_auto_healer.js` — ระบบบันทึกข้อผิดพลาดเฉพาะเครื่องและซ่อมแซมข้อมูลเซฟอัตโนมัติ

### ชุดทดสอบสำหรับนักพัฒนา (รันเฉพาะตอนพัฒนา ไม่ต้องใช้บน Production)
- `smoke_check.mjs` — ชุดตรวจสอบอัตโนมัติของทุกโมดูลในรุ่น `v30.0.0`
- `rules_emulator_test.mjs` — ชุดทดสอบกฎ Firebase RTDB บน Emulator (ล็อกเฉพาะ Emulator เท่านั้น)
- `scripts/load_test_emulator.mjs` — สคริปต์จำลองผู้เล่น `10, 25, 50, 75, 100` คนบน Firebase Emulator เท่านั้น (มี Production Guard ตัดการทำงานทันทีหากตรวจพบ URL หรือโปรเจกต์ Production)
- `readme_tab_games4all.md` — บันทึกสถาปัตยกรรมและรายการตรวจการเข้าถึงเชิงลึกสำหรับ TAB Games for All / 1414Plus

---

## บันทึกการเปลี่ยนแปลงรุ่น v30.0.0 (Changelog — ชุดที่ 1, 2 และ 3)

### ชุดที่ 1 (P0 — ความปลอดภัย กฎฐานข้อมูล และความถูกต้องของเซฟกับปาร์ตี้)
- ปิดช่องโหว่บัญชีผู้เล่นและการเขียนข้อมูลข้ามสิทธิ์ใน `firebase_rules_v15_8.json` พร้อมเพิ่มการยืนยันตัวตนและป้องกันการเขียนทับข้อมูล
- อัปเกรดระบบซิงก์เซฟคลาวด์ใน `game_online_account.js` ให้ใช้ Compare-and-Swap (`ETag` / `If-Match`) ตรวจสอบเลขเวอร์ชันเซฟ (`revision`) พร้อมสำรองเซฟลงเครื่องอัตโนมัติเมื่อเกิดการชนเวอร์ชัน
- ปรับปรุงระบบปาร์ตี้และการหลุดการเชื่อมต่อใน `game_audio_mmo_engine.js` ไม่ให้ห้องปาร์ตี้ค้างเมื่อหัวหน้าปาร์ตี้หลุดการเชื่อมต่อ
- ล็อกระบบโอนเหรียญและตลาดกลางข้ามผู้เล่นไว้ในโหมดฝึกซ้อม/รอตรวจสอบฝั่งเซิร์ฟเวอร์ ป้องกันการปลอมแปลงเหรียญในแผนฟรี Spark

### ชุดที่ 2 (P1 — ระบบ Presence หลายแท็บ, กติกาการเข้าถึง และ CI อัตโนมัติ)
- รวมศูนย์ระบบ Presence ใน `game_platform_compat.js` (`ThaiHistoryPresenceManager`) ด้วยโครงสร้าง `presence/$uid/$connectionId`, `/.info/connected`, `onDisconnect().remove()`, `ServerValue.TIMESTAMP` และ `child_*` listeners เพื่อรองรับการเปิดหลายแท็บและประหยัดโควตาแผนฟรี
- ยกระดับการตรวจสอบสิทธิ์ผู้ดูแลสูงสุด (`ThaiHistoryEnsureSuperAdminSession`) และการรีเฟรชโทเคนอัตโนมัติ
- เพิ่ม Workflow GitHub Actions (`.github/workflows/ci.yml`) สำหรับตรวจ JSON Rules, JavaScript Lint, `smoke_check.mjs` และ `rules_emulator_test.mjs` บน Firebase Emulator อัตโนมัติ

### ชุดที่ 3 (P2 — Health Dashboard, การเดินทางข้ามโซน, การเข้าถึงขั้นสูง และ Load Test)
- เพิ่มแผง **สถานะสุขภาพระบบ (Super Admin Health Dashboard)** ในศูนย์ควบคุมผู้ดูแล (`#screen-admin` ใน `index.html` และ `game_admin_dashboard.js`) ล็อกสิทธิ์เฉพาะผู้ดูแลสูงสุด แสดงเฉพาะตัวเลขรวมเชิงระบบ (ผู้เล่นออนไลน์, การเชื่อมต่อรวม, แยกตามยุค/เมือง, สถานะ Firebase, Latency, Failed Requests, Reconnects, Save Pending/Failed/Conflicts, ห้อง/ปาร์ตี้ และเวอร์ชัน `30.0.0`) โดยไม่แสดงชื่อจริง อีเมล รหัส UID เต็ม หรือโทเคน และคงโฟกัสที่ปุ่มรีเฟรชหลังอัปเดต
- รวมศูนย์การแปลงยุค เมือง ห้อง และพิกัดผ่าน `ThaiHistoryWorldState` (`normalizeCoordinates`, `resolveZoneKey`, `ROOM_BRIDGE`) ระหว่าง `game_living_world.js` กับ `game_online_rpg_world.js`, ยกเลิกตัวหน่วงการเดินค้างก่อนย้ายเมือง, ตัดการฟังแชตห้องเก่าก่อนสมัครห้องใหม่ และเพิ่มการเปลี่ยนเสียงบรรยากาศข้ามโซนอย่างนุ่มนวล (`transitionZoneAmbience` ใน `game_real_audio.js`) โดยใช้เฉพาะไฟล์เดิมใน `sounds/real/`
- ถอด `role="application"` ที่ไม่จำเป็นทั้งหมดออกจากโปรเจกต์ (เปลี่ยน `#lw-walk-stage` เป็น `role="region"`), เพิ่มปุ่มปิดเสียงเกมทั้งหมด (`#btn-mute-all-audio`) และแถบปรับระดับเสียงรวม (`#range-master-volume`) ในตั้งค่าโดยไม่ทำโฟกัสหลุด, เสริมการกันประกาศ `aria-live` ซ้ำซ้อน และการคืนโฟกัสหลังจบหรือปิดมินิเกมทุกตัว (`game_daily_year.js`, `game_timeline_sort.js`, `game_detective.js`, `game_voice_chat.js`)
- เพิ่มสคริปต์ทดสอบโหลดบน Emulator (`scripts/load_test_emulator.mjs`) ที่ล็อกห้ามยิง Production เด็ดขาด และจัดทำคู่มือสำรอง/ย้อนกลับพร้อมนโยบาย Package Manager เดียว

---

## การควบคุมและการเข้าถึง (ออกแบบตามแนวทางมาตรฐาน WCAG 2.2 ระดับ AA)

- **การเดินในแผนที่:** ใช้ปุ่มลูกศร (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) เท่านั้น
- **ปุ่มลัดขณะสำรวจ:** `W` ดูคนออนไลน์, `A` โจมตี/โต้ตอบไว, `S` สแกนรอบตัว, `D` เปิดกระเป๋า
- **ไอเทมในกระเป๋า:** กด `Shift+Enter` เพื่อฟังรายละเอียดภาษาไทย และกด `Enter` เพื่อใช้งาน
- **การจัดการโฟกัสและ Landmark:** แบ่ง Landmark (`<main>`, `<section role="region">`, `<footer role="contentinfo">`), ลำดับหัวข้อ `h1` → `h2` → `h3` และ `role="status"` / Live Regions อย่างชัดเจนไม่ให้โฟกัสหลุดหลังกดปุ่ม (อยู่ระหว่างทดสอบบนอุปกรณ์จริงเพิ่มเติม)

---

## ระบบลบขยะอัตโนมัติฝั่งหน้าเว็บเพื่อประหยัดโควตาแผนฟรี (Client-Side Garbage Collection)

> **หมายเหตุสถาปัตยกรรมที่ตรงไปตรงมา:** เนื่องจากเกมทำงานแบบ Static Web App ล้วนบน GitHub Pages ร่วมกับ Firebase Spark แผนฟรี 0 บาท และ**ไม่มี Server-Side Cron Job หรือ Cloud Functions** การลบข้อมูลเก่าจึงทำงานแบบ **Client-Side Garbage Collection** คือจะเริ่มตรวจสอบและสั่งลบเฉพาะ**เมื่อมีผู้เล่นกดโหลดดูรายการ** (หรือเมื่อ Super Admin กดปุ่มล้างข้อมูลชั่วคราวพร้อมยืนยันสิทธิ์)

1. **ข้อความเสียงกลุ่ม (`game_voice_chat.js`):** เมื่อมีผู้เล่นกดปุ่มโหลดข้อความ ระบบฝั่งเบราว์เซอร์จะกรองและสั่งลบรายการใน `voice_messages` ที่เก่าเกิน **24 ชั่วโมง** ออกจาก Firebase โดยอัตโนมัติ (กฎใน `firebase_rules_v15_8.json` อนุญาตให้ผู้เล่นที่ยืนยันตัวตนแล้วสั่งลบเฉพาะรายการที่หมดอายุเกิน 24 ชม. เท่านั้น)
2. **ทีมสืบคดีประวัติศาสตร์ (`game_detective.js`):** เมื่อมีผู้เล่นกดอ่านบันทึกทีม ระบบฝั่งเบราว์เซอร์จะกรองและสั่งลบรายการใน `detective_rooms` ที่เก่าเกิน **7 วัน** ทิ้งโดยอัตโนมัติ พร้อมปุ่ม **"ลบบันทึกของฉัน"** สำหรับลบข้อมูลของตนเองทันที
3. **ฝั่ง Super Admin:** มีปุ่มล้างข้อมูลชั่วคราวใน `voice_messages` และ `detective_rooms` ทั้งหมดในหน้าศูนย์ควบคุมผู้ดูแลและหน้าต่างจัดการระบบ โดยต้องยืนยันตัวตน Super Admin UID และกดยืนยันซ้ำอีกครั้งก่อนลบจริงทุกครั้ง

---

## นโยบาย Package Manager และ Lockfile เดียว (npm)

- โปรเจกต์นี้ใช้ **npm** เป็น Package Manager เดียวทั้งในเครื่องนักพัฒนาและใน GitHub Actions (`.github/workflows/ci.yml`) ห้ามผสม `yarn.lock` หรือ `pnpm-lock.yaml` เข้ามาในรีโพซิทอรี
- หากมีไฟล์ `package-lock.json` ในรีโพซิทอรี CI จะติดตั้งด้วย `npm ci --no-audit --no-fund` เพื่อให้เวอร์ชันเครื่องมือทดสอบตรงกันทุกเครื่อง และหากยังไม่ได้สร้าง `package-lock.json` สามารถสร้างและคอมมิตได้ด้วยคำสั่ง `npm install --package-lock-only`
- คำสั่งตรวจสอบมาตรฐานสำหรับนักพัฒนา:
  1. ตรวจไวยากรณ์ JavaScript ทุกไฟล์: `npm run lint`
  2. รันชุดตรวจสอบ Smoke Check & Runtime VM: `node smoke_check.mjs`
  3. ตรวจกลไกป้องกัน Production ของสคริปต์ Load Test: `node scripts/load_test_emulator.mjs --self-test`
  4. ทดสอบกฎ Firebase Rules บน Emulator (ต้องมี Java 17+): `npm run test:rules`
  5. ทดสอบโหลดผู้เล่นจำลอง 10 ถึง 100 คนบน Emulator (ต้องมี Java 17+ และห้ามใช้กับ Production): `npm run test:load:emulator`

---

## คู่มือสำรองและย้อนกลับ (Backup & Rollback)

### 1. การสำรองกฎ Firebase Realtime Database Rules ก่อน Publish ทุกครั้ง
1. เปิด **Firebase Console** → เลือกโปรเจกต์ → ไปที่ **Realtime Database** → แท็บ **Rules**
2. ก่อนวางกฎใหม่จากไฟล์ `firebase_rules_v15_8.json` ให้คัดลอกกฎปัจจุบันทั้งหมดที่ใช้งานอยู่ไปบันทึกเป็นไฟล์สำรองในเครื่อง เช่น `firebase_rules_backup_YYYYMMDD.json` (เก็บไว้นอกโฟลเดอร์สาธารณะของ GitHub Pages)
3. ใน Firebase Console แท็บ **Rules** ยังมีประวัติรุ่นย้อนหลัง (**Edit history**) ให้กดดูและกู้คืนรุ่นก่อนหน้าได้ทันทีหากต้องการ
4. เมื่อวางเนื้อหาจาก `firebase_rules_v15_8.json` แล้ว ให้กดตรวจสอบใน Rules Playground หรือรอผล CI (`npm run test:rules`) ผ่านก่อนกด **Publish**

### 2. การย้อนกลับ (Rollback) หากพบปัญหาหลังเผยแพร่
- **ย้อนกลับกฎ Firebase Rules:** เปิด Firebase Console → Realtime Database → Rules → เลือกเวอร์ชันก่อนหน้าจาก **Edit history** (หรือวางไฟล์ `firebase_rules_backup_YYYYMMDD.json` ที่สำรองไว้) แล้วกด **Publish** ทันที
- **ย้อนกลับโค้ดหน้าเว็บบน GitHub Pages (วิธีแนะนำที่ไม่ลบประวัติ):**
  1. ตรวจดูรหัส Commit ล่าสุดด้วย `git log -n 5 --oneline`
  2. สร้าง Commit ย้อนกลับอย่างปลอดภัยด้วย `git revert <commit-hash>` แล้วสั่ง `git push origin main`
  3. รอ GitHub Actions และ GitHub Pages อัปเดต (ประมาณ 1–2 นาที) จากนั้นตรวจสอบบนหน้าเว็บจริงและกดอัปเดตเมื่อแถบแจ้งเตือน Service Worker แสดงขึ้น

---

## วิธีเผยแพร่และตรวจสอบก่อนขึ้น GitHub Pages

1. **สำรองและอัปเดตกฎ Firebase Security Rules:** สำรองกฎเดิมก่อน แล้วคัดลอกเนื้อหาจาก `firebase_rules_v15_8.json` ไปวางและกด **Publish** ใน Firebase Console (Realtime Database → Rules)
2. **รันชุดทดสอบในเครื่องพัฒนา:** รัน `npm run lint`, `node smoke_check.mjs`, `node scripts/load_test_emulator.mjs --self-test` และ `npm run test:rules` (ในเครื่องที่มี Java 17+)
3. **เผยแพร่ขึ้น GitHub Pages:** Push ไฟล์ทั้งหมด (รวม `index.html`, `sw.js`, `game_*.js`, `sounds/`) ขึ้น Branch `main` แล้วตรวจสอบแท็บ **Actions** บน GitHub ให้ผ่านครบทุกขั้นตอน

