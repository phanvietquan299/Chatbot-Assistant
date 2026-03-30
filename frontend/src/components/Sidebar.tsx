import type { ReactNode } from 'react'
import { useMemo } from 'react'
import type { ChatSessionItem, DocumentItem, QuizItem, SubjectItem } from '../lib/chatApi'
import { getAuthRole } from '../lib/auth'

type WorkspaceTab = 'sessions' | 'knowledge' | 'quizzes' | 'settings'

interface SidebarProps {
  isOpen: boolean
  activeTab: WorkspaceTab
  search: string
  onSearchChange: (value: string) => void
  sessions: ChatSessionItem[]
  documents: DocumentItem[]
  quizzes: QuizItem[]
  subjects: SubjectItem[]
  selectedSessionId: number | null
  selectedSubjectCode: string
  provider: string
  model: string
  onTabChange: (tab: WorkspaceTab) => void
  onToggleSidebar: () => void
  onNewChat: () => void
  onSelectSession: (sessionId: number) => void
  onSelectSubjectCode: (value: string) => void
  onProviderChange: (value: string) => void
  onModelChange: (value: string) => void
  onLogout: () => void
  onGoDashboard: () => void
}

export function Sidebar({
  isOpen,
  activeTab,
  search,
  onSearchChange,
  sessions,
  documents,
  quizzes,
  subjects,
  selectedSessionId,
  selectedSubjectCode,
  provider,
  model,
  onTabChange,
  onToggleSidebar,
  onNewChat,
  onSelectSession,
  onSelectSubjectCode,
  onProviderChange,
  onModelChange,
  onLogout,
  onGoDashboard,
}: SidebarProps) {
  const role = getAuthRole()
  const subjectLookup = useMemo(() => new Map(subjects.map((subject) => [subject.id, subject])), [subjects])

  return (
    <aside
      className={[
        'fixed inset-y-0 left-0 z-40 flex h-full w-[340px] flex-col border-r border-white/10 bg-[#070707]/96 text-white backdrop-blur-xl transition-transform duration-300 md:relative md:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
      ].join(' ')}
    >
      <div className="border-b border-white/10 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Chat workspace</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white">Study Copilot</h2>
            <p className="mt-1 text-sm text-white/55">Chat, quiz, documents, and citations in one sidebar.</p>
          </div>
          <button
            type="button"
            onClick={onToggleSidebar}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 md:hidden"
          >
            {isOpen ? 'Close' : 'Open'}
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onNewChat}
            className="flex-1 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-white/90"
          >
            + New chat
          </button>
          <button
            type="button"
            onClick={onGoDashboard}
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Dashboard
          </button>
        </div>
      </div>

      <div className="border-b border-white/10 px-4 py-4">
        <label className="mb-2 block text-[11px] uppercase tracking-[0.3em] text-white/40">Search workspace</label>
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search sessions, docs, quizzes..."
          className="h-11 w-full rounded-2xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-white/25"
        />
      </div>

      <div className="grid grid-cols-4 gap-2 border-b border-white/10 px-4 py-3 text-[11px] uppercase tracking-[0.22em] text-white/45">
        <TabButton active={activeTab === 'sessions'} label="Sessions" onClick={() => onTabChange('sessions')} />
        <TabButton active={activeTab === 'knowledge'} label="Knowledge" onClick={() => onTabChange('knowledge')} />
        <TabButton active={activeTab === 'quizzes'} label="Quiz" onClick={() => onTabChange('quizzes')} />
        <TabButton active={activeTab === 'settings'} label="Settings" onClick={() => onTabChange('settings')} />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {activeTab === 'sessions' ? (
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.3em] text-white/40">Choose subject</p>
            <div className="space-y-2">
              {subjects.map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => onSelectSubjectCode(subject.subject_code)}
                  className={[
                    'w-full rounded-2xl border px-4 py-3 text-left transition',
                    selectedSubjectCode === subject.subject_code
                      ? 'border-sky-400/30 bg-sky-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-white/85 hover:bg-white/10',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{subject.subject_code}</p>
                      <p className="mt-1 text-xs text-white/55">{subject.subject_name}</p>
                    </div>
                    <span className="text-[11px] text-white/35">{subject.credits ?? 0} cr</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <p className="mb-3 text-[11px] uppercase tracking-[0.3em] text-white/40">Recent sessions</p>
              <div className="space-y-2">
                {sessions.map((session) => {
                  const subject = subjectLookup.get(session.subject)
                  const active = selectedSessionId === session.id

                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => onSelectSession(session.id)}
                      className={[
                        'w-full rounded-2xl border px-4 py-3 text-left transition',
                        active ? 'border-white/20 bg-white text-black' : 'border-white/10 bg-white/5 text-white hover:bg-white/10',
                      ].join(' ')}
                    >
                      <p className="text-sm font-semibold truncate">{session.title}</p>
                      <p className={['mt-1 text-xs', active ? 'text-black/55' : 'text-white/50'].join(' ')}>
                        {subject?.subject_code ?? 'Unknown subject'} · {new Date(session.created_at).toLocaleDateString()}
                      </p>
                    </button>
                  )
                })}
                {sessions.length === 0 ? <EmptyState text="No sessions yet. Start a new conversation." /> : null}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'knowledge' ? (
          <div className="space-y-3">
            <SectionTitle title="Documents" subtitle="Backend upload list" />
            <div className="space-y-2">
              {documents.map((document) => {
                const subject = subjectLookup.get(document.subject)
                return (
                  <div key={document.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-sm font-semibold text-white">{document.title}</p>
                    <p className="mt-1 text-xs text-white/55">{subject?.subject_code ?? 'Unknown subject'} · {document.file_type}</p>
                  </div>
                )
              })}
              {documents.length === 0 ? <EmptyState text="No documents loaded." /> : null}
            </div>

            <div className="pt-3">
              <SectionTitle title="What to ask" subtitle="Use natural language and let the backend route the tool." />
              <div className="mt-2 space-y-2 text-sm text-white/70">
                <Tip text="Hỏi nội dung bài học để RAG trả lời kèm citation." />
                <Tip text="Hỏi lịch thi để backend dùng SQL exam schedule tool." />
                <Tip text="Yêu cầu tóm tắt tài liệu theo chương hoặc trang." />
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'quizzes' ? (
          <div className="space-y-3">
            <SectionTitle title="Quizzes" subtitle="Generated and manual practice sets" />
            <div className="space-y-2">
              {quizzes.map((quiz) => {
                const subject = subjectLookup.get(quiz.subject)
                return (
                  <div key={quiz.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-sm font-semibold text-white">{quiz.title}</p>
                    <p className="mt-1 text-xs text-white/55">{subject?.subject_code ?? 'Unknown subject'} · {quiz.question_count ?? quiz.questions?.length ?? 0} questions</p>
                  </div>
                )
              })}
              {quizzes.length === 0 ? <EmptyState text="No quizzes loaded yet." /> : null}
            </div>
          </div>
        ) : null}

        {activeTab === 'settings' ? (
          <div className="space-y-4">
            <SectionTitle title="Model routing" subtitle="Switch provider and model without leaving chat." />
            <FieldLabel label="Provider">
              <select value={provider} onChange={(event) => onProviderChange(event.target.value)} className="h-11 w-full rounded-2xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none">
                <option value="contextual">Contextual</option>
                <option value="openai">OpenAI</option>
                <option value="gemini">Gemini</option>
                <option value="ollama">Ollama</option>
              </select>
            </FieldLabel>

            <FieldLabel label="Model">
              <select value={model} onChange={(event) => onModelChange(event.target.value)} className="h-11 w-full rounded-2xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none">
                <option value="gpt-4-turbo-preview">gpt-4-turbo-preview</option>
                <option value="gpt-4o-mini">gpt-4o-mini</option>
                <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                <option value="llama3.1">llama3.1</option>
                <option value="mistral">mistral</option>
              </select>
            </FieldLabel>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/65">
              Dashboard route: {role ? `/${role.toLowerCase()}` : '/chat'}
            </div>
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/10 p-4">
        <button type="button" onClick={onLogout} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
          Logout
        </button>
      </div>
    </aside>
  )
}

function TabButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'rounded-xl border px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] transition',
        active ? 'border-white/20 bg-white text-black' : 'border-white/10 bg-white/5 text-white/55 hover:bg-white/10',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 text-xs leading-5 text-white/50">{subtitle}</p>
    </div>
  )
}

function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] uppercase tracking-[0.25em] text-white/40">{label}</span>
      {children}
    </label>
  )
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 px-4 py-3 text-sm text-white/45">{text}</div>
}

function Tip({ text }: { text: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">{text}</div>
}
