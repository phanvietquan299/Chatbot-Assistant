import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { ChatMessageItem, ChatSessionItem, QuizItem, SubjectItem } from '../../../lib/chatApi'
import { submitStudentQuiz } from '../../../services/studentService'

interface ChatMessagesProps {
  isLoading: boolean
  isStreaming: boolean
  messages: ChatMessageItem[]
  selectedSession: ChatSessionItem | null
  selectedSubject: SubjectItem | null
}

function formatTime(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp))
}

export function ChatMessages({ isLoading, isStreaming, messages, selectedSession, selectedSubject }: ChatMessagesProps) {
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
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#343541]">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex min-h-full items-center justify-center px-4 py-8">
            <div className="mx-auto w-full max-w-3xl rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 shadow-[0_30px_90px_rgba(0,0,0,0.18)] backdrop-blur-sm">
              <p className="text-[11px] uppercase tracking-[0.4em] text-[#b4b4bd]">Course Assistant</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#f7f7f8]">
                {selectedSession?.title ?? 'New conversation'}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#c5c5d2]">
                {selectedSubject
                  ? `Ask about ${selectedSubject.subject_code} · ${selectedSubject.subject_name}. The response is grounded in the subject knowledge base.`
                  : 'This is your general chat space. Ask anything, or pick a subject in the sidebar to switch into subject-grounded RAG chat.'}
              </p>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                <PromptCard title="Summarize a lecture" text="Tóm tắt nội dung tuần 3 bằng 5 ý chính." />
                <PromptCard title="Ask from docs" text="Tài liệu nào nói về chủ đề này và trang nào liên quan?" />
                <PromptCard title="Study question" text="Giải thích khái niệm này theo cách dễ hiểu cho sinh viên." />
                <PromptCard title="RAG context" text="Chỉ dựa vào tài liệu môn học để trả lời." />
              </div>

              {isLoading ? <p className="mt-6 text-sm text-[#9a9aa5]">Loading workspace...</p> : null}
            </div>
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

function PromptCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[1.25rem] border border-white/10 bg-[#40414f] p-4 transition hover:border-white/20 hover:bg-[#464856]">
      <p className="text-sm font-semibold text-[#f7f7f8]">{title}</p>
      <p className="mt-1 text-sm leading-6 text-[#b4b4bd]">{text}</p>
    </div>
  )
}

function MessageRow({ message, shouldAnimate }: { message: ChatMessageItem; shouldAnimate: boolean }) {
  const isUser = message.sender === 'USER'
  const sources = message.metadata?.sources ?? []
  const usedFallback = Boolean(message.metadata?.used_fallback)
  const fallbackReason = typeof message.metadata?.fallback_reason === 'string' ? message.metadata.fallback_reason : ''
  const toolUsed = typeof message.metadata?.tool_used === 'string' ? message.metadata.tool_used : ''
  const toolReason = typeof message.metadata?.tool_reason === 'string' ? message.metadata.tool_reason : ''
  const quiz = message.metadata?.quiz as QuizItem | undefined

  return (
    <article className={`border-b border-white/6 ${isUser ? 'bg-[#444654]' : 'bg-[#343541]'}`}>
      <div className={`mx-auto flex w-full max-w-4xl gap-4 px-4 py-6 xl:px-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
        <div className={`flex w-full max-w-3xl gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase tracking-[0.22em] ${
              isUser ? 'bg-white text-[#343541]' : 'border border-white/10 bg-[#19a37f] text-white'
            }`}
          >
            {isUser ? 'U' : 'AI'}
          </div>

          <div className={`min-w-0 flex-1 ${isUser ? 'text-right' : 'text-left'}`}>
            <div className={`flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-[#b4b4bd] ${isUser ? 'justify-end' : 'justify-between'}`}>
              <span>{isUser ? 'You' : 'Assistant'}</span>
              <span>{formatTime(message.created_at)}</span>
            </div>

            <div className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-[#ececf1]">
              {message.content ? <TypingText text={message.content} enabled={shouldAnimate} /> : isUser ? '...' : 'Generating response...'}
            </div>

            {!isUser && quiz?.questions?.length ? <InlineQuizCard quiz={quiz} /> : null}

            {!isUser && toolUsed ? (
              <div className={`mt-3 flex flex-wrap items-center gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                <span className="rounded-full border border-[#19a37f]/40 bg-[#19a37f]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8df0d0]">
                  Tool: {toolUsed}
                </span>
                {toolReason ? <span className="text-xs text-[#9a9aa5]">{toolReason}</span> : null}
              </div>
            ) : null}

            {!isUser && usedFallback ? (
              <div className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
                {fallbackReason || 'Model fallback was used for this reply.'}
              </div>
            ) : null}
   
            {!usedFallback && sources.length > 0 ? (
              <div className={`mt-4 grid gap-2 sm:grid-cols-2 ${isUser ? 'justify-items-end' : 'justify-items-start'}`}>
                {sources.map((source, index) => (
                  <div key={`${source.document_title ?? source.title ?? 'source'}-${index}`} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2">
                    <p className="truncate text-sm font-medium text-[#f7f7f8]">
                      Nguồn: {source.document_title ?? source.title ?? 'Referenced source'}
                      {typeof source.page_number === 'number' ? ` - trang ${source.page_number}` : ''}
                      {!source.page_number && typeof source.line_number === 'number' ? ` - dòng ${source.line_number}` : ''}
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
  const [result, setResult] = useState<{ score?: number; total_questions?: number } | null>(null)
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
            Score: {result.score ?? 0}/{result.total_questions ?? questions.length}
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
