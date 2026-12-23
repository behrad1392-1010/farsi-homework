import { useRef, useState } from 'react'
import { api } from '../../lib/api'
import { BUCKET_ASSIGNMENTS, type Assignment, type AssignmentInput, type MediaItem } from '../../lib/types'
import { compressImage, kindOf } from '../../lib/compress'
import { showToast } from '../../lib/toast'
import Modal from '../Modal'
import JDateInput from '../JDateInput'

interface Props {
  initial: Assignment | null
  onClose: () => void
  onSaved: () => void
}

export default function AssignmentForm({ initial, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(initial?.title || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [dueDate, setDueDate] = useState<string | null>(initial?.dueDate ?? null)
  const [published, setPublished] = useState(initial ? initial.published : true)
  const [media, setMedia] = useState<MediaItem[]>(initial?.media || [])
  const [uploading, setUploading] = useState(0)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const files = Array.from(list)
    setUploading(files.length)
    try {
      const added: MediaItem[] = []
      for (const file of files) {
        if (kindOf(file) === 'pdf' && file.size > 20 * 1024 * 1024) {
          showToast(`PDF «${file.name}» بزرگ‌تر از ۲۰ مگ است`, 'error')
          continue
        }
        const f = kindOf(file) === 'image' ? await compressImage(file) : file
        added.push(await api.uploadFile(f, BUCKET_ASSIGNMENTS))
      }
      setMedia((prev) => [...prev, ...added])
      if (added.length > 0) showToast(`${added.length.toLocaleString('fa-IR')} فایل اضافه شد`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'آپلود فایل ناموفق بود', 'error')
    } finally {
      setUploading(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function removeMedia(idx: number) {
    const m = media[idx]
    if (!m) return
    if (!window.confirm('این فایل حذف شود؟')) return
    setMedia((prev) => prev.filter((_, i) => i !== idx))
    try {
      await api.deleteFile(m.bucket, m.path)
    } catch {
      /* حذف فایل از استوریج ممکن است بعداً انجام شود */
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      showToast('عنوان تکلیف را بنویسید', 'error')
      return
    }
    setSaving(true)
    try {
      const input: AssignmentInput = {
        id: initial?.id,
        title: title.trim(),
        description: description.trim(),
        dueDate: dueDate || null,
        published,
        media,
      }
      await api.saveAssignment(input)
      showToast(initial ? 'تکلیف ویرایش شد' : 'تکلیف جدید ساخته شد', 'success')
      onSaved()
      onClose()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ذخیره ناموفق بود', 'error')
    } finally {
      setSaving(false)
    }
  }

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[14px] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100'

  return (
    <Modal title={initial ? 'ویرایش تکلیف' : 'تکلیف جدید'} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">
            عنوان تکلیف <span className="text-rose-500">*</span>
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: خواندن درس پنجم"
            maxLength={150}
            className={inputCls}
            autoFocus
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">
            توضیحات (برای بچه‌ها)
          </span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="توضیح تکلیف، سؤالات، نکات…"
            rows={4}
            maxLength={3000}
            className={`${inputCls} resize-y leading-7`}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">
              مهلت ارسال (اختیاری) — شمسی
            </span>
            <JDateInput value={dueDate} onChange={setDueDate} />
          </label>

          <div>
            <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">وضعیت</span>
            <button
              type="button"
              onClick={() => setPublished((p) => !p)}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-[13.5px] font-semibold transition ${
                published
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              <span>{published ? 'منتشر شده — برای بچه‌ها دیده می‌شود' : 'پیش‌نویس — مخفی'}</span>
              <span
                className={`relative h-6 w-11 rounded-full transition ${published ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${published ? 'right-0.5' : 'right-[22px]'}`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* فایل‌های تکلیف */}
        <div>
          <span className="mb-1 block text-[12.5px] font-semibold text-slate-600">
            فایل‌های تکلیف (عکس یا PDF)
          </span>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            {media.length > 0 && (
              <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {media.map((m, i) => (
                  <div key={m.id} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {m.kind === 'image' ? (
                      <img src={m.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1 text-2xl">
                        📄
                        <span className="text-[10px] font-bold text-slate-400">PDF</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeMedia(i)}
                      aria-label="حذف"
                      className="absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-md bg-black/60 text-[11px] text-white opacity-0 transition group-hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading > 0}
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 py-3 text-[13px] font-semibold text-slate-500 transition hover:border-indigo-400 hover:text-indigo-600 disabled:opacity-60"
            >
              {uploading > 0 ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                  در حال آپلود {uploading.toLocaleString('fa-IR')} فایل…
                </>
              ) : (
                '＋ انتخاب عکس یا PDF'
              )}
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
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={saving || uploading > 0}
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-[14px] font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'در حال ذخیره…' : initial ? 'ذخیره تغییرات' : 'ساخت تکلیف'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-5 py-3 text-[14px] font-semibold text-slate-600 transition hover:bg-slate-200"
          >
            انصراف
          </button>
        </div>
      </form>
    </Modal>
  )
}
