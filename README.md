# THAI HISTORY – LIFE THROUGH TIME (v34.5.1)

เกมผจญภัยออนไลน์และสื่อการเรียนรู้ประวัติศาสตร์ไทยที่ออกแบบเพื่อการเข้าถึงทุกคน (Blind-First & Accessible for All) **ออกแบบตามแนวทางมาตรฐาน WCAG 2.2 ระดับ AA และอยู่ระหว่างทดสอบบนอุปกรณ์จริง** บน **VoiceOver (iOS/macOS)**, **NVDA (Windows)** และ **TalkBack (Android)** พร้อมชั้นภาพ 2 มิติสไตล์ไทยร่วมสมัย (Blind-Safe Visual Game Stage) สำหรับผู้เล่นสายตาปกติ เพื่อให้คนตาบอดและคนตาดีเล่นร่วมกันได้จริง

- **Single Source of Truth Version:** `34.5.1` (กำหนดไว้ที่ `version.json` และซิงก์ตรงกันทั้ง `index.html`, `sw.js`, `package.json`, `game-server/package.json`, `/health` และ `README.md`)
- **Public Version:** `1.0` (`v34.5.1`)
- **Service Worker Cache:** `thai-history-life-through-time-v34.5.1` (Network-First สำหรับโค้ด/HTML และ Cache-First สำหรับไฟล์สื่อ)
- **นโยบายเกม:** เล่นฟรี 100% ไม่มีระบบเติมเงินและไม่มี Pay-to-Win

---

## สถาปัตยกรรมแบบไฮบริด (Hybrid Architecture: Static Web App + Server-Authoritative VPS Backend)

โปรเจกต์นี้แยกฝั่งหน้าเว็บและฝั่งเซิร์ฟเวอร์อย่างชัดเจน เพื่อคงความปลอดภัยและความเสถียรสูงสุด:

1. **ฝั่งหน้าเว็บแบบ Static Web App ที่โฟลเดอร์ราก (GitHub Pages):**
   - โฟลเดอร์รากเป็น **Static Web App 100%** ไม่มี `server.js` ที่ราก สามารถเผยแพร่บน **GitHub Pages** ได้โดยตรง
   - ประกอบด้วย `index.html`, `version.json`, `sw.js` (`v34.5.1`), `manifest.webmanifest`, โมดูล Vanilla JavaScript (`game_*.js`), ชั้นภาพ 2 มิติแบบ Blind-Safe (`game_visual_stage.js` + ภาพยุคประวัติศาสตร์ 4 ยุคใน `src/assets/images/` ที่ตั้ง `aria-hidden="true"` และ `tabindex="-1"` เสมอ) และไฟล์เสียงจริงใน `sounds/real/`, `sounds/npc/` และ `sounds/v34/`
2. **ฝั่งเซิร์ฟเวอร์หลักแบบ Server-authoritative ใน `game-server/` (Cloud VPS):**
   - เซิร์ฟเวอร์ **Node.js + Express + SQLite (`better-sqlite3`) + WebSocket (`ws`)** อยู่ภายในโฟลเดอร์ `game-server/` แยกจากโฟลเดอร์รากอย่างชัดเจน และปรับใช้บน Cloud VPS (`https://119-59-110-39.sslip.io` และ `wss://119-59-110-39.sslip.io/ws`) รองรับสูงสุด **500 การเชื่อมต่อพร้อมกัน**
   - ดูแลระบบผู้เล่นออนไลน์แบบเรียลไทม์, การซิงก์หลายอุปกรณ์ (Multi-Device Presence Deduplication) พร้อม WebSocket Ping/Pong Heartbeat Timeout, Cloud Save ที่ยึดค่า `gold`/`exp`/`level` จากฐานข้อมูล SQLite พร้อมระบบกันชนเวอร์ชันเซฟ (`expectedRevision` / HTTP `409 SAVE_REVISION_CONFLICT`), ตลาดกลางและระบบแลกเปลี่ยน Escrow แบบ Atomic Transaction, การตรวจข้อสอบ Daily Challenge และห้องเรียนครูสด (Live Teacher Classroom) ฝั่งเซิร์ฟเวอร์ (`game-server/src/question_bank.js`), การตรวจบทบาทและด่าน Co-op Chronicle ฝั่งเซิร์ฟเวอร์, และการควบคุมสิทธิ์ Super Admin RBAC
   - จุดตรวจสุขภาพ `GET /health` อ่านเลขเวอร์ชันจาก `version.json` / `game-server/package.json` แบบไดนามิก และแสดงเฉพาะตัวเลขรวมเชิงระบบโดยไม่มีข้อมูลส่วนบุคคล (Zero PII)
