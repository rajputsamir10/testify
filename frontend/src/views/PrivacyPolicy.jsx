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
      <main className="mx-auto max-w-4xl px-6 pt-28 pb-20 lg:px-8">
        {/* Header Hero */}
        <div className="border-b border-slate-200 pb-8 dark:border-slate-800">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5" />
            Data Protection &amp; Biometrics
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Privacy &amp; Proctoring Data Policy
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Effective Date: November 18, 2026 • Operated and Owned by <strong>Sharkgrid</strong>
          </p>
        </div>

        {/* Policy Body */}
        <div className="mt-8 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Building2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              1. Introduction &amp; Data Governance Structure
            </h2>
            <p>
              This Privacy Policy details how <strong>Sharkgrid</strong> (&quot;Company&quot;, &quot;we&quot;, &quot;our&quot;) collects,
              processes, secures, and retains personal, academic, and biometric proctoring information across the
              <strong> Testify Ecosystem</strong>.
            </p>
            <p>
              Under global data protection standards (including the Indian Digital Personal Data Protection Act, 2023,
              and GDPR principles):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Data Controller:</strong> The Educational Institution or Enterprise conducting the examination is the
                sole Data Controller. The Institution defines what student data is uploaded, who is authorized to test,
                and how exam results are published.
              </li>
              <li>
                <strong>Data Processor:</strong> Sharkgrid acts strictly as the Data Processor, operating the secure cloud
                infrastructure, Testify OS runtime, and neural proctoring engines under the strict contractual direction of the Institution.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Eye className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              2. Categories of Information Collected
            </h2>
            <p>To administer, authenticate, and proctor exams, Testify processes the following categories of data:</p>
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Identity &amp; Academic Data</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Student full name, institutional email address</li>
                  <li>University roll number / student enrollment ID</li>
                  <li>Department, course, and semester records</li>
                  <li>Profile verification photo for candidate identity matching</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Exam Telemetry &amp; Responses</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Selected MCQ answers, written subjective responses</li>
                  <li>Source code and execution outputs for programming problems</li>
                  <li>Question navigation timestamps and answer review flags</li>
                  <li>Exam completion timestamps and evaluated scores</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Station &amp; Device Signatures</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Client runtime type (Testify OS Bare-Metal vs. Web Browser)</li>
                  <li>Daily station authorization key (<code>TK-XXXX-XXXX</code>)</li>
                  <li>Operating system kernel metrics, battery status, IP address</li>
                  <li>Display dimensions and screen resolution</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <p className="font-bold text-slate-900 dark:text-white">Biometric &amp; Audio/Video Telemetry</p>
                <ul className="mt-2 list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <li>Live webcam video frames &amp; WebRTC video streams</li>
                  <li>Microphone ambient acoustic level telemetry</li>
                  <li>Facial landmark geometry mesh (processed locally on-device)</li>
                  <li>Incident evidence snapshots captured at violation timestamps</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              3. On-Device Edge Neural Processing Architecture
            </h2>
            <p>
              Testify employs an industry-leading <strong>Edge-First Privacy Architecture</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Local AI Inference:</strong> Real-time facial presence checks, multi-face scanning, and object
                detection (e.g. mobile device recognition) execute <em>locally within the candidate&apos;s device memory</em>
                via lightweight WebAssembly and WebGL neural models. Raw facial recognition coordinates are never retained
                or sold.
              </li>
              <li>
                <strong>WebRTC P2P Live Feeds:</strong> When an invigilator opens a candidate&apos;s live stream, the video
                and audio packets stream directly peer-to-peer (P2P) between the student&apos;s device and the teacher&apos;s browser
                over encrypted WebRTC channels (using Google STUN infrastructure), bypassing permanent intermediate cloud storage.
              </li>
              <li>
                <strong>Evidence Snapshots:</strong> Only upon the confirmed trigger of an academic integrity violation
                (e.g., student leaving camera frame, cell phone visible, second person in view) is a high-resolution
                photographic snapshot saved into the encrypted <strong>Audit Evidence Vault</strong> for human faculty review.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              4. Data Security &amp; Encryption Standards
            </h2>
            <p>Sharkgrid implements multi-layered enterprise grade safeguards:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Data in Transit:</strong> All HTTP API calls, telemetry heartbeats, and WebRTC signaling are encrypted using TLS 1.3 / HTTPS.</li>
              <li><strong>Data at Rest:</strong> Database records, answer vaults, and evidence photographs are stored using AES-256 bit server-side encryption.</li>
              <li><strong>Role-Based Access Control (RBAC):</strong> Strict institutional isolation ensures faculty and administrators can only view candidates within their own department and institution.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Trash2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              5. Data Retention &amp; Automatic Purging
            </h2>
            <p>
              We adhere strictly to the principle of <em>data minimization</em>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Ephemeral Telemetry:</strong> Real-time heartbeat frames and live video buffers are ephemeral and
                discarded as soon as updated frames are received.
              </li>
              <li>
                <strong>Violation Evidence Retention:</strong> Photographic incident snapshots and audit logs are retained
                for the duration specified in the Institution&apos;s enterprise agreement (typically 30 to 90 days following
                grade publication) to allow for formal academic grade appeals, after which they are permanently expunged.
              </li>
              <li>
                <strong>Account Deletion:</strong> Upon graduation or institutional request, student account records and
                associated proctoring logs can be permanently deleted via institutional administrative controls.
              </li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileCheck2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              6. Candidate &amp; Student Rights
            </h2>
            <p>
              Depending on your jurisdiction (such as under the India DPDP Act 2023 or GDPR), candidates have the right to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Review the historical violation logs and evidence photos recorded during their examination sessions.</li>
              <li>Request correction or rectification of inaccurate student profile information.</li>
              <li>Seek human review of automated proctoring alerts through their institutional examination committee.</li>
            </ul>
          </section>

          {/* Section 7 */}
          <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              7. Grievance Officer &amp; Privacy Contact
            </h2>
            <p>
              In accordance with the Information Technology Act, 2000, and the Digital Personal Data Protection Act, 2023,
              the Grievance Officer for data protection matters can be contacted at:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="font-bold text-slate-900 dark:text-white">Sharkgrid Data Protection &amp; Grievance Office</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">Designation: Data Protection Officer (DPO)</p>
              <p className="text-slate-600 dark:text-slate-400">Operating Entity: Sharkgrid</p>
              <p className="text-slate-600 dark:text-slate-400">
                Privacy Email: <a href="mailto:privacy@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">privacy@sharkgrid.com</a>
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Legal &amp; Compliance: <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">legal@sharkgrid.com</a>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
