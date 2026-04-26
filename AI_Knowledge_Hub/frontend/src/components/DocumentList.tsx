import { FileText, Trash2 } from 'lucide-react'
import type { DocumentMeta } from '../types'

interface Props {
  documents: DocumentMeta[]
  onDelete: (id: string) => void
}

export default function DocumentList({ documents, onDelete }: Props) {
  if (documents.length === 0) {
    return (
      <p className="text-sm text-gray-400 text-center py-6">
        No documents uploaded yet.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {documents.map(doc => (
        <li
          key={doc.id}
          className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-brand-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{doc.filename}</p>
              <p className="text-xs text-gray-400">
                {doc.chunk_count} chunks · {doc.file_type.toUpperCase()}
              </p>
            </div>
          </div>
          <button
            onClick={() => onDelete(doc.id)}
            className="ml-4 text-gray-400 hover:text-red-500 transition-colors shrink-0"
            title="Delete document"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </li>
      ))}
    </ul>
  )
}
