import { useState } from 'react'
import { verifyLock } from '../lock/webauthn'

type Props = { credentialId: string; onUnlock: () => void; verify?: (id: string) => Promise<boolean> }

export function LockScreen({ credentialId, onUnlock, verify = verifyLock }: Props) {
  const [failed, setFailed] = useState(false)
  const unlock = async () => {
    setFailed(false)
    if (await verify(credentialId)) onUnlock()
    else setFailed(true)
  }
  return (
    <div className="lock">
      <p className="lock-title">Chu Kỳ đang khoá</p>
      <button className="btn primary" onClick={unlock}>Mở khoá bằng Face ID</button>
      {failed && <p role="alert" className="error">Chưa mở được khoá. Thử lại nhé.</p>}
    </div>
  )
}
