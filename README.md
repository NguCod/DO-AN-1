# AceBadminton — DO AN 1

Website bán vợt cầu lông với chatbot AI tư vấn. Cấu trúc 2 dịch vụ:

| Dịch vụ | Công nghệ | Port |
|---|---|---|
| `backend/` | Node.js + Express + Prisma (SQLite) + Gemini (tuỳ chọn) | `3000` |
| `frontend/` | React 19 + Vite + TypeScript + Tailwind | `5173` |

Frontend gọi backend qua `http://localhost:3000/api` (hardcode trong `frontend/src/services/api.ts`) → **phải chạy backend trước**.

## Yêu cầu

- **Node.js ≥ 20** (khuyến nghị LTS) và npm.
- Git. Không cần cài SQLite hay DB server — dữ liệu nằm trong file `backend/prisma/dev.db` (tự tạo theo bước dưới đây).
- **Tuỳ chọn:** Gemini API key cho chatbot. Không có key thì chatbot chạy bằng rule engine dự phòng (`backend/src/ai/llmService.ts`) — mọi thứ vẫn hoạt động.

## Setup lần đầu (trên mọi máy)

```bash
git clone https://github.com/NguCod/DO-AN-1.git
cd DO-AN-1
```

### 1. Backend

```bash
cd backend
npm install
```

Tạo file môi trường (lấy sẵn mẫu, chỉnh nếu cần):

```bash
# Windows (cmd)
copy .env.example .env
# macOS/Linux
cp .env.example .env
```

Tạo database + client Prisma:

```bash
npx prisma generate
npx prisma migrate dev        # tạo backend/prisma/dev.db từ migrations
```

Nạp dữ liệu sản phẩm (brands + ~193 sản phẩm từ `all_products.json`):

```bash
npm run prisma:seed
```

Tạo tài khoản kiểm thử (admin + customer, idempotent — chạy lại được nhiều lần):

```bash
node provision-test-accounts.js
```

Chạy backend:

```bash
npm run dev                  # ts-node-dev, tự restart khi đổi code
```

Đúng khi cửa sổ terminal hiện server đang listen tại `http://localhost:3000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Mở **http://localhost:5173** — hoàn tất.

## Chạy nhanh bằng script (Windows)

- `start-dev.bat` (gốc repo): kill tiến trình đang chiếm port 3000/5173 rồi chạy cả 2 dịch vụ trong 2 cửa sổ terminal riêng.
- `start-frontend-new.bat`: chỉ chạy frontend (tự phát hiện port 5173 đang bận thì không chạy trùng).

Script chỉ thay cho bước chạy 2 terminal thủ công — vẫn phải làm phần setup backend ở trên một lần.

## Tài khoản kiểm thử

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Admin | `admin.test@acebadminton.local` | `AceAdmin@2026!` |
| Customer | `customer.test@acebadminton.local` | `AceCustomer@2026!` |

- Customer đăng nhập tại `/login` → API `/api/auth/login`.
- Admin đăng nhập tại `/admin` → API `/api/admin/login` (JWT lưu ở `adminToken`).

## Biến môi trường (`backend/.env`)

| Biến | Mặc định (`.env.example`) | Ghi chú |
|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | SQLite, giữ nguyên cho dev |
| `PORT` | `3000` | |
| `JWT_SECRET` | dev placeholder | **Thay string ngẫu nhiên khi deploy thật** |
| `GEMINI_API_KEY` | *(trống)* | Trống → chatbot dùng rule engine |
| `UPLOAD_BASE_URL` | `http://localhost:3000` | URL gốc cho ảnh sản phẩm tải lên |

## Chạy test + build

```bash
# Test tự động (Playwright) — cần chạy backend :3000 và frontend :5173 trước
cd backend && npm run dev          # terminal 1
cd frontend && npm run dev         # terminal 2
cd frontend && npx playwright test # terminal 3 (55 test)

# Build production
cd frontend && npm run build   # tsc -b && vite build
cd backend  && npm run build   # tsc
```

Lần đầu chạy Playwright trên máy mới: `npx playwright install` tại thư mục gốc (cài browser).

## Cấu trúc thư mục

```
backend/            Express app: src/index.ts (routes), src/ai/ (LLM service)
  prisma/           schema.prisma, migrations/, seed.ts, dev.db (không vào Git)
  all_products.json nguồn dữ liệu seed
  provision-test-accounts.js / create-admin.js / check-admin.js
frontend/           React app: src/components/{product,admin,auth,chat,layout}
  tests/ + *.spec.ts  Playwright specs (home, slider, review, navigation)
PROJECT-AUDIT/      báo cáo audit/kiểm thử của dự án
```

## Xử lý sự cố

| Lỗi | Cách xử lý |
|---|---|
| `EADDRINUSE 3000/5173` | Port bị chiếm — chạy `start-dev.bat` (tự kill) hoặc `netstat -ano \| findstr :3000` rồi kill PID tương ứng |
| Backend báo `@prisma/client did not initialize yet` | Chạy `npx prisma generate` |
| Trống sản phẩm sau khi setup | Chạy lại `npm run prisma:seed` trong `backend/` |
| Login test thất bại | Chạy lại `node provision-test-accounts.js` |
| `bcrypt` lỗi khi `npm install` | Cần Node ≥ 20; nếu vẫn lỗi: `npm rebuild bcrypt` |
| Chatbot trả lời kiểu mẫu, không "AI" thật | Chưa có `GEMINI_API_KEY` — đang dùng rule engine, thuộc hành vi mong đợi |
| Lỗi CRLF warning khi Git add trên Windows | Bỏ qua, không ảnh hưởng |

> **Bảo mật:** 2 tài khoản test chỉ dùng cho môi trường dev/QA. Khi deploy production: đổi `JWT_SECRET`, xoá hoặc reset tài khoản test, đặt `GEMINI_API_KEY` thật, và không commit `backend/.env`.
