import { test, expect } from '@playwright/test';

// BEFORE/AFTER DIAGNOSTIC: hero slider autoplay + scroll rendering
// Run from repo root: npx playwright test frontend/slider-scroll-diag.spec.ts
// Evidence: screenshots + videos + console log captured to PROJECT-AUDIT folder.

const BASE = 'http://localhost:5173';
const AUDIT = 'PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/slider-scroll-rendering-fix';

// Record video for every test (landed in test-results/, copied to audit folder after run)
test.use({ video: 'on', videoSize: { width: 1280, height: 800 } });

// Active slide detection via indicator dots (aria-current="true") or visible link
async function getActiveIndex(page: import('playwright').Page): Promise<number> {
  return page.evaluate(() => {
    const dots = Array.from(document.querySelectorAll('[aria-label^="Xem slide"]')) as HTMLElement[];
    for (let i = 0; i < dots.length; i++) {
      if (dots[i].getAttribute('aria-current') === 'true') return i;
    }
    return -1;
  });
}

async function getActiveSlideText(page: import('playwright').Page): Promise<string | null> {
  return page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('#hero a[href^="/product/"]')) as HTMLElement[];
    const visible = links.find((a) => a.getAttribute('aria-hidden') === 'false');
    return visible?.querySelector('h3')?.textContent ?? null;
  });
}

async function collectConsoleErrors(page: import('playwright').Page): Promise<string[]> {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  return errs;
}

test.describe('HERO SLIDER AUTOPLAY', () => {
  test('advances >=2 times in 15s with zero interaction (1440)', async ({ page }) => {
    const errs = collectConsoleErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.waitForTimeout(1000);

    const start = await getActiveIndex(page);
    await page.screenshot({ path: `${AUDIT}/before-autoplay-t0.png` });
    const sequence: number[] = [start];
    for (let i = 0; i < 7; i++) {
      await page.waitForTimeout(2000);
      sequence.push(await getActiveIndex(page));
    }
    await page.screenshot({ path: `${AUDIT}/before-autoplay-t15.png` });
    const distinct = new Set(sequence).size;
    const slideText = await getActiveSlideText(page);
    console.log(`AUTOPLAY-SEQ: [${sequence.join(', ')}] distinct=${distinct} finalSlide="${slideText}" reducedMotion=${await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)}`);
    console.log(`CONSOLE-ERRORS: ${JSON.stringify(errs, null, 1)}`);
    expect(distinct, `expected >=2 transitions, got [${sequence}]`).toBeGreaterThanOrEqual(2);
  });

  test('advances without animation when OS prefers reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.waitForTimeout(500);
    const start = await getActiveIndex(page);
    const seq: number[] = [start];
    for (let i = 0; i < 7; i++) {
      await page.waitForTimeout(2000);
      seq.push(await getActiveIndex(page));
    }
    const end = seq[seq.length - 1];
    console.log(`REDUCED-MOTION: start=${start} end=${end} seq=[${seq.join(',')}] distinct=${new Set(seq).size} (stuck=${start === end})`);
    expect(new Set(seq).size).toBeGreaterThanOrEqual(2);
  });

  test('pauses while hovered, then resumes after pointer leaves', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.waitForTimeout(500);
    // Park the pointer in the middle of the carousel
    const box = await page.locator('#hero a[href^="/product/"]').first().boundingBox();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    const start = await getActiveIndex(page);
    const seq: number[] = [start];
    // While hovered: should NOT advance
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(2000);
      seq.push(await getActiveIndex(page));
    }
    // Move mouse away — should resume
    await page.mouse.move(10, 10);
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(2000);
      seq.push(await getActiveIndex(page));
    }
    const end = seq[seq.length - 1];
    console.log(`HOVER-PAUSE-RESUME: start=${start} end=${end} seq=[${seq.join(',')}] distinct=${new Set(seq).size} (pausedWhileHovered=${new Set(seq.slice(0,4)).size === 1}, resumed=${end !== seq[3]})`);
    expect(new Set(seq.slice(0, 4)).size).toBe(1); // no advance while hovered
    expect(end).not.toBe(seq[3]); // advanced after hover ended
  });

  test('manual next works, then autoplay resumes within 10s', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.waitForTimeout(500);
    const a = await getActiveIndex(page);
    await page.locator('button[aria-label="Sản phẩm tiếp theo"]').click();
    await page.waitForTimeout(300);
    const b = await getActiveIndex(page);
    expect(b).not.toBe(a);
    // move mouse away, wait for resume
    await page.mouse.move(10, 10);
    await page.waitForTimeout(11000);
    const c = await getActiveIndex(page);
    console.log(`RESUME: a=${a} afterManual=${b} afterResume=${c} resumed=${c !== b}`);
    expect(c).not.toBe(b);
  });
});

