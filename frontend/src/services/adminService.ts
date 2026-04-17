import { apiGet, apiPatch } from '../lib/dashboardApi'

export interface UserItem {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
  is_active?: boolean
}

export interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits?: number
  status?: 'OPEN' | 'CLOSE'
  is_active?: boolean
  teachers?: number[]
  active_students_count?: number
}

export interface DocumentItem {
  id: number
  subject: number
  title: string
  file_type: string
  created_at: string
}

export interface MonitoringServiceStatus {
  name: string
  state: string
  healthy: boolean
}

export interface MonitoringOverview {
  docker_services: MonitoringServiceStatus[]
  documents?: {
    total?: number
    active?: number
  }
}

export interface ActivityLogItem {
  id: number | string
  user_email: string
  action: string
  description: string
  created_at: string
}

export interface ChatHistoryItem {
  session_id: number
  user_email: string | null
  title: string
  message_count: number
  updated_at: string
}

export interface QuizResultItem {
  attempt_id: number
  student_email: string
  quiz_title: string
  score: number
  submitted_at: string
}

export interface AiConfig {
  id: number
  provider: 'contextual' | 'openai' | 'gemini' | 'ollama'
  model: string
  temperature: number
  max_tokens: number
  is_active: boolean
  updated_at: string
}

export async function getUsers() {
  return apiGet<UserItem[]>('/users/manage/')
}

export async function getSubjects() {
  return apiGet<SubjectItem[]>('/subjects/manage/')
}


export async function getDocuments(subjectId?: string) {
  const query = subjectId ? `?subject_id=${subjectId}` : ''
  return apiGet<DocumentItem[]>(`/documents/uploads/${query}`)
}


export async function getMonitoringOverview() {
  return apiGet<MonitoringOverview>('/activity-logs/monitoring/')
}

export async function getActivityLogs(limit = 6) {
  return apiGet<{ results: ActivityLogItem[] }>(`/activity-logs/?limit=${limit}`)
}

export async function getAdminChatHistory(limit = 6) {
  return apiGet<{ results: ChatHistoryItem[] }>(`/chat/admin/chat-history/?limit=${limit}`)
}

export async function getAdminQuizResults(limit = 6) {
  return apiGet<{ results: QuizResultItem[] }>(`/chat/admin/quiz-results/?limit=${limit}`)
}

export async function getAiConfig() {
  return apiGet<AiConfig>('/chat/admin/ai-config/')
}

export async function updateAiConfig(payload: {
  provider: AiConfig['provider']
  model: string
  temperature: number
  max_tokens: number
  is_active: boolean
}) {
  return apiPatch<AiConfig>('/chat/admin/ai-config/', payload)
}
