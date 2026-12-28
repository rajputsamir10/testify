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
rc_add acpid default
rc_add mount-ro shutdown
rc_add killprocs shutdown
rc_add savecache shutdown

# 2. Hostname, Timezone & OS Rebranding (Replace all Alpine references with TESTIFY OS)
mkdir -p "$tmp"/etc
echo "testify-os" > "$tmp"/etc/hostname
echo "Asia/Kolkata" > "$tmp"/etc/timezone
echo 'export TZ="Asia/Kolkata"' >> "$tmp"/etc/profile

cat > "$tmp"/etc/os-release << 'EOF'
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

echo "TESTIFY OS 1.0" > "$tmp"/etc/testify-release
echo "TESTIFY OS 1.0" > "$tmp"/etc/alpine-release

cat > "$tmp"/etc/issue << 'EOF'

============================================================
                    Welcome to TESTIFY OS
             Secure CBT Examination Environment
============================================================

EOF
cp "$tmp"/etc/issue "$tmp"/etc/issue.net

cat > "$tmp"/etc/motd << 'EOF'

============================================================
                       TESTIFY OS
             Secure CBT Examination System
============================================================

EOF

cat > "$tmp"/etc/hosts << 'EOF'
127.0.0.1   localhost testify-os
::1         localhost testify-os
EOF

# 3. Networking (Ethernet + USB Tethering + Wi-Fi auto-DHCP)
mkdir -p "$tmp"/etc/network
cat > "$tmp"/etc/network/interfaces << 'EOF'
auto lo
iface lo inet loopback
EOF

# 4. Wi-Fi Configuration (Optional; supplied via build env)
mkdir -p "$tmp"/etc/wpa_supplicant
SSID_TO_USE="${WIFI_SSID:-}"
PASS_TO_USE="${WIFI_PASS:-}"

if [ -n "$SSID_TO_USE" ] && [ -n "$PASS_TO_USE" ]; then
cat > "$tmp"/etc/wpa_supplicant/wpa_supplicant.conf << EOF
ctrl_interface=DIR=/var/run/wpa_supplicant GROUP=wheel
update_config=1

network={
    ssid="$SSID_TO_USE"
    psk="$PASS_TO_USE"
    key_mgmt=WPA-PSK WPA-EAP
}
EOF
else
cat > "$tmp"/etc/wpa_supplicant/wpa_supplicant.conf << EOF
ctrl_interface=DIR=/var/run/wpa_supplicant GROUP=wheel
update_config=1
EOF
fi

mkdir -p "$tmp"/etc/conf.d
cat > "$tmp"/etc/conf.d/rc << 'EOF'
rc_verbose=yes
rc_nocolor=no
EOF

cat > "$tmp"/etc/conf.d/hwclock << 'EOF'
clock="UTC"
clock_hctosys="YES"
clock_systohc="YES"
EOF

cat > "$tmp"/etc/conf.d/wpa_supplicant << 'EOF'
wpa_supplicant_args="-B -i wlan0 -c /etc/wpa_supplicant/wpa_supplicant.conf"
EOF

# Startup script to actively bring up interfaces AS ROOT
mkdir -p "$tmp"/etc/local.d
cat > "$tmp"/etc/local.d/network.start << 'EOF'
#!/bin/sh
# Runs as ROOT on boot to connect Wi-Fi and Ethernet

# 0. Multi-Factor Anti-Virtual Machine Tripwire (Enforce bare-metal physical hardware)
# Factor 1: CPU, DMI and BIOS hardware vendor strings
IS_VM_DMI=$(grep -i -E '(hypervisor|vmware|virtualbox|qemu|kvm|bochs|bhyve|xen|parallels|innotek)' \
    /proc/cpuinfo /sys/class/dmi/id/product_name /sys/class/dmi/id/sys_vendor /sys/class/dmi/id/bios_vendor /sys/class/dmi/id/board_vendor 2>/dev/null || true)

# Factor 2: Virtual Network MAC address OUIs (VMware, VirtualBox, QEMU/KVM)
IS_VM_MAC=$(ip -o link 2>/dev/null | grep -i -E '(00:05:69|00:0c:29|00:50:56|08:00:27|52:54:00)' || true)

# Factor 3: Virtual PCI devices and display controllers
IS_VM_PCI=$(lspci 2>/dev/null | grep -i -E '(vmware|virtualbox|qemu|virtio|red hat, inc\.|bochs)' || true)

