import { useRef, useState } from 'react'
import { Upload, Loader2 } from 'lucide-react'
import { documentsApi } from '../api/client'
import type { DocumentMeta } from '../types'

interface Props {
  onUploaded: (doc: DocumentMeta) => void
}

export default function DocumentUpload({ onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setError(null)
    setLoading(true)
    try {
      for (const file of Array.from(files)) {
        const doc = await documentsApi.upload(file)
        onUploaded(doc)
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Upload failed'
      setError(msg)
    } finally {
      setLoading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div
      onDrop={onDrop}
      onDragOver={e => e.preventDefault()}
      onClick={() => inputRef.current?.click()}
      className="border-2 border-dashed border-brand-500 rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer hover:bg-brand-50 transition-colors"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        multiple
        className="hidden"
        onChange={e => handleFiles(e.target.files)}
      />
      {loading ? (
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      ) : (
        <Upload className="w-8 h-8 text-brand-500" />
      )}
      <p className="text-sm text-gray-600 font-medium">
        {loading ? 'Processing document…' : 'Drop files here or click to upload'}
      </p>
      <p className="text-xs text-gray-400">PDF · DOCX · TXT</p>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
