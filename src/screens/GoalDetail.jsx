import { useState } from 'react'
import { Icon, Ring, Sheet, StatusPill, TopBar } from '../components/ui.jsx'
import { EvolutionChart, HabitGrid } from '../components/charts.jsx'
import { uid } from '../lib/store.js'
import {
  progressOf, statusOf, currentValue, totalTarget, timeElapsed, daysLeft, paceNeeded,
  sortedCheckins, fmtNum, smartSentence,
} from '../lib/progress.js'
import { fmtShort, todayKey, addDays, keyOf } from '../lib/dates.js'

export default function GoalDetail({ store, go, id }) {
  const goal = store.state.goals.find((g) => g.id === id)
  const [sheet, setSheet] = useState(null) // 'log' | 'menu' | 'confirm'
  const [val, setVal] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayKey())

  if (!goal) {
    return (
      <div className="screen">
        <TopBar title="" onBack={() => go('#/')} />
        <p className="muted center pad">Essa meta não existe mais.</p>
      </div>
    )
  }

  const p = progressOf(goal)
  const st = statusOf(goal)
  const dl = daysLeft(goal)
  const elapsed = timeElapsed(goal)
  const pace = paceNeeded(goal)
  const cur = currentValue(goal)
  const checkins = sortedCheckins(goal).reverse()
  const today = todayKey()
  const doneToday = goal.type === 'habit' && goal.checkins.some((c) => c.date === today)

  const patch = (x) => store.patchGoal(goal.id, x)

  const openLog = () => {
    setVal(goal.type === 'numeric' ? String(cur) : '')
    setNote('')
    setDate(today)
    setSheet('log')
  }

  const saveLog = () => {
    const v = parseFloat(String(val).replace(',', '.'))
    if (!Number.isFinite(v)) return
    patch((g) => ({ checkins: [...g.checkins, { id: uid(), date, value: v, note: note.trim(), at: Date.now() }] }))
    setSheet(null)
  }

  const toggleHabitDay = (k) =>
    patch((g) => {
      const has = g.checkins.some((c) => c.date === k)
      return {
        checkins: has ? g.checkins.filter((c) => c.date !== k) : [...g.checkins, { id: uid(), date: k, value: 1, note: '', at: Date.now() }],
      }
    })

  const toggleMilestone = (mid) =>
    patch((g) => ({
      milestones: g.milestones.map((m) => (m.id === mid ? { ...m, done: !m.done, doneAt: !m.done ? today : null } : m)),
      checkins: (() => {
        const m = g.milestones.find((x) => x.id === mid)
        if (m && !m.done) return [...g.checkins, { id: uid(), date: today, value: 1, note: m.label, at: Date.now(), ms: mid }]
        return g.checkins.filter((c) => c.ms !== mid)
      })(),
    }))

  const removeCheckin = (cid) => patch((g) => ({ checkins: g.checkins.filter((c) => c.id !== cid) }))

  const ringColor = goal.color
  const last7 = Array.from({ length: 7 }, (_, i) => keyOf(addDays(new Date(), i - 6)))

  return (
    <div className="screen detail" style={{ '--c': goal.color }}>
      <TopBar title="" onBack={() => go('#/')}
        right={<button className="icon-btn" onClick={() => setSheet('menu')} aria-label="Opções"><Icon name="more" /></button>} />

      <section className="d-hero">
        <Ring value={p} size={168} stroke={14} color={ringColor}>
          <div className="d-ring-in">
            <span className="d-emoji">{goal.emoji}</span>
            <b>{Math.round(p * 100)}%</b>
          </div>
        </Ring>
        <h1>{goal.title}</h1>
        <p className="d-sentence">{smartSentence(goal)}</p>
        <StatusPill status={st} />
      </section>

      <section className="stats3">
        <div>
          <b>{goal.type === 'numeric' ? fmtNum(cur) : cur}</b>
          <span>{goal.type === 'numeric' ? (goal.unit || 'atual') : goal.type === 'habit' ? `de ${totalTarget(goal)} dias` : `de ${totalTarget(goal)} etapas`}</span>
        </div>
        <div>
          <b>{st === 'done' ? '✓' : dl >= 0 ? dl : -dl}</b>
          <span>{st === 'done' ? 'concluída' : dl >= 0 ? (dl === 1 ? 'dia restante' : 'dias restantes') : 'dias de atraso'}</span>
        </div>
        <div>
          <b>{Math.round(elapsed * 100)}%</b>
          <span>do tempo usado</span>
        </div>
      </section>

      {st !== 'done' && st !== 'archived' && (
        <section className="card pace">
          <div className="pace-bars">
            <div className="pace-row"><span>Progresso</span><div className="bar"><i style={{ width: `${p * 100}%`, background: goal.color }} /></div></div>
            <div className="pace-row"><span>Tempo</span><div className="bar"><i style={{ width: `${elapsed * 100}%` }} /></div></div>
          </div>
          <p className="pace-text">
            {st === 'late' ? 'O prazo passou. Dá pra estender a data em Editar ou marcar como concluída se fizer sentido.'
              : st === 'behind' ? 'Você está um pouco atrás do ritmo. ' : 'Você está no ritmo. '}
            {st !== 'late' && pace && (
              goal.type === 'numeric'
                ? <>Pra chegar no prazo, conte com uns <b>{fmtNum(Math.round(pace.value * 10) / 10)} {pace.unit}</b> por semana.</>
                : <>Pra chegar no prazo, mantenha <b>{fmtNum(Math.round(pace.value * 10) / 10)} dias</b> por semana.</>
            )}
          </p>
        </section>
      )}

      {goal.type === 'habit' && (
        <section className="card">
          <div className="card-head"><h3>Últimos 7 dias</h3><span className="muted small">toque pra marcar</span></div>
          <div className="week">
            {last7.map((k) => {
              const on = goal.checkins.some((c) => c.date === k)
              const d = new Date(k + 'T12:00')
              return (
                <button key={k} className={`wday ${on ? 'on' : ''} ${k === today ? 'today' : ''}`} onClick={() => toggleHabitDay(k)}
                  disabled={k < goal.startDate} aria-pressed={on}>
                  <small>{d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').slice(0, 3)}</small>
                  <span>{on ? <Icon name="check" size={18} stroke={3} /> : d.getDate()}</span>
                </button>
              )
            })}
          </div>
          <div className="card-head mt"><h3>Histórico</h3></div>
          <HabitGrid goal={goal} weeks={14} />
        </section>
      )}

      {goal.type === 'numeric' && (
        <section className="card">
          <div className="card-head"><h3>Evolução</h3><span className="legend"><i style={{ background: goal.color }} />real <i className="dash" />ideal</span></div>
          <EvolutionChart goal={goal} />
        </section>
      )}

      {goal.type === 'checklist' && (
        <section className="card">
          <div className="card-head"><h3>Etapas</h3><span className="muted small">{cur}/{totalTarget(goal)}</span></div>
          <ul className="ms-list">
            {goal.milestones.map((m) => (
              <li key={m.id}>
                <button className={`ms ${m.done ? 'on' : ''}`} onClick={() => toggleMilestone(m.id)} aria-pressed={m.done}>
                  <span className="box">{m.done && <Icon name="check" size={16} stroke={3} />}</span>
                  <span className="grow">{m.label}</span>
                  {m.doneAt && <small className="muted">{fmtShort(m.doneAt)}</small>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(goal.relevant || goal.achievable || goal.specific) && (
        <section className="card why">
          {goal.relevant && <><h3>Por que importa</h3><p>{goal.relevant}</p></>}
          {goal.specific && <><h3>O plano</h3><p>{goal.specific}</p></>}
          {goal.achievable && <><h3>Recursos e obstáculos</h3><p>{goal.achievable}</p></>}
        </section>
      )}

      {goal.type === 'numeric' && checkins.length > 0 && (
        <section className="card">
          <div className="card-head"><h3>Registros</h3></div>
          <ul className="log-list">
            {checkins.map((c) => (
              <li key={c.id}>
                <div className="grow">
                  <b>{fmtNum(c.value)} {goal.unit}</b>
                  {c.note && <p>{c.note}</p>}
                </div>
                <small className="muted">{fmtShort(c.date)}</small>
                <button className="icon-btn sm" onClick={() => removeCheckin(c.id)} aria-label="Apagar registro"><Icon name="trash" size={16} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="spacer" />

      {st !== 'archived' && (
        <div className="action-bar">
          {goal.type === 'numeric' && (
            <button className="btn btn-primary btn-lg block" style={{ background: goal.color }} onClick={openLog}>
              <Icon name="plus" size={20} /> Registrar progresso
            </button>
          )}
          {goal.type === 'habit' && (
            <button className={`btn btn-lg block ${doneToday ? 'btn-soft' : 'btn-primary'}`} style={doneToday ? undefined : { background: goal.color }}
              onClick={() => toggleHabitDay(today)}>
              <Icon name={doneToday ? 'undo' : 'check'} size={20} /> {doneToday ? 'Desmarcar hoje' : 'Feito hoje'}
            </button>
          )}
          {goal.type === 'checklist' && st !== 'done' && (
            <p className="muted center small">Marque as etapas conforme for cumprindo.</p>
          )}
        </div>
      )}

      <Sheet open={sheet === 'log'} onClose={() => setSheet(null)} title="Registrar progresso">
        <div className="big-input">
          <input inputMode="decimal" autoFocus value={val} onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && saveLog()} aria-label="Valor atual" />
          <span>{goal.unit}</span>
        </div>
        <p className="muted center small">Valor total atual. Meta: {fmtNum(goal.target)} {goal.unit}</p>
        <label className="field">
          <span>Data</span>
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          <span>Nota (opcional)</span>
          <input value={note} placeholder="Como foi?" onChange={(e) => setNote(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-lg block" style={{ background: goal.color }} onClick={saveLog}>Salvar</button>
      </Sheet>

      <Sheet open={sheet === 'menu'} onClose={() => setSheet(null)} title="Opções">
        <div className="menu">
          <button onClick={() => { setSheet(null); go(`#/editar/${goal.id}`) }}><Icon name="edit" /> Editar meta</button>
          {st !== 'done' ? (
            <button onClick={() => { patch({ status: 'done', completedAt: today }); setSheet(null) }}><Icon name="flag" /> Marcar como concluída</button>
          ) : goal.status === 'done' ? (
            <button onClick={() => { patch({ status: 'active', completedAt: null }); setSheet(null) }}><Icon name="undo" /> Reabrir meta</button>
          ) : null}
          {goal.status !== 'archived' ? (
            <button onClick={() => { patch({ status: 'archived' }); setSheet(null) }}><Icon name="archive" /> Arquivar</button>
          ) : (
            <button onClick={() => { patch({ status: 'active' }); setSheet(null) }}><Icon name="undo" /> Desarquivar</button>
          )}
          <button className="danger" onClick={() => setSheet('confirm')}><Icon name="trash" /> Excluir meta</button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'confirm'} onClose={() => setSheet(null)} title="Excluir meta?">
        <p className="muted">“{goal.title}” e todos os registros dela serão apagados. Não dá pra desfazer.</p>
        <div className="grid2">
          <button className="btn btn-soft btn-lg" onClick={() => setSheet(null)}>Cancelar</button>
          <button className="btn btn-danger btn-lg" onClick={() => { store.removeGoal(goal.id); go('#/', { replace: true }) }}>Excluir</button>
        </div>
      </Sheet>
    </div>
  )
}

