# Period Tracker PWA — Design

## Intent
Personal app to track the menstrual cycle on one iPhone 16 Pro Max. Owner is a frontend dev with no Mac and no Apple Developer account, so the app is a PWA installed via Safari "Add to Home Screen". Data is sensitive: it never leaves the phone.

## Goals
- Log period start/end, flow, symptoms, mood, notes per day.
- Month calendar: logged period days (red), predicted period (light red), fertile window (green), ovulation day (dark green), today marker.
- Header: "Còn X ngày đến kỳ tiếp theo" / "Ngày thứ N của kỳ kinh".
- Prediction from average of the last 3–6 complete cycles; defaults 28-day cycle, 5-day period until data exists.
- Works fully offline, installable, full screen.
- Optional Face ID lock (WebAuthn passkey, platform authenticator).
- Export/import JSON backup; reminder banner if no backup in 30 days.
- In-app banner "Còn 2 ngày đến kỳ" when period is ≤ 2 days away.
- UI in Vietnamese.

## Non-goals (v1)
Push notifications, cloud sync, accounts, pregnancy mode, partner sharing, App Store.

## Anti-goals
- Any network request carrying user data (no analytics, no CDN fonts).
- Presenting predictions as contraception guidance — show a disclaimer.

## Constraints
- iOS Safari PWA: IndexedDB storage; no scheduled local notifications without a push server.
- Must be served over HTTPS (GitHub Pages or Vercel, static).
- Deleting the home-screen app deletes its data → backup reminder.

## Approaches considered
1. **SwiftUI native** — best notifications/Face ID; needs Mac + Xcode; free signing expires every 7 days. Rejected: no Mac.
2. **React Native + Expo** — JS/TS; installing a standalone build still needs Mac or paid account. Rejected.
3. **PWA (chosen)** — no Mac, no fee, offline, installable. Trade-off: reminders only in-app in v1.

## Decided how
- React 18 + Vite + TypeScript, `vite-plugin-pwa` (service worker, manifest).
- IndexedDB via Dexie.
- Pure-TS prediction module with unit tests (Vitest).
- Static hosting with HTTPS.

## Data model
- `DayLog { date: 'YYYY-MM-DD', period: boolean, flow?: 'light'|'medium'|'heavy', symptoms: string[], mood?: string, note?: string }`
- `Settings { defaultCycleLength: 28, defaultPeriodLength: 5, lockEnabled: boolean, credentialId?: string, lastBackupAt?: string }`
- A "period" = run of consecutive days with `period: true` (gap of 1 day tolerated). Cycle length = days between consecutive period starts.

## Prediction rules
- Cycles shorter than 15 or longer than 60 days are ignored as outliers.
- Avg cycle = mean of last up to 6 valid cycles (need ≥ 1; else default). Avg period = mean of last up to 6 period lengths.
- Next start = last start + avg cycle (repeat forward to fill visible months, up to 3 cycles).
- Ovulation = next start − 14; fertile window = ovulation −5 … +1.

## Left to the builder (my calls)
- Visual style: soft, light theme, rose accent; mobile-first, safe-area insets.
- Symptom list: đau bụng, đau lưng, đau đầu, mụn, căng ngực, đầy hơi, mệt mỏi; moods: vui, bình thường, buồn, cáu gắt, lo âu.
- Hosting target chosen at deploy time (needs owner's go-ahead to create repo).
