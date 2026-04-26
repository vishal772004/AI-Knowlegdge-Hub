import { useState, useRef, useEffect } from 'react'
import { Send, Loader2, AlertTriangle } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { chatApi } from '../api/client'
import CitationPanel from './CitationPanel'
import type { ChatMessage, ChatResponse } from '../types'

interface DisplayMessage {
  role: 'user' | 'assistant'
  content: string
  response?: ChatResponse
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    const question = input.trim()
    if (!question || loading) return
    setInput('')

    const history: ChatMessage[] = messages.map(m => ({
      role: m.role,
      content: m.content,
    }))

    setMessages(prev => [...prev, { role: 'user', content: question }])
    setLoading(true)

    try {
      const res = await chatApi.send(question, history)
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: res.answer, response: res },
      ])
    } catch {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong. Please try again.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 text-sm mt-16">
            Upload documents, then ask anything about them.
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] ${msg.role === 'user' ? 'order-1' : ''}`}>
              <div
                className={`rounded-2xl px-4 py-3 text-sm ${
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white rounded-br-sm'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <>
                    {msg.response?.refused && (
                      <div className="flex items-center gap-1.5 text-amber-600 mb-2 text-xs font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Out of context
                      </div>
                    )}
                    <ReactMarkdown className="prose prose-sm max-w-none">
                      {msg.content}
                    </ReactMarkdown>
                    {msg.response && (
                      <p className="text-xs text-gray-400 mt-2">
                        {msg.response.latency_ms}ms
                      </p>
                    )}
                  </>
                ) : (
                  msg.content
                )}
              </div>
              {msg.response && msg.response.citations.length > 0 && (
                <CitationPanel
                  citations={msg.response.citations}
                  confidence={msg.response.confidence}
                />
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <Loader2 className="w-4 h-4 text-brand-500 animate-spin" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-gray-200 px-4 py-3 bg-white">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask a question about your documents…"
            rows={2}
            className="flex-1 resize-none border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl p-2.5 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5 ml-1">Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  )
}
