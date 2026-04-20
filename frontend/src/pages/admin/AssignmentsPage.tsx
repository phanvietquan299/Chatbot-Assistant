import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { apiGet, apiPost } from '../../lib/dashboardApi'
import { API_BASE_URL, getAuthToken } from '../../lib/auth'
import { FileIcon, SchoolIcon, UsersIcon } from '../../components/admin/AdminDashboardParts'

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
  teachers?: number[]
}

interface AssignmentLogItem {
  id: number
  title: string
  meta: string
  tone: 'success' | 'warning' | 'info'
}

interface ParsedUserRow {
  name: string
  email: string
  role: 'student' | 'teacher'
}

interface ParsedSubjectRow {
  subject_code: string
  subject_name: string
  credits: number
  description: string
  teacher_emails: string
  is_active: boolean
}

interface AssignmentsPageProps {
  onAssignmentsChanged?: () => Promise<void> | void
}

function normalizeText(value: unknown) {
  return String(value ?? '').trim()
}

function normalizeRole(value: unknown): 'student' | 'teacher' | '' {
  const role = normalizeText(value).toLowerCase()
  if (role === 'student' || role === 'teacher') {
    return role
  }
  return ''
}

function normalizeBool(value: unknown, defaultValue = true) {
  if (value === null || value === undefined || value === '') {
    return defaultValue
  }

  if (typeof value === 'boolean') {
    return value
  }

  return ['1', 'true', 'yes', 'y', 'active'].includes(String(value).trim().toLowerCase())
}

function parseCsvLine(line: string) {
  const values: string[] = []
  let current = ''
  let inQuotes = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    const nextCharacter = line[index + 1]

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        current += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (character === ',' && !inQuotes) {
      values.push(current.trim())
      current = ''
      continue
    }

    current += character
  }

  values.push(current.trim())
  return values
}

function parseCsvText(text: string) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return [] as Record<string, unknown>[]
  }

  const headers = parseCsvLine(lines[0] ?? '').map((header) => header.toLowerCase().trim())

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line)
    return headers.reduce<Record<string, unknown>>((accumulator, header, index) => {
      accumulator[header] = values[index] ?? ''
      return accumulator
    }, {})
  })
}

function parseUserRow(rawRow: Record<string, unknown>): ParsedUserRow | null {
  const normalized = Object.entries(rawRow).reduce<Record<string, unknown>>((accumulator, [key, value]) => {
    accumulator[key.toLowerCase().trim()] = value
    return accumulator
  }, {})

  const name = normalizeText(normalized.name ?? normalized.full_name)
  const email = normalizeText(normalized.email).toLowerCase()
  const role = normalizeRole(normalized.role)

  if (!name || !email || !role) {
    return null
  }

  return { name, email, role }
}

function parseSubjectRow(rawRow: Record<string, unknown>): ParsedSubjectRow | null {
  const normalized = Object.entries(rawRow).reduce<Record<string, unknown>>((accumulator, [key, value]) => {
    accumulator[key.toLowerCase().trim()] = value
    return accumulator
  }, {})

  const subjectCode = normalizeText(normalized.subject_code).toUpperCase()
  const subjectName = normalizeText(normalized.subject_name)
  const creditsValue = Number(normalized.credits ?? 3)
  const credits = Number.isFinite(creditsValue) && creditsValue > 0 ? creditsValue : 3
  const teacherEmails = normalizeText(normalized.teacher_emails ?? normalized.teachers ?? '')
  const description = normalizeText(normalized.description)

  if (!subjectCode || !subjectName) {
    return null
  }

  return {
    subject_code: subjectCode,
    subject_name: subjectName,
    credits,
    description,
    teacher_emails: teacherEmails,
    is_active: normalizeBool(normalized.is_active, true),
  }
}

