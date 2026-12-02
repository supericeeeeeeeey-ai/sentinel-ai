import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, Bot, CornerDownLeft, Loader2, Quote, Send, ShieldCheck, Sparkles, User } from 'lucide-react'
import { api, type KnowledgeAnswer } from '../lib/api'
import { PageHeader } from '../components/PageHeader'

type Message =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; text?: string; answer?: KnowledgeAnswer; error?: boolean }

const starters = [
  '如何判断一条短信是不是诈骗？',
  '我的密码应该怎么管理？',
  '遇到账号被盗应该怎么处理？',
  '连接公共 Wi-Fi 时要注意什么？',
]

const coverage = ['网址安全', '诈骗识别', '账户安全', '密码管理', '隐私保护', '应急处置', '校园安全']

export function KnowledgePage() {
  const [searchParams] = useSearchParams()
  const initialQuestion = searchParams.get('q') ?? ''
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      text: '你好，我是 Sentinel 安全知识助手。你可以问我常见的诈骗手法、账号防护、密码管理或隐私设置。我会先检索本地安全知识库，再把引用来源一起给你。',
    },
  ])
  const [input, setInput] = useState(initialQuestion)
  const [suggestions, setSuggestions] = useState<string[]>(starters)
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.getSuggestions().then((data) => {
      if (data.suggestions.length) setSuggestions(data.suggestions)
    }).catch(() => undefined)
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  const ask = async (raw: string) => {
    const question = raw.trim()
    if (!question || loading) return
    const userMessage: Message = { id: Date.now(), role: 'user', text: question }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)
    try {
      const answer = await api.askKnowledge(question)
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', answer }])
    } catch (err) {
      setMessages((prev) => [...prev, { id: Date.now() + 2, role: 'assistant', text: (err as Error).message, error: true }])
    } finally {
      setLoading(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void ask(input)
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Knowledge Assistant · Retrieval With Citations"
        title="问一个问题，拿到有依据的答案。"
        description="Sentinel 先检索本地原创安全知识库，再生成回答并附上引用。它不会编造不存在的来源。"
      >
        <span className="chip border-violet-400/20 bg-violet-400/10 text-violet-200">
          <Quote size={12} /> 引用可追溯
        </span>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="panel flex min-h-[620px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-violet-400/20 bg-violet-400/10 text-violet-300">
                <Bot size={16} />
              </span>
              <div>
                <div className="text-xs font-medium text-slate-200">Sentinel 安全助手</div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 本地知识库在线
                </div>
              </div>
            </div>
            <span className="chip">检索增强</span>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 lg:px-6">
            {messages.map((message) => {
              if (message.role === 'user') {
                return (
                  <div key={message.id} className="flex justify-end gap-2.5">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-md border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-xs leading-6 text-cyan-50">
                      {message.text}
                    </div>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300">
                      <User size={14} />
                    </span>
                  </div>
                )
              }

              return (
                <div key={message.id} className="flex gap-2.5">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${message.error ? 'border-rose-400/20 bg-rose-400/10 text-rose-300' : 'border-violet-400/20 bg-violet-400/10 text-violet-300'}`}>
                    <Bot size={14} />
                  </span>
                  <div className="min-w-0 max-w-[88%]">
                    <div className="rounded-2xl rounded-tl-md border border-white/5 bg-white/[0.03] px-4 py-3">
                      <div className={`whitespace-pre-wrap text-xs leading-6 ${message.error ? 'text-rose-200' : 'text-slate-300'}`}>
                        {message.answer?.answer ?? message.text}
                      </div>

                      {message.answer && message.answer.citations.length > 0 && (
                        <div className="mt-3 border-t border-white/5 pt-3">
                          <div className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">
                            <Quote size={11} /> 引用来源
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {message.answer.citations.map((citation) => (
                              <div key={citation.id} className="rounded-lg border border-white/5 bg-black/20 p-2.5">
                                <div className="text-[11px] font-medium text-slate-300">{citation.title}</div>
                                <div className="mt-1 text-[9px] text-slate-500">{citation.category} · {citation.source}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {message.answer?.limitations && message.answer.limitations.length > 0 && (
                        <div className="mt-3 rounded-lg border border-amber-400/10 bg-amber-400/[0.04] px-2.5 py-2 text-[10px] leading-5 text-amber-100/60">
                          {message.answer.limitations.join(' ')}
                        </div>
                      )}
                    </div>
                    {message.answer && (
                      <div className="mt-1.5 pl-1 text-[9px] text-slate-600">
                        {message.answer.ai_mode === 'llm+rag' || message.answer.ai_mode === 'llm' ? 'AI 润色 + 知识库引用' : '本地检索 + 模板化解释'}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}

            {loading && (
              <div className="flex gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-violet-400/20 bg-violet-400/10 text-violet-300">
                  <Bot size={14} />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-white/5 bg-white/[0.03] px-4 py-3 text-xs text-slate-400">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-violet-400/30 border-t-violet-300" />
                  正在检索知识库…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-white/5 p-4">
            <form onSubmit={submit} className="flex gap-2">
              <input
                className="input h-11 flex-1"
                placeholder="例如：收到“账户冻结”短信应该怎么办？"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                disabled={loading}
              />
              <button className="btn btn-primary h-11 px-4" type="submit" disabled={loading || !input.trim()}>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                发送
              </button>
            </form>
            <div className="mt-2 flex items-center justify-between text-[9px] text-slate-600">
              <span>答案仅供安全科普，紧急情况请联系官方机构。</span>
              <span className="hidden items-center gap-1 sm:flex"><CornerDownLeft size={10} /> 回车发送</span>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-cyan-300" />
              <div className="text-sm font-medium text-slate-100">试试这样问</div>
            </div>
            <div className="mt-3 space-y-2">
              {suggestions.map((item) => (
                <button
                  key={item}
                  className="w-full rounded-xl border border-white/5 bg-white/[0.02] p-3 text-left text-[11px] leading-5 text-slate-400 transition hover:border-violet-400/25 hover:bg-violet-400/[0.05] hover:text-slate-200"
                  onClick={() => void ask(item)}
                  disabled={loading}
                >
                  {item}
                </button>
              ))}
            </div>
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <BookOpen size={14} className="text-violet-300" />
              <div className="text-sm font-medium text-slate-100">知识库覆盖</div>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              10 篇原创安全知识，覆盖日常高频风险场景。回答只使用检索到的条目，并标注来源。
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {coverage.map((item) => <span key={item} className="chip">{item}</span>)}
            </div>
          </section>

          <section className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-200">
              <ShieldCheck size={14} /> 隐私说明
            </div>
            <p className="mt-2 text-[10px] leading-5 text-emerald-100/50">
              问题只在本地后端处理；若配置外部大模型，仅发送问题与检索片段，不发送账号凭据。
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
