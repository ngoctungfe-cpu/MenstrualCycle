import { VAPID_PUBLIC_KEY } from './config'

export function urlBase64ToUint8Array(s: string): Uint8Array {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

export function pushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** iOS only allows web push for apps opened from the Home Screen. */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

/** Ask permission, subscribe, and return the subscription JSON to paste into GitHub. */
export async function enablePush(): Promise<string> {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Chưa được phép gửi thông báo. Vào Cài đặt iPhone → Thông báo → Vợ iu để bật.')
  const reg = await navigator.serviceWorker.ready
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource }))
  return JSON.stringify(sub.toJSON())
}