3. **การยืนยันตัวตนและระบบเสริม (Firebase Authentication & RTDB Fallback):**
   - ใช้ **Firebase Authentication** (บัญชี Google และอีเมล/รหัสผ่าน) ในการออก ID Token ที่เซิร์ฟเวอร์ `game-server/` ตรวจสอบทุกคำขอผ่าน Bearer Header และ WebSocket Auth
   - ยังคงรองรับ Firebase Realtime Database (`firebase_rules_v15_8.json`) สำหรับฟีเจอร์สำรองและระบบชุมชนเดิม เช่น ข้อความเสียงกลุ่ม (`voice_messages`) และห้องสืบคดี (`detective_rooms`)

---

## โครงสร้างไฟล์หลักในโปรเจกต์

### ไฟล์ราก (Static Web App & PWA)
- `version.json` — แหล่งความจริงเดียวของเลขเวอร์ชัน (`34.5.1`)
- `index.html` — หน้าหลักของเกม โครงสร้าง Landmark / ARIA / Live Regions เพียง 2 ช่องกลาง (`#sr-live`, `#sr-live-assertive`) และสคริปต์ทั้งหมดรุ่น `v34.5.1`
- `sw.js` — Service Worker รุ่น `v34.5.1` แบบ Network-First แยกขอบเขตแคชด้วยคำนำหน้า `thai-history-life-through-time-`
- `manifest.webmanifest`, `icon.svg`, `robots.txt`, `sitemap.xml` — ไฟล์ PWA และ SEO

### เซิร์ฟเวอร์หลังบ้าน (`game-server/`)
- `game-server/src/server.js` — REST API, WebSocket Upgrade, CORS/Helmet, `/health` แบบอ่านเวอร์ชันไดนามิก, Daily Challenge, Live Classroom, Co-op Chronicle, Cloud Save, Mail, Redeem และ Admin Ops APIs
- `game-server/src/game_loop.js` — โลกเรียลไทม์, Multi-Device Presence, Ping/Pong Heartbeat Timeout, ปาร์ตี้, กิลด์, เรด, ตลาดกลาง, เทรด 2 ขั้นตอน และบอสโลก
- `game-server/src/db.js` — ฐานข้อมูล SQLite (`better-sqlite3`) แบบ WAL พร้อม Atomic Transactions และระบบสำรองข้อมูล
- `game-server/src/question_bank.js` — คลังข้อสอบฝั่งเซิร์ฟเวอร์ที่ซิงก์กับ `game_exam_bank.js` เพื่อตรวจคำตอบโดยไม่เปิดเผยเฉลยให้ฝั่งไคลเอนต์
- `game-server/src/auth.js`, `game-server/src/config.js` — ตรวจสอบ Firebase ID Token, สิทธิ์ Super Admin และค่าตั้งต้นเซิร์ฟเวอร์
- `game-server/tests/server_smoke.test.mjs` — ชุดทดสอบอัตโนมัติฝั่งเซิร์ฟเวอร์ครบ 22 กรณีทดสอบ
- `game-server/scripts/load_test_vps.mjs` — สคริปต์ทดสอบโหลดเซิร์ฟเวอร์ VPS รองรับทั้ง `--self-test` สำหรับ CI และ `--url <target> --clients <10|25|50|100|250|500>`

