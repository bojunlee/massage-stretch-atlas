import { expect, test } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

test('從清單選取菱形肌，看到名稱、簡介與循環播放的按摩手法影片', async ({ page }) => {
  await gotoMuscleMode(page);

  await expect(page.getByText('僅供專業參考，非醫療建議')).toBeVisible();

  await page.getByRole('button', { name: /^背\s*\d+$/ }).click();
  await page.getByRole('button', { name: '菱形肌' }).click();

  const panel = page.getByRole('region', { name: '肌肉資訊' });
  await expect(panel.getByRole('heading', { name: '菱形肌 Rhomboid' })).toBeVisible();
  await expect(panel.getByText('起點')).toBeVisible();
  await expect(panel.getByText('止點')).toBeVisible();
  await expect(panel.getByText('功能')).toBeVisible();

  const massageTab = panel.getByRole('tabpanel', { name: '按摩教學' });
  const techniques = massageTab.getByRole('article');
  const count = await techniques.count();
  expect(count).toBeGreaterThanOrEqual(2);
  expect(count).toBeLessThanOrEqual(3);

  const video = techniques.first().locator('video');
  await expect(video).toHaveAttribute('loop', '');
  await expect(video).toHaveJSProperty('muted', true);
  await expect(video).toHaveAttribute('autoplay', '');
});
