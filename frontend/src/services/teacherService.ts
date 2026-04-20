import { apiGet, unwrapList, type ApiResult } from '../lib/dashboardApi'

type ListOrPaginated<T> = T[] | { results: T[] }

function normalizeList<T>(result: ApiResult<ListOrPaginated<T>>): ApiResult<T[]> {
  return {
    ...result,
    data: unwrapList(result.data ?? null),
  }
}

export interface TeacherSubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits?: number
  active_students_count?: number
}

export interface TeacherDocumentItem {
  id: number
  title: string
  subject: number
  file_type: string
  created_at: string
  file?: string
  file_path?: string
}

export interface TeacherQuizItem {
  id: number
  subject: number
  title: string
  description?: string | null
  question_count?: number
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

export async function getMySubjects() {
  const result = await apiGet<ListOrPaginated<TeacherSubjectItem>>('/subjects/manage/')
  return normalizeList(result)
}

export async function getRagDocuments(subjectId?: number) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  const result = await apiGet<ListOrPaginated<TeacherDocumentItem>>(`/documents/uploads/${query}`)
  return normalizeList(result)
}

export async function getTeacherQuizzes(subjectId?: number) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  const result = await apiGet<ListOrPaginated<TeacherQuizItem>>(`/chat/quizzes/${query}`)
  return normalizeList(result)
}

export async function getStudentTracking(subjectId?: number) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  const result = await apiGet<ListOrPaginated<TeacherEnrollmentItem>>(`/subjects/enrollments/${query}`)
  return normalizeList(result)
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
