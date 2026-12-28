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
xmodmap -e "keycode 64 = NoSymbol" 2>/dev/null || true  # Alt_L
xmodmap -e "keycode 108 = NoSymbol" 2>/dev/null || true # Alt_R
xmodmap -e "keycode 133 = NoSymbol" 2>/dev/null || true # Super_L (Windows key)
xmodmap -e "keycode 134 = NoSymbol" 2>/dev/null || true # Super_R
xmodmap -e "keycode 96 = NoSymbol" 2>/dev/null || true  # F12 (Inspect / DevTools)
xmodmap -e "keycode 95 = NoSymbol" 2>/dev/null || true  # F11 (Fullscreen exit)
xmodmap -e "keycode 71 = NoSymbol" 2>/dev/null || true  # F5 (Manual reload)
xmodmap -e "keycode 107 = NoSymbol" 2>/dev/null || true # PrtScn / SysRq (Screenshot ban)
xmodmap -e "keycode 67 = NoSymbol" 2>/dev/null || true  # F1 (Help menu)
xmodmap -e "keycode 70 = NoSymbol" 2>/dev/null || true  # F4 (Alt+F4 double trap)

# Kill any external displays (HDMI, DisplayPort, VGA) to prevent dual-screen cheating
for port in $(xrandr 2>/dev/null | grep -E ' (connected|disconnected)' | grep -v -E '^(eDP|LVDS)' | awk '{print $1}'); do
    xrandr --output "$port" --off 2>/dev/null || true
done

# Continuous Display Hotplug Watchdog: Kills any external monitor connected mid-exam
(while true; do
    for port in $(xrandr 2>/dev/null | grep ' connected' | grep -v -E '^(eDP|LVDS)' | awk '{print $1}'); do
        xrandr --output "$port" --off 2>/dev/null || true
    done
    sleep 2
done) &

# Automatically detect display resolution dynamically to fit any lab monitor
xrandr --auto 2>/dev/null || true
DETECTED_RES=$(xrandr 2>/dev/null | grep '\*' | awk '{print $1}' | head -n 1)
SCREEN_WIDTH=$(echo "$DETECTED_RES" | cut -d'x' -f1)
SCREEN_HEIGHT=$(echo "$DETECTED_RES" | cut -d'x' -f2)
SCREEN_WIDTH="${SCREEN_WIDTH:-1920}"
SCREEN_HEIGHT="${SCREEN_HEIGHT:-1080}"

# Prioritize hardened native compiled launcher (R8/ProGuard style binary with XOR obfuscation)
if [ -x /usr/local/bin/testify-launcher ]; then
    exec /usr/local/bin/testify-launcher "$SCREEN_WIDTH" "$SCREEN_HEIGHT" "https://testify.software/student-login?kiosk=1"
fi

# Launch Chromium in hardened kiosk mode pointing directly to Testify
# User-Agent identifies client as TestifyOS with daily cryptographic hardware signature
# Optional legacy build-time secret from /etc/testify/os_secret (never hardcoded in Git)
OS_SECRET=""
if [ -f /etc/testify/os_secret ]; then
    OS_SECRET=$(cat /etc/testify/os_secret | tr -d '\r\n')
fi
OS_DATE=$(date -u +%Y-%m-%d)
OS_SIG=""
if [ -n "$OS_SECRET" ]; then
    OS_SIG=$(echo -n "${OS_SECRET}:${OS_DATE}" | sha256sum | awk '{print $1}')
fi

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
    --autoplay-policy=no-user-gesture-required \
    --use-fake-ui-for-media-stream \
    --use-gl=angle \
    --use-angle=swiftshader \
    --enable-webgl \
    --ignore-gpu-blocklist \
    --user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 TestifyOS/1.0 TestifySig/${OS_SIG}" \
    --app="https://testify.software/student-login?kiosk=1"
