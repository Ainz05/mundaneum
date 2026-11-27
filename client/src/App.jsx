import { useCallback, useEffect, useRef, useState } from 'react'
import { api, getToken, setToken } from './api.js'
import { Icon } from './components/ui.jsx'
import { EMOD, EORD, EROLES } from './erp/erpData.js'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Exhibitions from './pages/Exhibitions.jsx'
import Market from './pages/Market.jsx'
import Recycling from './pages/Recycling.jsx'
import Carbon from './pages/Carbon.jsx'
import Notifications from './pages/Notifications.jsx'
import Settings from './pages/Settings.jsx'
import Erp from './erp/Erp.jsx'

const NAV = [
  ['home', 'Accueil'], ['expos', 'Expositions'], ['market', 'Marché'], ['recycle', 'Recyclage'], ['carbon', 'Bilan CO₂'],
]
const TITLES = { home: 'Tableau de bord', expos: 'Expositions', market: 'Marché des déchets', recycle: 'Méthodes de recyclage', carbon: 'Bilan carbone', notifs: 'Notifications', settings: 'Paramètres', erp: 'MUNDAFLOW' }
const ICON_OF = { home: 'home', expos: 'expos', market: 'market', recycle: 'recycle', carbon: 'carbon' }

export default function App() {
  const [me, setMe] = useState(null)
  const [booting, setBooting] = useState(!!getToken())
  const [tab, setTab] = useState('home')
  const [params, setParams] = useState({})
  const [toast, setToast] = useState('')
  const [unread, setUnread] = useState(0)
  const [erpModule, setErpModule] = useState('dash')
  const [erpRole, setErpRole] = useState('admin')
  const toastTimer = useRef(null)

  const say = useCallback((text) => {
    setToast(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3500)
  }, [])

  const fail = useCallback((e) => {
    if (e?.status === 401) { setMe(null); return }
    say(e?.message || 'Une erreur est survenue.')
  }, [say])

  const go = useCallback((t, p = {}) => { setTab(t); setParams(p); window.scrollTo(0, 0) }, [])

  const refreshMe = useCallback(async () => {
    try { const m = await api('/me'); setMe(m); return m } catch (e) { fail(e) }
  }, [fail])

  const refreshUnread = useCallback(async () => {
    try { const list = await api('/notifications'); setUnread(list.filter(n => !n.read).length) } catch { /* silencieux */ }
  }, [])

  useEffect(() => {
    if (!getToken()) return
    api('/me').then(setMe).catch(() => setToken(null)).finally(() => setBooting(false))
  }, [])

  useEffect(() => {
    if (!me?.id) return
    refreshUnread()
    const id = setInterval(refreshUnread, 30000)
    return () => clearInterval(id)
  }, [me?.id, refreshUnread])

  const onLogin = (token, museum, startTab = 'home') => {
    setToken(token); setMe(museum); setErpModule('dash'); go(startTab)
  }
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch { /* déjà déconnecté */ }
    setToken(null); setMe(null); go('home')
  }

  if (booting) return <div style={{ padding: 40 }}>Chargement…</div>
  if (!me) return <Login onLogin={onLogin} />

  const inErp = me.erpEnabled && tab === 'erp'
  const allowed = EROLES[erpRole].m
  const ctx = { me, setMe, refreshMe, say, fail, go, params, refreshUnread, erpRole, setErpRole, erpModule, setErpModule }
  const goErp = (m) => { setErpModule(m); go('erp') }
  const bottom = inErp
    ? [{ k: 'site', l: 'Site', icon: 'back', on: false, act: () => go('home') },
       ...['dash', 'stocks', 'purchases', 'events'].filter(m => allowed.includes(m)).map(m => ({ k: m, l: EMOD[m].s, icon: m, on: erpModule === m, act: () => goErp(m) }))]
    : NAV.map(([k, l]) => ({ k, l, icon: ICON_OF[k], on: tab === k, act: () => go(k) }))

  return (
    <div className="shell">
      <aside className="side" aria-label="Navigation principale">
        <div style={{ padding: '4px 8px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="logo" size={24} color="#B94A33" /><span className="h" style={{ fontSize: 20 }}>Après-Rideau</span></div>
          <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 12, background: '#F3ECDF' }}>
            <div className="lbl" style={{ margin: 0 }}>Compte</div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{me.name}</div>
            <div style={{ fontSize: 13, marginTop: 6 }}><b>{me.points} points</b> d’échange</div>
          </div>
        </div>
        {NAV.map(([k, l]) => (
          <button key={k} className={'nv snv' + (tab === k ? ' on' : '')} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
            <Icon name={ICON_OF[k]} /><span>{l}</span>
          </button>
        ))}
        {me.erpEnabled && <>
          <div className="lbl" style={{ borderTop: '1px solid #E6DDCF', margin: '10px 0 2px', padding: '14px 12px 0' }}>Gestion · MUNDAFLOW</div>
          {EORD.filter(m => allowed.includes(m)).map(m => (
            <button key={m} className={'nv snv' + (tab === 'erp' && erpModule === m ? ' on' : '')} onClick={() => goErp(m)}>
              <Icon name={m} /><span>{EMOD[m].l}</span>
            </button>
          ))}
          <div style={{ padding: '6px 12px' }}><span className="chip">{EROLES[erpRole].l}</span></div>
        </>}
        <div style={{ flex: 1 }} />
        <button className={'nv snv' + (tab === 'notifs' ? ' on' : '')} onClick={() => go('notifs')}>
          <Icon name="bell" /><span>Notifications</span>{unread > 0 && <span className="chip" style={{ background: '#E9A93B', marginLeft: 'auto' }}>{unread}</span>}
        </button>
        <button className={'nv snv' + (tab === 'settings' ? ' on' : '')} onClick={() => go('settings')}><Icon name="gear" /><span>Paramètres</span></button>
        <button className="nv snv" onClick={logout}><Icon name="logout" /><span>Se déconnecter</span></button>
      </aside>

      <main className="main">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          <div><div className="lbl" style={{ margin: 0 }}>{me.name}</div><h1 className="h" style={{ fontSize: 30, lineHeight: 1.1 }}>{TITLES[tab]}</h1></div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {me.erpEnabled && (
              <button className="chip" onClick={() => (tab === 'erp' ? go('home') : goErp(erpModule))}
                style={{ minHeight: 44, padding: '0 14px', fontSize: 12, ...(tab === 'erp' ? { background: '#EEF0FB', color: '#2B3FA3', border: '1px solid #2B3FA3' } : { background: '#1F2A44', color: '#fff' }) }}>
                {tab === 'erp' ? '← Après-Rideau' : 'ERP · MUNDAFLOW'}
              </button>
            )}
            <button className="chip" style={{ background: '#E9A93B', fontSize: 13, padding: '0 14px', minHeight: 44 }} onClick={() => go('market')} aria-label="Vos points : voir le marché">{me.points} pts</button>
            <button className="btn2" onClick={() => go('settings')} aria-label="Paramètres" style={{ width: 48, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="gear" /></button>
            <button className="btn2" onClick={() => go('notifs')} aria-label="Notifications" style={{ position: 'relative', width: 48, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="bell" />
              {unread > 0 && <span style={{ position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, borderRadius: 999, background: '#B94A33', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{unread}</span>}
            </button>
          </div>
        </div>

        {tab === 'home' && <Dashboard {...ctx} />}
        {tab === 'expos' && <Exhibitions {...ctx} />}
        {tab === 'market' && <Market {...ctx} />}
        {tab === 'recycle' && <Recycling />}
        {tab === 'carbon' && <Carbon {...ctx} />}
        {tab === 'notifs' && <Notifications {...ctx} />}
        {tab === 'settings' && <Settings {...ctx} />}
        {inErp && <Erp {...ctx} />}
      </main>

      <nav className="bottom" aria-label="Navigation mobile">
        {bottom.map(b => (
          <button key={b.k} className={'nv' + (b.on ? ' on' : '')} onClick={b.act}><Icon name={b.icon} /><span>{b.l}</span></button>
        ))}
      </nav>

      <div aria-live="polite">{toast && <div className="toast">{toast}</div>}</div>
    </div>
  )
}
