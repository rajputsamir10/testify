/**
 * Centralized error-message extraction utility.
 *
 * Reads the backend status code and, where appropriate, returns a
 * user-friendly message.  Falls back to extracting the message from
 * the response body exactly as the old implementation did, so every
 * existing call-site continues to work without modification.
 */

// -- Human-readable defaults keyed by HTTP status code -----------------------
const STATUS_MESSAGES = {
  400: 'Invalid request. Please check your input.',
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'A conflicting record already exists.',
  422: 'The request could not be processed. Please review your data.',
  423: 'This resource is currently locked. Please try again later.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'An unexpected server error occurred. Please try again later.',
  502: 'An external service is unreachable. Please try again later.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
  504: 'The request timed out. Please try again later.',
}

/**
 * Extract the most useful error message from an Axios error object.
 *
 * Priority order:
 *   1. Backend-provided detail / field error (preserves existing behaviour)
 *   2. Status-code-based default message
 *   3. Caller-supplied fallback string
 *
 * @param {Error}  error    - The caught Axios error.
 * @param {string} fallback - Optional fallback text.
 * @returns {string}
 */
export function getErrorMessage(error, fallback = 'Something went wrong') {
  const data = error?.response?.data
  const statusCode = error?.response?.status

  // --- Preserve original body-based extraction (backward compatible) ---
  if (typeof data === 'string') {
    return data
  }

  if (data?.detail) {
    return String(data.detail)
  }

  if (data?.error) {
    return String(data.error)
  }

  if (data && typeof data === 'object') {
    const firstKey = Object.keys(data)[0]
    if (firstKey && firstKey !== 'status_code') {
      const value = data[firstKey]
      if (Array.isArray(value)) {
        return String(value[0])
      }
      if (value) {
        return String(value)
      }
    }
  }

  // --- Fall back to status-code-based message ---
  if (statusCode && STATUS_MESSAGES[statusCode]) {
    return STATUS_MESSAGES[statusCode]
  }

  return fallback
}

/**
 * Return the numeric HTTP status code from an Axios error, or null.
 *
 * Useful when call-sites need to branch on status (e.g. redirect on 401,
 * show a lock icon on 423) without reaching into error.response.status
 * directly.
 *
 * @param {Error} error
 * @returns {number|null}
 */
export function getErrorStatusCode(error) {
  return error?.response?.status ?? null
}
