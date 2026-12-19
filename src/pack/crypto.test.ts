import { describe, expect, it } from 'vitest'
import { decryptPack, encryptPack } from './crypto'

describe('sticker pack crypto', () => {
  it('round-trips with the right passcode', async () => {
    const file = await encryptPack({ hon: 'data:image/png;base64,AAAA' }, 'correct horse', 1000)
    expect(JSON.stringify(file)).not.toContain('AAAA')
    expect(await decryptPack(file, 'correct horse')).toEqual({ hon: 'data:image/png;base64,AAAA' })
  })
  it('rejects a wrong passcode with a Vietnamese message', async () => {
    const file = await encryptPack({ hon: 'x' }, 'correct horse', 1000)
    await expect(decryptPack(file, '111111')).rejects.toThrow('Mật mã chưa đúng')
  })
  it('trims spaces around the passcode', async () => {
    const file = await encryptPack({ hon: 'x' }, 'correct horse', 1000)
    expect(await decryptPack(file, ' correct horse ')).toEqual({ hon: 'x' })
  })
})
