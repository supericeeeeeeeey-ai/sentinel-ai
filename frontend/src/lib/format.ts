import type { RiskLevel, SecurityLevel } from './api'

export const riskLabel: Record<RiskLevel, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
  critical: '严重风险',
}

export const riskTone: Record<RiskLevel, string> = {
  low: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10',
  medium: 'text-amber-300 border-amber-400/30 bg-amber-400/10',
  high: 'text-orange-300 border-orange-400/30 bg-orange-400/10',
  critical: 'text-rose-300 border-rose-400/30 bg-rose-400/10',
}

export const riskBar: Record<RiskLevel, string> = {
  low: 'bg-emerald-400',
  medium: 'bg-amber-400',
  high: 'bg-orange-400',
  critical: 'bg-rose-400',
}

export const securityLabel: Record<SecurityLevel, string> = {
  excellent: '优秀',
  good: '良好',
  fair: '一般',
  poor: '需改进',
}

export const securityTone: Record<SecurityLevel, string> = {
  excellent: 'text-emerald-300',
  good: 'text-cyan-300',
  fair: 'text-amber-300',
  poor: 'text-rose-300',
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function truncate(value: string, max = 72): string {
  return value.length > max ? `${value.slice(0, max)}…` : value
}

export function displayInput(kind: 'url' | 'text', value: string): string {
  if (kind === 'url') return truncate(value, 64)
  return truncate(value.replace(/\s+/g, ' '), 64)
}
