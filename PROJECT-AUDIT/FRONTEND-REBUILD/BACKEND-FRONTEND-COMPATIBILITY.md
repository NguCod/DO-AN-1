# Backend-Frontend Compatibility Matrix — AceBadminton

## Overview
This document maps every frontend feature to its corresponding backend API contract. The new frontend MUST preserve all existing API contracts, authentication flows, and business logic.

---

## 1. Public API Endpoints

### 1.1 Product Discovery
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| Product Listing | `/api/products` | GET | Query: `brand`, `series`, `search`, `category` | `Product[]` (includes brand) | Products.tsx, Home.tsx |
| Product Detail | `/api/products/:id` | GET | Path: `id` | `Product` with brand | ProductDetail.tsx |
| Brand Listing | `/api/brands` | GET | — | `Brand[]` with product count | Products.tsx (filter), Admin |
| Public Stats | `/api/public/stats` | GET | — | `{totalProducts, totalBrands, totalSeries}` | Home.tsx, AdminDashboard |

### 1.2 AI Assistant
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| Chat | `/api/chat` | POST | `{message, history[], budget?}` | `{message: string}` | ChatInterface.tsx |

### 1.3 Customer Authentication
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| Register | `/api/auth/register` | POST | `{email, name, password}` | `{token, userId, email, role}` | Register.tsx |
| Login | `/api/auth/login` | POST | `{email, password}` | `{token, userId, email, role}` | Login.tsx |

---

## 2. Protected Customer APIs (Require User JWT)

### 2.1 Cart Operations
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| Add to Cart | `/api/cart/items` | POST | `{productId, quantity}` | Cart with items | CartContext.tsx |
| Get Cart | `/api/cart` | GET | — | Cart with items + products | CartView.tsx, CartContext |
| Remove Item | `/api/cart/items/:itemId` | DELETE | Path: `itemId` | `{ok: true}` | CartView.tsx, CartContext |

### 2.2 Order Operations
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| Create Order | `/api/orders` | POST | `{shippingAddress?}` | Order with items | Checkout.tsx |
| Order History | `/api/orders` | GET | — | `Order[]` with items + products | OrderHistory.tsx |

---

## 3. Admin APIs (Require Admin JWT)

### 3.1 Dashboard
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| Admin Stats | `/api/admin/stats` | GET | — | `{totalProducts, totalBrands, totalSeries, topBrands}` | AdminDashboard.tsx |
| Admin Login | `/api/admin/login` | POST | `{username, password}` | `{token, username, role}` | AdminLogin.tsx |

### 3.2 Product Management
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| List Products | `/api/admin/products` | GET | Query: `page`, `limit`, `search`, `brand`, `series` | `{products[], total, page, totalPages}` | AdminProductList.tsx |
| Create Product | `/api/admin/products` | POST | FormData: fields + `image` file | Product with brand | AdminProductList.tsx |
| Update Product | `/api/admin/products/:id` | PUT | FormData: fields + `image` file | Product with brand | AdminProductList.tsx |
| Delete Product | `/api/admin/products/:id` | DELETE | Path: `id` | `{ok: true}` | AdminProductList.tsx |

### 3.3 Brand Management
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| List Brands | `/api/admin/brands` | GET | — | `Brand[]` with product count | AdminBrandList.tsx |
| Create Brand | `/api/admin/brands` | POST | JSON: `{name, slug?}` | Brand | AdminBrandList.tsx |
| Update Brand | `/api/admin/brands/:id` | PUT | JSON: `{name, slug?}` | Brand | AdminBrandList.tsx |
| Delete Brand | `/api/admin/brands/:id` | DELETE | Path: `id` | `{ok: true}` | AdminBrandList.tsx |

### 3.4 User Management
| Feature | API Endpoint | Method | Request | Response | Frontend Components |
|---------|-------------|--------|---------|----------|---------------------|
| List Users | `/api/admin/users` | GET | — | `User[]` (id, email, name, role, createdAt) | AdminUsers.tsx |
| Delete User | `/api/admin/users/:id` | DELETE | Path: `id` | `{ok: true}` | AdminUsers.tsx |

---

## 4. Data Models (Backend Prisma Schema - Inferred)

### Product
```
id: Int
name: String
price: String (e.g., "2,5 triệu", "1,2 tỷ")
weight: String
stiffness: String
balance: String
playstyle: String
series: String
imageUrl: String?
brandId: Int
brand: Brand
```

### Brand
```
id: Int
name: String
slug: String
products: Product[]
```

### User
```
id: Int
email: String
name: String
password: String (bcrypt)
role: String (default: "customer")
createdAt: DateTime
cart: Cart?
orders: Order[]
```

### Cart
```
id: Int
userId: Int
user: User
items: CartItem[]
```

### CartItem
```
id: Int
cartId: Int
productId: Int
quantity: Int
priceAtTime: String (snapshot of product.price at add time)
cart: Cart
product: Product
```

