import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { UserItem } from '../../../services/adminService'

interface UserEditModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: UserEditData) => Promise<void>
  user: UserItem | null
  isLoading?: boolean
}

export interface UserEditData {
  email: string
  full_name: string
  role: 'STUDENT' | 'TEACHER' | 'ADMIN'
  phone?: string
  is_active?: boolean
}

export function UserEditModal({ isOpen, onClose, onSubmit, user, isLoading = false }: UserEditModalProps) {
  const [formData, setFormData] = useState<UserEditData>({
    email: '',
    full_name: '',
    role: 'STUDENT',
    phone: '',
    is_active: true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (user) {
      setFormData({
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        phone: user.phone || '',
        is_active: user.is_active ?? true,
      })
    }
    setErrors({})
  }, [user, isOpen])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format'
    }

    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required'
    }

    if (!formData.role) {
      newErrors.role = 'Role is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    try {
      await onSubmit(formData)
      onClose()
    } catch (error) {
      console.error('Error submitting form:', error)
    }
  }

  if (!isOpen || !user) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-noir-card border border-noir-border p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Edit User</h2>
          <button onClick={onClose} className="text-noir-muted hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-white">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              disabled
              className="mt-1 w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-noir-muted disabled:opacity-50"
            />
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-sm font-medium text-white">Full Name</label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              placeholder="John Doe"
            />
            {errors.full_name && <p className="mt-1 text-xs text-red-400">{errors.full_name}</p>}
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-white">Phone</label>
            <input
              type="tel"
              value={formData.phone || ''}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              placeholder="+1 (555) 000-0000"
            />
          </div>

          {/* Role */}
          <div>
            <label className="block text-sm font-medium text-white">Role</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as 'STUDENT' | 'TEACHER' | 'ADMIN' })}
              className="mt-1 w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
            >
              <option value="STUDENT">Student</option>
              <option value="TEACHER">Teacher</option>
              <option value="ADMIN">Admin</option>
            </select>
            {errors.role && <p className="mt-1 text-xs text-red-400">{errors.role}</p>}
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-white">Status</label>
            <div className="mt-2 flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={formData.is_active === true}
                  onChange={() => setFormData({ ...formData, is_active: true })}
                  className="h-4 w-4 rounded-full border-2 border-white"
                />
                <span className="text-sm text-white">Active</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={formData.is_active === false}
                  onChange={() => setFormData({ ...formData, is_active: false })}
                  className="h-4 w-4 rounded-full border-2 border-white"
                />
                <span className="text-sm text-white">Inactive</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 rounded-lg bg-white text-noir-bg px-3 py-2 text-sm font-medium hover:bg-noir-muted transition disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-noir-border text-white px-3 py-2 text-sm font-medium hover:bg-noir-sidebar transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
