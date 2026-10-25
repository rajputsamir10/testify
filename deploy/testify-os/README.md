# Testify OS (Bootable Live Kiosk USB)

> **Zero-Setup Examination Operating System**: A pre-baked, tamper-proof Live Linux environment that runs completely from a USB drive in RAM. It bypasses Windows/macOS entirely to eliminate 100% of PC cheating vectors (secondary monitors, Discord, ChatGPT, screen recorders, virtual machines, local files, and background utilities).

Target Examination Portal: **`https://testify.software/student-login`**

---

## 1. Build Pre-Baked Testify OS (Free via GitHub Actions — No Docker Required)

You do **not** need Docker or a Linux machine installed locally. The GitHub Actions cloud runner builds the pre-baked hybrid ISO in ~60 seconds:

1. Open your repository on GitHub.
2. Click the **Actions** tab at the top.
3. In the left sidebar, click **"Build Pre-Baked Testify OS ISO"**.
4. Click the **Run workflow** dropdown button:
   - **Exam Homepage URL**: Pre-filled with `https://testify.software/student-login`.
   - **Optional Wi-Fi SSID / Password**: Leave blank if you want students to select their own Wi-Fi when booting, or enter your campus/lab Wi-Fi credentials to connect automatically.
5. Click the green **Run workflow** button.
6. Once the build completes (~60s), click the workflow run and download the **`testify-kiosk-os-x86_64`** artifact containing:
   - `testify-kiosk-x86_64.iso` (~100MB)
   - `SHA256SUMS.txt`

---

## 2. Flash the ISO to a USB Drive

Once downloaded, flash the ISO onto any standard USB drive (2GB or larger):

### On Windows / Mac / Linux:
1. Download [**Rufus**](https://rufus.ie/) (Windows) or [**BalenaEtcher**](https://etcher.balena.io/) (Windows/Mac/Linux).
2. Insert your USB flash drive.
3. Select `testify-kiosk-x86_64.iso`.
4. Click **Start / Flash** (takes ~30 seconds).

---

## 3. How a Student Boots Into the Exam

1. Shut down the laptop or desktop completely.
2. Insert the bootable Testify USB drive.
3. Turn on the PC and immediately press the **Boot Menu key** repeatedly:
   - **Dell**: `F12`
   - **HP**: `F9` or `Esc`
   - **Lenovo**: `F12` or `Fn + F12`
   - **Asus / Acer**: `F8` or `F12`
   - **Mac (Intel)**: Hold `Option (Alt)` while powering on
4. Select the USB drive from the boot list.
5. **Zero Setup**: The system boots directly into full-screen Google Chrome locked to `https://testify.software/student-login`.
   - If Wi-Fi was not pre-configured, a clean network selection prompt appears to connect to Wi-Fi.
   - Camera and microphone permissions are granted automatically by system policy.
6. When the student submits the exam, the system powers off with the teacher/admin emergency exit shortcut (`Ctrl+Alt+Shift+S`) or automatic shutdown.
7. Unplug the USB drive and reboot normally to return to Windows or macOS.

---

## 4. Local Build (Alternative for Linux/WSL Users)

If you prefer building locally on a Linux machine or WSL2:

```bash
sudo apt-get install xorriso isolinux syslinux-utils curl
bash deploy/testify-os/remaster-porteus-iso.sh
```
The output image will be saved at `deploy/testify-os/out/testify-kiosk-x86_64.iso`.

---

## 5. Security & Lockdown Guarantees

| Security Vector | Testify OS Protection |
| :--- | :--- |
| **Hard Drive Access** | Internal Windows/macOS SSDs and hard disks are unmounted and inaccessible. |
| **Key Combos & Shortcuts** | `Alt+Tab`, `Alt+F4`, `Ctrl+Alt+Del`, `Win/Super`, and `F12` DevTools are completely disabled at kernel/X11 level. |
| **Virtual Machines** | Boots directly on bare-metal hardware. Virtual machine escape tricks are impossible. |
| **External Displays** | Clones or disables unauthorized multi-monitor setups. |
| **Zero Footprint** | Operates strictly in volatile RAM. No traces, temporary files, or registry keys left on the student's machine. |