### Order
```
id: Int
userId: Int
totalAmount: String
status: String (pending, processing, shipped, delivered, cancelled)
shippingAddress: String?
items: OrderItem[]
user: User
```

### OrderItem
```
id: Int
orderId: Int
productId: Int
quantity: Int
priceAtTime: String
order: Order
product: Product
```

---

## 5. Frontend Feature Inventory (Complete)

### Customer-Facing Pages
| Route | Component | Backend APIs Used | Key Features |
|-------|-----------|-------------------|--------------|
| `/` | Home.tsx | `/products`, `/public/stats` | Hero, stats, categories, featured products, new arrivals |
| `/products`, `/vot`, `/qua` | Products.tsx | `/products`, `/brands` | Filter sidebar (brand, price, search), product grid, pagination |
| `/product/:id` | ProductDetail.tsx | `/products/:id` | Image gallery, specs, quantity selector, add to cart |
| `/cart` | CartView.tsx | `/cart` (GET), `/cart/items/:id` (DELETE) | Item list, quantity controls, totals, checkout redirect |
| `/checkout` | Checkout.tsx | `/orders` (POST) | Shipping address, payment method (COD), order submission |
| `/login` | Login.tsx | `/auth/login` | Email/password form, JWT storage |
| `/register` | Register.tsx | `/auth/register` | Name/email/password, JWT storage |
| `/orders` | OrderHistory.tsx | `/orders` (GET) | Order list with status, items, totals, dates |

### Admin Pages (under `/admin/*`)
| Route | Component | Backend APIs Used | Key Features |
|-------|-----------|-------------------|--------------|
| `/admin/login` | AdminLogin.tsx | `/admin/login` | Username/password, token storage |
| `/admin` | AdminDashboard.tsx | `/admin/stats` | Stats cards (products, brands, series) |
| `/admin/products` | AdminProductList.tsx | `/admin/products` (GET/POST/PUT/DELETE), `/admin/brands` (for form) | Table with search, CRUD modal with image upload |
| `/admin/brands` | AdminBrandList.tsx | `/admin/brands` (GET/POST/PUT/DELETE) | Table with CRUD modal |
| `/admin/users` | AdminUsers.tsx | `/admin/users` (GET/DELETE) | User table with delete |

### Shared Components
| Component | Purpose | APIs Used |
|-----------|---------|-----------|
| Header.tsx | Navigation, search, user menu, cart badge | — (uses contexts) |
| Layout.tsx | Page wrapper, footer, chat button | — |
| ChatInterface.tsx | AI chat widget | `/chat` |
| ProductCard.tsx | Product display card | — |
| ProductList.tsx | Grid of ProductCards with skeletons | — |
| AdminLayout.tsx | Admin sidebar + content wrapper | — |

### Contexts / State
| Context | Purpose | Key Methods |
|---------|---------|-------------|
| UserContext | Customer auth state | login, logout, isAuthenticated, user |
| CartContext | Cart state & operations | cartItems, addToCart, removeFromCart, loadCart, totalAmount |
| AdminContext | Admin auth state | token, admin, login, logout, isAuthenticated |

---

## 6. Compatibility Rules for Redesign

### MUST PRESERVE
1. **All API endpoint paths and HTTP methods** — No changes to backend routes
2. **Request/response JSON structures** — Frontend must send/receive exact same formats
3. **Authentication flows** — JWT tokens, Bearer auth headers, role-based access
4. **Business logic** — Price parsing, cart operations, order creation, validation rules
5. **File upload handling** — Multipart form data for product images
6. **Rate limiting behavior** — Auth, register, chat endpoints
7. **Error response format** — `{error: string}` for all error cases

### CAN CHANGE
1. **Visual design, layout, typography, colors, spacing** — Complete freedom
2. **Page composition and information hierarchy** — Restructure as needed
3. **Component architecture** — New components, hooks, utilities
4. **State management patterns** — Within existing context providers
5. **Responsive breakpoints and mobile behavior** — Redesign completely
6. **Interaction patterns** — New animations, transitions, micro-interactions
7. **Image handling** — Better galleries, lazy loading, placeholders

### MUST NOT DO
1. Invent new API endpoints or change existing contracts
2. Bypass authentication or authorization
3. Replace real API data with hardcoded/mock data in production code
4. Change database schema or backend business logic
5. Remove any existing customer or admin feature
6. Create fake success responses when API calls fail

---

## 7. Verification Checklist

Before considering any page "complete":
- [ ] Page loads real data from backend APIs
- [ ] All interactive features work with real backend
- [ ] Auth-protected features redirect properly when unauthenticated
- [ ] Error states display actual API errors
- [ ] Loading states shown during API calls
- [ ] Empty states shown when API returns no data
- [ ] Form validation matches backend requirements
- [ ] Production build passes TypeScript check
- [ ] No console errors on page load/interaction
- [ ] Mobile, tablet, desktop layouts tested in browser