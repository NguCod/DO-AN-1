# Báo cáo Rà soát Tích hợp (Integration Audit)

## 1. Danh sách Commit từ ngày 20/12/2026 trên `feat/frontend-rebuild`
- **08d570d**: Merge tích hợp AI V2 vào frontend rebuild.
- **17c2335**: Hỗ trợ khoảng giá sản phẩm (`minPriceVnd`, `maxPriceVnd`) trên Prisma schema, backend và frontend.
- **f82a117**: Đưa khoảng giá sản phẩm vào phản hồi chat và test suites.
- **fdaf3d3**: Cập nhật file `all_products.json` với 199 sản phẩm đầy đủ thông tin chi tiết.
- **94d87c9**: Tích hợp Intent-based Chatbot V3 (`intentRouter.ts`) phân loại ý định người dùng (small talk, knowledge, comparison, recommendation, budget search).
- **74ab36f**: Cập nhật kỳ vọng test khoảng giá sản phẩm.
- **47b2b5d**: Merge commit đồng bộ nhánh từ remote.

## 2. Đánh giá Commit `fdaf3d3` & Schema Database
- **Schema & Migrations**: Commit `17c2335` bổ sung cột `minPriceVnd` và `maxPriceVnd` vào bảng `Product`, tạo migration SQL (`20261219020000_add_product_price_range/migration.sql`) tương thích hoàn toàn với PostgreSQL trên Neon.
- **Dataset**: `all_products.json` được cập nhật với 199 sản phẩm chuẩn, bao gồm cả các trường bổ sung (`color`, `rating`, `evaluate`), được seed tự động thông qua `seed.ts` kết hợp `priceParser`.
- **Tương thích Backend / Frontend**: Frontend đã được cập nhật (`ProductCard.tsx`, `ProductDetail.tsx`, `api.ts`, `types/index.ts`) để hiển thị khoảng giá linh hoạt (ví dụ: `500.000 đ – 900.000 đ`).

## 3. Rủi ro & Biện pháp khắc phục đã thực hiện
- **Rủi ro 1**: Intent Router V3 ban đầu phân loại nhầm một số câu hỏi tìm vợt có chứa từ khóa chuyên môn (`smash`, `tấn công`) thành `technique`, dẫn đến thiếu Product Cards.
  - *Khắc phục*: Tinh chỉnh `classifyIntent` trong `intentRouter.ts` để nhận diện chính xác các câu hỏi có từ khóa `vợt` kèm lối chơi là `product_recommendation`.
- **Rủi ro 2**: `maxOutputTokens` trong commit V3 bị đẩy lên 2048, vi phạm ràng buộc đồ án (`maxOutputTokens: 500`).
  - *Khắc phục*: Đưa `maxOutputTokens` trở lại mức 500 chuẩn trong `llmService.ts`.
- **Rủi ro 3**: Giới hạn ID đề xuất ban đầu bị hạ xuống 3 ở một số nhánh, mâu thuẫn với hợp đồng 6 ID của frontend.
  - *Khắc phục*: Chuẩn hóa giới hạn `recommendedIds` ở mức tối đa 6 ID.
