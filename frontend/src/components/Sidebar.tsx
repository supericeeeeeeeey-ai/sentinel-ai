import { NavLink } from 'react-router-dom'
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  History,
  LayoutDashboard,
  Link2,
  MessageSquareWarning,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'

const navigation = [
  { to: '/', label: '总览', icon: LayoutDashboard, end: true },
  { to: '/url', label: '网址安全', icon: Link2 },
  { to: '/text', label: '诈骗识别', icon: MessageSquareWarning },
  { to: '/knowledge', label: '安全知识', icon: BookOpen },
  { to: '/assessment', label: '安全体检', icon: ClipboardCheck },
  { to: '/training', label: '安全训练', icon: GraduationCap },
  { to: '/history', label: '历史记录', icon: History },
  { to: '/settings', label: '设置', icon: Settings },
]

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/5 bg-[#06101d]/95 px-3 py-5 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-3">
          <NavLink to="/" className="flex items-center gap-3" onClick={onClose}>
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 shadow-glow">
              <ShieldCheck size={22} />
            </span>
            <span>
              <span className="block font-mono text-[13px] font-semibold tracking-[0.22em] text-white">SENTINEL</span>
              <span className="block text-[11px] tracking-[0.28em] text-cyan-300/70">AI SECURITY</span>
            </span>
          </NavLink>
          <button className="rounded-lg p-2 text-slate-400 hover:bg-white/5 lg:hidden" onClick={onClose} aria-label="关闭菜单">
            <X size={18} />
          </button>
        </div>

        <div className="mt-8 px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">工作台</div>
        <nav className="mt-3 flex-1 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                    isActive
                      ? 'border border-cyan-400/20 bg-cyan-400/10 text-cyan-200'
                      : 'border border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`
                }
              >
                <Icon size={17} className="shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-4 rounded-2xl border border-white/5 bg-white/[0.03] p-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            本地分析引擎在线
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">隐私优先 · 不上传原始内容 · 检测记录可删除</p>
        </div>
        <div className="mt-3 px-3 pb-1 font-mono text-[10px] text-slate-600">SENTINEL AI · MVP 0.1.0</div>
      </aside>
    </>
  )
}
