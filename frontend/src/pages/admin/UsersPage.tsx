import { useEffect, useMemo, useState } from 'react'
import { Download, PencilLine, Plus, Shield, Trash2, UserRound, Users } from 'lucide-react'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../lib/dashboardApi'
import { AddUserModal, type UserFormValue } from '../../components/admin/AddUserModal'
import { ImportUsersModal, type ImportUserRow } from '../../components/admin/ImportUsersModal'
import { apiUploadWithProgress } from '../../lib/dashboardApi'
import {
  AvatarMark,
  RoleBadge,
  SearchField,
  SectionCard,
  SortChip,
  StatCard,
  StatusBadge,
} from '../../components/admin/AdminDashboardParts'

interface UserItem {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
  is_active?: boolean
}

interface UsersPageProps {
  onUsersChanged?: () => Promise<void> | void
}

export function UsersPage({ onUsersChanged }: UsersPageProps) {
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserItem['role']>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    void loadUsers()
  }, [])

  async function loadUsers() {
    setLoading(true)
    const result = await apiGet<UserItem[]>('/users/manage/')
    setUsers(result.data ?? [])
    setMessage(result.error ?? '')
    setLoading(false)
    if (onUsersChanged) {
      await onUsersChanged()
    }
  }

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((user) => user.is_active !== false).length,
      students: users.filter((user) => user.role === 'STUDENT').length,
    }),
    [users],
  )

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return users
      .filter((user) => roleFilter === 'ALL' || user.role === roleFilter)
      .filter((user) => {
        if (!query) {
          return true
        }

        return [user.full_name, user.email, user.role].join(' ').toLowerCase().includes(query)
      })
      .slice()
      .sort((left, right) => left.full_name.localeCompare(right.full_name))
  }, [roleFilter, searchQuery, users])

  async function handleSubmit(value: UserFormValue) {
    const payload = {
      full_name: value.name,
      email: value.email,
      role: value.role,
      is_active: true,
    }

    const result = editingUser
      ? await apiPatch<UserItem>(`/users/manage/${editingUser.id}/`, payload)
      : await apiPost<UserItem>('/users/manage/', payload)

    if (result.error || !result.data) {
      throw new Error(result.error ?? 'Unable to save user')
    }

    await loadUsers()
    setEditingUser(null)
  }

  async function handleDelete(userId: number) {
    const confirmed = window.confirm('Delete this user?')
    if (!confirmed) {
      return
    }

    const result = await apiDelete<null>(`/users/manage/${userId}/`)
    if (result.error) {
      setMessage(result.error)
      return
    }

    await loadUsers()
  }

  async function handleImportUsers(rows: ImportUserRow[]) {
    const formData = new FormData()
    formData.append('users', JSON.stringify(rows))
    setImportProgress(1)
    const result = await apiUploadWithProgress<{ message?: string }>('/api/admin/import-users', formData, setImportProgress)
    if (result.error || !result.data) {
      throw new Error(result.error ?? 'Unable to import users')
    }
    await loadUsers()
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-slate-900">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Architect Admin</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-slate-950 sm:text-[2.45rem]">Quản lý Người dùng</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Điều phối quyền truy cập và quản lý hồ sơ nhân sự trong toàn bộ hệ thống Architect.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setImportOpen(true)
            }}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-blue-100 bg-blue-50 px-5 text-sm font-semibold text-blue-700 shadow-[0_10px_24px_rgba(37,99,235,0.10)] transition hover:bg-blue-100"
          >
            <Download className="h-4 w-4 rotate-180" />
            Import Excel
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingUser(null)
              setModalOpen(true)
            }}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(37,99,235,0.22)] transition hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            Thêm mới
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Tổng người dùng" value={stats.total} hint="Tài khoản hiện có trong hệ thống" tone="blue" icon={Users} />
        <StatCard label="Đang hoạt động" value={stats.active} hint="Tài khoản có trạng thái hoạt động" tone="emerald" icon={UserRound} />
        <StatCard label="Sinh viên" value={stats.students} hint="Tài khoản thuộc vai trò student" tone="amber" icon={Shield} />
      </div>

      {message ? <p className="text-sm text-slate-500">{message}</p> : null}
      {loading ? <p className="text-sm text-slate-500">Loading users...</p> : null}

      <SectionCard className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'ADMIN', 'TEACHER', 'STUDENT'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRoleFilter(value)}
                className={[
                  'rounded-full px-4 py-2 text-sm font-semibold transition',
                  roleFilter === value ? 'bg-blue-600 text-white shadow-[0_10px_22px_rgba(37,99,235,0.18)]' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                ].join(' ')}
              >
                {value === 'ALL' ? 'Tất cả' : value}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Tìm kiếm người dùng..." />
            <SortChip label="Sắp xếp: A-Z" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-400">
              <tr>
                <th className="px-5 py-4 font-medium">ID</th>
                <th className="px-5 py-4 font-medium">Người dùng</th>
                <th className="px-5 py-4 font-medium">Vai trò</th>
                <th className="px-5 py-4 font-medium">Trạng thái</th>
                <th className="px-5 py-4 font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => {
                  const active = user.is_active !== false

                  return (
                    <tr key={user.id} className="border-t border-slate-100 transition hover:bg-blue-50/50">
                      <td className="px-5 py-4 font-semibold text-blue-700">#USR-{user.id}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <AvatarMark name={user.full_name || user.email} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-950">{user.full_name || '-'}</p>
                            <p className="truncate text-xs text-slate-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge active={active} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUser(user)
                              setModalOpen(true)
                            }}
                            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                          >
                            <PencilLine className="h-4 w-4" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void handleDelete(user.id)
                            }}
                            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td className="px-5 py-6 text-slate-500" colSpan={5}>
                    No users available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500">
          <p>Hiển thị {filteredUsers.length} / {users.length} người dùng</p>
          <p>{roleFilter === 'ALL' ? 'Toàn bộ vai trò' : `Đang lọc theo ${roleFilter}`}</p>
        </div>
      </SectionCard>

      <AddUserModal
        open={modalOpen}
        title={editingUser ? 'Edit user' : 'Add user'}
        submitLabel={editingUser ? 'Save changes' : 'Create user'}
        initialValue={editingUser ? { name: editingUser.full_name, email: editingUser.email, role: editingUser.role } : undefined}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />

      <ImportUsersModal
        open={importOpen}
        importProgress={importProgress}
        onClose={() => { setImportOpen(false); setImportProgress(0) }}
        onConfirm={handleImportUsers}
      />
    </section>
  )
}
