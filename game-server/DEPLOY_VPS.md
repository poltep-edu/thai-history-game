# คู่มือติดตั้ง THAI HISTORY Game Server บน Singapore VPS (Ubuntu)

เอกสารนี้เขียนในรูปแบบข้อความเส้นตรง (Linear Format) เพื่อให้อ่านง่ายและใช้งานร่วมกับ VoiceOver, NVDA และ TalkBack ได้สะดวก

## ข้อกำหนดเบื้องต้น

- เครื่อง VPS โซนสิงคโปร์ (Singapore) ระบบปฏิบัติการ Ubuntu 22.04 LTS หรือ 24.04 LTS
- สิทธิ์ผู้ดูแลระบบ (sudo) ผ่าน SSH
- หมายเลข IP สาธารณะของเครื่อง VPS หรือชื่อโดเมนที่ชี้ A Record มายังเครื่อง VPS แล้ว
- ไฟล์กุญแจ Firebase Service Account JSON จาก Firebase Console ของโปรเจกต์ `thai-history-game-b7bda`

## ขั้นที่ 1 อัปเดตระบบและติดตั้ง Docker

เชื่อมต่อเข้าเครื่อง VPS ผ่าน SSH จากนั้นรันคำสั่งต่อไปนี้ทีละบรรทัดเพื่อติดตั้ง Docker และ Docker Compose Plugin

```bash
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl gnupg ufw git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
```

หลังรันคำสั่งเสร็จ ให้ออกจาก SSH แล้วล็อกอินเข้ามาใหม่หนึ่งครั้ง เพื่อให้สิทธิ์กลุ่ม `docker` มีผล จากนั้นตรวจสอบด้วยคำสั่งนี้

```bash
docker --version
docker compose version
```

## ขั้นที่ 2 ดาวน์โหลดโค้ดและเตรียมโฟลเดอร์ทำงาน

โคลนโปรเจกต์ลงบนเครื่อง VPS แล้วเข้าไปในโฟลเดอร์ `game-server` และสร้างโฟลเดอร์เก็บข้อมูลกับกุญแจลับ

```bash
git clone https://github.com/poltep-edu/thai-history-game.git
cd thai-history-game/game-server
mkdir -p data secrets
chmod 700 secrets
```

## ขั้นที่ 3 สร้างไฟล์ตั้งค่า .env

คัดลอกไฟล์แม่แบบ `.env.example` มาเป็น `.env` แล้วเปิดแก้ไขด้วย nano

```bash
cp .env.example .env
nano .env
```

ตั้งค่าบรรทัดสำคัญให้ถูกต้องดังนี้

- บรรทัด `SERVER_DOMAIN`: ใส่ชื่อโดเมนของคุณ เช่น `game.example.com` หรือหากยังไม่มีโดเมน ให้ใส่หมายเลข IP ของเครื่อง VPS ต่อท้ายด้วย `.sslip.io` เช่น `203-0-113-10.sslip.io` เพื่อให้ Caddy ออกใบรับรอง HTTPS และ WSS อัตโนมัติผ่าน Let's Encrypt
- บรรทัด `ALLOWED_ORIGINS`: คงค่า `https://poltep-edu.github.io` ไว้ตามเดิม (ห้ามใช้เครื่องหมายดอกจัน)
- บรรทัด `FIREBASE_PROJECT_ID`: คงค่า `thai-history-game-b7bda`
- บรรทัด `FIREBASE_SERVICE_ACCOUNT_PATH`: คงค่า `/app/secrets/firebase-service-account.json`
- บรรทัด `DEV_AUTH_BYPASS`: ต้องเป็น `false` เสมอ

กด `Ctrl + O` ตามด้วย `Enter` เพื่อบันทึก และกด `Ctrl + X` เพื่อปิดไฟล์ จากนั้นล็อกสิทธิ์การอ่านไฟล์ `.env`

```bash
chmod 600 .env
```

## ขั้นที่ 4 วางไฟล์ Firebase Service Account Key อย่างปลอดภัย

