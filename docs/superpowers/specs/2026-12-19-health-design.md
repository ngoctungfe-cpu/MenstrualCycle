# Mục "Sức khoẻ" — thiết kế ngắn

**Mục đích:** vợ nhập chiều cao, cân nặng (thỉnh thoảng), năm sinh, mức vận động; app ước lượng thể trạng và gợi ý ăn uống theo chu kỳ, có sticker biểu cảm. Không ghi từng bữa ăn (đã chốt với Tùng 2026-12-19).

**Không làm:** đếm calo từng món, chẩn đoán y khoa, gửi dữ liệu ra ngoài.

## Approaches
1. Trang riêng "Sức khoẻ" mở từ nút trên topbar (chọn): không làm rối màn hình chính.
2. Gộp vào Settings: dễ làm nhưng khó tìm, cảm giác "cài đặt" chứ không phải tính năng.
3. Thẻ tóm tắt trên Home: chiếm chỗ lịch; để sau nếu cần.

## Tính toán (src/domain/health.ts)
- BMI = kg / m², 1 chữ số thập phân. Ngưỡng WHO châu Á–Thái Bình Dương: <18.5 Hơi gầy (sticker lo), 18.5–22.9 Cân đối (nu-hoang), 23–24.9 Hơi tròn (tinh-nghich), ≥25 Tròn trịa (lo). Lời nhắn nhẹ nhàng, không chấm điểm.
- Năng lượng: Mifflin–St Jeor nữ (10·kg + 6.25·cm − 5·tuổi − 161) × hệ số vận động (ít 1.2, vừa 1.375, nhiều 1.55), làm tròn 50 kcal.
- Nước: 33 ml/kg, làm tròn 100 ml.
- Xu hướng: chênh lệch cân trong 30 ngày gần nhất.
- Gợi ý ăn theo pha: đang có kinh / trước kỳ (≤5 ngày) / rụng trứng / bình thường; mỗi pha có sticker + 3 gợi ý. Trước kỳ và đang có kinh: nhắc tăng 1–2 kg do giữ nước là bình thường.

## Dữ liệu
- Bảng Dexie mới `weights` (date → kg), DB version 3.
- Settings thêm: heightCm, birthYear, activity, hideWeight.
- Sao lưu: thêm `weights` và `profile` tuỳ chọn; file cũ vẫn nhập được.

## Giao diện
Trang "Sức khoẻ": hồ sơ (chiều cao, năm sinh, vận động), ô cân hôm nay, thẻ kết quả có sticker theo BMI, kcal + nước, biểu đồ cân (SVG, 90 ngày), gợi ý ăn theo pha hiện tại, công tắc "Ẩn số cân".