test.describe('SCROLL RENDERING', () => {
  const backdrops = (page: import('playwright').Page) => page.evaluate(() => {
    const els = document.querySelectorAll('*');
    let n = 0;
    els.forEach((el) => { if (getComputedStyle(el).backdropFilter !== 'none') n++; });
    return n;
  });

  async function wheelScroll(page: import('playwright').Page, label: string, steps: number, delta: number) {
    const errors = collectConsoleErrors(page);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.waitForTimeout(800);

    const scrollBehavior = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
    const backdropCount = await backdrops(page);
    const stickyHeader = await page.evaluate(() => {
      const h = document.querySelector('header');
      return h ? getComputedStyle(h).position : null;
    });

    // Long-task tracking
    await page.evaluate(() => {
      (window as any).__longTasks = 0;
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) (window as any).__longTasks++;
      });
      po.observe({ entryTypes: ['longtask'] });
      (window as any).__po = po;
    });

    // Repeated mouse-wheel scrolling (real wheel events, not scrollTo)
    const samples: { y: number; headerTop: number }[] = [];
    for (let i = 0; i < steps; i++) {
      await page.mouse.move(720, 450);
      await page.mouse.wheel(0, delta);
      await page.waitForTimeout(50);
      if (i % 3 === 0) {
        samples.push(await page.evaluate(() => ({
          y: Math.round(window.scrollY),
          headerTop: Math.round(document.querySelector('header')!.getBoundingClientRect().top * 10) / 10,
        })));
      }
    }
    await page.waitForTimeout(500);
    const longTasks = await page.evaluate(() => (window as any).__longTasks);
    const finalY = await page.evaluate(() => Math.round(window.scrollY));
    console.log(`SCROLL-${label}: scrollBehavior=${scrollBehavior} backdropFilterElements=${backdropCount} headerPosition=${stickyHeader} longTasks=${longTasks} finalScrollY=${finalY} samples=${JSON.stringify(samples)}`);
    console.log(`SCROLL-${label}-ERRORS: ${JSON.stringify(errors)}`);
    await page.screenshot({ path: `${AUDIT}/before-scroll-${label}.png` });
  }

  test('homepage wheel-scroll @1440 (video via --video=on)', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await wheelScroll(page, 'home-1440', 24, 400);
    console.log(`SCROLL-home-1440-ERRORS: ${JSON.stringify(errors)}`);
  });

  test('products page wheel-scroll @1440', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/products`, { waitUntil: 'networkidle' });
    await page.waitForSelector('a[href^="/product/"]');
    await page.waitForTimeout(1500); // let lazy images settle
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(720, 450);
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(40);
    }
    const out = await page.evaluate(() => ({
      scrollY: Math.round(window.scrollY),
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      hScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    console.log(`SCROLL-products-1440: ${JSON.stringify(out)} errors=${JSON.stringify(errors)}`);
    await page.screenshot({ path: `${AUDIT}/before-scroll-products.png` });
    expect(out.hScroll, 'unexpected horizontal scrollbar').toBeLessThanOrEqual(1);
  });

  test('homepage wheel-scroll @390 mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#hero a[href^="/product/"]');
    await page.waitForTimeout(500);
    for (let i = 0; i < 16; i++) {
      await page.mouse.move(195, 400);
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(50);
    }
    const out = await page.evaluate(() => ({
      scrollY: Math.round(window.scrollY),
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      hScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    console.log(`SCROLL-home-390: ${JSON.stringify(out)}`);
    await page.screenshot({ path: `${AUDIT}/before-scroll-mobile-390.png` });
  });
});
