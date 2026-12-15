import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import type { ShardKey, KeyFieldType, DatasetType } from '../../engine/types'
import { DATASET_FIELDS } from '../../engine/datasets'

interface Props {
  dataset: DatasetType
  shardKey: ShardKey
  onChange: (key: ShardKey) => void
}

export function ShardKeyBuilder({ dataset, shardKey, onChange }: Props) {
  const [copied, setCopied] = useState(false)
  const fields = DATASET_FIELDS[dataset]

  const hasHashed = shardKey.some((f) => f.type === 'hashed')

  const toggleField = (field: string) => {
    const existing = shardKey.find((f) => f.field === field)
    if (existing) {
      onChange(shardKey.filter((f) => f.field !== field))
    } else {
      onChange([...shardKey, { field, type: 'range' }])
    }
  }

  const toggleType = (field: string) => {
    onChange(
      shardKey.map((f) =>
        f.field === field
          ? { ...f, type: (f.type === 'range' ? 'hashed' : 'range') as KeyFieldType }
          : f
      )
    )
  }

  const snippet = `sh.shardCollection("db.collection", { ${shardKey
    .map((f) => `${f.field}: ${f.type === 'hashed' ? '"hashed"' : '1'}`)
    .join(', ')} })`

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        {fields.map((field) => {
          const inKey = shardKey.find((f) => f.field === field)
          return (
            <div key={field} className="flex items-center gap-2 text-sm text-off-white">
              <input
                type="checkbox"
                checked={!!inKey}
                onChange={() => toggleField(field)}
                className="accent-spring-green"
              />
              <span className="font-mono text-xs flex-1">{field}</span>
              {inKey && (
                <button
                  onClick={() => toggleType(field)}
                  disabled={!inKey || (hasHashed && inKey.type !== 'hashed')}
                  className={`px-1.5 py-0.5 rounded text-xs font-mono ${
                    inKey.type === 'hashed'
                      ? 'bg-purple text-off-white'
                      : 'bg-evergreen text-off-white/60'
                  } ${hasHashed && inKey.type !== 'hashed' ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-80'}`}
                >
                  {inKey.type === 'hashed' ? 'hashed' : 'range'}
                </button>
              )}
            </div>
          )
        })}
      </div>

      {shardKey.length > 0 && (
        <div className="relative bg-[#001520] rounded p-2">
          <code className="text-xs font-mono text-spring-green break-all">{snippet}</code>
          <button
            onClick={handleCopy}
            className="absolute top-1 right-1 p-1 text-off-white/40 hover:text-spring-green"
            aria-label="Copy command"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
          </button>
        </div>
      )}

      {shardKey.length === 0 && (
        <p className="text-xs text-chrome-yellow">Select at least one field</p>
      )}
    </div>
  )
}
