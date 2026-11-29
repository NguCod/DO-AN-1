# Sơ Đồ Luồng Dữ Liệu (Data Flow Diagram) - Badminton AI Shop

## 1. Tổng Quan Kiến Trúc Hệ Thống

```mermaid
flowchart TD
    subgraph FE[Frontend - React + Vite]
        UI[UI Components]
        ChatUI[Chat Interface]
        CartUI[Cart UI]
        ProductUI[Product Pages]
        AuthUI[Auth Pages]
        AdminUI[Admin Dashboard]
    end

    subgraph BE[Backend - Express + Prisma]
        API[API Routes]
        AuthMW[Auth Middleware]
        RateLimit[Rate Limiter]
        ChatSvc[Chat Service]
        ProductSvc[Product Service]
        CartSvc[Cart Service]
        OrderSvc[Order Service]
        AuthSvc[Auth Service]
        AIEngine[AI Engine]
    end

    subgraph DB[(Database - SQLite/PostgreSQL)]
        UserDB[(User)]
        ProductDB[(Product)]
        BrandDB[(Brand)]
        CartDB[(Cart/CartItem)]
        OrderDB[(Order/OrderItem)]
    end

    subgraph EXT[External Services]
        OpenAI[OpenAI API]
        Upload[File Upload]
    end

    UI --> API
    ChatUI --> API
    CartUI --> API
    ProductUI --> API
    AuthUI --> API
    AdminUI --> API

    API --> AuthMW
    AuthMW --> RateLimit
    RateLimit --> ChatSvc
    RateLimit --> ProductSvc
    RateLimit --> CartSvc
    RateLimit --> OrderSvc
    RateLimit --> AuthSvc

    ChatSvc --> AIEngine
    AIEngine --> OpenAI
    ProductSvc --> ProductDB
    CartSvc --> CartDB
    OrderSvc --> OrderDB
    AuthSvc --> UserDB
    ProductSvc --> BrandDB
    OrderSvc --> ProductDB
    CartSvc --> ProductDB

    ProductSvc --> BrandDB
    CartSvc --> CartDB
    OrderSvc --> OrderDB
    AuthSvc --> UserDB
```

---

## 2. Luồng Dữ Liệu Chi Tiết (Sequence Diagrams)

### 2.1. Luồng Chat AI (Chat Flow)

```mermaid
sequenceDiagram
    participant User as Khách hàng
    participant FE as Frontend
    participant BE as Backend API
    participant AI as OpenAI API
    participant DB as Database

    User->>FE: Nhập câu hỏi "Tìm vợt dưới 2 triệu"
    FE->>BE: POST /api/chat {message, history, budget: 2000000}
    BE->>BE: Validate input, extract budget
    BE->>DB: SELECT * FROM Product WHERE priceVnd <= 2000000 LIMIT 20
    DB-->>BE: Trả về 20 sản phẩm < 2 triệu
    BE->>BE: Build system prompt + product context
    BE->>AI: POST /v1/chat/completions (system + context + history + user message)
    AI-->>BE: Streaming response
    BE-->>FE: Streaming chunks / final response
    FE-->>User: Hiển thị phản hồi AI (streaming)
```

### 2.2. Luồng Đặt Hàng (Place Order)

```mermaid
sequenceDiagram
    participant User as Khách hàng
    participant FE as Frontend
    participant BE as Backend API
    participant DB as Database

    User->>FE: Click "Thanh toán" tại /checkout
    FE->>FE: Validate shippingAddress required
    FE->>BE: POST /api/orders {shippingAddress} + Bearer token
    BE->>BE: authMiddleware verify JWT
    BE->>DB: SELECT cart + items WHERE userId
    BE->>BE: Tính totalAmount từ cart.items
    BE->>DB: CREATE Order {userId, totalAmount, shippingAddress, items}
    BE->>DB: DELETE CartItem WHERE cartId
    BE-->>FE: 201 Created {order}
    FE-->>User: Redirect /orders
```

### 2.3. Luồng Thêm Vào Giỏ Hàng

```mermaid
sequenceDiagram
    participant User as Khách hàng
    participant FE as Frontend
    participant BE as Backend API
    participant DB as Database

    User->>FE: Click "Thêm vào giỏ" tại Product Card
    FE->>FE: Kiểm tra login (localStorage token)
    alt Chưa login
        FE->>User: Redirect /login
    else Đã login
        FE->>BE: POST /api/cart/items {productId, quantity} + Bearer token
        BE->>BE: authMiddleware verify JWT
        BE->>DB: Upsert CartItem (upsert by cartId + productId)
        BE->>DB: SELECT cart + items với product details
        BE-->>FE: 200 OK {cart}
        FE->>FE: Cập nhật badge giỏ hàng, toast "Đã thêm"
    end
```

