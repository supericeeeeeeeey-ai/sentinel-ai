import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardCheck,
  GraduationCap,
  History,
  Link2,
  MessageSquareWarning,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { api, type DashboardResponse } from '../lib/api'
import { displayInput, formatDate, riskBar, riskLabel } from '../lib/format'
import { EmptyState } from '../components/EmptyState'
import { ErrorBanner } from '../components/ErrorBanner'
import { PageHeader } from '../components/PageHeader'
import { RiskBadge } from '../components/RiskBadge'
import { ScoreRing } from '../components/ScoreRing'
import { StatCard } from '../components/StatCard'

const modules = [
  { to: '/url', title: '网址安全检测', desc: '检查域名结构、仿冒特征与信誉信号', icon: Link2, tone: 'text-cyan-300' },
  { to: '/text', title: '诈骗信息识别', desc: '分析短信、邮件和私信中的诱导话术', icon: MessageSquareWarning, tone: 'text-amber-300' },
  { to: '/knowledge', title: 'AI 安全知识助手', desc: '基于安全知识库检索并给出引用', icon: BookOpen, tone: 'text-violet-300' },
  { to: '/assessment', title: '个人安全体检', desc: '从五个维度评估你的数字安全习惯', icon: ClipboardCheck, tone: 'text-emerald-300' },
  { to: '/training', title: '安全知识训练', desc: '用真实案例练习风险判断与处置', icon: GraduationCap, tone: 'text-rose-300' },
]

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [quickQuestion, setQuickQuestion] = useState('')
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    setError('')
    api
      .getDashboard()
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const askQuick = (event: FormEvent) => {
    event.preventDefault()
    const question = quickQuestion.trim()
    navigate(question ? `/knowledge?q=${encodeURIComponent(question)}` : '/knowledge')
  }

  const distribution = data?.risk_distribution ?? { low: 0, medium: 0, high: 0, critical: 0 }
  const riskTotal = distribution.low + distribution.medium + distribution.high + distribution.critical
  const assessment = data?.latest_assessment

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Sentinel AI · Digital Security Companion"
        title="看清风险，再决定下一步。"
        description="面向日常生活的 AI 数字安全助手：检查网址、识别诈骗话术、学习防护知识，并把判断依据讲清楚。"
      >
        <Link to="/url" className="btn btn-primary">
          <Link2 size={16} /> 开始检测
        </Link>
      </PageHeader>

      {error && <div className="mb-4"><ErrorBanner message={error} onRetry={load} /></div>}

      <section className="panel relative overflow-hidden p-6 lg:p-8">
        <div className="pointer-events-none absolute inset-0 grid-surface opacity-60" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-[100px]" />
        <div className="relative grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-cyan-400/20 bg-cyan-400/10 text-cyan-200">
                <Sparkles size={12} /> 多 Agent 协作分析
              </span>
              <span className="chip">隐私优先</span>
              <span className="chip">可解释风险结论</span>
            </div>
            <h2 className="mt-5 max-w-2xl text-2xl font-semibold leading-tight text-white lg:text-4xl">
              你的个人数字安全<span className="text-cyan-300">早期预警系统</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
              Sentinel 把网址结构、诈骗话术、安全知识和个人习惯拆成可验证的分析步骤；风险分数来自确定性规则，AI 只负责把结论解释清楚。
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/text" className="btn btn-ghost">
                <MessageSquareWarning size={16} /> 识别可疑短信
              </Link>
              <Link to="/assessment" className="btn btn-ghost">
                <ClipboardCheck size={16} /> 做一次安全体检
              </Link>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-4">
            <ScoreRing
              score={assessment?.overall_score ?? 0}
              label={assessment ? '安全体检得分' : '尚未体检'}
              caption={assessment ? '满分 100' : '完成后显示'}
            />
            {assessment ? (
              <Link to="/assessment" className="text-xs text-cyan-300 hover:underline">
                查看最近一次体检 <ArrowRight size={12} className="inline" />
              </Link>
            ) : (
              <Link to="/assessment" className="text-xs text-cyan-300 hover:underline">
                3 分钟完成首次体检 <ArrowRight size={12} className="inline" />
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="panel mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
          <Bot size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-slate-100">问问 Sentinel 安全助手</div>
          <div className="mt-0.5 text-[10px] text-slate-500">不确定某条消息是否可疑？用一句话描述，助手会检索安全知识库并给出引用。</div>
        </div>
        <form className="flex w-full gap-2 sm:w-auto" onSubmit={askQuick}>
          <input
            className="input h-10 w-full text-xs sm:w-80"
            placeholder="例如：收到账户冻结短信怎么办？"
            value={quickQuestion}
            onChange={(event) => setQuickQuestion(event.target.value)}
          />
          <button className="btn btn-primary h-10 shrink-0 px-3" type="submit">
            <Send size={14} /> 提问
          </button>
        </form>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Activity} label="累计分析" value={data?.stats.total_analyses ?? 0} hint="网址与文本检测总数" />
        <StatCard icon={AlertTriangle} label="高风险记录" value={data?.stats.high_risk ?? 0} hint="高风险与严重风险合计" tone="rose" />
        <StatCard icon={ClipboardCheck} label="安全体检" value={data?.stats.assessments ?? 0} hint="完成的个人安全评估" tone="violet" />
        <StatCard icon={GraduationCap} label="训练通关" value={data?.stats.training_completed ?? 0} hint="答对的训练案例次数" tone="amber" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="section-title">风险分布</div>
              <div className="mt-1 text-xs text-slate-500">基于本机历史检测记录</div>
            </div>
            <Link to="/history" className="text-xs text-cyan-300 hover:underline">查看全部</Link>
          </div>
          {riskTotal === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-slate-500">
              还没有检测记录。先从一个网址或一条可疑短信开始。
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {(['low', 'medium', 'high', 'critical'] as const).map((level) => {
                const value = distribution[level]
                const percent = riskTotal ? Math.round((value / riskTotal) * 100) : 0
                return (
                  <div key={level}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{riskLabel[level]}</span>
                      <span className="font-mono text-slate-500">{value} · {percent}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/5">
                      <div className={`h-full rounded-full ${riskBar[level]}`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="section-title">最近分析</div>
              <div className="mt-1 text-xs text-slate-500">最新的网址与文本检测</div>
            </div>
            <History size={16} className="text-slate-500" />
          </div>
          {loading ? (
            <div className="mt-4 space-y-2">
              {[1, 2, 3].map((item) => <div key={item} className="h-14 animate-pulse rounded-xl bg-white/[0.03]" />)}
            </div>
          ) : data?.recent.length ? (
            <div className="mt-4 space-y-2">
              {data.recent.map((record) => (
                <Link key={record.id} to="/history" className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-cyan-400/20 hover:bg-white/[0.04]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 text-slate-300">
                    {record.kind === 'url' ? <Link2 size={15} /> : <MessageSquareWarning size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs text-slate-300">{displayInput(record.kind, record.input_value)}</div>
                    <div className="mt-1 text-[10px] text-slate-500">{formatDate(record.created_at)}</div>
                  </div>
                  <RiskBadge level={record.risk_level} compact />
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={ShieldCheck}
                title="还没有分析记录"
                description="检测结果会保存在本机 SQLite 数据库中，你可以随时回来查看或删除。"
              />
            </div>
          )}
        </section>
      </div>

      <section className="mt-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="section-title">安全能力</div>
            <div className="mt-1 text-xs text-slate-500">五个模块共享同一套可解释分析框架</div>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {modules.map((module) => {
            const Icon = module.icon
            return (
              <Link key={module.to} to={module.to} className="panel group p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/20">
                <span className={`grid h-10 w-10 place-items-center rounded-xl border border-white/5 bg-white/[0.03] ${module.tone}`}>
                  <Icon size={18} />
                </span>
                <div className="mt-4 text-sm font-medium text-slate-100">{module.title}</div>
                <p className="mt-2 text-xs leading-5 text-slate-500">{module.desc}</p>
                <div className="mt-3 flex items-center gap-1 text-[11px] text-cyan-300/80">
                  进入模块 <ArrowRight size={12} className="transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
