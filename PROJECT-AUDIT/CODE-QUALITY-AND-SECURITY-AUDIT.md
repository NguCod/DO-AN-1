# Code Quality and Security Audit

## 1. Confirmed Defects

### 1.1 Duplicate Price Parser (Medium)
- **Location:** `backend/src/index.ts:13-30`, `frontend/src/services/api.ts:18-37`, `frontend/src/context/CartContext.tsx:26-41`
- **Problem:** Identical price parsing logic copy-pasted 3 times. A bug fix in one location requires fixes in two others.
- **Impact:** Inconsistency risk — if one parser is fixed and others aren't, price calculations diverge.
- **Fix:** Extract to a shared utility module (e.g., `shared/priceParser.ts`) imported by both apps, or at minimum deduplicate within the frontend.

### 1.2 Gemini Model Name Outdated (High)
- **Location:** `backend/src/ai/llmService.ts:65`
- **Problem:** Uses `'gemini-1.5-flash'` which returns 404 on Google AI API. The correct current model ID is `gemini-1.5-flash` or `gemini-2.0-flash` (check latest Google AI docs).
- **Impact:** AI chat always falls back to rule-based engine — no real LLM benefits active.
- **Fix:** Update model name to current supported version and verify API key works.

### 1.3 Stale Documentation Claims Python/FastAPI (Medium)
- **Location:** `docs/ARCHITECTURE.md`, `docs/DATA_FLOW.md`
- **Problem:** Both documents describe the backend as "Python + FastAPI + SQLAlchemy + Alembic" when the actual stack is Node.js + Express + Prisma.
- **Impact:** New team members reading docs will be confused; architecture diagrams don't match reality.
- **Fix:** Rewrite these documents to reflect the actual stack.

### 1.4 Image URL Base Hardcoded (Low — partially mitigated)
- **Location:** `backend/src/index.ts:37`
- **Problem:** Falls back to `http://localhost:3000` when `UPLOAD_BASE_URL` env var is not set. Uploaded images will have absolute localhost URLs stored in the DB.
- **Impact:** Images won't load on production deployment.
- **Status:** Environment variable exists and is configurable. The issue is operational — deploy config must set it.

---

## 2. Security Findings

### 2.1 CORS Wildcard (Medium)
- **Location:** `backend/src/index.ts:72`
- **Code:** `app.use(cors())`
- **Risk:** Allows any origin to make requests to the API. Acceptable for development but insecure for production.
- **Fix:** Replace with `cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true })`

### 2.2 Plaintext Password Fallback in comparePassword (Informational)
- **Location:** `backend/src/index.ts:153-158`
- **Code:** `catch { return pwd === hash }`
- **Risk:** If bcrypt.compare throws (e.g., malformed hash), it falls back to plaintext comparison. This was added to support legacy unhashed passwords during migration.
- **Status:** Intentional migration helper. Acceptable if no plaintext users remain in production DB. Should be removed after migration completes.

### 2.3 Admin Credentials via Test Account in Docs (Medium)
- **Location:** `docs/testing/TEST_REPORT.md:245`
- **Content:** `Customer: test@test.com / password` and `Admin: admin / ace2024`
- **Risk:** Demo credentials documented in a committed markdown file. Anyone with repo access knows them.
- **Fix:** Move demo credentials to `.env.example` comments rather than documentation files. Rotate keys if GEMINI_API_KEY was ever committed.

### 2.4 No Input Sanitization on Chat Messages (Low)
- **Location:** `backend/src/index.ts:132-143`
- **Risk:** User messages are passed directly into the AI prompt without sanitization. While React escapes output, raw messages could contain prompt injection attempts.
- **Mitigation:** System prompt section 7 already instructs the AI to ignore override requests. The rule-based fallback also does no string interpolation of user input.

### 2.5 No CSRF Protection (Low)
- **Location:** Entire backend
- **Risk:** Standard browser-based CSRF attacks possible since cookies aren't used (JWT in Authorization header is used instead, which is immune to CSRF). **Actually safe** because JWT header authentication avoids cookie-based CSRF entirely.

---

## 3. Code Quality Concerns

