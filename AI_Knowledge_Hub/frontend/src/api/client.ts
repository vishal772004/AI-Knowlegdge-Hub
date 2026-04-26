import axios from 'axios'
import type { DocumentMeta, ChatMessage, ChatResponse, EvalResult, EvalHistory } from '../types'

const api = axios.create({ baseURL: '/' })

export const documentsApi = {
  upload: (file: File): Promise<DocumentMeta> => {
    const form = new FormData()
    form.append('file', file)
    return api.post<DocumentMeta>('/documents/upload', form).then(r => r.data)
  },
  list: (): Promise<DocumentMeta[]> =>
    api.get<DocumentMeta[]>('/documents/').then(r => r.data),
  delete: (id: string): Promise<void> =>
    api.delete(`/documents/${id}`).then(() => undefined),
}

export const chatApi = {
  send: (question: string, history: ChatMessage[]): Promise<ChatResponse> =>
    api.post<ChatResponse>('/chat/', { question, history }).then(r => r.data),
}

export const evalApi = {
  run: (question: string, ground_truth: string): Promise<EvalResult> =>
    api.post<EvalResult>('/eval/run', { question, ground_truth }).then(r => r.data),
  history: (): Promise<EvalHistory> =>
    api.get<EvalHistory>('/eval/history').then(r => r.data),
  clear: (): Promise<void> =>
    api.delete('/eval/history').then(() => undefined),
}
