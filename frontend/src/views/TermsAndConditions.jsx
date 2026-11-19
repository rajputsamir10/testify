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
  CreditCard,
  UserX,
  Bug,
  HelpCircle,
  Video,
  Key,
  Database,
  Clock,
  RefreshCw,
  Award,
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
      <main className="mx-auto max-w-4xl px-6 pt-28 pb-24 lg:px-8">
        {/* Header Hero */}
        <div className="border-b border-slate-200 pb-8 dark:border-slate-800">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
            <Scale className="h-3.5 w-3.5" />
            Master Legal Agreement
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Terms &amp; Conditions of Service
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span><strong>Version:</strong> 2.0</span>
            <span>•</span>
            <span><strong>Effective Date:</strong> November 19, 2026</span>
            <span>•</span>
            <span><strong>Governing Venue:</strong> Bathinda, Punjab, India</span>
            <span>•</span>
            <span><strong>Operated by:</strong> Sharkgrid</span>
          </div>
        </div>

        {/* Legal Body Sections */}
        <div className="mt-8 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          
          {/* Section 1: Operating Entity & Ecosystem Scope */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Building2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              1. Operating Entity &amp; Binding Agreement
            </h2>
            <p>
              These Terms &amp; Conditions of Service (&quot;Terms&quot;, &quot;Agreement&quot;) form a legally binding contract
              between you (an &quot;Institution&quot;, &quot;Invigilator&quot;, &quot;Candidate&quot;, or other &quot;User&quot;)
              and <strong>Sharkgrid Technologies Private Limited</strong> (operating under the trade name &quot;<strong>Sharkgrid</strong>&quot;),
              a private limited company incorporated under the laws of India, with its registered and administrative office at
              2nd Floor, City Centre, Near Civil Lines, Bathinda, Punjab 151001, India (&quot;Sharkgrid&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;).
            </p>
            <p>
              Sharkgrid develops, owns, licenses, and operates the <strong>Testify Ecosystem</strong> (the &quot;Service&quot;), which includes:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>The Testify Computer-Based Testing (CBT) cloud platform and institutional administration portals;</li>
              <li>The Testify OS bare-metal kiosk operating system, PXE network boot images, and Live ISO installers;</li>
              <li>AI-assisted proctoring services, WebRTC video and audio monitoring, and secure evidence storage (&quot;Evidence Vault&quot;);</li>
              <li>Associated APIs, station authorization key protocols, and client application runtimes.</li>
            </ul>
            <p>
              By accessing, registering for, licensing, or taking an examination on any part of the Service, you agree to these Terms
              and to our <Link href="/privacy" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">Privacy &amp; Proctoring Data Policy</Link> (the &quot;Privacy Policy&quot;),
              which is incorporated into this Agreement.
            </p>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <p className="font-bold text-indigo-950 dark:text-indigo-200">
                How Candidates accept these Terms:
              </p>
              <p className="mt-1 text-xs text-indigo-900/80 dark:text-indigo-300">
                Candidates are not usually parties to the Institution&apos;s master commercial contract with Sharkgrid. Each Candidate
                must accept these Terms, along with the camera and microphone capture consent set forth in Section 4, through a
                mandatory click-to-agree prompt before each proctored examination. The Institution must ensure this prompt is
                presented to every Candidate and must not allow a Candidate to begin an examination without accepting it.
              </p>
            </div>
          </section>

          {/* Section 2: Roles Under the DPDP Act, 2023 */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              2. Roles Under the DPDP Act, 2023
            </h2>
            <p>
              The Service is operated under the Digital Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;) and the rules made under it,
              together with other applicable Indian law:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  A. The Institution as Data Fiduciary
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  The university, college, school, board, or enterprise that licenses Testify determines the purpose and means of
                  processing Candidates&apos; personal data. The Institution alone decides Candidate eligibility, syllabi, questions,
                  evaluation rubrics, cut-off thresholds, disciplinary action, and final academic results.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  B. Sharkgrid as Data Processor
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sharkgrid processes Candidate telemetry, device signatures, answer submissions, and proctoring media only on
                  behalf of, and under the documented instructions of, the Institution. Sharkgrid does not sell Candidate personal data,
                  use it for advertising, or use it to train artificial intelligence models.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  C. Privacy Policy
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  The <Link href="/privacy" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">Privacy &amp; Proctoring Data Policy</Link> sets out what data is collected and why, retention and deletion periods,
                  who can access proctoring evidence, sub-processors and hosting location, any cross-border transfers, breach notification,
                  and how Candidates can exercise their statutory rights through the Institution.
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: Minors (Candidates Under 18) */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <UserX className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              3. Minors (Candidates Under 18)
            </h2>
            <p>
              The DPDP Act sets special statutory rules for the personal data of children (individuals under the age of 18):
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Verifiable Parental Consent:</strong> Before enrolling, scheduling, or authenticating any Candidate who is a
                minor, the Institution must obtain verifiable consent from the Candidate&apos;s parent or lawful guardian as required
                by applicable law, and must maintain an auditable record of such consent.
              </li>
              <li>
                <strong>No Behavioral Profiling or Targeted Advertising:</strong> Sharkgrid does not use Testify to track or profile
                children&apos;s behavior, display targeted advertising, or conduct psychological evaluation. Proctoring data is
                collected strictly to verify academic integrity during active examination windows.
              </li>
              <li>
                <strong>Compliance with DPDP Rules:</strong> Both parties will adhere to the DPDP Rules as they apply to children&apos;s data,
                including any statutory exemptions available for recognized educational institutions.
              </li>
            </ul>
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              Note: The Institution&apos;s legal responsibility for securing parental consent is addressed exclusively in Section 12 (Indemnification).
            </p>
          </section>

          {/* Section 4: AI Proctoring, Audio/Video Consent & Human Review */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Video className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              4. AI Proctoring, Audio/Video Consent &amp; Human Review
            </h2>
            <div className="space-y-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <p className="font-bold text-emerald-950 dark:text-emerald-200">
                  A. Consent to Camera and Microphone Capture
                </p>
                <p className="mt-1 text-xs text-emerald-900/80 dark:text-emerald-300">
                  By clicking &quot;I Agree&quot; and beginning a proctored examination, the Candidate (or, for a minor, the parent
                  or guardian through the Institution) consents to the activation of the device camera and microphone and to the
                  capture, transmission, and storage of video, audio, photographs, including a scan of the Candidate&apos;s immediate
                  testing surroundings where requested by an authorized invigilator, and related telemetry during the examination, for the
                  sole purpose of verifying academic integrity. This consent applies only to the active examination window. The Candidate
                  may withdraw consent at any time, but doing so may prevent the Candidate from taking or completing the proctored
                  examination, and the Institution will determine appropriate academic consequences.
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  B. Automated Proctoring Safeguards
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Testify uses automated detection (such as face absence, multiple persons in view, mobile phone detection, and sound
                  level thresholds) strictly as decision support:
                </p>
                <ul className="mt-2 list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                  <li>
                    <strong>No Disciplinary Action on Automated Flags Alone:</strong> No Candidate may be disqualified, failed, or
                    penalized based solely on an automated algorithm alert.
                  </li>
                  <li>
                    <strong>Mandatory Human Review:</strong> Any disciplinary action requires a human invigilator or the Institution&apos;s
                    examination committee to independently review the timestamped footage and photos in the Evidence Vault.
                  </li>
                  <li>
                    <strong>Pardon &amp; Re-Open:</strong> If an examination is auto-submitted due to false-positive detections
                    (such as lighting fluctuations, sneezing, or adjusting an admit card), authorized invigilators may utilize the
                    &quot;Pardon &amp; Re-Open Exam&quot; tool to restore the attempt with all earlier responses preserved.
                  </li>
                  <li>
                    <strong>Accommodations:</strong> The Institution may adjust proctoring sensitivity or exempt Candidates who require
                    assistive devices, screen readers, certified scribes, specialized lighting, or other documented disability accommodations.
                  </li>
                  <li>
                    <strong>Candidate Appeals:</strong> Candidates have the right to dispute any proctoring violation flag through the
                    Institution&apos;s examination committee, which maintains full access to the audit logs.
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 5: Software License & Testify OS Kiosk */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Terminal className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              5. Software License &amp; Testify OS Kiosk
            </h2>
            <div className="space-y-3">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">A. License Grant</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Subject to these Terms and payment of applicable fees, Sharkgrid grants the Institution a limited, non-exclusive,
                  non-transferable, non-sublicensable, revocable license, for the term of the Institution&apos;s subscription or work order, to:
                </p>
                <ul className="mt-1 list-disc pl-5 space-y-0.5 text-xs">
                  <li>deploy Testify OS images and PXE boot packages on designated examination stations in the Institution&apos;s authorized testing labs; and</li>
                  <li>use the Testify web application, administrative dashboards, and live proctoring monitor.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">B. Proprietary Components</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    The Testify rolling station key architecture, kiosk launcher, on-device neural detection models, Live Exam Monitor,
                    cloud services, user interfaces, and branding (the &quot;Proprietary Components&quot;) are proprietary, closed-source
                    software owned exclusively by Sharkgrid. No source code rights, ownership, or other intellectual property rights in the
                    Proprietary Components are transferred to any Institution, Candidate, or third party.
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-900 dark:text-white">C. Third-Party Open-Source Components</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Testify OS is built on Alpine Linux and incorporates third-party open-source components (including the Linux kernel,
                    BusyBox, and musl libc). These components remain under their own respective licenses (such as GNU GPL, Apache 2.0,
                    and MIT) and belong to their respective authors. Nothing in these Terms limits any right you have under those licenses.
                    License texts and, where required by applicable copyleft licenses, the corresponding source code (including any
                    modifications to GPL-licensed components) are available on request by contacting{' '}
                    <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">legal@sharkgrid.com</a>.
                    &quot;Alpine Linux&quot; is a trademark of its owner; Testify is not endorsed by or affiliated with the Alpine Linux project.
                  </p>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-900 dark:text-white">D. License Restrictions</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Except as expressly permitted by this Agreement, or by applicable law or an open-source license for the open-source
                  components, neither the Institution nor any Candidate may:
                </p>
                <ul className="mt-1 list-disc pl-5 space-y-1 text-xs">
                  <li>decompile, disassemble, reverse engineer, or decrypt the Proprietary Components, including the station key generation algorithm, detection models, and kiosk launcher;</li>
                  <li>bypass or disable hardware port locks, USB storage filters, virtual machine detection, or screen-capture blocking, other than good-faith security research under Section 14;</li>
                  <li>redistribute, sublicense, rent, or lease Testify OS images or Proprietary Components to any third party, including unauthorized commercial testing centers, without Sharkgrid&apos;s prior written authorization.</li>
                </ul>
              </div>

              <div>
                <p className="font-bold text-slate-900 dark:text-white">E. Kiosk Controls &amp; Station Authorization</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  While Testify OS or the browser lockdown runtime is active, it restricts background processes, window switching, secondary displays,
                  external storage devices, virtual machines, developer tools, and unauthorized network routing. Station access in exam centers
                  requires rolling station keys issued by the Institution&apos;s authorized administrators. Tampering with the kiosk runtime or its
                  network traffic, other than permitted research under Section 14, constitutes a material breach of this Agreement.
                </p>
              </div>
            </div>
          </section>

          {/* Section 6: Candidate Code of Conduct */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              6. Candidate Code of Conduct
            </h2>
            <p>Every Candidate taking an examination on Testify agrees to strictly adhere to the following academic standards:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Sit the examination personally, without impersonation, proxy assistance, or the unauthorized presence of third parties;</li>
              <li>Keep the camera unobstructed, adequately lit, and remain continuously seated within the camera viewport;</li>
              <li>Not possess, view, or use secondary electronic devices (such as smartphones, smartwatches, tablets, earpieces, or smart glasses), unless expressly approved by the Institution as an accommodation;</li>
              <li>Not communicate with any third party through verbal, written, or electronic means during the examination;</li>
              <li>Not capture, photograph, record, transcribe, share, leak, or distribute examination questions, prompts, or answer keys;</li>
              <li>Promptly comply with all real-time instructions, room scans of immediate testing surroundings, and verbal or textual warnings issued by authorized invigilators.</li>
            </ul>
          </section>

          {/* Section 7: Intellectual Property */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileText className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              7. Intellectual Property
            </h2>
            <div className="space-y-3">
              <p>
                <strong>Sharkgrid Intellectual Property:</strong> Sharkgrid owns all right, title, and interest in and to the Proprietary
                Components and all related intellectual property, subject to Section 5C (Third-Party Open-Source Components). No license
                under this Agreement transfers title, copyright, patent, trade secret, or other ownership rights to any User.
              </p>
              <p>
                <strong>Institution Intellectual Property:</strong> All questions, answer options, syllabi, rubrics, exam configurations,
                and other academic content created or uploaded by the Institution remain the Institution&apos;s exclusive property. Sharkgrid
                claims zero ownership over such institutional content and will process it solely to deliver the Service.
              </p>
            </div>
          </section>

          {/* Section 8: Accounts, Suspension & Termination */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              8. Accounts, Suspension &amp; Termination
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Credential Confidentiality:</strong> Users must maintain login credentials, station passkeys, and one-time
                passwords in strict confidence. Sharing administrator, teacher, or invigilator credentials is strictly prohibited.
              </li>
              <li>
                <strong>Suspension Rights:</strong> Sharkgrid may suspend or revoke an account, station key, or institutional tenant,
                with notice where reasonably practicable, if we detect distributed denial-of-service (DDoS) traffic, brute-force API attacks,
                unauthorized vulnerability scanning, a material breach of these Terms, or serious non-payment. Good-faith research
                conducted in strict compliance with Section 14 is expressly excluded from grounds for suspension.
              </li>
              <li>
                <strong>Safeguarding Live Exams:</strong> Where technically and reasonably possible, Sharkgrid will avoid suspending
                institutional access during an examination session already in active progress, unless necessary to avert severe system-wide harm
                or security compromise.
              </li>
              <li>
                <strong>Termination &amp; Data Deletion:</strong> When an Institution&apos;s agreement concludes, new test scheduling ceases,
                and the Institution&apos;s Candidate records are securely archived, returned, or permanently purged as specified in the
                data processing schedule and the Privacy Policy.
              </li>
            </ul>
          </section>

          {/* Section 9: Fees, Taxes & Payment */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <CreditCard className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              9. Fees, Taxes &amp; Payment
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              [Note: This section applies upon entering commercial work orders. Invoicing Goods and Services Tax requires statutory GST registration.]
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Commercial Fees:</strong> Institutions agree to pay the subscription, per-attempt, or station-seat fees specified
                in their applicable work order or selected plan tier.
              </li>
              <li>
                <strong>Goods &amp; Services Tax (GST):</strong> All fees are stated in Indian Rupees (INR) and exclude applicable GST and
                other statutory levies, which shall be charged additionally at prevailing statutory rates once applicable.
              </li>
              <li>
                <strong>Payment Terms:</strong> Invoices are payable within thirty (30) days of issuance unless otherwise agreed in writing.
                Late payments accrue interest at the lower of 1.5% per month or the maximum rate permissible by law.
              </li>
              <li>
                <strong>Refund Policy:</strong> Because compute capacity and rolling station keys are reserved upon session scheduling,
                fees are non-refundable once scheduled examination windows commence, except where Sharkgrid is unable to provide the Service
                due to failures within its direct control.
              </li>
            </ul>
          </section>

          {/* Section 10: Disclaimers & Service Availability */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <AlertTriangle className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              10. Disclaimers &amp; Service Availability
            </h2>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">A. &quot;As Is&quot; Provision</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  To the maximum extent permitted by applicable law, the Service is provided &quot;as is&quot; and &quot;as available&quot;,
                  without warranties, guarantees, or representations of any kind, whether express, statutory, or implied, beyond those
                  explicitly set forth in this Agreement or mandated by law.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">B. Service Availability &amp; Uptime</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sharkgrid endeavors to maintain high system availability but does not guarantee uninterrupted, zero-defect, or error-free
                  operation. Any formal uptime commitment or SLA is binding only if executed within a signed institutional service level agreement.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">C. Factors Outside Direct Control</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sharkgrid is not liable for disruptions or test interruptions arising from Candidate internet service provider (ISP) outages,
                  institutional campus power grid failures, public internet routing latency, damaged student webcams or microphones, or hardware faults
                  in third-party client workstations.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">D. Answer Preservation &amp; Session Resume</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Testify saves responses to its servers during the attempt and allows a Candidate to resume after a technical interruption.
                  This is a resilience feature and not a guarantee against all data loss.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">E. Nature of Automated Detection</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Automated computer vision and acoustic algorithms are subject to margins of error and function strictly as invigilation
                  decision-support tools as detailed in Section 4.
                </p>
              </div>
            </div>
          </section>

          {/* Section 11: Limitation of Liability */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              11. Limitation of Liability
            </h2>
            <div className="space-y-3">
              <p>
                <strong>Liability Cap:</strong> To the maximum extent permitted by applicable law, Sharkgrid&apos;s total aggregate liability
                arising out of or relating to this Agreement, whether sounding in contract, tort (including negligence), statutory duty, or
                otherwise, shall be strictly limited to the actual fees paid by the Institution to Sharkgrid in the twelve (12) months immediately
                preceding the event giving rise to liability (or INR 10,000 in the case of unpaid trial or pilot deployments).
              </p>
              <p>
                <strong>Exclusion of Indirect &amp; Consequential Damages:</strong> In no event shall Sharkgrid be liable for any indirect,
                incidental, consequential, special, exemplary, or punitive damages, including loss of institutional tuition, damage to reputation,
                costs of re-conducting examinations, or loss of academic accreditation, to the fullest extent permitted by law.
              </p>
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                <strong>Statutory Carve-Out:</strong> Nothing in this Agreement shall limit or exclude either party&apos;s liability for
                fraud, fraudulent misrepresentation, wilful misconduct, gross negligence, breach of confidentiality obligations, or any other
                liability that cannot lawfully be limited or excluded under applicable Indian law.
              </div>
            </div>
          </section>

          {/* Section 12: Indemnification */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              12. Indemnification
            </h2>
            <p>
              The Institution agrees to defend, indemnify, and hold harmless Sharkgrid, its affiliates, and personnel from and against any
              third-party claims, legal actions, regulatory proceedings, damages, and resulting losses or fines arising from or relating to:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>(i) Infringement of third-party copyright, trade secret, or intellectual property rights by examination content uploaded by the Institution;</li>
              <li>(ii) The Institution&apos;s failure to obtain, record, or verify lawful parental or guardian consent for minor Candidates as required under Section 3;</li>
              <li>(iii) Disciplinary sanctions, disqualifications, grade adjustments, or academic decisions made by the Institution regarding a Candidate; or</li>
              <li>(iv) The Institution&apos;s material breach of its obligations under these Terms.</li>
            </ul>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Sharkgrid will promptly notify the Institution of any indemnifiable claim, grant the Institution reasonable control over the defense,
              and cooperate at the Institution&apos;s expense. The Institution shall not settle any claim that imposes financial or non-financial
              burdens upon Sharkgrid without Sharkgrid&apos;s prior written consent.
            </p>
          </section>

          {/* Section 13: Data Security & Breach Notification */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Database className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              13. Data Security &amp; Breach Notification
            </h2>
            <p>
              Sharkgrid implements and maintains industry-standard technical and organizational security safeguards appropriate to the sensitivity of
              processed data, including role-based access controls and industry-standard encryption in transit and at rest.
            </p>
            <p>
              If Sharkgrid confirms a personal data breach affecting Candidate personal data, Sharkgrid shall notify the affected Institution
              without undue delay and in any event within seventy-two (72) hours of confirming the breach, and shall support the Institution
              in meeting its notification duties under the DPDP Act and any applicable CERT-In requirements.
            </p>
          </section>

          {/* Section 14: Responsible Vulnerability Disclosure & Safe Harbour */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Bug className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              14. Responsible Vulnerability Disclosure &amp; Safe Harbour
            </h2>
            <p>
              Sharkgrid values constructive, ethical security research aimed at hardening Testify OS, our WebRTC signaling protocols, and API gateways:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">A. Safe Harbour Commitment</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  If you conduct security research in strict compliance with these rules, Sharkgrid <strong>will not initiate or support legal
                  action</strong> against you, including criminal or civil complaints under Sections 43 and 66 of the Information Technology Act,
                  2000. This safe-harbour commitment binds Sharkgrid only and does not restrict independent third parties (such as law enforcement or
                  institutions).
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 dark:text-white">B. Mandatory Research Rules</p>
                <ul className="mt-1 list-disc pl-5 space-y-1 text-xs">
                  <li><strong>Private Disclosure:</strong> Send reports exclusively to <a href="mailto:security@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">security@sharkgrid.com</a> with complete reproduction steps and proof-of-concept material.</li>
                  <li><strong>No Exam Disruption:</strong> Never disrupt, interrupt, or degrade live academic examination sessions or testing stations.</li>
                  <li><strong>Candidate Privacy:</strong> Do not access, modify, download, or retain Candidate personal data beyond the absolute minimum necessary to demonstrate proof of vulnerability.</li>
                  <li><strong>No Denial of Service:</strong> Strictly do not execute volumetric denial-of-service (DoS/DDoS) attacks or automated stress testing against public endpoints.</li>
                  <li><strong>No Social Engineering or Physical Attacks:</strong> Social engineering (phishing) and physical attacks against personnel, data centers, or campus facilities are strictly prohibited.</li>
                  <li><strong>Authorization Boundary:</strong> Test only on your own accounts, designated sandbox stations, or with the explicit written permission of the participating Institution.</li>
                  <li><strong>Embargo Period:</strong> Maintain strict confidentiality regarding findings until the vulnerability has been remediated or ninety (90) days have elapsed from reporting, whichever occurs first.</li>
                </ul>
              </div>

              <div>
                <p className="font-bold text-slate-900 dark:text-white">C. Acknowledgment</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sharkgrid will acknowledge receipt of legitimate vulnerability reports within five (5) business days and provide reasonable status updates during remediation.
                </p>
              </div>
            </div>
          </section>

          {/* Section 15: Governing Law & Dispute Resolution */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              15. Governing Law &amp; Dispute Resolution
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong>Governing Law:</strong> This Agreement and any disputes arising hereunder shall be governed by and construed in
                accordance with the laws of India.
              </li>
              <li>
                <strong>Good-Faith Negotiation:</strong> Before initiating formal proceedings, the parties agree to make a good-faith effort
                to resolve any dispute amicably through executive consultations for a minimum of thirty (30) days following written notice of dispute.
              </li>
              <li>
                <strong>Binding Arbitration:</strong> Any dispute not resolved through negotiation shall be finally settled by binding arbitration
                under the Arbitration and Conciliation Act, 1996 (as amended). The arbitration shall be conducted by a sole arbitrator mutually
                appointed, or failing agreement, designated in accordance with the Act.
              </li>
              <li>
                <strong>Seat, Venue &amp; Language:</strong> The seat and legal venue of arbitration shall be <strong>Bathinda, Punjab, India</strong>,
                and proceedings shall be conducted in English.
              </li>
              <li>
                <strong>Exclusive Court Jurisdiction:</strong> Subject to the arbitration agreement above, the competent courts situated at
                <strong> Bathinda, Punjab, India</strong> shall possess exclusive jurisdiction over interim relief, enforcement of arbitral awards,
                and matters not subject to arbitration.
              </li>
            </ul>
          </section>

          {/* Section 16: General Provisions */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileText className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              16. General Provisions
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong>Force Majeure:</strong> Neither party shall be liable for failure or delay in performance caused by circumstances beyond
                reasonable control, including natural catastrophes, telecommunication or power grid failures, pandemics, civil unrest, war,
                strikes, or government-mandated internet shutdowns. Payment obligations for services rendered prior to the event are not excused.
              </li>
              <li>
                <strong>Severability:</strong> If any provision of these Terms is determined by a court of competent jurisdiction to be invalid,
                illegal, or unenforceable, such provision shall be limited or severed to the minimum extent necessary, and all remaining provisions
                shall remain in full force and effect.
              </li>
              <li>
                <strong>Entire Agreement:</strong> These Terms, together with the Privacy &amp; Proctoring Data Policy and any executed institutional
                work order or SLA, constitute the complete agreement between the parties regarding the Service. In the event of direct conflict,
                the terms of an executed commercial work order shall govern.
              </li>
              <li>
                <strong>Assignment:</strong> The Institution may not assign or transfer its rights or obligations without Sharkgrid&apos;s prior written
                consent. Sharkgrid may assign this Agreement in connection with a merger, acquisition, corporate reorganization, or sale of assets,
                with notice to the Institution.
              </li>
              <li>
                <strong>Amendments &amp; Notice:</strong> Sharkgrid may update these Terms to reflect legal or technological developments. We will
                provide at least fifteen (15) days&apos; advance notice of material revisions via the administrative portal or official website.
                Continued use of the Service following the effective date constitutes acceptance. If an amendment is materially adverse, the
                Institution may terminate its subscription prior to the effective date.
              </li>
              <li>
                <strong>Notices:</strong> Formal legal notices to Sharkgrid must be transmitted in writing to the official contact address and email
                detailed in Section 17.
              </li>
            </ul>
          </section>

          {/* Section 17: Contact & Grievance Redressal */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              17. Contact &amp; Grievance Redressal
            </h2>
            <p>
              In compliance with the Information Technology Act, 2000 (and the Intermediary Guidelines and Digital Media Ethics Code Rules, 2021)
              and the Digital Personal Data Protection Act, 2023, Sharkgrid maintains a designated Grievance Redressal Officer:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Designated Grievance Officer</p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">Amanpreet Singh</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Head of Regulatory Compliance &amp; Grievance Redressal Officer</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold mt-1">Sharkgrid Technologies Private Limited</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Registered Office: 2nd Floor, City Centre, Near Civil Lines, Bathinda, Punjab 151001, India
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Response Timelines</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 font-semibold">
                    • Grievance Acknowledgement: Within forty-eight (48) hours
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 font-semibold">
                    • Grievance Resolution: Within thirty (30) days
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-white mb-2">Dedicated Departmental Inboxes:</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Legal &amp; Contracts: </span>
                    <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">legal@sharkgrid.com</a>
                  </div>
                  <div>
                    <span className="text-slate-500">Grievances &amp; Privacy: </span>
                    <a href="mailto:grievance@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">grievance@sharkgrid.com</a>
                  </div>
                  <div>
                    <span className="text-slate-500">Security Disclosures: </span>
                    <a href="mailto:security@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">security@sharkgrid.com</a>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                * Note on Candidate Data Requests: Because Candidate data is processed on behalf of the educational institution as Data Fiduciary,
                requests regarding candidate access, correction, or erasure must be routed directly through the Institution. Sharkgrid will
                assist the Institution in executing verified requests.
              </p>
            </div>
          </section>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#070d18] dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Sharkgrid Technologies Private Limited. All rights reserved. Testify is a registered trademark of Sharkgrid.</p>
          <div className="flex items-center gap-6">
            <Link href="/terms" className="font-semibold text-indigo-600 dark:text-cyan-400">Terms of Service</Link>
            <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link href="/" className="hover:underline">Portal Home</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
