import Script from 'next/script'
import '../index.css'
import 'react-toastify/dist/ReactToastify.css'
import '../utils/zodConfig'
import Providers from './providers'
import MobilePopup from '../components/MobilePopup'

export const metadata = {
  title: 'Testify',
  description: 'Role-based online examination platform',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen">
        <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="beforeInteractive" />
        <Providers>{children}</Providers>
        <MobilePopup />
      </body>
    </html>
  )
}
