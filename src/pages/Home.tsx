import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Assignment } from '../lib/types'
import AssignmentCard from '../components/AssignmentCard'
import { SkeletonGrid } from '../components/Spinner'
import { showToast } from '../lib/toast'

export function hasSubmitted(assignmentId: string): boolean {
  return Boolean(localStorage.getItem(`fh_sent_${assignmentId}`))
}

export default function Home() {
  const [items, setItems] = useState<Assignment[] | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    api
      .getAssignments(false)
      .then((list) => {
        if (alive) setItems(list)
      })
      .catch(() => {
        if (alive) {
          setItems([])
          showToast('خطا در دریافت تکالیف', 'error')
        }
      })
    return () => {
      alive = false
    }
  }, [tick])

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {/* بنر خوش‌آمد */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-bl from-indigo-600 via-indigo-500 to-violet-600 px-6 py-7 text-white shadow-[0_10px_30px_rgba(79,70,229,0.25)] sm:px-9 sm:py-9">
        <p className="text-[13px] font-medium text-indigo-100">سلام دانش‌آموز عزیز 👋</p>
        <h1 className="mt-1 text-xl font-extrabold leading-8 sm:text-2xl">
          تکلیف‌های کلاس فارسی اینجاست
        </h1>
        <p className="mt-2 max-w-xl text-[13.5px] leading-6 text-indigo-100">
          روی هر تکلیف بزنید، فایل‌ها را ببینید و عکس برگه خود را همین‌جا ارسال کنید.
        </p>
      </section>

      {/* لیست تکالیف */}
      <div className="mt-7 flex items-center justify-between">
        <h2 className="text-[17px] font-extrabold text-slate-800">تکلیف‌های فعال</h2>
        <button
          onClick={() => setTick((t) => t + 1)}
          className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          title="به‌روزرسانی"
        >
          ↻ به‌روزرسانی
        </button>
      </div>

      <div className="mt-4 pb-8">
        {items === null ? (
          <SkeletonGrid />
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
            <p className="text-4xl">📚</p>
            <p className="mt-3 text-[15px] font-bold text-slate-600">
              فعلاً تکلیفی ثبت نشده است
            </p>
            <p className="mt-1 text-[13px] text-slate-400">به‌زودی تکلیف جدید اضافه می‌شود.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((a) => (
              <AssignmentCard key={a.id} assignment={a} sent={hasSubmitted(a.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
