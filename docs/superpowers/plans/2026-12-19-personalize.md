# Personalization v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Welcome screen, local sticker pack as moods, cover photo, cycle ring, dark mode, sweet messages, media in backup.
**Spec:** `docs/superpowers/specs/2026-12-19-personalize-design.md`

## Global Constraints
- No personal image files in repo. Media only in IndexedDB.
- Vietnamese copy. Default title "Vợ của Tùng".
- Existing 56 tests stay green.

## Review Focus
- Legacy mood strings from v1 still render.
- Import of v1 backup still works.
- Paste box receiving text instead of image → friendly error, nothing saved.
- Deleting a sticker used by past days → those days fall back to no mood icon, no crash.
- Large photos (12MP HEIC/JPEG) are downscaled before storing.

---

### Task 1: Data — moods, stickers, media, backup v2
Files: `src/domain/mood.ts` (+test), `src/db/db.ts` (version 2: `stickers: 'id'`, `media: 'key'`), `src/db/media.ts`, `src/db/backup.ts` (+tests)
- `type MoodRef = { kind:'emoji'; char:string } | { kind:'sticker'; id:string }`; `parseMood(s?: string): MoodRef | undefined` (legacy 'Vui'→😊,'Bình thường'→😐,'Buồn'→😢,'Cáu gắt'→😤,'Lo âu'→😰); `moodToString(m: MoodRef): string`.
- `type Sticker = { id: string; name: string; blob: Blob; createdAt: number }`; `addSticker(name, blob)`, `deleteSticker(id)`.
- `media` rows `{ key: 'cover', blob }`; `setCover(blob|null)`; Settings gains `title?: string`.
- Backup v2: `{app, version:2, days, settings:{title}, stickers:[{id,name,createdAt,dataUrl}], cover?: dataUrl}`; import accepts version 1 (days only) and 2.
Tests: parseMood legacy + new; v1 import still works; v2 round-trip restores stickers and cover; sticker with bad dataUrl rejected without wiping.

### Task 2: Image utils + Sticker pack + cover in Settings
Files: `src/ui/image.ts` (`downscale(blob, max, type): Promise<Blob>` via createImageBitmap+canvas; passthrough if unsupported), `src/ui/StickerPack.tsx` (+test), Settings additions.
- Paste box: `contenteditable` div; on `paste` take first `image/*` item from clipboardData; also MutationObserver/`input` handler to catch inserted `<img>` (iOS stickers insert an img with blob/data src) → fetch → blob. Text-only → "Đó là chữ, hãy chọn một sticker nhé." Then name field + "Lưu sticker".
- File input `accept="image/*"` as alternative.
Tests: pasting a File via clipboard event adds a sticker named as typed; pasting text shows the error and adds nothing; delete removes.

### Task 3: Welcome screen, mood picker, calendar mood, sweet messages
Files: `src/ui/Welcome.tsx` (+test), `src/ui/MoodPicker.tsx` (+test), Calendar/DayEditor/App updates, `src/domain/messages.ts` (+test)
- Welcome shows title from settings (default "Vợ của Tùng"), cover image (object URL) or fallback, sweet line, "Vào thôi" → onEnter. App shows it once per launch (state).
- `pickMessage(status: CycleStatus, inFertile: boolean, seed: number): string`.
Tests: Welcome renders default title and calls onEnter; MoodPicker lists stickers before emoji and returns `sticker:<id>`; calendar cell shows emoji for a day with mood; deleted sticker id renders no icon.

### Task 4: Cycle ring + dark mode
Files: `src/ui/CycleRing.tsx` (+test), `styles.css`
- `cyclePosition(today, periods, pred): { day: number; length: number } | null` in `src/domain/cycles.ts` (+test): day since last start (1-based), length avgCycle.
- Ring: SVG arcs for period (blood), fertile (green), rest (line); today dot; center shows status. Dark palette via `@media (prefers-color-scheme: dark)` tokens.
Tests: cyclePosition values; ring renders aria-label "Ngày 10 / 28 của chu kỳ".
