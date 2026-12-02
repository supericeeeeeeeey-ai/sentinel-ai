import { AlertCircle } from 'lucide-react'

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        <div>{message}</div>
        {onRetry && (
          <button className="mt-2 text-xs text-rose-300 underline underline-offset-4" onClick={onRetry}>
            重试
          </button>
        )}
      </div>
    </div>
  )
}
