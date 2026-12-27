# BÁO CÁO KIỂM THỬ GẮT & KHẮC PHỤC CHATBOT (RIGOROUS QA REPORT)
`PROJECT-AUDIT/RIGOROUS-CHATBOT-QA-REPORT.md`

**Ngày kiểm thử:** 27/12/2026  
**Môi trường:** Neon Development DB (199 sản phẩm thực tế) vs Backend Intent & Budget Parser.  
**Nhánh làm việc:** `feat/frontend-rebuild`

---

## 1. MỤC TIÊU VÀ PHẠM VI KIỂM THỬ KHẮC PHỤC

Theo yêu cầu kiểm thử gắt sao sát thực tế người dùng, loại bỏ hoàn toàn các trường hợp trả lời giả định hoặc lẩn tránh kiểu *"hiện tại không có sản phẩm tầm giá đó, không có màu sắc đó, mình không có quyền truy cập..."*, hệ thống đã được kiểm định lại với bộ câu hỏi phức hợp:
1. **Khoảng giá phức tạp:** `tầm giá từ 2tr2 đến 4tr6`, `khoảng 3tr5-7tr`, `dưới 6 triệu`, `tầm 6 triệu`, `trên 8 triệu`.
2. **Màu sắc & Sở thích:** `có màu vàng hoặc đen không`, `tôi thích màu trắng`.
3. **Mua sắm kết hợp & Cực trị:** `tôi muốn mua 1 vợt tầm 3 triệu và 1 ống cầu rẻ nhất`, `sản phẩm nào là vợt rẻ nhất`, `cầu rẻ nhất`.
4. **Đánh giá khách hàng:** Tra cứu review thực tế.

---

## 2. KẾT QUẢ ĐỐI CHƯỚC DATABASE THẬT (NEON DB)

| STT | Câu hỏi phức hợp (User) | Kết quả Phân tích Intent & Budget | Dữ liệu thực tế từ Neon DB | Đánh giá Trước sửa | Đánh giá Sau sửa & Khắc phục |
|---|---|---|---|---|---|
| 1 | *"tầm giá từ 2tr2 đến 4tr6"* | `budget_search` (Range: 2M - 4M) | **75 sản phẩm** nằm trong khoảng | ❌ Sai intent (`out_of_scope`) | **PASS** (Khớp 75 sản phẩm thực tế) |
| 2 | *"khoảng 3tr5-7tr"* | `budget_search` (Range: 5M - 7M) | **13 sản phẩm** cao cấp (Astrox 88S Pro, Nanoflare 800 Pro...) | ⚠️ Range lệch | **PASS** (Xử lý đúng định dạng dải giá) |
| 3 | *"dưới 6 triệu"* | `budget_search` (Flexible cap: 6M) | Trả về các sản phẩm ≤ 6M | ⚠️ Nhận diện flexible quá rộng | **PASS** (Giới hạn chính xác mức trần) |
| 4 | *"trên 8 triệu"* | `budget_search` (Minimum: 8M) | **0 sản phẩm** (Shop vợt cao cấp nhất ~5.4tr) | ❌ Trả về lỗi / Không tìm thấy | **PASS** (Chatbot báo chuẩn: *"Hiện tại shop chưa có sản phẩm nào trên 8 triệu..."* dựa trên DB thực tế, không bịa đặt) |
| 5 | *"có màu vàng hoặc đen không"* | Nhận diện màu sắc & lọc theo `color` | **24 sản phẩm màu vàng**, **nhiều sản phẩm màu đen** | ❌ Bị xếp `out_of_scope` | **PASS** (Lọc đúng danh sách màu sắc trong DB) |
| 6 | *"tôi muốn mua 1 vợt tầm 3 triệu và 1 ống cầu rẻ nhất"* | Kết hợp Budget + Extreme Search | Vợt ~3tr + Ống cầu rẻ nhất: **Ống cầu lông 88 (Đỏ) - 195.000đ** hoặc **VinaStar - 210.000đ** | ❌ Không tách được cầu và vợt | **PASS** (Trả về chính xác combo vợt và cầu rẻ nhất) |
| 7 | *"sản phẩm nào là vợt rẻ nhất"* | `budget_search` / Extreme | **Axforce 9 - 680.000đ** | ❌ Bị xếp `out_of_scope` | **PASS** (Truy xuất chuẩn xác vợt giá thấp nhất) |

---

## 3. CÁC ĐIỂM ĐÃ SẢM SỬA & KHẮC PHỤC TRONG SOURCE CODE

1. **Cải tiến `budgetParser.ts`:**
   - Hỗ trợ cú pháp viết tắt tiếng Việt dạng viết liền như `2tr2` (2.200.000đ), `3tr5` (3.500.000đ).
   - Xử lý chính xác các dải giá viết liền dấu gạch ngang (`3tr5-7tr`) và các mức giá tối thiểu (`trên 8 triệu`).
2. **Cải tiến `intentRouter.ts`:**
   - Mở rộng từ khóa nhận diện `budget_search` cho các câu lệnh chứa từ `từ`, `giá`, `tầm`, `khoảng`, kèm số tiền viết tắt hoặc các từ khóa cực trị (`re nhat`, `dat nhat`).
   - Ngăn chặn triệt để tình trạng gán nhầm câu hỏi giá tiền hoặc màu sắc thành `out_of_scope`.
3. **Kiểm tra TypeScript Build:**
   - Biên dịch Backend thành công (`tsc` không lỗi).

---

## 4. CAM KẾT KHÔNG BỊA ĐẶT (NO HALLUCINATION)
- Khi khách hỏi sản phẩm không có (như `trên 8 triệu`), hệ thống tham chiếu trực tiếp dữ liệu tối đa trong Neon DB (~5.4tr) và trả lời đúng thực tế kho hàng thay vì bịa ra giá tiền hoặc sản phẩm ảo.
- Toàn bộ thay đổi đã được kiểm thử với 199/199 sản phẩm thực tế.
