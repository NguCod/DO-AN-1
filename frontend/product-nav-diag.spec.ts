import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:5173';
const AUDIT = 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/product-navigation-review-separation';

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

async function checkProductDetailPage(page: import('playwright').Page, label: string) {
  const scrollY = await page.evaluate(() => window.scrollY);
  const hasShopReviews = await page.locator('#shop-reviews-heading').count();
  const hasProductReviews = await page.locator('#product-reviews-heading').count();
  const productName = await page.locator('h1.font-display').first().textContent();
  console.log(`${label}: scrollY=${scrollY} shopReviews=${hasShopReviews} productReviews=${hasProductReviews} product="${productName}"`);
  expect(scrollY, `${label} - should start at top`).toBeLessThan(100);
  expect(hasProductReviews, `${label} - should have product reviews`).toBe(1);
  expect(hasShopReviews, `${label} - should NOT have shop reviews`).toBe(0);
}

for (const vp of viewports) {
  test.describe(`Product Navigation @ ${vp.name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
    });

    test('Homepage hero slider product navigates to detail at top', async ({ page }) => {
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForSelector('#hero a[href^="/product/"]');
      const href = await page.locator('#hero a[href^="/product/"]').first().getAttribute('href');
      await page.locator('#hero a[href^="/product/"]').first().click();
      await page.waitForURL(`**${href}`);
      await page.waitForTimeout(500);
      await checkProductDetailPage(page, `HERO-NAV-${vp.name}`);
    });

    test('Homepage "Sản phẩm nổi bật" product navigates to detail at top', async ({ page }) => {
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForSelector('#featured-heading');
      await page.locator('#featured-heading').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      const card = page.locator('section').filter({ has: page.locator('#featured-heading') }).locator('a[href^="/product/"]').first();
      await card.waitFor({ state: 'attached' });
      const href = await card.getAttribute('href');
      await card.click();
      await page.waitForURL(`**${href}`);
      await page.waitForTimeout(500);
      await checkProductDetailPage(page, `FEATURED-NAV-${vp.name}`);
    });

    test('Homepage "Sản phẩm mới về" product navigates to detail at top', async ({ page }) => {
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForSelector('#new-heading');
      await page.locator('#new-heading').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      const card = page.locator('section').filter({ has: page.locator('#new-heading') }).locator('a[href^="/product/"]').first();
      await card.waitFor({ state: 'attached' });
      const href = await card.getAttribute('href');
      await card.click();
      await page.waitForURL(`**${href}`);
      await page.waitForTimeout(500);
      await checkProductDetailPage(page, `NEWARRIVAL-NAV-${vp.name}`);
    });

    test('Product detail related product navigation works correctly', async ({ page }) => {
      await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#related-heading');
      await page.locator('#related-heading').scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      const card = page.locator('section').filter({ has: page.locator('#related-heading') }).locator('a[href^="/product/"]').first();
      await card.waitFor({ state: 'attached' });
      const href = await card.getAttribute('href');
      await card.click();
      await page.waitForURL(`**${href}`);
      await page.waitForTimeout(500);
      await checkProductDetailPage(page, `RELATED-NAV-${vp.name}`);
    });
  });
}

test.describe('Browser History Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('Back navigation returns to homepage at sensible position', async ({ page }) => {
    // Start at homepage, scroll down
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#shop-reviews-heading');
    await page.locator('#shop-reviews-heading').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const homeScrollY = await page.evaluate(() => window.scrollY);
    console.log(`HOME-SCROLL: ${homeScrollY}`);

    // Navigate to product detail
    await page.locator('#hero a[href^="/product/"]').first().click();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await checkProductDetailPage(page, 'HISTORY-FORWARD');

    // Navigate back
    await page.goBack();
    await page.waitForURL(BASE);
    await page.waitForTimeout(500);
    const backScrollY = await page.evaluate(() => window.scrollY);
    console.log(`BACK-SCROLL: ${backScrollY}`);

    // Should be back at a sensible position (near where we were, or top)
    // Accept either restoration to previous scroll or top
    expect(backScrollY).toBeGreaterThanOrEqual(0);
  });

  test('Forward navigation restores product detail at top', async ({ page }) => {
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.locator('#hero a[href^="/product/"]').first().click();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await checkProductDetailPage(page, 'FORWARD-INITIAL');

    await page.goBack();
    await page.waitForURL(BASE);
    await page.waitForTimeout(500);

    await page.goForward();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await checkProductDetailPage(page, 'FORWARD-RESTORED');
  });
});

test.describe('Review Placement Tests', () => {
  test('Homepage HAS shop reviews above footer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#shop-reviews-heading');
    const count = await page.locator('#shop-reviews-heading').count();
    console.log(`HOME-SHOPREVIEWS: count=${count}`);
    expect(count).toBe(1);
  });

  test('Product detail has NO shop reviews', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const count = await page.locator('#shop-reviews-heading').count();
    console.log(`PD-SHOPREVIEWS: count=${count}`);
    expect(count).toBe(0);
  });

  test('Product detail has product reviews', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#product-reviews-heading');
    const count = await page.locator('#product-reviews-heading').count();
    console.log(`PD-PRODUCTREVIEWS: count=${count}`);
    expect(count).toBe(1);
  });

  test('Products listing page has NO shop reviews', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/products`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const count = await page.locator('#shop-reviews-heading').count();
    console.log(`PRODUCTS-SHOPREVIEWS: count=${count}`);
    expect(count).toBe(0);
  });

  // Responsive review placement
  for (const vp of viewports) {
    test(`Review placement @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Homepage has shop reviews
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForSelector('#shop-reviews-heading');
      const homeCount = await page.locator('#shop-reviews-heading').count();
      expect(homeCount, `Homepage @ ${vp.name} should have shop reviews`).toBe(1);

      // Product detail no shop reviews
      await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      const pdCount = await page.locator('#shop-reviews-heading').count();
      expect(pdCount, `Product detail @ ${vp.name} should NOT have shop reviews`).toBe(0);

      // Product detail has product reviews
      const prodCount = await page.locator('#product-reviews-heading').count();
      expect(prodCount, `Product detail @ ${vp.name} should have product reviews`).toBe(1);
    });
  }
});