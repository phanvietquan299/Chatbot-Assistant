import { useMemo } from 'react'
import {
  clearAuthSession,
  getAllowedSubjectIds,
  getAuthDisplayName,
  getAuthEmail,
  getAuthRole,
  hasAuthToken,
  resolvePostAuthRoute,
  type AuthRole,
} from '../lib/auth'

export type AuthSnapshot = {
  role: AuthRole | null
  displayName: string
  email: string
  isAuthenticated: boolean
  allowedSubjectIds: number[]
  defaultRoute: string
  logout: () => void
}

export function useAuth(): AuthSnapshot {
  const role = getAuthRole()
  const isAuthenticated = hasAuthToken()

  return useMemo(() => ({
    role,
    displayName: getAuthDisplayName() || 'User',
    email: getAuthEmail(),
    isAuthenticated,
    allowedSubjectIds: getAllowedSubjectIds(),
    defaultRoute: resolvePostAuthRoute(role),
    logout: () => {
      clearAuthSession()
      window.location.assign('/login')
    },
  }), [isAuthenticated, role])
}
