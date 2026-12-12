import { daysBetween, todayKey } from './dates.js'

const clamp = (x) => Math.max(0, Math.min(1, x))

export const sortedCheckins = (g) =>
  [...(g.checkins || [])].sort((a, b) => (a.date === b.date ? a.at - b.at : a.date < b.date ? -1 : 1))

/** Valor atual da meta, na unidade dela. */
export function currentValue(g) {
  if (g.type === 'numeric') {
    const list = sortedCheckins(g)
    return list.length ? list[list.length - 1].value : g.start
  }
  if (g.type === 'habit') return new Set((g.checkins || []).map((c) => c.date)).size
  return (g.milestones || []).filter((m) => m.done).length
}

/** Quantidade total que precisa ser atingida (para hábitos e checklists). */
export function totalTarget(g) {
  if (g.type === 'habit') {
    const days = Math.max(1, daysBetween(g.startDate, g.deadline) + 1)
    return Math.max(1, Math.round((days / 7) * (g.perWeek || 1)))
  }
  if (g.type === 'checklist') return (g.milestones || []).length
  return g.target
}

export function progressOf(g) {
  if (g.type === 'numeric') {
    const span = g.target - g.start
    if (span === 0) return 1
    return clamp((currentValue(g) - g.start) / span)
  }
  const total = totalTarget(g)
  if (!total) return 0
  return clamp(currentValue(g) / total)
}

/** Fração do tempo que já passou entre início e prazo. */
export function timeElapsed(g, today = todayKey()) {
  const total = daysBetween(g.startDate, g.deadline)
  if (total <= 0) return 1
  return clamp(daysBetween(g.startDate, today) / total)
}

export const daysLeft = (g, today = todayKey()) => daysBetween(today, g.deadline)

/**
 * done     — concluída
 * late     — prazo passou sem chegar lá
 * behind   — abaixo do ritmo necessário
 * ontrack  — no ritmo ou à frente
 * archived — guardada
 */
export function statusOf(g) {
  if (g.status === 'archived') return 'archived'
  const p = progressOf(g)
  if (g.status === 'done' || p >= 1) return 'done'
  if (daysLeft(g) < 0) return 'late'
  if (p + 0.08 < timeElapsed(g)) return 'behind'
  return 'ontrack'
}

export const STATUS_LABEL = {
  done: 'Concluída',
  late: 'Prazo vencido',
  behind: 'Abaixo do ritmo',
  ontrack: 'No ritmo',
  archived: 'Arquivada',
}

const fmtNum = (n) =>
  Number.isInteger(n) ? n.toLocaleString('pt-BR') : n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
export { fmtNum }

/** Texto curto "7 de 12 livros". */
export function progressText(g) {
  const cur = currentValue(g)
  if (g.type === 'numeric') return `${fmtNum(cur)} ${g.unit || ''}`.trim() + ` · meta ${fmtNum(g.target)}`
  if (g.type === 'habit') return `${cur} de ${totalTarget(g)} dias`
  return `${cur} de ${totalTarget(g)} etapas`
}

/** Quanto falta por semana para chegar no prazo (só numérica e hábito). */
export function paceNeeded(g) {
  const left = Math.max(1, daysLeft(g))
  const weeks = left / 7
  if (g.type === 'numeric') {
    const remaining = g.target - currentValue(g)
    if ((g.target >= g.start && remaining <= 0) || (g.target < g.start && remaining >= 0)) return null
    return { value: Math.abs(remaining) / Math.max(weeks, 1 / 7), unit: g.unit || '' }
  }
  if (g.type === 'habit') {
    const remaining = totalTarget(g) - currentValue(g)
    if (remaining <= 0) return null
    return { value: Math.min(7, remaining / Math.max(weeks, 1 / 7)), unit: 'dias' }
  }
  return null
}

/** Sentença SMART montada a partir dos campos. */
export function smartSentence(g) {
  const parts = []
  if (g.type === 'numeric') {
    parts.push(`Sair de ${fmtNum(g.start)} para ${fmtNum(g.target)} ${g.unit || ''}`.trim())
  } else if (g.type === 'habit') {
    parts.push(`Cumprir ${g.perWeek}x por semana`)
  } else {
    parts.push(`Concluir ${(g.milestones || []).length} etapas`)
  }
  return parts.join('') + (g.deadline ? ` até ${new Date(g.deadline + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}` : '')
}
