import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { DEST, ORD, carbon, fmt } from '../reference.js'

export default function Carbon({ fail }) {
  const [expos, setExpos] = useState(null)
  const [id, setId] = useState(null)
  useEffect(() => { api('/exhibitions').then(e => { setExpos(e); setId(e[0]?.id ?? null) }).catch(fail) }, [fail])

  if (!expos) return <p>Chargement…</p>
  if (!expos.length) return <div className="card" style={{ padding: 24 }}>Créez une exposition pour calculer son bilan carbone.</div>
  const expo = expos.find(e => e.id === id) || expos[0]
  const c = carbon(expo.materials)
  const max = Math.max(c.before, c.after, 1)
  const Seg = ({ seg }) => ORD.filter(d => seg[d] > 0).map(d => <div key={d} title={`${DEST[d].l} : ${Math.round(seg[d])} kgCO₂e`} style={{ background: DEST[d].c, width: seg[d] / max * 100 + '%' }} />)

  return (
    <div className="col" style={{ gap: 18 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {expos.map(e => <button key={e.id} className="opt" aria-pressed={e.id === expo.id} onClick={() => setId(e.id)}
          style={{ border: '2px solid ' + (e.id === expo.id ? '#2B3FA3' : '#E6DDCF'), background: e.id === expo.id ? '#EEF0FB' : '#fff', fontWeight: e.id === expo.id ? 700 : 500 }}>{e.title}</button>)}
      </div>
      <div className="card" style={{ padding: 24, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', justifyContent: 'space-between' }}>
        <div><span className="lbl">Empreinte de la clôture · {expo.title}</span><div className="h" style={{ fontSize: 56, lineHeight: 1 }}>{fmt(c.after)} <span style={{ fontSize: 20, fontFamily: 'DM Sans', fontWeight: 500 }}>kgCO₂e</span></div></div>
        {c.has && <span className="chip" style={{ background: '#E9A93B', fontSize: 18, padding: '8px 16px' }}>−{c.pct} %</span>}
      </div>
      {c.unclassified > 0 && <div className="muted" style={{ fontSize: 14 }}>{c.unclassified} matériau(x) pas encore classé(s) : ils ne sont pas comptés dans ce bilan.</div>}
      <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {[['Avant : tout incinéré ou jeté', c.before, c.segB], ['Après : vos destinations', c.after, c.segA]].map(([l, v, seg]) => (
          <div key={l}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}><b>{l}</b><span>{fmt(v)} kgCO₂e</span></div>
            <div style={{ display: 'flex', height: 28, borderRadius: 8, overflow: 'hidden', background: '#F3ECDF' }}><Seg seg={seg} /></div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13 }}>
          {ORD.map(d => <span key={d} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: DEST[d].c }} />{DEST[d].l}</span>)}
        </div>
      </div>
      <div className="card scroll" style={{ padding: '8px 4px' }}>
        <table className="tbl" style={{ minWidth: 520 }}>
          <thead><tr><th>Matériau</th><th>kg</th><th>Destination</th><th style={{ textAlign: 'right' }}>kgCO₂e</th></tr></thead>
          <tbody>{c.lines.map(l => <tr key={l.id}><td>{l.name}</td><td>{l.kg}</td><td>{l.dest}</td><td style={{ textAlign: 'right', fontWeight: 700 }}>{l.co2 < 10 ? l.co2.toFixed(1) : fmt(l.co2)}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="muted" style={{ fontSize: 12 }}>Valeurs indicatives de démonstration (kgCO₂e par kg selon matériau et destination), sans valeur scientifique.</div>
    </div>
  )
}
