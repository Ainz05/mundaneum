import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Chip, Empty, Modal, Pills } from '../components/ui.jsx'
import { CONDS, CORD, DEST, DISPOSE, MATS, ORD, TREATS, carbon, fmt, tint } from '../reference.js'

const destOptions = ORD.map(k => ({ k, l: DEST[k].l, c: DEST[k].c }))
const noBurn = (kind) => (k) => (k === 'burn' && MATS[kind].f.burn == null ? MATS[kind].why : null)

export default function Exhibitions({ params, go, say, fail, refreshMe, refreshUnread }) {
  const [expos, setExpos] = useState(null)
  const [openId, setOpenId] = useState(params.id ?? null)
  const [sub, setSub] = useState('materials')
  const [adding, setAdding] = useState(false)
  const [creating, setCreating] = useState(!!params.create)
  const [closing, setClosing] = useState(false)

  const load = useCallback(() => api('/exhibitions').then(setExpos).catch(fail), [fail])
  useEffect(() => { load() }, [load])
  useEffect(() => { setOpenId(params.id ?? null); setCreating(!!params.create) }, [params])

  if (!expos) return <p>Chargement…</p>
  const cur = expos.find(e => e.id === openId)

  const setDest = async (m, destination) => {
    try { await api('/materials/' + m.id, { method: 'PATCH', body: { destination } }); load() } catch (e) { fail(e) }
  }
  const remove = async (m) => {
    try { await api('/materials/' + m.id, { method: 'DELETE' }); load(); say('Matériau retiré.') } catch (e) { fail(e) }
  }
  const suggest = async () => {
    try { await api(`/exhibitions/${cur.id}/suggest`, { method: 'POST' }); load() } catch (e) { fail(e) }
  }
  const demoClaim = async () => {
    try { const r = await api(`/exhibitions/${cur.id}/demo/claim`, { method: 'POST' }); say(`Don récupéré : +${r.gain} points pour votre musée.`); refreshMe(); refreshUnread(); load() } catch (e) { fail(e) }
  }
  const demoAdvance = async () => {
    try { const r = await api(`/exhibitions/${cur.id}/demo/advance`, { method: 'POST' }); say(r.expired ? `${r.expired} élément(s) non récupéré(s) : classés « À jeter ».` : '7 jours passent : la fin de disponibilité approche.'); refreshUnread(); load() } catch (e) { fail(e) }
  }

  // ----- Liste -----
  if (!cur) return (
    <div className="col">
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="btn" onClick={() => setCreating(true)}>+ Nouvelle exposition</button></div>
      {expos.length === 0 && <Empty action={<button className="btn" onClick={() => setCreating(true)}>Créer une exposition</button>}>Aucune exposition pour l’instant.</Empty>}
      <div className="gr">
        {expos.map(e => (
          <button key={e.id} className="card lift" style={{ textAlign: 'left', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }} onClick={() => { setOpenId(e.id); setSub('materials') }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
              <span className="h" style={{ fontSize: 20 }}>{e.title}</span>
              <span className="chip" style={e.status === 'active' ? { background: '#E9A93B' } : { background: '#1F7A6D', color: '#fff' }}>{e.status === 'active' ? 'En cours' : 'Terminée'}</span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>{e.dates} · {e.materials.length} matériaux · {fmt(e.materials.reduce((a, m) => a + m.kg, 0))} kg</div>
          </button>
        ))}
      </div>
      {creating && <NewExpo onClose={() => setCreating(false)} onDone={(e) => { setCreating(false); load(); setOpenId(e.id); say('Exposition créée. Ajoutez vos matériaux à l’avance.') }} fail={fail} />}
    </div>
  )

  // ----- Détail -----
  const active = cur.status === 'active'
  const kg = cur.materials.reduce((a, m) => a + m.kg, 0)
  const unclassified = cur.materials.filter(m => !m.destination).length

  return (
    <div className="col">
      <button className="btn2" style={{ alignSelf: 'flex-start' }} onClick={() => { setOpenId(null); go('expos') }}>← Toutes les expositions</button>
      <div className="card" style={{ padding: 20, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><h2 className="h" style={{ fontSize: 26 }}>{cur.title}</h2><span className="chip" style={active ? { background: '#E9A93B' } : { background: '#1F7A6D', color: '#fff' }}>{active ? 'En cours' : 'Terminée'}</span></div>
          <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>{cur.dates} · {cur.materials.length} matériaux · {fmt(kg)} kg</div>
        </div>
        {active && <button className="btnx" onClick={() => setClosing(true)}>Clôturer l’exposition</button>}
        {!active && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn2" onClick={demoClaim}>Démo : simuler une demande</button>
          <button className="btn2" onClick={demoAdvance}>Démo : avancer de 7 jours</button>
        </div>}
      </div>

      <div role="tablist" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[['materials', 'Matériaux'], ['dest', 'Destinations']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={sub === k} className="btn2" style={sub === k ? { borderColor: '#2B3FA3', background: '#EEF0FB', fontWeight: 700 } : undefined} onClick={() => setSub(k)}>{l}</button>
        ))}
      </div>

      {sub === 'materials' && <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="muted" style={{ fontSize: 14 }}>Listez à l’avance tout ce qui est utilisé, avec peintures, colles et autres traitements.</span>
          {active && <button className="btn" onClick={() => setAdding(true)}>+ Matériau</button>}
        </div>
        {cur.materials.length === 0 && <Empty action={active && <button className="btn" onClick={() => setAdding(true)}>Ajoutez votre premier matériau</button>}>Aucun matériau pour l’instant.</Empty>}
        <div className="col" style={{ gap: 10 }}>
          {cur.materials.map(m => (
            <div key={m.id} className="card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <div><b style={{ fontSize: 16 }}>{m.name}</b> <span className="muted" style={{ fontSize: 14 }}>· {MATS[m.kind].l} · {m.kg} kg</span> <Chip style={tint(CONDS[m.condition].c)}>{CONDS[m.condition].l}</Chip></div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Chip style={m.destination ? tint(DEST[m.destination].c) : { background: '#FFF6E3' }}>{m.destination ? DEST[m.destination].l : 'À classer'}</Chip>
                  {active && <button className="btn2" style={{ minHeight: 36, padding: '0 10px', fontSize: 13 }} onClick={() => remove(m)}>Retirer</button>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{(m.treatments.length ? m.treatments : ['Aucun traitement']).map(t => <span key={t} className="chip">{t}</span>)}</div>
              {m.spec && <div className="muted" style={{ fontSize: 13 }}>Spécificités : {m.spec}</div>}
            </div>
          ))}
        </div>
      </>}

      {sub === 'dest' && <>
        <span className="muted" style={{ fontSize: 14 }}>Classez chaque matériau selon ce que vous voulez en faire. Les choix incompatibles sont désactivés avec une explication.</span>
        {active && <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="btn2" onClick={suggest}>Appliquer les suggestions</button></div>}
        <DestinationList materials={cur.materials} onPick={active ? setDest : null} />
      </>}

      {adding && <AddMaterial expoId={cur.id} onClose={() => setAdding(false)} onDone={() => { setAdding(false); load(); say('Matériau ajouté à l’exposition.') }} fail={fail} />}
      {closing && <CloseWizard expo={cur} unclassified={unclassified} setDest={setDest} suggest={suggest} onClose={() => setClosing(false)}
        onDone={() => { setClosing(false); load(); refreshUnread(); say('Exposition clôturée. Les musées abonnés sont notifiés.') }} fail={fail} />}
    </div>
  )
}

function DestinationList({ materials, onPick }) {
  return (
    <div className="col" style={{ gap: 10 }}>
      {materials.map(m => (
        <div key={m.id} className="card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 700 }}>{m.name} <span className="muted" style={{ fontWeight: 400, fontSize: 14 }}>· {m.kg} kg · {m.treatments.length ? m.treatments.join(', ') : 'Aucun traitement'}</span></div>
          {onPick
            ? <Pills options={destOptions} value={m.destination} onChange={(k) => onPick(m, k)} disabledReason={noBurn(m.kind)} />
            : <Chip style={m.destination ? tint(DEST[m.destination].c) : { background: '#FFF6E3' }}>{m.destination ? DEST[m.destination].l : 'À classer'}</Chip>}
          {MATS[m.kind].why && <div style={{ fontSize: 13, color: '#8B2E3C' }}>{MATS[m.kind].why}</div>}
          {m.destination === 'trash' && <div style={{ fontSize: 13, background: '#FBEAEC', borderRadius: 10, padding: '10px 12px' }}><b>À jeter · comment s’en débarrasser :</b> {DISPOSE[m.kind]}</div>}
        </div>
      ))}
    </div>
  )
}

function NewExpo({ onClose, onDone, fail }) {
  const [title, setTitle] = useState('')
  const [dates, setDates] = useState('')
  const submit = async () => {
    try { onDone(await api('/exhibitions', { method: 'POST', body: { title, dates } })) } catch (e) { fail(e) }
  }
  return (
    <Modal title="Nouvelle exposition" onClose={onClose} width={460}
      footer={<><button className="btn2" onClick={onClose}>Annuler</button><button className="btn" disabled={!title.trim()} onClick={submit}>Créer</button></>}>
      <div><label className="lbl" htmlFor="nt">Titre</label><input id="nt" className="inp" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex. Fils de mémoire" /></div>
      <div><label className="lbl" htmlFor="nd">Dates</label><input id="nd" className="inp" value={dates} onChange={e => setDates(e.target.value)} placeholder="Ex. 3 fév. – 14 juin 2027" /></div>
    </Modal>
  )
}

function AddMaterial({ expoId, onClose, onDone, fail }) {
  const [f, setF] = useState({ name: '', kind: 'mdf', kg: '', treatments: [], spec: '', condition: 'bon' })
  const toggleTreat = (t) => setF({ ...f, treatments: f.treatments.includes(t) ? f.treatments.filter(x => x !== t) : [...f.treatments, t] })
  const submit = async () => {
    try {
      await api(`/exhibitions/${expoId}/materials`, { method: 'POST', body: { ...f, name: f.name.trim() || MATS[f.kind].l, kg: Number(f.kg) } })
      onDone()
    } catch (e) { fail(e) }
  }
  return (
    <Modal title="Ajouter un matériau" onClose={onClose}
      footer={<><button className="btn2" onClick={onClose}>Annuler</button><button className="btn" disabled={!(Number(f.kg) > 0)} onClick={submit}>Ajouter à l’exposition</button></>}>
      <div><label className="lbl" htmlFor="fn">Nom / élément</label><input id="fn" className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Ex. Cimaises de la salle 2" /></div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: '2 1 200px' }}><label className="lbl" htmlFor="fk">Matériau</label><select id="fk" className="inp" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>{Object.keys(MATS).map(k => <option key={k} value={k}>{MATS[k].l}</option>)}</select></div>
        <div style={{ flex: '1 1 110px' }}><label className="lbl" htmlFor="fkg">Quantité (kg)</label><input id="fkg" className="inp" type="number" min="0" value={f.kg} onChange={e => setF({ ...f, kg: e.target.value })} /></div>
      </div>
      <div><span className="lbl">État du matériau</span>
        <Pills options={CORD.map(k => ({ k, l: CONDS[k].l, title: CONDS[k].d }))} value={f.condition} onChange={(k) => setF({ ...f, condition: k })} />
        <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{CONDS[f.condition].d}</div></div>
      <div><span className="lbl">Traitements présents</span><Pills options={TREATS.map(t => ({ k: t, l: t }))} value={f.treatments} onChange={toggleTreat} /></div>
      <div><label className="lbl" htmlFor="fs">Spécificités (type de peinture, de colle…)</label><textarea id="fs" className="inp" value={f.spec} onChange={e => setF({ ...f, spec: e.target.value })} placeholder="Ex. acrylique à l’eau, colle PU" /></div>
    </Modal>
  )
}

function CloseWizard({ expo, unclassified, setDest, suggest, onClose, onDone, fail }) {
  const [step, setStep] = useState(1)
  const [delay, setDelay] = useState(14)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const dons = expo.materials.filter(m => m.destination === 'don')
  const c = carbon(expo.materials)
  const blocked = step === 2 && unclassified > 0
  const confirm = async () => {
    setBusy(true)
    try { await api(`/exhibitions/${expo.id}/close`, { method: 'POST', body: { delay, message } }); onDone() } catch (e) { fail(e) } finally { setBusy(false) }
  }
  return (
    <Modal title={`Clôturer « ${expo.title} »`} onClose={onClose} width={760}
      footer={<>
        <button className="btn2" onClick={() => (step === 1 ? onClose() : setStep(step - 1))}>{step === 1 ? 'Annuler' : 'Retour'}</button>
        <span style={{ flex: 1 }} />
        {blocked && <span style={{ fontSize: 13, color: '#8B2E3C' }}>Classez tous les matériaux pour continuer</span>}
        {step < 4 && <button className="btn" disabled={blocked} onClick={() => setStep(step + 1)}>Suivant</button>}
        {step === 4 && <button className="btnx" disabled={busy} onClick={confirm}>Déclarer l’exposition terminée</button>}
      </>}>
      <div style={{ display: 'flex', gap: 6 }}>
        {['Vérification', 'Destinations', 'Marché', 'Confirmation'].map((l, i) => (
          <div key={l} style={{ flex: 1 }}><div style={{ height: 6, borderRadius: 99, background: i + 1 <= step ? '#2B3FA3' : '#E6DDCF' }} /><div className="muted" style={{ fontSize: 11, marginTop: 4, fontWeight: 700 }}>{l}</div></div>
        ))}
      </div>
      {step === 1 && <>
        <p style={{ margin: 0, lineHeight: 1.5 }}>Vérifiez la liste avant de déclarer l’exposition terminée : <b>{expo.materials.length} matériaux</b>, dont <b>{unclassified}</b> sans destination.</p>
        {expo.materials.map(m => <div key={m.id} style={{ padding: '8px 0', borderTop: '1px solid #E6DDCF', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><span>{m.name} · {m.kg} kg</span><span className="muted" style={{ fontSize: 13 }}>{CONDS[m.condition].l} · {m.treatments.join(', ') || 'Aucun traitement'}</span></div>)}
      </>}
      {step === 2 && <>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}><span className="muted" style={{ fontSize: 14 }}>Choisissez une destination pour chaque matériau.</span><button className="btn2" onClick={suggest}>Appliquer les suggestions</button></div>
        <DestinationList materials={expo.materials} onPick={setDest} />
      </>}
      {step === 3 && <>
        <p style={{ margin: 0, lineHeight: 1.5 }}>{dons.length} élément(s) seront publiés sur le marché, visibles par tous les musées. Passé le délai sans preneur, ils basculent en « À jeter » avec la procédure d’élimination.</p>
        <span className="lbl">Délai de récupération</span>
        <Pills options={[7, 14, 21].map(d => ({ k: d, l: d + ' jours' }))} value={delay} onChange={setDelay} />
        <label className="lbl" htmlFor="cm">Message aux autres musées (facultatif)</label>
        <textarea id="cm" className="inp" value={message} onChange={e => setMessage(e.target.value)} />
      </>}
      {step === 4 && <>
        <p style={{ margin: 0 }}>Récapitulatif avant confirmation. Les musées abonnés seront notifiés.</p>
        {ORD.map(d => { const l = expo.materials.filter(m => m.destination === d); return l.length ? (
          <div key={d} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #E6DDCF' }}>
            <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><span style={{ width: 12, height: 12, borderRadius: 3, background: DEST[d].c }} />{DEST[d].l}</span>
            <b>{l.length} · {fmt(l.reduce((a, m) => a + m.kg, 0))} kg</b>
          </div>) : null })}
        <div className="card" style={{ padding: '14px 16px', background: '#FFF6E3' }}><span className="lbl">Bilan carbone prévisionnel</span><span className="h" style={{ fontSize: 30 }}>{fmt(c.after)} kgCO₂e</span> <span className="chip" style={{ background: '#E9A93B' }}>−{c.pct} %</span></div>
      </>}
    </Modal>
  )
}
