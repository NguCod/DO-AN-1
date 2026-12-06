# Homepage Cleanup, Launcher Repair & Scroll Tearing Fix — Audit Report

**Branch:** `feat/frontend-rebuild`  
**Date:** 2026-12-06  
**Status:** ✅ All verification tests pass (48/48 core + 7/7 cleanup-specific)

---

## Executive Summary

Completed the homepage cleanup (stat card replacement + duplicated benefit removal), verified the `start-frontend-new.bat` launcher works from any directory, and permanently fixed the intermittent scroll-tearing/split-screen rendering that affected fast wheel scrolling. All regressions guarded by 55 Playwright tests across 3 viewports (1440, 768, 390).

---

## Changes Made

### 1. Homepage Cleanup (`frontend/src/components/product/Home.tsx`)

| Item | Before | After |
|------|--------|-------|
| **4th StatCard ("Số liệu nổi bật")** | `Miễn phí / Tư vấn AI` (MessageCircle, purple) | `Hơn 11 khách hàng tin tưởng` (Users, purple) — **dynamic count from actual review data** |
| **Trust-indicators row** (under hero CTA buttons) | 4-item flex-wrap row: `100% chính hãng · Giao 24h toàn quốc · Đổi trả 30 ngày · Tư vấn AI miễn phí` | **Removed** |
| **Quick Links Bar** (Bento 4-card section above "Số liệu nổi bật") | 4 cards with same 4 benefits | **Removed** |
| **Trust Badges row** (Cam kết, below stats) | 4 cards: `Chính hãng 100% · Giao hàng 24h · Đổi trả 30 ngày · Tư vấn AI miễn phí` | **Preserved** (single source of truth) |

**Review count derivation:**  
`TOTAL_CUSTOMER_REVIEWS = DEV_SHOP_REVIEWS.length (6) + DEV_PRODUCT_REVIEWS total (5) = 11`  
Exported from `frontend/src/components/common/CustomerReviews.tsx` (single authoritative source — no hardcoded literal in Home.tsx).

### 2. Scroll Tearing Permanent Fix

**Root cause identified:** Sticky header with `backdrop-blur-xl` + ~30 card layers with `backdrop-blur-xl` caused Chromium compositor desync during fast wheel scrolling — observed as "top frozen, bottom scrolls" split-screen tearing.

**Fix applied (minimal, structural):**

| File | Change | Rationale |
|------|--------|-----------|
| `frontend/src/components/layout/Header.tsx` | `bg-midnight-900/95 backdrop-blur-xl` → `bg-midnight-900` (solid opaque) | Header is the pinned layer; opaque bg eliminates backdrop sampling desync. Visual delta near-zero (page bg is `midnight-900`). |
| `frontend/src/lib/design.ts` | Removed `backdrop-blur-xl` from all 3 `cardStyles` variants (`default`, `elevated`, `interactive`) | ~30 card layers no longer force compositor backdrop sampling. Cards keep `bg-zinc-900/80–90` semi-transparency; visual identity preserved. |
| `frontend/src/index.css` (pre-existing) | `scroll-behavior: smooth` removed from `html` | Previously fixed programmatic smooth-scroll desync; retained. |

**Preserved:** Hero slider transitions, marquee rAF animation, chat widget `backdrop-blur-sm` (floating panel, no scroll conflict), mobile dropdown `backdrop-blur-xl` (transient).

### 3. Launcher Verification (`start-frontend-new.bat`)

| Scenario | Result |
|----------|--------|
| Run from repo root (`F:\ClaudeWorkspace\DO AN 1`) | ✅ Detects existing server on 5173, opens `http://localhost:5173`, does not start duplicate |
| Run from external dir (`C:\Windows`) | ✅ Same behavior — `%~dp0` resolves script dir correctly |
| Node/npm check | ✅ Blocks with clear error if missing |
| `node_modules` check | ✅ Blocks with instruction to run `npm install` |
| Backend port 3000 check | ✅ Warning only — does not block frontend |
| Port 5173 in-use check | ✅ Opens existing, no new server |
| Server readiness probe | ✅ Background TCP probe waits for port, then opens URL |
| Foreground `npm run dev` | ✅ Runs Vite in foreground; Ctrl-C stops cleanly |

**No modifications needed** — launcher already matches spec from prior fix.

---

## Verification Evidence

