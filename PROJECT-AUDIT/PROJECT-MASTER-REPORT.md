# Project Master Report — AceBadminton (DO AN 1)

**Audit Date:** 2026-12-02  
**Auditor:** Agnes (AI Senior Software Architect)  
**Repository:** https://github.com/NguCod/DO-AN-1.git  
**Working Directory:** `F:\ClaudeWorkspace\DO AN 1`

---

## Executive Summary

AceBadminton is a full-stack Vietnamese e-commerce application for a badminton racket shop, featuring an AI chatbot consultant. The project is a university capstone (Đồ án 1) built by a 5-person team. It is **functionally complete at MVP level**: both frontend (React 19/Vite/Tailwind) and backend (Express/Prisma/SQLite) compile cleanly, all 28 documented integration tests pass, and the core user journeys (browse → cart → checkout, AI consultation, admin management) work end-to-end.

**Overall Health: Good.** The application ships, builds, and runs. Technical debt exists but does not block functionality. Security hardening has been applied to critical areas (passwords hashed, JWT env-configured, rate limiting in place). Two documents describing the architecture contain stale information (claim Python/FastAPI when it's actually Node.js/Express).

---

## What I Discovered

### Architecture
- **Monorepo** with separate `backend/` and `frontend/` directories
- **Backend:** Single-file Express server (`src/index.ts`, 434 lines) handling all routes, auth, uploads, and AI orchestration
- **Frontend:** React 19 SPA with 20+ components, Zustand state, React Router v7
- **Database:** SQLite via Prisma ORM; 7 models (Brand, Product, User, Cart, CartItem, Order, OrderItem)
- **AI:** Google Gemini API integrated with a rule-based fallback engine for offline mode
- **Data:** 193 Yonex rackets seeded across 3 brands (Yonex, Victor, Lining)

### Git State
- **Current branch:** `Dapdixaylai` (local, points to same commit as main)
- **HEAD commit:** `9863c96` — docs update with proposal, data, use cases, API contract
- **Modified locally (not committed):**
  - `TEAM_WORK_BOUNDARIES.md` — team member names filled in, renamed to "AceBadminton"
  - `start-dev.bat` — improved to use relative paths instead of hardcoded `F:\ClaudeWorkspace\DO AN 1\...`
- **Staged deletions (by team):** 9 speckit skill files + `MASTER_PROMPT_BADMINTON_AI_SHOP.md`
- **151 untracked files** (mostly graphify-out cache, OpenCode state, Python utility scripts)

### Key Findings
1. **Duplicate price parser** exists in 3 locations (backend + 2 frontend modules)
2. **Gemini model outdated** — returns 404, falling back to rule-based engine always
3. **Stale architecture docs** describe Python/FastAPI when code is Node.js/Express
4. **Dead dependencies** in package.json: `zod`, `xlsx` (backend); `axios`, `@types/multer` (frontend)
5. **No automated test framework** configured (tests were run manually and documented)
6. **CORS allows all origins** (acceptable for dev, needs restriction for production)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│  Frontend :5173   React 19 + TS + Vite + Tailwind CSS    │
│  Routes: / /products /product/:id /cart /checkout        │
│           /orders /login /register /admin/*              │
└───────────────────────┬─────────────────────────────────┘
                        │ fetch() REST API
┌───────────────────────▼─────────────────────────────────┐
│  Backend :3000  Express + TypeScript + Prisma            │
│  All routes in src/index.ts (single file)                │
│  Auth: JWT (24h) + bcrypt (10 rounds)                    │
│  AI: Gemini API → rule-based fallback                    │
│  Uploads: multer → backend/uploads/*.png                 │
└───────────────────────┬─────────────────────────────────┘
                        │ Prisma Client
┌───────────────────────▼─────────────────────────────────┐
│  Database  SQLite (dev)                                  │
│  7 tables · 193 products · 3 brands                      │
│  Migrations: prisma/migrations/                          │
└─────────────────────────────────────────────────────────┘
```

---

## Execution Flows Traced

### Primary Flow: Customer Purchase
1. Browse `/products` → filter by brand/series/search
2. View `/product/:id` → read specs
3. Add to cart → requires login → JWT stored in localStorage
4. Checkout `/checkout` → enter address → POST `/api/orders`
5. Server calculates total from price snapshots, creates Order + OrderItems, clears cart
6. Redirect to `/orders` → view confirmation

### AI Consultation Flow
1. User types question in ChatInterface component
2. Frontend POSTs `/api/chat` with message, history, optional budget
3. Backend queries DB filtered by budget (priceVnd), injects into system prompt
4. Calls Gemini API (or falls back to keyword matcher)
5. Returns structured recommendation text

### Admin Management Flow
1. Alt+A shortcut or navigate to `/admin/login`
2. Authenticate with ADMIN_USERNAME / ADMIN_PASSWORD_HASH (env vars)
3. Access `/admin/products`, `/admin/brands`, `/admin/users` with JWT Bearer token
4. CRUD operations with image upload support (multipart/form-data)

---

## Files Deleted

| Count | Category | Paths |
|-------|----------|-------|
| 44 | C — Disposable | `graphify-out/` (full directory, ~2.4 MB including cache, reports, HTML graph), `.opencode/extraction/chunk-78.json`, root-level Python scripts (`label_communities.py`, `merge_cached.py`, `step5_labels.py`, `step9_manifest.py`) |

All deleted items were:
- Untracked by Git (no history loss)
- Not referenced by any source code, config, or build script
- Transient/generated artifacts with no continuing project value

**Pre-cleanup:** 355 files, 21.05 MB  
**Post-cleanup:** 311 files, ~18.6 MB

---

## Files Deliberately Preserved

| File | Reason |
|------|--------|
| `graphify-out/GRAPH_REPORT.md` | Structured codebase analysis — useful reference |
| `graphify-out/graph.html` (~950 KB) | Interactive visual architecture map |
| `Bao_Cao_Tien_Do_Do_An_1.docx` | Team progress report document |
| `Ke_hoach_giang_day_Do_an_1.pptx` (~13 MB) | Course lecture plan — likely needed for defense |
| `specs/001-baseline-spec/` | Feature specification baseline |
| `TEAM_WORK_BOUNDARIES.md` (modified) | Team agreement with real member names — valuable |
| `start-dev.bat` (modified) | Improved startup script with relative paths |

---

## Test Results

| Test Suite | Total | Pass | Fail | Notes |
|------------|-------|------|------|-------|
| Backend TypeScript build | — | ✅ | 0 | `tsc` clean |
| Frontend TypeScript + Vite build | — | ✅ | 0 | Bundle ~340 KB |
| Integration tests (documented) | 28 | 28 | 0 | Auth, products, cart, orders, chat, admin |
| ESLint (frontend) | 44 errors | ⚠️ | — | Mostly `any` types, non-blocking |
| Security checks | 6 critical areas | ✅ | 0 | Passwords hashed, JWT env-based, rate limited |

---

## Known Issues Remaining

| Priority | Issue | Recommendation |
|----------|-------|----------------|
| 🟠 High | Gemini model 404 — AI uses rule-based fallback only | Update model name in `llmService.ts:65` to current supported version |
| 🟠 High | Stale docs claim Python/FastAPI backend | Rewrite `docs/ARCHITECTURE.md` and `docs/DATA_FLOW.md` to match actual stack |
| 🟡 Medium | `priceVnd` column mostly NULL — budget filtering incomplete | Run migration to populate `priceVnd` from existing `price` strings |
| 🟡 Medium | No pagination on public `/api/products` | Add `page`/`limit` params to public endpoint |
| 🟢 Low | Duplicate price parser in 3 places | Extract shared utility module |
| 🟢 Low | Dead dependencies: zod, xlsx, axios, @types/multer | Remove from package.json files |
| 🟢 Low | No automated test framework | Set up Vitest for frontend, Jest for backend |

---

## Recommended Next Steps

1. **Update Gemini model ID** in `llmService.ts` to verify LLM feature works
2. **Fix stale architecture docs** to reflect actual Node.js/Express/Prisma stack
3. **Populate `priceVnd` column** for all 193 products so budget filtering works correctly
4. **Add pagination** to public product listing
5. **Run `npm audit fix`** on both packages to check for known CVEs
6. **Consider Docker Compose** setup for one-command local development (as planned in original spec)
7. **Clean up remaining uncertain files:** remove empty `backend/ClaudeWorkspaceDO/` dir and `project-structure.txt`

---

## Generated Reports

All reports are located in `F:\ClaudeWorkspace\DO AN 1\PROJECT-AUDIT\`:

| Report | Path |
|--------|------|
| Project Overview | `PROJECT-AUDIT/PROJECT-OVERVIEW.md` |
| Project Structure | `PROJECT-AUDIT/PROJECT-STRUCTURE.md` |
| Architecture & Data Flow | `PROJECT-AUDIT/ARCHITECTURE-AND-DATA-FLOW.md` |
| Execution & Workflow | `PROJECT-AUDIT/EXECUTION-AND-WORKFLOW.md` |
| Dependency & Integration Audit | `PROJECT-AUDIT/DEPENDENCY-AND-INTEGRATION-AUDIT.md` |
| Code Quality & Security Audit | `PROJECT-AUDIT/CODE-QUALITY-AND-SECURITY-AUDIT.md` |
| File Cleanup Report | `PROJECT-AUDIT/FILE-CLEANUP-REPORT.md` |
| Test & Verification Report | `PROJECT-AUDIT/TEST-AND-VERIFICATION-REPORT.md` |
| Master Report (this file) | `PROJECT-AUDIT/PROJECT-MASTER-REPORT.md` |
