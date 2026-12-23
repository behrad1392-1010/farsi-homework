import { Link, NavLink, Outlet } from 'react-router-dom'
import { supabaseEnabled } from '../lib/supabase'

export default function Layout({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
              ف
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-slate-800">
              کلاس فارسی
              <span className="mr-1.5 text-[11px] font-medium text-slate-400">سامانه تکالیف</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 font-medium transition ${
                  isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              تکالیف
            </NavLink>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 font-medium transition ${
                  isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              پنل مدیر
            </NavLink>
          </nav>
        </div>
      </header>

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
