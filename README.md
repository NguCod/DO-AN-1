# Ace Badminton Shop (DO-AN-1)

E-commerce platform and AI-powered advisory system for authentic badminton rackets and accessories (Yonex, Victor, Lining).

---

## 🏸 About Ace Badminton Shop
Ace Badminton Shop is a specialized e-commerce web application providing high-end, 100% authentic badminton rackets, shuttlecocks, and accessories. Built with a modern athletic editorial design system (Midnight Navy + Burnt Orange/Clay), it integrates an advanced **Gemini AI Chatbot** with database-grounded RAG (Retrieval-Augmented Generation) to help players find the perfect racket based on their playing style, weight preferences, stiffness, balance, and budget.

---

## ✨ Key Features
- **Product Catalog & Advanced Filtering:** Browse rackets by brand (Yonex, Victor, Lining), series, price, weight (3U/4U/5U), and playstyle (Attack, Defence, All-round).
- **Interactive AI Racket Advisor Chatbot:** 
  - Multi-turn conversation support with dynamic per-turn RAG context injection.
  - Interactive **Product Cards** rendered directly in chat messages with live links to product details, brand badges, and formatted VND pricing.
  - 3-mode resizable chat frame (Normal, Expanded, Fullscreen).
- **Customer Shopping Flows:** Secure customer registration, login, cart management, checkout with shipping address, and order history tracking.
- **Admin Management Dashboard:** Complete product and brand CRUD operations, user management, and store statistics with Cloudinary image upload integration.

---

## 🛠 Tech Stack

### Frontend
- **Framework:** React 19 + TypeScript + Vite
- **Routing:** React Router v6
- **Styling:** Tailwind CSS v4 with custom design tokens (Midnight Navy & Burnt Orange/Clay athletic aesthetic)
- **Icons:** Lucide React

### Backend
- **Runtime & Framework:** Node.js + Express + TypeScript
- **Database ORM:** Prisma ORM with PostgreSQL (Neon Serverless)
- **Authentication:** JWT (JSON Web Tokens) & bcrypt password hashing
- **Media Storage:** Cloudinary integration for product image management
- **AI Integration:** Google GenAI SDK (`@google/generative-ai`) utilizing `gemini-3.5-flash-lite` and `gemini-3.6-flash` with robust failover and dynamic RAG grounding.

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL database (or Neon connection string)

### 1. Clone Repository & Setup Environment
Copy the example environment files and configure your database and API keys:
- Backend `.env` (refer to `.env.example` in `backend/`)
- Frontend `.env` (refer to `frontend/`)

### 2. Backend Setup
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run build
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run build
npm run dev
```

---

## 🔐 Environment Variables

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

## 🧪 Testing & Quality Gates
- **Backend Build:** `npm run build`
- **Frontend Build:** `npm run build`
- **Chat Contract Self-Tests:** `node chat-contract-test.cjs` (backend)

---

## 📄 License
Project developed as part of DO-AN-1. All rights reserved.
