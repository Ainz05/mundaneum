import { useEffect, useRef } from 'react'

export const ICONS = {
  logo: 'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M12 3l9 5H3z',
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  expos: 'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M12 3l9 5H3z',
  market: 'M3 7h18l-2 13H5zM8 7a4 4 0 0 1 8 0',
  recycle: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  carbon: 'M5 21c0-9 5-15 15-16 0 10-6 15-15 16zM5 21l8-8',
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  back: 'M15 18l-6-6 6-6',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  dash: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  stocks: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  purchases: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4',
  suppliers: 'M1 6h13v11H1zM14 10h4l3 3v4h-7M4 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  events: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  budget: 'M3 7h18v12H3zM3 11h18M16 15h2',
}

export function Icon({ name, size = 22, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] || name} />
    </svg>
  )
}

export function Switch({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      style={{ width: 52, height: 30, minHeight: 30, borderRadius: 99, border: 0, padding: 3, flex: 'none', background: on ? '#2B3FA3' : '#a9a9a9', display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start' }}>
      <span style={{ width: 24, height: 24, borderRadius: 99, background: '#fff', display: 'block' }} />
    </button>
  )
}

/** Fenêtre modale accessible : focus piégé, Échap pour fermer. */
export function Modal({ title, onClose, width = 560, children, footer }) {
  const ref = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const el = ref.current
    const previous = document.activeElement
    el?.querySelector('input,select,textarea,button')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll('button:not([disabled]),input,select,textarea,a[href]')]
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
      }
    }
    el?.addEventListener('keydown', onKey)
    return () => { el?.removeEventListener('keydown', onKey); previous?.focus?.() }
  }, [])
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="card modal" style={{ maxWidth: width }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h2 className="h" style={{ fontSize: 22 }}>{title}</h2>
          <button className="btn2" style={{ minHeight: 36 }} onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        {children}
        {footer && <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>{footer}</div>}
      </div>
    </div>
  )
}

/** Boutons de choix (sélecteur segmenté). */
export function Pills({ options, value, onChange, disabledReason }) {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {options.map(o => {
        const on = Array.isArray(value) ? value.includes(o.k) : value === o.k
        const why = disabledReason?.(o.k)
        return (
          <button key={o.k} type="button" className="opt" disabled={!!why} title={why || o.title || ''} aria-pressed={on}
            onClick={() => onChange(o.k)}
            style={{ border: '2px solid ' + (on ? (o.c || '#2B3FA3') : '#E6DDCF'), background: on ? (o.c ? o.c + '22' : '#EEF0FB') : '#fff', fontWeight: on ? 700 : 500, opacity: why ? .45 : 1, whiteSpace: 'nowrap' }}>
            {on ? '✓ ' : ''}{o.l}
          </button>
        )
      })}
    </div>
  )
}

export const Chip = ({ style, children }) => <span className="chip" style={style}>{children}</span>

export function Empty({ children, action }) {
  return (
    <div className="card" style={{ padding: '36px 20px', textAlign: 'center' }}>
      <svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="#5A6275" strokeWidth="2" aria-hidden="true"><rect x="10" y="8" width="44" height="34" rx="2" /><path d="M20 52h24M32 42v10" /></svg>
      <p style={{ margin: '12px 0' }}>{children}</p>
      {action}
    </div>
  )
}