---

## 2.4. Luồng Xác Thực (Authentication Flow)

```mermaid
sequenceDiagram
    participant User as User
    participant FE as Frontend
    participant BE as Backend API
    participant DB as Database

    rect rgb(240, 248, 255)
        note right of User: Đăng ký
        User->>FE: Nhập email, name, password
        FE->>BE: POST /api/auth/register {email, name, password}
        BE->>DB: SELECT user WHERE email
        alt Email tồn tại
            BE-->>FE: 400 "Email đã tồn tại"
        else Email mới
            BE->>DB: INSERT User (hashed password)
            BE->>BE: JWT sign {userId, email, role}
            BE-->>FE: 200 {token, user}
        end
    end

    rect rgb(255, 248, 240)
        note right of User: Đăng nhập
        User->>FE: Nhập email, password
        FE->>BE: POST /api/auth/login {email, password}
        BE->>DB: SELECT user WHERE email
        alt Sai user/password
            BE-->>FE: 401 "Sai email hoặc mật khẩu"
        else Đúng
            BE->>BE: bcrypt.compare(pwd, hash)
            BE->>BE: JWT sign {userId, email, role}
            BE-->>FE: 200 {token, user}
        end
    end
```

---

## 3. API Contract (OpenAPI 3.0 Format)

### 3.1. Base Info
```yaml
openapi: 3.0.0
info:
  title: Badminton AI Shop API
  version: 1.0.0
  description: API cho Website Bán Dụng Cụ Cầu Lông + AI Chatbot
servers:
  - url: http://localhost:3000/api
    description: Development server
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
security:
  - bearerAuth: []
```

### 3.2. Endpoints

#### Auth Endpoints
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | Public | Đăng ký tài khoản khách hàng |
| POST | `/auth/login` | Public | Đăng nhập, trả về JWT |
| POST | `/admin/login` | Public | Đăng nhập admin |

#### Products (Public)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/products` | Public | Danh sách sản phẩm (filter, search, paginate) |
| GET | `/products/:id` | Public | Chi tiết sản phẩm |
| GET | `/brands` | Public | Danh sách thương hiệu |
| GET | `/public/stats` | Public | Thống kê công khai |

#### Products (Admin)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/products` | Admin | Danh sách sản phẩm (paginate, filter) |
| POST | `/admin/products` | Admin | Tạo sản phẩm mới (multipart/form-data) |
| PUT | `/admin/products/:id` | Admin | Cập nhật sản phẩm |
| DELETE | `/admin/products/:id` | Admin | Xóa sản phẩm |

#### Brands (Admin)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/brands` | Admin | Danh sách brand + count |
| POST | `/admin/brands` | Admin | Tạo brand mới |
| PUT | `/admin/brands/:id` | Admin | Cập nhật brand |
| DELETE | `/admin/brands/:id` | Admin | Xóa brand (nếu không có sản phẩm) |

#### Users (Admin)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/users` | Admin | Danh sách user |
| DELETE | `/admin/users/:id` | Admin | Xóa user |

#### Cart (Customer)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/cart/items` | Customer | Thêm sản phẩm vào giỏ |
| GET | `/cart` | Customer | Lấy giỏ hàng hiện tại |
| DELETE | `/cart/items/:itemId` | Customer | Xóa item khỏi giỏ |

#### Orders (Customer)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/orders` | Customer | Đặt hàng (body: shippingAddress) |
| GET | `/orders` | Customer | Lịch sử đơn hàng |

#### Admin Stats
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/stats` | Admin | Thống kê dashboard |
| GET | `/api/public/stats` | Public | Stats công khai |

#### AI Chat
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/chat` | Public | Gửi tin nhắn chat, nhận phản hồi AI |

---

### 3.3. Request/Response Schemas (Samples)

#### POST `/api/chat`
```json
// Request
{
  "message": "Tôi có ngân sách 2 triệu, tư vấn vợt phù hợp",
  "history": [
    {"role": "user", "content": "Tôi mới chơi cầu lông"},
    {"role": "assistant", "content": "Chào bạn! Với người mới..."}
  ],
  "budget": 2000000
}

// Response (200)
{
  "message": "Dưới 2 triệu, mình gợi ý:\n- **Axforce 9** (Lining) — 450–900 nghìn\n- **HC 1200** (Lining) — 500–900 nghìn\n\nBạn thích lối chơi tấn công hay phòng thủ?"
}
```

#### POST `/api/auth/register`
```json
// Request
{
  "email": "user@test.com",
  "name": "Nguyen Van A",
  "password": "password123"
}

// Response (200)
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "userId": 1,
  "email": "user@test.com",
  "role": "customer"
}
```

