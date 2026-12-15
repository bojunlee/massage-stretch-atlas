import { expect, test, type Page } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

async function boxes(page: Page) {
  const panel = await page.getByRole('complementary').boundingBox();
  const viewer = await page.getByRole('region', { name: '3D 模型' }).boundingBox();
  return { panel: panel!, viewer: viewer! };
}

async function hasHorizontalScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

test.describe('桌機', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('資訊在左、3D 在右並排', async ({ page }) => {
    await page.goto('/');
    const { panel, viewer } = await boxes(page);

    expect(panel.x + panel.width).toBeLessThanOrEqual(viewer.x + 1);
    expect(Math.abs(panel.y - viewer.y)).toBeLessThan(1);
    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});

test.describe('平板直向', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('仍為左右並排，沒有水平捲軸', async ({ page }) => {
    await page.goto('/');
    const { panel, viewer } = await boxes(page);

    expect(panel.x + panel.width).toBeLessThanOrEqual(viewer.x + 1);
    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});

test.describe('手機', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test('3D 在上、資訊在下，沒有水平捲軸', async ({ page }) => {
    await page.goto('/');
    const { panel, viewer } = await boxes(page);

    expect(viewer.y + viewer.height).toBeLessThanOrEqual(panel.y + 1);
    expect(viewer.width).toBeGreaterThan(370);
    expect(viewer.height).toBeGreaterThan(250);
    expect(await hasHorizontalScroll(page)).toBe(false);
  });

  test('搜尋 → 選取 → 切換分頁', async ({ page }) => {
    await gotoMuscleMode(page);

    await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('菱形');
    await page.getByRole('navigation', { name: '肌肉清單' }).getByRole('button', { name: '菱形肌' }).tap();
    const panel = page.getByRole('region', { name: '肌肉資訊' });
    await panel.getByRole('tab', { name: '拉伸教學' }).tap();

    await expect(panel.getByRole('heading', { name: '菱形肌 Rhomboid' })).toBeVisible();
    await expect(panel.getByRole('tabpanel', { name: '拉伸教學' })).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});
