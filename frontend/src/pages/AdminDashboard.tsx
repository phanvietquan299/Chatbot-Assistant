import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { clearAuthSession, getAuthDisplayName, getAuthEmail, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import {
  apiDelete, apiGet, apiPatch, apiPost, apiUpload,
} from '../lib/dashboardApi'
import {
  AlertCircle, Badge, BarChart3, BookIcon as BookOpen,
  BookOpenText, BookUser,
  ChevronRight as ChevronRight,
  ChevronIcon as ChevronRightIcon,
  ClipboardList, CloseIcon as X, CompactRow,
  ConfirmDialog, DashboardIcon as LayoutDashboard,
  Download, DownloadCloud, EmptyState, FileIcon as FileText,
  FilePlus, FileSpreadsheet, FileUp, Filter,
  formatDate,
  FormActions, GraduationCapIcon as School, ImportModal, InputField,
  Layers, ListChecks, Loader2, MenuIcon as Menu, PanelLeftClose,
  PanelLeftOpen, Panel, Plus, RefreshCw,
  Save, SearchBar, SectionHeader, SettingsIcon as Settings,
  Shield, StatCard, StatusRow, TableBody, TableCell,
  TableContainer, TableEmpty, TableHeader, TableRow, UploadIcon as Upload,
  UserCheck, UserIcon as UserRound, UserPlus, UsersIcon as UsersRoundIcon,
  UserCog, Trash2, Pencil, LogOut,
} from '../components/admin/AdminDashboardParts'

// ─── Types ─────────────────────────────────────────────────────────────────────

interface UserItem {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
  phone?: string
  bio?: string
  is_active?: boolean
  created_at?: string
}

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  description?: string
  credits: number
  is_active: boolean
  teachers?: number[]
  teachers_detail?: UserItem[]
  active_students_count?: number
}

interface EnrollmentItem {
  id: number
  subject: number
  subject_name?: string
  student: number
  student_email?: string
  student_name?: string
  status: 'ACTIVE' | 'COMPLETED' | 'DROPPED'
  grade: number | null
  enrolled_date?: string
}

interface DocumentItem {
  id: number
  title: string
  file?: string
  file_type?: string
  subject: number
  subject_name?: string
  created_at: string
}

interface QuizItem {
  id: number
  subject: number
  subject_name?: string
  title: string
  description?: string
  chapter?: string
  questions?: unknown[]
  question_count?: number
  is_generated: boolean
  created_by_name?: string
  created_at: string
}

interface ScheduleItem {
  id: number
  title: string
  exam_type: string
  exam_date: string
  start_time?: string
  subject: number
}

// ─── Fallback data ─────────────────────────────────────────────────────────────

const fallbackUsers: UserItem[] = [
  { id: 1, email: 'admin@demo.local', role: 'ADMIN', full_name: 'System Admin', is_active: true },
  { id: 2, email: 'teacher@demo.local', role: 'TEACHER', full_name: 'Nguyen Van Teacher', is_active: true },
  { id: 3, email: 'student@demo.local', role: 'STUDENT', full_name: 'Le Thi Student', is_active: true },
]

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', credits: 3, is_active: true, teachers: [], active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', credits: 4, is_active: true, teachers: [], active_students_count: 12 },
]

const fallbackEnrollments: EnrollmentItem[] = [
  { id: 1, subject: 1, subject_name: 'Intro to Computer Science', student: 3, student_email: 'student@demo.local', student_name: 'Le Thi Student', status: 'ACTIVE', grade: null },
]

const fallbackDocuments: DocumentItem[] = [
  { id: 1, title: 'Chapter 1 Slides', file_type: 'LECTURE', subject: 1, subject_name: 'Intro to Computer Science', created_at: new Date().toISOString() },
  { id: 2, title: 'AI Lab Notes', file_type: 'REFERENCE', subject: 2, subject_name: 'Applied AI', created_at: new Date().toISOString() },
]

const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, subject_name: 'Intro to Computer Science', title: 'Quiz CS101 - Chapter 1', description: 'Intro quiz', chapter: '1', question_count: 5, is_generated: true, created_by_name: 'Admin', created_at: new Date().toISOString() },
]

const fallbackSchedules: ScheduleItem[] = [
  { id: 1, title: 'Midterm CS101', exam_type: 'MIDTERM', exam_date: '2026-04-18', start_time: '09:00', subject: 1 },
]

// ─── Nav items ────────────────────────────────────────────────────────────────

const navItems = [
  { label: 'Overview', href: '#overview', icon: LayoutDashboard },
  { label: 'Users', href: '#users', icon: UsersRoundIcon },
  { label: 'Subjects', href: '#subjects', icon: BookOpen },
  { label: 'Membership', href: '#membership', icon: UserCog },
  { label: 'Documents', href: '#documents', icon: FileText },
  { label: 'Quiz', href: '#quiz', icon: ClipboardList },
  { label: 'Settings', href: '#settings', icon: Settings },
] as const

type ActiveSection = 'overview' | 'users' | 'subjects' | 'membership' | 'documents' | 'quiz' | 'settings'

// ─── Admin Dashboard Page ──────────────────────────────────────────────────────

