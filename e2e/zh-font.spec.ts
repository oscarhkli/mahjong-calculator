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
