import { expect, test } from '@playwright/test';
import { calculator, images, open, pick, remove } from './screen';

test('a keyboard user picks a tile and clears the hand', async ({ page }) => {
  await open(page, 'calculator');
  const palettePick = calculator(page).getByRole('button', { name: 'C1', exact: true }).first();
  await palettePick.focus();
  await expect(palettePick).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(images(page, 'C1')).toHaveCount(2);
  await expect(images(page, 'BACK')).toHaveCount(13);
  await expect(images(page, 'C1').first()).not.toHaveJSProperty('naturalWidth', 0);
  const logo = page.getByRole('banner').getByRole('img', { name: 'MJ101', exact: true });
  await expect(logo).not.toHaveJSProperty('naturalWidth', 0);

  const clear = calculator(page).getByRole('button', { name: 'Clear', exact: true });
  await clear.focus();
  await page.keyboard.press('Enter');
  await expect(images(page, 'BACK')).toHaveCount(14);
  await pick(page, 'C1');
  await expect(images(page, 'C1')).toHaveCount(2);
});

test('clicking a hand tile removes it from the hand', async ({ page }) => {
  await open(page, 'calculator');
  await pick(page, 'C1 C2');
  await remove(page, 'C2');
  await expect(images(page, 'C2')).toHaveCount(1);
  await expect(images(page, 'BACK')).toHaveCount(13);
});

test('first load opens the calculator from the nav link', async ({ page }) => {
  await open(page, '');
  await expect(images(page, 'BACK')).toHaveCount(14);
  await page.getByRole('link', { name: 'Score Calculator', exact: true }).click();
  await expect(page).toHaveURL(/\/calculator\/$/);
  await expect(images(page, 'BACK')).toHaveCount(14);
});
