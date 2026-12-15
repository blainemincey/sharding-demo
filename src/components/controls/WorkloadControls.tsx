import type { QueryShape, WriteTypeMix } from '../../engine/types'

const queryPatterns: { label: string; shapes: QueryShape[] }[] = [
  { label: 'By user ID', shapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }] },
  { label: 'Recent range', shapes: [{ type: 'range', fields: { timestamp: { gte: 0, lte: 999999 } } }] },
  { label: 'By region', shapes: [{ type: 'equality', fields: { region: { eq: 'US' } } }] },
  { label: 'Random', shapes: [{ type: 'equality', fields: { category: { eq: 'other' } } }] },
]

const writePresets: { label: string; mix: WriteTypeMix }[] = [
  { label: 'Inserts only', mix: { inserts: 1, targetedUpdates: 0, broadcastUpdates: 0 } },
  { label: 'Mixed writes', mix: { inserts: 0.5, targetedUpdates: 0.3, broadcastUpdates: 0.2 } },
  { label: 'Heavy updates', mix: { inserts: 0.2, targetedUpdates: 0.5, broadcastUpdates: 0.3 } },
]

interface Props {
  readWriteRatio: number
  selectedPattern: number
  recencySkew?: number
  secondaryReads?: boolean
  selectedWritePreset?: number
  onRatioChange: (ratio: number) => void
  onPatternChange: (idx: number) => void
  onRecencySkewChange?: (skew: number) => void
  onSecondaryReadsToggle?: () => void
  onWritePresetChange?: (mix: WriteTypeMix) => void
}

export function WorkloadControls({
  readWriteRatio,
  selectedPattern,
  recencySkew = 0.5,
  secondaryReads = false,
  onRatioChange,
  onPatternChange,
  onRecencySkewChange,
  onSecondaryReadsToggle,
  onWritePresetChange,
}: Props) {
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

      {onWritePresetChange && (
        <div className="space-y-1">
          <span className="text-xs text-off-white/60">Write mix</span>
          {writePresets.map((p) => (
            <button
              key={p.label}
              onClick={() => onWritePresetChange(p.mix)}
              className="block w-full text-left text-xs px-2 py-1 rounded bg-evergreen/50 text-off-white hover:bg-evergreen transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {onRecencySkewChange && (
        <label className="block text-xs text-off-white/60">
          Recency skew: {Math.round(recencySkew * 100)}%
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={recencySkew}
            onChange={(e) => onRecencySkewChange(Number(e.target.value))}
            className="w-full accent-spring-green mt-1"
          />
        </label>
      )}

      {onSecondaryReadsToggle && (
        <label className="flex items-center gap-2 cursor-pointer text-xs text-off-white">
          <input
            type="checkbox"
            checked={secondaryReads}
            onChange={onSecondaryReadsToggle}
            className="accent-spring-green"
          />
          Secondary reads (3x read capacity)
        </label>
      )}
    </div>
  )
}

export { queryPatterns, writePresets }
