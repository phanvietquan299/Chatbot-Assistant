import { apiDelete, apiGet, apiPatch, apiPost, apiUpload, type ApiResult, unwrapList } from '../lib/dashboardApi'

type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT'

type ListOrPaginated<T> = T[] | { results: T[] }

interface PaginationQuery {
  page?: number
  limit?: number
}

interface SubjectFilterQuery extends PaginationQuery {
  school_year?: string
  academic_year?: string
  semester?: string
  lifecycle_status?: 'NOT_STARTED' | 'ONGOING' | 'ENDED'
}

interface DocumentFilterQuery {
  subjectId?: number
  schoolYear?: string
  semester?: string
}

function buildPaginationQuery(params?: PaginationQuery) {
  if (!params) return ''
  const query = new URLSearchParams()
  if (params.page && params.page > 0) query.set('page', String(params.page))
  if (params.limit && params.limit > 0) query.set('limit', String(params.limit))
  const queryString = query.toString()
  return queryString ? `?${queryString}` : ''
}

function normalizeListResult<T>(result: ApiResult<ListOrPaginated<T>>): ApiResult<T[]> {
  return {
    ...result,
    data: unwrapList(result.data ?? null),
  }
}

function inferProviderFromModel(model: string): 'contextual' | 'openai' | 'gemini' | 'groq' | 'ollama' {
  const normalized = model.trim().toLowerCase()
  if (normalized.startsWith('openai/gpt-oss-')) return 'groq'
  if (normalized.includes('gemini')) return 'gemini'
  if (normalized.includes('gpt') || normalized.includes('o1') || normalized.includes('o3') || normalized.includes('o4')) return 'openai'
  if (
    normalized.includes('groq')
    || normalized.includes('llama-3.1-8b-instant')
    || normalized.includes('llama-3.3-70b-versatile')
    || normalized.includes('mixtral-8x7b-32768')
  ) {
    return 'groq'
  }
  if (normalized.includes('llama') || normalized.includes('mistral') || normalized.includes('qwen')) return 'ollama'
  return 'contextual'
}

export interface UserItem {
  id: number
  email: string
  role: UserRole
  full_name: string
  phone?: string
  bio?: string
  is_active?: boolean
}

export interface CreateUserPayload {
  email: string
  full_name: string
  role: UserRole
  password?: string
  phone?: string
  bio?: string
  is_active?: boolean
}

export interface UpdateUserPayload extends Partial<CreateUserPayload> {
  email?: string
  full_name?: string
  role?: UserRole
}

export interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits?: number
  semester?: string | number
  school_year?: string
  academic_year?: string
  start_date?: string | null
  end_date?: string | null
  lifecycle_status?: 'NOT_STARTED' | 'ONGOING' | 'ENDED'
  status?: 'OPEN' | 'CLOSE'
  is_active?: boolean
  teachers?: number[]
  teachers_detail?: Array<{ id: number; email: string; full_name: string; role: UserRole }>
  assigned_teachers_count?: number
  active_students_count?: number
}

export interface CreateSubjectPayload {
  subject_code: string
  subject_name: string
  credits?: number
  semester?: string | number
  school_year?: string
  academic_year?: string
  start_date?: string | null
  end_date?: string | null
  status?: 'OPEN' | 'CLOSE'
  is_active?: boolean
  teachers?: number[]
}

export interface DocumentItem {
  id: number
  subject: number
  title: string
  file_type: string
  created_at: string
}

export interface TeacherEnrollmentItem {
  id: number
  subject: number
  subject_name?: string
  student: number
  student_name?: string
  student_email?: string
  status?: string
  grade?: number | null
  enrolled_date?: string
}

export interface TeacherQuizItem {
  id: number
  subject: number
  title: string
  description?: string | null
  question_count?: number
  created_at: string
  has_attempted?: boolean
}

export interface QuizAttemptDetail {
  id: number
  attempt_id?: number
  quiz: number
  student: number
  student_email: string
  score: number
  max_score?: number
  percentage?: number
  correct_count?: number
  total_questions: number
  submitted_at: string
}

export interface AiConfig {
  id: number
  provider: 'contextual' | 'openai' | 'gemini' | 'groq' | 'ollama'
  model: string
  temperature: number
  max_tokens: number
  is_active: boolean
  updated_at: string
}

export interface SystemLogItem {
  id: number | string
  user_email: string
  action: string
  description: string
  created_at: string
}

