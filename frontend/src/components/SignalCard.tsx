import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import type { Signal } from '../lib/api'

const severityStyles: Record<string, string> = {
  low: 'border-slate-400/20 bg-slate-400/5 text-slate-300',
  medium: 'border-amber-400/20 bg-amber-400/5 text-amber-300',
  high: 'border-orange-400/20 bg-orange-400/5 text-orange-300',
  critical: 'border-rose-400/20 bg-rose-400/5 text-rose-300',
}

export function SignalCard({ signal }: { signal: Signal }) {
  const Icon = signal.severity === 'critical' ? ShieldAlert : signal.severity === 'low' ? Info : AlertTriangle
  return (
    <div className={`rounded-xl border p-3.5 ${severityStyles[signal.severity] ?? severityStyles.medium}`}>
      <div className="flex items-start gap-2.5">
        <Icon size={16} className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-100">{signal.label}</span>
            <span className="rounded-full border border-current/30 px-2 py-0.5 text-[10px] opacity-80">{signal.category}</span>
          </div>
          {signal.evidence && <div className="mt-2 rounded-lg bg-black/20 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">{signal.evidence}</div>}
          <p className="mt-2 text-xs leading-5 text-slate-400">{signal.explanation}</p>
        </div>
      </div>
    </div>
  )
}
