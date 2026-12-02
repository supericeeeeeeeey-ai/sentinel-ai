import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { History, Link2, Loader2, MessageSquareWarning, Trash2 } from 'lucide-react'
import { api, type AnalysisResult } from '../lib/api'
import { displayInput, formatDate, riskLabel, riskTone } from '../lib/format'
import { AnalysisResultView } from '../components/AnalysisResultView'
import { EmptyState } from '../components/EmptyState'
import { ErrorBanner } from '../components/ErrorBanner'
import { PageHeader } from '../components/PageHeader'

type Filter = 'all' | 'url' | 'text'

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'url', label: '网址' },
  { id: 'text', label: '文本' },
]

export function HistoryPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [items, setItems] = useState<AnalysisResult[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api.getHistory(filter === 'all' ? undefined : filter)
      .then((data) => {
        if (!active) return
        setItems(data)
        setSelectedId((prev) => (data.some((item) => item.id === prev) ? prev : data[0]?.id ?? null))
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [filter])

  const selected = items.find((item) => item.id === selectedId) ?? null

  const remove = async () => {
    if (!selected?.id || deleting) return
    if (!window.confirm('确定删除这条检测记录吗？删除后无法恢复。')) return
    setDeleting(true)
    setError('')
    try {
      await api.deleteHistory(selected.id)
      const nextItems = items.filter((item) => item.id !== selected.id)
      setItems(nextItems)
      setSelectedId(nextItems[0]?.id ?? null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Local Records · Deletable By Design"
        title="每一次判断，都可以回溯。"
        description="检测记录默认保存在本机。你可以筛选、查看分析依据，或随时删除不需要的记录。"
      >
        <div className="flex rounded-xl border border-white/5 bg-white/[0.02] p-1">
          {filters.map((item) => (
            <button
              key={item.id}
              onClick={() => setFilter(item.id)}
              className={`rounded-lg px-3 py-1.5 text-[11px] transition ${
                filter === item.id ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </PageHeader>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      {loading ? (
        <div className="panel p-5">
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
            正在读取本机记录…
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="panel p-6 lg:p-10">
          <EmptyState
            icon={History}
            title="还没有检测记录"
            description="完成一次网址检查或诈骗信息识别后，记录会出现在这里。你也可以随时删除单条记录。"
            action={
              <div className="flex gap-2">
                <Link to="/url" className="btn btn-ghost"><Link2 size={14} /> 检查网址</Link>
                <Link to="/text" className="btn btn-primary"><MessageSquareWarning size={14} /> 识别文本</Link>
              </div>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[400px_minmax(0,1fr)]">
          <aside className="panel flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
              <div className="text-xs font-medium text-slate-300">记录列表</div>
              <span className="chip">{items.length} 条</span>
            </div>
            <div className="max-h-[calc(100vh-230px)] space-y-1.5 overflow-y-auto p-2.5">
              {items.map((item) => {
                const active = item.id === selectedId
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id ?? null)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-cyan-400/25 bg-cyan-400/[0.06]'
                        : 'border-transparent hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/5 bg-white/[0.03] text-slate-400">
                        {item.kind === 'url' ? <Link2 size={13} /> : <MessageSquareWarning size={13} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[11px] text-slate-300">
                        {displayInput(item.kind, item.input_value)}
                      </span>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] ${riskTone[item.risk_level]}`}>
                        {riskLabel[item.risk_level]}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[10px] leading-5 text-slate-500">{item.summary}</p>
                    <div className="mt-2 flex items-center justify-between text-[9px] text-slate-600">
                      <span>{formatDate(item.created_at)}</span>
                      <span className="font-mono">{item.risk_score} / 100</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </aside>

          <div className="min-w-0">
            {selected ? (
              <div>
                <div className="mb-3 flex items-center justify-end">
                  <button className="btn btn-ghost h-9 text-[11px] text-rose-200" onClick={() => void remove()} disabled={deleting}>
                    {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    删除此记录
                  </button>
                </div>
                <AnalysisResultView result={selected} />
              </div>
            ) : (
              <div className="panel p-10">
                <EmptyState icon={History} title="选择一条记录" description="从左侧列表选择记录，查看完整的风险信号、建议与结果边界。" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
