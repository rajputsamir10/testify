#!/bin/bash
# Testify OS - Live Kiosk Session Initialization
# Runs in single-app kiosk mode with hardware drivers and trapped keybindings

set -e

# Disable screen blanking, screensaver, and energy star features
xset s off || true
xset -dpms || true
xset s noblank || true

# Hide mouse cursor when idle
unclutter -idle 3 -root &

# Trap and disable all escape key combinations
xmodmap -e "keycode 64 = NoSymbol"  # Alt_L
xmodmap -e "keycode 108 = NoSymbol" # Alt_R
xmodmap -e "keycode 133 = NoSymbol" # Super_L (Windows key)
xmodmap -e "keycode 134 = NoSymbol" # Super_R

# Prioritize hardened native compiled launcher (R8/ProGuard style binary with XOR obfuscation)
if [ -x /usr/local/bin/testify-launcher ]; then
    exec /usr/local/bin/testify-launcher "1920" "1080" "https://testify.software/student-login?kiosk=1"
fi

# Launch Chromium in hardened kiosk mode pointing directly to Testify
# User-Agent identifies client as TestifyOS with daily cryptographic hardware signature
OS_SECRET="testify_secure_os_hw_key_2026"
OS_DATE=$(date -u +%Y-%m-%d)
OS_SIG=$(echo -n "${OS_SECRET}:${OS_DATE}" | sha256sum | awk '{print $1}')

exec chromium-browser \
    --kiosk \
    --no-first-run \
    --incognito \
    --disable-features=TranslateUI,PinchToZoom \
    --disable-plugins \
    --disable-extensions \
    --disable-dev-tools \
    --disable-session-crashed-bubble \
    --disable-pinch \
    --disable-component-update \
    --disable-notifications \
    --overscroll-history-navigation=0 \
    --check-for-update-interval=31536000 \
    --user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 TestifyOS/1.0 TestifySig/${OS_SIG}" \
    --app="https://testify.software/student-login?kiosk=1"
