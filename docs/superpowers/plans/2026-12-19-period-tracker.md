# Period Tracker PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Offline, installable PWA for logging and predicting menstrual cycles on one iPhone.

**Architecture:** Pure-TS domain module (`src/domain`) for dates and predictions, tested with Vitest. Dexie wraps IndexedDB (`src/db`). React components (`src/ui`) read via `dexie-react-hooks`. `vite-plugin-pwa` produces the service worker and manifest.

**Tech Stack:** React 18, Vite, TypeScript (strict), Dexie 4, dexie-react-hooks, vite-plugin-pwa, Vitest, @testing-library/react, fake-indexeddb, jsdom.

**Spec:** `docs/superpowers/specs/2026-12-19-period-tracker-design.md`

## Global Constraints
- No network requests at runtime except loading the app's own static files (no CDN fonts, no analytics).
- All UI copy in Vietnamese.
- Dates are local calendar strings `YYYY-MM-DD`; never store `Date` objects or UTC timestamps for days.
- Defaults: cycle 28 days, period 5 days. Valid cycle 15–60 days. Average over last up to 6.
- Ovulation = next start − 14; fertile window = ovulation − 5 … ovulation + 1.
- Disclaimer visible in Settings: "Dự đoán chỉ mang tính tham khảo, không dùng để tránh thai."

## Review Focus
- Month/year boundaries and DST: day arithmetic across 31 Mar / 31 Dec must not drift. → test in Task 1.
- Only one logged period (no complete cycle) → defaults used. → Task 1.
- A single missing day inside a period (gap of 1) still counts as one period. → Task 1.
- Importing a malformed or foreign JSON file must reject without wiping existing data. → Task 2.
- Today is inside a logged period → header shows "Ngày thứ N của kỳ kinh", not a negative countdown. → Task 1 (`cycleStatus`).

---

### Task 1: Scaffold + domain logic

**Files:**
- Create: project scaffold (`npm create vite@latest . -- --template react-ts`), `vitest` config in `vite.config.ts`
- Create: `src/domain/dates.ts`, `src/domain/cycles.ts`
- Test: `src/domain/dates.test.ts`, `src/domain/cycles.test.ts`

**Interfaces:**
- Produces:
  - `type ISODate = string`
  - `addDays(d: ISODate, n: number): ISODate`, `diffDays(a: ISODate, b: ISODate): number` (b − a), `todayISO(): ISODate`, `monthGrid(year: number, month0: number): ISODate[]` (42 cells, weeks start Monday)
  - `type Period = { start: ISODate; end: ISODate; length: number }`
  - `findPeriods(periodDays: ISODate[]): Period[]` (sorted; gap ≤ 1 day merges)
  - `type Prediction = { avgCycle: number; avgPeriod: number; upcoming: { start: ISODate; end: ISODate; ovulation: ISODate; fertileStart: ISODate; fertileEnd: ISODate }[] }`
  - `predict(periods: Period[], opts?: { defaultCycle?: number; defaultPeriod?: number; count?: number }): Prediction` (count default 3)
  - `type CycleStatus = { kind: 'none' } | { kind: 'inPeriod'; day: number } | { kind: 'countdown'; days: number }`
  - `cycleStatus(today: ISODate, periods: Period[], pred: Prediction): CycleStatus`

- [ ] Step 1: Scaffold, install deps, add `"test": "vitest run"`; `npm test` runs (no tests yet OK).
- [ ] Step 2: Write failing tests:
  - `addDays('2026-12-31', 1) === '2027-01-01'`; `addDays('2026-03-28', 7) === '2026-04-04'`; `diffDays('2026-02-01','2026-03-01') === 28`
  - `monthGrid(2026, 11)` length 42, first cell `'2026-11-30'`
  - `findPeriods(['2026-01-01','2026-01-02','2026-01-04','2026-01-30'])` → 2 periods, first `{start:'2026-01-01', end:'2026-01-04', length:4}`
  - `predict([])` → avgCycle 28, avgPeriod 5, upcoming `[]`
  - `predict(one period starting '2026-01-01' length 5)` → avgCycle 28, upcoming[0].start `'2026-01-29'`, ovulation `'2026-01-15'`, fertileStart `'2026-01-10'`, fertileEnd `'2026-01-16'`
  - starts 01-01, 01-31, 03-01 (cycles 30, 29) → avgCycle 30 (Math.round of 29.5), upcoming[0].start `'2026-03-31'`
  - a 70-day cycle among others is ignored
  - more than 6 cycles → only last 6 averaged
  - `cycleStatus('2026-01-03', [period 01-01..01-05], pred)` → `{kind:'inPeriod', day:3}`; on `'2026-01-27'` with next start 01-29 → `{kind:'countdown', days:2}`; no periods → `{kind:'none'}`
- [ ] Step 3: Run `npm test` → FAIL.
- [ ] Step 4: Implement. Use UTC-noon `Date` internally in `dates.ts` to avoid DST drift. Upcoming starts: first = last start + avgCycle, then + avgCycle repeatedly; if the first upcoming start is before today, roll forward until ≥ today is NOT done in `predict` (UI passes it through as-is).
- [ ] Step 5: `npm test` → PASS. Commit `feat: domain date and cycle prediction`.

### Task 2: Storage + backup

**Files:**
- Create: `src/db/db.ts`, `src/db/backup.ts`
- Test: `src/db/backup.test.ts` (uses `fake-indexeddb/auto`)

