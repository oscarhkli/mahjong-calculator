import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { build } from '../build';

const cases = [
  { base: '/', script: '/assets/app.js' },
  { base: '', script: '/assets/app.js' },
  { base: '/mahjong-calculator/', script: '/mahjong-calculator/assets/app.js' },
  { base: '/mahjong-calculator', script: '/mahjong-calculator/assets/app.js' },
];

describe('build', () => {
  it.each(cases)('serves the placeholder under base "$base"', async ({ base, script }) => {
    const outDir = mkdtempSync(join(tmpdir(), 'mc-build-'));
    await build({ base, outDir });

    const calculator = readFileSync(join(outDir, 'calculator/index.html'), 'utf8');
    const root = readFileSync(join(outDir, 'index.html'), 'utf8');

    expect(root).toBe(calculator);
    expect(calculator).toContain('<html lang="en">');
    expect(calculator).toMatch(/<title>[^<]+<\/title>/);
    expect(calculator).toContain('id="root"');
    expect(calculator).toContain(`src="${script}"`);
    expect(existsSync(join(outDir, 'assets/app.js'))).toBe(true);
  });
});
