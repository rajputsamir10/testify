import nacl from 'tweetnacl'

const STORAGE_KEY = 'testify_station_session'

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim()
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

export function generateStationKeyPair() {
  const kp = nacl.sign.keyPair()
  return {
    publicKeyHex: bytesToHex(kp.publicKey),
    secretKeyHex: bytesToHex(kp.secretKey),
  }
}

export function signStationRequest(stationId, secretKeyHex) {
  const timestamp = Math.floor(Date.now() / 1000)
  const message = `${stationId}:${timestamp}`
  const msgBytes = new TextEncoder().encode(message)
  const sigBytes = nacl.sign.detached(msgBytes, hexToBytes(secretKeyHex))
  return {
    station_id: stationId,
    timestamp,
    signature: bytesToHex(sigBytes),
  }
}

export function installStationSigner(stationId, secretKeyHex) {
  if (typeof window === 'undefined' || !stationId || !secretKeyHex) return
  window.__TESTIFY_STATION_SIGN__ = () => signStationRequest(stationId, secretKeyHex)
}

export function saveStationSession(session) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    if (session?.status === 'approved' && session?.stationId && session?.secretKeyHex) {
      installStationSigner(session.stationId, session.secretKeyHex)
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadStationSession() {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.status === 'approved' && parsed?.stationId && parsed?.secretKeyHex) {
      installStationSigner(parsed.stationId, parsed.secretKeyHex)
    }
    return parsed
  } catch {
    return null
  }
}

export function clearStationSession() {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(STORAGE_KEY)
    delete window.__TESTIFY_STATION_SIGN__
  } catch {
    // Ignore
  }
}
