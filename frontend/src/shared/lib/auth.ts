const AUTH_TOKEN_KEY = 'authToken'
const AUTH_REFRESH_TOKEN_KEY = 'authRefreshToken'
const AUTH_ROLE_KEY = 'authRole'
const AUTH_DISPLAY_NAME_KEY = 'authDisplayName'
const AUTH_EMAIL_KEY = 'authEmail'
const AUTH_ALLOWED_SUBJECTS_KEY = 'authAllowedSubjects'

export type AuthRole = 'ADMIN' | 'TEACHER' | 'STUDENT'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.')

  if (parts.length < 2) {
    return null
  }

  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const paddedPayload = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')
    const decodedPayload = atob(paddedPayload)
    return JSON.parse(decodedPayload) as Record<string, unknown>
  } catch {
    return null
  }
}

export function isAuthTokenExpired(token: string | null) {
  if (!token) {
    return true
  }

  const payload = decodeJwtPayload(token)
  const exp = payload?.exp

  if (typeof exp !== 'number') {
    return true
  }

  return exp * 1000 <= Date.now()
}

export function getAuthTokenExpiresAt(token: string | null) {
  if (!token) {
    return null
  }

  const payload = decodeJwtPayload(token)
  const exp = payload?.exp

  if (typeof exp !== 'number') {
    return null
  }

  return exp * 1000
}

export function getAuthToken() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)

  if (!token) {
    return null
  }

  if (isAuthTokenExpired(token)) {
    clearAuthSession()
    return null
  }

  return token
}

export function hasAuthToken() {
  return Boolean(getAuthToken())
}

export function setAuthSession(
  accessToken: string,
  refreshToken?: string,
  role?: AuthRole,
  profile?: { displayName?: string; email?: string; allowedSubjects?: number[] }
) {
  localStorage.setItem(AUTH_TOKEN_KEY, accessToken)

  if (refreshToken) {
    localStorage.setItem(AUTH_REFRESH_TOKEN_KEY, refreshToken)
  }

  if (role) {
    localStorage.setItem(AUTH_ROLE_KEY, role)
  }

  if (profile?.displayName) {
    localStorage.setItem(AUTH_DISPLAY_NAME_KEY, profile.displayName)
  }

  if (profile?.email) {
    localStorage.setItem(AUTH_EMAIL_KEY, profile.email)
  }

  if (profile?.allowedSubjects) {
    localStorage.setItem(AUTH_ALLOWED_SUBJECTS_KEY, JSON.stringify(profile.allowedSubjects))
  }
}

export function getAllowedSubjectIds() {
  const raw = localStorage.getItem(AUTH_ALLOWED_SUBJECTS_KEY)
  if (!raw) {
    return [] as number[]
  }

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [] as number[]
    }

    return parsed
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value))
  } catch {
    return [] as number[]
  }
}

export function getAuthRole() {
  if (!getAuthToken()) {
    return null
  }

  const role = localStorage.getItem(AUTH_ROLE_KEY)

  if (role === 'ADMIN' || role === 'TEACHER' || role === 'STUDENT') {
    return role
  }

  return null
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_REFRESH_TOKEN_KEY)
  localStorage.removeItem(AUTH_ROLE_KEY)
  localStorage.removeItem(AUTH_DISPLAY_NAME_KEY)
  localStorage.removeItem(AUTH_EMAIL_KEY)
  localStorage.removeItem(AUTH_ALLOWED_SUBJECTS_KEY)
}

export function getAuthDisplayName() {
  return localStorage.getItem(AUTH_DISPLAY_NAME_KEY) ?? ''
}

export function getAuthEmail() {
  return localStorage.getItem(AUTH_EMAIL_KEY) ?? ''
}

export function resolvePostAuthRoute(role?: AuthRole | null) {
  if (role === 'ADMIN') {
    return '/admin'
  }

  if (role === 'TEACHER') {
    return '/dashboard'
  }

  if (role === 'STUDENT') {
    return '/student'
  }

  return '/chat'
}
