import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Assignment, Submission } from '../lib/types'
import { faNum, formatDateTime } from '../lib/format'
import { showToast } from '../lib/toast'
import { forgetSubmission, mySubmissionIds } from '../lib/mine'
import { Spinner } from '../components/Spinner'

/**
 * پنل پیگیری دانش‌آموز — فقط ارسال‌های همین دستگاه.
 *
 * نیازی به نام یا جستجو نیست: شناسه ارسال‌ها هنگام فرستادن ذخیره شده،
 * پس هیچ‌کس دیگری با دانستن نام کسی نمی‌تواند ارسال‌های او را ببیند یا حذف کند.
 */
export default function Track() {
  const [subs, setSubs] = useState<Submission[] | null>(null)
  const [titles, setTitles] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)

  const load = useCallback(async () => {
    setBusy(true)
    try {
      const ids = mySubmissionIds()
      const [list, assignments] = await Promise.all([
        api.getSubmissionsByIds(ids),
        api.getAssignments(false),
      ])
      setTitles(Object.fromEntries(assignments.map((a: Assignment) => [a.id, a.title])))
      // شناسه‌هایی که دیگر روی سرور نیستند (مثلاً توسط مدیر حذف شده) پاک می‌شوند
      const alive = new Set(list.map((s) => s.id))
      for (const id of ids) if (!alive.has(id)) forgetSubmission(id)
      setSubs(list)
    } catch {
      showToast('خطا در دریافت اطلاعات', 'error')
      setSubs([])
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function remove(s: Submission) {
    const title = titles[s.assignmentId] || 'این تکلیف'
    if (
      !window.confirm(
        `ارسال شما برای «${title}» حذف شود؟\nبعد از حذف می‌توانید نسخه جدید بفرستید.`,
      )
    )
      return
    setDeleting(s.id)
    try {
      await Promise.allSettled(s.files.map((f) => api.deleteFile(f.bucket, f.path)))
      await api.deleteSubmission(s.id)
      forgetSubmission(s.id)
      localStorage.removeItem(`fh_sent_${s.assignmentId}`)
      setSubs((prev) => (prev || []).filter((x) => x.id !== s.id))
      showToast('ارسال حذف شد — حالا می‌توانید دوباره بفرستید', 'success')
    } catch {
      showToast('حذف ناموفق بود، دوباره تلاش کنید', 'error')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-12">
      <h1 className="text-xl font-extrabold text-slate-800">ارسال‌های من 📨</h1>
      <p className="mt-1 text-[13.5px] leading-6 text-slate-500">
        فقط ارسال‌هایی که با همین گوشی یا مرورگر فرستاده‌اید اینجا نمایش داده می‌شود.
        نیازی به نام یا جستجو نیست و کس دیگری به آن‌ها دسترسی ندارد.
      </p>

      <div className="mt-4 flex items-center justify-between">
        <button
          onClick={() => void load()}
          disabled={busy}
          className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
        >
          ↻ به‌روزرسانی
        </button>
        {subs !== null && subs.length > 0 && (
          <span className="text-[12.5px] font-medium text-slate-400">
            {faNum(subs.length)} ارسال
          </span>
        )}
      </div>

      {busy && subs === null && (
        <div className="mt-6">
          <Spinner label="در حال دریافت ارسال‌ها…" />
        </div>
      )}

      {!busy && subs !== null && (
        <ul className="mt-3 space-y-3">
          {subs.map((s) => (
            <li
              key={s.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold text-slate-800">
                    {titles[s.assignmentId] || 'تکلیف'}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-slate-400">
                    {formatDateTime(s.createdAt)}
                    {s.studentClass ? ` • ${s.studentClass}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-[12px] font-bold ring-1 ${
                    s.status === 'checked'
                      ? 'bg-emerald-50 text-emerald-600 ring-emerald-200'
                      : 'bg-amber-50 text-amber-600 ring-amber-200'
                  }`}
                >
                  {s.status === 'checked' ? 'بررسی شد ✓' : 'در انتظار بررسی'}
                </span>
              </div>

              {s.files.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {s.files.map((f) => (
                    <a
                      key={f.id}
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-200"
                    >
                      {f.kind === 'image' ? '🖼️' : '📄'} مشاهده فایل
                    </a>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => void remove(s)}
                  disabled={deleting === s.id}
                  className="rounded-xl bg-rose-50 px-4 py-2.5 text-[13px] font-bold text-rose-600 ring-1 ring-rose-100 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {deleting === s.id ? 'در حال حذف…' : '🗑 حذف برای ارسال مجدد'}
                </button>
                <Link
                  to={`/assignment/${s.assignmentId}`}
                  className="rounded-xl bg-slate-100 px-4 py-2.5 text-[13px] font-bold text-slate-600 transition hover:bg-slate-200"
                >
                  رفتن به تکلیف
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!busy && subs !== null && subs.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-10">
          <p className="text-4xl">📭</p>
          <p className="mt-3 text-[15px] font-bold text-slate-600">
            ارسالی از این دستگاه ثبت نشده
          </p>
          <div className="mx-auto mt-2 max-w-md space-y-1.5 text-[13px] leading-6 text-slate-400">
            <p>
              اگر تکلیفی فرستاده‌اید ولی اینجا خالی است، دو حالت دارد: یا هنوز چیزی
              نفرستاده‌اید، یا ارسالتان را با دستگاه یا مرورگر دیگری انجام داده‌اید.
            </p>
            <p>
              در هر دو حالت نگران نباشید — <b className="text-slate-500">استاد همه ارسال‌ها را
              در پنل مدیر می‌بیند</b> و این صفحه فقط برای راحتی خودتان است.
            </p>
          </div>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-indigo-700"
          >
            رفتن به صفحه تکالیف
          </Link>
        </div>
      )}
    </div>
  )
}
