export type DataSource = 'django' | 'mock'

export type SubjectOption = {
  id?: number
  code: string
  name: string
  description: string
  source: DataSource
}

export type ChatMessage = {
  id: string
  sessionId: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  source: DataSource
}

export type ChatSessionSummary = {
  id: string
  title: string
  subjectCode: string
  subjectName?: string
  preview: string
  updatedAt: string
  source: DataSource
}

export type SendMessageResult = {
  session: ChatSessionSummary
  messages: ChatMessage[]
}

export type BootstrapResult = {
  sessionSource: DataSource
  subjectSource: DataSource
  subjects: SubjectOption[]
  sessions: ChatSessionSummary[]
}
