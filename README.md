# Testify - Advanced Online Examination, AI Proctoring & Testify OS Platform

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-AGPLv3-blue)
![Next.js](https://img.shields.io/badge/Next.js-16_App_Router-black)
![Django](https://img.shields.io/badge/Django-DRF-darkgreen)
![Testify OS](https://img.shields.io/badge/Testify_OS-v1.0.46-0f172a)

---

## 1. Project Overview

**Testify** is a multi-tenant online examination, AI proctoring, and bare-metal kiosk testing platform engineered to protect academic and assessment integrity across web browsers, mobile devices, and dedicated exam-center workstations.

It provides dedicated portals for four distinct roles:
- **Students:** Take proctored exams (MCQ, Subjective, and Coding), practice in the AI Playground, and review results.
- **Teachers:** Create exams and question banks, monitor candidates in real time via Live Exam Monitor (WebRTC + live snapshots), issue warnings or revoke/pardon strikes, and evaluate submissions.
- **Admins:** Manage organization departments, courses, users, Testify OS station approvals/digests, and subscription plans.
- **God / Superadmins:** Manage global organizations, users, platform telemetry, and SaaS billing.

### Key Features
- **Multi-Tenant Architecture:** Isolates data across organizations, departments, and courses with plan-based limits.
- **Role-Based Access Control (RBAC):** Isolated routes and APIs for Students, Teachers, Admins, and Superadmins.
- **On-Device AI Proctoring & Anti-Cheat:**
  - Face presence and multi-face detection (`face-api.js` `TinyFaceDetector`).
  - Mobile phone / secondary device detection (`@tensorflow/tfjs` + `@tensorflow-models/coco-ssd`) with automatic WebGL-to-CPU backend fallback and offscreen `<canvas>` frame extraction.
  - Web Audio API speech/noise threshold monitoring.
  - Tab-switch / window-blur detection, copy/cut/paste/context-menu/devtools shortcut blocking, dynamic candidate watermark, network-disconnect grace timer, and automated snapshot evidence capture.
- **Live Exam Monitor (Teacher & Admin):** Real-time candidate grid with live WebRTC video streaming, periodic frame heartbeats, invigilator warnings, strike revocation/pardon, and forced submission.
- **Testify OS (Bare-Metal Kiosk ISO):** Custom bare-metal live ISO (`deploy/testify-os/`, current release **Testify OS v1.0.46**) running hardened Chromium in kiosk mode (`--kiosk` with SwiftShader WebGL), kernel/USB/display lockdown, `station-agent.py` root attestation daemon, Ed25519 cryptographic station signing (`tweetnacl` with server `Date` clock-skew sync), and `os_digest` verification.
- **Code Execution Engine:** Integrated coding editor supporting Python, Java, C, C++, and JavaScript via OnlineCompiler API.
- **AI-Powered Playground:** Generates custom MCQ, Subjective, and Coding practice questions on demand using Google Gemini / GitHub Models.
- **Device Fingerprinting & 2FA:** Single-active-session enforcement bound to device signatures, plus TOTP two-factor authentication (`pyotp` + QR codes).
- **SaaS Billing:** Cashfree Payment Gateway integration for subscription upgrades and webhook verification.

---

## 2. Tech Stack

| Category | Technology / Library |
| :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router, Turbopack), React 19 |
| **Mobile Wrapper** | Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, Privacy Screen) |
| **Styling & UI** | Tailwind CSS, Lucide React, React Toastify, Recharts |
| **Form & Validation** | React Hook Form, Zod |
| **Networking & Crypto** | Axios, TweetNaCl (Ed25519 station signing), JWT Decode |
| **Client-Side AI / ML** | `face-api.js` (TinyFaceDetector), `@tensorflow/tfjs`, `@tensorflow-models/coco-ssd`, WebRTC |
| **Backend Framework** | Django, Django REST Framework (DRF) |
| **Database** | PostgreSQL (`psycopg2-binary`) |
| **Authentication & Security** | JWT (`djangorestframework-simplejwt`), `pyotp`, `cryptography`, `django-ratelimit`, `django-csp` |
| **Storage, Email & Reports** | Cloudinary, Resend SMTP, ReportLab (PDF), OpenPyXL (Excel) |
| **AI & External APIs** | Google Gemini API, GitHub Models, OnlineCompiler API, Cashfree PG |
| **Bare-Metal Kiosk OS** | Testify OS v1.0.46 (SquashFS, GRUB/Syslinux, Chromium Kiosk, Python `station-agent`) |

---

## 3. System Architecture

### High-Level Architecture Overview
Testify uses a decoupled client-server architecture. The Next.js frontend communicates with the Django REST backend over HTTPS. The backend follows a **Fat Service, Thin View** pattern where views/viewsets validate requests and delegate business logic to domain `services.py` modules.

```mermaid
graph TD
    Client["Next.js Web / Capacitor / Testify OS Kiosk"] -->|HTTPS REST + Station Headers| Proxy["Reverse Proxy / App Service"]
    Proxy --> Django["Django + DRF (Gunicorn / WhiteNoise)"]

    subgraph Backend Ecosystem
        Router["urls.py"] --> Views["DRF APIViews / ViewSets"]
        Views --> Serializers["DRF Serializers"]
        Views --> Services["Domain Services"]
        Services --> Models["Django ORM"]
    end

    Models --> DB[("PostgreSQL Database")]
    Services --> Cashfree["Cashfree PG"]
    Services --> Gemini["Gemini / GitHub Models"]
    Services --> Compiler["OnlineCompiler API"]
    Services --> Cloudinary["Cloudinary Media"]
    Services --> Resend["Resend SMTP"]
```

### Exam Attempt & Violation Lifecycle
```mermaid
sequenceDiagram
    participant Student
    participant Proctoring as AI Proctoring Hook
    participant Backend as Django Service
    participant Database

    Student->>Backend: POST /api/student/exams/{id}/start/
    Backend->>Database: Verify window & create Attempt
    loop Every 1.5s / 2.5s
        Proctoring->>Proctoring: Draw frame to canvas -> TinyFaceDetector & COCO-SSD
        Proctoring->>Backend: Heartbeat frame + WebRTC signaling
        alt Violation detected (No face / Multi-face / Cell phone)
            Proctoring->>Backend: POST violation + JPEG evidence snapshot
            Backend->>Database: Increment violation_count (auto-submit at threshold)
        end
    end
    Student->>Backend: POST /api/student/attempts/{id}/submit/
    Backend->>Database: Score answers & generate Result
```

### Authentication & Testify OS Station Attestation
```mermaid
sequenceDiagram
    participant Station as Testify OS (station-agent.py + Browser)
    participant Backend as Django Backend
    participant Database

    Station->>Backend: GET /api/health/ (sync server Date clock skew)
    Station->>Station: Sign request with Ed25519 key + os_digest
    Station->>Backend: POST /api/auth/login/ (credentials + station attestation headers)
    Backend->>Database: Verify user, device fingerprint, station approval & os_digest
    Backend-->>Station: Return JWT access & refresh cookies/tokens
```

---

## 4. Folder Structure

```text
testify/
├── .github/workflows/
│   ├── build-testify-os.yml        # Automated Testify OS ISO build & GitHub Release publish
│   └── main_testifyapp.yml         # Backend deployment workflow (Azure Web App)
│
├── backend/                        # Django + DRF Backend
│   ├── apps/
│   │   ├── accounts/               # CustomUser, JWT auth, OTP/2FA, device binding
│   │   ├── attempts/               # Exam attempts, answers, violations, heartbeat, WebRTC, code run
│   │   ├── departments/            # Departments & courses
│   │   ├── exams/                  # Exam creation, scheduling, monitor feeds
│   │   ├── god/                    # Superadmin telemetry, orgs, users, Cashfree webhooks
│   │   ├── notifications/          # In-app notifications & unread counts
│   │   ├── organizations/          # Multi-tenant orgs, plans, stations & OS digest management
│   │   ├── questions/              # Question bank (MCQ, Subjective, Coding) & test cases
│   │   └── results/                # Scoring, evaluation & result reports
│   ├── testify_backend/            # Settings, root URLs, health endpoint, WSGI/ASGI
│   ├── utils/                      # Middleware (AGPL attribution header), security & helpers
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/                       # Next.js 16 App Router Frontend
│   ├── public/models/              # Local TinyFaceDetector & COCO-SSD model weights
│   └── src/
│       ├── api/                    # Axios client (with clock-skew sync) & domain API modules
│       ├── app/                    # App Router pages (admin, teacher, student, god, legal, auth)
│       ├── components/             # Shared UI components, watermarks, route loaders
│       ├── context/                # AuthContext, ThemeContext
│       ├── hooks/                  # useWebcamProctoring, useAntiCheat, useNetworkGuard, useExamTimer
│       ├── utils/                  # stationSigner (Ed25519), formatters, kiosk helpers
│       ├── views/                  # Page view implementations (incl. TCSKioskInterface, ExamInterface)
│       └── index.css               # Tailwind & kiosk-mode styles
│
├── deploy/
│   └── testify-os/                 # Bare-Metal Testify OS Kiosk ISO Builder
│       ├── mkimg.testify.sh        # ISO image profile
│       ├── genapkovl-testify.sh    # Overlay generator (kiosk, hardening, Chromium flags)
│       ├── kiosk-session.sh        # Kiosk session launcher
│       ├── station-agent.py        # Root attestation daemon (Ed25519 + os_digest)
│       ├── testify-launcher.c      # Native kiosk launcher binary
│       ├── build-iso.sh            # Local ISO build script
│       └── README.md               # Testify OS build & flashing guide
│
├── LICENSE                         # GNU Affero General Public License v3.0 (AGPLv3)
├── NOTICE                          # Required AGPLv3 attribution & network notice
└── README.md
```

---

## 5. Backend Architecture

- **Routing Layer:** Configured in [backend/testify_backend/urls.py](backend/testify_backend/urls.py) and split by domain (`/api/auth/`, `/api/student/`, `/api/teacher/`, `/api/admin/`, `/api/god/`, `/api/notifications/`, `/api/health/`).
- **Views & Serializers:** Thin DRF `APIView` / `ViewSet` classes validate input with DRF serializers and return structured JSON responses.
- **Service Layer:** Core business rules (scoring, violation auto-submit, WebRTC signaling, station verification, Cashfree billing, AI question generation) live in `services.py`.
- **Middleware:** Custom license attribution (`X-Testify-License: AGPL-3.0-or-later`), CORS, CSP (`django-csp`), and rate limiting (`django-ratelimit`).

---

## 6. Frontend Architecture

- **Next.js App Router:** Route groups under `frontend/src/app/` for `/student`, `/teacher`, `/admin`, `/god`, `/verify-otp`, `/terms`, `/privacy`, and `/health`.
- **Proctoring Pipeline (`frontend/src/hooks/`):**
  - `useWebcamProctoring`: Captures webcam stream, renders frames onto a 2D `<canvas>`, runs `TinyFaceDetector` and `coco-ssd` (`lite_mobilenet_v2`) with automatic WebGL → CPU fallback, monitors microphone volume, streams heartbeats + WebRTC to invigilators, and posts violation evidence snapshots.
  - `useAntiCheat`: Enforces fullscreen/kiosk behavior, tab-switch and blur detection, clipboard/context-menu blocking, and restricted shortcut prevention.
  - `useNetworkGuard`: Locks questions during offline drops and enforces reconnect grace periods.
- **Kiosk & Hardware Attestation:** `stationSigner.js` synchronizes with the server `Date` header and attaches Ed25519 station signatures when running inside Testify OS.

---

## 7. Database Design

- **Engine:** PostgreSQL with UUID primary keys and ACID transactions.

```mermaid
erDiagram
    ORGANIZATION ||--o{ CUSTOM_USER : contains
    ORGANIZATION ||--o{ DEPARTMENT : contains
    ORGANIZATION ||--o{ EXAM_STATION : registers
    DEPARTMENT ||--o{ COURSE : offers
    CUSTOM_USER ||--o{ EXAM : "created by"
    EXAM ||--o{ QUESTION : contains
    CUSTOM_USER ||--o{ ATTEMPT : makes
    EXAM ||--o{ ATTEMPT : has
    ATTEMPT ||--o{ ANSWER : contains
    QUESTION ||--o{ ANSWER : answers
    ATTEMPT ||--|| RESULT : produces

    ORGANIZATION {
        UUID id PK
        string name
        string plan
    }
    CUSTOM_USER {
        UUID id PK
        string email
        string role
        UUID organization_id FK
    }
    EXAM {
        UUID id PK
        string title
        datetime start_time
        datetime end_time
    }
    ATTEMPT {
        UUID id PK
        string status
        int violation_count
    }
```

---

## 8. Key API Endpoints

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :---: | :--- |
| **GET** | `/api/health/` | Public | Health check, platform, owner, and license metadata |
| **POST** | `/api/auth/login/` | Public | Authenticate user and issue JWT + device session |
| **POST** | `/api/auth/logout/` | Authenticated | End active session |
| **GET** | `/api/student/exams/` | Student | List available exams for candidate |
| **POST** | `/api/student/exams/<id>/start/` | Student | Start or resume an exam attempt |
| **POST** | `/api/student/attempts/<id>/submit/` | Student | Submit exam attempt and compute results |
| **POST** | `/api/teacher/exams/` | Teacher | Create/schedule a new exam |
| **POST** | `/api/teacher/questions/` | Teacher | Add MCQ, Subjective, or Coding questions |
| **GET** | `/api/admin/organization/` | Admin | View/update organization settings and stations |
| **POST** | `/api/god/webhooks/cashfree/` | Webhook Secret | Process Cashfree subscription payment webhooks |

---

## 9. Authentication, Security & Testify OS

- **JWT & 2FA:** Short-lived JWT access/refresh tokens (`rest_framework_simplejwt`) with optional TOTP 2FA.
- **Single-Device Session Lock:** Binds active sessions to client device fingerprints to prevent concurrent logins.
- **Testify OS Station Trust:** Stations running the Testify OS ISO sign requests via `station-agent.py` using Ed25519 keys and report their `os_digest`, which organization admins can inspect, copy, and approve in the Admin portal.

---

## 10. Installation & Setup Guide

### Prerequisites
- Node.js (`v20+` recommended)
- Python (`3.11+`)
- PostgreSQL (`14+`)

### 1. Clone the Repository
```bash
git clone https://github.com/rajputsamir10/testify.git
cd testify
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\Activate.ps1

pip install -r requirements.txt
cp .env.example .env      # Configure your environment variables
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env.local
npm run dev
```

---

## 11. Environment Variables

### Backend (`backend/.env`)
| Variable | Purpose | Example Value | Required |
| :--- | :--- | :--- | :---: |
| `DJANGO_ENV` | Runtime environment (`development` / `production`) | `development` | Yes |
| `SECRET_KEY` | Django cryptographic secret key | `your_super_secret_key_here` | Yes |
| `DATABASE_URL` | PostgreSQL connection string (or `DB_NAME`/`DB_USER`/`DB_PASSWORD`/`DB_HOST`/`DB_PORT`) | `postgres://user:pass@localhost:5432/testify` | Yes |
| `ONLINECOMPILER_API_KEY` | API key for sandboxed code execution | `api_key_xxx` | Yes |
| `GEMINI_API_KEY` | Google Gemini API key for AI Playground | `api_key_xxx` | No |
| `GITHUB_TOKEN` | GitHub Models fallback token for AI Playground | `ghp_xxx` | No |
| `RESEND_API_KEY` | Resend SMTP password for transactional/OTP emails | `re_xxx` | No |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Cloudinary media storage credentials | `cloud_xxx` | No |
| `CASHFREE_APP_ID` / `CASHFREE_SECRET_KEY` / `CASHFREE_WEBHOOK_SECRET` | Cashfree subscription billing credentials | `cf_xxx` | No |
| `TESTIFY_OS_DOWNLOAD_URL` | Override URL for Testify OS ISO downloads | `https://github.com/.../releases/latest/download/testify-os-x86_64.iso` | No |
| `GOD_ACCESS_KEY` | Superadmin access key | `god_key_xxx` | No |
| `FRONTEND_URL` | Allowed frontend origin | `http://localhost:3000` | Yes |

### Frontend (`frontend/.env.local`)
| Variable | Purpose | Example Value | Required |
| :--- | :--- | :--- | :---: |
| `NEXT_PUBLIC_API_URL` | Base URL for backend REST APIs | `http://localhost:8000/api` | Yes |

---

## 12. Testify OS ISO Build & Releases

The workflow [.github/workflows/build-testify-os.yml](.github/workflows/build-testify-os.yml) builds the hybrid UEFI+BIOS **Testify OS** live ISO (`testify-os-x86_64.iso`) and `SHA256SUMS.txt`, and publishes them directly to **GitHub Releases** (`make_latest: true`), with current release **Testify OS v1.0.46** (`testify-os-v1.0.46`).

- Triggered automatically on changes to `deploy/testify-os/**` or `.github/workflows/build-testify-os.yml`, or manually via **workflow_dispatch** (`target_url`, optional `wifi_ssid` / `wifi_password`).
- For local Docker build instructions and USB flashing steps, see [deploy/testify-os/README.md](deploy/testify-os/README.md).

---

## 13. Application Workflow (Taking an Exam)

1. Student signs in (via browser or Testify OS kiosk) and opens `/student/exams`.
2. Student reviews the disclaimer and instructions, grants camera/microphone permissions, and starts the exam (`POST /api/student/exams/{id}/start/`).
3. `ExamInterface` (or `TCSKioskInterface` in kiosk mode) activates `useWebcamProctoring`, `useAntiCheat`, `useNetworkGuard`, and `useExamTimer`.
4. Candidate answers are auto-saved; AI proctoring checks face presence, multiple faces, mobile phones, and audio levels while streaming live heartbeats/WebRTC to the Teacher/Admin Live Exam Monitor.
5. On manual submit, timer expiry, or violation threshold, the backend evaluates the attempt and generates the `Result`.

---

## 14. Error Handling & Troubleshooting

- **Backend:** Standardized JSON error responses with HTTP status codes (`400`, `401`, `403`, `429`) and rate-limit protection.
- **Frontend:** Axios interceptors handle token refresh, clock-skew correction (`X-Testify-Time` / server `Date`), and user-facing toast notifications.

| Problem | Cause | Fix |
| :--- | :--- | :--- |
| **CORS Error on Login** | Frontend origin not whitelisted | Add your frontend URL to `FRONTEND_URL` / `CORS_ALLOWED_ORIGINS` in backend config. |
| **Database Connection Refused** | Invalid `DATABASE_URL` or SSL mode | Verify `DATABASE_URL` and `DB_SSLMODE` (`disable` for local Postgres, `require` for cloud). |
| **Code Execution Fails** | Missing/invalid OnlineCompiler key | Set a valid `ONLINECOMPILER_API_KEY` in `backend/.env`. |
| **AI Proctoring on Low-GPU / Kiosk OS** | WebGL unavailable on device/VM | `useWebcamProctoring` automatically falls back to TFJS/face-api CPU backend; Testify OS also enables SwiftShader WebGL. |

---

## 15. Deployment

- **Frontend:** Deploy the Next.js application (`npm run build` / `npm run start`) on Vercel, Azure Static Web Apps, Cloudflare, or any Node.js host.
- **Backend:** Deploy Django with Gunicorn + WhiteNoise (`python manage.py migrate`) on Azure Web App (see [.github/workflows/main_testifyapp.yml](.github/workflows/main_testifyapp.yml)), Docker, or any Python host backed by PostgreSQL.

---

## 16. Contributing Guidelines

1. Fork the repository and create a feature/fix branch (`feature/your-feature` or `bugfix/issue-description`).
2. Ensure backend checks (`python manage.py check`) and frontend build/lint (`npm run build`, `npm run lint`) pass cleanly.
3. Submit a Pull Request against `main`.

---

## 17. License

This project, including the Testify core platform, Testify OS bare-metal ISO, and backend APIs, is free software licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0-or-later)**. See the [LICENSE](LICENSE) and [NOTICE](NOTICE) files for complete details.

---

## 18. Author / Credits

Architected, engineered, and maintained by **[Sharkgrid](https://sharkgrid.pages.dev/)**, owned and led by **Samir Singh** and **Opinder Singh**.
