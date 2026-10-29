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
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(window.location.search.indexOf('kiosk=1')!==-1||window.location.search.indexOf('mode=kiosk')!==-1||navigator.userAgent.indexOf('TestifyOS')!==-1||sessionStorage.getItem('testify_kiosk_mode')==='1'){document.documentElement.classList.add('kiosk-mode');sessionStorage.setItem('testify_kiosk_mode','1');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen">
        <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="beforeInteractive" />
        <Providers>{children}</Providers>
        <MobilePopup />
      </body>
    </html>
  )
}
