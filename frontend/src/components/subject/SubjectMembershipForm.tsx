import { useId } from 'react'

export type SubjectMembershipRole = 'student' | 'teacher'

export interface SubjectMembershipSubject {
  id: number
  subject_code: string
  subject_name: string
}

export interface SubjectMembershipSuggestion {
  value: string
  label?: string
}

interface SubjectMembershipFormProps {
  title: string
  description: string
  subjects: SubjectMembershipSubject[]
  selectedSubjectId: string
  onSubjectChange: (value: string) => void
  email: string
  onEmailChange: (value: string) => void
  role: SubjectMembershipRole
  onRoleChange: (value: SubjectMembershipRole) => void
  roleOptions: Array<{ label: string; value: SubjectMembershipRole }>
  submitLabel: string
  loading: boolean
  message: string
  onSubmit: () => void
  helperText?: string
  emailSuggestions?: SubjectMembershipSuggestion[]
}

export function SubjectMembershipForm({
  title,
  description,
  subjects,
  selectedSubjectId,
  onSubjectChange,
  email,
  onEmailChange,
  role,
  onRoleChange,
  roleOptions,
  submitLabel,
  loading,
  message,
  onSubmit,
  helperText,
  emailSuggestions,
}: SubjectMembershipFormProps) {
  const emailListId = useId()

  return (
    <form
      className="space-y-4 rounded-[1.4rem] border border-white/10 bg-[#09111f]/80 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <div>
        <p className="text-[11px] uppercase tracking-[0.32em] text-white/35">{title}</p>
        <p className="mt-1 text-sm text-white/55">{description}</p>
      </div>

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/75">Subject</span>
        <select
          value={selectedSubjectId}
          onChange={(event) => onSubjectChange(event.target.value)}
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111827] px-4 text-sm text-white outline-none transition focus:border-white/25"
        >
          {subjects.length === 0 ? (
            <option value="">No subjects available</option>
          ) : null}
          {subjects.map((subject) => (
            <option key={subject.id} value={String(subject.id)}>
              {subject.subject_code} - {subject.subject_name}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/75">User email</span>
        <input
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          list={emailSuggestions?.length ? emailListId : undefined}
          placeholder="student@school.edu"
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111827] px-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/25"
        />
        {emailSuggestions?.length ? (
          <datalist id={emailListId}>
            {emailSuggestions.map((suggestion) => (
              <option key={suggestion.value} value={suggestion.value} label={suggestion.label} />
            ))}
          </datalist>
        ) : null}
      </label>

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-white/75">Role</span>
        <select
          value={role}
          onChange={(event) => onRoleChange(event.target.value as SubjectMembershipRole)}
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111827] px-4 text-sm text-white outline-none transition focus:border-white/25"
        >
          {roleOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {helperText ? <p className="text-xs leading-5 text-white/45">{helperText}</p> : null}

      <button
        type="submit"
        disabled={loading || subjects.length === 0 || !selectedSubjectId || !email.trim()}
        className="h-12 w-full rounded-xl bg-[linear-gradient(135deg,#3b82f6,#1d4ed8)] px-5 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? 'Processing...' : submitLabel}
      </button>

      {message ? <p className="text-sm text-white/70">{message}</p> : null}
    </form>
  )
}