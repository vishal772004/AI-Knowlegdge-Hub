import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import type { Citation } from '../types'

interface Props {
  citations: Citation[]
  confidence: number
}

function ConfidenceBadge({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  const color =
    pct >= 70 ? 'bg-green-100 text-green-700' :
    pct >= 40 ? 'bg-yellow-100 text-yellow-700' :
    'bg-red-100 text-red-700'
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>
      {pct}% confidence
    </span>
  )
}

export default function CitationPanel({ citations, confidence }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null)

  if (citations.length === 0) return null

  return (
    <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-brand-500" />
          <span className="text-xs font-semibold text-gray-600">
            {citations.length} source{citations.length > 1 ? 's' : ''}
          </span>
        </div>
        <ConfidenceBadge value={confidence} />
      </div>
      <ul className="divide-y divide-gray-100">
        {citations.map((c, i) => (
          <li key={i} className="px-4 py-2">
            <button
              className="w-full flex items-center justify-between text-left"
              onClick={() => setExpanded(expanded === i ? null : i)}
            >
              <div>
                <span className="text-xs font-medium text-brand-600">{c.filename}</span>
                {c.page !== null && (
                  <span className="ml-2 text-xs text-gray-400">chunk {c.page}</span>
                )}
                <span className="ml-2 text-xs text-gray-400">
                  score {(c.relevance_score * 100).toFixed(0)}%
                </span>
              </div>
              {expanded === i
                ? <ChevronUp className="w-3 h-3 text-gray-400" />
                : <ChevronDown className="w-3 h-3 text-gray-400" />}
            </button>
            {expanded === i && (
              <p className="mt-2 text-xs text-gray-600 bg-gray-50 rounded p-2 whitespace-pre-wrap">
                {c.chunk_text}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
