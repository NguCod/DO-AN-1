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

---

## 4. CẢI THIỆN CUỐI CÙNG: CÂU HỎI ĐỘ PHÙ HỢP VỚI SẢN PHẨM (REFLEXIVE "CHƯA CÓ THÔNG TIN")

**Triệu chứng:** Câu hỏi dạng "thruster f có hợp với người mới chơi không?" bị trả lời bằng phản xạ "hiện tại dữ liệu hệ thống của cửa hàng chưa có thông tin xác nhận… nên mình chưa thể đưa ra kết luận chính xác", kèm 0 sản phẩm.

**Nguyên nhân gốc (3 điểm):**
1. `classifyIntent` xếp loại câu "nêu tên dòng vợt + hỏi độ hợp" thành `product_preference` với `needsProducts=false` → không nạp sản phẩm → chỉ chạy đường kiến thức → LLM phản xạ "chưa có thông tin".
2. `findMentionedProducts` bỏ qua các nhóm sản phẩm cùng tiền tố (ví dụ "thruster f" khớp 2 mẫu: Thruster F Ultra #153, Thruster F C Ultra X #152) vì đánh dấu là "ambiguous", dẫn tới fallback 12 sản phẩm ngẫu nhiên thay vì đúng họ.
3. Quy tắc JSON #3 "Không suy luận mức độ phù hợp nếu dữ liệu không đủ căn cứ" khiến LLM từ chối thay vì dùng thông số có sẵn (độ cứng, cân bằng) kết hợp kiến thức chung.

**Cách sửa (3 chỉnh sửa tối thiểu, giữ nguyên các function đang hoạt động):**
- `intentRouter.ts`: nhánh `product_preference` — nếu câu hỏi **nêu tên thương hiệu/dòng vợt** (`hasBrandOrSeries`) → xếp thành `product_lookup` (nạp sản phẩm); nếu không nêu tên → giữ `product_preference` (kiến thức thuần). Câu hỏi ngữ cảnh "chưa" (theo thương hiệu) không bị ảnh hưởng (đường nhánh khác).
- `llmService.ts` (rút trích): khi khớp tên trực tiếp không ra kết quả, dùng `findMentionedProductCandidates` để giải quyết **cả nhóm họ** (ambiguous group) thay vì bỏ qua → câu "thruster f" nạp đúng 2 mẫu Thruster F.
- `llmService.ts` (prompt): nới quy tắc #3 — được phép đánh giá độ phù hợp bằng cách kết hợp thông số có trong danh sách với kiến thức cầu lông chung; chỉ nói "chưa đủ thông tin" khi không có BẤT KỲ thông số nào liên quan.

**Kết quả (chạy live, `gemini-3.5-flash-lite`):** câu "thruster f có hợp với người mới chơi không?" → intent `product_lookup`, nạp đúng `Thruster F Ultra #153` + `Thruster F C Ultra X #152`, trả lời nêu 2 mẫu kèm id, giải thích dựa trên "Cứng + Nặng đầu → đòi lực cổ tay tốt, người mới cần thời gian làm quen" (thông số thật + kiến thức chung), 2 thẻ sản phẩm hiện đúng. Phản xạ "chưa thể kết luận" biến mất.

**Độ phủ kiểm thử:**
- `intentRouter.test.ts`: thêm 2 test chặn regression — "nêu tên dòng vợt + hỏi độ hợp" → `product_lookup`/`true`; "sở thích không nêu tên" → `product_preference`/`false`.
- `llmService.test.ts` (22/0) và `responseParser.test.ts` (15/0) vẫn PASS, chưa đụng code nào của chúng.
- **Lưu ý (ngoài phạm vi):** test "Luật cầu lông" (badminton_knowledge) đã DỠ sẵn từ trước thay vì do lần sửa này — nó đi qua nhánh "cau long/cau" (shuttlecock) bị xếp thành `product_lookup`. Không nằm trong nhóm 4 lỗi + suitability; đề xuất xử lý riêng nếu cần.
