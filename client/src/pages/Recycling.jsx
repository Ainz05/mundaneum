import { useState } from 'react'
import { ALIASES, MATS, norm } from '../reference.js'

export default function Recycling() {
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState(null)
  const query = norm(q.trim())
  const hits = Object.keys(MATS).filter(k => !query || norm(MATS[k].l + ' ' + ALIASES[k]).includes(query))
  const key = picked && hits.includes(picked) ? picked : hits[0]
  const r = key ? MATS[key] : null

  return (
    <div className="col" style={{ maxWidth: 760 }}>
      <div><label className="lbl" htmlFor="rq">Quel matériau ?</label>
        <input id="rq" className="inp" style={{ minHeight: 56, fontSize: 18 }} value={q} onChange={e => { setQ(e.target.value); setPicked(null) }} placeholder="Ex. plexiglas, LED, carton, mousse…" /></div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {hits.map(k => (
          <button key={k} className="opt" aria-pressed={k === key} onClick={() => setPicked(k)}
            style={{ border: '2px solid ' + (k === key ? '#2B3FA3' : '#E6DDCF'), background: k === key ? '#EEF0FB' : '#fff', fontWeight: k === key ? 700 : 500 }}>{MATS[k].l}</button>
        ))}
      </div>
      {!r && <div className="card" style={{ padding: 24, textAlign: 'center' }}>Aucun matériau ne correspond à cette recherche.</div>}
      {r && (
        <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><h2 className="h" style={{ fontSize: 26 }}>{r.l}</h2><span className="chip" style={{ background: '#2A7FB8', color: '#fff' }}>{r.filiere}</span></div>
          <div><span className="lbl">Préparation</span><ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>{r.prep.map(p => <li key={p}>{p}</li>)}</ol></div>
          <div><span className="lbl">Où l’apporter</span><div>{r.where}</div></div>
          <div style={{ background: '#FFF6E3', borderRadius: 12, padding: '12px 14px', fontSize: 14 }}><b>Attention aux traitements :</b> {r.warn}</div>
          <div className="muted" style={{ fontSize: 12 }}>Filières indicatives, à vérifier auprès de votre intercommunale avant toute mise en production.</div>
        </div>
      )}
    </div>
  )
}
