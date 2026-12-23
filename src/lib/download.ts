/** دانلود فایل — برای آدرس‌های خارجی (Supabase) از blob استفاده می‌کند */
export async function downloadFile(url: string, filename: string): Promise<void> {
  try {
    if (url.startsWith('data:')) {
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      return
    }
    const res = await fetch(url)
    if (!res.ok) throw new Error('fetch failed')
    const blob = await res.blob()
    const objectUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000)
  } catch {
    window.open(url, '_blank', 'noopener')
  }
}
