import { API_BASE_URL } from './auth'

export type ApiResult<T> = {
  data: T | null
  error: string | null
  mocked: boolean
}

function getAuthToken() {
  return localStorage.getItem('authToken') ?? ''
}

async function readResponseError(response: Response) {
  const data = await response.json().catch(() => null)
  return data?.error || data?.detail || `Request failed: ${response.status}`
}

export async function apiGet<T>(path: string): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAuthToken()}`,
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
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAuthToken()}`,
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
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAuthToken()}`,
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
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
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
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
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
