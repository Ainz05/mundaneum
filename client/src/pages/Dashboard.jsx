import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { carbon, fmt, fmtDate } from '../reference.js'

export default function Dashboard({ me, go, fail }) {
  const [expos, setExpos] = useState(null)
  const [market, setMarket] = useState([])

  useEffect(() => {
    Promise.all([api('/exhibitions'), api('/market')])
      .then(([e, m]) => { setExpos(e); setMarket(m) })
      .catch(fail)
  }, [fail])

  if (!expos) return <p>Chargement…</p>

  const all = expos.flatMap(e => e.materials)
  const pendingKg = all.filter(m => !m.destination).reduce((a, m) => a + m.kg, 0)
    + market.filter(i => i.own && !i.claimed).reduce((a, i) => a + i.kg, 0)
  const avoided = expos.reduce((a, e) => { const c = carbon(e.materials); return a + c.before - c.after }, 0)
  const todo = market.filter(i => i.own && !i.claimed).sort((a, b) => new Date(a.availableUntil) - new Date(b.availableUntil))
  const daysLeft = (d) => Math.ceil((new Date(d) - new Date()) / 86400000)

  return (
    <div className="col" style={{ gap: 20 }}>
      <div className="gr">
        <div className="card" style={{ padding: 18 }}><span className="lbl">Expositions actives</span><div className="h" style={{ fontSize: 40 }}>{expos.filter(e => e.status === 'active').length}</div></div>
        <div className="card" style={{ padding: 18 }}><span className="lbl">Kg en attente de destination</span><div className="h" style={{ fontSize: 40 }}>{fmt(pendingKg)} <span style={{ fontSize: 16, fontFamily: 'DM Sans' }}>kg</span></div></div>
        <div className="card" style={{ padding: 18, background: '#FFF6E3' }}><span className="lbl">kgCO₂e évités (toutes expositions)</span><div className="h" style={{ fontSize: 40 }}>{fmt(avoided)}</div></div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h2 className="h" style={{ fontSize: 22 }}>Vos expositions</h2>
        <button className="btn" onClick={() => go('expos', { create: true })}>+ Nouvelle exposition</button>
      </div>
      <div className="gr">
        {expos.map(e => {
          const done = e.materials.filter(m => m.destination).length
          return (
            <button key={e.id} className="card lift" style={{ textAlign: 'left', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }} onClick={() => go('expos', { id: e.id })}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
                <span className="h" style={{ fontSize: 20 }}>{e.title}</span>
                <span className="chip" style={e.status === 'active' ? { background: '#E9A93B' } : { background: '#1F7A6D', color: '#fff' }}>{e.status === 'active' ? 'En cours' : 'Terminée'}</span>
              </div>
              <div className="muted" style={{ fontSize: 13 }}>{e.dates} · {e.materials.length} matériaux · {fmt(e.materials.reduce((a, m) => a + m.kg, 0))} kg</div>
              <div>
                <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}><span>Matériaux classés</span><span>{done}/{e.materials.length}</span></div>
                <div className="bar"><div style={{ background: '#2B3FA3', width: (e.materials.length ? done / e.materials.length * 100 : 0) + '%' }} /></div>
              </div>
            </button>
          )
        })}
      </div>

      {todo.length > 0 && <>
        <h2 className="h" style={{ fontSize: 22 }}>À traiter</h2>
        <div className="col" style={{ gap: 10 }}>
          {todo.map(i => (
            <div key={i.id} className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span className="chip" style={daysLeft(i.availableUntil) <= 2 ? { background: '#8B2E3C', color: '#fff' } : { background: '#E9A93B' }}>Jusqu’au {fmtDate(i.availableUntil, false)}</span>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontWeight: 700 }}>{i.name} · {i.kg} kg</div>
                <div className="muted" style={{ fontSize: 13 }}>Disponible du {fmtDate(i.availableFrom)} au {fmtDate(i.availableUntil)}. Sans preneur, il passera ensuite en « À jeter ».</div>
              </div>
            </div>
          ))}
        </div>
      </>}
      {me.erpEnabled && (
        <div className="card" style={{ padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 200 }}><b>MUNDAFLOW</b> est activé : stocks, achats, fournisseurs, événements et budget.</span>
          <button className="btn2" onClick={() => go('erp')}>Ouvrir l’ERP</button>
        </div>
      )}
    </div>
  )
}
