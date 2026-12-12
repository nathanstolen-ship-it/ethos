import { useEffect, useState, useCallback } from 'react'
import { todayKey } from './dates.js'

const KEY = 'ethos-smart-v1'

export const uid = () => Math.random().toString(36).slice(2, 10)

export const COLORS = ['#3D5AFE', '#00A86B', '#FF6B35', '#E0447C', '#8B5CF6', '#0EA5E9', '#F2A900', '#14B8A6']
export const EMOJIS = ['🎯', '📚', '🏃', '💪', '🥗', '💰', '🧘', '✍️', '🎸', '🌱', '💼', '😴', '🚭', '💧', '🗣️', '🧠']

const empty = () => ({ goals: [], name: '' })

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    const p = JSON.parse(raw)
    return { ...empty(), ...p, goals: Array.isArray(p.goals) ? p.goals : [] }
  } catch {
    return empty()
  }
}

function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* armazenamento indisponível: segue só em memória */
  }
}

export function newGoal() {
  return {
    id: uid(),
    title: '',
    emoji: '🎯',
    color: COLORS[0],
    specific: '',
    type: 'numeric',
    unit: '',
    start: 0,
    target: 10,
    perWeek: 3,
    achievable: '',
    relevant: '',
    startDate: todayKey(),
    deadline: '',
    milestones: [],
    checkins: [],
    status: 'active',
    createdAt: Date.now(),
  }
}

export function useStore() {
  const [state, setState] = useState(load)

  useEffect(() => save(state), [state])

  const update = useCallback((fn) => setState((s) => fn(s)), [])

  const api = {
    state,
    setName: (name) => update((s) => ({ ...s, name })),
    upsertGoal: (goal) =>
      update((s) => {
        const exists = s.goals.some((g) => g.id === goal.id)
        return { ...s, goals: exists ? s.goals.map((g) => (g.id === goal.id ? goal : g)) : [goal, ...s.goals] }
      }),
    patchGoal: (id, patch) =>
      update((s) => ({
        ...s,
        goals: s.goals.map((g) => (g.id === id ? { ...g, ...(typeof patch === 'function' ? patch(g) : patch) } : g)),
      })),
    removeGoal: (id) => update((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
    replaceAll: (data) => update(() => ({ ...empty(), ...data, goals: Array.isArray(data.goals) ? data.goals : [] })),
    reset: () => update(() => empty()),
  }
  return api
}

export function exportJSON(state) {
  const blob = new Blob([JSON.stringify({ app: 'ethos-smart', version: 1, ...state }, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ethos-metas-${todayKey()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
