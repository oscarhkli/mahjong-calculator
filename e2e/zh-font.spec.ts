import { expect, test } from '@playwright/test';
import { calculator, open } from './screen';

test.use({ locale: 'zh-HK' });

test('Chinese text uses LXGW WenKai Mono TC and the footer keeps Inter', async ({ page }) => {
  const chineseSlice = page.waitForResponse(/lxgw-wenkai-mono-tc-\d+-400-normal-[\w-]+\.woff2$/);
  await open(page, '');
  expect((await chineseSlice).ok()).toBe(true);
  await expect(calculator(page).getByRole('heading', { name: '手牌' })).toHaveCSS(
    'font-family',
    /LXGW WenKai Mono TC/
  );
  await expect(page.getByRole('contentinfo')).toHaveCSS('font-family', /Inter/);
});

test.describe('English visit', () => {
  test.use({ locale: 'en-GB' });

  test('loads no Chinese font stylesheet', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', request => requested.push(request.url()));
    await open(page, '');
    await expect(calculator(page).getByRole('heading', { name: 'Hands' })).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(requested.filter(url => /zh-font|lxgw/.test(url))).toEqual([]);
  });
});
