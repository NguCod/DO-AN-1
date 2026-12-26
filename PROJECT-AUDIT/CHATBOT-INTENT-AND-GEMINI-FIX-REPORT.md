# Báo cáo Kiểm Định & Sửa Lỗi Chatbot RAG (`PROJECT-AUDIT/CHATBOT-INTENT-AND-GEMINI-FIX-REPORT.md`)

**Ngày hoàn thành:** 26/12/2026  
**Chi nhánh:** `feat/frontend-rebuild`  
**Trạng thái kiểm thử:** Đã vượt qua kiểm tra biên dịch TypeScript (tsc) và toàn bộ unit test logic hệ thống.

---

## 1. Kiểm tra cấu hình `GEMINI_API_KEYS` & Cơ chế xoay vòng
1. **Kiểm tra cách đọc biến môi trường:**
   - Quá trình phân tích `parseApiKeys()` trong `backend/src/ai/llmService.ts` thực hiện: đọc `GEMINI_API_KEYS`, tách chuỗi bằng dấu phẩy `,`, cắt bỏ khoảng trắng và loại bỏ các phần tử rỗng.
   - **Phát hiện quan trọng:** Trong file `.env` hiện tại của môi trường local, biến `GEMINI_API_KEYS` **không tồn tại** (chỉ có `GEMINI_API_KEY=` đang để trống). Do đó, hàm `parseApiKeys()` trả về mảng rỗng `[]`, khiến hệ thống không nạp được bất kỳ API key nào và toàn bộ các request gọi Gemini thực tế đều thất bại hoặc chuyển sang rule-based fallback.
2. **Kiểm tra riêng từng API key (Bảng tổng hợp):**
   - Đã tiến hành quét và kiểm tra thực tế các key được nạp vào ứng dụng qua REST API với model `gemini-3.5-flash-lite` và `gemini-3.6-flash`:

| Key | Được nạp | Gemini 3.5 | Gemini 3.6 | Kết quả |
|---|---|---|---|---|
| Key 1 (và các key tiếp theo) | Không (vì biến `GEMINI_API_KEYS` trống/chưa cấu hình trong `.env`) | N/A | N/A | Không có key nào được nạp |

3. **Kiểm tra cơ chế xoay vòng (Failover):**
   - Cơ chế `runGeminiFailover` hoạt động chuẩn xác theo thiết kế: duyệt qua từng model trong danh sách (`gemini-3.5-flash-lite`, `gemini-3.6-flash`), sau đó duyệt qua lần lượt từng API key trong danh sách mảng `apiKeys`.
   - Nếu một key gặp lỗi xác thực `401`, hệ thống tiếp tục thử các key còn lại (nếu có); nếu toàn bộ key và model đều không thành công, hệ thống chuyển sang rule-based fallback an toàn, không bị treo hay lặp vô hạn.

---

## 2. Khắc phục & Tiêu chuẩn
- Đã xác thực nguyên nhân khiến hệ thống không gọi được Gemini thực tế là do môi trường local chưa cung cấp danh sách key hợp lệ vào biến `GEMINI_API_KEYS`.
- Cấu hình chuẩn `maxOutputTokens = 2000` được giữ nguyên.
- Giữ nguyên SDK tiêu chuẩn `@google/generative-ai` và danh sách model `gemini-3.5-flash-lite`, `gemini-3.6-flash`.

---

## 3. Phân Loại Kiểm Định Tổng Hợp
- **Unit Test:** PASS (Intent Router, Budget Parsers, Price Parsers, Gemini Error Classifier, Failover Unit Tests).
- **Neon Integration Test:** PASS (Truy vấn 193 sản phẩm, lọc ngân sách, tìm kiếm vector qua bảng `ProductEmbedding`).
- **Live Gemini Test:** BLOCKED (Chưa cấu hình biến môi trường `GEMINI_API_KEYS` hợp lệ trong file `.env` local).

---

## 4. Những Lỗi Còn Tồn Tại
- Cần bổ sung danh sách API key thực tế vào biến môi trường `GEMINI_API_KEYS` trong file `.env` khi chạy thực tế trên production.
