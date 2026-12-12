import { useState } from 'react'
import { Icon, TopBar } from '../components/ui.jsx'
import { COLORS, EMOJIS, newGoal, uid } from '../lib/store.js'
import { addDays, keyOf, daysBetween, fmtFull } from '../lib/dates.js'
import { smartSentence, fmtNum } from '../lib/progress.js'

const STEPS = [
  { l: 'S', name: 'Específica', q: 'O que exatamente você quer conquistar?' },
  { l: 'M', name: 'Mensurável', q: 'Como você vai saber que chegou lá?' },
  { l: 'A', name: 'Alcançável', q: 'Isso é possível com o que você tem hoje?' },
  { l: 'R', name: 'Relevante', q: 'Por que essa meta importa pra você?' },
  { l: 'T', name: 'Temporal', q: 'Até quando?' },
]

const TYPES = [
  { id: 'numeric', title: 'Número', desc: 'Chegar a um valor. Ex.: ler 12 livros, juntar R$ 5.000, pesar 78 kg.' },
  { id: 'habit', title: 'Frequência', desc: 'Repetir algo X vezes por semana. Ex.: treinar 3x por semana.' },
  { id: 'checklist', title: 'Etapas', desc: 'Cumprir uma lista de passos. Ex.: tirar a habilitação.' },
]