### โมดูลฝั่งไคลเอนต์หลัก (`game_*.js`)
- `game_vps_client.js`, `game_online.js`, `game_online_account.js`, `game_start_auth.js` — เชื่อมต่อ VPS REST/WebSocket, จัดการเซฟคลาวด์พร้อม `expectedRevision`, บัญชีออนไลน์ และหน้าล็อกอินที่รองรับโปรแกรมอ่านหน้าจอ
- `game_living_world.js`, `game_living_survival.js`, `game_audio_mmo_engine.js`, `game_dark_horizon_systems.js`, `game_rpg_core.js`, `game_online_rpg_world.js` — แผนที่เดินสำรวจเสียง 3 มิติ ระบบต่อสู้ เมนูหลัก F2 แบบ 8 หมวด และโลกออนไลน์
- `game_visual_stage.js` — ชั้นภาพ 2 มิติสไตล์ไทยร่วมสมัย (Blind-Safe 100%: `aria-hidden="true"`, `tabindex="-1"`) พร้อมแผนที่สัมผัสและเอฟเฟกต์สำหรับผู้เล่นสายตาปกติ
- `game_exam_bank.js`, `game_v34_academy.js`, `game_v34_audio_studio.js` — คลังข้อสอบ 96 ข้อ, Daily Challenge, ห้องเรียนครูสด, Co-op Chronicle และเสียง CC0 ใน `sounds/v34/`
- `game_engine.js`, `game_data.js`, `game_content_lore.js`, `game_content_world.js`, `game_historical_depth.js`, `game_thai_culture_heritage.js`, `game_thailand_world_time.js` — เนื้อเรื่องและข้อมูลประวัติศาสตร์ไทยตั้งแต่สุวรรณภูมิถึงยุคปัจจุบัน
- `game_homestead_farm.js`, `game_thai_fishing.js`, `game_royal_economy.js`, `game_war_strategy.js`, `game_geo_explorer.js`, `game_thai_lang.js`, `game_story_npc.js`, `game_npc_wisdom.js`, `game_smart_ai.js`, `game_daily_year.js`, `game_timeline_sort.js`, `game_detective.js`, `game_voice_chat.js` — ระบบอาชีพ เศรษฐกิจ ยุทธศาสตร์ การเดินทาง และมินิเกมการเรียนรู้
- `game_audio.js`, `game_real_audio.js`, `game_soundscapes.js`, `game_war_combat_sfx.js`, `game_ui_shell.js`, `game_nav_menu.js`, `game_a11y_suite.js`, `game_platform_compat.js`, `game_admin_dashboard.js`, `game_character_and_ops.js`, `game_staff_ranks.js`, `game_errlog.js`, `game_auto_healer.js` — ระบบเสียงจริง การเข้าถึง Universal Design และการดูแลระบบ

---

## บันทึกการเปลี่ยนแปลงรุ่น v34.4.0 (Changelog)

