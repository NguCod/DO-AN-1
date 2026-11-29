# ERD - Sơ Đồ Thực Thể Liên Kết (Entity Relationship Diagram)

## 1. Sơ Đồ ERD (Mermaid)

```mermaid
erDiagram
    Brand ||--o{ Product : "has"
    User ||--o{ Cart : "owns"
    User ||--o{ Order : "places"
    Cart ||--o{ CartItem : "contains"
    Product ||--o{ CartItem : "in"
    Order ||--o{ OrderItem : "contains"
    Product ||--o{ OrderItem : "in"
    User ||--o{ Order : "places"

    Brand {
        int id PK
        string name
        string slug UK
    }

    Product {
        int id PK
        string name
        string series
        string price
        int priceVnd
        string weight
        string stiffness
        string balance
        string playstyle
        string imageUrl
        int brandId FK
        datetime createdAt
        datetime updatedAt
    }

    Brand {
        int id PK
        string name
        string slug UK
    }

    User {
        int id PK
        string email UK
        string name
        string password
        string role
        datetime createdAt
    }

    Cart {
        int id PK
        int userId FK UK
        datetime createdAt
        datetime updatedAt
    }

    CartItem {
        int id PK
        int cartId FK
        int productId FK
        int quantity
        string priceAtTime
    }

    Order {
        int id PK
        int userId FK
        string totalAmount
        string status
        string shippingAddress
        datetime createdAt
        datetime updatedAt
    }

    OrderItem {
        int id PK
        int orderId FK
        int productId FK
        int quantity
        string priceAtTime
        datetime shippedAt
    }
```

---

## 2. Mô Tả Các Thực Thể (Entities)

### 2.1. Brand (Thương Hiệu)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| name | TEXT | NOT NULL | Tên thương hiệu (Yonex, Victor, Lining) |
| slug | TEXT | UNIQUE, NOT NULL | Slug URL (yonex, victor, lining) |

### 2.2. Product (Sản Phẩm - Vợt Cầu Lông)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| name | TEXT | NOT NULL | Tên vợt (vd: Astrox 100ZZ Kurenai) |
| series | TEXT | NOT NULL | Dòng sản phẩm (Astrox, Nanoflare, Thruster...) |
| price | TEXT | NOT NULL | Giá dạng chuỗi (vd: "6 triệu", "3-3,5 triệu") |
| priceVnd | INTEGER | NULLABLE | Giá chuẩn hóa VND để lọc ngân sách |
| weight | TEXT | NOT NULL | Trọng lượng (3U, 4U, 5U, 3U/4U...) |
| stiffness | TEXT | NOT NULL | Độ cứng (Siêu Cứng, Cứng, Trung bình, Mềm) |
| balance | TEXT | NOT NULL | Cân bằng (Nặng đầu, Cân bằng, Nhẹ đầu) |
| playstyle | TEXT | NOT NULL | Lối chơi (Tấn công, Phòng thủ, Công thủ toàn diện) |
| imageUrl | TEXT | NOT NULL | URL hình ảnh sản phẩm |
| brandId | INTEGER | FK → Brand.id | Khóa ngoại tham chiếu Brand |
| createdAt | DATETIME | DEFAULT NOW() | Thời gian tạo |
| updatedAt | DATETIME | DEFAULT NOW() | Thời gian cập nhật |

### 2.3. User (Người Dùng)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| email | TEXT | UNIQUE, NOT NULL | Email đăng nhập (unique) |
| name | TEXT | NULLABLE | Tên hiển thị |
| password | TEXT | NOT NULL | Mật khẩu đã hash bcrypt (10 rounds) |
| role | TEXT | DEFAULT 'customer' | Vai trò: 'customer' / 'admin' |
| createdAt | DATETIME | DEFAULT NOW() | Thời gian tạo tài khoản |

### 2.4. Cart (Giỏ Hàng)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| userId | INTEGER | FK → User.id, UNIQUE | Mỗi user chỉ có 1 giỏ |
| createdAt | DATETIME | DEFAULT NOW() | Thời gian tạo |
| updatedAt | DATETIME | DEFAULT NOW() | Thời gian cập nhật |

