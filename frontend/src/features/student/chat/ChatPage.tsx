import { useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { ChatSidebar } from './ChatSidebar'
import { clearAuthSession, getAuthDisplayName, getAuthEmail, getAuthRole, hasAuthToken } from '../../../shared/lib/auth'
import { apiGet, apiPost, apiUpload, authFetch } from '../../../lib/dashboardApi'
import { ChatMessageItem, ChatMessageMetadata, ChatSessionItem, DocumentItem, SubjectItem, streamChatFlow } from '../../../lib/chatApi'
import { ChatProvider, coerceChatModel, getDefaultChatModel, normalizeChatProvider } from '../../../lib/chatModels'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'
import { getStudentSubjects, type StudentSubjectItem } from '../../../services/studentService'

type WorkspaceTab = 'chats' | 'knowledge'
const PINNED_CHAT_STORAGE_KEY = 'course-assistant.pinned-chat-sessions'

export function ChatPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const role = getAuthRole()
  const canManageKnowledge = role === 'ADMIN' || role === 'TEACHER'
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chats')
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState<ChatProvider>('gemini')
  const [model, setModel] = useState(getDefaultChatModel('gemini'))
  const [user] = useState(() => ({
    displayName: getAuthDisplayName() || getAuthEmail() || 'User',
    email: getAuthEmail(),
    role,
  }))
  const [subjects, setSubjects] = useState<StudentSubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [currentChatId, setCurrentChatId] = useState<number | null>(null)
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [pinnedSessionIds, setPinnedSessionIds] = useState<number[]>([])

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  const selectedSession = sessions.find((session) => session.id === currentChatId) ?? null
  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId) ?? null
  const isChatRoute = location.pathname.startsWith('/chat')
  const isDashboardRoute = location.pathname.startsWith('/dashboard')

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

      const [subjectsResult, sessionsResult, documentsResult] = await Promise.all([
        getStudentSubjects(),
        apiGet<ChatSessionItem[]>('/chat/sessions/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
      ])

      if (!active) {
        return
      }

      const nextSubjects = subjectsResult.data ?? []
      const nextSessions = sessionsResult.data ?? []
      const nextDocuments = documentsResult.data ?? []

      setSubjects(nextSubjects)
      setSessions(nextSessions)
      setDocuments(nextDocuments)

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

      const notes = [subjectsResult.error, sessionsResult.error, documentsResult.error].filter(Boolean)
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

    return () => {
      active = false
    }
  }, [location.key])

  async function refreshMessages(sessionId: number) {
    const result = await apiGet<ChatMessageItem[]>(`/chat/messages/?session_id=${sessionId}`)
    setMessages(result.data ?? [])
    if (result.error) {
      setStatusMessage(result.error)
    }
  }

  async function refreshSessions() {
    const result = await apiGet<ChatSessionItem[]>('/chat/sessions/')
    setSessions(result.data ?? [])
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

  async function uploadDocument(file: File, overrides: { title: string; fileType: string; description: string }) {
    if (!selectedSubject) {
      throw new Error('Choose a subject before uploading.')
    }

    const formData = new FormData()
    formData.append('subject', String(selectedSubject.id))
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
                },
              }
            : item
        )
      )
    }

    try {
      if (attachmentFile && canManageKnowledge) {
        await uploadDocument(attachmentFile, {
          title: attachmentFile.name.replace(/\.[^.]+$/, ''),
          fileType: 'REFERENCE',
          description: 'Uploaded from the chat composer',
        })
        shouldClearAttachment = true
        setStatusMessage('File uploaded to knowledge. Sending chat...')
      } else if (attachmentFile && !canManageKnowledge) {
        shouldClearAttachment = true
        setStatusMessage('Attachment preview only for students. Sending chat without ingestion...')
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
    const nextSession = sessions.find((session) => session.id === sessionId) ?? null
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

  function handleLogout() {
    clearAuthSession()
    window.localStorage.removeItem(PINNED_CHAT_STORAGE_KEY)
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#343541] text-[#ececf1]">
      <div className={['shrink-0 overflow-hidden transition-[width] duration-300', sidebarOpen ? 'w-[320px]' : 'w-0'].join(' ')}>
        <ChatSidebar
          isOpen={sidebarOpen}
          activeTab={activeTab}
          search={search}
          onSearchChange={setSearch}
          user={user}
          subjects={subjects}
          selectedSubjectId={selectedSubjectId}
          onSelectSubjectId={handleSelectSubjectId}
          sessions={sessions}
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

      <div className="flex min-w-0 flex-1 flex-col bg-[#343541]">
        <header className="flex items-center gap-3 border-b border-white/10 bg-[#343541]/95 px-4 py-3 backdrop-blur xl:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen((current) => !current)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#ececf1] transition hover:bg-white/10"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Open sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose className="h-5 w-5" /> : <PanelLeftOpen className="h-5 w-5" />}
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold text-[#f7f7f8]">
              {selectedSession?.title ?? 'New conversation'}
            </h1>
          </div>

          <div className="flex items-center rounded-full border border-white/10 bg-[#40414f] p-1 text-sm">
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className={[
                'rounded-full px-4 py-2 transition',
                isChatRoute ? 'bg-white text-[#202123]' : 'text-[#c5c5d2] hover:bg-white/5 hover:text-[#ececf1]',
              ].join(' ')}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className={[
                'rounded-full px-4 py-2 transition',
                isDashboardRoute ? 'bg-white text-[#202123]' : 'text-[#c5c5d2] hover:bg-white/5 hover:text-[#ececf1]',
              ].join(' ')}
            >
              Dashboard
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">
          <ChatMessages isLoading={isLoading} isStreaming={isSending} messages={messages} selectedSession={selectedSession} selectedSubject={selectedSubject} />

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
            isSending={isSending}
            isDisabled={isLoading || isSending}
              canSend={true}
              subjectLabel={selectedSubject ? `${selectedSubject.subject_code} · ${selectedSubject.subject_name}` : 'Chat chung'}
            provider={provider}
            onProviderChange={handleProviderChange}
            model={model}
            onModelChange={handleModelChange}
            attachment={attachment}
            onAttachmentChange={setAttachment}
            canUploadKnowledge={canManageKnowledge}
            statusMessage={statusMessage}
          />
        </div>
      </div>
    </div>
  )
}
