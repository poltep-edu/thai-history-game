#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# THAI HISTORY - LIFE THROUGH TIME (v31.3.0)
# เมนูจัดการเซิร์ฟเวอร์ภาษาไทยแบบตัวเลข 1-7 (ออกแบบเพื่อผู้ใช้ NVDA และ WinSCP)
# ไม่มีอักขระเส้นกรอบหรือรหัสสีรบกวนโปรแกรมอ่านหน้าจอ
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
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

# อัปเดตหรือเพิ่มตัวแปรในไฟล์ .env อย่างปลอดภัยโดยไม่ลบค่าเดิมอื่น ๆ
upsert_env_key() {
  local key="$1"
  local value="$2"
  local tmp_file
  tmp_file="$(mktemp "${SERVER_DIR}/.env.tmp.XXXXXX")"
  local found=0

  if [[ -f "$ENV_FILE" ]]; then
    while IFS= read -r line || [[ -n "$line" ]]; do
      if [[ "$line" == "${key}="* ]]; then
        printf '%s=%s\n' "$key" "$value" >> "$tmp_file"
        found=1
      else
        printf '%s\n' "$line" >> "$tmp_file"
      fi
    done < "$ENV_FILE"
  fi

  if [[ "$found" -eq 0 ]]; then
    printf '%s=%s\n' "$key" "$value" >> "$tmp_file"
  fi

  chmod 600 "$tmp_file"
  mv "$tmp_file" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
}

run_health_check() {
  local compose_cmd
  compose_cmd="$(detect_compose_cmd)"
  local port
  port="$(read_env_value "PORT" "8080")"
  local health_url="http://127.0.0.1:${port}/health"
  local health_json=""

  echo ""
  echo "กำลังตรวจสุขภาพเซิร์ฟเวอร์เกม..."

  if command -v curl >/dev/null 2>&1; then
    health_json="$(curl -fsS --max-time 5 "$health_url" 2>/dev/null || true)"
  fi
  if [[ -z "$health_json" && -n "$compose_cmd" ]]; then
    health_json="$(cd "$SERVER_DIR" && $compose_cmd exec -T game-server node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/health').then(r => r.text()).then(t => process.stdout.write(t)).catch(() => process.exit(1))" 2>/dev/null || true)"
  fi

  if [[ -z "$health_json" ]]; then
    echo "ผลการตรวจสุขภาพ: ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ในขณะนี้"
    echo "คำแนะนำ: ลองเลือกเมนูหมายเลข 6 เพื่อรีสตาร์ตเซิร์ฟเวอร์ หรือหมายเลข 5 เพื่อดูบันทึกข้อผิดพลาด"
    return 0
  fi

  if command -v node >/dev/null 2>&1; then
    HEALTH_JSON="$health_json" node -e '
      try {
        const d = JSON.parse(process.env.HEALTH_JSON || "{}");
        console.log("ผลการตรวจสุขภาพ: " + (d.ok ? "เซิร์ฟเวอร์ทำงานปกติ 100%" : "พบความผิดปกติ"));
        console.log("รุ่นของเซิร์ฟเวอร์: " + (d.version || "ไม่ระบุ"));
        console.log("จำนวนผู้เล่นออนไลน์ตอนนี้: " + (typeof d.onlinePlayers === "number" ? d.onlinePlayers : 0) + " คน");
        console.log("โหมดยืนยันตัวตน: " + (d.authMode || "ไม่ระบุ"));
        console.log("ระบบส่งอีเมล Gmail OTP: " + (d.smtpConfigured ? "ตั้งค่าเรียบร้อย พร้อมใช้งาน" : "ยังไม่ได้ตั้งค่า กรุณาเลือกเมนูหมายเลข 2"));
        console.log("เปิดใช้งานมาแล้ว: " + (typeof d.uptimeSec === "number" ? d.uptimeSec + " วินาที" : "ไม่ระบุ"));
        console.log("เวลาปัจจุบันของเซิร์ฟเวอร์: " + (d.timestamp || "-"));
      } catch {
        console.log("ข้อมูลตอบกลับจากเซิร์ฟเวอร์: " + (process.env.HEALTH_JSON || ""));
      }
    '
  else
    echo "ผลการตรวจสุขภาพ: เชื่อมต่อสำเร็จ"
    echo "ข้อมูลตอบกลับ: $health_json"
  fi
}

