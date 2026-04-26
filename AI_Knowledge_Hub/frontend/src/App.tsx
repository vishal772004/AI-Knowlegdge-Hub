import { useState, useEffect } from 'react'
import { Brain, MessageSquare, BarChart2, FileStack } from 'lucide-react'
import DocumentUpload from './components/DocumentUpload'
import DocumentList from './components/DocumentList'
import ChatInterface from './components/ChatInterface'
import EvalDashboard from './components/EvalDashboard'
import { documentsApi } from './api/client'
import type { DocumentMeta } from './types'

type Tab = 'chat' | 'eval'

export default function App() {
  const [documents, setDocuments] = useState<DocumentMeta[]>([])
  const [tab, setTab] = useState<Tab>('chat')

  useEffect(() => {
    documentsApi.list().then(setDocuments).catch(() => {})
  }, [])

  function handleUploaded(doc: DocumentMeta) {
    setDocuments(prev => [doc, ...prev])
  }

  async function handleDelete(id: string) {
    await documentsApi.delete(id)
    setDocuments(prev => prev.filter(d => d.id !== id))
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2.5">
          <Brain className="w-6 h-6 text-brand-600" />
          <div>
            <h1 className="text-base font-bold text-gray-900">AI Knowledge Hub</h1>
            <p className="text-xs text-gray-400">RAG · Agents · Eval</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          <section>
            <DocumentUpload onUploaded={handleUploaded} />
          </section>

          <section>
            <div className="flex items-center gap-2 mb-2">
              <FileStack className="w-4 h-4 text-gray-400" />
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Documents ({documents.length})
              </h2>
            </div>
            <DocumentList documents={documents} onDelete={handleDelete} />
          </section>
        </div>

        <div className="px-4 py-3 border-t border-gray-100">
          <p className="text-xs text-gray-400 text-center">
            Powered by Gemini · ChromaDB · LangChain
          </p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Tab bar */}
        <div className="bg-white border-b border-gray-200 px-6 flex gap-1">
          <button
            onClick={() => setTab('chat')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === 'chat'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Chat
          </button>
          <button
            onClick={() => setTab('eval')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === 'eval'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Eval Dashboard
          </button>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-hidden">
          {tab === 'chat' ? (
            <ChatInterface />
          ) : (
            <div className="h-full overflow-y-auto px-6 py-5">
              <EvalDashboard />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
