import { useEffect, useMemo, useState } from 'react'
import {
  getStudentMessages,
  getStudentSessions,
  getStudentSubjects,
  sendStudentChatMessage,
  type StudentChatMessage,
  type StudentChatSession,
  type StudentSubjectItem,
} from '../../../services/studentService'

export function ChatInterface() {
  const [subjects, setSubjects] = useState<StudentSubjectItem[]>([])
  const [sessions, setSessions] = useState<StudentChatSession[]>([])
  const [messages, setMessages] = useState<StudentChatMessage[]>([])
  const [subjectId, setSubjectId] = useState<number | null>(null)
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [prompt, setPrompt] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    async function bootstrap() {
      const [subjectsRes, sessionsRes] = await Promise.all([
        getStudentSubjects(),
        getStudentSessions(),
      ])

      const nextSubjects = subjectsRes.data ?? []
      const nextSessions = sessionsRes.data ?? []

      setSubjects(nextSubjects)
      setSessions(nextSessions)

      if (nextSubjects[0]) {
        setSubjectId(nextSubjects[0].id)
      }
      if (nextSessions[0]) {
        setSessionId(nextSessions[0].id)
      }
    }

    void bootstrap()
  }, [])

  useEffect(() => {
    async function loadMessages() {
      if (!sessionId) {
        setMessages([])
        return
      }

      const result = await getStudentMessages(sessionId)
      setMessages(result.data ?? [])
    }

    void loadMessages()
  }, [sessionId])

  const currentSubject = useMemo(
    () => subjects.find((subject) => subject.id === subjectId),
    [subjectId, subjects],
  )

  async function handleSend() {
    if (!prompt.trim() || sending) {
      return
    }

    setSending(true)
    const content = prompt.trim()
    setPrompt('')

    const result = await sendStudentChatMessage({
      sessionId: sessionId ?? undefined,
      subjectId: subjectId ?? undefined,
      subjectCode: currentSubject?.subject_code,
      message: content,
    })

    if (result.data) {
      const responseData = result.data
      const nextSessionId = Number(responseData.session_id)
      if (Number.isFinite(nextSessionId)) {
        setSessionId(nextSessionId)
      }

      setMessages((current) => ([
        ...current,
        {
          id: `local-u-${Date.now()}`,
          session: nextSessionId || sessionId || -1,
          sender: 'USER',
          content,
          created_at: new Date().toISOString(),
        },
        {
          id: `local-b-${Date.now()}`,
          session: nextSessionId || sessionId || -1,
          sender: 'BOT',
          content: typeof responseData.reply === 'string' ? responseData.reply : 'Khong co phan hoi.',
          created_at: new Date().toISOString(),
        },
      ]))
    }

    setSending(false)
  }

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Chat Interface</p>
        <h2 className="mt-1 text-xl font-semibold text-black">Khong gian hoc tap</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={subjectId ?? ''}
          onChange={(event) => setSubjectId(Number(event.target.value))}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        >
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.subject_code} - {subject.subject_name}</option>
          ))}
        </select>

        <select
          value={sessionId ?? ''}
          onChange={(event) => setSessionId(Number(event.target.value))}
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        >
          <option value="">Hoi thoai moi</option>
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>{session.title}</option>
          ))}
        </select>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3">
        {messages.length === 0 ? <p className="text-sm text-zinc-500">Chua co tin nhan.</p> : null}
        {messages.map((message) => (
          <div key={String(message.id)} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm">
            <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">{message.sender}</p>
            <p className="mt-1 text-zinc-800">{message.content}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Nhap cau hoi..."
          className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        />
        <button
          type="button"
          onClick={() => { void handleSend() }}
          disabled={sending || !prompt.trim()}
          className="h-10 rounded-lg border border-black bg-black px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {sending ? 'Dang gui...' : 'Gui'}
        </button>
      </div>
    </section>
  )
}
