import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { Sidebar } from './Sidebar'
import { clearAuthSession, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet } from '../lib/dashboardApi'
import {
  ChatMessageMetadata,
  ChatMessageItem,
  ChatSessionItem,
  DocumentItem,
  QuizItem,
  SubjectItem,
  streamChatFlow,
} from '../lib/chatApi'

type WorkspaceTab = 'sessions' | 'knowledge' | 'quizzes' | 'settings'

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', description: 'Foundations of computing', credits: 3 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', description: 'RAG and prompt workflows', credits: 4 },
]

const fallbackDocuments: DocumentItem[] = [
  { id: 1, subject: 1, title: 'Lecture 01', description: 'Overview deck', file_type: 'LECTURE', created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'RAG Notes', description: 'Context for retrieval', file_type: 'REFERENCE', created_at: new Date().toISOString() },
]

const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, title: 'Chapter 1 Review', chapter: '1', question_count: 5, created_at: new Date().toISOString(), is_generated: true },
]

export function ChatLayout() {
  const navigate = useNavigate()
  const role = getAuthRole()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('sessions')
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('contextual')
  const [model, setModel] = useState('gpt-4-turbo-preview')
  const [subjectCode, setSubjectCode] = useState('')
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [draft, setDraft] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [status, setStatus] = useState('')
  const [generatedQuiz, setGeneratedQuiz] = useState<QuizItem | null>(null)

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  const selectedSession = sessions.find((session) => session.id === selectedSessionId) ?? null
  const selectedSubject = subjects.find((subject) => subject.subject_code === subjectCode) ?? null

  const filteredSessions = useMemo(() => {
    const term = search.trim().toLowerCase()
    return sessions.filter((session) => {
      const subjectLabel = subjects.find((subject) => subject.id === session.subject)
      return [session.title, subjectLabel?.subject_code, subjectLabel?.subject_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [search, sessions, subjects])

  const filteredDocuments = useMemo(() => {
    const term = search.trim().toLowerCase()
    return documents.filter((document) => {
      const subjectLabel = subjects.find((subject) => subject.id === document.subject)
      return [document.title, document.file_type, subjectLabel?.subject_code, subjectLabel?.subject_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [search, documents, subjects])

  const filteredQuizzes = useMemo(() => {
    const term = search.trim().toLowerCase()
    return quizzes.filter((quiz) => {
      const subjectLabel = subjects.find((subject) => subject.id === quiz.subject)
      return [quiz.title, quiz.chapter, subjectLabel?.subject_code, subjectLabel?.subject_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [search, quizzes, subjects])

  useEffect(() => {
    let active = true

    async function loadWorkspace() {
      setIsLoading(true)

      const [subjectsResult, sessionsResult, documentsResult, quizzesResult] = await Promise.all([
        apiGet<SubjectItem[]>('/subjects/manage/'),
        apiGet<ChatSessionItem[]>('/chat/sessions/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
        apiGet<QuizItem[]>('/chat/quizzes/'),
      ])

      if (!active) {
        return
      }

      const nextSubjects = subjectsResult.data ?? fallbackSubjects
      const nextSessions = sessionsResult.data ?? []
      const nextDocuments = documentsResult.data ?? fallbackDocuments
      const nextQuizzes = quizzesResult.data ?? fallbackQuizzes

      setSubjects(nextSubjects)
      setSessions(nextSessions)
      setDocuments(nextDocuments)
      setQuizzes(nextQuizzes)

      const firstSubjectCode = nextSubjects[0]?.subject_code ?? ''
      setSubjectCode((current) => current || firstSubjectCode)

      const initialSession = nextSessions[0]
      if (initialSession) {
        setSelectedSessionId(initialSession.id)
        await loadMessages(initialSession.id)
      } else {
        setSelectedSessionId(null)
        setMessages([])
      }

      const notes = [
        subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects synced',
        sessionsResult.error ? `Sessions: ${sessionsResult.error}` : 'Sessions synced',
        documentsResult.error ? `Documents: ${documentsResult.error}` : 'Documents synced',
        quizzesResult.error ? `Quizzes: ${quizzesResult.error}` : 'Quizzes synced',
      ]
      setStatus(notes.join(' | '))
      setIsLoading(false)
    }

    async function loadMessages(sessionId: number) {
      const result = await apiGet<ChatMessageItem[]>(`/chat/messages/?session_id=${sessionId}`)
      if (!active) {
        return
      }

      setMessages(result.data ?? [])
      if (result.error) {
        setStatus(result.error)
      }
    }

    void loadWorkspace()

    return () => {
      active = false
    }
  }, [])

  async function refreshMessages(sessionId: number) {
    const result = await apiGet<ChatMessageItem[]>(`/chat/messages/?session_id=${sessionId}`)
    setMessages(result.data ?? [])
    if (result.error) {
      setStatus(result.error)
    }
  }

  async function refreshSessions() {
    const result = await apiGet<ChatSessionItem[]>('/chat/sessions/')
    setSessions(result.data ?? [])
    if (result.error) {
      setStatus(result.error)
    }
  }

  async function handleSendMessage(message: string) {
    if (!message.trim()) {
      return
    }

    const resolvedSubjectCode = selectedSession
      ? (subjects.find((subject) => subject.id === selectedSession.subject)?.subject_code ?? subjectCode)
      : subjectCode

    if (!selectedSession && !resolvedSubjectCode) {
      setStatus('Chọn môn học trước khi gửi tin nhắn mới.')
      return
    }

    setIsSending(true)
    setStatus('Đang tạo phản hồi...')

    const tempSessionId = selectedSession?.id ?? -1
    const userMessageId = `local-user-${Date.now()}`
    const assistantMessageId = `local-bot-${Date.now()}`
    const userCreatedAt = new Date().toISOString()
    const assistantCreatedAt = new Date().toISOString()

    setMessages((current) => [
      ...current,
      {
        id: userMessageId,
        session: tempSessionId,
        sender: 'USER',
        content: message,
        created_at: userCreatedAt,
      },
      {
        id: assistantMessageId,
        session: tempSessionId,
        sender: 'BOT',
        content: '',
        metadata: { sources: [] },
        created_at: assistantCreatedAt,
      },
    ])

    let assistantReply = ''
    let sessionIdFromStream: number | null = selectedSession?.id ?? null
    let latestQuiz: QuizItem | null = null

    try {
      await streamChatFlow(
        {
          message,
          session_id: selectedSession?.id ?? undefined,
          subject_code: selectedSession ? undefined : resolvedSubjectCode,
          provider,
          model,
        },
        {
          onMeta: (meta) => {
            const nextSessionId = Number(meta.session_id)
            if (Number.isFinite(nextSessionId)) {
              sessionIdFromStream = nextSessionId
              setSelectedSessionId(nextSessionId)
            }
          },
          onToken: (token) => {
            assistantReply = assistantReply ? `${assistantReply} ${token}` : token
            setMessages((current) =>
              current.map((item) =>
                item.id === assistantMessageId
                  ? { ...item, content: assistantReply, session: sessionIdFromStream ?? item.session }
                  : item
              )
            )
          },
          onDone: (result) => {
            const reply = typeof result.reply === 'string' ? result.reply : assistantReply
            assistantReply = reply
            latestQuiz = (result.quiz as QuizItem | undefined) ?? null

            setMessages((current) =>
              current.map((item) =>
                item.id === assistantMessageId
                  ? {
                      ...item,
                      session: sessionIdFromStream ?? item.session,
                      content: reply,
                      metadata: {
                        ...(item.metadata ?? {}),
                        sources: (result.sources as ChatMessageMetadata['sources']) ?? [],
                      },
                    }
                  : item
              )
            )

            if (latestQuiz) {
              setGeneratedQuiz(latestQuiz)
            }
          },
        }
      )

      if (sessionIdFromStream) {
        setSelectedSessionId(sessionIdFromStream)
        await Promise.all([refreshSessions(), refreshMessages(sessionIdFromStream)])
      } else if (selectedSession?.id) {
        await refreshMessages(selectedSession.id)
      }

      if (latestQuiz) {
        setGeneratedQuiz(latestQuiz)
      }

      setStatus('Phản hồi đã được lưu vào lịch sử chat.')
    } catch (error) {
      const messageText = error instanceof Error ? error.message : 'Không thể gửi tin nhắn.'
      setStatus(messageText)
      setMessages((current) => current.filter((item) => item.id !== userMessageId && item.id !== assistantMessageId))
    } finally {
      setIsSending(false)
    }
  }

  function handleNewChat() {
    setSelectedSessionId(null)
    setMessages([])
    setGeneratedQuiz(null)
    setStatus('Sẵn sàng tạo chat mới.')
    setActiveTab('sessions')
  }

  function handleSelectSession(sessionId: number) {
    setSelectedSessionId(sessionId)
    setGeneratedQuiz(null)
    const nextSession = sessions.find((session) => session.id === sessionId)
    const nextSubject = subjects.find((subject) => subject.id === nextSession?.subject)
    if (nextSubject) {
      setSubjectCode(nextSubject.subject_code)
    }
    void refreshMessages(sessionId)
  }

  const routeLabel = role ? resolvePostAuthRoute(role) : '/chat'

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#050505] text-white">
      <Sidebar
        isOpen={sidebarOpen}
        activeTab={activeTab}
        search={search}
        onSearchChange={setSearch}
        sessions={filteredSessions}
        documents={filteredDocuments}
        quizzes={filteredQuizzes}
        subjects={subjects}
        selectedSessionId={selectedSessionId}
        selectedSubjectCode={subjectCode}
        provider={provider}
        model={model}
        onTabChange={setActiveTab}
        onToggleSidebar={() => setSidebarOpen((current) => !current)}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onSelectSubjectCode={setSubjectCode}
        onProviderChange={setProvider}
        onModelChange={setModel}
        onLogout={() => {
          clearAuthSession()
          navigate('/login', { replace: true })
        }}
        onGoDashboard={() => navigate(routeLabel)}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.12),transparent_35%),linear-gradient(180deg,#111111_0%,#050505_100%)]">
        <div className="flex items-center justify-between border-b border-white/10 bg-black/35 px-4 py-3 backdrop-blur xl:px-6">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Knowledge chat workspace</p>
            <h1 className="truncate text-lg font-semibold text-white">
              {selectedSession ? selectedSession.title : 'New conversation'}
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/60">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-100">Streaming</span>
            {selectedSubject ? (
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{selectedSubject.subject_code}</span>
            ) : null}
            <button
              type="button"
              onClick={() => setSidebarOpen((current) => !current)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white/80 transition hover:bg-white/10 md:hidden"
            >
              {sidebarOpen ? 'Hide' : 'Menu'}
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <ChatMessages
            isLoading={isLoading}
            messages={messages}
            selectedSession={selectedSession}
            selectedSubject={selectedSubject}
            generatedQuiz={generatedQuiz}
            status={status}
          />

          <ChatInput
            value={draft}
            onChange={setDraft}
            onSubmit={async () => {
              const nextDraft = draft
              setDraft('')
              await handleSendMessage(nextDraft)
            }}
            isSending={isSending}
            subjects={subjects}
            selectedSubjectCode={subjectCode}
            onSelectSubjectCode={setSubjectCode}
            provider={provider}
            onProviderChange={setProvider}
            model={model}
            onModelChange={setModel}
            canSend={Boolean(subjectCode || selectedSession)}
          />
        </div>
      </div>
    </div>
  )
}
