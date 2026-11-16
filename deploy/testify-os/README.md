# Testify OS (Pure Open-Source Live Exam Kiosk)

> **100% Free & Open Source**: Built directly on Alpine Linux. **No commercial licenses, no subscription paywalls, and no external registration.** Runs 100% in volatile RAM from a bootable USB drive, bypassing Windows/macOS entirely to prevent any PC cheating.

Target Examination Portal: **`https://testify.software/student-login`**

---

## 1. Build Testify OS in the Cloud (Free via GitHub Actions)

The ISO is compiled directly in GitHub Actions using Alpine Linux's official `mkimage` engine:

1. Go to your repository on GitHub: **`https://github.com/sharkgrid/testify`**
2. Click the **Actions** tab at the top.
3. In the left sidebar, click **"Build Pre-Baked Testify OS ISO (Alpine Linux)"**.
4. Click the **Run workflow** dropdown:
   * **Exam Homepage URL**: Pre-filled with `https://testify.software/student-login`.
   * **Optional Wi-Fi SSID / Password**: Enter your campus/home Wi-Fi credentials to have the OS connect automatically upon boot, or leave blank if using Ethernet.
5. Click **Run workflow**.
6. When the build completes (~2–3 minutes), click the run and download the **`testify-os-x86_64`** artifact.

---

## 2. Flash to USB

1. Open [**BalenaEtcher**](https://etcher.balena.io/) or [**Rufus**](https://rufus.ie/) (select **DD Image mode** if prompted).
2. Select the downloaded `testify-os-x86_64.iso`.
3. Select your USB flash drive (2GB or larger) and click **Flash**.

---

## 3. How Students Boot Into the Exam

1. Shut down the laptop or desktop completely.
2. Insert the bootable Testify USB drive.
3. Power on the PC and immediately tap the **Boot Menu key**:
   - **Dell**: `F12`
   - **HP**: `F9` or `Esc`
   - **Lenovo**: `F12` or `Fn + F12`
   - **Asus / Acer**: `F8` or `F12`
   - **Mac (Intel)**: Hold `Option (Alt)` while powering on
4. Select the USB drive from the boot list.
5. In ~15 seconds, the system boots directly into **Chromium full-screen kiosk** locked to `https://testify.software/student-login`:
   - No address bar, no navigation buttons, no new tabs.
   - Webcam & microphone permissions are granted automatically by system policy.
   - `Alt+Tab`, `Alt+F4`, `Ctrl+Alt+Del`, and Windows key are trapped and disabled.
6. When the student submits their exam, unplug the USB and reboot normally to return to Windows or macOS.

---

## 4. Security & Lockdown Guarantees

| Security Vector | Testify OS Protection |
| :--- | :--- |
| **No Commercial Paywalls** | Built on 100% open-source Alpine Linux. Zero vendor lock-in. |
| **Hard Drive Access** | Internal Windows/macOS SSDs and hard disks are unmounted and inaccessible. |
| **Key Combos & Shortcuts** | `Alt+Tab`, `Alt+F4`, `Win/Super`, and `F12` DevTools are completely disabled at the X11 level. |
| **Virtual Machines** | Boots bare-metal on physical hardware. Hypervisor escapes are impossible. |
| **Zero Footprint** | Operates strictly in volatile RAM. No files or traces are written to the student's PC. |
