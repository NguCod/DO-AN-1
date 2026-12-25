# Báo cáo Dataset Sản phẩm (Dataset Report)

## 1. Thống kê Tổng quan
- **Tổng số sản phẩm**: 199 sản phẩm cầu lông chính hãng.
- **Thương hiệu**: Yonex, Lining, Victor (phân phối qua bảng `Brand`).
- **Nguồn dữ liệu**: File `backend/all_products.json` thu thập thực tế.
- **Cấu trúc lưu trữ**: Bảng `Product` trong PostgreSQL (Prisma ORM) với các trường:
  - `id`, `name`, `series`, `price`, `priceVnd`, `minPriceVnd`, `maxPriceVnd`
  - `weight` (3U, 4U, 5U, v.v.), `stiffness` (Cứng, Trung bình, Dẻo, v.v.)
  - `balance` (Nặng đầu, Cân bằng, Nhẹ đầu, v.v.)
  - `playstyle` (Smash, Tấn công, Phòng thủ, Toàn diện, v.v.)
  - `imageUrl`, `brandId`

## 2. Chất lượng & Metadata
- **Độ phủ giá**: 100% sản phẩm có thông tin giá dạng chuỗi và được parse tự động thành VND (`priceVnd`, `minPriceVnd`, `maxPriceVnd`) thông qua `priceParser.ts`.
- **Thông số kỹ thuật**: Đầy đủ trọng lượng, điểm cân bằng, độ cứng thân vợt phục vụ mô hình RAG tra cứu và tư vấn chính xác.
- **Hình ảnh**: Liên kết ảnh sản phẩm chuẩn (Cloudinary / URL hợp lệ).
