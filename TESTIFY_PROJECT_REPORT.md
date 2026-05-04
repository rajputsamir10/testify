# Testify: Online Examination Platform

## Abstract
Testify is a role-based online examination platform that supports secure exam delivery, question authoring, automated and manual evaluation, and administrative oversight. The system is built with a Django REST backend and a Next.js frontend, with proctoring features such as fullscreen enforcement, tab-switch detection, and webcam-based face presence checks. This report documents the system goals, architecture, modules, data flow, and operational considerations for a college-level project submission.

## Objectives
- Deliver a secure, end-to-end online exam workflow for students.
- Provide role-specific tools for teachers, admins, and super-admins.
- Support multiple question types, including coding questions.
- Implement proctoring and violation tracking for integrity.
- Maintain a scalable and maintainable codebase with clear separation of concerns.

## Scope
### In Scope
- Role-based authentication and authorization
- Exam creation, scheduling, and distribution
- Question bank management
- Attempts, submissions, and results
- Proctoring (fullscreen, tab switch, webcam)
- Notifications and administrative dashboards

### Out of Scope
- AI-based grading beyond coding test cases
- Live human proctoring
- Offline exam support

## Tech Stack
### Backend
- Framework: Django 4.2 + Django REST Framework
- Auth: Simple JWT + cookie-based session tokens
- Database: PostgreSQL (Supabase-compatible)
- Libraries: django-cors-headers, django-ratelimit, Pillow, reportlab, openpyxl, pyotp, qrcode
- Server: gunicorn + whitenoise

### Frontend
- Framework: Next.js 16 + React 19
- UI: Tailwind CSS
- Forms: React Hook Form + Zod
- Networking: Axios
- Notifications: react-toastify

## System Architecture
Testify follows a client-server architecture:
- The frontend is a role-based web client (student, teacher, admin, god-mode).
- The backend exposes REST APIs for authentication, exams, attempts, results, and utilities.
- Proctoring is enforced primarily on the client with server-side violation logging.
- The database stores users, roles, exams, questions, attempts, answers, and results.

### High-Level Components
1. Authentication and role management
2. Exam management (creation, scheduling, distribution)
3. Attempt lifecycle and submission
4. Proctoring and violation tracking
5. Results and reporting
6. Notifications and admin oversight

## Module Breakdown (Backend)
The backend is organized into Django apps:
- `accounts`: user authentication, roles, custom auth backend
- `organizations`: institutions/tenants and plan logic
- `departments`: departmental structure
- `exams`: exam metadata, schedules, and settings
- `questions`: question bank and question types
- `attempts`: attempt lifecycle, answers, submission
- `results`: scoring and student outcomes
- `notifications`: system alerts and messages
- `god`: super-admin tools, simulations, and logs

## Core Features
### 1) Role-Based Access
- Student, Teacher, Admin, and God roles
- Role-specific routes and permissions
- Token-based auth stored in secure cookies

### 2) Exam Flow (Student)
- Exam listing and instructions
- Secure mode activation (fullscreen or mobile secure mode)
- Answer autosave with flush-on-submit
- Manual submit, auto-submit on timer, or auto-submit on violations
- Results page with answer review

### 3) Question Types
- MCQ
- Subjective
- Coding and DSA
- HTML coding handled separately (no server-side run)

### 4) Proctoring
- Fullscreen enforcement (when supported)
- Tab-switch and visibility change detection
- Webcam-based face presence detection
- Violation counting and auto-submission
- Mobile grace handling to reduce false positives

### 5) Admin and God Dashboards
- Enterprise plan requests and approvals
- Payment verification and audit logs
- System-wide activity and simulated anti-cheat tools

## Data Model Overview
Primary data entities and relationships:
- Organization -> Departments -> Users
- Exams -> Questions
- Exam -> Attempts -> Answers
- Attempts -> Results
- Attempts -> Violations

Key constraints:
- Attempts are linked to a user and a specific exam
- Answers are linked to attempts
- Results are derived from attempts and evaluations

## Security Considerations
- JWT tokens in secure cookies
- CORS and CSRF protections
- Rate limiting for critical endpoints
- Proctoring logic to minimize cheating risks
- Backend validation to avoid invalid submissions

## Deployment and Environment
- Environment variables for secrets, DB connection, and API keys
- Static file handling via whitenoise
- Uses PostgreSQL with SSL

## Testing Strategy
Suggested testing practices:
- Unit tests for models and serializers
- API tests for attempt/submit lifecycle
- UI tests for exam flows and role permissions
- Manual tests for proctoring edge cases

## Known Limitations
- Client-side proctoring can be bypassed by advanced users
- Webcam detection depends on lighting and camera quality
- Fullscreen enforcement is limited on some mobile browsers

## Future Enhancements
- Server-side proctoring signals with stronger enforcement
- AI-assisted subjective grading
- Advanced reporting dashboards
- Offline-safe autosave with stronger conflict resolution

## Conclusion
Testify is a full-stack online examination platform with secure delivery, role-based workflows, and proctoring. The system demonstrates a strong separation of concerns and provides a practical foundation for real-world academic assessments.
