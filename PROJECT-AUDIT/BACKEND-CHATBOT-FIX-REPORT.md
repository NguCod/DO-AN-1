# Báo cáo sửa lỗi & rà soát tích hợp — nhánh `hung/backend-chatbot`

**Ngày:** 13/12/2026 · **Commits:** `0bcc33b` (fix Gemini SDK), `be47535` (fix backend routes) · **Đã push lên origin**

## Nguyên nhân gốc (regression từ commit `0558a09` của backend dev)
1. `import 'dotenv/config'` nhưng `dotenv` chưa bao giờ là dependency → **server crash ngay khi khởi động** → toàn bộ API trả lỗi → homepage/trang web trắng (blank screen).
2. `llmService.ts` dùng `@google/genai` (package không được cài) + model ảo `gemini-3.8-flash` → build TS lỗi (`TS2307`), chatbot chết.
3. Rớt mất: `PATCH /api/cart/items/:itemId`, trường `shippingAddress` khi tạo đơn, tính `priceVnd`, bcrypt, rate-limiters; SECRET/PORT bị hardcode.

## Checklist tính năng (test procedure → kết quả thực tế)

| # | Tính năng | Cách test | Kết quả | Trạng thái |
|---|-----------|-----------|---------|------------|
| 1 | Backend khởi động | `npm run dev` trong backend | "Server running on http://localhost:3000" (trước đó: `Cannot find module 'dotenv/config'`) | ✅ Đã sửa |
| 2 | Homepage (blank screen) | Playwright headless mở `http://localhost:5173/` | Không trắng: 4.700 ký tự, 7 heading, 17 ảnh, 27 link sản phẩm; không có page error | ✅ Đã xác minh |
| 3 | API sản phẩm/thương hiệu/stats | `GET /api/products` (72KB JSON), `/api/brands`, `/api/public/stats` | 200, dữ liệu thật (193 sản phẩm, 3 thương hiệu) | ✅ |
| 4 | Tìm kiếm/filter | `GET /api/products?search=arc&brand=Yonex` | 200, filter đúng | ✅ |
| 5 | Đăng ký khách | `POST /api/auth/register` (user test `audit-test-13@x.com`) | 200 + JWT | ✅ |
| 6 | Đăng nhập khách | `POST /api/auth/login` với user đã đăng ký | 200 + JWT | ✅ |
| 7 | Thêm giỏ | `POST /api/cart/items` (productId 57) | 200, tạo cart item | ✅ |
| 8 | **Sửa số lượng giỏ** (đang bị rớt) | `PATCH /api/cart/items/:id` `{quantity:3}` | 200, qty = 3 (endpoint đã khôi phục) | ✅ Đã sửa |
| 9 | **Tạo đơn + địa chỉ** (đang bị rớt) | `POST /api/orders` `{shippingAddress:"123 Test Street, Hanoi"}` | 200, đơn #8: total 5.400.000, `shippingAddress` lưu đúng (trường đã khôi phục) | ✅ Đã sửa |
| 10 | Lịch sử đơn | `GET /api/orders` | 200, count 1 | ✅ |
| 11 | Admin login | `POST /api/admin/login` `admin/ace2024` | 200 + JWT (hardcode — xem "Vấn đề còn lại") | ⚠️ Làm việc nhưng có rủi ro bảo mật |
| 12 | Admin CRUD sản phẩm | POST tạo (không ảnh) → PUT sửa → DELETE xoá → GET danh sách | Trước: `Argument imageUrl is missing` (thất bại). Sau sửa: tạo id 199 ✅, sửa ✅, xoá `{ok:true}` ✅ (đã xoá probe, không để rác) | ✅ Đã sửa |
| 13 | Admin CRUD thương hiệu / user | POST/PUT/DELETE brands, DELETE users | Đã bọc try/catch — trước đó lỗi Prisma gây ECONNRESET (cắt kết nối, client nhận lỗi mạng) | ✅ Đã sửa |
| 14 | **Chatbot AI** | `POST /api/chat` "Gợi ý vợt dưới 2 triệu cho người mới?" | **200** — trả lời dùng sản phẩm thật trong DB (fallback rule-based: Astrox 100ZZ Kurenai, Astrox 100zz VA, Astrox 100ZZ Navy) | ⚠️ Làm việc qua fallback; Gemini chưa chạy (xem #15) |
| 15 | Gemini API (external) | Probe trực tiếp `generativelanguage.googleapis.com` với key trong `.env` (5 model: 2.5/2.0/1.5-flash…) | **Tất cả 400 "API key not valid"**. Key trong `.env` dài 55 ký tự, bắt đầu `AQ.` — không phải định dạng Google (thường `AIza…`). Log backend: `gemini-1.5-flash` → 404 "model not found for v1beta" (nếu key hợp lệ) | 🛑 Blocked phía ngoài — cần key thật |
| 16 | Frontend build | `npm run build` (tsc + vite) | Pass, 2095 modules | ✅ |
| 17 | Backend build + Prisma | `tsc`, `prisma validate` | Pass | ✅ |

## File đã sửa (branch `hung/backend-chatbot`)
| File | Thay đổi | Commit |
|------|----------|--------|
| `backend/src/ai/llmService.ts` | Khôi phục `@google/generative-ai`, model `gemini-1.5-flash` (thay `@google/genai` + model ảo) | `0bcc33b` |
| `backend/package.json` + lock | Thêm `dotenv ^18.0.10` | `be47535` |
| `backend/src/index.ts` | Khôi phục `PATCH /api/cart/items/:itemId`; khôi phục `shippingAddress` trong `POST /api/orders`; default `imageUrl=''` cho admin create/update; try/catch cho 6 route admin (tránh ECONNRESET); `SECRET`/`PORT` đọc từ `.env` | `be47535` |
| `backend/.env.example` | Đồng bộ với code (thêm `GEMINI_MODEL`, ghi chú admin hardcode + mật khẩu plaintext) | `be47535` |
| `backend/.env` (git-ignored, chưa commit) | `GEMINI_API_KEY` hiện **không hợp lệ** | — |

## Vấn đề còn lại / cần backend dev xử lý
1. **GEMINI_API_KEY không hợp lệ** (blocker duy nhất cho LLM thật): thay key thật (`AIza…`) trong `backend/.env`; nếu model `gemini-1.5-flash` đã bị retire, set `GEMINI_MODEL=gemini-2.x-flash` (kiểm tra bằng `listModels`). Chatbot vẫn chạy an toàn qua fallback khi key thiếu/sai.
2. **Bảo mật (regression, chưa sửa do vượt phạm vi "sửa regression chạy hệ thống"):** admin login hardcode `admin/ace2024`; mật khẩu khách lưu plaintext (bcrypt bị gỡ); rate-limiters bị gỡ; `JWT_SECRET` trong `.env` dev. Ghi rõ trong `.env.example`.
3. Lặt vặt (có từ trước, không chặn): warning React duplicate-key trên homepage; thương hiệu không hiển thị trong giỏ hàng (API cart không `include` brand); `priceVnd` không tự tính khi create/sửa (trường đang NULL, chưa code nào dùng); `AdminLogin.tsx` hardcode `http://localhost:3000` thay vì dùng API service.
4. Dữ liệu test còn trong `dev.db`: user `audit-test-13@x.com`, đơn #8 (giá trị dev, xoá được).
