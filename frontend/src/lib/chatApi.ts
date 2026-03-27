import { listMockMessages, listMockSessions, MOCK_SUBJECTS, sendMockMessage } from '../data/mockChat'
import type {
  BootstrapResult,
  ChatMessage,
  ChatSessionSummary,
  SendMessageResult,
  SubjectOption,
} from '../types/chat'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
const GUEST_ID_KEY = 'chat-ui.guest-id'

type DjangoSession = {
  id: number
  subject: number
  title: string
  updated_at: string
}

type DjangoMessage = {
  id: number
  session: number
  sender: 'USER' | 'BOT'
  content: string
  created_at: string
}

type DjangoSubject = {
  id: number
  subject_code: string
  subject_name: string
  description: string | null
}

type JsonValue = Record<string, unknown> | Array<unknown> | string | number | boolean | null

const createGuestId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `guest-${Math.random().toString(36).slice(2, 12)}`
}

export const getGuestId = () => {
  const existing = localStorage.getItem(GUEST_ID_KEY)
  if (existing) {
    return existing
  }

  const next = createGuestId()
  localStorage.setItem(GUEST_ID_KEY, next)
  return next
}

const getToken = () => localStorage.getItem('authToken')

const buildHeaders = () => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  } else {
    headers['X-Guest-Id'] = getGuestId()
  }

  return headers
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...buildHeaders(),
      ...(init?.headers ? (init.headers as Record<string, string>) : {}),
    },
  })

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? ((await response.json()) as JsonValue)
    : null

  if (!response.ok) {
    const message = extractApiError(payload) || `Request failed: ${response.status}`
    throw new Error(message)
  }

  return payload as T
}

const extractApiError = (payload: JsonValue) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ''
  }

  if (typeof payload.error === 'string') {
    return payload.error
  }

  if (typeof payload.detail === 'string') {
    return payload.detail
  }

  const firstValue = Object.values(payload)[0]
  if (typeof firstValue === 'string') {
    return firstValue
  }
  if (Array.isArray(firstValue) && firstValue.length > 0) {
    return String(firstValue[0])
  }

  return ''
}

const toSubjectOption = (item: DjangoSubject): SubjectOption => ({
  id: item.id,
  code: item.subject_code,
  name: item.subject_name,
  description: item.description ?? 'Khong co mo ta cho mon hoc nay.',
  source: 'django',
})

const formatSession = (
  item: DjangoSession,
  messages: ChatMessage[],
  subjects: SubjectOption[],
): ChatSessionSummary => {
  const subject = subjects.find((entry) => entry.id === item.subject)
  const lastMessage = messages[messages.length - 1]

  return {
    id: String(item.id),
    title: item.title || 'New chat',
    subjectCode: subject?.code ?? `SUBJECT-${item.subject}`,
    subjectName: subject?.name,
    preview: lastMessage?.content ?? 'Chua co tin nhan nao.',
    updatedAt: item.updated_at,
    source: 'django',
  }
}

const formatMessages = (items: DjangoMessage[]): ChatMessage[] =>
  items.map((item) => ({
    id: String(item.id),
    sessionId: String(item.session),
    role: item.sender === 'USER' ? 'user' : 'assistant',
    content: item.content,
    createdAt: item.created_at,
    source: 'django',
  }))

export const bootstrapChat = async (): Promise<BootstrapResult> => {
  const subjectsPromise = loadSubjects()

  try {
    const sessions = await request<DjangoSession[]>('/chat/sessions/')
    const subjects = await subjectsPromise
    const detailedSessions = await Promise.all(
      sessions.map(async (session) => {
        const messages = await loadMessages(String(session.id), false)
        return formatSession(session, messages, subjects)
      }),
    )

    return {
      sessionSource: 'django',
      subjectSource: subjects.some((item) => item.source === 'django') ? 'django' : 'mock',
      subjects,
      sessions: detailedSessions,
    }
  } catch {
    const subjects = await subjectsPromise
    return {
      sessionSource: 'mock',
      subjectSource: subjects.some((item) => item.source === 'django') ? 'django' : 'mock',
      subjects,
      sessions: listMockSessions(),
    }
  }
}

export const loadSubjects = async (): Promise<SubjectOption[]> => {
  try {
    const subjects = await request<DjangoSubject[]>('/subjects/manage/')
    if (subjects.length === 0) {
      return MOCK_SUBJECTS
    }

    return subjects.map(toSubjectOption)
  } catch {
    return MOCK_SUBJECTS
  }
}

export const loadMessages = async (
  sessionId: string,
  preferMock: boolean,
): Promise<ChatMessage[]> => {
  if (preferMock) {
    return listMockMessages(sessionId)
  }

  try {
    const messages = await request<DjangoMessage[]>(`/chat/messages/?session_id=${sessionId}`)
    return formatMessages(messages)
  } catch {
    return listMockMessages(sessionId)
  }
}

export const sendMessage = async (params: {
  content: string
  subject: SubjectOption
  sessionId?: string
  preferMock: boolean
}): Promise<SendMessageResult> => {
  const { content, subject, sessionId, preferMock } = params

  if (preferMock) {
    return sendMockMessage(content, subject, sessionId)
  }

  try {
    const response = await request<{ reply: string; session_id?: number; session_title?: string }>(
      '/chat/handle-flow/',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          sessionId
            ? { session_id: Number(sessionId), message: content }
            : { message: content, subject_code: subject.code },
        ),
      },
    )

    const targetSessionId = String(response.session_id ?? sessionId)
    const assistantMessage: ChatMessage = {
      id: `assistant-${Date.now()}`,
      sessionId: targetSessionId,
      role: 'assistant',
      content: response.reply,
      createdAt: new Date().toISOString(),
      source: 'django',
    }

    const persistedMessages = await loadMessages(targetSessionId, false)
    const fallbackMessages: ChatMessage[] = [
      {
        id: `user-${Date.now()}`,
        sessionId: targetSessionId,
        role: 'user',
        content,
        createdAt: new Date().toISOString(),
        source: 'django',
      },
      assistantMessage,
    ]

    const messages: ChatMessage[] =
      persistedMessages.length > 0
        ? persistedMessages
        : fallbackMessages

    return {
      session: {
        id: targetSessionId,
        title: response.session_title || subject.name,
        subjectCode: subject.code,
        subjectName: subject.name,
        preview: response.reply,
        updatedAt: new Date().toISOString(),
        source: 'django',
      },
      messages,
    }
  } catch {
    return sendMockMessage(content, subject, sessionId)
  }
}
