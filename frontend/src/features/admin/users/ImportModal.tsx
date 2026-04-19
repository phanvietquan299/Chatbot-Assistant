import { LoaderCircle } from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react'
import { importExcel, importSubjectsExcel } from '../../../services/adminService'

type ImportTarget = 'users' | 'subjects'

export function ImportModal() {
  const [target, setTarget] = useState<ImportTarget>('users')
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!loading) {
      setProgress(0)
      return
    }

    const timer = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 92) return 92
        return current + 8
      })
    }, 250)

    return () => {
      window.clearInterval(timer)
    }
  }, [loading])

  async function handleFile(file: File) {
    setLoading(true)
    setMessage('')

    if (target === 'subjects' && file.name.toLowerCase().endsWith('.csv')) {
      const text = await file.text()
      const [headerLine] = text.split('\n')
      const headers = headerLine
        .split(',')
        .map((item) => item.trim().toLowerCase())

      const hasYear = headers.includes('academic_year') || headers.includes('school_year')
      const hasSemester = headers.includes('semester')

      if (!hasYear || !hasSemester) {
        setMessage('File Subject CSV phai co cot academic_year (hoac school_year) va semester.')
        setLoading(false)
        return
      }
    }

    const result = target === 'users'
      ? await importExcel(file)
      : await importSubjectsExcel(file)

    if (result.error) {
      setMessage(result.error)
      setLoading(false)
      return
    }

    setProgress(100)
    setMessage(result.data?.message ?? 'Import thanh cong.')
    setLoading(false)
  }

  async function onFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    await handleFile(file)
    event.target.value = ''
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)

    const file = event.dataTransfer.files?.[0]
    if (!file) return
    void handleFile(file)
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">3.3 Import Du Lieu</p>
      <h2 className="mt-1 text-xl font-semibold text-black">Import Excel / CSV</h2>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTarget('users')}
          className={[
            'rounded-lg border px-3 py-2 text-sm font-semibold',
            target === 'users' ? 'border-black bg-black text-white' : 'border-black bg-white text-black',
          ].join(' ')}
        >
          User List
        </button>
        <button
          type="button"
          onClick={() => setTarget('subjects')}
          className={[
            'rounded-lg border px-3 py-2 text-sm font-semibold',
            target === 'subjects' ? 'border-black bg-black text-white' : 'border-black bg-white text-black',
          ].join(' ')}
        >
          Subject List
        </button>
      </div>

      <label
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={[
          'mt-4 flex min-h-44 cursor-pointer items-center justify-center rounded-xl border border-dashed p-6 text-center transition',
          isDragging ? 'border-black bg-zinc-100' : 'border-zinc-300 bg-white hover:border-zinc-500',
        ].join(' ')}
      >
        <div>
          <p className="text-base font-semibold text-black">Drag & Drop file vao day</p>
          <p className="mt-1 text-sm text-zinc-600">Hoac click de chon file .xlsx / .csv</p>
          <input type="file" accept=".xlsx,.csv" className="hidden" onChange={onFileInputChange} />
          <p className="mt-3 text-xs uppercase tracking-[0.16em] text-zinc-500">Target: {target.toUpperCase()}</p>
        </div>
      </label>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border border-black bg-black px-4 py-2 text-sm font-semibold text-white"
          disabled={loading}
        >
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
          {loading ? `Dang import... ${progress}%` : 'San sang import'}
        </button>
        <button
          type="button"
          className="rounded-lg border border-black bg-white px-4 py-2 text-sm font-semibold text-black"
          onClick={() => setMessage('')}
        >
          Huy
        </button>
      </div>

      {loading ? (
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
          <div className="h-full bg-black transition-all" style={{ width: `${progress}%` }} />
        </div>
      ) : null}

      {message ? <p className="mt-3 text-sm text-zinc-600">{message}</p> : null}

      {target === 'subjects' ? (
        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
          Required columns for Subject import: <strong>subject_code</strong>, <strong>subject_name</strong>, <strong>school_year</strong> (hoac academic_year, dinh dang YYYY-YYYY), <strong>semester</strong> (1, 2, SUMMER).
        </div>
      ) : null}
    </section>
  )
}
