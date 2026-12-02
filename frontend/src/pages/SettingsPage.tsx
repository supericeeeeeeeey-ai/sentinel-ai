import { useEffect, useState } from 'react'
import {
  Cpu,
  Database,
  Globe2,
  KeyRound,
  Lock,
  ServerCog,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { api, type SettingsStatus } from '../lib/api'
import { ErrorBanner } from '../components/ErrorBanner'
import { LoadingState } from '../components/LoadingState'
import { PageHeader } from '../components/PageHeader'

const envExample = `# 可选：OpenAI 兼容接口，仅用于润色解释文本
SENTINEL_LLM_BASE_URL=https://your-endpoint.example/v1
SENTINEL_LLM_API_KEY=your-key-from-environment
SENTINEL_LLM_MODEL=your-model-name

# 可选：域名信誉源（urlhaus / google_safe_browsing）
SENTINEL_REPUTATION_PROVIDER=none`

export function SettingsPage() {
  const [status, setStatus] = useState<SettingsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.getSettingsStatus()
      .then((data) => active && setStatus(data))
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const aiMode = status?.ai_mode === 'llm+rule' ? '规则引擎 + LLM 解释' : '规则引擎（确定性）'

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Settings · Privacy By Default"
        title="把能力开关和隐私边界说清楚。"
        description="Sentinel 默认完全本地运行。外部模型和信誉源都是可选增强，不会改变确定性规则给出的风险分数。"
      >
        <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">
          <Lock size={12} /> 本地优先
        </span>
      </PageHeader>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
      {loading && <LoadingState label="正在读取运行配置…" />}

      {!loading && status && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <section className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                  <Cpu size={18} />
                </span>
                <span className={`chip ${status.llm_configured ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200' : ''}`}>
                  {status.llm_configured ? '已配置' : '未配置'}
                </span>
              </div>
              <div className="mt-4 text-xs text-slate-400">AI 分析模式</div>
              <div className="mt-1 text-sm font-medium text-slate-100">{aiMode}</div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                {status.llm_configured
                  ? '外部模型仅负责润色解释，风险分数和等级仍由规则引擎决定。'
                  : '所有检测、体检和训练功能均可正常使用；解释文本由本地模板生成。'}
              </p>
            </section>

            <section className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                  <Globe2 size={18} />
                </span>
                <span className={`chip ${status.reputation_configured ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200' : ''}`}>
                  {status.reputation_configured ? '已启用' : '未启用'}
                </span>
              </div>
              <div className="mt-4 text-xs text-slate-400">域名信誉源</div>
              <div className="mt-1 text-sm font-medium text-slate-100">
                {status.reputation_provider === 'none' ? '本地规则（无外部源）' : status.reputation_provider}
              </div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                启用后，仅标准化后的网址会发送给对应服务；不会发送页面内容或个人信息。
              </p>
            </section>

            <section className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                  <Database size={18} />
                </span>
                <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">本机</span>
              </div>
              <div className="mt-4 text-xs text-slate-400">数据存储</div>
              <div className="mt-1 text-sm font-medium text-slate-100">{status.database}</div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                检测、体检和训练记录保存在本机数据库，可在历史记录中逐条删除。
              </p>
            </section>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <section className="panel p-5 lg:p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-300" />
                <div className="section-title">隐私设计</div>
              </div>
              <div className="mt-4 space-y-2.5">
                {status.privacy.map((item, index) => (
                  <div key={index} className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-emerald-400/10 font-mono text-[9px] text-emerald-300">
                      {index + 1}
                    </span>
                    <span className="text-[11px] leading-5 text-slate-400">{item}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel p-5 lg:p-6">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-cyan-300" />
                <div className="section-title">分析原则</div>
              </div>
              <div className="mt-4 space-y-3">
                {[
                  { title: '分数由规则决定', desc: '确定性信号负责计分，模型只解释，不覆盖风险等级。' },
                  { title: '不抓取目标网页', desc: '网址分析只解析 URL 本身，避免 SSRF 和恶意脚本执行。' },
                  { title: '证据与结论分离', desc: '已验证事实、AI 推断和结果边界分别展示，避免混淆。' },
                  { title: '最小化数据留存', desc: '只保存完成分析所需的内容，并支持随时删除。' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-cyan-400/15 bg-cyan-400/[0.06] text-cyan-300">
                      <ShieldCheck size={12} />
                    </span>
                    <div>
                      <div className="text-xs font-medium text-slate-300">{item.title}</div>
                      <div className="mt-0.5 text-[10px] leading-5 text-slate-500">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
            <section className="panel p-5 lg:p-6">
              <div className="flex items-center gap-2">
                <Terminal size={16} className="text-slate-300" />
                <div className="section-title">可选增强配置</div>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                通过环境变量注入，不写入数据库、日志或 Git。未配置时，Sentinel 仍然完整可用。
              </p>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-white/5 bg-black/30 p-4 font-mono text-[10px] leading-6 text-slate-400">
                {envExample}
              </pre>
              <div className="mt-3 flex items-start gap-2 text-[10px] leading-5 text-slate-500">
                <KeyRound size={13} className="mt-0.5 shrink-0 text-amber-300/80" />
                密钥只从运行环境读取；界面不会显示、回传或记录任何密钥值。
              </div>
            </section>

            <section className="panel p-5 lg:p-6">
              <div className="flex items-center gap-2">
                <ServerCog size={16} className="text-slate-300" />
                <div className="section-title">运行信息</div>
              </div>
              <dl className="mt-4 space-y-2.5 text-xs">
                {[
                  ['产品', 'Sentinel AI'],
                  ['版本', 'MVP 0.1.0'],
                  ['后端', 'FastAPI + SQLite'],
                  ['前端', 'React + Vite'],
                  ['分析框架', '多 Agent 编排 + 确定性规则'],
                  ['部署形态', '本地优先，可容器化'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5 last:border-0 last:pb-0">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="text-right text-slate-300">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3 text-[10px] leading-5 text-cyan-100/60">
                这是参赛 MVP，不替代专业安全审计、法律意见或官方诈骗举报渠道。
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
