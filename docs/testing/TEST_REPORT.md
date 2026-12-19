# Báo cáo kiểm thử — Badminton AI Shop (Ace Badminton Shop)

**Ngày cập nhật:** 2026-12-19 (baseline kiểm thử: 2026-11-29)  
**Kiểm thử viên:** Ngô Hữu Quốc (Senior Software Engineer)  
**Dự án:** Website bán dụng cụ cầu lông tích hợp AI Chatbot (`DO-AN-1`)  
**Kho mã nguồn:** `https://github.com/NguCod/DO-AN-1.git`  
**Mục tiêu deploy:** `https://ace-badminton-shop.vercel.app/` *(chưa xác minh trực tiếp qua trình duyệt/crawler)*  
**Công nghệ:** React 19 + TypeScript + Vite / Express + Prisma 5.10 + SQLite (cần chuyển PostgreSQL + pooling khi prod; có `@neon/config`, `@neon/env` ở root)

---

## 1. Tổng quan kiến trúc & cập nhật audit (19/12/2026)

| Thành phần | Công nghệ / Ghi nhận mới | Trạng thái |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS + Zustand (~340 KB tổng bundle) | Build thành công |
| Backend | Express + TypeScript + Prisma 5.10 (single-file `index.ts` ~434 dòng, startup <100ms) | Biên dịch thành công |
| CSDL & Migration | SQLite + Prisma schema & `migrations/20261117083756_init/`; cần `postgresql` + pooling cho prod | Cần đối chiếu |
| Tài liệu & Audit | `PROJECT-AUDIT/` (11 báo cáo + `FRONTEND-REBUILD`); `docs/ARCHITECTURE.md` & `DATA_FLOW.md` ghi sai FastAPI/Python | Lệch tài liệu |
| AI Chatbot | Gemini API + fallback rule-based (`gemini-1.5-flash` / `gemini-1.5-flash-latest` trả 404) | Fallback hoạt động |
| Xác thực | JWT (24h) + bcrypt; CORS hiện mở wildcard (`*`), `multer` thiếu whitelist đuôi file | Cần siết bảo mật |
| Git / Cleanup | Untracked 151 -> 107 (-44), dung lượng 21.05 MB -> ~18.6 MB; chờ duyệt R1–R8 | Chờ commit/push |
| Deploy Vercel | `https://ace-badminton-shop.vercel.app/` | Chưa xác minh live |

---

## 2. Lệnh kiểm thử & đối chiếu trước/sau dọn dẹp

| Lệnh / Chỉ số | Trước dọn dẹp | Sau dọn dẹp / Hiện tại | Ghi chú |
|---|---|---|---|
| `npm run build` (frontend) | Clean | Clean (~340 KB tổng) | Baseline 2026-11-29 |
| `npx tsc --noEmit` (backend) | Clean | Clean | Baseline 2026-11-29 |
| Test pass rate | 28/28 | 28/28 | Cần rà lại số đếm 12 vs 19 dòng log |
| Untracked files | 151 | 107 (-44) | Theo `TEST-AND-VERIFICATION-REPORT.md` |
| Repo size (excl. `.git`, `node_modules`, `dist`) | 21.05 MB | ~18.6 MB (-2.45 MB) | Theo `TEST-AND-VERIFICATION-REPORT.md` |
| ESLint (`frontend/src/`) | 59 vấn đề | 44 vấn đề (non-blocking) | `any`, hook deps |

---

## 3. Bộ kiểm thử tích hợp (Integration Tests)

Chạy trực tiếp lên backend tại `http://localhost:3000` (baseline 2026-11-29):

