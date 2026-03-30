const AUTH_TOKEN_KEY = 'authToken'
const AUTH_REFRESH_TOKEN_KEY = 'authRefreshToken'
const AUTH_ROLE_KEY = 'authRole'

export type AuthRole = 'ADMIN' | 'TEACHER' | 'STUDENT'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export function hasAuthToken() {
  return Boolean(localStorage.getItem(AUTH_TOKEN_KEY))
}

export function setAuthSession(accessToken: string, refreshToken?: string, role?: AuthRole) {
  localStorage.setItem(AUTH_TOKEN_KEY, accessToken)

  if (refreshToken) {
    localStorage.setItem(AUTH_REFRESH_TOKEN_KEY, refreshToken)
  }

  if (role) {
    localStorage.setItem(AUTH_ROLE_KEY, role)
  }
}

export function getAuthRole() {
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
}

export function resolvePostAuthRoute(role?: AuthRole | null) {
  if (role === 'ADMIN') {
    return '/admin'
  }

  if (role === 'TEACHER') {
    return '/teacher'
  }

  if (role === 'STUDENT') {
    return '/student'
  }

  return '/chat'
}
