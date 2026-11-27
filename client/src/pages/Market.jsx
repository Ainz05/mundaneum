import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Chip, Modal } from '../components/ui.jsx'
import { CONDS, CORD, MATS, dist, fmtDate, fmtDateTime, norm, tint } from '../reference.js'

const SLOTS = ['Lundi, 9h–12h', 'Mercredi, 14h–17h', 'Vendredi, 9h–12h']

export default function Market({ me, setMe, say, fail, refreshUnread }) {
  const [items, setItems] = useState(null)
  const [ledger, setLedger] = useState([])
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('all')
  const [cond, setCond] = useState('all')
  const [radius, setRadius] = useState(200)
  const [sel, setSel] = useState({})
  const [contact, setContact] = useState(false)

  const load = useCallback(() => {
    Promise.all([api('/market'), api('/points')]).then(([m, p]) => { setItems(m); setLedger(p) }).catch(fail)
  }, [fail])
  useEffect(() => { load() }, [load])

  if (!items) return <p>Chargement…</p>

  const dOf = (i) => (i.own ? 0 : dist(me.city, i.city))
  const words = norm(q).split(/\s+/).filter(Boolean)
  const hay = (i) => norm([i.name, MATS[i.kind].l, CONDS[i.condition].l, i.owner, i.city, i.treatments.join(' '), i.treatments.length ? '' : 'aucun traitement'].join(' '))
  const list = items
    .filter(i => (kind === 'all' || i.kind === kind)
      && (cond === 'all' || CORD.indexOf(i.condition) <= CORD.indexOf(cond))
      && words.every(w => hay(i).includes(w))
      && (radius >= 200 || dOf(i) <= radius))
    .sort((a, b) => dOf(a) - dOf(b))
  const selected = items.filter(i => sel[i.id] && !i.own && !i.claimed)
  const cost = Math.round(selected.reduce((a, i) => a + i.kg, 0))
  const lacking = cost > me.points
  const now = new Date()

  return (
    <div className="col">
      <div className="row">
        <div style={{ flex: '1 1 100%', display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 260px' }}><label className="lbl" htmlFor="mq">Rechercher</label>
            <input id="mq" type="search" className="inp" style={{ minHeight: 52, fontSize: 16 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Mots-clés : plexiglas, cimaises, Liège, peinture…" /></div>
          {q && <button className="btn2" style={{ minHeight: 52 }} onClick={() => setQ('')}>Effacer</button>}
        </div>
        <div style={{ flex: '1 1 200px', maxWidth: 260 }}><label className="lbl" htmlFor="cf">État minimum</label>
          <select id="cf" className="inp" value={cond} onChange={e => setCond(e.target.value)}>
            <option value="all">Tous les états</option><option value="neuf">Neuf uniquement</option><option value="tb">Très bon état ou mieux</option><option value="bon">Bon état ou mieux</option><option value="use">Usé ou mieux</option>
          </select></div>
        <div style={{ flex: '1 1 200px', maxWidth: 300 }}><label className="lbl" htmlFor="mf">Filtrer par matériau</label>
          <select id="mf" className="inp" value={kind} onChange={e => setKind(e.target.value)}>
            <option value="all">Tous les matériaux</option>{Object.keys(MATS).map(k => <option key={k} value={k}>{MATS[k].l}</option>)}
          </select></div>
        <div style={{ flex: '1 1 260px', maxWidth: 380 }}><label className="lbl" htmlFor="rad">Distance : {radius >= 200 ? 'sans limite' : 'jusqu’à ' + radius + ' km'}</label>
          <input id="rad" type="range" min="25" max="200" step="25" value={radius} onChange={e => setRadius(Number(e.target.value))} style={{ width: '100%', minHeight: 44, accentColor: '#2B3FA3' }} />
          <div className="muted" style={{ fontSize: 12 }}>Depuis {me.city}, à vol d’oiseau. Curseur à fond : sans limite.</div></div>
        <div className="muted" style={{ fontSize: 14, paddingBottom: 12 }}>{list.length} élément(s) dans votre zone</div>
      </div>

      <div className="card" style={{ padding: '16px 18px', display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', background: '#FFF6E3' }}>
        <div><span className="lbl" style={{ margin: 0 }}>Vos points</span><span className="h" style={{ fontSize: 36 }}>{me.points}</span></div>
        <div style={{ flex: '1 1 280px', fontSize: 14, lineHeight: 1.5 }}>Récupérer un élément coûte <b>1 point par kg</b>. Chaque kg que vous donnez vous rapporte <b>1 point</b> dès qu’un musée le demande. Donnez pour pouvoir prendre : personne ne vide le marché sans y déposer.</div>
      </div>

      {list.length === 0 && <div className="card" style={{ padding: 32, textAlign: 'center' }}>Aucun élément ne correspond. Essayez d’autres mots-clés, élargissez la distance ou changez de filtre.</div>}
      <div className="gr">
        {list.map(i => {
          const on = !!sel[i.id]
          const left = Math.ceil((new Date(i.availableUntil) - now) / 86400000)
          const future = new Date(i.availableFrom) > now
          return (
            <div key={i.id} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, border: '2px solid ' + (on ? '#2B3FA3' : '#E6DDCF') }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{i.name}</div>
                <Chip style={i.claimed ? { background: '#1F7A6D', color: '#fff' } : left <= 3 ? { background: '#8B2E3C', color: '#fff' } : { background: '#E9A93B' }}>{i.claimed ? 'Demandé' : 'Jusqu’au ' + fmtDate(i.availableUntil, false)}</Chip>
              </div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{future ? `Disponible à partir du ${fmtDate(i.availableFrom)} jusqu’au ${fmtDate(i.availableUntil)}` : `Disponible du ${fmtDate(i.availableFrom)} au ${fmtDate(i.availableUntil)}`}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><Chip style={tint(CONDS[i.condition].c)}>État : {CONDS[i.condition].l}</Chip><span className="muted" style={{ fontSize: 12 }}>{CONDS[i.condition].d}</span></div>
              <div className="muted" style={{ fontSize: 13 }}>{MATS[i.kind].l} · {i.kg} kg · <b style={{ color: '#1F2A44' }}>{i.own ? `+${Math.round(i.kg)} pts si récupéré` : `${Math.round(i.kg)} pts`}</b></div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{(i.treatments.length ? i.treatments : ['Aucun traitement']).map(t => <span key={t} className="chip">{t}</span>)}</div>
              <div style={{ fontSize: 13 }}><b>{i.own ? 'Vous' : i.owner}</b> · {i.city} · <b>{i.own ? 'chez vous' : dOf(i) + ' km'}</b><br />
                <span className="muted">{i.own ? (i.claimed ? 'Un musée a demandé cet élément.' : 'Contacts masqués pour les autres musées.') : i.claimedByMe ? `Demande envoyée. Contact : ${i.ownerEmail}` : 'Contact visible après votre demande.'}</span></div>
              {!i.own && !i.claimed && <button className="btn2" aria-pressed={on} style={on ? { borderColor: '#2B3FA3', background: '#EEF0FB', fontWeight: 700 } : undefined} onClick={() => setSel({ ...sel, [i.id]: !on })}>{on ? '✓ Sélectionné' : 'Je veux récupérer'}</button>}
              {i.own && <span className="chip" style={{ background: '#E9A93B', alignSelf: 'flex-start' }}>Votre don</span>}
            </div>
          )
        })}
      </div>

      <div className="card" style={{ padding: '16px 18px' }}>
        <h2 className="h" style={{ fontSize: 18, marginBottom: 8 }}>Journal des points</h2>
        {ledger.map(l => (
          <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: '1px solid #E6DDCF', fontSize: 14 }}>
            <span>{l.text}<span className="muted" style={{ display: 'block', fontSize: 12 }}>{fmtDateTime(l.createdAt)}</span></span>
            <b style={{ color: l.delta > 0 ? '#1F7A6D' : '#8B2E3C' }}>{l.delta > 0 ? '+' : ''}{l.delta}</b>
          </div>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="sbar card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: '#1F2A44', color: '#fff' }}>
          <span style={{ fontWeight: 700 }}>{selected.length} élément(s) · {cost} points
            {lacking && <span style={{ fontWeight: 400, display: 'block', fontSize: 13, color: '#FFD9A0' }}>Il vous manque {cost - me.points} points : donnez des matériaux pour en gagner.</span>}</span>
          <button className="btn" disabled={lacking} style={{ background: '#E9A93B', borderColor: '#E9A93B', color: '#1F2A44' }} onClick={() => setContact(true)}>Contacter le propriétaire</button>
        </div>
      )}

      {contact && <ContactModal selected={selected} cost={cost} me={me} onClose={() => setContact(false)}
        onSent={(museum) => { setMe(museum); setSel({}); setContact(false); load(); refreshUnread(); say('Demande envoyée aux propriétaires.') }} fail={fail} />}
    </div>
  )
}

function ContactModal({ selected, cost, me, onClose, onSent, fail }) {
  const [message, setMessage] = useState('Bonjour, nous aimerions récupérer ces éléments pour notre prochaine exposition. Pouvez-vous confirmer leur disponibilité ?')
  const [slot, setSlot] = useState(SLOTS[0])
  const [busy, setBusy] = useState(false)
  const send = async () => {
    setBusy(true)
    try { onSent(await api('/market/requests', { method: 'POST', body: { materialIds: selected.map(i => i.id), message, slot } })) }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  return (
    <Modal title="Demande de récupération" onClose={onClose} width={520}
      footer={<><button className="btn2" onClick={onClose}>Annuler</button><button className="btn" disabled={busy} onClick={send}>Envoyer la demande</button></>}>
      <div className="muted" style={{ fontSize: 14 }}>{selected.map(i => `${i.name} (${i.owner})`).join(' · ')}</div>
      <div style={{ fontSize: 14, background: '#FFF6E3', borderRadius: 10, padding: '10px 12px' }}>Cette demande vous coûte <b>{cost} points</b> (solde après envoi : {me.points - cost}).</div>
      <div><label className="lbl" htmlFor="ms">Message</label><textarea id="ms" className="inp" style={{ minHeight: 110 }} value={message} onChange={e => setMessage(e.target.value)} /></div>
      <div><label className="lbl" htmlFor="sl">Créneau de retrait</label><select id="sl" className="inp" value={slot} onChange={e => setSlot(e.target.value)}>{SLOTS.map(s => <option key={s}>{s}</option>)}</select></div>
    </Modal>
  )
}
