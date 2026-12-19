// Sends a water reminder to every subscription in PUSH_SUBSCRIPTION.
// Env: VAPID_PRIVATE_KEY (secret), PUSH_SUBSCRIPTION (secret: one JSON object or an array).
import * as webpush from 'web-push'
import { readFileSync } from 'node:fs'

const pub = readFileSync(new URL('../src/push/config.ts', import.meta.url), 'utf8').match(/'([A-Za-z0-9_-]{60,})'/)[1]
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
const body = MESSAGES[(hourVN + new Date().getUTCDate()) % MESSAGES.length]

webpush.setVapidDetails('https://github.com/ngoctungfe-cpu/menstrualcycle', pub, priv)
const parsed = JSON.parse(raw)
const subs = Array.isArray(parsed) ? parsed : [parsed]
let failed = 0
for (const sub of subs) {
  try {
    await webpush.sendNotification(sub, JSON.stringify({ title: 'Vợ iu ơi 💕', body, tag: 'water' }), { TTL: 3600, urgency: 'normal' })
    console.log('sent', new URL(sub.endpoint).host)
  } catch (e) {
    failed++
    console.error('failed', e.statusCode ?? '', e.body ?? e.message)
  }
}
if (failed === subs.length) process.exit(1)
