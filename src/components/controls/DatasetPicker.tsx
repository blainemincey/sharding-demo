import type { DatasetType } from '../../engine/types'

const datasets: { value: DatasetType; label: string }[] = [
  { value: 'leafybank', label: 'LeafyBank Messages' },
  { value: 'ecommerce', label: 'E-Commerce Orders' },
  { value: 'iot', label: 'IoT Telemetry' },
]

interface Props {
  current: DatasetType
  docCount: number
  onChange: (dataset: DatasetType) => void
  onDocCountChange: (count: number) => void
}

export function DatasetPicker({ current, docCount, onChange, onDocCountChange }: Props) {
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        {datasets.map((d) => (
          <label key={d.value} className="flex items-center gap-2 cursor-pointer text-sm text-off-white">
            <input
              type="radio"
              name="dataset"
              value={d.value}
              checked={current === d.value}
              onChange={() => onChange(d.value)}
              className="accent-spring-green"
            />
            {d.label}
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-xs text-off-white/60">
        Docs:
        <input
          type="number"
          min={100}
          max={10000}
          step={100}
          value={docCount}
          onChange={(e) => onDocCountChange(Number(e.target.value))}
          className="w-20 px-1 py-0.5 rounded bg-evergreen text-off-white text-xs font-mono border border-spring-green/20"
        />
      </label>
    </div>
  )
}
