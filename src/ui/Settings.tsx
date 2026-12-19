import { useEffect, useState } from 'react'
import { exportBackup, importBackup, markBackedUp, parseBackup } from '../db/backup'
import { getSettings, updateSettings, type Settings as SettingsT } from '../db/db'
import { todayISO } from '../domain/dates'
import { lockSupported, registerLock } from '../lock/webauthn'
import * as push from '../push/subscribe'

type Pending = { json: string; count: number }

export function Settings({ onClose }: { onClose: () => void }) {
  const [settings, setSettings] = useState<SettingsT | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [pushCode, setPushCode] = useState('')

  const turnOnWater = async () => {
    setError('')
    try {
      setPushCode(await push.enablePush())
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(pushCode)
      setNotice('Đã sao chép. Gửi mã này cho Tùng qua Zalo nhé.')
    } catch {
      setNotice('Chạm giữ vào ô mã để sao chép.')
    }
  }

  const reload = () => getSettings().then(setSettings)
  useEffect(() => { reload() }, [])

  const doExport = async () => {
    setError('')
    setNotice('')
    const json = await exportBackup()
    const name = `chu-ky-${todayISO()}.json`
    const file = new File([json], name, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        // iOS share sheet: "Lưu vào Tệp" or AirDrop. Reliable in standalone mode.
        await navigator.share({ files: [file], title: name })
      } else {
        const url = URL.createObjectURL(file)
        const a = document.createElement('a')
        a.href = url
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError('Không xuất được file sao lưu. Hãy thử lại.')
      return
    }
    await markBackedUp()
    setNotice('Đã sao lưu. Hãy chắc là file đã được lưu vào Tệp hoặc iCloud Drive.')
    reload()
  }

  const onFile = async (file: File | undefined) => {
    setError('')
    setNotice('')
    if (!file) return
    const json = await file.text()
    try {
      setPending({ json, count: parseBackup(json).days.length })
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const confirmImport = async () => {
    if (!pending) return
    const n = await importBackup(pending.json)
    setPending(null)
    setNotice(`Đã nhập ${n} ngày.`)
  }

  const toggleLock = async () => {
    setError('')
    if (!settings) return
    if (settings.lockEnabled) {
      await updateSettings({ lockEnabled: false, credentialId: undefined })
    } else {
      try {
        const credentialId = await registerLock()
        await updateSettings({ lockEnabled: true, credentialId })
      } catch {
        setError('Không bật được khóa Face ID. Hãy thử lại.')
      }
    }
    reload()
  }

  return (
    <div className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="Quay lại" onClick={onClose}>‹</button>
        <span className="brand">Cài đặt</span>
        <span style={{ width: 44 }} />
      </div>

      <section className="group">
        <h2>Sao lưu</h2>
        <p className="hint">
          Dữ liệu chỉ nằm trên iPhone này. Nếu xoá app khỏi màn hình chính, dữ liệu cũng mất theo.
          {settings?.lastBackupAt ? ` Lần sao lưu gần nhất: ${settings.lastBackupAt.split('-').reverse().join('/')}.` : ' Bạn chưa sao lưu lần nào.'}
        </p>
        <button className="btn primary wide" onClick={doExport}>Xuất file sao lưu</button>
        <label className="btn ghost wide file-btn">
          Nhập từ file
          <input type="file" accept="application/json,.json" aria-label="Nhập file sao lưu"
            onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {pending && (
          <div className="confirm">
            <p>Thay toàn bộ dữ liệu hiện tại bằng {pending.count} ngày trong file?</p>
            <div className="sheet-actions">
              <button className="btn ghost" onClick={() => setPending(null)}>Huỷ</button>
              <button className="btn danger" onClick={confirmImport}>Thay dữ liệu</button>
            </div>
          </div>
        )}
      </section>

      <section className="group">
          <h2>Nhắc uống nước</h2>
          {!push.isStandalone() ? (
            <p className="hint">Mở app từ màn hình chính (không phải trong Safari) để bật thông báo.</p>
          ) : !push.pushSupported() ? (
            <p className="hint">Cần iOS 16.4 trở lên để nhận thông báo. Hãy cập nhật iPhone rồi mở lại app.</p>
          ) : (
            <>
              <p className="hint">Mỗi 2 tiếng từ 8h đến 22h, app sẽ nhắc vợ uống nước 💧</p>
              <button className="btn primary wide" onClick={turnOnWater}>Bật nhắc uống nước</button>
              {pushCode && (
                <div className="confirm">
                  <label htmlFor="push-code"><p>Gửi mã này cho Tùng để hoàn tất:</p></label>
                  <textarea id="push-code" aria-label="Mã thông báo" className="code" readOnly rows={4} value={pushCode} />
                  <button className="btn ghost wide" onClick={copyCode}>Sao chép mã</button>
                </div>
              )}
            </>
          )}
      </section>

      {lockSupported() && (
        <section className="group">
          <h2>Bảo mật</h2>
          <div className="switch-row">
            <span>Khoá bằng Face ID</span>
            <button role="switch" aria-checked={!!settings?.lockEnabled} aria-label="Khoá bằng Face ID" className="switch" onClick={toggleLock} />
          </div>
        </section>
      )}

      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <p className="disclaimer">Dự đoán chỉ mang tính tham khảo, không dùng để tránh thai.</p>
    </div>
  )
}