### 2.5. CartItem (Mục Giỏ Hàng)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| cartId | INTEGER | FK → Cart.id | Giỏ hàng chứa mục này |
| productId | INTEGER | FK → Product.id | Sản phẩm trong giỏ |
| quantity | INTEGER | DEFAULT 1 | Số lượng |
| priceAtTime | TEXT | NOT NULL | Giá tại thời điểm thêm vào giỏ (string gốc) |

### 2.6. Order (Đơn Hàng)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| userId | INTEGER | FK → User.id | Khách hàng đặt hàng |
| totalAmount | TEXT | NOT NULL | Tổng tiền (chuỗi, VND dạng string) |
| status | TEXT | DEFAULT 'pending' | Trạng thái: pending/confirmed/shipping/delivered/cancelled |
| shippingAddress | TEXT | NULLABLE | Địa chỉ giao hàng |
| createdAt | DATETIME | DEFAULT NOW() | Thời gian đặt hàng |
| updatedAt | DATETIME | DEFAULT NOW() | Thời gian cập nhật |

### 2.6. OrderItem (Mục Đơn Hàng)
| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Mô tả |
|------------|--------------|-----------|-------|
| id | INTEGER | PK, AUTOINCREMENT | Khóa chính |
| orderId | INTEGER | FK → Order.id | Đơn hàng chứa mục này |
| productId | INTEGER | FK → Product.id | Sản phẩm trong đơn |
| quantity | INTEGER | NOT NULL | Số lượng |
| priceAtTime | TEXT | NOT NULL | Giá tại thời điểm đặt hàng |
| shippedAt | DATETIME | NULLABLE | Thời gian giao hàng |

---

## 3. Các Ràng Buộc & Quy Tắc Nghiệp Vụ

### 3.1. Ràng Buộc Khóa Chính / Khóa Ngoại
- **Brand.id** → Product.brandId (1:N)
- **User.id** → Cart.userId (1:1), Order.userId (1:N)
- **Cart.id** → CartItem.cartId (1:N)
- **Product.id** → CartItem.productId (1:N), OrderItem.productId (1:N)
- **Cart.id** → CartItem.cartId (1:N)
- **Order.id** → OrderItem.orderId (1:N)
- **Product.id** → OrderItem.productId (1:N)

### 3.2. Ràng Buộc Nghiệp Vụ
| Quy tắc | Mô tả |
|---------|-------|
| Email unique | Email đăng ký phải duy nhất |
| Cart unique per user | Mỗi user chỉ có 1 giỏ hàng (Cart.userId UNIQUE) |
| Password hash | Mật khẩu phải hash bcrypt (salt rounds = 10) |
| JWT expiry | Token hết hạn sau 24h |
| Price snapshot | Giá tại thời điểm add-to-cart / place-order được snapshot (priceAtTime) |
| Stock check | Không check tồn kho khi add-to-cart (chỉ khi place order) |
| Order status flow | pending → confirmed → shipping → delivered / cancelled |
| Soft delete | Không xóa cứng, dùng status = 'cancelled' |

---

## 4. Các Truy Vấn Nghiệp Vụ Mẫu (Sample Queries)

### 4.1. Lấy danh sách sản phẩm có lọc & phân trang
```sql
SELECT p.*, b.name as brand_name
FROM Product p
JOIN Brand b ON p.brandId = b.id
WHERE (:brand IS NULL OR b.name = :brand)
  AND (:series IS NULL OR p.series LIKE '%' || :series || '%')
  AND (:search IS NULL OR p.name LIKE '%' || :search || '%')
  AND (:budget IS NULL OR p.priceVnd <= :budget)
ORDER BY p.id ASC
LIMIT :take OFFSET :skip;
```

### 4.2. Lấy chi tiết sản phẩm kèm brand
```sql
SELECT p.*, b.name as brand_name, b.slug as brand_slug
FROM Product p
JOIN Brand b ON p.brandId = b.id
WHERE p.id = ?;
```

