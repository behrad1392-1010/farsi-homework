import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ADMIN_PASSWORD, api } from '../lib/api'
import type { Assignment, Submission } from '../lib/types'
import { faNum } from '../lib/format'
import { showToast } from '../lib/toast'
import { Spinner } from '../components/Spinner'
import AssignmentForm from '../components/admin/AssignmentForm'
import AssignmentList from '../components/admin/AssignmentList'
import SubmissionsView from '../components/admin/SubmissionsView'

const SESSION_KEY = 'fh_admin_ok'

export default function Admin() {
  // ورود در حافظه دائم مرورگر می‌ماند تا هر بار رمز وارد نشود
  const [authed, setAuthed] = useState(() => localStorage.getItem(SESSION_KEY) === '1')
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState<'assignments' | 'submissions'>('assignments')
  const [assignments, setAssignments] = useState<Assignment[] | null>(null)
  const [submissions, setSubmissions] = useState<Submission[] | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Assignment | null>(null)
  const [focusId, setFocusId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [a, s] = await Promise.all([api.getAssignments(true), api.getAllSubmissions()])
      setAssignments(a)
      setSubmissions(s)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات', 'error')
      setAssignments([])
      setSubmissions([])
    }
  }, [])

  useEffect(() => {
    if (authed && assignments === null) void load()
  }, [authed, assignments, load])

  function login(e: React.FormEvent) {
    e.preventDefault()
    if (password === ADMIN_PASSWORD) {
      localStorage.setItem(SESSION_KEY, '1')
      setAuthed(true)
      setPassword('')
      showToast('خوش آمدید', 'success')
    } else {
      showToast('رمز عبور درست نیست', 'error')
    }
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setAuthed(false)
    setAssignments(null)
    setSubmissions(null)
  }

  async function deleteAssignment(a: Assignment) {
    const count = submissions?.filter((s) => s.assignmentId === a.id).length || 0
    const msg =
      count > 0
        ? `تکلیف «${a.title}» و ${faNum(count)} ارسال آن برای همیشه حذف شود؟`
        : `تکلیف «${a.title}» حذف شود؟`
    if (!window.confirm(msg)) return
    try {
      await Promise.allSettled(a.media.map((m) => api.deleteFile(m.bucket, m.path)))
      await api.deleteAssignment(a.id)
      showToast('تکلیف حذف شد', 'success')
      void load()
    } catch {
      showToast('حذف ناموفق بود', 'error')
    }
  }

  // ── صفحه ورود ──
  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <form
          onSubmit={login}
          className="fade-up w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_10px_40px_rgba(15,23,42,0.08)]"
        >
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-black text-white">
              ف
            </span>
            <h1 className="mt-4 text-lg font-extrabold text-slate-800">پنل مدیر کلاس فارسی</h1>
            <p className="mt-1 text-[13px] text-slate-400">برای ادامه رمز عبور را وارد کنید</p>
          </div>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="رمز عبور"
            autoFocus
            className="mt-6 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-[15px] outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          />
          <button
            type="submit"
            className="mt-3 w-full rounded-xl bg-indigo-600 py-3 text-[14.5px] font-bold text-white shadow-[0_4px_14px_rgba(79,70,229,0.3)] transition hover:bg-indigo-700"
          >
            ورود
          </button>
          <Link
            to="/"
            className="mt-4 block text-center text-[13px] font-medium text-slate-400 hover:text-indigo-600"
          >
            بازگشت به صفحه تکالیف
          </Link>
        </form>
      </div>
    )
  }

  // ── داشبورد ──
  const list = assignments || []
  const subs = submissions || []
  const newCount = subs.filter((s) => s.status === 'new').length
  const loading = assignments === null

  return (
    <div className="min-h-screen bg-slate-100">
      {/* هدر پنل */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-black text-white">
              ف
            </span>
            <div className="leading-tight">
              <p className="text-[13.5px] font-extrabold text-slate-800">پنل مدیر</p>
              <p className="text-[11px] text-slate-400">کلاس فارسی</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              to="/"
              className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              نمای سایت
            </Link>
            <button
              onClick={logout}
              className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-rose-500 transition hover:bg-rose-50"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6">
        {loading ? (
          <Spinner label="در حال دریافت اطلاعات…" />
        ) : (
          <>
            {/* آمار سریع */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatCard label="تکالیف" value={faNum(list.length)} color="indigo" />
              <StatCard label="ارسال‌ها" value={faNum(subs.length)} color="emerald" />
              <StatCard label="تازه" value={faNum(newCount)} color="rose" />
            </div>

            {/* تب‌ها */}
            <div className="mt-5 flex flex-wrap gap-2">
              <TabBtn
                active={tab === 'assignments'}
                onClick={() => setTab('assignments')}
                label="تکالیف"
              />
              <TabBtn
                active={tab === 'submissions'}
                onClick={() => setTab('submissions')}
                label={`ارسال بچه‌ها${newCount > 0 ? ` (${faNum(newCount)})` : ''}`}
              />
            </div>

            {tab === 'assignments' && (
              <div className="mt-4 space-y-4">
                <button
                  onClick={() => {
                    setEditing(null)
                    setFormOpen(true)
                  }}
                  className="w-full rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 py-3.5 text-[14px] font-bold text-indigo-700 transition hover:bg-indigo-50"
                >
                  ＋ تکلیف جدید
                </button>
                <AssignmentList
                  assignments={list}
                  submissions={subs}
                  onEdit={(a) => {
                    setEditing(a)
                    setFormOpen(true)
                  }}
                  onDelete={deleteAssignment}
                  onViewSubmissions={(id) => {
                    setFocusId(id)
                    setTab('submissions')
                  }}
                />
              </div>
            )}

            {tab === 'submissions' && (
              <div className="mt-4">
                <SubmissionsView
                  assignments={list}
                  submissions={subs}
                  focusId={focusId}
                  onChanged={() => void load()}
                />
              </div>
            )}
          </>
        )}
      </div>

      {formOpen && (
        <AssignmentForm
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => void load()}
        />
      )}
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  }
  return (
    <div className={`rounded-2xl px-2.5 py-3 text-center ring-1 sm:px-4 sm:py-3.5 ${colors[color]}`}>
      <p className="text-lg font-extrabold sm:text-xl">{value}</p>
      <p className="mt-0.5 text-[11px] font-semibold opacity-80 sm:text-[11.5px]">{label}</p>
    </div>
  )
}

function TabBtn({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl px-4 py-2.5 text-[13.5px] font-bold transition ${
        active
          ? 'bg-white text-indigo-700 shadow-[0_1px_3px_rgba(15,23,42,0.08)] ring-1 ring-slate-200'
          : 'text-slate-500 hover:bg-white/60'
      }`}
    >
      {label}
    </button>
  )
}