คำเตือนสำคัญ: ห้ามนำไฟล์กุญแจ Service Account JSON ไปอัปโหลดหรือ Commit ขึ้น GitHub เด็ดขาด

1. เปิด Firebase Console ของโปรเจกต์ `thai-history-game-b7bda`
2. ไปที่ Project Settings แล้วเลือกแท็บ Service Accounts
3. กดปุ่ม Generate new private key เพื่อดาวน์โหลดไฟล์ JSON ลงในเครื่องคอมพิวเตอร์ของคุณ
4. จากเครื่องคอมพิวเตอร์ของคุณ ส่งไฟล์ไปยังเครื่อง VPS ด้วยคำสั่ง `scp` ดังตัวอย่าง (เปลี่ยนชื่อไฟล์และ IP ให้ตรงกับเครื่องของคุณ)

```bash
scp ~/Downloads/thai-history-service-account.json ubuntu@YOUR_VPS_IP:~/thai-history-game/game-server/secrets/firebase-service-account.json
```

5. กลับไปที่หน้าจอ SSH ของเครื่อง VPS แล้วจำกัดสิทธิ์ไฟล์กุญแจให้อ่านได้เฉพาะเจ้าของไฟล์เท่านั้น

```bash
chmod 600 ~/thai-history-game/game-server/secrets/firebase-service-account.json
```

## ขั้นที่ 5 ตั้งค่าไฟร์วอลล์ UFW เปิดเฉพาะพอร์ตที่จำเป็น

เปิดเฉพาะพอร์ต 22 (SSH), พอร์ต 80 (HTTP สำหรับออกใบรับรอง TLS) และพอร์ต 443 (HTTPS และ WSS) โดยไม่เปิดพอร์ต 8080 ออกสู่ภายนอกโดยตรง

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
sudo ufw status
```

## ขั้นที่ 6 สั่งรันเซิร์ฟเวอร์ด้วย Docker Compose

เข้าไปที่โฟลเดอร์ `game-server` แล้วสั่งสร้างคอนเทนเนอร์และเปิดทำงานเบื้องหลัง

```bash
cd ~/thai-history-game/game-server
docker compose up -d --build
```

ตรวจสอบสถานะคอนเทนเนอร์และบันทึกการทำงานด้วยคำสั่งต่อไปนี้

```bash
docker compose ps
docker compose logs -f
```

ทดสอบหน้าตรวจสอบสุขภาพเซิร์ฟเวอร์ผ่าน HTTPS (เปลี่ยนโดเมนให้ตรงกับ `SERVER_DOMAIN` ใน `.env`)

```bash
curl -sS https://YOUR_SERVER_DOMAIN/health
```

หากระบบทำงานสมบูรณ์ จะได้รับผลลัพธ์ JSON ที่มี `"status":"ok"` พร้อมจำนวนผู้เล่นออนไลน์รวมแบบไม่เปิดเผยข้อมูลส่วนบุคคล และสามารถเชื่อมต่อ WebSocket ผ่าน `wss://YOUR_SERVER_DOMAIN/ws` ได้ทันที

## ขั้นที่ 7 การสำรองข้อมูลและดูแลรักษาระบบ

- ไฟล์ฐานข้อมูลหลักอยู่ที่ `game-server/data/game.sqlite` แนะนำให้สำรองไฟล์นี้เป็นประจำทุกวันก่อนอัปเดตระบบ
- คำสั่งหยุดและสำรองไฟล์อย่างปลอดภัย:

```bash
cd ~/thai-history-game/game-server
docker compose stop game-server
cp data/game.sqlite "data/backup-$(date +%Y%m%d-%H%M).sqlite"
docker compose start game-server
```

- คำสั่งอัปเดตโค้ดเซิร์ฟเวอร์เมื่อมีการปรับปรุงใหม่:

```bash
cd ~/thai-history-game
git pull origin main
cd game-server
docker compose up -d --build
```
