import type { SubjectItem } from '../lib/chatApi'

interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => Promise<void>
  isSending: boolean
  subjects: SubjectItem[]
  selectedSubjectCode: string
  onSelectSubjectCode: (value: string) => void
  provider: string
  onProviderChange: (value: string) => void
  model: string
  onModelChange: (value: string) => void
  canSend: boolean
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  isSending,
  subjects,
  selectedSubjectCode,
  onSelectSubjectCode,
  provider,
  onProviderChange,
  model,
  onModelChange,
  canSend,
}: ChatInputProps) {
  return (
    <form
      className="border-t border-white/10 bg-black/35 px-4 py-4 backdrop-blur xl:px-6"
      onSubmit={async (event) => {
        event.preventDefault()
        await onSubmit()
      }}
    >
      <div className="grid gap-3 lg:grid-cols-[220px_170px_1fr_120px]">
        <select
          value={selectedSubjectCode}
          onChange={(event) => onSelectSubjectCode(event.target.value)}
          className="h-12 rounded-2xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition focus:border-white/25"
        >
          {subjects.length === 0 ? <option value="">No subjects</option> : null}
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.subject_code}>
              {subject.subject_code} - {subject.subject_name}
            </option>
          ))}
        </select>

        <select
          value={provider}
          onChange={(event) => onProviderChange(event.target.value)}
          className="h-12 rounded-2xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition focus:border-white/25"
        >
          <option value="contextual">Contextual</option>
          <option value="openai">OpenAI</option>
          <option value="gemini">Gemini</option>
          <option value="ollama">Ollama</option>
        </select>

        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Hỏi về bài học, lịch thi, tài liệu, hoặc yêu cầu tạo quiz..."
          className="h-12 min-w-0 rounded-2xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-white/25"
        />

        <button
          type="submit"
          disabled={!value.trim() || !canSend || isSending}
          className="inline-flex h-12 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSending ? 'Sending...' : 'Send'}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/50">
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Model: {model}</span>
        <select
          value={model}
          onChange={(event) => onModelChange(event.target.value)}
          className="rounded-full border border-white/10 bg-transparent px-3 py-1 text-xs text-white outline-none"
        >
          <option value="gpt-4-turbo-preview">gpt-4-turbo-preview</option>
          <option value="gpt-4o-mini">gpt-4o-mini</option>
          <option value="gemini-1.5-flash">gemini-1.5-flash</option>
          <option value="llama3.1">llama3.1</option>
          <option value="mistral">mistral</option>
        </select>
        <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-emerald-100">Citations enabled</span>
      </div>
    </form>
  )
}
