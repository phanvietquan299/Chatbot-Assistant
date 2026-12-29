import { useEffect, useMemo, useRef } from 'react'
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

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`
  }, [value])

  return (
    <form
      className="chat-composer-form"
      onSubmit={async (event) => {
        event.preventDefault()
        await onSubmit()
        window.requestAnimationFrame(() => {
          textareaRef.current?.focus()
        })
      }}
    >
      <div className="chat-composer-inner">
        <div className="chat-composer-card">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => {
              onChange(event.currentTarget.value)
            }}
            onKeyDown={(event) => {
              if (isDisabled) {
                return
              }

              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void onSubmit()
              }
            }}
            rows={1}
            placeholder={subjectLabel ? `Ask anything about ${subjectLabel}...` : 'Ask anything about your courses...'}
            disabled={isDisabled}
            className="chat-composer-textarea"
          />

          {attachment ? (
            <div className="chat-attachment-preview">
              <div className="min-w-0">
                <p className="truncate font-medium">{attachment.name}</p>
                <p className="text-xs text-[#b4b4bd]">
                  {attachment.type || 'unknown type'} · {formatFileSize(attachment.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAttachmentChange(null)}
                className="course-icon-button"
                aria-label="Remove attachment"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          <div className="chat-composer-toolbar">
            <div className="chat-composer-actions">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isDisabled}
                className="course-icon-button attach-button"
                aria-label="Attach file"
                title={canUploadKnowledge ? 'Attach a PDF, DOCX, or TXT file' : 'Attach preview only'}
              >
                <Paperclip className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onQuickExamSchedule}
                disabled={isDisabled}
                className="chat-tool-chip"
              >
                Exam
              </button>
              <button
                type="button"
                onClick={onQuickQuiz}
                disabled={isDisabled || !canCreateQuiz}
                className="chat-tool-chip"
                title={canCreateQuiz ? 'Create a quiz prompt for the selected subject' : 'Select a subject in the sidebar to create a quiz'}
              >
                Quiz
              </button>
            </div>

            <div className="chat-composer-actions chat-composer-actions-end">
              <select
                value={provider}
                onChange={(event) => onProviderChange(event.target.value as ChatProvider)}
                disabled={isDisabled}
                className="chat-model-select"
                aria-label="AI provider"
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
                className="chat-model-select"
                aria-label="AI model"
              >
                {modelOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={isDisabled || !canSend || isSending || (!value.trim() && !attachment)}
                className="course-icon-button chat-send-button"
                aria-label="Send message"
              >
                <SendHorizontal className="h-5 w-5" />
              </button>
            </div>
          </div>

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

        </div>
        <div className="chat-composer-caption">
          <p>AI can make mistakes. Verify important course information.</p>
          {statusMessage ? <p className="chat-status-message">{statusMessage}</p> : null}
          <span className="sr-only">
            PDF, DOCX, TXT. {canUploadKnowledge ? 'Teacher/Admin uploads are ingested into the subject knowledge base.' : 'Student attachments are parsed for this chat only (not saved to knowledge).'}
          </span>
        </div>
      </div>
    </form>
  )
}
