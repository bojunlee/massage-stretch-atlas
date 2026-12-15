import { expect, test } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

test('選取後只顯示資訊，返回清單後清單與搜尋關鍵字都還在', async ({ page }) => {
  await gotoMuscleMode(page);
  const list = page.getByRole('navigation', { name: '肌肉清單' });
  const search = page.getByRole('searchbox', { name: '搜尋肌肉' });
  const info = page.getByRole('region', { name: '肌肉資訊' });
  const back = page.getByRole('button', { name: '返回清單' });

  await expect(back).toBeHidden();

  await search.fill('菱形');
  await list.getByRole('button', { name: '菱形肌' }).click();

  await expect(info.getByRole('heading', { name: '菱形肌 Rhomboid' })).toBeVisible();
  await expect(list).toBeHidden();

  await back.click();

  await expect(list).toBeVisible();
  await expect(info).toBeHidden();
  await expect(search).toHaveValue('菱形');
  await expect(list.getByRole('button', { name: '菱形肌' })).toHaveAttribute('aria-pressed', 'false');
});
