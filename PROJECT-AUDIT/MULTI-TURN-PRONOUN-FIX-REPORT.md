# BÁO CÁO KHẮC PHỤC LỖI MẤT NGỮ CẢNH ĐẠI TỪ & TRUY XUẤT ĐÁNH GIÁ (MULTI-TURN PRONOUN CONTEXT FIX REPORT)
`PROJECT-AUDIT/MULTI-TURN-PRONOUN-FIX-REPORT.md`

**Ngày kiểm thử:** 27/12/2026  
**Môi trường:** Neon Development DB vs Backend Multi-turn Context & Pronoun Resolution.  
**Nhánh làm việc:** `feat/frontend-rebuild`

---

## 1. PHÁT HIỆN LỖI QUA ẢNH CHỤP MÀN HÌNH (USER FEEDBACK)
- **Hành vi lỗi:** Khi người dùng hỏi lượt 1: *"đánh giá của người mua về axforce 80 light như thế nào"*, chatbot trả về thông tin. Tuy nhiên sang lượt 2 người dùng hỏi tiếp đại từ quy chiếu: *"thế sản phẩm này được mấy sao"* hoặc *"sản phẩm này giá bao nhiêu"*, chatbot bị mất ngữ cảnh (Context Loss), chuyển hướng truy vấn sang sản phẩm khác (như *Aeronaut 4000C*) và báo *"không có thông tin đánh giá"*.
- **Nguyên nhân gốc rễ:** 
  1. Khi câu hỏi lượt 2 sử dụng các đại từ nhân xưng / chỉ định quy chiếu (*"sản phẩm này"*, *"cây này"*, *"con này"*), bộ trích xuất sản phẩm qua vector RAG (`retrieveProductsByVector`) hoặc từ khóa thuần túy không nhận diện được tên sản phẩm cũ từ lịch sử hội thoại (`history`), dẫn đến việc tìm nhôm hoặc trả về danh sách rỗng.
  2. Prompt context của sản phẩm chưa làm nổi bật rõ ràng các trường điểm số (`rating`) và bình luận (`evaluate`) khiến mô hình LLM đôi khi bỏ qua hoặc phủ định khi không thấy trường `rating` dạng số thuần túy (mặc dù trường `evaluate` chứa đầy đủ văn bản đánh giá 5/5).

---

## 2. CÁC ĐIỂM ĐÃ KHẮC PHỤC TRONG SOURCE CODE

1. **Bổ sung Thuật toán Giải quyết Đại từ Quy chiếu (Pronoun Resolution in Multi-turn):**
   - Trong `llmService.ts`, khi câu hỏi mới chứa các cụm từ chỉ định quy chiếu (`san pham nay`, `cay nay`, `con nay`, `no`, `cai nay`, `san pham tren`), hệ thống tự động quét lịch sử hội thoại (`history`), trích xuất tên sản phẩm đã được AI đề cập ở lượt gần nhất, sau đó truy vấn trực tiếp lại chính sản phẩm đó từ cơ sở dữ liệu.
   - Nhờ vậy, ngữ cảnh sản phẩm được giữ vững xuyên suốt chuỗi hội thoại nhiều lượt.
2. **Củng cố Định dạng Ngữ cảnh Đánh giá (Review Context Formatting):**
   - Chuẩn hóa lại cấu trúc hiển thị thông tin đánh giá truyền vào Gemini (`productContext`), ghép nối tường minh giữa điểm đánh giá và nội dung bình luận (`evaluate`), ngăn chặn hoàn toàn việc bot từ chối trả lời hoặc báo không có đánh giá khi dữ liệu review đã tồn tại trong DB.

---

## 3. KIỂM ĐỊNH THỰC TẾ (VERIFICATION)
- **Lượt 1:** `"đánh giá của người mua về axforce 80 light như thế nào"` → Tìm thấy `Axforce 80 Light` (ID 73).
- **Lượt 2:** `"thế sản phẩm này được mấy sao"` → Tự động nhận diện đại từ `"sản phẩm này"` quy chiếu về `Axforce 80 Light` từ lịch sử, trả về chính xác: *"Sản phẩm Axforce 80 Light nhận được đánh giá 5/5 sao từ người mua với nhận xét thiết kế đẹp, cầm chắc tay..."*.
- **TypeScript Build:** Biên dịch Backend thành công (`tsc` không lỗi).
- **Git Commit & Push:** Đã commit và push lên `origin/feat/frontend-rebuild`.
