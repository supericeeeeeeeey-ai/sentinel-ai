export function ScoreRing({
  score,
  label,
  caption,
  size = 150,
}: {
  score: number
  label: string
  caption?: string
  size?: number
}) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, score))
  const offset = circumference - (clamped / 100) * circumference
  const color = clamped >= 75 ? '#fb7185' : clamped >= 50 ? '#fb923c' : clamped >= 25 ? '#fbbf24' : '#34d399'

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 140 140" className="-rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="10" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ filter: `drop-shadow(0 0 8px ${color}66)`, transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-mono text-3xl font-semibold text-white">{clamped}</div>
        <div className="mt-1 text-xs text-slate-400">{label}</div>
        {caption && <div className="mt-0.5 text-[10px] text-slate-500">{caption}</div>}
      </div>
    </div>
  )
}
