# Testify - Advanced Online Examination & Proctoring Platform

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-AGPLv3-blue)
![Next.js](https://img.shields.io/badge/Next.js-App_Router-black)
![Django](https://img.shields.io/badge/Django-5.0-darkgreen)

## 2. Project Overview

**Testify** is a sophisticated, multi-tenant online examination and proctoring platform designed to ensure academic integrity while providing a seamless testing experience. 

It caters to distinct user roles: **Students** (taking exams), **Teachers** (creating exams and questions), **Admins** (managing organization departments and users), and **Superadmins** (managing the SaaS platform, subscriptions, and global telemetry).

### Key Features
- **Multi-Tenant Architecture:** Securely isolates data between different organizations, colleges, or companies.
- **Role-Based Access Control (RBAC):** Distinct portals and capabilities for Students, Teachers, Admins, and Superadmins.
- **Proctoring (Anti-Cheat):** Uses camera feed and browser event tracking to monitor behavior during exams.
- **Code Execution Engine:** In-built IDE supporting Python, Java, C, C++, and JavaScript.
- **AI-Powered Playground:** Integrates Google Gemini to dynamically generate customized MCQ, Subjective, and Coding questions on-demand.
- **Device Fingerprinting:** Prevents simultaneous logins by binding active sessions to unique device signatures.
- **SaaS Billing:** Fully integrated with Cashfree PG to handle automated subscription upgrades.

---

## 3. Tech Stack

| Category | Technology / Library |
| :--- | :--- |
| **Frontend Framework** | Next.js (App Router), React 19 |
| **Styling** | Tailwind CSS, Lucide React (Icons) |
| **State Management** | React Context API, React Hooks |
| **Form Handling** | React Hook Form, Zod (Validation) |
| **Networking/HTTP** | Axios |
| **Backend Framework** | Django 5.x, Django Rest Framework (DRF) |
| **Database** | PostgreSQL |
| **Authentication** | JWT (rest_framework_simplejwt) |
| **AI / ML** | MediaPipe (Face Detection), Google Gemini API |
| **Third-Party APIs** | Cashfree (Payments), OnlineCompiler (Code execution) |

---

## 4. System Architecture

### High-Level Architecture Overview
The system follows a decoupled client-server architecture. The Next.js frontend communicates with the Django backend over secure REST APIs. The backend implements a "Fat Service, Thin View" pattern, moving all core business logic out of HTTP controllers and into reusable service functions.

```mermaid
graph TD
    Client[Next.js Client App] -->|HTTPS REST| Nginx[Nginx Reverse Proxy]
    Nginx --> Django[Django WSGI/ASGI]
    
    subgraph Backend Ecosystem
        Router[urls.py] --> Views[DRF ViewSets]
        Views --> Serializers[DRF Serializers]
        Views --> Services[Business Logic Services]
        Services --> Models[Django ORM]
    end
    
    Models --> DB[(PostgreSQL Database)]
    Services --> Cashfree[Cashfree Gateway]
    Services --> Gemini[Gemini API]
    Services --> Compiler[OnlineCompiler API]
```

### Request-Response Lifecycle
```mermaid
sequenceDiagram
    participant Client
    participant DRF View
    participant Serializer
    participant Service
    participant Database

    Client->>DRF View: POST /api/student/attempts/{id}/submit/
    DRF View->>Serializer: Validate payload
    Serializer-->>DRF View: Data valid
    DRF View->>Service: submit_attempt(user, attempt_id)
    Service->>Database: Calculate marks & update Attempt
    Database-->>Service: Return Result
    Service-->>DRF View: Return success status
    DRF View-->>Client: 200 OK JSON Response
```

### Authentication Flow
```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database

    User->>Frontend: Enters Credentials
    Frontend->>Backend: POST /api/auth/login/
    Backend->>Database: Verify credentials
    Database-->>Backend: Valid User
    Backend->>Backend: Generate JWTs
    Backend-->>Frontend: Return Auth Tokens
    Frontend->>User: Redirect to Dashboard
```

---

## 5. Folder Structure

```text
testify/
├── backend/                        # Django Application
│   ├── apps/                       # Domain-driven backend modules
│   │   ├── accounts/               # Auth, CustomUser, 2FA
│   │   ├── attempts/               # Exam sessions, Code Execution
│   │   ├── departments/            # Org academic hierarchy
│   │   ├── exams/                  # Exam and scheduling logic
│   │   ├── god/                    # Superadmin dashboard, Payments
│   │   ├── notifications/          # Notification models
│   │   ├── organizations/          # Multi-tenant limits and billing plans
│   │   ├── questions/              # Question bank
│   │   └── results/                # Evaluation reports
│   ├── testify_backend/            # Global Settings, URLs, WSGI
│   ├── utils/                      # Shared helpers
│   ├── manage.py                   # Django CLI
│   └── requirements.txt            # Python Dependencies
│
└── frontend/                       # Next.js Application
    ├── src/
    │   ├── app/                    # Next.js App Router Pages
    │   │   ├── admin/              # Admin dashboard pages
    │   │   ├── student/            # Student portal & exam interface
    │   │   ├── teacher/            # Exam creation interface
    │   │   └── god/                # Superadmin SaaS dashboard
    │   ├── components/             # Reusable UI components
    │   ├── context/                # AuthContext, ThemeContext
    │   ├── hooks/                  # Custom React Hooks
    │   ├── utils/                  # API clients, formatters
    │   └── index.css               # Tailwind global styles
    ├── package.json                # NPM Scripts & Dependencies
    ├── tailwind.config.js          # Tailwind Configuration
    └── next.config.js              # Next.js Settings
```

---

## 6. Backend Architecture

- **Routing Layer**: Configured in `testify_backend/urls.py` and modularized inside each app's `urls.py`. Routes are split logically by user domain (`/api/student/`, `/api/teacher/`, `/api/admin/`, `/api/god/`).
- **Views**: Utilize standard DRF APIViews and ViewSets to handle HTTP parameter extraction and response formatting.
- **Service Layer**: Handles all business logic (e.g., executing code payloads, calculating scores).
- **Authentication**: JWT-based session management.
- **Exception Handling**: Standardized exception handling converts validation and permission errors to JSON payloads.

---

## 7. Frontend Architecture

- **Next.js App Router**: Utilizes the `/app` directory for server and client components, with strict layout separation.
- **State Management**: React Context (`AuthContext`) combined with custom hooks for local component state.
- **API Communication**: Centralized Axios instance configured with error interceptors.
- **Styling**: Utility-first styling with Tailwind CSS.

---

## 8. Database Design

- **Database**: PostgreSQL handles all relational data with strong ACID guarantees.

### ER Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ CUSTOM_USER : contains
    ORGANIZATION ||--o{ DEPARTMENT : contains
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

## 9. API Documentation

| Method | Endpoint | Auth Required | Request Body | Response | Status Codes | Purpose |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/login/` | No | `{email, password, role}` | `{user, tokens}` | 200, 401 | Authenticate user |
| **POST** | `/api/auth/logout/` | Yes | `{}` | `{message}` | 200 | End session |
| **GET** | `/api/student/exams/` | Student | N/A | `[ExamList]` | 200, 403 | List available exams |
| **POST** | `/api/student/attempts/<id>/submit/` | Student | `{}` | `{status}` | 200, 400 | Submit exam attempt |
| **POST** | `/api/teacher/exams/` | Teacher | `{title, start_time...}`| `{Exam}` | 201, 400 | Create a new exam |
| **POST** | `/api/teacher/questions/` | Teacher | `{question_text, marks..}`| `{Question}` | 201, 400 | Add question to exam |
| **POST** | `/api/god/webhooks/cashfree/`| API Key | `{order_id, status...}`| `{status}` | 200 | Process payments |

---

## 10. Authentication & Security

- **Mechanism**: JSON Web Tokens (JWT).
- **Access Control**: Role-Based Access Control (RBAC) ensures users can only access their respective portals (Student, Teacher, Admin, Superadmin).
- **Session Rules**: The system utilizes device fingerprinting to prevent users from being logged in simultaneously on multiple devices.

---

## 11. Installation & Setup Guide

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- PostgreSQL (v14+)

### 1. Clone the Repository
```bash
git clone https://github.com/your-org/testify.git
cd testify
```

### 2. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Setup Database Configs
cp .env.example .env

# Apply Migrations
python manage.py migrate

# Create initial Superuser
python manage.py createsuperuser

# Run server
python manage.py runserver
```

### 3. Frontend Setup
```bash
cd ../frontend

# Install node modules
npm install

# Setup Environment variables
cp .env.example .env.local

# Run Development Server
npm run dev
```

---

## 12. Environment Variables

### Backend (`backend/.env`)
| Variable | Purpose | Example Value | Required |
| :--- | :--- | :--- | :---: |
| `DEBUG` | Enables Django debug mode | `True` | Yes |
| `SECRET_KEY` | Django crypto key | `your_super_secret_key_here` | Yes |
| `DATABASE_URL` | Postgres connection string | `postgres://dbuser:dbpass@localhost:5432/dbname` | Yes |
| `ONLINECOMPILER_API_KEY` | API Key for code execution | `api_key_xxx` | Yes |
| `GEMINI_API_KEY` | Google Gemini key for AI playground | `api_key_xxx` | No |
| `CASHFREE_APP_ID` | Cashfree Payments Client ID | `client_id_xxx` | No |

### Frontend (`frontend/.env.local`)
| Variable | Purpose | Example Value | Required |
| :--- | :--- | :--- | :---: |
| `NEXT_PUBLIC_API_URL` | Base URL for backend APIs | `http://localhost:8000/api` | Yes |

---

## 13. Application Workflow

### Complete End-to-End User Journey (Taking an Exam)
1. **User Action**: Student navigates to `/student/exams` and clicks "Start Exam".
2. **Frontend Processing**: Initializes testing interface.
3. **API Request Sent**: POST request sent to `/api/student/exams/{id}/start/`.
4. **Backend Processing**: Service verifies time window and ensures no existing submitted attempts.
5. **Database Interaction**: Creates an `Attempt` record.
6. **Student Answers**: Modifies inputs and hits "Save". Frontend updates `Answer` row.
7. **Submission**: Timer runs out or student clicks Submit. Backend recalculates scores, flags pass/fail, and generates a `Result` row.
8. **UI Update**: Frontend redirects to the Result Summary screen.

---

## 14. Error Handling

- **Backend**: Custom exceptions map to appropriate HTTP status codes (e.g., 400 for validation errors, 403 for permission denied).
- **Frontend**: API interceptors handle error responses globally, displaying toast notifications for bad requests or redirecting on unauthorized access.

---

## 15. Scalability & Future Improvements

- Implementation of caching mechanisms for heavy read operations.
- Processing background tasks asynchronously for improved response times.
- Horizontal scaling capabilities for periods of high exam traffic.

---

## 16. Deployment

Deploy the frontend statically using your preferred modern hosting provider and the backend application on any standard Python-compatible cloud environment or containerized service, backed by a managed PostgreSQL database.

---

## 17. Troubleshooting

| Problem | Cause | Fix |
| :--- | :--- | :--- |
| **CORS Error on Login** | Origin not whitelisted | Add frontend URL to `CORS_ALLOWED_ORIGINS` in backend configuration. |
| **Database Connection Refused** | Invalid connection string | Verify `DATABASE_URL` and ensure Postgres is running. |
| **Code Execution Fails** | Invalid OnlineCompiler Key | Check `ONLINECOMPILER_API_KEY` in environment. |

---

## 18. Contributing Guidelines

1. **Fork the Repository** and clone it locally.
2. **Branch Naming**: Use `feature/your-feature` or `bugfix/issue-description`.
3. **Pull Requests**: Submit PRs against the `main` branch ensuring code passes linting.

---

## 19. License

This project, including the Testify core platform, Testify OS bare-metal ISO, and backend APIs, is free software licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0-or-later)**. See the [LICENSE](LICENSE) and [NOTICE](NOTICE) files for complete details.

---

## 20. Author / Credits

Architected, engineered, and maintained by **[Sharkgrid](https://sharkgrid.pages.dev/)**, owned and led by **Samir** ([@rajputsamir10](https://github.com/rajputsamir10)) and **Opinder** ([@opinder23](https://github.com/opinder23)).
