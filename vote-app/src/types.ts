export type Category = 'innovation' | 'excellence'

export type Department = 'dept1' | 'dept2'

export const DEPARTMENT_LABELS: Record<Department, string> = {
  dept1: '图片一部',
  dept2: '图片二部',
}

export interface PromptFile {
  url: string
  name: string
  type: 'pdf' | 'doc' | 'docx' | 'txt' | 'image'
}

export interface WorkImage {
  id: string
  url: string
  label: string // '原图' | 'AI生成' | '美工处理'
  promptText?: string           // per-image text prompt (AI images only)
  promptScreenshots?: string[]  // per-image prompt screenshot URLs
  promptFile?: PromptFile       // per-image prompt as document
}

export interface Work {
  id: string
  serialNo: number
  category: Category
  department: Department
  images: WorkImage[]
  coverIndex: number // index of the cover image chosen by submitter
  /** @deprecated use per-image WorkImage.promptText instead */
  promptText?: string
  submitterName: string // hidden from frontend
  sku: string // hidden from frontend
  voteCount: number
  periodId: string
}

export interface Vote {
  id: string
  workId: string
  voterId: string
  voterName: string
  createdAt: string
}

export interface Period {
  id: string
  title: string
  department: Department
  voteStart: string
  voteEnd: string
  submitStart: string
  submitEnd: string
  status: 'draft' | 'submitting' | 'voting' | 'ended'
}

export interface UserVoteState {
  innovation: string[] // work ids voted
  excellence: string[]
}

export const MAX_VOTES_PER_CATEGORY = 3
export const TOTAL_VOTERS = 120 // total eligible voters

export const CATEGORY_LABELS: Record<Category, string> = {
  innovation: '创新类',
  excellence: '评优类',
}