export type ActivityLogItem = SystemLogItem

export interface DockerServiceStatus {
  name: string
  state: string
  status: string
  healthy: boolean
}

export interface MonitoringOverview {
  docker_services: DockerServiceStatus[]
  documents?: {
    total?: number
    active?: number
  }
}

export interface GlobalChatHistoryItem {
  session_id: number
  user_email: string | null
  subject_code: string | null
  title: string
  message_count: number
  updated_at: string
}

export interface GlobalQuizResultItem {
  attempt_id: number
  student_email: string
  quiz_title: string
  subject_code: string
  score: number
  total_questions: number
  submitted_at: string
}

export interface ImportUsersResponse {
  message: string
  imported: number
  skipped?: string[]
  errors?: string[]
  users?: UserItem[]
}

export interface ImportSubjectsResponse {
  message: string
  imported?: {
    subjects?: number
    teachers?: number
    students?: number
    enrollments?: number
  }
  errors?: string[]
}

// User & Subjects
export async function getAllUsers(params?: PaginationQuery) {
  const result = await apiGet<ListOrPaginated<UserItem>>(`/users/manage/${buildPaginationQuery(params)}`)
  return normalizeListResult(result)
}

export async function createUser(payload: CreateUserPayload) {
  return apiPost<UserItem>('/users/manage/', payload)
}

export async function updateUser(userId: number, payload: UpdateUserPayload) {
  return apiPatch<UserItem>(`/users/manage/${userId}/`, payload)
}

export async function deleteUser(userId: number) {
  return apiDelete<null>(`/users/manage/${userId}/`)
}

export async function getAllSubjects(params?: SubjectFilterQuery) {
  const query = new URLSearchParams()
  if (params?.page && params.page > 0) query.set('page', String(params.page))
  if (params?.limit && params.limit > 0) query.set('limit', String(params.limit))
  const schoolYear = params?.school_year ?? params?.academic_year
  if (schoolYear) query.set('school_year', schoolYear)
  if (params?.semester) query.set('semester', String(params.semester))
  if (params?.lifecycle_status) query.set('lifecycle_status', params.lifecycle_status)
  const queryString = query.toString()
  const result = await apiGet<ListOrPaginated<SubjectItem>>(`/subjects/manage/${queryString ? `?${queryString}` : ''}`)
  const normalized = normalizeListResult(result)
  return {
    ...normalized,
    data: (normalized.data ?? []).map((subject) => ({
      ...subject,
      school_year: subject.school_year ?? subject.academic_year,
      academic_year: subject.academic_year ?? subject.school_year,
    })),
  }
}

export async function createSubject(payload: CreateSubjectPayload) {
  return apiPost<SubjectItem>('/subjects/manage/', {
    ...payload,
    academic_year: payload.school_year ?? payload.academic_year,
  })
}

export async function updateSubject(subjectId: number, payload: Partial<CreateSubjectPayload>) {
  return apiPatch<SubjectItem>(`/subjects/manage/${subjectId}/`, {
    ...payload,
    academic_year: payload.school_year ?? payload.academic_year,
  })
}

export async function deleteSubject(subjectId: number) {
  return apiDelete<null>(`/subjects/manage/${subjectId}/`)
}

export async function getDocuments(subjectId?: string) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  const result = await apiGet<ListOrPaginated<DocumentItem>>(`/documents/uploads/${query}`)
  return normalizeListResult(result)
}

export async function getTeacherQuizzes(subjectId?: string | number) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  const result = await apiGet<ListOrPaginated<TeacherQuizItem>>(`/chat/quizzes/${query}`)
  return normalizeListResult(result)
}

export async function getQuizAttempts(quizId: number) {
  const result = await apiGet<{
    attempts?: QuizAttemptDetail[]
  }>(`/chat/quizzes/${quizId}/attempts-summary/`)

  return {
    ...result,
    data: result.data?.attempts ?? [],
  }
}

export async function getStudentTracking(subjectId?: string | number) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  const result = await apiGet<ListOrPaginated<TeacherEnrollmentItem>>(`/subjects/enrollments/${query}`)
  return normalizeListResult(result)
}

export async function assignTeacherToSubject(subjectId: number, teacherId: number) {
  const subjectResult = await apiGet<SubjectItem>(`/subjects/manage/${subjectId}/`)
  const existingTeachers = subjectResult.data?.teachers ?? []
  const teachers = Array.from(new Set([...existingTeachers, teacherId]))
  return apiPatch<SubjectItem>(`/subjects/manage/${subjectId}/`, { teachers })
}

