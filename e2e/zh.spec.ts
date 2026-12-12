import { expect, test, type Page } from '@playwright/test';
import {
  calculate,
  calculator,
  message,
  meld,
  open,
  pick,
  resultRows,
  toggle,
  turnSeatWind,
} from './screen';

const INCOMPLETE = '未完成組牌';
const NO_KONG = '槓上自摸時翻面必需有最少一組槓子';

const ABOUT = [
  '當朋友聚在家中，四人一檯，打麻雀無疑是香港人最經典的娛樂活動。',
  '「東南西北大四喜，紅中白板大三元。」',
  '「寧叫卡窿，莫叫對碰。」',
  '熟悉的麻雀金句人人會說，但說到計番，卻不是每個人都精通。香港麻雀的計番方法繁複。大多時候，我們都依賴一位「計分高手」朋友來幫忙，但萬一這次「高手」不在場，該怎麼辦？',
  'Mahjong101幫到你！',
  '只要輸入你的手牌、碰槓牌等其他條件，Mahjong101即可快速計算出你的番數，並呈現詳細計番結果，讓你輕鬆了解計番細節，從此，你不再需要擔心不懂計番，讓雀局輕鬆愉快！',
];

const heading = (page: Page, name: string) =>
  calculator(page).getByRole('heading', { name, exact: true });

async function expectText(page: Page, texts: string[]) {
  for (const text of texts) {
    await expect(calculator(page).getByText(text, { exact: true }).first()).toBeVisible();
  }
}

test.use({ locale: 'zh-HK' });

test('a scored hand with a Pong and self-pick reads in Chinese', async ({ page }) => {
  await open(page, '');
  for (const name of ['手牌', '翻面', '花牌', '額外食糊條件']) {
    await expect(heading(page, name)).toBeVisible();
  }
  await expectText(page, ['圈風', '門風', '上', '碰', '槓']);
  await expectText(page, ['自摸', '海底撈月', '搶槓', '槓上自摸', '槓上槓自摸']);
  await meld(page, '碰', 'B1');
  await pick(page, 'B2 B3 B4 C1 C2 C3 C4 C5 C6 D5 D5');
  await toggle(page, '自摸');
  await turnSeatWind(page, 1);
  await calculate(page);
  await expect(heading(page, '結果')).toBeVisible();
  await expect(resultRows(page)).toHaveText(['無花 +1', '自摸 +1', '總番數 2'], {
    useInnerText: true,
  });
});

test('a limit hand says so', async ({ page }) => {
  await open(page, '');
  await pick(page, 'D1 D1 D1 D2 D3 D4 D5 D6 D7 D8 D9 D9 D9 D8');
  await calculate(page);
  await expect(resultRows(page).filter({ hasText: '九子連環' })).toBeVisible();
  await expect(resultRows(page).last()).toContainText('例牌');
});

test('a trick hand loses', async ({ page }) => {
  await open(page, '');
  await pick(page, 'D1 D2 D3 B1 B2 B4 C1 C2 C3 C4 C5 C6 D5 D5');
  await calculate(page);
  await expect(resultRows(page)).toHaveText(['詐糊', '失敗⋯⋯'], { useInnerText: true });
});

test('an incomplete hand won by kong shows both messages', async ({ page }) => {
  await open(page, '');
  await pick(page, 'C1 C2');
  await toggle(page, '槓上自摸');
  await calculate(page);
  await expect(message(page, INCOMPLETE)).toBeVisible();
  await expect(message(page, NO_KONG)).toBeVisible();
});

test('About reads in Chinese', async ({ page }) => {
  await open(page, 'about');
  await expect(page.getByRole('heading', { name: '關於Mahjong101' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('paragraph')).toHaveText(ABOUT);
  await expect(page.getByRole('link', { name: '關於', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '計番器', exact: true })).toBeVisible();
});

test('choosing English stays after a reload', async ({ page }) => {
  await open(page, '');
  await expect(heading(page, '手牌')).toBeVisible();
  await page.getByRole('combobox').selectOption({ label: 'English' });
  await expect(heading(page, 'Hands')).toBeVisible();
  await page.reload();
  await expect(heading(page, 'Hands')).toBeVisible();
});
