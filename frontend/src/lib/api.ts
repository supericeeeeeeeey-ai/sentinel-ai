export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
export type SecurityLevel = 'excellent' | 'good' | 'fair' | 'poor'

export interface Signal {
  id: string
  label: string
  category: string
  severity: string
  evidence: string
  explanation: string
}

export interface AnalysisResult {
  id?: number
  kind: 'url' | 'text'
  input_value: string
  risk_score: number
  risk_level: RiskLevel
  summary: string
  signals: Signal[]
  recommendations: string[]
  verified_facts: string[]
  ai_inferences: string[]
  limitations: string[]
  ai_mode: string
  metadata: Record<string, unknown>
  created_at?: string
}

export interface DashboardStats {
  total_analyses: number
  high_risk: number
  assessments: number
  training_completed: number
}

export interface RiskDistribution {
  low: number
  medium: number
  high: number
  critical: number
}

export interface AssessmentResult {
  id?: number
  overall_score: number
  level: SecurityLevel
  category_scores: Record<string, number>
  recommendations: string[]
  created_at?: string
}

export interface DashboardResponse {
  stats: DashboardStats
  risk_distribution: RiskDistribution
  recent: AnalysisResult[]
  latest_assessment?: AssessmentResult | null
}

export interface AssessmentQuestionOption {
  id: string
  label: string
}

export interface AssessmentQuestion {
  id: string
  category: string
  text: string
  options: AssessmentQuestionOption[]
}

export interface AssessmentQuestionsResponse {
  categories: string[]
  questions: AssessmentQuestion[]
}

export interface Citation {
  id: string
  title: string
  category: string
  source: string
  score: number
}

export interface KnowledgeAnswer {
  answer: string
  citations: Citation[]
  suggestions: string[]
  ai_mode: string
  limitations: string[]
}

export interface TrainingCase {
  id: string
  title: string
  scenario: string
  question: string
  category: string
  difficulty: string
  options: AssessmentQuestionOption[]
}

export interface TrainingSubmitResponse {
  correct: boolean
  correct_option_id: string
  explanation: string
  score: number
  progress: TrainingProgress
}

export interface TrainingProgress {
  total_cases: number
  completed_cases: number
  total_attempts: number
  correct_attempts: number
  completion_percent: number
  completed_case_ids: string[]
}

export interface SettingsStatus {
  ai_mode: string
  llm_configured: boolean
  reputation_provider: string
  reputation_configured: boolean
  database: string
  privacy: string[]
}

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api'

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  })
  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }
  if (!response.ok) {
    const detail = (payload as { detail?: unknown })?.detail
    if (typeof detail === 'string') {
      throw new ApiError(detail, response.status)
    }
    if (detail && typeof detail === 'object') {
      const obj = detail as { message?: string; code?: string }
      throw new ApiError(obj.message ?? '请求失败，请稍后重试。', response.status, obj.code)
    }
    throw new ApiError(typeof payload === 'string' ? payload : '请求失败，请稍后重试。', response.status)
  }
  return payload as T
}

export const api = {
  getDashboard: () => request<DashboardResponse>('/dashboard'),
  analyzeUrl: (url: string) =>
    request<AnalysisResult>('/analyze/url', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),
  analyzeText: (text: string, channel = 'unknown') =>
    request<AnalysisResult>('/analyze/text', {
      method: 'POST',
      body: JSON.stringify({ text, channel }),
    }),
  getHistory: (kind?: 'url' | 'text', limit = 30) =>
    request<AnalysisResult[]>(`/history?limit=${limit}${kind ? `&kind=${kind}` : ''}`),
  deleteHistory: (id: number) =>
    request<{ deleted: boolean }>(`/history/${id}`, { method: 'DELETE' }),
  askKnowledge: (question: string, topK = 4) =>
    request<KnowledgeAnswer>('/knowledge/ask', {
      method: 'POST',
      body: JSON.stringify({ question, top_k: topK }),
    }),
  getSuggestions: () => request<{ suggestions: string[] }>('/knowledge/suggestions'),
  getAssessmentQuestions: () => request<AssessmentQuestionsResponse>('/assessment/questions'),
  submitAssessment: (answers: { question_id: string; option_id: string }[]) =>
    request<AssessmentResult>('/assessment/submit', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  getLatestAssessment: () => request<AssessmentResult | null>('/assessment/latest'),
  getTrainingCases: () => request<{ cases: TrainingCase[] }>('/training/cases'),
  getTrainingProgress: () => request<TrainingProgress>('/training/progress'),
  submitTraining: (caseId: string, optionId: string) =>
    request<TrainingSubmitResponse>('/training/submit', {
      method: 'POST',
      body: JSON.stringify({ case_id: caseId, option_id: optionId }),
    }),
  getSettingsStatus: () => request<SettingsStatus>('/settings/status'),
}
