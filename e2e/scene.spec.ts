import { expect, test } from '@playwright/test';

test('3D 模型載入完成且沒有錯誤，頁尾有授權標示', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${msg.text()} ${msg.location().url}`);
  });

  await page.goto('/');

  const viewer = page.getByRole('region', { name: '3D 模型' });
  await expect(viewer.locator('canvas')).toBeVisible();
  await expect(viewer).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
  await expect(viewer.getByRole('progressbar')).toHaveCount(0);

  const footer = page.getByRole('contentinfo');
  await expect(footer.getByText('Z-Anatomy')).toBeVisible();
  await expect(footer.getByText('BodyParts3D')).toBeVisible();

  expect(errors).toEqual([]);
});

test('切換預設視角與重置', async ({ page }) => {
  await page.goto('/');
  const viewer = page.getByRole('region', { name: '3D 模型' });
  await expect(viewer).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });

  await expect(viewer.getByRole('button', { name: '正面' })).toHaveAttribute('aria-pressed', 'true');

  await viewer.getByRole('button', { name: '背面' }).click();
  await expect(viewer.getByRole('button', { name: '背面' })).toHaveAttribute('aria-pressed', 'true');
  await expect(viewer.getByRole('button', { name: '正面' })).toHaveAttribute('aria-pressed', 'false');

  await viewer.getByRole('button', { name: '重置視角' }).click();
  await expect(viewer.getByRole('button', { name: '正面' })).toHaveAttribute('aria-pressed', 'true');
});
