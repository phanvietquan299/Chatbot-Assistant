import { useEffect, useRef, useState } from 'react'
import { BookOpenText, FileText, GraduationCap, Lightbulb, ListChecks } from 'lucide-react'
import type { FormEvent } from 'react'
import type { ChatMessageItem, ChatSessionItem, QuizItem, SubjectItem } from '../../../lib/chatApi'
import { submitStudentQuiz } from '../../../services/studentService'

interface ChatMessagesProps {
  isLoading: boolean
  isStreaming: boolean
  messages: ChatMessageItem[]
  selectedSession: ChatSessionItem | null
  selectedSubject: SubjectItem | null
  onSuggestedPrompt: (prompt: string) => void
}

function formatTime(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp))
}

export function ChatMessages({ isLoading, isStreaming, messages, selectedSession, selectedSubject, onSuggestedPrompt }: ChatMessagesProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const latestMessageId = messages[messages.length - 1]?.id

  useEffect(() => {
    const container = scrollRef.current
    if (!container) {
      return
    }

    container.scrollTo({ top: container.scrollHeight, behavior: 'auto' })
  }, [messages, selectedSession?.id, isLoading])

  return (
    <div className="chat-messages-root">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="chat-welcome-wrap">
            <section className="chat-welcome">
              <div className="chat-welcome-mark" aria-hidden="true">
                <GraduationCap />
              </div>
              <h2>
                How can I help you learn today?
              </h2>
              <p className="chat-welcome-subtitle">
                Ask questions, explore your courses, or create a quiz.
              </p>
              {selectedSubject ? (
                <p className="chat-welcome-context">
                  Ready to explore {selectedSubject.subject_code} · {selectedSubject.subject_name}.
                </p>
              ) : null}
              <div className="chat-suggestions">
                <PromptCard icon={<BookOpenText />} title="Summarize a lecture" onClick={() => onSuggestedPrompt('Tóm tắt nội dung bài giảng gần đây thành các ý chính.')} />
                <PromptCard icon={<FileText />} title="Ask from documents" onClick={() => onSuggestedPrompt('Trả lời câu hỏi của tôi dựa trên tài liệu môn học.')} />
                <PromptCard icon={<Lightbulb />} title="Explain a concept" onClick={() => onSuggestedPrompt('Giải thích khái niệm này theo cách dễ hiểu cho sinh viên.')} />
                <PromptCard icon={<ListChecks />} title="Generate a quiz" onClick={() => onSuggestedPrompt('Hãy tạo một bài quiz để tôi luyện tập chủ đề này.')} />
              </div>
              {isLoading ? <p className="chat-workspace-loading">Loading workspace...</p> : null}
            </section>
          </div>
        ) : (
          <div>
            {messages.map((message, index) => (
              <MessageRow
                key={`${message.sender}-${index}`}
                message={message}
                shouldAnimate={!isLoading && isStreaming && message.sender === 'BOT' && message.id === latestMessageId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function PromptCard({ icon, title, onClick }: { icon: React.ReactNode; title: string; onClick: () => void }) {
  return (
    <button type="button" className="chat-suggestion" onClick={onClick}>
      <span className="chat-suggestion-icon">{icon}</span>
      <span>{title}</span>
    </button>
  )
}

function MessageRow({ message, shouldAnimate }: { message: ChatMessageItem; shouldAnimate: boolean }) {
  const isUser = message.sender === 'USER'
  const sources = message.metadata?.sources ?? []
  const usedFallback = Boolean(message.metadata?.used_fallback)
  const quiz = message.metadata?.quiz as QuizItem | undefined

  return (
    <article className={`chat-message-row ${isUser ? 'is-user' : 'is-assistant'}`}>
      <div className={`chat-message-row-inner ${isUser ? 'justify-end' : 'justify-start'}`}>
        <div className={`chat-message-content ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
          <div
            className={`chat-message-avatar ${isUser ? 'is-user' : 'is-assistant'}`}
          >
            {isUser ? 'U' : 'AI'}
          </div>

          <div className={`chat-message-body ${isUser ? 'text-right' : 'text-left'}`}>
            <div className={`chat-message-meta ${isUser ? 'justify-end' : 'justify-between'}`}>
              <span>{isUser ? 'You' : 'Assistant'}</span>
              <span>{formatTime(message.created_at)}</span>
            </div>

            <div className="chat-message-text">
              {message.content ? <TypingText text={message.content} enabled={shouldAnimate} /> : isUser ? '...' : 'Generating response...'}
            </div>

            {!isUser && quiz?.questions?.length ? <InlineQuizCard quiz={quiz} /> : null}

            {!usedFallback && sources.length > 0 ? (
              <div className={`mt-4 grid gap-2 sm:grid-cols-2 ${isUser ? 'justify-items-end' : 'justify-items-start'}`}>
                {sources.map((source, index) => (
                  <div key={`${source.document_title ?? source.title ?? 'source'}-${index}`} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2">
                    <p className="truncate text-sm font-medium text-[#f7f7f8]">
                      Nguồn: {source.document_title ?? source.title ?? 'Referenced source'}
                      {(typeof source.page_number === 'number' || typeof source.page_number === 'string') && String(source.page_number).trim() !== '' && String(source.page_number).toUpperCase() !== 'N/A'
                        ? ` - trang ${source.page_number}`
                        : ''}
                      {(source.page_number == null || String(source.page_number).toUpperCase() === 'N/A') && typeof source.line_number === 'number' ? ` - dòng ${source.line_number}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}

function InlineQuizCard({ quiz }: { quiz: QuizItem }) {
  const questions = quiz.questions ?? []
  const [answers, setAnswers] = useState<Record<number, string>>(() => {
    const initial: Record<number, string> = {}
    questions.forEach((_, index) => {
      initial[index] = ''
    })
    return initial
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<{ score?: number; max_score?: number; total_questions?: number; correct_count?: number } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const initial: Record<number, string> = {}
    questions.forEach((_, index) => {
      initial[index] = ''
    })
    setAnswers(initial)
    setResult(null)
    setError('')
  }, [quiz.id])

  const totalAnswered = Object.values(answers).filter(Boolean).length

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      const answersList = questions
        .map((question, index) => ({
          question_index: index,
          selected_option: answers[index] || '',
        }))
        .filter((item) => item.selected_option)

      const response = await submitStudentQuiz(quiz.id, answersList)
      if (response.data) {
        setResult(response.data)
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
    <form className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4" onSubmit={handleSubmit}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#9a9aa5]">Quiz</p>
          <h3 className="mt-1 text-base font-semibold text-[#f7f7f8]">{quiz.title}</h3>
          <p className="mt-1 text-xs text-[#b4b4bd]">
            {quiz.chapter ? `Chương ${quiz.chapter} · ` : ''}
            {questions.length} câu hỏi
          </p>
        </div>
        <div className="rounded-full border border-[#8df0d0]/30 bg-[#19a37f]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8df0d0]">
          In chat
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {questions.map((question, questionIndex) => (
          <div key={`${quiz.id}-${questionIndex}`} className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <p className="text-sm font-semibold text-[#f7f7f8]">
              {questionIndex + 1}. {question.question}
            </p>
            <div className="mt-3 space-y-2">
              {(question.options ?? []).map((option, optionIndex) => {
                const optionLetter = String.fromCharCode(65 + optionIndex)
                const selected = answers[questionIndex] === optionLetter

                return (
                  <label
                    key={`${quiz.id}-${questionIndex}-${optionLetter}`}
                    className={[
                      'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition',
                      selected ? 'border-[#19a37f] bg-[#19a37f]/10 text-[#f7f7f8]' : 'border-white/10 bg-white/[0.02] text-[#ececf1] hover:bg-white/[0.06]',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name={`quiz-${quiz.id}-question-${questionIndex}`}
                      value={optionLetter}
                      checked={selected}
                      onChange={() => setAnswers((current) => ({ ...current, [questionIndex]: optionLetter }))}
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
        <p className="text-xs text-[#9a9aa5]">Đã chọn {totalAnswered}/{questions.length} câu.</p>
        <button
          type="submit"
          disabled={isSubmitting || totalAnswered === 0}
          className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#202123] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-[#ececf1]/50"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Quiz'}
        </button>
      </div>

      {result ? (
        <div className="mt-4 rounded-2xl border border-[#19a37f]/30 bg-[#19a37f]/10 p-4 text-sm text-[#c9ffe9]">
          <p className="font-semibold">Quiz submitted</p>
          <p className="mt-1">
            Score: {(result.score ?? 0).toFixed(1)}/{result.max_score ?? 10}
            {typeof result.correct_count === 'number' ? ` (${result.correct_count}/${result.total_questions ?? questions.length} đúng)` : ''}
          </p>
        </div>
      ) : null}

      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
    </form>
  )
}

function TypingText({ text, enabled }: { text: string; enabled: boolean }) {
  const [displayText, setDisplayText] = useState(() => (enabled ? '' : text))

  useEffect(() => {
    setDisplayText((current) => {
      if (!text.startsWith(current)) {
        return text
      }

      if (!enabled && current.length === 0) {
        return text
      }

      return current
    })
  }, [enabled, text])

  useEffect(() => {
    if (displayText.length >= text.length) {
      return
    }

    const timer = window.setTimeout(() => {
      setDisplayText(text.slice(0, displayText.length + 1))
    }, 28)

    return () => window.clearTimeout(timer)
  }, [displayText, enabled, text])

  return (
    <>
      {displayText}
      {enabled && displayText.length < text.length ? <span className="ml-0.5 inline-block animate-pulse text-[#19a37f]">|</span> : null}
    </>
  )
}
