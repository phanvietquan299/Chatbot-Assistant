import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Plus, Trash2, Users, Edit2, X } from 'lucide-react'
import {
  getAllSubjects,
  getAllUsers,
  assignTeachersToSubject,
  assignStudentToSubject,
  removeStudentFromSubject,
  updateSubject,
  getStudentTracking,
  type SubjectItem,
  type UserItem,
  type TeacherEnrollmentItem,
} from '../../../services/adminService'
import { DeleteConfirmModal } from '../shared/DeleteConfirmModal'
import { StudentAssignModal } from './StudentAssignModal'
import { TeacherAssignModal } from './TeacherAssignModal'

export function AdminCourseDetailPage() {
  const navigate = useNavigate()
  const { subjectId } = useParams<{ subjectId: string }>()

  const [course, setCourse] = useState<SubjectItem | null>(null)
  const [teachers, setTeachers] = useState<UserItem[]>([])
  const [allTeachers, setAllTeachers] = useState<UserItem[]>([])
  const [students, setStudents] = useState<TeacherEnrollmentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isEditingCourse, setIsEditingCourse] = useState(false)
  const [editFormData, setEditFormData] = useState({
    subject_name: '',
    subject_code: '',
    credits: 0,
    status: 'OPEN' as 'OPEN' | 'CLOSE',
  })

  // Modal states
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false)
  const [isLoadingAction, setIsLoadingAction] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'teacher'; id: number; name: string } | null>(null)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [subjectsRes, usersRes, studentsRes] = await Promise.all([
          getAllSubjects({ limit: 1000 }),
          getAllUsers({ limit: 1000 }),
          subjectId ? getStudentTracking(subjectId) : Promise.resolve({ data: [] }),
        ])

        const courses = subjectsRes.data ?? []
        const currentCourse = courses.find((c: SubjectItem) => c.id === parseInt(subjectId || '0'))
        setCourse(currentCourse || null)

        const allTeachersData = (usersRes.data ?? []).filter((u: UserItem) => u.role === 'TEACHER')
        setAllTeachers(allTeachersData)

        if (currentCourse) {
          const courseTeachers = allTeachersData.filter((t: UserItem) => currentCourse.teachers?.includes(t.id))
          setTeachers(courseTeachers)
          setStudents((studentsRes.data ?? []) as TeacherEnrollmentItem[])
          setEditFormData({
            subject_name: currentCourse.subject_name,
            subject_code: currentCourse.subject_code,
            credits: currentCourse.credits || 0,
            status: (currentCourse.status || 'OPEN') as 'OPEN' | 'CLOSE',
          })
        }
      } catch (error) {
        console.error('Error loading course detail:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [subjectId])

  const handleRemoveTeacher = (teacher: UserItem) => {
    setDeleteTarget({ type: 'teacher', id: teacher.id, name: teacher.full_name })
    setIsDeleteModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !course) return
    setIsLoadingAction(true)
    try {
      // Remove teacher from course
      const remainingTeachers = teachers.filter((t) => t.id !== deleteTarget.id).map((t) => t.id)
      await assignTeachersToSubject(course.id, remainingTeachers)

      // Reload data
      const [subjectsRes, usersRes, studentsRes] = await Promise.all([
        getAllSubjects({ limit: 1000 }),
        getAllUsers({ limit: 1000 }),
        getStudentTracking(subjectId || ''),
      ])

      const courses = subjectsRes.data ?? []
      const updatedCourse = courses.find((c: SubjectItem) => c.id === course.id)
      if (updatedCourse) {
        setCourse(updatedCourse)
        const allTeachersData = (usersRes.data ?? []).filter((u: UserItem) => u.role === 'TEACHER')
        const courseTeachers = allTeachersData.filter((t: UserItem) => updatedCourse.teachers?.includes(t.id))
        setTeachers(courseTeachers)
        setStudents((studentsRes.data ?? []) as TeacherEnrollmentItem[])
      }
      setIsDeleteModalOpen(false)
      setDeleteTarget(null)
    } catch (error) {
      console.error('Error removing teacher:', error)
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleAddStudent = async (emails: string[]) => {
    if (!course) return
    setIsLoadingAction(true)
    try {
      const normalizedSelectedEmails = Array.from(new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean)))
      const currentStudents = students.filter((item) => item.student_email && typeof item.student === 'number')
      const currentEmailSet = new Set(currentStudents.map((item) => String(item.student_email).trim().toLowerCase()))
      const selectedEmailSet = new Set(normalizedSelectedEmails)

      const emailsToAdd = normalizedSelectedEmails.filter((email) => !currentEmailSet.has(email))
      const studentIdsToRemove = currentStudents
        .filter((item) => !selectedEmailSet.has(String(item.student_email).trim().toLowerCase()))
        .map((item) => item.student)

      if (emailsToAdd.length > 0) {
        await Promise.all(emailsToAdd.map((email) => assignStudentToSubject(course.id, email)))
      }

      if (studentIdsToRemove.length > 0) {
        await Promise.all(studentIdsToRemove.map((studentId) => removeStudentFromSubject(course.id, studentId)))
      }

      const studentsRes = await getStudentTracking(subjectId || '')
      setStudents((studentsRes.data ?? []) as TeacherEnrollmentItem[])
      setIsStudentModalOpen(false)
    } catch (error) {
      console.error('Error syncing students:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleAddTeachers = async (teacherIds: number[]) => {
    if (!course) return
    setIsLoadingAction(true)
    try {
      const normalizedTeacherIds = Array.from(new Set(teacherIds))
      await assignTeachersToSubject(course.id, normalizedTeacherIds)

      // Reload data
      const [subjectsRes, usersRes, studentsRes] = await Promise.all([
        getAllSubjects({ limit: 1000 }),
        getAllUsers({ limit: 1000 }),
        getStudentTracking(subjectId || ''),
      ])

      const courses = subjectsRes.data ?? []
      const updatedCourse = courses.find((c: SubjectItem) => c.id === course.id)
      if (updatedCourse) {
        setCourse(updatedCourse)
        const allTeachersData = (usersRes.data ?? []).filter((u: UserItem) => u.role === 'TEACHER')
        const courseTeachers = allTeachersData.filter((t: UserItem) => updatedCourse.teachers?.includes(t.id))
        setTeachers(courseTeachers)
        setStudents((studentsRes.data ?? []) as TeacherEnrollmentItem[])
      }
      setIsTeacherModalOpen(false)
    } catch (error) {
      console.error('Error adding teachers:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleUpdateCourse = async () => {
    if (!course) return
    setIsLoadingAction(true)
    try {
      await updateSubject(course.id, editFormData)
      
      // Reload data
      const subjectsRes = await getAllSubjects({ limit: 1000 })
      const courses = subjectsRes.data ?? []
      const updatedCourse = courses.find((c: SubjectItem) => c.id === course.id)
      if (updatedCourse) {
        setCourse(updatedCourse)
      }
      setIsEditingCourse(false)
    } catch (error) {
      console.error('Error updating course:', error)
      alert('Error updating course')
    } finally {
      setIsLoadingAction(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-zinc-200"></div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="text-sm text-red-700">Course not found</p>
      </div>
    )
  }

  const availableTeachers = allTeachers.filter((t) => !teachers.find((ct) => ct.id === t.id))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/admin/courses')}
          className="rounded-lg p-2 hover:bg-noir-sidebar transition"
        >
          <ChevronLeft className="h-5 w-5 text-white" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">{course.subject_name}</h1>
          <p className="mt-1 text-sm text-noir-muted">{course.subject_code}</p>
        </div>
        {!isEditingCourse && (
          <button
            onClick={() => setIsEditingCourse(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
          >
            <Edit2 className="h-4 w-4" />
            Edit Course
          </button>
        )}
      </div>

      {/* Edit Form */}
      {isEditingCourse && (
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Edit Course Details</h3>
            <button
              onClick={() => setIsEditingCourse(false)}
              className="text-noir-muted hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-2">Course Name</label>
            <input
              type="text"
              value={editFormData.subject_name}
              onChange={(e) => setEditFormData({ ...editFormData, subject_name: e.target.value })}
              className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-2">Course Code</label>
            <input
              type="text"
              value={editFormData.subject_code}
              onChange={(e) => setEditFormData({ ...editFormData, subject_code: e.target.value })}
              className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-white mb-2">Credits</label>
              <input
                type="number"
                value={editFormData.credits}
                onChange={(e) => setEditFormData({ ...editFormData, credits: parseInt(e.target.value) || 0 })}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white mb-2">Status</label>
              <select
                value={editFormData.status}
                onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as 'OPEN' | 'CLOSE' })}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
              >
                <option value="OPEN">Open</option>
                <option value="CLOSE">Close</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-4">
            <button
              onClick={handleUpdateCourse}
              disabled={isLoadingAction}
              className="flex-1 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition disabled:opacity-50"
            >
              {isLoadingAction ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              onClick={() => setIsEditingCourse(false)}
              className="flex-1 rounded-lg border border-noir-border text-white px-4 py-2 text-sm font-medium hover:bg-noir-card transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Course Info */}
      {!isEditingCourse && (
        <div className="rounded-lg border border-noir-border bg-noir-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Course Information</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-noir-muted">Credits</p>
              <p className="mt-1 text-2xl font-bold text-white">{course.credits ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-noir-muted">Status</p>
              <p className="mt-1 inline-flex rounded-full bg-green-900 px-3 py-1 text-sm font-medium text-green-200">
                {course.status === 'OPEN' ? 'Open' : 'Closed'}
              </p>
            </div>
            <div>
              <p className="text-sm text-noir-muted">Year/Semester</p>
              <p className="mt-1 text-sm font-medium text-white">
                {course.school_year || 'N/A'} - {course.semester || 'N/A'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Teachers Section */}
      <div className="rounded-lg border border-noir-border bg-noir-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Assigned Teachers</h2>
          {availableTeachers.length > 0 && (
            <button
              onClick={() => setIsTeacherModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-3 py-2 text-xs font-medium hover:bg-noir-muted transition"
            >
              <Plus className="h-4 w-4" />
              Add Teacher
            </button>
          )}
        </div>

        <div className="space-y-3">
          {teachers.length > 0 ? (
            teachers.map((teacher) => (
              <div
                key={teacher.id}
                className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3 hover:bg-noir-border transition"
              >
                <div>
                  <p className="font-medium text-white">{teacher.full_name}</p>
                  <p className="text-xs text-noir-muted">{teacher.email}</p>
                </div>
                <button
                  onClick={() => handleRemoveTeacher(teacher)}
                  className="text-red-500 hover:text-red-400 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-noir-muted">No teachers assigned yet</p>
          )}
        </div>
      </div>

      {/* Students Section */}
      <div className="rounded-lg border border-noir-border bg-noir-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Enrolled Students ({students.length})
          </h2>
          <button
            onClick={() => setIsStudentModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-3 py-2 text-xs font-medium hover:bg-noir-muted transition"
          >
            <Plus className="h-4 w-4" />
            Add Student
          </button>
        </div>

        <div className="space-y-3">
          {students.length > 0 ? (
            students.map((student) => (
              <div
                key={student.student_email}
                className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3 hover:bg-noir-border transition"
              >
                <div className="flex-1">
                  <p className="font-medium text-white">{student.student_name}</p>
                  <p className="text-xs text-noir-muted">{student.student_email}</p>
                </div>
                <div className="flex items-center gap-3">
                  {student.grade && (
                    <span className="inline-flex rounded-full bg-blue-900 px-2 py-1 text-xs font-medium text-blue-200">
                      {student.grade}
                    </span>
                  )}
                  <span className="text-xs text-noir-muted">
                    {student.enrolled_date ? new Date(student.enrolled_date).toLocaleDateString('vi-VN') : 'N/A'}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-noir-muted">No students enrolled yet</p>
          )}
        </div>
      </div>

      {/* Modals */}
      <StudentAssignModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSubmit={handleAddStudent}
        enrolledEmails={students.map((s) => s.student_email).filter((e): e is string => Boolean(e))}
        isLoading={isLoadingAction}
      />

      <TeacherAssignModal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        onSubmit={handleAddTeachers}
        assignedTeacherIds={teachers.map((t) => t.id)}
        isLoading={isLoadingAction}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setDeleteTarget(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Remove Teacher"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from this course?`}
        confirmText="Remove"
        isLoading={isLoadingAction}
      />
    </div>
  )
}