const num = (v) => {
  const n = parseFloat(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export default function GoalWizard({ store, go, editId }) {
  const existing = editId ? store.state.goals.find((g) => g.id === editId) : null
  const [g, setG] = useState(() => {
    const base = existing ? { ...existing } : newGoal()
    return { ...base, start: String(base.start), target: String(base.target) }
  })
  const [step, setStep] = useState(0)
  const [ms, setMs] = useState('')
  const set = (patch) => setG((x) => ({ ...x, ...patch }))

  const isReview = step === STEPS.length
  const errors = validate(g, step)
  const canNext = errors.length === 0

  const finish = () => {
    const goal = { ...g, start: num(g.start), target: num(g.target), title: g.title.trim() }
    if (goal.type === 'habit') { goal.start = 0 }
    store.upsertGoal(goal)
    go(`#/meta/${goal.id}`, { replace: true })
  }

  const leave = () => go(existing ? `#/meta/${existing.id}` : '#/', { replace: true })
  const back = () => (step === 0 ? leave() : setStep(step - 1))

  const addMilestone = () => {
    const label = ms.trim()
    if (!label) return
    set({ milestones: [...g.milestones, { id: uid(), label, done: false }] })
    setMs('')
  }

  const preview = { ...g, start: num(g.start), target: num(g.target) }

  return (
    <div className="screen wizard">
      <TopBar title={existing ? 'Editar meta' : 'Nova meta'} onBack={back}
        right={<button className="icon-btn" onClick={leave} aria-label="Cancelar"><Icon name="close" /></button>} />

      <div className="steps" aria-label="Passos">
        {STEPS.map((s, i) => (
          <button key={s.l} className={`step ${i === step ? 'on' : ''} ${i < step || isReview ? 'done' : ''}`}
            onClick={() => i < step && setStep(i)} disabled={i > step} aria-label={s.name}>
            {s.l}
          </button>
        ))}
      </div>

      {!isReview && (
        <div className="wz-head">
          <div className="wz-kicker">{STEPS[step].l} · {STEPS[step].name}</div>
          <h2>{STEPS[step].q}</h2>
        </div>
      )}

      <div className="wz-body">
        {step === 0 && (
          <>
            <label className="field">
              <span>Nome da meta</span>
              <input autoFocus value={g.title} maxLength={60} placeholder="Ex.: Correr 5 km sem parar"
                onChange={(e) => set({ title: e.target.value })} />
            </label>
            <label className="field">
              <span>Detalhe o que, onde e como</span>
              <textarea rows={3} value={g.specific} placeholder="Ex.: Treinar no parque 3x por semana seguindo uma planilha de iniciante."
                onChange={(e) => set({ specific: e.target.value })} />
            </label>
            <div className="field">
              <span>Ícone</span>
              <div className="emoji-row">
                {EMOJIS.map((e) => (
                  <button key={e} type="button" className={`emoji ${g.emoji === e ? 'on' : ''}`} onClick={() => set({ emoji: e })}>{e}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <span>Cor</span>
              <div className="color-row">
                {COLORS.map((c) => (
                  <button key={c} type="button" className={`swatch ${g.color === c ? 'on' : ''}`} style={{ background: c }}
                    onClick={() => set({ color: c })} aria-label={`Cor ${c}`} />
                ))}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="choice-list">
              {TYPES.map((t) => (
                <button key={t.id} type="button" className={`choice ${g.type === t.id ? 'on' : ''}`} onClick={() => set({ type: t.id })}>
                  <span className="radio" />
                  <span><b>{t.title}</b><small>{t.desc}</small></span>
                </button>
              ))}
            </div>

            {g.type === 'numeric' && (
              <div className="grid3">
                <label className="field">
                  <span>Hoje</span>
                  <input inputMode="decimal" value={g.start} onChange={(e) => set({ start: e.target.value })} />
                </label>
                <label className="field">
                  <span>Meta</span>
                  <input inputMode="decimal" value={g.target} onChange={(e) => set({ target: e.target.value })} />
                </label>
                <label className="field">
                  <span>Unidade</span>
                  <input value={g.unit} placeholder="km, livros, R$" maxLength={14} onChange={(e) => set({ unit: e.target.value })} />
                </label>
              </div>
            )}
            {g.type === 'numeric' && num(g.target) < num(g.start) && (
              <p className="hint">Meta de redução: o progresso conta conforme o número cai.</p>
            )}

            {g.type === 'habit' && (
              <div className="field">
                <span>Quantas vezes por semana?</span>
                <div className="stepper">
                  <button type="button" onClick={() => set({ perWeek: Math.max(1, g.perWeek - 1) })} aria-label="Menos">−</button>
                  <b>{g.perWeek}x</b>
                  <button type="button" onClick={() => set({ perWeek: Math.min(7, g.perWeek + 1) })} aria-label="Mais">+</button>
                </div>
              </div>
            )}

            {g.type === 'checklist' && (
              <div className="field">
                <span>Etapas</span>
                <ul className="ms-edit">
                  {g.milestones.map((m, i) => (
                    <li key={m.id}>
                      <span className="ms-n">{i + 1}</span>
                      <span className="grow">{m.label}</span>
                      <button type="button" className="icon-btn sm" aria-label="Remover etapa"
                        onClick={() => set({ milestones: g.milestones.filter((x) => x.id !== m.id) })}>
                        <Icon name="close" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="inline-add">
                  <input value={ms} placeholder="Ex.: Fazer o exame médico" onChange={(e) => setMs(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMilestone())} />
                  <button type="button" className="btn btn-soft" onClick={addMilestone}>Adicionar</button>
                </div>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <label className="field">
              <span>O que torna isso possível? O que pode atrapalhar?</span>
              <textarea autoFocus rows={5} value={g.achievable}
                placeholder="Ex.: Já corro 2 km. Tenho 40 minutos livres de manhã. O risco é a chuva, então tenho um plano B na esteira do prédio."
                onChange={(e) => set({ achievable: e.target.value })} />
            </label>
            <p className="hint">Se parecer grande demais, diminua o alvo ou estique o prazo. Meta que dá pra cumprir é meta que se cumpre.</p>
          </>
        )}

        {step === 3 && (
          <label className="field">
            <span>Seu porquê</span>
            <textarea autoFocus rows={5} value={g.relevant}
              placeholder="Ex.: Quero ter fôlego pra brincar com meus filhos e baixar a pressão."
              onChange={(e) => set({ relevant: e.target.value })} />
          </label>
        )}

        {step === 4 && (
          <>
            <div className="chips">
              {[30, 60, 90, 180, 365].map((d) => {
                const k = keyOf(addDays(new Date(), d))
                return (
                  <button key={d} type="button" className={`chip ${g.deadline === k ? 'on' : ''}`}
                    onClick={() => set({ deadline: k })}>
                    {d < 365 ? `${d} dias` : '1 ano'}
                  </button>
                )
              })}
            </div>
            <div className="grid2">
              <label className="field">
                <span>Início</span>
                <input type="date" value={g.startDate} onChange={(e) => set({ startDate: e.target.value })} />
              </label>
              <label className="field">
                <span>Prazo</span>
                <input type="date" value={g.deadline} min={g.startDate} onChange={(e) => set({ deadline: e.target.value })} />
              </label>
            </div>
            {g.deadline && daysBetween(g.startDate, g.deadline) > 0 && (
              <p className="hint">São {daysBetween(g.startDate, g.deadline)} dias, cerca de {Math.round(daysBetween(g.startDate, g.deadline) / 7)} semanas.</p>
            )}
          </>
        )}

        {isReview && (
          <div className="review">
            <div className="review-hero" style={{ '--c': g.color }}>
              <span className="review-emoji">{g.emoji}</span>
              <h2>{g.title}</h2>
              <p>{smartSentence(preview)}</p>
            </div>
            <dl className="review-list">
              <ReviewRow l="S" t="Específica" v={g.specific || g.title} onEdit={() => setStep(0)} />
              <ReviewRow l="M" t="Mensurável" onEdit={() => setStep(1)}
                v={g.type === 'numeric' ? `De ${fmtNum(num(g.start))} para ${fmtNum(num(g.target))} ${g.unit}`
                  : g.type === 'habit' ? `${g.perWeek}x por semana` : `${g.milestones.length} etapas`} />
              <ReviewRow l="A" t="Alcançável" v={g.achievable} onEdit={() => setStep(2)} />
              <ReviewRow l="R" t="Relevante" v={g.relevant} onEdit={() => setStep(3)} />
              <ReviewRow l="T" t="Temporal" v={g.deadline ? `${fmtFull(g.startDate)} → ${fmtFull(g.deadline)}` : ''} onEdit={() => setStep(4)} />
            </dl>
          </div>
        )}
      </div>

      <div className="wz-foot">
        {errors.length > 0 && <p className="wz-err">{errors[0]}</p>}
        {isReview ? (
          <button className="btn btn-primary btn-lg block" onClick={finish}>
            <Icon name="check" size={20} /> {existing ? 'Salvar alterações' : 'Criar meta'}
          </button>
        ) : (
          <button className="btn btn-primary btn-lg block" disabled={!canNext} onClick={() => setStep(step + 1)}>
            {step === STEPS.length - 1 ? 'Revisar' : 'Continuar'}
          </button>
        )}
      </div>
    </div>
  )
}

function ReviewRow({ l, t, v, onEdit }) {
  return (
    <div className="rv-row">
      <span className="rv-l">{l}</span>
      <div className="grow">
        <dt>{t}</dt>
        <dd className={v ? '' : 'muted'}>{v || 'Não preenchido'}</dd>
      </div>
      <button className="icon-btn sm" onClick={onEdit} aria-label={`Editar ${t}`}><Icon name="edit" size={18} /></button>
    </div>
  )
}

function validate(g, step) {
  const e = []
  if (step === 0 && !g.title.trim()) e.push('Dê um nome para a meta.')
  if (step === 1) {
    if (g.type === 'numeric') {
      if (String(g.target).trim() === '' || !Number.isFinite(parseFloat(String(g.target).replace(',', '.')))) e.push('Informe o valor da meta.')
      else if (num(g.start) === num(g.target)) e.push('O valor de hoje e a meta precisam ser diferentes.')
    }
    if (g.type === 'checklist' && g.milestones.length < 1) e.push('Adicione pelo menos uma etapa.')
  }
  if (step === 4) {
    if (!g.deadline) e.push('Escolha um prazo.')
    else if (daysBetween(g.startDate, g.deadline) < 1) e.push('O prazo precisa ser depois do início.')
  }
  if (step === 5) {
    // revisão: revalida tudo
    for (let s = 0; s < 5; s++) { const r = validate(g, s); if (r.length) return r }
  }
  return e
}

