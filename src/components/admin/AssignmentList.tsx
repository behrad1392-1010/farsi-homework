import type { Assignment, Submission } from '../../lib/types'
import { faNum, formatDate } from '../../lib/format'

interface Props {
  assignments: Assignment[]
  submissions: Submission[]
  onEdit: (a: Assignment) => void
  onDelete: (a: Assignment) => void
  onViewSubmissions: (assignmentId: string) => void
}

export default function AssignmentList({
  assignments,
  submissions,
  onEdit,
  onDelete,
  onViewSubmissions,
}: Props) {
  if (assignments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-4xl">🗂️</p>
        <p className="mt-3 text-[15px] font-bold text-slate-600">هنوز تکلیفی ساخته نشده</p>
        <p className="mt-1 text-[13px] text-slate-400">
          با دکمه «تکلیف جدید» اولین تکلیف کلاس را بسازید.
        </p>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {assignments.map((a) => {
        const subs = submissions.filter((s) => s.assignmentId === a.id)
        const news = subs.filter((s) => s.status === 'new').length
        const images = a.media.filter((m) => m.kind === 'image').length
        const pdfs = a.media.filter((m) => m.kind === 'pdf').length

        return (
          <li
            key={a.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-bold text-slate-800">{a.title}</h3>
                  <span
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-bold ring-1 ${
                      a.published
                        ? 'bg-emerald-50 text-emerald-600 ring-emerald-200'
                        : 'bg-slate-100 text-slate-500 ring-slate-200'
                    }`}
                  >
                    {a.published ? 'منتشر شده' : 'پیش‌نویس'}
                  </span>
                </div>

                {a.description && (
                  <p className="clamp-2 mt-1 text-[13px] leading-6 text-slate-500">{a.description}</p>
                )}

                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11.5px] font-medium text-slate-500">
                  {a.dueDate && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5">
                      مهلت: {formatDate(a.dueDate)}
                    </span>
                  )}
                  <span className="rounded-md bg-slate-100 px-2 py-0.5">
                    {faNum(images)} عکس{pdfs > 0 ? ` • ${faNum(pdfs)} PDF` : ''}
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-600">
                    {faNum(subs.length)} ارسال
                  </span>
                </div>
              </div>

              <div className="flex w-full flex-wrap gap-1.5 sm:w-auto sm:justify-end">
                <button
                  onClick={() => onViewSubmissions(a.id)}
                  className="relative rounded-lg bg-indigo-50 px-3 py-1.5 text-[12.5px] font-bold text-indigo-700 transition hover:bg-indigo-100"
                >
                  ارسال‌ها
                  {news > 0 && (
                    <span className="mr-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10.5px] font-bold text-white">
                      {faNum(news)}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => onEdit(a)}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-[12.5px] font-semibold text-slate-600 transition hover:bg-slate-200"
                >
                  ویرایش
                </button>
                <button
                  onClick={() => onDelete(a)}
                  className="rounded-lg bg-rose-50 px-3 py-1.5 text-[12.5px] font-semibold text-rose-600 transition hover:bg-rose-100"
                >
                  حذف
                </button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
