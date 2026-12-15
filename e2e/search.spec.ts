import { expect, test } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

test('清單依部位分組顯示', async ({ page }) => {
  await gotoMuscleMode(page);
  const list = page.getByRole('navigation', { name: '肌肉清單' });

  await list.getByRole('button', { name: /^背\s*\d+$/ }).click();
  const backGroup = list.getByRole('group', { name: /^背\s*\d+$/ });
  await expect(backGroup.getByRole('button', { name: '菱形肌' })).toBeVisible();
});

test('用俗名搜尋並選取，顯示正確的肌肉', async ({ page }) => {
  await gotoMuscleMode(page);

  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('菱狀肌');
  await page.getByRole('navigation', { name: '肌肉清單' }).getByRole('button', { name: '菱形肌' }).click();

  await expect(
    page.getByRole('region', { name: '肌肉資訊' }).getByRole('heading', { name: '菱形肌 Rhomboid' }),
  ).toBeVisible();
});

test('搜尋不到時顯示提示', async ({ page }) => {
  await gotoMuscleMode(page);

  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('不存在的肌肉');

  const list = page.getByRole('navigation', { name: '肌肉清單' });
  await expect(list.getByText('找不到符合的肌肉')).toBeVisible();
  await expect(list.getByRole('button')).toHaveCount(0);
});
