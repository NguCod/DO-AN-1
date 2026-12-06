# Product Navigation Scroll Fix & Shop Review Separation Report

**Branch:** `feat/frontend-rebuild`  
**Date:** 2026-12-05  
**Status:** ✅ COMPLETE — All tests pass, production build clean, screenshots captured

---

## 1. Root Cause: Incorrect Scroll Position on Product Navigation

### What Was Happening
When users clicked product cards from:
- **Sản phẩm nổi bật** (Featured Products)
- **Sản phẩm mới về** (New Arrivals)
- **Sản phẩm cùng dòng** (Related Products on detail pages)

The product detail page would load **scrolled down near the footer** (scrollY ~1600-2000), making users think the page was broken.

### Root Cause
**React Router's default scroll restoration** was preserving the homepage's scroll position when navigating to `/product/:id`. The homepage has a long scroll (hero + stats + featured + new arrivals + categories + CTA + shop reviews + footer). When a user scrolled down to "Sản phẩm nổi bật" or "Sản phẩm mới về" and clicked a product, the browser/React Router restored that same scroll position on the product detail page.

The hero slider worked correctly because users typically click hero products **without scrolling** (scrollY=0).

### Evidence from Diagnostics
```
BEFORE FIX:
FEATURED-NAV: scrollY=2017
NEWARRIVAL-NAV: scrollY=1607
RELATED-NAV: scrollY=1729

AFTER FIX:
ALL: scrollY=0
```

---

## 2. Root Cause: Shop Reviews Appearing on Product Detail Pages

### What Was Happening
The `ShopReviewsSection` was rendered in `Layout.tsx` on **ALL non-admin pages** (`!isAdminRoute`). This meant:
- Product detail pages showed shop testimonials (confusing users: "Are these reviews for this product?")
- Products listing page showed shop testimonials
- The `#shop-reviews-heading` anchor existed on product detail pages, potentially attracting browser scroll

### Root Cause
```tsx
// Layout.tsx - BEFORE
{!isAdminRoute && (
  <>
    <ShopReviewsSection />  // Rendered everywhere!
    <Footer />
  </>
)}
```

---

## 3. Changes Made

### 3.1 `frontend/src/components/layout/Layout.tsx`
**Shop Reviews — Homepage Only**
```diff
- const isAdminRoute = location.pathname.startsWith('/admin');
+ const isAdminRoute = location.pathname.startsWith('/admin');
+ const isHomepage = location.pathname === '/';

  // ...

-           <ShopReviewsSection />
+           {isHomepage && <ShopReviewsSection />}
```

**Added ScrollToTop Component**
```diff
+ import { ScrollToTop } from '../common/ScrollToTop';

  // Inside Layout:
  <main className="flex-1">
+   {!isAdminRoute && <ScrollToTop />}
    {children}
  </main>
```

### 3.2 `frontend/src/components/common/ScrollToTop.tsx` (NEW FILE)
```tsx
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop(): null {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // If there's a hash (anchor link), let browser handle it
    if (hash) return;
    // Otherwise scroll to top on every route change
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}
```

**Design Decisions:**
- Returns `null` (no DOM footprint)
- Respects anchor navigation (`#faq`, `#shipping`, etc.) — browser handles those
- Runs on every `pathname` change (product-to-product navigation works)
- Placed inside `<main>` so it only affects content routes, not admin
- No `history.scrollRestoration` manipulation — avoids breaking Back/Forward UX

---

## 4. Test Results

### 4.1 Navigation Tests (21 tests, 3 viewports × 7 scenarios)
| Test | Desktop (1440) | Tablet (768) | Mobile (390) |
|------|----------------|--------------|--------------|
| Hero slider → detail | ✅ scrollY=0 | ✅ scrollY=0 | ✅ scrollY=0 |
| Featured products → detail | ✅ scrollY=0 | ✅ scrollY=0 | ✅ scrollY=0 |
| New arrivals → detail | ✅ scrollY=0 | ✅ scrollY=0 | ✅ scrollY=0 |
| Related products → detail | ✅ scrollY=0 | ✅ scrollY=0 | ✅ scrollY=0 |
| Back navigation | ✅ sensible | — | — |
| Forward navigation | ✅ scrollY=0 | — | — |
| Shop reviews placement | ✅ | ✅ | ✅ |

