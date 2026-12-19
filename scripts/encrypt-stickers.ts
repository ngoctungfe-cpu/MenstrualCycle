// Usage: STICKER_PASS=xxxx [STICKER_META='{...}'] node scripts/encrypt-stickers.ts <dir with 1..6 .webp or .png>
// Writes public/stickers.pack.json. The PNGs themselves must never be committed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { encryptPack } from '../src/pack/crypto.ts'

const FILE_TO_MOOD: Record<string, string> = {
  '1': 'khoc',
  '2': 'tinh-nghich',
  '3': 'hon',
  '4': 'cau',
  '5': 'nu-hoang',
  '6': 'lo',
}

const dir = process.argv[2]
const pass = process.env.STICKER_PASS
if (!dir || !pass) throw new Error('need <dir> and STICKER_PASS')

const stickers: Record<string, string> = {}
for (const [n, mood] of Object.entries(FILE_TO_MOOD)) {
  const webp = join(dir, `${n}.webp`)
  const [path, mime] = existsSync(webp) ? [webp, 'image/webp'] : [join(dir, `${n}.png`), 'image/png']
  stickers[mood] = `data:${mime};base64,` + readFileSync(path).toString('base64')
}
// Optional wedding photos photo-1..N.webp, and private meta (e.g. {"meta:wedding":"YYYY-MM-DD","meta:met":"YYYY-MM-DD"})
for (let i = 1; existsSync(join(dir, `photo-${i}.webp`)); i++) {
  stickers[`photo:${i}`] = 'data:image/webp;base64,' + readFileSync(join(dir, `photo-${i}.webp`)).toString('base64')
}
Object.assign(stickers, JSON.parse(process.env.STICKER_META ?? '{}'))
const pack = await encryptPack(stickers, pass)
writeFileSync('public/stickers.pack.json', JSON.stringify(pack))
console.log('wrote public/stickers.pack.json', Object.keys(stickers))
