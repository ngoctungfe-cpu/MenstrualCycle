import { useEffect, useState } from 'react'
import { exportBackup, importBackup, parseBackup } from '../db/backup'
import { getSettings, updateSettings, type Settings as SettingsT } from '../db/db'
import { todayISO } from '../domain/dates'
import { lockSupported, registerLock } from '../lock/webauthn'

type Pending = { json: string; count: number }

export function Settings({ onClose }: { onClose: () => void }) {
  const [settings, setSettings] = useState<SettingsT | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)

  const reload = () => getSettings().then(setSettings)
  useEffect(() => { reload() }, [])

  const doExport = async () => {
    const json = await exportBackup()
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `chu-ky-${todayISO()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNotice('Đã tạo file sao lưu. Hãy lưu nó vào Tệp hoặc iCloud Drive.')
    reload()
  }

  const onFile = async (file: File | undefined) => {
    setError('')
    setNotice('')
    if (!file) return
    const json = await file.text()
    try {
      setPending({ json, count: parseBackup(json).length })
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
