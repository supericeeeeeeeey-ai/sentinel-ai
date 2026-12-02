import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  GraduationCap,
  Loader2,
  RotateCcw,
  Trophy,
  X,
  XCircle,
} from 'lucide-react'
import {
  api,
  type TrainingCase,
  type TrainingProgress,
  type TrainingSubmitResponse,
} from '../lib/api'
import { ErrorBanner } from '../components/ErrorBanner'
import { LoadingState } from '../components/LoadingState'
import { PageHeader } from '../components/PageHeader'

export function TrainingPage() {
  const [cases, setCases] = useState<TrainingCase[]>([])
  const [progress, setProgress] = useState<TrainingProgress | null>(null)
  const [activeId, setActiveId] = useState('')
  const [selected, setSelected] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<Record<string, TrainingSubmitResponse>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([api.getTrainingCases(), api.getTrainingProgress()])
      .then(([caseData, progressData]) => {
        if (!active) return
        setCases(caseData.cases)
        setProgress(progressData)
        setActiveId(caseData.cases[0]?.id ?? '')
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const activeCase = cases.find((item) => item.id === activeId) ?? null
  const activeFeedback = activeCase ? feedback[activeCase.id] : undefined
  const selectedOption = activeCase ? selected[activeCase.id] : undefined
  const activeIndex = cases.findIndex((item) => item.id === activeId)
  const completedBefore = activeCase ? Boolean(progress?.completed_case_ids.includes(activeCase.id)) : false

  const submit = async () => {
    if (!activeCase || !selectedOption || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const data = await api.submitTraining(activeCase.id, selectedOption)
      setFeedback((prev) => ({ ...prev, [activeCase.id]: data }))
      setProgress(data.progress)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const retry = () => {
    if (!activeCase) return
    setFeedback((prev) => {
      const next = { ...prev }
      delete next[activeCase.id]
      return next
    })
    setSelected((prev) => ({ ...prev, [activeCase.id]: '' }))
  }

  const nextCase = () => {
    if (activeIndex < 0) return
    const next = cases[activeIndex + 1]
    if (next) setActiveId(next.id)
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Security Training · Scenario Practice"
        title="在安全的场景里，先练一次判断。"
        description="5 个高频案例，覆盖冒充客服、刷单、冒充熟人、账号交易与投资诈骗。每题都有即时解释。"
      >
        <span className="chip border-rose-400/20 bg-rose-400/10 text-rose-200">
          <Trophy size={12} /> 案例式学习
        </span>
      </PageHeader>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
      {loading && <LoadingState label="正在加载训练案例…" />}

      {!loading && (
        <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="space-y-4">
            <section className="panel p-5">
              <div className="flex items-center justify-between">
                <div className="section-title">学习进度</div>
                <span className="font-mono text-xs text-cyan-300">{progress?.completion_percent ?? 0}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-500"
                  style={{ width: `${progress?.completion_percent ?? 0}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-white/5 bg-white/[0.02] px-2 py-2">
                  <div className="font-mono text-sm text-slate-200">{progress?.completed_cases ?? 0}/{progress?.total_cases ?? cases.length}</div>
                  <div className="mt-0.5 text-[9px] text-slate-500">通关</div>
                </div>
                <div className="rounded-lg border border-white/5 bg-white/[0.02] px-2 py-2">
                  <div className="font-mono text-sm text-slate-200">{progress?.total_attempts ?? 0}</div>
                  <div className="mt-0.5 text-[9px] text-slate-500">总尝试</div>
                </div>
                <div className="rounded-lg border border-white/5 bg-white/[0.02] px-2 py-2">
                  <div className="font-mono text-sm text-slate-200">{progress?.correct_attempts ?? 0}</div>
                  <div className="mt-0.5 text-[9px] text-slate-500">答对</div>
                </div>
              </div>
            </section>

            <section className="panel p-3">
              <div className="px-2 pb-2 pt-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">案例列表</div>
              <div className="space-y-1.5">
                {cases.map((item, index) => {
                  const done = feedback[item.id]?.correct ?? Boolean(progress?.completed_case_ids.includes(item.id))
                  const tried = Boolean(feedback[item.id])
                  const active = item.id === activeId
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveId(item.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-rose-400/25 bg-rose-400/[0.06]'
                          : 'border-transparent hover:bg-white/[0.03]'
                      }`}
                    >
                      <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[9px] ${
                        done
                          ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                          : tried
                            ? 'border-rose-400/30 bg-rose-400/10 text-rose-300'
                            : active
                              ? 'border-rose-400/30 text-rose-300'
                              : 'border-white/10 text-slate-600'
                      }`}>
                        {done ? <Check size={12} /> : index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs text-slate-200">{item.title}</span>
                        <span className="mt-1 flex items-center gap-1.5 text-[9px] text-slate-500">
                          <span>{item.category}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-600" />
                          <span>{item.difficulty}</span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          </aside>

          {activeCase && (
            <section className="panel p-6 lg:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip border-rose-400/20 bg-rose-400/10 text-rose-200">{activeCase.category}</span>
                  <span className="chip">{activeCase.difficulty}</span>
                  <span className="text-[10px] text-slate-600">案例 {activeIndex + 1} / {cases.length}</span>
                </div>
                {(activeFeedback?.correct || completedBefore) && (
                  <span className="chip border-emerald-400/20 bg-emerald-400/10 text-emerald-200">
                    <CheckCircle2 size={11} /> {activeFeedback?.correct ? '本次已通关' : '历史已通关'}
                  </span>
                )}
              </div>

              <h2 className="mt-5 text-xl font-semibold text-white">{activeCase.title}</h2>
              <div className="mt-4 rounded-xl border border-white/5 bg-black/20 p-4 text-xs leading-7 text-slate-300">
                {activeCase.scenario}
              </div>

              <div className="mt-6 text-sm font-medium text-slate-100">{activeCase.question}</div>
              <div className="mt-3 space-y-2.5">
                {activeCase.options.map((option, index) => {
                  const chosen = selectedOption === option.id
                  const isCorrect = activeFeedback?.correct_option_id === option.id
                  const isWrongChoice = Boolean(activeFeedback && chosen && !activeFeedback.correct)
                  let tone = 'border-white/5 bg-white/[0.02] text-slate-400 hover:border-white/15 hover:bg-white/[0.04]'
                  if (activeFeedback) {
                    if (isCorrect) tone = 'border-emerald-400/35 bg-emerald-400/[0.08] text-emerald-100'
                    else if (isWrongChoice) tone = 'border-rose-400/35 bg-rose-400/[0.08] text-rose-100'
                    else tone = 'border-white/5 bg-white/[0.015] text-slate-500'
                  } else if (chosen) {
                    tone = 'border-cyan-400/35 bg-cyan-400/[0.08] text-slate-100'
                  }
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={Boolean(activeFeedback) || submitting}
                      onClick={() => setSelected((prev) => ({ ...prev, [activeCase.id]: option.id }))}
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition disabled:cursor-default ${tone}`}
                    >
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border font-mono text-[10px] ${
                        isCorrect
                          ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                          : isWrongChoice
                            ? 'border-rose-400/40 bg-rose-400/15 text-rose-300'
                            : 'border-white/10 bg-white/5 text-slate-500'
                      }`}>
                        {isCorrect ? <Check size={12} /> : isWrongChoice ? <X size={12} /> : String.fromCharCode(65 + index)}
                      </span>
                      <span className="text-xs leading-6">{option.label}</span>
                    </button>
                  )
                })}
              </div>

              {activeFeedback && (
                <div className={`mt-5 rounded-xl border p-4 ${
                  activeFeedback.correct
                    ? 'border-emerald-400/20 bg-emerald-400/[0.05]'
                    : 'border-rose-400/20 bg-rose-400/[0.05]'
                }`}>
                  <div className={`flex items-center gap-2 text-sm font-medium ${activeFeedback.correct ? 'text-emerald-200' : 'text-rose-200'}`}>
                    {activeFeedback.correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    {activeFeedback.correct ? '判断正确' : '这次判断有风险'}
                    <span className="font-mono text-[10px] opacity-60">+{activeFeedback.score} 分</span>
                  </div>
                  <p className="mt-2 text-xs leading-6 text-slate-300">{activeFeedback.explanation}</p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="text-[10px] text-slate-500">答题结果会影响学习进度，但不会公开或上传。</div>
                <div className="flex gap-2">
                  {activeFeedback && !activeFeedback.correct && (
                    <button className="btn btn-ghost" onClick={retry}>
                      <RotateCcw size={15} /> 再试一次
                    </button>
                  )}
                  {activeFeedback?.correct && activeIndex < cases.length - 1 && (
                    <button className="btn btn-primary" onClick={nextCase}>
                      下一个案例 <ArrowRight size={15} />
                    </button>
                  )}
                  {!activeFeedback && (
                    <button className="btn btn-primary" onClick={() => void submit()} disabled={!selectedOption || submitting}>
                      {submitting ? <Loader2 size={16} className="animate-spin" /> : <GraduationCap size={16} />}
                      {submitting ? '正在判题…' : '提交答案'}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
