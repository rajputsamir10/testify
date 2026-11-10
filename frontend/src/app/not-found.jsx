import Link from 'next/link'
import { ArrowLeft, ShieldAlert } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-center dark:bg-[#070d18] transition-colors duration-200">
      <div className="max-w-md space-y-5 rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-[#0c1626]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="font-heading text-3xl font-black text-slate-900 dark:text-white">Page Not Found</h1>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          The requested examination portal page or endpoint does not exist or has been relocated.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-indigo-600/25 transition-all hover:scale-[1.02]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return Home</span>
        </Link>
      </div>
    </div>
  )
}
