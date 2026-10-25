# Testify OS - Live Bootable ISO Builder (Alpine Linux Base)
# Produces a hybrid UEFI/BIOS bootable Live USB image (~350MB)

FROM alpine:3.19

RUN apk update && apk add --no-cache \
    alpine-sdk \
    build-base \
    apk-tools \
    alpine-conf \
    busybox \
    fakeroot \
    syslinux \
    xorriso \
    squashfs-tools \
    mtools \
    dosfstools \
    grub-efi \
    bash \
    curl \
    udev

WORKDIR /build

# Copy session startup script
COPY kiosk-session.sh /build/kiosk-session.sh
RUN chmod +x /build/kiosk-session.sh

# Build script entrypoint
COPY build-iso.sh /build/build-iso.sh
RUN chmod +x /build/build-iso.sh

CMD ["/build/build-iso.sh"]
