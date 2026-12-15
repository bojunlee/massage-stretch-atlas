import { expect, test } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

test('選取只有名稱的肌肉，顯示中英文名稱與「內容建置中」，沒有教學分頁', async ({ page }) => {
  await gotoMuscleMode(page);

  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('前鋸');
  await page.getByRole('navigation', { name: '肌肉清單' }).getByRole('button', { name: '前鋸肌' }).click();

  const panel = page.getByRole('region', { name: '肌肉資訊' });
  await expect(panel.getByRole('heading', { name: '前鋸肌 Serratus anterior' })).toBeVisible();
  await expect(panel.getByText('內容建置中')).toBeVisible();
  await expect(panel.getByRole('tab')).toHaveCount(0);
});

test('只有名稱的肌肉也出現在分部位清單中', async ({ page }) => {
  await gotoMuscleMode(page);

  const list = page.getByRole('navigation', { name: '肌肉清單' });
  await list.getByRole('button', { name: /^手臂\s*\d+$/ }).click();
  const armGroup = list.getByRole('group', { name: /^手臂\s*\d+$/ });
  await expect(armGroup.getByRole('button', { name: '肱二頭肌' })).toBeVisible();
});