**Interfaces:**
- Consumes: `ISODate`
- Produces:
  - `type Flow = 'light'|'medium'|'heavy'`
  - `type DayLog = { date: ISODate; period: boolean; flow?: Flow; symptoms: string[]; mood?: string; note?: string }`
  - `type Settings = { id: 'main'; lockEnabled: boolean; credentialId?: string; lastBackupAt?: ISODate }`
  - `db` (Dexie: `days` keyed by `date`, `settings` keyed by `id`)
  - `saveDay(log: DayLog): Promise<void>` — deletes the row when `period` false and no other field set
  - `getSettings(): Promise<Settings>` (creates default), `updateSettings(p: Partial<Settings>): Promise<void>`
  - `exportBackup(): Promise<string>` JSON `{ app: 'period-tracker', version: 1, days: DayLog[] }`, sets `lastBackupAt`
  - `importBackup(json: string): Promise<number>` replaces `days` in one transaction; returns count; throws `Error('File sao lưu không hợp lệ')` on bad input

- [ ] Step 1: Failing tests: export→clear→import round-trips 2 logs; `importBackup('{"foo":1}')` throws and existing days remain; `importBackup('not json')` throws; `saveDay` with empty log deletes row; export sets `lastBackupAt` to today.
- [ ] Step 2: Run → FAIL. Step 3: Implement (validate every day has ISO `date` and boolean `period`). Step 4: Run → PASS. Commit `feat: IndexedDB storage and backup`.

### Task 3: Calendar + day editor UI

**Files:**
- Create: `src/ui/App.tsx`, `src/ui/Calendar.tsx`, `src/ui/DayEditor.tsx`, `src/ui/Header.tsx`, `src/ui/styles.css`, `src/ui/constants.ts`
- Test: `src/ui/Calendar.test.tsx`

**Interfaces:**
- Consumes: Task 1 + Task 2 exports.
- Produces: `classifyDay(date: ISODate, logged: Set<ISODate>, pred: Prediction, today: ISODate): ('period'|'predicted'|'fertile'|'ovulation'|'today')[]` exported from `Calendar.tsx`.
- `constants.ts`: `SYMPTOMS = ['Đau bụng','Đau lưng','Đau đầu','Mụn','Căng ngực','Đầy hơi','Mệt mỏi']`, `MOODS = ['Vui','Bình thường','Buồn','Cáu gắt','Lo âu']`, `FLOWS = {light:'Ít', medium:'Vừa', heavy:'Nhiều'}`.

- [ ] Step 1: Failing tests for `classifyDay` (logged day → includes 'period'; predicted start → 'predicted'; ovulation → 'ovulation'); render `<Calendar>` for Dec 2026 shows header "Tháng 12, 2026" and 42 cells; clicking next shows "Tháng 1, 2027".
- [ ] Step 2: Run → FAIL. Step 3: Implement. Header copy: inPeriod → "Ngày thứ {day} của kỳ kinh"; countdown → "Còn {days} ngày đến kỳ tiếp theo" (days ≤ 0 → "Kỳ kinh có thể đã đến"); none → "Chạm vào một ngày để ghi kỳ kinh". Banner "Còn {days} ngày đến kỳ" when countdown 1–2. Weekday labels T2…CN. DayEditor is a bottom sheet: period toggle, flow chips, symptom chips (multi), mood chips, note textarea, Lưu button → `saveDay`. Mobile-first, `env(safe-area-inset-*)`, rose accent.
- [ ] Step 4: Run → PASS; `npm run build` succeeds. Commit `feat: calendar and day editor`.

### Task 4: Settings, backup reminder, Face ID lock

**Files:**
- Create: `src/ui/Settings.tsx`, `src/ui/LockScreen.tsx`, `src/lock/webauthn.ts`
- Test: `src/ui/Settings.test.tsx`

**Interfaces:**
- Consumes: `getSettings`, `updateSettings`, `exportBackup`, `importBackup`.
- Produces: `registerLock(): Promise<string>` (credential id, base64url), `verifyLock(credentialId: string): Promise<boolean>` — `navigator.credentials.create/get` with `authenticatorAttachment:'platform'`, `userVerification:'required'`, random local challenge (no server; presence of successful user verification is the unlock signal). `needsBackupReminder(s: Settings, today: ISODate, hasData: boolean): boolean` → true if hasData and (no lastBackupAt or ≥ 30 days ago).

- [ ] Step 1: Failing tests: `needsBackupReminder` cases (never backed up → true; 29 days → false; 30 → true; no data → false); Settings renders disclaimer text verbatim; import of bad file shows "File sao lưu không hợp lệ".
- [ ] Step 2: Run → FAIL. Step 3: Implement. Export downloads `chu-ky-YYYY-MM-DD.json` via Blob + `<a download>` (iOS opens share sheet). Lock toggle hidden when `window.PublicKeyCredential` absent. App shows LockScreen with "Mở khóa bằng Face ID" button when `lockEnabled`, re-locks on `visibilitychange` hidden.
- [ ] Step 4: Run → PASS. Commit `feat: settings, backup reminder, Face ID lock`.

### Task 5: PWA packaging

**Files:**
- Modify: `vite.config.ts`, `index.html`
- Create: `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` (180), generated from an SVG drop icon

- [ ] Step 1: Configure `VitePWA({ registerType:'autoUpdate', manifest:{ name:'Chu Kỳ', short_name:'Chu Kỳ', lang:'vi', display:'standalone', theme_color:'#e11d48', background_color:'#fff1f2', icons:[192,512] } })`, `base:'./'`. `index.html`: `lang="vi"`, `apple-mobile-web-app-capable`, `viewport-fit=cover`, apple-touch-icon.
- [ ] Step 2: `npm run build` → `dist/sw.js` and `dist/manifest.webmanifest` exist. `npm test` → PASS. Commit `feat: PWA manifest and service worker`.
