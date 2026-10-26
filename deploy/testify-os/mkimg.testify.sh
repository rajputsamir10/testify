profile_testify() {
    profile_standard
    title="Testify OS"
    desc="Testify Examination Operating System"
    image_ext="iso"
    arch="x86_64"
    output_format="iso"
    kernel_cmdline="modules=loop,squashfs,sd-mod,usb-storage quiet vt.global_cursor_default=0 modloop_verify=no net.ifnames=0 biosdevname=0"
    kernel_addons=""
    apkovl="genapkovl-testify.sh"
    apks="$apks
        alpine-base
        linux-lts
        linux-firmware-intel
        linux-firmware-rtw88
        linux-firmware-rtw89
        linux-firmware-rtlwifi
        linux-firmware-ath10k
        wireless-regdb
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
    "
}
