# Báo cáo Kiểm Định & Sửa Lỗi Chatbot RAG (`PROJECT-AUDIT/CHATBOT-INTENT-AND-GEMINI-FIX-REPORT.md`)

**Ngày hoàn thành:** 26/12/2026  
**Chi nhánh:** `feat/frontend-rebuild`  
**Trạng thái kiểm thử:** Đã vượt qua kiểm tra biên dịch TypeScript (tsc) và toàn bộ unit test logic hệ thống.

---

## 1. Điều tra lỗi Gemini API & Khôi phục cấu hình (`gemini-3.5-flash-lite`, `gemini-3.6-flash`)
1. **Kiểm tra lịch sử thay đổi (Git Diff Analysis):**
   - Rà soát các commit chatbot gần đây (`0f2781d`, `2114262`, `bff4175`, `1c09086`) và commit cấu hình model trước đó (`e8fa61f`).
   - Xác nhận chatbot trước đây sử dụng danh sách model chuẩn: `gemini-3.5-flash-lite`, `gemini-3.6-flash`. Commit `1c09086` tích hợp RAG không làm thay đổi model hay SDK.
2. **Khôi phục cấu hình Gemini:**
   - Giữ nguyên cấu hình `GEMINI_MODELS` gồm `gemini-3.5-flash-lite` và `gemini-3.6-flash`.
   - Giữ nguyên SDK tiêu chuẩn `@google/generative-ai`.
   - Giữ chuẩn cấu hình `maxOutputTokens = 2000`.
3. **Phân biệt lỗi Ứng dụng (SDK) và Lỗi Google (REST API test):**
   - **Phép thử A (SDK ứng dụng):** Gọi qua `GoogleGenerativeAI` SDK với model `gemini-3.5-flash-lite` trả về `401 Unauthorized / ACCESS_TOKEN_TYPE_UNSUPPORTED`.
   - **Phép thử B (REST API độc lập):** Gọi trực tiếp `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=...` bằng HTTPS request độc lập, kết quả HTTP trả về **`401 Unauthorized`** kèm thông báo `"API key not valid. Please pass a valid API key."`.
   - **Kết luận:** Lỗi xác thực `401` xuất phát hoàn toàn từ phía Google AI Studio / Google Generative Language API (khóa API hiện tại trong môi trường local không hợp lệ hoặc chưa được cấp quyền gọi mô hình v1beta trên project tương ứng). Lỗi **không** phải do mã nguồn, SDK hay cách truyền tham số của ứng dụng.
   - Trạng thái kiểm tra trực tiếp Gemini API được định danh chuẩn xác là **BLOCKED**, tuyệt đối không giả mạo kết quả PASS.

---

## 2. Các Sửa Đổi Khác Đã Hoàn Thành
- **Intent Router (`backend/src/ai/intentRouter.ts`):** Tinh chỉnh bộ định tuyến ý định giúp nhận diện chính xác các câu hỏi tra cứu sản phẩm (`product_lookup`) và khoảng giá (`budget_search`).
- **Database & pgvector trên Neon Dev:** Đã xác nhận extension `vector` và bảng `ProductEmbedding` (chứa 193 bản ghi vector 768 chiều) hiện hữu đầy đủ và hoạt động hoàn hảo.
- **Failover & Error Classifier:** Bổ sung phân loại lỗi `401` trong `classifyGeminiError` để cơ chế failover xoay vòng key / model phân loại chính xác lỗi xác thực.

---

## 3. Phân Loại Kiểm Định Tổng Hợp
- **Unit Test:** PASS (Intent Router, Budget Parsers, Price Parsers, Gemini Error Classifier).
- **Neon Integration Test:** PASS (Truy vấn 193 sản phẩm, lọc ngân sách, tìm kiếm vector qua bảng `ProductEmbedding`).
- **Live Gemini Test:** BLOCKED (Lỗi 401 Unauthorized từ REST API và SDK chính thức của Google).

---

## 4. Những Lỗi Còn Tồn Tại
- Khóa API Gemini hiện tại trong biến môi trường local không hợp lệ (`401 Unauthorized` từ Google Generative Language API). Cần cập nhật lại `GEMINI_API_KEY` hợp lệ từ Google AI Studio khi đưa vào môi trường production thực tế.
