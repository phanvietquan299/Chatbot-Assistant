import { useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { Sidebar } from './Sidebar'
import { clearAuthSession, getAuthDisplayName, getAuthEmail, getAuthRole, hasAuthToken } from '../lib/auth'
import { apiGet, apiPost, apiUpload } from '../lib/dashboardApi'
import { ChatMessageItem, ChatMessageMetadata, ChatSessionItem, DocumentItem, SubjectItem, streamChatFlow } from '../lib/chatApi'
import { API_BASE_URL } from '../lib/auth'
import { ChatProvider, coerceChatModel, getDefaultChatModel, normalizeChatProvider } from '../lib/chatModels'

type WorkspaceTab = 'chats' | 'knowledge'
const PINNED_CHAT_STORAGE_KEY = 'course-assistant.pinned-chat-sessions'

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'MATH101', subject_name: 'Mathematics Basics', description: 'Sample subject for local fallback', credits: 3 },
  { id: 2, subject_code: 'CS101', subject_name: 'Computer Science Basics', description: 'Sample subject for local fallback', credits: 3 },
]

export function ChatLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const role = getAuthRole()
  const canManageKnowledge = role === 'ADMIN' || role === 'TEACHER'
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chats')
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState<ChatProvider>('openai')
  const [model, setModel] = useState(getDefaultChatModel('openai'))
  const [user] = useState(() => ({
    displayName: getAuthDisplayName() || getAuthEmail() || 'User',
    email: getAuthEmail(),
    role,
  }))
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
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
  const activeSubject = selectedSubject ?? subjects[0] ?? null
  const isChatRoute = location.pathname.startsWith('/chat')
  const isDashboardRoute = location.pathname.startsWith('/dashboard')

  const filteredSessions = useMemo(() => {
    const term = search.trim().toLowerCase()
    return [...sessions]
      .filter((session) => {
        if (selectedSubjectId && session.subject !== selectedSubjectId) {
          return false
        }

        const subjectLabel = subjects.find((subject) => subject.id === session.subject)
        return [session.title, subjectLabel?.subject_code, subjectLabel?.subject_name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term)
      })
      .sort((left, right) => {
        const leftPinned = pinnedSessionIds.includes(left.id)
        const rightPinned = pinnedSessionIds.includes(right.id)

        if (leftPinned !== rightPinned) {
          return leftPinned ? -1 : 1
        }

        return new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
      })
  }, [search, sessions, subjects, selectedSubjectId, pinnedSessionIds])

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

      const [subjectsResult, sessionsResult, documentsResult] = await Promise.all([
        apiGet<SubjectItem[]>('/subjects/manage/'),
        apiGet<ChatSessionItem[]>('/chat/sessions/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
      ])

      if (!active) {
        return
      }

      const nextSubjects = subjectsResult.data && subjectsResult.data.length > 0 ? subjectsResult.data : fallbackSubjects
      const nextSessions = sessionsResult.data ?? []
      const nextDocuments = documentsResult.data ?? []

      setSubjects(nextSubjects)
      setSessions(nextSessions)
      setDocuments(nextDocuments)

      const initialSession = nextSessions[0] ?? null
      if (initialSession) {
        setCurrentChatId(initialSession.id)
        const initialSubjectExists = nextSubjects.some((subject) => subject.id === initialSession.subject)
        setSelectedSubjectId(initialSubjectExists ? initialSession.subject : nextSubjects[0]?.id ?? initialSession.subject)
        await loadMessages(initialSession.id)
      } else {
        setCurrentChatId(null)
        setSelectedSubjectId(nextSubjects[0]?.id ?? null)
        setMessages([])
      }

      const notes = [subjectsResult.error, sessionsResult.error, documentsResult.error].filter(Boolean)
      setStatusMessage(notes.length > 0 ? notes.join(' | ') : '')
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
  }, [])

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

  async function refreshDocuments() {
    const result = await apiGet<DocumentItem[]>('/documents/uploads/')
    setDocuments(result.data ?? [])
    if (result.error) {
      setStatusMessage(result.error)
    }
  }

  async function mutate(path: string, method: 'DELETE' | 'PATCH', body?: Record<string, unknown>) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken') ?? ''}`,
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
    await refreshSessions()
    setStatusMessage('Chat renamed.')
  }

  async function handleDeleteSession(sessionId: number) {
    await mutate(`/chat/sessions/${sessionId}/`, 'DELETE')
    persistPinnedSessions(pinnedSessionIds.filter((value) => value !== sessionId))

    if (currentChatId === sessionId) {
      setCurrentChatId(null)
      setMessages([])
    }

    await refreshSessions()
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

    await refreshDocuments()
  }

  async function handleSidebarDocumentUpload(payload: { file: File; title: string; fileType: string; description: string }) {
    await uploadDocument(payload.file, payload)
    setStatusMessage('Document uploaded to the subject knowledge base.')
  }

  async function handleDeleteDocument(documentId: number) {
    await mutate(`/documents/uploads/${documentId}/`, 'DELETE')
    await refreshDocuments()
    setStatusMessage('Document removed from knowledge.')
  }

  async function handleSendMessage(message: string): Promise<boolean> {
    const trimmedMessage = message.trim()
    const attachmentFile = attachment
    const chatPrompt = trimmedMessage || (attachmentFile ? `Please analyze the attached document: ${attachmentFile.name}` : '')
    const subjectForSend = selectedSubject ?? subjects[0] ?? null

    if (!chatPrompt) {
      setStatusMessage('Type a message or attach a file first.')
      return false
    }

    if (!subjectForSend) {
      setStatusMessage('Choose a subject before sending.')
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
    const payload = {
      message: chatPrompt,
      session_id: selectedSession?.id ?? undefined,
      subject_code: subjectForSend.subject_code,
      provider,
      model,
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
            assistantReply = assistantReply ? `${assistantReply} ${token}` : token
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
        await Promise.all([refreshSessions(), refreshMessages(sessionIdFromStream)])
      } else if (selectedSession?.id) {
        await refreshMessages(selectedSession.id)
      }

      setStatusMessage('Response saved to chat history.')
      return true
    } catch (error) {
      try {
        const fallbackResult = await apiPost<Record<string, unknown>>('/chat/handle-flow/', payload)

        if (fallbackResult.data) {
          console.debug('[chat] fallback response', fallbackResult.data)
          syncAssistantMessage(fallbackResult.data)

          if (sessionIdFromStream) {
            setCurrentChatId(sessionIdFromStream)
            await Promise.all([refreshSessions(), refreshMessages(sessionIdFromStream)])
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
    setStatusMessage('Ready for a new subject-focused chat.')
    setActiveTab('chats')
  }

  function handleSelectSubjectId(nextSubjectId: number) {
    setSelectedSubjectId(nextSubjectId)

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
      setSelectedSubjectId(nextSession.subject)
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
        <Sidebar
          isOpen={sidebarOpen}
          activeTab={activeTab}
          search={search}
          onSearchChange={setSearch}
          user={user}
          subjects={subjects}
          selectedSubjectId={selectedSubjectId}
          onSelectSubjectId={handleSelectSubjectId}
          sessions={filteredSessions}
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
          <ChatMessages isLoading={isLoading} messages={messages} selectedSession={selectedSession} selectedSubject={selectedSubject} />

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
            canSend={Boolean(activeSubject)}
            subjectLabel={activeSubject ? `${activeSubject.subject_code} · ${activeSubject.subject_name}` : ''}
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