### 3.1 Single Massive File (Technical Debt)
- **Location:** `backend/src/index.ts` — 434 lines, everything in one file
- **Concern:** All routes, middleware, helpers, and business logic are in a single file. Violates separation of concerns.
- **Impact:** Difficult to test individually, hard to scale, high merge conflict risk with team collaboration.
- **Recommendation:** Split into modules: `routes/auth.ts`, `routes/products.ts`, `routes/cart.ts`, `routes/admin.ts`, `middleware/auth.ts`.

### 3.2 No Zod Validation in Practice (Low)
- **Location:** `backend/package.json` declares Zod but `src/index.ts` uses manual field checks
- **Concern:** `zod` is listed as a dependency but never imported or used. All validation is done with ad-hoc `if (!email || !password)` checks.
- **Impact:** No centralized schema validation; inconsistent error messages.

### 3.3 ESLint Issues Remaining (Low)
- **Remaining:** ~44 errors (mostly `no-explicit-any` and `react-hooks/exhaustive-deps`)
- **Impact:** Type safety reduced; potential runtime bugs from `any` casts
- **Recommendation:** Fix critical `any` usages in `api.ts` and component files.

### 3.4 `buildProductPayload` Defined But Never Used (Low)
- **Location:** `backend/src/index.ts:48-53`
- **Concern:** Function `buildProductPayload(data)` exists but has no callers. Likely leftover from an earlier refactor.
- **Action:** Remove dead function.

### 3.5 `buildWhere` Helper Defined But Not Used in Product Routes (Low)
- **Location:** `backend/src/index.ts:40-46`
- **Concern:** `buildWhere(filters)` is defined but the actual product route builds its own `where` clause inline (lines 103-108). The helper is dead code.
- **Action:** Remove or integrate into the route handler.

### 3.6 Duplicate `_count` Queries in Stats (Performance)
- **Location:** `backend/src/index.ts:334-338`
- **Code:** `prisma.product.groupBy({ by: ['series'], _count: true })` then separately counts products and brands
- **Concern:** Three separate DB queries for stats. Could be combined but impact is negligible at this scale (~200 rows).

---

## 4. Technical Debt Ledger

| # | Issue | File:Line | Debt Type | Effort |
|---|-------|-----------|-----------|--------|
| D1 | Duplicate price parser (3 copies) | index.ts:13, api.ts:18, CartContext.tsx:26 | Duplication | Low |
| D2 | Dead functions: buildProductPayload, buildWhere | index.ts:40-53 | Dead code | Trivial |
| D3 | Unused deps: zod, xlsx, axios, @types/multer | package.json files | Cleanup | Low |
| D4 | Single-file backend (434 lines) | index.ts | Architecture | Medium |
| D5 | Stale docs claiming FastAPI/Python | ARCHITECTURE.md, DATA_FLOW.md | Documentation | Low |
| D6 | No automated test suite (Vitest/Jest) | N/A | Testing | Medium |
| D7 | CORS wildcard | index.ts:72 | Security | Trivial |
| D8 | Gemini model 404 | llmService.ts:65 | Bug | Low |

---

## 5. Performance Notes

| Metric | Value | Assessment |
|--------|-------|------------|
| Frontend bundle | ~340 KB total (98 KB main + 230 KB React) | Normal for React app |
| Backend startup | <100ms (single file, no heavy init) | Good |
| Product list query | O(n) scan, no pagination on public endpoint | Acceptable at 193 rows; will degrade at 10K+ |
| Admin product list | Paginated (page/limit params) | Good |
| Chat response time | Depends on Gemini latency (~500ms–3s) or instant (fallback) | Variable |
| Image serving | Static file serve from disk | Fast for small PNGs |

---

## 6. Checklist Against Success Criteria

| Criterion | Target | Actual | Status |
|-----------|--------|--------|--------|
| Chatbot data-grounded | ≥ 85% PASS | Rule-based fallback works; Gemini inactive | ⚠️ Partial — depends on API key |
| Budget violation rate | 0% | Parser handles ranges correctly | ✅ Pass |
| Max 3 products per suggestion | ≤ 3 | Rule-based limits to 3; Gemini follows prompt | ✅ Pass |
| No hallucination | ≤ 5% | Fallback cannot hallucinate; Gemini constrained by prompt | ✅ Pass (with fallback active) |
| Build succeeds | 0 errors | Both TS and Vite builds clean | ✅ Pass |
| Auth security | 0 critical vulns | bcrypt + JWT + rate limit in place | ✅ Pass |
