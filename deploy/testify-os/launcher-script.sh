#!/bin/sh
# Testify OS - Secured Launch Sequence
# Dynamic display auto-resolution detection
xrandr --auto 2>/dev/null || true
DETECTED_RES=$(xrandr 2>/dev/null | grep '\*' | awk '{print $1}' | head -n 1)
if [ -n "$DETECTED_RES" ]; then
    WIDTH=$(echo "$DETECTED_RES" | cut -d'x' -f1)
    HEIGHT=$(echo "$DETECTED_RES" | cut -d'x' -f2)
else
    WIDTH="${1:-1920}"
    HEIGHT="${2:-1080}"
fi
TARGET_URL="${3:-file:///home/student/splash.html}"

# Dynamic Daily Hardware Signature (read from /etc/testify/os_secret if provisioned; never hardcoded in Git)
OS_SECRET=""
if [ -f /etc/testify/os_secret ]; then
    OS_SECRET=$(cat /etc/testify/os_secret | tr -d '\r\n')
fi
OS_DATE=$(date -u +%Y-%m-%d)
OS_SIG=""
if [ -n "$OS_SECRET" ]; then
    OS_SIG=$(echo -n "${OS_SECRET}:${OS_DATE}" | sha256sum | awk '{print $1}')
fi

while true; do
    chromium-browser \
        --user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 TestifyOS/1.0 TestifySig/${OS_SIG}" \
        --no-first-run \
        --no-sandbox \
        --kiosk \
        --start-fullscreen \
        --window-position=0,0 \
        --window-size=${WIDTH},${HEIGHT} \
        --noerrdialogs \
        --disable-infobars \
        --disable-session-crashed-bubble \
        --disable-features=TranslateUI,PinchToZoom \
        --disable-dev-tools \
        --disable-pinch \
        --disable-plugins \
        --disable-extensions \
        --disable-notifications \
        --overscroll-history-navigation=0 \
        --check-for-update-interval=31536000 \
        --autoplay-policy=no-user-gesture-required \
        --allow-file-access-from-files \
        --use-fake-ui-for-media-stream \
        --enable-offline-auto-reload \
        --enable-offline-auto-reload-visible-only \
        "$TARGET_URL"
    sleep 0.2
done
