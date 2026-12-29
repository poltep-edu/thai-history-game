#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# THAI HISTORY - LIFE THROUGH TIME (v31.3.0)
# สคริปต์อัปเดตเกมและเซิร์ฟเวอร์ VPS อัตโนมัติ (ใช้งานง่ายกับโปรแกรมอ่านหน้าจอ NVDA)
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_DIR="$(cd "$SERVER_DIR/.." && pwd)"
DATA_DIR="$SERVER_DIR/data"
BACKUP_DIR="$SERVER_DIR/backups"
ENV_FILE="$SERVER_DIR/.env"

detect_compose_cmd() {
  if docker compose version >/dev/null 2>&1; then
    echo "docker compose"
  elif command -v docker-compose >/dev/null 2>&1; then
    echo "docker-compose"
  else
    echo ""
  fi
}

read_env_value() {
  local key="$1"
  local default_val="$2"
  if [[ -f "$ENV_FILE" ]]; then
    local line
    line="$(grep -E "^${key}=" "$ENV_FILE" | tail -n 1 || true)"
    if [[ -n "$line" ]]; then
      local val="${line#*=}"
      val="${val%\"}"
      val="${val#\"}"
      val="${val%\'}"
      val="${val#\'}"
      if [[ -n "$val" ]]; then
        printf '%s' "$val"
        return 0
      fi
    fi
  fi
  printf '%s' "$default_val"
}

echo "เริ่มกระบวนการอัปเดตเซิร์ฟเวอร์เกมประวัติศาสตร์ไทยอัตโนมัติ"
echo "โฟลเดอร์โปรเจกต์: $REPO_DIR"
echo "โฟลเดอร์เซิร์ฟเวอร์: $SERVER_DIR"

COMPOSE_CMD="$(detect_compose_cmd)"
if [[ -z "$COMPOSE_CMD" ]]; then
  echo "ข้อผิดพลาด: ไม่พบคำสั่ง docker compose หรือ docker-compose บนเครื่องนี้"
  echo "กรุณาตรวจสอบการติดตั้ง Docker ก่อนลองใหม่อีกครั้ง"
  exit 1
fi

# ขั้นที่ 1: สำรองฐานข้อมูล SQLite ก่อนอัปเดต
echo ""
echo "ขั้นตอนที่ 1 จาก 4: สำรองฐานข้อมูลเกมก่อนอัปเดต"
mkdir -p "$BACKUP_DIR"
DB_FILE="$DATA_DIR/game.sqlite"
TIMESTAMP="$(date +"%Y%m%d-%H%M%S")"
BACKUP_FILE="$BACKUP_DIR/game-backup-${TIMESTAMP}.sqlite"

if [[ -f "$DB_FILE" ]]; then
  if command -v sqlite3 >/dev/null 2>&1; then
    sqlite3 "$DB_FILE" ".backup '$BACKUP_FILE'"
    echo "สำรองฐานข้อมูลด้วย sqlite3 สำเร็จ: $BACKUP_FILE"
  else
    cp -p "$DB_FILE" "$BACKUP_FILE"
    if [[ -f "${DB_FILE}-wal" ]]; then
      cp -p "${DB_FILE}-wal" "${BACKUP_FILE}-wal"
    fi
    if [[ -f "${DB_FILE}-shm" ]]; then
      cp -p "${DB_FILE}-shm" "${BACKUP_FILE}-shm"
    fi
    echo "สำรองไฟล์ฐานข้อมูลสำเร็จ: $BACKUP_FILE"
  fi
else
  echo "ยังไม่พบไฟล์ฐานข้อมูลเดิม (อาจเป็นการเปิดใช้งานครั้งแรก) ข้ามขั้นตอนสำรองข้อมูล"
fi

# ขั้นที่ 2: ดึงโค้ดเวอร์ชันล่าสุดจาก GitHub
echo ""
echo "ขั้นตอนที่ 2 จาก 4: ดึงโค้ดล่าสุดจาก GitHub (สาขา main)"
if [[ -d "$REPO_DIR/.git" ]]; then
  git -C "$REPO_DIR" pull origin main
  echo "ดึงโค้ดล่าสุดจาก GitHub สำเร็จ"
