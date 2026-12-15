interface Props {
  value: number
  onChange: (v: number) => void
}

export function ZipfSlider({ value, onChange }: Props) {
  return (
    <label className="block text-xs text-off-white/60">
      Skew (Zipf s): {value.toFixed(1)}
      <input
        type="range"
        min={0}
        max={3}
        step={0.1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-spring-green mt-1"
      />
      <div className="flex justify-between text-[10px] text-off-white/30 mt-0.5">
        <span>Uniform</span>
        <span>Extreme</span>
      </div>
    </label>
  )
}