### รุ่น v34.4.0 (Phases 1–5 — Server-Authoritative Hardening, CI & Single Source of Truth)
- **Phase 1 (Cloud Save & Optimistic Concurrency):** ยึดตาราง `players` ใน SQLite เป็นแหล่งความจริงเดียวสำหรับ `gold`, `exp` และ `level` ใน `POST /api/save` พร้อมรองรับ `expectedRevision` และส่งกลับ HTTP `409 SAVE_REVISION_CONFLICT` เมื่อพบการบันทึกชนกันจากหลายอุปกรณ์
- **Phase 2 (Server-Authoritative Grading):** เพิ่มคลังข้อสอบฝั่งเซิร์ฟเวอร์ `game-server/src/question_bank.js` ให้เซิร์ฟเวอร์ตรวจคำตอบและคำนวณคะแนน/EXP ทั้ง Daily Challenge (ล็อกวันละครั้งตามเวลาไทย UTC+7) และ Live Teacher Classroom โดยไม่ส่งเฉลยออกไปฝั่งไคลเอนต์
- **Phase 3 (Co-op Chronicle Role & Stage Validation):** บังคับตรวจสมาชิก `host_uid`/`partner_uid`, ผูกบทบาทจากฐานข้อมูล (`403 ROLE_MISMATCH`), ตรวจลำดับด่านและการกระทำฝั่งเซิร์ฟเวอร์ และต้องมีผู้เล่น 2 บัญชีที่แตกต่างกันร่วมผ่านด่านครบจึงให้รางวัล EXP
- **Phase 4 (CI Backend Tests, Multi-Device Presence & VPS Load Test):** เพิ่มการทดสอบหลังบ้าน (`npm ci`, `npm test`, `load_test_vps.mjs --self-test`) ใน `.github/workflows/ci.yml`, ปรับระบบซ็อกเก็ตหลายเครื่องบัญชีเดียวกันไม่ให้สร้างชื่อซ้ำหรือหลุดปาร์ตี้ก่อนเครื่องสุดท้ายปิด และบังคับ WebSocket Ping/Pong Heartbeat Timeout เพื่อเคลียร์สถานะค้างอัตโนมัติ
- **Phase 5 (Single Source of Truth Version & Docs):** สร้าง `version.json` (`34.4.0`), ซิงก์ทุกไฟล์และ `/health` แบบไดนามิก, ปรับปรุง `README.md` ให้ตรงกับสถาปัตยกรรมไฮบริดจริง และเพิ่มตัวตรวจเวอร์ชันและกฎเหล็กอัตโนมัติใน `smoke_check.mjs`

### รุ่น v34.0.0 – v34.3.1 (Visual Game Stage, Unified Keymap & 8-Category F2 Menu)
- เพิ่มชั้นภาพ 2 มิติสไตล์ไทยร่วมสมัย (`game_visual_stage.js` + ภาพวาด 4 ยุคใน `src/assets/images/`) แบบ Blind-Safe 100% (`aria-hidden="true"`, `tabindex="-1"`)
- รวมศูนย์ผังปุ่มลัดสไตล์ Dark Horizon / STW ให้เหมือนกัน 100% ทั้ง Main Live Stage และ Living World พร้อมยุบรวมเมนูหลัก F2 เหลือ 8 หมวดชัดเจน รองรับแป้นพิมพ์ภาษาไทย (`ev.code === 'Slash'`) และคุม `aria-live` เหลือเพียง 2 ช่องกลางใน `index.html`

### ประวัติรุ่นฐาน v30.0.0 (ชุดที่ 1, 2 และ 3)
- **ชุดที่ 1 (P0 — ความปลอดภัย กฎฐานข้อมูล และความถูกต้องของเซฟกับปาร์ตี้):** ล็อกสิทธิ์ใน `firebase_rules_v15_8.json`, เพิ่มการตรวจสอบเลขเวอร์ชันเซฟ (`revision`) และการจัดการปาร์ตี้เมื่อหลุดการเชื่อมต่อ
- **ชุดที่ 2 (P1 — ระบบ Presence หลายแท็บ, กติกาการเข้าถึง และ CI อัตโนมัติ):** รวมศูนย์ระบบ Presence, ยกระดับการตรวจสอบสิทธิ์ Super Admin และเพิ่ม GitHub Actions CI
- **ชุดที่ 3 (P2 — Health Dashboard, การเดินทางข้ามโซน, การเข้าถึงขั้นสูง และ Load Test):** เพิ่ม Super Admin Health Dashboard แบบ Zero PII, รวมศูนย์ `ThaiHistoryWorldState`, ถอด `role="application"` และเพิ่มสคริปต์ Load Test บน Emulator

---

