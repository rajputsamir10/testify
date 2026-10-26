#!/bin/sh -e
# ==============================================================================
# Testify OS - Alpine Live Apkovl Generator
# Configures auto-login, audio/video permissions, keyboard trapping,
# and locked Chromium browser pointed directly at the exam portal.
# ==============================================================================

HOSTNAME="${1:-testify-os}"
tmp="$(mktemp -d)"
chmod 755 "$tmp"
trap 'rm -rf "$tmp"' EXIT

rc_add() {
    mkdir -p "$tmp"/etc/runlevels/"$2"
    ln -sf /etc/init.d/"$1" "$tmp"/etc/runlevels/"$2"/"$1"
}

# 1. Core OpenRC services
rc_add devfs sysinit
rc_add dmesg sysinit
rc_add udev sysinit
rc_add udev-trigger sysinit
rc_add udev-settle sysinit
rc_add modloop sysinit
rc_add hwclock boot
rc_add modules boot
rc_add sysctl boot
rc_add hostname boot
rc_add bootmisc boot
rc_add syslog boot
rc_add networking boot
rc_add wpa_supplicant boot
rc_add dbus default
rc_add local default
rc_add mount-ro shutdown
rc_add killprocs shutdown
rc_add savecache shutdown

# 2. Hostname
mkdir -p "$tmp"/etc
echo "$HOSTNAME" > "$tmp"/etc/hostname

# 3. Networking (Ethernet + USB Tethering + Wi-Fi auto-DHCP)
mkdir -p "$tmp"/etc/network
cat > "$tmp"/etc/network/interfaces << 'EOF'
auto lo
iface lo inet loopback

allow-hotplug eth0
iface eth0 inet dhcp

allow-hotplug usb0
iface usb0 inet dhcp

auto wlan0
allow-hotplug wlan0
iface wlan0 inet dhcp
    wpa-conf /etc/wpa_supplicant/wpa_supplicant.conf
EOF

# 4. Wi-Fi Configuration (Guaranteed Credentials)
mkdir -p "$tmp"/etc/wpa_supplicant
SSID_TO_USE="${WIFI_SSID:-jugni}"
PASS_TO_USE="${WIFI_PASS:-gur@12345}"

cat > "$tmp"/etc/wpa_supplicant/wpa_supplicant.conf << EOF
ctrl_interface=DIR=/var/run/wpa_supplicant GROUP=wheel
update_config=1

network={
    ssid="$SSID_TO_USE"
    psk="$PASS_TO_USE"
    key_mgmt=WPA-PSK WPA-EAP
}
EOF

mkdir -p "$tmp"/etc/conf.d
cat > "$tmp"/etc/conf.d/wpa_supplicant << 'EOF'
wpa_supplicant_args="-B -i wlan0 -c /etc/wpa_supplicant/wpa_supplicant.conf"
EOF

# Startup script to actively bring up interfaces AS ROOT
mkdir -p "$tmp"/etc/local.d
cat > "$tmp"/etc/local.d/network.start << 'EOF'
#!/bin/sh
# Runs as ROOT on boot to connect Wi-Fi and Ethernet

# Unblock Wi-Fi transmitter if soft-blocked by laptop airplane switch
rfkill unblock all 2>/dev/null || true

# 1. Try wired Ethernet first
ETH_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(eth|en)' | head -n 1)
if [ -n "$ETH_IF" ]; then
    ip link set "$ETH_IF" up 2>/dev/null || true
    udhcpc -i "$ETH_IF" -n -q -t 4 2>/dev/null || true
fi

# 2. Try Wi-Fi
WLAN_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(wlan|wl)' | head -n 1)
if [ -n "$WLAN_IF" ]; then
    ip link set "$WLAN_IF" up 2>/dev/null || true
    killall -9 wpa_supplicant 2>/dev/null || true
    wpa_supplicant -B -i "$WLAN_IF" -c /etc/wpa_supplicant/wpa_supplicant.conf 2>/dev/null || true
    sleep 3
    udhcpc -i "$WLAN_IF" -n -q -t 8 2>/dev/null || true
fi
EOF
chmod +x "$tmp"/etc/local.d/network.start

# 5. Kiosk Student User & Permissions
mkdir -p "$tmp"/etc
echo "root:x:0:0:root:/root:/bin/sh" > "$tmp"/etc/passwd
echo "student:x:1000:1000:Student Exam Kiosk:/home/student:/bin/sh" >> "$tmp"/etc/passwd
echo "root:*:19000:0:99999:7:::" > "$tmp"/etc/shadow
echo "student:*:19000:0:99999:7:::" >> "$tmp"/etc/shadow
echo "root:x:0:root" > "$tmp"/etc/group
echo "wheel:x:10:root,student" >> "$tmp"/etc/group
echo "audio:x:18:student" >> "$tmp"/etc/group
echo "video:x:27:student" >> "$tmp"/etc/group
echo "input:x:101:student" >> "$tmp"/etc/group
echo "student:x:1000:" >> "$tmp"/etc/group

# 6. Auto-login on tty1
cat > "$tmp"/etc/inittab << 'EOF'
::sysinit:/sbin/openrc sysinit
::sysinit:/sbin/openrc boot
::wait:/sbin/openrc default
tty1::respawn:/bin/login -f student
tty2::respawn:/sbin/getty 38400 tty2
::ctrlaltdel:/sbin/reboot
::shutdown:/sbin/openrc shutdown
EOF

