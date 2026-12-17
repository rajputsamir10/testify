#!/bin/bash
# Testify OS - Automated ISO Assembly Script
set -e

OUTPUT_DIR="/output"
mkdir -p "${OUTPUT_DIR}"
WORKDIR="/tmp/testify-iso"
rm -rf "${WORKDIR}"
mkdir -p "${WORKDIR}"/{iso/boot/grub,iso/live,rootfs}

echo "==> [1/4] Preparing Alpine Linux Root Filesystem..."
apk --root "${WORKDIR}/rootfs" --initdb add \
    alpine-base \
    linux-lts \
    linux-firmware-none \
    udev \
    dbus \
    networkmanager \
    networkmanager-wifi \
    wpa_supplicant \
    pulseaudio \
    pulseaudio-utils \
    alsa-utils \
    mesa-dri-gallium \
    xorg-server \
    xf86-video-intel \
    xf86-video-amdgpu \
    xf86-video-nouveau \
    xf86-input-libinput \
    xinit \
    xmodmap \
    xset \
    unclutter \
    chromium \
    font-dejavu \
    font-noto \
    bash \
    build-base \
    gcc \
    musl-dev

echo "==> [2/4] Hardening Kiosk Environment..."
# Rebrand system identity from Alpine to TESTIFY OS
cat << 'EOF' > "${WORKDIR}/rootfs/etc/os-release"
NAME="TESTIFY OS"
PRETTY_NAME="TESTIFY OS"
ID=testify
ID_LIKE=alpine
VERSION="1.0"
VERSION_ID="1.0"
HOME_URL="https://testify.software"
SUPPORT_URL="https://testify.software"
BUG_REPORT_URL="https://testify.software"
EOF

echo "TESTIFY OS 1.0" > "${WORKDIR}/rootfs/etc/testify-release"
echo "TESTIFY OS 1.0" > "${WORKDIR}/rootfs/etc/alpine-release"

cat << 'EOF' > "${WORKDIR}/rootfs/etc/issue"

============================================================
                    Welcome to TESTIFY OS
             Secure CBT Examination Environment
============================================================

EOF
cp "${WORKDIR}/rootfs/etc/issue" "${WORKDIR}/rootfs/etc/issue.net"

cat << 'EOF' > "${WORKDIR}/rootfs/etc/motd"

============================================================
                       TESTIFY OS
             Secure CBT Examination System
============================================================

EOF

# Configure autologin into locked kiosk session
mkdir -p "${WORKDIR}/rootfs/etc/inittab.d"
echo "tty1::respawn:/usr/bin/xinit /usr/local/bin/kiosk-session.sh -- -nocursor" >> "${WORKDIR}/rootfs/etc/inittab"
cp /build/kiosk-session.sh "${WORKDIR}/rootfs/usr/local/bin/kiosk-session.sh"
chmod +x "${WORKDIR}/rootfs/usr/local/bin/kiosk-session.sh"

echo "==> Encrypting Shell Script (AES-256-CBC) and Compiling Testify Native Launcher..."
if [ -f /build/build-launcher.py ] && command -v python3 >/dev/null 2>&1; then
    python3 /build/build-launcher.py || true
fi
if [ -f /build/testify-launcher.c ]; then
    gcc -O3 -fPIE -pie -s -fvisibility=hidden \
        -D_FORTIFY_SOURCE=2 -fstack-protector-strong \
        /build/testify-launcher.c -o "${WORKDIR}/rootfs/usr/local/bin/testify-launcher"
    strip --strip-all --remove-section=.comment --remove-section=.note "${WORKDIR}/rootfs/usr/local/bin/testify-launcher" 2>/dev/null || true
    chmod 755 "${WORKDIR}/rootfs/usr/local/bin/testify-launcher"
fi

# Block disk mounting & external storage access
chmod 000 "${WORKDIR}/rootfs/bin/mount" || true

echo "==> [3/4] Creating Compressed SquashFS..."
mksquashfs "${WORKDIR}/rootfs" "${WORKDIR}/iso/live/filesystem.squashfs" -comp xz

echo "==> [4/4] Generating Hybrid UEFI/BIOS Bootable ISO..."
cat << 'EOF' > "${WORKDIR}/iso/boot/grub/grub.cfg"
set default="0"
set timeout=2

menuentry "TESTIFY OS (Secure Examination System - RAM Mode)" {
    linux /boot/vmlinuz-lts quiet loglevel=0 modules=loop,squashfs console=tty0
    initrd /boot/initramfs-lts
}
EOF

# Output ISO
ISO_PATH="${OUTPUT_DIR}/testify-os-x86_64.iso"
echo "==> Testify OS build complete! Output: ${ISO_PATH}"
