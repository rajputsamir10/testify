"use client"

import React from 'react'
import Link from 'next/link'
import {
  ShieldCheck,
  FileText,
  Scale,
  Lock,
  Cpu,
  AlertTriangle,
  Building2,
  Mail,
  ArrowLeft,
  CheckCircle2,
  Terminal,
} from 'lucide-react'
import ThemeToggleButton from '../components/ThemeToggleButton'

export default function TermsAndConditions() {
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
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
            <Scale className="h-3.5 w-3.5" />
            Legal Agreement
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Terms & Conditions of Service
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Effective Date: November 18, 2026 • Operated and Owned by <strong>Sharkgrid</strong>
          </p>
        </div>

        {/* Legal Body Sections */}
        <div className="mt-8 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Building2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              1. Acceptance & Corporate Ownership
            </h2>
            <p>
              These Terms & Conditions (&quot;Terms&quot;, &quot;Agreement&quot;) govern the access to and use of the
              <strong> Testify Ecosystem</strong>, including the Testify Computer-Based Testing (CBT) platform,
              the Testify OS bare-metal kiosk system, mobile and desktop applications, AI-assisted proctoring tools,
              and administrative portals (collectively, the &quot;Service&quot;).
            </p>
            <p>
              The Service is owned, developed, and operated exclusively by <strong>Sharkgrid</strong> (&quot;Company&quot;,
              &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;). By accessing or using the Service—whether as an Educational Institution,
              Enterprise Administrator, Invigilator, Faculty Member, or Candidate/Student—you agree to be legally bound
              by these Terms. If you do not agree to these Terms, you may not access or use the Service.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              2. Roles & Institutional Structure
            </h2>
            <p>
              The Testify Ecosystem operates primarily as a multi-tenant enterprise software solution:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Client Organization / Institution (&quot;Data Controller&quot;):</strong> The university, college, school,
                or enterprise that licenses Testify to conduct examinations. The Institution determines candidate eligibility,
                question content, examination schedules, passing criteria, and disciplinary actions.
              </li>
              <li>
                <strong>Sharkgrid (&quot;Data Processor&quot; / &quot;Service Provider&quot;):</strong> Provides the technological
                infrastructure, kiosk operating software, neural proctoring engines, and secure database hosting strictly in
                accordance with the Institution&apos;s directives.
              </li>
              <li>
                <strong>Candidates / Students (&quot;Test-Takers&quot;):</strong> Individuals authenticated through institutional
                credentials or station authorization keys to sit for examinations.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Terminal className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              3. Testify OS & Kiosk Lockdown Controls
            </h2>
            <p>
              To guarantee zero-compromise exam integrity, Testify deploys specialized client software, including the
              <strong> Testify OS Bare-Metal Kiosk</strong> and browser-based lock-step environments:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>System Restrictions:</strong> When active, Testify OS intentionally restricts background processes,
                multitasking (Alt+Tab, window switching), secondary display outputs, HDMI mirroring, external USB storage,
                virtual machine environments, developer inspection tools, and unauthorized network routing.
              </li>
              <li>
                <strong>Station Authorization:</strong> Access in exam centers requires daily institutional station keys
                (e.g., <code>TK-XXXX-XXXX</code>) issued by authorized campus administrators. Unauthorized tampering,
                reverse-engineering, kernel hook injection, or network packet manipulation of the kiosk runtime is strictly
                prohibited and constitutes a material breach of this Agreement.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              4. AI Proctoring & Human Invigilation Authority
            </h2>
            <p>
              Testify incorporates cutting-edge Edge Neural AI and WebRTC communication technologies to detect academic dishonesty:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Auxiliary Decision Support:</strong> Automated AI proctoring detections (e.g., face absence,
                multiple individuals in camera view, mobile phone detection, acoustic threshold exceedance) serve as
                <strong> auxiliary alerts</strong> for the institutional faculty and human invigilators.
              </li>
              <li>
                <strong>Human Invigilator Authority:</strong> Human invigilators retain ultimate authority over disciplinary
                actions. In the event of a false-positive detection resulting in automated exam submission, the Institution&apos;s
                invigilators have the authority and tooling (&quot;Pardon &amp; Re-Open Exam&quot;) to review photographic evidence
                and restore the candidate&apos;s examination session.
              </li>
              <li>
                <strong>Audio/Video Consent:</strong> By beginning a proctored examination, candidates explicitly consent
                to the real-time activation and telemetry capture of their connected camera and microphone devices.
              </li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              5. Candidate Code of Conduct & Academic Integrity
            </h2>
            <p>
              Every candidate sitting for an examination through Testify agrees to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Remain seated facing the camera continuously during the duration of the scheduled attempt.</li>
              <li>Ensure no secondary electronic devices (smartphones, smartwatches, headsets, secondary computers) are present in the exam environment.</li>
              <li>Refrain from verbal communication or collaborative interaction with any third party during testing.</li>
              <li>Never attempt to capture, copy, photograph, transcribe, or distribute examination questions or answer keys.</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileText className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              6. Intellectual Property Rights
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Institutional Content:</strong> All questions, answer options, test blueprints, rubrics, and
                syllabi created or uploaded by an Institution remain the exclusive intellectual property of that Institution.
              </li>
              <li>
                <strong>Testify Platform:</strong> The software, user interfaces, branding, bare-metal operating system
                images, neural algorithms, station key architectures, and documentation are the exclusive intellectual
                property of <strong>Sharkgrid</strong>.
              </li>
            </ul>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <AlertTriangle className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              7. Disclaimers & Technical Limitations
            </h2>
            <p>
              Sharkgrid strives for 99.9% uptime and carrier-grade reliability across all examination sessions. However:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                The Service is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis.
              </li>
              <li>
                Sharkgrid is not liable for disruptions resulting from candidate-side internet service provider (ISP) outages,
                campus power grid failures, damaged local webcams, or candidate hardware defects.
              </li>
              <li>
                Testify provides automated fault-tolerant answer persistence and instant session resume capabilities,
                ensuring that questions answered prior to any local technical disruption remain safely preserved in the database.
              </li>
            </ul>
          </section>

          {/* Section 8 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              8. Governing Law & Dispute Resolution
            </h2>
            <p>
              This Agreement shall be governed by, construed, and enforced in accordance with the laws of <strong>India</strong>,
              including the Information Technology Act, 2000, and the Digital Personal Data Protection Act, 2023, without regard
              to conflict of law principles. Any legal disputes arising out of or relating to this Agreement shall be subject
              to the exclusive jurisdiction of the competent courts having jurisdiction over the registered corporate domicile
              of Sharkgrid.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              9. Contact & Legal Notices
            </h2>
            <p>
              For legal inquiries, compliance verifications, or institutional enterprise licensing contracts, please contact:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="font-bold text-slate-900 dark:text-white">Sharkgrid Legal &amp; Compliance Office</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">Operating Entity: Sharkgrid</p>
              <p className="text-slate-600 dark:text-slate-400">
                Official Email: <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">legal@sharkgrid.com</a>
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Enterprise Inquiries: <a href="mailto:compliance@testify.io" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">compliance@testify.io</a>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