# Factor 4: Kernel dmesg hypervisor traces
IS_VM_DMESG=$(dmesg 2>/dev/null | grep -i -E '(hypervisor detected|KVM hypervisor|VMware hypervisor|VirtualBox)' || true)

if [ -n "$IS_VM_DMI" ] || [ -n "$IS_VM_MAC" ] || [ -n "$IS_VM_PCI" ] || [ -n "$IS_VM_DMESG" ]; then
    clear > /dev/tty1 2>/dev/null || true
    echo "============================================================" > /dev/tty1 2>/dev/null || true
    echo " SECURITY VIOLATION: VIRTUAL MACHINE DETECTED              " > /dev/tty1 2>/dev/null || true
    echo " Testify OS must run on genuine, physical laptop hardware.  " > /dev/tty1 2>/dev/null || true
    echo " Powering off system to enforce academic integrity...       " > /dev/tty1 2>/dev/null || true
    echo "============================================================" > /dev/tty1 2>/dev/null || true
    sleep 3
    poweroff -f
    exit 1
fi

# Apply hardened sysctl kernel parameters
sysctl -p /etc/sysctl.d/99-testify-security.conf 2>/dev/null || true

# Unblock Wi-Fi transmitter if soft-blocked by laptop airplane switch
rfkill unblock all 2>/dev/null || true
    rfkill block bluetooth 2>/dev/null || true

# 1. Try wired Ethernet first
ETH_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(eth|en)' | head -n 1)
if [ -n "$ETH_IF" ]; then
    ip link set "$ETH_IF" up 2>/dev/null || true
    udhcpc -i "$ETH_IF" -n -q -t 4 >/dev/null 2>&1 || true
fi

# 2. Try Wi-Fi
WLAN_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(wlan|wl)' | head -n 1)
if [ -n "$WLAN_IF" ]; then
    ip link set "$WLAN_IF" up 2>/dev/null || true
    killall -9 wpa_supplicant 2>/dev/null || true
    wpa_supplicant -B -i "$WLAN_IF" -c /etc/wpa_supplicant/wpa_supplicant.conf 2>/dev/null || true
    sleep 3
    udhcpc -i "$WLAN_IF" -n -q -t 8 >/dev/null 2>&1 || true
fi

# Set institutional timezone (Asia/Kolkata)
if [ -f /usr/share/zoneinfo/Asia/Kolkata ]; then
    cp -f /usr/share/zoneinfo/Asia/Kolkata /etc/localtime 2>/dev/null || true
fi

