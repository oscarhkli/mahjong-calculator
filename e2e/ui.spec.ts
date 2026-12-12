import { expect, test } from '@playwright/test';
import { calculator, checkbox, images, open, pick, remove } from './screen';

test('a keyboard user picks a tile and clears the hand', async ({ page }) => {
  await open(page, '');
  const palettePick = calculator(page).getByRole('button', { name: 'C1', exact: true }).first();
  await palettePick.focus();
  await expect(palettePick).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(images(page, 'C1')).toHaveCount(2);
  await expect(images(page, 'BACK')).toHaveCount(13);
  await expect(images(page, 'C1').first()).not.toHaveJSProperty('naturalWidth', 0);
  const logo = page.getByRole('banner').getByRole('img', { name: 'MJ101', exact: true });
  await expect(logo).not.toHaveJSProperty('naturalWidth', 0);

  await expect(
    calculator(page).getByRole('button', { name: 'Calculate', exact: true })
  ).toBeVisible();
  await expect(
    calculator(page).getByRole('button', { name: 'Seat WindEAST', exact: true })
  ).toBeVisible();
  const clear = calculator(page).getByRole('button', { name: 'Clear', exact: true });
  await clear.focus();
  await page.keyboard.press('Enter');
  await expect(images(page, 'BACK')).toHaveCount(14);
  await pick(page, 'C1');
  await expect(images(page, 'C1')).toHaveCount(2);
});

test('a keyboard user picks an exposed Chow and removes it', async ({ page }) => {
  await open(page, '');
  const chow = checkbox(page, 'Chow');
  await chow.focus();
  await page.keyboard.press('Space');
  await expect(chow).toBeChecked();
  const palettePick = calculator(page).getByRole('button', { name: 'C1', exact: true }).first();
  await palettePick.focus();
  await page.keyboard.press('Enter');
  await expect(images(page, 'BACK')).toHaveCount(11);
  const exposed = calculator(page).getByRole('button', { name: 'C1C2C3', exact: true });
  await exposed.focus();
  await page.keyboard.press('Enter');
  await expect(images(page, 'BACK')).toHaveCount(14);
});

test('clicking a hand tile removes it from the hand', async ({ page }) => {
  await open(page, '');
  await pick(page, 'C1 C2');
  await remove(page, 'C2');
  await expect(images(page, 'C2')).toHaveCount(1);
  await expect(images(page, 'BACK')).toHaveCount(13);
});

test('first load renders the calculator', async ({ page }) => {
  await open(page, '');
  await expect(images(page, 'BACK')).toHaveCount(14);
  await expect(
    calculator(page).getByRole('heading', { name: 'Exposed', exact: true })
  ).toBeVisible();
});

test('a phone visitor opens and closes the menu', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, '');
  const menu = page.getByRole('button', { name: 'Toggle Menu', exact: true });
  const close = page.getByRole('button', { name: 'Close Menu', exact: true });
  const link = page.getByRole('link', { name: 'Score Calculator', exact: true });
  await menu.click();
  await expect(link).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
  await menu.click();
  await close.click();
  await expect(link).toBeHidden();
  await menu.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(close).toBeHidden();
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(close).toBeHidden();
});
