# Báo cáo Kiểm toán & Đồng bộ Sản phẩm (Product Sync Audit)

## 1. Tổng quan Nguồn Dữ liệu Chuẩn (`backend/all_products.json`)
- **Tổng số sản phẩm trong JSON chuẩn**: 199 sản phẩm.
- **Phân loại danh mục (Category)**:
  - Vợt cầu lông (Category `none` / mặc định): 193 sản phẩm.
  - Quả cầu lông (Category `cau`): 6 sản phẩm (VinaStar, Thành Công 77, Hải Yến S70, Yonex Mavis 350, Ống cầu lông 88, Lining A+300).
- **Thuộc tính mới bổ sung**: `color`, `series`, `evaluate`, `rating`, `review_count`, v.v.

## 2. So sánh Database Development vs JSON
- Database hiện tại được seed từ phiên bản 193 sản phẩm cốt lõi. Trong khi đó, file `all_products.json` mới nhất tại commit `fdaf3d3` có 199 sản phẩm (bổ sung thêm 6 sản phẩm quả cầu lông và cập nhật chi tiết giá, màu sắc, đánh giá).
- **Quy tắc xử lý an toàn**: Không chạy migration hoặc seed tự động ghi đè dữ liệu Production hay Neon DB mà không có lệnh đồng bộ dry-run rõ ràng.

## 3. Các vấn đề giao diện & logic đã xác định cần khắc phục
1. **Hiển thị giá sản phẩm**: Cần đảm bảo hiển thị giá cố định chính xác (không dùng khoảng giá nhầm lẫn) định dạng VND (ví dụ: `3.000.000₫`).
2. **Bổ sung thuộc tính `color`, `series`, `evaluate`**: Đưa vào giao diện Product Card và Product Detail gọn gàng khi có dữ liệu.
3. **Sửa bộ lọc mức giá nhanh**: Khắc phục lỗi nút `2tr-5tr` chỉ điền mỗi ô Min mà bỏ qua ô Max, đồng thời đồng bộ toàn diện state Min/Max trên URL params.
4. **Xóa nút "Xem vợt"**: Loại bỏ nút "Xem vợt" trên trang chủ (`Home.tsx`) theo đúng yêu cầu giao diện gọn gàng, giữ lại nút "Mua ngay".
5. **Phân loại Vợt và Cầu lông**: Tách biệt rõ danh mục Vợt cầu lông và Quả cầu lông thông qua trường `category` (`cau` vs vợt), tránh tình trạng gộp chung một danh sách.