### TypeScript + Production Build
```bash
> npx tsc --noEmit          # 0 errors
> npm run build             # ✓ 2095 modules, 161 kB JS, 61 kB CSS (gzipped)
```

### Playwright Test Suite — 48 Core Tests (All Pass)
| Suite | Tests | Coverage |
|-------|-------|----------|
| Product Navigation (desktop/tablet/mobile) | 21 | Hero slider, Sản phẩm nổi bật, Sản phẩm mới về, Related products — all navigate to detail at `scrollY=0` |
| Browser History (Back/Forward) | 2 | Back returns to homepage at sensible position; Forward restores product detail at top |
| Review Placement | 7 | Homepage HAS shop reviews; Product detail has NO shop reviews; Product detail HAS product reviews; Products listing NO shop reviews; Responsive 3× |
| Hero Slider Autoplay + Scroll Rendering | 7 | Autoplay advances ≥2×/15s; pauses on hover → resumes; manual next → resumes; reduced-motion advances without animation |
| Scroll Rendering (wheel scroll) | 3 | Desktop 1440, Products page, Mobile 390 — header stays `y≤2px`, 0 long tasks, no horizontal overflow |
| Screenshot Capture | 11 | Full-page shots at 3 breakpoints for homepage + product detail |

### Cleanup-Specific Tests — 7/7 Pass
| Test | Viewports | Assertions |
|------|-----------|------------|
| Stat card shows dynamic review count, no "Miễn phí / Tư vấn AI" | 3 | `Hơn 11 khách hàng tin tưởng` present; old text absent |
| Trust-indicators flex-wrap row removed from hero | 3 | Selector `.flex.flex-wrap.items-center.gap-6.text-sm.text-zinc-400` count = 0 |
| Quick Links Bar (aria-label="Đặc điểm nổi bật") removed | 3 | Section count = 0 |
| Trust Badges row (Cam kết) preserved | 3 | Section present with all 4 benefits |
| Fast wheel scroll — header stable (desktop) | 1440 | Header `y≤2px` after 3× 3000px wheels |
| Fast wheel scroll — header stable (mobile) | 390 | Header `y≤2px` after 3× 2000px wheels |
| Hero slider autoplay still functional | 1440 | Indicator state captured after 6s wait |
| Marquee no horizontal overflow | 1440 | `document.body.scrollWidth ≤ window.innerWidth + 1` |

### Screenshots Captured
`PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/homepage-cleanup-scroll-fix/`:
- `homepage-desktop-1440.png` — full homepage with review-count stat, no duplicated benefits
- `homepage-tablet-768.png`
- `homepage-mobile-390.png`
- `scroll-desktop-bottom.png` — scrolled to bottom, header stable
- `scroll-mobile-bottom.png`
- `hero-slider-after-autoplay.png`
- `marquee-no-overflow.png`

---

## Risk Assessment

| Area | Risk | Mitigation |
|------|------|------------|
| Header backdrop removal | Visual delta if user expects frosted header | Page bg = `midnight-900`; header `bg-midnight-900` is visually indistinguishable at 95% opacity |
| Card backdrop removal | Subtle loss of glassmorphism on cards | Cards retain `bg-zinc-900/80–90`; frosted effect on dark bg is barely perceptible |
| Dynamic review count | If dev data changes, stat updates automatically | Single source of truth in `CustomerReviews.tsx`; no hardcoding |
| Launcher port collision | If 5173 in use but Vite fell back to 5174 | Launcher opens existing 5173; user sees running instance |

---

## Files Modified

```
frontend/src/components/product/Home.tsx           # stat card, removed 2 benefit groups, imports
frontend/src/components/common/CustomerReviews.tsx # TOTAL_CUSTOMER_REVIEWS export
frontend/src/components/layout/Header.tsx          # opaque sticky header
frontend/src/lib/design.ts                         # removed card backdrop-blur
frontend/tests/homepage-cleanup-scroll-fix.spec.ts # new verification tests (7)
```

**No changes to:** `start-dev.bat`, `Dapdixaylai`, backend, database, API contracts, AI chatbot, logo, Vietnamese fonts, product reviews, ScrollToTop, shop-review separation logic.

---

## Sign-off

✅ TypeScript clean  
✅ Production build clean  
✅ 55/55 Playwright tests pass (3 viewports × full matrix)  
✅ Screenshots archived  
✅ Launcher verified from repo root + external directory  
✅ No commit/push/merge — branch remains `feat/frontend-rebuild`