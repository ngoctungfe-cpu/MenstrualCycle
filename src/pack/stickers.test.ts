import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../db/db'
import { encryptPack } from './crypto'
import { getStickers, refreshIfPackChanged, unlockStickers } from './stickers'

beforeEach(async () => {
  await db.media.clear()
  const file = await encryptPack({ hon: 'data:image/png;base64,AA' }, '1234', 1000)
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(file))))
})

describe('unlockStickers', () => {
  it('decrypts and keeps the stickers on the device', async () => {
    expect(await getStickers()).toBeUndefined()
    await unlockStickers('1234')
    expect(await getStickers()).toEqual({ hon: 'data:image/png;base64,AA' })
  })
  it('wrong passcode stores nothing', async () => {
    await expect(unlockStickers('0000')).rejects.toThrow('Mật mã chưa đúng')
    expect(await getStickers()).toBeUndefined()
  })
})

describe('pack revisions and network errors', () => {
  it('shows a friendly message when offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Load failed') }))
    await expect(unlockStickers('1234')).rejects.toThrow('Không tải được bộ sticker. Kiểm tra mạng rồi thử lại.')
  })
  it('forgets cached stickers when a newer pack is published', async () => {
    await unlockStickers('1234')
    const newer = await encryptPack({ hon: 'data:new' }, '1234', 1000)
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(newer))))
    expect(await refreshIfPackChanged()).toBe(true)
    expect(await getStickers()).toBeUndefined()
  })
  it('keeps cached stickers when the pack is unchanged or unreachable', async () => {
    await unlockStickers('1234')
    expect(await refreshIfPackChanged()).toBe(false)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
    expect(await refreshIfPackChanged()).toBe(false)
    expect(await getStickers()).toBeDefined()
  })
})
