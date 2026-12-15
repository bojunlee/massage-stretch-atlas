import { expect, test } from '@playwright/test';

test('左側有清單／常見問題頁籤，預設清單；選取後頁籤隱藏，返回後再出現', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: '左側面板' });

  await expect(tabs.getByRole('tab', { name: '清單' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('navigation', { name: '部位清單' })).toBeVisible();

  await tabs.getByRole('tab', { name: '常見問題' }).click();
  await expect(page.getByRole('navigation', { name: '部位清單' })).toBeHidden();
  await page.getByRole('navigation', { name: '常見問題' }).getByRole('button', { name: '長時間握滑鼠／打字' }).click();

  await expect(tabs).toBeHidden();
  const problem = page.getByRole('region', { name: '常見問題內容' });
  await expect(problem.getByRole('heading', { name: '長時間握滑鼠／打字' })).toBeVisible();
  await expect(problem.getByText('草稿・未經專業審核')).toBeVisible();

  await page.getByRole('button', { name: '← 返回常見問題' }).click();

  await expect(tabs).toBeVisible();
  await expect(tabs.getByRole('tab', { name: '常見問題' })).toHaveAttribute('aria-selected', 'true');
});

test('常見問題 → 步驟部位 → 相關肌肉 → 一路返回到常見問題列表', async ({ page }) => {
  await page.goto('/');
  const mode = page.getByRole('combobox', { name: '顯示模式' });
  await mode.selectOption('肌肉・淺層');
  await page.getByRole('tab', { name: '常見問題' }).click();
  await page.getByRole('navigation', { name: '常見問題' }).getByRole('button', { name: '長時間握滑鼠／打字' }).click();

  await page.getByRole('list', { name: '按摩順序' }).getByRole('button', { name: '前臂背側' }).click();

  const area = page.getByRole('region', { name: '部位資訊' });
  await expect(area.getByRole('heading', { name: '前臂背側' })).toBeVisible();
  await expect(mode).toHaveValue('按摩部位');

  await area.getByRole('tab', { name: '基礎解剖' }).click();
  await area.getByRole('list', { name: '相關肌肉' }).getByRole('button', { name: /旋後肌/ }).click();
  await expect(page.getByRole('region', { name: '肌肉資訊' }).getByRole('heading', { name: /旋後肌/ })).toBeVisible();

  await page.getByRole('button', { name: '← 返回前臂背側' }).click();
  await page.getByRole('button', { name: '← 返回長時間握滑鼠／打字' }).click();
  await expect(page.getByRole('region', { name: '常見問題內容' })).toBeVisible();

  await page.getByRole('button', { name: '← 返回常見問題' }).click();
  await expect(page.getByRole('navigation', { name: '常見問題' })).toBeVisible();
});

test('點回家拉伸會選取部位並直接打開拉伸教學分頁', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: '常見問題' }).click();
  await page.getByRole('navigation', { name: '常見問題' }).getByRole('button', { name: '長時間握滑鼠／打字' }).click();

  await page.getByRole('list', { name: '回家拉伸' }).getByRole('button', { name: '屈腕肌伸展' }).click();

  const area = page.getByRole('region', { name: '部位資訊' });
  await expect(area.getByRole('heading', { name: '前臂掌側' })).toBeVisible();
  await expect(area.getByRole('tab', { name: '拉伸教學' })).toHaveAttribute('aria-selected', 'true');
  await expect(area.getByRole('heading', { name: '屈腕肌伸展' })).toBeVisible();
});

test('手法卡片與常見問題顯示研究實證：等級、說明與小字來源連結', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('腰');
  await page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '腰', exact: true }).click();

  const evidence = page.getByRole('region', { name: '部位資訊' }).getByRole('complementary', { name: '研究實證' }).first();
  await expect(evidence.getByText('研究：初步')).toBeVisible();
  // 預設收起：看得到等級，看不到說明與來源；點標題才展開
  const source = evidence.getByRole('link', { name: /Furlan 2015/ });
  await expect(source).toBeHidden();
  await evidence.getByText('研究實證').click();
  await expect(source).toBeVisible();
  await expect(source).toHaveAttribute('href', /^https:\/\//);
  await expect(source).toHaveAttribute('target', '_blank');

  await page.getByRole('button', { name: /返回清單/ }).click();
  await page.getByRole('tab', { name: '常見問題' }).click();
  await page.getByRole('navigation', { name: '常見問題' }).getByRole('button', { name: '長時間久坐' }).click();
  const problemEvidence = page.getByRole('complementary', { name: '研究怎麼說' });
  await problemEvidence.getByText('研究怎麼說').click();
  await expect(problemEvidence.getByText(/33%/)).toBeVisible();
});

test('間接證據標成「推論自相關研究」，展開後看得到標籤說明、推論說明與來源', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('手掌');
  await page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '手掌', exact: true }).click();

  const evidence = page.getByRole('region', { name: '部位資訊' }).getByRole('complementary', { name: '研究實證' }).first();
  await expect(evidence.getByText('推論自相關研究', { exact: true })).toBeVisible();
  await evidence.getByText('研究實證').click();
  await expect(evidence.getByText(/不代表效果大小/)).toBeVisible();
  await expect(evidence.getByText(/推論到/)).toBeVisible();
  await expect(evidence.getByRole('link', { name: /Ye 2011/ })).toHaveAttribute('href', /^https:\/\//);
});

test('切換頁籤會清除選取與返回歷程', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: '常見問題' }).click();
  await page.getByRole('navigation', { name: '常見問題' }).getByRole('button', { name: '長時間握滑鼠／打字' }).click();
  await page.getByRole('list', { name: '按摩順序' }).getByRole('button', { name: '手腕' }).click();

  await page.getByRole('combobox', { name: '顯示模式' }).selectOption('按摩部位');
  await page.getByRole('tab', { name: '清單' }).click();

  await expect(page.getByRole('navigation', { name: '部位清單' })).toBeVisible();
  await expect(page.getByRole('region', { name: '部位資訊' })).toHaveCount(0);
});
