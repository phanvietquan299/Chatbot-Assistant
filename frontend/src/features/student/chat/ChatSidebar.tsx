import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpenText, ChevronDown, CircleUserRound, FileText, GraduationCap, LogOut, MessageSquareText, Plus, Search, Settings2, Shield, Trash2, Upload, X } from 'lucide-react'
import { ChatMessage } from './ChatMessage'
import type { ChatSessionItem, DocumentItem, SubjectItem } from '../../../lib/chatApi'
import { API_BASE_URL, getAuthDisplayName, getAuthEmail, getAuthRole } from '../../../shared/lib/auth'

type WorkspaceTab = 'chats' | 'knowledge'

interface SidebarProps {
  isOpen: boolean
  activeTab: WorkspaceTab
  search: string
  onSearchChange: (value: string) => void
  user: {
    displayName: string
    email: string
    role: string | null
  }
  subjects: SubjectItem[]
  selectedSubjectId: number | null
  onSelectSubjectId: (value: number | null) => void
  sessions: ChatSessionItem[]
  documents: DocumentItem[]
  selectedSessionId: number | null
  pinnedSessionIds: number[]
  onTabChange: (tab: WorkspaceTab) => void
  onNewChat: () => void
  onSelectSession: (sessionId: number) => void
  onRenameSession: (sessionId: number, nextTitle: string) => void | Promise<void>
  onDeleteSession: (sessionId: number) => void | Promise<void>
  onClearSessionMessages: (sessionId: number) => void | Promise<void>
  onTogglePinSession: (sessionId: number) => void
  onUploadDocument: (payload: { file: File; title: string; fileType: string; description: string }) => Promise<void>
  onDeleteDocument: (documentId: number) => Promise<void>
  onOpenProfile: () => void
  onOpenSettings: () => void
  onLogout: () => void
}

function formatDate(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp))
}