## การควบคุมและการเข้าถึง (ออกแบบตามแนวทางมาตรฐาน WCAG 2.2 ระดับ AA)

- **การเดินในแผนที่:** ใช้ปุ่มลูกศร (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) และกด `Backspace` เพื่อออกจากอาคาร
- **การต่อสู้และเก็บทรัพยากร (Unified Dark Horizon / STW Keymap):** กด `1`–`5` ใช้สกิลต่อสู้, `F` ล่าหรือโจมตีเป้าหมายใกล้สุด, `E` เก็บทรัพยากร/โต้ตอบในจุดปัจจุบัน, `G` หลบสกิลบอสโลก
- **เมนู เสียง และข้อมูลโลก:** กด `M` หรือ `F2` เปิดเมนูหลัก 8 หมวด, `R` ทวนเหตุการณ์ล่าสุด, `T` ฟังเวลาและอากาศ, `N` ฟังข่าวบ้านเมือง, `Control` หยุดเสียงพูดทันที, `/` หรือ `?` เปิดคำสั่งและคู่มือ (รองรับแป้นพิมพ์ภาษาไทยด้วย `ev.code === 'Slash'`)
- **การจัดการโฟกัสและ Landmark:** แบ่ง Landmark (`<main>`, `<section role="region">`, `<footer role="contentinfo">`), ลำดับหัวข้อ `h1` → `h2` → `h3`, ใช้ `aria-live` ส่วนกลางเพียง 2 ช่อง (`#sr-live`, `#sr-live-assertive`), ไม่มี `onclick=` แบบอินไลน์, ไม่มี `role="application"` และไม่มี `alert`/`prompt`/`confirm` ของเบราว์เซอร์

---

## ระบบลบขยะอัตโนมัติฝั่งหน้าเว็บสำหรับข้อมูลเสริมบน Firebase RTDB (Client-Side Garbage Collection)

> **หมายเหตุสถาปัตยกรรม:** สำหรับฟีเจอร์เสริมบางส่วนที่ยังคงจัดเก็บบน Firebase RTDB (นอกเหนือจากฐานข้อมูล SQLite บน VPS ใน `game-server/` ซึ่งมีตัวลบ OTP หมดอายุอัตโนมัติฝั่งเซิร์ฟเวอร์) การล้างข้อมูลเก่าบน Firebase RTDB ทำงานแบบ **Client-Side Garbage Collection** เมื่อผู้เล่นเปิดดูรายการหรือเมื่อ Super Admin สั่งล้างข้อมูล:

1. **ข้อความเสียงกลุ่ม (`game_voice_chat.js`):** กรองและสั่งลบรายการใน `voice_messages` ที่เก่าเกิน **24 ชั่วโมง** ออกจาก Firebase โดยอัตโนมัติ
2. **ทีมสืบคดีประวัติศาสตร์ (`game_detective.js`):** กรองและสั่งลบรายการใน `detective_rooms` ที่เก่าเกิน **7 วัน** ทิ้งโดยอัตโนมัติ พร้อมปุ่ม **"ลบบันทึกของฉัน"** สำหรับลบข้อมูลของตนเองทันที
3. **ฝั่ง Super Admin:** มีปุ่มล้างข้อมูลชั่วคราวทั้งหมดในศูนย์ควบคุมผู้ดูแล พร้อมตรวจสอบสิทธิ์ Super Admin UID ทุกครั้ง

---

## นโยบาย Package Manager และ Lockfile เดียว (npm)

