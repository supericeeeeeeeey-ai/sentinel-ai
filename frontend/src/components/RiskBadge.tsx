import type { RiskLevel } from '../lib/api'
import { riskLabel, riskTone } from '../lib/format'

export function RiskBadge({ level, compact = false }: { level: RiskLevel; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${riskTone[level]} ${compact ? 'text-[10px]' : 'text-xs'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {riskLabel[level]}
    </span>
  )
}
