import { authFetch } from './dashboardApi'

export interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  description?: string | null
  credits?: number
  is_active?: boolean
}

export interface DocumentItem {
  id: number
  subject: number
  title: string
  description?: string | null
  file?: string | null
  file_path?: string | null
  file_type: string
  file_size?: number | null
  created_at: string
  updated_at?: string
  uploaded_by?: number | null
  is_active?: boolean
}

export interface QuizQuestion {
  question?: string
  options?: string[]
  answer?: string
  explanation?: string
}

export interface QuizItem {
  id: number
  subject: number
  title: string
  description?: string
  chapter?: string
  question_count?: number
  questions?: QuizQuestion[]
  is_generated?: boolean
  created_at: string
}

export interface ChatSessionItem {
  id: number
  subject: number | null
  title: string
  created_at: string
  updated_at?: string
  is_active?: boolean
  message_count?: number
  last_message_at?: string | null
}

export interface ChatMessageMetadata {
  sources?: Array<{
    document_title?: string
    page_number?: string | number
    similarity?: number
    line_number?: number
    source_type?: string
    title?: string
    exam_date?: string
    exam_schedule_id?: number
  }>
  tool_used?: string
  tool_reason?: string
  tool_mode?: string
  tool_params?: Record<string, unknown>
  quiz?: QuizItem
  quiz_id?: number
  provider?: string
  model?: string
  top_k?: number
  [key: string]: unknown
}

export interface ChatMessageItem {
  id: number | string
  session: number
  sender: 'USER' | 'BOT'
  content: string
  metadata?: ChatMessageMetadata | null
  created_at: string
}

function getHeaders() {
  return {
    'Content-Type': 'application/json',
  }
}

export async function streamChatFlow(
  payload: Record<string, unknown>,
  handlers: {
    onMeta?: (meta: Record<string, unknown>) => void
    onToken?: (token: string) => void
    onDone?: (result: Record<string, unknown>) => void
  }
) {
  const response = await authFetch('/chat/handle_flow_stream/', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  })

  if (!response.ok || !response.body) {
    const fallback = await response.json().catch(() => null)
    throw new Error(fallback?.error || fallback?.detail || `Request failed: ${response.status}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })
    const blocks = buffer.split(/\n\n/)
    buffer = blocks.pop() ?? ''

    for (const block of blocks) {
      const lines = block.split(/\r?\n/)
      let eventName = 'message'
      const dataLines: string[] = []

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim()
          continue
        }

        if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim())
        }
      }

      if (!dataLines.length) {
        continue
      }

      const rawData = dataLines.join('\n')
      let parsed: Record<string, unknown> = {}

      try {
        parsed = JSON.parse(rawData) as Record<string, unknown>
      } catch {
        continue
      }

      if (eventName === 'meta') {
        handlers.onMeta?.(parsed)
        continue
      }

      if (eventName === 'token') {
        const token = typeof parsed.token === 'string' ? parsed.token : ''
        if (token) {
          handlers.onToken?.(token)
        }
        continue
      }

      if (eventName === 'done') {
        handlers.onDone?.(parsed)
      }
    }
  }
}

export async function parseChatAttachment(file: File, query: string) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('query', query)
  formData.append('max_chunks', '6')

  const response = await authFetch('/chat/attachments/parse/', {
    method: 'POST',
    body: formData,
  })

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.error || data?.detail || `Request failed: ${response.status}`)
  }

  return {
    attachmentName: typeof data?.attachment_name === 'string' ? data.attachment_name : file.name,
    attachmentContext: Array.isArray(data?.attachment_context) ? data.attachment_context : [],
  }
}