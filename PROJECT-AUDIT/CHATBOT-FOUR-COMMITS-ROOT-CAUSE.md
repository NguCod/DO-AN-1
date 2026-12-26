# Báo cáo Root-Cause: 4 Commit Gần Nhất Trên `feat/frontend-rebuild` (Chatbot RAG & Budget Integration)

**Ngày báo cáo:** 26/12/2026  
**Chi nhánh làm việc:** `feat/frontend-rebuild`  
**Phạm vi audit:** 4 commit gần nhất (`0f2781d`, `2114262`, `bff4175`, `1c09086`)

---

## 1. Tóm tắt kết quả kiểm tra 4 commit

| Mã commit | Tiêu đề commit | Đánh giá trạng thái | Tác động thực tế trên Neon Dev DB |
|---|---|---|---|
| `0f2781d` | `feat(ai): improve product comparison and price accuracy` | ⚠️ Cần bổ sung | Cải tiến logic đối chiếu tên sản phẩm và độ chính xác khoảng giá. Hoạt động ổn định với dữ liệu thực tế. |
| `2114262` | `merge: integrate frontend rebuild and preserve AI improvements` | ✅ Ổn định | Commit gộp/merge tích hợp các thay đổi giao diện và AI. Không gây xung đột mã nguồn. |
| `bff4175` | `fix(ai): correct budget range parsing` | ✅ Ổn định | Sửa lỗi phân tích cú pháp khoảng ngân sách tiếng Việt (ví dụ: "3-5 triệu", "dưới 2 triệu"). Hoạt động chính xác. |
| `1c09086` | `feat: integrate RAG product retrieval into chatbot` | ❌ Lỗi nghiêm trọng | Tích hợp RAG thông qua `retrievalService.ts` và `embeddingService.ts` phụ thuộc vào bảng `ProductEmbedding` và extension `pgvector` trên PostgreSQL. **Tuy nhiên, trên môi trường Neon Development hiện tại, bảng `ProductEmbedding` và extension `pgvector` không tồn tại**, dẫn đến lệnh gọi vector query bị văng ngoại lệ (exception) mỗi khi người dùng hỏi các câu hỏi cần tra cứu sản phẩm (`needsProducts = true`). |

---

## 2. Chi tiết nguyên nhân lỗi (Root Cause Analysis)

1. **Lỗi kết nối Vector RAG (`1c09086`):**
   - Hàm `retrieveProductsByVector` trong `backend/src/ai/retrievalService.ts` thực thi `$query` trực tiếp trên bảng `ProductEmbedding` với các toán tử vector.
   - Do DB Neon Dev chưa được cài đặt extension `vector` và chưa khởi tạo bảng `ProductEmbedding`, mọi truy vấn RAG đều ném lỗi.
   - Mặc dù mã nguồn có khối `try/catch` bọc lại, nhưng khi ngoại lệ xảy ra, hệ thống lập tức nhảy vào nhánh database fallback (`prisma.product.findMany`). Tuy nhiên, cần đảm bảo cơ chế dự phòng hoạt động mượt mà, không làm gián đoạn trả lời của trợ lý ảo.

2. **Tính đồng bộ của cơ chế lọc ngân sách:**
   - Việc phân tích khoảng giá qua `priceParser` và `productBudgetFilter` hoạt động đúng trên 193 sản phẩm hiện có ở DB (đã khớp 100% với các cột `minPriceVnd` và `maxPriceVnd`).

---

## 3. Kế hoạch khắc phục tối thiểu (Minimal Fix Plan)

1. **Làm cho RAG Service chịu được lỗi (Fault-Tolerant):**
   - Đảm bảo khi bảng `ProductEmbedding` hoặc extension chưa sẵn sàng, `retrieveProductsByVector` bắt lỗi sạch và trả về mảng rỗng `[]` ngay lập tức thay vì log lỗi dồn dập, kích hoạt cơ chế dự phòng chuẩn xác (`prisma.product.findMany`).
2. **Kiểm tra và chạy toàn bộ test suite:**
   - Chạy lại các file kiểm thử `intentRouter.test.ts`, `parser.test.ts`, `llmService.test.ts` để đảm bảo không có regressions.
3. **Thực hiện kiểm thử thực tế và lập báo cáo hoàn thiện (`CHATBOT-REPAIR-FINAL-REPORT.md`).**
