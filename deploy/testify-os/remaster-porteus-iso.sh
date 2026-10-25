#!/usr/bin/env bash
# ==============================================================================
# Testify OS - Pre-Baked Porteus Kiosk ISO Remaster Script
# Injects Testify kiosk-config.txt into Porteus Kiosk to create an offline
# bootable exam ISO with zero setup required on the student's PC.
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_FILE="${SCRIPT_DIR}/kiosk-config.txt"
OUTPUT_DIR="${SCRIPT_DIR}/out"
OUTPUT_ISO="${OUTPUT_DIR}/testify-kiosk-x86_64.iso"
BASE_ISO_URL="https://archive.org/download/porteus-kiosk-client/Porteus-Kiosk-5.5.0-x86_64.iso"
BASE_ISO="/tmp/porteus-base.iso"

mkdir -p "${OUTPUT_DIR}"

echo "============================================================"
echo " Building Pre-Baked Testify OS (Porteus Kiosk Edition)"
echo " Target URL: https://testify.software/student-login"
echo "============================================================"

# 1. Download Base ISO if not already downloaded
if [ ! -f "${BASE_ISO}" ]; then
    echo "==> Downloading base Porteus Kiosk ISO (~168MB)..."
    curl -fsSL --retry 3 -o "${BASE_ISO}" "${BASE_ISO_URL}"
else
    echo "==> Using existing base ISO at ${BASE_ISO}"
fi

# 2. Verify config exists
if [ ! -f "${CONFIG_FILE}" ]; then
    echo "Error: Configuration file ${CONFIG_FILE} not found!"
    exit 1
fi

# Remove previous output if exists
rm -f "${OUTPUT_ISO}"

# 3. Inject configuration directly into ISO preserving exact hybrid boot (UEFI + BIOS)
echo "==> Injecting kiosk-config.txt into ISO using xorriso..."
xorriso \
    -indev "${BASE_ISO}" \
    -outdev "${OUTPUT_ISO}" \
    -overwrite on \
    -map "${CONFIG_FILE}" /kiosk-config.txt \
    -boot_image any replay

echo "============================================================"
echo " SUCCESS! Pre-Baked Testify OS ISO Created!"
echo " Location: ${OUTPUT_ISO}"
echo " File Size: $(du -h "${OUTPUT_ISO}" | cut -f1)"
echo " SHA-256: $(sha256sum "${OUTPUT_ISO}" | cut -d' ' -f1)"
echo " Ready to flash with Rufus or BalenaEtcher"
echo "============================================================"
