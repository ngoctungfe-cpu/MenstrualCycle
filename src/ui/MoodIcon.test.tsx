import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MoodIcon } from './MoodIcon'

describe('MoodIcon', () => {
  it('uses the sticker when unlocked', () => {
    render(<MoodIcon label="Vui" stickers={{ hon: 'data:x' }} />)
    expect(screen.getByRole('img', { name: 'Vui' })).toHaveAttribute('src', 'data:x')
  })
  it('falls back to emoji', () => {
    render(<MoodIcon label="Cáu gắt" />)
    expect(screen.getByText('😤')).toBeInTheDocument()
  })
  it('legacy label renders', () => {
    render(<MoodIcon label="Bình thường" />)
    expect(screen.getByText('😜')).toBeInTheDocument()
  })
  it('unknown label renders nothing', () => {
    const { container } = render(<MoodIcon label="???" />)
    expect(container).toBeEmptyDOMElement()
  })
})
