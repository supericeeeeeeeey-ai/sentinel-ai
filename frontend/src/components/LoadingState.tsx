export function LoadingState({ label = '正在分析…' }: { label?: string }) {
  return (
    <div className="panel flex items-center gap-3 p-5 text-sm text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
      {label}
    </div>
  )
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="panel h-24 animate-pulse bg-white/[0.02]" />
      ))}
    </div>
  )
}
