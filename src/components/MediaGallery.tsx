import { useCallback, useEffect, useState } from 'react'
import type { MediaItem } from '../lib/types'
import { downloadFile } from '../lib/download'
import { showToast } from '../lib/toast'
import Modal from './Modal'

interface Props {
  media: MediaItem[]
}

/** نمایش فایل‌های تکلیف: گالری عکس با نمایش بزرگ + مشاهده و دانلود PDF */
export default function MediaGallery({ media }: Props) {
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [pdf, setPdf] = useState<MediaItem | null>(null)

  const images = media.filter((m) => m.kind === 'image')
  const pdfs = media.filter((m) => m.kind === 'pdf')

  const move = useCallback(
    (dir: number) => {
      setLightbox((i) => {
        if (i === null) return i
        return (i + dir + images.length) % images.length
      })
    },
    [images.length],
  )

  useEffect(() => {
    if (lightbox === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(-1)
      if (e.key === 'ArrowLeft') move(1)
      if (e.key === 'Escape') setLightbox(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [lightbox, move])

  if (media.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
        فایلی برای این تکلیف ثبت نشده است
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {images.length > 0 && (
        <div
          className={`grid gap-3 ${
            images.length === 1
              ? 'grid-cols-1'
              : images.length === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {images.map((m, i) => (
            <button
              key={m.id}
              onClick={() => setLightbox(i)}
              className={`group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:ring-2 hover:ring-indigo-400 ${
                images.length === 1 ? 'mx-auto w-full max-w-md' : 'aspect-[4/5]'
              }`}
              aria-label={`نمایش تصویر ${i + 1}`}
            >
              <img
                src={m.url}
                alt={`تصویر تکلیف ${i + 1}`}
                loading="lazy"
                decoding="async"
                className={
                  images.length === 1
                    ? 'max-h-[70vh] w-full object-contain transition group-hover:scale-[1.02]'
                    : 'h-full w-full object-contain transition group-hover:scale-[1.03]'
                }
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-6 text-center text-[11px] font-medium text-white">
                برای بزرگ‌نمایی بزنید
              </span>
            </button>
          ))}
        </div>
      )}

      {pdfs.length > 0 && (
        <div className="space-y-2">
          {pdfs.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-lg">
                  📄
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-slate-700">
                    فایل PDF تکلیف
                  </p>
                  <p className="text-[11.5px] text-slate-400">برای مشاهده باز کنید</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => setPdf(m)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-indigo-700"
                >
                  مشاهده
                </button>
                <button
                  onClick={() => downloadFile(m.url, 'تکلیف.pdf').catch(() => {})}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-[12.5px] font-semibold text-slate-600 transition hover:bg-slate-200"
                >
                  دانلود
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {lightbox !== null && images[lightbox] && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLightbox(null)
          }}
        >
          <button
            onClick={() => setLightbox(null)}
            aria-label="بستن"
            className="absolute top-4 left-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20"
          >
            ✕
          </button>
          <img
            src={images[lightbox].url}
            alt="نمایش بزرگ"
            className="max-h-[86vh] max-w-full rounded-lg object-contain shadow-2xl"
          />
          <div className="mt-3 flex items-center gap-4">
            <button
              onClick={() => move(1)}
              aria-label="قبلی"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              ›
            </button>
            <span className="text-sm text-white/80">
              {Number(lightbox + 1).toLocaleString('fa-IR')} از{' '}
              {images.length.toLocaleString('fa-IR')}
            </span>
            <button
              onClick={() => move(-1)}
              aria-label="بعدی"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              ‹
            </button>
          </div>
          <button
            onClick={() => {
              downloadFile(images[lightbox].url, `تکلیف-${lightbox + 1}.jpg`).catch(() =>
                showToast('دانلود ممکن نشد', 'error'),
              )
            }}
            className="mt-3 rounded-lg bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/20"
          >
            دانلود تصویر
          </button>
        </div>
      )}

      {pdf && (
        <Modal title="مشاهده فایل PDF" onClose={() => setPdf(null)} wide>
          <div className="space-y-3">
            <iframe
              src={pdf.url}
              title="فایل PDF تکلیف"
              className="h-[60vh] w-full rounded-xl border border-slate-200"
            />
            <div className="flex justify-center gap-2">
              <a
                href={pdf.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-slate-100 px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-200"
              >
                باز کردن در پنجره جدید
              </a>
              <button
                onClick={() => downloadFile(pdf.url, 'تکلیف.pdf').catch(() => {})}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
              >
                دانلود فایل
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
