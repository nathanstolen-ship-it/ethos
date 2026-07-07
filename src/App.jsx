import { useState, useEffect, useMemo, useRef } from 'react'
import { COURSE, TYPE_LABEL } from './course.js'

/* ------------------------------------------------------------------ *
 *  ETHOS — projeto pessoal de mudanca de comportamento
 *  Metodo: Yale "Health Behavior Change" + Medicina do Estilo de Vida
 * ------------------------------------------------------------------ */

const STORAGE_KEY = 'ethos-v1'

/* ---------- datas ---------- */
const pad = (n) => String(n).padStart(2, '0')
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const todayKey = () => keyOf(new Date())
const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
const fmtLong = (d) =>
  d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

const uid = () => Math.random().toString(36).slice(2, 9)

/* ---------- estado inicial ---------- */
const defaultState = () => ({
  project: { behavior: '', goal: '', why: '', barriers: '', startDate: todayKey() },
  strategies: { prompting: '', stimulusControl: '', defaults: '', reward: '' },
  actions: [],
  logs: {},
  reviews: [],
  course: { done: {}, notes: {} },
})

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    const base = defaultState()
    return {
      project: { ...base.project, ...(parsed.project || {}) },
      strategies: { ...base.strategies, ...(parsed.strategies || {}) },
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      course: {
        done: parsed.course && parsed.course.done && typeof parsed.course.done === 'object' ? parsed.course.done : {},
        notes: parsed.course && parsed.course.notes && typeof parsed.course.notes === 'object' ? parsed.course.notes : {},
      },
    }
  } catch {
    return defaultState()
  }
}

/* ---------- adesao ---------- */
function dayFraction(state, k) {
  const active = state.actions
  if (active.length === 0) return 0
  const log = state.logs[k]
  if (!log || !Array.isArray(log.done)) return 0
  const doneCount = active.filter((a) => log.done.includes(a.id)).length
  return doneCount / active.length
}

function currentStreak(state) {
  if (state.actions.length === 0) return 0
  let count = 0
  let d = new Date()
  if (dayFraction(state, keyOf(d)) < 1) d = addDays(d, -1) // dia corrente ainda em curso nao penaliza
  while (dayFraction(state, keyOf(d)) >= 1) {
    count++
    d = addDays(d, -1)
  }
  return count
}

function bestStreak(state) {
  if (state.actions.length === 0) return 0
  const start = parseKey(state.project.startDate || todayKey())
  const end = new Date()
  let best = 0, run = 0
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    if (dayFraction(state, keyOf(d)) >= 1) { run++; best = Math.max(best, run) }
    else run = 0
  }
  return best
}

/* ------------------------------------------------------------------ */

export default function App() {
  const [state, setState] = useState(load)
  const [tab, setTab] = useState('hoje')

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  }, [state])

  const tabs = [
    ['hoje', 'Hoje'],
    ['curso', 'O Curso'],
    ['projeto', 'O Projeto'],
    ['estrategias', 'Estratégias'],
    ['percurso', 'Percurso'],
    ['revisao', 'Revisão'],
  ]

  return (
    <div className="wrap">
      <header className="masthead">
        <div className="brand">
          <h1>ETHOS</h1>
          <span className="greek">ἦθος</span>
        </div>
        <p className="tagline">
          O caráter se forja pela repetição do ato. Um projeto pessoal de mudança de
          comportamento — do método à prática diária.
        </p>
        <nav className="tabs">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              className={tab === id ? 'active' : ''}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'hoje' && <Hoje state={state} setState={setState} goTo={setTab} />}
      {tab === 'curso' && <Curso state={state} setState={setState} />}
      {tab === 'projeto' && <Projeto state={state} setState={setState} />}
      {tab === 'estrategias' && <Estrategias state={state} setState={setState} />}
      {tab === 'percurso' && <Percurso state={state} />}
      {tab === 'revisao' && <Revisao state={state} setState={setState} />}
    </div>
  )
}

