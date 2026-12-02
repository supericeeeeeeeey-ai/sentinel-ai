import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { api, type AssessmentQuestion, type AssessmentResult } from '../lib/api'
import { formatDate, securityLabel, securityTone } from '../lib/format'
import { ErrorBanner } from '../components/ErrorBanner'
import { LoadingState } from '../components/LoadingState'
import { PageHeader } from '../components/PageHeader'
import { ScoreRing } from '../components/ScoreRing'

const dimensionHints: Record<string, string> = {
  账户安全: '多因素认证、异常登录与绑定信息',
  密码管理: '密码强度、复用情况与保存方式',
  网络使用: '公共 Wi-Fi、链接访问与下载习惯',
  隐私保护: 'App 权限、社交暴露与位置信息',
  风险认知: '对转账、验证码和远程控制的判断',
}

function scoreBarColor(score: number) {
  if (score >= 75) return 'bg-emerald-400'
  if (score >= 50) return 'bg-amber-400'
  return 'bg-rose-400'
}

export function AssessmentPage() {
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro')
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<AssessmentResult | null>(null)
  const [latest, setLatest] = useState<AssessmentResult | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([api.getAssessmentQuestions(), api.getLatestAssessment()])
      .then(([questionData, latestData]) => {
        if (!active) return
        setQuestions(questionData.questions)
        setCategories(questionData.categories)
        setLatest(latestData)
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const start = () => {
    setStep(0)
    setAnswers({})
    setResult(null)
    setError('')
    setPhase('quiz')
  }

  const current = questions[step]
  const answeredCount = questions.filter((question) => Boolean(answers[question.id])).length
  const isLast = step === questions.length - 1

  const submit = async () => {
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const payload = questions.map((question) => ({
        question_id: question.id,
        option_id: answers[question.id],
      }))
      const data = await api.submitAssessment(payload)
      setResult(data)
      setLatest(data)
      setPhase('result')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Security Checkup · Five Dimensions"
        title="给日常安全习惯做一次体检。"
        description="10 道题，覆盖账户、密码、网络、隐私和风险认知。结果只保存在本机，可用于观察自己的改进。"
      >
        <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">
          <Clock3 size={12} /> 约 3 分钟
        </span>
      </PageHeader>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
      {loading && <LoadingState label="正在加载体检题目…" />}

      {!loading && phase === 'intro' && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="panel relative overflow-hidden p-6 lg:p-8">
            <div className="pointer-events-none absolute inset-0 grid-surface opacity-50" />
            <div className="relative">
              <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">
                <Sparkles size={12} /> 5 个维度 · 10 道题
              </span>
              <h2 className="mt-5 max-w-xl text-2xl font-semibold leading-tight text-white lg:text-3xl">
                先了解现状，再决定先补哪一块。
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
                没有标准答案，也不必一次做到完美。请按真实习惯作答，结果会给出分维度得分和可执行的改进建议。
              </p>

              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {categories.map((category) => (
                  <div key={category} className="rounded-xl border border-white/5 bg-white/[0.02] p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-emerald-400/10 text-emerald-300">
                        <ShieldCheck size={13} />
                      </span>
                      <span className="text-xs font-medium text-slate-200">{category}</span>
                    </div>
                    <div className="mt-1.5 pl-8 text-[10px] leading-5 text-slate-500">
                      {dimensionHints[category] ?? '日常安全习惯'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button className="btn btn-primary" onClick={start}>
                  <ClipboardCheck size={16} /> 开始安全体检
                </button>
                {latest && (
                  <button
                    className="btn btn-ghost"
                    onClick={() => { setResult(latest); setPhase('result') }}
                  >
                    查看上次结果
                  </button>
                )}
              </div>
              <p className="mt-4 text-[10px] text-slate-500">
                作答内容保存在本机 SQLite；不包含姓名、手机号等身份信息。
              </p>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="panel p-5">
              <div className="section-title">最近一次体检</div>
              {latest ? (
                <div className="mt-4 flex flex-col items-center">
                  <ScoreRing score={latest.overall_score} label="安全得分" caption="满分 100" size={140} />
                  <div className={`mt-2 text-sm font-medium ${securityTone[latest.level]}`}>{securityLabel[latest.level]}</div>
                  <div className="mt-1 text-[10px] text-slate-500">{formatDate(latest.created_at)}</div>
                </div>
              ) : (
                <p className="mt-3 text-xs leading-6 text-slate-500">还没有体检记录。完成后这里会保留最近一次结果。</p>
              )}
            </section>
            <section className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-cyan-200">
                <CheckCircle2 size={14} /> 评分说明
              </div>
              <p className="mt-2 text-[10px] leading-5 text-cyan-100/60">
                每个维度按选项分值换算为 0–100 分，总分为五个维度的平均值。分数用于自我比较，不代表专业安全审计。
              </p>
            </section>
          </aside>
        </div>
      )}

      {!loading && phase === 'quiz' && current && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <section className="panel p-6 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Question {step + 1} / {questions.length}</div>
              <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">{current.category}</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                style={{ width: `${((step + 1) / questions.length) * 100}%` }}
              />
            </div>

            <h2 className="mt-8 text-lg font-medium leading-8 text-white lg:text-xl">{current.text}</h2>
            <div className="mt-6 space-y-2.5">
              {current.options.map((option, index) => {
                const selected = answers[current.id] === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: option.id }))}
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                      selected
                        ? 'border-emerald-400/35 bg-emerald-400/[0.08] text-slate-100'
                        : 'border-white/5 bg-white/[0.02] text-slate-400 hover:border-white/15 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border font-mono text-[10px] ${
                      selected ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300' : 'border-white/10 bg-white/5 text-slate-500'
                    }`}>
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-xs leading-6">{option.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                className="btn btn-ghost"
                onClick={() => setStep((value) => Math.max(0, value - 1))}
                disabled={step === 0 || submitting}
              >
                <ArrowLeft size={15} /> 上一题
              </button>
              {isLast ? (
                <button
                  className="btn btn-primary"
                  onClick={() => void submit()}
                  disabled={!answers[current.id] || submitting || answeredCount < questions.length}
                >
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {submitting ? '正在生成报告…' : '提交并查看结果'}
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={() => setStep((value) => Math.min(questions.length - 1, value + 1))}
                  disabled={!answers[current.id]}
                >
                  下一题 <ArrowRight size={15} />
                </button>
              )}
            </div>
          </section>

          <aside className="panel p-5">
            <div className="section-title">作答进度</div>
            <div className="mt-2 text-xs text-slate-500">已完成 {answeredCount} / {questions.length}</div>
            <div className="mt-4 space-y-2.5">
              {questions.map((question, index) => {
                const done = Boolean(answers[question.id])
                return (
                  <button
                    key={question.id}
                    className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                      index === step
                        ? 'border-emerald-400/25 bg-emerald-400/[0.06]'
                        : 'border-transparent hover:bg-white/[0.03]'
                    }`}
                    onClick={() => setStep(index)}
                  >
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[9px] ${
                      done
                        ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                        : index === step
                          ? 'border-emerald-400/30 text-emerald-300'
                          : 'border-white/10 text-slate-600'
                    }`}>
                      {done ? '✓' : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] text-slate-400">{question.category}</span>
                      <span className="block truncate text-[9px] text-slate-600">第 {index + 1} 题</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </aside>
        </div>
      )}

      {!loading && phase === 'result' && result && (
        <div className="space-y-4">
          <section className="panel relative overflow-hidden p-6 lg:p-8">
            <div className="pointer-events-none absolute inset-0 grid-surface opacity-50" />
            <div className="relative grid gap-8 lg:grid-cols-[auto_1fr] lg:items-center">
              <div className="flex flex-col items-center">
                <ScoreRing score={result.overall_score} label="安全得分" caption="满分 100" size={170} />
                <div className={`mt-2 text-sm font-medium ${securityTone[result.level]}`}>{securityLabel[result.level]}</div>
              </div>
              <div>
                <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">
                  <CheckCircle2 size={12} /> 体检完成 · 结果已保存
                </span>
                <h2 className="mt-4 text-2xl font-semibold text-white">你的安全习惯画像</h2>
                <p className="mt-2 max-w-xl text-sm leading-7 text-slate-400">
                  总分是五个维度的平均值。优先改善得分最低的维度，通常能带来最大的整体提升。
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn btn-ghost" onClick={start}>
                    <RotateCcw size={15} /> 重新体检
                  </button>
                  <Link className="btn btn-ghost" to="/">
                    返回总览 <ArrowRight size={15} />
                  </Link>
                </div>
                {result.created_at && <div className="mt-3 text-[10px] text-slate-500">完成时间：{formatDate(result.created_at)}</div>}
              </div>
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <section className="panel p-5">
              <div className="section-title">分维度得分</div>
              <div className="mt-5 space-y-4">
                {Object.entries(result.category_scores).map(([category, score]) => (
                  <div key={category}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-slate-300">{category}</span>
                      <span className={`font-mono ${score >= 75 ? 'text-emerald-300' : score >= 50 ? 'text-amber-300' : 'text-rose-300'}`}>{score}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/5">
                      <div className={`h-full rounded-full ${scoreBarColor(score)} transition-all duration-700`} style={{ width: `${Math.max(4, score)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel p-5">
              <div className="section-title">优先改进建议</div>
              <ol className="mt-4 space-y-2.5">
                {result.recommendations.map((item, index) => (
                  <li key={index} className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs leading-5 text-slate-300">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-emerald-400/10 font-mono text-[10px] text-emerald-300">
                      {index + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
