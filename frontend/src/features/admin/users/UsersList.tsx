import { useEffect, useState } from 'react'
import { Trash2, Edit2, Plus, Search, Filter, X } from 'lucide-react'
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  type CreateUserPayload,
  type UserItem,
} from '../../../services/adminService'
import { DeleteConfirmModal } from '../shared/DeleteConfirmModal'
import { UserEditModal, type UserEditData } from './UserEditModal'

const PAGE_SIZE = 20

export function UsersList() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [filteredUsers, setFilteredUsers] = useState<UserItem[]>([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserItem['role']>('ALL')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isLoadingAction, setIsLoadingAction] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null)
  const [formData, setFormData] = useState<CreateUserPayload>({
    email: '',
    full_name: '',
    role: 'STUDENT',
    password: '',
  })

  async function loadUsers() {
    setLoading(true)
    try {
      const result = await getAllUsers({ limit: 1000 })
      setUsers(result.data ?? [])
    } catch (error) {
      setMessage('Error loading users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    let filtered = users
    if (search) {
      filtered = filtered.filter(
        (u) =>
          u.email.toLowerCase().includes(search.toLowerCase()) ||
          u.full_name.toLowerCase().includes(search.toLowerCase())
      )
    }
    if (roleFilter !== 'ALL') {
      filtered = filtered.filter((u) => u.role === roleFilter)
    }
    setFilteredUsers(filtered)
    setPage(1)
  }, [search, roleFilter, users])

  const paginatedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE)

  async function handleCreate() {
    if (!formData.email || !formData.full_name) {
      setMessage('Email and name are required')
      return
    }

    try {
      let result
      if (editingUser) {
        // Update user
        result = await updateUser(editingUser.id, {
          email: formData.email,
          full_name: formData.full_name,
          role: formData.role,
        })
      } else {
        // Create user
        result = await createUser(formData)
      }

      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage(editingUser ? 'User updated successfully' : 'User created successfully')
        setFormData({ email: '', full_name: '', role: 'STUDENT', password: '' })
        setEditingUser(null)
        setShowForm(false)
        await loadUsers()
      }
    } catch (error) {
      setMessage(editingUser ? 'Error updating user' : 'Error creating user')
    }
  }

  const handleEdit = (user: UserItem) => {
    setEditingUser(user)
    setShowEditModal(true)
  }

  const handleEditSubmit = async (data: UserEditData) => {
    if (!editingUser) return
    
    setIsLoadingAction(true)
    try {
      const result = await updateUser(editingUser.id, {
        email: data.email,
        full_name: data.full_name,
        role: data.role,
        phone: data.phone,
        is_active: data.is_active,
      })

      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage('User updated successfully')
        setEditingUser(null)
        setShowEditModal(false)
        await loadUsers()
      }
    } catch (error) {
      setMessage('Error updating user')
      console.error('Error updating user:', error)
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleDeleteClick = (user: UserItem) => {
    setDeleteTarget({ id: user.id, name: user.full_name })
    setIsDeleteModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsLoadingAction(true)
    try {
      const result = await deleteUser(deleteTarget.id)
      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage('User deleted successfully')
        await loadUsers()
      }
    } catch (error) {
      setMessage('Error deleting user')
    } finally {
      setIsLoadingAction(false)
      setIsDeleteModalOpen(false)
      setDeleteTarget(null)
    }
  }

  async function handleDelete(userId: number) {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      const result = await deleteUser(userId)
      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage('User deleted successfully')
        await loadUsers()
      }
    } catch (error) {
      setMessage('Error deleting user')
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-lg border border-white/20 bg-white/10 p-3 text-sm text-white">
          {message}
        </div>
      )}

      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">User Management</h2>
          <p className="text-sm text-noir-muted mt-1">Manage students, teachers, and admins</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <div className="rounded-lg border border-noir-border bg-noir-card p-4 space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Create New User</h3>
            <button
              onClick={() => {
                setShowForm(false)
                setEditingUser(null)
                setFormData({ email: '', full_name: '', role: 'STUDENT', password: '' })
              }}
              className="text-noir-muted hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
          />
          <input
            type="text"
            placeholder="Full Name"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
          />
          <select
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value as UserItem['role'] })}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
          >
            <option value="STUDENT">Student</option>
            <option value="TEACHER">Teacher</option>
            <option value="ADMIN">Admin</option>
          </select>
          <input
            type="password"
            placeholder="Password (required for new users)"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
          />
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleCreate}
              className="flex-1 rounded-lg bg-white text-noir-bg px-3 py-2 text-sm font-medium hover:bg-noir-muted transition"
            >
              Create User
            </button>
            <button
              onClick={() => {
                setShowForm(false)
                setEditingUser(null)
                setFormData({ email: '', full_name: '', role: 'STUDENT', password: '' })
              }}
              className="flex-1 rounded-lg border border-noir-border text-white px-3 py-2 text-sm font-medium hover:bg-noir-card transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2 rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-noir-muted" />
          <input
            type="text"
            placeholder="Search by email or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm text-white bg-transparent placeholder-noir-muted outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as any)}
          className="rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
        >
          <option value="ALL">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="TEACHER">Teachers</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="h-64 flex items-center justify-center text-noir-muted">Loading...</div>
      ) : (
        <div className="rounded-lg border border-noir-border bg-noir-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-noir-sidebar border-b border-noir-border">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-white">Email</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Role</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-white">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-noir-border">
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-noir-sidebar/50 transition">
                    <td className="px-4 py-3 text-white">{user.email}</td>
                    <td className="px-4 py-3 text-noir-muted">{user.full_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                          user.role === 'ADMIN'
                            ? 'bg-red-500/20 text-red-300'
                            : user.role === 'TEACHER'
                              ? 'bg-blue-500/20 text-blue-300'
                              : 'bg-green-500/20 text-green-300'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-green-500/20 px-2 py-1 text-xs font-medium text-green-300">
                        Active
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleEdit(user)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-blue-500/20 transition text-blue-400"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(user)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-red-500/20 transition text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-noir-muted">
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-noir-border bg-noir-sidebar px-4 py-3">
              <p className="text-xs text-noir-muted">
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, filteredUsers.length)} of{' '}
                {filteredUsers.length} users
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="rounded border border-noir-border px-3 py-1 text-xs text-white hover:bg-noir-card disabled:opacity-50 transition"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-xs text-noir-muted">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="rounded border border-noir-border px-3 py-1 text-xs text-white hover:bg-noir-card disabled:opacity-50 transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* User Edit Modal */}
      <UserEditModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setEditingUser(null)
        }}
        onSubmit={handleEditSubmit}
        user={editingUser}
        isLoading={isLoadingAction}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setDeleteTarget(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Delete User"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isLoadingAction}
      />
    </div>
  )
}
