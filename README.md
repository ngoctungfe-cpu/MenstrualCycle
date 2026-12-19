# Chu Kỳ

Web app (PWA) theo dõi chu kỳ kinh nguyệt cho iPhone. Dữ liệu chỉ lưu trên máy (IndexedDB), không tài khoản, không server.

## Tính năng
- Lịch tháng: ngày có kinh, ngày dự kiến, cửa sổ dễ thụ thai, ngày rụng trứng
- Ghi lượng máu, triệu chứng, tâm trạng, ghi chú
- Dự đoán theo trung bình 6 chu kỳ gần nhất (mặc định 28 ngày / 5 ngày)
- Khoá bằng Face ID (passkey), xuất/nhập file sao lưu, nhắc sao lưu sau 30 ngày

> Dự đoán chỉ mang tính tham khảo, không dùng để tránh thai.

## Cài lên iPhone
1. Mở link GitHub Pages của repo bằng **Safari**.
2. Bấm nút Chia sẻ → **Thêm vào MH chính**.
3. Mở app từ icon trên màn hình chính. Sau lần đầu, app chạy được khi không có mạng.

Lưu ý: xoá icon khỏi màn hình chính sẽ xoá dữ liệu. Hãy dùng **Cài đặt → Xuất file sao lưu** định kỳ.

## Phát triển
```bash
npm install
npm run dev      # chạy local
npm test         # Vitest
npm run build    # build ra dist/
```
Push lên `main` sẽ tự deploy lên GitHub Pages (workflow `.github/workflows/deploy.yml`).
