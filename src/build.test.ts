import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { tileCodes } from './ui/tiles';

const cases = [
  { base: '/', prefix: '/' },
  { base: '', prefix: '/' },
  { base: '/mahjong-calculator', prefix: '/mahjong-calculator/' },
];

const ASSET_REFERENCE = /(?:\/[\w.-]+)*\/assets\/[\w.-]+/g;
const CSS_URL = /url\(["']?([^"')]+)["']?\)/g;
const FONTS = ['inter-latin-wght-normal', 'permanent-marker-latin-400-normal'];

describe('vite build', () => {
  let outDir = '';
  afterEach(() => {
    rmSync(outDir, { recursive: true, force: true });
  });

  it.each(cases)(
    'serves the calculator under BASE_PATH "$base"',
    ({ base, prefix }) => {
      const assets = `${prefix}assets/`;
      outDir = mkdtempSync(join(tmpdir(), 'mc-build-'));
      execFileSync('node_modules/.bin/vite', ['build', '--outDir', outDir, '--logLevel', 'error'], {
        env: { ...process.env, BASE_PATH: base },
      });

      const calculator = readFileSync(join(outDir, 'index.html'), 'utf8');
      const script = /<script type="module" crossorigin src="([^"]+)"/.exec(calculator)?.[1] ?? '';

      expect(existsSync(join(outDir, 'calculator'))).toBe(false);
      expect(calculator).toContain('<html lang="en">');
      expect(calculator).toMatch(/<title>[^<]+<\/title>/);
      expect(calculator).toContain('id="root"');
      expect(script.startsWith(assets)).toBe(true);
      expect(existsSync(join(outDir, 'assets', script.slice(assets.length)))).toBe(true);

      const js = readFileSync(join(outDir, 'assets', script.slice(assets.length)), 'utf8');
      const files = [...tileCodes.map(code => [code, 'svg']), ['icon', 'png']];
      files.forEach(([name, ext]) => {
        const url =
          new RegExp(`["'\`](${assets}${name}-[\\w-]+\\.${ext})["'\`]`).exec(js)?.[1] ?? '';
        expect(url, `${name}.${ext}`).not.toBe('');
        expect(existsSync(join(outDir, url.slice(prefix.length)))).toBe(true);
      });
      expect(js).toMatch(new RegExp(`href:\\s*["'\`]${prefix}["'\`]`));
      [...calculator.matchAll(ASSET_REFERENCE), ...js.matchAll(ASSET_REFERENCE)].forEach(
        ([ref]) => {
          expect(ref.startsWith(assets), ref).toBe(true);
          expect(existsSync(join(outDir, ref.slice(prefix.length))), ref).toBe(true);
        }
      );

      const css = readdirSync(join(outDir, 'assets'))
        .filter(name => name.endsWith('.css'))
        .map(name => readFileSync(join(outDir, 'assets', name), 'utf8'))
        .join('');
      const cssUrls = [...css.matchAll(CSS_URL)].map(match => String(match[1]));
      cssUrls.forEach(url => {
        expect(url.startsWith(assets), url).toBe(true);
        expect(existsSync(join(outDir, url.slice(prefix.length))), url).toBe(true);
      });
      FONTS.forEach(font => {
        const found = cssUrls.filter(
          url => url.startsWith(`${assets}${font}-`) && url.endsWith('.woff2')
        );
        expect(found, font).toHaveLength(1);
      });
    },
    30_000
  );
});
