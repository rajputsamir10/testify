import { v4 as uuidv4 } from 'uuid';

/**
 * Generates a stable device fingerprint based on browser characteristics.
 * Stored in localStorage to persist across sessions.
 */
export const getDeviceFingerprint = () => {
  if (typeof window === 'undefined') return 'server';

  let fingerprint = localStorage.getItem('testify_device_id');
  if (!fingerprint) {
    fingerprint = uuidv4();
    localStorage.setItem('testify_device_id', fingerprint);
  }
  return fingerprint;
};
