# Testify OS (Bootable Live Kiosk USB)

> **Purpose**: A hardened, zero-footprint Live Linux operating system that runs entirely in RAM from a USB flash drive. It bypasses Windows/macOS completely to eliminate 100% of PC cheating vectors (secondary screens, Discord, ChatGPT, virtual machines, local files, screen recorders).

---

## 1. How to Build the Bootable ISO

You can build the `testify-os-x86_64.iso` image using Docker on any computer (Windows with Docker Desktop, Linux, or macOS):

```bash
cd deploy/testify-os
docker build -t testify-os-builder .
docker run --rm -v $(pwd)/out:/output testify-os-builder
```

The resulting `testify-os-x86_64.iso` (~350MB) will be saved in the `./out` directory.

---

## 2. How to Flash the ISO to a USB Drive

Students or exam administrators can flash the ISO to any 2GB+ USB drive using free tools:

### On Windows / Mac:
1. Download **Rufus** (Windows) or **BalenaEtcher** (Windows/Mac).
2. Select the `testify-os-x86_64.iso` file.
3. Select the target USB flash drive.
4. Click **Start / Flash**. (Takes ~30 seconds).

---

## 3. How a Student Boots Testify OS

1. Turn off the laptop/PC completely.
2. Insert the Testify USB drive.
3. Turn on the laptop and immediately tap the **Boot Menu key**:
   * **Dell**: Tap `F12`
   * **HP**: Tap `F9` or `Esc`
   * **Lenovo**: Tap `F12` or `Fn + F12`
   * **Asus / Acer**: Tap `F8` or `F12`
   * **Mac**: Hold `Option (Alt)` while powering on
4. Select the USB drive from the boot list.
5. In ~15 seconds, the laptop boots directly into **Testify OS**.
6. The webcam and microphone activate, the cadet logs in, and takes their exam.
7. Upon submission, the laptop automatically powers down. The student removes the USB and boots back to their regular Windows/macOS.

---

## 4. Security Lockdown Guarantees
* **Host OS Offline**: Windows/macOS hard drives are never mounted.
* **No File Access**: Internal SSDs and hard disks are inaccessible.
* **Trapped Keys**: `Alt+Tab`, `Alt+F4`, `Ctrl+Alt+Del`, `Super (Windows)`, and `F12` are intercepted and discarded at the kernel keymap level.
* **RAM Only**: Leaves zero traces, logs, or modifications on the student's personal laptop.