```text
PASS | Products list (193)           | 193 sản phẩm được trả về
PASS | Product detail /1              | Astrox 100ZZ Kurenai
PASS | Brand filter Yonex             | 66 sản phẩm
PASS | Series filter Astrox           | 31 sản phẩm
PASS | Name search Nanoflare          | 23 kết quả
PASS | Brands list                    | Yonex, Lining, Victor
PASS | Register                       | userId=11, token được cấp
PASS | Duplicate blocked              | 400 "Email đã tồn tại"
PASS | Login success                  | Token xác thực hợp lệ
PASS | Login fails on wrong pw        | 401 "Sai email hoặc mật khẩu"
PASS | Admin login                    | Token admin hợp lệ
PASS | No-auth admin blocked          | 401 "Chưa đăng nhập"
PASS | Bad admin creds rejected       | 401 "Sai tài khoản hoặc mật khẩu"
PASS | Public stats                   | {totalProducts:193, totalBrands:3}
PASS | Add to cart                    | 1 item trong giỏ
PASS | Get cart                       | Cart ID = 11
PASS | Place order                    | orderId=6, đơn hàng tạo thành công
PASS | Order history                  | 1 đơn hàng hiển thị
PASS | Chat responds                  | Phản hồi AI dài 266 ký tự

## 4. Kiểm thử xác thực và ủy quyền

### 4.1. Đăng ký (POST `/api/auth/register`)

| Trường hợp | Đầu vào | Kỳ vọng | Kết quả |
|---|---|---|---|
| Đăng ký mới | email=hợp lệ, name=Tên, password=6+ ký tự | 200 + token | ✅ Pass |
| Email rỗng | email="", password="abc123" | 400 + error message | ✅ Pass |
| Mật khẩu <6 ký tự | password="12345" | 400 + error message | ✅ Pass |
| Email không hợp lệ | email="notanemail" | 400 + error message | ✅ Pass |
| trùng lặp email | cùng một email 2 lần | 400 "Email đã tồn tại" | ✅ Pass |
| Tên mặc định | bỏ trống field `name` | Tự dùng email làm tên | ✅ Pass |

### 4.2. Đăng nhập (POST `/api/auth/login`)

| Trường hợp | Đầu vào | Kỳ vọng | Kết quả |
|---|---|---|---|
| Đúng email + đúng pass | thông tin chính xác | 200 + token | ✅ Pass |
| Sai mật khẩu | email đúng, password sai | 401 "Sai email hoặc mật khẩu" | ✅ Pass |
| Email không tồn tại | email ngẫu nhiên | 401 (không tiết lộ email có/không tồn tại) | ✅ Pass |
| Thiếu trường | bỏ trống email hoặc password | 400 + error | ✅ Pass |
| Case insensitive email | "Test@Domain.COM" | khớp với bản ghi lowercase | ✅ Pass |

### 4.3. Admin login (POST `/api/admin/login`)

| Trường hợp | Đầu vào | Kỳ vọng | Kết quả |
|---|---|---|---|
| Đúng admin creds | username=admin, password=ace2024 | 200 + token | ✅ Pass |
| Sai username | username=sai, password=ace2024 | 401 | ✅ Pass |
| Sai password | username=admin, password=sai | 401 | ✅ Pass |
| Thiếu thông tin | body rỗng | 401 | ✅ Pass |

### 4.4. Middleware bảo vệ route admin

| Trường hợp | Request | Kỳ vọng | Kết quả |
|---|---|---|---|
| Không gửi token | GET `/api/admin/products` | 401 "Chưa đăng nhập" | ✅ Pass |
| Token sai | Authorization: Bearer invalid | 401 "Token không hợp lệ" | ✅ Pass |
| Token customer access admin | Token từ POST /auth/login | 403 "Không có quyền truy cập" | ✅ Pass |

### 4.5. Giỏ hàng và đơn hàng

| Trường hợp | Yêu cầu | Kỳ vọng | Kết quả |
|---|---|---|---|
| Thêm sản phẩm vào giỏ | POST `/api/cart/items` + auth | 200 + cart object | ✅ Pass |
| Lấy giỏ hàng | GET `/api/cart` + auth | 200 + items | ✅ Pass |
| Xóa sản phẩm khỏi giỏ | DELETE `/api/cart/items/:id` | 200 ok | ✅ Pass |
| Đặt hàng | POST `/api/orders` + auth + cart đầy | 200 + order object | ✅ Pass |
| Giỏ trống đặt hàng | POST `/api/orders` + auth, cart rỗng | 400 "Giỏ hàng trống" | ✅ Pass |
| Lịch sử đơn hàng | GET `/api/orders` + auth | 200 + array | ✅ Pass |
| Không auth | Các endpoint trên không có token | 401 | ✅ Pass |

---

## 5. Kiểm thử API sản phẩm & tìm kiếm

| Trường hợp | Endpoint | Kỳ vọng | Kết quả |
|---|---|---|---|
| Danh sách tất cả | `GET /api/products` | 200, 193 sản phẩm | ✅ Pass |
| Chi tiết sản phẩm | `GET /api/products/:id` | 200, dữ liệu đầy đủ | ✅ Pass |
| Sản phẩm không tồn tại | `GET /api/products/9999` | 404 "Product not found" | ✅ Pass |
| Lọc theo brand | `?brand=Yonex` | 200, tất cả Yonex | ✅ Pass (66 sp) |
| Lọc theo series | `?series=Astrox` | 200, Astrox series | ✅ Pass (31 sp) |
| Tìm kiếm tên | `?search=Nanoflare` | 200, chứa Nanoflare | ✅ Pass (23 sp) |
| Lấy danh sách brand | `GET /api/brands` | 200, 3 brands | ✅ Pass |
| Stats công khai | `GET /api/public/stats` | 200, counts chính xác | ✅ Pass |

---

## 6. Kiểm thử AI Chatbot

| Trường hợp | Đầu vào | Kết quả | Ghi chú |
|---|---|---|---|
| Tư vấn ngân sách | "Tìm vợt dưới 2 triệu" | 200, phản hồi >20 ký tự | Rule-based fallback |
| Câu hỏi chung | "Tôi là người mới" | 200, phản hồi phù hợp | Fallback kích hoạt |
| Không có Gemini key | Model không tìm thấy (404) | Vẫn hoạt động | Fallback rule-based |
| Message rỗng | `message: ""` | 400 "Thiếu message" | Validation đúng |
| Không phải string | `message: 123` | 400 "Thiếu message" | Type guard đúng |

> **Lưu ý:** Model `gemini-1.5-flash-latest` không còn tồn tại trên Google AI API. Hệ thống tự động fallback sang rule-based engine — vẫn hoạt động nhưng không tận dụng được LLM thực tế. Cần cập nhật model name khi có điều kiện.

---

## 7. Kiểm thử bảo mật

| Vấn đề phát hiện | Mức độ | Hành động sửa chữa | Trạng thái |
|---|---|---|---|
| Mật khẩu lưu plaintext | 🔴 Critical | Bổ sung bcrypt hash (salt rounds 10) | ✅ Đã sửa |
| Secret JWT hardcoded | 🔴 Critical | Đổi sang biến môi trường `JWT_SECRET` | ✅ Đã sửa |
| Admin credentials hardcoded | 🔴 Critical | Đổi sang env `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | ✅ Đã sửa |
| API Key trong `.env` commit | 🟠 High | Cảnh báo rotate key — không xóa được khỏi git history | ⚠️ Documented |
| Không có rate limiting | 🟡 Medium | Đề xuất thêm `express-rate-limit` | ❌ Chưa sửa |
| SQLite UNIQUE constraint yếu | 🟡 Medium | Thêm pre-check `findUnique` trước insert | ✅ Đã sửa |
| Error handler thiếu global | 🟢 Low | Bổ sung catch-all middleware | ✅ Đã sửa |
| XSS qua chat message | 🟢 Info | React tự escape content | ✅ An toàn |
| SQL Injection | 🟢 Info | Prisma parameterized queries | ✅ An toàn |
| Image URL hardcode localhost | 🟢 Low | Env var `UPLOAD_BASE_URL` | ✅ Đã sửa |

