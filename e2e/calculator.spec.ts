import { expect, test, type Page } from '@playwright/test';
import {
  calculate,
  calculateButton,
  COMMON_HAND,
  expectFreshCalculator,
  calculator,
  checkbox,
  clear,
  handsHeading,
  images,
  meld,
  message,
  open,
  pick,
  remove,
  resultHeading,
  resultRows,
  seatWind,
  toggle,
  turnPrevailingWind,
  turnSeatWind,
} from './screen';

const INCOMPLETE = "The hand isn't completed.";
const NO_KONG = 'There must be at least 1 Kong if Win by Kong is selected.';
const ONE_KONG = 'There must be at least 2 Kongs if Win by Double Kong is selected.';

async function expectRows(page: Page, rows: string[]) {
  await expect(resultRows(page)).toHaveText(rows, { useInnerText: true });
}

async function scoreMeldedHandSelfPickedAsSouth(page: Page) {
  await meld(page, 'Pong', 'B1');
  await pick(page, 'B2 B3 B4 C1 C2 C3 C4 C5 C6 D5 D5');
  await toggle(page, 'Self-Pick');
  await turnSeatWind(page, 1);
  await calculate(page);
  await expect(resultHeading(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await open(page, '');
});

test.describe('Calculate', () => {
  test('a concealed common hand, self-picked', async ({ page }) => {
    await pick(page, COMMON_HAND);
    await toggle(page, 'Self-Pick');
    await calculate(page);
    await expectRows(page, [
      'Common Hand +1',
      'Win From Wall +1',
      'No Flowers/Seasons +1',
      'Self-Pick +1',
      'Total Faans 4',
    ]);
  });

  test('an exposed chow of one suit, with the seat flower', async ({ page }) => {
    await meld(page, 'Chow', 'B1');
    await pick(page, 'B1 B1 B2 B2 B3 B3 B8 B8 B9 B9 B9 F1');
    await calculate(page);
    await expectRows(page, ['All One Suit +7', 'Flower/Season Of Own Wind +1', 'Total Faans 8']);
  });

  test('two exposed pongs, won by the last catch', async ({ page }) => {
    await meld(page, 'Pong', 'B1 B2');
    await pick(page, 'B3 B3 B3 B9 B9 B9 WEST WEST');
    await toggle(page, 'Win by Last Catch');
    await calculate(page);
    await expectRows(page, [
      'All in Triplets +3',
      'Mixed One Suit +3',
      'No Flowers/Seasons +1',
      'Win by Last Catch +1',
      'Self-Pick +1',
      'Total Faans 9',
    ]);
  });

  test('an exposed kong, won by kong', async ({ page }) => {
    await meld(page, 'Kong', 'B1');
    await pick(page, 'B2 B2 B2 B3 B3 B3 B8 B8 B9 B9 B9');
    await toggle(page, 'Win by Kong');
    await calculate(page);
    await expectRows(page, [
      'All in Triplets +3',
      'All One Suit +7',
      'No Flowers/Seasons +1',
      'Win by Kong +1',
      'Self-Pick +1',
      'Total Faans 13',
    ]);
  });

  test('triplets with a west and a dragon meld, in the west round', async ({ page }) => {
    await pick(page, 'WEST WEST WEST B2 B2 B2 WHITE WHITE WHITE C7 C7 C7 D5 D5');
    await turnPrevailingWind(page, 2);
    await turnSeatWind(page, 1);
    await calculate(page);
    await expectRows(page, [
      'All in Triplets +3',
      'Win From Wall +1',
      'Prevailing Wind +1',
      'A Meld of Dragon +1',
      'No Flowers/Seasons +1',
      'Total Faans 7',
    ]);
  });

  test('nine gates is a limit hand', async ({ page }) => {
    await pick(page, 'D1 D1 D1 D2 D3 D4 D5 D6 D7 D8 D9 D9 D9 D8 F2');
    await calculate(page);
    await expectRows(page, ['Nine Gates +10', 'Total Faans 10 (Limit Hand)']);
  });

  test('a trick hand loses', async ({ page }) => {
    await pick(page, 'D1 D2 D3 B1 B2 B4 C1 C2 C3 C4 C5 C6 D5 D5');
    await calculate(page);
    await expectRows(page, ['Trick Hand', 'You lose…']);
  });

  test('seven bonus tiles and no hand is a flower hand', async ({ page }) => {
    await pick(page, 'F1 F2 F3 F4 S1 S2 S3');
    await calculate(page);
    await expectRows(page, ['Flower Hands +3', 'Total Faans 3']);
  });

  test('a hand with no pattern and seven bonus tiles, then self-picked', async ({ page }) => {
    await pick(page, 'C1 C2 C3 C4 C5 C6 D1 D2 D3 B5 B5 B5 B2 B2 F1 F2 F3 F4 S2 S3 S4');
    await calculate(page);
    await expectRows(page, ['Win From Wall +1', 'Flower Hands +3', 'Total Faans 4']);
    await toggle(page, 'Self-Pick');
    await calculate(page);
    await expectRows(page, [
      'Win From Wall +1',
      'Flower Hands +3',
      'Self-Pick +1',
      'Total Faans 5',
    ]);
  });

  test('nine gates keeps the flower hand', async ({ page }) => {
    await pick(page, 'D1 D1 D1 D2 D3 D4 D5 D6 D7 D8 D9 D9 D9 D8 F1 F2 F3 F4 S2 S3 S4');
    await calculate(page);
    await expectRows(page, ['Nine Gates +10', 'Flower Hands +3', 'Total Faans 13 (Limit Hand)']);
  });
});

test('Clear empties the tiles and the result, and keeps winds and checkboxes', async ({ page }) => {
  await scoreMeldedHandSelfPickedAsSouth(page);
  await clear(page);
  await expect(images(page, 'BACK')).toHaveCount(14);
  await expect(resultHeading(page)).toHaveCount(0);
  await expect(seatWind(page)).toHaveAccessibleName('SOUTH');
  await expect(checkbox(page, 'Self-Pick')).toBeChecked();
});

test.describe('Error', () => {
  test('an incomplete hand won by kong shows both messages until Clear', async ({ page }) => {
    await pick(page, 'C1 C2');
    await toggle(page, 'Win by Kong');
    await calculate(page);
    await expect(message(page, INCOMPLETE)).toBeVisible();
    await expect(message(page, NO_KONG)).toBeVisible();
    await pick(page, 'C3');
    await expect(message(page, INCOMPLETE)).toBeVisible();
    await clear(page);
    await expect(message(page, INCOMPLETE)).toHaveCount(0);
    await expect(message(page, NO_KONG)).toHaveCount(0);
  });

  test('a complete hand after an error shows the result and no message', async ({ page }) => {
    await pick(page, 'C1');
    await calculate(page);
    await expect(message(page, INCOMPLETE)).toBeVisible();
    await pick(page, 'C2 C3 D1 D2 D3 B2 B3 B4 C4 C5 C6 D5 D5');
    await calculate(page);
    await expect(resultHeading(page)).toBeVisible();
    await expect(message(page, INCOMPLETE)).toHaveCount(0);
  });

  test('win by kong without a kong', async ({ page }) => {
    await pick(page, COMMON_HAND);
    await toggle(page, 'Win by Kong');
    await calculate(page);
    await expect(message(page, NO_KONG)).toBeVisible();
    await expect(calculateButton(page)).toHaveAccessibleDescription(new RegExp(NO_KONG));
    await expect(resultHeading(page)).toHaveCount(0);
  });

  test('win by double kong without a kong', async ({ page }) => {
    await pick(page, COMMON_HAND);
    await toggle(page, 'Win by Double Kong');
    await calculate(page);
    await expect(message(page, ONE_KONG)).toBeVisible();
    await expect(resultHeading(page)).toHaveCount(0);
  });

  test('win by double kong with one kong', async ({ page }) => {
    await meld(page, 'Kong', 'B1');
    await pick(page, 'B2 B2 B2 B3 B3 B3 B8 B8 B9 B9 B9');
    await toggle(page, 'Win by Double Kong');
    await calculate(page);
    await expect(message(page, ONE_KONG)).toBeVisible();
    await expect(resultHeading(page)).toHaveCount(0);
  });
});

test.describe('Change', () => {
  test('a checkbox, a wind or a tile change hides the result until Calculate', async ({ page }) => {
    await pick(page, COMMON_HAND);
    await calculate(page);
    await expect(resultHeading(page)).toBeVisible();
    await toggle(page, 'Self-Pick');
    await expect(resultHeading(page)).toHaveCount(0);
    await calculate(page);
    await expect(resultHeading(page)).toBeVisible();
    await turnPrevailingWind(page, 1);
    await expect(resultHeading(page)).toHaveCount(0);
    await calculate(page);
    await expect(resultHeading(page)).toBeVisible();
    await remove(page, 'D5');
    await expect(resultHeading(page)).toHaveCount(0);
    await expect(images(page, 'BACK')).toHaveCount(1);
  });

  test('clicking an exposed meld returns its three slots to the hand', async ({ page }) => {
    await meld(page, 'Pong', 'B1');
    await expect(images(page, 'BACK')).toHaveCount(11);
    await remove(page, 'B1');
    await expect(images(page, 'BACK')).toHaveCount(14);
    await expect(images(page, 'B1')).toHaveCount(1);
  });

  test('exposed melds read Chow, Pong, Kong and removing one keeps the others', async ({
    page,
  }) => {
    await meld(page, 'Kong', 'EAST');
    await meld(page, 'Chow', 'C1');
    await meld(page, 'Pong', 'B1');
    await expect(images(page, 'BACK')).toHaveCount(5);
    const melds = calculator(page).getByRole('button');
    await expect(melds.nth(0)).toHaveAccessibleName('C1C2C3');
    await expect(melds.nth(1)).toHaveAccessibleName('B1B1B1');
    await expect(melds.nth(2)).toHaveAccessibleName('EASTEASTEASTEAST');
    await remove(page, 'B1');
    await expect(melds.nth(0)).toHaveAccessibleName('C1C2C3');
    await expect(melds.nth(1)).toHaveAccessibleName('EASTEASTEASTEAST');
    await expect(images(page, 'BACK')).toHaveCount(8);
  });

  test('clicking a bonus tile removes it', async ({ page }) => {
    await pick(page, 'F1');
    await expect(images(page, 'F1')).toHaveCount(2);
    await remove(page, 'F1');
    await expect(images(page, 'F1')).toHaveCount(1);
  });
});

test.describe('Toggle', () => {
  test('one meld box at a time, and a second click clears it', async ({ page }) => {
    await toggle(page, 'Chow');
    await expect(checkbox(page, 'Chow')).toBeChecked();
    await toggle(page, 'Pong');
    await expect(checkbox(page, 'Chow')).not.toBeChecked();
    await expect(checkbox(page, 'Pong')).toBeChecked();
    await toggle(page, 'Pong');
    for (const name of ['Chow', 'Pong', 'Kong']) {
      await expect(checkbox(page, name)).not.toBeChecked();
    }
  });

  test('win by kong needs self-pick and rules out the others', async ({ page }) => {
    await toggle(page, 'Win by Kong');
    await expect(checkbox(page, 'Self-Pick')).toBeChecked();
    for (const name of ['Robbing Kong', 'Win by Last Catch', 'Win by Double Kong']) {
      await expect(checkbox(page, name)).toBeDisabled();
    }
    await toggle(page, 'Self-Pick');
    await expect(checkbox(page, 'Win by Kong')).not.toBeChecked();
    await expect(checkbox(page, 'Robbing Kong')).toBeEnabled();
  });

  test('robbing kong rules out self-pick', async ({ page }) => {
    await toggle(page, 'Robbing Kong');
    await expect(checkbox(page, 'Robbing Kong')).toBeChecked();
    await expect(checkbox(page, 'Self-Pick')).toBeDisabled();
  });
});

test.describe('Limits', () => {
  test('a fifth copy of a tile is ignored', async ({ page }) => {
    await pick(page, 'C1 C1 C1 C1 C1');
    await expect(images(page, 'C1')).toHaveCount(5);
    await expect(images(page, 'BACK')).toHaveCount(10);
  });

  test('a chow cannot start on an 8, a 9 or an honour', async ({ page }) => {
    await toggle(page, 'Chow');
    await pick(page, 'C8 C9 EAST');
    await expect(images(page, 'BACK')).toHaveCount(14);
  });

  test('a pong or a kong needs its tiles to be free', async ({ page }) => {
    await pick(page, 'C1 C1');
    await meld(page, 'Pong', 'C1');
    await expect(images(page, 'BACK')).toHaveCount(12);
    await remove(page, 'C1');
    await meld(page, 'Kong', 'C1');
    await expect(images(page, 'BACK')).toHaveCount(13);
  });

  test('a fifteenth tile is ignored and keeps the result', async ({ page }) => {
    await pick(page, COMMON_HAND);
    await calculate(page);
    await expect(resultHeading(page)).toBeVisible();
    const shown = await calculator(page).getByRole('img').count();
    await pick(page, 'C9');
    await expect(calculator(page).getByRole('img')).toHaveCount(shown);
    await expect(resultHeading(page)).toBeVisible();
  });

  test('a second copy of a bonus tile is ignored and keeps the result', async ({ page }) => {
    await pick(page, `F1 ${COMMON_HAND}`);
    await calculate(page);
    await expect(resultHeading(page)).toBeVisible();
    await pick(page, 'F1');
    await expect(images(page, 'F1')).toHaveCount(2);
    await expect(resultHeading(page)).toBeVisible();
  });
});

test('Calculate scrolls to the result every time and Clear scrolls back to the top', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 250 });
  await pick(page, COMMON_HAND);
  await calculate(page);
  await expect(resultRows(page).last()).toBeInViewport({ ratio: 1 });
  await expect(async () => {
    await page.mouse.wheel(0, -10000);
    await expect(handsHeading(page)).toBeInViewport({ timeout: 500 });
  }).toPass();
  await calculate(page);
  await expect(resultRows(page).last()).toBeInViewport({ ratio: 1 });
  await clear(page);
  await expect(handsHeading(page)).toBeInViewport();
});

test('Reload starts a fresh calculator', async ({ page }) => {
  await scoreMeldedHandSelfPickedAsSouth(page);
  await page.reload();
  await expectFreshCalculator(page);
});
