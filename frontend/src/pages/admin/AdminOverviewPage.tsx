import { FileIcon, SchoolIcon, UsersIcon } from '../../components/admin/AdminDashboardParts'

interface AdminOverviewPageProps {
  usersCount: number
  teachersCount: number
  studentsCount: number
  subjectsCount: number
  documentsCount: number
}

export function AdminOverviewPage({ usersCount, teachersCount, studentsCount, subjectsCount, documentsCount }: AdminOverviewPageProps) {
  const chartValues = [36, 52, 84, 67, 98, 90]

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 overflow-hidden rounded-[1.7rem] border border-slate-200 bg-[#f6f8fd] p-5 text-slate-900 shadow-[0_14px_50px_rgba(15,23,42,0.08)] sm:p-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.38em] text-blue-700/80">Bảng điều khiển trung tâm</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Tổng quan Hệ thống</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          Giữ mọi thứ trong một màn hình tập trung: users, học phần, tài liệu, và các chỉ số vận hành chính.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1.55fr]">
        <div className="overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <UsersIcon className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">+12.5%</span>
          </div>
          <p className="mt-4 text-sm font-medium text-slate-600">Người dùng</p>
          <p className="mt-1 text-4xl font-black tracking-tight text-slate-950">{usersCount.toLocaleString()}</p>
          <div className="mt-4 flex h-16 items-end gap-2 rounded-2xl bg-slate-50 px-4 pb-4 pt-3">
            {[34, 58, 42, 72, 60, 86, 64].map((height, index) => (
              <span
                key={height}
                className="flex-1 rounded-t-2xl bg-blue-100"
                style={{ height: `${height}%`, opacity: 0.35 + index * 0.08 }}
              />
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              <SchoolIcon className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">Ổn định</span>
          </div>
          <p className="mt-4 text-sm font-medium text-slate-600">Học phần</p>
          <p className="mt-1 text-4xl font-black tracking-tight text-slate-950">{subjectsCount.toLocaleString()}</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-[11px] font-semibold text-slate-500">
            <div className="rounded-2xl bg-slate-50 px-3 py-2 text-center">{teachersCount} giảng viên</div>
            <div className="rounded-2xl bg-slate-50 px-3 py-2 text-center">{studentsCount} sinh viên</div>
            <div className="rounded-2xl bg-slate-50 px-3 py-2 text-center">{documentsCount} tài liệu</div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-blue-500 bg-[linear-gradient(135deg,#2f79e8,#1f63db)] p-5 text-white shadow-[0_18px_50px_rgba(31,99,219,0.35)]">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/75">
            <FileIcon className="h-4 w-4" />
            Tài liệu Hệ thống
          </div>
          <div className="mt-4 text-5xl font-black tracking-tight">{documentsCount.toLocaleString()}</div>
          <div className="mt-1 text-sm text-white/80">tập tin</div>
          <div className="mt-6 flex items-center gap-3">
            <div className="flex -space-x-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-[10px] font-bold">QA</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-slate-900/20 text-[10px] font-bold">IT</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-slate-950/20 text-[10px] font-bold">+14</span>
            </div>
            <p className="text-xs leading-5 text-white/80">Đang được xem bởi nhóm biên tập</p>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 gap-6 xl:grid-cols-[minmax(0,1.55fr)_0.78fr]">
        <div className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-950">Tăng trưởng Hệ thống</h2>
              <p className="mt-1 text-sm text-slate-500">Thống kê lưu lượng 6 tháng qua</p>
            </div>
            <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs font-semibold text-slate-500">
              <span className="rounded-full bg-white px-4 py-2 text-slate-900 shadow-sm">Tháng</span>
              <span className="px-4 py-2">Năm</span>
            </div>
          </div>

          <div className="mt-6 flex h-72 items-end gap-3 rounded-[1.4rem] bg-[#f6f8fd] px-5 pb-5 pt-8">
            {chartValues.map((value, index) => (
              <div key={value} className="flex flex-1 flex-col items-center gap-3">
                <div className="flex w-full flex-col justify-end rounded-[1.2rem] bg-blue-100/75 p-1" style={{ height: `${value}%`, minHeight: '96px' }}>
                  <div
                    className={index === chartValues.length - 1 ? 'rounded-[1rem] bg-blue-600' : 'rounded-[1rem] bg-blue-500'}
                    style={{ height: `${Math.max(value - 20, 30)}%` }}
                  />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Tháng {index + 1}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-[1.7rem] border border-slate-200 bg-[#26324a] p-5 text-white shadow-[0_16px_50px_rgba(15,23,42,0.16)]">
            <h3 className="text-xl font-bold tracking-tight">Thao tác Nhanh</h3>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { label: 'THÊM TV' },
                { label: 'TẢI TỆP' },
                { label: 'BÁO CÁO' },
                { label: 'GỬI TB' },
              ].map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="flex h-18 flex-col items-center justify-center rounded-2xl border border-white/5 bg-white/6 px-3 py-4 text-xs font-bold tracking-wide text-white/90 transition hover:bg-white/10"
                >
                  <span className="text-lg font-black">+</span>
                  <span className="mt-2">{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
            <h3 className="text-xl font-bold tracking-tight text-slate-950">Trạng thái Server</h3>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
                  <span>Băng thông</span>
                  <span className="text-blue-700">82%</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-2 w-[82%] rounded-full bg-blue-600" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
                  <span>CPU Load</span>
                  <span className="text-emerald-600">34%</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-2 w-[34%] rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-[1.2rem] border border-emerald-100 bg-emerald-50 px-4 py-4 text-sm font-medium text-emerald-800">
              Tất cả dịch vụ đang hoạt động bình thường
            </div>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 gap-6 xl:grid-cols-[minmax(0,1.55fr)_0.78fr]">
        <div className="overflow-hidden rounded-[1.7rem] border border-slate-200 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-xl font-bold tracking-tight text-slate-950">Hoạt động Gần đây</h2>
            <p className="mt-1 text-sm text-slate-500">Một số thay đổi mới nhất trong hệ thống</p>
          </div>
          <div className="overflow-hidden">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                <tr>
                  <th className="px-5 py-4 font-semibold">Người dùng</th>
                  <th className="px-5 py-4 font-semibold">Hành động</th>
                  <th className="px-5 py-4 font-semibold">Trạng thái</th>
                  <th className="px-5 py-4 font-semibold">Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Tấn Duy', 'Tải lên tài liệu', 'Thành công', '2 phút'],
                  ['Ngọc Anh', 'Tạo subject mới', 'Đang xử lý', '14 phút'],
                  ['Minh Khoa', 'Import users', 'Hoàn tất', '1 giờ'],
                ].map((row) => (
                  <tr key={row[0]} className="border-t border-slate-100">
                    <td className="px-5 py-4 font-medium text-slate-900">{row[0]}</td>
                    <td className="px-5 py-4 text-slate-600">{row[1]}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{row[2]}</span>
                    </td>
                    <td className="px-5 py-4 text-slate-500">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-xl font-bold tracking-tight text-slate-950">Chỉ số nhanh</h3>
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Users</div>
              <div className="mt-2 text-3xl font-black text-slate-950">{usersCount.toLocaleString()}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Subjects</div>
              <div className="mt-2 text-3xl font-black text-slate-950">{subjectsCount.toLocaleString()}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Documents</div>
              <div className="mt-2 text-3xl font-black text-slate-950">{documentsCount.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
