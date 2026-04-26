export interface DocumentMeta {
  id: string
  filename: string
  file_type: string
  chunk_count: number
  uploaded_at: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface Citation {
  document_id: string
  filename: string
  chunk_text: string
  relevance_score: number
  page: number | null
}

export interface ChatResponse {
  answer: string
  citations: Citation[]
  confidence: number
  refused: boolean
  latency_ms: number
}

export interface EvalResult {
  question: string
  answer: string
  faithfulness: number
  answer_relevancy: number
  context_recall: number
  latency_ms: number
}

export interface EvalHistory {
  results: EvalResult[]
  avg_faithfulness: number
  avg_relevancy: number
  avg_context_recall: number
}
