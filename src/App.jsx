import { useEffect, useState, useCallback } from 'react'
import { useStore } from './lib/store.js'
import { TabBar } from './components/ui.jsx'
import Home from './screens/Home.jsx'
import GoalDetail from './screens/GoalDetail.jsx'
import GoalWizard from './screens/GoalWizard.jsx'
import Stats from './screens/Stats.jsx'
import Settings from './screens/Settings.jsx'

function parseRoute(hash) {
  const h = (hash || '').replace(/^#/, '') || '/'
  const parts = h.split('/').filter(Boolean)
  if (parts[0] === 'meta' && parts[1]) return { name: 'detail', id: parts[1] }
  if (parts[0] === 'nova') return { name: 'new' }
  if (parts[0] === 'editar' && parts[1]) return { name: 'edit', id: parts[1] }
  if (parts[0] === 'progresso') return { name: 'stats' }
  if (parts[0] === 'ajustes') return { name: 'settings' }
  return { name: 'home' }
}

export default function App() {
  const store = useStore()
  const [route, setRoute] = useState(() => parseRoute(location.hash))
  const [installPrompt, setInstallPrompt] = useState(null)

  useEffect(() => {
    const onHash = () => {
      setRoute(parseRoute(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    const onBip = (e) => { e.preventDefault(); setInstallPrompt(e) }
    window.addEventListener('beforeinstallprompt', onBip)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('beforeinstallprompt', onBip)
    }
  }, [])

  const go = useCallback((href, opts = {}) => {
    if (opts.replace) {
      history.replaceState(null, '', href)
      setRoute(parseRoute(href))
      window.scrollTo(0, 0)
    } else if (location.hash !== href) {
      location.hash = href
    }
  }, [])

  const onInstall = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    await installPrompt.userChoice.catch(() => {})
    setInstallPrompt(null)
  }

  const tab = route.name === 'stats' ? 'stats' : route.name === 'settings' ? 'settings' : 'home'
  const showTabs = ['home', 'stats', 'settings'].includes(route.name)

  let screen
  switch (route.name) {
    case 'detail': screen = <GoalDetail key={route.id} store={store} go={go} id={route.id} />; break
    case 'new': screen = <GoalWizard key="new" store={store} go={go} />; break
    case 'edit': screen = <GoalWizard key={`e-${route.id}`} store={store} go={go} editId={route.id} />; break
    case 'stats': screen = <Stats store={store} go={go} />; break
    case 'settings': screen = <Settings store={store} installPrompt={installPrompt} onInstall={onInstall} />; break
    default: screen = <Home store={store} go={go} />
  }

  return (
    <div className={`app ${showTabs ? 'has-tabs' : ''}`}>
      <main className="view" key={route.name + (route.id || '')}>{screen}</main>
      {showTabs && <TabBar tab={tab} go={go} />}
    </div>
  )
}
