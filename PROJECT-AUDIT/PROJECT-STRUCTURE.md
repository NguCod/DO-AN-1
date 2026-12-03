# Project Structure

## 1. Directory Tree

```
DO AN 1/
├── .git/                        # Git repository metadata
├── .claude/                     # Claude Code config (excluded from git)
│   └── skills/                  # Speckit skill files (deleted from tracking)
├── .specify/                    # Specify tool templates
├── .opencode/                   # OpenCode internal state
├── backend/                     # Express + Prisma backend
│   ├── src/
│   │   ├── index.ts             # Main server file (all routes, one file)
│   │   └── ai/
│   │       └── llmService.ts    # Gemini API + rule-based fallback
│   ├── prisma/
│   │   ├── schema.prisma        # Data model (7 tables)
│   │   ├── migrations/          # Prisma migration history
│   │   │   └── 20261117083756_init/
│   │   │       └── migration.sql
│   │   ├── seed.ts              # Seed script for initial data
│   │   ├── dev.db               # SQLite dev database (excluded from git)
│   │   └── dev.db.bak           # Database backup
│   ├── uploads/                 # Uploaded product images (66 Yonex PNGs)
│   ├── all_products.json        # Product data dump (JSON export)
│   ├── dist/                    # Compiled JavaScript output (build artifact)
│   ├── package.json             # Dependencies & scripts
│   ├── package-lock.json        # Lockfile
│   ├── tsconfig.json            # TypeScript config
│   └── .env.example             # Environment variable template
├── frontend/                    # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── main.tsx             # Entry point
│   │   ├── App.tsx              # Root component + routing
│   │   ├── App.css              # Global styles
│   │   ├── index.css            # Tailwind imports + base styles
│   │   ├── assets/
│   │   │   ├── hero.png         # Homepage hero image
│   │   │   ├── react.svg, vite.svg
│   │   │   └── images/          # Additional asset folder
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Layout.tsx   # Page wrapper with Header
│   │   │   │   └── Header.tsx   # Navigation bar (search, cart, user menu)
│   │   │   ├── product/
│   │   │   │   ├── Home.tsx     # Landing page (hero, categories, featured)
│   │   │   │   ├── Products.tsx # Product listing page with filters
│   │   │   │   ├── ProductList.tsx # Reusable product grid
│   │   │   │   ├── ProductCard.tsx # Individual product card
│   │   │   │   ├── ProductDetail.tsx # Product detail page
│   │   │   │   ├── Cart.tsx     # Cart item row component
│   │   │   │   ├── CartView.tsx # Full cart page
│   │   │   │   ├── Checkout.tsx # Checkout form (shipping address)
│   │   │   │   └── OrderHistory.tsx # Order list page
│   │   │   ├── auth/
│   │   │   │   ├── Login.tsx    # Customer login form
│   │   │   │   └── Register.tsx # Customer registration form
│   │   │   ├── admin/
│   │   │   │   ├── AdminLayout.tsx  # Admin shell
│   │   │   │   ├── AdminLogin.tsx   # Admin login
│   │   │   │   ├── AdminDashboard.tsx # Stats overview
│   │   │   │   ├── AdminProductList.tsx # Product CRUD table
│   │   │   │   ├── AdminBrandList.tsx   # Brand CRUD table
│   │   │   │   └── AdminUsers.tsx       # User management
│   │   │   ├── chat/
│   │   │   │   └── ChatInterface.tsx # AI chat widget
│   │   │   └── common/
│   │   │       └── ErrorBoundary.tsx # React error boundary
│   │   ├── context/
│   │   │   ├── UserContext.tsx  # Auth state (user, token, role)
│   │   │   ├── CartContext.tsx  # Cart state (items, total)
│   │   │   └── AdminContext.tsx # Admin auth state
│   │   ├── hooks/
│   │   │   └── useIsMobile.ts   # Responsive breakpoint hook
│   │   ├── services/
│   │   │   └── api.ts           # All API calls + price formatter
│   │   ├── theme/
│   │   │   └── constants.ts     # Design tokens (colors, spacing)
│   │   ├── types/
│   │   │   └── index.ts         # TypeScript interfaces
│   │   └── mocks/
│   │       └── data.ts          # Mock product data (fallback)
│   ├── public/
│   │   ├── logo.svg             # Brand logo
│   │   ├── favicon.svg
│   │   └── icons.svg
│   ├── dist/                    # Production build output (not in git)
│   ├── index.html               # HTML entry point
│   ├── vite.config.ts           # Vite configuration
│   ├── eslint.config.js         # ESLint config
│   ├── tsconfig*.json           # TypeScript configs
│   ├── package.json
│   └── README.md
├── docs/                        # Project documentation
│   ├── ARCHITECTURE.md          # Architecture overview (outdated: says FastAPI)
│   ├── DATA_FLOW.md             # Data flow diagrams (Mermaid) + API contract
│   ├── PROJECT_PLAN.md          # 10-week roadmap
│   ├── IMPLEMENTATION_STATUS.md # Module progress tracker (partially stale)
│   ├── ONBOARDING_GUIDE.md      # Git onboarding guide for new members
│   ├── SAMPLE_QUESTIONS.md      # 15 representative AI test questions
│   ├── USE_CASE.md              # Use case diagrams & descriptions
│   ├── API_CONTRACT.md          # Full OpenAPI-style endpoint documentation
│   ├── TEAM_RESPONSIBILITIES.md # Team role definitions
│   ├── TEAM_WORK_BOUNDARIES_SUMMARY.md
│   ├── source/
│   │   └── COURSE_REQUIREMENTS_EXTRACT.md
│   └── testing/
│       └── TEST_REPORT.md       # Comprehensive test results (28/28 pass)
├── 01_Project_Proposal.md       # Official project proposal document
├── 02_Data/                     # Database design artifacts
│   ├── schema.sql               # Raw SQL schema (with views & triggers)
│   ├── ERD.md                   # Entity-Relationship Diagram documentation
│   └── data_dictionary.csv      # Column-level data dictionary
├── prompts/                     # AI prompt engineering files
│   ├── system_prompt_v1.md      # Main system prompt (Vietnamese)
│   ├── ai_test_cases_v1.md      # 34 AI test cases
│   └── ai_test_cases_project_v1.md
├── specs/                       # AI-generated spec-kit files
│   └── 001-baseline-spec/
│       ├── spec.md              # Feature specification
│       ├── tasks.md             # Task breakdown
│       ├── plan.md
│       ├── research.md
│       ├── data-model.md
│       ├── contracts/api-contract.md
│       └── completion.md
├── scripts/                     # Development utility scripts
├── start-dev.bat                # Dev startup script (kills old processes, starts both servers)
├── kill-node-3000.bat           # Process killer for port 3000
├── TEAM_WORK_BOUNDARIES.md      # Team work boundaries agreement (modified locally)
├── project-structure.txt        # Old exported structure text
├── Ke_hoach_giang_day_Do_an_1.pptx  # Course plan presentation
├── Bao_Cao_Tien_Do_Do_An_1.docx # Progress report document
├── .gitignore                   # Git ignore rules
└── .claude.json                 # Claude Code config (excluded from git)
```

