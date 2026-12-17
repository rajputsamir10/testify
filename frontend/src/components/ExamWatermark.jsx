"use client"

import { useEffect, useState } from 'react'

export default function ExamWatermark({ user, attemptId }) {
  const [timeString, setTimeString] = useState(() => new Date().toLocaleTimeString())

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeString(new Date().toLocaleTimeString())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const studentName = user?.full_name || 'Candidate'
  const studentIdentifier = user?.roll_number || user?.email || attemptId?.slice(0, 8) || 'TESTIFY-SECURE'
  const orgName = user?.organization_name || 'Testify Secure Exam'

  const watermarkText = `${studentName} • ${studentIdentifier} • ${orgName} • ${timeString}`

  // 12 repeated lines across the screen to ensure full coverage on any screen size
  const rows = Array.from({ length: 12 })

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9990] flex select-none flex-col justify-around overflow-hidden p-4"
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {rows.map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex whitespace-nowrap text-[13px] font-mono font-bold tracking-widest text-slate-900/[0.06] dark:text-white/[0.07]"
          style={{
            transform: 'rotate(-20deg) scale(1.1)',
            transformOrigin: 'center center',
          }}
        >
          <span className="mr-16">{watermarkText}</span>
          <span className="mr-16">{watermarkText}</span>
          <span className="mr-16">{watermarkText}</span>
          <span className="mr-16">{watermarkText}</span>
        </div>
      ))}
    </div>
  )
}
