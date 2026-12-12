import { useMemo, useState } from 'react'
import { GoalCard, Icon } from '../components/ui.jsx'
import { statusOf } from '../lib/progress.js'
import { fmtToday, greeting } from '../lib/dates.js'

const FILTERS = [
  { id: 'active', label: 'Ativas' },
  { id: 'done', label: 'Concluídas' },
  { id: 'archived', label: 'Arquivadas' },
]

export default function Home({ store, go }) {
  const { goals, name } = store.state
  const [filter, setFilter] = useState('active')

  const withStatus = useMemo(() => goals.map((g) => ({ g, st: statusOf(g) })), [goals])
  const active = withStatus.filter((x) => x.st !== 'done' && x.st !== 'archived')
  const counts = {
    active: active.length,
    ontrack: active.filter((x) => x.st === 'ontrack').length,
    attention: active.filter((x) => x.st === 'behind' || x.st === 'late').length,
    done: withStatus.filter((x) => x.st === 'done').length,
  }

  const order = { late: 0, behind: 1, ontrack: 2 }
  const shown = withStatus
    .filter((x) => (filter === 'active' ? x.st !== 'done' && x.st !== 'archived' : x.st === filter))
    .sort((a, b) => (order[a.st] ?? 3) - (order[b.st] ?? 3) || (a.g.deadline < b.g.deadline ? -1 : 1))

  return (
    <div className="screen">
      <header className="hero">
        <div className="hero-date">{fmtToday()}</div>
        <h1>{greeting()}{name ? `, ${name}` : ''}</h1>
      </header>

      {goals.length > 0 && (
        <div className="summary">
          <div className="sum-item"><b>{counts.active}</b><span>ativas</span></div>
          <div className="sum-item ok"><b>{counts.ontrack}</b><span>no ritmo</span></div>
          <div className="sum-item warn"><b>{counts.attention}</b><span>pedem atenção</span></div>
          <div className="sum-item"><b>{counts.done}</b><span>concluídas</span></div>
        </div>
      )}

      {goals.length === 0 ? (
        <div className="empty">
          <div className="empty-art">🎯</div>
          <h2>Sua primeira meta começa aqui</h2>
          <p>
            Uma meta SMART é específica, mensurável, alcançável, relevante e tem prazo.
            “Correr mais” vira “correr 5 km sem parar até 30 de março”. O app te guia nos cinco passos.
          </p>
          <button className="btn btn-primary btn-lg" onClick={() => go('#/nova')}>
            <Icon name="plus" size={20} /> Criar meta
          </button>
        </div>
      ) : (
        <>
          <div className="segmented" role="tablist">
            {FILTERS.map((f) => (
              <button key={f.id} role="tab" aria-selected={filter === f.id}
                className={filter === f.id ? 'on' : ''} onClick={() => setFilter(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="list">
            {shown.map(({ g }) => (
              <GoalCard key={g.id} goal={g} onOpen={() => go(`#/meta/${g.id}`)} />
            ))}
            {shown.length === 0 && (
              <p className="muted center pad">
                {filter === 'active' ? 'Nenhuma meta ativa agora.' : filter === 'done' ? 'Nenhuma meta concluída ainda.' : 'Nada arquivado.'}
              </p>
            )}
          </div>
        </>
      )}

      {goals.length > 0 && (
        <button className="fab" onClick={() => go('#/nova')} aria-label="Nova meta">
          <Icon name="plus" size={26} stroke={2.4} />
        </button>
      )}
    </div>
  )
}
