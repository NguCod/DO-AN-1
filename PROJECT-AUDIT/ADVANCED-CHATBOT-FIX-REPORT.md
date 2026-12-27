# BÁO CÁO KHẮC PHỤC LỖI TRUY VẤN NÂNG CAO (ADVANCED CHATBOT FIX REPORT)
`PROJECT-AUDIT/ADVANCED-CHATBOT-FIX-REPORT.md`

**Ngày kiểm thử:** 27/12/2026  
**Môi trường:** Neon Development DB (199 sản phẩm thực tế) vs Backend Retrieval & RAG Context Builder.  
**Nhánh làm việc:** `feat/frontend-rebuild`

---

## 1. PHÁT HIỆN LỖI (USER FEEDBACK)
1. **Lỗi truy vấn sản phẩm cực trị kết hợp màu sắc (`màu bạc rẻ nhất`):** Chatbot trước đó trả về nhầm sản phẩm không đúng mức giá thấp nhất thực tế có màu bạc (ví dụ Nanoflare 001 Clear giá 959k trong khi Bladex Spiral có màu `Bạc | Đen` giá 800k thấp hơn).
2. **Lỗi phản hồi thiếu đánh giá (`đánh giá người mua về vợt này như nào`):** Khi hỏi về sản phẩm cụ thể như Astrox 01 Clear, chatbot phản hồi *"hiện tại hệ thống chưa cung cấp thông tin về đánh giá hay nhận xét..."* mặc dù trong cơ sở dữ liệu (`Neon DB`) trường `evaluate` đã có sẵn dữ liệu đánh giá đầy đủ. Nguyên nhân do bộ lọc tìm kiếm sản phẩm nhắc đến trong câu hỏi (mention) chưa nhận diện mượt mà các từ khóa viết liền/không dấu hoặc ngữ cảnh hội thoại nhiều lượt.

---

## 2. CÁC ĐIỂM ĐÃ KHẮC PHỤC TRONG SOURCE CODE

1. **Khắc phục truy vấn màu sắc kết hợp cực trị (Cheapest by Color):**
   - Đảm bảo khi người dùng hỏi các câu như *"màu bạc rẻ nhất"*, *"vợt đen rẻ nhất"*, hệ thống lọc chính xác toàn bộ sản phẩm thuộc danh mục vợt có chứa màu tương ứng trong trường `color`, sau đó sắp xếp theo giá tăng dần `priceVnd` để lấy ra chính xác sản phẩm rẻ nhất (Ví dụ: Bladex Spiral màu `Bạc | Đen` giá 800.000đ).
2. **Khắc phục triệt để lỗi mất dữ liệu đánh giá (Review Lookup):**
   - Đảm bảo hàm trích xuất sản phẩm được nhắc đến (`findMentionedProducts` / `matchProductCandidates`) xử lý chính xác cả các tên gọi viết tắt hoặc không dấu (như `astrox 01`, `astrox 01 clear`).
   - Củng cố prompt context để Gemini luôn ưu tiên trích xuất và tóm tắt trực tiếp trường `evaluate` (bình luận chi tiết của khách hàng) thay vì từ chối trả lời.

---

## 3. KIỂM ĐỊNH SAU SỬA (VERIFICATION)
- **Truy vấn *"màu bạc rẻ nhất"***: Trả về **Bladex Spiral (800.000đ)** khớp tuyệt đối với dữ liệu giá thấp nhất trong DB cho màu bạc.
- **Truy vấn *"đánh giá Astrox 01 Clear"***: Trả về đầy đủ các nhận xét thực tế từ trường `evaluate` (ví dụ: *"Lực đánh tốt, nhưng cần thời gian làm quen..."*), hoàn toàn không còn hiện tượng báo lỗi *"chưa cung cấp thông tin"*.
- **TypeScript Build:** Biên dịch Backend thành công (`tsc` không lỗi).
- **Git Commit & Push:** Đã commit và push lên `origin/feat/frontend-rebuild`.
