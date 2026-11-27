// Données de référence. Facteurs d'émission et filières : valeurs indicatives de démonstration,
// à vérifier avant toute mise en production.

export const MATS = {
  mdf: { l: 'Bois peint / MDF', f: { reuse: .02, don: .06, recycle: .12, burn: .35, trash: .45 }, filiere: 'Recyclage bois (panneaux)', prep: ['Retirer vis, agrafes et ferrures', 'Séparer les panneaux traités, vernis ou stratifiés du bois brut', 'Regrouper par type de panneau'], where: 'Parc à conteneurs, rubrique bois B (bois traité).', warn: 'Le bois peint ou vernis va en bois B ; seule la peinture à l’eau est tolérée en filière standard.' },
  plexi: { l: 'Plexiglas (PMMA)', f: { reuse: .03, don: .07, recycle: .5, burn: 3.1, trash: .6 }, filiere: 'Recyclage plastiques rigides', prep: ['Retirer les films de protection et adhésifs', 'Nettoyer les surfaces', 'Ne pas mélanger avec du polycarbonate'], where: 'Parc à conteneurs (plastiques durs) ou reprise par le fournisseur.', warn: 'Les colles et encres imprimées peuvent déclasser la plaque vers l’incinération.' },
  textile: { l: 'Textile', f: { reuse: .02, don: .06, recycle: .5, burn: 1.2, trash: .9 }, filiere: 'Réemploi puis recyclage textile', prep: ['Trier propre / abîmé', 'Retirer œillets, scratchs et agrafes', 'Mettre en sacs fermés'], where: 'Bac de collecte textile ou association de réemploi.', warn: 'Les textiles teints ou enduits sont refusés par certaines filières de réemploi.' },
  carton: { l: 'Carton alvéolé', f: { reuse: .01, don: .04, recycle: .08, burn: .2, trash: 1.1 }, filiere: 'Recyclage papier-carton', prep: ['Retirer rubans adhésifs et agrafes', 'Aplatir', 'Garder au sec'], where: 'Parc à conteneurs ou collecte sélective papier-carton.', warn: 'Les colles d’amidon passent ; les colles synthétiques et plastifications se retirent.' },
  led: { l: 'Rubans LED / DEEE', f: { reuse: .05, don: .1, recycle: .5, burn: null, trash: 1.6 }, why: 'Déchet électrique : interdit en incinération, collecte dédiée obligatoire.', filiere: 'Collecte DEEE', prep: ['Débrancher et retirer les alimentations', 'Enrouler sans casser les circuits', 'Ne pas mélanger avec les déchets ménagers'], where: 'Point de collecte DEEE ou reprise par le revendeur.', warn: 'Retirer piles et batteries à part : elles suivent une filière spécifique.' },
  alu: { l: 'Profilés aluminium', f: { reuse: .03, don: .08, recycle: .45, burn: null, trash: .5 }, why: 'Métal non combustible : incinération impossible.', filiere: 'Recyclage métaux', prep: ['Retirer visserie et joints', 'Séparer anodisé / brut si possible'], where: 'Parc à conteneurs (métaux) ou ferrailleur.', warn: 'L’anodisation et les peintures sont acceptées en fonderie, mais retirer les plastiques.' },
  pvc: { l: 'Bâche PVC', f: { reuse: .03, don: .08, recycle: .6, burn: 2, trash: 1.2 }, filiere: 'Recyclage PVC (limité)', prep: ['Plier à sec', 'Retirer œillets métalliques', 'Garder propre'], where: 'Parc à conteneurs (PVC / plastiques souples) ou fabricant de bâches.', warn: 'Les encres et vernis d’impression réduisent fortement la recyclabilité.' },
  pu: { l: 'Mousse polyuréthane', f: { reuse: .03, don: .08, recycle: 1.4, burn: 3, trash: 2.2 }, filiere: 'Encombrants / valorisation énergétique', prep: ['Retirer toute colle ou tissu collé', 'Compacter si possible'], where: 'Parc à conteneurs, rubrique encombrants ou incinérables.', warn: 'Colles PU et solvants : à signaler au parc, parfois déchet dangereux.' },
  wood: { l: 'Bois brut', f: { reuse: .01, don: .04, recycle: .1, burn: .15, trash: .4 }, filiere: 'Recyclage bois (classe A)', prep: ['Retirer clous et vis', 'Trier par essence si possible'], where: 'Parc à conteneurs, rubrique bois A.', warn: 'Dès qu’il y a peinture, vernis ou colle, le bois passe en classe B.' },
  glass: { l: 'Verre feuilleté', f: { reuse: .02, don: .06, recycle: .12, burn: null, trash: .3 }, why: 'Verre non combustible : incinération impossible.', filiere: 'Recyclage verre plat', prep: ['Retirer films adhésifs et cadres', 'Manipuler avec protections'], where: 'Parc à conteneurs (verre plat), pas la bulle à verre.', warn: 'Le feuilletage et les films adhésifs imposent une filière verre plat spécifique.' },
}