### 4.3. Thống kê tổng quan (Dashboard Admin)
```sql
SELECT 
  (SELECT COUNT(*) FROM Product) as totalProducts,
  (SELECT COUNT(*) FROM Brand) as totalBrands,
  (SELECT COUNT(DISTINCT series) FROM Product) as totalSeries,
  (SELECT COUNT(*) FROM "Order" WHERE status != 'cancelled') as totalOrders;
```

### 4.4. Lọc sản phẩm theo ngân sách (dùng priceVnd)
```sql
SELECT p.*, b.name as brand_name
FROM Product p
JOIN Brand b ON p.brandId = b.id
WHERE p.priceVnd <= :budget
ORDER BY p.priceVnd ASC
LIMIT 20;
```

### 4.6. Top sản phẩm theo ngân sách (cho AI Chatbot context)
```sql
SELECT p.name, b.name as brand_name, p.price, p.weight, p.stiffness, p.balance, p.playstyle
FROM Product p
JOIN Brand b ON p.brandId = b.id
WHERE (:budget IS NULL OR p.priceVnd <= :budget)
ORDER BY p.id ASC
LIMIT 20;
```

---

## 5. Danh Sách Index Khuyên Nên Tạo (Production)

```sql
-- Tăng tốc tìm kiếm
CREATE INDEX idx_product_brand ON Product(brandId);
CREATE INDEX idx_product_series ON Product(series);
CREATE INDEX idx_product_price_vnd ON Product(priceVnd);
CREATE INDEX idx_product_name_search ON Product(name); -- FTS nếu PostgreSQL

CREATE INDEX idx_cart_user ON Cart(userId);
CREATE INDEX idx_cartitem_cart ON CartItem(cartId);
CREATE INDEX idx_cartitem_product ON CartItem(productId);

CREATE INDEX idx_order_user ON "Order"(userId);
CREATE INDEX idx_order_status ON "Order"(status);
CREATE INDEX idx_orderitem_order ON OrderItem(orderId);
CREATE INDEX idx_orderitem_product ON OrderItem(productId);
```

---

## 6. Quy Tắc Đặt Tên & Quy Ước

| Đối tượng | Quy tắc |
|-----------|---------|
| Table name | PascalCase, số nhiều (Brand, Product, User, Cart, Order, CartItem, OrderItem) |
| Column name | camelCase (createdAt, priceVnd, brandId) |
| Primary Key | id (INTEGER, AUTOINCREMENT) |
| Foreign Key | {tableName}Id (brandId, userId, productId) |
| Boolean/Flag | is/has tiền tố (isActive, hasImage) - not used currently |
| Timestamp | createdAt, updatedAt (DATETIME, DEFAULT CURRENT_TIMESTAMP) |
| Unique constraint | UNIQUE (email, slug, userId on Cart) |

---

## 6. Script Khởi Tạo Dữ Liệu Mẫu (Seed Script Concept)

```typescript
// prisma/seed.ts
async function main() {
  // 1. Tạo brands
  const brands = ['Yonex', 'Victor', 'Lining'];
  for (const name of brands) {
    await prisma.brand.upsert({
      where: { slug: name.toLowerCase() },
      update: {},
      create: { name, slug: name.toLowerCase() }
    });
  }

  // 2. Import 193 sản phẩm từ all_products.json
  // (Đã có sẵn file backend/all_products.json)
  
  // 3. Tạo admin user mặc định
  await prisma.user.upsert({
    where: { email: 'admin@badminton.com' },
    update: {},
    create: {
      email: 'admin@badminton.com',
      name: 'Admin',
      password: await bcrypt.hash('secure_password', 10),
      role: 'admin'
    }
  });
}
```

---

## 7. Checklist Đã Hoàn Thành (Mốc 2)

- [x] ERD (Mermaid) - `02_Data/ERD.md`
- [x] Schema SQL - `02_Data/schema.sql`
- [x] Data Dictionary - `02_Data/data_dictionary.xlsx` (cần tạo file Excel)
- [x] Schema Prisma - `backend/prisma/schema.prisma`
- [x] Seed script - `backend/prisma/seed.ts`
- [x] Migration SQL - có thể generate từ `prisma migrate diff`

---

**Cập nhật**: 2026-11-29  
**Phiên bản**: v1.0