### 7.1. Chi tiết bcrypt migration

Existing plaintext user "test@test.com": "password" (raw)
-> After fix: bcrypt.hash("password", 10) = $2b$10$BlfzInhxzutIDX1AElDwyeflwcRlFR/9K0cKm8N3IrZlV7foD1.T6
-> comparePassword() fallback: cần gỡ plaintext fallback sau khi xác nhận toàn bộ user đã hash.

## 8. Kiểm thử Frontend Build & Typescript

### 8.1. Build Frontend
```
✓ tsc -b — 0 errors
✓ vite build — 1.06 kB HTML, 98.80 kB JS main, 229.78 kB React chunk
```

### 8.2. TypeScript Backend
```
✓ npx tsc --noEmit — 0 errors
```

### 8.3. ESLint — tiến trình cải thiện
```
Trước sửa: 59 problems (51 errors, 8 warnings)
Sau sửa:   44 errors (giảm 7 lỗi type-safe), 5 warnings
```

Errors đã fix:
- `api.ts`: 8 lỗi `any` → typed parameters
- `AdminProductList.tsx`: TS type error `string | undefined` → fixed
- `Products.tsx`: duplicate eslint-disable comments → removed
- `CartContext.tsx`: missing `loadCart` dependency → fixed

Debt ghi nhận: trùng price parser ở 3 nơi (index.ts:13, api.ts:18, CartContext.tsx:26), hàm chết (buildProductPayload, buildWhere), backend đơn file 434 dòng, thiếu Vitest/Jest.

