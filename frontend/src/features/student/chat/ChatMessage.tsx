import { useEffect, useMemo, useRef, useState } from 'react'
import { Pin, MoreHorizontal, PencilLine, Trash2, X } from 'lucide-react'
import type { ChatSessionItem, SubjectItem } from '../../../lib/chatApi'

interface ChatItemProps {
  session: ChatSessionItem
  subject: SubjectItem | null
  isActive: boolean
  isPinned: boolean
  onSelect: () => void
  onRename: () => void
  onDelete: () => void
  onClearMessages: () => void
  onTogglePin: () => void
}

function formatDate(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp))
}

export function ChatMessage({
  session,
  subject,
  isActive,
  isPinned,
  onSelect,
  onRename,
  onDelete,
  onClearMessages,
  onTogglePin,
}: ChatItemProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const subjectLabel = useMemo(() => {
    if (!subject) {
      return 'Đoạn chat của bạn'
    }

    return `${subject.subject_code} · ${subject.subject_name}`
  }, [subject])

  return (
    <div
      ref={menuRef}
      className={[
        'chat-history-item group relative rounded-[1.15rem] border transition',
        isActive ? 'is-active' : '',
        isActive ? 'border-white/20 bg-white text-[#202123]' : 'border-white/10 bg-white/5 text-[#ececf1] hover:border-white/20 hover:bg-white/10',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-start gap-3 rounded-[1.15rem] px-4 py-3 text-left"
      >
        <div className={['mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-bold uppercase tracking-[0.18em]', isActive ? 'bg-[#202123] text-white' : 'bg-white/10 text-[#ececf1]'].join(' ')}>
          {isPinned ? <Pin className="h-4 w-4" /> : <span>{session.title.slice(0, 2) || 'C'}</span>}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold">{session.title}</p>
            {isPinned ? <span className={['rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em]', isActive ? 'bg-[#202123]/10 text-[#202123]' : 'bg-white/10 text-[#c5c5d2]'].join(' ')}>Pinned</span> : null}
          </div>
          <p className={['mt-1 truncate text-xs', isActive ? 'text-[#202123]/65' : 'text-[#9a9aa5]'].join(' ')}>{subjectLabel}</p>
          <p className={['mt-1 text-[11px]', isActive ? 'text-[#202123]/50' : 'text-[#8a8a95]'].join(' ')}>{formatDate(session.created_at)}</p>
        </div>
      </button>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          setMenuOpen((current) => !current)
        }}
        className={[
          'absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border transition-opacity duration-200',
          menuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          isActive ? 'border-[#202123]/15 bg-[#202123]/5 text-[#202123]' : 'border-white/10 bg-black/10 text-[#ececf1] hover:bg-white/10',
        ].join(' ')}
        aria-label={`Chat actions for ${session.title}`}
        title="More actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {menuOpen ? (
        <div className="absolute right-2 top-11 z-20 w-48 overflow-hidden rounded-[1rem] border border-white/10 bg-[#202123] p-1 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
          <MenuButton icon={<PencilLine className="h-4 w-4" />} label="Rename" onClick={() => { setMenuOpen(false); onRename() }} />
          <MenuButton icon={<Trash2 className="h-4 w-4" />} label="Delete" danger onClick={() => { setMenuOpen(false); onDelete() }} />
          <MenuButton icon={<Pin className="h-4 w-4" />} label={isPinned ? 'Unpin' : 'Pin'} onClick={() => { setMenuOpen(false); onTogglePin() }} />
          <MenuButton icon={<X className="h-4 w-4" />} label="Clear messages" onClick={() => { setMenuOpen(false); onClearMessages() }} />
        </div>
      ) : null}
    </div>
  )
}

function MenuButton({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: React.ReactNode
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
