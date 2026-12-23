import { supabase, publicUrl } from './supabase'
import type {
  Assignment,
  AssignmentInput,
  HomeworkApi,
  MediaItem,
  Submission,
  SubmissionInput,
} from './types'

interface AssignmentRow {
  id: string
  title: string
  description: string | null
  due_date: string | null
  published: boolean
  created_at: string
  media: MediaItem[] | null
}

interface SubmissionRow {
  id: string
  assignment_id: string
  student_name: string
  student_class: string | null
  files: MediaItem[] | null
  status: 'new' | 'checked'
  created_at: string
}

function toAssignment(r: AssignmentRow): Assignment {
  return {
    id: r.id,
    title: r.title,
    description: r.description || '',
    dueDate: r.due_date,
    published: r.published,
    createdAt: r.created_at,
    media: r.media || [],
  }
}

function toSubmission(r: SubmissionRow): Submission {
  return {
    id: r.id,
    assignmentId: r.assignment_id,
    studentName: r.student_name,
    studentClass: r.student_class,
    files: r.files || [],
    status: r.status,
    createdAt: r.created_at,
  }
}

function err(message: string): never {
  throw new Error(message)
}

export const supabaseApi: HomeworkApi = {
  async getAssignments(includeUnpublished) {
    let query = supabase!
      .from('assignments')
      .select('*')
      .order('created_at', { ascending: false })
    if (!includeUnpublished) query = query.eq('published', true)
    const { data, error } = await query
    if (error) err(error.message)
    return (data as AssignmentRow[]).map(toAssignment)
  },

  async saveAssignment(input: AssignmentInput) {
    const payload = {
      title: input.title,
      description: input.description,
      due_date: input.dueDate,
      published: input.published,
      media: input.media,
    }
    if (input.id) {
      const { data, error } = await supabase!
        .from('assignments')
        .update(payload)
        .eq('id', input.id)
        .select()
        .single()
      if (error) err(error.message)
      return toAssignment(data as AssignmentRow)
    }
    const { data, error } = await supabase!.from('assignments').insert(payload).select().single()
    if (error) err(error.message)
    return toAssignment(data as AssignmentRow)
  },

  async deleteAssignment(id) {
    const { error } = await supabase!.from('assignments').delete().eq('id', id)
    if (error) err(error.message)
  },

  async uploadFile(file, bucket) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase()
    const path = `${new Date().getTime()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase!.storage
      .from(bucket)
      .upload(path, file, { cacheControl: '31536000', upsert: false })
    if (error) err(error.message)
    return {
      id: crypto.randomUUID(),
      kind: file.type === 'application/pdf' ? 'pdf' : 'image',
      bucket,
      path,
      url: publicUrl(bucket, path),
    }
  },

  async deleteFile(bucket, path) {
    const { error } = await supabase!.storage.from(bucket).remove([path])
    if (error) err(error.message)
  },

  async getAllSubmissions() {
    const { data, error } = await supabase!
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(2000)
    if (error) err(error.message)
    return (data as SubmissionRow[]).map(toSubmission)
  },

  async getSubmissionsByIds(ids) {
    if (ids.length === 0) return []
    const { data, error } = await supabase!
      .from('submissions')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) err(error.message)
    return (data as SubmissionRow[]).map(toSubmission)
  },

  async createSubmission(input) {
    const payload = {
      assignment_id: input.assignmentId,
      student_name: input.studentName,
      student_class: input.studentClass,
      files: input.files,
    }
    const { data, error } = await supabase!.from('submissions').insert(payload).select().single()
    if (error) err(error.message)
    return toSubmission(data as SubmissionRow)
  },

  async setSubmissionStatus(id, status) {
    const { error } = await supabase!.from('submissions').update({ status }).eq('id', id)
    if (error) err(error.message)
  },

  async deleteSubmission(id) {
    const { error } = await supabase!.from('submissions').delete().eq('id', id)
    if (error) err(error.message)
  },
}