export async function assignTeachersToSubject(subjectId: number, teacherIds: number[]) {
  const teachers = Array.from(new Set(teacherIds))
  return apiPatch<SubjectItem>(`/subjects/manage/${subjectId}/`, { teachers })
}

export async function assignStudentToSubject(subjectId: number, studentEmail: string) {
  return apiPost<{ message?: string }>(`/subjects/manage/${subjectId}/add-user/`, {
    email: studentEmail.trim().toLowerCase(),
    role: 'STUDENT',
    status: 'ACTIVE',
  })
}

export async function removeStudentFromSubject(subjectId: number, studentId: number) {
  const query = new URLSearchParams({ student_id: String(studentId) }).toString()
  return apiDelete<{ message?: string }>(`/subjects/manage/${subjectId}/remove-user/?${query}`)
}

export async function importExcel(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return apiUpload<ImportUsersResponse>('/users/import-users-excel/', formData)
}

export async function importSubjectsExcel(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return apiUpload<ImportSubjectsResponse>('/subjects/manage/import-excel/', formData)
}

export async function getAllSystemDocuments(filters?: DocumentFilterQuery) {
  const query = new URLSearchParams()
  if (filters?.subjectId) query.set('subject_id', String(filters.subjectId))
  if (filters?.schoolYear) query.set('school_year', filters.schoolYear)
  if (filters?.semester) query.set('semester', filters.semester)
  const queryString = query.toString()
  const querySuffix = queryString ? `?${queryString}` : ''
  const result = await apiGet<ListOrPaginated<DocumentItem>>(`/documents/uploads/${querySuffix}`)
  return normalizeListResult(result)
}

export async function deleteSystemDocument(documentId: number) {
  return apiDelete<null>(`/documents/uploads/${documentId}/`)
}

export async function uploadDocument(formData: FormData) {
  return apiUpload<DocumentItem>('/documents/uploads/', formData)
}

// AI & System
export async function getAIConfig() {
  return apiGet<AiConfig>('/chat/admin/ai-config/')
}

export async function updateAIConfig(model: string, temp: number, tokens: number) {
  return apiPatch<AiConfig>('/chat/admin/ai-config/', {
    model: model.trim(),
    temperature: temp,
    max_tokens: tokens,
    provider: inferProviderFromModel(model),
    is_active: true,
  })
}

export async function updateAiConfig(payload: {
  provider?: AiConfig['provider']
  model: string
  temperature: number
  max_tokens: number
  is_active?: boolean
}) {
  return apiPatch<AiConfig>('/chat/admin/ai-config/', {
    provider: payload.provider ?? inferProviderFromModel(payload.model),
    model: payload.model,
    temperature: payload.temperature,
    max_tokens: payload.max_tokens,
    is_active: payload.is_active ?? true,
  })
}

export async function getSystemLogs(limit = 50) {
  const result = await apiGet<ListOrPaginated<SystemLogItem>>(`/activity-logs/?limit=${limit}`)
  return normalizeListResult(result)
}

export async function getActivityLogs(limit = 50) {
  const result = await getSystemLogs(limit)
  return {
    ...result,
    data: { results: result.data ?? [] },
  }
}

export async function getDockerStatus() {
  const result = await apiGet<MonitoringOverview>('/activity-logs/monitoring/')
  return {
    ...result,
    data: result.data?.docker_services ?? [],
  }
}

export async function getMonitoringOverview() {
  return apiGet<MonitoringOverview>('/activity-logs/monitoring/')
}

// Data Hub
export async function getGlobalChatHistory(limit = 100) {
  const result = await apiGet<ListOrPaginated<GlobalChatHistoryItem>>(`/chat/admin/chat-history/?limit=${limit}`)
  return normalizeListResult(result)
}

export async function getGlobalQuizResults(limit = 200) {
  const result = await apiGet<ListOrPaginated<GlobalQuizResultItem>>(`/chat/admin/quiz-results/?limit=${limit}`)
  return normalizeListResult(result)
}

// Backward-compatible aliases for existing modules
export const getUsers = getAllUsers
export const getSubjects = getAllSubjects
export const getAiConfig = getAIConfig
export const getAdminChatHistory = getGlobalChatHistory
export const getAdminQuizResults = getGlobalQuizResults