setup_gmail_otp() {
  local compose_cmd
  compose_cmd="$(detect_compose_cmd)"

  echo ""
  echo "ตั้งค่าระบบส่งอีเมล Gmail OTP สำหรับสมัครและยืนยันรหัส 6 หลัก"
  echo "หมายเหตุ: ต้องใช้รหัสผ่านแอป 16 หลัก (Gmail App Password) ไม่ใช่รหัสผ่านเข้าบัญชีปกติ"
  echo "พิมพ์ 0 แล้วกด Enter หากต้องการยกเลิก"

  local gmail_user=""
  read -r -p "กรอกอีเมล Gmail ของผู้ดูแลระบบ (เช่น yourname@gmail.com): " gmail_user
  gmail_user="$(printf '%s' "$gmail_user" | tr -d '\r' | xargs)"

  if [[ "$gmail_user" == "0" || -z "$gmail_user" ]]; then
    echo "ยกเลิกการตั้งค่า Gmail OTP แล้ว"
    return 0
  fi

  if [[ ! "$gmail_user" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
    echo "ข้อผิดพลาด: รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่อีกครั้ง"
    return 0
  fi

  local gmail_pass=""
  read -r -s -p "กรอกรหัสผ่านแอป Gmail 16 หลัก (หน้าจอจะไม่แสดงตัวอักษรเพื่อความปลอดภัย): " gmail_pass
  echo ""
  # ลบช่องว่างและขึ้นบรรทัดใหม่ที่อาจติดมาจากการคัดลอกรหัส 16 หลักแบบแบ่งวรรค
  gmail_pass="$(printf '%s' "$gmail_pass" | tr -d ' \t\r\n')"

  if [[ -z "$gmail_pass" || "$gmail_pass" == "0" ]]; then
    echo "ยกเลิกการตั้งค่า Gmail OTP แล้ว"
    return 0
  fi

  if [[ "${#gmail_pass}" -lt 8 ]]; then
    echo "ข้อผิดพลาด: รหัสผ่านแอปสั้นเกินไป (รหัสผ่านแอป Gmail ปกติมี 16 ตัวอักษร) ยังไม่ได้บันทึกค่า"
    return 0
  fi

  if [[ ! -f "$ENV_FILE" ]]; then
    touch "$ENV_FILE"
    chmod 600 "$ENV_FILE"
  fi

  upsert_env_key "SMTP_HOST" "smtp.gmail.com"
  upsert_env_key "SMTP_PORT" "465"
  upsert_env_key "SMTP_SECURE" "true"
  upsert_env_key "SMTP_USER" "$gmail_user"
  upsert_env_key "SMTP_PASS" "$gmail_pass"
  upsert_env_key "SMTP_FROM" "\"Thai History Game <${gmail_user}>\""

  echo "บันทึกการตั้งค่า Gmail OTP ลงไฟล์ .env และล็อกสิทธิ์ความปลอดภัยระดับ 600 เรียบร้อยแล้ว"

  if [[ -n "$compose_cmd" ]]; then
    echo "กำลังเริ่มการทำงานเซิร์ฟเวอร์ใหม่เพื่อให้ค่า Gmail OTP มีผลทันที..."
    (
      cd "$SERVER_DIR"
      # shellcheck disable=SC2086
      $compose_cmd up -d
    )
    sleep 3
    run_health_check
  else
    echo "คำเตือน: ไม่พบ docker compose กรุณารีสตาร์ตเซิร์ฟเวอร์ด้วยตนเองเพื่อให้ค่าใหม่มีผล"
  fi
}

backup_database_now() {
  echo ""
  echo "กำลังสำรองฐานข้อมูลเกม..."
  mkdir -p "$BACKUP_DIR"
  local db_file="$DATA_DIR/game.sqlite"
  local timestamp
  timestamp="$(date +"%Y%m%d-%H%M%S")"
  local backup_file="$BACKUP_DIR/game-backup-${timestamp}.sqlite"

  if [[ ! -f "$db_file" ]]; then
    echo "ไม่พบไฟล์ฐานข้อมูลที่ $db_file จึงยังไม่มีไฟล์ให้สำรอง"
    return 0
  fi

  if command -v sqlite3 >/dev/null 2>&1; then
    sqlite3 "$db_file" ".backup '$backup_file'"
  else
    cp -p "$db_file" "$backup_file"
    if [[ -f "${db_file}-wal" ]]; then
      cp -p "${db_file}-wal" "${backup_file}-wal"
    fi
    if [[ -f "${db_file}-shm" ]]; then
      cp -p "${db_file}-shm" "${backup_file}-shm"
    fi
  fi

  local size_bytes
  size_bytes="$(wc -c < "$backup_file" | xargs)"
  echo "สำรองฐานข้อมูลสำเร็จ"
  echo "ชื่อไฟล์สำรอง: $backup_file"
  echo "ขนาดไฟล์: ${size_bytes} ไบต์"
}

show_recent_logs() {
  local compose_cmd
  compose_cmd="$(detect_compose_cmd)"
  echo ""
  echo "บันทึกการทำงานล่าสุด 30 บรรทัดของเซิร์ฟเวอร์:"
  if [[ -z "$compose_cmd" ]]; then
    echo "ไม่พบคำสั่ง docker compose บนเครื่องนี้"
    return 0
  fi
  (
    cd "$SERVER_DIR"
    # shellcheck disable=SC2086
    $compose_cmd logs --tail=30 game-server || true
  )
}

restart_server_now() {
  local compose_cmd
  compose_cmd="$(detect_compose_cmd)"
  echo ""
  echo "กำลังรีสตาร์ตเซิร์ฟเวอร์เกม..."
  if [[ -z "$compose_cmd" ]]; then
    echo "ไม่พบคำสั่ง docker compose บนเครื่องนี้"
    return 0
  fi
  (
    cd "$SERVER_DIR"
    # shellcheck disable=SC2086
    $compose_cmd restart game-server
  )
  echo "สั่งรีสตาร์ตเซิร์ฟเวอร์แล้ว กำลังรอ 3 วินาทีเพื่อตรวจสุขภาพ..."
  sleep 3
  run_health_check
}

print_menu() {
  echo ""
  echo "เมนูจัดการเซิร์ฟเวอร์เกมประวัติศาสตร์ไทย (THAI HISTORY v31.3.0)"
  echo "กรุณาพิมพ์ตัวเลข 1 ถึง 7 แล้วกดปุ่ม Enter"
  echo "1. อัปเดตเกมและเซิร์ฟเวอร์จาก GitHub อัตโนมัติ"
  echo "2. ตั้งค่าระบบส่งอีเมล Gmail OTP"
  echo "3. ตรวจสุขภาพเซิร์ฟเวอร์แบบภาษาคน (Health Check)"
  echo "4. สำรองฐานข้อมูลเกมทันที"
  echo "5. ดูบันทึกการทำงานล่าสุด 30 บรรทัด"
  echo "6. รีสตาร์ตเซิร์ฟเวอร์"
  echo "7. ออกจากเมนู"
}

main_loop() {
  while true; do
    print_menu
    local choice=""
    read -r -p "เลือกหมายเลขเมนู (1-7): " choice || break
    choice="$(printf '%s' "$choice" | tr -d '\r' | xargs)"

    case "$choice" in
      1)
        echo ""
        bash "$SCRIPT_DIR/update_vps.sh" || echo "การอัปเดตไม่สมบูรณ์ กรุณาตรวจสอบข้อความด้านบน"
        ;;
      2)
        setup_gmail_otp
        ;;
      3)
        run_health_check
        ;;
      4)
        backup_database_now
        ;;
      5)
        show_recent_logs
        ;;
      6)
        restart_server_now
        ;;
      7)
        echo "ออกจากเมนูจัดการเซิร์ฟเวอร์เรียบร้อยแล้ว สวัสดีครับ"
        exit 0
        ;;
      *)
        echo "กรุณาพิมพ์เฉพาะตัวเลข 1 ถึง 7 แล้วกดปุ่ม Enter"
        ;;
    esac
  done
}

main_loop
