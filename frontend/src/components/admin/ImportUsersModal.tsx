import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { CloseIcon } from './AdminDashboardParts'

export interface ImportUserRow {
  name: string
  email: string
  role: 'student' | 'teacher'
}

interface ImportUsersModalProps {
  open: boolean
  onClose: () => void
  onConfirm: (rows: ImportUserRow[]) => Promise<void>
  importProgress?: number
}

function normalizeText(value: unknown) {
  return String(value ?? '').trim()
}

function normalizeRole(value: unknown): 'student' | 'teacher' | '' {
  const role = normalizeText(value).toLowerCase()
  if (role === 'student' || role === 'teacher') {
    return role
  }

  return ''
}

function parseCsvLine(line: string) {
  const values: string[] = []
  let current = ''
  let inQuotes = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    const nextCharacter = line[index + 1]

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        current += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (character === ',' && !inQuotes) {
      values.push(current.trim())
      current = ''
      continue
    }

    current += character
  }

  values.push(current.trim())
  return values
}

function parseCsvText(text: string) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return [] as Record<string, unknown>[]
  }

  const headers = parseCsvLine(lines[0] ?? '').map((header) => header.toLowerCase().trim())

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line)
    return headers.reduce<Record<string, unknown>>((accumulator, header, index) => {
      accumulator[header] = values[index] ?? ''
      return accumulator
    }, {})
  })
}

function readRow(rawRow: Record<string, unknown>): ImportUserRow | null {
  const normalized = Object.entries(rawRow).reduce<Record<string, unknown>>((accumulator, [key, value]) => {
    accumulator[key.toLowerCase().trim()] = value
    return accumulator
  }, {})

  const name = normalizeText(normalized.name ?? normalized.full_name)
  const email = normalizeText(normalized.email).toLowerCase()
  const role = normalizeRole(normalized.role)

  if (!name || !email || !role) {
    return null
  }

  return {
    name,
    email,
    role,
  }
}

async function parseFile(file: File): Promise<ImportUserRow[]> {
  const extension = file.name.split('.').pop()?.toLowerCase()

  if (extension === 'csv') {
    const text = await file.text()
    return parseCsvText(text).map(readRow).filter((row): row is ImportUserRow => Boolean(row))
  }

  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const firstSheet = workbook.SheetNames[0]

  if (!firstSheet) {
    return []
  }

  const sheet = workbook.Sheets[firstSheet]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
  return rows.map(readRow).filter((row): row is ImportUserRow => Boolean(row))
}

export function ImportUsersModal({ open, onClose, onConfirm, importProgress }: ImportUsersModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [rows, setRows] = useState<ImportUserRow[]>([])
  const [message, setMessage] = useState('')
  const [isParsing, setIsParsing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!open) {
      setSelectedFile(null)
      setRows([])
      setMessage('')
      setIsParsing(false)
      setIsSubmitting(false)
    }
  }, [open])

  const hasPreview = rows.length > 0

  const invalidRows = useMemo(() => rows.filter((row) => !row.name || !row.email || !row.role), [rows])

  if (!open) {
    return null
  }

  async function handleFileChange(file: File | null) {
    setSelectedFile(file)
    setRows([])
    setMessage('')

    if (!file) {
      return
    }

    setIsParsing(true)
    try {
      const nextRows = await parseFile(file)
      setRows(nextRows)
      if (nextRows.length === 0) {
        setMessage('No user rows were found. Use columns: name, email, role.')
      } else if (nextRows.some((row) => !row.name || !row.email || !row.role)) {
        setMessage('Some rows are missing name, email, or role. Please review the preview before importing.')
      } else {
        setMessage(`${nextRows.length} user rows parsed successfully.`)
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to parse file.')
    } finally {
      setIsParsing(false)
    }
  }

  async function handleConfirm() {
    if (rows.length === 0 || invalidRows.length > 0) {
      setMessage('Please fix the preview rows before confirming import.')
      return
    }

    setIsSubmitting(true)
    try {
      await onConfirm(rows)
      onClose()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Import Excel</p>
            <h2 className="mt-2 text-xl font-bold text-slate-950">Import users from spreadsheet</h2>
            <p className="mt-1 text-sm text-slate-500">Accepted columns: name, email, role. Role must be student or teacher.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
          <div className="rounded-[1.4rem] border border-slate-200 bg-slate-50 p-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Excel or CSV file</span>
              <input
                type="file"
                accept=".xlsx,.csv"
                onChange={(event) => {
                  void handleFileChange(event.target.files?.[0] ?? null)
                }}
                className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
            </label>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-600">
              <p className="font-medium text-slate-900">Sample format</p>
              <p className="mt-2 font-mono text-xs leading-6 text-slate-600">name | email | role</p>
              <p className="mt-1 text-xs text-slate-400">Example: Nguyen Van A | a@school.edu | teacher</p>
            </div>

            {selectedFile ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                {selectedFile.name}
              </div>
            ) : null}

            {message ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-600">
                {message}
              </div>
            ) : null}

            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleConfirm()
                }}
                disabled={isParsing || isSubmitting || rows.length === 0 || invalidRows.length > 0}
                className="inline-flex h-11 min-w-[9rem] items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    {importProgress && importProgress > 1 ? `${importProgress}%` : 'Sending...'}
                  </span>
                ) : (
                  'Confirm Import'
                )}
              </button>
            </div>
          </div>

            <div className="overflow-hidden rounded-[1.4rem] border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3 text-sm text-slate-600">
              Preview: {hasPreview ? `${rows.length} rows` : 'No rows parsed yet'}
            </div>
            <div className="max-h-[420px] overflow-auto">
              <table className="min-w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length > 0 ? (
                    rows.map((row, index) => (
                      <tr key={`${row.email}-${index}`} className="border-t border-slate-100">
                        <td className="px-4 py-4 text-slate-700">{row.name || <span className="text-slate-400">Missing</span>}</td>
                        <td className="px-4 py-4 text-slate-700">{row.email || <span className="text-slate-400">Missing</span>}</td>
                        <td className="px-4 py-4 text-slate-700">{row.role || <span className="text-slate-400">Missing</span>}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-5 text-slate-500" colSpan={3}>
                        Choose a .xlsx or .csv file to preview users before importing.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}