#### POST `/api/orders`
```json
// Request (Header: Authorization: Bearer <token>)
{
  "shippingAddress": "Số 1, Đường ABC, Quận 1, TP.HCM"
}

// Response (201)
{
  "id": 1,
  "userId": 1,
  "totalAmount": "5000000",
  "status": "pending",
  "shippingAddress": "Số 1, Đường ABC, Quận 1, TP.HCM",
  "createdAt": "2026-11-29T08:00:00.000Z",
  "items": [
    {
      "id": 1,
      "productId": 10,
      "quantity": 2,
      "priceAtTime": "1,7–2,5 triệu",
      "product": {
        "id": 10,
        "name": "Astrox 99 Game",
        "price": "1,7–2,5 triệu",
        "brand": {"name": "Yonex"}
      }
    }
  ]
}
```

#### GET `/api/products`
```json
// Query params: ?brand=Yonex&series=Astrox&search=Nanoflare&page=1&limit=20
// Response (200)
{
  "products": [
    {
      "id": 1,
      "name": "Astrox 100ZZ Kurenai",
      "series": "Astrox",
      "price": "6 triệu",
      "priceVnd": 6000000,
      "weight": "3U, 4U",
      "stiffness": "Siêu Cứng",
      "balance": "Nặng đầu",
      "playstyle": "Smash uy lực, đòi hỏi kỹ thuật và lực cổ tay tốt.",
      "imageUrl": "/uploads/yonex_1_astrox_100zz_kurenai.png",
      "brand": {"id": 1, "name": "Yonex"}
    }
  ],
  "total": 193,
  "page": 1,
  "totalPages": 10
}
```

---

## 4. Security & Best Practices

| Biên độ | Biện pháp |
|---------|-----------|
| **API Key** | Chỉ lưu ở backend `.env`, không bao giờ commit, không gửi FE |
| **Password** | bcrypt hash (salt rounds 10), không bao giờ log raw password |
| **JWT** | HS256, expiry 24h, secret từ env `JWT_SECRET` |
| **Rate Limiting** | Login 10/15min, Register 5/15min, Chat 20/min per IP |
| **Input Validation** | Zod schema cho mọi endpoint, sanitize input |
| **SQL Injection** | Prisma parameterized queries (an toàn mặc định) |
| **XSS** | React auto-escape, FE không dangerouslySetInnerHTML |
| **CORS** | Chỉ allow origin FE domain |
| **Admin Credentials** | Hash trong env `ADMIN_PASSWORD_HASH`, username trong `ADMIN_USERNAME` |

---

## 5. Video Demo Placeholder

> **Video Demo (Mốc 4)**: `docs/demo_video.mp4` - *Placeholder*
> 
> **Nội dung video demo (3-5 phút)**:
> 1. **Intro** (30s): Giới thiệu dự án, tech stack
> 2. **Auth Demo** (30s): Register → Login → JWT token → Access protected route
> 3. **Product Browse** (30s): Danh sách sản phẩm, filter brand/series, search, pagination
> 4. **Product Detail** (30s): Chi tiết sản phẩm, thêm vào giỏ, giỏ hàng sidebar
> 5. **Checkout Flow** (45s): Cart → Checkout → Nhập địa chỉ → COD → Place order → Order history
> 6. **AI Chatbot** (60s): Mở chat, hỏi ngân sách 2tr, hỏi lối chơi tấn công, so sánh 2 vợt, hỏi thiếu info → AI từ chối
> 6. **Admin Dashboard** (30s): Login admin, CRUD sản phẩm, upload ảnh, thống kê
> 7. **Security Demo** (30s): Rate limit login, JWT auth, admin middleware block customer
> 8. **Kết luận** (15s): Tóm tắt tech stack, scale, team

**File demo**: `docs/demo_video.mp4` (cần quay, hiện tại placeholder)

---

## 6. Checklist Mốc 4 (Đã Hoàn Thành)

- [x] **Backend kết nối CSDL**: Prisma + SQLite, 7 models, relations đầy đủ
- [x] **Sơ đồ luồng dữ liệu**: `docs/DATA_FLOW.md` (Mermaid diagrams)
- [x] **API Contract**: `docs/API_CONTRACT.md` (OpenAPI 3.0, full endpoints)
- [x] **Video demo placeholder**: `docs/demo_video.mp4` (chưa quay, placeholder)
- [x] **Security**: JWT, bcrypt, rate limiting, input validation, admin middleware
- [x] **Git sync**: Local main = origin/main = `8fcd39d`

---

**Cập nhật**: 2026-11-29  
**Phiên bản**: v1.0