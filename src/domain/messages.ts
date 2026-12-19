import type { ISODate } from './dates'
import type { MoodKey } from './mood'

export const MESSAGES: Record<MoodKey, string[]> = {
  hon: [
    'Chu kỳ đều đặn, vợ iu giỏi quá 😘',
    'Hôm nay vợ cứ vui vẻ xinh đẹp thôi nha.',
    'Mọi thứ đang ổn, Tùng thương vợ nhiều 💕',
  ],
  'tinh-nghich': [
    'Đang trong mấy ngày dễ thụ thai đó nha vợ 😜',
    'Giai đoạn rụng trứng, vợ đang tràn năng lượng.',
  ],
  cau: [
    'Sắp đến kỳ rồi, cáu chút cũng được, Tùng chịu hết 😤',
    'Sắp tới tháng rồi, nhớ mang băng theo nha vợ.',
    'Mấy hôm nay có khó chịu thì cứ bảo Tùng nhé.',
  ],
  'nu-hoang': [
    'Nữ hoàng đang đến tháng, cả nhà chiều nhé 👑',
    'Uống nước ấm, nghỉ ngơi nhiều nha vợ iu.',
    'Hôm nay việc nhà để Tùng lo.',
  ],
  lo: [
    'Trễ vài ngày thôi, vợ đừng lo quá nha.',
    'Căng thẳng cũng làm trễ kinh đó, thở sâu nào 🫶',
  ],
  khoc: [
    'Trễ hơn một tuần rồi, mình thử que hoặc đi khám cho yên tâm nha.',
    'Có Tùng ở đây, có gì mình cùng lo nhé 🤍',
  ],
}

/** Same message all day, changes day to day; `taps` steps through the rest of the list. */
export function pickMessage(mood: MoodKey, today: ISODate, taps = 0): string {
  const list = MESSAGES[mood]
  const seed = [...today].reduce((a, c) => a + c.charCodeAt(0), 0)
  return list[(seed + taps) % list.length]
}
