"use client"

import React from 'react'
import Link from 'next/link'
import {
  ShieldCheck,
  Lock,
  Eye,
  Camera,
  Server,
  FileCheck2,
  Trash2,
  Building2,
  Mail,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  UserX,
  AlertTriangle,
  Database,
  BellRing,
  Video,
  Clock,
  Scale,
} from 'lucide-react'
import ThemeToggleButton from '../components/ThemeToggleButton'

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#070d18] dark:text-[#f8fafc]">
      {/* Sticky Navigation */}
      <nav className="fixed top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-xl shadow-sm dark:border-slate-800/80 dark:bg-[#0b1322]/90">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-xl font-black tracking-tight text-slate-900 dark:text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-600/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span>Testify</span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggleButton compact />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-6 pt-28 pb-24 lg:px-8">
        {/* Header Hero */}
        <div className="border-b border-slate-200 pb-8 dark:border-slate-800">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5" />
            DPDP Act, 2023 Compliance
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Privacy &amp; Proctoring Data Policy
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span><strong>Version:</strong> 2.0</span>
            <span>•</span>
            <span><strong>Effective Date:</strong> November 19, 2026</span>
            <span>•</span>
            <span><strong>Administrative Seat:</strong> Bathinda, Punjab 151001, India</span>
            <span>•</span>
            <span><strong>Operated by:</strong> Sharkgrid</span>
          </div>
        </div>

        {/* Policy Body */}
        <div className="mt-8 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          
          {/* Section 1: Scope & Statutory Roles */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Building2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              1. Governance &amp; Statutory Roles (DPDP Act, 2023)
            </h2>
            <p>
              This Privacy &amp; Proctoring Data Policy (the &quot;Privacy Policy&quot;) explains how <strong>Sharkgrid Technologies Private Limited</strong> (operating under the trade name &quot;<strong>Sharkgrid</strong>&quot;),
              a private limited company incorporated under the laws of India, with its registered and administrative office at
              <strong> 2nd Floor, City Centre, Near Civil Lines, Bathinda, Punjab 151001, India</strong>, handles digital personal data, biometric
              telemetry, and examination records across the <strong>Testify Ecosystem</strong>.
            </p>
            <p>
              In accordance with the Digital Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;) and applicable Indian laws:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  A. Data Fiduciary (The Educational Institution / Enterprise)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  The university, college, school, testing board, or corporate enterprise administering the examination is the Data Fiduciary.
                  The Data Fiduciary determines candidate eligibility, examination rules, syllabi, evaluation criteria, and the purpose
                  and scope of personal data processing.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  B. Data Processor (Sharkgrid)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sharkgrid acts strictly as a Data Processor on behalf of the Data Fiduciary under a formal agreement. Sharkgrid processes
                  data strictly pursuant to the documented instructions of the Institution. Sharkgrid does not monetize, sell, or rent
                  Candidate personal data, does not use it for commercial advertising, and does not use it to train artificial intelligence models.
                </p>
              </div>
            </div>
          </section>

          {/* Section 2: Data Categories & Purpose */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Eye className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              2. Categories of Information Collected &amp; Purpose
            </h2>
            <p>Testify collects and processes only the minimum data strictly necessary to authenticate candidates and ensure academic integrity:</p>
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Identity &amp; Enrollment Credentials</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Candidate legal name, institutional email address</li>
                  <li>Roll number, registration ID, department</li>
                  <li>Profile verification photograph for candidate identity verification</li>
                  <li><strong>Purpose:</strong> Authenticate authorized test-takers and prevent impersonation.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Exam Telemetry &amp; Answer Persistence</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Objective MCQ selections and subjective answers</li>
                  <li>Source code and execution logs for programming sandboxes</li>
                  <li>Question navigation timestamps and answer submission logs</li>
                  <li><strong>Purpose:</strong> Real-time answer preservation, scoring, and automated evaluation.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Device &amp; Station Signatures</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Client runtime type (Testify OS Bare-Metal vs. Web Browser)</li>
                  <li>Rolling station authorization keys, client IP address</li>
                  <li>Operating system kernel metrics, screen resolution, battery state</li>
                  <li><strong>Purpose:</strong> Enforce kiosk lockdown and detect unauthorized VM environments.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Audio/Video &amp; Biometric Telemetry</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Webcam video frames and live WebRTC audio/video feeds</li>
                  <li>Microphone ambient acoustic decibel levels</li>
                  <li>Facial landmark geometry mesh (computed locally in device RAM)</li>
                  <li>High-resolution photographic violation snapshots for audit verification</li>
                  <li><strong>Purpose:</strong> Verify test-taker presence and detect cheating infractions.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 3: Audio/Video Consent & Click-to-Agree */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Video className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              3. Audio/Video Consent &amp; Click-to-Agree Process
            </h2>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2 dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <p className="font-bold text-indigo-950 dark:text-indigo-200">
                Mandatory Pre-Exam Consent:
              </p>
              <p className="text-xs text-indigo-900/80 dark:text-indigo-300">
                Before commencing any proctored examination, each Candidate is presented with a mandatory click-to-agree prompt on the
                Exam Disclaimer screen. By ticking the agreement and launching the assessment, the Candidate (or their lawful guardian)
                explicitly consents to the activation of the station camera and microphone, room scans of immediate testing surroundings
                where requested by an authorized invigilator, and the transmission of proctoring telemetry solely for the active duration
                of the test. Consent may be withdrawn at any time; however, withdrawing consent prevents the completion of the proctored assessment.
              </p>
            </div>
          </section>

          {/* Section 4: Minors Under 18 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <UserX className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              4. Processing Data of Minors (Candidates Under 18)
            </h2>
            <p>
              In strict adherence to the DPDP Act, 2023 regarding children&apos;s personal data:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Verifiable Parental Consent:</strong> The Data Fiduciary (the educational institution) must obtain verifiable
                consent from the parent or lawful guardian of any Candidate under the age of 18 before permitting them to take proctored examinations.
              </li>
              <li>
                <strong>No Behavioral Profiling or Targeted Advertising:</strong> Sharkgrid strictly does not engage in tracking,
                behavioral profiling, targeted advertising, or psychological evaluation of children. Proctoring operations are confined
                exclusively to verifying academic integrity during scheduled exam windows.
              </li>
              <li>
                <strong>Compliance with DPDP Rules:</strong> Sharkgrid and the Institution adhere to the statutory guidelines issued under
                the DPDP Act, including applicable provisions for recognized educational institutions.
              </li>
            </ul>
          </section>

          {/* Section 5: Edge Processing & No Model Training */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              5. Edge-First Neural AI &amp; No Model Training Commitment
            </h2>
            <p>Testify minimizes biometric exposure through our on-device edge AI pipeline:</p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong>On-Device Neural Inference:</strong> Computer vision models (facial presence, multiple individuals, mobile phone
                detection) execute <em>locally within the candidate&apos;s device RAM/WASM/WebGL</em>. Raw facial geometry landmarks are
                processed in volatile memory and never transmitted to cloud storage.
              </li>
              <li>
                <strong>Peer-to-Peer Live Monitoring:</strong> Real-time video and audio inspection between invigilators and candidate
                stations flows peer-to-peer (P2P) over encrypted WebRTC channels (using Google STUN infrastructure). Video streams are ephemeral
                and are not recorded continuously to server disks.
              </li>
              <li>
                <strong>Selective Violation Snapshots:</strong> Still photographic frames (640x480 resolution) are captured and saved to
                the encrypted Evidence Vault <strong>only upon confirmed algorithmic infraction triggers</strong> (such as candidate departure,
                phone detected, or multiple people in view).
              </li>
              <li>
                <strong>Absolute Ban on AI Model Training:</strong> Sharkgrid does <strong>not</strong> use candidate photographs, video frames,
                audio samples, or examination responses to train, tune, or improve artificial intelligence or machine learning models.
              </li>
            </ul>
          </section>

          {/* Section 6: Evidence Vault Access */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              6. Who Has Access to Proctoring Evidence?
            </h2>
            <p>Proctoring evidence is treated with institutional confidentiality:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Authorized Academic Personnel Only:</strong> Only verified invigilators, department heads, and institutional
                exam controllers assigned to that specific examination section can inspect violation snapshots and incident logs.
              </li>
              <li>
                <strong>Strict Tenant Isolation:</strong> Multi-tenant isolation at the database level ensures that no external institution
                or unauthorized user can ever view candidate evidence belonging to another organization.
              </li>
              <li>
                <strong>Immutable Audit Logging:</strong> Every action taken by an invigilator—including viewing snapshots, issuing strikes,
                or executing a &quot;Pardon &amp; Re-Open&quot;—is permanently recorded in a tamper-evident audit log.
              </li>
            </ul>
          </section>

          {/* Section 7: Sub-processors & Data Localization */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Server className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              7. Sub-Processors &amp; Data Hosting Location (India)
            </h2>
            <p>
              In accordance with Indian data localization principles, Testify stores and processes all core institutional and student
              data within data centers located inside the Republic of <strong>India</strong>:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-start justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Primary Cloud Hosting &amp; Database</p>
                  <p className="text-slate-500">Tier-IV MeitY-Empanelled Cloud Data Centers (AWS Asia Pacific - Mumbai / GCP India Central)</p>
                </div>
                <span className="font-mono text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded">India (Mumbai)</span>
              </div>
              <div className="flex items-start justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">WebRTC NAT Traversal (STUN)</p>
                  <p className="text-slate-500">Google Public STUN Infrastructure (Ephemeral P2P network address discovery, zero payload storage)</p>
                </div>
                <span className="font-mono text-indigo-600 font-bold bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded">Global P2P</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sharkgrid does not conduct unauthorized cross-border transfers of candidate personal data.
            </p>
          </section>

          {/* Section 8: Retention & Automated Purging */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Trash2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              8. Data Retention Period &amp; Automated Deletion
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Ephemeral Telemetry:</strong> Compressed live heartbeat metrics and telemetry frames are overwritten continuously
                in volatile memory during the test session.
              </li>
              <li>
                <strong>Evidence Vault Retention Window:</strong> Violation snapshots and proctoring audit logs are retained for an institutional
                retention window defined by the Data Fiduciary (typically <strong>30 to 90 days following final result publication</strong>)
                to facilitate formal grade appeals and academic investigations.
              </li>
              <li>
                <strong>Automated Cryptographic Purging:</strong> Once the retention period expires, violation photos and telemetry records
                are permanently and irrevocably shredded via automated database purging routines.
              </li>
              <li>
                <strong>Account Termination:</strong> Upon conclusion or termination of an Institution&apos;s contract, all associated
                Candidate records are returned, archived, or permanently expunged in accordance with the institutional work order.
              </li>
            </ul>
          </section>

          {/* Section 9: Security Safeguards & Breach Protocol */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <BellRing className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              9. Security Safeguards &amp; Data Breach Notification Protocol
            </h2>
            <p>
              Sharkgrid implements and maintains industry-standard technical and organizational security safeguards appropriate to the sensitivity
              of processed data, including role-based access controls and industry-standard encryption in transit and at rest.
            </p>
            <p>
              <strong>Breach Notification Protocol:</strong> In the event of a confirmed personal data breach impacting Candidate data, Sharkgrid shall:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>Notify the affected Data Fiduciary (Institution) without undue delay and in any event within seventy-two (72) hours of confirming the breach;</li>
              <li>Provide all necessary technical details, incident metrics, and cooperation to support the Institution in meeting its notification duties under the DPDP Act and any applicable CERT-In reporting directives.</li>
            </ul>
          </section>

          {/* Section 10: Candidate Rights */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileCheck2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              10. How Candidates Can Access, Correct, or Erase Their Data
            </h2>
            <p>Under Chapter III of the DPDP Act, 2023, Candidates have statutory rights regarding their personal data:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Right to Information &amp; Summary:</strong> Candidates may request a summary of personal data processed, including
                violation timestamps and incident photographs.
              </li>
              <li>
                <strong>Right to Correction &amp; Erasure:</strong> Candidates may request correction of inaccurate profile data or erasure
                of data no longer required for academic records or certification.
              </li>
              <li>
                <strong>Exercise of Statutory Rights:</strong> Because Sharkgrid processes data strictly on behalf of the Institution as
                Data Fiduciary, Candidates must submit data requests directly to their <strong>Institutional Examination Authority</strong>.
                Sharkgrid provides technical mechanisms to assist the Institution in executing verified requests within statutory timeframes.
              </li>
            </ul>
          </section>

          {/* Section 11: Grievance Redressal Officer */}
          <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              11. Designated Grievance Redressal Officer
            </h2>
            <p>
              In compliance with the Information Technology Act, 2000 (and the Intermediary Guidelines and Digital Media Ethics Code Rules, 2021)
              and the Digital Personal Data Protection Act, 2023, the designated Grievance Officer can be contacted at:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60 text-xs sm:text-sm space-y-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Amanpreet Singh</p>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">Designation: <strong>Head of Regulatory Compliance &amp; Grievance Redressal Officer</strong></p>
                  <p className="text-slate-600 dark:text-slate-400 font-semibold mt-1">Sharkgrid Technologies Private Limited</p>
                  <p className="text-slate-600 dark:text-slate-400">Postal Address: Registered Office, 2nd Floor, City Centre, Near Civil Lines, Bathinda, Punjab 151001, India</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Response Timelines</p>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 font-semibold">• Grievance Acknowledged: Within forty-eight (48) hours</p>
                  <p className="text-slate-600 dark:text-slate-400 font-semibold">• Grievance Resolution: Within thirty (30) days</p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-white mb-2">Direct Contact Channels:</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Grievances: </span>
                    <a href="mailto:grievance@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">grievance@sharkgrid.com</a>
                  </div>
                  <div>
                    <span className="text-slate-500">Privacy Inquiries: </span>
                    <a href="mailto:privacy@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">privacy@sharkgrid.com</a>
                  </div>
                  <div>
                    <span className="text-slate-500">Legal &amp; Contracts: </span>
                    <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">legal@sharkgrid.com</a>
                  </div>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#070d18] dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Sharkgrid Technologies Private Limited. All rights reserved. Testify is a registered trademark of Sharkgrid.</p>
          <div className="flex items-center gap-6">
            <Link href="/terms" className="hover:underline">Terms of Service</Link>
            <Link href="/privacy" className="font-semibold text-indigo-600 dark:text-cyan-400">Privacy Policy</Link>
            <Link href="/" className="hover:underline">Portal Home</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
