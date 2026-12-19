import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSettings, updateSettings } from '../db/db'
import { needsBackupReminder } from '../db/backup'
import { cycleStatus, findPeriods, predict } from '../domain/cycles'
import { diffDays } from '../domain/dates'
import { cyclePosition, mascotFor } from '../domain/mood'
import { getStickers, refreshIfPackChanged, unlockStickers } from '../pack/stickers'
import { Welcome } from './Welcome'
import { Memories } from './Memories'
import { QuickStart } from './QuickStart'
import { packPhotos } from '../pack/content'
import type { ISODate } from '../domain/dates'
import { useToday } from './hooks/useToday'
import { Calendar } from './Calendar'
import { DayEditor } from './DayEditor'
import { Header } from './Header'
import { LockScreen } from './LockScreen'
import { Settings } from './Settings'
import { Health } from './Health'
import { Insights } from './Insights'
import { PeriodSheet } from './PeriodSheet'
import { healthPhase } from '../domain/health'

export function App() {
  const today = useToday()
  const days = useLiveQuery(() => db.days.toArray(), [])
  const settings = useLiveQuery(() => getSettings(), [])
  const [editing, setEditing] = useState<ISODate | null>(null)
  const [recording, setRecording] = useState(false)
  const [page, setPage] = useState<'home' | 'settings' | 'health'>('home')
  const [unlocked, setUnlocked] = useState(false)
  const [welcomed, setWelcomed] = useState(false)
  const stickersRow = useLiveQuery(async () => ({ value: await getStickers() }), [])
  const stickers = stickersRow?.value

  useEffect(() => { refreshIfPackChanged() }, [])

  // Re-lock whenever the app goes to the background.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && setUnlocked(false)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  const view = useMemo(() => {
    const periodDays = (days ?? []).filter((d) => d.period).map((d) => d.date)
    const periods = findPeriods(periodDays)
    const prediction = predict(periods, { today })
    const position = cyclePosition(today, periods, prediction)
    const lastStart = periods.filter((p) => p.start <= today).at(-1)?.start
    const next = prediction.upcoming[0]
    const fertile = lastStart && next
      ? { start: diffDays(lastStart, next.fertileStart) + 1, end: diffDays(lastStart, next.fertileEnd) + 1 }
      : null
    const status = cycleStatus(today, periods, prediction)
    const next0 = prediction.upcoming[0]
    const fertileToday = !!next0 && today >= next0.fertileStart && today <= next0.fertileEnd
    const moods = new Map((days ?? []).filter((d) => d.mood).map((d) => [d.date, d.mood!]))
    return {
      logged: new Set(periodDays),
      periods,
      prediction,
      status,
      phase: healthPhase(status, fertileToday),
      mood: mascotFor(today, periods, prediction),
      position,
      fertile,
      moods,
    }
  }, [days, today])
  const { logged, prediction, status } = view

  if (!days || !settings || !stickersRow) return null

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

  if (!welcomed) {
    return (
      <Welcome mood={view.mood} today={today} stickers={stickers}
        onEnter={() => setWelcomed(true)} onUnlock={unlockStickers} />
    )
  }

  if (days.length === 0 && !settings.onboarded) {
    return <QuickStart today={today} onDone={() => updateSettings({ onboarded: true })} />
  }

  if (page === 'settings') return <Settings onClose={() => setPage('home')} />
  if (page === 'health') {
    return <Health today={today} phase={view.phase} stickers={stickers} onClose={() => setPage('home')} />
  }

  return (
    <div className={`app mood-${view.mood}`}>
      <div className="topbar">
        <span className="brand">Vợ iu 💕</span>
        <button className="icon-btn health-btn" aria-label="Sức khoẻ" onClick={() => setPage('health')}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
            <path d="M8 12h2.2l1.2-2 1.6 4 1.2-2H16" strokeLinecap="round" />
          </svg>
        </button>
        <button className="icon-btn gear" aria-label="Cài đặt" onClick={() => setPage('settings')}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
          </svg>
        </button>
      </div>
      <Header status={status} prediction={prediction} today={today} mood={view.mood}
        stickers={stickers} position={view.position} fertile={view.fertile} />
      {needsBackupReminder(settings, today, days.length > 0) && (
        <button className="backup-nudge" onClick={() => setPage('settings')}>
          Bạn chưa sao lưu dữ liệu trong 30 ngày qua. Chạm để sao lưu.
        </button>
      )}
      <Calendar today={today} logged={logged} prediction={prediction} onSelect={setEditing}
        moods={view.moods} stickers={stickers} />
      <Insights periods={view.periods} prediction={prediction} today={today} stickers={stickers} />
      <Memories photos={packPhotos(stickers)} />
      <div className="dock">
        <button className="btn ghost" onClick={() => setRecording(true)}>Ghi kỳ kinh</button>
        <button className="btn primary" onClick={() => setEditing(today)}>Ghi hôm nay</button>
      </div>
      {recording && <PeriodSheet today={today} onClose={() => setRecording(false)} />}
      {editing && <DayEditor date={editing} onClose={() => setEditing(null)} stickers={stickers} />}
    </div>
  )
}
