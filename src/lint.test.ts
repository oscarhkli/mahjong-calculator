import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function ruleIds(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(m => m.ruleId);
}

describe('lint config', () => {
  it.each(["import 'react';", "import 'react-dom/client';", "import '../ui/app';"])(
    'scoring may not %s',
    async code => {
      expect(await ruleIds('src/scoring/index.ts', `${code}\nexport {};\n`)).toContain(
        'no-restricted-imports'
      );
    }
  );

  it('rejects an image without alt text', async () => {
    const code = 'export const A = () => <img src="x" />;\n';
    expect(await ruleIds('src/ui/app.tsx', code)).toContain('jsx-a11y/alt-text');
  });

  it('rejects a hook inside a condition', async () => {
    const code =
      "import { useState } from 'react';\nexport function A({ on }: { on: boolean }) {\n  if (on) {\n    useState(0);\n  }\n  return null;\n}\n";
    expect(await ruleIds('src/ui/app.tsx', code)).toContain('react-hooks/rules-of-hooks');
  });

  it.each([
    'export const A = () => <p>Hello</p>;',
    "export const A = () => <p>{'Hello'}</p>;",
    'export const A = () => <p>{`Hello`}</p>;',
    "export const A = () => <><i />{'Hello'}</>;",
    'export const A = () => <img alt="Hello" src="x" />;',
    'export const A = () => <img alt={\'Hello\'} src="x" />;',
    'export const A = () => <button aria-label="Hello" type="button" />;',
    'export const A = () => <a href="x" title="Hello">x</a>;',
    'export const A = () => <input placeholder="Hello" />;',
  ])('a component may not hold English text: %s', async code => {
    expect(await ruleIds('src/ui/app.tsx', `${code}\n`)).toContain('no-restricted-syntax');
  });

  it.each([
    'export const A = ({ d }: Props) => <p>{d.name}</p>;',
    'export const A = ({ d }: Props) => <p>\n  {d.name} {d.name}\n</p>;',
    'export const A = ({ d }: Props) => <img alt={d.name} src="x" />;',
    'export const A = ({ d }: Props) => <button aria-label={d.name} type="button" />;',
    'export const A = ({ d }: Props) => <a href="x" title={d.name}>{d.name}</a>;',
    'export const A = ({ d }: Props) => <input placeholder={d.name} />;',
  ])('a component may show dictionary text: %s', async code => {
    const source = `interface Props {\n  readonly d: { readonly name: string };\n}\n${code}\n`;
    expect(await ruleIds('src/ui/app.tsx', source)).toEqual([]);
  });

  it('accepts an empty module', async () => {
    expect(await ruleIds('src/scoring/index.ts', 'export {};\n')).toEqual([]);
  });
});

const SPEC = 'e2e/calculator.spec.ts';
const SCREEN = 'e2e/screen.ts';

function journey(body: string) {
  return `import { expect, test } from '@playwright/test';\n\ntest('t', async ({ page }) => {\n  ${body}\n  await expect(page).toHaveTitle('t');\n});\n`;
}

describe('journey lint', () => {
  it.each([
    "await page.getByTestId('a').click();",
    "await page.getByAltText('a').click();",
    "await page.getByLabel('a').click();",
    "await page.locator('a').click();",
    "await page.$('a');",
    "await page.$$('a');",
    'await page.evaluate(() => 1);',
    "await page.waitForSelector('a');",
    'await page.screenshot();',
    'await expect(page).toHaveScreenshot();',
    'test.skip();',
    'test.fixme();',
    "test.only('u', () => undefined);",
    "test.describe.skip('u', () => undefined);",
    "test.describe.only('u', () => undefined);",
    "await page.getByRole('img').click({ force: true });",
    "await page.goto('calculator');",
  ])('a spec may not %s', async body => {
    expect(await ruleIds(SPEC, journey(body))).toContain('no-restricted-syntax');
  });

  it('the screen helper may not use getByTestId', async () => {
    expect(await ruleIds(SCREEN, journey("await page.getByTestId('a').click();"))).toContain(
      'no-restricted-syntax'
    );
  });

  it('a spec may use getByRole', async () => {
    expect(await ruleIds(SPEC, journey("await page.getByRole('button').click();"))).toEqual([]);
  });

  it('the screen helper may force a click', async () => {
    const body = "await page.getByRole('img').click({ force: true });";
    expect(await ruleIds(SCREEN, journey(body))).toEqual([]);
  });
});
