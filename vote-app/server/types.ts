// Backend types for vote-app server

export interface DbPeriod {
  id: number
  title: string
  submit_start: string
  submit_end: string
  vote_start: string
  vote_end: string
  status: 'draft' | 'submitting' | 'locked' | 'voting' | 'ended' | 'published'
  max_votes_per_category: number
  max_unvotes_per_category: number
  created_at: string
}

export interface DbCategory {
  id: number
  period_id: number
  name: string
  label: string
  sort_order: number
}

export interface DbWork {
  id: number
  period_id: number
  category_id: number
  serial_no: number
  submitter_id: string
  submitter_name: string
  sku: string
  highlights: string
  cover_image_id: number | null
  vote_count: number
  is_hidden: number
  created_at: string
}

export interface DbImage {
  id: number
  work_id: number
  label: string
  original_key: string
  medium_key: string | null
  thumb_key: string | null
  sort_order: number
  prompt_text: string | null
  classification: string | null
  confidence: number | null
  file_size: number | null
  original_name: string | null
}

export interface DbPromptScreenshot {
  id: number
  image_id: number
  minio_key: string
  sort_order: number
}

export interface DbPromptFile {
  id: number
  image_id: number
  minio_key: string
  file_name: string
  file_type: string
}

export interface DbVote {
  id: number
  work_id: number
  voter_id: string
  voter_name: string
  reason: string
  created_at: string
}

export interface DbUnvoteLog {
  id: number
  work_id: number
  voter_id: string
  reason: string
  created_at: string
}

export interface DbTiebreaker {
  id: number
  period_id: number
  category_id: number
  work_ids: string // JSON array
  status: 'active' | 'ended'
  vote_start: string
}

export interface DbTiebreakerVote {
  id: number
  tiebreaker_id: number
  work_id: number
  voter_id: string
}

export interface DbNotification {
  id: number
  user_id: string | null
  type: string
  title: string
  content: string
  period_id: number | null
  is_read: number
  created_at: string
}

// Request context extracted from headers
export interface RequestContext {
  userId: string
  userName: string
}
