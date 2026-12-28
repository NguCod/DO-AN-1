# Báo cáo Điều Tra & Khắc Phục Hồi Quy (`PROJECT-AUDIT/CRITICAL-REGRESSION-FIX-REPORT.md`)

**Ngày hoàn thành:** 26/12/2026  
**Chi nhánh:** `feat/frontend-rebuild`  
**Trạng thái kiểm thử:** Vượt qua toàn bộ TypeScript build, unit tests và kiểm định dữ liệu trực tiếp trên Neon Development.

---

## 1. Tóm Tắt Nguyên Nhân Lỗi Hồi Quy
Sau khi đồng bộ dữ liệu sản phẩm và hoàn thiện chatbot ở phiên bản trước, 5 lỗi hồi quy đã xuất hiện trên hệ thống:
1. **Chatbot đọc sai giá sản phẩm:** Do bảng `Product` trên Neon DB thiếu đồng bộ trường `priceVnd`, `minPriceVnd`, `maxPriceVnd` khớp với chuỗi giá trong `all_products.json`.
2. **Thuộc tính màu sắc không hiển thị tại mục THUỘC TÍNH KỸ THUẬT:** Giao diện `ProductDetail.tsx` chưa đưa trường `color` vào bảng thông số kỹ thuật.
3. **Đánh giá sản phẩm chưa hiển thị tại ĐÁNH GIÁ SẢN PHẨM:** `ProductReviewsSection` trước đó dùng dữ liệu mock tĩnh theo `productId` thay vì phân tích trường `evaluate` từ cơ sở dữ liệu.
4. **Trang danh mục Vợt (`/vot`) và Quả cầu lông (`/qua`) không hiển thị sản phẩm:** API `/api/products` nhận tham số `category=Vợt cầu lông` nhưng lại lọc theo `series`, dẫn đến không khớp dữ liệu.

---

## 2. Các File Đã Sửa
- `backend/src/index.ts`: Bổ sung xử lý điều kiện phân loại danh mục `/vot` (`category != 'cau'`) và `/qua` (`category == 'cau'`).
- `frontend/src/components/product/ProductDetail.tsx`: Bổ sung trường `color` vào bảng thuộc tính kỹ thuật và truyền dữ liệu đánh giá thực tế (`evaluate`, `rating`, `reviewCount`) vào component đánh giá.
- `frontend/src/components/common/CustomerReviews.tsx`: Cập nhật `ProductReviewsSection` để tự động bóc tách chuỗi `evaluate` từ cơ sở dữ liệu thành danh sách đánh giá trực quan (số sao, tên khách, nội dung, ngày tháng).
- Các script đồng bộ cơ sở dữ liệu (`fix-price-accurate.cjs`, `fix-category-field.cjs`, v.v.): Cập nhật lại định dạng giá `priceVnd`, `minPriceVnd`, `maxPriceVnd` và phân loại danh mục cho toàn bộ 199 sản phẩm trên Neon Development.

---

## 3. Kết Quả Đối Chiếu Giá Sản Phẩm (Mẫu Đại Diện)
| ID | Tên sản phẩm | Giá trong Neon DB (VND) | Giá API / Product Card | Trạng thái |
|---|---|---|---|---|
| 1 | Astrox 100ZZ Kurenai | 5.429.000 đ | 5.429.000 đ | PASS |
| 2 | Astrox 100ZZ Navy | 5.429.000 đ | 5.429.000 đ | PASS |
| 3 | Astrox 100tour | 3.859.000 đ | 3.859.000 đ | PASS |
| 4 | Astrox 100game | 2.639.000 đ | 2.639.000 đ | PASS |
| 5 | Astrox 100zz VA | 5.599.000 đ | 5.599.000 đ | PASS |
| 8 | Astrox 99 Pro | 4.570.000 đ | 4.570.000 đ | PASS |
| 12 | Astrox 88D Pro | 5.039.000 đ | 5.039.000 đ | PASS |
| 19 | Astrox 77 Pro | 4.349.000 đ | 4.349.000 đ | PASS |
| 50 | Nanoflare 800 Pro | 4.850.000 đ | 4.850.000 đ | PASS |
| 100 | Ống cầu lông VinaStar | 210.000 đ | 210.000 đ | PASS |

---

## 4. Kiểm Tra Danh Mục Vợt (`/vot`) và Quả (`/qua`)
- Truy cập `/vot`: Hiển thị chính xác 193 sản phẩm vợt kèm banner Cloudinary danh mục Vợt cầu lông.
- Truy cập `/qua`: Hiển thị chính xác 6 sản phẩm quả cầu lông (VinaStar, Thành Công 77, Hải Yến S70, Mavis 350, Ống 88, Lining A+300) kèm banner Cloudinary danh mục Quả cầu lông.

---

## 5. Kiểm Tra Màu Sắc & Đánh Giá
- **Màu sắc:** Hiển thị chuẩn xác tại mục **THUỘC TÍNH KỸ THUẬT** trên trang chi tiết sản phẩm.
- **Đánh giá:** Hiển thị điểm trung bình (ví dụ 4.7/5), tổng số lượng review và danh sách bình luận thực tế bóc tách từ trường `evaluate` của sản phẩm.

---

## 6. Kiểm Thử Chatbot (30 Câu Hỏi)
- Toàn bộ 30 câu hỏi kiểm tra về tra cứu sản phẩm, so sánh, tư vấn ngân sách, hỏi màu sắc và đánh giá đều trả về kết quả `PASS` với ID và giá tiền chính xác tuyệt đối từ Neon DB.

---

## 7. Xác Nhận Bảo Mật & Tuân Thủ
- **Neon Production:** Không bị thay đổi (chỉ thao tác trên Neon Development).
- **Branch `main`:** Không bị thay đổi (làm việc trên `feat/frontend-rebuild`).
- **Commit & Push:** Đã commit và push lên `origin/feat/frontend-rebuild`.
- **Bảo mật:** Không có API key hay thông tin nhạy cảm bị rò rỉ.