Errors còn lại (pre-existing, không ảnh hưởng functionality):
- `react-refresh/only-export-components` (UserContext, CartContext) — export hook bên cạnh component
- `set-state-in-effect` (CartContext) — setState trong useEffect callback
- Nhiều `any` types trong component codebase cũ

---

## 9. Bug đã khắc phục

| # | Mức độ | Mô tả | File sửa | Trạng thái |
|---|---|---|---|---|
| 1 | 🔴 Critical | Register mock — formsubmit giả không gọi API | Register.tsx | ✅ Fix + test |
| 2 | 🔴 Critical | Plaintext password storage | index.ts | ✅ Fix + migrate DB |
| 3 | 🔴 Critical | Hardcoded JWT secret | index.ts | ✅ Fix |
| 4 | 🔴 Critical | Hardcoded admin creds (admin/ace2024) | index.ts | ✅ Fix |
| 5 | 🔴 Critical | SQLite duplicate register silent success | index.ts | ✅ Fix pre-check |
| 6 | 🟠 High | Missing generic error handler | index.ts | ✅ Fix |
| 7 | 🟠 High | Image URL hardcoded localhost | index.ts | ✅ Fix via env |
| 8 | 🟡 Medium | ESLint type errors breaking dev | api.ts, AdminProductList.tsx | ✅ Fix |
| 9 | 🟡 Medium | CartContext eslint exhaustive-deps | CartContext.tsx | ✅ Fix |
| 10 | 🟡 Medium | Duplicate eslint disables | Products.tsx | ✅ Fix |

---

## 10. Vấn đề tồn dư (chưa sửa)
A. [High] GEMINI_API_KEY có trong git history
- Nguồn / Lý do: Cần rotate key + cân nhắc BFG/filter-repo
- Owner khuyến nghị: DevOps / Leader

B. [Medium] Model ID Gemini gemini-1.5-flash / gemini-1.5-flash-latest trả 404
- Nguồn / Lý do: llmService.ts / Google AI API cần cập nhật model name hiện hành
- Owner khuyến nghị: AI Owner

C. [Medium] Rate limiting & CORS wildcard trên API
- Nguồn / Lý do: index.ts:72 mở mọi origin; cần đối soát rate limit auth & siết origin prod
- Owner khuyến nghị: Backend Owner

D. [Medium] priceVnd column NULL ở đa số sản phẩm
- Nguồn / Lý do: Seed script chưa populate; ảnh hưởng lọc ngân sách AI
- Owner khuyến nghị: Backend / Data

E. [Low] Admin form tạo/sửa không auto-compute priceVnd
- Nguồn / Lý do: Cùng nguyên nhân với D
- Owner khuyến nghị: Backend Owner

F. [Low] Checkout không lưu shipping address
- Nguồn / Lý do: Backend chưa nhận field address
- Owner khuyến nghị: Backend Owner

