import { useEffect, useState } from 'react'
import { Users, AlertCircle, BarChart3 } from 'lucide-react'
import { getStudentTracking, type TeacherEnrollmentItem } from '../../../services/teacherService'
import { StudentResultsModal } from './StudentResultsModal'

interface StudentsListProps {
  subjectId: number
}

export function StudentsList({ subjectId }: StudentsListProps) {
  const [rows, setRows] = useState<TeacherEnrollmentItem[]>([])
  const [message, setMessage] = useState('')
  const [isResultsOpen, setIsResultsOpen] = useState(false)
  const [selectedStudentEmail, setSelectedStudentEmail] = useState<string>()

  useEffect(() => {
    async function load() {
      const result = await getStudentTracking(subjectId)
      setRows(result.data ?? [])
      if (result.error) setMessage(result.error)
    }

    void load()
  }, [subjectId])

  const handleViewResults = (studentEmail: string | undefined) => {
    if (!studentEmail) {
      return
    }
    setSelectedStudentEmail(studentEmail)
    setIsResultsOpen(true)
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-orange-600" />
        <h2 className="text-lg font-semibold text-zinc-900">Students</h2>
        <span className="text-xs text-zinc-500">({rows.length} students)</span>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
            <Users className="mx-auto h-12 w-12 text-zinc-300" />
            <p className="mt-3 text-sm text-zinc-600">No students enrolled yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Student Name</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Email</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Status</th>
                  <th className="px-4 py-3 text-center font-medium text-zinc-700">Grade</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Enrolled Date</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {rows.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3 text-zinc-900 font-medium text-sm">
                      {item.student_name || 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 text-xs">{item.student_email || 'N/A'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700">
                        {item.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex rounded-lg bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700">
                        {item.grade !== null && item.grade !== undefined ? item.grade.toFixed(1) : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 text-xs">
                      {item.enrolled_date
                        ? new Date(item.enrolled_date).toLocaleDateString('vi-VN')
                        : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleViewResults(item.student_email)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 transition"
                      >
                        <BarChart3 className="h-3 w-3" />
                        Results
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {message && (
          <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3 flex gap-2">
            <AlertCircle className="h-4 w-4 text-yellow-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-yellow-700">{message}</p>
          </div>
        )}
      </div>

      <StudentResultsModal
        isOpen={isResultsOpen}
        onClose={() => setIsResultsOpen(false)}
        studentEmail={selectedStudentEmail}
      />
    </section>
  )
}
