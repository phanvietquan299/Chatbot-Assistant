import type { ChatMessage, ChatSessionSummary, SendMessageResult, SubjectOption } from '../types/chat'

const MOCK_SESSIONS_KEY = 'chat-ui.mock.sessions'
const MOCK_MESSAGES_KEY = 'chat-ui.mock.messages'

const nowIso = () => new Date().toISOString()

const createId = (prefix: string) => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export const MOCK_SUBJECTS: SubjectOption[] = [
  {
    code: 'CS101',
    name: 'Computer Science Foundations',
    description: 'Mon hoc mac dinh de demo chat voi tro giang AI.',
    source: 'mock',
  },
  {
    code: 'DS201',
    name: 'Data Structures',
    description: 'Hoi dap thuat toan, cau truc du lieu, do phuc tap.',
    source: 'mock',
  },
  {
    code: 'SE320',
    name: 'Software Engineering Studio',
    description: 'Ho tro tai lieu mon hoc, project va quy trinh phat trien.',
    source: 'mock',
  },
]

const seededSessions = (): ChatSessionSummary[] => [
  {
    id: 'mock-session-welcome',
    title: 'Lich on tap nhanh',
    subjectCode: 'CS101',
    subjectName: 'Computer Science Foundations',
    preview: 'Lap lich on 3 ngay truoc buoi quiz.',
    updatedAt: nowIso(),
    source: 'mock',
  },
]

const seededMessages = (): Record<string, ChatMessage[]> => ({
  'mock-session-welcome': [
    {
      id: 'mock-message-1',
      sessionId: 'mock-session-welcome',
      role: 'assistant',
      content:
        'Chao ban. Day la che do mock UI. Ban co the tiep tuc chat ngay ca khi backend Django chua san sang.',
      createdAt: nowIso(),
      source: 'mock',
    },
    {
      id: 'mock-message-2',
      sessionId: 'mock-session-welcome',
      role: 'user',
      content: 'Lap giup minh mot lich on tap nhanh cho quiz CS101.',
      createdAt: nowIso(),
      source: 'mock',
    },
    {
      id: 'mock-message-3',
      sessionId: 'mock-session-welcome',
      role: 'assistant',
      content:
        'Ngay 1: tong hop khai niem co ban. Ngay 2: luyen 10 cau hoi tu luan ngan. Ngay 3: on lai cong thuc va tu kiem tra 30 phut.',
      createdAt: nowIso(),
      source: 'mock',
    },
  ],
})

const loadSessions = (): ChatSessionSummary[] => {
  const raw = localStorage.getItem(MOCK_SESSIONS_KEY)
  if (!raw) {
    const initial = seededSessions()
    localStorage.setItem(MOCK_SESSIONS_KEY, JSON.stringify(initial))
    return initial
  }

  try {
    return JSON.parse(raw) as ChatSessionSummary[]
  } catch {
    const initial = seededSessions()
    localStorage.setItem(MOCK_SESSIONS_KEY, JSON.stringify(initial))
    return initial
  }
}

const saveSessions = (sessions: ChatSessionSummary[]) => {
  localStorage.setItem(MOCK_SESSIONS_KEY, JSON.stringify(sessions))
}

const loadMessagesMap = (): Record<string, ChatMessage[]> => {
  const raw = localStorage.getItem(MOCK_MESSAGES_KEY)
  if (!raw) {
    const initial = seededMessages()
    localStorage.setItem(MOCK_MESSAGES_KEY, JSON.stringify(initial))
    return initial
  }

  try {
    return JSON.parse(raw) as Record<string, ChatMessage[]>
  } catch {
    const initial = seededMessages()
    localStorage.setItem(MOCK_MESSAGES_KEY, JSON.stringify(initial))
    return initial
  }
}

const saveMessagesMap = (messagesMap: Record<string, ChatMessage[]>) => {
  localStorage.setItem(MOCK_MESSAGES_KEY, JSON.stringify(messagesMap))
}

export const listMockSessions = (): ChatSessionSummary[] => loadSessions()

export const listMockMessages = (sessionId: string): ChatMessage[] => {
  const messagesMap = loadMessagesMap()
  return messagesMap[sessionId] ?? []
}

export const sendMockMessage = (
  input: string,
  subject: SubjectOption,
  sessionId?: string,
): SendMessageResult => {
  const messagesMap = loadMessagesMap()
  const sessions = loadSessions()
  const createdAt = nowIso()
  const targetSessionId = sessionId ?? createId('mock-session')
  const existingMessages = messagesMap[targetSessionId] ?? []

  const userMessage: ChatMessage = {
    id: createId('mock-message'),
    sessionId: targetSessionId,
    role: 'user',
    content: input,
    createdAt,
    source: 'mock',
  }

  const assistantMessage: ChatMessage = {
    id: createId('mock-message'),
    sessionId: targetSessionId,
    role: 'assistant',
    content: buildMockReply(input, subject),
    createdAt: new Date(Date.now() + 600).toISOString(),
    source: 'mock',
  }

  const nextMessages = [...existingMessages, userMessage, assistantMessage]
  messagesMap[targetSessionId] = nextMessages
  saveMessagesMap(messagesMap)

  const title = sessionId
    ? sessions.find((item) => item.id === targetSessionId)?.title ?? trimTitle(input)
    : trimTitle(input)

  const sessionSummary: ChatSessionSummary = {
    id: targetSessionId,
    title,
    subjectCode: subject.code,
    subjectName: subject.name,
    preview: assistantMessage.content,
    updatedAt: assistantMessage.createdAt,
    source: 'mock',
  }

  const nextSessions = [sessionSummary, ...sessions.filter((item) => item.id !== targetSessionId)]
  saveSessions(nextSessions)

  return {
    session: sessionSummary,
    messages: nextMessages,
  }
}

const trimTitle = (value: string) => value.trim().slice(0, 36) || 'New chat'

const buildMockReply = (input: string, subject: SubjectOption) => {
  const normalized = input.trim()

  if (!normalized) {
    return `Che do mock dang bat cho mon ${subject.code}. Ban hay nhap cau hoi cu the hon.`
  }

  const prompts = [
    `Minh dang tra loi bang mock data cho mon ${subject.code}. Neu backend Django san sang, phan nay se duoc thay bang du lieu that.`,
    `Tom tat nhanh: ${normalized}`,
    `Huong goi y: tach cau hoi thanh 3 phan gom kien thuc can nho, vi du ap dung va danh sach viec can lam tiep.`,
  ]

  return prompts.join('\n\n')
}
