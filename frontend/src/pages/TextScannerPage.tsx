import { useState, type FormEvent } from 'react'
import { ArrowRight, Loader2, Mail, MessageSquareWarning, MessagesSquare, ScanText, Smartphone, Sparkles } from 'lucide-react'
import { api, type AnalysisResult } from '../lib/api'
import { AnalysisResultView } from '../components/AnalysisResultView'
import { EmptyState } from '../components/EmptyState'
import { ErrorBanner } from '../components/ErrorBanner'
import { LoadingState } from '../components/LoadingState'
import { PageHeader } from '../components/PageHeader'

const channels = [
  { id: 'sms', label: '短信', icon: Smartphone },
  { id: 'email', label: '邮件', icon: Mail },
  { id: 'social', label: '私信', icon: MessagesSquare },
  { id: 'unknown', label: '其他', icon: MessageSquareWarning },
]

const samples = [
  {
    label: '快递理赔',
    channel: 'sms',
    text: '【快递客服】您的包裹在运输中丢失，可申请 200 元理赔。请点击 http://t.cn/ab12cd 填写银行卡号和短信验证码，24 小时内有效，逾期视为放弃。',
  },
  {
    label: '冒充公检法',
    channel: 'sms',
    text: '这里是市局经侦支队，你的银行账户涉嫌洗钱，现在需要你配合调查。请立即下载“安全防护”App，并将资金转入安全账户接受审查，不要告诉任何人。',
  },
  {
    label: '刷单返利',
    channel: 'social',
    text: '姐妹，帮我店铺点个赞，一单立返 15 元，做完马上结算。后面还有大单，需要先垫付 500 元，完成任务后本金和佣金一起返，稳赚不赔。',
  },
]

export function TextScannerPage() {
  const [text, setText] = useState('')
  const [channel, setChannel] = useState('sms')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)

  const analyze = async (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim() || loading) return
    setLoading(true)
    setError('')
    try {
      setResult(await api.analyzeText(text.trim(), channel))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Scam Recognition · Language Signals"
        title="这段话，是在催你做什么？"
        description="粘贴短信、邮件或聊天记录，识别其中的紧急催促、身份冒充、转账诱导与验证码索取等话术。"
      >
        <span className="chip border-amber-400/20 bg-amber-400/10 text-amber-200">
          <Sparkles size={12} /> 话术规则 + 可解释证据
        </span>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[440px_minmax(0,1fr)]">
        <div className="space-y-4">
          <form onSubmit={analyze} className="panel p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                <ScanText size={17} />
              </span>
              <div>
                <div className="text-sm font-medium text-slate-100">诈骗信息识别</div>
                <div className="text-[10px] text-slate-500">最多 20,000 字符，内容仅用于本次分析</div>
              </div>
            </div>

            <div className="mt-5 text-xs text-slate-400">消息渠道</div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {channels.map((item) => {
                const Icon = item.icon
                const active = channel === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setChannel(item.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-[11px] transition ${
                      active
                        ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                        : 'border-white/5 bg-white/[0.02] text-slate-400 hover:border-white/10 hover:text-slate-200'
                    }`}
                  >
                    <Icon size={15} />
                    {item.label}
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <label className="text-xs text-slate-400" htmlFor="text-input">可疑内容</label>
              <span className="font-mono text-[10px] text-slate-600">{text.length} / 20000</span>
            </div>
            <textarea
              id="text-input"
              className="textarea mt-2 text-xs"
              placeholder="把收到的可疑短信、邮件或聊天记录粘贴到这里…"
              value={text}
              maxLength={20000}
              onChange={(event) => setText(event.target.value)}
            />

            <div className="mt-3">
              <div className="text-[10px] text-slate-500">试试示例</div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {samples.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="chip transition hover:border-amber-400/30 hover:text-amber-200"
                    onClick={() => {
                      setText(item.text)
                      setChannel(item.channel)
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button className="btn btn-primary mt-5 w-full" type="submit" disabled={loading || !text.trim()}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <ScanText size={16} />}
              {loading ? '正在识别话术…' : '识别诈骗风险'}
            </button>
            <p className="mt-3 text-center text-[10px] leading-5 text-slate-500">
              不要点击原文中的链接，也不要在分析前回复对方。
            </p>
          </form>

          <section className="panel-soft p-5">
            <div className="text-xs font-medium text-slate-300">常见高危话术</div>
            <div className="mt-3 grid gap-2">
              {[
                '制造紧迫感：限时、逾期、马上冻结',
                '冒充身份：客服、老师、公检法、领导',
                '索取敏感信息：验证码、银行卡、密码',
                '要求私下转账或下载远程控制软件',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2 text-[11px] leading-5 text-slate-500">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-400/70" />
                  {item}
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="min-w-0">
          {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
          {loading && <LoadingState label="正在比对诱导话术与风险模式…" />}
          {!loading && result && <AnalysisResultView result={result} />}
          {!loading && !result && (
            <div className="panel p-5 lg:p-8">
              <EmptyState
                icon={ScanText}
                title="等待一段可疑内容"
                description="Sentinel 会指出具体是哪句话、哪个词触发了风险判断，并给出安全的处置顺序，而不是只给一个模糊的结论。"
                action={
                  <button className="btn btn-ghost" type="button" onClick={() => { setText(samples[0].text); setChannel('sms') }}>
                    填入快递理赔示例 <ArrowRight size={14} />
                  </button>
                }
              />
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {[
                  { title: '情绪压力', desc: '紧急、威胁、限时与恐吓' },
                  { title: '身份与权限', desc: '冒充客服、公检法与熟人' },
                  { title: '资金动作', desc: '转账、垫付、验证码与远程控制' },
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