- โปรเจกต์นี้ใช้ **npm** เป็น Package Manager เดียวทั้งที่โฟลเดอร์ราก, ใน `game-server/` และใน GitHub Actions (`.github/workflows/ci.yml`) ห้ามผสม `yarn.lock` หรือ `pnpm-lock.yaml`
- คำสั่งตรวจสอบมาตรฐานสำหรับนักพัฒนาและ CI (ลดการแก้ไฟล์ซ้ำซ้อน):
  1. ซิงก์ทุกอย่างอัตโนมัติในคำสั่งเดียว (เวอร์ชัน + รายชื่อสคริปต์ใน `sw.js` + คลังข้อสอบเข้า `game-server/src/question_bank.js`): `npm run sync:all`
  2. ตรวจครบวงจรทั้ง 6 ขั้นตอนในคำสั่งเดียว (รายงานภาษาไทยอ่านง่ายกับ VoiceOver): `npm run check:all`
  3. ซิงก์เฉพาะเลขเวอร์ชันจาก `version.json`: `npm run sync:version`
  4. ตรวจไวยากรณ์ JavaScript ทุกไฟล์: `npm run lint`
  5. รันชุดตรวจสอบ Smoke Check, Version Sync & Ironclad Rules: `node smoke_check.mjs`
  6. รันชุดทดสอบหลังบ้าน (22 กรณีทดสอบ): `npm test --prefix game-server`
  7. รันชุดทดสอบโหลด VPS แบบ Self-Test (สำหรับ CI): `node game-server/scripts/load_test_vps.mjs --self-test`
  8. รันทดสอบโหลดยิง VPS จริง (สำหรับผู้ดูแล): `node game-server/scripts/load_test_vps.mjs --url https://119-59-110-39.sslip.io --clients 50`
  9. ตรวจกลไกป้องกัน Production ของสคริปต์ Emulator Load Test: `node scripts/load_test_emulator.mjs --self-test`
  10. ทดสอบกฎ Firebase Rules บน Emulator (ต้องมี Java 17+): `npm run test:rules`

---

## คู่มือสำรองและย้อนกลับ (Backup & Rollback)

### 1. การสำรองฐานข้อมูล VPS และกฎ Firebase Rules
1. **ฐานข้อมูล SQLite บน VPS:** สามารถสั่งสำรองได้ทันทีจากศูนย์ควบคุมผู้ดูแล (`POST /api/admin/backup`) ซึ่งจะสร้างไฟล์สำรองในโฟลเดอร์ `backupDir` บน VPS โดยอัตโนมัติ
2. **กฎ Firebase Realtime Database Rules:** เปิด **Firebase Console** → **Realtime Database** → แท็บ **Rules** และสำรองไฟล์กฎเดิมไว้ก่อน Publish `firebase_rules_v15_8.json` ทุกครั้ง (หรือย้อนผ่าน **Edit history**)

### 2. การย้อนกลับ (Rollback) หากพบปัญหาหลังเผยแพร่
- **ย้อนกลับโค้ดหน้าเว็บบน GitHub Pages และเซิร์ฟเวอร์ VPS (วิธีแนะนำที่ไม่ลบประวัติ):**
  1. ตรวจดูรหัส Commit ล่าสุดด้วย `git log -n 5 --oneline`
  2. สร้าง Commit ย้อนกลับอย่างปลอดภัยด้วย `git revert <commit-hash>` แล้วสั่ง `git push origin main`
  3. รอ GitHub Actions (`.github/workflows/ci.yml` และ `.github/workflows/deploy-vps.yml`) อัปเดตและตรวจสอบที่ `/health` ให้แสดงเวอร์ชันที่ถูกต้อง

---

## วิธีเผยแพร่และตรวจสอบก่อนขึ้น Production

1. **รันชุดตรวจสอบครบทั้ง 5 รายการ:** `npm run lint`, `node smoke_check.mjs`, `npm test --prefix game-server`, `node game-server/scripts/load_test_vps.mjs --self-test` และตรวจความตรงกันของ `version.json`
2. **เผยแพร่ขึ้น GitHub:** Push ไฟล์ทั้งหมดขึ้น Branch `main` เพื่อให้ GitHub Pages อัปเดตฝั่งหน้าเว็บ Static และ GitHub Actions ปรับใช้ฝั่ง `game-server/` บน VPS ตามขั้นตอนอัตโนมัติ
