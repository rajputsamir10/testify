import { v4 as uuidv4 } from 'uuid';

/**
 * Generates a stable device fingerprint based on browser characteristics.
 * Stored in localStorage to persist across sessions.
 */
export const getDeviceFingerprint = () => {
  if (typeof window === 'undefined') return 'server';

  let fingerprint = localStorage.getItem('testify_device_id');
  if (!fingerprint) {
    // Basic hardware/browser fingerprint components
    const screenRes = `${window.screen.width}x${window.screen.height}`;
    const userAgent = window.navigator.userAgent;
    const language = window.navigator.language;
    
    // Combine components and a UUID to ensure uniqueness
    const raw = `${screenRes}|${userAgent}|${language}|${uuidv4()}`;
    fingerprint = btoa(raw).substring(0, 64);
    localStorage.setItem('testify_device_id', fingerprint);
  }
  return fingerprint;
};
