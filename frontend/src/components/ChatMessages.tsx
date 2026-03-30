import type { ChatMessageItem, ChatSessionItem, QuizItem, SubjectItem } from '../lib/chatApi'

interface ChatMessagesProps {
  isLoading: boolean
  messages: ChatMessageItem[]
  selectedSession: ChatSessionItem | null
  selectedSubject: SubjectItem | null
  generatedQuiz: QuizItem | null
  status: string
}

export function ChatMessages({ isLoading, messages, selectedSession, selectedSubject, generatedQuiz, status }: ChatMessagesProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-4 xl:px-6">
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <InfoCard label="Session" value={selectedSession?.title ?? 'New chat'} />
        <InfoCard label="Subject" value={selectedSubject ? `${selectedSubject.subject_code} · ${selectedSubject.subject_name}` : 'Choose a subject'} />
        <InfoCard label="Status" value={status || (isLoading ? 'Loading workspace...' : 'Ready')} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-[1.75rem] border border-white/10 bg-black/30 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.22)] xl:p-6">
        {messages.length === 0 ? (
          <div className="flex min-h-full items-center justify-center">
            <div className="max-w-2xl rounded-[1.75rem] border border-dashed border-white/10 bg-white/5 p-8 text-center">
              <p className="text-xs uppercase tracking-[0.35em] text-white/40">Level 1 to Level 4</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-white">Chat, citations, quiz, and tool use in one place</h2>
              <p className="mt-3 text-sm leading-6 text-white/65">
                Chọn môn học rồi hỏi thẳng nội dung môn, lịch thi, hoặc yêu cầu tạo quiz. Backend sẽ tự chuyển sang RAG hoặc tool phù hợp.
              </p>
              <div className="mt-6 grid gap-3 text-left md:grid-cols-2">
                <PromptCard title="Hỏi kiến thức" text="Khái niệm này là gì?" />
                <PromptCard title="Lịch thi" text="Lịch thi cuối kỳ môn này khi nào?" />
                <PromptCard title="Tạo quiz" text="Hãy tạo 5 câu trắc nghiệm về chương 2" />
                <PromptCard title="Tài liệu" text="Tóm tắt slide tuần 3 và nêu nguồn" />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}

            {generatedQuiz ? (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-50">
                <p className="text-xs uppercase tracking-[0.3em] text-emerald-100/70">Generated quiz</p>
                <h3 className="mt-2 text-lg font-semibold text-white">{generatedQuiz.title}</h3>
                <p className="mt-1 text-white/70">{generatedQuiz.question_count ?? generatedQuiz.questions?.length ?? 0} câu hỏi đã sẵn sàng trong phiên chat này.</p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-[11px] uppercase tracking-[0.3em] text-white/40">{label}</p>
      <p className="mt-2 text-sm font-medium text-white">{value}</p>
    </div>
  )
}

function PromptCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0f0f0f] p-4">
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 text-sm text-white/60">{text}</p>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessageItem }) {
  const isUser = message.sender === 'USER'
  const sources = message.metadata?.sources ?? []

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[90%] rounded-[1.5rem] border px-4 py-3 shadow-lg md:max-w-[75%] ${isUser ? 'border-sky-500/30 bg-sky-500/15 text-white' : 'border-white/10 bg-white/5 text-white'}`}>
        <div className="flex items-center justify-between gap-4">
          <p className="text-[11px] uppercase tracking-[0.3em] text-white/40">{isUser ? 'You' : 'Assistant'}</p>
          <p className="text-[11px] text-white/35">{new Date(message.created_at).toLocaleTimeString()}</p>
        </div>

        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/90">
          {message.content || (isUser ? '...' : 'Generating response...')}
        </p>

        {sources.length > 0 ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3">
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/40">Sources</p>
            <div className="mt-2 space-y-2 text-sm text-white/75">
              {sources.map((source, index) => (
                <div key={`${source.document_title ?? source.title ?? 'source'}-${index}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <p className="font-medium text-white">{source.document_title ?? source.title ?? 'Referenced source'}</p>
                  <p className="text-xs text-white/55">Page {source.page_number ?? 'N/A'}{source.exam_date ? ` · ${source.exam_date}` : ''}{typeof source.similarity === 'number' ? ` · score ${source.similarity.toFixed(3)}` : ''}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
