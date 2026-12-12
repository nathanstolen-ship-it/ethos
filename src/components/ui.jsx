import { useEffect } from 'react'
import { progressOf, statusOf, STATUS_LABEL, progressText, daysLeft } from '../lib/progress.js'
import { relDays } from '../lib/dates.js'

/* ---------- ícones (traço 2px, 24x24) ---------- */
const paths = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /></>,
  chart: <><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  back: <path d="M15 18l-6-6 6-6" />,
  close: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  check: <path d="M20 6 9 17l-5-5" />,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
  trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /></>,
  archive: <><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v12h14V8" /><path d="M10 12h4" /></>,
  flag: <><path d="M4 22V4" /><path d="M4 4h13l-2 4 2 4H4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
  upload: <><path d="M12 21V9" /><path d="m7 14 5-5 5 5" /><path d="M5 3h14" /></>,
  phone: <><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></>,
  more: <><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></>,
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>,
}

export function Icon({ name, size = 22, stroke = 2, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {paths[name]}
    </svg>
  )
}

/* ---------- anel de progresso ---------- */
export function Ring({ value, size = 56, stroke = 6, color = 'var(--accent)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .6s var(--ease)' }} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

export function StatusPill({ status }) {
  return <span className={`pill pill-${status}`}>{STATUS_LABEL[status]}</span>
}

/* ---------- card de meta ---------- */
export function GoalCard({ goal, onOpen }) {
  const p = progressOf(goal)
  const st = statusOf(goal)
  const dl = daysLeft(goal)
  return (
    <button className="goal-card" onClick={onOpen} style={{ '--c': goal.color }}>
      <Ring value={p} size={58} stroke={6} color={goal.color}>
        <span className="ring-emoji">{goal.emoji}</span>
      </Ring>
      <div className="goal-card-body">
        <div className="goal-card-title">{goal.title || 'Meta sem nome'}</div>
        <div className="goal-card-meta">{progressText(goal)}</div>
        <div className="goal-card-foot">
          <StatusPill status={st} />
          {st !== 'done' && st !== 'archived' && (
            <span className="muted small">{dl >= 0 ? `prazo ${relDays(dl)}` : `venceu ${relDays(dl)}`}</span>
          )}
        </div>
      </div>
      <div className="goal-card-pct">{Math.round(p * 100)}<small>%</small></div>
    </button>
  )
}

/* ---------- bottom sheet ---------- */
export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ---------- cabeçalho de tela ---------- */
export function TopBar({ title, onBack, right }) {
  return (
    <header className="topbar">
      {onBack ? (
        <button className="icon-btn" onClick={onBack} aria-label="Voltar"><Icon name="back" /></button>
      ) : <span className="icon-btn-ph" />}
      <div className="topbar-title">{title}</div>
      {right || <span className="icon-btn-ph" />}
    </header>
  )
}

/* ---------- tab bar ---------- */
export function TabBar({ tab, go }) {
  const items = [
    { id: 'home', label: 'Metas', icon: 'home', href: '#/' },
    { id: 'stats', label: 'Progresso', icon: 'chart', href: '#/progresso' },
    { id: 'settings', label: 'Ajustes', icon: 'gear', href: '#/ajustes' },
  ]
  return (
    <nav className="tabbar">
      {items.map((it) => (
        <a key={it.id} href={it.href} className={`tab ${tab === it.id ? 'on' : ''}`} onClick={(e) => { e.preventDefault(); go(it.href) }}>
          <Icon name={it.icon} size={22} />
          <span>{it.label}</span>
        </a>
      ))}
    </nav>
  )
}