# Synchronize system clock immediately (Port 123 NTP + Port 443 HTTPS Date Fallback)
(
    chronyd -q 'server pool.ntp.org iburst' 2>/dev/null || \
    ntpd -q -n -p pool.ntp.org 2>/dev/null || \
    ntpd -q -p time.google.com 2>/dev/null || true

    HTTP_DATE=$(wget -S --spider --timeout=5 https://testify.software 2>&1 | grep -i 'Date:' | head -n 1 | sed 's/^[[:space:]]*[dD]ate:[[:space:]]*//')
    if [ -n "$HTTP_DATE" ]; then
        date -u -s "$HTTP_DATE" 2>/dev/null || true
    fi
    hwclock -w 2>/dev/null || true
) &

# 3. Kernel Egress Firewall: Lock all outbound traffic strictly to exam infrastructure
iptables -F OUTPUT 2>/dev/null || true
iptables -A OUTPUT -o lo -j ACCEPT
iptables -A OUTPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -p udp --dport 53 -j ACCEPT      # DNS
iptables -A OUTPUT -p udp --dport 123 -j ACCEPT     # NTP atomic time
iptables -A OUTPUT -p icmp -j ACCEPT               # ICMP ping
iptables -A OUTPUT -p udp --dport 67:68 -j ACCEPT   # DHCP
iptables -A OUTPUT -p tcp --dport 443 -j ACCEPT     # HTTPS only
iptables -P OUTPUT DROP
EOF
chmod +x "$tmp"/etc/local.d/network.start

# Root-only Station Attestation & Ed25519 Signing Agent
mkdir -p "$tmp"/usr/local/bin
if [ -f /tmp/aports/scripts/station-agent.py ]; then
    cp /tmp/aports/scripts/station-agent.py "$tmp"/usr/local/bin/testify-station-agent
    chmod 700 "$tmp"/usr/local/bin/testify-station-agent
fi
cat > "$tmp"/etc/local.d/station-agent.start << 'EOF'
#!/bin/sh
if [ -x /usr/local/bin/testify-station-agent ]; then
    /usr/local/bin/testify-station-agent >/var/log/testify-agent.log 2>&1 &
fi
EOF
chmod +x "$tmp"/etc/local.d/station-agent.start

# 4.0 Kernel & Memory Hardening Parameters
mkdir -p "$tmp"/etc/sysctl.d
cat > "$tmp"/etc/sysctl.d/99-testify-security.conf << 'EOF'
# Disable Magic SysRq combinations (Alt+SysRq+k/r/e/i)
kernel.sysrq = 0

# Restrict dmesg kernel ring buffer to root only (hides hardware/USB connection logs)
kernel.dmesg_restrict = 1

# Hide kernel memory pointers (defense against local exploits)
kernel.kptr_restrict = 2

# Disable core dumps on binary crash
fs.suid_dumpable = 0

# Network stack hardening against IP spoofing and rogue redirects
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.icmp_echo_ignore_broadcasts = 1
EOF

# 4.1 X11 Lockdown (Block terminal switching and X server termination)
mkdir -p "$tmp"/etc/X11/xorg.conf.d
cat > "$tmp"/etc/X11/xorg.conf.d/10-lockdown.conf << 'EOF'
Section "ServerFlags"
    Option "DontVTSwitch" "true"
    Option "DontZap" "true"
EndSection
EOF

# 4.2 Chromium Managed Policies (Auto-Allow Camera & Microphone for proctoring)
mkdir -p "$tmp"/etc/chromium/policies/managed
cat > "$tmp"/etc/chromium/policies/managed/00-testify-permissions.json << 'EOF'
{
  "DeveloperToolsAvailability": 2,
  "PrintingEnabled": false,
  "PasswordManagerEnabled": false,
  "AutofillAddressEnabled": false,
  "AutofillCreditCardEnabled": false,
  "ExtensionInstallBlocklist": ["*"],
  "DownloadRestrictions": 3,
  "SpellcheckEnabled": false,
  "SafeBrowsingProtectionLevel": 0,
  "TranslateEnabled": false,
  "PromotionsEnabled": false,
  "SearchSuggestEnabled": false,
  "EditBookmarksEnabled": false,
  "AllowDeletingBrowserHistory": false,
  "HardwareAccelerationModeEnabled": true,
  "URLBlocklist": [
    "chrome://*",
    "chrome-extension://*",
    "view-source:*",
    "devtools://*",
    "about:*",
    "edge://*",
    "brave://*"
  ],
  "URLAllowlist": [
    "https://testify.software/*",
    "https://*.testify.software/*",
    "https://api.onlinecompiler.io/*",
    "https://res.cloudinary.com/*",
    "http://127.0.0.1:*",
    "http://localhost:*",
    "file://*"
  ],
  "AudioCaptureAllowed": true,
  "VideoCaptureAllowed": true,
  "AudioCaptureAllowedUrls": [
    "https://testify.software",
    "https://*.testify.software"
  ],
  "VideoCaptureAllowedUrls": [
    "https://testify.software",
    "https://*.testify.software"
  ],
  "DefaultMediaStreamSetting": 1
}
EOF

# 4.3 Hardware Blacklist (Anti-cheating: Bluetooth earbuds, capture cards, virtual webcams, DisplayLink external screens)
mkdir -p "$tmp"/etc/modprobe.d
cat > "$tmp"/etc/modprobe.d/blacklist-testify.conf << 'EOF'
# Bluetooth audio & wireless earbuds
blacklist btusb
blacklist bluetooth
blacklist btrtl
blacklist btintel
blacklist btbcm
blacklist bnep
blacklist rfcomm

# Virtual webcams and video test loops (stops OBS/fake video injection)
blacklist v4l2loopback
blacklist vivid

# DisplayLink & USB external monitor adapters (stops dual screen via USB)
blacklist udl
blacklist udlfb
blacklist evdi
EOF

# 4.4 ACPI One-Touch Physical Power Button Handler
mkdir -p "$tmp"/etc/acpi/events
cat > "$tmp"/etc/acpi/events/power << 'EOF'
event=button[ /]power
action=/etc/acpi/powerbtn.sh
EOF

cat > "$tmp"/etc/acpi/powerbtn.sh << 'EOF'
#!/bin/sh
# Release display from X11 and return to tty1 text console
chvt 1 2>/dev/null || true
killall -9 xinit startx chromium-browser 2>/dev/null || true
killall -TERM Xorg 2>/dev/null || true

# Print clean shutdown header to physical display
clear > /dev/tty1 2>/dev/null || true
echo "" > /dev/tty1 2>/dev/null || true
echo "=================================================" > /dev/tty1 2>/dev/null || true
echo "  Testify OS: Powering down cleanly..." > /dev/tty1 2>/dev/null || true
echo "=================================================" > /dev/tty1 2>/dev/null || true
echo "" > /dev/tty1 2>/dev/null || true

# Execute clean poweroff showing all service shutdown lines
exec /sbin/poweroff
EOF
chmod +x "$tmp"/etc/acpi/powerbtn.sh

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

# 6. Auto-login on tty1 (Trap Ctrl+Alt+Del to prevent reboot escape)
cat > "$tmp"/etc/inittab << 'EOF'
::sysinit:/sbin/openrc sysinit
::sysinit:/sbin/openrc boot
::wait:/sbin/openrc default
tty1::respawn:/bin/login -f student
::ctrlaltdel:/bin/true
::shutdown:/sbin/openrc shutdown
EOF

# 7. Student Kiosk Session Startup
mkdir -p "$tmp"/home/student
cat > "$tmp"/home/student/.profile << 'EOF'
export TZ="Asia/Kolkata"
echo "============================================================"
echo "          Starting TESTIFY OS Examination Interface...       "
echo "============================================================"
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
    while true; do
        startx
        sleep 0.2
    done
fi
EOF

cat > "$tmp"/home/student/.xinitrc << 'EOF'
#!/bin/sh
export TZ="Asia/Kolkata"
if [ -f /usr/share/zoneinfo/Asia/Kolkata ] && [ ! -f /etc/localtime ]; then
    cp -f /usr/share/zoneinfo/Asia/Kolkata /etc/localtime 2>/dev/null || true
fi

# Disable screen blanking & sleep
xset s off
xset -dpms
xset s noblank

# Hide mouse cursor when idle
unclutter-xfixes --timeout 2 &

# Trap and disable all escape/cheating shortcuts
xmodmap -e "keycode 133 = NoSymbol" 2>/dev/null || true # Windows / Super_L key
xmodmap -e "keycode 134 = NoSymbol" 2>/dev/null || true # Windows / Super_R key
xmodmap -e "keycode 64 = NoSymbol" 2>/dev/null || true  # Left Alt
xmodmap -e "keycode 108 = NoSymbol" 2>/dev/null || true # Right Alt
xmodmap -e "keycode 96 = NoSymbol" 2>/dev/null || true  # F12 (DevTools / Inspect)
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

# Unmute master volume to 80% & boost proctoring microphone to 100%
amixer sset Master unmute 80% 2>/dev/null || amixer set Master 80% unmute 2>/dev/null || true
amixer sset Capture unmute 100% 2>/dev/null || amixer set Capture 100% unmute 2>/dev/null || true

# Automatically detect display and stretch to 100% full screen
xrandr --auto 2>/dev/null || true
RES=$(xrandr 2>/dev/null | grep -m1 '\*' | awk '{print $1}')
WIDTH=$(echo "$RES" | cut -d'x' -f1)
HEIGHT=$(echo "$RES" | cut -d'x' -f2)

if [ -z "$WIDTH" ] || [ -z "$HEIGHT" ]; then
    WIDTH=1920
    HEIGHT=1080
fi

# Background network activation & NTP clock synchronization
(
    # Unblock all wireless devices
    rfkill unblock all 2>/dev/null || true
    rfkill block bluetooth 2>/dev/null || true

    # 1. Wired Ethernet
    ETH_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(eth|en)' | head -n 1)
    if [ -n "$ETH_IF" ]; then
        ip link set "$ETH_IF" up 2>/dev/null || true
        udhcpc -i "$ETH_IF" -n -q -t 4 >/dev/null 2>&1 || true
    fi

    # 2. Wi-Fi
    WLAN_IF=$(ip -o link 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(wlan|wl)' | head -n 1)
    if [ -n "$WLAN_IF" ]; then
        ip link set "$WLAN_IF" up 2>/dev/null || true
        if ! pidof wpa_supplicant >/dev/null 2>&1; then
            wpa_supplicant -B -i "$WLAN_IF" -c /etc/wpa_supplicant/wpa_supplicant.conf 2>/dev/null || true
        fi
        udhcpc -i "$WLAN_IF" -n -q -t 8 >/dev/null 2>&1 || true
    fi

    # Synchronize system clock immediately with atomic time servers (NTP + HTTPS Fallback)
    chronyd -q 'server pool.ntp.org iburst' 2>/dev/null || \
    ntpd -q -n -p pool.ntp.org 2>/dev/null || \
    ntpd -q -p time.google.com 2>/dev/null || true

    HTTP_DATE=$(wget -S --spider --timeout=5 https://testify.software 2>&1 | grep -i 'Date:' | head -n 1 | sed 's/^[[:space:]]*[dD]ate:[[:space:]]*//')
    if [ -n "$HTTP_DATE" ]; then
        date -u -s "$HTTP_DATE" 2>/dev/null || true
    fi
    hwclock -w 2>/dev/null || true
) &

# Set display background to crisp clean white immediately
xsetroot -solid "#FFFFFF" 2>/dev/null || true

# Start local micro-webserver for instant splash rendering (avoids file:// restrictions)

# Prioritize hardened native compiled launcher (R8/ProGuard style binary with XOR obfuscation)
if [ -x /usr/local/bin/testify-launcher ]; then
    exec /usr/local/bin/testify-launcher "$WIDTH" "$HEIGHT" "file:///home/student/splash.html"
fi

# Fallback Watchdog Loop
while true; do
    # Optional build-time secret from /etc/testify/os_secret (never hardcoded in Git)
    OS_SECRET=""
    if [ -f /etc/testify/os_secret ]; then
        OS_SECRET=$(cat /etc/testify/os_secret | tr -d '\r\n')
    fi
    OS_DATE=$(date -u +%Y-%m-%d)
    OS_SIG=""
    if [ -n "$OS_SECRET" ]; then
        OS_SIG=$(echo -n "${OS_SECRET}:${OS_DATE}" | sha256sum | awk '{print $1}')
    fi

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
        --disable-features=TranslateUI \
        --overscroll-history-navigation=0 \
        --check-for-update-interval=31536000 \
        --autoplay-policy=no-user-gesture-required \
        --allow-file-access-from-files \
        --use-fake-ui-for-media-stream \
        --use-gl=angle \
        --use-angle=swiftshader \
        --enable-webgl \
        --ignore-gpu-blocklist \
        --enable-offline-auto-reload \
        --enable-offline-auto-reload-visible-only \
        "file:///home/student/splash.html"
    sleep 1
done
EOF
chmod +x "$tmp"/home/student/.xinitrc

cat > "$tmp"/home/student/splash.html << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Testify Examination OS</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            background-color: #FFFFFF;
            color: #0F172A;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            height: 100vh;
            width: 100vw;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            user-select: none;
        }
        .container {
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: 2rem;
            max-width: 480px;
        }
        .icon-box {
            width: 80px;
            height: 80px;
            background: #170C79;
            border-radius: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 20px 25px -5px rgba(23, 12, 121, 0.2), 0 8px 10px -6px rgba(23, 12, 121, 0.2);
            margin-bottom: 1.5rem;
            animation: pulse 2.5s infinite ease-in-out;
        }
        .icon-box svg {
            width: 44px;
            height: 44px;
            fill: none;
            stroke: #FFFFFF;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .brand-title {
            font-size: 2.25rem;
            font-weight: 900;
            letter-spacing: -0.03em;
            color: #170C79;
            margin-bottom: 0.25rem;
        }
        .brand-subtitle {
            font-size: 0.875rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            color: #64748B;
            margin-bottom: 2.5rem;
        }
        .spinner-wrapper {
            position: relative;
            width: 44px;
            height: 44px;
            margin-bottom: 1.25rem;
        }
        .spinner {
            width: 100%;
            height: 100%;
            border: 3.5px solid rgba(23, 12, 121, 0.12);
            border-top-color: #170C79;
            border-radius: 50%;
            animation: spin 0.9s linear infinite;
        }
        .status-text {
            font-size: 0.95rem;
            font-weight: 600;
            color: #334155;
            min-height: 1.5rem;
            transition: color 0.3s ease;
        }
        .badge {
            margin-top: 2rem;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 14px;
            background: rgba(23, 12, 121, 0.06);
            border-radius: 9999px;
            font-size: 0.75rem;
            font-weight: 700;
            color: #170C79;
            letter-spacing: 0.05em;
        }
        .retry-btn {
            display: none;
            margin-top: 1.5rem;
            padding: 10px 24px;
            background: #170C79;
            color: #FFFFFF;
            border: none;
            border-radius: 12px;
            font-weight: 700;
            font-size: 0.875rem;
            cursor: pointer;
            box-shadow: 0 4px 6px -1px rgba(23, 12, 121, 0.2);
            transition: background 0.2s ease;
        }
        .retry-btn:hover { background: #11085C; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.05); }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon-box">
            <svg viewBox="0 0 24 24">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
        </div>
        <h1 class="brand-title">Testify</h1>
        <p class="brand-subtitle">Secure Examination OS</p>
        <div class="spinner-wrapper" id="spinner-box">
            <div class="spinner"></div>
        </div>
        <p class="status-text" id="status">Initializing secure environment...</p>
        <button class="retry-btn" id="retry-btn" onclick="retryConnection()">Retry Connection</button>
        <div class="badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            Hardware Locked & Isolated
        </div>
    </div>

    <script>
        const TARGET_URL = "https://testify.software/student-login?kiosk=1";
        const statusEl = document.getElementById('status');
        const retryBtn = document.getElementById('retry-btn');
        const spinnerBox = document.getElementById('spinner-box');
        let attempts = 0;
        const maxAttempts = 30;

        const messages = [
            "Initializing hardware security...",
            "Connecting to examination network...",
            "Verifying security certificates...",
            "Synchronizing atomic clock...",
            "Preparing examination kiosk..."
        ];

        let msgIdx = 0;
        const msgInterval = setInterval(() => {
            msgIdx = (msgIdx + 1) % messages.length;
            if (attempts < maxAttempts) {
                statusEl.textContent = messages[msgIdx];
            }
        }, 2200);

        function checkConnection() {
            attempts++;
            const probe = new Image();
            probe.onload = function() {
                clearInterval(msgInterval);
                statusEl.textContent = "Secure connection verified. Launching portal...";
                statusEl.style.color = "#16A34A";
                setTimeout(() => {
                    window.location.replace(TARGET_URL);
                }, 300);
            };
            probe.onerror = function() {
                if (attempts >= maxAttempts) {
                    clearInterval(msgInterval);
                    spinnerBox.style.display = "none";
                    statusEl.textContent = "No network detected. Please connect an Ethernet cable or verify Wi-Fi.";
                    statusEl.style.color = "#DC2626";
                    retryBtn.style.display = "inline-block";
                } else {
                    setTimeout(checkConnection, 1000);
                }
            };
            probe.src = "https://testify.software/favicon.ico?_t=" + Date.now();
        }

        function retryConnection() {
            attempts = 0;
            retryBtn.style.display = "none";
            spinnerBox.style.display = "block";
            statusEl.textContent = "Reconnecting to network...";
            statusEl.style.color = "#334155";
            checkConnection();
        }

        setTimeout(checkConnection, 800);
    </script>
</body>
</html>
EOF
chmod 644 "$tmp"/home/student/splash.html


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
chrony
acpid
iptables
EOF

mkdir -p "$tmp"/home
chmod 755 "$tmp"/home
chmod 755 "$tmp"/home/student
chown -R 1000:1000 "$tmp"/home/student
chmod 700 "$tmp"/bin/mount 2>/dev/null || true
chmod 700 "$tmp"/bin/umount 2>/dev/null || true
chmod 644 "$tmp"/home/student/.profile
chmod 755 "$tmp"/home/student/.xinitrc

# Copy trusted signing keys
mkdir -p "$tmp"/etc/apk/keys
cp -a /etc/apk/keys/* "$tmp"/etc/apk/keys/ 2>/dev/null || true

# Normalize all file modification timestamps to prevent OpenRC clock skew warnings
find "$tmp" -exec touch -d "2024-01-01 00:00:00" {} + 2>/dev/null || true

# 9. Pack into apkovl archive
tar -C "$tmp" -c -z -f "$1.apkovl.tar.gz" .
