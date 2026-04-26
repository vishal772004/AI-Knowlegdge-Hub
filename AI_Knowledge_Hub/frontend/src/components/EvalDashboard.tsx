import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { FlaskConical, Trash2, Loader2 } from 'lucide-react'
import { evalApi } from '../api/client'
import type { EvalHistory } from '../types'

function MetricCard({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100)
  const color = pct >= 70 ? 'text-green-600' : pct >= 40 ? 'text-yellow-600' : 'text-red-500'
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-1 shadow-sm">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{pct}%</p>
    </div>
  )
}

export default function EvalDashboard() {
  const [history, setHistory] = useState<EvalHistory | null>(null)
  const [question, setQuestion] = useState('')
  const [groundTruth, setGroundTruth] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadHistory() {
    try {
      const h = await evalApi.history()
      setHistory(h)
    } catch {
      // ignore
    }
  }

  useEffect(() => { loadHistory() }, [])

  async function runEval() {
    if (!question.trim() || !groundTruth.trim()) return
    setLoading(true)
    setError(null)
    try {
      await evalApi.run(question, groundTruth)
      setQuestion('')
      setGroundTruth('')
      await loadHistory()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Eval failed')
    } finally {
      setLoading(false)
    }
  }

  async function clearHistory() {
    await evalApi.clear()
    await loadHistory()
  }

  const chartData = history?.results.map((r, i) => ({
    name: `Q${i + 1}`,
    Faithfulness: Math.round(r.faithfulness * 100),
    Relevancy: Math.round(r.answer_relevancy * 100),
    'Context Recall': Math.round(r.context_recall * 100),
  })) ?? []

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <FlaskConical className="w-5 h-5 text-brand-500" />
          <h3 className="text-sm font-semibold text-gray-700">Run Evaluation</h3>
        </div>
        <div className="space-y-3">
          <textarea
            value={question}
            onChange={e => setQuestion(e.target.value)}
            placeholder="Evaluation question…"
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
          />
          <textarea
            value={groundTruth}
            onChange={e => setGroundTruth(e.target.value)}
            placeholder="Ground truth answer…"
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            onClick={runEval}
            disabled={!question.trim() || !groundTruth.trim() || loading}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Run Eval
          </button>
        </div>
      </div>

      {history && history.results.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <MetricCard label="Avg Faithfulness" value={history.avg_faithfulness} />
            <MetricCard label="Avg Relevancy" value={history.avg_relevancy} />
            <MetricCard label="Avg Context Recall" value={history.avg_context_recall} />
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Per-query Metrics</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="Faithfulness" fill="#6366f1" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Relevancy" fill="#a5b4fc" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Context Recall" fill="#c7d2fe" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-700">Query Log</h3>
              <button
                onClick={clearHistory}
                className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    {['Question', 'Faithfulness', 'Relevancy', 'Recall', 'Latency'].map(h => (
                      <th key={h} className="px-4 py-2 text-left text-gray-500 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {history.results.map((r, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-2 max-w-[200px] truncate text-gray-700">{r.question}</td>
                      <td className="px-4 py-2 text-gray-600">{Math.round(r.faithfulness * 100)}%</td>
                      <td className="px-4 py-2 text-gray-600">{Math.round(r.answer_relevancy * 100)}%</td>
                      <td className="px-4 py-2 text-gray-600">{Math.round(r.context_recall * 100)}%</td>
                      <td className="px-4 py-2 text-gray-600">{r.latency_ms}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {history?.results.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-8">No eval results yet.</p>
      )}
    </div>
  )
}
