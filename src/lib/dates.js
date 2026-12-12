const pad = (n) => String(n).padStart(2, '0')

export const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayKey = () => keyOf(new Date())

export const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** Dias inteiros entre duas chaves (b - a). */
export const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000)

export const fmtShort = (k) =>
  parseKey(k).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

export const fmtFull = (k) =>
  parseKey(k).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

export const fmtToday = () =>
  new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

export const greeting = () => {
  const h = new Date().getHours()
  if (h < 5) return 'Boa noite'
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

export const relDays = (n) => {
  if (n === 0) return 'hoje'
  if (n === 1) return 'amanhã'
  if (n === -1) return 'ontem'
  if (n > 0) return `em ${n} dias`
  return `há ${-n} dias`
}
