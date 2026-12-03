# Architecture and Data Flow

## 1. System Architecture Diagram

```mermaid
flowchart TB
    subgraph FE["Frontend — React 19 + TypeScript + Vite"]
        ROUTER[Router\nreact-router-dom]
        PAGES[Pages:\nHome, Products, ProductDetail,\nCartView, Checkout, OrderHistory,\nLogin, Register]
        ADMIN[Admin Panel:\nDashboard, Products, Brands, Users]
        CHAT[ChatInterface\nAI conversation widget]
        CTX[Contexts:\nUser, Cart, Admin]
    end

    subgraph API["Backend — Express + TypeScript"]
        ROUTES[Route Handlers\n(all in src/index.ts)]
        AUTHMW[Auth Middleware\nJWT verification]
        ADMINMW[Admin Middleware\nrole check]
        RATELIM[Rate Limiters\nlogin: 10/15min, reg: 5/15min, chat: 20/min]
        MULTER[Multer\nfile upload handler]
        PARSER[parsePrice()\nVietnamese price parser]
    end

    subgraph DB["Database — SQLite (dev) / PostgreSQL (prod)"]
        PRISMA[Prisma Client]
        TABLES[(7 Tables:\nBrand, Product, User,\nCart, CartItem, Order,\nOrderItem)]
    end

    subgraph AI["AI Service"]
        GEMINI[Google Gemini API\ngemini-1.5-flash]
        FALLBACK[Rule-based fallback engine\nmatch keywords → select products]
    end

    FE -->|"fetch()"\n"GET/POST/PUT/DELETE"--> API
    API -->|"Prisma queries"--> DB
    API -->|"handleChatMessage()"\n"budget-filtered products"--> AI
    AI --> GEMINI
    AI -.fallback."| FALLBACK
```

---

## 2. Module Relationships

### Frontend Modules

```
App.tsx
├── Router
│   ├── PublicRoutes (/*)
│   │   ├── Home → fetchProducts() + fetchPublicStats()
│   │   ├── Products → fetchProducts({brand, series, search})
│   │   ├── ProductDetail → fetchProductById(id)
│   │   ├── CartView → useCart().cartItems
│   │   ├── Checkout → placeOrder(token, address)
│   │   ├── OrderHistory → fetchOrders(token)
│   │   ├── Login → customerLogin()
│   │   └── Register → customerRegister()
│   └── AdminRoutes (/admin/*)
│       ├── AdminLogin → adminLogin()
│       ├── AdminDashboard → fetchAdminStats(token)
│       ├── AdminProductList → fetchAdminProducts(token) + create/update/delete
│       ├── AdminBrandList → fetchAdminBrands() + create/update/delete
│       └── AdminUsers → fetchAdminUsers() + delete
├── UserProvider (auth state)
├── CartProvider (cart state)
├── AdminProvider (admin auth state)
└── ErrorBoundary (wraps all public routes)
```

### Backend Modules (all in single file)

```
src/index.ts
├── parsePrice()          // Vietnamese → VND number conversion
├── buildWhere()          // Query filter builder
├── authMiddleware()      // JWT verify → req.user
├── adminMiddleware()     // auth check + role === 'admin'
├── rate limiters         // express-rate-limit instances
├── multer upload         // disk storage, 5MB limit, images only
├── Public Routes
│   ├── GET  /api/products          // list with filters
│   ├── GET  /api/products/:id      // detail
│   ├── GET  /api/brands            // brand list
│   ├── GET  /api/public/stats      // product/brand counts
│   └── POST /api/chat              // AI consultation
├── Customer Routes (authMiddleware)
│   ├── POST /api/cart/items        // add to cart
│   ├── GET  /api/cart              // get cart
│   ├── DELETE /api/cart/items/:id  // remove item
│   ├── POST /api/orders            // place order
│   └── GET  /api/orders            // order history
└── Admin Routes (adminMiddleware)
    ├── GET/POST   /api/admin/products
    ├── PUT/DELETE /api/admin/products/:id
    ├── GET/POST   /api/admin/brands
    ├── PUT/DELETE /api/admin/brands/:id
    ├── GET        /api/admin/users
    ├── DELETE     /api/admin/users/:id
    └── GET        /api/admin/stats
```

---

## 3. Data Flow Diagrams

