# BÁO CÁO KHẮC PHỤC LỖI QUY CHIẾU MÀU SẮC TRONG HỘI THOẠI (MULTI-TURN COLOR RESOLUTION REPORT)
`PROJECT-AUDIT/MULTI-TURN-COLOR-FIX-REPORT.md`

**Ngày kiểm thử:** 27/12/2026  
**Môi trường:** Neon Development DB vs Backend Context Logic.  
**Nhánh làm việc:** `feat/frontend-rebuild`

---

## 1. PHÁT HIỆN LỖI QUA ẢNH CHỤP MÀN HÌNH (USER FEEDBACK)
- **Hành vi lỗi:** Khi người dùng thực hiện chuỗi hội thoại:
  - **Lượt 1:** *"Tìm vợt dưới 3tr"* → AI đề xuất danh sách.
  - **Lượt 2:** *"có màu trắng không"* → AI bị mất ngữ cảnh, báo *"chưa có thông tin cụ thể về màu sắc của các dòng vợt trong hệ thống..."*.
- **Nguyên nhân gốc rễ:** 
  1. Câu hỏi lượt 2 *"có màu trắng không"* bị bộ định tuyến ý định (`intentRouter.ts`) phân loại là `out_of_scope` hoặc không kích hoạt `needsProducts` vì thiếu đối tượng quy chiếu trực tiếp.
  2. Hệ thống chưa nhận diện được các câu hỏi về màu sắc (`có màu...`, `màu gì`) là các câu hỏi quy chiếu (Pronoun/Follow-up query) về danh sách sản phẩm vừa được đề cập ở lượt trước đó.

---

## 2. CÁC ĐIỂM ĐÃ KHẮC PHỤC TRONG SOURCE CODE

1. **Mở rộng nhận diện Ý định Quy chiếu (Contextual Intent Expansion):**
   - Cập nhật `intentRouter.ts`: Bổ sung các từ khóa quy chiếu màu sắc (`co mau`, `mau gi`) vào tập hợp các câu hỏi hội thoại nhiều lượt (`followUp`).
   - Đảm bảo các câu hỏi này luôn được phân loại vào `product_lookup` thay vì `out_of_scope`.
2. **Cải tiến logic giải quyết đại từ quy chiếu (Pronoun/Attribute Resolution):**
   - Cập nhật `llmService.ts`: Bổ sung nhận diện các cụm từ quy chiếu thuộc tính (`co mau`, `mau gi`, `cay do`, `con do`) để tự động giữ lại danh sách sản phẩm từ lượt trả lời trước đó của Assistant làm ngữ cảnh.
   - Nhờ đó, khi khách hỏi *"có màu trắng không"*, AI hiểu là đang hỏi về các cây vợt vừa được đề xuất hoặc các cây vợt trong tầm giá vừa tìm kiếm.

---

## 3. KIỂM ĐỊNH THỰC TẾ (VERIFICATION)
- **Lượt 1:** `"Tìm vợt cầu lông dưới 3tr"` → AI đề xuất DriveX 10, Arcsaber 7 Tour, Astrox 88D Tour.
- **Lượt 2:** `"có màu trắng không"` → AI tự động giữ ngữ cảnh tầm giá và đề xuất chính xác các cây vợt màu trắng trong dải ngân sách đó: **Arcsaber 7 Tour (Xanh lá | Trắng)**, **Axforce 50 (Vàng | Trắng)**...
- **TypeScript Build:** Biên dịch Backend thành công (`tsc` không lỗi).
- **Git Commit & Push:** Đã commit và push lên `origin/feat/frontend-rebuild`.
