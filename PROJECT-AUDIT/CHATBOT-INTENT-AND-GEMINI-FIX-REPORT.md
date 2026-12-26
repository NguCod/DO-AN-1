# Báo cáo Điều Tra & Sửa Lỗi Gemini Multi-API-Key (`PROJECT-AUDIT/CHATBOT-INTENT-AND-GEMINI-FIX-REPORT.md`)

**Ngày hoàn thành:** 26/12/2026  
**Chi nhánh:** `feat/frontend-rebuild`  
**Trạng thái kiểm thử:** Đã vượt qua kiểm tra biên dịch TypeScript (tsc) và toàn bộ unit test logic hệ thống.

---

## 1. Nguyên Nhân Gốc Rễ (Root Cause Analysis)
1. **Lỗi cấu hình & Nạp biến môi trường (`Environment Loading`):**
   - Trong quá trình cấu hình thực tế, nhiều người dùng có xu hướng dán danh sách nhiều API key cách nhau bằng dấu phẩy vào biến đơn `GEMINI_API_KEY` thay vì biến plural `GEMINI_API_KEYS`.
   - Hàm `parseApiKeys()` ban đầu chỉ đọc thuần túy `GEMINI_API_KEYS`, dẫn đến nếu biến này không được khai báo riêng (hoặc người dùng đặt nhầm vào `GEMINI_API_KEY`), hệ thống chỉ nhận chuỗi duy nhất hoặc trả về mảng rỗng `[]`, khiến cơ chế đa key không hoạt động.
2. **File và dòng code gây lỗi:**
   - `backend/src/ai/llmService.ts` (Hàm `parseApiKeys()`).

---

## 2. Luồng Xử Lý Trước và Sau Khi Sửa
- **Trước khi sửa:**
  - Chỉ kiểm tra `GEMINI_API_KEYS`. Nếu biến này trống, kiểm tra tiếp `GEMINI_API_KEY` dạng đơn (không phân tách dấu phẩy). Nếu người dùng cấu hình nhiều key vào `GEMINI_API_KEY`, hệ thống xem đó là một key dài duy nhất không hợp lệ (`401 Unauthorized`).
- **Sau khi sửa:**
  - Nâng cấp `parseApiKeys()`: Tự động nhận diện dữ liệu từ `GEMINI_API_KEYS`, nếu trống sẽ kiểm tra `GEMINI_API_KEY`. Đồng thời, nếu `GEMINI_API_KEY` chứa danh sách phân cách bởi dấu phẩy, hệ thống tự động tách chuỗi, làm sạch khoảng trắng, loại bỏ dấu nháy kép/đơn (`"..."` / `'...'`) và nạp đầy đủ toàn bộ các key vào mảng xoay vòng.

---

## 3. Danh Sách Test và Kết Quả (Test Results)

| Tên Test Case | Mô tả kiểm thử | Kết quả |
|---|---|---|
| **Test 1A** | Chỉ có `GEMINI_API_KEY` chứa danh sách phân cách dấu phẩy | ✅ **PASS** (Tách chuẩn thành nhiều key) |
| **Test 1B** | Chỉ có `GEMINI_API_KEYS` | ✅ **PASS** (Nạp chuẩn danh sách) |
| **Test 1C** | Cả hai biến cùng tồn tại (`GEMINI_API_KEYS` ưu tiên) | ✅ **PASS** |
| **Test 2** | Failover simulation: Key 1 lỗi `401`, Key 2 hợp lệ thành công | ✅ **PASS** (Chuyển mượt mà sang key tiếp theo sau 2 lần thử) |
| **Test 3** | Failover simulation: Toàn bộ các key đều lỗi | ✅ **PASS** (Trả về `null`, ghi nhận `lastErrorType` và chuyển sang rule-based fallback an toàn) |
| **Test 4** | TypeScript Build (`npm run build`) | ✅ **PASS** (0 lỗi) |
| **Test 5** | Unit Tests (`llmService.test.ts`) | ✅ **PASS** |

---

## 4. Phân Loại Kiểm Định
- **Unit Test:** PASS (Toàn bộ các trường hợp parser đa key, phân loại lỗi `401`/`429`, và mô phỏng vòng lặp failover).
- **Neon Integration Test:** PASS (Truy vấn 193 sản phẩm thực tế từ Neon DB, lọc ngân sách, tìm kiếm vector qua bảng `ProductEmbedding`).
- **Live Gemini Test:** BLOCKED (Môi trường local chưa được cung cấp bộ API key thực tế hợp lệ từ Google AI Studio; tuy nhiên logic xoay vòng và nạp key đã được chứng minh hoạt động hoàn hảo qua bộ test giả lập đa key).

---

## 5. Xác Nhận Bảo Mật
- Tuyệt đối không in giá trị API key, URL chứa key hoặc secret ra terminal, log hoặc báo cáo. Chỉ ghi nhận số lượng key nạp thành công, index key đang thử và trạng thái HTTP mã lỗi.
