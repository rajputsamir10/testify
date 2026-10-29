import { headers } from 'next/headers'
import StudentLogin from '../../views/auth/StudentLogin'

export default async function Page({ searchParams }) {
  const sp = await searchParams
  const headerList = await headers()
  const ua = headerList.get('user-agent') || ''

  const isKiosk =
    sp?.kiosk === '1' ||
    sp?.mode === 'kiosk' ||
    ua.includes('TestifyOS')

  return <StudentLogin initialKiosk={isKiosk} />
}
