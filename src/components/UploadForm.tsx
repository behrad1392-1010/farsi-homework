import { useRef, useState } from 'react'
import { api } from '../lib/api'
import { BUCKET_SUBMISSIONS } from '../lib/types'
import { compressImage, kindOf } from '../lib/compress'
import { showToast } from '../lib/toast'
import { hasSubmitted } from '../pages/Home'

interface Props {
  assignmentId: string
  onSubmitted: () => void
}

interface PendingFile {
  file: File
  preview: string | null
}

const MAX_PDF = 20 * 1024 * 1024
const MAX_IMG = 15 * 1024 * 1024

export default function UploadForm({ assignmentId, onSubmitted }: Props) {
  const [name, setName] = useState('')
  const [studentClass, setStudentClass] = useState('')
  const [files, setFiles] = useState<PendingFile[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [done, setDone] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function addFiles(list: FileList | null) {
    if (!list) return
    const next: PendingFile[] = []
    for (const file of Array.from(list)) {
      const isPdf = kindOf(file) === 'image' ? false : true
      const max = isPdf ? MAX_PDF : MAX_IMG
      if (file.size > max) {
        showToast(`حجم «${file.name}» بیشتر از حد مجاز است`, 'error')
        continue
      }
      next.push({
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      })
    }
    setFiles((prev) => [...prev, ...next])
    if (inputRef.current) inputRef.current.value = ''
  }

  function removeFile(idx: number) {
    setFiles((prev) => {
      const f = prev[idx]
      if (f?.preview) URL.revokeObjectURL(f.preview)
      return prev.filter((_, i) => i !== idx)
    })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      showToast('لطفاً نام و نام خانوادگی خود را بنویسید', 'error')
      return
    }
    if (files.length === 0) {
      showToast('حداقل یک عکس یا فایل PDF انتخاب کنید', 'error')
      return
    }
    if (hasSubmitted(assignmentId)) {
      showToast('برای این تکلیف قبلاً ارسال کرده‌اید — برای ویرایش از «ارسال‌های من» حذف کنید', 'error')
      return
    }

    setBusy(true)
    try {
      // جلوگیری از ارسال دوم با همان نام (مثلاً از گوشی دیگر)
      const existing = await api.getSubmissionsByName(trimmed)
      if (existing.some((s) => s.assignmentId === assignmentId)) {
        showToast('شما قبلاً برای این تکلیف ارسال کرده‌اید — از «ارسال‌های من» می‌توانید حذفش کنید', 'error')
        return
      }

      const uploaded = []
      for (let i = 0; i < files.length; i++) {
        setProgress(`در حال ارسال فایل ${i + 1} از ${files.length}…`)
        let f = files[i].file
        if (kindOf(f) === 'image') f = await compressImage(f)
        uploaded.push(await api.uploadFile(f, BUCKET_SUBMISSIONS))
      }

      setProgress('در حال ثبت ارسال…')
      await api.createSubmission({
        assignmentId,
        studentName: trimmed,
        studentClass: studentClass.trim() || null,
        files: uploaded,
      })

      localStorage.setItem(
        `fh_sent_${assignmentId}`,
        JSON.stringify({ name: trimmed, at: Date.now() }),
      )
      setDone(true)
      setFiles([])
      setName('')
      setStudentClass('')
      showToast('تکلیف شما با موفقیت ارسال شد ✓', 'success')
      onSubmitted()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ارسال ناموفق بود، دوباره تلاش کنید', 'error')
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">
          ✓
        </div>
        <h3 className="mt-3 text-[15px] font-bold text-emerald-800">تکلیف شما ارسال شد</h3>
        <p className="mt-1 text-[13px] text-emerald-700">
          می‌توانید فایل دیگری هم بفرستید یا به صفحه تکالیف برگردید.
        </p>
        <button
          onClick={() => setDone(false)}
          className="mt-4 rounded-xl bg-white px-5 py-2 text-[13px] font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
        >
          ارسال فایل دیگر
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <h3 className="text-[15px] font-bold text-slate-800">ارسال تکلیف</h3>
      <p className="mt-0.5 text-[12.5px] text-slate-500">
        عکس برگه یا فایل PDF تکلیف را انتخاب و ارسال کنید.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">
            نام و نام خانوادگی <span className="text-rose-500">*</span>
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: سارا محمدی"
            maxLength={80}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[14px] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">کلاس (اختیاری)</span>
          <input
            type="text"
            value={studentClass}
            onChange={(e) => setStudentClass(e.target.value)}
            placeholder="مثال: هفتم — الف"
            maxLength={40}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[14px] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          />
        </label>
      </div>

      <div className="mt-3">
        <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">
          فایل تکلیف <span className="text-rose-500">*</span>
        </span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40"
        >
          <span className="text-2xl">📎</span>
          <span className="text-[13.5px] font-semibold text-slate-600">
            انتخاب عکس یا فایل PDF
          </span>
          <span className="text-[11.5px] text-slate-400">
            می‌توانید چند فایل با هم انتخاب کنید — عکس‌ها خودکار فشرده می‌شوند
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          hidden
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, i) => (
            <li
              key={i}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              {f.preview ? (
                <img src={f.preview} alt="" className="h-10 w-10 rounded-lg object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-lg">
                  📄
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-slate-700">{f.file.name}</p>
                <p className="text-[11.5px] text-slate-400">
                  {f.file.size < 1024 * 1024
                    ? `${Math.max(1, Math.round(f.file.size / 1024)).toLocaleString('fa-IR')} کیلوبایت`
                    : `${(f.file.size / (1024 * 1024)).toLocaleString('fa-IR', {
                        maximumFractionDigits: 1,
                      })} مگابایت`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeFile(i)}
                aria-label="حذف فایل"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-[14.5px] font-bold text-white shadow-[0_4px_14px_rgba(79,70,229,0.3)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            {progress || 'در حال ارسال…'}
          </>
        ) : (
          'ارسال تکلیف 🚀'
        )}
      </button>
      <p className="mt-2 text-center text-[11.5px] text-slate-400">
        حداکثر حجم هر عکس ۱۵ و هر فایل PDF بیست مگابایت
      </p>
    </form>
  )
}