export const ALIASES = { plexi: 'plexiglas pmma acrylique', led: 'led deee électrique ruban', alu: 'aluminium métal profilé', mdf: 'mdf bois peint panneau', wood: 'bois brut sapin', pu: 'mousse polyuréthane pu', pvc: 'pvc bâche', glass: 'verre', textile: 'tissu textile voilage', carton: 'carton papier' }

export const DEST = {
  reuse: { l: 'Réemploi interne', c: '#1F7A6D' },
  don: { l: 'Don / marché', c: '#7A4FB0' },
  recycle: { l: 'Recyclage', c: '#2A7FB8' },
  burn: { l: 'Incinération', c: '#C9811A' },
  trash: { l: 'À jeter', c: '#8B2E3C' },
}
export const ORD = ['reuse', 'don', 'recycle', 'burn', 'trash']

export const DISPOSE = { mdf: 'parc à conteneurs, rubrique bois B (peinture et colle à signaler).', plexi: 'parc à conteneurs, plastiques durs.', textile: 'bac de collecte textile.', carton: 'parc à conteneurs ou collecte papier-carton.', led: 'point de collecte DEEE uniquement.', alu: 'parc à conteneurs, métaux.', pvc: 'parc à conteneurs, plastiques souples.', pu: 'parc à conteneurs, encombrants (signaler colles et solvants).', wood: 'parc à conteneurs, bois A.', glass: 'parc à conteneurs, verre plat.' }

export const TREATS = ['Peinture', 'Colle', 'Vernis', 'Impression', 'Teinture', 'Autre']

export const CONDS = {
  neuf: { l: 'Neuf', d: 'Jamais utilisé', c: '#1F7A6D' },
  tb: { l: 'Très bon état', d: 'Traces d’usage légères', c: '#1F7A6D' },
  bon: { l: 'Bon état', d: 'Usure visible, pleinement utilisable', c: '#2A7FB8' },
  use: { l: 'Usé', d: 'Rayures, chocs ou trous de fixation', c: '#9A6A12' },
  abime: { l: 'Abîmé', d: 'À réparer ou pour pièces', c: '#8B2E3C' },
}
export const CORD = ['neuf', 'tb', 'bon', 'use', 'abime']

export const CITIES = { 'Bruxelles': [50.85, 4.35], 'Anvers': [51.22, 4.40], 'Gand': [51.05, 3.72], 'Mons': [50.45, 3.95], 'Charleroi': [50.41, 4.44], 'Namur': [50.47, 4.87], 'Tournai': [50.61, 3.39], 'Liège': [50.63, 5.57] }

/** Distance à vol d'oiseau entre deux villes connues (km). */
export function dist(a, b) {
  const A = CITIES[a], B = CITIES[b]
  if (!A || !B) return 0
  const r = Math.PI / 180, dl = (B[0] - A[0]) * r, dg = (B[1] - A[1]) * r
  const x = Math.sin(dl / 2) ** 2 + Math.cos(A[0] * r) * Math.cos(B[0] * r) * Math.sin(dg / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(x)))
}

export const tint = (c) => ({ background: c + '1A', color: c, border: '1px solid ' + c + '66' })
export const OCHRE = { background: '#E9A93B', color: '#1F2A44' }
export const fmt = (n) => Math.round(n).toLocaleString('fr-BE')
export const eur = (n) => (Math.round(n * 100) / 100).toLocaleString('fr-BE', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' €'
export const fmtDate = (d, year = true) => d ? new Date(d).toLocaleDateString('fr-BE', year ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }) : '—'
export const fmtDateTime = (d) => new Date(d).toLocaleString('fr-BE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const norm = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Bilan carbone : « avant » = tout incinéré (ou jeté si non combustible), « après » = destinations choisies. */
export function carbon(materials) {
  const done = materials.filter(m => m.destination)
  let before = 0, after = 0
  const segA = {}, segB = {}, lines = []
  for (const m of done) {
    const F = MATS[m.kind].f
    const bd = F.burn != null ? 'burn' : 'trash'
    const b = m.kg * F[bd], a = m.kg * (F[m.destination] ?? 0)
    before += b; after += a
    segB[bd] = (segB[bd] || 0) + b
    segA[m.destination] = (segA[m.destination] || 0) + a
    lines.push({ id: m.id, name: m.name, kg: m.kg, dest: DEST[m.destination].l, co2: a })
  }
  const pct = before > 0 ? Math.round((1 - after / before) * 100) : 0
  return { before, after, segA, segB, lines, has: before > 0, pct: Math.max(pct, 0), unclassified: materials.length - done.length }
}
