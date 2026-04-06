import { useDeferredValue, useEffect, useMemo, useState, useTransition } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Download, GraduationCap, PencilLine, Plus, Trash2, Users } from 'lucide-react'
import { apiDelete, apiGet, apiPatch, apiPost, apiUploadWithProgress } from '../../lib/dashboardApi'
import { AddSubjectModal, type SubjectFormValue } from '../../components/admin/AddSubjectModal'
import {
  AvatarMark,
  ImportModal,
  SearchField,
  SectionCard,
  PaginationControls,
  StatCard,
} from '../../components/admin/AdminDashboardParts'

interface UserItem {
  id: number
  email: string
  full_name: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
}

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits: number
  status: 'OPEN' | 'CLOSE'
  is_active: boolean
  teachers?: number[]
  active_students_count?: number
}

interface SubjectsPageProps {
  onSubjectsChanged?: () => Promise<void> | void
}

export function SubjectsPage({ onSubjectsChanged }: SubjectsPageProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importLoading, setImportLoading] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const [importProgress, setImportProgress] = useState(0)
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null)
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSE'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isPaging, startPagingTransition] = useTransition()
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const pageSize = 10

  useEffect(() => {
    void loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [subjectsResult, usersResult] = await Promise.all([
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<UserItem[]>('/users/manage/'),
    ])

    setSubjects(subjectsResult.data ?? [])
    setUsers(usersResult.data ?? [])
    setMessage(subjectsResult.error || usersResult.error || '')
    setLoading(false)

    if (onSubjectsChanged) {
      await onSubjectsChanged()
    }
  }

  const teacherLookup = useMemo(() => {
    return users.reduce<Record<number, UserItem>>((accumulator, user) => {
      accumulator[user.id] = user
      return accumulator
    }, {})
  }, [users])

  const stats = useMemo(
    () => ({
      total: subjects.length,
      active: subjects.filter((subject) => subject.status === 'OPEN').length,
      teachers: subjects.filter((subject) => (subject.teachers?.length ?? 0) > 0).length,
    }),
    [subjects],
  )

  const maxStudents = useMemo(() => Math.max(1, ...subjects.map((subject) => subject.active_students_count ?? 0)), [subjects])

  const filteredSubjects = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase()

    return subjects
      .filter((subject) => {
        if (statusFilter === 'OPEN') {
          return subject.status === 'OPEN'
        }

        if (statusFilter === 'CLOSE') {
          return subject.status === 'CLOSE'
        }

        return true
      })
      .filter((subject) => {
        if (!query) {
          return true
        }

        return [subject.subject_code, subject.subject_name].join(' ').toLowerCase().includes(query)
      })
      .slice()
      .sort((left, right) => left.subject_code.localeCompare(right.subject_code))
  }, [deferredSearchQuery, statusFilter, subjects])

  const pageCount = Math.max(1, Math.ceil(filteredSubjects.length / pageSize))

  const paginatedSubjects = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize
    return filteredSubjects.slice(startIndex, startIndex + pageSize)
  }, [currentPage, filteredSubjects])

  useEffect(() => {
    setCurrentPage((current) => Math.min(current, pageCount))
  }, [pageCount])

  useEffect(() => {
    setCurrentPage(1)
  }, [deferredSearchQuery, statusFilter])

  async function handleSubmit(value: SubjectFormValue) {
    const payload = {
      subject_code: value.subject_code,
      subject_name: value.subject_name,
      credits: Number(value.credits) || 3,
      status: value.status,
    }

    const result = editingSubject
      ? await apiPatch<SubjectItem>(`/subjects/manage/${editingSubject.id}/`, payload)
      : await apiPost<SubjectItem>('/subjects/manage/', payload)

    if (result.error || !result.data) {
      throw new Error(result.error ?? 'Unable to save subject')
    }

    await loadData()
    setEditingSubject(null)
  }

  async function handleDelete(subjectId: number) {
    const result = await apiDelete<null>(`/subjects/manage/${subjectId}/`)
    if (result.error) {
      setMessage(result.error)
      return
    }

    await loadData()
  }

  async function handleImportSubjects() {
    if (!importFile) {
      setImportMessage('Choose an Excel file first.')
      return
    }

    setImportLoading(true)
    setImportMessage('')
    setImportProgress(0)

    const formData = new FormData()
    formData.append('file', importFile)

    const result = await apiUploadWithProgress<{ message?: string }>(
      '/subjects/manage/import-excel/',
      formData,
      setImportProgress,
    )

    if (result.error) {
      setImportMessage(result.error)
    } else {
      setImportMessage(result.data?.message || 'Import completed successfully')
      setImportFile(null)
      await loadData()
    }

    setImportLoading(false)
    setImportProgress(0)
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-slate-900">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Architect Admin</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-slate-950 sm:text-[2.45rem]">Quản lý Môn học</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Điều phối học phần, sinh viên và giảng viên trong toàn bộ hệ sinh thái Architect.</p>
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
            Import Subjects (Excel)
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingSubject(null)
              setModalOpen(true)
            }}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(37,99,235,0.22)] transition hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Tổng môn học" value={stats.total} hint="Học phần đang được quản lý" tone="blue" icon={BookOpen} />
        <StatCard label="Đang hoạt động" value={stats.active} hint="Môn học còn mở cho đăng ký" tone="emerald" icon={Users} />
        <StatCard label="Có giảng viên" value={stats.teachers} hint="Môn đã gán giảng viên phụ trách" tone="amber" icon={GraduationCap} />
      </div>

      {message ? <p className="text-sm text-slate-500">{message}</p> : null}
      {loading ? <p className="text-sm text-slate-500">Loading subjects...</p> : null}

      <SectionCard className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'OPEN', 'CLOSE'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={[
                  'rounded-full px-4 py-2 text-sm font-semibold transition',
                  statusFilter === value ? 'bg-blue-600 text-white shadow-[0_10px_22px_rgba(37,99,235,0.18)]' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                ].join(' ')}
              >
                {value === 'ALL' ? 'Tất cả' : value === 'OPEN' ? 'Hoạt động' : 'Ngừng hoạt động'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Tìm kiếm môn học..." />
          </div>
        </div>

          {isPaging ? <p className="px-5 pt-1 text-xs text-slate-400">Đang cập nhật danh sách...</p> : null}

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-400">
              <tr>
                <th className="px-5 py-4 font-medium">Mã môn</th>
                <th className="px-5 py-4 font-medium">Tên môn học</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium">Số lượng sinh viên</th>
                <th className="px-5 py-4 font-medium">Giảng viên phụ trách</th>
                <th className="px-5 py-4 font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {paginatedSubjects.length > 0 ? (
                paginatedSubjects.map((subject) => {
                  const teacherId = subject.teachers?.[0]
                  const teacher = teacherId ? teacherLookup[teacherId] : null
                  const studentCount = subject.active_students_count ?? 0
                  const progress = Math.max(12, Math.round((studentCount / maxStudents) * 100))
                  const isOpen = subject.status === 'OPEN'

                  return (
                    <tr key={subject.id} className="border-t border-slate-100 transition hover:bg-blue-50/50">
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.22em] text-blue-700">
                          {subject.subject_code}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link to={`/admin/subjects/${subject.id}`} className="block max-w-[19rem] font-semibold text-slate-950 hover:text-blue-700">
                          {subject.subject_name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">Khoa phụ trách và trạng thái được quản lý ở đây</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] ${isOpen ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-500'}`}>
                          {isOpen ? 'Open' : 'Close'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-semibold text-slate-900">{studentCount}</span>
                            <span className="text-xs text-slate-500">{progress}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100">
                            <div className="h-2 rounded-full bg-blue-600" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <AvatarMark name={teacher?.full_name || teacher?.email || subject.subject_name} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-950">{teacher?.full_name || teacher?.email || 'Chưa gán giảng viên'}</p>
                            <p className="truncate text-xs text-slate-500">{teacher?.email || 'Liên kết chủ nhiệm chưa có'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSubject(subject)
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
                              void handleDelete(subject.id)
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
                  <td className="px-5 py-6 text-slate-500" colSpan={6}>
                    No subjects available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={currentPage}
          pageCount={pageCount}
          totalItems={filteredSubjects.length}
          pageSize={pageSize}
          onPageChange={(page) => {
            startPagingTransition(() => {
              setCurrentPage(Math.min(Math.max(page, 1), pageCount))
            })
          }}
        />
      </SectionCard>

      <AddSubjectModal
        open={modalOpen}
        title={editingSubject ? 'Edit subject' : 'Add subject'}
        submitLabel={editingSubject ? 'Save changes' : 'Create subject'}
        initialValue={editingSubject ? { subject_code: editingSubject.subject_code, subject_name: editingSubject.subject_name, credits: String(editingSubject.credits), status: editingSubject.status } : undefined}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />

      <ImportModal
        open={importOpen}
        importLoading={importLoading}
        importProgress={importProgress}
        importMessage={importMessage}
        onClose={() => {
          setImportOpen(false)
          setImportFile(null)
          setImportMessage('')
          setImportProgress(0)
        }}
        onSubmit={handleImportSubjects}
        onFileChange={setImportFile}
      />
    </section>
  )
}
