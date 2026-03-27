import { startTransition, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import {
  BookIcon,
  CollapseIcon,
  ExpandIcon,
  MessagePlusIcon,
  SearchIcon,
  SendIcon,
  ServerIcon,
  SparklesIcon,
} from './components/icons/AppIcons'
import { ChatbotUISVG } from './components/icons/ChatbotUISVG'
import { MessageMarkdown } from './components/messages/MessageMarkdown'
import { bootstrapChat, getGuestId, loadMessages, sendMessage } from './lib/chatApi'
import type { ChatMessage, ChatSessionSummary, DataSource, SubjectOption } from './types/chat'

const sourceLabel: Record<DataSource, string> = {
  django: 'Django',
  mock: 'Mock',
}

const formatTime = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(value))

function App() {
  const [subjects, setSubjects] = useState<SubjectOption[]>([])
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [selectedSubjectCode, setSelectedSubjectCode] = useState('CS101')
  const [selectedSessionId, setSelectedSessionId] = useState<string>()
  const [sessionSource, setSessionSource] = useState<DataSource>('mock')
  const [subjectSource, setSubjectSource] = useState<DataSource>('mock')
  const [input, setInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [statusText, setStatusText] = useState('Loading chat workspace...')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false

    const initialize = async () => {
      const result = await bootstrapChat()
      if (cancelled) {
        return
      }

      setSubjects(result.subjects)
      setSessions(result.sessions)
      setSessionSource(result.sessionSource)
      setSubjectSource(result.subjectSource)
      setSelectedSubjectCode(result.subjects[0]?.code ?? 'CS101')

      if (result.sessions[0]) {
        setSelectedSessionId(result.sessions[0].id)
      } else {
        setMessages([])
      }

      setStatusText(
        result.sessionSource === 'django'
          ? 'Connected to Django chat backend.'
          : 'Backend not available. Running with mock data.',
      )
      setLoading(false)
    }

    void initialize()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const fetchSessionMessages = async () => {
      if (!selectedSessionId) {
        setMessages([])
        return
      }

      const nextMessages = await loadMessages(selectedSessionId, sessionSource === 'mock')
      if (cancelled) {
        return
      }

      setMessages(nextMessages)
    }

    void fetchSessionMessages()

    return () => {
      cancelled = true
    }
  }, [selectedSessionId, sessionSource])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const selectedSubject =
    subjects.find((item) => item.code === selectedSubjectCode) ??
    subjects[0] ?? {
      code: 'CS101',
      name: 'Computer Science Foundations',
      description: 'Default subject',
      source: 'mock' as const,
    }

  const activeSession = sessions.find((item) => item.id === selectedSessionId)

  const filteredSessions = useMemo(
    () =>
      sessions.filter((session) => {
        const haystack = `${session.title} ${session.preview} ${session.subjectCode}`.toLowerCase()
        return haystack.includes(searchTerm.trim().toLowerCase())
      }),
    [searchTerm, sessions],
  )

  const handleCreateNewChat = () => {
    startTransition(() => {
      setSelectedSessionId(undefined)
      setMessages([])
      setStatusText('Start a new conversation.')
    })
  }

  const handleSelectSession = (sessionId: string) => {
    startTransition(() => {
      setSelectedSessionId(sessionId)
      if (window.innerWidth < 960) {
        setSidebarOpen(false)
      }
    })
  }

  const submitCurrentMessage = async () => {
    const content = input.trim()

    if (!content || sending) {
      return
    }

    const optimisticSessionId = selectedSessionId ?? `draft-${Date.now()}`
    const optimisticUserMessage: ChatMessage = {
      id: `pending-user-${Date.now()}`,
      sessionId: optimisticSessionId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      source: sessionSource,
    }

    setInput('')
    setSending(true)
    setMessages((current) => [...current, optimisticUserMessage])
    setStatusText(
      sessionSource === 'django' ? 'Sending message to Django...' : 'Generating mock response...',
    )

    const result = await sendMessage({
      content,
      subject: selectedSubject,
      sessionId: selectedSessionId,
      preferMock: sessionSource === 'mock',
    })

    setMessages(result.messages)
    setSessions((current) => [result.session, ...current.filter((item) => item.id !== result.session.id)])
    setSelectedSessionId(result.session.id)
    setSelectedSubjectCode(result.session.subjectCode)
    setSessionSource(result.session.source)
    setStatusText(
      result.session.source === 'django'
        ? 'Synced with Django backend.'
        : 'Django unavailable. Continuing with mock data.',
    )
    setSending(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await submitCurrentMessage()
  }

  return (
    <div className="chatbot-ui-app">
      <aside className={`chatbot-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="chatbot-sidebar__header">
          <div className="chatbot-sidebar__brand">
            <ChatbotUISVG theme="dark" scale={0.16} />
            <div>
              <strong>Chatbot UI</strong>
              <span>Django adapter</span>
            </div>
          </div>
          <button type="button" className="icon-button mobile-only" onClick={() => setSidebarOpen(false)}>
            <CollapseIcon size={18} />
          </button>
        </div>

        <button type="button" className="primary-button" onClick={handleCreateNewChat}>
          <MessagePlusIcon size={18} />
          New Chat
        </button>

        <div className="chatbot-sidebar__search">
          <SearchIcon size={16} />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search chats..."
          />
        </div>

        <div className="sidebar-card">
          <div className="sidebar-card__header">
            <BookIcon size={16} />
            <span>Subject</span>
          </div>
          <select value={selectedSubjectCode} onChange={(event) => setSelectedSubjectCode(event.target.value)}>
            {subjects.map((subject) => (
              <option key={subject.code} value={subject.code}>
                {subject.code} · {subject.name}
              </option>
            ))}
          </select>
          <p>{selectedSubject.description}</p>
        </div>

        <div className="sidebar-badges">
          <span>{sourceLabel[sessionSource]}</span>
          <span>{sourceLabel[subjectSource]} subjects</span>
          <span>No Supabase</span>
        </div>

        <div className="chatbot-sidebar__list">
          {filteredSessions.length === 0 ? (
            <div className="sidebar-empty">
              <strong>No chats yet</strong>
              <p>Ask the first question to create a conversation.</p>
            </div>
          ) : (
            filteredSessions.map((session) => (
              <button
                key={session.id}
                type="button"
                className={`chat-session-item ${session.id === selectedSessionId ? 'is-active' : ''}`}
                onClick={() => handleSelectSession(session.id)}
              >
                <div className="chat-session-item__body">
                  <strong>{session.title}</strong>
                  <p>{session.preview}</p>
                </div>
                <div className="chat-session-item__meta">
                  <span>{session.subjectCode}</span>
                  <time dateTime={session.updatedAt}>{formatTime(session.updatedAt)}</time>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      <main className="chatbot-main">
        <header className="chatbot-main__topbar">
          <div className="chatbot-main__topbar-side">
            <button type="button" className="icon-button mobile-only" onClick={() => setSidebarOpen(true)}>
              <ExpandIcon size={18} />
            </button>
            <div className="topbar-chip">
              <ServerIcon size={15} />
              <span>{sourceLabel[sessionSource]} mode</span>
            </div>
          </div>

          <div className="chatbot-main__title">{activeSession?.title || 'New Chat'}</div>

          <div className="chatbot-main__topbar-side right">
            <div className="topbar-chip">
              <SparklesIcon size={15} />
              <span>{selectedSubject.code}</span>
            </div>
          </div>
        </header>

        {loading || messages.length === 0 ? (
          <section className="chatbot-empty">
            <div className="chatbot-empty__overlay left">
              <div className="topbar-chip">
                <ServerIcon size={15} />
                <span>{sourceLabel[sessionSource]} chat</span>
              </div>
            </div>

            <div className="chatbot-empty__overlay right">
              <div className="topbar-chip">
                <BookIcon size={15} />
                <span>{selectedSubject.code}</span>
              </div>
            </div>

            <div className="chatbot-empty__content">
              <ChatbotUISVG theme="dark" scale={0.24} />
              <h1>Chatbot UI</h1>
              <p>{loading ? 'Loading conversations...' : statusText}</p>
            </div>

            <form className="chatbot-composer" onSubmit={handleSubmit}>
              <textarea
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={`Ask anything about ${selectedSubject.code}...`}
              />
              <button type="submit" disabled={sending || !input.trim()}>
                <SendIcon size={16} />
              </button>
            </form>
          </section>
        ) : (
          <section className="chatbot-conversation">
            <div className="chatbot-conversation__scroll">
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`chat-message-row ${message.role === 'assistant' ? 'assistant' : 'user'}`}
                >
                  <div className="chat-message-row__inner">
                    <div className="chat-message-avatar">{message.role === 'assistant' ? 'AI' : 'U'}</div>
                    <div className="chat-message-content">
                      <div className="chat-message-content__meta">
                        <strong>{message.role === 'assistant' ? 'Assistant' : 'You'}</strong>
                        <span>{sourceLabel[message.source]}</span>
                        <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
                      </div>
                      <MessageMarkdown content={message.content} />
                    </div>
                  </div>
                </article>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="chatbot-footer">
              <div className="chatbot-footer__status">
                <span>{statusText}</span>
                <span>Guest {getGuestId().slice(0, 8)}</span>
              </div>

              <form className="chatbot-composer" onSubmit={handleSubmit}>
                <textarea
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      void submitCurrentMessage()
                    }
                  }}
                  placeholder={`Ask anything about ${selectedSubject.code}...`}
                />
                <button type="submit" disabled={sending || !input.trim()}>
                  <SendIcon size={16} />
                </button>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
