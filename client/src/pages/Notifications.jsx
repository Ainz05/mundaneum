import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { Switch } from '../components/ui.jsx'
import { fmtDateTime } from '../reference.js'

export default function Notifications({ me, setMe, fail, refreshUnread }) {
  const [list, setList] = useState(null)
  const load = useCallback(() => api('/notifications').then(setList).catch(fail), [fail])
  useEffect(() => { load() }, [load])

  const toggle = async (v) => { try { setMe(await api('/me', { method: 'PATCH', body: { notifOn: v } })) } catch (e) { fail(e) } }
  const read = async (id) => { try { await api(`/notifications/${id}/read`, { method: 'POST' }); load(); refreshUnread() } catch (e) { fail(e) } }
  const readAll = async () => { try { await api('/notifications/read-all', { method: 'POST' }); load(); refreshUnread() } catch (e) { fail(e) } }

  return (
    <div className="col" style={{ gap: 14, maxWidth: 760 }}>
      <div className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Switch on={me.notifOn} onChange={toggle} label="Notifications de clôture" />
        <span style={{ flex: 1, minWidth: 200 }}>Recevoir les notifications de clôture des autres musées</span>
        <button className="btn2" onClick={readAll}>Tout marquer comme lu</button>
      </div>
      {!list && <p>Chargement…</p>}
      {list?.length === 0 && <div className="card" style={{ padding: 24 }}>Aucune notification.</div>}
      {list?.map(n => (
        <div key={n.id} className="card" style={{ padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', background: n.read ? '#fff' : '#FFFBF1' }}>
          <div style={{ flex: 1 }}><div style={{ fontWeight: n.read ? 400 : 700 }}>{n.text}</div><div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{fmtDateTime(n.createdAt)}</div></div>
          {!n.read && <button className="btn2" style={{ minHeight: 36, fontSize: 13 }} onClick={() => read(n.id)}>Marquer comme lu</button>}
        </div>
      ))}
    </div>
  )
}
