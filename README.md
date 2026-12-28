# THAI HISTORY – LIFE THROUGH TIME (v30.0.0)

เกมผจญภัยเรียนรู้ประวัติศาสตร์ไทยออนไลน์ที่ออกแบบเพื่อการเข้าถึงทุกคน (Blind-First & Accessible for All) รองรับผู้พิการทางสายตาและผู้มองเห็นตามมาตรฐาน **WCAG 2.2 ระดับ AA** ใช้งานลื่นไหลบน **VoiceOver (iOS/macOS)**, **NVDA (Windows)** และ **TalkBack (Android)**

- **Public Version:** `1.0`
- **Development Version:** `30.0.0`
- **Service Worker Cache:** `thai-history-life-through-time-v30.0.0` (Network-First)
- **นโยบายเกม:** เล่นฟรี 100% ไม่มีระบบเติมเงินและไม่มี Pay-to-Win

---

## สถาปัตยกรรม Static Web App + Firebase Spark (0 บาท)

โปรเจกต์นี้ทำงานแบบ **Static Web App ล้วน 100%** ไม่ต้องมี `server.js` หรือเซิร์ฟเวอร์ Node.js หลังบ้าน สามารถโฮสต์บน **GitHub Pages** ได้โดยตรงทันที:

- **ฝั่งหน้าเว็บ (Client):** `index.html` + โมดูล Vanilla JavaScript จำนวน 40 ไฟล์ (`game_*.js`) + `sw.js` (Network-First Service Worker) + `manifest.webmanifest`
- **ฝั่งฐานข้อมูลและการยืนยันตัวตน:** **Firebase Realtime Database + Firebase Authentication แผนฟรี Spark (0 บาท/เดือน)** ไม่ใช้ Cloud Functions และไม่ผูกบัตรเครดิต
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
- `game_engine.js`, `game_data.js`, `game_content_lore.js`, `game_content_world.js`, `game_historical_depth.js` — เนื้อเรื่องและข้อมูลประวัติศาสตร์ไทยตั้งแต่สมัยสุวรรณภูมิ สุโขทัย อยุธยา ธนบุรี รัตนโกสินทร์ ถึง พ.ศ. 2569
- `game_living_world.js`, `game_living_survival.js`, `game_dark_horizon_systems.js`, `game_rpg_core.js`, `game_online_rpg_world.js` — แผนที่เดินสำรวจแบบเสียง 3 มิติ ระบบเอาชีวิตรอด RPG และโลกออนไลน์
- `game_homestead_farm.js`, `game_thai_fishing.js`, `game_royal_economy.js`, `game_war_strategy.js`, `game_geo_explorer.js` — บ้านและไร่นา ตกปลาไทย เศรษฐกิจหลวง ยุทธศาสตร์สงคราม และการเดินทาง 12 ประเทศ
- `game_thai_lang.js`, `game_story_npc.js`, `game_npc_wisdom.js`, `game_smart_ai.js` — ภาษาไทย บทสนทนา NPC และระบบช่วยเรียนรู้
- `game_daily_year.js`, `game_timeline_sort.js`, `game_detective.js`, `game_voice_chat.js` — มินิเกมทายปีประวัติศาสตร์ เรียงลำดับเวลา ทีมสืบคดีประวัติศาสตร์ (ลบบันทึกเก่าเกิน 7 วันอัตโนมัติ + ปุ่มลบบันทึกของฉัน) และข้อความเสียงกลุ่ม (ลบข้อความเก่าเกิน 24 ชั่วโมงอัตโนมัติ)

### เสียง การเข้าถึง และการดูแลระบบ
- `game_audio.js`, `game_real_audio.js`, `game_audio_mmo_engine.js`, `game_soundscapes.js`, `game_war_combat_sfx.js` — ระบบเสียงจริงและเสียงบรรยากาศสเตอริโอ (`sounds/real/`, `sounds/npc/`)
- `game_ui_shell.js`, `game_nav_menu.js`, `game_a11y_suite.js`, `game_platform_compat.js` — ส่วนติดต่อผู้ใช้ มาตรฐาน WCAG 2.2 AA การจัดการโฟกัส และการรองรับข้ามแพลตฟอร์ม
- `game_errlog.js`, `game_auto_healer.js` — ระบบบันทึกข้อผิดพลาดเฉพาะเครื่องและซ่อมแซมข้อมูลเซฟอัตโนมัติ

