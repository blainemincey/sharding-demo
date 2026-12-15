import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import type { ShardKey, KeyFieldType, DatasetType } from '../../engine/types'
import { DATASET_FIELDS } from '../../engine/datasets'

const FIELD_HINTS: Record<string, string> = {
  _id: 'Unique per doc — even distribution but no query locality',
  userId: 'Groups a user\'s data on one shard — great for user-scoped queries',
  timestamp: 'Monotonically increasing — all writes hit the last shard',
  category: 'Low cardinality — only a few distinct values, limits chunk splits',
  region: 'Low cardinality — creates hotspots if traffic is regional',
  orderId: 'Sequential — same monotonic problem as timestamp',
  customerId: 'High cardinality — good distribution for customer lookups',
  createdAt: 'Monotonically increasing — creates a write hotspot',
  orderDate: 'Date-based — can create jumbo chunks in busy periods',
  year: 'Very low cardinality — at most a few chunks, can\'t split further',
  status: 'Extremely low cardinality — only 5 values, unusable alone',
  deviceId: 'High cardinality — evenly distributes device data',
  ts: 'Monotonically increasing — all new readings hit one shard',
  siteId: 'Groups by site — good for site-scoped queries',
  reading: 'Numeric value — no query locality, rarely useful as shard key',
}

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

  const activeHint = shardKey.length === 1 ? FIELD_HINTS[shardKey[0]!.field] : null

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

      {activeHint && (
        <p className="text-[10px] text-chrome-yellow/70 leading-tight">{activeHint}</p>
      )}

      {shardKey.length > 1 && (
        <p className="text-[10px] text-spring-green/50 leading-tight">
          Compound key — first field determines distribution, additional fields enable finer splits
        </p>
      )}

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
