import { useDeferredValue, useEffect, useMemo, useState, useTransition } from 'react'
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
  PaginationControls,
  StatCard,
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
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isPaging, startPagingTransition] = useTransition()
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const pageSize = 10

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
    const query = deferredSearchQuery.trim().toLowerCase()

    return users
      .filter((user) => {
        if (!query) {
          return true
        }

        return [user.full_name, user.email, user.role].join(' ').toLowerCase().includes(query)
      })
      .slice()
      .sort((left, right) => left.full_name.localeCompare(right.full_name))
  }, [deferredSearchQuery, users])

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize))

  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize
    return filteredUsers.slice(startIndex, startIndex + pageSize)
  }, [currentPage, filteredUsers])

  useEffect(() => {
    setCurrentPage((current) => Math.min(current, pageCount))
  }, [pageCount])

  useEffect(() => {
    setCurrentPage(1)
  }, [deferredSearchQuery])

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
          <div className="text-sm text-slate-500">Search to filter users.</div>

          <div className="flex items-center gap-3">
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Tìm kiếm người dùng..." />
          </div>
        </div>

          {isPaging ? <p className="px-5 pt-1 text-xs text-slate-400">Đang cập nhật danh sách...</p> : null}

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-400">
              <tr>
                <th className="px-5 py-4 font-medium">ID</th>
                <th className="px-5 py-4 font-medium">Người dùng</th>
                <th className="px-5 py-4 font-medium">Vai trò</th>
                <th className="px-5 py-4 font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
                {paginatedUsers.length > 0 ? (
                  paginatedUsers.map((user) => (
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
                  ))
              ) : (
                <tr>
                    <td className="px-5 py-6 text-slate-500" colSpan={4}>
                    No users available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

          <PaginationControls
            currentPage={currentPage}
            pageCount={pageCount}
            totalItems={filteredUsers.length}
            pageSize={pageSize}
            onPageChange={(page) => {
              startPagingTransition(() => {
                setCurrentPage(Math.min(Math.max(page, 1), pageCount))
              })
            }}
          />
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
