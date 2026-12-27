import nacl from 'tweetnacl'

const STORAGE_KEY = 'testify_station_session'
const AGENT_URL = 'http://127.0.0.1:47821'
let serverClockOffsetSeconds = 0

export function updateServerClockOffset(dateHeader) {
  if (!dateHeader) return
  const serverMs = Date.parse(dateHeader)
  if (!Number.isNaN(serverMs)) {
    serverClockOffsetSeconds = Math.round((serverMs - Date.now()) / 1000)
  }
}

function getSyncedUnixTimestamp() {
  return Math.floor(Date.now() / 1000) + serverClockOffsetSeconds
}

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

export async function fetchLocalHardwareAttestation() {
  try {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 1200)
    const res = await fetch(`${AGENT_URL}/attest`, { signal: controller.signal })
    window.clearTimeout(timer)
    if (res.ok) {
      const data = await res.json()
      if (data?.public_key) {
        return {
          usingRootAgent: true,
          publicKeyHex: data.public_key,
          secretKeyHex: '',
          osDigest: data.os_digest || '',
          hardwareAttestation: data.hardware_attestation || {},
        }
      }
    }
  } catch {
    // Root agent not running (dev / standard browser); fall back to in-RAM JS keypair
  }
  const kp = generateStationKeyPair()
  return {
    usingRootAgent: false,
    publicKeyHex: kp.publicKeyHex,
    secretKeyHex: kp.secretKeyHex,
    osDigest: '',
    hardwareAttestation: {},
  }
}

export function signStationRequest(stationId, secretKeyHex) {
  const timestamp = getSyncedUnixTimestamp()
  const message = `${stationId}:${timestamp}`
  const msgBytes = new TextEncoder().encode(message)
  const sigBytes = nacl.sign.detached(msgBytes, hexToBytes(secretKeyHex))
  return {
    station_id: stationId,
    timestamp,
    signature: bytesToHex(sigBytes),
  }
}

export async function signStationRequestAsync(stationId, session) {
  const timestamp = getSyncedUnixTimestamp()
  if (session?.usingRootAgent) {
    const res = await fetch(`${AGENT_URL}/sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ station_id: stationId, timestamp }),
    })
    if (res.ok) {
      const data = await res.json()
      return {
        station_id: stationId,
        timestamp,
        signature: data.signature,
        os_digest: data.os_digest || session.osDigest || '',
      }
    }
  }
  if (session?.secretKeyHex) {
    return signStationRequest(stationId, session.secretKeyHex)
  }
  return null
}

export function installStationSigner(sessionOrId, secretKeyHex) {
  if (typeof window === 'undefined') return
  if (typeof sessionOrId === 'object' && sessionOrId !== null) {
    const sess = sessionOrId
    if (!sess.stationId) return
    window.__TESTIFY_STATION_SIGN_ASYNC__ = () => signStationRequestAsync(sess.stationId, sess)
    if (sess.secretKeyHex) {
      window.__TESTIFY_STATION_SIGN__ = () => signStationRequest(sess.stationId, sess.secretKeyHex)
    }
    return
  }
  if (sessionOrId && secretKeyHex) {
    window.__TESTIFY_STATION_SIGN__ = () => signStationRequest(sessionOrId, secretKeyHex)
  }
}

export function saveStationSession(session) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    if (session?.status === 'approved' && session?.stationId) {
      installStationSigner(session)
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
    if (parsed?.status === 'approved' && parsed?.stationId) {
      installStationSigner(parsed)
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
    delete window.__TESTIFY_STATION_SIGN_ASYNC__
  } catch {
    // Ignore
  }
}
