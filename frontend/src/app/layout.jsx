// Copyright (c) 2026 Sharkgrid. All rights reserved.
import Script from 'next/script'
import '../index.css'
import 'react-toastify/dist/ReactToastify.css'
import '../utils/zodConfig'
import Providers from './providers'
import MobilePopup from '../components/MobilePopup'

export const metadata = {
  title: 'Testify',
  applicationName: 'Testify',
  description: 'Role-based online examination platform',
  other: {
    license: 'Proprietary',
    owner: 'Sharkgrid',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-platform="testify" data-owner="Sharkgrid" data-license="Proprietary" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var ua=navigator.userAgent||'';if(ua.indexOf('TestifyOS')!==-1&&/TestifySig\\/[a-f0-9]{64}/i.test(ua)){document.documentElement.classList.add('kiosk-mode');sessionStorage.setItem('testify_kiosk_mode','1');}else{sessionStorage.removeItem('testify_kiosk_mode');}}catch(e){}})();`,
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
