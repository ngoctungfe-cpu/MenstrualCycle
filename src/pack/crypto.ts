// Encrypted sticker pack: AES-GCM-256 with a key derived from the passcode
// via PBKDF2-SHA256. Shared by the browser and the build script (no imports).

export type PackFile = { v: 1; iter: number; salt: string; iv: string; data: string }

const enc = new TextEncoder()
const dec = new TextDecoder()

const toB64 = (u: Uint8Array) => {
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s)
}
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function deriveKey(pass: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass.trim()), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iter },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptPack(stickers: Record<string, string>, pass: string, iter = 600_000): Promise<PackFile> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(pass, salt, iter)
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(stickers)))
  return { v: 1, iter, salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(ct)) }
}

export async function decryptPack(file: PackFile, pass: string): Promise<Record<string, string>> {
  const key = await deriveKey(pass, fromB64(file.salt), file.iter)
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(file.iv) as BufferSource }, key, fromB64(file.data) as BufferSource)
    return JSON.parse(dec.decode(pt))
  } catch {
    throw new Error('Mật mã chưa đúng')
  }
}
