import { Menu, ShieldCheck } from 'lucide-react'
import { useLocation } from 'react-router-dom'

const titles: Record<string, string> = {
  '/': '安全总览',
  '/url': '网址安全检测',
  '/text': '诈骗信息识别',
  '/knowledge': 'AI 安全知识助手',
  '/assessment': '个人安全体检',
  '/training': '安全知识训练',
  '/history': '历史分析记录',
  '/settings': '设置与隐私',
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const location = useLocation()
  const title = titles[location.pathname] ?? 'Sentinel AI'

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-[#050b14]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-3 px-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button className="rounded-lg p-2 text-slate-300 hover:bg-white/5 lg:hidden" onClick={onMenu} aria-label="打开菜单">
            <Menu size={19} />
          </button>
          <div className="truncate">
            <div className="text-[10px] uppercase tracking-[0.28em] text-slate-500">Sentinel workspace</div>
            <div className="truncate text-sm font-medium text-slate-100">{title}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] text-emerald-300 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            防御性分析模式
          </span>
          <span className="grid h-9 w-9 place-items-center rounded-full border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
            <ShieldCheck size={16} />
          </span>
        </div>
      </div>
    </header>
  )
}
