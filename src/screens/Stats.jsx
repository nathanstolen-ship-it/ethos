import { ActivityMap } from '../components/charts.jsx'
import { Ring } from '../components/ui.jsx'
import { progressOf, statusOf } from '../lib/progress.js'
import { addDays, keyOf, fmtShort } from '../lib/dates.js'

function streaks(goals) {
  const days = new Set()
  goals.forEach((g) => (g.checkins || []).forEach((c) => days.add(c.date)))
  let cur = 0
  let d = new Date()
  if (!days.has(keyOf(d))) d = addDays(d, -1)
  while (days.has(keyOf(d))) { cur++; d = addDays(d, -1) }
  const sorted = [...days].sort()
  let best = 0, run = 0, prev = null
  sorted.forEach((k) => {
    run = prev && keyOf(addDays(new Date(prev + 'T12:00'), 1)) === k ? run + 1 : 1
    best = Math.max(best, run)
    prev = k
  })
  return { cur, best, total: days.size }
}

export default function Stats({ store, go }) {
  const goals = store.state.goals
  const live = goals.filter((g) => g.status !== 'archived')
  const sts = live.map((g) => ({ g, st: statusOf(g), p: progressOf(g) }))
  const active = sts.filter((x) => x.st !== 'done')
  const done = sts.filter((x) => x.st === 'done')
  const avg = active.length ? active.reduce((a, x) => a + x.p, 0) / active.length : 0
  const { cur, best, total } = streaks(goals)
  const ontrack = active.filter((x) => x.st === 'ontrack').length

  return (
    <div className="screen">
      <header className="hero"><h1>Progresso</h1></header>

      {goals.length === 0 ? (
        <p className="muted pad">Crie uma meta pra começar a ver seus números aqui.</p>
      ) : (
        <>
          <section className="card overview">
            <Ring value={avg} size={120} stroke={12}>
              <div className="ov-in"><b>{Math.round(avg * 100)}%</b><small>média</small></div>
            </Ring>
            <div className="ov-side">
              <div><b>{active.length}</b><span>metas em andamento</span></div>
              <div><b>{ontrack}</b><span>no ritmo</span></div>
              <div><b>{done.length}</b><span>concluídas</span></div>
            </div>
          </section>

          <section className="stats3 card">
            <div><b>{cur}</b><span>{cur === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
            <div><b>{best}</b><span>melhor sequência</span></div>
            <div><b>{total}</b><span>dias com registro</span></div>
          </section>

          <section className="card">
            <div className="card-head"><h3>Atividade</h3><span className="muted small">últimas 18 semanas</span></div>
            <ActivityMap goals={goals} />
            <div className="amap-legend"><span>menos</span><i className="acell l0" /><i className="acell l1" /><i className="acell l2" /><i className="acell l3" /><span>mais</span></div>
          </section>

          {active.length > 0 && (
            <section className="card">
              <div className="card-head"><h3>Em andamento</h3></div>
              <ul className="bars">
                {active.sort((a, b) => b.p - a.p).map(({ g, p }) => (
                  <li key={g.id}>
                    <button onClick={() => go(`#/meta/${g.id}`)}>
                      <span className="bars-top"><span>{g.emoji} {g.title}</span><b>{Math.round(p * 100)}%</b></span>
                      <span className="bar"><i style={{ width: `${p * 100}%`, background: g.color }} /></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {done.length > 0 && (
            <section className="card">
              <div className="card-head"><h3>Conquistas</h3></div>
              <ul className="trophies">
                {done.map(({ g }) => (
                  <li key={g.id}>
                    <button onClick={() => go(`#/meta/${g.id}`)}>
                      <span className="t-emoji" style={{ background: g.color }}>{g.emoji}</span>
                      <span className="grow">{g.title}</span>
                      {g.completedAt && <small className="muted">{fmtShort(g.completedAt)}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
