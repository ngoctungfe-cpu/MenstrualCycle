import { afterEach, describe, expect, it, vi } from 'vitest'
import { enablePush, urlBase64ToUint8Array } from './subscribe'

afterEach(() => vi.unstubAllGlobals())

function stubPush(permission: NotificationPermission) {
  const sub = { toJSON: () => ({ endpoint: 'https://push.example/abc', keys: { p256dh: 'k', auth: 'a' } }) }
  const subscribe = vi.fn(async () => sub)
  vi.stubGlobal('Notification', { requestPermission: vi.fn(async () => permission) })
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => null, subscribe } }) },
  })
  vi.stubGlobal('PushManager', function () {})
  return subscribe
}

describe('enablePush', () => {
  it('returns the subscription as a copyable code', async () => {
    const subscribe = stubPush('granted')
    const code = await enablePush()
    expect(JSON.parse(code).endpoint).toBe('https://push.example/abc')
    expect(subscribe).toHaveBeenCalledWith(expect.objectContaining({ userVisibleOnly: true }))
  })
  it('explains when permission is denied', async () => {
    stubPush('denied')
    await expect(enablePush()).rejects.toThrow('Chưa được phép gửi thông báo')
  })
})

describe('urlBase64ToUint8Array', () => {
  it('decodes url-safe base64', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3])
  })
})
