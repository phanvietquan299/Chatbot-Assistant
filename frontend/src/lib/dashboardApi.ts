import { API_BASE_URL, clearAuthSession, getAuthRole, getAuthToken } from '../shared/lib/auth'

export type ApiResult<T> = {
  data: T | null
  error: string | null
  mocked: boolean
}

/** Safely extracts T[] from raw data whether it's a plain array or paginated response */
export function unwrapList<T>(data: T[] | { results: T[] } | null | undefined): T[] {
  if (!data) return []
  if (Array.isArray(data)) return data
  if ('results' in data) return data.results
  return []
}

function redirectToLogin() {
  clearAuthSession()

  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

export async function authFetch(path: string, init: RequestInit = {}) {
  const role = getAuthRole()
  const adminOnlyPrefixes = ['/api/admin/', '/chat/admin/', '/activity-logs/']
  const isAdminOnlyPath =
    adminOnlyPrefixes.some((prefix) => path.startsWith(prefix))
    || path.startsWith('/users/manage/')
    || path === '/users/manage/'

  if (role === 'STUDENT' && isAdminOnlyPath) {
    return new Response(JSON.stringify({ detail: 'Students are not allowed to access admin endpoints.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const token = getAuthToken()
  const headers = new Headers(init.headers ?? {})

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const bodyIsFormData = typeof FormData !== 'undefined' && init.body instanceof FormData
  const method = init.method?.toUpperCase() ?? 'GET'

  if (!bodyIsFormData && method !== 'GET' && method !== 'HEAD' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (response.status === 401) {
    redirectToLogin()
  }

  return response
}

async function readResponseError(response: Response) {
  const data = await response.json().catch(() => null)
  return data?.error || data?.detail || `Request failed: ${response.status}`
}

export async function apiGet<T>(path: string): Promise<ApiResult<T>> {
  try {
    const response = await authFetch(path, {
      headers: {
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      return {
        data: null,
        error: data?.error || data?.detail || `Request failed: ${response.status}`,
        mocked: true,
      }
    }

    return { data, error: null, mocked: false }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      mocked: true,
    }
  }
}

export async function apiPost<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const response = await authFetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      return {
        data: null,
        error: data?.error || data?.detail || `Request failed: ${response.status}`,
        mocked: true,
      }
    }

    return { data, error: null, mocked: false }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      mocked: true,
    }
  }
}

export async function apiPatch<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const response = await authFetch(path, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      return {
        data: null,
        error: data?.error || data?.detail || `Request failed: ${response.status}`,
        mocked: true,
      }
    }

    return { data, error: null, mocked: false }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      mocked: true,
    }
  }
}

export async function apiDelete<T>(path: string): Promise<ApiResult<T>> {
  try {
    const response = await authFetch(path, {
      method: 'DELETE',
    })

    if (response.status === 204 || response.ok) {
      return { data: null, error: null, mocked: false }
    }

    return {
      data: null,
      error: await readResponseError(response),
      mocked: true,
    }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      mocked: true,
    }
  }
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<ApiResult<T>> {
  try {
    const response = await authFetch(path, {
      method: 'POST',
      body: formData,
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      return {
        data: null,
        error: data?.error || data?.detail || `Request failed: ${response.status}`,
        mocked: true,
      }
    }

    return { data, error: null, mocked: false }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      mocked: true,
    }
  }
}

/** Upload with real-time progress callbacks — xhr gives accurate % for large files */
export function apiUploadWithProgress<T>(
  path: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<ApiResult<T>> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    const token = getAuthToken()

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText)
          resolve({ data: data as T, error: null, mocked: false })
        } catch {
          resolve({ data: null, error: null, mocked: false })
        }
      } else {
        let error = `Request failed: ${xhr.status}`
        try {
          const parsed = JSON.parse(xhr.responseText)
          error = parsed?.error || parsed?.detail || error
        } catch { /* ignore */ }
        resolve({ data: null, error, mocked: true })
      }
    })

    xhr.addEventListener('error', () => {
      resolve({ data: null, error: 'Network error', mocked: true })
    })

    xhr.addEventListener('abort', () => {
      resolve({ data: null, error: 'Upload cancelled', mocked: true })
    })

    xhr.open('POST', `${API_BASE_URL}${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.send(formData)
  })
}
