const TOKEN_KEY = 'apres-rideau-token'

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* stockage indisponible : la session ne survivra pas au rechargement */ }
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

/** Appel à l'API C# (/api/...) avec le jeton de session. */
export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken()
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401) {
    setToken(null)
    throw new ApiError('Session expirée : reconnectez-vous.', 401)
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = null }
  if (!res.ok) throw new ApiError(data?.error || 'Erreur ' + res.status, res.status)
  return data
}
