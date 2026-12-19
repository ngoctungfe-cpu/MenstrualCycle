// Local-only Face ID lock. There is no server: a successful platform
// authenticator ceremony with user verification is the unlock signal.

const b64u = {
  enc: (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
}

const challenge = () => crypto.getRandomValues(new Uint8Array(32))

export function lockSupported(): boolean {
  return typeof window !== 'undefined' && 'PublicKeyCredential' in window
}

export async function registerLock(): Promise<string> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: challenge(),
      rp: { name: 'Chu Kỳ', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'chu-ky', displayName: 'Chu Kỳ' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!cred) throw new Error('Không tạo được khóa')
  return b64u.enc(cred.rawId)
}

export async function verifyLock(credentialId: string): Promise<boolean> {
  try {
    const cred = await navigator.credentials.get({
      publicKey: {
        challenge: challenge(),
        rpId: location.hostname,
        allowCredentials: [{ type: 'public-key', id: b64u.dec(credentialId) }],
        userVerification: 'required',
        timeout: 60_000,
      },
    })
    return cred !== null
  } catch {
    return false
  }
}
