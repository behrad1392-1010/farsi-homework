import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { supabaseEnabled } from '../lib/supabase'

const navItems = [
  { to: '/', label: 'تکالیف', icon: '📚', end: true },
  { to: '/track', label: 'ارسال‌های من', icon: '📨', end: false },
  { to: '/admin', label: 'پنل مدیر', icon: '🛠️', end: false },
]

function NavLinks({ onNavigate, vertical = false }: { onNavigate?: () => void; vertical?: boolean }) {
  return navItems.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-lg font-medium transition ${
          vertical ? 'px-3 py-2.5 text-[14.5px]' : 'px-3 py-1.5 text-sm'
        } ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`
      }
    >
      {vertical && <span aria-hidden>{item.icon}</span>}
      {item.label}
    </NavLink>
  ))
}

export default function Layout({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  // با هر تغییر مسیر، منوی موبایل بسته شود
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  // جلوگیری از اسکرول پس‌زمینه وقتی منو باز است
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
              ف
            </span>
            <span className="truncate text-[15px] font-extrabold tracking-tight text-slate-800">
              کلاس فارسی
              <span className="mr-1.5 hidden text-[11px] font-medium text-slate-400 sm:inline">
                سامانه تکالیف
              </span>
            </span>
          </Link>

          {/* منوی دسکتاپ */}
          <nav className="hidden items-center gap-1 text-sm sm:flex">
            <NavLinks />
          </nav>

          {/* دکمه همبرگری — فقط موبایل */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={open}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95 sm:hidden"
          >
            <span className="relative block h-3.5 w-5">
              <span
                className={`absolute inset-x-0 top-0 h-0.5 rounded-full bg-current transition-transform duration-200 ${
                  open ? 'translate-y-[6px] rotate-45' : ''
                }`}
              />
              <span
                className={`absolute inset-x-0 top-[6px] h-0.5 rounded-full bg-current transition-opacity duration-200 ${
                  open ? 'opacity-0' : ''
                }`}
              />
              <span
                className={`absolute inset-x-0 top-3 h-0.5 rounded-full bg-current transition-transform duration-200 ${
                  open ? '-translate-y-[6px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </div>

        {/* منوی کشویی موبایل */}
        <div
          className={`overflow-hidden border-t border-slate-100 bg-white transition-[max-height,opacity] duration-200 ease-out sm:hidden ${
            open ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <nav className="flex flex-col gap-1 px-4 py-3">
            <NavLinks vertical onNavigate={() => setOpen(false)} />
          </nav>
        </div>
      </header>

      {/* لایه نیمه‌شفا پشت منوی موبایل */}
      {open && (
        <div
          className="fixed inset-0 top-14 z-30 bg-slate-900/20 backdrop-blur-[1px] sm:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <main className="flex-1">{children ?? <Outlet />}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-1.5 px-4 py-5 text-center text-xs text-slate-400">
          <p>سامانه تکالیف کلاس فارسی — برای دیدن و ارسال تکالیف</p>
          {!supabaseEnabled && (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-600 ring-1 ring-amber-200">
              حالت نمایشی — بک‌اند Supabase هنوز وصل نیست
            </span>
          )}
        </div>
      </footer>
    </div>
  )
}
