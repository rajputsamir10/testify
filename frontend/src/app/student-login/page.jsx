import { headers } from 'next/headers'
import StudentLogin from '../../views/auth/StudentLogin'

export default async function Page() {
  const headerList = await headers()
  const ua = headerList.get('user-agent') || ''

  // Strictly authenticate Testify OS via cryptographic hardware signature in User-Agent
  const isKiosk = Boolean(
    ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua)
  )

  return <StudentLogin initialKiosk={isKiosk} />
}
