import { useEffect, useMemo, useState } from 'react'
import { api } from '../../lib/api'
import type { Assignment, Submission } from '../../lib/types'
import { faNum, formatDateTime } from '../../lib/format'
import { downloadFile } from '../../lib/download'
import { showToast } from '../../lib/toast'
import Modal from '../Modal'

interface Props {
  assignments: Assignment[]
  submissions: Submission[]
  focusId: string | null
  onChanged: () => void
}

type Filter = 'all' | 'new' | 'checked'

export default function SubmissionsView({ assignments, submissions, focusId, onChanged }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [viewing, setViewing] = useState<Submission | null>(null)
  const [zipping, setZipping] = useState(false)

  useEffect(() => {
    if (focusId && assignments.some((a) => a.id === focusId)) setSelectedId(focusId)
  }, [focusId, assignments])

  useEffect(() => {
    if (!selectedId && assignments.length > 0) {
      // پیش‌فرض: تکلیفی که ارسال دارد تا بچه‌ها بی‌جهت دیده نشوند
      const withSubs = assignments.find((a) => submissions.some((s) => s.assignmentId === a.id))
      setSelectedId((withSubs || assignments[0]).id)
    }
  }, [assignments, selectedId, submissions])

  const assignment = assignments.find((a) => a.id === selectedId) || null

  const all = useMemo(
    () => submissions.filter((s) => s.assignmentId === selectedId),
    [submissions, selectedId],
  )
  const news = all.filter((s) => s.status === 'new')
  const checked = all.filter((s) => s.status === 'checked')
  const list = filter === 'all' ? all : filter === 'new' ? news : checked

  if (assignments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-4xl">📭</p>
        <p className="mt-3 text-[15px] font-bold text-slate-600">اول یک تکلیف بسازید</p>
        <p className="mt-1 text-[13px] text-slate-400">ارسال بچه‌ها زیر همان تکلیف نمایش داده می‌شود.</p>
      </div>
    )
  }

  async function toggleStatus(s: Submission) {
    try {
      await api.setSubmissionStatus(s.id, s.status === 'new' ? 'checked' : 'new')
      onChanged()
    } catch {
      showToast('تغییر وضعیت ناموفق بود', 'error')
    }
  }

  async function removeSubmission(s: Submission) {
    if (!window.confirm(`ارسال «${s.studentName}» برای همیشه حذف شود؟`)) return
    try {
      await Promise.allSettled(s.files.map((f) => api.deleteFile(f.bucket, f.path)))
      await api.deleteSubmission(s.id)
      showToast('ارسال حذف شد', 'success')
      onChanged()
      setViewing(null)
    } catch {
      showToast('حذف ناموفق بود', 'error')
    }
  }

  async function markAllChecked() {
    try {
      for (const s of news) await api.setSubmissionStatus(s.id, 'checked')
      showToast('همه ارسال‌ها بررسی‌شدند', 'success')
      onChanged()
    } catch {
      showToast('عملیات ناموفق بود', 'error')
    }
  }

  async function downloadZip() {
    if (all.length === 0) {
      showToast('ارسالی وجود ندارد', 'info')
      return
    }
    setZipping(true)
    try {
      const JSZip = (await import('jszip')).default
      const zip = new JSZip()
      let n = 0
      for (const s of all) {
        for (const f of s.files) {
          const res = await fetch(f.url)
          const blob = await res.blob()
          const safe = (s.studentName || 'بدون-نام').replace(/[\\/:*?"<>|\s]+/g, '-')
          const ext =
            f.kind === 'pdf' ? 'pdf' : f.url.startsWith('data:') ? 'jpg' : (f.path.split('.').pop() || 'jpg')
          zip.file(`${safe}-${n + 1}.${ext}`, blob)
          n++
        }
      }
      if (n === 0) {
        showToast('فایلی برای دانلود نیست', 'info')
        return
      }
      const out = await zip.generateAsync({ type: 'blob' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(out)
      a.download = `ارسال‌های-${(assignment?.title || 'تکلیف').replace(/[\\/:*?"<>|]+/g, '-')}.zip`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 15000)
      showToast(`${faNum(n)} فایل دانلود شد`, 'success')
    } catch {
      showToast('ساخت فایل فشرده ناموفق بود', 'error')
    } finally {
      setZipping(false)
    }
  }

  const filterBtn = (key: Filter, label: string, count: number) => (
    <button
      key={key}
      onClick={() => setFilter(key)}
      className={`rounded-lg px-3 py-1.5 text-[12.5px] font-bold transition ${
        filter === key
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
      }`}
    >
      {label} ({faNum(count)})
    </button>
  )

  return (
    <div className="space-y-4">
      {/* انتخاب تکلیف + آمار */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={selectedId || ''}
          onChange={(e) => {
            setSelectedId(e.target.value)
            setFilter('all')
          }}
          className="max-w-full flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
        >
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title} ({faNum(submissions.filter((s) => s.assignmentId === a.id).length)} ارسال)
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5">
          {filterBtn('all', 'همه', all.length)}
          {filterBtn('new', 'تازه', news.length)}
          {filterBtn('checked', 'بررسی‌شده', checked.length)}
        </div>
      </div>

      {/* اکشن‌های گروهی */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={downloadZip}
          disabled={zipping}
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {zipping ? 'در حال ساخت فایل…' : '⬇ دانلود همه (ZIP)'}
        </button>
        <button
          onClick={markAllChecked}
          disabled={news.length === 0}
          className="rounded-xl bg-white px-4 py-2.5 text-[13px] font-bold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-50"
        >
          ✓ همه بررسی شد
        </button>
      </div>

      {/* گرید ارسال‌ها */}
      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-4xl">🗂️</p>
          <p className="mt-3 text-[15px] font-bold text-slate-600">
            {all.length === 0 ? 'هنوز کسی تکلیف نفرستاده' : 'موردی با این فیلتر نیست'}
          </p>
          <p className="mt-1 text-[13px] text-slate-400">
            {all.length === 0
              ? 'به‌محض اینکه بچه‌ها تکلیف بفرستند، همین‌جا نمایش داده می‌شود.'
              : 'فیلتر دیگری را امتحان کنید.'}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((s) => {
            const thumb = s.files.find((f) => f.kind === 'image')
            return (
              <li
                key={s.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <button
                  onClick={() => setViewing(s)}
                  className="relative block aspect-[4/5] w-full bg-slate-100"
                  aria-label={`مشاهده ارسال ${s.studentName}`}
                >
                  {thumb ? (
                    <img
                      src={thumb.url}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1.5 text-3xl">
                      📄
                      <span className="text-[11px] font-bold text-slate-400">PDF</span>
                    </div>
                  )}
                  <span
                    className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10.5px] font-bold ring-1 ${
                      s.status === 'new'
                        ? 'bg-rose-500 text-white ring-rose-400'
                        : 'bg-white/95 text-emerald-600 ring-emerald-200'
                    }`}
                  >
                    {s.status === 'new' ? 'تازه' : 'بررسی شد'}
                  </span>
                  {s.files.length > 1 && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10.5px] font-bold text-white">
                      {faNum(s.files.length)} فایل
                    </span>
                  )}
                </button>

                <div className="p-3">
                  <p className="truncate text-[13.5px] font-bold text-slate-800">{s.studentName}</p>
                  <p className="truncate text-[11.5px] text-slate-400">
                    {s.studentClass ? `${s.studentClass} • ` : ''}
                    {formatDateTime(s.createdAt)}
                  </p>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      onClick={() => setViewing(s)}
                      className="flex-1 rounded-lg bg-indigo-50 py-1.5 text-[11.5px] font-bold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      مشاهده
                    </button>
                    <button
                      onClick={() => toggleStatus(s)}
                      title={s.status === 'new' ? 'علامت‌گذاری بررسی‌شده' : 'بازگشت به تازه'}
                      className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11.5px] font-bold text-slate-600 transition hover:bg-slate-200"
                    >
                      {s.status === 'new' ? '✓' : '↺'}
                    </button>
                    <button
                      onClick={() => removeSubmission(s)}
                      title="حذف"
                      className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11.5px] font-bold text-rose-600 transition hover:bg-rose-100"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* مودال مشاهده ارسال */}
      {viewing && (
        <Modal title={`ارسال ${viewing.studentName}`} onClose={() => setViewing(null)} wide>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-[13px]">
              <div>
                <span className="font-bold text-slate-700">{viewing.studentName}</span>
                {viewing.studentClass && (
                  <span className="text-slate-500"> — {viewing.studentClass}</span>
                )}
              </div>
              <span className="text-slate-400">{formatDateTime(viewing.createdAt)}</span>
            </div>

            <div className="space-y-3">
              {viewing.files.map((f) => (
                <div key={f.id} className="rounded-xl border border-slate-200 p-3">
                  {f.kind === 'image' ? (
                    <img
                      src={f.url}
                      alt=""
                      className="mx-auto max-h-[60vh] rounded-lg object-contain"
                    />
                  ) : (
                    <iframe
                      src={f.url}
                      title="فایل ارسالی"
                      className="h-[55vh] w-full rounded-lg border-0"
                    />
                  )}
                  <div className="mt-2 flex justify-center gap-2">
                    <button
                      onClick={() => downloadFile(f.url, f.path.split('/').pop() || 'file')}
                      className="rounded-lg bg-slate-100 px-3.5 py-1.5 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      ⬇ دانلود
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => toggleStatus(viewing)}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-emerald-700"
              >
                {viewing.status === 'new' ? '✓ علامت‌گذاری بررسی‌شد' : '↺ برگشت به حالت تازه'}
              </button>
              <button
                onClick={() => removeSubmission(viewing)}
                className="rounded-xl bg-rose-50 px-4 py-2.5 text-[13.5px] font-bold text-rose-600 hover:bg-rose-100"
              >
                حذف
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
