import { CheckCircle2, Lightbulb, ShieldAlert, Sparkles } from 'lucide-react'
import type { AnalysisResult, RiskLevel } from '../lib/api'
import { formatDate, riskBar, riskLabel } from '../lib/format'
import { RiskBadge } from './RiskBadge'
import { SignalCard } from './SignalCard'

const scoreTone: Record<RiskLevel, string> = {
  low: 'text-emerald-300',
  medium: 'text-amber-300',
  high: 'text-orange-300',
  critical: 'text-rose-300',
}

function SectionTitle({ icon: Icon, title, hint }: { icon: typeof Lightbulb; title: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/5 bg-white/[0.03] text-cyan-300">
        <Icon size={14} />
      </span>
      <div>
        <div className="text-sm font-medium text-slate-100">{title}</div>
        {hint && <div className="text-[10px] text-slate-500">{hint}</div>}
      </div>
    </div>
  )
}

export function AnalysisResultView({ result }: { result: AnalysisResult }) {
  return (
    <div className="fade-up space-y-4">
      <section className="panel overflow-hidden">
        <div className={`h-1 w-full ${riskBar[result.risk_level]}`} />
        <div className="p-5 lg:p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge level={result.risk_level} />
                <span className="chip">{result.kind === 'url' ? '网址分析' : '文本分析'}</span>
                <span className="chip">
                  <Sparkles size={11} /> {result.ai_mode === 'rule_based' ? '规则引擎' : '规则 + AI 解释'}
                </span>
                {result.created_at && <span className="text-[10px] text-slate-500">{formatDate(result.created_at)}</span>}
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-300">{result.summary}</p>
              <div className="mt-3 break-all rounded-lg border border-white/5 bg-black/20 px-3 py-2 font-mono text-[11px] leading-5 text-slate-400">
                {result.input_value}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className={`font-mono text-5xl font-semibold leading-none ${scoreTone[result.risk_level]}`}>
                {result.risk_score}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">风险分 · 满分 100</div>
              <div className="mt-1 text-[10px] text-slate-600">{riskLabel[result.risk_level]}</div>
            </div>
          </div>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/5">
            <div
              className={`h-full rounded-full ${riskBar[result.risk_level]} transition-all duration-700`}
              style={{ width: `${Math.max(3, result.risk_score)}%` }}
            />
          </div>
        </div>
      </section>

      {result.signals.length > 0 && (
        <section className="panel p-5">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle icon={ShieldAlert} title="命中的风险信号" hint={`${result.signals.length} 条可解释规则`} />
            <span className="chip">
              {result.signals.filter((item) => item.severity === 'high' || item.severity === 'critical').length} 条高优先级
            </span>
          </div>
          <div className="mt-4 grid gap-2.5">
            {result.signals.map((signal) => (
              <SignalCard key={signal.id} signal={signal} />
            ))}
          </div>
        </section>
      )}

      {result.recommendations.length > 0 && (
        <section className="panel p-5">
          <SectionTitle icon={CheckCircle2} title="建议的下一步" hint="按优先级排序，可直接执行" />
          <ol className="mt-4 space-y-2.5">
            {result.recommendations.map((item, index) => (
              <li key={index} className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs leading-5 text-slate-300">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-cyan-400/10 font-mono text-[10px] text-cyan-300">
                  {index + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </section>
      )}

      {(result.verified_facts.length > 0 || result.ai_inferences.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="panel p-5">
            <SectionTitle icon={CheckCircle2} title="已验证事实" hint="来自确定性检查" />
            <ul className="mt-4 space-y-2">
              {result.verified_facts.map((item, index) => (
                <li key={index} className="flex gap-2 text-xs leading-5 text-slate-400">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="panel p-5">
            <SectionTitle icon={Sparkles} title="AI 推断" hint="仅作辅助解释，不改变风险分数" />
            <ul className="mt-4 space-y-2">
              {result.ai_inferences.length ? (
                result.ai_inferences.map((item, index) => (
                  <li key={index} className="flex gap-2 text-xs leading-5 text-slate-400">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
                    {item}
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-500">当前模式下未生成额外推断。</li>
              )}
            </ul>
          </section>
        </div>
      )}

      {result.limitations.length > 0 && (
        <section className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
            <ShieldAlert size={14} /> 结果边界
          </div>
          <ul className="mt-2 space-y-1.5">
            {result.limitations.map((item, index) => (
              <li key={index} className="text-[11px] leading-5 text-amber-100/60">{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
