#!/usr/bin/env bash
set -euo pipefail

# THAI HISTORY - LIFE THROUGH TIME (v34.6.0)
# Off-VPS SQLite Backup Export Utility (scp / rsync)
# No hardcoded credentials: configure SSH keys (~/.ssh/config) or pass destination via CLI/env.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

BACKUP_DIR="${BACKUP_DIR:-${SERVER_ROOT}/backups}"
METHOD="rsync"
DESTINATION="${BACKUP_EXPORT_DEST:-}"
DRY_RUN="false"

usage() {
  cat <<'EOF'
Usage: export_backup.sh [OPTIONS]

Prepare the latest SQLite backup archive (daily -> hourly -> root) with SHA-256 checksum
and export it off-VPS using rsync or scp.

Options:
  --backup-dir <dir>    Backup directory path (default: game-server/backups)
  --method <rsync|scp>  Transfer method (default: rsync)
  --dest <target>       Remote destination, e.g. backupuser@offsite.example.com:/srv/backups/
  --dry-run             Verify latest backup and print command without transferring
  -h, --help            Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --backup-dir)
      [[ $# -ge 2 ]] || { echo "Error: --backup-dir requires a value" >&2; exit 2; }
      BACKUP_DIR="$2"
      shift 2
      ;;
    --method)
      [[ $# -ge 2 ]] || { echo "Error: --method requires rsync or scp" >&2; exit 2; }
      METHOD="$2"
      shift 2
      ;;
    --dest)
      [[ $# -ge 2 ]] || { echo "Error: --dest requires a destination target" >&2; exit 2; }
      DESTINATION="$2"
      shift 2
      ;;
    --dry-run)
      DRY_RUN="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Error: Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if [[ "${METHOD}" != "rsync" && "${METHOD}" != "scp" ]]; then
  echo "Error: --method must be 'rsync' or 'scp'" >&2
  exit 2
fi

if [[ ! -d "${BACKUP_DIR}" ]]; then
  echo "Error: Backup directory not found: ${BACKUP_DIR}" >&2
  exit 1
fi

find_latest_backup() {
  local candidate=""
  for subdir in "${BACKUP_DIR}/daily" "${BACKUP_DIR}/hourly" "${BACKUP_DIR}"; do
    if [[ -d "${subdir}" ]]; then
      candidate="$(find "${subdir}" -maxdepth 1 -type f -name '*.sqlite' -printf '%T@ %p\n' 2>/dev/null | sort -nr | head -n 1 | cut -d' ' -f2- || true)"
      if [[ -n "${candidate}" && -f "${candidate}" ]]; then
        printf '%s\n' "${candidate}"
        return 0
      fi
    fi
  done
  return 1
}

LATEST_FILE="$(find_latest_backup || true)"
if [[ -z "${LATEST_FILE}" || ! -f "${LATEST_FILE}" ]]; then
  echo "Error: No .sqlite backup files found in ${BACKUP_DIR}" >&2
  exit 1
fi

CHECKSUM_FILE="${LATEST_FILE}.sha256"
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "${LATEST_FILE}" > "${CHECKSUM_FILE}"
elif command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "${LATEST_FILE}" > "${CHECKSUM_FILE}"
else
  echo "Warning: sha256sum/shasum not found; skipping checksum file generation" >&2
  CHECKSUM_FILE=""
fi

echo "Selected backup: ${LATEST_FILE}"
if [[ -n "${CHECKSUM_FILE}" && -f "${CHECKSUM_FILE}" ]]; then
  echo "Checksum file:   ${CHECKSUM_FILE}"
fi

if [[ -z "${DESTINATION}" ]]; then
  if [[ "${DRY_RUN}" == "true" ]]; then
    echo "Dry run complete (no --dest specified; backup verified locally)."
    exit 0
  fi
  echo "Error: --dest (or BACKUP_EXPORT_DEST env var) is required to transfer off-VPS." >&2
  exit 2
fi

if [[ "${METHOD}" == "rsync" ]]; then
  CMD=(rsync -avz --protect-args "${LATEST_FILE}")
  [[ -n "${CHECKSUM_FILE}" && -f "${CHECKSUM_FILE}" ]] && CMD+=("${CHECKSUM_FILE}")
  CMD+=("${DESTINATION}")
else
  CMD=(scp -p "${LATEST_FILE}")
  [[ -n "${CHECKSUM_FILE}" && -f "${CHECKSUM_FILE}" ]] && CMD+=("${CHECKSUM_FILE}")
  CMD+=("${DESTINATION}")
fi

if [[ "${DRY_RUN}" == "true" ]]; then
  printf 'Dry run command:'
  printf ' %q' "${CMD[@]}"
  printf '\n'
  exit 0
fi

"${CMD[@]}"
echo "Off-VPS backup export completed successfully."
