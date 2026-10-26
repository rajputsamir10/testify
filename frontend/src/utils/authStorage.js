const ACCESS_TOKEN_KEY = 'testify_access_token'
const REFRESH_TOKEN_KEY = 'testify_refresh_token'

export function setAuthTokens(access, refresh) {
  if (typeof window === 'undefined') return
  try {
    if (access) {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, access)
      localStorage.setItem(ACCESS_TOKEN_KEY, access)
    }
    if (refresh) {
      sessionStorage.setItem(REFRESH_TOKEN_KEY, refresh)
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh)
    }
  } catch {
    // Ignore storage errors (private mode, quota)
  }
}

export function getAccessToken() {
  if (typeof window === 'undefined') return null
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(ACCESS_TOKEN_KEY) || null
  } catch {
    return null
  }
}

export function getRefreshToken() {
  if (typeof window === 'undefined') return null
  try {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY) || null
  } catch {
    return null
  }
}

export function clearAuthTokens() {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY)
    sessionStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  } catch {
    // Ignore storage errors
  }
}
