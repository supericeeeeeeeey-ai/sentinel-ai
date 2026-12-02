import type { LucideIcon } from 'lucide-react'

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'cyan',
}: {
  icon: LucideIcon
  label: string
  value: string | number
  hint: string
  tone?: 'cyan' | 'amber' | 'rose' | 'violet'
}) {
  const tones = {
    cyan: 'border-cyan-400/15 bg-cyan-400/[0.06] text-cyan-300',
    amber: 'border-amber-400/15 bg-amber-400/[0.06] text-amber-300',
    rose: 'border-rose-400/15 bg-rose-400/[0.06] text-rose-300',
    violet: 'border-violet-400/15 bg-violet-400/[0.06] text-violet-300',
  }
  return (
    <div className="panel p-4 lg:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-slate-400">{label}</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-white">{value}</div>
        </div>
        <span className={`grid h-10 w-10 place-items-center rounded-xl border ${tones[tone]}`}>
          <Icon size={18} />
        </span>
      </div>
      <div className="mt-3 text-[11px] text-slate-500">{hint}</div>
    </div>
  )
}
