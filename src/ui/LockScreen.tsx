import { useState } from 'react'
import { registerLock, verifyLock } from '../lock/webauthn'

type Props = {
  credentialId: string
  onUnlock: () => void
  onRecreated?: (credentialId: string) => void
  verify?: (id: string) => Promise<boolean>
  recreate?: () => Promise<string>
}

/**
 * If the passkey was deleted, verification can never succeed. Creating a new
 * platform passkey also requires Face ID or the device passcode, so offering it
 * after failures is a safe recovery path.
 */
export function LockScreen({ credentialId, onUnlock, onRecreated, verify = verifyLock, recreate = registerLock }: Props) {
  const [failures, setFailures] = useState(0)
  const unlock = async () => {
    if (await verify(credentialId)) onUnlock()
    else setFailures((n) => n + 1)
  }
  const doRecreate = async () => {
    try {
      onRecreated?.(await recreate())
    } catch {
      setFailures((n) => n + 1)
    }
  }
  return (
    <div className="lock">
      <p className="lock-title">Chu Kỳ đang khoá</p>
      <button className="btn primary" onClick={unlock}>Mở khoá bằng Face ID</button>
      {failures > 0 && <p role="alert" className="error">Chưa mở được khoá. Thử lại nhé.</p>}
      {failures >= 2 && (
        <button className="btn ghost" onClick={doRecreate}>Tạo lại khoá Face ID</button>
      )}
    </div>
  )
}
