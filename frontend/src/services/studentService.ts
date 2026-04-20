import { getAuthRole } from '../shared/lib/auth'
import { apiGet, apiPost } from '../lib/dashboardApi'
import type { ApiResult } from '../lib/dashboardApi'

export interface StudentSubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits?: number
}

interface StudentEnrollmentSubjectItem {
  subject: number
  subject_name?: string
  subject_code?: string
  credits?: number
}

export interface StudentChatSession {
  id: number
  subject: number | null
  title: string
  created_at: string
  updated_at?: string
  message_count?: number
  last_message_at?: string | null
}

export interface StudentChatSource {
  document_title?: string
  page_number?: number | string
  line_number?: number
  title?: string
  source_type?: string
}

export interface StudentChatMessage {
  id: number | string
  session: number
  sender: 'USER' | 'BOT'
  content: string
  created_at: string
  metadata?: {
    sources?: StudentChatSource[]
    [key: string]: unknown
  } | null
}

export interface StudentQuizItem {
  id: number
  subject: number
  subject_name?: string
  title: string
  description?: string | null
  chapter?: string
  question_count?: number
  has_attempted?: boolean
  is_generated?: boolean
  source_session?: number | null
  created_by?: number | null
  questions?: Array<{
    question?: string
    options?: string[]
    correct_option?: string
  }>
  created_at: string
}

export interface StudentQuizSubmitResult {
  attempt_id?: number
  score?: number
  max_score?: number
  percentage?: number
  correct_count?: number
  total_questions?: number
  [key: string]: unknown
}

export interface StudentAcademicItem {
  id: number
  subject: number
  title: string
  exam_type?: string
  exam_date?: string
  start_time?: string
  end_time?: string
  room?: string
}

export function shouldUseAcademicApi(message: string) {
  const normalized = message.toLowerCase()
  return /(l[iị]ch\s*thi|l[iị]ch\s*h[oọ]c|exam\s*schedule|class\s*schedule)/i.test(normalized)
}

export async function getStudentSubjects(): Promise<ApiResult<StudentSubjectItem[]>> {
  const result = await apiGet<StudentEnrollmentSubjectItem[]>('/subjects/enrollments/')

  if (!result.data) {
    return result as unknown as ApiResult<StudentSubjectItem[]>
  }

  const seen = new Set<number>()
  const mapped: StudentSubjectItem[] = []

  for (const enrollment of result.data) {
    if (seen.has(enrollment.subject)) {
      continue
    }

    seen.add(enrollment.subject)
    mapped.push({
      id: enrollment.subject,
      subject_code: enrollment.subject_code ?? '',
      subject_name: enrollment.subject_name ?? '',
      credits: enrollment.credits,
    })
  }

  return { ...result, data: mapped }
}

export async function getStudentSessions(subjectId?: number | null) {
  const result = await apiGet<StudentChatSession[]>('/chat/sessions/')

  if (!result.data) {
    return result
  }

  if (!subjectId) {
    return result
  }

  return {
    ...result,
    data: result.data.filter((session) => session.subject === subjectId),
  }
}

export async function getStudentMessages(sessionId: number) {
  return apiGet<StudentChatMessage[]>(`/chat/messages/?session_id=${sessionId}`)
}

export async function sendStudentChatMessage(payload: {
  sessionId?: number
  subjectCode?: string
  subjectId?: number
  message: string
}) {
  const body: Record<string, unknown> = {
    message: payload.message,
  }

  if (payload.sessionId) {
    body.session_id = payload.sessionId
  }

  if (payload.subjectCode) {
    body.subject_code = payload.subjectCode
  }

  if (payload.subjectId) {
    body.subject_id = payload.subjectId
  }

  return apiPost<Record<string, unknown>>('/chat/handle_flow/', body)
}

export async function getStudentAcademicInfo(subjectId?: number | null) {
  const query = subjectId ? `?subject=${subjectId}` : ''
  return apiGet<StudentAcademicItem[]>(`/subjects/exam-schedules/${query}`)
}

export async function getStudentQuizzes(subjectId?: number | null) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  return apiGet<StudentQuizItem[]>(`/chat/quizzes/${query}`)
}

export async function getStudentQuizAttempts(quizId: number) {
  return apiGet<{
    quiz_id: number
    quiz_title: string
    subject_id: number
    attempt_count: number
    avg_score: number
    attempts: Array<{
      attempt_id: number
      student_id: number
      student_email: string
      score: number
      max_score?: number
      percentage?: number
      correct_count?: number
      total_questions: number
      submitted_at: string
    }>
  }>(`/chat/quizzes/${quizId}/attempts-summary/`)
}

export async function submitStudentQuiz(quizId: number, answers: Array<{ question_index: number; selected_option: string }>) {
  return apiPost<StudentQuizSubmitResult>(`/chat/quizzes/${quizId}/submit/`, { answers })
}

export function ensureLocalHistoryScope(subjectId: number | null) {
  return `student-chat-history-${subjectId ?? 'general'}`
}

export function saveLocalHistory(subjectId: number | null, messages: StudentChatMessage[]) {
  const key = ensureLocalHistoryScope(subjectId)
  window.localStorage.setItem(key, JSON.stringify(messages))
}

export function loadLocalHistory(subjectId: number | null) {
  const key = ensureLocalHistoryScope(subjectId)
  const raw = window.localStorage.getItem(key)

  if (!raw) {
    return [] as StudentChatMessage[]
  }

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [] as StudentChatMessage[]
    }

    return parsed as StudentChatMessage[]
  } catch {
    return [] as StudentChatMessage[]
  }
}
