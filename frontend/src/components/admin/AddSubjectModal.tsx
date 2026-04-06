import { useEffect, useState, type FormEvent } from 'react'
import { CloseIcon } from './AdminDashboardParts'

export interface SubjectFormValue {
  subject_code: string
  subject_name: string
  credits: string
  status: 'OPEN' | 'CLOSE'
}

interface AddSubjectModalProps {
  open: boolean
  title: string
  submitLabel: string
  initialValue?: SubjectFormValue
  onClose: () => void
  onSubmit: (value: SubjectFormValue) => Promise<void>
}

const emptyValue: SubjectFormValue = {
  subject_code: '',
  subject_name: '',
  credits: '3',
  status: 'OPEN',
}

export function AddSubjectModal({ open, title, submitLabel, initialValue, onClose, onSubmit }: AddSubjectModalProps) {
  const [value, setValue] = useState<SubjectFormValue>(initialValue ?? emptyValue)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) {
      setValue(initialValue ?? emptyValue)
      setMessage('')
      setLoading(false)
    }
  }, [initialValue, open])

  if (!open) {
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      await onSubmit(value)
      onClose()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Action failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Subject</p>
            <h2 className="mt-2 text-xl font-bold text-slate-950">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Subject code</span>
            <input
              value={value.subject_code}
              onChange={(event) => setValue((current) => ({ ...current, subject_code: event.target.value }))}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
              placeholder="CS101"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Subject name</span>
            <input
              value={value.subject_name}
              onChange={(event) => setValue((current) => ({ ...current, subject_name: event.target.value }))}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
              placeholder="Intro to Computer Science"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Credits</span>
            <input
              value={value.credits}
              onChange={(event) => setValue((current) => ({ ...current, credits: event.target.value }))}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
              placeholder="3"
              inputMode="numeric"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Status</span>
            <select
              value={value.status}
              onChange={(event) => setValue((current) => ({ ...current, status: event.target.value === 'CLOSE' ? 'CLOSE' : 'OPEN' }))}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-slate-300"
            >
              <option value="OPEN">Open</option>
              <option value="CLOSE">Close</option>
            </select>
          </label>

          {message ? <p className="text-sm text-slate-500">{message}</p> : null}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Saving...' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