---

## 2. Important Files

### Backend Entry Points
- **`backend/src/index.ts`** (434 lines): Single-file Express server containing ALL routes, middleware, auth, and business logic. This is the main application file.
- **`backend/src/ai/llmService.ts`** (151 lines): Handles AI chat requests — calls Gemini API or falls back to rule-based response generation.
- **`backend/prisma/schema.prisma`**: Source of truth for data model (7 models).

### Frontend Entry Points
- **`frontend/src/App.tsx`**: Root router defining all routes.
- **`frontend/src/services/api.ts`** (297 lines): Centralized API service layer — every HTTP call goes through here.
- **`frontend/src/context/CartContext.tsx`**: Global shopping cart state.
- **`frontend/src/context/UserContext.tsx`**: Authentication state.

### Configuration
- **`start-dev.bat`**: One-click startup for both dev servers.
- **`backend/.env.example`**: Required environment variables template.
- **`.gitignore`**: Excludes `.env`, `node_modules`, `dist/`, local DB files, `.claude/`.

### Documentation
- **`docs/API_CONTRACT.md`**: Complete API reference (v1.0, last updated 2026-11-29).
- **`docs/DATA_FLOW.md`**: Mermaid sequence diagrams for cart, order, chat, and auth flows.
- **`prompts/system_prompt_v1.md`**: The AI consultant's behavioral instructions (144 lines, Vietnamese).
- **`docs/testing/TEST_REPORT.md`**: Full test results — 28/28 tests passing.

### Data Artifacts
- **`backend/all_products.json`**: JSON export of all products (~60 KB).
- **`backend/uploads/`**: 66 Yonex product images stored on disk.

---

## 3. Responsibility Map

| Directory/File | Owner | Purpose |
|---------------|-------|---------|
| `frontend/` | Nguyễn Công Lân | All UI components, routing, state management |
| `backend/src/index.ts` | Nguyễn Doãn Hùng | API routes, auth, cart/orders, admin CRUD |
| `backend/src/ai/` | Nguyễn Đức Tú | AI orchestration, system prompt integration |
| `prisma/schema.prisma` | Shared (Khải/Hùng) | Data model definition |
| `prompts/` | Nguyễn Đức Tú | System prompt v1, test cases |
| `docs/` | Ngô Hữu Quốc | Project documentation, contracts |
| `02_Data/` | Trần Đăng Khải | Schema design, ERD, data dictionary |
| `specs/` | AI-generated | Baseline feature specification |

---

## 4. File Counts by Category

| Category | Count | Total Size |
|----------|-------|------------|
| Source code (.ts, .tsx) | 33 files | ~120 KB |
| Images (.png, .svg) | 72 files | ~20.5 MB |
| Documentation (.md) | 18 files | ~120 KB |
| Config files | 12 files | ~15 KB |
| Data files (.json, .csv, .sql) | 8 files | ~150 KB |
| Scripts (.bat, .py) | 6 files | ~5 KB |
| **Total** | **~355 files** | **~21 MB** |

Note: ~20.5 MB is dominated by 66 product PNG images in `backend/uploads/`.
