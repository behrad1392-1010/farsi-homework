import { demoApi } from './demoApi'
import { supabaseApi } from './supabaseApi'
import { supabaseEnabled } from './supabase'
import type { HomeworkApi } from './types'

/** اگر Supabase تنظیم شده باشد از بک‌اند واقعی، وگرنه از حالت نمایشی استفاده می‌شود */
export const api: HomeworkApi = supabaseEnabled ? supabaseApi : demoApi

export const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'admin123'
