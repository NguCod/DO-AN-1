# Dependency and Integration Audit

## 1. Backend Dependencies

### Production Dependencies (`backend/package.json`)

| Package | Version | Purpose | Risk |
|---------|---------|---------|------|
| express | ^4.18.2 | Web framework | Low — stable, widely used |
| @prisma/client | ^5.10.0 | ORM for database access | Low — type-safe, well-maintained |
| prisma | ^5.10.0 | CLI for migrations + seeding | Low |
| jsonwebtoken | ^9.0.3 | JWT token generation/verification | Low — standard auth library |
| bcrypt | ^6.0.0 | Password hashing (10 salt rounds) | Low |
| cors | ^2.8.5 | Cross-origin resource sharing | Low — allows all origins currently |
| express-rate-limit | ^8.7.5 | Rate limiting | Low |
| multer | ^2.5.0 | Multipart form data (image upload) | Medium — accepts any image type up to 5MB |
| zod | ^3.22.4 | Schema validation (declared but not actively used in routes) | Low |
| xlsx | ^0.18.5 | Excel file parsing (imported? check usage) | Low |
| @google/generative-ai | ^0.24.1 | Gemini API client | Medium — key must be secured in .env |

**Dev Dependencies:** typescript, ts-node-dev, @types/* packages.

### Unused Imports Check
```
zod: declared in package.json but NOT imported or used in src/index.ts
xlsx: declared in package.json but NOT imported or used in source code
@types/bcrypt, @types/express-rate-limit, @types/jsonwebtoken: type definitions only
```
**Recommendation:** Remove `zod` and `xlsx` from dependencies if truly unused, or add usage. This reduces attack surface and bundle size.

---

## 2. Frontend Dependencies

| Package | Version | Purpose | Risk |
|---------|---------|---------|------|
| react | ^19.3.1 | UI library | Low |
| react-dom | ^19.3.1 | React DOM renderer | Low |
| react-router-dom | ^7.18.5 | Client-side routing | Low |
| zustand | ^5.0.16 | State management | Low |
| tailwindcss | ^4.3.4 | Utility-first CSS | Low |
| @tailwindcss/vite | ^4.3.4 | Tailwind Vite plugin | Low |
| lucide-react | ^1.69.0 | Icon library | Low |
| axios | ^1.21.0 | HTTP client (**not used** — native fetch is used everywhere) | Medium — dead dependency |
| @types/multer | ^2.3.0 | TypeScript types for multer (**should not be in frontend**) | High — unnecessary server dependency type |

**Dead frontend dependency:** `axios` is imported nowhere in the codebase. Native `fetch()` is used throughout `api.ts`.

**Misplaced dependency:** `multer` and `@types/multer` are server-side packages that should not be in the frontend's `package.json`. They only provide type definitions but pollute the dependency tree.

---

## 3. External Service Integrations

| Service | Usage | Failure Mode | Fallback |
|---------|-------|-------------|----------|
| Google Gemini API | AI chatbot responses | Network error, quota exceeded, model 404 | Rule-based keyword matcher in `generateRuleBasedResponse()` |
| None (no payment gateway) | COD checkout only | N/A | N/A |
| None (no email service) | No password reset | N/A | N/A |
| None (no CDN) | Static images from local uploads | Disk full, path mismatch | Hardcoded localhost URLs |

---

## 4. Database

| Aspect | Current | Recommended |
|--------|---------|-------------|
| Provider | SQLite (dev) | PostgreSQL (prod) |
| ORM | Prisma 5.10 | Keep current; ensure `provider = "postgresql"` in schema for prod |
| Migration tool | Prisma migrate | Alembic mentioned in docs but not used — docs are stale |
| Seed data | 193 Yonex rackets, 3 brands | Sufficient for demo |
| Backup | Manual `.bak` file | Automated snapshots |
| Connection pooling | Not configured (SQLite is file-based) | Required for PostgreSQL production |

**Note:** The project documentation (`docs/ARCHITECTURE.md`, `docs/DATA_FLOW.md`) incorrectly states the backend uses **Python FastAPI with SQLAlchemy and Alembic**. The actual implementation is **Node.js Express with Prisma**. This discrepancy should be corrected.

---

## 5. Runtime Requirements

| Requirement | Value |
|-------------|-------|
| Node.js | 18+ LTS recommended |
| Memory | ~256 MB minimum (128 MB for each server) |
| Disk | ~22 MB (excluding node_modules) |
| Ports | 3000 (backend), 5173 (frontend) |
| Environment | `.env` required for production; dev works without it |
| Python | Only needed for graphify-out scripts (analysis tools, not app) |

---

## 6. Dependency Security Summary

| Issue | Severity | Location | Status |
|-------|----------|----------|--------|
| `cors` allows all origins | 🟡 Medium | `src/index.ts:72` | Works for dev; restrict in production |
| `multer` has no file extension whitelist beyond MIME | 🟡 Medium | `src/index.ts:66-69` | Should also reject non-image extensions |
| `xlsx` and `zod` declared but unused | 🟢 Low | `backend/package.json` | Dead weight, could be removed |
| `axios` in frontend but never imported | 🟢 Low | `frontend/package.json` | Can be safely removed |
| `@types/multer` in frontend | 🟢 Low | `frontend/package.json` | Wrong layer; should be backend-only |
| No dependency audit script | 🟢 Low | Missing in both package.json | Add `npm audit` to CI workflow |
