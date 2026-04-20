import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { API_BASE_URL, getAuthRole, hasAuthToken, resolvePostAuthRoute, setAuthSession } from '../../shared/lib/auth'

type GoogleCredentialResponse = {
  credential?: string
}

function normalizeAllowedSubjects(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .map((item) => {
      if (typeof item === 'number') return item
      if (typeof item === 'string') return Number(item)
      if (item && typeof item === 'object' && 'id' in item) return Number((item as { id: unknown }).id)
      return NaN
    })
    .filter((item) => Number.isFinite(item))
}

type GoogleAccounts = {
  id: {
    initialize: (options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void
    renderButton: (
      element: HTMLDivElement,
      options: { theme?: 'outline' | 'filled_blue' | 'filled_black'; size?: 'large' | 'medium' | 'small'; text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'; width?: number; shape?: 'rectangular' | 'pill' | 'circle' }
    ) => void
    prompt: () => void
  }
}

declare global {
  interface Window {
    google?: {
      accounts: GoogleAccounts
    }
  }
}

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const googleButtonRef = useRef<HTMLDivElement | null>(null)
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

  useEffect(() => {
    if (!googleClientId) {
      return
    }

    const existingScript = document.getElementById('google-identity-script') as HTMLScriptElement | null

    const renderGoogleButton = () => {
      if (!googleButtonRef.current || !window.google?.accounts?.id) {
        return
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          if (!credential) {
            setError('Không thể nhận phản hồi từ Google')
            return
          }

          setError('')

          try {
            const response = await fetch(`${API_BASE_URL}/users/google/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ id_token: credential }),
            })

            const data = await response.json()

            if (!response.ok) {
              throw new Error(data?.error || data?.detail || 'Google login failed')
            }

            const userRole = data.user?.role ?? null
            const accessToken = data.access_token || data.token
            setAuthSession(accessToken, data.refresh_token, userRole, {
              displayName: data.user?.full_name || data.user?.name || data.user?.email || email || 'User',
              email: data.user?.email || email,
              allowedSubjects: normalizeAllowedSubjects(data.user?.allowed_subjects),
            })
            navigate(resolvePostAuthRoute(userRole), { replace: true })
          } catch (googleError) {
            setError(googleError instanceof Error ? googleError.message : 'Google login failed')
          }
        },
      })

      googleButtonRef.current.innerHTML = ''
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 382,
      })
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton()
      return
    }

    const script = existingScript ?? document.createElement('script')

    if (!existingScript) {
      script.id = 'google-identity-script'
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = renderGoogleButton
      document.head.appendChild(script)
    }
  }, [googleClientId, navigate])

  if (hasAuthToken()) {
    return <Navigate to={resolvePostAuthRoute(getAuthRole())} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/users/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.error || data?.detail || 'Login failed')
      }

      const userRole = data.user?.role ?? null
      const accessToken = data.access_token || data.token
      setAuthSession(accessToken, data.refresh_token, userRole, {
        displayName: data.user?.full_name || data.user?.name || data.user?.email || email || 'User',
        email: data.user?.email || email,
        allowedSubjects: normalizeAllowedSubjects(data.user?.allowed_subjects),
      })
      navigate(resolvePostAuthRoute(userRole), { replace: true })
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070707] px-4 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_35%),radial-gradient(circle_at_bottom,_rgba(59,130,246,0.12),_transparent_30%)]" />
      <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:56px_56px]" />

      <div className="relative z-10 flex min-h-screen items-center justify-center py-10">
        <div className="w-full max-w-[430px]">
          <div className="mb-5 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white shadow-[0_0_60px_rgba(255,255,255,0.12)]">
              <span className="text-2xl font-black tracking-tight text-black">UI</span>
            </div>
          </div>

          <div className="mb-6 text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Chatbot UI
            </h1>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8">
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-3 block text-base font-semibold text-white" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-12 w-full rounded-lg border border-white/10 bg-[#111111] px-4 text-[15px] text-white outline-none transition placeholder:text-[#8b8b8b] focus:border-white/25"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div>
                <label className="mb-3 block text-base font-semibold text-white" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 w-full rounded-lg border border-white/10 bg-[#111111] px-4 text-[15px] text-white outline-none transition placeholder:text-[#8b8b8b] focus:border-white/25"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-lg bg-[#2f5fe3] text-[15px] font-semibold text-white transition hover:bg-[#4a72eb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Logging in...' : 'Login'}
              </button>

              <Link
                to="/register"
                className="flex h-12 w-full items-center justify-center rounded-lg bg-white text-[15px] font-semibold text-[#111111] transition hover:bg-[#f3f3f3]"
              >
                Sign Up
              </Link>

              <div className="flex items-center gap-4 py-1">
                <div className="h-px flex-1 bg-white/12" />
                <span className="text-sm uppercase tracking-[0.35em] text-[#7d7d7d]">OR</span>
                <div className="h-px flex-1 bg-white/12" />
              </div>

              <div className="rounded-lg border border-white/10 bg-white p-1 shadow-[0_6px_18px_rgba(0,0,0,0.18)]">
                <div className="flex min-h-12 w-full items-center justify-center overflow-hidden rounded-md bg-white">
                  {googleClientId ? (
                    <div ref={googleButtonRef} className="flex w-full justify-center" />
                  ) : (
                    <button
                      type="button"
                      className="flex h-12 w-full items-center justify-center gap-3 rounded-md bg-white text-[15px] font-semibold text-[#111111]"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-inner">
                        <span className="text-[17px] font-black leading-none text-transparent [background:conic-gradient(from_180deg,#4285F4_0_25%,#34A853_25%_50%,#FBBC05_50%_75%,#EA4335_75%_100%)] [background-clip:text] [WebkitBackgroundClip:text]">
                          G
                        </span>
                      </span>
                      Continue with Google
                    </button>
                  )}
                </div>
              </div>

              <p className="text-center text-sm text-[#9a9a9a]">
                Forgot your password?{' '}
                <a className="font-semibold text-white underline underline-offset-4" href="#">
                  Reset
                </a>
              </p>

              {error ? (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </div>
              ) : null}
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
