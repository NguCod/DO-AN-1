# API Contract - Badminton AI Shop

**Version**: 1.0
**Base URL**: http://localhost:3000/api (dev)
**Format**: JSON
**Auth**: Bearer Token (JWT)

---

## 1. Authentication

### Headers
```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

### Error Responses
```json
// 401 Unauthorized
{ "error": "Chưa đăng nhập" }

// 403 Forbidden
{ "error": "Không có quyền truy cập" }

// 400 Bad Request
{ "error": "Email và mật khẩu là bắt buộc" }

// 404 Not Found
{ "error": "Product not found" }

// 500 Internal Server Error
{ "error": "Lỗi khi xử lý yêu cầu" }
```

---

## 2. Auth Endpoints

### 2.1 Register Customer
**POST** /auth/register

**Request**
```json
{
  "email": "user@test.com",
  "name": "Nguyen Van A",
  "password": "password123"
}
```

**Response 200**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "userId": 1,
  "email": "user@test.com",
  "role": "customer"
}
```

**Errors**: 400 (email exists, invalid email, weak password)

---

### 2.2 Login Customer
**POST** /auth/login

**Request**
```json
{
  "email": "user@test.com",
  "password": "password123"
}
```

**Response 200**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "userId": 1,
  "email": "user@test.com",
  "role": "customer"
}
```

**Errors**: 401 (wrong credentials), 400 (missing fields)

---

### 2.3 Admin Login
**POST** /api/admin/login

**Request**
```json
{
  "username": "admin",
  "password": "ace2024"
}
```

**Response 200**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "username": "admin",
  "role": "admin"
}
```

**Errors**: 401 (wrong credentials)

---

## 3. Public Products (No Auth Required)

### 3.1 List Products
**GET** /products

**Query Parameters**
| Param | Type | Description |
|-------|------|-------------|
| brand | string | Filter by brand name (Yonex, Victor, Lining) |
| series | string | Filter by series (contains) |
| search | string | Search by name (contains) |
| category | string | Alias for series |
| page | int | Page number (default: 1) |
| limit | int | Items per page (default: 50, max: 100) |

**Response 200**
```json
[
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
    "brand": { "id": 1, "name": "Yonex" }
  }
]
```

### 3.2 Product Detail
**GET** /products/:id

**Response 200**
```json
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
  "brand": { "id": 1, "name": "Yonex" }
}
```

**Error 404**: { "error": "Product not found" }

### 3.3 Get Brands
**GET** /api/brands

**Response 200**
```json
[
  { "id": 1, "name": "Yonex", "slug": "yonex", "_count": { "products": 66 } },
  { "id": 2, "name": "Victor", "slug": "victor", "_count": { "products": 77 } },
  { "id": 3, "name": "Lining", "slug": "lining", "_count": { "products": 50 } }
]
```

### 3.4 Public Stats
**GET** /api/public/stats

**Response 200**
```json
{
  "totalProducts": 193,
  "totalBrands": 3,
  "totalSeries": 18
}
```

---

## 4. Authenticated Customer Endpoints

### 4.1 Cart - Add Item
**POST** /api/cart/items
**Headers**: Authorization: Bearer <token>

**Request**
```json
{ "productId": 10, "quantity": 2 }
```

**Response 200**
```json
{
  "id": 1,
  "userId": 1,
  "items": [
    {
      "id": 1,
      "productId": 10,
      "quantity": 2,
      "priceAtTime": "1,7–2,5 triệu",
      "product": { "id": 10, "name": "Astrox 99 Game", "price": "1,7–2,5 triệu", ... }
    }
  ]
}
```

### 4.2 Get Cart
**GET** /api/cart

**Response 200**
```json
{
  "id": 1,
  "userId": 1,
  "items": [...]
}
```

### 4.3 Remove Cart Item
**DELETE** /api/cart/items/:itemId

**Response 200**: { "ok": true }

---

### 4.3 Orders - Place Order
**POST** /api/orders
**Headers**: Authorization: Bearer <token>
**Body**: { "shippingAddress": "Số 1, Đường ABC, Quận 1, TP.HCM" }

**Response 201**
```json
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
      "product": { "id": 10, "name": "Astrox 99 Game", ... }
    }
  ]
}
```

### 4.4 Get Order History
**GET** /api/orders

**Response 200**
```json
[
  {
    "id": 1,
    "userId": 1,
    "totalAmount": "5000000",
    "status": "pending",
    "shippingAddress": "Số 1, Đường ABC, Quận 1, TP.HCM",
    "createdAt": "2026-11-29T08:00:00.000Z",
    "items": [...]
  }
]
```

---

## 5. Admin Endpoints (Require Admin Token)

### 5.1 Admin Products - List
**GET** /api/admin/products
**Headers**: Authorization: Bearer <admin_token>

**Query**: page, limit, search, brand, series

**Response 200**
```json
{
  "products": [...],
  "total": 193,
  "page": 1,
  "totalPages": 4
}
```

### 5.2 Create Product
**POST** /api/admin/products
**Content-Type**: multipart/form-data

**Fields**: name, series, price, weight, stiffness, balance, playstyle, brandId, image (file optional)

### 5.3 Update Product
**PUT** /api/admin/products/:id
**Content-Type**: multipart/form-data

### 5.3 Delete Product
**DELETE** /api/admin/products/:id

### 5.4 Admin Brands CRUD
| Method | Path | Description |
|--------|------|-------------|
| GET | /admin/brands | List brands + product count |
| POST | /admin/brands | Create brand {name, slug?} |
| PUT | /admin/brands/:id | Update brand |
| DELETE | /admin/brands/:id | Delete (fails if has products) |

### 5.5 Admin Users
| Method | Path | Description |
|--------|------|-------------|
| GET | /admin/users | List users (id, email, name, role, createdAt) |
| DELETE | /admin/users/:id | Delete user |

### 5.5 Admin Stats
**GET** /api/admin/stats

**Response**
```json
{
  "totalProducts": 193,
  "totalBrands": 3,
  "totalSeries": 18,
  "topBrands": [...]
}
```

---

## 6. AI Chat Endpoint

### 6.1 Chat
**POST** /api/chat
**Headers**: Content-Type: application/json

**Request**
```json
{
  "message": "Tôi có ngân sách 2 triệu, tư vấn vợt phù hợp",
  "history": [
    {"role": "user", "content": "Tôi mới chơi cầu lông"},
    {"role": "assistant", "content": "Chào bạn! Với người mới..."}
  ],
  "budget": 2000000
}
```

**Response 200**
```json
{
  "message": "Dưới 2 triệu, mình gợi ý:\n- **Axforce 9** (Lining) — 450–900 nghìn\n- **HC 1200** (Lining) — 500–900 nghìn\n\nBạn muốn lọc theo mức giá hay thương hiệu nào không?"
}
```

**Rate Limits**:
- Login: 10 requests / 15 min per IP
- Register: 5 requests / 15 min per IP
- Chat: 20 requests / minute per IP

---

## 6. Error Codes Summary

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (wrong role) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |

---

## 7. Rate Limiting Headers

```
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 9
X-RateLimit-Reset: 1701234567
Retry-After: 900
```

---

**Version**: 1.0
**Last Updated**: 2026-11-29