else
  echo "คำเตือน: ไม่พบโฟลเดอร์ .git ใน $REPO_DIR ข้ามขั้นตอน git pull"
fi

# ขั้นที่ 3: สร้างและรีสตาร์ตคอนเทนเนอร์เซิร์ฟเวอร์ใหม่
echo ""
echo "ขั้นตอนที่ 3 จาก 4: สร้างอิมเมจและเปิดใช้งานเซิร์ฟเวอร์รุ่นใหม่"
(
  cd "$SERVER_DIR"
  # shellcheck disable=SC2086
  $COMPOSE_CMD up -d --build
)
echo "ส่งคำสั่งสร้างและเปิดเซิร์ฟเวอร์เรียบร้อยแล้ว"

# ขั้นที่ 4: รอเซิร์ฟเวอร์พร้อมและตรวจสอบ /health
echo ""
echo "ขั้นตอนที่ 4 จาก 4: ตรวจสอบสุขภาพเซิร์ฟเวอร์หลังอัปเดต"
PORT="$(read_env_value "PORT" "8080")"
HEALTH_URL="http://127.0.0.1:${PORT}/health"
HEALTH_JSON=""

for attempt in $(seq 1 20); do
  if command -v curl >/dev/null 2>&1; then
    HEALTH_JSON="$(curl -fsS --max-time 4 "$HEALTH_URL" 2>/dev/null || true)"
  fi
  if [[ -z "$HEALTH_JSON" ]]; then
    HEALTH_JSON="$(cd "$SERVER_DIR" && $COMPOSE_CMD exec -T game-server node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/health').then(r => r.text()).then(t => process.stdout.write(t)).catch(() => process.exit(1))" 2>/dev/null || true)"
  fi
  if [[ -n "$HEALTH_JSON" ]]; then
    break
  fi
  echo "กำลังรอเซิร์ฟเวอร์เปิดพร้อมใช้งาน ครั้งที่ ${attempt} จาก 20..."
  sleep 2
done

if [[ -z "$HEALTH_JSON" ]]; then
  echo "คำเตือน: ยังไม่ได้รับคำตอบจากหน้าตรวจสุขภาพเซิร์ฟเวอร์ภายใน 40 วินาที"
  echo "กรุณาตรวจสอบบันทึกการทำงานด้วยเมนูข้อ 5 (ดูบันทึกการทำงานล่าสุด 30 บรรทัด)"
  exit 1
fi

echo ""
echo "อัปเดตเซิร์ฟเวอร์เสร็จสมบูรณ์ 100%"
if command -v node >/dev/null 2>&1; then
  HEALTH_JSON="$HEALTH_JSON" node -e '
    try {
      const d = JSON.parse(process.env.HEALTH_JSON || "{}");
      console.log("สถานะเซิร์ฟเวอร์: " + (d.ok ? "ปกติ พร้อมให้บริการ" : "พบปัญหา"));
      console.log("รุ่นเซิร์ฟเวอร์: " + (d.version || "ไม่ระบุ"));
      console.log("ผู้เล่นออนไลน์ขณะนี้: " + (typeof d.onlinePlayers === "number" ? d.onlinePlayers : 0) + " คน");
      console.log("ระบบส่งอีเมล OTP: " + (d.smtpConfigured ? "ตั้งค่าแล้ว พร้อมส่งอีเมล" : "ยังไม่ได้ตั้งค่า Gmail OTP"));
      console.log("เวลาตอบกลับ: " + (d.timestamp || "-"));
    } catch {
      console.log("ข้อมูลตอบกลับจากเซิร์ฟเวอร์: " + (process.env.HEALTH_JSON || ""));
    }
  '
else
  echo "ข้อมูลตอบกลับจากเซิร์ฟเวอร์: $HEALTH_JSON"
fi
