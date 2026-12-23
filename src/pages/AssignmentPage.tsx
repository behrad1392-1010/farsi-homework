import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Assignment } from '../lib/types'
import { formatDate, isPast } from '../lib/format'
import MediaGallery from '../components/MediaGallery'
import UploadForm from '../components/UploadForm'
import { Spinner } from '../components/Spinner'
import { showToast } from '../lib/toast'
import { hasSubmitted } from './Home'

export default function AssignmentPage() {
  const { id } = useParams<{ id: string }>()
  const [assignment, setAssignment] = useState<Assignment | null>(null)
  const [missing, setMissing] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!id) return
    let alive = true
    api
      .getAssignments(true)
      .then((list) => {
        if (!alive) return
        const found = list.find((a) => a.id === id) || null
        if (found && !found.published) {
          setMissing(true)
          return
        }
        setAssignment(found)
        if (!found) setMissing(true)
        setSent(hasSubmitted(id))
      })
      .catch(() => {
        if (alive) showToast('خطا در دریافت تکلیف', 'error')
      })
    return () => {
      alive = false
    }
  }, [id])

  if (missing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-5xl">🧩</p>
        <h1 className="mt-4 text-lg font-bold text-slate-700">تکلیف پیدا نشد</h1>
        <p className="mt-1 text-[13.5px] text-slate-400">
          ممکن است حذف شده یا هنوز منتشر نشده باشد.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          بازگشت به لیست تکالیف
        </Link>
      </div>
    )
  }

  if (!assignment) return <Spinner />

  const past = isPast(assignment.dueDate)
  const images = assignment.media.filter((m) => m.kind === 'image').length
  const pdfs = assignment.media.filter((m) => m.kind === 'pdf').length

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 transition hover:text-indigo-600"
      >
        ‹ بازگشت به تکالیف
      </Link>

      {/* هدر تکلیف */}
      <article className="mt-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          {assignment.dueDate && (
            <span
              className={`rounded-lg px-2.5 py-1 text-[12px] font-bold ${
                past
                  ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-100'
                  : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100'
              }`}
            >
              مهلت ارسال: {formatDate(assignment.dueDate)}
            </span>
          )}
          {sent && (
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[12px] font-bold text-emerald-600 ring-1 ring-emerald-100">
              شما ارسال کرده‌اید ✓
            </span>
          )}
        </div>
        <h1 className="mt-3 text-xl font-extrabold leading-8 text-slate-800">
          {assignment.title}
        </h1>
        {assignment.description && (
          <p className="mt-3 text-[14.5px] leading-8 whitespace-pre-line text-slate-600">
            {assignment.description}
          </p>
        )}
        {(images > 0 || pdfs > 0) && (
          <div className="mt-4 flex flex-wrap gap-2 text-[12px] font-medium text-slate-500">
            {images > 0 && (
              <span className="rounded-lg bg-slate-100 px-2 py-1">📷 {images.toLocaleString('fa-IR')} عکس</span>
            )}
            {pdfs > 0 && (
              <span className="rounded-lg bg-slate-100 px-2 py-1">📄 {pdfs.toLocaleString('fa-IR')} فایل PDF</span>
            )}
          </div>
        )}
      </article>

      {/* فایل‌های تکلیف */}
      <section className="mt-6">
        <h2 className="mb-3 text-[15px] font-extrabold text-slate-700">فایل‌های تکلیف</h2>
        <MediaGallery media={assignment.media} />
      </section>

      {/* ارسال تکلیف */}
      <section className="mt-6">
        {sent ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">
              ✓
            </div>
            <h3 className="mt-3 text-[15px] font-bold text-emerald-800">
              شما برای این تکلیف ارسال کرده‌اید
            </h3>
            <p className="mt-1 text-[13px] leading-6 text-emerald-700">
              برای هر تکلیف فقط یک ارسال مجاز است.
              <br />
              اگر می‌خواهید فایل‌تان را عوض کنید، اول آن را حذف و بعد دوباره بفرستید.
            </p>
            <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
              <Link
                to="/track"
                className="rounded-xl bg-white px-5 py-2.5 text-[13.5px] font-bold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
              >
                📨 ارسال‌های من (مشاهده/حذف)
              </Link>
              <Link
                to="/"
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-emerald-700"
              >
                رفتن به تکالیف دیگر
              </Link>
            </div>
          </div>
        ) : (
          <UploadForm
            key={assignment.id}
            assignmentId={assignment.id}
            onSubmitted={() => setSent(true)}
          />
        )}
      </section>
    </div>
  )
}
