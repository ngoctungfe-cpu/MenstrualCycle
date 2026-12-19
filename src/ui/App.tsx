import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSettings, updateSettings } from '../db/db'
import { needsBackupReminder } from '../db/backup'
import { cycleStatus, findPeriods, predict } from '../domain/cycles'
import type { ISODate } from '../domain/dates'
import { useToday } from './hooks/useToday'
import { Calendar } from './Calendar'
import { DayEditor } from './DayEditor'
import { Header } from './Header'
import { LockScreen } from './LockScreen'
import { Settings } from './Settings'

export function App() {
  const today = useToday()
  const days = useLiveQuery(() => db.days.toArray(), [])
  const settings = useLiveQuery(() => getSettings(), [])
  const [editing, setEditing] = useState<ISODate | null>(null)
  const [page, setPage] = useState<'home' | 'settings'>('home')
  const [unlocked, setUnlocked] = useState(false)

  // Re-lock whenever the app goes to the background.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && setUnlocked(false)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  const { logged, prediction, status } = useMemo(() => {
    const periodDays = (days ?? []).filter((d) => d.period).map((d) => d.date)
    const periods = findPeriods(periodDays)
    const prediction = predict(periods, { today })
    return { logged: new Set(periodDays), prediction, status: cycleStatus(today, periods, prediction) }
  }, [days, today])

  if (!days || !settings) return null

  if (settings.lockEnabled && settings.credentialId && !unlocked) {
    return (
      <LockScreen
        credentialId={settings.credentialId}
        onUnlock={() => setUnlocked(true)}
        onRecreated={async (credentialId) => {
          await updateSettings({ credentialId })
          setUnlocked(true)
        }}
      />
    )
  }

  if (page === 'settings') return <Settings onClose={() => setPage('home')} />

  return (
    <div className="app">
      <div className="topbar">
        <span className="brand">Chu Kỳ</span>
        <button className="icon-btn gear" aria-label="Cài đặt" onClick={() => setPage('settings')}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
          </svg>
        </button>
      </div>
      <Header status={status} prediction={prediction} />
      {needsBackupReminder(settings, today, days.length > 0) && (
        <button className="backup-nudge" onClick={() => setPage('settings')}>
          Bạn chưa sao lưu dữ liệu trong 30 ngày qua. Chạm để sao lưu.
        </button>
      )}
      <Calendar today={today} logged={logged} prediction={prediction} onSelect={setEditing} />
      <div className="dock">
        <button className="btn primary wide" onClick={() => setEditing(today)}>Ghi hôm nay</button>
      </div>
      {editing && <DayEditor date={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
