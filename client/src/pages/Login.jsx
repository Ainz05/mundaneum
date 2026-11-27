import { useState } from 'react'
import { api } from '../api.js'
import { Icon, Switch } from '../components/ui.jsx'
import { CITIES } from '../reference.js'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', city: 'Bruxelles', email: '', password: '', notifOn: true, erpEnabled: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const signup = mode === 'signup'

  const submit = async (e, demo) => {
    e?.preventDefault()
    setError(''); setBusy(true)
    try {
      const res = demo
        ? await api('/auth/login', { method: 'POST', body: { email: demo.email, password: 'demo1234' } })
        : signup
          ? await api('/auth/register', { method: 'POST', body: form })
          : await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } })
      onLogin(res.token, res.museum, demo?.tab)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh' }}>
      <div style={{ flex: '1 1 360px', minHeight: 260, background: 'linear-gradient(160deg,#2B3FA3,#1F2A44)', color: '#FBF7F0', padding: '40px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Icon name="logo" size={28} color="#E9A93B" /><span className="h" style={{ fontSize: 22 }}>Après-Rideau</span></div>
        <div>
          <h1 className="h" style={{ fontSize: 38, lineHeight: 1.1, marginBottom: 14 }}>Quand le rideau tombe, la matière continue.</h1>
          <p style={{ margin: 0, maxWidth: 420, lineHeight: 1.55, color: '#E6DDCF' }}>Le réseau privé des musées pour donner, réemployer et recycler les matériaux d’une exposition temporaire, et mesurer l’empreinte carbone de la clôture.</p>
        </div>
        <span className="chip" style={{ background: '#E9A93B', alignSelf: 'flex-start' }}>Compte privé</span>
      </div>
      <div style={{ flex: '1 1 380px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 20px' }}>
        <form className="card" onSubmit={submit} style={{ width: '100%', maxWidth: 440, padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="h" style={{ fontSize: 26 }}>{signup ? 'Créer le compte de votre musée' : 'Connexion'}</h2>
          {signup && <>
            <div><label className="lbl" htmlFor="mn">Nom du musée</label><input id="mn" className="inp" required value={form.name} onChange={set('name')} placeholder="Ex. Musée du Fil et de la Mémoire" /></div>
            <div><label className="lbl" htmlFor="ct">Ville du musée</label>
              <select id="ct" className="inp" value={form.city} onChange={set('city')}>{Object.keys(CITIES).map(c => <option key={c}>{c}</option>)}</select></div>
          </>}
          <div><label className="lbl" htmlFor="em">E-mail professionnel</label><input id="em" className="inp" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="equipe@musee.be" /></div>
          <div><label className="lbl" htmlFor="pw">Mot de passe</label><input id="pw" className="inp" type="password" required minLength={signup ? 8 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} /></div>
          {signup && <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Switch on={form.notifOn} onChange={(v) => setForm({ ...form, notifOn: v })} label="Activer les notifications de clôture" /><span style={{ fontSize: 14 }}>Activer les notifications de clôture</span></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Switch on={form.erpEnabled} onChange={(v) => setForm({ ...form, erpEnabled: v })} label="Activer MUNDAFLOW" /><span style={{ fontSize: 14 }}>Activer MUNDAFLOW, l’ERP de gestion <span className="muted">(facultatif, modifiable plus tard)</span></span></div>
            <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>Compte privé : les autres musées ne voient que les éléments que vous publiez sur le marché.</p>
          </>}
          {error && <div className="err" role="alert">{error}</div>}
          <button className="btn" type="submit" disabled={busy}>{signup ? 'Créer le compte' : 'Se connecter'}</button>
          <button className="btn2" type="button" onClick={() => { setMode(signup ? 'login' : 'signup'); setError('') }}>{signup ? 'J’ai déjà un compte' : 'Créer un compte pour mon musée'}</button>
          <div style={{ borderTop: '1px solid #E6DDCF', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="lbl" style={{ margin: 0 }}>Comptes de démonstration (mot de passe : demo1234)</span>
            <button className="btn2" type="button" style={{ borderStyle: 'dashed' }} disabled={busy} onClick={() => submit(null, { email: 'horizons@demo.be' })}>Muséum des Horizons (Bruxelles)</button>
            <button className="btn2" type="button" style={{ borderStyle: 'dashed' }} disabled={busy} onClick={() => submit(null, { email: 'mundaneum@demo.be', tab: 'erp' })}>Mundaneum (Mons) avec l’ERP activé</button>
          </div>
        </form>
      </div>
    </div>
  )
}