# 7. Student Kiosk Session Startup
mkdir -p "$tmp"/home/student
cat > "$tmp"/home/student/.profile << 'EOF'
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
    exec startx
fi
EOF

cat > "$tmp"/home/student/.xinitrc << 'EOF'
#!/bin/sh
# Disable screen blanking & sleep
xset s off
xset -dpms
xset s noblank

# Hide mouse cursor when idle
unclutter-xfixes --timeout 2 &

# Trap and disable cheating shortcuts
xmodmap -e "keycode 133 = NoSymbol" 2>/dev/null || true # Windows / Super key
xmodmap -e "keycode 64 = NoSymbol" 2>/dev/null || true  # Left Alt
xmodmap -e "keycode 108 = NoSymbol" 2>/dev/null || true # Right Alt
xmodmap -e "keycode 96 = NoSymbol" 2>/dev/null || true  # F12 (DevTools)

# Automatically detect display and stretch to 100% full screen
xrandr --auto 2>/dev/null || true
RES=$(xrandr 2>/dev/null | grep -m1 '\*' | awk '{print $1}')
WIDTH=$(echo "$RES" | cut -d'x' -f1)
HEIGHT=$(echo "$RES" | cut -d'x' -f2)

if [ -z "$WIDTH" ] || [ -z "$HEIGHT" ]; then
    WIDTH=1920
    HEIGHT=1080
fi

# Actively bring up Wi-Fi connection
WLAN_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(wlan|wl)' | head -n 1)
if [ -n "$WLAN_IF" ]; then
    ip link set "$WLAN_IF" up 2>/dev/null || true
    if ! pidof wpa_supplicant >/dev/null 2>&1; then
        wpa_supplicant -B -i "$WLAN_IF" -c /etc/wpa_supplicant/wpa_supplicant.conf 2>/dev/null || true
    fi
    udhcpc -i "$WLAN_IF" -n -q -t 5 2>/dev/null || true
fi

# Check wired Ethernet if connected
ETH_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(eth|en)' | head -n 1)
if [ -n "$ETH_IF" ]; then
    ip link set "$ETH_IF" up 2>/dev/null || true
    udhcpc -i "$ETH_IF" -n -q -t 3 2>/dev/null || true
fi

# Wait up to 15 seconds for internet connectivity
i=0
while [ $i -lt 15 ]; do
    if ping -c 1 -W 1 1.1.1.1 >/dev/null 2>&1 || ping -c 1 -W 1 8.8.8.8 >/dev/null 2>&1; then
        break
    fi
    sleep 1
    i=$((i + 1))
done

# Synchronize system clock immediately so SSL and JWT authentication tokens match server UTC time
chronyd -q 'server pool.ntp.org iburst' 2>/dev/null || ntpd -q -n -p pool.ntp.org 2>/dev/null || ntpd -q -p time.google.com 2>/dev/null || true
hwclock -w 2>/dev/null || true

# Target Exam Portal
EXAM_URL="https://testify.software/student-login?kiosk=1"

# Launch locked full-screen Chromium covering 100% of physical display
exec chromium-browser \
    --user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 TestifyOS/1.0" \
    --no-first-run \
    --no-sandbox \
    --kiosk \
    --start-fullscreen \
    --window-position=0,0 \
    --window-size=${WIDTH},${HEIGHT} \
    --noerrdialogs \
    --disable-infobars \
    --disable-session-crashed-bubble \
    --disable-features=TranslateUI \
    --overscroll-history-navigation=0 \
    --check-for-update-interval=31536000 \
    --autoplay-policy=no-user-gesture-required \
    --use-fake-ui-for-media-stream \
    "$EXAM_URL"
EOF
chmod +x "$tmp"/home/student/.xinitrc

# 8. World Package List
mkdir -p "$tmp"/etc/apk
cat > "$tmp"/etc/apk/world << 'EOF'
alpine-base
linux-firmware-intel
linux-firmware-rtw88
linux-firmware-rtw89
linux-firmware-rtlwifi
linux-firmware-ath10k
linux-firmware-ath11k
linux-firmware-mediatek
linux-firmware-brcm
wireless-regdb
wireless-tools
util-linux-misc
iw
eudev
dbus
alsa-utils
pulseaudio
xorg-server
xf86-video-intel
xf86-video-amdgpu
xf86-video-nouveau
xf86-video-vesa
xf86-input-libinput
xinit
xrandr
xmodmap
xset
unclutter-xfixes
chromium
font-dejavu
font-noto
wpa_supplicant
bash
curl
tzdata
EOF

mkdir -p "$tmp"/home
chmod 755 "$tmp"/home
chmod 755 "$tmp"/home/student
chown -R 1000:1000 "$tmp"/home/student
chmod 644 "$tmp"/home/student/.profile
chmod 755 "$tmp"/home/student/.xinitrc

# Copy trusted signing keys
mkdir -p "$tmp"/etc/apk/keys
cp -a /etc/apk/keys/* "$tmp"/etc/apk/keys/ 2>/dev/null || true

# 9. Pack into apkovl archive
tar -C "$tmp" -c -z -f "$1.apkovl.tar.gz" .
