import { addDays, daysBetween, keyOf, parseKey, todayKey, fmtShort } from '../lib/dates.js'
import { sortedCheckins, fmtNum } from '../lib/progress.js'

/**
 * Evolução de uma meta numérica: linha real (pontos dos registros)
 * contra a linha ideal (início → alvo no prazo).
 */
export function EvolutionChart({ goal }) {
  const W = 320, H = 150, P = { l: 8, r: 8, t: 14, b: 22 }
  const list = sortedCheckins(goal)
  const start = goal.startDate
  const end = goal.deadline
  const span = Math.max(1, daysBetween(start, end))

  const pts = [{ date: start, value: goal.start }, ...list]
  const values = [goal.start, goal.target, ...list.map((c) => c.value)]
  let min = Math.min(...values), max = Math.max(...values)
  if (min === max) { min -= 1; max += 1 }
  const pad = (max - min) * 0.12
  min -= pad; max += pad

  const x = (d) => P.l + (Math.max(0, Math.min(span, daysBetween(start, d))) / span) * (W - P.l - P.r)
  const y = (v) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b)

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  const area = `${line} L${x(last.date).toFixed(1)},${H - P.b} L${x(start).toFixed(1)},${H - P.b} Z`
  const today = todayKey()
  const tx = x(today)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img"
      aria-label={`Evolução: de ${fmtNum(goal.start)} para ${fmtNum(last.value)}, meta ${fmtNum(goal.target)}`}>
      <defs>
        <linearGradient id={`g-${goal.id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={goal.color} stopOpacity=".22" />
          <stop offset="1" stopColor={goal.color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} stroke="var(--line)" />
      <line x1={x(start)} y1={y(goal.start)} x2={x(end)} y2={y(goal.target)} stroke="var(--text-3)"
        strokeDasharray="4 4" strokeWidth="1.5" />
      {daysBetween(start, today) >= 0 && daysBetween(today, end) >= 0 && (
        <line x1={tx} x2={tx} y1={P.t - 6} y2={H - P.b} stroke="var(--line)" strokeDasharray="2 3" />
      )}
      <path d={area} fill={`url(#g-${goal.id})`} />
      <path d={line} fill="none" stroke={goal.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={x(p.date)} cy={y(p.value)} r={i === pts.length - 1 ? 4.5 : 3}
          fill={i === pts.length - 1 ? goal.color : 'var(--surface)'} stroke={goal.color} strokeWidth="2" />
      ))}
      <circle cx={x(end)} cy={y(goal.target)} r="4" fill="var(--surface)" stroke="var(--text-3)" strokeWidth="1.5" />
      <text x={P.l} y={H - 6} className="chart-lbl">{fmtShort(start)}</text>
      <text x={W - P.r} y={H - 6} className="chart-lbl" textAnchor="end">{fmtShort(end)}</text>
    </svg>
  )
}

/** Últimas N semanas de hábito: grade de dias marcados. */
export function HabitGrid({ goal, weeks = 12 }) {
  const done = new Set((goal.checkins || []).map((c) => c.date))
  const today = new Date()
  const startDay = addDays(today, -(weeks - 1) * 7 - ((today.getDay() + 6) % 7))
  const cells = []
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(startDay, i)
    const k = keyOf(d)
    const future = d > today
    const before = k < goal.startDate
    cells.push({ k, on: done.has(k), future, before })
  }
  return (
    <div className="hgrid" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
      {cells.map((c) => (
        <span key={c.k} title={c.k}
          className={`hcell ${c.on ? 'on' : ''} ${c.future || c.before ? 'off' : ''}`}
          style={c.on ? { background: goal.color } : undefined} />
      ))}
    </div>
  )
}

/** Mapa de atividade geral: quantos registros por dia, em todas as metas. */
export function ActivityMap({ goals, weeks = 18 }) {
  const counts = {}
  goals.forEach((g) => (g.checkins || []).forEach((c) => { counts[c.date] = (counts[c.date] || 0) + 1 }))
  const today = new Date()
  const dow = (today.getDay() + 6) % 7
  const first = addDays(today, -(weeks - 1) * 7 - dow)
  const cells = []
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(first, i)
    const k = keyOf(d)
    const n = counts[k] || 0
    cells.push({ k, n, future: d > today })
  }
  const lvl = (n) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : 3)
  return (
    <div className="amap" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
      {cells.map((c) => (
        <span key={c.k} title={`${parseKey(c.k).toLocaleDateString('pt-BR')}: ${c.n} registro(s)`}
          className={`acell l${lvl(c.n)} ${c.future ? 'off' : ''}`} />
      ))}
    </div>
  )
}
