# Personalization v2 — Design

## Intent
The app is a gift from Tùng to his wife. It should feel like hers: a welcome screen, their own stickers, their photos. Personal images never enter the (public) repo — they are added on the phone and stored in IndexedDB.

## Goals
- Welcome screen on every cold launch: cover photo (or illustrated fallback), title "Vợ của Tùng", a sweet line, button "Vào thôi". Title editable in Settings (default "Vợ của Tùng").
- Cover photo picked from Photos in Settings; stored locally as Blob (downscaled to ≤1600px JPEG).
- Sticker pack: Settings → "Bộ sticker". Add by (a) paste box: tap, choose a sticker on the iOS keyboard, app captures the pasted/inserted image; (b) pick image from Photos. Each sticker has a name. Stored as Blob (≤512px PNG, keep transparency). Delete supported.
- Mood picker in DayEditor = user stickers first, then default emoji 😊 😐 😢 😤 😰 🥰 😴. Mood stored as `emoji:<char>` or `sticker:<id>`; legacy text moods (Vui…) still display (mapped to emoji).
- Calendar cell shows a small mood (sticker thumb or emoji) under the day number.
- Home: cycle ring (SVG) showing day of cycle, phases: menstrual (period length), follicular, fertile window, luteal; dot for today. Big status text stays beside/inside.
- Dark mode following `prefers-color-scheme`.
- Sweet messages: rotating line by status (period / soon / fertile / normal), addressed to "vợ".
- Backup v2 includes stickers, cover photo and title as data URLs; import accepts v1 and v2.

## Non-goals
Push notifications, cloud sync, multiple users.

## Approaches
- Bundled stickers in repo: rejected (public repo, faces).
- Local-only media in IndexedDB (chosen).

## Left to builder
Ring geometry/visual, exact sweet copy, image downscale via canvas.
