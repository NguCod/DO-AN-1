# Nhật ký Thay đổi (Changes Log)

- **2026-12-25**:
  - Rà soát toàn bộ chuỗi commit từ ngày 20/12 trên `feat/frontend-rebuild` (bao gồm các commit tích hợp AI V2, khoảng giá sản phẩm, Intent Router V3).
  - Tinh chỉnh `classifyIntent` trong `intentRouter.ts` để phân loại chính xác các câu hỏi tìm vợt có chứa từ khóa lối chơi (`smash`, `tấn công`).
  - Chuẩn hóa `maxOutputTokens: 500` và giới hạn đề xuất `6 ID` trong `llmService.ts`.
  - Cập nhật test suites (`responseParser.test.ts`, `chat-contract-test.cjs`) để đảm bảo đồng bộ hoàn toàn với hợp đồng API.
  - Tạo bộ 9 file báo cáo kỹ thuật hoàn chỉnh tại thư mục `PROJECT-AUDIT/CHATBOT-RAG-FINAL/`.
  - Chạy thành công 100% test suites (7/7 suites passed) và build thành công Backend lẫn Frontend.