### 3.1 AI Chat Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    participant AI as Gemini API

    U->>FE: Type message + budget (optional)
    FE->>BE: POST /api/chat {message, history, budget}
    BE->>BE: chatLimiter check
    alt budget provided
        BE->>DB: SELECT * FROM Product WHERE priceVnd <= budget LIMIT 20
    else no budget
        BE->>DB: SELECT * FROM Product LIMIT 20
    end
    DB-->>BE: Product list (≤20 items)
    BE->>BE: Build system prompt from prompts/system_prompt_v1.md
    BE->>BE: Inject product context into prompt
    alt GEMINI_API_KEY set
        BE->>AI: sendMessage(prompt with context + history)
        AI-->>BE: Response text
    else no key or error
        BE->>BE: generateRuleBasedResponse(query, products)
    end
    BE-->>FE: {message: response_text}
    FE-->>U: Display AI response in ChatInterface
```

### 3.2 Order Placement Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    U->>FE: Click "Thanh toán" on /checkout
    FE->>FE: Validate shippingAddress not empty
    FE->>BE: POST /api/orders {shippingAddress} + Bearer token
    BE->>BE: authMiddleware verify JWT
    BE->>DB: SELECT cart + items WHERE userId
    alt cart empty
        BE-->>FE: 400 "Giỏ hàng trống"
    else cart has items
        BE->>BE: Sum totalAmount = Σ(parsePrice(priceAtTime) × quantity)
        BE->>DB: CREATE Order {userId, totalAmount, status, shippingAddress}
        BE->>DB: CREATE OrderItems (snapshot of each cart item)
        BE->>DB: DELETE ALL CartItems for this cart
        BE-->>FE: 200 {order}
        FE->>FE: Redirect to /orders
    end
```

### 3.3 Cart Add Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    U->>FE: Click "Thêm vào giỏ"
    FE->>FE: Check localStorage token exists
    alt no token
        FE->>U: Redirect to /login
    else has token
        FE->>BE: POST /api/cart/items {productId, quantity} + Bearer
        BE->>BE: authMiddleware verify JWT
        BE->>DB: Find or CREATE Cart for userId
        BE->>DB: Find Product by id
        alt product not found
            BE-->>FE: 404 "Sản phẩm không tồn tại"
        else product found
            BE->>DB: Find existing CartItem (cartId + productId)
            alt exists
                BE->>DB: UPDATE CartItem SET quantity += newQty
            else not exists
                BE->>DB: INSERT CartItem {cartId, productId, quantity, priceAtTime}
            end
            BE->>DB: SELECT cart with items + products
            BE-->>FE: 200 {cart}
            FE->>FE: Update badge count, show success toast
        end
    end
```

---

## 4. Database Schema

```mermaid
erDiagram
    Brand ||--o{ Product : "has"
    User ||--o| Cart : "owns"
    User ||--o{ Order : "places"
    Cart ||--o{ CartItem : "contains"
    Product ||--o{ CartItem : "in"
    Product ||--o{ OrderItem : "in"
    Order ||--o{ OrderItem : "contains"

    Brand {
        int id PK
        string name
        string slug UNIQUE
    }
    Product {
        int id PK
        string name
        string series
        string price          // e.g. "6 triệu"
        int priceVnd FK       // parsed numeric price for filtering
        string weight
        string stiffness
        string balance
        string playstyle
        string imageUrl
        int brandId FK
    }
    User {
        int id PK
        string email UNIQUE
        string name
        string password       // bcrypt hash
        string role           // "customer" | "admin"
    }
    Cart {
        int id PK
        int userId FK UNIQUE
    }
    CartItem {
        int id PK
        int cartId FK
        int productId FK
        int quantity
        string priceAtTime    // snapshot at add-time
    }
    Order {
        int id PK
        int userId FK
        string totalAmount    // sum of parsed prices × qty
        string status         // "pending" | "confirmed" | ...
        string shippingAddress
    }
    OrderItem {
        int id PK
        int orderId FK
        int productId FK
        int quantity
        string priceAtTime    // snapshot at order-time
        datetime shippedAt
    }
```

---

## 5. Authentication Flow

```mermaid
flowchart LR
    A[User enters\ncredentials] --> B{Valid?}
    B -->|No| C[401 error]
    B -->|Yes| D[bcrypt.compare\nor plaintext fallback]
    D --> E[jwt.sign\n{userId/email/role}\nexpiresIn: 24h]
    E --> F[Store in localStorage]
    F --> G[Attach Bearer to\nsubsequent requests]
    G --> H[authMiddleware verifies]
    H --> I{role === 'admin'?}
    I -->|No| J[403 Forbidden]
    I -->|Yes| K[Access granted]
```

**Token structure:**
```json
{
  "userId": 1,
  "email": "user@test.com",
  "role": "customer",
  "iat": 1700000000,
  "exp": 1700086400
}
```

**Admin uses a separate token:**
```json
{
  "username": "admin",
  "role": "admin",
  "exp": 1700086400
}
```

Both tokens signed with the same `JWT_SECRET` env variable.
