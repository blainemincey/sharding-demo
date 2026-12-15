import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { Zone } from '../../engine/types'
import { MIN_KEY, MAX_KEY } from '../../engine/types'

interface Props {
  zones: Zone[]
  shardCount: number
  onAdd: (zone: Zone) => void
  onRemove: (name: string) => void
}

export function ZoneEditor({ zones, shardCount, onAdd, onRemove }: Props) {
  const [name, setName] = useState('')
  const [selectedShards, setSelectedShards] = useState<string[]>([])
  const [rangeValue, setRangeValue] = useState('')

  const handleAdd = () => {
    if (!name || selectedShards.length === 0) return
    onAdd({
      name,
      shardIds: selectedShards,
      keyRanges: rangeValue
        ? [{ min: [rangeValue], max: [`${rangeValue}￿`] }]
        : [{ min: [MIN_KEY], max: [MAX_KEY] }],
    })
    setName('')
    setSelectedShards([])
    setRangeValue('')
  }

  return (
    <div className="space-y-2">
      {zones.map((z) => (
        <div key={z.name} className="flex items-center justify-between bg-evergreen/50 rounded px-2 py-1">
          <span className="text-xs font-mono text-off-white">
            {z.name} → {z.shardIds.join(', ')}
          </span>
          <button onClick={() => onRemove(z.name)} className="text-deep-orange/60 hover:text-deep-orange">
            <X size={12} />
          </button>
        </div>
      ))}

      <div className="space-y-1">
        <input
          type="text"
          placeholder="Zone name (e.g. EU)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-2 py-1 rounded bg-evergreen text-off-white text-xs font-mono border border-spring-green/20"
        />
        <input
          type="text"
          placeholder="Key range prefix (e.g. EU)"
          value={rangeValue}
          onChange={(e) => setRangeValue(e.target.value)}
          className="w-full px-2 py-1 rounded bg-evergreen text-off-white text-xs font-mono border border-spring-green/20"
        />
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: shardCount }, (_, i) => `shard-${i}`).map((id) => (
            <button
              key={id}
              onClick={() =>
                setSelectedShards((prev) =>
                  prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
                )
              }
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                selectedShards.includes(id)
                  ? 'bg-spring-green text-slate'
                  : 'bg-evergreen text-off-white/40'
              }`}
            >
              {id}
            </button>
          ))}
        </div>
        <button
          onClick={handleAdd}
          disabled={!name || selectedShards.length === 0}
          className="flex items-center gap-1 px-2 py-1 rounded bg-spring-green/20 text-spring-green text-xs hover:bg-spring-green/30 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Plus size={12} /> Add Zone
        </button>
      </div>
    </div>
  )
}
