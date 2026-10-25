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
WORK_DIR="/tmp/testify-kiosk-build"
BASE_ISO_URL="https://archive.org/download/porteus-kiosk-client/Porteus-Kiosk-5.5.0-x86_64.iso"
BASE_ISO="/tmp/porteus-base.iso"

mkdir -p "${OUTPUT_DIR}"
rm -rf "${WORK_DIR}"
mkdir -p "${WORK_DIR}/iso"

echo "============================================================"
echo " Building Pre-Baked Testify OS (Porteus Kiosk Edition)"
echo " Target URL: https://testify.software/student-login"
echo "============================================================"

# 1. Download Base ISO if not already downloaded
if [ ! -f "${BASE_ISO}" ]; then
    echo "==> Downloading base Porteus Kiosk ISO (~100MB)..."
    curl -fsSL --retry 3 -o "${BASE_ISO}" "${BASE_ISO_URL}"
else
    echo "==> Using existing base ISO at ${BASE_ISO}"
fi

# 2. Extract Base ISO with xorriso
echo "==> Extracting base ISO contents..."
xorriso -osirrox on -indev "${BASE_ISO}" -extract / "${WORK_DIR}/iso"

# Ensure extracted tree is writable
chmod -R u+w "${WORK_DIR}/iso"

# 3. Inject Pre-Baked Configuration
echo "==> Injecting Testify pre-baked lockdown configuration..."
if [ ! -f "${CONFIG_FILE}" ]; then
    echo "Error: ${CONFIG_FILE} not found!"
    exit 1
fi

# Porteus Kiosk checks for kiosk-config.txt at root or boot/syslinux/
cp "${CONFIG_FILE}" "${WORK_DIR}/iso/kiosk-config.txt"
if [ -d "${WORK_DIR}/iso/boot/syslinux" ]; then
    cp "${CONFIG_FILE}" "${WORK_DIR}/iso/boot/syslinux/kiosk-config.txt"
fi

# 4. Repackage into a Hybrid Bootable ISO (UEFI + BIOS)
echo "==> Repackaging into hybrid bootable ISO: ${OUTPUT_ISO}..."

# Find isohdpfx.bin from isolinux or syslinux
ISOHDPFX=""
for path in \
    /usr/lib/ISOLINUX/isohdpfx.bin \
    /usr/lib/syslinux/isohdpfx.bin \
    /usr/lib/syslinux/mbr/isohdpfx.bin \
    /usr/share/syslinux/isohdpfx.bin; do
    if [ -f "$path" ]; then
        ISOHDPFX="$path"
        break
    fi
done

MBR_OPT=()
if [ -n "$ISOHDPFX" ]; then
    MBR_OPT=("-isohybrid-mbr" "${ISOHDPFX}")
    echo "==> Found MBR hybrid sector at ${ISOHDPFX}"
fi

# Detect EFI image if present
EFI_OPT=()
if [ -f "${WORK_DIR}/iso/boot/syslinux/efi.img" ]; then
    EFI_OPT=("-eltorito-alt-boot" "-e" "boot/syslinux/efi.img" "-no-emul-boot" "-isohybrid-gpt-basdat")
    echo "==> Found EFI boot image at boot/syslinux/efi.img"
elif [ -f "${WORK_DIR}/iso/EFI/BOOT/bootx64.efi" ]; then
    EFI_OPT=("-eltorito-alt-boot" "-e" "EFI/BOOT/bootx64.efi" "-no-emul-boot" "-isohybrid-gpt-basdat")
    echo "==> Found EFI boot image at EFI/BOOT/bootx64.efi"
fi

cd "${WORK_DIR}/iso"

xorriso -as mkisofs \
    -iso-level 3 \
    -full-iso9660-filenames \
    -volid "TESTIFY_OS" \
    -appid "Testify Kiosk OS" \
    -publisher "Testify" \
    -preparer "Testify Automation" \
    "${MBR_OPT[@]}" \
    -eltorito-boot boot/syslinux/isolinux.bin \
    -eltorito-catalog boot/syslinux/boot.cat \
    -no-emul-boot \
    -boot-load-size 4 \
    -boot-info-table \
    "${EFI_OPT[@]}" \
    -output "${OUTPUT_ISO}" .

echo "============================================================"
echo " SUCCESS! Pre-Baked Testify OS ISO Created!"
echo " Location: ${OUTPUT_ISO}"
echo " File Size: $(du -h "${OUTPUT_ISO}" | cut -f1)"
echo " SHA-256: $(sha256sum "${OUTPUT_ISO}" | cut -d' ' -f1)"
echo " Ready to flash with Rufus or BalenaEtcher"
echo "============================================================"
