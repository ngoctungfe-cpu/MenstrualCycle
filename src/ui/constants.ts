import type { Flow } from '../db/db'

export const SYMPTOMS = ['Đau bụng', 'Đau lưng', 'Đau đầu', 'Mụn', 'Căng ngực', 'Đầy hơi', 'Mệt mỏi']
export const MOODS = ['Vui', 'Bình thường', 'Buồn', 'Cáu gắt', 'Lo âu']
export const FLOWS: Record<Flow, string> = { light: 'Ít', medium: 'Vừa', heavy: 'Nhiều' }
export const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
