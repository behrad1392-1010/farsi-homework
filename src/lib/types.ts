export type MediaKind = 'image' | 'pdf'

export interface MediaItem {
  id: string
  kind: MediaKind
  bucket: string
  path: string
  url: string
}

export interface Assignment {
  id: string
  title: string
  description: string
  dueDate: string | null
  published: boolean
  createdAt: string
  media: MediaItem[]
}

export interface AssignmentInput {
  id?: string
  title: string
  description: string
  dueDate: string | null
  published: boolean
  media: MediaItem[]
}

export interface Submission {
  id: string
  assignmentId: string
  studentName: string
  studentClass: string | null
  files: MediaItem[]
  status: 'new' | 'checked'
  createdAt: string
}

export interface SubmissionInput {
  assignmentId: string
  studentName: string
  studentClass: string | null
  files: MediaItem[]
}

export interface HomeworkApi {
  getAssignments(includeUnpublished: boolean): Promise<Assignment[]>
  saveAssignment(input: AssignmentInput): Promise<Assignment>
  deleteAssignment(id: string): Promise<void>
  uploadFile(file: File, bucket: string): Promise<MediaItem>
  deleteFile(bucket: string, path: string): Promise<void>
  getAllSubmissions(): Promise<Submission[]>
  /** دریافت ارسال‌های مشخص‌شده با شناسه — فقط برای دستگاهی که خودش فرستاده */
  getSubmissionsByIds(ids: string[]): Promise<Submission[]>
  createSubmission(input: SubmissionInput): Promise<Submission>
  setSubmissionStatus(id: string, status: 'new' | 'checked'): Promise<void>
  deleteSubmission(id: string): Promise<void>
}

export const BUCKET_ASSIGNMENTS = 'assignment-media'
export const BUCKET_SUBMISSIONS = 'submissions'