### ชุดทดสอบสำหรับนักพัฒนา (รันเฉพาะตอนพัฒนา ไม่ต้องใช้บน Production)
- `smoke_check.mjs` — ชุดตรวจสอบอัตโนมัติของทุกโมดูลในรุ่น `v30.0.0`
- `rules_emulator_test.mjs` — ชุดทดสอบกฎ Firebase RTDB บน Emulator
- `readme_tab_games4all.md` — บันทึกสถาปัตยกรรมและรายการตรวจการเข้าถึงเชิงลึกสำหรับ TAB Games for All / 1414Plus

---

## การควบคุมและการเข้าถึง (WCAG 2.2 AA)

- **การเดินในแผนที่:** ใช้ปุ่มลูกศร (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) เท่านั้น
- **ปุ่มลัดขณะสำรวจ:** `W` ดูคนออนไลน์, `A` โจมตี/โต้ตอบไว, `S` สแกนรอบตัว, `D` เปิดกระเป๋า
- **ไอเทมในกระเป๋า:** กด `Shift+Enter` เพื่อฟังรายละเอียดภาษาไทย และกด `Enter` เพื่อใช้งาน
- **การจัดการโฟกัสและ Landmark:** แบ่ง Landmark (`<main>`, `<section role="region">`, `<footer role="contentinfo">`), ลำดับหัวข้อ `h1` → `h2` → `h3` และ `role="status"` / Live Regions อย่างชัดเจนไม่ให้โฟกัสหลุดหลังกดปุ่ม

---

## ระบบลบขยะอัตโนมัติฝั่งหน้าเว็บเพื่อประหยัดโควตาแผนฟรี (Client-Side Garbage Collection)

> **หมายเหตุสถาปัตยกรรมที่ตรงไปตรงมา:** เนื่องจากเกมทำงานแบบ Static Web App ล้วนบน GitHub Pages ร่วมกับ Firebase Spark แผนฟรี 0 บาท และ**ไม่มี Server-Side Cron Job หรือ Cloud Functions** การลบข้อมูลเก่าจึงทำงานแบบ **Client-Side Garbage Collection** คือจะเริ่มตรวจสอบและสั่งลบเฉพาะ**เมื่อมีผู้เล่นกดโหลดดูรายการ** (หรือเมื่อ Super Admin กดปุ่มล้างข้อมูลชั่วคราวพร้อมยืนยันสิทธิ์)

1. **ข้อความเสียงกลุ่ม (`game_voice_chat.js`):** เมื่อมีผู้เล่นกดปุ่มโหลดข้อความ ระบบฝั่งเบราว์เซอร์จะกรองและสั่งลบรายการใน `voice_messages` ที่เก่าเกิน **24 ชั่วโมง** ออกจาก Firebase โดยอัตโนมัติ (กฎใน `firebase_rules_v15_8.json` อนุญาตให้ผู้เล่นที่ยืนยันตัวตนแล้วสั่งลบเฉพาะรายการที่หมดอายุเกิน 24 ชม. เท่านั้น)
2. **ทีมสืบคดีประวัติศาสตร์ (`game_detective.js`):** เมื่อมีผู้เล่นกดอ่านบันทึกทีม ระบบฝั่งเบราว์เซอร์จะกรองและสั่งลบรายการใน `detective_rooms` ที่เก่าเกิน **7 วัน** ทิ้งโดยอัตโนมัติ พร้อมปุ่ม **"ลบบันทึกของฉัน"** สำหรับลบข้อมูลของตนเองทันที
3. **ฝั่ง Super Admin:** มีปุ่มล้างข้อมูลชั่วคราวใน `voice_messages` และ `detective_rooms` ทั้งหมดในหน้าศูนย์ควบคุมผู้ดูแลและหน้าต่างจัดการระบบ โดยต้องยืนยันตัวตน Super Admin UID และกดยืนยันซ้ำอีกครั้งก่อนลบจริงทุกครั้ง

---

## วิธีเผยแพร่และตรวจสอบก่อนขึ้น GitHub Pages

1. **อัปเดตกฎ Firebase Security Rules:** คัดลอกเนื้อหาจาก `firebase_rules_v15_8.json` ไปวางและกด **Publish** ใน Firebase Console (Realtime Database → Rules) ทุกครั้งที่มีการเปลี่ยนแปลงกฎ
2. **รันชุดทดสอบในเครื่องพัฒนา:**
   ```bash
   node smoke_check.mjs
   ```
3. **เผยแพร่ขึ้น GitHub Pages:** Push ไฟล์ทั้งหมด (รวม `index.html`, `sw.js`, `game_*.js`, `sounds/`) ขึ้น Branch ที่เปิดใช้งาน GitHub Pages ได้โดยตรงโดยไม่ต้อง Build หรือรันเซิร์ฟเวอร์ Node.js
