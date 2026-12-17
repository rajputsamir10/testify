"use client";

import { useState, useEffect } from "react";
import { X, Smartphone, Download } from "lucide-react";
import { Capacitor } from "@capacitor/core";

export default function MobilePopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Never show the download popup if the user is already inside the native app
    const isNative =
      (typeof Capacitor !== "undefined" && Capacitor.isNativePlatform()) ||
      (typeof window !== "undefined" && Boolean(window?.Capacitor?.isNativePlatform?.())) ||
      (typeof window !== "undefined" && (window?.location?.protocol === "capacitor:" || window?.location?.protocol === "ionic:"));

    if (isNative) {
      return;
    }

    // Check if dismissed in this session
    const dismissed = sessionStorage.getItem("mobilePopupDismissed");
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    // Check if mobile device
    const checkMobile = () => {
      const userAgent = typeof window !== "undefined" ? navigator.userAgent : "";
      const isMobileAgent = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
      const isSmallScreen = typeof window !== "undefined" && window.innerWidth <= 768;
      
      if (isMobileAgent || isSmallScreen) {
        // Add a small delay for better UX
        const timer = setTimeout(() => setIsVisible(true), 1500);
        return () => clearTimeout(timer);
      }
    };

    checkMobile();
    
    // Also listen to resize events in case they shrink the window
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  if (!isVisible || isDismissed) return null;

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    sessionStorage.setItem("mobilePopupDismissed", "true");
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4 md:p-6 pointer-events-none flex justify-center">
      <div 
        className="pointer-events-auto w-full max-w-sm bg-white/90 backdrop-blur-xl dark:bg-slate-900/90 rounded-2xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 p-5 transform transition-all duration-500 ease-out translate-y-0"
        style={{
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.2), 0 0 20px -5px rgba(59,130,246,0.15)'
        }}
      >
        <button 
          onClick={handleDismiss}
          className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close popup"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="flex items-start gap-4 pr-6">
          <div className="flex-shrink-0 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl p-3 shadow-lg shadow-blue-500/30">
            <Smartphone className="w-6 h-6 text-white" />
          </div>
          
          <div className="flex-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-tight">
              Testify for Android
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              For the best proctoring and exam experience, download our dedicated app.
            </p>
          </div>
        </div>
        
        <div className="mt-5 flex gap-3">
          <button 
            onClick={handleDismiss}
            className="flex-1 py-2.5 px-4 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors text-center"
          >
            Not Now
          </button>
          <a 
            href="#"
            onClick={(e) => {
              e.preventDefault();
              alert("Android app download link will be placed here.");
            }}
            className="flex-[2] flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-md shadow-blue-500/25 transition-all hover:shadow-blue-500/40 active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            Download App
          </a>
        </div>
      </div>
    </div>
  );
}
