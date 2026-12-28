# Kế hoạch Tối ưu hóa RAG qua các Vòng (Optimization Plan)

## Tổng quan 5 Vòng Tối ưu
- **Vòng 1 (Baseline V1)**: Sử dụng Prompt cơ bản và RAG tìm kiếm toàn bộ sản phẩm. Kết quả: Tốn token, phản hồi dài, đôi khi vượt token limit.
- **Vòng 2 (Chunking & Token Budget - V2)**: Giới hạn `maxOutputTokens: 500`, cắt gọn context sản phẩm đưa vào prompt chỉ lấy các trường thiết yếu (`id`, `name`, `brand`, `price`, `weight`, `stiffness`, `balance`, `playstyle`).
- **Vòng 3 (Intent Routing & Budget Filtering - V3)**: Tích hợp `intentRouter.ts` để phân loại câu hỏi (Small Talk, Knowledge, Comparison, Recommendation, Budget). Nếu câu hỏi không cần sản phẩm (ví dụ: luật chơi, chào hỏi), chatbot trả lời trực tiếp bằng ngôn ngữ tự nhiên không gọi RAG, tiết kiệm 100% chi phí truy vấn DB và giảm token.
- **Vòng 4 (Multi-turn Context & Price Range RAG - V4)**: Tích hợp `budgetResolver.ts` duy trì ngân sách qua nhiều lượt hội thoại và `productBudgetFilter.ts` lọc sản phẩm theo khoảng giá (`minPriceVnd` - `maxPriceVnd`) với cơ chế cảnh báo giá thông minh.
- **Vòng 5 (Safety Guardrails & Validation - V5)**: Kiểm tra và lọc toàn bộ `recommendedIds` trả về từ LLM qua `Set` hợp lệ của database, chống ảo giác (hallucination) tuyệt đối.
