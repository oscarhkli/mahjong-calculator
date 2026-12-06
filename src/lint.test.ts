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

  it('accepts an empty module', async () => {
    expect(await ruleIds('src/scoring/index.ts', 'export {};\n')).toEqual([]);
  });
});
