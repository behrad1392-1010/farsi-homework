import { compressImage, fileToDataUrl, kindOf } from './compress'
import { todayISO } from './format'
import type {
  Assignment,
  AssignmentInput,
  HomeworkApi,
  MediaItem,
  Submission,
  SubmissionInput,
} from './types'

/**
 * حالت نمایشی: وقتی Supabase وصل نیست، داده‌ها در همان مرورگر (localStorage)
 * ذخیره می‌شوند تا بتوانید همه‌چیز را بدون بک‌اند تست کنید.
 */

const KEY_ASSIGNMENTS = 'fh_assignments'
const KEY_SUBMISSIONS = 'fh_submissions'

function sampleImage(label: string, from: string, to: string): MediaItem {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='1000' viewBox='0 0 800 1000'>
  <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
  <stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs>
  <rect width='800' height='1000' fill='url(#g)'/>
  <rect x='40' y='40' width='720' height='920' rx='24' fill='#ffffff' opacity='0.92'/>
  <text x='400' y='470' text-anchor='middle' font-family='Tahoma' font-size='52' fill='#334155'>${label}</text>
  <text x='400' y='550' text-anchor='middle' font-family='Tahoma' font-size='30' fill='#94a3b8'>نمونه تصویر تکلیف</text>
</svg>`
  return {
    id: crypto.randomUUID(),
    kind: 'image',
    bucket: 'demo',
    path: `sample-${Math.random().toString(36).slice(2, 8)}.svg`,
    url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
  }
}

function seed(): Assignment[] {
  return [
    {
      id: crypto.randomUUID(),
      title: 'خواندن درس سوم — داستان زندگی',
      description:
        'درس سوم کتاب فارسی را با صدای بلند بخوانید و از سه بخش مهم آن عکس بگیرید.\nسوال درس: شخصیت اصلی داستان چه ویژگی‌ای داشت؟',
      dueDate: todayISO(4),
      published: true,
      createdAt: new Date().toISOString(),
      media: [
        sampleImage('برگه درس سوم', '#c7d2fe', '#818cf8'),
        sampleImage('سوالات تکمیلی', '#a5f3fc', '#22d3ee'),
      ],
    },
    {
      id: crypto.randomUUID(),
      title: 'املای هفتگی — لیست کلمات',
      description: 'کلمات بخش املای این هفته را در دفتر بنویسید و عکس برگه را ارسال کنید.',
      dueDate: todayISO(-2),
      published: true,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      media: [sampleImage('لیست کلمات', '#bbf7d0', '#34d399')],
    },
  ]
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // سهمیه پر شده — در حالت نمایشی نادیده گرفته می‌شود
  }
}

function readStore(): Assignment[] {
  let list = load<Assignment[]>(KEY_ASSIGNMENTS, [])
  if (list.length === 0 && !localStorage.getItem(KEY_ASSIGNMENTS)) {
    list = seed()
    save(KEY_ASSIGNMENTS, list)
  }
  return list
}

export const demoApi: HomeworkApi = {
  async getAssignments(includeUnpublished) {
    const list = readStore()
    return includeUnpublished ? list : list.filter((a) => a.published)
  },

  async saveAssignment(input: AssignmentInput) {
    const list = readStore()
    if (input.id) {
      const idx = list.findIndex((a) => a.id === input.id)
      if (idx === -1) throw new Error('تکلیف پیدا نشد')
      list[idx] = { ...list[idx], ...input } as Assignment
      save(KEY_ASSIGNMENTS, list)
      return list[idx]
    }
    const created: Assignment = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description,
      dueDate: input.dueDate,
      published: input.published,
      createdAt: new Date().toISOString(),
      media: input.media,
    }
    list.unshift(created)
    save(KEY_ASSIGNMENTS, list)
    return created
  },

  async deleteAssignment(id) {
    save(
      KEY_ASSIGNMENTS,
      readStore().filter((a) => a.id !== id),
    )
    save(
      KEY_SUBMISSIONS,
      load<Submission[]>(KEY_SUBMISSIONS, []).filter((s) => s.assignmentId !== id),
    )
  },

  async uploadFile(file, bucket) {
    const compressed = kindOf(file) === 'image' ? await compressImage(file) : file
    if (kindOf(compressed) === 'pdf' && compressed.size > 1024 * 1024) {
      throw new Error('در حالت نمایشی فقط PDFهای کوچک‌تر از ۱ مگ ذخیره می‌شوند')
    }
    const url = await fileToDataUrl(compressed)
    return {
      id: crypto.randomUUID(),
      kind: kindOf(compressed),
      bucket,
      path: `${Date.now()}-${compressed.name}`,
      url,
    }
  },

  async deleteFile() {
    /* در حالت نمایشی فایل‌ها بخشی از رکورد هستند */
  },

  async getAllSubmissions() {
    return load<Submission[]>(KEY_SUBMISSIONS, []).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )
  },

  async getSubmissionsByIds(ids) {
    if (ids.length === 0) return []
    const set = new Set(ids)
    return load<Submission[]>(KEY_SUBMISSIONS, [])
      .filter((s) => set.has(s.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async createSubmission(input: SubmissionInput) {
    const list = load<Submission[]>(KEY_SUBMISSIONS, [])
    const created: Submission = {
      id: crypto.randomUUID(),
      assignmentId: input.assignmentId,
      studentName: input.studentName,
      studentClass: input.studentClass,
      files: input.files,
      status: 'new',
      createdAt: new Date().toISOString(),
    }
    list.unshift(created)
    save(KEY_SUBMISSIONS, list)
    return created
  },

  async setSubmissionStatus(id, status) {
    const list = load<Submission[]>(KEY_SUBMISSIONS, [])
    const idx = list.findIndex((s) => s.id === id)
    if (idx !== -1) {
      list[idx].status = status
      save(KEY_SUBMISSIONS, list)
    }
  },

  async deleteSubmission(id) {
    save(
      KEY_SUBMISSIONS,
      load<Submission[]>(KEY_SUBMISSIONS, []).filter((s) => s.id !== id),
    )
  },
}
