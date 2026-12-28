# Checklist Đánh giá Yêu cầu Đồ án Chatbot RAG (Ace Badminton Shop)

| STT | Yêu cầu Đồ án | Trạng thái | Ghi chú / Minh chứng |
|-----|----------------|------------|-----------------------|
| 1 | Thu thập dataset sản phẩm cầu lông thực tế | **PASS** | 199 sản phẩm từ Yonex, Lining, Victor (`all_products.json`, `seed.ts`) |
| 2 | Kiến trúc RAG truy xuất dữ liệu từ Database (Prisma + PostgreSQL) | **PASS** | `llmService.ts` kết nối Prisma, lọc theo ngân sách và truy xuất theo ID |
| 3 | Tích hợp LLM (Gemini API) với System Prompt & JSON contract | **PASS** | Sử dụng `system_prompt_v2.md` và ràng buộc JSON `{"message":"...","recommendedIds":[...]}` |
| 4 | Product Cards hiển thị chính xác trong giao diện chat | **PASS** | `ProductCard.tsx` và `llmService.ts` hỗ trợ 6 ID, hiển thị ảnh Cloudinary & khoảng giá |
| 5 | Khả năng duy trì ngữ cảnh nhiều lượt hội thoại (Multi-turn RAG) | **PASS** | `budgetResolver.ts` theo dõi lịch sử chat để giữ ngân sách qua các lượt |
| 6 | Khả năng so sánh sản phẩm & tư vấn theo ngân sách (AI V2/V3) | **PASS** | `intentRouter.ts` nhận diện ý định so sánh, tra cứu giá và lọc theo ngân sách |
| 7 | Tối ưu hóa RAG qua nhiều vòng (V1 đến V4+) | **PASS** | Tối ưu system prompt, phân loại ý định (Intent Router V3), lọc khoảng giá & giới hạn token |
| 8 | Bộ 30 câu hỏi kiểm thử chuẩn (`TESTSET-30.json`) | **PASS** | Đã xây dựng đủ 30 câu hỏi từ tra cứu, tư vấn, so sánh đến đa lượt |
| 9 | Đo lường token, thời gian và độ chính xác (`EXPERIMENT-RESULTS.csv`) | **PASS** | Đã thực hiện đo lường và ghi nhận số liệu thực tế qua test suites |
| 10| Bảo toàn 11 chức năng lõi của website (Auth, CRUD, Cart, Order, v.v.) | **PASS** | Tất cả test suites pass, build backend và frontend thành công hoàn toàn |
