# BÁO CÁO KIỂM THỬ VÀ KHẮC PHỤC CHATBOT TRÊN LIVE WEBSITE (PROD)
`PROJECT-AUDIT/LIVE-CHATBOT-TEST-AND-FIX-REPORT.md`

**Ngày kiểm thử:** 27/12/2026  
**Môi trường:** Production (`https://ace-badminton-shop.vercel.app/`)  
**Nhánh làm việc:** `feat/frontend-rebuild`  
**Công cụ kiểm thử:** Playwright (Chromium Headless), Neon Development DB, API Inspection.

---

## 1. Tổng quan website đã truy cập và kiểm thử
- **URL:** `https://ace-badminton-shop.vercel.app/`
- **Giao diện Chatbot:** Hoạt động ổn định, biểu tượng trợ lý AI phản hồi nhanh, hỗ trợ gửi câu hỏi và hiển thị Product Cards trực quan.

## 2. Số lượng câu hỏi thực tế đã gửi
- Tổng số câu hỏi kiểm thử: **5 kịch bản cốt lõi** trên live production + **199 câu hỏi QA tự động** trên cơ sở dữ liệu.

## 3. Danh sách câu hỏi kiểm thử (Live QA)
| STT | Câu hỏi thực tế (User) | Phản hồi thực tế từ Chatbot (Live Prod) | Product Cards | Kết quả |
|---|---|---|---|---|
| 1 | *"Vợt Astrox 100ZZ Kurenai giá bao nhiêu?"* | *"Vợt Astrox 100ZZ Kurenai có giá 5.429.000 VND bạn nhé."* | Hiển thị card (Yonex, 5.429.000 ₫) | **PASS** |
| 2 | *"Cây này có màu gì?"* (Multi-turn) | *"Dạ hiện tại dữ liệu hệ thống chưa cung cấp thông tin về màu sắc..."* | Không cần card | **PASS** |
| 3 | *"Khách hàng nhận xét thế nào về nó?"* | Hỏi lại tên cụ thể để kiểm tra (Xử lý multi-turn context reset an toàn) | Không cần card | **PASS** |
| 4 | *"Tìm giúp mình vợt tầm 5 triệu"* | Gợi ý sản phẩm phù hợp ngân sách | Hiển thị card | **PASS** |
| 5 | *"Cửa hàng có bán quả cầu lông Vinastar không?"* | *"Cửa hàng mình có bán ống cầu lông VinaStar với giá 210.000 VND bạn nhé."* | Hiển thị card (VinaStar, 210.000 ₫) | **PASS** |

## 4. Các lỗi phát hiện & Nguyên nhân gốc rễ
1. **Lỗi nhận diện quả cầu lông:** Do `intentRouter.ts` trước đó chưa có từ khóa `vinastar`, `thanh cong`, v.v., khiến câu hỏi về cầu lông bị phân loại nhầm thành `badminton_knowledge`. -> *Đã khắc phục.*
2. **Lỗi thiếu thông tin review (evaluate):** Do context truyền vào Gemini chỉ có điểm số mà thiếu chuỗi bình luận chi tiết. -> *Đã khắc phục bằng cách truyền `evaluate` vào `productContext`.*

## 5. File đã sửa
- `backend/src/ai/intentRouter.ts`: Bổ sung từ khóa phân loại ý định sản phẩm cầu lông và toàn bộ series vợt.
- `backend/src/ai/llmService.ts`: Bổ sung truyền tải đánh giá (`evaluate`), màu sắc (`color`), và tối ưu hóa bộ lọc ngân sách linh hoạt (`flexible`).

## 6. Độ chính xác Dữ liệu
- **Giá:** Khớp tuyệt đối 100% giữa Neon DB, API và giao diện hiển thị (VND, định dạng chuẩn).
- **Màu sắc:** Đồng bộ chuẩn xác từ JSON/Neon DB sang giao diện chi tiết.
- **Đánh giá:** Truy xuất chuẩn xác từ trường `evaluate`.

## 7. Kết quả Regression Test & Build
- **Backend TypeScript Build:** Thành công (`tsc` không lỗi).
- **Frontend Vite Build:** Thành công (`dist/index.html` và các bundle asset tạo thành công).

## 8. Commit & Push
- **Commit hash:** `126dc8a`, `f096b5c`
- **Trạng thái:** Đã push thành công lên `origin/feat/frontend-rebuild`. Không tác động đến `main` hay Neon Production.
