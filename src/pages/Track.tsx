import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Assignment, Submission } from '../lib/types'
import { faNum, formatDateTime } from '../lib/format'
import { showToast } from '../lib/toast'
import { Spinner } from '../components/Spinner'

const NAME_KEY = 'fh_my_name'

/**
 * پنل پیگیری دانش‌آموز: با نام، ارسال‌های خود را می‌بیند،
 * وضعیت بررسی را چک می‌کند و در صورت نیاز برای ویرایش حذف می‌کند.
 */
export default function Track() {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || '')
  const [searched, setSearched] = useState('')
  const [subs, setSubs] = useState<Submission[] | null>(null)
  const [titles, setTitles] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  async function search(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim()
    if (!n) {
      showToast('نام و نام خانوادگی خود را بنویسید', 'error')
      return
    }
    setBusy(true)
    setSubs(null)
    try {
      const [list, assignments] = await Promise.all([
        api.getSubmissionsByName(n),
        api.getAssignments(false),
      ])
      localStorage.setItem(NAME_KEY, n)
      setTitles(Object.fromEntries(assignments.map((a: Assignment) => [a.id, a.title])))
      setSubs(list)
      setSearched(n)
      if (list.length === 0) showToast('ارسالی با این نام پیدا نشد', 'info')
    } catch {
      showToast('خطا در دریافت اطلاعات', 'error')
      setSubs([])
    } finally {
      setBusy(false)
    }
  }

  async function remove(s: Submission) {
    const title = titles[s.assignmentId] || 'این تکلیف'
    if (
      !window.confirm(
        `ارسال شما برای «${title}» حذف شود؟\nبعد از حذف می‌توانید نسخه جدید بفرستید.`,
      )
    )
      return
    try {
      await Promise.allSettled(s.files.map((f) => api.deleteFile(f.bucket, f.path)))
      await api.deleteSubmission(s.id)
      localStorage.removeItem(`fh_sent_${s.assignmentId}`)
      setSubs((prev) => (prev || []).filter((x) => x.id !== s.id))
      showToast('ارسال حذف شد — حالا می‌توانید دوباره بفرستید', 'success')
    } catch {
      showToast('حذف ناموفق بود، دوباره تلاش کنید', 'error')
    }
  }

  // نام ذخیره‌شده در این مرورگر خودکار جستجو شود
  useEffect(() => {
    if (name.trim()) void search(new Event('submit') as unknown as React.FormEvent)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-12">
      <h1 className="text-xl font-extrabold text-slate-800">پیگیری ارسال‌های من 📨</h1>
      <p className="mt-1 text-[13.5px] leading-6 text-slate-500">
        نام خود را بنویسید تا ارسال‌هایتان را ببینید، وضعیت بررسی را چک کنید یا برای ویرایش،
        ارسال قبلی را حذف کنید.
      </p>

      <form onSubmit={search} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: سارا محمدی"
          maxLength={80}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[14.5px] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
        />
        <button
          type="submit"
          disabled={busy}
          className="shrink-0 rounded-xl bg-indigo-600 px-6 py-3 text-[14.5px] font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy ? 'در حال جستجو…' : 'جستجو'}
        </button>
      </form>

      {busy && <div className="mt-6"><Spinner label="در حال جستجو…" /></div>}

      {!busy && subs !== null && subs.length > 0 && (
        <p className="mt-5 text-[13px] font-medium text-slate-500">
          {faNum(subs.length)} ارسال برای «{searched}» پیدا شد
        </p>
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
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[12px] font-bold ring-1 ${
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

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => remove(s)}
                  className="rounded-xl bg-rose-50 px-4 py-2.5 text-[13px] font-bold text-rose-600 ring-1 ring-rose-100 transition hover:bg-rose-100"
                >
                  🗑 حذف برای ارسال مجدد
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
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 text-[15px] font-bold text-slate-600">ارسالی پیدا نشد</p>
          <p className="mt-1 text-[13px] leading-6 text-slate-400">
            اگر با نام دیگری تکلیف فرستاده‌اید، همان نام را وارد کنید.
            <br />
            برای ارسال تکلیف جدید به{' '}
            <Link to="/" className="font-semibold text-indigo-600 hover:underline">
              صفحه تکالیف
            </Link>{' '}
            بروید.
          </p>
        </div>
      )}
    </div>
  )
}
