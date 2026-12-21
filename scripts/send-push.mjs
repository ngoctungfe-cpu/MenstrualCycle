// Sends a water reminder to every subscription in PUSH_SUBSCRIPTION.
// Env: VAPID_PRIVATE_KEY (secret), PUSH_SUBSCRIPTION (secret: one JSON object or an array).
import * as webpush from 'web-push'
import { readFileSync } from 'node:fs'

const priv = process.env.VAPID_PRIVATE_KEY
const raw = process.env.PUSH_SUBSCRIPTION
if (!priv || !raw) {
  console.log('VAPID_PRIVATE_KEY or PUSH_SUBSCRIPTION not set yet, skipping.')
  process.exit(0)
}

const MESSAGES = [
  'Vợ iu ơi, uống một ly nước nào 💧',
  'Tới giờ uống nước rồi nè 🥤 Tùng nhắc đó!',
  'Uống nước cho da đẹp nha vợ 💦',
  'Một ngụm nước thôi cũng được, uống đi vợ 😘',
  'Nhắc nhẹ: vợ uống nước chưa? 💧',
]
const hourVN = (new Date().getUTCHours() + 7) % 24
// A scheduled run GitHub delayed into the night must not wake her up. Manual runs always send.
if (process.env.EVENT === 'schedule' && (hourVN < 8 || hourVN >= 23)) {
  console.log(`Quiet hours in Vietnam (${hourVN}h), skipping.`)
  process.exit(0)
}
const body = MESSAGES[(hourVN + new Date().getUTCDate()) % MESSAGES.length]

const pub = readFileSync(new URL('../src/push/config.ts', import.meta.url), 'utf8').match(/'([A-Za-z0-9_-]{60,})'/)?.[1]
if (!pub) throw new Error('VAPID public key not found in src/push/config.ts')

webpush.setVapidDetails('https://github.com/ngoctungfe-cpu/menstrualcycle', pub, priv)
let parsed
try {
  parsed = JSON.parse(raw)
} catch {
  console.error('PUSH_SUBSCRIPTION is not valid JSON. Paste the code from the app again.')
  process.exit(1)
}
const subs = Array.isArray(parsed) ? parsed : [parsed]
let failed = 0
let expired = 0
for (const sub of subs) {
  try {
    await webpush.sendNotification(sub, JSON.stringify({ title: 'Vợ iu ơi 💕', body, tag: 'water' }), { TTL: 3600, urgency: 'normal' })
    console.log('sent', new URL(sub.endpoint).host)
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) {
      expired++
      console.warn('Subscription expired: open the app, tap "Bật nhắc uống nước" again and update the PUSH_SUBSCRIPTION secret.')
    } else {
      failed++
      console.error('failed', e.statusCode ?? '', e.message)
    }
  }
}
// Expired subscriptions are a "re-subscribe" chore, not a broken job; real errors fail the run.
if (failed > 0 && failed + expired === subs.length) process.exit(1)
