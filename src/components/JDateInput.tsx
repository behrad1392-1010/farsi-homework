import { useEffect, useState } from 'react'
import { jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js'

interface Props {
  /** تاریخ به صورت ISO میلادی (yyyy-mm-dd) یا null برای «بدون مهلت» */
  value: string | null
  onChange: (v: string | null) => void
}

const MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
]

interface Jal {
  jy: number
  jm: number
  jd: number | null
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function parseIso(iso: string | null): Jal | null {
  if (!iso) return null
  const [gy, gm, gd] = iso.split('-').map(Number)
  if (!gy || !gm || !gd) return null
  try {
    const j = toJalaali(gy, gm, gd)
    return { jy: j.jy, jm: j.jm, jd: j.jd }
  } catch {
    return null
  }
}

/** انتخابگر تاریخ شمسی (سال / ماه / روز) به جای تقویم میلادی مرورگر */
export default function JDateInput({ value, onChange }: Props) {
  const currentJy = toJalaali(new Date()).jy
  const [st, setSt] = useState<Jal | null>(parseIso(value))

  useEffect(() => {
    setSt(parseIso(value))
  }, [value])

  function emit(next: Jal | null) {
    setSt(next)
    if (next && next.jy && next.jm && next.jd) {
      const jd = Math.min(next.jd, jalaaliMonthLength(next.jy, next.jm))
      const g = toGregorian(next.jy, next.jm, jd)
      onChange(`${g.gy}-${pad(g.gm)}-${pad(g.gd)}`)
    } else {
      onChange(null)
    }
  }

  const years = Array.from({ length: 6 }, (_, i) => currentJy - 2 + i)
  const monthLen = st?.jy && st.jm ? jalaaliMonthLength(st.jy, st.jm) : 31
  const selectCls =
    'w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-[13.5px] font-semibold text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        <select
          aria-label="سال شمسی"
          value={st?.jy ?? ''}
          onChange={(e) => {
            const jy = Number(e.target.value)
            if (!jy) return emit(null)
            emit({ jy, jm: st?.jm ?? 1, jd: st?.jd ?? null })
          }}
          className={selectCls}
        >
          <option value="">سال</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y.toLocaleString('fa-IR')}
            </option>
          ))}
        </select>

        <select
          aria-label="ماه شمسی"
          value={st?.jm ?? ''}
          onChange={(e) => {
            const jm = Number(e.target.value)
            if (!jm) return emit(null)
            if (!st?.jy) return
            emit({ jy: st.jy, jm, jd: st.jd })
          }}
          className={selectCls}
          disabled={!st?.jy}
        >
          <option value="">ماه</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="روز شمسی"
          value={st?.jd ?? ''}
          onChange={(e) => {
            const jd = Number(e.target.value)
            if (!jd || !st?.jy || !st.jm) return
            emit({ jy: st.jy, jm: st.jm, jd })
          }}
          className={selectCls}
          disabled={!st?.jy || !st?.jm}
        >
          <option value="">روز</option>
          {Array.from({ length: monthLen }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d.toLocaleString('fa-IR')}
            </option>
          ))}
        </select>
      </div>

      {value && (
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-[12px] font-medium text-indigo-600">
            مهلت: {new Date(value + 'T00:00:00').toLocaleDateString('fa-IR')}
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[12px] font-medium text-slate-400 transition hover:text-rose-500"
          >
            حذف مهلت
          </button>
        </div>
      )}
    </div>
  )
}
