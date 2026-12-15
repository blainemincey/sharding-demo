import type { QueryShape } from '../../engine/types'

const queryPatterns: { label: string; shapes: QueryShape[] }[] = [
  { label: 'By user ID', shapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }] },
  { label: 'Recent range', shapes: [{ type: 'range', fields: { timestamp: { gte: 0, lte: 999999 } } }] },
  { label: 'By region', shapes: [{ type: 'equality', fields: { region: { eq: 'US' } } }] },
  { label: 'Random', shapes: [{ type: 'equality', fields: { category: { eq: 'other' } } }] },
]

interface Props {
  readWriteRatio: number
  selectedPattern: number
  onRatioChange: (ratio: number) => void
  onPatternChange: (idx: number) => void
}

export function WorkloadControls({ readWriteRatio, selectedPattern, onRatioChange, onPatternChange }: Props) {
  return (
    <div className="space-y-3">
      <label className="block text-xs text-off-white/60">
        Read/Write: {Math.round(readWriteRatio * 100)}% reads
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={readWriteRatio}
          onChange={(e) => onRatioChange(Number(e.target.value))}
          className="w-full accent-spring-green mt-1"
        />
      </label>

      <div className="space-y-1">
        <span className="text-xs text-off-white/60">Query pattern</span>
        {queryPatterns.map((p, i) => (
          <label key={p.label} className="flex items-center gap-2 cursor-pointer text-sm text-off-white">
            <input
              type="radio"
              name="queryPattern"
              checked={selectedPattern === i}
              onChange={() => onPatternChange(i)}
              className="accent-spring-green"
            />
            {p.label}
          </label>
        ))}
      </div>
    </div>
  )
}

export { queryPatterns }
