import { useMemo, useRef } from 'react'
import { Paperclip, SendHorizontal, X } from 'lucide-react'
import { CHAT_PROVIDER_OPTIONS, getChatModelOptions, type ChatProvider } from '../../../lib/chatModels'

interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => Promise<void>
  onQuickQuiz: () => void
  onQuickExamSchedule: () => void
  isSending: boolean
  isDisabled: boolean
  canSend: boolean
  subjectLabel: string
  canCreateQuiz: boolean
  provider: ChatProvider
  onProviderChange: (value: ChatProvider) => void
  model: string
  onModelChange: (value: string) => void
  attachment: File | null
  onAttachmentChange: (file: File | null) => void
  canUploadKnowledge: boolean
  statusMessage: string
}

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  onQuickQuiz,
  onQuickExamSchedule,
  isSending,
  isDisabled,
  canSend,
  subjectLabel,
  canCreateQuiz,
  provider,
  onProviderChange,
  model,
  onModelChange,
  attachment,
  onAttachmentChange,
  canUploadKnowledge,
  statusMessage,
}: ChatInputProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const modelOptions = useMemo(() => getChatModelOptions(provider), [provider])

  return (
    <form
      className="border-t border-white/10 bg-[#343541] px-4 py-4 shadow-[0_-1px_0_rgba(255,255,255,0.04)] xl:px-6"
      onSubmit={async (event) => {
        event.preventDefault()
        await onSubmit()
        window.requestAnimationFrame(() => {
          textareaRef.current?.focus()
        })
      }}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#b4b4bd]">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-medium text-[#ececf1]">
            Subject: {subjectLabel || 'Chat chung'}
          </span>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={provider}
              onChange={(event) => onProviderChange(event.target.value as ChatProvider)}
              disabled={isDisabled}
              className="h-9 rounded-full border border-white/10 bg-[#40414f] px-3 text-[12px] text-[#ececf1] outline-none transition focus:border-white/25"
            >
              {CHAT_PROVIDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={model}
              onChange={(event) => onModelChange(event.target.value)}
              disabled={isDisabled}
              className="h-9 max-w-[220px] rounded-full border border-white/10 bg-[#40414f] px-3 text-[12px] text-[#ececf1] outline-none transition focus:border-white/25"
            >
              {modelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-white/10 bg-[#40414f] px-3 py-3 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={onQuickExamSchedule}
              disabled={isDisabled}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-semibold uppercase tracking-[0.22em] text-[#ececf1] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hỏi lịch thi
            </button>
            <button
              type="button"
              onClick={onQuickQuiz}
              disabled={isDisabled || !canCreateQuiz}
              className="rounded-full border border-[#19a37f]/30 bg-[#19a37f]/10 px-3 py-1.5 font-semibold uppercase tracking-[0.22em] text-[#8df0d0] transition hover:bg-[#19a37f]/20 disabled:cursor-not-allowed disabled:opacity-50"
              title={canCreateQuiz ? 'Tạo prompt quiz cho môn đang chọn' : 'Chọn một môn ở sidebar trước khi tạo quiz'}
            >
              Tạo quiz
            </button>
            <span className="text-[#9a9aa5]">
              {canCreateQuiz ? 'Tạo quiz ngay trong chat.' : 'Chọn môn ở sidebar để bật quiz.'}
            </span>
          </div>

          <div className="flex items-end gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isDisabled}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#ececf1] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#9a9aa5]"
              aria-label="Attach file"
              title={canUploadKnowledge ? 'Attach a PDF, DOCX, or TXT file' : 'Attach preview only'}
            >
              <Paperclip className="h-5 w-5" />
            </button>

            <textarea
              ref={textareaRef}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (isDisabled) {
                  return
                }

                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void onSubmit()
                }
              }}
              rows={3}
              placeholder="Ask in general chat, summarize a document, or request a quiz."
              disabled={isDisabled}
              className="min-h-[92px] flex-1 resize-none bg-transparent px-1 py-2 text-[15px] leading-6 text-[#ececf1] outline-none placeholder:text-[#9a9aa5]"
            />

            <button
              type="submit"
              disabled={isDisabled || !canSend || isSending || (!value.trim() && !attachment)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#343541] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-[#ececf1]/50"
              aria-label="Send message"
            >
              <SendHorizontal className="h-5 w-5" />
            </button>
          </div>

          {attachment ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-[#ececf1]">
              <div className="min-w-0">
                <p className="truncate font-medium">{attachment.name}</p>
                <p className="text-xs text-[#b4b4bd]">
                  {attachment.type || 'unknown type'} · {formatFileSize(attachment.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAttachmentChange(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#ececf1] transition hover:bg-white/10"
                aria-label="Remove attachment"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            disabled={isDisabled}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null
              onAttachmentChange(file)
              event.currentTarget.value = ''
            }}
          />

          <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-[#9a9aa5]">
            <p>
              PDF, DOCX, TXT. {canUploadKnowledge ? 'Teacher/Admin uploads are ingested into the subject knowledge base.' : 'Student attachments are parsed for this chat only (not saved to knowledge).'}
            </p>
            {statusMessage ? <p className="truncate text-right text-[#c5c5d2]">{statusMessage}</p> : null}
          </div>
        </div>
      </div>
    </form>
  )
}
