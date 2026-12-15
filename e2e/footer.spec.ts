import { test, expect } from '@playwright/test';

test('底部聲明可以關閉，重新整理後再出現', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByText('僅供專業參考，非醫療建議')).toBeVisible();

  await footer.getByRole('button', { name: '關閉聲明' }).click();
  await expect(page.getByRole('contentinfo')).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('contentinfo').getByText('僅供專業參考，非醫療建議')).toBeVisible();
});
