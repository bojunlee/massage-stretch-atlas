import { expect, test, type Page } from '@playwright/test';
import { gotoMuscleMode } from './helpers';

async function openViewer(page: Page) {
  await gotoMuscleMode(page);
  const viewer = page.getByRole('region', { name: '3D 模型' });
  await expect(viewer).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
  return viewer;
}

async function pickFromList(page: Page, name: string) {
  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill(name);
  await page.getByRole('navigation', { name: '肌肉清單' }).getByRole('button', { name }).click();
}

test('用下拉選單切換肌肉淺層與深層', async ({ page }) => {
  const viewer = await openViewer(page);
  const mode = viewer.getByRole('combobox', { name: '顯示模式' });

  await expect(mode).toHaveValue('肌肉・淺層');
  await expect(mode.getByRole('option')).toHaveText(['按摩部位', '肌肉・淺層', '肌肉・深層']);
  await mode.selectOption('肌肉・深層');
  await expect(mode).toHaveValue('肌肉・深層');
  await mode.selectOption('肌肉・淺層');
  await expect(mode).toHaveValue('肌肉・淺層');
});

test('從清單選取深層肌肉時自動切換到深層', async ({ page }) => {
  const viewer = await openViewer(page);

  await pickFromList(page, '菱形肌');

  await expect(viewer.getByRole('combobox', { name: '顯示模式' })).toHaveValue('肌肉・深層');
});

test('隱藏選取的肌肉，再全部顯示', async ({ page }) => {
  const viewer = await openViewer(page);
  const hide = viewer.getByRole('button', { name: '隱藏這塊肌肉' });
  const showAll = viewer.getByRole('button', { name: '全部顯示' });

  await expect(hide).toBeDisabled();
  await expect(showAll).toBeDisabled();

  await pickFromList(page, '肱三頭肌');
  await hide.click();

  await expect(hide).toBeDisabled();
  await expect(showAll).toBeEnabled();

  await showAll.click();
  await expect(showAll).toBeDisabled();
  await expect(hide).toBeEnabled();
});

test('從清單選取被隱藏的肌肉時自動取消隱藏', async ({ page }) => {
  const viewer = await openViewer(page);

  await pickFromList(page, '肱三頭肌');
  await viewer.getByRole('button', { name: '隱藏這塊肌肉' }).click();
  await page.getByRole('button', { name: '返回清單' }).click();
  await expect(viewer.getByRole('button', { name: '全部顯示' })).toBeEnabled();
  await pickFromList(page, '肱三頭肌');

  await expect(viewer.getByRole('button', { name: '全部顯示' })).toBeDisabled();
});
