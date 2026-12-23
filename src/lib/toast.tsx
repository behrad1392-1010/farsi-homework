import { useEffect, useState } from 'react'

export type ToastKind = 'success' | 'error' | 'info'
interface ToastItem {
  id: number
  text: string
  kind: ToastKind
}

let items: ToastItem[] = []
let listener: ((list: ToastItem[]) => void) | null = null
let counter = 0

function emit() {
  listener?.([...items])
}

export function showToast(text: string, kind: ToastKind = 'success') {
  const item = { id: ++counter, text, kind }
  items = [...items, item]
  emit()
  setTimeout(() => {
    items = items.filter((i) => i.id !== item.id)
    emit()
  }, 3800)
}

const styles: Record<ToastKind, string> = {
  success: 'bg-emerald-600',
  error: 'bg-rose-600',
  info: 'bg-slate-700',
}

export function ToastHost() {
  const [list, setList] = useState<ToastItem[]>(items)
  useEffect(() => {
    listener = setList
    return () => {
      listener = null
    }
  }, [])

  if (list.length === 0) return null
  return (
    <div className="fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 print:hidden">
      {list.map((t) => (
        <div
          key={t.id}
          className={`${styles[t.kind]} max-w-md rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg`}
          role="status"
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}
