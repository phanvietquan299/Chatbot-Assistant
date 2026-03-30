import { Link, Navigate } from 'react-router-dom'
import { clearAuthSession, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'

interface RoleHomePageProps {
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
}

const roleCopy: Record<RoleHomePageProps['role'], { title: string; subtitle: string; tone: string }> = {
  ADMIN: {
    title: 'Admin Dashboard',
    subtitle: 'Quản trị hệ thống, tài khoản và cấu hình.',
    tone: 'from-rose-500/20 via-orange-500/10 to-transparent',
  },
  TEACHER: {
    title: 'Teacher Dashboard',
    subtitle: 'Theo dõi lớp học, nội dung và tiến trình.',
    tone: 'from-sky-500/20 via-cyan-500/10 to-transparent',
  },
  STUDENT: {
    title: 'Student Dashboard',
    subtitle: 'Truy cập chat, học liệu và tác vụ cá nhân.',
    tone: 'from-emerald-500/20 via-teal-500/10 to-transparent',
  },
}

export function RoleHomePage({ role }: RoleHomePageProps) {
  const currentRole = getAuthRole()

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (currentRole && currentRole !== role) {
    return <Navigate to={resolvePostAuthRoute(currentRole)} replace />
  }

  const copy = roleCopy[role]

  return (
    <div className="min-h-screen bg-[#070707] px-4 py-10 text-white">
      <div className={`mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-4xl items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-br ${copy.tone} p-8 shadow-[0_20px_80px_rgba(0,0,0,0.4)]`}>
        <div className="w-full rounded-3xl border border-white/10 bg-black/55 p-8 backdrop-blur-xl sm:p-10">
          <p className="text-sm uppercase tracking-[0.35em] text-white/45">Authenticated as {role}</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">{copy.title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/70">{copy.subtitle}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/chat"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-5 font-semibold text-black transition hover:bg-white/90"
            >
              Vào Chat
            </Link>
            <button
              type="button"
              onClick={() => {
                clearAuthSession()
                window.location.assign('/login')
              }}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 font-semibold text-white transition hover:bg-white/10"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
