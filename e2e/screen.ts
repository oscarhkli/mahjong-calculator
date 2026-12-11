import { expect, type Locator, type Page } from '@playwright/test';

export const COMMON_HAND = 'D1 D2 D3 B2 B3 B4 C1 C2 C3 C4 C5 C6 D5 D5';

export async function open(page: Page, path: '' | 'about') {
  await page.goto(path);
}

export function calculator(page: Page) {
  return page.getByRole('main').last();
}

export function images(page: Page, name: string) {
  return calculator(page).getByRole('img', { name, exact: true });
}

export function checkbox(page: Page, name: string) {
  return calculator(page).getByRole('checkbox', { name, exact: true });
}

export function resultRows(page: Page) {
  return calculator(page).getByRole('row');
}

export function resultHeading(page: Page) {
  return calculator(page).getByRole('heading', { name: 'Result', exact: true });
}

export function message(page: Page, text: string) {
  return calculator(page).getByText(text);
}

export function handsHeading(page: Page) {
  return calculator(page).getByRole('heading', { name: 'Hands', exact: true });
}

export function calculateButton(page: Page) {
  return calculator(page).getByRole('button').nth(-2);
}

function prevailingWind(page: Page) {
  return calculator(page).getByRole('img').nth(-2);
}

export function seatWind(page: Page) {
  return calculator(page).getByRole('img').nth(-1);
}

async function click(target: Locator) {
  await target.click({ force: true });
}

export async function pick(page: Page, tiles: string) {
  for (const code of tiles.split(' ')) {
    const winds = [
      await prevailingWind(page).getAttribute('alt'),
      await seatWind(page).getAttribute('alt'),
    ];
    const k = winds.filter(alt => alt === code).length;
    await click(images(page, code).nth(-1 - k));
  }
}

export async function remove(page: Page, code: string) {
  await click(images(page, code).first());
}

export async function meld(page: Page, kind: 'Chow' | 'Pong' | 'Kong', tiles: string) {
  await toggle(page, kind);
  await pick(page, tiles);
  await toggle(page, kind);
}

export async function toggle(page: Page, label: string) {
  await calculator(page).getByText(label, { exact: true }).first().click();
}

export async function turnPrevailingWind(page: Page, times: number) {
  for (let i = 0; i < times; i++) {
    await click(prevailingWind(page));
  }
}

export async function turnSeatWind(page: Page, times: number) {
  for (let i = 0; i < times; i++) {
    await click(seatWind(page));
  }
}

export async function calculate(page: Page) {
  await calculateButton(page).click();
}

export async function clear(page: Page) {
  await calculator(page).getByRole('button').nth(-1).click();
}

export async function expectFreshCalculator(page: Page) {
  await expect(images(page, 'BACK')).toHaveCount(14);
  await expect(resultHeading(page)).toHaveCount(0);
  await expect(prevailingWind(page)).toHaveAccessibleName('EAST');
  await expect(seatWind(page)).toHaveAccessibleName('EAST');
  await expect(checkbox(page, 'Self-Pick')).not.toBeChecked();
}

export async function scoreSelfPickedHandAsSouth(page: Page) {
  await pick(page, COMMON_HAND);
  await toggle(page, 'Self-Pick');
  await turnSeatWind(page, 1);
  await calculate(page);
  await expect(resultHeading(page)).toBeVisible();
}
