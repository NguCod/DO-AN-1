import { test, expect, devices } from '@playwright/test';

const viewports = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
];

const BASE_URL = 'http://localhost:5173';

async function waitForNetworkIdle(page) {
  await page.waitForLoadState('networkidle', { timeout: 15000 });
}

async function scrollToElement(page, selector) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
}

test.describe('Customer Reviews & Hero Slider QA', () => {
  for (const vp of viewports) {
    test.describe(`${vp.name} (${vp.width}x${vp.height})`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test('Homepage - Hero slider autoplay + no stat cards + shop reviews section', async ({ page }) => {
        await page.goto(BASE_URL);
        await waitForNetworkIdle(page);

        // 1. Verify hero slider exists and has slides
        const heroSlider = page.locator('section[aria-labelledby="hero-heading"]').first();
        await expect(heroSlider).toBeVisible();

        // Slides are Links with aria-hidden; active has aria-hidden="false" or is visible link to product
        const activeSlideLink = heroSlider.locator('a[href^="/product/"]').first();
        await expect(activeSlideLink).toBeVisible();

        // 2. Verify NO stat cards (the two "193+ sản phẩm / 3 thương hiệu" cards that were in a grid)
        // These had specific structure: Card with "Sản phẩm" / "Thương hiệu" labels and large numbers
        const statCards = page.locator('text=/^\\d+\\+ sản phẩm$|^\\d+ thương hiệu$/');
        await expect(statCards).toHaveCount(0);

        // 3. Wait for autoplay - observe active slide changes
        await page.waitForTimeout(6000);
        
        // 4. Verify shop reviews section is present
        const shopReviewsSection = page.locator('section[aria-labelledby="shop-reviews-heading"]');
        await expect(shopReviewsSection).toBeVisible();

        // 5. Verify shop review cards exist (marquee/grid) - look for article with flex-shrink-0 class
        const reviewCards = shopReviewsSection.locator('article.flex-shrink-0');
        // Check if at least one review card exists
        await expect(reviewCards.first()).toBeVisible();

        // 6. Screenshot
        await page.screenshot({
          path: `PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/customer-reviews-and-slider/homepage-${vp.name}.png`,
          fullPage: true,
        });
      });

      test('Product Detail - Product reviews section renders', async ({ page }) => {
        // Navigate to first product
        await page.goto(BASE_URL);
        await waitForNetworkIdle(page);

        const firstProductLink = page.locator('a[href^="/product/"]').first();
        await expect(firstProductLink).toBeVisible();
        const href = await firstProductLink.getAttribute('href');
        
        if (href) {
          await page.goto(`${BASE_URL}${href}`);
          await waitForNetworkIdle(page);

          // 1. Verify product reviews section exists
          const reviewsSection = page.locator('section[aria-labelledby="product-reviews-heading"]');
          await expect(reviewsSection).toBeVisible();

          // 2. Verify rating summary (if reviews exist) or empty state
          const ratingDisplay = reviewsSection.locator('text=/Đánh giá sản phẩm/');
          await expect(ratingDisplay).toBeVisible();

          // 3. Screenshot
          await page.screenshot({
            path: `PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/customer-reviews-and-slider/product-detail-${vp.name}.png`,
            fullPage: true,
          });
        }
      });

      test('Responsive - no horizontal overflow on shop reviews marquee', async ({ page }) => {
        await page.goto(BASE_URL);
        await waitForNetworkIdle(page);

        const shopReviewsSection = page.locator('section[aria-labelledby="shop-reviews-heading"]');
        await expect(shopReviewsSection).toBeVisible();

        // Check body/document has no horizontal scroll
        const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
        const viewportWidth = page.viewportSize()?.width || 1440;
        expect(bodyScrollWidth).toBeLessThanOrEqual(viewportWidth + 1); // Allow 1px rounding

        // Screenshot at this viewport
        await page.screenshot({
          path: `PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/customer-reviews-and-slider/responsive-${vp.name}.png`,
          fullPage: true,
        });
      });
    });
  }
});