import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** آیا بک‌اند Supabase وصل است؟ اگر نه، سایت در حالت نمایشی (local) اجرا می‌شود */
export const supabaseEnabled = Boolean(url && anonKey)

export const SUPABASE_URL = url || ''

export const supabase: SupabaseClient | null = supabaseEnabled
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: false },
    })
  : null

export function publicUrl(bucket: string, path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`
}