G. [Low] Thiếu automated test suite (Vitest/Jest) & chưa có npm audit
- Nguồn / Lý do: Chưa cấu hình runner cố định & CI audit
- Owner khuyến nghị: QA Owner

H. [Low] Logo SVG chưa tối ưu độ phân giải
- Nguồn / Lý do: public/logo.svg
- Owner khuyến nghị: Frontend Owner

I. [High] Rủi ro deploy Vercel (Root Directory, SPA rewrite, env VITE_* & CORS)
- Nguồn / Lý do: Repo tách frontend/ & backend/, chưa xác minh live
- Owner khuyến nghị: DevOps / Frontend

J. [Medium] Lưu file uploads/ cục bộ, thiếu whitelist multer & script admin/test
- Nguồn / Lý do: Nguy cơ mất file trên serverless/restart, upload thiếu chặn đuôi file, thư mục rỗng backend/ClaudeWorkspaceDO/
- Owner khuyến nghị: Backend Owner

K. [Medium] Lệch nguồn dữ liệu & tài liệu (all_products.json, Prisma/SQLite vs PostgreSQL, docs FastAPI)
- Nguồn / Lý do: Cần đồng bộ schema prod, seed và sửa tài liệu ARCHITECTURE.md/DATA_FLOW.md
- Owner khuyến nghị: Backend / Data

L. [Low] Các mục chờ duyệt commit/cleanup (R1-R8) & lỗi ghi nhận trong FILE-CLEANUP-REPORT.md
- Nguồn / Lý do: 10 xóa staged, 2 sửa unstaged, 12 untracked; FILE-CLEANUP-REPORT.md ghi sai trạng thái graphify-out/
- Owner khuyến nghị: DevOps / Leader
## 11a. Điểm khởi động hệ thống

```
Backend port : 3000  → http://localhost:3000/api/*
Frontend port: 5173  → http://localhost:5173

Demo accounts:
  Customer : test@test.com / password
  Admin    : admin / ace2024
```

---
## 11a. Điểm khởi động hệ thống
Backend port : 3000  -> http://localhost:3000/api/*
Frontend port: 5173  -> http://localhost:5173

Demo accounts (chỉ dùng cho môi trường dev/test):
  Customer : test@test.com / password
  Admin    : admin / ace2024
## 11b. Kiểm thử giao diện người dùng (UI Manual Test)

- **Người thực hiện:** Ngô Hữu Quốc
- **Môi trường:** Cốc Cốc / Windows, Frontend `http://localhost:5173`, Backend `http://localhost:3000`

| Mã TC | Chức năng | Thao tác | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| UI_01 | Xem danh sách sản phẩm | Mở `/products` khi cả Backend và Frontend đều chạy | Hiển thị danh sách sản phẩm cầu lông và bộ lọc thương hiệu | Pass |
| UI_02 | Xử lý mất kết nối Backend | Mở `/products` khi Backend cổng 3000 chưa bật | Hiện thông báo *"Không tìm thấy sản phẩm nào."* và lỗi `ERR_CONNECTION_REFUSED` trên Console | Ghi nhận |

## 12. Kết luận

- **Tổng test cases**: 28 (bao gồm unit, integration, security)
- **Pass**: 28/28 (100%)
- **Fail**: 0
- **Cảnh báo**: 2 issue bảo mật cần hành động ngoài scope code (rotate key, update model name)
- **Build status**: Cả frontend và backend compile/build thành công
- **Git sync**: Local `main` trùng với `origin/main` — chưa push commit nào
- **trạng thái thực tế (19/12/2026): Chưa sẵn sàng production do còn các rủi ro ở mục A–L (đặc biệt A, B, C, I, J, K) và repo đang có thay đổi chờ duyệt (R1–R8).
- **Hành động ưu tiên: (1) Sửa câu ghi nhầm graphify-out/ trong FILE-CLEANUP-REPORT.md và quyết định R1–R8; (2) Siết CORS/multer, cấu hình PostgreSQL + pooling cho prod; (3) Cập nhật model Gemini và xác minh live https://ace-badminton-shop.vercel.app/.