export function AdminDashboardPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview')

  // ── Data state ────────────────────────────────────────────────────────────────
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [syncNotes, setSyncNotes] = useState<string[]>([])

  // ── Membership: selected subject ─────────────────────────────────────────────
  const [selectedMembershipSubject, setSelectedMembershipSubject] = useState<number | null>(null)

  // ── Quiz: selected subject ────────────────────────────────────────────────────
  const [selectedQuizSubject, setSelectedQuizSubject] = useState<number | null>(null)

  // ── Search ───────────────────────────────────────────────────────────────────
  const [userSearch, setUserSearch] = useState('')
  const [subjectSearch, setSubjectSearch] = useState('')
  const [docSearch, setDocSearch] = useState('')
  const [quizSearch, setQuizSearch] = useState('')
  const [enrollmentSearch, setEnrollmentSearch] = useState('')

  // ── Role filter ─────────────────────────────────────────────────────────────
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'TEACHER' | 'STUDENT'>('ALL')

  // ── Import modal ─────────────────────────────────────────────────────────────
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const [importLoading, setImportLoading] = useState(false)

  // ── User form modal ──────────────────────────────────────────────────────────
  const [userModalOpen, setUserModalOpen] = useState(false)
  const [userModalLoading, setUserModalLoading] = useState(false)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [userForm, setUserForm] = useState({ full_name: '', email: '', role: 'STUDENT', password: '' })
  const [userFormErrors, setUserFormErrors] = useState<Record<string, string>>({})

  // ── Subject form modal ────────────────────────────────────────────────────────
  const [subjectModalOpen, setSubjectModalOpen] = useState(false)
  const [subjectModalLoading, setSubjectModalLoading] = useState(false)
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null)
  const [subjectForm, setSubjectForm] = useState({ subject_code: '', subject_name: '', description: '', credits: '3' })
  const [subjectFormErrors, setSubjectFormErrors] = useState<Record<string, string>>({})

  // ── Document form modal ───────────────────────────────────────────────────────
  const [docModalOpen, setDocModalOpen] = useState(false)
  const [docModalLoading, setDocModalLoading] = useState(false)
  const [docFile, setDocFile] = useState<File | null>(null)
  const [docForm, setDocForm] = useState({ title: '', subject_id: '', file_type: 'LECTURE' })
  const [docFormErrors, setDocFormErrors] = useState<Record<string, string>>({})

  // ── Membership: add member modal ─────────────────────────────────────────────
  const [memberModalOpen, setMemberModalOpen] = useState(false)
  const [memberModalLoading, setMemberModalLoading] = useState(false)
  const [memberRole, setMemberRole] = useState<'TEACHER' | 'STUDENT'>('STUDENT')
  const [memberEmail, setMemberEmail] = useState('')
  const [memberErrors, setMemberErrors] = useState<Record<string, string>>({})

  // ── Quiz form modal ───────────────────────────────────────────────────────────
  const [quizModalOpen, setQuizModalOpen] = useState(false)
  const [quizModalLoading, setQuizModalLoading] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<QuizItem | null>(null)
  const [quizForm, setQuizForm] = useState({ title: '', description: '', chapter: '' })
  const [quizFormErrors, setQuizFormErrors] = useState<Record<string, string>>({})

  // ── Confirm delete dialogs ────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: number; label: string } | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // ── Section visibility ────────────────────────────────────────────────────────
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    overview: true, users: false, subjects: false, membership: false, documents: false, quiz: false, settings: false,
  })

  const currentRole = getAuthRole()

  if (!hasAuthToken()) return <Navigate to="/login" replace />
  if (currentRole && currentRole !== 'ADMIN') return <Navigate to={resolvePostAuthRoute(currentRole)} replace />

  // ── Load data ─────────────────────────────────────────────────────────────────
  useEffect(() => { void loadAllData() }, [])

  async function loadAllData() {
    const [ur, sr, er, dr, qr, schr] = await Promise.all([
      apiGet<UserItem[]>('/users/manage/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
      apiGet<QuizItem[]>('/chat/quizzes/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
    ])
    setUsers(ur.data ?? fallbackUsers)
    setSubjects(sr.data ?? fallbackSubjects)
    setEnrollments(er.data ?? fallbackEnrollments)
    setDocuments(dr.data ?? fallbackDocuments)
    setQuizzes(qr.data ?? fallbackQuizzes)

    const notes: string[] = []
    if (ur.error) notes.push(`Users: ${ur.error}`)
    if (sr.error) notes.push(`Subjects: ${sr.error}`)
    if (er.error) notes.push(`Enrollments: ${er.error}`)
    if (dr.error) notes.push(`Documents: ${dr.error}`)
    if (qr.error) notes.push(`Quizzes: ${qr.error}`)
    setSyncNotes(notes.length ? notes : ['All data synced from backend'])

    void schr // schedules used elsewhere if needed
  }

  // ── Filtered lists ────────────────────────────────────────────────────────────
  const filteredUsers = useMemo(() => {
    let list = users
    if (roleFilter !== 'ALL') list = list.filter((u) => u.role === roleFilter)
    if (userSearch) {
      const q = userSearch.toLowerCase()
      list = list.filter((u) => u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    }
    return list
  }, [users, roleFilter, userSearch])

  const filteredSubjects = useMemo(() => {
    if (!subjectSearch) return subjects
    const q = subjectSearch.toLowerCase()
    return subjects.filter((s) => s.subject_name.toLowerCase().includes(q) || s.subject_code.toLowerCase().includes(q))
  }, [subjects, subjectSearch])

  const filteredDocuments = useMemo(() => {
    if (!docSearch) return documents
    const q = docSearch.toLowerCase()
    return documents.filter((d) => d.title.toLowerCase().includes(q) || (d.subject_name ?? '').toLowerCase().includes(q))
  }, [documents, docSearch])

  const filteredQuizzes = useMemo(() => {
    let list = quizzes
    if (selectedQuizSubject) list = list.filter((q) => q.subject === selectedQuizSubject)
    if (quizSearch) {
      const q = quizSearch.toLowerCase()
      list = list.filter((q2) => q2.title.toLowerCase().includes(q) || (q2.subject_name ?? '').toLowerCase().includes(q))
    }
    return list
  }, [quizzes, selectedQuizSubject, quizSearch])

  const filteredEnrollments = useMemo(() => {
    let list = enrollments
    if (selectedMembershipSubject) list = list.filter((e) => e.subject === selectedMembershipSubject)
    if (enrollmentSearch) {
      const q = enrollmentSearch.toLowerCase()
      list = list.filter((e) => (e.student_email ?? '').toLowerCase().includes(q) || (e.student_name ?? '').toLowerCase().includes(q))
    }
    return list
  }, [enrollments, selectedMembershipSubject, enrollmentSearch])

  const subjectEnrollments = useMemo(() => {
    if (!selectedMembershipSubject) return enrollments
    return enrollments.filter((e) => e.subject === selectedMembershipSubject)
  }, [enrollments, selectedMembershipSubject])

  const subjectTeachers = useMemo(() => {
    if (!selectedMembershipSubject) return []
    const sub = subjects.find((s) => s.id === selectedMembershipSubject)
    return sub?.teachers_detail ?? []
  }, [subjects, selectedMembershipSubject])

  const stats = useMemo(() => ({
    users: users.length,
    teachers: users.filter((u) => u.role === 'TEACHER').length,
    students: users.filter((u) => u.role === 'STUDENT').length,
    subjects: subjects.length,
    documents: documents.length,
  }), [users, subjects, documents])

  const activityItems = useMemo(() => {
    const items = [
      ...documents.slice(0, 2).map((d) => ({ title: d.title, meta: `Document \u2022 ${d.file_type ?? 'FILE'}`, tone: 'success' as const })),
      ...subjects.slice(0, 2).map((s) => ({ title: s.subject_name, meta: `${s.subject_code} \u2022 ${s.active_students_count ?? 0} students`, tone: 'info' as const })),
      ...users.slice(0, 1).map((u) => ({ title: u.full_name || u.email, meta: `${u.role} \u2022 ${u.is_active ? 'active' : 'inactive'}`, tone: u.is_active ? 'success' as const : 'warning' as const })),
    ]
    return items.slice(0, 5)
  }, [documents, subjects, users])

  // ── Section toggle ────────────────────────────────────────────────────────────
  function toggleSection(key: string) {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function scrollToSection(key: string) {
    const el = document.getElementById(key)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
    setActiveSection(key as ActiveSection)
    setSidebarOpen(false)
  }

  // ── Import ────────────────────────────────────────────────────────────────────
  async function handleImportSubmit() {
    if (!importFile) { setImportMessage('Choose an Excel file first.'); return }
    setImportLoading(true)
    setImportMessage('')
    const fd = new FormData()
    fd.append('file', importFile)
    const result = await apiUpload<{ message?: string; imported?: number }>('/users/import-users-excel/', fd)
    if (result.error || !result.data) {
      setImportMessage(result.error ?? 'Import failed')
    } else {
      setImportMessage(result.data.message ?? 'Import completed successfully')
      setImportFile(null)
      await loadAllData()
    }
    setImportLoading(false)
  }

  // ── User CRUD ─────────────────────────────────────────────────────────────────
  function openNewUser() {
    setEditingUser(null)
    setUserForm({ full_name: '', email: '', role: 'STUDENT', password: '' })
    setUserFormErrors({})
    setUserModalOpen(true)
  }

  function openEditUser(user: UserItem) {
    setEditingUser(user)
    setUserForm({ full_name: user.full_name, email: user.email, role: user.role, password: '' })
    setUserFormErrors({})
    setUserModalOpen(true)
  }

  function validateUserForm() {
    const errors: Record<string, string> = {}
    if (!userForm.full_name.trim()) errors.full_name = 'Name is required'
    if (!editingUser && !userForm.email.trim()) errors.email = 'Email is required'
    if (!editingUser && !userForm.password.trim()) errors.password = 'Password is required'
    if (!editingUser && userForm.password.length < 8) errors.password = 'Password must be at least 8 characters'
    setUserFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSaveUser() {
    if (!validateUserForm()) return
    setUserModalLoading(true)
    const payload = { full_name: userForm.full_name, role: userForm.role, ...(userForm.password ? { password: userForm.password } : {}) }
    let result
    if (editingUser) {
      result = await apiPatch<UserItem>(`/users/manage/${editingUser.id}/`, payload)
    } else {
      result = await apiPost<UserItem>('/users/manage/', { ...payload, email: userForm.email })
    }
    setUserModalLoading(false)
    if (result.error) {
      setUserFormErrors({ _form: result.error })
    } else {
      setUserModalOpen(false)
      await loadAllData()
    }
  }

  async function handleDeleteUser(id: number) {
    setDeleteLoading(true)
    await apiDelete(`/users/manage/${id}/`)
    setDeleteLoading(false)
    setDeleteTarget(null)
    await loadAllData()
  }

  async function handleToggleUserActive(user: UserItem) {
    await apiPatch<UserItem>(`/users/manage/${user.id}/`, { is_active: !(user.is_active ?? true) })
    await loadAllData()
  }

  // ── Subject CRUD ───────────────────────────────────────────────────────────────
  function openNewSubject() {
    setEditingSubject(null)
    setSubjectForm({ subject_code: '', subject_name: '', description: '', credits: '3' })
    setSubjectFormErrors({})
    setSubjectModalOpen(true)
  }

  function openEditSubject(sub: SubjectItem) {
    setEditingSubject(sub)
    setSubjectForm({ subject_code: sub.subject_code, subject_name: sub.subject_name, description: sub.description ?? '', credits: String(sub.credits) })
    setSubjectFormErrors({})
    setSubjectModalOpen(true)
  }

  function validateSubjectForm() {
    const errors: Record<string, string> = {}
    if (!subjectForm.subject_code.trim()) errors.subject_code = 'Subject code is required'
    if (!subjectForm.subject_name.trim()) errors.subject_name = 'Subject name is required'
    if (!subjectForm.credits || isNaN(Number(subjectForm.credits))) errors.credits = 'Valid credits required'
    setSubjectFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSaveSubject() {
    if (!validateSubjectForm()) return
    setSubjectModalLoading(true)
    const payload = { subject_code: subjectForm.subject_code, subject_name: subjectForm.subject_name, description: subjectForm.description, credits: Number(subjectForm.credits) }
    let result
    if (editingSubject) {
      result = await apiPatch<SubjectItem>(`/subjects/manage/${editingSubject.id}/`, payload)
    } else {
      result = await apiPost<SubjectItem>('/subjects/manage/', payload)
    }
    setSubjectModalLoading(false)
    if (result.error) {
      setSubjectFormErrors({ _form: result.error })
    } else {
      setSubjectModalOpen(false)
      await loadAllData()
    }
  }

  async function handleDeleteSubject(id: number) {
    setDeleteLoading(true)
    await apiDelete(`/subjects/manage/${id}/`)
    setDeleteLoading(false)
    setDeleteTarget(null)
    await loadAllData()
  }

  // ── Document CRUD ─────────────────────────────────────────────────────────────
  function openNewDocument() {
    setDocFile(null)
    setDocForm({ title: '', subject_id: '', file_type: 'LECTURE' })
    setDocFormErrors({})
    setDocModalOpen(true)
  }

  function validateDocForm() {
    const errors: Record<string, string> = {}
    if (!docForm.title.trim()) errors.title = 'Title is required'
    if (!docForm.subject_id) errors.subject_id = 'Select a subject'
    setDocFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSaveDocument() {
    if (!validateDocForm()) return
    setDocModalLoading(true)
    const fd = new FormData()
    fd.append('title', docForm.title)
    fd.append('subject', docForm.subject_id)
    fd.append('file_type', docForm.file_type)
    if (docFile) fd.append('file', docFile)
    const result = await apiUpload<DocumentItem>('/documents/uploads/', fd)
    setDocModalLoading(false)
    if (result.error) {
      setDocFormErrors({ _form: result.error })
    } else {
      setDocModalOpen(false)
      await loadAllData()
    }
  }

  async function handleDeleteDocument(id: number) {
    setDeleteLoading(true)
    await apiDelete(`/documents/uploads/${id}/`)
    setDeleteLoading(false)
    setDeleteTarget(null)
    await loadAllData()
  }

  // ── Membership: add member ─────────────────────────────────────────────────────
  function openAddMember(role: 'TEACHER' | 'STUDENT') {
    if (!selectedMembershipSubject) return
    setMemberRole(role)
    setMemberEmail('')
    setMemberErrors({})
    setMemberModalOpen(true)
  }

  function validateMemberForm() {
    const errors: Record<string, string> = {}
    if (!memberEmail.trim()) errors.email = 'Email is required'
    if (!/\S+@\S+\.\S+/.test(memberEmail)) errors.email = 'Enter a valid email'
    setMemberErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleAddMember() {
    if (!validateMemberForm()) return
    setMemberModalLoading(true)
    const result = await apiPost<{ message?: string }>(`/subjects/manage/${selectedMembershipSubject}/add-user/`, { email: memberEmail, role: memberRole })
    setMemberModalLoading(false)
    if (result.error) {
      setMemberErrors({ _form: result.error })
    } else {
      setMemberModalOpen(false)
      await loadAllData()
    }
  }

  async function handleRemoveEnrollment(enrollmentId: number) {
    setDeleteLoading(true)
    await apiDelete(`/subjects/enrollments/${enrollmentId}/`)
    setDeleteLoading(false)
    setDeleteTarget(null)
    await loadAllData()
  }

  async function handleRemoveTeacher(userId: number) {
    setDeleteLoading(true)
    await apiDelete(`/subjects/manage/${selectedMembershipSubject}/remove-user/?user_id=${userId}`)
    setDeleteLoading(false)
    setDeleteTarget(null)
    await loadAllData()
  }

  // ── Quiz CRUD ─────────────────────────────────────────────────────────────────
  function openNewQuiz() {
    if (!selectedQuizSubject) return
    setEditingQuiz(null)
    setQuizForm({ title: '', description: '', chapter: '' })
    setQuizFormErrors({})
    setQuizModalOpen(true)
  }

  function openEditQuiz(quiz: QuizItem) {
    setEditingQuiz(quiz)
    setQuizForm({ title: quiz.title, description: quiz.description ?? '', chapter: quiz.chapter ?? '' })
    setQuizFormErrors({})
    setQuizModalOpen(true)
  }

  function validateQuizForm() {
    const errors: Record<string, string> = {}
    if (!quizForm.title.trim()) errors.title = 'Title is required'
    setQuizFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSaveQuiz() {
    if (!validateQuizForm()) return
    setQuizModalLoading(true)
    const payload = { subject: selectedQuizSubject, title: quizForm.title, description: quizForm.description, chapter: quizForm.chapter, questions: editingQuiz?.questions ?? [] }
    let result
    if (editingQuiz) {
      result = await apiPatch<QuizItem>(`/chat/quizzes/${editingQuiz.id}/`, payload)
    } else {
      result = await apiPost<QuizItem>('/chat/quizzes/', payload)
    }
    setQuizModalLoading(false)
    if (result.error) {
      setQuizFormErrors({ _form: result.error })
    } else {
      setQuizModalOpen(false)
      await loadAllData()
    }
  }

  async function handleDeleteQuiz(id: number) {
    setDeleteLoading(true)
    await apiDelete(`/chat/quizzes/${id}/`)
    setDeleteLoading(false)
    setDeleteTarget(null)
    await loadAllData()
  }

  function handleLogout() {
    clearAuthSession()
    window.location.href = '/login'
  }

  // ── Confirm delete ────────────────────────────────────────────────────────────
  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    if (deleteTarget.type === 'user') await handleDeleteUser(deleteTarget.id)
    else if (deleteTarget.type === 'subject') await handleDeleteSubject(deleteTarget.id)
    else if (deleteTarget.type === 'document') await handleDeleteDocument(deleteTarget.id)
    else if (deleteTarget.type === 'quiz') await handleDeleteQuiz(deleteTarget.id)
    else if (deleteTarget.type === 'enrollment') await handleRemoveEnrollment(deleteTarget.id)
    setDeleteLoading(false)
    setDeleteTarget(null)
  }

  // ── Role badge ────────────────────────────────────────────────────────────────
  function roleBadge(role: string) {
    const map: Record<string, { variant: 'default' | 'success' | 'warning' | 'danger' | 'info'; label: string }> = {
      ADMIN: { variant: 'warning', label: 'Admin' },
      TEACHER: { variant: 'info', label: 'Teacher' },
      STUDENT: { variant: 'success', label: 'Student' },
    }
    const cfg = map[role] ?? { variant: 'default', label: role }
    return <Badge variant={cfg.variant}>{cfg.label}</Badge>
  }

  function statusBadge(active?: boolean) {
    return active
      ? <Badge variant="success">Active</Badge>
      : <Badge variant="danger">Inactive</Badge>
  }

  function enrollmentStatusBadge(status: string) {
    const map: Record<string, 'success' | 'warning' | 'danger'> = {
      ACTIVE: 'success', COMPLETED: 'info', DROPPED: 'danger',
    }
    return <Badge variant={map[status] ?? 'default'}>{status}</Badge>
  }

  const roleFilterOptions = [
    { value: 'ALL', label: 'All Roles' },
    { value: 'TEACHER', label: 'Teachers' },
    { value: 'STUDENT', label: 'Students' },
  ] as const

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.14),_transparent_30%),radial-gradient(circle_at_85%_10%,_rgba(99,102,241,0.11),_transparent_24%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.08),_transparent_28%)]" />
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),transparent_25%,transparent_75%,rgba(255,255,255,0.02))]" />

      {/* ── Sidebar ──────────────────────────────────────────────────────────── */}
      <aside
        className={[
          'fixed inset-y-4 left-4 z-40 hidden overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#08101f]/90 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-[width] duration-300 xl:flex',
          sidebarCollapsed ? 'w-[92px]' : 'w-[288px]',
        ].join(' ')}
      >
        <div className="flex h-full w-full flex-col gap-3 p-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-sm font-black text-[#050816]">CA</span>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-white/35">Course Assistant</p>
                  <p className="text-sm font-semibold text-white/90">Admin</p>
                </div>
              </div>
            )}
            {sidebarCollapsed && (
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-black text-[#050816]">CA</span>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          {/* Nav */}
          <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.href.slice(1)
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => { e.preventDefault(); scrollToSection(item.href.slice(1)) }}
                  className={[
                    'group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition',
                    sidebarCollapsed ? 'justify-center px-0' : 'justify-start',
                    isActive
                      ? 'border border-white/15 bg-white/[0.07] text-white'
                      : 'text-white/60 hover:bg-white/8 hover:text-white',
                  ].join(' ')}
                >
                  <span className={[
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition',
                    isActive ? 'border-white/20 bg-white/10 text-white' : 'border-white/10 bg-white/5 text-white/70 group-hover:border-white/15',
                  ].join(' ')}>
                    <Icon className="h-4 w-4" />
                  </span>
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </a>
              )
            })}
          </nav>

          {/* Footer */}
          {!sidebarCollapsed && (
            <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4 text-xs text-white/45 leading-relaxed">
              Full CRUD for Users, Subjects, Membership, Documents, and Quiz management.
            </div>
          )}
        </div>
      </aside>

      {/* ── Mobile sidebar overlay ─────────────────────────────────────────────── */}
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 z-30 bg-black/55 backdrop-blur-sm xl:hidden" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed inset-y-4 left-4 z-40 flex w-[288px] flex-col gap-3 overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#08101f]/95 p-4 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl xl:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-black text-[#050816]">CA</span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.35em] text-white/35">Course Assistant</p>
                  <p className="text-sm font-semibold text-white/90">Admin</p>
                </div>
              </div>
              <button type="button" onClick={() => setSidebarOpen(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = activeSection === item.href.slice(1)
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => { e.preventDefault(); scrollToSection(item.href.slice(1)) }}
                    className={[
                      'group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition',
                      isActive ? 'border border-white/15 bg-white/[0.07] text-white' : 'text-white/60 hover:bg-white/8 hover:text-white',
                    ].join(' ')}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/70">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{item.label}</span>
                  </a>
                )
              })}
            </nav>
          </aside>
        </>
      )}

      {/* ── Main content ──────────────────────────────────────────────────────── */}
      <main className="relative z-10 min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5" style={{ paddingLeft: sidebarCollapsed ? '92px' : '288px' }}>

          {/* ── Page header ─────────────────────────────────────────────────── */}
          <header className="flex flex-col gap-4 rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.34em] text-white/35">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Admin Dashboard
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Command Center</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">
                Manage users, subjects, enrollments, documents, and quizzes from one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setSidebarOpen((s) => !s)} className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10 xl:hidden">
                <Menu className="mr-2 h-4 w-4" />
                Menu
              </button>
              <button type="button" onClick={() => { void loadAllData() }} className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10">
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </button>
              <button type="button" onClick={() => setImportOpen(true)} className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10">
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Import Users
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-red-400/20 bg-red-400/10 px-4 text-sm font-medium text-red-300 transition hover:bg-red-400/20"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </button>
            </div>
          </header>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: OVERVIEW                                                     */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="overview">
            <div
              onClick={() => toggleSection('overview')}
              className="mb-3 flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 backdrop-blur-xl transition hover:bg-white/[0.05]"
            >
              <div>
                <h2 className="text-lg font-semibold text-white">Overview</h2>
                <p className="mt-0.5 text-sm text-white/55">Quick stats and system health at a glance.</p>
              </div>
              <span className={['rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.25em] transition', expandedSections.overview ? 'bg-white text-[#050816] border-white' : 'text-white/45'].join(' ')}>
                {expandedSections.overview ? 'Hide' : 'Show'}
              </span>
            </div>

            {expandedSections.overview && (
              <div className="space-y-5">
                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                  <StatCard label="Users" value={stats.users} icon={UserRound} />
                  <StatCard label="Teachers" value={stats.teachers} icon={School} />
                  <StatCard label="Students" value={stats.students} icon={UsersRoundIcon} />
                  <StatCard label="Subjects" value={stats.subjects} icon={BookOpen} />
                  <StatCard label="Documents" value={stats.documents} icon={FileText} />
                </div>

                {/* Panels */}
                <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
                  <Panel title="Recent Activity" description="Latest backend events and content changes.">
                    <div className="space-y-3">
                      {activityItems.map((item) => (
                        <CompactRow key={`${item.title}-${item.meta}`} title={item.title} meta={item.meta} />
                      ))}
                      {activityItems.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-white/50">
                          No activity yet.
                        </div>
                      )}
                    </div>
                  </Panel>

                  <Panel title="System Status" description="Health signals from all data sources.">
                    <div className="grid gap-3">
                      <StatusRow
                        title="Backend sync"
                        status={syncNotes.some((n) => n.includes(':')) ? 'Needs attention' : 'Healthy'}
                        description="Dashboard data is loading from live endpoints with fallbacks when needed."
                        tone={syncNotes.some((n) => n.includes(':')) ? 'warning' : 'success'}
                      />
                      <StatusRow title="Import workflow" status="Ready" tone="success" description="Excel upload is available as a modal action." />
                      <StatusRow title="Content coverage" status={`${stats.subjects} subjects`} tone="info" description="Subject and document counts are summarized in the stats above." />
                      <StatusRow title="Quiz readiness" status={`${quizzes.length} quizzes`} tone="info" description="Quizzes are scoped to subjects — select a subject first." />
                    </div>
                  </Panel>
                </div>
              </div>
            )}
          </section>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: USERS                                                       */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="users" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
            <SectionHeader
              title="User Management"
              description="Create, view, update, and delete user accounts. Import users via Excel."
              action={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="inline-flex h-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10"
                  >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Import
                  </button>
                  <button
                    type="button"
                    onClick={openNewUser}
                    className="inline-flex h-10 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add User
                  </button>
                </div>
              }
            />

            {/* Filters */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <SearchBar value={userSearch} onChange={setUserSearch} placeholder="Search by name or email..." />
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 p-1">
                {roleFilterOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRoleFilter(opt.value as typeof roleFilter)}
                    className={['inline-flex h-9 items-center justify-center rounded-xl px-4 text-sm font-medium transition', roleFilter === opt.value ? 'bg-white text-[#050816]' : 'text-white/60 hover:bg-white/8 hover:text-white'].join(' ')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <TableContainer>
              <TableHeader>
                <tr>
                  <th className="px-4 py-3 font-medium"><Shield className="inline h-3.5 w-3.5 mr-1" />Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.full_name || '—'}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{roleBadge(user.role)}</TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(user)}
                        className="inline-flex items-center gap-1.5 transition hover:opacity-80"
                      >
                        {statusBadge(user.is_active)}
                      </button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditUser(user)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {user.role !== 'ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ type: 'user', id: user.id, label: user.full_name || user.email })}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-300 transition hover:bg-red-400/20"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableEmpty colSpan={5} message="No users found." />
                )}
              </TableBody>
            </TableContainer>
          </section>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: SUBJECTS                                                    */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="subjects" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
            <SectionHeader
              title="Subject Management"
              description="Create and manage academic subjects. Each subject can have teachers and enrolled students."
              action={
                <button
                  type="button"
                  onClick={openNewSubject}
                  className="inline-flex h-10 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Subject
                </button>
              }
            />

            <div className="mb-4">
              <SearchBar value={subjectSearch} onChange={setSubjectSearch} placeholder="Search subjects by name or code..." />
            </div>

            <TableContainer>
              <TableHeader>
                <tr>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Credits</th>
                  <th className="px-4 py-3 font-medium">Students</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredSubjects.length > 0 ? filteredSubjects.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-mono font-medium">{sub.subject_code}</TableCell>
                    <TableCell>{sub.subject_name}</TableCell>
                    <TableCell>{sub.credits}</TableCell>
                    <TableCell>{sub.active_students_count ?? 0}</TableCell>
                    <TableCell>{statusBadge(sub.is_active)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSubject(sub)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'subject', id: sub.id, label: `${sub.subject_code} — ${sub.subject_name}` })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-300 transition hover:bg-red-400/20"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableEmpty colSpan={6} message="No subjects found." />
                )}
              </TableBody>
            </TableContainer>
          </section>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: MEMBERSHIP                                                  */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="membership" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
            <SectionHeader
              title="Membership Management"
              description="Select a subject, then add or remove teachers and students enrolled in it."
            />

            {/* Subject selector */}
            <div className="mb-5">
              <label className="mb-1.5 block text-sm font-medium text-white/75">
                Select Subject <span className="text-red-400">*</span>
              </label>
              <select
                value={selectedMembershipSubject ?? ''}
                onChange={(e) => setSelectedMembershipSubject(e.target.value ? Number(e.target.value) : null)}
                className="w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none focus:border-white/25 sm:max-w-sm"
              >
                <option value="">— Select a subject —</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>
                ))}
              </select>
            </div>

            {!selectedMembershipSubject ? (
              <EmptyState message="Select a subject above to manage its teachers and students." icon={BookUser} />
            ) : (
              <div className="space-y-6">
                {/* Teachers */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white flex items-center gap-2">
                      <Shield className="h-4 w-4 text-sky-400" />
                      Teachers
                    </h3>
                    <button
                      type="button"
                      onClick={() => openAddMember('TEACHER')}
                      className="inline-flex h-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10"
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      Add Teacher
                    </button>
                  </div>
                  {subjectTeachers.length > 0 ? (
                    <TableContainer>
                      <TableHeader>
                        <tr>
                          <th className="px-4 py-3 font-medium">Name</th>
                          <th className="px-4 py-3 font-medium">Email</th>
                          <th className="px-4 py-3 font-medium">Role</th>
                          <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                      </TableHeader>
                      <TableBody>
                        {subjectTeachers.map((t) => (
                          <TableRow key={t.id}>
                            <TableCell className="font-medium">{t.full_name || '—'}</TableCell>
                            <TableCell>{t.email}</TableCell>
                            <TableCell>{roleBadge('TEACHER')}</TableCell>
                            <TableCell className="text-right">
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ type: 'user', id: t.id, label: t.full_name || t.email })}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-300 transition hover:bg-red-400/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </TableContainer>
                  ) : (
                    <EmptyState message="No teachers assigned to this subject yet." icon={Shield} />
                  )}
                </div>

                {/* Students */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white flex items-center gap-2">
                      <GraduationCapIcon className="h-4 w-4 text-emerald-400" />
                      Enrolled Students
                    </h3>
                    <div className="flex items-center gap-2">
                      <SearchBar value={enrollmentSearch} onChange={setEnrollmentSearch} placeholder="Search students..." />
                      <button
                        type="button"
                        onClick={() => openAddMember('STUDENT')}
                        className="inline-flex h-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10"
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Add Student
                      </button>
                    </div>
                  </div>
                  {filteredEnrollments.length > 0 ? (
                    <TableContainer>
                      <TableHeader>
                        <tr>
                          <th className="px-4 py-3 font-medium">Student Name</th>
                          <th className="px-4 py-3 font-medium">Email</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Grade</th>
                          <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                      </TableHeader>
                      <TableBody>
                        {filteredEnrollments.map((e) => (
                          <TableRow key={e.id}>
                            <TableCell className="font-medium">{e.student_name || '—'}</TableCell>
                            <TableCell>{e.student_email || '—'}</TableCell>
                            <TableCell>{enrollmentStatusBadge(e.status)}</TableCell>
                            <TableCell>{e.grade != null ? `${e.grade}` : '—'}</TableCell>
                            <TableCell className="text-right">
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ type: 'enrollment', id: e.id, label: e.student_email || `Enrollment #${e.id}` })}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-300 transition hover:bg-red-400/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </TableContainer>
                  ) : (
                    <EmptyState message="No students enrolled in this subject yet." icon={GraduationCapIcon} />
                  )}
                </div>
              </div>
            )}
          </section>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: DOCUMENTS                                                   */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="documents" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
            <SectionHeader
              title="Document Management"
              description="Upload and manage PDF, DOCX, and TXT files for each subject."
              action={
                <button
                  type="button"
                  onClick={openNewDocument}
                  className="inline-flex h-10 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90"
                >
                  <FileUp className="mr-2 h-4 w-4" />
                  Upload Document
                </button>
              }
            />

            <div className="mb-4">
              <SearchBar value={docSearch} onChange={setDocSearch} placeholder="Search documents by title or subject..." />
            </div>

            <TableContainer>
              <TableHeader>
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Uploaded</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredDocuments.length > 0 ? filteredDocuments.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4 text-white/40 shrink-0" />
                      {doc.title}
                    </TableCell>
                    <TableCell>{doc.subject_name ?? `Subject #${doc.subject}`}</TableCell>
                    <TableCell><Badge>{doc.file_type ?? 'FILE'}</Badge></TableCell>
                    <TableCell>{formatDate(doc.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {doc.file && (
                          <a
                            href={doc.file}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
                            title="Download"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'document', id: doc.id, label: doc.title })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-300 transition hover:bg-red-400/20"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableEmpty colSpan={5} message="No documents found." />
                )}
              </TableBody>
            </TableContainer>
          </section>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: QUIZ                                                         */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="quiz" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
            <SectionHeader
              title="Quiz Management"
              description="Create and manage quizzes for each subject. You must select a subject before creating a quiz."
              action={
                <button
                  type="button"
                  onClick={openNewQuiz}
                  disabled={!selectedQuizSubject}
                  className="inline-flex h-10 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Quiz
                </button>
              }
            />

            {/* Subject filter */}
            <div className="mb-4">
              <label className="mb-1.5 block text-sm font-medium text-white/75">
                Filter by Subject <span className="text-red-400">*</span>
              </label>
              <select
                value={selectedQuizSubject ?? ''}
                onChange={(e) => setSelectedQuizSubject(e.target.value ? Number(e.target.value) : null)}
                className="w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none focus:border-white/25 sm:max-w-sm"
              >
                <option value="">— Select a subject —</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>
                ))}
              </select>
              {!selectedQuizSubject && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Select a subject above to create or manage quizzes.
                </p>
              )}
            </div>

            <div className="mb-4">
              <SearchBar value={quizSearch} onChange={setQuizSearch} placeholder="Search quizzes by title..." />
            </div>

            <TableContainer>
              <TableHeader>
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Chapter</th>
                  <th className="px-4 py-3 font-medium">Questions</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredQuizzes.length > 0 ? filteredQuizzes.map((quiz) => (
                  <TableRow key={quiz.id}>
                    <TableCell className="font-medium">{quiz.title}</TableCell>
                    <TableCell>{quiz.subject_name ?? `Subject #${quiz.subject}`}</TableCell>
                    <TableCell>{quiz.chapter ? `Ch. ${quiz.chapter}` : '—'}</TableCell>
                    <TableCell>
                      <Badge variant="info">{quiz.question_count ?? 0} Q</Badge>
                    </TableCell>
                    <TableCell>{formatDate(quiz.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditQuiz(quiz)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'quiz', id: quiz.id, label: quiz.title })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10 text-red-300 transition hover:bg-red-400/20"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableEmpty colSpan={6} message={selectedQuizSubject ? 'No quizzes found for this subject.' : 'Select a subject to view quizzes.'} />
                )}
              </TableBody>
            </TableContainer>
          </section>

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* SECTION: SETTINGS                                                     */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          <section id="settings" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.16)] backdrop-blur-xl sm:p-6">
            <SectionHeader title="Settings" description="System configuration and preferences." />
            <div className="space-y-4 text-sm text-white/55">
              <p>Admin dashboard configuration and preference settings will appear here.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <h4 className="font-medium text-white/80 mb-2 flex items-center gap-2"><Shield className="h-4 w-4" /> Security</h4>
                  <p>Role-based access control is enforced. Admin actions require ADMIN role.</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <h4 className="font-medium text-white/80 mb-2 flex items-center gap-2"><RefreshCw className="h-4 w-4" /> Data Sync</h4>
                  <p>All data is fetched from Django REST API endpoints with graceful fallbacks.</p>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODALS                                                                   */}
      {/* ══════════════════════════════════════════════════════════════════════ */}

      {/* ── Import Modal ──────────────────────────────────────────────────────── */}
      <ImportModal
        open={importOpen}
        importLoading={importLoading}
        importMessage={importMessage}
        onClose={() => { setImportOpen(false); setImportFile(null); setImportMessage('') }}
        onSubmit={handleImportSubmit}
        onFileChange={setImportFile}
        accept=".xlsx"
      />

      {/* ── User Form Modal ───────────────────────────────────────────────────── */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">{editingUser ? 'Edit User' : 'Add User'}</h2>
              <button type="button" onClick={() => setUserModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {userFormErrors._form && (
                <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">{userFormErrors._form}</p>
              )}
              <InputField label="Full Name" value={userForm.full_name} onChange={(v) => setUserForm((f) => ({ ...f, full_name: v }))} placeholder="Nguyen Van A" required error={userFormErrors.full_name} />
              {!editingUser && (
                <>
                  <InputField label="Email" type="email" value={userForm.email} onChange={(v) => setUserForm((f) => ({ ...f, email: v }))} placeholder="user@example.com" required error={userFormErrors.email} />
                  <InputField label="Password" type="password" value={userForm.password} onChange={(v) => setUserForm((f) => ({ ...f, password: v }))} placeholder={editingUser ? 'Leave blank to keep current' : 'Min 8 characters'} required={!editingUser} error={userFormErrors.password} />
                </>
              )}
              <InputField
                label="Role"
                value={userForm.role}
                onChange={(v) => setUserForm((f) => ({ ...f, role: v }))}
                options={[
                  { value: 'STUDENT', label: 'Student' },
                  { value: 'TEACHER', label: 'Teacher' },
                ]}
              />
              <FormActions loading={userModalLoading} onCancel={() => setUserModalOpen(false)} submitLabel={editingUser ? 'Update' : 'Create'} />
            </div>
          </div>
        </div>
      )}

      {/* ── Subject Form Modal ────────────────────────────────────────────────── */}
      {subjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">{editingSubject ? 'Edit Subject' : 'Add Subject'}</h2>
              <button type="button" onClick={() => setSubjectModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {subjectFormErrors._form && (
                <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">{subjectFormErrors._form}</p>
              )}
              <InputField label="Subject Code" value={subjectForm.subject_code} onChange={(v) => setSubjectForm((f) => ({ ...f, subject_code: v }))} placeholder="CS101" required error={subjectFormErrors.subject_code} />
              <InputField label="Subject Name" value={subjectForm.subject_name} onChange={(v) => setSubjectForm((f) => ({ ...f, subject_name: v }))} placeholder="Introduction to Computer Science" required error={subjectFormErrors.subject_name} />
              <InputField label="Description" value={subjectForm.description} onChange={(v) => setSubjectForm((f) => ({ ...f, description: v }))} placeholder="Optional description..." />
              <InputField label="Credits" value={subjectForm.credits} onChange={(v) => setSubjectForm((f) => ({ ...f, credits: v }))} placeholder="3" required error={subjectFormErrors.credits} />
              <FormActions loading={subjectModalLoading} onCancel={() => setSubjectModalOpen(false)} submitLabel={editingSubject ? 'Update' : 'Create'} />
            </div>
          </div>
        </div>
      )}

      {/* ── Document Form Modal ────────────────────────────────────────────────── */}
      {docModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Upload Document</h2>
              <button type="button" onClick={() => setDocModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {docFormErrors._form && (
                <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">{docFormErrors._form}</p>
              )}
              <InputField label="Title" value={docForm.title} onChange={(v) => setDocForm((f) => ({ ...f, title: v }))} placeholder="Chapter 1 Slides" required error={docFormErrors.title} />
              <InputField
                label="Subject"
                value={docForm.subject_id}
                onChange={(v) => setDocForm((f) => ({ ...f, subject_id: v }))}
                options={subjects.map((s) => ({ value: String(s.id), label: `${s.subject_code} — ${s.subject_name}` }))}
                required
                error={docFormErrors.subject_id}
              />
              <InputField
                label="Document Type"
                value={docForm.file_type}
                onChange={(v) => setDocForm((f) => ({ ...f, file_type: v }))}
                options={[
                  { value: 'LECTURE', label: 'Lecture' },
                  { value: 'REFERENCE', label: 'Reference' },
                  { value: 'HOMEWORK', label: 'Homework' },
                  { value: 'EXAM', label: 'Exam' },
                ]}
              />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-white/75">
                  File <span className="text-red-400">*</span>
                </label>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white file:mr-4 file:cursor-pointer file:rounded-xl file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#050816] outline-none placeholder:text-white/25 focus:border-white/25"
                />
                <p className="text-xs text-white/40">Supports PDF, DOCX, DOC, and TXT files.</p>
              </div>
              <FormActions loading={docModalLoading} onCancel={() => setDocModalOpen(false)} submitLabel="Upload" />
            </div>
          </div>
        </div>
      )}

      {/* ── Add Member Modal ──────────────────────────────────────────────────── */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Add {memberRole === 'TEACHER' ? 'Teacher' : 'Student'}</h2>
              <button type="button" onClick={() => setMemberModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {memberErrors._form && (
                <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">{memberErrors._form}</p>
              )}
              <InputField
                label="Role"
                value={memberRole}
                onChange={(v) => setMemberRole(v as 'TEACHER' | 'STUDENT')}
                options={[
                  { value: 'STUDENT', label: 'Student' },
                  { value: 'TEACHER', label: 'Teacher' },
                ]}
              />
              <InputField
                label="User Email"
                type="email"
                value={memberEmail}
                onChange={setMemberEmail}
                placeholder="user@example.com"
                required
                error={memberErrors.email}
              />
              <FormActions loading={memberModalLoading} onCancel={() => setMemberModalOpen(false)} submitLabel="Add" />
            </div>
          </div>
        </div>
      )}

      {/* ── Quiz Form Modal ──────────────────────────────────────────────────── */}
      {quizModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">{editingQuiz ? 'Edit Quiz' : 'Add Quiz'}</h2>
              <button type="button" onClick={() => setQuizModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {quizFormErrors._form && (
                <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">{quizFormErrors._form}</p>
              )}
              <InputField label="Quiz Title" value={quizForm.title} onChange={(v) => setQuizForm((f) => ({ ...f, title: v }))} placeholder="Quiz - Chapter 1" required error={quizFormErrors.title} />
              <InputField label="Description" value={quizForm.description} onChange={(v) => setQuizForm((f) => ({ ...f, description: v }))} placeholder="Optional description..." />
              <InputField label="Chapter" value={quizForm.chapter} onChange={(v) => setQuizForm((f) => ({ ...f, chapter: v }))} placeholder="1" />
              <FormActions loading={quizModalLoading} onCancel={() => setQuizModalOpen(false)} submitLabel={editingQuiz ? 'Update' : 'Create'} />
            </div>
          </div>
        </div>
      )}

      {/* ── Confirm Delete Dialog ────────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.type ?? ''}`}
        message={`Are you sure you want to delete "${deleteTarget?.label}"? This action cannot be undone.`}
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

    </div>
  )
}
