import { api } from '../api.js'
import { Switch } from '../components/ui.jsx'
import { EMATRIX, EMOD, EROLES } from '../erp/erpData.js'

const MM = ['stocks', 'purchases', 'suppliers', 'events', 'budget']

export default function Settings({ me, setMe, say, fail, erpRole, setErpRole, go }) {
  const toggleErp = async (v) => {
    try {
      setMe(await api('/me', { method: 'PATCH', body: { erpEnabled: v } }))
      say(v ? 'MUNDAFLOW activé : le module apparaît dans la navigation.' : 'MUNDAFLOW désactivé : modules masqués, données conservées.')
    } catch (e) { fail(e) }
  }
  return (
    <div className="col" style={{ maxWidth: 860 }}>
      <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="lbl" style={{ margin: 0 }}>Modules</span>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <Switch on={me.erpEnabled} onChange={toggleErp} label="Activer MUNDAFLOW" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 700, fontSize: 17 }}>MUNDAFLOW · ERP <span className="chip">Facultatif</span></div>
            <p style={{ margin: 0, lineHeight: 1.5 }}>Stocks, achats, fournisseurs, événements et budget dans une base commune. Sans ce module, tout le reste d’Après-Rideau reste accessible.</p>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Le désactiver masque les modules : vos données sont conservées.</p>
            {me.erpEnabled && <button className="btn2" style={{ alignSelf: 'flex-start' }} onClick={() => go('erp')}>Ouvrir MUNDAFLOW</button>}
          </div>
        </div>
      </div>
      {me.erpEnabled && (
        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
            <div><span className="lbl" style={{ margin: 0 }}>Équipe</span><h2 className="h" style={{ fontSize: 20 }}>Accès par fonction</h2></div>
            <div style={{ minWidth: 240 }}><label className="lbl" htmlFor="er2">Voir en tant que… (démo)</label>
              <select id="er2" className="inp" value={erpRole} onChange={e => setErpRole(e.target.value)}>{Object.keys(EROLES).map(k => <option key={k} value={k}>{EROLES[k].l}</option>)}</select></div>
          </div>
          <div className="scroll">
            <table className="tbl" style={{ minWidth: 620 }}>
              <thead><tr><th>Fonction</th>{MM.map(m => <th key={m} style={{ textAlign: 'center' }}>{EMOD[m].l}</th>)}</tr></thead>
              <tbody>{Object.keys(EROLES).map(k => (
                <tr key={k} style={k === erpRole ? { background: '#FFF6E3' } : undefined}>
                  <td style={{ fontWeight: 700 }}>{EROLES[k].l}</td>
                  {MM.map(m => { const v = EMATRIX[k][m]; const t = v === '●' ? 'Complet' : v === '◐' ? 'Partiel' : 'Aucun'; return (
                    <td key={m} style={{ textAlign: 'center' }}><span style={{ fontSize: 18, color: v === '●' ? '#1F7A6D' : v === '◐' ? '#9A6A12' : '#5A6275' }} aria-hidden="true">{v}</span><span style={{ display: 'block', fontSize: 11 }} className="muted">{t}</span></td>) })}
                </tr>))}</tbody>
            </table>
          </div>
          <div className="muted" style={{ fontSize: 13 }}>Un module non autorisé est masqué de la navigation et du tableau de bord. En production, la fonction serait attribuée par l’administrateur à chaque membre de l’équipe.</div>
        </div>
      )}
    </div>
  )
}
