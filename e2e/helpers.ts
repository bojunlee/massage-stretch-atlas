import type { Page } from '@playwright/test';

// 預設是「按摩部位」模式；測肌肉清單與肌肉資訊的測試先切到肌肉模式
export async function gotoMuscleMode(page: Page) {
  await page.goto('/');
  await page.getByRole('combobox', { name: '顯示模式' }).selectOption('肌肉・淺層');
}
