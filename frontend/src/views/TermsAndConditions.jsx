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
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Last Updated: November 18, 2026 • Governing Venue: Bathinda, Punjab, India • Operated by <strong>Sharkgrid</strong>
          </p>
        </div>

        {/* Legal Body Sections */}
        <div className="mt-8 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {/* Section 1: Entity & Acceptance */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Building2 className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              1. Operating Entity &amp; Binding Agreement
            </h2>
            <p>
              These Terms &amp; Conditions of Service (&quot;Terms&quot;, &quot;Agreement&quot;) constitute a legally binding
              contract between you (&quot;User&quot;, &quot;Institution&quot;, &quot;Candidate&quot;, &quot;Invigilator&quot;) and
              <strong> Sharkgrid</strong>, an enterprise technology venture having its administrative offices and operational seat
              at <strong>Bathinda, Punjab 151001, India</strong> (&quot;Sharkgrid&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;).
            </p>
            <p>
              Sharkgrid develops, owns, licenses, and administers the <strong>Testify Ecosystem</strong>, including:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>The Testify Computer-Based Testing (CBT) cloud platform and institutional admin portals;</li>
              <li>The Testify OS bare-metal lockdown operating system, PXE network boot images, and Live ISO installers;</li>
              <li>Edge neural AI proctoring services, WebRTC continuous surveillance feeds, and cryptographic audit vaults;</li>
              <li>Associated APIs, station authorization key protocols, and client application runtimes.</li>
            </ul>
            <p>
              By accessing, browsing, registering for, licensing, or executing tests on any component of Testify, you accept and
              agree to be bound by these Terms and our companion <Link href="/privacy" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">Privacy &amp; Proctoring Data Policy</Link>.
            </p>
          </section>

          {/* Section 2: Statutory Roles under DPDP Act */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              2. Governance &amp; Statutory Roles (DPDP Act, 2023)
            </h2>
            <p>
              In strict accordance with the Digital Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;) and international data
              protection frameworks:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  A. Educational Institution / Enterprise as &quot;Data Fiduciary&quot;
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  The client organization (university, college, school, board, or corporation) determines the purpose and means
                  of processing digital personal data. The Institution alone decides candidate eligibility, syllabi, questions,
                  evaluation rubrics, cutoff thresholds, penalty issuance, and final academic certifications.
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  B. Sharkgrid as &quot;Data Processor&quot;
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sharkgrid processes candidate telemetry, hardware signatures, answer submissions, and proctoring media strictly
                  on behalf of and under the documented instructions of the Data Fiduciary. Sharkgrid does not monetize, sell,
                  license, or use candidate personal data for commercial advertising or model training.
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: Minors & Parental Consent */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <UserX className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              3. Processing Data of Minors (Students Under 18)
            </h2>
            <p>
              Section 9 of the DPDP Act, 2023 establishes mandatory safeguards for children under the age of eighteen (18) years:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Fiduciary Covenant:</strong> The Institution (Data Fiduciary) expressly warrants, represents, and covenants
                that before enrolling, scheduling, or authenticating any candidate who is a minor, the Institution has obtained
                <strong> verifiable consent from the parent or lawful guardian</strong> of such child in accordance with applicable law.
              </li>
              <li>
                <strong>No Targeted Behavioral Tracking:</strong> Sharkgrid designs Testify to avoid behavioral profiling, targeted
                advertising, or psychological evaluation of children. Proctoring telemetry is limited exclusively to academic
                integrity verification during active test windows.
              </li>
              <li>
                <strong>Institutional Indemnity for Minors:</strong> The Institution agrees to defend and indemnify Sharkgrid against
                any regulatory investigations, claims, or fines arising from the Institution&apos;s failure to obtain or maintain
                verifiable parental consent.
              </li>
            </ul>
          </section>

          {/* Section 4: Software License Grant & Testify OS */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Terminal className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              4. Software License Grant &amp; Testify OS Bare-Metal Kiosk
            </h2>
            <p>
              <strong>License Grant:</strong> Subject to these Terms and payment of applicable institutional fees, Sharkgrid grants
              the Institution a limited, non-exclusive, non-transferable, non-sublicensable, revocable license to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Deploy Testify OS ISO images and PXE boot packages across designated examination stations located within authorized campus labs;</li>
              <li>Access and operate the Testify web application, administrative dashboards, and live proctoring command walls.</li>
            </ul>
            <p>
              <strong>100% Proprietary Commercial Software:</strong> The entire Testify Ecosystem—including the Testify OS
              bare-metal operating system, rolling station authorization key architecture (<code>TK-XXXX-XXXX</code>), on-device
              neural anti-cheating models, Live Exam Monitor, and cloud infrastructure—is <strong>strictly proprietary, closed-source
              commercial intellectual property owned exclusively by Sharkgrid</strong>. No candidate, institution, or third party is
              granted any source code rights, ownership title, or transfer of intellectual property. Standard underlying low-level
              hardware drivers or host system runtimes are external dependencies and convey zero licenses or rights to Testify software.
            </p>
            <p>
              <strong>Restrictions:</strong> Except as expressly licensed, neither the Institution nor any Candidate shall:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>Decompile, disassemble, reverse engineer, or decrypt the proprietary Testify station key generation algorithm, neural weights, or kiosk wrappers;</li>
              <li>Circumvent kernel hardware port locks, USB bus filters, virtual machine detection routines, or screen capture blockers;</li>
              <li>Re-distribute, sub-license, rent, or lease Testify OS images to third-party commercial testing centers without written Sharkgrid authorization.</li>
            </ul>
          </section>

          {/* Section 5: AI Proctoring Safeguards & Human Authority */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              5. AI Proctoring Safeguards, Human Review &amp; Accommodations
            </h2>
            <p>
              To maintain fair and legally defensible testing environments, Testify operates under stringent ethical safeguards:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>No Disciplinary Action on Automated Flags Alone:</strong> On-device neural models (face tracking, mobile phone
                detection, ambient speech monitoring) serve exclusively as <strong>decision-support aids</strong>. No candidate may be
                permanently disqualified, failed, or penalized based solely on raw AI alerts.
              </li>
              <li>
                <strong>Mandatory Human Invigilator Review:</strong> Disciplinary actions require review of high-resolution photographic
                audit records in the <em>Evidence Vault</em> by human invigilators.
              </li>
              <li>
                <strong>Pardon &amp; Re-Open Mechanism:</strong> If a candidate&apos;s exam is auto-submitted due to a rapid succession of
                false-positive detections (e.g. lighting dips, sudden sneezing, admit card adjustment), authorized invigilators
                possess the administrative tool (&quot;Pardon &amp; Re-Open Exam&quot;) to immediately restore the candidate&apos;s active attempt
                with all previous responses fully preserved.
              </li>
              <li>
                <strong>Accommodations for Disabilities &amp; Neurodivergent Traits:</strong> The Data Fiduciary may configure proctoring
                tolerances or exempt specific candidates who require assistive devices, motor tic allowances, specialized lighting,
                screen readers, or human scribes.
              </li>
              <li>
                <strong>Candidate Appeal Channel:</strong> Candidates dispute proctoring strikes directly through their institutional
                examination committee, which retains access to the unedited, timestamped evidence logs.
              </li>
            </ul>
          </section>

          {/* Section 6: Candidate Conduct */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Lock className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              6. Candidate Academic Integrity &amp; Acceptable Use
            </h2>
            <p>Every candidate participating in an examination session administered on Testify covenants to:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Sit for the examination personally without impersonation or unauthorized third-party presence;</li>
              <li>Keep their camera lens unobstructed and remain seated within active camera frame;</li>
              <li>Refrain from possessing or accessing secondary smart devices (phones, earphones, smart glasses, smartwatches);</li>
              <li>Never capture, photograph, transcribe, broadcast, or share test questions, coding problem prompts, or answer keys;</li>
              <li>Comply immediately with real-time instructions and warning banners dispatched by the proctoring faculty.</li>
            </ul>
          </section>

          {/* Section 7: Intellectual Property Rights */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileText className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              7. Intellectual Property Rights &amp; Absolute Proprietary Ownership
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Sharkgrid Proprietary Ownership:</strong> The entire Testify Ecosystem—including all software source code,
                the Testify OS bare-metal operating system, the rolling station authorization key architecture (<code>TK-XXXX-XXXX</code>),
                the Live Exam Monitor, AI neural proctoring engines, user interfaces, branding, and cloud architecture—is the
                <strong> exclusive, closed-source, proprietary intellectual property of Sharkgrid</strong>. No license granted herein
                transfers any title, copyright, patent, trade secret, or ownership rights to the Institution, Candidate, or any third party.
              </li>
              <li>
                <strong>Institutional Content Ownership:</strong> All examination question papers, multiple-choice options, test syllabi,
                rubrics, and academic materials uploaded or generated by the Institution remain the 100% exclusive intellectual
                property of the Institution. Sharkgrid claims zero ownership over institutional examination content.
              </li>
            </ul>
          </section>

          {/* Section 8: Account Security, Suspension & Termination */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              8. Account Security, Suspension &amp; Termination
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Credential Confidentiality:</strong> Users are responsible for safeguarding login credentials, rolling station
                passkeys, and one-time passwords. Sharing administrative or invigilator credentials is strictly prohibited.
              </li>
              <li>
                <strong>Right of Immediate Suspension:</strong> Sharkgrid reserves the right to suspend or revoke access to any account,
                station key, or institution tenant without prior notice if we detect distributed denial-of-service (DDoS) traffic,
                brute-force attacks against the API, unauthorized vulnerability scanning, exploitation of zero-day vulnerabilities,
                or severe contractual non-payment.
              </li>
              <li>
                <strong>Institutional Termination:</strong> Upon termination of an institutional licensing agreement, active test
                scheduling is halted, and institutional student records are archived or securely purged per the Data Processing Schedule.
              </li>
            </ul>
          </section>

          {/* Section 9: Fees, Taxes (GST) & Payment Terms */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <CreditCard className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              9. Commercial Terms, Billing &amp; Taxes (GST)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Licensing Fees:</strong> Institutions agree to pay all subscription, per-candidate attempt, or station seat
                licensing fees specified in their executed Enterprise Work Order or selected digital subscription tier.
              </li>
              <li>
                <strong>Goods &amp; Services Tax (GST):</strong> All fees are quoted in Indian Rupees (INR) exclusive of applicable
                Indian Goods and Services Tax (GST) or other statutory levies, which shall be invoiced additionally at the prevailing rate.
              </li>
              <li>
                <strong>Payment Schedule:</strong> Invoices are payable within thirty (30) days of issuance unless otherwise agreed.
                Late payments shall accrue interest at 1.5% per month or the statutory maximum rate, whichever is lower.
              </li>
              <li>
                <strong>Refund Policy:</strong> Because computational capacity, edge neural allocations, and station keys are provisioned
                upon booking, all allocated subscription and testing fees are non-refundable once scheduled exam sessions commence.
              </li>
            </ul>
          </section>

          {/* Section 10: Limitation of Liability & Indemnification */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <AlertTriangle className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              10. Limitation of Liability &amp; Institutional Indemnity
            </h2>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-50/30 p-4 space-y-3 dark:bg-amber-950/20">
              <p className="font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wide text-xs">
                Important Liability Limitations
              </p>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <strong>Liability Cap:</strong> To the maximum extent permitted by applicable Indian law, the total cumulative
                aggregate liability of Sharkgrid, its proprietors, affiliates, officers, and engineers arising out of or related to
                these Terms, whether in contract, tort (including negligence), or strict liability, shall be strictly capped at the
                <strong> total fees actually paid by the Institution to Sharkgrid in the twelve (12) months</strong> immediately preceding
                the event giving rise to liability (or INR 10,000 in the case of unpaid trial accounts).
              </p>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <strong>Consequential Damages Waiver:</strong> Under no circumstances shall Sharkgrid be liable for indirect, incidental,
                consequential, special, punitive, or exemplary damages, including lost student tuition, reputational harm, exam re-test
                logistical costs, loss of accreditation, or data corruption.
              </p>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <strong>Institutional Indemnification:</strong> The Institution shall defend, indemnify, and hold harmless Sharkgrid from
                and against any third-party claims, student lawsuits, regulatory fines, or damages arising out of:
                (i) Copyright infringement of examination questions uploaded by the Institution;
                (ii) Failure by the Institution to secure valid parental consent for minors;
                (iii) Disciplinary action taken by the Institution against a student;
                (iv) Campus electrical, hardware, or third-party ISP failures during live tests.
              </p>
            </div>
          </section>

          {/* Section 11: Responsible Disclosure & Safe Harbour */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Bug className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              11. Responsible Vulnerability Disclosure &amp; Security Safe-Harbour
            </h2>
            <p>
              Sharkgrid values the cybersecurity research community. If you discover a potential vulnerability in Testify OS,
              our WebRTC signaling, or API gateways:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Safe-Harbour Protection:</strong> Sharkgrid pledges not to initiate legal action under Section 43 or Section 66
                of the Information Technology Act, 2000 against security researchers who conduct good-faith vulnerability research in
                compliance with these disclosure rules.
              </li>
              <li>
                <strong>Reporting Channel:</strong> Disclose findings privately to <a href="mailto:security@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 underline">security@sharkgrid.com</a> with detailed reproduction steps and proof-of-concept payloads.
              </li>
              <li>
                <strong>Rules of Engagement:</strong> Researchers must never disrupt active exam sessions, access or alter candidate
                personal data, execute volumetric Denial of Service (DoS), or publicly disclose findings prior to a 90-day coordinated
                remediation window.
              </li>
            </ul>
          </section>

          {/* Section 12: Dispute Resolution & Concrete Venue */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Scale className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              12. Dispute Resolution, Arbitration &amp; Exclusive Venue (Bathinda, Punjab)
            </h2>
            <p>
              This Agreement shall be governed by, construed, and enforced exclusively in accordance with the laws of <strong>India</strong>.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Informal Negotiation:</strong> In the event of any controversy, claim, or dispute arising out of or relating to
                this Agreement, the parties shall first attempt in good faith to resolve the matter through mutual executive discussions
                for a period of at least thirty (30) days from written notice.
              </li>
              <li>
                <strong>Binding Arbitration:</strong> If the dispute is not resolved amicably within thirty (30) days, it shall be
                referred to and finally resolved by binding arbitration administered under the <strong>Arbitration and Conciliation Act, 1996</strong>
                (as amended). The arbitral tribunal shall consist of a sole arbitrator appointed by mutual consent of the parties, or
                failing agreement, in accordance with the Act.
              </li>
              <li>
                <strong>Seat &amp; Venue of Arbitration:</strong> The seat, legal place, and venue of arbitration shall be
                <strong> Bathinda, Punjab, India</strong>. The arbitration proceedings shall be conducted in the English language.
              </li>
              <li>
                <strong>Exclusive Court Jurisdiction:</strong> Subject to the arbitration clause above, the competent courts situated
                exclusively at <strong>Bathinda, Punjab, India</strong> shall have exclusive supervisory and curial jurisdiction over any
                interim relief, arbitral enforcement, or legal proceedings arising under this Agreement.
              </li>
            </ul>
          </section>

          {/* Section 13: Standard Boilerplate */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <FileText className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              13. General Legal Boilerplate
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Force Majeure:</strong> Sharkgrid shall not be liable for non-performance or delays resulting from acts beyond
                reasonable control, including acts of God, nationwide or state telecommunications cutoffs, power grid collapse,
                pandemics, wars, strikes, or governmental internet blackouts.
              </li>
              <li>
                <strong>Severability:</strong> If any provision of these Terms is held invalid or unenforceable by a court of competent
                jurisdiction, that provision will be severed, and the remaining provisions shall remain in full force and effect.
              </li>
              <li>
                <strong>Entire Agreement:</strong> These Terms, together with our Privacy Policy and any executed Institutional Enterprise
                Order, constitute the entire agreement between the parties regarding the Service, superseding all prior oral or written agreements.
              </li>
              <li>
                <strong>Modifications &amp; Notice:</strong> Sharkgrid may update these Terms periodically to reflect legislative updates
                or architectural enhancements. Material changes will be communicated via administrative dashboard notification or via
                posting on our website at least fifteen (15) days prior to taking effect.
              </li>
            </ul>
          </section>

          {/* Section 14: Contact & Named Grievance Officer */}
          <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
              <Mail className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
              14. Contact &amp; Named Grievance Redressal Officer
            </h2>
            <p>
              In compliance with the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023, the details of
              the designated Grievance Officer and corporate communication channels are provided below:
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60 text-xs sm:text-sm space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white">Sharkgrid Legal &amp; Grievance Office</p>
              <p className="text-slate-600 dark:text-slate-400">Designated Grievance Redressal Officer: <strong>Head of Legal &amp; Compliance, Sharkgrid</strong></p>
              <p className="text-slate-600 dark:text-slate-400">Postal Address: Sharkgrid Administrative Office, Bathinda, Punjab 151001, India</p>
              <p className="text-slate-600 dark:text-slate-400">
                Legal &amp; Contracts: <a href="mailto:legal@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">legal@sharkgrid.com</a>
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Data Privacy &amp; Grievances: <a href="mailto:grievance@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">grievance@sharkgrid.com</a>
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Security Disclosures: <a href="mailto:security@sharkgrid.com" className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">security@sharkgrid.com</a>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