async function parseSpreadsheetFile<T>(file: File, rowParser: (row: Record<string, unknown>) => T | null): Promise<T[]> {
  const extension = file.name.split('.').pop()?.toLowerCase()

  if (extension === 'csv') {
    const text = await file.text()
    return parseCsvText(text).map(rowParser).filter((row): row is T => Boolean(row))
  }

  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const firstSheet = workbook.SheetNames[0]

  if (!firstSheet) {
    return []
  }

  const sheet = workbook.Sheets[firstSheet]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
  return rows.map(rowParser).filter((row): row is T => Boolean(row))
}


async function handleDownloadTemplate() {
  const token = getAuthToken()

  const response = await fetch(`${API_BASE_URL}/subjects/get-standard-import-template/`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.detail || data?.error || `Download failed: ${response.status}`)
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Standard_Format.xlsx'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

function DownloadTemplateButton() {
    return (
      <button
        type="button"
        onClick={() => {
          void handleDownloadTemplate()
        }}
        className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(37,99,235,0.25)] transition hover:bg-blue-500"
      >
        Tải file mẫu
      </button>
    )
  }

export function AssignmentsPage({ onAssignmentsChanged }: AssignmentsPageProps) {
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

    const [teacherUserId, setTeacherUserId] = useState('')
    const [teacherSubjectId, setTeacherSubjectId] = useState('')
    const [studentUserId, setStudentUserId] = useState('')
    const [studentSubjectId, setStudentSubjectId] = useState('')

    const [activityLog, setActivityLog] = useState<AssignmentLogItem[]>([])

    const [userImportFile, setUserImportFile] = useState<File | null>(null)
    const [userImportRows, setUserImportRows] = useState<ParsedUserRow[]>([])
    const [userImportMessage, setUserImportMessage] = useState('')
    const [userImportLoading, setUserImportLoading] = useState(false)
    const [userParsing, setUserParsing] = useState(false)

    const [subjectImportFile, setSubjectImportFile] = useState<File | null>(null)
    const [subjectImportRows, setSubjectImportRows] = useState<ParsedSubjectRow[]>([])
    const [subjectImportMessage, setSubjectImportMessage] = useState('')
    const [subjectImportLoading, setSubjectImportLoading] = useState(false)
    const [subjectParsing, setSubjectParsing] = useState(false)

    useEffect(() => {
      void loadData()
    }, [])

    const teacherOptions = useMemo(() => users.filter((user) => user.role === 'TEACHER'), [users])
    const studentOptions = useMemo(() => users.filter((user) => user.role === 'STUDENT'), [users])
    const subjectOptions = useMemo(() => subjects.slice().sort((left, right) => left.subject_code.localeCompare(right.subject_code)), [subjects])

    async function loadData() {
      setLoading(true)
      const [usersResult, subjectsResult] = await Promise.all([apiGet<UserItem[]>('/users/manage/'), apiGet<SubjectItem[]>('/subjects/manage/')])

      setUsers(usersResult.data ?? [])
      setSubjects(subjectsResult.data ?? [])
      setMessage(usersResult.error || subjectsResult.error || '')
      setLoading(false)

      if (onAssignmentsChanged) {
        await onAssignmentsChanged()
      }
    }

    function addActivity(title: string, meta: string, tone: AssignmentLogItem['tone']) {
      setActivityLog((current) => [
        { id: Date.now() + Math.floor(Math.random() * 1000), title, meta, tone },
        ...current,
      ].slice(0, 5))
    }

    async function handleAssignTeacher() {
      const teacher = teacherOptions.find((user) => user.id === Number(teacherUserId))
      const subject = subjectOptions.find((item) => item.id === Number(teacherSubjectId))

      if (!teacher || !subject) {
        setMessage('Chọn giảng viên và học phần trước khi gán.')
        return
      }

      setMessage('')
      const result = await apiPost<{ message?: string }>(`/subjects/manage/${subject.id}/add-user/`, {
        email: teacher.email,
        role: 'teacher',
      })

      if (result.error || !result.data) {
        setMessage(result.error ?? 'Unable to assign teacher.')
        return
      }

      addActivity(`Gán ${teacher.full_name || teacher.email} vào ${subject.subject_code}`, 'Phân công giảng viên thành công', 'success')
      setTeacherUserId('')
      setTeacherSubjectId('')
      await loadData()
    }

    async function handleAddStudent() {
      const student = studentOptions.find((user) => user.id === Number(studentUserId))
      const subject = subjectOptions.find((item) => item.id === Number(studentSubjectId))

      if (!student || !subject) {
        setMessage('Chọn sinh viên và học phần trước khi thêm.')
        return
      }

      setMessage('')
      const result = await apiPost<{ message?: string }>(`/subjects/manage/${subject.id}/add-user/`, {
        email: student.email,
        role: 'student',
      })

      if (result.error || !result.data) {
        setMessage(result.error ?? 'Unable to add student.')
        return
      }

      addActivity(`Thêm ${student.full_name || student.email} vào ${subject.subject_code}`, 'Sinh viên đã được thêm vào lớp', 'info')
      setStudentUserId('')
      setStudentSubjectId('')
      await loadData()
    }

    async function handleUserImportFile(file: File | null) {
      setUserImportFile(file)
      setUserImportRows([])
      setUserImportMessage('')

      if (!file) {
        return
      }

      setUserParsing(true)
      try {
        const rows = await parseSpreadsheetFile(file, parseUserRow)
        setUserImportRows(rows)
        if (rows.length === 0) {
          setUserImportMessage('Không tìm thấy dòng hợp lệ. Cần cột: name, email, role.')
        } else {
          setUserImportMessage(`${rows.length} dòng người dùng đã được parse.`)
        }
      } catch (error) {
        setUserImportMessage(error instanceof Error ? error.message : 'Không thể đọc file người dùng.')
      } finally {
        setUserParsing(false)
      }
    }

    async function handleSubjectImportFile(file: File | null) {
      setSubjectImportFile(file)
      setSubjectImportRows([])
      setSubjectImportMessage('')

      if (!file) {
        return
      }

      setSubjectParsing(true)
      try {
        const rows = await parseSpreadsheetFile(file, parseSubjectRow)
        setSubjectImportRows(rows)
        if (rows.length === 0) {
          setSubjectImportMessage('Không tìm thấy dòng hợp lệ. Cần cột: subject_code, subject_name, credits.')
        } else {
          setSubjectImportMessage(`${rows.length} dòng học phần đã được parse.`)
        }
      } catch (error) {
        setSubjectImportMessage(error instanceof Error ? error.message : 'Không thể đọc file học phần.')
      } finally {
        setSubjectParsing(false)
      }
    }

    async function handleConfirmUserImport() {
      if (userImportRows.length === 0) {
        setUserImportMessage('Chọn file hợp lệ trước khi import.')
        return
      }

      setUserImportLoading(true)
      setUserImportMessage('')

      const result = await apiPost<{ message?: string; imported?: number }>('/api/admin/import-users', {
        users: userImportRows,
      })

      if (result.error || !result.data) {
        setUserImportMessage(result.error ?? 'Import users failed.')
        setUserImportLoading(false)
        return
      }

      addActivity(`Nhập ${result.data.imported ?? userImportRows.length} users`, 'Import dữ liệu người dùng thành công', 'success')
      setUserImportFile(null)
      setUserImportRows([])
      setUserImportMessage(result.data.message ?? 'Nhập người dùng thành công.')
      setUserImportLoading(false)
      await loadData()
    }

    async function handleConfirmSubjectImport() {
      if (subjectImportRows.length === 0) {
        setSubjectImportMessage('Chọn file hợp lệ trước khi import.')
        return
      }

      setSubjectImportLoading(true)
      setSubjectImportMessage('')

      const result = await apiPost<{ message?: string; imported?: number }>('/subjects/manage/import-subjects/', {
        subjects: subjectImportRows,
      })

      if (result.error || !result.data) {
        setSubjectImportMessage(result.error ?? 'Import subjects failed.')
        setSubjectImportLoading(false)
        return
      }

      addActivity(`Nhập ${result.data.imported ?? subjectImportRows.length} môn học`, 'Import dữ liệu học phần thành công', 'warning')
      setSubjectImportFile(null)
      setSubjectImportRows([])
      setSubjectImportMessage(result.data.message ?? 'Nhập học phần thành công.')
      setSubjectImportLoading(false)
      await loadData()
    }

    const subjectOptionsForDisplay = subjectOptions.slice(0, 6)

    return (
      <section className="flex h-full min-h-0 flex-col gap-6 overflow-hidden rounded-[1.7rem] border border-slate-200 bg-[#f6f8fd] p-5 text-slate-900 shadow-[0_14px_50px_rgba(15,23,42,0.08)] sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.38em] text-blue-700/80">Bảng điều khiển trung tâm</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Phân công & Nhập dữ liệu</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
              Quản lý gán vai trò người dùng vào học phần và nhập liệu hệ thống hàng loạt.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <DownloadTemplateButton />
            <button
              type="button"
              onClick={() => {
                void loadData()
              }}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              Làm mới
            </button>
          </div>
        </div>

        {message ? <p className="text-sm text-slate-500">{message}</p> : null}
        {loading ? <p className="text-sm text-slate-500">Loading assignments...</p> : null}

        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          <div className="rounded-[1.8rem] border border-slate-200 bg-[#eaf1ff] p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
                <SchoolIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-950">Quản lý Phân công</h2>
                <p className="mt-1 text-sm text-slate-500">Phân bố giảng viên và sinh viên vào học phần</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-[1.55rem] border border-white/75 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-slate-400">Gán giảng viên</p>
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Chọn Giảng viên</span>
                  <select
                    value={teacherUserId}
                    onChange={(event) => setTeacherUserId(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-300"
                  >
                    <option value="">Chọn giảng viên</option>
                    {teacherOptions.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.full_name || teacher.email}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Chọn Môn học</span>
                  <select
                    value={teacherSubjectId}
                    onChange={(event) => setTeacherSubjectId(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-300"
                  >
                    <option value="">Chọn học phần</option>
                    {subjectOptionsForDisplay.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.subject_code} - {subject.subject_name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    void handleAssignTeacher()
                  }}
                  className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  Thực hiện
                </button>
              </div>

              <div className="rounded-[1.55rem] border border-white/75 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-slate-400">Thêm sinh viên</p>
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Mã số Sinh viên</span>
                  <select
                    value={studentUserId}
                    onChange={(event) => setStudentUserId(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-300"
                  >
                    <option value="">Chọn sinh viên</option>
                    {studentOptions.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.full_name || student.email}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Học phần</span>
                  <select
                    value={studentSubjectId}
                    onChange={(event) => setStudentSubjectId(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-300"
                  >
                    <option value="">Chọn học phần</option>
                    {subjectOptionsForDisplay.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.subject_code} - {subject.subject_name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    void handleAddStudent()
                  }}
                  className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-300"
                >
                  Thêm vào Lớp
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-[1.55rem] border border-white/75 bg-[#dfeaff] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">Hoạt động gần đây</h3>
                  <p className="mt-1 text-xs text-slate-500">Xem các thao tác phân công mới nhất</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {activityLog.length > 0 ? (
                  activityLog.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-white/60 bg-white px-4 py-3 shadow-sm">
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.meta}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-white/60 bg-white px-4 py-3 text-sm text-slate-500">
                    Chưa có hoạt động gần đây.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-slate-200 bg-[#dce8ff] p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
                <FileIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-950">Nhập dữ liệu</h2>
                <p className="mt-1 text-sm text-slate-500">Tải lên Excel hoặc CSV</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <ImportZone
                title="Người dùng (Users)"
                description="Kéo thả tệp CSV/Excel tại đây"
                sample="name | email | role"
                buttonLabel="Chọn tệp"
                selectedFile={userImportFile}
                previewRows={userImportRows}
                previewColumns={['name', 'email', 'role']}
                message={userImportMessage}
                loading={userParsing || userImportLoading}
                onFileChange={(file) => {
                  void handleUserImportFile(file)
                }}
                onConfirm={() => {
                  void handleConfirmUserImport()
                }}
              />

              <ImportZone
                title="Học phần (Subjects)"
                description="Nhập danh sách môn học mới"
                sample="subject_code | subject_name | credits"
                buttonLabel="Chọn tệp"
                selectedFile={subjectImportFile}
                previewRows={subjectImportRows}
                previewColumns={['subject_code', 'subject_name', 'credits']}
                message={subjectImportMessage}
                loading={subjectParsing || subjectImportLoading}
                onFileChange={(file) => {
                  void handleSubjectImportFile(file)
                }}
                onConfirm={() => {
                  void handleConfirmSubjectImport()
                }}
              />
            </div>

            <div className="mt-5 rounded-[1.4rem] border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
              <p className="font-semibold">Yêu cầu định dạng</p>
              <p className="mt-1 text-xs leading-5 text-blue-700/85">
                Users cần cột <span className="font-semibold">name, email, role</span>. Subjects cần cột <span className="font-semibold">subject_code, subject_name, credits</span>.
              </p>
            </div>
          </div>
        </div>
      </section>
    )
  }

  function ImportZone({
    title,
    description,
    sample,
    buttonLabel,
    selectedFile,
    previewRows,
    previewColumns,
    message,
    loading,
    onFileChange,
    onConfirm,
  }: {
    title: string
    description: string
    sample: string
    buttonLabel: string
    selectedFile: File | null
    previewRows: Array<Record<string, unknown>> | Array<ParsedUserRow | ParsedSubjectRow>
    previewColumns: string[]
    message: string
    loading: boolean
    onFileChange: (file: File | null) => void
    onConfirm: () => void
  }) {
    const ZoneIcon = title.includes('Users') ? UsersIcon : FileIcon

    return (
      <div className="rounded-[1.65rem] border border-slate-200 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-slate-400">{title}</p>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
        </div>

        <label className="mt-4 block rounded-[1.5rem] border border-dashed border-blue-200 bg-[#f8fbff] p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
            <ZoneIcon className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">Kéo thả tệp CSV/Excel tại đây</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-slate-400">Dung lượng tối đa 10MB</p>
          <span className="mt-4 inline-flex h-10 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-blue-700 shadow-sm ring-1 ring-slate-200">
            {buttonLabel}
          </span>
          <input
            type="file"
            accept=".xlsx,.csv"
            onChange={(event) => {
              onFileChange(event.target.files?.[0] ?? null)
            }}
            className="sr-only"
          />
        </label>

        <div className="mt-4 rounded-[1.35rem] border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          <p className="font-medium text-slate-900">{sample}</p>
          <p className="mt-1 text-xs text-slate-500">Chọn file rồi xem preview trước khi import.</p>
        </div>

        {selectedFile ? (
          <div className="mt-4 rounded-[1.35rem] border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            {selectedFile.name}
          </div>
        ) : null}

        {previewRows.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white">
            <div className="max-h-56 overflow-auto">
              <table className="min-w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  <tr>
                    {previewColumns.map((column) => (
                      <th key={column} className="px-3 py-3 font-medium">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.slice(0, 5).map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-t border-slate-100">
                      {previewColumns.map((column) => (
                        <td key={column} className="px-3 py-3 text-slate-600">
                          {String(row[column as keyof typeof row] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {message ? (
          <div className="mt-4 rounded-[1.35rem] border border-slate-200 bg-white p-3 text-sm text-slate-600">
            {message}
          </div>
        ) : null}

        <button
          type="button"
          onClick={onConfirm}
          disabled={loading || previewRows.length === 0}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? 'Đang xử lý...' : 'Confirm Import'}
        </button>
      </div>
    )
  }
