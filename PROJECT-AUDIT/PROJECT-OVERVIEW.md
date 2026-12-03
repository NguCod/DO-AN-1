# Project Overview — Badminton AI Shop (AceBadminton)

## 1. Summary

**AceBadminton** is a full-stack e-commerce web application for a badminton racket shop, integrated with an AI chatbot that provides product consultation based on real database data. Built as a Vietnamese university capstone project (Đồ án 1), it combines a React frontend, Express/Prisma backend, SQLite database, and Google Gemini AI for natural-language product recommendations.

**Status:** MVP complete. Both frontend and backend build without errors. All integration tests pass.

---

## 2. Main Features

| Feature | Status | Description |
|---------|--------|-------------|
| Product catalog browsing | ✅ | Filter by brand, series, search keyword; pagination |
| Product detail pages | ✅ | Full specs: price, weight, stiffness, balance, playstyle, image |
| Shopping cart | ✅ | Add/remove items, quantity update, persistent per-user |
| Checkout (COD) | ✅ | Shipping address capture, order creation, cart cleared |
| Customer auth | ✅ | Register/login with JWT (24h expiry), bcrypt passwords |
| Admin dashboard | ✅ | CRUD products, brands, users; stats overview |
| AI Chatbot consultation | ✅ | Gemini API + rule-based fallback; budget-aware filtering |
| Image upload | ✅ | Multer disk storage, served via `/uploads` static route |
| Rate limiting | ✅ | Login 10/15min, register 5/15min, chat 20/min per IP |

---

## 3. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | React + TypeScript + Vite | React 19, TS ~6.0, Vite 8.3 |
| **Styling** | Tailwind CSS v4 + @tailwindcss/vite | ^4.3.4 |
| **State** | Zustand | ^5.0.16 |
| **Routing** | React Router DOM | ^7.18.5 |
| **Icons** | Lucide React | ^1.69.0 |
| **HTTP client** | native fetch (via axios imported but not used) | axios ^1.21.0 |
| **Backend** | Node.js + Express + TypeScript | Express ^4.18.2, TS ^5.3.3 |
| **ORM** | Prisma | ^5.10.0 |
| **Database** | SQLite (dev) / PostgreSQL (target prod) | — |
| **Auth** | JWT (jsonwebtoken) + bcrypt | jwt ^9.0.3, bcrypt ^6.0.0 |
| **AI** | Google Generative AI (Gemini) | @google/generative-ai ^0.24.1 |
| **File upload** | Multer | ^2.5.0 |
| **Validation** | Zod | ^3.22.4 |
| **Rate limiting** | express-rate-limit | ^8.7.5 |
| **Dev server** | ts-node-dev | ^2.0.0 |
| **Build** | tsc (backend), vite build (frontend) | — |

---

## 4. Overall Architecture

```
┌─────────────────────────────────────────────────────┐
│  Frontend (port 5173)                                │
│  React 19 + TypeScript + Vite + Tailwind CSS         │
│  Zustand state management                            │
│  Routes: /, /products, /product/:id, /cart,          │
│          /checkout, /orders, /login, /register,      │
│          /admin/*                                    │
└───────────────────┬─────────────────────────────────┘
                    │ HTTP REST API (fetch)
                    ▼
┌─────────────────────────────────────────────────────┐
│  Backend (port 3000)                                 │
│  Express + TypeScript                                │
│  Single file: src/index.ts (~434 lines)              │
│  AI module: src/ai/llmService.ts                     │
│  Prisma ORM → SQLite (backend/prisma/dev.db)         │
│  Uploads: backend/uploads/*.png                      │
└───────────────────┬─────────────────────────────────┘
                    │ Prisma queries
                    ▼
┌─────────────────────────────────────────────────────┐
│  Database (SQLite dev)                               │
│  Tables: Brand, Product, User, Cart, CartItem,       │
│          Order, OrderItem                            │
│  Seed: 193 Yonex rackets, 3 brands                   │
└─────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────┐
│  External AI: Google Gemini API                      │
│  Fallback: rule-based engine (when API key missing)  │
└─────────────────────────────────────────────────────┘
```

---

## 5. Team

| Role | Member | Responsibilities |
|------|--------|-----------------|
| Leader / Integrator | Ngô Hữu Quốc | Progress tracking, merges, report compilation |
| Data / Database | Trần Đăng Khải | ERD, schema.sql, seed data, data dictionary |
| AI Engineer | Nguyễn Đức Tú | System prompts, prompt tuning, test cases, fallback logic |
| Backend Developer | Nguyễn Doãn Hùng | REST API, Prisma schema, auth, chat endpoint, admin CRUD |
| Frontend Developer | Nguyễn Công Lân | React UI, components, routing, state, chat UI, admin UI |

---

## 6. Project Timeline

| Week | Phase | Deliverable |
|------|-------|------------|
| 1 | Analysis | Project proposal, use cases, sample questions |
| 2 | Data | ERD, schema.sql, data_dictionary.csv |
| 3 | AI Base | system_prompt_v1.md, test cases v1 |
| 4 | Integration | Backend-DB connection, API contract, data flow |
| 5 | MVP | Working app, Git repo, README |
| 6 | Testing | 34 AI test cases, test report |
| 7+ | Advanced | RAG, security hardening, deployment prep |

---

## 7. URLs

| Service | URL |
|---------|-----|
| Frontend (dev) | http://localhost:5173 |
| Backend API | http://localhost:3000/api/* |
| GitHub | https://github.com/NguCod/DO-AN-1.git |
| Demo customer | test@test.com / password |
| Demo admin | admin / ace2024 |
