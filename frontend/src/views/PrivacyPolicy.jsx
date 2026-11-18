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
            DPDP Act &amp; Biometric Compliance
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Privacy &amp; Proctoring Data Policy
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Last Updated: November 18, 2026 • Administrative Seat: Bathinda, Punjab, India • Operated by <strong>Sharkgrid</strong>
          </p>
        </div>

        {/* Policy Body */}
        <div className="mt-8 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Building2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              1. Governance &amp; Statutory Roles (DPDP Act, 2023)
            </h2>
            <p>
              This Privacy &amp; Proctoring Data Policy explains how <strong>Sharkgrid</strong> (&quot;Company&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;),
              having its operational seat at <strong>Bathinda, Punjab 151001, India</strong>, handles digital personal data, biometric
              markers, and examination telemetry across the <strong>Testify Ecosystem</strong>.
            </p>
            <p>
              Under the Digital Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Data Fiduciary (The Educational Institution / Enterprise):</strong> The university, college, exam board, or
                organization administering the test is the Data Fiduciary. The Data Fiduciary establishes candidate eligibility,
                exam rubrics, and schedules, and directs the collection of personal data.
              </li>
              <li>
                <strong>Data Processor (Sharkgrid):</strong> Sharkgrid processes candidate data strictly in the capacity of a
                Data Processor on behalf of the Data Fiduciary under a formal data processing agreement. Sharkgrid does not own,
                monetize, share, or sell candidate data.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Eye className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              2. Categories of Information Collected &amp; Purpose
            </h2>
            <p>To administer, authenticate, and proctor exams, Testify processes the following categories of data:</p>
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Identity &amp; Academic Credentials</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Candidate legal name, institutional email address</li>
                  <li>University roll number, department, enrollment ID</li>
                  <li>Profile verification photo for candidate identity matching</li>
                  <li><strong>Purpose:</strong> Authenticate authorized test-takers and prevent impersonation.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Exam Telemetry &amp; Responses</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Selected MCQ answers, written subjective responses</li>
                  <li>Source code and execution outputs for programming problems</li>
                  <li>Navigation timestamps and question review status</li>
                  <li><strong>Purpose:</strong> Real-time answer persistence, evaluation, and grading.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Device &amp; Station Signatures</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Client runtime type (Testify OS Bare-Metal vs. Web Browser)</li>
                  <li>Daily station key (<code>TK-XXXX-XXXX</code>), IP address</li>
                  <li>Operating system kernel metrics, display dimensions, battery status</li>
                  <li><strong>Purpose:</strong> Enforce kiosk lockdown and detect unauthorized VM environments.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Audio/Video &amp; Biometric Telemetry</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Webcam video frames &amp; continuous WebRTC video streams</li>
                  <li>Microphone ambient acoustic decibel levels</li>
                  <li>Facial landmark geometry mesh (processed locally on-device)</li>
                  <li>High-resolution photographic snapshots captured during confirmed violations</li>
                  <li><strong>Purpose:</strong> Anti-cheating verification and evidence logging.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 3: Minors */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <UserX className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              3. Processing Data of Minors (Under 18 Years)
            </h2>
            <p>
              In strict adherence to Section 9 of the DPDP Act, 2023:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Verifiable Parental Consent:</strong> The Data Fiduciary (Institution) is contractually required to verify
                and obtain verifiable consent from the parent or lawful guardian of every minor candidate before enrolling them in Testify.
              </li>
              <li>
                <strong>No Harmful Tracking or Profiling:</strong> Testify does not engage in behavioral profiling, automated personality
                scoring, or commercial tracking of children. Proctoring operations are confined strictly to exam duration.
              </li>
            </ul>
          </section>

          {/* Section 4: Edge Processing vs Cloud */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              4. Edge-First Neural AI &amp; WebRTC Architecture
            </h2>
            <p>Testify minimizes biometric exposure through our proprietary Edge-First pipeline:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>On-Device Neural Execution:</strong> Neural network models (face presence, mobile phone recognition, multiple person
                detection) run <em>locally within candidate device RAM/WebGL/WASM</em>. Raw geometric facial landmark coordinates are
                computed in volatile memory and never transmitted to cloud servers.
              </li>
              <li>
                <strong>Ephemeral WebRTC Live Surveillance:</strong> When invigilators monitor candidates, video and audio streams flow
                directly peer-to-peer (P2P) between the candidate station and the faculty terminal via encrypted WebRTC channels (using Google STUN).
                Live video buffers are not stored on intermediate servers.
              </li>
              <li>
                <strong>Photographic Evidence Vault:</strong> High-resolution (640x480) photographic frames are captured and uploaded
                <strong> only upon confirmed infraction triggers</strong> (e.g. face leaving frame, phone visible, multiple people detected)
                to serve as verifiable proof for the invigilator.
              </li>
            </ul>
          </section>

          {/* Section 5: Access to Proctoring Evidence */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              5. Who Has Access to Proctoring Evidence?
            </h2>
            <p>
              Proctoring evidence is treated as confidential academic and personal data:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Authorized Faculty Only:</strong> Only authenticated invigilators, department deans, and institutional exam controllers
                assigned to that specific exam can inspect violation photos and logs.
              </li>
              <li>
                <strong>Strict Tenant Isolation:</strong> Multi-tenant isolation at the database query level ensures that no institution or
                third party can ever view records belonging to another institution.
              </li>
              <li>
                <strong>Immutable Audit Logging:</strong> Every viewing, strike issuance, or pardon action taken by an invigilator is
                stamped with an immutable audit log entry.
              </li>
            </ul>
          </section>

          {/* Section 6: Sub-processors & Hosting Locations */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Server className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              6. Sub-Processors &amp; Data Hosting Location (India)
            </h2>
            <p>
              In alignment with Indian data localization principles, Testify stores and processes all core institutional and student
              data within the territory of <strong>India</strong>:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-start justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Primary Cloud Hosting</p>
                  <p className="text-slate-500">Tier-IV MeitY-Empanelled Cloud Data Centers (AWS Asia Pacific - Mumbai / GCP India Central)</p>
                </div>
                <span className="font-mono text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded">India (Mumbai)</span>
              </div>
              <div className="flex items-start justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">WebRTC NAT Traversal (STUN)</p>
                  <p className="text-slate-500">Google Public STUN Infrastructure (Relays ephemeral network addresses, no payload storage)</p>
                </div>
                <span className="font-mono text-indigo-600 font-bold bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded">Global P2P</span>
              </div>
            </div>
          </section>

          {/* Section 7: Retention & Automated Purging */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Trash2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              7. Data Retention Period &amp; Automated Deletion
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Real-Time Telemetry:</strong> Compressed live heartbeat frames are ephemeral and overwritten continuously every few seconds.
              </li>
              <li>
                <strong>Violation Snapshots &amp; Audit Logs:</strong> Stored securely in the encrypted Evidence Vault for an institutional
                audit window (typically <strong>30 to 90 days following final exam result publication</strong>) to accommodate formal grade appeals,
                after which they are permanently deleted via automated database purging schedules.
              </li>
              <li>
                <strong>Institutional Account Deletion:</strong> Upon graduation or institutional contract termination, student personal records
                are expunged upon written instruction from the Data Fiduciary.
              </li>
            </ul>
          </section>

          {/* Section 8: Statutory Breach Notification */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <BellRing className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              8. Security Safeguards &amp; Data Breach Notification
            </h2>
            <p>
              Sharkgrid secures all data with AES-256 encryption at rest and TLS 1.3 encryption in transit.
            </p>
            <p>
              <strong>Breach Notification Protocol:</strong> In the unlikely event of a confirmed personal data breach affecting the
              Testify cloud infrastructure, Sharkgrid shall:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>Notify the affected Data Fiduciary (Institution) without undue delay and within seventy-two (72) hours of confirmation;</li>
              <li>Cooperate with the Data Fiduciary to submit requisite statutory notifications to the <strong>Data Protection Board of India</strong> in accordance with DPDP Act rules.</li>
            </ul>
          </section>

          {/* Section 9: Candidate Rights */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileCheck2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              9. How Candidates Can Access, Correct, or Erase Their Data
            </h2>
            <p>Under Chapter III of the DPDP Act, 2023, candidates have the following statutory rights:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Right of Access &amp; Summary:</strong> Candidates may request a summary of digital personal data processed during their exam,
                including violation timestamps and photo evidence.
              </li>
              <li>
                <strong>Right to Correction &amp; Erasure:</strong> Candidates may seek correction of inaccurate profile data or erasure of data
                whose retention is no longer necessary for academic certification.
              </li>
              <li>
                <strong>Exercise of Rights:</strong> Because Sharkgrid processes data on behalf of the Institution, candidates should submit requests
                directly to their <strong>Institutional Examination Authority / Data Fiduciary</strong>. Sharkgrid assists the Institution in fulfilling
                such verified requests within the statutory timeframe.
              </li>
            </ul>
          </section>

          {/* Section 10: Grievance Redressal */}
          <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              10. Designated Grievance Redressal Officer
            </h2>
            <p>
              For grievances, data protection inquiries, or regulatory notices under the Information Technology Act, 2000 and the DPDP Act, 2023,
              the designated Grievance Officer can be contacted at:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60 text-xs sm:text-sm space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white">Sharkgrid Data Protection &amp; Grievance Office</p>
              <p className="text-slate-600 dark:text-slate-400">Designation: <strong>Data Protection &amp; Grievance Redressal Officer</strong></p>
              <p className="text-slate-600 dark:text-slate-400">Operational Seat: Sharkgrid Administrative Office, Bathinda, Punjab 151001, India</p>
              <p className="text-slate-600 dark:text-slate-400">
                Grievance Redressal Email: <a href="mailto:grievance@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">grievance@sharkgrid.com</a>
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Privacy Enquiries: <a href="mailto:privacy@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">privacy@sharkgrid.com</a>
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Legal &amp; Contracts: <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">legal@sharkgrid.com</a>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
