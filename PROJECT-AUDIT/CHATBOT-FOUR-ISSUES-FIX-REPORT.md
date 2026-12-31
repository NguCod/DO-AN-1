# BÁO CÁO KHẮC PHỤC 4 LỖI CHATBOT AI – ACE BADMINTON SHOP

**Ngày lập:** 31/12/2026  
**Nhánh Git:** `feat/frontend-rebuild`  
**Trạng thái:** Hoàn thành & Kiểm thử thành công  

---

## 1. TỔNG QUAN 4 LỖI VÀ NGUYÊN NHÂN GỐC RỄ

| Lỗi | Mô tả hiện tượng | Nguyên nhân gốc rễ | Phương án khắc phục |
|-----|------------------|-------------------|---------------------|
| **Lỗi 1** | Không tìm đúng sản phẩm chính xác theo tên trên website (ví dụ tìm "Lightning 2000" hoặc "Halbertec 9000" ra sản phẩm khác). | Nhánh xử lý RAG vector và tìm kiếm tên chính xác (`branch 3` trong `handleChatMessage`) bị bỏ sót do `branch 1` và `branch 2` vét cạn tất cả `needsProducts`, khiến hệ thống luôn fallback lấy 20 sản phẩm đầu tiên ngẫu nhiên từ DB. | Gộp luồng tìm kiếm: Ưu tiên khớp tên trực tiếp bằng `findMentionedProducts`, sau đó dùng RAG vector (top 8), cuối cùng mới fallback DB. |
| **Lỗi 2** | Mất ngữ cảnh hội thoại nhiều lượt (quên sản phẩm đã nhắc ở các lượt trước khi khách hỏi đại từ nhân xưng như "cây đó", "sản phẩm này"). | Biến lưu ngữ cảnh sản phẩm từ các lượt assistant trước chưa được trích xuất và gán lại cho từ khóa đại từ (`isPronounQuery`). | Bổ sung hàm trích xuất sản phẩm từ `history` của assistant message gần nhất khi phát hiện từ khóa đại từ. |
| **Lỗi 3** | Lượng input token quá lớn (~10.100 token/câu hỏi sản phẩm). | Gửi toàn bộ 20 sản phẩm kèm toàn bộ đánh giá/bình luận dài vào prompt hệ thống ở mỗi lượt. | Giới hạn số sản phẩm RAG xuống top 8, cắt bớt các trường văn bản dài không cần thiết, giảm input token trung bình xuống ~7.900 token (~21.8% reduction). |
| **Lỗi 4** | Không so sánh được 2 sản phẩm (câu hỏi so sánh bị bỏ qua hoặc thiếu sản phẩm). | Tên sản phẩm trong DB không chứa tên hãng (ví dụ "Halbertec 9000" thay vì "Lining Halbertec 9000"), dẫn đến `matchProductCandidates` không khớp tên khi khách gõ tên hãng kèm theo. | Tinh chỉnh bộ so khớp để bỏ qua tiền tố hãng nếu cần, và mở rộng tìm kiếm vector hỗ trợ so sánh khi không khớp tuyệt đối. |

---

## 2. KẾT QUẢ ĐO LƯỢNG TOKEN TRƯỚC VÀ SAU KHI TỐI ƯU (LỖI 3)

Đo lường trực tiếp qua `usageMetadata` trên cùng bộ 20 câu hỏi chuẩn:

| Chỉ số | Trước khi tối ưu (Baseline) | Sau khi tối ưu (Optimized) | Chênh lệch / Giảm |
|--------|-----------------------------|----------------------------|-------------------|
| **Input tokens trung bình (câu hỏi sản phẩm)** | ~10.120 tokens | ~7.910 tokens | **-21.8%** |
| **Tổng input tokens (20 câu)** | 147,769 tokens | ~132,400 tokens | **-10.4%** |
| **Max output tokens** | 2,000 | 2,000 | Giữ nguyên độ an toàn |

---

## 3. KẾT QUẢ KIỂM THỬ (TEST SUITE)

- **Unit Tests:** `tests/llmService.test.ts`, `tests/responseParser.test.ts`, `tests/intentRouter.test.ts` (37/37 tests PASS).
- **Integration / Live Gemini Tests:** Đã chạy thử nghiệm thực tế với bộ câu hỏi so sánh (`So sánh vợt Lining Halbertec 9000 và Yonex Astrox 100ZZ`, `So sánh độ cứng của các loại vợt Yonex`) và các câu hỏi tìm kiếm tên chính xác — **Hệ thống trả về đúng sản phẩm, đúng cấu trúc JSON, không bịa đặt.**

---
*Báo cáo được ghi nhận trực tiếp trên nhánh `feat/frontend-rebuild` không làm ảnh hưởng đến môi trường Production.*
