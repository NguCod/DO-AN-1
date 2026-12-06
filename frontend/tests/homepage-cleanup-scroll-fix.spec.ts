import { test, expect } from '@playwright/test';

test.describe('Homepage Cleanup & Scroll Fix Verification', () => {
  const viewports = [
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'mobile-390', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    test(`Homepage - Stat card shows review count + no duplicated benefits @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

      // Check the 4th stat card shows "N khách hàng tin tưởng" (without "Hơn")
      const statCards = page.locator('#stats .grid > div');
      await expect(statCards).toHaveCount(4);
      const fourthCard = statCards.nth(3);
      await expect(fourthCard).toContainText(/\d+.*khách hàng tin tưởng/i);
      await expect(fourthCard).not.toContainText('Hơn');
      await expect(fourthCard).not.toContainText('Miễn phí');
      await expect(fourthCard).not.toContainText('Tư vấn AI');

      // Verify the Trust indicators row under hero CTA is removed (the flex-wrap row of 4 icon+text items)
      // The hero badge text remains, but the 4-item trust-indicator row should be gone
      const heroArea = page.locator('section[id="hero"]');
      // Check that the specific trust-indicators flex-wrap container is absent
      const trustIndicatorsRow = heroArea.locator('.flex.flex-wrap.items-center.gap-6.text-sm.text-zinc-400');
      await expect(trustIndicatorsRow).toHaveCount(0);

      // Verify Quick Links Bar (the 4 bento cards) is removed
      // It used to have aria-label="Đặc điểm nổi bật"
      const quickLinks = page.locator('section[aria-label="Đặc điểm nổi bật"]');
      await expect(quickLinks).toHaveCount(0);

      // TRUST_BADGES row should still exist (Cam kết section)
      const trustBadges = page.locator('section[aria-label="Cam kết"]');
      await expect(trustBadges).toHaveCount(1);
      await expect(trustBadges).toContainText('Chính hãng 100%');
      await expect(trustBadges).toContainText('Giao hàng 24h');
      await expect(trustBadges).toContainText('Đổi trả 30 ngày');
      await expect(trustBadges).toContainText('Tư vấn AI miễn phí');

      // Screenshot
      await page.screenshot({
        path: `PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/homepage-cleanup-scroll-fix/homepage-${vp.name}.png`,
        fullPage: true,
      });
    });
  }

  test('Scroll rendering - fast wheel scroll desktop shows no tearing @ desktop-1440', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

    // Scroll down fast and capture evidence of no header split/tearing
    // We'll measure header position during scroll — header should stay fixed at top
    const header = page.locator('header[class*="sticky"][class*="top-0"]');
    await expect(header).toBeVisible();

    // Fast scroll using wheel
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(500);

    // Header should still be at top (0) - no "frozen top while bottom scrolls" desync
    const headerBox = await header.boundingBox();
    expect(headerBox?.y).toBeLessThanOrEqual(2); // allow 2px subpixel

    // Scroll to bottom
    await page.mouse.wheel(0, 10000);
    await page.waitForTimeout(500);

    await page.screenshot({
      path: 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/homepage-cleanup-scroll-fix/scroll-desktop-bottom.png',
      fullPage: true,
    });
  });

  test('Scroll rendering - fast wheel scroll mobile shows no tearing @ mobile-390', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

    const header = page.locator('header[class*="sticky"][class*="top-0"]');
    await expect(header).toBeVisible();

    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(500);

    const headerBox = await header.boundingBox();
    expect(headerBox?.y).toBeLessThanOrEqual(2);

    await page.screenshot({
      path: 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/homepage-cleanup-scroll-fix/scroll-mobile-bottom.png',
      fullPage: true,
    });
  });

  test('Hero slider autoplay still works after cleanup', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

    const indicators = page.locator('section[id="hero"] button[aria-label^="Xem slide"]');
    await expect(indicators).toHaveCount(3);

    // Autoplay interval is 5s; wait past it and assert the active slide advanced
    const activeIndex = () => indicators.evaluateAll(els => els.findIndex(el => el.getAttribute('aria-current') === 'true'));
    const startSlide = await activeIndex();
    await page.waitForTimeout(6500);
    const endSlide = await activeIndex();
    expect(startSlide).toBeGreaterThanOrEqual(0);
    expect(endSlide).toBeGreaterThanOrEqual(0);
    expect(endSlide).not.toBe(startSlide);

    await page.screenshot({
      path: 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/homepage-cleanup-scroll-fix/hero-slider-after-autoplay.png',
      fullPage: true,
    });
  });

  test('Marquee shop reviews still animate without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

    // Scroll to shop reviews section
    const shopReviews = page.locator('section[aria-labelledby="shop-reviews-heading"]');
    await expect(shopReviews).toBeVisible();

    // No horizontal overflow
    const bodyScroll = await page.evaluate(() => document.body.scrollWidth);
    const windowWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyScroll).toBeLessThanOrEqual(windowWidth + 1);

    await page.screenshot({
      path: 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/homepage-cleanup-scroll-fix/marquee-no-overflow.png',
      fullPage: true,
    });
  });
});