### 4.2 Review Placement Tests
| Page | Shop Reviews | Product Reviews |
|------|-------------|-----------------|
| Homepage | ✅ **1** (visible above footer) | ❌ 0 |
| Product Detail | ✅ **0** (removed) | ✅ 1 |
| Products Listing | ✅ **0** (removed) | ❌ 0 |

### 4.3 Regression Suites
| Suite | Tests | Result |
|-------|-------|--------|
| `playwright-reviews.spec.ts` | 9 | ✅ All pass |
| `slider-scroll-diag.spec.ts` | 7 | ✅ All pass |
| `product-nav-diag.spec.ts` | 21 | ✅ All pass |
| `capture-screenshots.spec.ts` | 11 | ✅ All pass |

### 4.4 Build & Type Check
```
✅ tsc --noEmit          — Clean
✅ npm run build         — Clean (4.38s)
```

---

## 5. Screenshots

**Location:** `PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/product-navigation-review-separation/`

| File | Description |
|------|-------------|
| `01-homepage-with-shop-reviews.png` | Homepage with shop reviews above footer |
| `02-product-detail-top-position.png` | Product detail loaded at top (from hero) |
| `03-product-detail-product-reviews.png` | Product detail showing product-specific reviews |
| `04-product-detail-no-shop-reviews.png` | Product detail scrolled to footer area — no shop reviews |
| `05-product-detail-from-featured.png` | Product detail from "Sản phẩm nổi bật" |
| `06-product-detail-from-new-arrivals.png` | Product detail from "Sản phẩm mới về" |
| `07-product-detail-from-related.png` | Product detail from related products |
| `08-homepage-tablet.png` | Homepage @ 768px |
| `08-homepage-mobile.png` | Homepage @ 390px |
| `09-product-detail-tablet.png` | Product detail @ 768px |
| `09-product-detail-mobile.png` | Product detail @ 390px |

---

## 6. Browser History Behavior

| Scenario | Behavior |
|----------|----------|
| Homepage → Product → Back | Returns to homepage at scrollY=0 (top) |
| Homepage (scrolled) → Product → Back | Returns to homepage at top (reset) — acceptable for e-commerce |
| Product A → Product B → Back → Forward | Both product pages load at top |

**Note:** Full scroll restoration on Back would require `history.scrollRestoration = 'manual'` + custom state management. Current behavior (reset to top on Back) is common for e-commerce and prevents "page appears broken" complaints.

---

## 7. Acceptance Checklist

- [x] Hero slider navigation works (scrollY=0)
- [x] "Sản phẩm nổi bật" navigation works (scrollY=0)
- [x] "Sản phẩm mới về" navigation works (scrollY=0)
- [x] Related products navigation works (scrollY=0)
- [x] All product card paths consistent
- [x] Product detail never jumps to shop-review section
- [x] Product-to-product navigation works
- [x] Browser Back/Forward works sensibly
- [x] Shop reviews appear **only** on homepage
- [x] Shop reviews **absent** from product detail pages
- [x] Product-specific reviews remain on product detail
- [x] Correct product reviews load per product
- [x] No empty layout gaps after removing shop reviews
- [x] Homepage slider still works
- [x] Homepage shop-review animation still works
- [x] Homepage database products still load
- [x] AI chatbot intact
- [x] Responsive behavior verified (1440/768/390)
- [x] Screenshots captured and inspected
- [x] QA report created
- [x] Branch remains `feat/frontend-rebuild`
- [x] No commit, push, or merge

---

## 8. Remaining Issues / Limitations

1. **Back navigation resets to top** — not full scroll restoration. Acceptable for e-commerce; can be enhanced later with `history.scrollRestoration = 'manual'` + session storage if needed.
2. **No scroll transition** — instant `scrollTo(0,0)`. Could add smooth scroll with `window.scrollTo({ top: 0, behavior: 'smooth' })` if desired (but beware the previous global smooth-scroll bug).
3. **Anchor links** (`#faq`, `#shipping` in footer) still work correctly — browser handles them natively.

---

**Fix complete. Ready for merge review on `feat/frontend-rebuild`.**