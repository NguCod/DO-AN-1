-- schema.sql
-- Schema SQL cho Badminton AI Shop
-- Generated from Prisma schema
-- Database: SQLite (development) / PostgreSQL (production)

-- ============================================
-- DROP TABLES (để reset clean)
-- ============================================
DROP TABLE IF EXISTS "OrderItem";
DROP TABLE IF EXISTS "Order";
DROP TABLE IF EXISTS "CartItem";
DROP TABLE IF EXISTS "Cart";
DROP TABLE IF EXISTS "Product";
DROP TABLE IF EXISTS "Brand";
DROP TABLE IF EXISTS "User";

-- ============================================
-- CREATE TABLES
-- ============================================

-- Brand (Thương Hiệu)
CREATE TABLE "Brand" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL UNIQUE
);

-- User (Người Dùng)
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "email" TEXT NOT NULL UNIQUE,
    "name" TEXT,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'customer',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Brand (Thương Hiệu)
CREATE TABLE "Brand" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL UNIQUE
);

-- Product (Sản Phẩm - Vợt Cầu Lông)
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "series" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "priceVnd" INTEGER,
    "weight" TEXT NOT NULL,
    "stiffness" TEXT NOT NULL,
    "balance" TEXT NOT NULL,
    "playstyle" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "brandId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Cart (Giỏ Hàng)
CREATE TABLE "Cart" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL UNIQUE,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Cart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CartItem (Mục Giỏ Hàng)
CREATE TABLE "CartItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cartId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "priceAtTime" TEXT NOT NULL,
    CONSTRAINT "CartItem_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Order (Đơn Hàng)
CREATE TABLE "Order" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "totalAmount" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "shippingAddress" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- OrderItem (Mục Đơn Hàng)
CREATE TABLE "OrderItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "priceAtTime" TEXT NOT NULL,
    "shippedAt" DATETIME,
    CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ============================================
-- INDEXES (Khuyến nghị cho Production)
-- ============================================

-- Tăng tốc tìm kiếm sản phẩm
CREATE INDEX idx_product_brand ON Product(brandId);
CREATE INDEX idx_product_series ON Product(series);
CREATE INDEX idx_product_price_vnd ON Product(priceVnd);
CREATE INDEX idx_product_name_search ON Product(name);

-- Cart indexes
CREATE INDEX idx_cart_user ON Cart(userId);
CREATE INDEX idx_cartitem_cart ON CartItem(cartId);
CREATE INDEX idx_cartitem_product ON CartItem(productId);

-- Order indexes
CREATE INDEX idx_order_user ON "Order"(userId);
CREATE INDEX idx_order_status ON "Order"(status);
CREATE INDEX idx_orderitem_order ON OrderItem(orderId);
CREATE INDEX idx_orderitem_product ON OrderItem(productId);

-- ============================================
-- UNIQUE CONSTRAINTS (đã có trong CREATE TABLE)
-- ============================================
-- Brand.slug UNIQUE
-- User.email UNIQUE
-- User.email UNIQUE
-- Cart.userId UNIQUE

-- ============================================
-- SEED DATA (Dữ liệu mẫu ban đầu)
-- ============================================

-- Thương hiệu
INSERT INTO "Brand" ("name", "slug") VALUES
('Yonex', 'yonex'),
('Victor', 'victor'),
('Lining', 'lining');

-- Admin mặc định (password: admin123 - hash bcrypt 10 rounds)
-- Hash: $2b$10$DdMOnFZyeLTH0OxB/zBEWuSbaRCqBUPVvb/82eHfURdlWtC63CmOO
INSERT INTO "User" ("email", "name", "password", "role") VALUES
('admin@badminton.com', 'Admin', '$2b$10$DdMOnFZyeLTH0OxB/zBEWuSbaRCqBUPVvb/82eHfURdlWtC63CmOO', 'admin');

-- ============================================
-- VIEW HỖ TRỢ (Optional - cho reporting)
-- ============================================

-- View: Thống kê sản phẩm theo thương hiệu
CREATE VIEW v_product_stats AS
SELECT
    b.name as brand_name,
    COUNT(p.id) as total_products,
    MIN(p.priceVnd) as min_price,
    MAX(p.priceVnd) as max_price,
    AVG(p.priceVnd) as avg_price
FROM Product p
JOIN Brand b ON p.brandId = b.id
GROUP BY b.id, b.name;

-- View: Thống kê đơn hàng theo trạng thái
CREATE VIEW v_order_stats AS
SELECT
    status,
    COUNT(*) as total_orders,
    SUM(CAST(totalAmount AS INTEGER)) as total_revenue
FROM "Order"
WHERE status != 'cancelled'
GROUP BY status;

-- View: Top sản phẩm bán chạy (theo OrderItem)
CREATE VIEW v_top_products AS
SELECT
    p.id,
    p.name,
    b.name as brand_name,
    p.price,
    p.priceVnd,
    SUM(oi.quantity) as total_sold,
    COUNT(DISTINCT oi.orderId) as order_count
FROM OrderItem oi
JOIN "Order" o ON oi.orderId = o.id
JOIN Product p ON oi.productId = p.id
JOIN Brand b ON p.brandId = b.id
WHERE o.status != 'cancelled'
GROUP BY p.id, p.name, b.name, p.price, p.priceVnd
ORDER BY total_sold DESC
LIMIT 20;

-- ============================================
-- TRIGGER: Tự động cập nhật updatedAt (SQLite)
-- ============================================

CREATE TRIGGER update_product_timestamp
AFTER UPDATE ON Product
BEGIN
    UPDATE Product SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER update_user_timestamp
AFTER UPDATE ON User
BEGIN
    UPDATE User SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER update_cart_timestamp
AFTER UPDATE ON Cart
BEGIN
    UPDATE Cart SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER update_order_timestamp
AFTER UPDATE ON "Order"
BEGIN
    UPDATE "Order" SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER update_product_timestamp_insert
AFTER INSERT ON Product
BEGIN
    UPDATE Product SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- ============================================
-- KẾT THÚC FILE
-- ============================================