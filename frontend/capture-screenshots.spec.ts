import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

const BASE = 'http://localhost:5173';
const AUDIT = 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/product-navigation-review-separation';

fs.mkdirSync(AUDIT, { recursive: true });

const shot = (page: import('playwright').Page, name: string, full = false) =>
  page.screenshot({ path: path.join(AUDIT, name), fullPage: full });

test.describe('Screenshot Capture', () => {
  test('Homepage with shop reviews above footer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#shop-reviews-heading');
    await shot(page, '01-homepage-with-shop-reviews.png', true);
  });

  test('Product detail at initial top position (from hero slider)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.locator('#hero a[href^="/product/"]').first().click();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await shot(page, '02-product-detail-top-position.png');
  });

  test('Product detail showing product-specific reviews', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#product-reviews-heading');
    await shot(page, '03-product-detail-product-reviews.png');
  });

  test('Product detail confirming shop reviews absent', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    // Scroll to where shop reviews would be (near footer)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight - 1000));
    await page.waitForTimeout(300);
    await shot(page, '04-product-detail-no-shop-reviews.png');
  });

  test('Product detail from Sản phẩm nổi bật', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#featured-heading');
    await page.locator('#featured-heading').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    const card = page.locator('section').filter({ has: page.locator('#featured-heading') }).locator('a[href^="/product/"]').first();
    await card.waitFor({ state: 'attached' });
    await card.click();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await shot(page, '05-product-detail-from-featured.png');
  });

  test('Product detail from Sản phẩm mới về', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#new-heading');
    await page.locator('#new-heading').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    const card = page.locator('section').filter({ has: page.locator('#new-heading') }).locator('a[href^="/product/"]').first();
    await card.waitFor({ state: 'attached' });
    await card.click();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await shot(page, '06-product-detail-from-new-arrivals.png');
  });

  test('Product detail from related products', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#related-heading');
    await page.locator('#related-heading').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const card = page.locator('section').filter({ has: page.locator('#related-heading') }).locator('a[href^="/product/"]').first();
    await card.waitFor({ state: 'attached' });
    await card.click();
    await page.waitForURL('**/product/**');
    await page.waitForTimeout(500);
    await shot(page, '07-product-detail-from-related.png');
  });

  // Responsive screenshots
  for (const vp of [
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 }
  ]) {
    test(`Responsive: Homepage @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForSelector('#shop-reviews-heading');
      await shot(page, `08-homepage-${vp.name}.png`, true);
    });

    test(`Responsive: Product detail @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE}/product/1`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#product-reviews-heading');
      await shot(page, `09-product-detail-${vp.name}.png`);
    });
  }
});