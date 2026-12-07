import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const cases = [
  { base: '/', assets: '/assets/' },
  { base: '', assets: '/assets/' },
  { base: '/mahjong-calculator', assets: '/mahjong-calculator/assets/' },
];

describe('vite build', () => {
  let outDir = '';
  afterEach(() => {
    rmSync(outDir, { recursive: true, force: true });
  });

  it.each(cases)(
    'serves the placeholder under BASE_PATH "$base"',
    ({ base, assets }) => {
      outDir = mkdtempSync(join(tmpdir(), 'mc-build-'));
      execFileSync('node_modules/.bin/vite', ['build', '--outDir', outDir, '--logLevel', 'error'], {
        env: { ...process.env, BASE_PATH: base },
      });

      const calculator = readFileSync(join(outDir, 'calculator/index.html'), 'utf8');
      const root = readFileSync(join(outDir, 'index.html'), 'utf8');
      const script = /<script type="module" crossorigin src="([^"]+)"/.exec(calculator)?.[1] ?? '';

      expect(root).toBe(calculator);
      expect(calculator).toContain('<html lang="en">');
      expect(calculator).toMatch(/<title>[^<]+<\/title>/);
      expect(calculator).toContain('id="root"');
      expect(script.startsWith(assets)).toBe(true);
      expect(existsSync(join(outDir, 'assets', script.slice(assets.length)))).toBe(true);
    },
    30_000
  );
});
