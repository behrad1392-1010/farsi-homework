import { Link } from 'react-router-dom'
import type { Assignment } from '../lib/types'
import { faNum, formatDate, isPast } from '../lib/format'

interface Props {
  assignment: Assignment
  sent?: boolean
}

export default function AssignmentCard({ assignment, sent }: Props) {
  const images = assignment.media.filter((m) => m.kind === 'image').length
  const pdfs = assignment.media.filter((m) => m.kind === 'pdf').length
  const past = isPast(assignment.dueDate)

  return (
    <Link
      to={`/assignment/${assignment.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_8px_24px_rgba(79,70,229,0.10)]"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[15.5px] font-bold leading-6 text-slate-800 group-hover:text-indigo-700">
          {assignment.title}
        </h2>
        {sent && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600 ring-1 ring-emerald-200">
            ارسال شد ✓
          </span>
        )}
      </div>

      {assignment.description && (
        <p className="clamp-2 mt-2 text-[13px] leading-6 text-slate-500">{assignment.description}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-[12px]">
        {assignment.dueDate && (
          <span
            className={`rounded-lg px-2 py-1 font-medium ${
              past
                ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-100'
                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
            }`}
          >
            مهلت: {formatDate(assignment.dueDate)}
          </span>
        )}
        {images > 0 && (
          <span className="rounded-lg bg-indigo-50 px-2 py-1 font-medium text-indigo-600 ring-1 ring-indigo-100">
            📷 {faNum(images)} عکس
          </span>
        )}
        {pdfs > 0 && (
          <span className="rounded-lg bg-orange-50 px-2 py-1 font-medium text-orange-600 ring-1 ring-orange-100">
            📄 {faNum(pdfs)} فایل PDF
          </span>
        )}
        {assignment.media.length === 0 && (
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-500">
            بدون فایل
          </span>
        )}
      </div>
    </Link>
  )
}
