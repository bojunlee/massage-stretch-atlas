import { expect, test } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

test('切換到拉伸教學，看到拉伸動作的影片、步驟與次數', async ({ page }) => {
  await gotoMuscleMode(page);
  await page.getByRole('button', { name: /^背\s*\d+$/ }).click();
  await page.getByRole('button', { name: '菱形肌' }).click();
  const panel = page.getByRole('region', { name: '肌肉資訊' });

  await panel.getByRole('tab', { name: '拉伸教學' }).click();

  await expect(panel.getByRole('tab', { name: '拉伸教學' })).toHaveAttribute('aria-selected', 'true');
  const stretchTab = panel.getByRole('tabpanel', { name: '拉伸教學' });
  const stretch = stretchTab.getByRole('article').first();
  await expect(stretch.getByRole('heading', { name: '抱胸前伸' })).toBeVisible();
  await expect(stretch.getByText('維持 30 秒')).toBeVisible();
  await expect(stretch.getByText('3 次 × 1 組')).toBeVisible();
  await expect(stretch.locator('video')).toHaveAttribute('loop', '');
  await expect(panel.getByRole('tabpanel', { name: '按摩教學' })).toHaveCount(0);
});

test('未審核的內容顯示草稿標籤', async ({ page }) => {
  await gotoMuscleMode(page);
  await page.getByRole('button', { name: /^背\s*\d+$/ }).click();
  await page.getByRole('button', { name: '菱形肌' }).click();

  await expect(page.getByRole('region', { name: '肌肉資訊' }).getByText('草稿・未經專業審核')).toBeVisible();
});
