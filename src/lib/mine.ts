/**
 * ارسال‌های این دستگاه — بدون نیاز به نام یا جستجو.
 *
 * شناسه هر ارسالی که همین مرورگر می‌فرستد اینجا نگه داشته می‌شود؛
 * بنابراین صفحه «ارسال‌های من» فقط و فقط ارسال‌های خود همین دستگاه را
 * نشان می‌دهد و هیچ‌کس دیگری با دانستن نام کسی نمی‌تواند به آن دسترسی پیدا کند.
 */

const KEY_IDS = 'fh_my_submission_ids'

/** شناسه‌های ارسال‌های ثبت‌شده با این دستگاه */
export function mySubmissionIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY_IDS)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is string => typeof x === 'string')
  } catch {
    return []
  }
}

function saveIds(ids: string[]) {
  try {
    localStorage.setItem(KEY_IDS, JSON.stringify(ids))
  } catch {
    /* حافظه پر یا حالت خصوصی مرورگر — بی‌صدا رد می‌شویم */
  }
}

/** ثبت ارسال جدید در لیست این دستگاه */
export function rememberSubmission(submissionId: string) {
  const ids = mySubmissionIds()
  if (!ids.includes(submissionId)) saveIds([submissionId, ...ids])
}

/** حذف ارسال از لیست این دستگاه (بعد از حذف موفق از سرور) */
export function forgetSubmission(submissionId: string) {
  saveIds(mySubmissionIds().filter((id) => id !== submissionId))
}
