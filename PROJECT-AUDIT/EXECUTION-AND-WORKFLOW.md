# Execution and Workflow

## 1. Installation and Dependency Setup

### Prerequisites
- Node.js 18+ (tested with v20+)
- npm 9+
- Git

### Steps
```bash
# Clone repository
git clone https://github.com/NguCod/DO-AN-1.git
cd "DO AN 1"

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Environment Variables
Copy `backend/.env.example` to `backend/.env` and fill in:
```bash
DATABASE_URL="file:./dev.db"
PORT=3000
JWT_SECRET="your-random-secret-here"
GEMINI_API_KEY=""                    # optional; leave empty for rule-based fallback
ADMIN_USERNAME="admin"
ADMIN_PASSWORD_HASH="$2b$10$..."     # generate with: npx bcrypt hashpw yourpassword
UPLOAD_BASE_URL="http://localhost:3000"
```

### Database Initialization
```bash
cd backend
npx prisma migrate dev --name init    # applies migration, generates Prisma Client
npx prisma db seed                     # seeds brands, default admin user
```

---

## 2. Application Startup

The project provides two ways to start:

### Method A: One-click script (recommended)
```bash
# From project root
start-dev.bat
```
This script:
1. Kills any existing processes on ports 3000 and 5173
2. Starts backend on port 3000 (`npm run dev` via ts-node-dev — auto-reloads on change)
3. Waits 3 seconds
4. Starts frontend on port 5173 (`npm run dev` via Vite)

### Method B: Manual start
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

### Startup Sequence
```
1. backend/src/index.ts loads
   ├── Express app created
   ├── CORS enabled (all origins)
   ├── JSON body parser (10MB limit)
   ├── Static files served from uploads/
   ├── Rate limiters initialized (3 instances)
   └── All route handlers registered

2. Frontend Vite dev server starts
   ├── React 19 HMR (Hot Module Replacement)
   ├── Tailwind CSS v4 JIT compilation
   ├── TypeScript type checking on save
   └── Dev proxy passes API calls to localhost:3000
```

---

## 3. End-to-End Workflows

### Workflow 1: Browse and Purchase a Racket

```
1. User opens http://localhost:5173
2. Sees homepage with hero image, stats, category cards
3. Clicks "Xem tất cả" → navigates to /products
4. Applies filter: Brand=Yonex, Series=Astrox
5. Views product grid (paginated, 20 per page)
6. Clicks a product card → navigates to /product/:id
7. Reads specs: price, weight, stiffness, balance, playstyle
8. Clicks "Thêm vào giỏ"
   → If not logged in: redirected to /login
   → If logged in: POST /api/cart/items → cart updates, badge shows count
9. Clicks cart icon → navigates to /cart
10. Reviews items, adjusts quantities
11. Clicks "Thanh toán" → navigates to /checkout
12. Enters shipping address, clicks "Đặt hàng"
    → POST /api/orders {shippingAddress}
    → Server calculates totalAmount, creates Order + OrderItems
    → Clears cart, redirects to /orders
13. Views order confirmation in OrderHistory
```

### Workflow 2: AI Chatbot Consultation

```
1. User opens chat interface (available on most pages)
2. Types: "Tôi có ngân sách 2 triệu, tư vấn vợt phù hợp"
3. Frontend sends POST /api/chat {message, history=[], budget: 2000000}
4. Backend:
   a. Checks rate limit (20 req/min per IP)
   b. Validates input (message is non-empty string)
   c. Queries DB: SELECT * FROM Product WHERE priceVnd <= 2000000 ORDER BY priceVnd ASC LIMIT 20
   d. If < 3 results: falls back to broader query (no budget filter)
   e. Builds system prompt: system_prompt_v1.md content + product context injection
   f. Calls Gemini API OR runs rule-based fallback
   g. Returns {message: "Dưới 2 triệu, mình gợi ý:..."}
5. Frontend displays response in ChatInterface scrollable area
6. User asks follow-up question → history sent with new message
```

### Workflow 3: Admin Product Management

```
1. Admin presses Alt+A (keyboard shortcut) or navigates to /admin/login
2. Enters username=admin, password=ace2024
3. Receives admin JWT token, stored in localStorage
4. Navigates to /admin/products
5. Views paginated product table with search/filter
6. Clicks "Thêm sản phẩm mới"
7. Fills form: name, series, price, weight, stiffness, balance, playstyle, brand, image file
8. Frontend sends POST /api/admin/products (multipart/form-data) with auth header
9. Backend:
   a. Validates admin token via adminMiddleware
   b. Multer parses file upload, saves to uploads/ directory
   c. Parses price string to priceVnd via parsePrice()
   d. Creates Product record via Prisma
   e. Returns created product with imageUrl
10. Admin sees updated product list
```

---

## 4. Price Parsing Logic

The system handles Vietnamese price formats consistently across both frontend and backend:

```typescript
// Shared parsing logic (duplicated in both apps)
function parsePrice(priceStr: string): number {
  const map = { 'triệu': 1_000_000, 'tỷ': 1_000_000_000, 'nghìn': 1_000 }
  // Match last number+unit pair: "6 triệu", "900 nghìn–1,5 triệu"
  const matches = priceStr.matchAll(/([\d,.]+)\s*([a-zà-ỹ]+)/gi)
  if (matches.length > 0) {
    const last = matches[matches.length - 1]
    return parseFloat(last[1].replace(',', '.')) * (map[last[2].toLowerCase()] || 1)
  }
  // Plain number fallback: "450000" → 450000
  const nums = priceStr.match(/[\d,.]+/g)
  return nums ? parseFloat(nums[nums.length - 1].replace(',', '.')) : 0
}
```

**Shortcut:** The same parser is copy-pasted in `backend/src/index.ts`, `frontend/src/services/api.ts`, and `frontend/src/context/CartContext.tsx`. This duplication means fixes must be applied in three places.

---

## 5. Build Commands

```bash
# Backend
cd backend
npm run build          # tsc → dist/
npm run dev            # ts-node-dev (auto-reload)

# Frontend
cd frontend
npm run build          # tsc -b && vite build → dist/
npm run dev            # vite dev server
npm run lint           # eslint .
npm run preview        # serve built assets locally
```

---

## 6. Shutdown and Cleanup

```bash
# Kill all node processes on ports 3000 and 5173
kill-node-3000.bat       # Windows batch script
# Or manually:
netstat -ano | findstr ":3000 :5173" | findstr LISTENING
taskkill /PID <PID> /F
```

The SQLite database (`backend/prisma/dev.db`) persists between restarts. To reset:
```bash
cd backend
rm prisma/dev.db
npx prisma migrate reset --force
npx prisma db seed
```
