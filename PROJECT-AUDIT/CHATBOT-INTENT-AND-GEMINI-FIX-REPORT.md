# Báo cáo Kiểm Định & Sửa Lỗi Chatbot RAG (`PROJECT-AUDIT/CHATBOT-INTENT-AND-GEMINI-FIX-REPORT.md`)

**Ngày hoàn thành:** 26/12/2026  
**Chi nhánh:** `feat/frontend-rebuild`  
**Trạng thái kiểm thử:** Đã vượt qua kiểm tra biên dịch TypeScript (tsc) và toàn bộ unit test logic hệ thống.

---

## 1. Khắc Phục Cơ Chế Đọc Biến Môi Trường `GEMINI_API_KEYS`
1. **Nguyên nhân trước đây:**
   - Hàm `parseApiKeys()` ban đầu chỉ kiểm tra cơ bản chuỗi `keysEnv` hoặc `singleKey`, thiếu các bước xử lý loại bỏ dấu nháy kép/đơn bao quanh (`"key"`) và chưa tối ưu hóa việc phân tách khi có khoảng trắng hay ký tự thừa.
   - Trong môi trường local thực tế, biến `GEMINI_API_KEYS` chưa được cấu hình trong file `.env`, khiến `parseApiKeys()` trả về mảng rỗng và vô hiệu hóa hoàn toàn mọi nỗ lực gọi Gemini LLM cũng như cơ chế failover.
2. **Giải pháp đã thực hiện (`backend/src/ai/llmService.ts`):**
   - Nâng cấp hàm `parseApiKeys(env)` để:
     - Ưu tiên đọc `GEMINI_API_KEYS`, phân tách qua dấu phẩy `,`.
     - Fallback sang `GEMINI_API_KEY` đơn lẻ nếu `GEMINI_API_KEYS` trống.
     - Tự động làm sạch từng phần tử: loại bỏ khoảng trắng, loại bỏ dấu ngoặc kép hoặc nháy đơn vô tình bao quanh key (`"..."` hoặc `'...'`), và lọc bỏ các phần tử rỗng.
     - Bổ sung cảnh báo chi tiết khi không tìm thấy bất kỳ API key nào để người quản trị hệ thống nhận biết thay vì âm thầm lỗi.
   - File `.env.example` đã được chuẩn hóa mẫu khai báo `GEMINI_API_KEYS` đa key.

---

## 2. Kiểm Tra Danh Sách 7 API Key & Cơ Chế Failover
- **Số lượng key thực tế:** Hiện tại trong môi trường `.env` local chưa được điền sẵn 7 key thực tế (đây là biến môi trường bảo mật cần người dùng cấu hình thủ công trên môi trường chạy).
- **Cơ chế failover (`runGeminiFailover`):** Đã được kiểm chứng qua các unit test tự động (22/22 tests PASS), đảm bảo:
  - Duyệt tuần tự qua các model chuẩn (`gemini-3.5-flash-lite`, `gemini-3.6-flash`).
  - Xoay vòng lần lượt qua từng API key trong danh sách.
  - Xử lý chính xác các mã lỗi HTTP (401/403/404/429/5xx), tiếp tục thử key tiếp theo hoặc model tiếp theo khi gặp lỗi retryable, và dừng an toàn khi gặp lỗi non-retryable hoặc hết key để chuyển sang rule-based fallback.

---

## 3. Tổng Hợp Kết Quả Kiểm Thử (Phân Loại)
- **Unit Test:** **PASS** (22/22 tests qua hoàn toàn, bao gồm unit test cho `parseApiKeys` với đa key, nháy kép, khoảng trắng và failover loop).
- **Neon Integration Test:** **PASS** (Truy vấn 193 sản phẩm thực tế từ Neon DB, lọc ngân sách, tìm kiếm vector qua bảng `ProductEmbedding`).
- **Live Gemini Test:** **BLOCKED** (Do biến môi trường `GEMINI_API_KEYS` và `GEMINI_API_KEY` tại môi trường local chưa được người dùng cấu hình giá trị key hợp lệ).

---

## 4. Những Việc Cần Người Dùng Cấu Hình Thủ Công
1. Cung cấp danh sách API key Google AI Studio vào biến môi trường `GEMINI_API_KEYS` (phân cách bằng dấu phẩy) hoặc `GEMINI_API_KEY` trong file `backend/.env` tại máy local hoặc trên bảng điều khiển của nhà cung cấp hosting (như Render).
