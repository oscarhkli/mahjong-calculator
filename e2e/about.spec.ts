import { expect, test } from '@playwright/test';
import { expectFreshCalculator, open, scoreSelfPickedHandAsSouth } from './screen';

test('About and back starts a fresh calculator', async ({ page }) => {
  await open(page, 'calculator');
  await scoreSelfPickedHandAsSouth(page);
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'About Mahjong101' })).toBeVisible();
  await page.getByRole('link', { name: 'Score Calculator', exact: true }).click();
  await expectFreshCalculator(page);
});

test('About shows its heading and four paragraphs, also after a reload', async ({ page }) => {
  await open(page, 'about');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'About Mahjong101' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('paragraph')).toHaveCount(4);
});
