import { useState, useEffect } from 'react'
import { Upload, Plus } from 'lucide-react'
import {
  getAllUsers,
  getAllSubjects,
  createUser,
  createSubject,
  importExcel,
  importSubjectsExcel,
  type CreateUserPayload,
  type CreateSubjectPayload,
} from '../../../services/adminService'
import { UserFormModal, type UserFormData } from '../users/UserFormModal'
import { CourseFormModal } from '../courses/CourseFormModal'
import { DataImportModal } from '../shared/DataImportModal'
import { Toast } from '../../../shared/components/Toast'
import { useToast } from '../../../shared/hooks/useToast'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'

export function CreateImportDataPage() {
  const [isUserModalOpen, setIsUserModalOpen] = useState(false)
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [importType, setImportType] = useState<'users' | 'courses'>('users')
  const [isLoadingAction, setIsLoadingAction] = useState(false)
  const { toasts, removeToast, success, error } = useToast()

  const handleCreateUser = () => {
    setIsUserModalOpen(true)
  }

  const handleCreateCourse = () => {
    setIsCourseModalOpen(true)
  }

  const handleImportUsersClick = () => {
    setImportType('users')
    setIsImportOpen(true)
  }

  const handleImportCoursesClick = () => {
    setImportType('courses')
    setIsImportOpen(true)
  }

  const handleSubmitUser = async (data: UserFormData) => {
    setIsLoadingAction(true)
    try {
      await createUser(data as CreateUserPayload)
      setIsUserModalOpen(false)
      success('User created successfully')
    } catch (err) {
      console.error('Error creating user:', err)
      error('Failed to create user')
      throw err
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleSubmitCourse = async (data: CreateSubjectPayload) => {
    setIsLoadingAction(true)
    try {
      const result = await createSubject(data)
      setIsCourseModalOpen(false)
      success('Course created successfully')
      // Emit event to trigger refresh in AdminCoursesPage
      appEvents.emit(EVENTS.COURSE_CREATED, result.data)
    } catch (err) {
      console.error('Error creating course:', err)
      error('Failed to create course')
      throw err
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleImportUsers = async (file: File) => {
    setIsLoadingAction(true)
    try {
      await importExcel(file)
      setIsImportOpen(false)
      success('Users imported successfully')
    } catch (err) {
      console.error('Error importing users:', err)
      error('Failed to import users')
      throw err
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleImportCourses = async (file: File) => {
    setIsLoadingAction(true)
    try {
      await importSubjectsExcel(file)
      setIsImportOpen(false)
      success('Courses imported successfully')
      // Emit event to trigger refresh in AdminCoursesPage
      appEvents.emit(EVENTS.COURSE_IMPORTED)
    } catch (err) {
      console.error('Error importing courses:', err)
      error('Failed to import courses')
      throw err
    } finally {
      setIsLoadingAction(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Create & Import Data</h2>
        <p className="mt-2 text-sm text-noir-muted">Manage users and courses by creating individual entries or importing multiple records at once</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Create User */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 flex flex-col">
          <div className="flex items-start gap-4 flex-1">
            <div className="rounded-lg bg-noir-sidebar p-3">
              <Plus className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="mb-1 font-semibold text-white">Create New User</h3>
              <p className="text-sm text-noir-muted">Add a single user account (student, teacher, or admin)</p>
            </div>
          </div>
          <button
            onClick={handleCreateUser}
            className="mt-4 w-full rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
          >
            + Create User
          </button>
        </div>

        {/* Import Users */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 flex flex-col">
          <div className="flex items-start gap-4 flex-1">
            <div className="rounded-lg bg-noir-sidebar p-3">
              <Upload className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="mb-1 font-semibold text-white">Import Users</h3>
              <p className="text-sm text-noir-muted">Upload Excel file with multiple users at once</p>
            </div>
          </div>
          <button
            onClick={handleImportUsersClick}
            className="mt-4 w-full rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
          >
            📤 Import Users
          </button>
        </div>

        {/* Create Course */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 flex flex-col">
          <div className="flex items-start gap-4 flex-1">
            <div className="rounded-lg bg-noir-sidebar p-3">
              <Plus className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="mb-1 font-semibold text-white">Create New Course</h3>
              <p className="text-sm text-noir-muted">Add a new course/subject to the system</p>
            </div>
          </div>
          <button
            onClick={handleCreateCourse}
            className="mt-4 w-full rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
          >
            + Create Course
          </button>
        </div>

        {/* Import Courses */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 flex flex-col">
          <div className="flex items-start gap-4 flex-1">
            <div className="rounded-lg bg-noir-sidebar p-3">
              <Upload className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="mb-1 font-semibold text-white">Import Courses</h3>
              <p className="text-sm text-noir-muted">Upload Excel file with multiple courses at once</p>
            </div>
          </div>
          <button
            onClick={handleImportCoursesClick}
            className="mt-4 w-full rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
          >
            📤 Import Courses
          </button>
        </div>
      </div>

      {/* Modals */}
      <UserFormModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        onSubmit={handleSubmitUser}
        isLoading={isLoadingAction}
      />
      <CourseFormModal
        isOpen={isCourseModalOpen}
        onClose={() => setIsCourseModalOpen(false)}
        onSubmit={handleSubmitCourse}
        isLoading={isLoadingAction}
      />
      <DataImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title={importType === 'users' ? 'Import Users' : 'Import Courses'}
        description={importType === 'users' ? 'Upload an Excel file with user data (email, name, role, password)' : 'Upload an Excel file with course data (code, name, credits, semester, year)'}
        onSubmit={importType === 'users' ? handleImportUsers : handleImportCourses}
        isLoading={isLoadingAction}
      />

      {/* Toast Notifications */}
      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
