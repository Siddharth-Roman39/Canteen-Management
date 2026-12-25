const normalizeBaseUrl = (url = '') => String(url).trim().replace(/\/+$/, '')

const isLocalhostUrl = (url = '') =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url)

const resolveApiBaseUrl = () => {
  const raw = normalizeBaseUrl(import.meta.env.VITE_API_URL)

  if (!raw) {
    if (import.meta.env.PROD) {
      throw new Error(
        'Missing VITE_API_URL environment variable for production build. Set VITE_API_URL in Vercel and redeploy.'
      )
    }
    return 'http://localhost:5000/api'
  }

  if (import.meta.env.PROD && isLocalhostUrl(raw)) {
    throw new Error(
      'VITE_API_URL points to localhost in a production build. Set VITE_API_URL to your Render backend URL (ending with /api) in Vercel and redeploy.'
    )
  }

  // Ensure exactly one trailing /api segment (no missing or duplicated /api)
  const withoutTrailingApi = raw.replace(/(\/api)+$/i, '')
  return `${withoutTrailingApi}/api`
}

const resolveOriginUrl = (envValue, fallbackApiUrl) => {
  const raw = normalizeBaseUrl(envValue)
  if (raw) {
    if (import.meta.env.PROD && isLocalhostUrl(raw)) {
      throw new Error(
        'Frontend production environment variable points to localhost. Update Vercel environment variables and redeploy.'
      )
    }
    return raw.replace(/(\/api)+$/i, '')
  }

  return fallbackApiUrl.replace(/(\/api)+$/i, '')
}

export const API_BASE_URL = resolveApiBaseUrl()
export const SOCKET_BASE_URL = resolveOriginUrl(
  import.meta.env.VITE_SOCKET_URL,
  API_BASE_URL
)
export const ASSET_BASE_URL = resolveOriginUrl(
  import.meta.env.VITE_ASSET_URL,
  API_BASE_URL
)