function formatFileSize(size?: number | null) {
  if (!size) {
    return '0 KB'
  }

  if (size < 1024) {
    return `${size} B`
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function getDocumentUrl(path?: string | null) {
  if (!path) {
    return ''
  }

  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }

  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function ChatSidebar({
  isOpen,
  activeTab,
  search,
  onSearchChange,
  user,
  subjects,
  selectedSubjectId,
  onSelectSubjectId,
  sessions,
  documents,
  selectedSessionId,
  pinnedSessionIds,
  onTabChange,
  onNewChat,
  onSelectSession,
  onRenameSession,
  onDeleteSession,
  onClearSessionMessages,
  onTogglePinSession,
  onUploadDocument,
  onDeleteDocument,
  onOpenProfile,
  onOpenSettings,
  onLogout,
}: SidebarProps) {
  const role = getAuthRole()
  const canManageKnowledge = role === 'ADMIN' || role === 'TEACHER'
  const subjectLookup = useMemo(() => new Map(subjects.map((subject) => [subject.id, subject])), [subjects])
  const selectedSubject = selectedSubjectId ? subjectLookup.get(selectedSubjectId) ?? null : null
  const [generalChatsHidden, setGeneralChatsHidden] = useState(false)
  const searchTerm = search.trim().toLowerCase()

  const subjectSessions = useMemo(() => {
    if (!selectedSubjectId) {
      return []
    }

    return [...sessions]
      .filter((session) => session.subject === selectedSubjectId)
      .filter((session) => !searchTerm || [session.title, selectedSubject?.subject_code, selectedSubject?.subject_name].filter(Boolean).join(' ').toLowerCase().includes(searchTerm))
      .sort((left, right) => {
        const leftPinned = pinnedSessionIds.includes(left.id)
        const rightPinned = pinnedSessionIds.includes(right.id)

        if (leftPinned !== rightPinned) {
          return leftPinned ? -1 : 1
        }

        return new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
      })
  }, [sessions, pinnedSessionIds, selectedSubjectId, searchTerm, selectedSubject])

  const generalSessions = useMemo(() => {
    return [...sessions]
      .filter((session) => session.subject == null)
      .filter((session) => !searchTerm || session.title.toLowerCase().includes(searchTerm))
      .sort((left, right) => {
        const leftPinned = pinnedSessionIds.includes(left.id)
        const rightPinned = pinnedSessionIds.includes(right.id)

        if (leftPinned !== rightPinned) {
          return leftPinned ? -1 : 1
        }

        return new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
      })
  }, [sessions, pinnedSessionIds, searchTerm])

  const subjectDocuments = useMemo(() => {
    if (!selectedSubjectId) {
      return []
    }

    return [...documents]
      .filter((doc) => doc.subject === selectedSubjectId)
      .filter((doc) => !searchTerm || [doc.title, doc.file_type].filter(Boolean).join(' ').toLowerCase().includes(searchTerm))
      .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime())
  }, [documents, selectedSubjectId, searchTerm])
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadFileType, setUploadFileType] = useState('REFERENCE')
  const [uploadMessage, setUploadMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement | null>(null)
  const displayName = user.displayName || getAuthDisplayName() || getAuthEmail() || 'User'
  const email = user.email || getAuthEmail()
  const avatarLabel =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'U'

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!userMenuRef.current?.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  return (
    <aside
      className={[
        'course-sidebar fixed inset-y-0 left-0 z-40 flex h-full w-[320px] flex-col border-r border-white/10 bg-[#202123] text-[#ececf1] transition-transform duration-300 md:static md:w-full',
        isOpen ? 'translate-x-0' : '-translate-x-full',
      ].join(' ')}
    >
      <div className="sidebar-top border-b border-white/10 p-4">
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark"><GraduationCap /></span>
          <span>Course Assistant</span>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="sidebar-new-chat mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[#202123] transition hover:bg-white/90"
        >
          <Plus className="h-4 w-4" />
          New chat
        </button>
      </div>

      <div className="sidebar-controls border-b border-white/10 p-4">
        <label className="mb-2 block text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Subject</label>
        <div className="relative">
          <select
            value={selectedSubjectId ?? ''}
            onChange={(event) => {
              if (!event.target.value) {
                onSelectSubjectId(null)
                return
              }

              const nextValue = Number(event.target.value)
              if (Number.isFinite(nextValue)) {
                onSelectSubjectId(nextValue)
              }
            }}
            className="subject-select h-11 w-full appearance-none rounded-2xl border border-white/10 bg-[#343541] px-4 pr-10 text-sm text-[#ececf1] outline-none transition focus:border-white/25"
          >
            <option value="">Chat chung</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.subject_code} · {subject.subject_name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a9aa5]" />
        </div>

        <p className="sidebar-subject-hint mt-2 text-xs leading-5 text-[#9a9aa5]">Chat history and knowledge are filtered by the selected subject.</p>

        <div className="sidebar-tabs mt-4 flex overflow-hidden rounded-2xl border border-white/10 bg-[#2f3034] p-1 text-sm">
          <TabButton active={activeTab === 'chats'} icon={<MessageSquareText className="h-4 w-4" />} label="Chats" onClick={() => onTabChange('chats')} />
          <TabButton active={activeTab === 'knowledge'} icon={<BookOpenText className="h-4 w-4" />} label="Knowledge" onClick={() => onTabChange('knowledge')} />
        </div>
      </div>

      <div className="sidebar-content min-h-0 flex-1 overflow-y-auto p-4">
        <div className="sidebar-search relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a9aa5]" />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search chats or files"
            className="h-11 w-full rounded-2xl border border-white/10 bg-[#343541] pl-10 pr-4 text-sm text-[#ececf1] outline-none placeholder:text-[#9a9aa5] focus:border-white/25"
          />
        </div>

        {activeTab === 'chats' ? (
          <div className="mt-4 space-y-4">
            <div className={['sidebar-subject-session-group', selectedSubject ? '' : 'is-empty'].join(' ')}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">
                  {selectedSubject ? 'Conversations in this course' : 'Conversations'}
                </p>
                <span className="text-[11px] text-[#6f7280]">{subjectSessions.length}</span>
              </div>

              {selectedSubject ? (
                subjectSessions.length > 0 ? (
                  <div className="space-y-2">
                    {subjectSessions.map((session) => (
                      <ChatMessage
                        key={session.id}
                        session={session}
                        subject={subjectLookup.get(session.subject ?? 0) ?? null}
                        isActive={selectedSessionId === session.id}
                        isPinned={pinnedSessionIds.includes(session.id)}
                        onSelect={() => onSelectSession(session.id)}
                        onRename={async () => {
                          const nextTitle = window.prompt('Rename chat', session.title)?.trim()
                          if (!nextTitle || nextTitle === session.title) {
                            return
                          }

                          await onRenameSession(session.id, nextTitle)
                        }}
                        onDelete={async () => {
                          await onDeleteSession(session.id)
                        }}
                        onClearMessages={async () => {
                          await onClearSessionMessages(session.id)
                        }}
                        onTogglePin={() => onTogglePinSession(session.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={<MessageSquareText className="h-4 w-4" />} text="No chats for this subject yet." />
                )
              ) : (
                <EmptyState icon={<MessageSquareText className="h-4 w-4" />} text="Chọn một subject ở trên để xem lịch sử chat theo môn." />
              )}
            </div>

            <div className="sidebar-general-session-group">
              <button
                type="button"
                onClick={() => setGeneralChatsHidden((current) => !current)}
                className="flex w-full items-center justify-between gap-3 rounded-[1.15rem] px-1 py-1 text-left transition hover:text-white"
              >
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Recent conversations</p>
                </div>
                <ChevronDown className={['h-4 w-4 transition-transform', generalChatsHidden ? '-rotate-90' : 'rotate-0'].join(' ')} />
              </button>

              {!generalChatsHidden ? (
                <div className="mt-3 space-y-2">
                  {generalSessions.length > 0 ? (
                    generalSessions.map((session) => (
                      <ChatMessage
                        key={session.id}
                        session={session}
                        subject={null}
                        isActive={selectedSessionId === session.id}
                        isPinned={pinnedSessionIds.includes(session.id)}
                        onSelect={() => onSelectSession(session.id)}
                        onRename={async () => {
                          const nextTitle = window.prompt('Rename chat', session.title)?.trim()
                          if (!nextTitle || nextTitle === session.title) {
                            return
                          }

                          await onRenameSession(session.id, nextTitle)
                        }}
                        onDelete={async () => {
                          await onDeleteSession(session.id)
                        }}
                        onClearMessages={async () => {
                          await onClearSessionMessages(session.id)
                        }}
                        onTogglePin={() => onTogglePinSession(session.id)}
                      />
                    ))
                  ) : (
                    <EmptyState icon={<MessageSquareText className="h-4 w-4" />} text="Chưa có đoạn chat chung nào." />
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {!selectedSubject ? (
              <div className="rounded-[1.5rem] border border-white/10 bg-[#2f3034] p-4 text-sm text-[#c5c5d2]">
                <p className="font-semibold text-[#f7f7f8]">Select a Subject</p>
                <p className="mt-2 leading-6">Choose a subject from the dropdown to view knowledge documents for that course.</p>
              </div>
            ) : null}
            {canManageKnowledge ? (
              <form
                className="rounded-[1.5rem] border border-white/10 bg-[#2f3034] p-4"
                onSubmit={async (event) => {
                  event.preventDefault()

                  if (!selectedSubject || !uploadFile) {
                    setUploadMessage('Choose a subject and file first.')
                    return
                  }

                  try {
                    setUploadMessage('')
                    await onUploadDocument({
                      file: uploadFile,
                      title: uploadTitle.trim() || uploadFile.name.replace(/\.[^.]+$/, ''),
                      fileType: uploadFileType,
                      description: uploadDescription.trim(),
                    })
                    setUploadFile(null)
                    setUploadTitle('')
                    setUploadDescription('')
                    setUploadFileType('REFERENCE')
                    setUploadMessage('Document uploaded to knowledge.')
                  } catch (error) {
                    setUploadMessage(error instanceof Error ? error.message : 'Upload failed.')
                  }
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#f7f7f8]">Upload knowledge</p>
                    <p className="mt-1 text-xs text-[#9a9aa5]">PDF, DOCX, TXT for the selected subject.</p>
                  </div>
                  <Shield className="h-4 w-4 text-[#9a9aa5]" />
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null
                    setUploadFile(file)
                    if (file) {
                      setUploadTitle(file.name.replace(/\.[^.]+$/, ''))
                    }
                    event.currentTarget.value = ''
                  }}
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-[#ececf1] transition hover:border-white/25 hover:bg-white/10"
                >
                  <Upload className="h-4 w-4" />
                  {uploadFile ? 'Replace file' : 'Choose file'}
                </button>

                {uploadFile ? (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-[#ececf1]">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{uploadFile.name}</p>
                      <p className="text-xs text-[#9a9aa5]">{uploadFile.type || 'unknown type'} · {formatFileSize(uploadFile.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadFile(null)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#ececf1] transition hover:bg-white/10"
                      aria-label="Remove file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}

                <input
                  value={uploadTitle}
                  onChange={(event) => setUploadTitle(event.target.value)}
                  placeholder="File title"
                  className="mt-3 h-11 w-full rounded-2xl border border-white/10 bg-[#343541] px-4 text-sm text-[#ececf1] outline-none placeholder:text-[#9a9aa5] focus:border-white/25"
                />

                <select
                  value={uploadFileType}
                  onChange={(event) => setUploadFileType(event.target.value)}
                  className="mt-3 h-11 w-full rounded-2xl border border-white/10 bg-[#343541] px-4 text-sm text-[#ececf1] outline-none focus:border-white/25"
                >
                  <option value="LECTURE">Lecture</option>
                  <option value="ASSIGNMENT">Assignment</option>
                  <option value="EXAM">Exam paper</option>
                  <option value="REFERENCE">Reference</option>
                  <option value="OTHER">Other</option>
                </select>

                <textarea
                  value={uploadDescription}
                  onChange={(event) => setUploadDescription(event.target.value)}
                  placeholder="Optional description"
                  rows={3}
                  className="mt-3 w-full resize-none rounded-2xl border border-white/10 bg-[#343541] px-4 py-3 text-sm text-[#ececf1] outline-none placeholder:text-[#9a9aa5] focus:border-white/25"
                />

                <button
                  type="submit"
                  disabled={!uploadFile}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[#202123] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/30"
                >
                  Upload to knowledge
                </button>

                {uploadMessage ? <p className="mt-3 text-sm text-[#c5c5d2]">{uploadMessage}</p> : null}
              </form>
            ) : (
              <div className="rounded-[1.5rem] border border-white/10 bg-[#2f3034] p-4 text-sm text-[#c5c5d2]">
                <p className="font-semibold text-[#f7f7f8]">Knowledge</p>
                <p className="mt-2 leading-6">Students can browse and preview subject documents. Upload and delete are reserved for Teacher/Admin.</p>
              </div>
            )}

            <div className="space-y-2">
              {subjectDocuments.length > 0 ? (
                subjectDocuments.map((document) => {
                  const subject = subjectLookup.get(document.subject)
                  const fileUrl = getDocumentUrl(document.file)

                  return (
                    <article key={document.id} className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4 transition hover:border-white/20 hover:bg-white/10">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#ececf1]">
                          <FileText className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          {fileUrl ? (
                            <a href={fileUrl} target="_blank" rel="noreferrer" className="block truncate text-sm font-semibold text-[#f7f7f8] hover:underline">
                              {document.title}
                            </a>
                          ) : (
                            <p className="truncate text-sm font-semibold text-[#f7f7f8]">{document.title}</p>
                          )}

                          <p className="mt-1 text-xs text-[#9a9aa5]">
                            {subject?.subject_code ?? 'Unknown subject'} · {document.file_type} · {formatDate(document.created_at)}
                          </p>
                          <p className="mt-1 text-xs text-[#9a9aa5]">{formatFileSize(document.file_size)}</p>
                        </div>

                        {canManageKnowledge ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteDocument(document.id)
                            }}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#ececf1] transition hover:bg-red-500/20 hover:text-red-200"
                            aria-label={`Delete ${document.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    </article>
                  )
                })
              ) : (
                <EmptyState icon={<FileText className="h-4 w-4" />} text="No documents match this subject and search." />
              )}
            </div>
          </div>
        )}
      </div>

      <div className="sidebar-profile border-t border-white/10 p-4 text-xs text-[#9a9aa5]">
        <div ref={userMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setUserMenuOpen((current) => !current)}
            className="flex w-full items-center gap-3 rounded-[1.25rem] border border-white/10 bg-white/5 px-3 py-3 text-left transition hover:border-white/20 hover:bg-white/10"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#202123]">
              {avatarLabel}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#f7f7f8]">{displayName}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.25em] text-[#9a9aa5]">{user.role ? user.role.toLowerCase() : role ? role.toLowerCase() : 'guest'}</p>
              {email ? <p className="mt-1 truncate text-[11px] text-[#8f8f99]">{email}</p> : null}
            </div>

            <ChevronDown className="h-4 w-4 shrink-0 text-[#9a9aa5]" />
          </button>

          {userMenuOpen ? (
            <div className="absolute bottom-[calc(100%+0.5rem)] left-0 right-0 z-30 overflow-hidden rounded-[1rem] border border-white/10 bg-[#202123] p-1 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
              <UserMenuButton icon={<CircleUserRound className="h-4 w-4" />} label="Profile" onClick={() => { setUserMenuOpen(false); onOpenProfile() }} />
              <UserMenuButton icon={<Settings2 className="h-4 w-4" />} label="Settings" onClick={() => { setUserMenuOpen(false); onOpenSettings() }} />
              <UserMenuButton icon={<LogOut className="h-4 w-4" />} label="Logout" danger onClick={() => { setUserMenuOpen(false); onLogout() }} />
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  )
}

function TabButton({ active, label, icon, onClick }: { active: boolean; label: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'sidebar-tab flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition',
        active ? 'is-active' : '',
      ].join(' ')}
    >
      {icon}
      {label}
    </button>
  )
}

function EmptyState({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="sidebar-empty-state rounded-[1.25rem] border border-dashed border-white/10 bg-white/[0.03] p-4 text-center text-sm text-[#9a9aa5]">
      <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-[#c5c5d2]">{icon}</div>
      {text}
    </div>
  )
}

function UserMenuButton({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex w-full items-center gap-2 rounded-[0.85rem] px-3 py-2 text-left text-sm transition',
        danger ? 'text-[#ffb3b3] hover:bg-red-500/15' : 'text-[#ececf1] hover:bg-white/10',
      ].join(' ')}
    >
      <span className={danger ? 'text-[#ffb3b3]' : 'text-[#9a9aa5]'}>{icon}</span>
      {label}
    </button>
  )
}