/* ============================ HOJE ============================ */
function Hoje({ state, setState, goTo }) {
  const k = todayKey()
  const log = state.logs[k] || { done: [], mood: null, note: '' }
  const frac = dayFraction(state, k)
  const streak = currentStreak(state)
  const best = bestStreak(state)

  const setLog = (patch) =>
    setState((s) => ({ ...s, logs: { ...s.logs, [k]: { done: [], mood: null, note: '', ...s.logs[k], ...patch } } }))

  const toggle = (id) => {
    const done = new Set(log.done)
    done.has(id) ? done.delete(id) : done.add(id)
    setLog({ done: [...done] })
  }

  return (
    <>
      <section className="card">
        <div className="medallion-block">
          <Medallion fraction={frac} streak={streak} />
          <p className="today-meta">
            {fmtLong(new Date())} · recorde <strong>{best}</strong>{' '}
            {best === 1 ? 'dia' : 'dias'} · curso <strong>{coursePct(state)}%</strong>
          </p>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Ações de hoje</p>
        <h2>O que sustenta a mudança</h2>
        <p className="hint">
          Marque cada micro-ação ao cumprir. O anel se completa quando todas caem —
          e só então o dia entra na sua sequência.
        </p>

        {state.actions.length === 0 ? (
          <div className="empty">
            <span className="rune">⟡</span>
            Nenhuma ação definida ainda. Vá em <strong>O Projeto</strong> para descrever
            o comportamento-alvo e listar as micro-ações diárias.
            <div style={{ marginTop: 16 }}>
              <button className="btn" onClick={() => goTo('projeto')}>Definir o projeto</button>
            </div>
          </div>
        ) : (
          <ul className="todo">
            {state.actions.map((a) => {
              const on = log.done.includes(a.id)
              return (
                <li key={a.id} className={on ? 'done' : ''}>
                  <button
                    className={'check' + (on ? ' on' : '')}
                    onClick={() => toggle(a.id)}
                    aria-label={on ? 'Desmarcar' : 'Marcar'}
                  />
                  <span className="txt">{a.text}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {state.actions.length > 0 && (
        <section className="card">
          <p className="eyebrow">Registro do dia</p>
          <h2>Automonitoramento</h2>
          <p className="hint">
            O simples ato de registrar já muda o comportamento. Como foi o ânimo, e o
            que ajudou ou atrapalhou?
          </p>

          <label className="field">
            <span className="lab">Ânimo hoje</span>
            <div className="mood">
              {['muito baixo', 'baixo', 'neutro', 'bom', 'ótimo'].map((m, i) => (
                <button
                  key={i}
                  className={log.mood === i + 1 ? 'sel' : ''}
                  onClick={() => setLog({ mood: log.mood === i + 1 ? null : i + 1 })}
                >
                  {m}
                </button>
              ))}
            </div>
          </label>

          <label className="field">
            <span className="lab">O que ajudou ou atrapalhou</span>
            <textarea
              value={log.note}
              onChange={(e) => setLog({ note: e.target.value })}
              placeholder="Um gatilho que funcionou, um obstáculo que apareceu…"
            />
          </label>
        </section>
      )}
    </>
  )
}

function Medallion({ fraction, streak }) {
  const R = 96
  const C = 2 * Math.PI * R
  const dash = Math.max(0, Math.min(1, fraction)) * C
  return (
    <div className="medallion">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        <circle cx="110" cy="110" r={R} fill="none" stroke="#21423b" strokeWidth="8" />
        <circle cx="110" cy="110" r={R + 14} fill="none" stroke="#1b3b34" strokeWidth="1" strokeDasharray="2 6" />
        <circle
          cx="110" cy="110" r={R} fill="none"
          stroke="url(#gold)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${dash} ${C - dash}`}
        />
        <defs>
          <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e2bd66" />
            <stop offset="1" stopColor="#a8863f" />
          </linearGradient>
        </defs>
      </svg>
      <div className="core">
        <span className="streak-num">{streak}</span>
        <span className="streak-lab">{streak === 1 ? 'dia em sequência' : 'dias em sequência'}</span>
      </div>
    </div>
  )
}

/* ============================ PROJETO ============================ */
function Projeto({ state, setState }) {
  const [flash, setFlash] = useState(false)
  const [newAction, setNewAction] = useState('')

  const setProj = (patch) =>
    setState((s) => ({ ...s, project: { ...s.project, ...patch } }))

  const saveFlash = () => { setFlash(true); setTimeout(() => setFlash(false), 1400) }

  const addAction = () => {
    const t = newAction.trim()
    if (!t) return
    setState((s) => ({ ...s, actions: [...s.actions, { id: uid(), text: t }] }))
    setNewAction('')
  }
  const removeAction = (id) =>
    setState((s) => ({ ...s, actions: s.actions.filter((a) => a.id !== id) }))

  return (
    <>
      <p className="section-lead">
        Um alvo por vez. A mudança que vinga é específica, mensurável e ancorada num
        porquê que resiste aos dias ruins.
      </p>

      <section className="card">
        <p className="eyebrow">O alvo</p>
        <h2>Comportamento e meta</h2>
        <p className="hint">
          Defina o comportamento único que você vai mudar e traduza-o numa meta concreta
          (o quê, quanto, com que frequência).
        </p>

        <label className="field">
          <span className="lab">Comportamento-alvo</span>
          <input
            type="text"
            value={state.project.behavior}
            onChange={(e) => setProj({ behavior: e.target.value })}
            placeholder="Ex.: dormir em horário regular; treinar força 3×/semana…"
          />
        </label>
        <label className="field">
          <span className="lab">Meta SMART</span>
          <textarea
            value={state.project.goal}
            onChange={(e) => setProj({ goal: e.target.value })}
            placeholder="Específica, mensurável, com prazo. Ex.: deitar até 23h em 5 das 7 noites, por 16 semanas."
          />
        </label>
        <label className="field">
          <span className="lab">O porquê — benefícios que você percebe</span>
          <textarea
            value={state.project.why}
            onChange={(e) => setProj({ why: e.target.value })}
            placeholder="O que essa mudança protege ou constrói? (o motor motivacional que sustenta a adesão)"
          />
        </label>
        <label className="field">
          <span className="lab">Barreiras antecipadas</span>
          <textarea
            value={state.project.barriers}
            onChange={(e) => setProj({ barriers: e.target.value })}
            placeholder="O que costuma sabotar? Nomear a barreira antes é meio caminho para neutralizá-la."
          />
        </label>
        <label className="field">
          <span className="lab">Início do projeto</span>
          <input
            type="date"
            value={state.project.startDate}
            onChange={(e) => setProj({ startDate: e.target.value || todayKey() })}
          />
        </label>

        <button className="btn" onClick={saveFlash}>Salvo automaticamente</button>
        <span className={'saved-flash' + (flash ? ' on' : '')}>✓ registrado</span>
      </section>

      <section className="card">
        <p className="eyebrow">Micro-ações diárias</p>
        <h2>A lista que você marca todo dia</h2>
        <p className="hint">
          Quebre a meta em ações pequenas o bastante para não falhar. São elas que
          aparecem em <strong>Hoje</strong> e alimentam a sequência.
        </p>

        {state.actions.length > 0 && (
          <ul className="todo">
            {state.actions.map((a) => (
              <li key={a.id}>
                <span className="check" style={{ pointerEvents: 'none', opacity: .4 }} />
                <span className="txt">{a.text}</span>
                <button className="del" onClick={() => removeAction(a.id)} aria-label="Remover">×</button>
              </li>
            ))}
          </ul>
        )}

        <div className="add-row">
          <input
            type="text"
            value={newAction}
            onChange={(e) => setNewAction(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addAction()}
            placeholder="Nova micro-ação (Enter para adicionar)"
          />
          <button className="btn" onClick={addAction}>Adicionar</button>
        </div>
      </section>
    </>
  )
}

/* ============================ ESTRATEGIAS ============================ */
const STRATS = [
  ['prompting', 'Gatilho (prompting)', 'Que sinal no ambiente dispara a ação? Ancore o novo hábito a algo que já acontece todo dia.'],
  ['stimulusControl', 'Controle de estímulo', 'O que você remove, esconde ou reorganiza para que o comportamento indesejado fique difícil e o desejado fique fácil?'],
  ['defaults', 'Padrão ótimo (default)', 'Qual a opção-padrão saudável que exige a menor decisão possível no momento? Pré-decida.'],
  ['reward', 'Reforço', 'Como você marca e recompensa a repetição, para que o cérebro queira repetir de novo?'],
]

function Estrategias({ state, setState }) {
  const set = (key, v) =>
    setState((s) => ({ ...s, strategies: { ...s.strategies, [key]: v } }))

  return (
    <>
      <p className="section-lead">
        As técnicas da ciência comportamental que fazem a prescrição sair do papel.
        Menos força de vontade, mais engenharia do ambiente.
      </p>
      <section className="card">
        <p className="eyebrow">Caixa de ferramentas</p>
        <h2>Suas estratégias de adesão</h2>
        <p className="hint">
          Preencha cada técnica aplicada ao seu comportamento-alvo. Revisite quando a
          sequência travar — quase sempre é aqui que se ajusta.
        </p>
        <div className="strategy-grid">
          {STRATS.map(([key, title, desc]) => (
            <div key={key}>
              <label className="field" style={{ marginBottom: 0 }}>
                <span className="lab" style={{ fontWeight: 600, color: 'var(--linen)' }}>{title}</span>
                <p className="pill-note">{desc}</p>
                <textarea
                  value={state.strategies[key]}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder="Sua aplicação concreta…"
                />
              </label>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

/* ============================ PERCURSO ============================ */
function Percurso({ state }) {
  const streak = currentStreak(state)
  const best = bestStreak(state)

  const { totalDone, totalTracked, rate } = useMemo(() => {
    const start = parseKey(state.project.startDate || todayKey())
    const end = new Date()
    let done = 0, tracked = 0
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
      tracked++
      if (dayFraction(state, keyOf(d)) >= 1) done++
    }
    return { totalDone: done, totalTracked: tracked, rate: tracked ? Math.round((done / tracked) * 100) : 0 }
  }, [state])

  // heatmap: ultimas 12 semanas (segunda a domingo)
  const weeks = useMemo(() => {
    const cols = []
    const today = new Date()
    // domingo mais recente como fim
    const end = new Date(today)
    const start = addDays(end, -7 * 12 + 1)
    // alinhar inicio a uma segunda
    const startDow = (start.getDay() + 6) % 7 // 0 = segunda
    const alignedStart = addDays(start, -startDow)
    for (let w = 0; w < 13; w++) {
      const col = []
      for (let dd = 0; dd < 7; dd++) {
        const d = addDays(alignedStart, w * 7 + dd)
        if (d > today) { col.push(null); continue }
        col.push({ k: keyOf(d), frac: dayFraction(state, keyOf(d)) })
      }
      cols.push(col)
    }
    return cols
  }, [state])

  const heatColor = (frac) => {
    if (frac >= 1) return '#6fb8a2'
    if (frac >= 0.66) return '#4e8b7b'
    if (frac >= 0.33) return '#356055'
    if (frac > 0) return '#274a42'
    return '#1b3b34'
  }

  // barras: ultimas 8 semanas, % de dias cumpridos
  const bars = useMemo(() => {
    const out = []
    const today = new Date()
    for (let w = 7; w >= 0; w--) {
      const endW = addDays(today, -7 * w)
      let done = 0, tracked = 0
      for (let dd = 6; dd >= 0; dd--) {
        const d = addDays(endW, -dd)
        const startProj = parseKey(state.project.startDate || todayKey())
        if (d < startProj || d > today) continue
        tracked++
        if (dayFraction(state, keyOf(d)) >= 1) done++
      }
      out.push({ pct: tracked ? Math.round((done / tracked) * 100) : 0, label: w === 0 ? 'agora' : `-${w}s` })
    }
    return out
  }, [state])

  if (state.actions.length === 0) {
    return (
      <section className="card">
        <div className="empty">
          <span className="rune">⟡</span>
          O percurso aparece quando houver ações para acompanhar. Comece pelo Projeto.
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="card">
        <p className="eyebrow">Onde você está</p>
        <h2>O percurso</h2>
        <div className="stat-row" style={{ marginTop: 16 }}>
          <div className="stat"><div className="n">{streak}</div><div className="l">SEQUÊNCIA ATUAL</div></div>
          <div className="stat"><div className="n">{best}</div><div className="l">RECORDE</div></div>
          <div className="stat"><div className="n">{rate}%</div><div className="l">ADESÃO GERAL</div></div>
          <div className="stat"><div className="n">{totalDone}</div><div className="l">DE {totalTracked} DIAS</div></div>
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Constância</p>
        <h2>Mapa de dias</h2>
        <p className="hint">Cada quadrado é um dia. Quanto mais verdigris, maior a adesão.</p>
        <div className="heat">
          {weeks.map((col, i) => (
            <div className="heat-col" key={i}>
              {col.map((cell, j) => (
                <div
                  key={j}
                  className="heat-cell"
                  style={{ background: cell ? heatColor(cell.frac) : 'transparent', borderColor: cell ? 'rgba(255,255,255,.03)' : 'transparent' }}
                  title={cell ? `${cell.k} · ${Math.round(cell.frac * 100)}%` : ''}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="heat-legend">
          menos
          <span className="swatch" style={{ background: '#1b3b34' }} />
          <span className="swatch" style={{ background: '#356055' }} />
          <span className="swatch" style={{ background: '#4e8b7b' }} />
          <span className="swatch" style={{ background: '#6fb8a2' }} />
          mais
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">Tendência</p>
        <h2>Adesão por semana</h2>
        <div className="bars">
          {bars.map((b, i) => (
            <div className="bar-col" key={i}>
              <span className="bar-val">{b.pct}%</span>
              <div className="bar" style={{ height: `${Math.max(3, b.pct)}%` }} />
              <span className="bar-lab">{b.label}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

/* ============================ REVISAO ============================ */
function Revisao({ state, setState }) {
  const [worked, setWorked] = useState('')
  const [stuck, setStuck] = useState('')
  const [adjust, setAdjust] = useState('')
  const fileRef = useRef(null)

  const save = () => {
    if (!worked.trim() && !stuck.trim() && !adjust.trim()) return
    const entry = { id: uid(), date: todayKey(), worked, stuck, adjust }
    setState((s) => ({ ...s, reviews: [entry, ...s.reviews] }))
    setWorked(''); setStuck(''); setAdjust('')
  }
  const remove = (id) =>
    setState((s) => ({ ...s, reviews: s.reviews.filter((r) => r.id !== id) }))

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ethos-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const importData = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
        window.location.reload()
      } catch {
        alert('Arquivo inválido. Selecione um backup .json exportado pelo ETHOS.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <>
      <p className="section-lead">
        Toda semana, uma pausa curta. O que ajustar é quase sempre a estratégia de
        adesão, não a força de vontade.
      </p>

      <section className="card">
        <p className="eyebrow">Revisão semanal</p>
        <h2>Diagnóstico e ajuste</h2>
        <label className="field">
          <span className="lab">O que funcionou</span>
          <textarea value={worked} onChange={(e) => setWorked(e.target.value)} placeholder="Vitórias, gatilhos que pegaram, dias fáceis…" />
        </label>
        <label className="field">
          <span className="lab">O que travou</span>
          <textarea value={stuck} onChange={(e) => setStuck(e.target.value)} placeholder="Onde a sequência quebrou e por quê…" />
        </label>
        <label className="field">
          <span className="lab">Ajuste para a próxima semana</span>
          <textarea value={adjust} onChange={(e) => setAdjust(e.target.value)} placeholder="Uma mudança concreta na meta ou na estratégia." />
        </label>
        <button className="btn" onClick={save}>Registrar revisão</button>
      </section>

      {state.reviews.length > 0 && (
        <section className="card">
          <p className="eyebrow">Histórico</p>
          <h2>Revisões anteriores</h2>
          {state.reviews.map((r) => (
            <div className="review-item" key={r.id}>
              <div className="date" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{parseKey(r.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                <button className="del" onClick={() => remove(r.id)} aria-label="Remover" style={{ background: 'none', border: 'none', color: 'var(--linen-mute)', fontSize: '1.1rem' }}>×</button>
              </div>
              {r.worked && <div className="qa"><div className="q">Funcionou</div><div className="a">{r.worked}</div></div>}
              {r.stuck && <div className="qa"><div className="q">Travou</div><div className="a">{r.stuck}</div></div>}
              {r.adjust && <div className="qa"><div className="q">Ajuste</div><div className="a">{r.adjust}</div></div>}
            </div>
          ))}
        </section>
      )}

      <div className="footer-tools">
        <span>Seus dados ficam neste navegador. Exporte um backup de tempos em tempos.</span>
        <span className="spacer" />
        <button className="btn ghost" onClick={exportData}>Exportar dados</button>
        <button className="btn ghost" onClick={() => fileRef.current?.click()}>Importar</button>
        <input ref={fileRef} type="file" accept="application/json" onChange={importData} style={{ display: 'none' }} />
      </div>
    </>
  )
}

/* ============================ CURSO ============================ */
export function coursePct(state) {
  const all = COURSE.flatMap((w) => w.items)
  const done = state.course?.done || {}
  const n = all.filter((i) => done[i.id]).length
  return all.length ? Math.round((n / all.length) * 100) : 0
}

const fmtMin = (m) => {
  if (!m) return ''
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h}h ${r}m` : `${h}h`
}

function Curso({ state, setState }) {
  const done = state.course.done
  const notes = state.course.notes

  const all = COURSE.flatMap((w) => w.items)
  const totalN = all.length
  const doneN = all.filter((i) => done[i.id]).length
  const pct = totalN ? Math.round((doneN / totalN) * 100) : 0
  const totalMin = all.reduce((s, i) => s + (i.min || 0), 0)
  const doneMin = all.filter((i) => done[i.id]).reduce((s, i) => s + (i.min || 0), 0)

  const [open, setOpen] = useState(() => {
    const firstIncomplete = COURSE.find((w) => w.items.some((i) => !done[i.id]))
    return firstIncomplete ? firstIncomplete.id : COURSE[COURSE.length - 1].id
  })

  const toggleItem = (id) =>
    setState((s) => {
      const d = { ...s.course.done }
      d[id] ? delete d[id] : (d[id] = true)
      return { ...s, course: { ...s.course, done: d } }
    })

  const setNote = (weekId, v) =>
    setState((s) => ({
      ...s,
      course: { ...s.course, notes: { ...s.course.notes, [weekId]: v } },
    }))

  const badgeClass = (type) =>
    ({ video: 'video', reading: 'leitura', discussion: 'discussao', dialogue: 'discussao', quiz: 'quiz', task: 'tarefa' })[type] || ''

  return (
    <>
      <p className="section-lead">
        As oito semanas de Yale, item a item. Marque conforme avança — e leia o foco
        da semana antes de dar o play: é o filtro que transforma aula em programa.
      </p>

      <section className="card">
        <p className="eyebrow">Health Behavior Change · Yale</p>
        <h2>Progresso no curso</h2>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="course-meta">
          <span>{doneN} de {totalN} itens · {pct}%</span>
          <span>{fmtMin(doneMin)} de {fmtMin(totalMin)} estimados</span>
        </div>
      </section>

      {COURSE.map((week) => {
        const wDone = week.items.filter((i) => done[i.id]).length
        const wTotal = week.items.length
        const wPct = Math.round((wDone / wTotal) * 100)
        const isOpen = open === week.id
        const complete = wDone === wTotal
        return (
          <div className="week" key={week.id}>
            <button
              className="week-head"
              onClick={() => setOpen(isOpen ? null : week.id)}
              aria-expanded={isOpen}
            >
              <span className="week-num">{week.n}</span>
              <span className={'week-title' + (complete ? ' complete' : '')}>
                {week.title}
                <span className="sub">{week.sub}</span>
              </span>
              <span className="week-count">{wDone}/{wTotal}</span>
              <span className={'chev' + (isOpen ? ' open' : '')}>›</span>
            </button>
            <div className="mini-track">
              <div className="mini-fill" style={{ width: `${wPct}%` }} />
            </div>
            {isOpen && (
              <div className="week-body">
                <div className="week-focus">
                  {week.focus}
                  <span className="book">{week.book}</span>
                </div>

                {week.items.map((item) => {
                  const on = !!done[item.id]
                  return (
                    <div
                      key={item.id}
                      className={'item-row' + (on ? ' done' : '') + (item.type === 'task' ? ' task' : '')}
                    >
                      <button
                        className={'check' + (on ? ' on' : '')}
                        onClick={() => toggleItem(item.id)}
                        aria-label={on ? 'Desmarcar' : 'Marcar'}
                      />
                      <span className={'badge ' + badgeClass(item.type)}>{TYPE_LABEL[item.type]}</span>
                      <span className="txt">{item.label}</span>
                      {item.min ? <span className="dur">{fmtMin(item.min)}</span> : null}
                    </div>
                  )
                })}

                <label className="field" style={{ marginTop: 16, marginBottom: 0 }}>
                  <span className="lab">Anotações da semana — o que extrair para o programa</span>
                  <textarea
                    value={notes[week.id] || ''}
                    onChange={(e) => setNote(week.id, e.target.value)}
                    placeholder="Conceitos, exemplos de consultório, ideias para as fichas de pilar…"
                  />
                </label>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}
