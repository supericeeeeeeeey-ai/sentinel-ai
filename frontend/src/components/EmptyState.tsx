import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-400/15 bg-cyan-400/5 text-cyan-300">
        <Icon size={22} />
      </span>
      <h3 className="mt-4 text-sm font-medium text-slate-200">{title}</h3>
      <p className="mt-2 max-w-md text-xs leading-5 text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
