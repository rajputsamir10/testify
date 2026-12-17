import { Capacitor, registerPlugin } from '@capacitor/core'

const NativeSecurity = registerPlugin('NativeSecurity')

/**
 * Checks whether the Android environment is compromised (running on emulator or rooted device).
 * Always returns { isSecure: true } on desktop/web browser.
 */
export async function checkDeviceIntegrity() {
  if (!Capacitor.isNativePlatform()) {
    return { isSecure: true, isEmulator: false, isRooted: false, isAdbEnabled: false, reason: '' }
  }

  try {
    const result = await NativeSecurity.checkIntegrity()
    return result || { isSecure: true, isEmulator: false, isRooted: false, isAdbEnabled: false, reason: '' }
  } catch (error) {
    console.warn('[NativeSecurity] checkDeviceIntegrity error:', error)
    return { isSecure: true, isEmulator: false, isRooted: false, isAdbEnabled: false, reason: '' }
  }
}

/**
 * Initiates Android Kiosk / LockTask Mode (Screen Pinning).
 * Blocks Home button, Overview, and notification pull-down.
 */
export async function startKioskMode() {
  if (!Capacitor.isNativePlatform()) {
    return false
  }

  try {
    await NativeSecurity.startKiosk()
    return true
  } catch (error) {
    console.warn('[NativeSecurity] startKioskMode error:', error)
    return false
  }
}

/**
 * Exits Android Kiosk / LockTask Mode upon exam completion or auto-submission.
 */
export async function stopKioskMode() {
  if (!Capacitor.isNativePlatform()) {
    return false
  }

  try {
    await NativeSecurity.stopKiosk()
    return true
  } catch (error) {
    console.warn('[NativeSecurity] stopKioskMode error:', error)
    return false
  }
}

/**
 * Listens for hardware unpin events (when cadet executes Back+Overview unpin gesture).
 * Returns an unsubscribe cleanup function.
 */
export function onKioskUnpinned(callback) {
  if (!Capacitor.isNativePlatform()) {
    return () => {}
  }

  let cleanup = () => {}
  NativeSecurity.addListener('kioskUnpinned', (data) => {
    callback(data)
  }).then((handle) => {
    cleanup = () => handle.remove()
  }).catch((err) => {
    console.warn('[NativeSecurity] Failed to attach kioskUnpinned listener:', err)
  })

  return () => cleanup()
}

/**
 * Listens for multi-window / split-screen attempts on Android.
 * Returns an unsubscribe cleanup function.
 */
export function onMultiWindowViolation(callback) {
  if (!Capacitor.isNativePlatform()) {
    return () => {}
  }

  let cleanup = () => {}
  NativeSecurity.addListener('multiWindowDetected', (data) => {
    callback(data)
  }).then((handle) => {
    cleanup = () => handle.remove()
  }).catch((err) => {
    console.warn('[NativeSecurity] Failed to attach multiWindowDetected listener:', err)
  })

  return () => cleanup()
}

/**
 * Toggles Android hardware screen security (FLAG_SECURE + FLAG_KEEP_SCREEN_ON).
 * Blocks screenshots, screen recorders, HDMI/Miracast mirroring, and recents card snapshots.
 */
export async function setScreenSecure(enable = true) {
  if (!Capacitor.isNativePlatform()) {
    return false
  }

  try {
    await NativeSecurity.setScreenSecure({ enable })
    return true
  } catch (error) {
    console.warn('[NativeSecurity] setScreenSecure error:', error)
    return false
  }
}
