import { JsonPanel } from '../shared/JsonPanel'
import type { AnalyzeShardKeyResult } from '../../engine/types'

interface Props {
  result: AnalyzeShardKeyResult | null
}

export function AnalyzePanel({ result }: Props) {
  if (!result) {
    return <p className="text-off-white/30 text-xs font-mono">Waiting for analysis...</p>
  }

  return <JsonPanel data={result} />
}
