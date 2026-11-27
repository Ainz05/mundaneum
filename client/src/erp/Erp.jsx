import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { Chip, Modal } from '../components/ui.jsx'
import { OCHRE, eur, tint } from '../reference.js'
import { BUDGET, EMOD, EORD, EROLES, erpSeed } from './erpData.js'

const TYPE_COLOR = { Exposition: '#7A4FB0', 'Conférence': '#2A7FB8', Atelier: '#1F7A6D' }
const STEP_DONE = { demande: 1, commande: 3, facture: 4, clos: 5 }
const CHAIN_DONE = { demande: 1, commande: 2, facture: 4, clos: 5 }
const pill = (on) => ({ border: '2px solid ' + (on ? '#2B3FA3' : '#E6DDCF'), background: on ? '#EEF0FB' : '#fff', fontWeight: on ? 700 : 500, whiteSpace: 'nowrap' })
const box = (on, c) => ({ width: 28, height: 28, minHeight: 28, flex: 'none', padding: 0, borderRadius: 8, border: '2px solid ' + (on ? c : '#cfc3b1'), background: on ? c : '#fff', color: '#fff', fontWeight: 700 })

export default function Erp({ erpRole, setErpRole, erpModule, setErpModule, say, fail, go }) {
  const [d, setD] = useState(null)
  const loaded = useRef(false)
  const [ui, setUi] = useState({ openPur: null, openSup: null, evt: null, evTab: 'needs', stCat: 'all', stSt: 'all', stTab: 'list', lastDA: null, bridgeOff: {} })
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({})
  const [needArt, setNeedArt] = useState('1')
  const [needQty, setNeedQty] = useState('1')
  const [task, setTask] = useState({ t: '', who: '' })
  const [res, setRes] = useState({ n: '', p: '' })

  // Chargement depuis l'API (ou jeu de démo au premier usage), puis sauvegarde automatique.
  useEffect(() => {
    api('/erp').then(doc => { setD(doc && doc.arts ? doc : erpSeed()); loaded.current = true }).catch(fail)
  }, [fail])
  useEffect(() => {
    if (!loaded.current || !d) return
    const t = setTimeout(() => { api('/erp', { method: 'PUT', body: d }).catch(fail) }, 600)
    return () => clearTimeout(t)
  }, [d, fail])

  if (!d) return <p>Chargement de MUNDAFLOW…</p>

  const R = EROLES[erpRole], allowed = R.m
  const can = (m) => allowed.includes(m)
  const ep = can(erpModule) ? erpModule : 'dash'
  const goM = (m, extra = {}) => { setErpModule(m); setUi({ ...ui, evt: null, lastDA: null, ...extra }) }
  const art = (id) => d.arts.find(a => a.id === id) || { name: '?', unit: '', qty: 0, min: 0, price: 0, sups: [], cat: '' }
  const sup = (id) => d.sups.find(f => f.id === id)
  const evt = (id) => d.evs.find(e => e.id === id)
  const tot = (p) => p.qty * p.unit
  const gap = (p) => (p.inv != null ? Math.round((p.inv - tot(p)) * 100) / 100 : 0)
  const visArts = d.arts.filter(a => !R.cat || a.cat === R.cat)
  const visPur = d.pur.filter(p => !R.cat || art(p.art).cat === R.cat)
  const engaged = BUDGET.baseEngaged + d.pur.filter(p => p.st === 'commande').reduce((a, p) => a + tot(p), 0)
  const spent = BUDGET.baseSpent + d.extra
  const avail = BUDGET.total - spent - engaged
  const pend = (aid, evid) => d.pur.filter(p => p.art === aid && (evid == null || p.ev === evid) && (p.st === 'demande' || p.st === 'commande')).reduce((a, p) => a + p.qty, 0)
  const up = (patch) => setD(prev => ({ ...prev, ...patch }))

  // Crée une ou plusieurs demandes d'achat (DA).
  const createDAs = (list) => {
    let n = d.da
    const add = list.map(x => ({ id: 'p' + (n + 100), ref: 'DA-2026-0' + (n++), art: x.art, qty: x.qty, ev: x.ev, st: 'demande', sup: null, unit: 0, late: 0, inv: null }))
    up({ pur: [...add, ...d.pur], da: n })
    setUi(u => ({ ...u, lastDA: add.map(a => a.ref) }))
    return add
  }

  const stStatus = (a) => (a.qty === 0 ? 'rupt' : a.qty < a.min ? 'low' : 'ok')
  const alerts = visArts.filter(a => a.qty < a.min)
  const openOrders = visPur.filter(p => p.st === 'commande' || p.st === 'facture')
  const upcoming = d.evs.filter(e => e.status !== 'closed')

  const evInfo = (e) => {
    const needs = e.needs.map(nd => { const a = art(nd.art); const pd = pend(a.id, e.id); const miss = Math.max(0, nd.q - a.qty - pd); return { ...nd, a, pd, miss } })
    return { needs, missing: needs.reduce((s, n) => s + n.miss, 0) }
  }
  const updEv = (id, fn) => setD(prev => ({ ...prev, evs: prev.evs.map(e => (e.id === id ? fn(e) : e)) }))

  // ---------- Formulaires (modales) ----------
  const openModal = (type) => {
    const first = String(visArts[0]?.id ?? '')
    const cats = R.cat ? [R.cat] : ['Bureau', 'Informatique', 'Exposition']
    setForm({
      move: { art: first, t: 'Sortie', qty: '1', why: '' },
      art: { name: '', cat: cats[0], qty: '0', min: '5', loc: '', price: '' },
      sup: { name: '', city: 'Mons', contact: '', email: '', delay: '5', cond: '' },
      evt: { type: 'Exposition', title: '', date: '', place: '', cap: '50', budget: '1000' },
      req: { art: first, qty: '1', ev: '' },
    }[type])
    setModal(type)
  }
  const f = (k) => ({ value: form[k] ?? '', onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const submit = () => {
    if (modal === 'move') {
      const aid = Number(form.art), q = Number(form.qty), a = art(aid)
      if (!(q > 0)) return
      if (form.t === 'Sortie' && q > a.qty) { say(`Stock insuffisant : ${a.qty} ${a.unit} disponible(s).`); return }
      up({ arts: d.arts.map(x => (x.id === aid ? { ...x, qty: x.qty + (form.t === 'Entrée' ? q : -q) } : x)), moves: [{ id: 'm' + Date.now(), t: form.t, art: aid, q, why: form.why.trim() || 'Sans motif', when: today() }, ...d.moves] })
      say(form.t + ' enregistrée : stock mis à jour.')
    }
    if (modal === 'art') {
      const id = Math.max(0, ...d.arts.map(a => a.id)) + 1
      const sups = form.cat === 'Bureau' ? [1, 5] : form.cat === 'Informatique' ? [2, 4] : [3, 4]
      up({ arts: [...d.arts, { id, name: form.name.trim(), cat: form.cat, qty: Number(form.qty) || 0, min: Number(form.min) || 0, unit: 'pièces', loc: form.loc.trim() || 'À définir', price: Number(form.price) || 10, sups }] })
      say('Article enregistré.')
    }
    if (modal === 'sup') {
      const id = Math.max(0, ...d.sups.map(a => a.id)) + 1
      up({ sups: [...d.sups, { id, name: form.name.trim(), city: form.city.trim() || '—', contact: form.contact.trim() || '—', email: form.email.trim() || '—', phone: '—', delay: Number(form.delay) || 0, cond: form.cond.trim() || 'Conditions à préciser', f: 1, h: [] }] })
      say('Fournisseur ajouté.')
    }
    if (modal === 'evt') {
      const id = Math.max(0, ...d.evs.map(a => a.id)) + 1
      up({ evs: [...d.evs, { id, type: form.type, title: form.title.trim(), date: form.date.trim() || 'À planifier', place: form.place.trim() || 'À définir', cap: Number(form.cap) || 0, budget: Number(form.budget) || 0, status: 'planned', needs: [], tasks: [], res: [] }] })
      setUi({ ...ui, evt: id, evTab: 'needs' })
      say('Événement créé : ajoutez ses besoins matériels.')
    }
    if (modal === 'req') {
      const q = Number(form.qty)
      if (!(q > 0)) return
      createDAs([{ art: Number(form.art), qty: q, ev: form.ev ? Number(form.ev) : null }])
      say('Demande d’achat enregistrée.')
    }
    setModal(null)
  }
  const blocked = modal === 'art' || modal === 'sup' ? !(form.name || '').trim() : modal === 'evt' ? !(form.title || '').trim() : !(Number(form.qty) > 0)

  // ---------- Rendu ----------
  // Les sections sont appelées comme des fonctions (et non <Section />) pour ne pas
  // remonter les champs de saisie à chaque frappe.
  return (
    <div className="col" style={{ gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 12, flexWrap: 'wrap' }}>
        <div><span className="chip" style={{ background: '#1F2A44', color: '#fff' }}>MUNDAFLOW · ERP</span><h2 className="h" style={{ fontSize: 24, marginTop: 8 }}>{EMOD[ep].l}</h2></div>
        <div style={{ minWidth: 230 }}><label className="lbl" htmlFor="er">Voir en tant que… (démo)</label>
          <select id="er" className="inp" value={erpRole} onChange={e => setErpRole(e.target.value)}>{Object.keys(EROLES).map(k => <option key={k} value={k}>{EROLES[k].l}</option>)}</select></div>
      </div>
      <div className="erptabs">{EORD.filter(can).map(m => <button key={m} className="opt" style={pill(ep === m)} onClick={() => goM(m)}>{EMOD[m].l}</button>)}</div>

      {ep === 'dash' && Dash()}
      {ep === 'stocks' && Stocks()}
      {ep === 'purchases' && Purchases()}
      {ep === 'suppliers' && Suppliers()}
      {ep === 'events' && Events()}
      {ep === 'budget' && Budget()}

      <div className="muted" style={{ fontSize: 12 }}>Données de démonstration fictives (articles, fournisseurs, montants).</div>
      {modal && ErpModal()}
    </div>
  )

  // ---------- Tableau de bord ----------
  function Dash() {
    const kpis = [
      can('stocks') && { l: 'Stocks disponibles', v: visArts.length + ' articles', sub: visArts.reduce((a, x) => a + x.qty, 0) + ' unités en stock', go: () => goM('stocks', { stSt: 'all', stTab: 'list' }) },
      can('stocks') && { l: 'Alertes de stock', v: alerts.length, sub: alerts.filter(a => a.qty === 0).length + ' en rupture', go: () => goM('stocks', { stSt: 'alert', stTab: 'list' }), warn: alerts.length > 0 },
      can('purchases') && { l: 'Commandes en cours', v: openOrders.length, sub: openOrders.filter(p => p.late > 0).length + ' en retard', go: () => goM('purchases') },
      can('suppliers') && { l: 'Fournisseurs', v: d.sups.length, sub: 'partenaires référencés', go: () => goM('suppliers') },
      can('events') && { l: 'Événements à venir', v: upcoming.length, sub: upcoming[0] ? 'Prochain : ' + upcoming[0].date : 'Aucun', go: () => goM('events') },
      can('budget') && { l: 'Budget disponible', v: eur(avail), sub: 'sur 85 000 € · ' + eur(engaged) + ' engagés', go: () => goM('budget') },
    ].filter(Boolean)
    const issues = []
    if (can('stocks')) alerts.forEach(a => issues.push({ k: 'a' + a.id, t: `${a.name} · ${a.qty}/${a.min}`, badge: a.qty === 0 ? '⊘ Rupture' : '▲ Sous le seuil', style: a.qty === 0 ? tint('#8B2E3C') : OCHRE, go: () => goM('stocks', { stSt: 'alert', stTab: 'list' }) }))
    if (can('purchases')) visPur.forEach(p => {
      const a = art(p.art), open = () => goM('purchases', { openPur: p.id })
      if (p.st === 'commande' && p.late > 0) issues.push({ k: p.id + 'l', t: `Livraison ${p.ref} · ${a.name}`, badge: `◷ Retard ${p.late} j`, style: tint('#B94A33'), go: open })
      if (p.st === 'facture' && gap(p) !== 0) issues.push({ k: p.id + 'g', t: `Facture ${p.ref} · ${sup(p.sup)?.name}`, badge: `≠ Écart ${gap(p) > 0 ? '+' : ''}${eur(gap(p))}`, style: tint('#B94A33'), go: open })
      if (p.st === 'demande' && !R.req) issues.push({ k: p.id + 'd', t: `Offres à comparer · ${p.ref} · ${a.name}`, badge: 'À traiter', style: OCHRE, go: open })
    })
    return <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 14 }}>
        {kpis.map(k => <button key={k.l} className="card lift" style={{ textAlign: 'left', padding: 18, display: 'flex', flexDirection: 'column', gap: 6 }} onClick={k.go}>
          <span className="lbl" style={{ margin: 0 }}>{k.l}</span><span className="h" style={{ fontSize: 32, lineHeight: 1.1, color: k.warn ? '#8B2E3C' : '#1F2A44' }}>{k.v}</span><span className="muted" style={{ fontSize: 13 }}>{k.sub}</span></button>)}
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div className="card" style={{ flex: '1 1 360px', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="h" style={{ fontSize: 18 }}>À traiter</h3>
          {issues.length === 0 && <div className="muted" style={{ fontSize: 14 }}>Rien à signaler pour votre fonction.</div>}
          {issues.map(i => <button key={i.k} className="btn2" style={{ textAlign: 'left', display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', flexWrap: 'wrap' }} onClick={i.go}><span>{i.t}</span><Chip style={i.style}>{i.badge}</Chip></button>)}
        </div>
        {can('events') && <div className="card" style={{ flex: '1 1 300px', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="h" style={{ fontSize: 18 }}>Événements à venir</h3>
          {upcoming.map(e => <button key={e.id} className="btn2" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '10px 12px' }} onClick={() => goM('events', { evt: e.id, evTab: 'needs' })}><b>{e.title}</b><span className="muted" style={{ fontSize: 13 }}>{e.type} · {e.date}</span></button>)}
        </div>}
      </div>
    </>
  }

  // ---------- Stocks ----------
  function Stocks() {
    const cats = R.cat ? [R.cat] : ['Bureau', 'Informatique', 'Exposition']
    const rows = visArts.filter(a => (ui.stCat === 'all' || a.cat === ui.stCat) && (ui.stSt === 'all' || (ui.stSt === 'alert' ? stStatus(a) !== 'ok' : stStatus(a) === 'ok')))
    return <>
      <div className="row">
        <div style={{ flex: '1 1 170px', maxWidth: 230 }}><label className="lbl" htmlFor="sc">Catégorie</label>
          <select id="sc" className="inp" value={ui.stCat} onChange={e => setUi({ ...ui, stCat: e.target.value })}><option value="all">Toutes</option>{cats.map(c => <option key={c}>{c}</option>)}</select></div>
        <div style={{ flex: '1 1 170px', maxWidth: 230 }}><label className="lbl" htmlFor="ss">Statut</label>
          <select id="ss" className="inp" value={ui.stSt} onChange={e => setUi({ ...ui, stSt: e.target.value })}><option value="all">Tous</option><option value="alert">Sous le seuil / rupture</option><option value="ok">OK</option></select></div>
        <span style={{ flex: 1 }} />
        {!R.ro && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn2" onClick={() => openModal('move')}>Entrée / sortie</button><button className="btn" onClick={() => openModal('art')}>+ Article</button></div>}
      </div>
      {R.ro && <div className="muted" style={{ fontSize: 13, background: '#F3ECDF', borderRadius: 10, padding: '10px 12px' }}>Accès en lecture seule pour votre fonction.</div>}
      <div role="tablist" style={{ display: 'flex', gap: 8 }}>{[['list', 'Articles'], ['moves', 'Mouvements']].map(([k, l]) => <button key={k} role="tab" aria-selected={ui.stTab === k} className="opt" style={pill(ui.stTab === k)} onClick={() => setUi({ ...ui, stTab: k })}>{l}</button>)}</div>
      {ui.stTab === 'list' && <div className="card scroll"><table className="tbl" style={{ minWidth: 720 }}>
        <thead><tr><th>Article</th><th>Catégorie</th><th>Quantité / seuil</th><th>Emplacement</th><th>Statut</th><th /></tr></thead>
        <tbody>{rows.map(a => {
          const st = stStatus(a), p = pend(a.id, null), c = st === 'ok' ? '#1F7A6D' : st === 'low' ? '#E9A93B' : '#8B2E3C'
          return <tr key={a.id}>
            <td style={{ fontWeight: 700 }}>{a.name}</td><td>{a.cat}</td>
            <td style={{ minWidth: 150 }}><div>{a.qty} / {a.min} {a.unit}</div><div className="bar" style={{ height: 6, marginTop: 6 }}><div style={{ background: c, width: Math.min(100, a.min ? a.qty / (a.min * 2) * 100 : 100) + '%' }} /></div></td>
            <td>{a.loc}</td>
            <td><Chip style={st === 'ok' ? tint('#1F7A6D') : st === 'low' ? OCHRE : tint('#8B2E3C')}>{st === 'ok' ? '✓ OK' : st === 'low' ? '▲ Sous le seuil' : '⊘ Rupture'}</Chip></td>
            <td style={{ textAlign: 'right' }}>
              {st !== 'ok' && p === 0 && can('purchases') && <button className="btn2" style={{ minHeight: 36, fontSize: 13 }} onClick={() => { createDAs([{ art: a.id, qty: Math.max(a.min * 2 - a.qty, 1), ev: null }]); say(`Demande de réassort créée pour « ${a.name} ».`) }}>Demander le réassort</button>}
              {p > 0 && <span className="chip">Demande en cours · {p}</span>}
            </td>
          </tr>
        })}</tbody></table>
        {rows.length === 0 && <div style={{ padding: 24, textAlign: 'center' }}>Aucun article pour ces filtres.</div>}
      </div>}
      {ui.stTab === 'moves' && <div className="card" style={{ padding: '6px 16px' }}>
        {d.moves.filter(m => !R.cat || art(m.art).cat === R.cat).map(m => <div key={m.id} style={{ padding: '10px 0', borderTop: '1px solid #E6DDCF' }}>
          <Chip style={m.t === 'Entrée' ? tint('#1F7A6D') : tint('#B94A33')}>{m.t}</Chip> <b>{art(m.art).name}</b> · {(m.t === 'Entrée' ? '+' : '−') + m.q} {art(m.art).unit}
          <span className="muted" style={{ display: 'block', fontSize: 12 }}>{m.why} · {m.when}</span></div>)}
      </div>}
    </>
  }

  // ---------- Achats ----------
  function Purchases() {
    return <>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span className="muted" style={{ fontSize: 14 }}>Cycle : demande → offres → bon de commande → livraison → facture.</span>
        <button className="btn" onClick={() => openModal('req')}>+ Demande d’achat</button>
      </div>
      {R.req && <div className="muted" style={{ fontSize: 13, background: '#F3ECDF', borderRadius: 10, padding: '10px 12px' }}>Votre fonction crée des demandes d’achat. Les offres, bons de commande et factures sont traités par le service achats.</div>}
      {visPur.length === 0 && <div className="card" style={{ padding: 24, textAlign: 'center' }}>Aucun dossier d’achat.</div>}
      <div className="col" style={{ gap: 12 }}>{visPur.map(p => PurchaseCard(p))}</div>
    </>
  }

  function PurchaseCard(p) {
    const a = art(p.art), fsup = p.sup ? sup(p.sup) : null, e = p.ev ? evt(p.ev) : null, g = gap(p), open = ui.openPur === p.id, n = STEP_DONE[p.st], td = CHAIN_DONE[p.st]
    const badges = []
    if (p.st === 'demande') badges.push(['Demande · offres à comparer', OCHRE])
    if (p.st === 'commande') badges.push(['Commandé', tint('#2B3FA3')])
    if (p.st === 'commande' && p.late > 0) badges.push([`◷ Retard ${p.late} j`, tint('#B94A33')])
    if (p.st === 'facture') badges.push(g !== 0 ? [`≠ Écart ${g > 0 ? '+' : ''}${eur(g)}`, tint('#B94A33')] : ['Facture à contrôler', OCHRE])
    if (p.st === 'clos') badges.push(['✓ Conforme', tint('#1F7A6D')])
    const chain = ['Demande', 'Bon de commande', 'Réception', 'Dépense', 'Facture'].map((l, i) => ({
      l: (i < td ? '✓ ' : '') + l,
      style: i < td ? { background: '#2B3FA3', color: '#fff' } : i === td ? OCHRE : { background: '#fff', color: '#5A6275', border: '1px solid #cfc3b1' },
      go: i === 2 ? () => goM('stocks', { stTab: 'moves' }) : i === 3 ? () => goM('budget') : null,
    }))
    let offers = []
    if (p.st === 'demande') {
      const list = a.sups.map(id => { const s = sup(id); const unit = Math.round(a.price * s.f * 100) / 100; return { s, unit, total: unit * p.qty } })
      const best = list.reduce((b, o) => (!b || o.total < b.total || (o.total === b.total && o.s.delay < b.s.delay) ? o : b), null)
      offers = list.map(o => ({ ...o, best: o === best }))
    }
    const choose = (o) => {
      const ref = 'BC-2026-0' + d.ref
      up({ pur: d.pur.map(x => (x.id === p.id ? { ...x, st: 'commande', sup: o.s.id, unit: o.unit, ref, late: 0 } : x)), ref: d.ref + 1 })
      say(`Bon de commande ${ref} créé · budget engagé.`)
    }
    const receive = () => {
      const amount = Math.round(tot(p) * 100) / 100
      up({
        pur: d.pur.map(x => (x.id === p.id ? { ...x, st: 'facture', inv: amount, late: 0 } : x)),
        arts: d.arts.map(x => (x.id === p.art ? { ...x, qty: x.qty + p.qty } : x)),
        moves: [{ id: 'm' + Date.now(), t: 'Entrée', art: p.art, q: p.qty, why: p.ref + ' · réception', when: today() }, ...d.moves],
        exp: [{ l: `${p.ref} · ${fsup?.name ?? ''}`, a: amount, ev: p.ev, when: today() }, ...d.exp],
        extra: d.extra + amount,
      })
      say('Livraison réceptionnée : stock et budget mis à jour automatiquement.')
    }
    return (
      <div key={p.id} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <button className="btn2" aria-expanded={open} onClick={() => setUi({ ...ui, openPur: open ? null : p.id })} style={{ border: 0, padding: 0, textAlign: 'left', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', background: 'none' }}>
          <span><b>{p.ref}</b> · {a.name} × {p.qty}<span className="muted" style={{ display: 'block', fontSize: 13 }}>{fsup ? fsup.name : 'Fournisseur à choisir'}{e ? ' · pour ' + e.title : ''}{p.st !== 'demande' ? ' · ' + eur(tot(p)) : ''}</span></span>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{badges.map(([l, s]) => <Chip key={l} style={s}>{l}</Chip>)}</span>
        </button>
        <div style={{ display: 'flex', gap: 4 }}>{['Demande', 'Offres', 'Commande', 'Livraison', 'Facture'].map((l, i) => <div key={l} style={{ flex: 1, minWidth: 0 }}><div style={{ height: 5, borderRadius: 99, background: i < n ? '#2B3FA3' : i === n ? '#E9A93B' : '#E6DDCF' }} /><div className="muted" style={{ fontSize: 11, marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l}</div></div>)}</div>
        {open && <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid #E6DDCF', paddingTop: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="lbl" style={{ margin: '0 6px 0 0' }}>Traçabilité</span>
            {e && <button className="chip" style={{ background: '#1F2A44', color: '#fff' }} onClick={() => goM('events', { evt: e.id, evTab: 'needs' })}>↗ {e.title}</button>}
            {chain.map(c => c.go ? <button key={c.l} className="chip" style={c.style} onClick={c.go}>{c.l}</button> : <span key={c.l} className="chip" style={c.style}>{c.l}</span>)}
          </div>
          {p.st === 'demande' && (R.req
            ? <div className="muted" style={{ fontSize: 13 }}>En attente de la comparaison des offres par le service achats.</div>
            : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 10 }}>
              {offers.map(o => <div key={o.s.id} style={{ border: '2px solid ' + (o.best ? '#E9A93B' : '#E6DDCF'), borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, background: '#fff' }}>
                {o.best && <Chip style={{ ...OCHRE, alignSelf: 'flex-start' }}>Recommandée</Chip>}
                <b>{o.s.name}</b><span className="muted" style={{ fontSize: 13 }}>{eur(o.unit)} l’unité · délai {o.s.delay} j</span><span style={{ fontSize: 13 }}>{o.s.cond}</span>
                <span className="h" style={{ fontSize: 22 }}>{eur(o.total)}</span><button className="btn" onClick={() => choose(o)}>Créer le bon de commande</button></div>)}
            </div>)}
          {p.st === 'commande' && <>
            <div style={{ fontSize: 14 }}>Bon de commande <b>{p.ref}</b> · {fsup?.name} · <b>{eur(tot(p))}</b> · livraison promise sous {fsup?.delay} j</div>
            {!R.req && <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><button className="btn" onClick={receive}>Réceptionner la livraison</button><span className="muted" style={{ fontSize: 13 }}>Stock et budget mis à jour automatiquement.</span></div>}
          </>}
          {p.st === 'facture' && <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 10 }}>
              {[['Commandé', eur(tot(p))], ['Reçu', `${p.qty} ${a.unit}`], ['Facturé', eur(p.inv)]].map(([l, v]) => <div key={l} style={{ background: '#FBF7F0', borderRadius: 10, padding: '10px 12px' }}><span className="lbl" style={{ margin: 0 }}>{l}</span><b>{v}</b></div>)}
            </div>
            {!R.req && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              {g !== 0
                ? <><Chip style={tint('#B94A33')}>≠ Écart {g > 0 ? '+' : ''}{eur(g)}</Chip><button className="btn2" onClick={() => { up({ pur: d.pur.map(x => (x.id === p.id ? { ...x, inv: Math.round(tot(x) * 100) / 100 } : x)) }); say('Avoir reçu : la facture est alignée sur la commande.') }}>Contester et demander un avoir</button></>
                : <><Chip style={tint('#1F7A6D')}>✓ Commande, réception et facture concordent</Chip><button className="btn" onClick={() => { up({ pur: d.pur.map(x => (x.id === p.id ? { ...x, st: 'clos' } : x)) }); say(`Facture validée · dossier ${p.ref} clôturé.`) }}>Valider la facture</button></>}
            </div>}
          </>}
          {p.st === 'clos' && <div style={{ fontSize: 14, color: '#1F7A6D', fontWeight: 700 }}>Dossier clôturé · facture conforme.</div>}
        </div>}
      </div>
    )
  }

  // ---------- Fournisseurs ----------
  function Suppliers() {
    return <>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="btn" onClick={() => openModal('sup')}>+ Fournisseur</button></div>
      <div className="gr">{d.sups.map(s => {
        const mine = d.pur.filter(p => p.sup === s.id && p.st !== 'demande'), open = ui.openSup === s.id
        const late = mine.filter(p => p.late > 0).length, n = (s.h || []).length + mine.length
        const hist = [...mine.map(p => [p.ref, art(p.art).name, tot(p)]), ...(s.h || [])]
        return <div key={s.id} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}><b style={{ fontSize: 16 }}>{s.name}</b><span className="chip">{s.city}</span></div>
          <div style={{ fontSize: 14 }}>{s.contact}<span className="muted" style={{ display: 'block', fontSize: 13 }}>{s.email} · {s.phone}</span></div>
          <div style={{ fontSize: 13 }}><b>Délai promis :</b> {s.delay} j · <b>Ponctualité :</b> {n ? Math.round((1 - late / n) * 100) + ' %' : '—'}</div>
          <div className="muted" style={{ fontSize: 13 }}>{s.cond}</div>
          <button className="btn2" aria-expanded={open} onClick={() => setUi({ ...ui, openSup: open ? null : s.id })}>{open ? 'Masquer' : 'Voir'} l’historique ({n})</button>
          {open && (hist.length ? hist.map(h => <div key={h[0]} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, padding: '6px 0', borderTop: '1px solid #E6DDCF' }}><span>{h[0]} · {h[1]}</span><b>{eur(h[2])}</b></div>) : <div className="muted" style={{ fontSize: 13 }}>Aucune commande enregistrée.</div>)}
        </div>
      })}</div>
    </>
  }

  // ---------- Événements ----------
  function Events() {
    const cur = ui.evt != null ? evt(ui.evt) : null
    if (!cur) return <>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button className="btn" onClick={() => openModal('evt')}>+ Nouvel événement</button></div>
      <div className="gr">{d.evs.map(e => {
        const I = evInfo(e), dn = e.tasks.filter(t => t.done).length
        return <button key={e.id} className="card lift" style={{ textAlign: 'left', padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }} onClick={() => setUi({ ...ui, evt: e.id, evTab: 'needs', lastDA: null })}>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Chip style={tint(TYPE_COLOR[e.type] || '#5A6275')}>{e.type}</Chip>{e.status === 'closed' && <Chip style={{ background: '#1F7A6D', color: '#fff' }}>Clôturé</Chip>}</span>
          <span className="h" style={{ fontSize: 19 }}>{e.title}</span>
          <span className="muted" style={{ fontSize: 13 }}>{e.date} · {e.place}</span>
          <span style={{ fontSize: 13 }}>{I.missing ? I.missing + ' unité(s) manquante(s)' : 'Besoins couverts'} · {dn}/{e.tasks.length} tâches faites</span>
        </button>
      })}</div>
    </>

    const I = evInfo(cur), B = cur.budget || 1
    const real = d.exp.filter(x => x.ev === cur.id).reduce((a, x) => a + x.a, 0)
    const eng = d.pur.filter(p => p.ev === cur.id && p.st === 'commande').reduce((a, p) => a + tot(p), 0)
    const booked = cur.res.reduce((a, r) => a + r.p, 0)
    const bridgeList = cur.needs.filter(nd => art(nd.art).w)
    const orderMissing = () => {
      const list = I.needs.filter(n => n.miss > 0).map(n => ({ art: n.art, qty: n.miss, ev: cur.id }))
      if (!list.length) return
      const add = createDAs(list)
      say(`${add.length} demande(s) d’achat créée(s), imputée(s) à l’événement.`)
    }
    const publish = async () => {
      const picked = bridgeList.filter(nd => !ui.bridgeOff[nd.art])
      if (!picked.length) { say('Cochez au moins un matériau.'); return }
      const materials = picked.map(nd => {
        const a = art(nd.art), kind = a.w[0]
        return { name: `${a.name} (${nd.q} ${a.unit})`, kind, kg: Math.max(1, Math.round(nd.q * a.w[1])), treatments: kind === 'mdf' ? ['Peinture'] : [], spec: 'Issu de MUNDAFLOW', condition: 'bon', suggested: kind === 'mdf' ? 'reuse' : kind === 'led' ? 'don' : 'recycle' }
      })
      try {
        const expo = await api('/erp/bridge', { method: 'POST', body: { title: cur.title.replace(/^Exposition\s*/, ''), dates: cur.date, materials } })
        updEv(cur.id, e => ({ ...e, bridged: expo.id }))
        say(`${materials.length} matériau(x) envoyé(s) vers Après-Rideau.`)
      } catch (err) { fail(err) }
    }

    return <>
      <button className="btn2" style={{ alignSelf: 'flex-start' }} onClick={() => setUi({ ...ui, evt: null, lastDA: null })}>← Tous les événements</button>
      <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ display: 'flex', gap: 8 }}><Chip style={tint(TYPE_COLOR[cur.type] || '#5A6275')}>{cur.type}</Chip>{cur.status === 'closed' && <Chip style={{ background: '#1F7A6D', color: '#fff' }}>Clôturé</Chip>}</span>
        <h3 className="h" style={{ fontSize: 24 }}>{cur.title}</h3>
        <div className="muted" style={{ fontSize: 14 }}>{cur.date} · {cur.place} · budget {eur(cur.budget)}</div>
      </div>
      <div role="tablist" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[['needs', 'Besoins'], ['tasks', 'Tâches'], ['res', 'Réservations'], ['bilan', 'Bilan']].map(([k, l]) => <button key={k} role="tab" aria-selected={ui.evTab === k} className="opt" style={pill(ui.evTab === k)} onClick={() => setUi({ ...ui, evTab: k })}>{l}</button>)}
      </div>

      {ui.evTab === 'needs' && <>
        <div className="card scroll"><table className="tbl" style={{ minWidth: 600 }}>
          <thead><tr><th>Article</th><th>Besoin</th><th>En stock</th><th>Déjà demandé</th><th>État</th></tr></thead>
          <tbody>{I.needs.map(n => <tr key={n.art}><td style={{ fontWeight: 700 }}>{n.a.name}</td><td>{n.q} {n.a.unit}</td><td>{n.a.qty}</td><td>{n.pd}</td>
            <td><Chip style={n.miss > 0 ? tint('#8B2E3C') : tint('#1F7A6D')}>{n.miss > 0 ? 'Manque ' + n.miss : '✓ Couvert'}</Chip></td></tr>)}</tbody>
        </table></div>
        {ui.lastDA?.length > 0 && <div className="card" style={{ padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', background: '#EEF0FB' }}>
          <span style={{ flex: 1, minWidth: 200 }}>Demandes créées : <b>{ui.lastDA.join(', ')}</b>, imputées à cet événement.</span>
          {can('purchases') && <button className="btn2" onClick={() => goM('purchases')}>Voir dans Achats</button>}</div>}
        <div className="row">
          {can('purchases')
            ? <button className="btn" disabled={!I.missing} onClick={orderMissing}>Commander le manquant</button>
            : <span className="muted" style={{ fontSize: 13, maxWidth: 320 }}>Commander le manquant est réservé aux fonctions ayant accès aux achats.</span>}
          <span style={{ flex: 1 }} />
          <div style={{ flex: '1 1 200px', maxWidth: 280 }}><label className="lbl" htmlFor="na">Ajouter un besoin</label>
            <select id="na" className="inp" value={needArt} onChange={e => setNeedArt(e.target.value)}>{d.arts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div style={{ width: 100 }}><label className="lbl" htmlFor="nq">Quantité</label><input id="nq" className="inp" type="number" min="1" value={needQty} onChange={e => setNeedQty(e.target.value)} /></div>
          <button className="btn2" onClick={() => {
            const q = Number(needQty), aid = Number(needArt)
            if (!(q > 0)) return
            updEv(cur.id, e => { const ex = e.needs.find(n => n.art === aid); return { ...e, needs: ex ? e.needs.map(n => (n.art === aid ? { ...n, q: n.q + q } : n)) : [...e.needs, { art: aid, q }] } })
          }}>Ajouter</button>
        </div>
      </>}

      {ui.evTab === 'tasks' && <>
        <div className="card" style={{ padding: '6px 16px' }}>
          {cur.tasks.length === 0 && <div className="muted" style={{ padding: '12px 0' }}>Aucune tâche.</div>}
          {cur.tasks.map((t, i) => <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderTop: i ? '1px solid #E6DDCF' : 0, flexWrap: 'wrap' }}>
            <button style={box(t.done, '#1F7A6D')} aria-pressed={t.done} aria-label="Marquer la tâche comme faite" onClick={() => updEv(cur.id, e => ({ ...e, tasks: e.tasks.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) }))}>{t.done ? '✓' : ''}</button>
            <span style={{ flex: 1, minWidth: 180 }}><span style={t.done ? { textDecoration: 'line-through', color: '#5A6275' } : undefined}>{t.t}</span><span className="muted" style={{ display: 'block', fontSize: 12 }}>{t.who} · échéance {t.due}</span></span>
          </div>)}
        </div>
        <div className="row">
          <div style={{ flex: '2 1 220px' }}><label className="lbl" htmlFor="tt">Nouvelle tâche</label><input id="tt" className="inp" value={task.t} onChange={e => setTask({ ...task, t: e.target.value })} placeholder="Ex. Réserver la nacelle" /></div>
          <div style={{ flex: '1 1 160px' }}><label className="lbl" htmlFor="tw">Responsable</label><input id="tw" className="inp" value={task.who} onChange={e => setTask({ ...task, who: e.target.value })} placeholder="Ex. Régie" /></div>
          <button className="btn" onClick={() => {
            if (!task.t.trim()) return
            updEv(cur.id, e => ({ ...e, tasks: [...e.tasks, { t: task.t.trim(), who: task.who.trim() || 'À attribuer', due: 'à définir', done: false }] }))
            setTask({ t: '', who: '' }); say('Tâche attribuée.')
          }}>Attribuer</button>
        </div>
      </>}

      {ui.evTab === 'res' && <>
        <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><b>Places réservées</b><span>{booked} / {cur.cap}</span></div>
          <div className="bar" style={{ height: 10 }}><div style={{ background: cur.cap && booked >= cur.cap ? '#8B2E3C' : '#1F7A6D', width: (cur.cap ? Math.min(100, booked / cur.cap * 100) : 0) + '%' }} /></div>
          {cur.res.map((r, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: '1px solid #E6DDCF', fontSize: 14 }}><span>{r.n}</span><b>{r.p} pl.</b></div>)}
        </div>
        <div className="row">
          <div style={{ flex: '2 1 220px' }}><label className="lbl" htmlFor="rn">Groupe ou personne</label><input id="rn" className="inp" value={res.n} onChange={e => setRes({ ...res, n: e.target.value })} placeholder="Ex. Athénée royal de Mons" /></div>
          <div style={{ width: 110 }}><label className="lbl" htmlFor="rp">Places</label><input id="rp" className="inp" type="number" min="1" value={res.p} onChange={e => setRes({ ...res, p: e.target.value })} /></div>
          <button className="btn" onClick={() => {
            const p = Number(res.p)
            if (!res.n.trim() || !(p > 0)) return
            if (cur.cap && booked + p > cur.cap) { say(`Capacité dépassée : il reste ${cur.cap - booked} place(s).`); return }
            updEv(cur.id, e => ({ ...e, res: [...e.res, { n: res.n.trim(), p }] }))
            setRes({ n: '', p: '' }); say('Réservation enregistrée.')
          }}>Réserver</button>
        </div>
      </>}

      {ui.evTab === 'bilan' && <>
        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            {[['Budget prévu', cur.budget], ['Dépensé', real], ['Engagé', eng], ['Reste', cur.budget - real - eng]].map(([l, v]) => <div key={l}><span className="lbl" style={{ margin: 0 }}>{l}</span><b style={{ fontSize: 20 }}>{eur(v)}</b></div>)}
          </div>
          <div style={{ display: 'flex', height: 14, borderRadius: 99, background: '#F3ECDF', overflow: 'hidden' }}>
            <div style={{ background: '#2B3FA3', width: Math.min(100, real / B * 100) + '%' }} /><div style={{ background: '#E9A93B', width: Math.min(100, eng / B * 100) + '%' }} />
          </div>
          {d.exp.filter(x => x.ev === cur.id).map((x, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: '1px solid #E6DDCF', fontSize: 14 }}><span>{x.l}<span className="muted" style={{ display: 'block', fontSize: 12 }}>{x.when}</span></span><b>{eur(x.a)}</b></div>)}
        </div>
        {cur.type === 'Exposition' && cur.status !== 'closed' && <div className="card" style={{ padding: '16px 18px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 220, fontSize: 14 }}>À la fin de l’exposition, ses matériaux peuvent être envoyés vers Après-Rideau pour être donnés, réemployés ou recyclés.</span>
          <button className="btnx" onClick={() => { updEv(cur.id, e => ({ ...e, status: 'closed' })); say('Exposition clôturée.') }}>Clôturer l’exposition</button></div>}
        {cur.status === 'closed' && !cur.bridged && <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10, background: '#FFF6E3' }}>
          <h3 className="h" style={{ fontSize: 20 }}>Donner une seconde vie</h3>
          <span style={{ fontSize: 14 }}>Cochez les matériaux à envoyer dans Après-Rideau. Ils y forment une exposition prête à classer, sans ressaisie.</span>
          {bridgeList.map(nd => { const a = art(nd.art), on = !ui.bridgeOff[a.id]; return (
            <div key={a.id} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <button style={box(on, '#2B3FA3')} aria-pressed={on} aria-label="Inclure ce matériau" onClick={() => setUi({ ...ui, bridgeOff: { ...ui.bridgeOff, [a.id]: on } })}>{on ? '✓' : ''}</button>
              <span>{a.name} · {nd.q} {a.unit} (≈ {Math.round(nd.q * a.w[1])} kg)</span></div>) })}
          <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={publish}>Publier dans Après-Rideau</button>
        </div>}
        {cur.bridged && <div className="card" style={{ padding: '16px 18px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', background: '#E8F3F1' }}>
          <span style={{ flex: 1, minWidth: 220 }}><b>Envoyé vers Après-Rideau.</b> Classez maintenant chaque matériau puis clôturez l’exposition pour la publier sur le marché.</span>
          <button className="btn2" onClick={() => go('expos', { id: cur.bridged })}>Voir l’exposition</button></div>}
      </>}
    </>
  }

  // ---------- Budget ----------
  function Budget() {
    const pct = (v) => Math.max(0, Math.min(100, v / BUDGET.total * 100)) + '%'
    return <>
      <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div><span className="lbl" style={{ margin: 0 }}>Budget 2026</span><span className="h" style={{ fontSize: 34 }}>{eur(BUDGET.total)}</span></div>
          <div><span className="lbl" style={{ margin: 0 }}>Disponible</span><span className="h" style={{ fontSize: 34, color: '#1F7A6D' }}>{eur(avail)}</span></div>
        </div>
        <div style={{ display: 'flex', height: 26, borderRadius: 8, overflow: 'hidden', background: '#F3ECDF' }}><div title="Dépensé" style={{ background: '#2B3FA3', width: pct(spent) }} /><div title="Engagé" style={{ background: '#E9A93B', width: pct(engaged) }} /></div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
          {[['#2B3FA3', 'Dépensé ' + eur(spent)], ['#E9A93B', 'Engagé ' + eur(engaged)], ['#F3ECDF', 'Disponible ' + eur(avail)]].map(([c, l]) => <span key={l} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 12, height: 12, borderRadius: 3, background: c, border: '1px solid #cfc3b1' }} />{l}</span>)}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div className="card" style={{ flex: '1 1 280px', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="h" style={{ fontSize: 18 }}>Répartition par poste</h3>
          {[['Expositions', 48000], ['Événements', 12000], ['Informatique', 15000], ['Fonctionnement', 10000]].map(([l, v]) => <div key={l}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 4 }}><span>{l}</span><b>{eur(v)}</b></div>
            <div className="bar"><div style={{ background: '#2B3FA3', width: pct(v) }} /></div></div>)}
        </div>
        <div className="card scroll" style={{ flex: '2 1 420px', padding: '8px 4px' }}>
          <table className="tbl" style={{ minWidth: 520 }}><thead><tr><th>Événement</th><th>Prévu</th><th>Dépensé</th><th>Engagé</th><th>Reste</th></tr></thead>
            <tbody>{d.evs.map(e => {
              const real = d.exp.filter(x => x.ev === e.id).reduce((a, x) => a + x.a, 0), eng = d.pur.filter(p => p.ev === e.id && p.st === 'commande').reduce((a, p) => a + tot(p), 0)
              return <tr key={e.id}><td style={{ fontWeight: 700 }}>{e.title}</td><td>{eur(e.budget)}</td><td>{eur(real)}</td><td>{eur(eng)}</td><td>{eur(e.budget - real - eng)}</td></tr>
            })}</tbody></table>
        </div>
      </div>
      <div className="card" style={{ padding: '16px 18px' }}>
        <h3 className="h" style={{ fontSize: 18, marginBottom: 6 }}>Dépenses récentes</h3>
        {d.exp.map((x, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: '1px solid #E6DDCF', fontSize: 14 }}>
          <span>{x.l}<span className="muted" style={{ display: 'block', fontSize: 12 }}>{x.ev ? evt(x.ev)?.title || 'Événement' : 'Fonctionnement'} · {x.when}</span></span><b>{eur(x.a)}</b></div>)}
      </div>
    </>
  }

  // ---------- Modale ERP ----------
  function ErpModal() {
    const titles = { move: ['Mouvement de stock', 'Enregistrer'], art: ['Nouvel article', 'Enregistrer l’article'], sup: ['Nouveau fournisseur', 'Ajouter'], evt: ['Nouvel événement', 'Créer l’événement'], req: ['Demande d’achat', 'Envoyer la demande'] }[modal]
    const cats = R.cat ? [R.cat] : ['Bureau', 'Informatique', 'Exposition']
    const artOptions = visArts.map(a => <option key={a.id} value={a.id}>{a.name} ({a.qty} {a.unit})</option>)
    const field = (id, label, k, props = {}) => <div style={{ flex: '1 1 150px' }}><label className="lbl" htmlFor={id}>{label}</label><input id={id} className="inp" {...f(k)} {...props} /></div>
    return (
      <Modal title={titles[0]} onClose={() => setModal(null)} width={540}
        footer={<><button className="btn2" onClick={() => setModal(null)}>Annuler</button><button className="btn" disabled={blocked} onClick={submit}>{titles[1]}</button></>}>
        {modal === 'move' && <>
          <div><label className="lbl" htmlFor="mv1">Article</label><select id="mv1" className="inp" {...f('art')}>{artOptions}</select></div>
          <div className="row"><div style={{ flex: '1 1 150px' }}><label className="lbl" htmlFor="mv2">Mouvement</label><select id="mv2" className="inp" {...f('t')}><option>Entrée</option><option>Sortie</option></select></div>{field('mv3', 'Quantité', 'qty', { type: 'number', min: 1 })}</div>
          {field('mv4', 'Motif', 'why', { placeholder: 'Ex. Montage salle 2, retour de prêt…' })}
        </>}
        {modal === 'art' && <>
          {field('ar1', 'Nom de l’article', 'name', { placeholder: 'Ex. Rallonges électriques 5 m' })}
          <div className="row"><div style={{ flex: '1 1 160px' }}><label className="lbl" htmlFor="ar2">Catégorie</label><select id="ar2" className="inp" {...f('cat')}>{cats.map(c => <option key={c}>{c}</option>)}</select></div>{field('ar3', 'Emplacement', 'loc', { placeholder: 'Ex. Réserve B1' })}</div>
          <div className="row">{field('ar4', 'Quantité', 'qty', { type: 'number', min: 0 })}{field('ar5', 'Seuil minimum', 'min', { type: 'number', min: 0 })}{field('ar6', 'Prix unitaire (€)', 'price', { type: 'number', min: 0 })}</div>
        </>}
        {modal === 'sup' && <>
          {field('su1', 'Raison sociale', 'name', { placeholder: 'Ex. Menuiserie du Hainaut SRL' })}
          <div className="row">{field('su2', 'Ville', 'city')}{field('su3', 'Personne de contact', 'contact')}</div>
          <div className="row">{field('su4', 'E-mail', 'email', { type: 'email' })}{field('su5', 'Délai (jours)', 'delay', { type: 'number', min: 0 })}</div>
          {field('su6', 'Conditions commerciales', 'cond', { placeholder: 'Ex. 30 j fin de mois, franco 200 €' })}
        </>}
        {modal === 'evt' && <>
          <div className="row"><div style={{ flex: '1 1 150px' }}><label className="lbl" htmlFor="ev1">Type</label><select id="ev1" className="inp" {...f('type')}><option>Exposition</option><option>Conférence</option><option>Atelier</option></select></div>{field('ev2', 'Titre', 'title', { placeholder: 'Ex. Conférence « Archiver le web »' })}</div>
          <div className="row">{field('ev3', 'Date(s)', 'date', { placeholder: 'Ex. 12/03/2027' })}{field('ev4', 'Lieu', 'place', { placeholder: 'Ex. Auditorium' })}</div>
          <div className="row">{field('ev5', 'Capacité (places)', 'cap', { type: 'number', min: 0 })}{field('ev6', 'Budget (€)', 'budget', { type: 'number', min: 0 })}</div>
        </>}
        {modal === 'req' && <>
          <div><label className="lbl" htmlFor="rq1">Article</label><select id="rq1" className="inp" {...f('art')}>{artOptions}</select></div>
          <div className="row">{field('rq2', 'Quantité', 'qty', { type: 'number', min: 1 })}
            <div style={{ flex: '2 1 200px' }}><label className="lbl" htmlFor="rq3">Imputer à</label><select id="rq3" className="inp" {...f('ev')}><option value="">Aucun (fonctionnement)</option>{d.evs.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select></div></div>
          <div className="muted" style={{ fontSize: 13 }}>Les offres des fournisseurs habituels de cet article seront proposées pour comparaison.</div>
        </>}
      </Modal>
    )
  }
}

function today() {
  return new Date().toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit' })
}
