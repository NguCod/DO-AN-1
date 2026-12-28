# Ace Badminton Shop (DO-AN-1)

Nền tảng thương mại điện tử và hệ thống tư vấn tích hợp AI chuyên cung cấp vợt cầu lông và phụ kiện chính hãng (Yonex, Victor, Lining).

---

## 🏸 Giới thiệu về Ace Badminton Shop
Ace Badminton Shop là ứng dụng web thương mại điện tử chuyên nghiệp cung cấp các dòng vợt cầu lông, quả cầu lông và phụ kiện 100% chính hãng. Được xây dựng theo phong cách thiết kế thể thao hiện đại, cao cấp (Midnight Navy kết hợp Cam Đất/Clay), hệ thống tích hợp **Trợ lý AI Chatbot Gemini** sử dụng cơ chế RAG (Retrieval-Augmented Generation) kết nối trực tiếp với cơ sở dữ liệu để tư vấn và giúp người chơi tìm kiếm cây vợt phù hợp nhất dựa trên lối chơi, trọng lượng, độ cứng, điểm cân bằng và ngân sách.

---

## ✨ Tính năng chính
- **Danh mục sản phẩm & Bộ lọc nâng cao:** Khám phá vợt theo thương hiệu (Yonex, Victor, Lining), dòng sản phẩm (series), khoảng giá, trọng lượng (3U/4U/5U), lối chơi, và **Sắp xếp theo độ bán chạy (Bán chạy nhất/Bán ít nhất)**.
- **Chatbot AI Tư vấn Vợt Cầu Lông:** 
  - Hỗ trợ trò chuyện đa lượt (multi-turn conversation) với ngữ cảnh RAG động được cập nhật theo từng câu hỏi.
  - Hiển thị trực quan các **Thẻ sản phẩm (Product Cards)** ngay trong khung chat kèm liên kết chi tiết, thương hiệu, định dạng giá tiền VND và thông tin lượt bán "Đã bán" (định dạng K/M).
  - Khung chat thông minh nhận diện **Phân khúc giá (Best-seller 1tr-2tr5)** và sắp xếp theo doanh số cho các câu hỏi "Bán chạy nhất".
- **Thông tin chi tiết sản phẩm:** Hiển thị số lượng lượt bán **"Đã bán"** được làm tròn (K/M) dưới mục **Thuộc tính kỹ thuật**.
- **Luồng Mua hàng của Khách hàng:** Đăng ký, đăng nhập tài khoản bảo mật, quản lý giỏ hàng, thanh toán kèm địa chỉ giao hàng và theo dõi lịch sử đơn hàng.
- **Trang Quản trị (Admin Dashboard):** Quản lý toàn bộ sản phẩm và thương hiệu (CRUD), quản lý người dùng và thống kê hệ thống với tích hợp tải ảnh lên Cloudinary.

---

## 🛠 Công nghệ sử dụng

### Frontend
- **Framework:** React 19 + TypeScript + Vite
- **Điều hướng:** React Router v6
- **Giao diện:** Tailwind CSS v4 với các design token tùy chỉnh (Phong cách thể thao Midnight Navy & Clay)
- **Biểu tượng:** Lucide React

### Backend
- **Môi trường & Framework:** Node.js + Express + TypeScript
- **Database ORM:** Prisma ORM với PostgreSQL (Neon Serverless)
- **Xác thực:** JWT (JSON Web Tokens) & mã hóa mật khẩu bcrypt
- **Lưu trữ Media:** Tích hợp Cloudinary để quản lý ảnh sản phẩm
- **Tích hợp AI:** Google GenAI SDK (`@google/generative-ai`) sử dụng `gemini-3.5-flash-lite` và `gemini-3.6-flash` với cơ chế dự phòng (failover) tự động và RAG grounding.

---

## 🚀 Hướng dẫn Cài đặt (Chạy ở Môi trường Local)

### Yêu cầu hệ thống
- Node.js (khuyến nghị phiên bản v18+)
- Cơ sở dữ liệu PostgreSQL (hoặc chuỗi kết nối Neon)

### 1. Sao chép Mã nguồn & Cấu hình Biến môi trường
Tạo các file `.env` từ file mẫu:
- Backend `.env` (tham khảo `.env.example` trong thư mục `backend/`)
- Frontend `.env` (tham khảo cấu hình trong `frontend/`)

### 2. Cài đặt và Chạy Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run build
npm run dev
```

### 3. Cài đặt và Chạy Frontend
```bash
cd frontend
npm install
npm run build
npm run dev
```

---

## 🔐 Biến Môi trường

### Backend (`backend/.env`)
```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
PORT=3000
JWT_SECRET="your-jwt-secret"
GEMINI_API_KEY="your-google-gemini-api-key"
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
FRONTEND_URLS="http://localhost:5173"
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL="http://localhost:3000/api"
```

---

## 🧪 Kiểm thử & Chất lượng Mã nguồn
- **Build Backend:** `npm run build`
- **Build Frontend:** `npm run build`
- **Kiểm tra Hợp đồng Chat (Chat Contract Tests):** `node chat-contract-test.cjs` (trong thư mục `backend`)

---

## 📄 Bản quyền
Dự án được phát triển trong khuôn khổ học phần DO-AN-1. Bảo lưu mọi quyền.
