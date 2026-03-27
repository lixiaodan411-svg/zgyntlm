const BASE = '/api/vote'

function getAuthHeaders(): Record<string, string> {
  try {
    const raw = localStorage.getItem('ai_session_user_v1')
    if (raw) {
      const user = JSON.parse(raw)
      return {
        'X-User-Id': user.id || user.userId || '',
        'X-User-Name': encodeURIComponent(user.name || user.userName || ''),
      }
    }
  } catch { /* ignore */ }
  return {}
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers)
  const auth = getAuthHeaders()
  for (const [k, v] of Object.entries(auth)) {
    headers.set(k, v)
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error((body as { error?: string }).error || `HTTP ${res.status}`)
  }

  // Handle empty responses
  const text = await res.text()
  if (!text) return null as T
  return JSON.parse(text)
}

// Convenience methods
export const api = {
  get: <T = unknown>(path: string) => apiFetch<T>(path),

  post: <T = unknown>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T = unknown>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: <T = unknown>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: 'DELETE',
      body: body ? JSON.stringify(body) : undefined,
    }),
}
