import { useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { ChatSidebar } from './ChatSidebar'
import { clearAuthSession, getAuthDisplayName, getAuthEmail, getAuthRole, hasAuthToken } from '../../../shared/lib/auth'
import { apiGet, apiPost, apiUpload, authFetch } from '../../../lib/dashboardApi'
import { ChatMessageItem, ChatMessageMetadata, ChatSessionItem, DocumentItem, SubjectItem, parseChatAttachment, streamChatFlow } from '../../../lib/chatApi'
import { ChatProvider, coerceChatModel, getDefaultChatModel, normalizeChatProvider } from '../../../lib/chatModels'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'
import { getStudentQuizzes, getStudentSubjects, submitStudentQuiz, type StudentQuizItem, type StudentSubjectItem } from '../../../services/studentService'
import './chat-workspace.css'

type WorkspaceTab = 'chats' | 'knowledge' | 'quizzes'
type WorkspaceTheme = 'light' | 'dark'
const PINNED_CHAT_STORAGE_KEY = 'course-assistant.pinned-chat-sessions'
const CHAT_THEME_STORAGE_KEY = 'course-assistant.chat-theme'

function getInitialTheme(): WorkspaceTheme {
  const savedTheme = window.localStorage.getItem(CHAT_THEME_STORAGE_KEY)
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ChatPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const role = getAuthRole()
  const canManageKnowledge = role === 'ADMIN' || role === 'TEACHER'
  const [theme, setTheme] = useState<WorkspaceTheme>(getInitialTheme)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chats')
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState<ChatProvider>('groq')
  const [model, setModel] = useState(getDefaultChatModel('groq'))
  const [user] = useState(() => ({
    displayName: getAuthDisplayName() || getAuthEmail() || 'User',
    email: getAuthEmail(),
    role,
  }))
  const [subjects, setSubjects] = useState<StudentSubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [quizzes, setQuizzes] = useState<StudentQuizItem[]>([])
  const [unfinishedQuizCount, setUnfinishedQuizCount] = useState(0)
  const [currentChatId, setCurrentChatId] = useState<number | null>(null)
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [selectedQuizId, setSelectedQuizId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [pinnedSessionIds, setPinnedSessionIds] = useState<number[]>([])
  const [showSubjectPanel, setShowSubjectPanel] = useState(true)

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  const allowedSubjectIds = useMemo(() => new Set(subjects.map((subject) => subject.id)), [subjects])
  const visibleSessions = useMemo(() => {
    return sessions.filter((session) => session.subject == null || allowedSubjectIds.has(session.subject))
  }, [sessions, allowedSubjectIds])
  const selectedSession = visibleSessions.find((session) => session.id === currentChatId) ?? null
  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId) ?? null
  const isChatRoute = location.pathname.startsWith('/chat')
  const isDashboardRoute = location.pathname.startsWith('/dashboard')
  const sidebarActiveTab = activeTab === 'quizzes' ? 'chats' : activeTab
  const quizCountsBySubject = useMemo(() => {
    return quizzes.reduce<Record<number, number>>((accumulator, quiz) => {
      accumulator[quiz.subject] = (accumulator[quiz.subject] ?? 0) + 1
      return accumulator
    }, {})
  }, [quizzes])

  const unfinishedQuizCountsBySubject = useMemo(() => {
    return quizzes.reduce<Record<number, number>>((accumulator, quiz) => {
      if (quiz.has_attempted) {
        return accumulator
      }

      accumulator[quiz.subject] = (accumulator[quiz.subject] ?? 0) + 1
      return accumulator
    }, {})
  }, [quizzes])

  const myChatQuizzes = useMemo(() => {
    return quizzes
      .filter((quiz) => quiz.is_generated && quiz.source_session)
      .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime())
  }, [quizzes])

  const selectedQuiz = quizzes.find((quiz) => quiz.id === selectedQuizId) ?? null

  const filteredDocuments = useMemo(() => {
    const term = search.trim().toLowerCase()
    return documents.filter((document) => {
      if (selectedSubjectId && document.subject !== selectedSubjectId) {
        return false
      }

      const subjectLabel = subjects.find((subject) => subject.id === document.subject)
      return [document.title, document.file_type, subjectLabel?.subject_code, subjectLabel?.subject_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [search, documents, subjects, selectedSubjectId])

  useEffect(() => {
    let active = true

    const storedPinnedIds = window.localStorage.getItem(PINNED_CHAT_STORAGE_KEY)
    if (storedPinnedIds) {
      try {
        const parsed = JSON.parse(storedPinnedIds)
        if (Array.isArray(parsed)) {
          setPinnedSessionIds(parsed.map((value) => Number(value)).filter((value) => Number.isFinite(value)))
        }
      } catch {
        setPinnedSessionIds([])
      }
    }

    async function loadWorkspace() {
      setIsLoading(true)
      let nextStatusMessage = ''

      const [subjectsResult, sessionsResult, documentsResult, quizzesResult] = await Promise.all([
        getStudentSubjects(),
        apiGet<ChatSessionItem[]>('/chat/sessions/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
        getStudentQuizzes(),
      ])

      if (!active) {
        return
      }

      const nextSubjects = subjectsResult.data ?? []
      const nextSessions = (sessionsResult.data ?? []).filter((session) => session.subject == null || nextSubjects.some((subject) => subject.id === session.subject))
      const nextDocuments = documentsResult.data ?? []
      const nextQuizzes = quizzesResult.data ?? []

      setSubjects(nextSubjects)
      setSessions(nextSessions)
      setDocuments(nextDocuments)
      setQuizzes(nextQuizzes)
      setUnfinishedQuizCount(nextQuizzes.filter((quiz) => !quiz.has_attempted).length)

      const resumeSessionId = location.state?.sessionId as number | undefined
      const resumeSubjectId = location.state?.subjectId as number | undefined
      const sessionToLoad = resumeSessionId
        ? nextSessions.find((s) => s.id === resumeSessionId) ?? null
        : resumeSubjectId
          ? nextSessions.find((s) => s.subject === resumeSubjectId) ?? null
          : nextSessions[0] ?? null

      if (sessionToLoad) {
        setCurrentChatId(sessionToLoad.id)
        setSelectedSubjectId(sessionToLoad.subject ?? null)
        await loadMessages(sessionToLoad.id)
      } else if (resumeSubjectId) {
        setCurrentChatId(null)
        setSelectedSubjectId(resumeSubjectId)
        setMessages([])
        nextStatusMessage = 'Ready to start a new chat for this subject.'
      } else {
        setCurrentChatId(null)
        setSelectedSubjectId(null)
        setMessages([])
      }

      const notes = [subjectsResult.error, sessionsResult.error, documentsResult.error, quizzesResult.error].filter(Boolean)
      setStatusMessage([nextStatusMessage, notes.length > 0 ? notes.join(' | ') : ''].filter(Boolean).join(' | '))
      setIsLoading(false)
    }

    async function loadMessages(sessionId: number) {
      const result = await apiGet<ChatMessageItem[]>(`/chat/messages/?session_id=${sessionId}`)
      if (!active) {
        return
      }

      setMessages(result.data ?? [])
      if (result.error) {
        setStatusMessage(result.error)
      }
    }

    void loadWorkspace()

    const unsubscribeQuizzes = appEvents.on(EVENTS.QUIZZES_UPDATED, () => {
      void (async () => {
        const result = await getStudentQuizzes()
        setQuizzes(result.data ?? [])
        setUnfinishedQuizCount((result.data ?? []).filter((quiz) => !quiz.has_attempted).length)
      })()
    })

    return () => {
      active = false
      unsubscribeQuizzes()
    }
  }, [location.key])

  useEffect(() => {
    if (selectedSubjectId !== null && !allowedSubjectIds.has(selectedSubjectId)) {
      setSelectedSubjectId(null)
      setCurrentChatId(null)
      setMessages([])
      setStatusMessage('Môn học này không còn được cấp quyền.')
      return
    }

    if (currentChatId) {
      const session = sessions.find((item) => item.id === currentChatId) ?? null
      if (session && session.subject !== null && !allowedSubjectIds.has(session.subject)) {
        setCurrentChatId(null)
        setMessages([])
        if (selectedSubjectId !== null) {
          setSelectedSubjectId(null)
        }
        setStatusMessage('Môn học này không còn được cấp quyền.')
      }
    }
  }, [allowedSubjectIds, currentChatId, selectedSubjectId, sessions])

  async function refreshMessages(sessionId: number) {
    const result = await apiGet<ChatMessageItem[]>(`/chat/messages/?session_id=${sessionId}`)
    setMessages(result.data ?? [])
    if (result.error) {
      setStatusMessage(result.error)
    }
  }

  async function refreshSessions() {
    const result = await apiGet<ChatSessionItem[]>('/chat/sessions/')
    setSessions((result.data ?? []).filter((session) => session.subject == null || subjects.some((subject) => subject.id === session.subject)))
    if (result.error) {
      setStatusMessage(result.error)
    }
  }

  async function refreshSessionsAndNotify() {
    await refreshSessions()
    appEvents.emit(EVENTS.CHAT_SESSIONS_UPDATED)
  }

  async function refreshDocuments(subjectId?: number | null) {
    const query = subjectId ? `?subject_id=${subjectId}` : ''
    const result = await apiGet<DocumentItem[]>(`/documents/uploads/${query}`)
    setDocuments(result.data ?? [])
    if (result.error) {
      setStatusMessage(result.error)
    }
  }

  useEffect(() => {
    if (!selectedSubjectId && activeTab !== 'knowledge') {
      return
    }

    const refresh = () => {
      void refreshDocuments(selectedSubjectId)
    }

    refresh()

    if (activeTab !== 'knowledge') {
      return
    }

    const intervalId = window.setInterval(refresh, 15000)

    const handleFocus = () => {
      refresh()
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
    }
  }, [activeTab, selectedSubjectId])

  async function mutate(path: string, method: 'DELETE' | 'PATCH', body?: Record<string, unknown>) {
    const response = await authFetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(data?.detail || data?.error || `Request failed: ${response.status}`)
    }

    return data
  }

  function persistPinnedSessions(nextPinnedIds: number[]) {
    setPinnedSessionIds(nextPinnedIds)
    window.localStorage.setItem(PINNED_CHAT_STORAGE_KEY, JSON.stringify(nextPinnedIds))
  }

  function handleProviderChange(nextProvider: ChatProvider) {
    const resolvedProvider = normalizeChatProvider(nextProvider)
    setProvider(resolvedProvider)
    setModel(getDefaultChatModel(resolvedProvider))
  }

  function handleModelChange(nextModel: string) {
    setModel(coerceChatModel(provider, nextModel))
  }

  function handleTogglePinSession(sessionId: number) {
    const nextPinnedIds = pinnedSessionIds.includes(sessionId)
      ? pinnedSessionIds.filter((value) => value !== sessionId)
      : [sessionId, ...pinnedSessionIds]

    persistPinnedSessions(nextPinnedIds)
    setStatusMessage(nextPinnedIds.includes(sessionId) ? 'Chat pinned.' : 'Chat unpinned.')
  }

  async function handleRenameSession(sessionId: number, nextTitle: string) {
    await mutate(`/chat/sessions/${sessionId}/`, 'PATCH', { title: nextTitle })
    await refreshSessionsAndNotify()
    setStatusMessage('Chat renamed.')
  }

  async function handleDeleteSession(sessionId: number) {
    await mutate(`/chat/sessions/${sessionId}/`, 'DELETE')
    persistPinnedSessions(pinnedSessionIds.filter((value) => value !== sessionId))

    if (currentChatId === sessionId) {
      setCurrentChatId(null)
      setMessages([])
    }

    await refreshSessionsAndNotify()
    setStatusMessage('Chat deleted.')
  }

  async function handleClearSessionMessages(sessionId: number) {
    const result = await apiGet<ChatMessageItem[]>(`/chat/messages/?session_id=${sessionId}`)
    const sessionMessages = result.data ?? []

    if (sessionMessages.length === 0) {
      setStatusMessage('No messages to clear.')
      return
    }

    await Promise.all(sessionMessages.map((message) => mutate(`/chat/messages/${message.id}/`, 'DELETE')))

    if (currentChatId === sessionId) {
      setMessages([])
    }

    await refreshSessionsAndNotify()
    setStatusMessage('Messages cleared.')
  }

  async function uploadDocument(
    file: File,
    overrides: { title: string; fileType: string; description: string },
    subjectIdOverride?: number | null
  ) {
    const resolvedSubjectId = subjectIdOverride ?? selectedSubject?.id ?? selectedSession?.subject ?? null

    if (!resolvedSubjectId) {
      throw new Error('Choose a subject before uploading.')
    }

    const formData = new FormData()
    formData.append('subject', String(resolvedSubjectId))
    formData.append('title', overrides.title)
    formData.append('description', overrides.description)
    formData.append('file_type', overrides.fileType)
    formData.append('file', file)

    const result = await apiUpload<DocumentItem>('/documents/uploads/', formData)
    if (result.error) {
      throw new Error(result.error)
    }

    await refreshDocuments(selectedSubjectId)
  }

  async function handleSidebarDocumentUpload(payload: { file: File; title: string; fileType: string; description: string }) {
    await uploadDocument(payload.file, payload)
    setStatusMessage('Document uploaded to the subject knowledge base.')
  }

  async function handleDeleteDocument(documentId: number) {
    await mutate(`/documents/uploads/${documentId}/`, 'DELETE')
    await refreshDocuments(selectedSubjectId)
    setStatusMessage('Document removed from knowledge.')
  }

  async function handleSendMessage(message: string): Promise<boolean> {
    const trimmedMessage = message.trim()
    const attachmentFile = attachment
    const chatPrompt = trimmedMessage || (attachmentFile ? `Please analyze the attached document: ${attachmentFile.name}` : '')

    if (!chatPrompt) {
      setStatusMessage('Type a message or attach a file first.')
      return false
    }

    if (isLoading || isSending) {
      return false
    }

    setIsSending(true)
    setStatusMessage('Generating response...')

    let shouldClearAttachment = false
    let attachmentContext: Array<Record<string, unknown>> = []
    const tempSessionId = selectedSession?.id ?? -1
    const userMessageId = `local-user-${Date.now()}`
    const assistantMessageId = `local-bot-${Date.now()}`
    const createdAt = new Date().toISOString()
    const payload: Record<string, unknown> = {
      message: chatPrompt,
      session_id: selectedSession?.id ?? undefined,
      provider,
      model,
    }

    if (selectedSubject?.subject_code) {
      payload.subject_code = selectedSubject.subject_code
    }

    console.debug('[chat] request', payload)

    setMessages((current) => [
      ...current,
      {
        id: userMessageId,
        session: tempSessionId,
        sender: 'USER',
        content: chatPrompt,
        created_at: createdAt,
      },
      {
        id: assistantMessageId,
        session: tempSessionId,
        sender: 'BOT',
        content: '',
        metadata: { sources: [] },
        created_at: createdAt,
      },
    ])

    let assistantReply = ''
    let sessionIdFromStream: number | null = selectedSession?.id ?? null

    const syncAssistantMessage = (result: Record<string, unknown>) => {
      const reply = typeof result.reply === 'string' ? result.reply : assistantReply
      assistantReply = reply

      if (result.session_id !== undefined) {
        const nextSessionId = Number(result.session_id)
        if (Number.isFinite(nextSessionId)) {
          sessionIdFromStream = nextSessionId
          setCurrentChatId(nextSessionId)
        }
      }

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
                  used_fallback: typeof result.used_fallback === 'boolean' ? result.used_fallback : item.metadata?.used_fallback,
                  fallback_reason: typeof result.fallback_reason === 'string' ? result.fallback_reason : item.metadata?.fallback_reason,
                  tool_used: typeof result.tool_used === 'string' ? result.tool_used : item.metadata?.tool_used,
                  tool_reason: typeof result.tool_reason === 'string' ? result.tool_reason : item.metadata?.tool_reason,
                  tool_mode: typeof result.tool_mode === 'string' ? result.tool_mode : item.metadata?.tool_mode,
                  tool_params: (result.tool_params as Record<string, unknown>) ?? item.metadata?.tool_params,
                  quiz: (result.quiz as ChatMessageMetadata['quiz']) ?? item.metadata?.quiz,
                  quiz_id: typeof result.quiz === 'object' && result.quiz && 'id' in result.quiz ? Number((result.quiz as { id?: unknown }).id) : item.metadata?.quiz_id,
                },
              }
            : item
        )
      )
    }

    try {
      if (attachmentFile && canManageKnowledge) {
        const uploadSubjectId = selectedSubject?.id ?? selectedSession?.subject ?? null

        if (uploadSubjectId) {
          await uploadDocument(
            attachmentFile,
            {
              title: attachmentFile.name.replace(/\.[^.]+$/, ''),
              fileType: 'REFERENCE',
              description: 'Uploaded from the chat composer',
            },
            uploadSubjectId
          )
          shouldClearAttachment = true
          setStatusMessage('File uploaded to knowledge. Sending chat...')
        } else {
          shouldClearAttachment = true
          setStatusMessage('No subject selected. Sending chat with attachment name only...')
        }
      } else if (attachmentFile && !canManageKnowledge) {
        const parsed = await parseChatAttachment(attachmentFile, chatPrompt)
        attachmentContext = parsed.attachmentContext
        if (attachmentContext.length > 0) {
          payload.attachment_context = attachmentContext
          setStatusMessage(`Using attachment context from ${parsed.attachmentName}...`)
        } else {
          setStatusMessage('Attachment parsed but no useful content found. Sending chat text only...')
        }
        shouldClearAttachment = true
      }

      await streamChatFlow(
        payload,
        {
          onMeta: (meta) => {
            const nextSessionId = Number(meta.session_id)
            if (Number.isFinite(nextSessionId)) {
              sessionIdFromStream = nextSessionId
              setCurrentChatId(nextSessionId)
            }
          },
          onToken: (token) => {
            assistantReply += token
            setMessages((current) =>
              current.map((item) => (item.id === assistantMessageId ? { ...item, content: assistantReply, session: sessionIdFromStream ?? item.session } : item))
            )
          },
          onDone: (result) => {
            syncAssistantMessage(result)
          },
        }
      )

      console.debug('[chat] response', { sessionId: sessionIdFromStream, reply: assistantReply })

      if (!assistantReply) {
        throw new Error('Empty assistant response')
      }

      if (sessionIdFromStream) {
        setCurrentChatId(sessionIdFromStream)
        await Promise.all([refreshMessages(sessionIdFromStream), refreshSessionsAndNotify()])
      } else if (selectedSession?.id) {
        await refreshMessages(selectedSession.id)
      }

      setStatusMessage('Response saved to chat history.')
      return true
    } catch (error) {
      try {
        const fallbackResult = await apiPost<Record<string, unknown>>('/chat/handle_flow/', payload)

        if (fallbackResult.data) {
          console.debug('[chat] fallback response', fallbackResult.data)
          syncAssistantMessage(fallbackResult.data)

          if (sessionIdFromStream) {
            setCurrentChatId(sessionIdFromStream)
            await Promise.all([refreshMessages(sessionIdFromStream), refreshSessionsAndNotify()])
          } else if (selectedSession?.id) {
            await refreshMessages(selectedSession.id)
          }

          setStatusMessage('Response saved via non-streaming fallback.')
          return true
        }

        throw new Error(fallbackResult.error || 'Unable to send message.')
      } catch (fallbackError) {
        const messageText = fallbackError instanceof Error ? fallbackError.message : error instanceof Error ? error.message : 'Unable to send message.'
        setStatusMessage(messageText)
        setMessages((current) => current.filter((item) => item.id !== userMessageId && item.id !== assistantMessageId))
        shouldClearAttachment = false
        return false
      }
    } finally {
      if (shouldClearAttachment) {
        setAttachment(null)
      }

      setIsSending(false)
    }
  }

  function handleNewChat() {
    setCurrentChatId(null)
    setMessages([])
    setDraft('')
    setAttachment(null)
    setSelectedSubjectId(null)
    setStatusMessage('Ready for a new general chat.')
    setActiveTab('chats')
    appEvents.emit(EVENTS.CHAT_SESSIONS_UPDATED)
  }

  function handleSelectSubjectId(nextSubjectId: number | null) {
    if (nextSubjectId !== null && !allowedSubjectIds.has(nextSubjectId)) {
      setSelectedSubjectId(null)
      setCurrentChatId(null)
      setMessages([])
      setStatusMessage('Môn học này không còn được cấp quyền.')
      return
    }

    setSelectedSubjectId(nextSubjectId)

    if (nextSubjectId === null) {
      const nextGeneralSession = sessions.find((session) => session.subject == null) ?? null
      if (nextGeneralSession) {
        setCurrentChatId(nextGeneralSession.id)
        void refreshMessages(nextGeneralSession.id)
        return
      }

      setCurrentChatId(null)
      setMessages([])
      setStatusMessage('General chat mode is ready.')
      return
    }

    const nextSession = sessions.find((session) => session.subject === nextSubjectId) ?? null
    if (nextSession) {
      setCurrentChatId(nextSession.id)
      void refreshMessages(nextSession.id)
      return
    }

    setCurrentChatId(null)
    setMessages([])
    setStatusMessage('No prior chat found for this subject yet.')
  }

  function handleSelectSession(sessionId: number) {
    const nextSession = visibleSessions.find((session) => session.id === sessionId) ?? null

    if (nextSession?.subject && !allowedSubjectIds.has(nextSession.subject)) {
      setStatusMessage('Môn học này không còn được cấp quyền.')
      setCurrentChatId(null)
      setSelectedSubjectId(null)
      setMessages([])
      return
    }

    setCurrentChatId(sessionId)
    if (nextSession) {
      setSelectedSubjectId(nextSession.subject ?? null)
    }
    void refreshMessages(sessionId)
  }

  function handleOpenProfile() {
    navigate('/dashboard')
  }

  function handleOpenSettings() {
    navigate('/dashboard')
  }

  function handleQuickQuiz() {
    if (!selectedSubject) {
      setStatusMessage('Chọn một môn ở sidebar trước khi tạo quiz.')
      return
    }

    setDraft(`Hãy tạo cho tôi 5 câu trắc nghiệm về ${selectedSubject.subject_code} · ${selectedSubject.subject_name}.`)
    setStatusMessage('Prompt quiz đã được điền sẵn.')
  }

  function handleQuickExamSchedule() {
    setDraft('Tôi có lịch thi nào không?')
    setStatusMessage('Prompt lịch thi đã được điền sẵn.')
  }

  function handleSelectQuizSubject(nextSubjectId: number | null) {
    setSelectedSubjectId(nextSubjectId)
    setSelectedQuizId(null)
  }

  function handleSelectQuizItem(quiz: StudentQuizItem) {
    setSelectedSubjectId(quiz.subject)
    setSelectedQuizId(quiz.id)
  }

  const selectedSubjectQuizzes = useMemo(() => {
    return selectedSubjectId ? quizzes.filter((quiz) => quiz.subject === selectedSubjectId) : []
  }, [quizzes, selectedSubjectId])

  const selectedSubjectTotalCount = selectedSubjectId ? quizCountsBySubject[selectedSubjectId] ?? 0 : 0
  const selectedSubjectPendingCount = selectedSubjectId ? unfinishedQuizCountsBySubject[selectedSubjectId] ?? 0 : 0
  const selectedSubjectPendingQuizzes = selectedSubjectQuizzes.filter((quiz) => !quiz.has_attempted)
  const selectedSubjectCompletedQuizzes = selectedSubjectQuizzes.filter((quiz) => quiz.has_attempted)

  useEffect(() => {
    window.localStorage.setItem(CHAT_THEME_STORAGE_KEY, theme)
    document.documentElement.style.colorScheme = theme
  }, [theme])

  function handleLogout() {
    clearAuthSession()
    window.localStorage.removeItem(PINNED_CHAT_STORAGE_KEY)
    navigate('/login', { replace: true })
  }

  return (
    <div className="course-app-shell" data-theme={theme}>
      <div className={['course-sidebar-frame', sidebarOpen ? 'is-open' : ''].join(' ')}>
        <ChatSidebar
          isOpen={sidebarOpen}
          activeTab={sidebarActiveTab}
          search={search}
          onSearchChange={setSearch}
          user={user}
          subjects={subjects}
          selectedSubjectId={selectedSubjectId}
          onSelectSubjectId={handleSelectSubjectId}
          sessions={visibleSessions}
          documents={filteredDocuments}
          selectedSessionId={currentChatId}
          pinnedSessionIds={pinnedSessionIds}
          onTabChange={setActiveTab}
          onNewChat={handleNewChat}
          onSelectSession={handleSelectSession}
          onRenameSession={handleRenameSession}
          onDeleteSession={handleDeleteSession}
          onClearSessionMessages={handleClearSessionMessages}
          onTogglePinSession={handleTogglePinSession}
          onUploadDocument={handleSidebarDocumentUpload}
          onDeleteDocument={handleDeleteDocument}
          onOpenProfile={handleOpenProfile}
          onOpenSettings={handleOpenSettings}
          onLogout={handleLogout}
        />
      </div>
      {sidebarOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <div className="course-main">
        <header className="course-header">
          <button
            type="button"
            onClick={() => setSidebarOpen((current) => !current)}
            className="course-icon-button sidebar-toggle"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Open sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose className="h-5 w-5" /> : <PanelLeftOpen className="h-5 w-5" />}
          </button>

          <div className="course-header-title">
            <h1>
              {selectedSession?.title ?? 'New conversation'}
            </h1>
            {selectedSession?.subject ? (
              <p>
                Assistant replies include grounded sources when available.
              </p>
            ) : null}
          </div>

          <div className="course-top-nav">
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className={[
                'course-nav-tab',
                isChatRoute ? 'is-active' : '',
              ].join(' ')}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quizzes')}
              className={[
                'course-nav-tab',
                activeTab === 'quizzes' ? 'is-active' : '',
              ].join(' ')}
            >
              Quizzes
              {unfinishedQuizCount > 0 ? (
                <span className="course-quiz-count">
                  {unfinishedQuizCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className={[
                'course-nav-tab',
                isDashboardRoute ? 'is-active' : '',
              ].join(' ')}
            >
              Dashboard
            </button>
          </div>
          <button
            type="button"
            onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
            className="course-icon-button theme-toggle"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </header>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <ChatMessages
            isLoading={isLoading}
            isStreaming={isSending}
            messages={messages}
            selectedSession={selectedSession}
            selectedSubject={selectedSubject}
            onSuggestedPrompt={setDraft}
          />

          <ChatInput
            value={draft}
            onChange={setDraft}
            onSubmit={async () => {
              const nextDraft = draft
              setDraft('')
              const sent = await handleSendMessage(nextDraft)
              if (sent) {
                return
              }

              setDraft(nextDraft)
            }}
            onQuickQuiz={handleQuickQuiz}
            onQuickExamSchedule={handleQuickExamSchedule}
            isSending={isSending}
            isDisabled={isLoading || isSending}
            canSend={true}
            subjectLabel={selectedSubject ? `${selectedSubject.subject_code} · ${selectedSubject.subject_name}` : 'Chat chung'}
            canCreateQuiz={Boolean(selectedSubject)}
            provider={provider}
            onProviderChange={handleProviderChange}
            model={model}
            onModelChange={handleModelChange}
            attachment={attachment}
            onAttachmentChange={setAttachment}
            canUploadKnowledge={canManageKnowledge}
            statusMessage={statusMessage}
          />

          {activeTab === 'quizzes' ? (
            <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[6px]">
              <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-center p-4 xl:p-6">
                <div className="flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#343541] shadow-[0_30px_100px_rgba(0,0,0,0.45)]">
                  <QuizWorkspace
                    myChatQuizzes={myChatQuizzes}
                    subjects={subjects}
                    quizCountsBySubject={quizCountsBySubject}
                    unfinishedQuizCountsBySubject={unfinishedQuizCountsBySubject}
                    selectedQuiz={selectedQuiz}
                    selectedSubject={selectedSubject}
                    selectedSubjectId={selectedSubjectId}
                    selectedSubjectTotalCount={selectedSubjectTotalCount}
                    selectedSubjectPendingCount={selectedSubjectPendingCount}
                    selectedSubjectPendingQuizzes={selectedSubjectPendingQuizzes}
                    selectedSubjectCompletedQuizzes={selectedSubjectCompletedQuizzes}
                    showSubjectPanel={showSubjectPanel}
                    onToggleSubjectPanel={() => setShowSubjectPanel((current) => !current)}
                    onSelectQuiz={setSelectedQuizId}
                    onSelectQuizItem={handleSelectQuizItem}
                    onSelectSubject={handleSelectQuizSubject}
                    onBackToChat={() => setActiveTab('chats')}
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function QuizWorkspace({
  myChatQuizzes,
  subjects,
  quizCountsBySubject,
  unfinishedQuizCountsBySubject,
  selectedQuiz,
  selectedSubject,
  selectedSubjectId,
  selectedSubjectTotalCount,
  selectedSubjectPendingCount,
  selectedSubjectPendingQuizzes,
  selectedSubjectCompletedQuizzes,
  showSubjectPanel,
  onToggleSubjectPanel,
  onSelectQuiz,
  onSelectQuizItem,
  onSelectSubject,
  onBackToChat,
}: {
  myChatQuizzes: StudentQuizItem[]
  subjects: StudentSubjectItem[]
  quizCountsBySubject: Record<number, number>
  unfinishedQuizCountsBySubject: Record<number, number>
  selectedQuiz: StudentQuizItem | null
  selectedSubject: StudentSubjectItem | null
  selectedSubjectId: number | null
  selectedSubjectTotalCount: number
  selectedSubjectPendingCount: number
  selectedSubjectPendingQuizzes: StudentQuizItem[]
  selectedSubjectCompletedQuizzes: StudentQuizItem[]
  showSubjectPanel: boolean
  onToggleSubjectPanel: () => void
  onSelectQuiz: (quizId: number | null) => void
  onSelectQuizItem: (quiz: StudentQuizItem) => void
  onSelectSubject: (subjectId: number | null) => void
  onBackToChat: () => void
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<{ score?: number; total_questions?: number } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!selectedQuiz) {
      setAnswers({})
      setResult(null)
      setError('')
      return
    }

    const nextAnswers: Record<number, string> = {}
    selectedQuiz.questions?.forEach((_, index) => {
      nextAnswers[index] = ''
    })

    setAnswers(nextAnswers)
    setResult(null)
    setError('')
  }, [selectedQuiz?.id])

  const activeQuiz = selectedQuiz
  const answeredCount = Object.values(answers).filter(Boolean).length
  const totalQuestions = activeQuiz?.questions?.length ?? 0
  const allAnswered = Boolean(activeQuiz) && totalQuestions > 0 && answeredCount === totalQuestions
  const canSubmit = allAnswered && !activeQuiz?.has_attempted

  async function handleSubmit() {
    if (!activeQuiz) {
      return
    }

    if (activeQuiz.has_attempted) {
      setError('Quiz này đã được nộp rồi.')
      return
    }

    if (!canSubmit) {
      setError('Hãy trả lời hết tất cả câu hỏi trước khi nộp.')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const answersList = (activeQuiz.questions ?? [])
        .map((question, index) => ({
          question_index: index,
          selected_option: answers[index] || '',
        }))
        .filter((item) => item.selected_option)

      const response = await submitStudentQuiz(activeQuiz.id, answersList)
      if (response.data) {
        setResult(response.data)
        appEvents.emit(EVENTS.QUIZZES_UPDATED)
      } else {
        setError(response.error || 'Submit quiz failed.')
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Submit quiz failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#343541]">
      <div className="border-b border-white/10 px-4 py-4 xl:px-6">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Quizzes</p>
            <h2 className="mt-1 text-2xl font-semibold text-[#f7f7f8]">Làm quiz ngay trong chat</h2>
            <p className="mt-1 text-sm text-[#9a9aa5]">
              {selectedSubject ? `${selectedSubject.subject_code} · ${selectedSubject.subject_name}` : 'Chọn một môn ở sidebar để lọc quiz.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onBackToChat}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-[#ececf1] transition hover:bg-white/10"
          >
            Về chat
          </button>
        </div>
      </div>

      <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 gap-4 px-4 py-4 xl:px-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="min-h-0 overflow-y-auto rounded-[1.75rem] border border-white/10 bg-[#2f3034] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Quizzes của tôi</p>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#c5c5d2]">{myChatQuizzes.length}</span>
          </div>

          <div className="mt-3 space-y-2">
            {myChatQuizzes.length > 0 ? (
              myChatQuizzes.map((quiz) => (
                <button
                  key={`my-${quiz.id}`}
                  type="button"
                  onClick={() => onSelectQuizItem(quiz)}
                  className={[
                    'w-full rounded-2xl border px-4 py-3 text-left transition',
                    selectedQuiz?.id === quiz.id ? 'border-[#19a37f]/40 bg-[#19a37f]/10' : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]',
                  ].join(' ')}
                >
                  <p className="truncate text-sm font-semibold text-[#f7f7f8]">{quiz.title}</p>
                  <p className="mt-1 text-xs text-[#9a9aa5]">{quiz.subject_name ?? 'Quiz trong chat'}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-[11px] text-[#c5c5d2]">
                      {quiz.has_attempted ? 'Đã làm' : 'Chưa làm'}
                    </span>
                    <span className="text-[11px] text-[#9a9aa5]">{quiz.question_count ?? quiz.questions?.length ?? 0} câu</span>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[#9a9aa5]">
                Chưa có quiz nào được tạo trong chat.
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Môn học có quiz</p>
              <button
                type="button"
                onClick={onToggleSubjectPanel}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-[#ececf1] transition hover:bg-white/[0.08]"
              >
                {showSubjectPanel ? 'Ẩn' : 'Hiện'}
              </button>
            </div>

            {showSubjectPanel ? (
              <div className="mt-3 space-y-2">
                {subjects.length > 0 ? (
                  subjects.map((subject) => {
                    const totalCount = quizCountsBySubject[subject.id] ?? 0
                    const pendingCount = unfinishedQuizCountsBySubject[subject.id] ?? 0

                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => onSelectSubject(subject.id)}
                        className={[
                          'w-full rounded-2xl border px-4 py-3 text-left transition',
                          selectedSubjectId === subject.id ? 'border-[#19a37f]/40 bg-[#19a37f]/10' : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]',
                        ].join(' ')}
                      >
                        <p className="truncate text-sm font-semibold text-[#f7f7f8]">
                          {subject.subject_code} · {subject.subject_name}
                        </p>
                        <p className="mt-1 text-xs text-[#9a9aa5]">{totalCount > 0 ? 'Có quiz để xem' : 'Chưa có quiz'}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-[11px] text-[#c5c5d2]">
                            {totalCount} bài
                          </span>
                          {pendingCount > 0 ? (
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#ff6b6b] px-1.5 text-[11px] font-bold text-white">
                              {pendingCount}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    )
                  })
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[#9a9aa5]">
                    Chưa có môn học nào.
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-4 text-sm text-[#9a9aa5]">
                Danh sách môn học đang được ẩn.
              </div>
            )}
          </div>
        </aside>

        <section className="min-h-0 overflow-y-auto rounded-[1.75rem] border border-white/10 bg-[#40414f] p-4">
          {!selectedSubjectId ? (
            <div className="flex min-h-full items-center justify-center rounded-[1.4rem] border border-dashed border-white/10 bg-white/[0.03] p-8 text-center text-[#c5c5d2]">
              <div>
                <p className="text-lg font-semibold text-[#f7f7f8]">Chọn một môn học bên trái</p>
                <p className="mt-2 text-sm leading-6">
                  Bên trái sẽ hiện quizes của bạn và danh sách môn học. Bấm vào một môn để xem các quiz đã làm và chưa làm.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-full flex-col">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Quizzes theo môn</p>
                  <h3 className="mt-1 text-xl font-semibold text-[#f7f7f8]">
                    {selectedSubject?.subject_code} · {selectedSubject?.subject_name}
                  </h3>
                  <p className="mt-1 text-sm text-[#b4b4bd]">
                    {selectedSubjectTotalCount} bài · {selectedSubjectPendingCount} bài chưa làm
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onBackToChat}
                  className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-[#ececf1] transition hover:bg-white/10"
                >
                  Về chat
                </button>
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-[#f7f7f8]">Chưa làm</h4>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-[#c5c5d2]">{selectedSubjectPendingQuizzes.length}</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {selectedSubjectPendingQuizzes.length > 0 ? (
                      selectedSubjectPendingQuizzes.map((quiz) => (
                        <button
                          key={quiz.id}
                          type="button"
                          onClick={() => onSelectQuiz(quiz.id)}
                          className={[
                            'w-full rounded-2xl border px-4 py-3 text-left transition',
                            selectedQuiz?.id === quiz.id ? 'border-[#19a37f] bg-[#19a37f]/10' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]',
                          ].join(' ')}
                        >
                          <p className="text-sm font-semibold text-[#f7f7f8]">{quiz.title}</p>
                          <p className="mt-1 text-xs text-[#9a9aa5]">{quiz.chapter ? `Chương ${quiz.chapter} · ` : ''}{quiz.question_count ?? quiz.questions?.length ?? 0} câu</p>
                        </button>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[#9a9aa5]">
                        Không có quiz chưa làm.
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-[#f7f7f8]">Đã làm</h4>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-[#c5c5d2]">{selectedSubjectCompletedQuizzes.length}</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {selectedSubjectCompletedQuizzes.length > 0 ? (
                      selectedSubjectCompletedQuizzes.map((quiz) => (
                        <button
                          key={quiz.id}
                          type="button"
                          onClick={() => onSelectQuiz(quiz.id)}
                          className={[
                            'w-full rounded-2xl border px-4 py-3 text-left transition',
                            selectedQuiz?.id === quiz.id ? 'border-[#19a37f] bg-[#19a37f]/10' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]',
                          ].join(' ')}
                        >
                          <p className="text-sm font-semibold text-[#f7f7f8]">{quiz.title}</p>
                          <p className="mt-1 text-xs text-[#9a9aa5]">Đã làm quiz này</p>
                        </button>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[#9a9aa5]">
                        Chưa có quiz nào được làm.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-[1.5rem] border border-white/10 bg-black/20 p-4">
                {!activeQuiz ? (
                  <div className="flex min-h-[280px] items-center justify-center rounded-[1.2rem] border border-dashed border-white/10 bg-white/[0.03] p-8 text-center text-[#c5c5d2]">
                    <div>
                      <p className="text-lg font-semibold text-[#f7f7f8]">Chọn một quiz ở trên</p>
                      <p className="mt-2 text-sm leading-6">Danh sách bên trên đã tách rõ quiz đã làm và chưa làm. Bấm vào một quiz để mở phần làm bài.</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Quiz</p>
                        <h4 className="mt-1 text-xl font-semibold text-[#f7f7f8]">{activeQuiz.title}</h4>
                        <p className="mt-1 text-sm text-[#b4b4bd]">
                          {activeQuiz.chapter ? `Chương ${activeQuiz.chapter} · ` : ''}
                          {activeQuiz.questions?.length ?? 0} câu hỏi
                        </p>
                      </div>
                      <span className={['rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em]', activeQuiz.has_attempted ? 'border-white/10 bg-white/[0.04] text-[#c5c5d2]' : 'border-[#8df0d0]/30 bg-[#19a37f]/10 text-[#8df0d0]'].join(' ')}>
                        {activeQuiz.has_attempted ? 'Đã làm' : 'Chưa làm'}
                      </span>
                    </div>

                    <div className="mt-4 space-y-4">
                      {(activeQuiz.questions ?? []).map((question, questionIndex) => (
                        <div key={`${activeQuiz.id}-${questionIndex}`} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                          <p className="text-sm font-semibold text-[#f7f7f8]">
                            {questionIndex + 1}. {question.question}
                          </p>
                          <div className="mt-3 space-y-2">
                            {(question.options ?? []).map((option, optionIndex) => {
                              const optionLetter = String.fromCharCode(65 + optionIndex)
                              const selected = answers[questionIndex] === optionLetter

                              return (
                                <label
                                  key={`${activeQuiz.id}-${questionIndex}-${optionLetter}`}
                                  className={[
                                    'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition',
                                    selected ? 'border-[#19a37f] bg-[#19a37f]/10 text-[#f7f7f8]' : 'border-white/10 bg-white/[0.02] text-[#ececf1] hover:bg-white/[0.06]',
                                  ].join(' ')}
                                >
                                  <input
                                    type="radio"
                                    name={`quiz-${activeQuiz.id}-question-${questionIndex}`}
                                    value={optionLetter}
                                    checked={selected}
                                    onChange={() => setAnswers((current) => ({ ...current, [questionIndex]: optionLetter }))}
                                    disabled={activeQuiz.has_attempted}
                                    className="h-4 w-4"
                                  />
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[#f7f7f8]">
                                    {optionLetter}
                                  </span>
                                  <span className="flex-1">{option}</span>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#9a9aa5]">
                        Đã chọn {answeredCount}/{totalQuestions} câu. {activeQuiz.has_attempted ? 'Quiz này đã được nộp.' : allAnswered ? 'Đã sẵn sàng để nộp.' : 'Cần làm hết tất cả câu mới được nộp.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleSubmit()}
                        disabled={isSubmitting || !canSubmit}
                        className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#202123] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-[#ececf1]/50"
                      >
                        {isSubmitting ? 'Submitting...' : activeQuiz.has_attempted ? 'Đã nộp' : 'Submit Quiz'}
                      </button>
                    </div>

                    {error ? <p className="mt-3 text-sm text-[#ffb4b4]">{error}</p> : null}

                    {result ? (
                      <div className="mt-4 rounded-2xl border border-[#19a37f]/30 bg-[#19a37f]/10 p-4 text-sm text-[#c9ffe9]">
                        <p className="font-semibold">Quiz submitted</p>
                        <p className="mt-1">
                          Score: {result.score ?? 0}/{result.total_questions ?? activeQuiz.questions?.length ?? 0}
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
