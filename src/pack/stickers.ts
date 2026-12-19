import { db } from '../db/db'
import { decryptPack, type PackFile } from './crypto'

const PACK_URL = './stickers.pack.json'
const NETWORK = 'Không tải được bộ sticker. Kiểm tra mạng rồi thử lại.'

export async function getStickers(): Promise<Record<string, string> | undefined> {
  return (await db.media.get('stickers'))?.value
}

async function fetchPack(): Promise<PackFile> {
  try {
    const res = await fetch(PACK_URL, { cache: 'no-cache' })
    if (!res.ok) throw new Error(NETWORK)
    return (await res.json()) as PackFile
  } catch {
    throw new Error(NETWORK)
  }
}

/** Decrypt the bundled pack once; afterwards the stickers live in IndexedDB. */
export async function unlockStickers(pass: string): Promise<void> {
  const file = await fetchPack()
  const value = await decryptPack(file, pass)
  await db.media.put({ key: 'stickers', value, rev: file.iv })
}

/** If a newer pack was published, drop the cached copy so she is asked again. */
export async function refreshIfPackChanged(): Promise<boolean> {
  const row = await db.media.get('stickers')
  if (!row) return false
  let file: PackFile
  try {
    file = await fetchPack()
  } catch {
    return false
  }
  if (row.rev === file.iv) return false
  await db.media.delete('stickers')
  return true
}
