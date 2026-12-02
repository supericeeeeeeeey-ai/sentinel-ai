import { useState } from 'react'
import { ArrowRight, Globe2, Link2, Loader2, Lock, Radar, ShieldCheck, Sparkles } from 'lucide-react'
import { api, type AnalysisResult } from '../lib/api'
import { AnalysisResultView } from '../components/AnalysisResultView'
import { EmptyState } from '../components/EmptyState'
import { ErrorBanner } from '../components/ErrorBanner'
import { LoadingState } from '../components/LoadingState'
import { PageHeader } from '../components/PageHeader'

const examples = [
  { label: '正规官网', value: 'https://www.icbc.com.cn/' },
  { label: '同形字钓鱼', value: 'http://xn--paypal-9d0h.bank-secure-login.verify-account.top:9443/pay/confirm' },
  { label: 'IP 地址链接', value: 'http://103.45.67.89/pay/verify' },
]

const steps = [
  { title: '解析网址结构', desc: '检查协议、域名层级、IP 地址与异常字符', icon: Radar },
  { title: '识别仿冒特征', desc: '比对敏感关键词、连字符堆叠与可疑顶级域', icon: ShieldCheck },
  { title: '汇总风险结论', desc: '输出风险分、证据、建议与结果边界', icon: Sparkles },
]

export function UrlScannerPage() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)

  const analyze = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!url.trim() || loading) return
    setLoading(true)
    setError('')
    try {
      setResult(await api.analyzeUrl(url.trim()))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="URL Intelligence · Defensive Analysis"
        title="检查一个网址，再做决定。"
        description="从域名结构、仿冒特征和信誉信号出发，给出可解释的风险结论。检测过程不会打开或抓取目标网页。"
      >
        <span className="chip border-cyan-400/20 bg-cyan-400/10 text-cyan-200">
          <Lock size={12} /> 不访问目标页面
        </span>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
        <div className="space-y-4">
          <form onSubmit={analyze} className="panel p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                <Link2 size={17} />
              </span>
              <div>
                <div className="text-sm font-medium text-slate-100">网址安全检测</div>
                <div className="text-[10px] text-slate-500">支持 http / https，单次最多 2048 字符</div>
              </div>
            </div>

            <label className="mt-5 block text-xs text-slate-400" htmlFor="url-input">待检测网址</label>
            <div className="relative mt-2">
              <Globe2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                id="url-input"
                className="input pl-9 font-mono text-xs"
                placeholder="https://example.com/login"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {examples.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="chip transition hover:border-cyan-400/30 hover:text-cyan-200"
                  onClick={() => setUrl(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button className="btn btn-primary mt-5 w-full" type="submit" disabled={loading || !url.trim()}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Radar size={16} />}
              {loading ? '正在分析…' : '开始安全检测'}
            </button>
            <p className="mt-3 text-center text-[10px] leading-5 text-slate-500">
              检测结果会保存在本机历史记录中，可随时删除。
            </p>
          </form>

          <section className="panel-soft p-5">
            <div className="text-xs font-medium text-slate-300">检测如何进行</div>
            <div className="mt-4 space-y-4">
              {steps.map((step, index) => {
                const Icon = step.icon
                return (
                  <div key={step.title} className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/5 bg-white/[0.03] text-cyan-300/80">
                      <Icon size={15} />
                    </span>
                    <div>
                      <div className="text-xs text-slate-300">{index + 1}. {step.title}</div>
                      <div className="mt-0.5 text-[11px] leading-5 text-slate-500">{step.desc}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <div className="min-w-0">
          {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
          {loading && <LoadingState label="正在解析域名结构并检查信誉信号…" />}
          {!loading && result && <AnalysisResultView result={result} />}
          {!loading && !result && (
            <div className="panel p-5 lg:p-8">
              <EmptyState
                icon={Radar}
                title="等待一个网址"
                description="输入完整链接开始检测。Sentinel 不会访问目标网页，而是分析 URL 本身的结构、字符特征和可选的域名信誉数据。"
                action={
                  <button className="btn btn-ghost" type="button" onClick={() => setUrl(examples[1].value)}>
                    填入仿冒示例 <ArrowRight size={14} />
                  </button>
                }
              />
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {[
                  { title: '协议可信度', desc: '是否使用 HTTPS 与标准端口' },
                  { title: '域名可疑度', desc: '仿冒词、连字符与异常顶级域' },
                  { title: '信誉交叉验证', desc: '可选接入 URLhaus 等公开源' },
                ].map((item) => (
                  <div key={item.title} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                    <div className="text-[11px] font-medium text-slate-300">{item.title}</div>
                    <div className="mt-1 text-[10px] leading-5 text-slate-500">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
