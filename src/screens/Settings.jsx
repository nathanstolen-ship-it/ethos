import { useRef, useState } from 'react'
import { Icon, Sheet } from '../components/ui.jsx'
import { exportJSON } from '../lib/store.js'

export default function Settings({ store, installPrompt, onInstall }) {
  const fileRef = useRef(null)
  const [msg, setMsg] = useState('')
  const [confirm, setConfirm] = useState(false)
  const standalone = typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone)

  const onImport = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const r = new FileReader()
    r.onload = () => {
      try {
        const data = JSON.parse(r.result)
        if (!Array.isArray(data.goals)) throw new Error('formato')
        store.replaceAll({ goals: data.goals, name: data.name || store.state.name })
        setMsg(`Backup restaurado: ${data.goals.length} meta(s).`)
      } catch {
        setMsg('Esse arquivo não parece um backup do ETHOS.')
      }
    }
    r.readAsText(f)
    e.target.value = ''
  }

  return (
    <div className="screen">
      <header className="hero"><h1>Ajustes</h1></header>

      <section className="card">
        <label className="field">
          <span>Como quer ser chamado?</span>
          <input value={store.state.name} maxLength={24} placeholder="Seu nome"
            onChange={(e) => store.setName(e.target.value)} />
        </label>
      </section>

      {!standalone && (
        <section className="card install">
          <div className="card-head"><h3><Icon name="phone" size={18} /> Instalar no celular</h3></div>
          {installPrompt ? (
            <>
              <p>Adicione o ETHOS à tela inicial e use como app, mesmo sem internet.</p>
              <button className="btn btn-primary block" onClick={onInstall}>Instalar app</button>
            </>
          ) : (
            <ul className="howto">
              <li><b>iPhone (Safari):</b> toque em Compartilhar e depois em “Adicionar à Tela de Início”.</li>
              <li><b>Android (Chrome):</b> abra o menu ⋮ e toque em “Instalar app” ou “Adicionar à tela inicial”.</li>
            </ul>
          )}
        </section>
      )}

      <section className="card">
        <div className="card-head"><h3>Seus dados</h3></div>
        <p className="muted small">
          Tudo fica salvo só neste aparelho. Faça um backup de vez em quando pra não perder nada
          ou pra passar suas metas pra outro celular.
        </p>
        <div className="menu">
          <button onClick={() => exportJSON(store.state)}><Icon name="download" /> Exportar backup</button>
          <button onClick={() => fileRef.current?.click()}><Icon name="upload" /> Importar backup</button>
          <button className="danger" onClick={() => setConfirm(true)}><Icon name="trash" /> Apagar tudo</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        {msg && <p className="toast-inline">{msg}</p>}
      </section>

      <section className="card about">
        <h3>Sobre metas SMART</h3>
        <dl>
          <dt>S · Específica</dt><dd>Diz exatamente o que vai ser feito.</dd>
          <dt>M · Mensurável</dt><dd>Tem um número ou critério claro de chegada.</dd>
          <dt>A · Alcançável</dt><dd>Desafia, mas cabe na sua realidade.</dd>
          <dt>R · Relevante</dt><dd>Está ligada a algo que importa pra você.</dd>
          <dt>T · Temporal</dt><dd>Tem data pra acontecer.</dd>
        </dl>
        <p className="muted small center">ETHOS · versão 2.0</p>
      </section>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Apagar tudo?">
        <p className="muted">Todas as metas e registros deste aparelho serão apagados. Exporte um backup antes se quiser guardar.</p>
        <div className="grid2">
          <button className="btn btn-soft btn-lg" onClick={() => setConfirm(false)}>Cancelar</button>
          <button className="btn btn-danger btn-lg" onClick={() => { store.reset(); setConfirm(false); setMsg('Dados apagados.') }}>Apagar</button>
        </div>
      </Sheet>
    </div>
  )
}
