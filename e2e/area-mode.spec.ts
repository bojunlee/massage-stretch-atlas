import { expect, test } from '@playwright/test';

test('預設是按摩部位模式，從部位清單選取前臂背側看到教學', async ({ page }) => {
  await page.goto('/');
  const mode = page.getByRole('combobox', { name: '顯示模式' });
  const list = page.getByRole('navigation', { name: '部位清單' });

  await expect(mode).toHaveValue('按摩部位');
  await expect(mode.getByRole('option')).toHaveText(['按摩部位', '肌肉・淺層', '肌肉・深層']);

  await list.getByRole('button', { name: /^手臂\s*\d+$/ }).click();
  await list.getByRole('button', { name: '前臂背側' }).click();

  const info = page.getByRole('region', { name: '部位資訊' });
  await expect(info.getByRole('heading', { name: '前臂背側' })).toBeVisible();
  await expect(info.getByText('草稿・未經專業審核')).toBeVisible();
  await expect(info.getByRole('tab', { name: '按摩教學' })).toHaveAttribute('aria-selected', 'true');
  await info.getByRole('tab', { name: '拉伸教學' }).click();
  await expect(info.getByRole('heading', { name: '伸腕肌伸展' })).toBeVisible();

  await page.getByRole('button', { name: '返回清單' }).click();
  await expect(list).toBeVisible();
});

test('用俗名搜尋部位', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('小手臂');

  await expect(page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '前臂背側' })).toBeVisible();
});

test('部位 → 基礎解剖 → 相關肌肉 → 返回部位 → 返回清單', async ({ page }) => {
  await page.goto('/');
  const mode = page.getByRole('combobox', { name: '顯示模式' });
  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('小手臂');
  await page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '前臂背側' }).click();

  const area = page.getByRole('region', { name: '部位資訊' });
  await area.getByRole('tab', { name: '基礎解剖' }).click();
  await expect(area.getByText('肱骨外上髁', { exact: false }).first()).toBeVisible();
  await area.getByRole('list', { name: '相關肌肉' }).getByRole('button', { name: /旋後肌/ }).click();

  const muscle = page.getByRole('region', { name: '肌肉資訊' });
  await expect(muscle.getByRole('heading', { name: /旋後肌/ })).toBeVisible();
  await expect(mode).toHaveValue('肌肉・深層');

  await page.getByRole('button', { name: '← 返回前臂背側' }).click();

  await expect(area.getByRole('heading', { name: '前臂背側' })).toBeVisible();
  await expect(area.getByRole('tab', { name: '基礎解剖' })).toHaveAttribute('aria-selected', 'true');
  await expect(mode).toHaveValue('按摩部位');

  await page.getByRole('button', { name: '← 返回清單' }).click();

  await expect(page.getByRole('navigation', { name: '部位清單' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: '搜尋部位' })).toHaveValue('小手臂');
});

test('從相關肌肉跳轉後用下拉選單切換模式，返回按鈕回到「返回清單」', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('小手臂');
  await page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '前臂背側' }).click();
  await page.getByRole('tab', { name: '基礎解剖' }).click();
  await page.getByRole('list', { name: '相關肌肉' }).getByRole('button', { name: /肱橈肌/ }).click();

  await page.getByRole('combobox', { name: '顯示模式' }).selectOption('肌肉・深層');
  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('菱形');
  await page.getByRole('navigation', { name: '肌肉清單' }).getByRole('button', { name: /菱形肌/ }).click();

  await expect(page.getByRole('button', { name: '← 返回清單' })).toBeVisible();
});

test('部位清單依分類收合，標題顯示數量，共 27 個部位', async ({ page }) => {
  await page.goto('/');
  const list = page.getByRole('navigation', { name: '部位清單' });
  const toggles = list.getByRole('button', { expanded: false });

  await expect(toggles).toHaveText([/頸肩\s*3/, /背\s*3/, /腰臀\s*3/, /手臂\s*8/, /腿\s*9/, /胸\s*1/]);
  await expect(list.getByRole('button', { name: '後頸與肩上' })).toBeHidden();

  await list.getByRole('button', { name: /^頸肩\s*\d+$/ }).click();

  await expect(list.getByRole('button', { name: '後頸與肩上' })).toBeVisible();
});

test('用俗名找到臀，看到草稿標籤與按摩、拉伸、基礎解剖三個分頁', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('屁股');
  await page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '臀' }).click();

  const info = page.getByRole('region', { name: '部位資訊' });
  await expect(info.getByRole('heading', { name: '臀' })).toBeVisible();
  await expect(info.getByText('草稿・未經專業審核')).toBeVisible();
  await expect(info.getByRole('tab')).toHaveText(['按摩教學', '拉伸教學', '基礎解剖']);
  await expect(info.getByText('內容建置中')).toHaveCount(0);
});

test('部位模式搜到肌肉名稱時提示切換到肌肉模式，都找不到時顯示找不到', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: '搜尋部位' });
  const list = page.getByRole('navigation', { name: '部位清單' });

  await search.fill('斜方肌');
  await expect(list.getByText('這是肌肉名稱，請切換到肌肉模式')).toBeVisible();

  await search.fill('不存在的東西');
  await expect(list.getByText('找不到符合的部位')).toBeVisible();
});

test('按摩部位模式不顯示隱藏按鈕，切到肌肉模式才出現', async ({ page }) => {
  await page.goto('/');
  const viewer = page.getByRole('region', { name: '3D 模型' });

  await expect(viewer.getByRole('button', { name: '隱藏這塊肌肉' })).toHaveCount(0);
  await expect(viewer.getByRole('button', { name: '全部顯示' })).toHaveCount(0);

  await viewer.getByRole('combobox', { name: '顯示模式' }).selectOption('肌肉・淺層');

  await expect(viewer.getByRole('button', { name: '隱藏這塊肌肉' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: '肌肉清單' })).toBeVisible();
});

test('切換顯示模式會清除選取與搜尋關鍵字', async ({ page }) => {
  await page.goto('/');
  const mode = page.getByRole('combobox', { name: '顯示模式' });

  await page.getByRole('searchbox', { name: '搜尋部位' }).fill('前臂');
  await page.getByRole('navigation', { name: '部位清單' }).getByRole('button', { name: '前臂背側' }).click();
  await expect(page.getByRole('region', { name: '部位資訊' })).toBeVisible();

  await mode.selectOption('肌肉・淺層');

  await expect(page.getByRole('region', { name: '部位資訊' })).toHaveCount(0);
  await expect(page.getByRole('searchbox', { name: '搜尋肌肉' })).toHaveValue('');

  await page.getByRole('searchbox', { name: '搜尋肌肉' }).fill('菱形');
  await mode.selectOption('按摩部位');

  await expect(page.getByRole('searchbox', { name: '搜尋部位' })).toHaveValue('');
});
