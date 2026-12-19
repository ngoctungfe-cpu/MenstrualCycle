import { useState } from 'react'

export function Memories({ photos }: { photos: string[] }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!photos.length) return null
  return (
    <section className="memories" aria-label="Kỷ niệm của mình">
      <h2>Kỷ niệm của mình</h2>
      <div className="memories-strip">
        {photos.map((src, i) => (
          <button key={i} className="memory" aria-label={`Xem ảnh kỷ niệm ${i + 1}`} onClick={() => setOpen(i)}>
            <img src={src} alt="" draggable={false} />
          </button>
        ))}
      </div>
      {open !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Ảnh kỷ niệm" onClick={() => setOpen(null)}>
          <img src={photos[open]} alt={`Ảnh kỷ niệm ${open + 1}`} />
          <button className="icon-btn lightbox-close" aria-label="Đóng ảnh" onClick={() => setOpen(null)}>×</button>
        </div>
      )}
    </section>
  )
}
