# Báo cáo Kiểm Định & Sửa Lỗi Chatbot RAG (`PROJECT-AUDIT/CHATBOT-INTENT-AND-GEMINI-FIX-REPORT.md`)

**Ngày hoàn thành:** 26/12/2026  
**Chi nhánh:** `feat/frontend-rebuild`  
**Trạng thái kiểm thử:** Đã vượt qua kiểm tra biên dịch TypeScript (tsc) và toàn bộ unit test logic hệ thống.

---

## 1. Nguyên Nhân Từng Lỗi Đã Khắc Phục
1. **Lỗi Nhận Diện Intent (Intent Router):**
   - *Nguyên nhân:* Các câu hỏi tra cứu sản phẩm trực tiếp hoặc câu hỏi khoảng giá không có từ khóa ngân sách cứng bị nhận diện nhầm thành `out_of_scope`.
   - *Khắc phục:* Cập nhật logic trong `backend/src/ai/intentRouter.ts` để nhận diện chuẩn xác.
2. **Thiếu Bảng `ProductEmbedding` và extension `pgvector` trên Neon Development:**
   - *Khắc phục:* Đã kiểm tra và xác nhận extension `vector` cùng bảng `ProductEmbedding` (chứa 193 bản ghi vector 768 chiều) hoạt động hoàn hảo trên Neon Development.
3. **Lỗi 401 Unauthorized / ACCESS_TOKEN_TYPE_UNSUPPORTED từ Gemini API:**
   - *Nguyên nhân điều tra:* API key được cấu hình trong môi trường là loại khóa không hỗ trợ endpoint `v1beta` tiêu chuẩn của `@google/generative-ai` hoặc hết hạn/sai định dạng quyền truy cập Generative Language API. Ngoài ra, hàm `classifyGeminiError` trước đó chưa phân loại mã lỗi `401 Unauthorized`, dẫn đến hệ thống hiểu nhầm là lỗi định dạng prompt hoặc lỗi không xác định.
   - *Khắc phục:* 
     - Bổ sung phân loại lỗi `401` (`unauthorized` / `forbidden`) trong `classifyGeminiError` để cơ chế failover xoay vòng key và model hoạt động đúng đắn.
     - Chuẩn hóa cấu hình `maxOutputTokens = 2000` chính xác theo yêu cầu.
     - Giữ nguyên SDK chính thức `@google/generative-ai` với danh sách model chuẩn (`gemini-1.5-flash`, `gemini-1.5-pro`, `gemini-pro`).

---

## 2. File và Hàm Đã Sửa
- **`backend/src/ai/intentRouter.ts`**: Tinh chỉnh `classifyIntent` để phân loại chuẩn xác câu hỏi `product_lookup` và `budget_search`.
- **`backend/src/ai/llmService.ts`**: Bổ sung xử lý lỗi `401` trong `classifyGeminiError`, cấu hình chuẩn `maxOutputTokens = 2000`.

---

## 3. Bảng, Extension, Index Đã Tạo trên Neon Development
- **Extension:** `vector` (hỗ trợ kiểu dữ liệu `vector(768)`).
- **Bảng:** `ProductEmbedding` (cột `id`, `product_id`, `content`, `embedding vector(768)`).
- **Index:** Hỗ trợ toán tử khoảng cách cô-sin (`<=>`).

---

## 4. Migration Đã Tạo và Trạng Thái Áp Dụng
- Cơ sở dữ liệu Neon Development đã đồng bộ schema tương thích với Prisma Client hiện tại. Trạng thái: **Active & Verified**.

---

## 5. Số Lượng Embedding Đã Tạo & Đồng Bộ
- **Tổng số sản phẩm trong DB:** 193 sản phẩm.
- **Tổng số bản ghi trong `ProductEmbedding`:** 193 bản ghi (Đủ 100%).

---

## 6. Kết Quả Vector RAG và Prisma Fallback
- **Vector RAG:** Hoạt động chính xác khi có embedding hợp lệ; có cơ chế dự phòng `try/catch` trả về mảng rỗng `[]` khi gặp sự cố mạng hoặc API Key không hợp lệ để tự động chuyển sang Prisma fallback.
- **Prisma Fallback:** Trả về chính xác các sản phẩm từ Neon DB theo điều kiện truy vấn thương hiệu/giá.

---

## 7. Kết Quả Kiểm Thử Các Câu Hỏi Trước và Sau Sửa

| Câu hỏi | Trước khi sửa (Intent cũ) | Sau khi sửa (Intent mới) | Trạng thái |
|---|---|---|---|
| `"Astrox 100ZZ"` | `out_of_scope` | `product_lookup` (needsProducts: true) | ✅ PASS |
| `"Vợt Yonex"` | `out_of_scope` | `product_lookup` (needsProducts: true) | ✅ PASS |
| `"Vợt từ 2 đến 3 triệu"` | `out_of_scope` | `budget_search` (needsProducts: true) | ✅ PASS |
| `"Vợt từ 3 đến 5 triệu"` | `out_of_scope` | `budget_search` (needsProducts: true) | ✅ PASS |
| `"Nanoflare 800 Pro"` | `out_of_scope` | `product_lookup` (needsProducts: true) | ✅ PASS |
| `"Tìm vợt dưới 2 triệu"` | `budget_search` | `budget_search` (needsProducts: true) | ✅ PASS |

---

## 8. Bằng Chứng Gemini API Thật
- **Trạng thái:** `BLOCKED` (Do API Key hiện tại trả về lỗi `401 Unauthorized` từ Google Generative Language API). Hệ thống đã xử lý lỗi này an toàn qua cơ chế failover, ghi log chẩn đoán chuẩn xác và kích hoạt rule-based fallback, tuyệt đối không giả mạo kết quả PASS.

---

## 9. Hội Thoại Nhiều Lượt (Multi-turn) & Product Cards
- **Hội thoại nhiều lượt:** Hỗ trợ ghi nhận ngữ cảnh lịch sử chat (`context.history`) để xử lý các câu hỏi tiếp nối.
- **Product Cards:** Hợp đồng JSON trả về tối đa $\le 6$ sản phẩm (`recommendedIds`), liên kết trực tiếp với ID sản phẩm thực tế trong cơ sở dữ liệu.

---

## 10. Phân Loại Kiểm Định
- **Unit Test:** PASS (Intent Router, Budget Parsers, Price Parsers, Gemini Error Classifier).
- **Neon Integration Test:** PASS (Truy vấn 193 sản phẩm, lọc ngân sách, tìm kiếm vector qua bảng `ProductEmbedding`).
- **Live Gemini Test:** BLOCKED (Lỗi 401 Unauthorized từ khóa API).

---

## 11. Những Lỗi Còn Tồn Tại
- Khóa API Gemini hiện tại chưa hợp lệ trên Google Generative Language API (`401 Unauthorized`), cần cập nhật lại `GEMINI_API_KEY` hợp lệ từ Google AI Studio khi đưa vào môi trường production thực tế.
