import { expect, test } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

test('部位分類預設收合，點標題展開、再點收合', async ({ page }) => {
  await gotoMuscleMode(page);
  const list = page.getByRole('navigation', { name: '肌肉清單' });
  const back = list.getByRole('button', { name: /^背\s*\d+$/ });

  await expect(list.getByRole('button', { expanded: false })).toHaveCount(7);
  await expect(list.getByRole('button', { name: '菱形肌' })).toBeHidden();

  await back.click();
  await expect(back).toHaveAttribute('aria-expanded', 'true');
  await expect(list.getByRole('group', { name: /^背\s*\d+$/ }).getByRole('button', { name: '菱形肌' })).toBeVisible();
  await expect(list.getByRole('button', { name: '斜方肌' })).toBeHidden();

  await back.click();
  await expect(back).toHaveAttribute('aria-expanded', 'false');
  await expect(list.getByRole('button', { name: '菱形肌' })).toBeHidden();
});

test('部位標題顯示肌肉數量', async ({ page }) => {
  await gotoMuscleMode(page);
  const list = page.getByRole('navigation', { name: '肌肉清單' });
  const neck = list.getByRole('button', { name: /^頸\s*\d+$/ });

  await neck.click();
  const count = await list.getByRole('group', { name: /^頸\s*\d+$/ }).getByRole('listitem').count();
  await expect(neck).toHaveAccessibleName(new RegExp(`^頸\\s*${count}$`));
});

test('搜尋時不分部位，直接列出結果', async ({ page }) => {
  await gotoMuscleMode(page);
  const list = page.getByRole('navigation', { name: '肌肉清單' });

  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('菱形');

  await expect(list.getByRole('button', { name: '菱形肌' })).toBeVisible();
  await expect(list.getByRole('button', { expanded: false })).toHaveCount(0);
});
