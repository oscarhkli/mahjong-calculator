import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview, type PreviewServer } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tileCodes } from './ui/tiles';

const cases = [
  { base: '/', prefix: '/' },
  { base: '', prefix: '/' },
  { base: '/mahjong-calculator', prefix: '/mahjong-calculator/' },
];

const ASSET_REFERENCE = /(?:\/[\w.-]+)*\/assets\/[\w.-]+/g;
const CSS_URL = /url\(["']?([^"')]+)["']?\)/g;
const FONTS = [
  'inter-latin-wght-normal',
  'permanent-marker-latin-400-normal',
  'lxgw-wenkai-mono-tc-latin-400-normal',
  'lxgw-wenkai-mono-tc-latin-700-normal',
];
const STYLESHEET = /<link rel="stylesheet" crossorigin href="([^"]+)"/g;

const statuses = [
  { path: '', status: 200 },
  { path: 'about', status: 200 },
  { path: 'sitemap.xml', status: 200 },
  { path: 'sitemap-0.xml', status: 200 },
  { path: 'robots.txt', status: 200 },
  { path: 'opengraph-image.png', status: 200 },
  { path: 'twitter-image.png', status: 200 },
  { path: 'calculator', status: 404 },
  { path: 'about/', status: 404 },
];

const SITE = 'https://mahjong.oscarhkli.com';
const DESCRIPTION = 'Enjoy Mahjong without complicated score calcuations';
const pages = [
  { file: 'index.html', title: 'Score Calculator | Mahjong101', address: `${SITE}/` },
  { file: 'about.html', title: 'About | Mahjong101', address: `${SITE}/about` },
];

function headTags(prefix: string, title: string, address: string) {
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${DESCRIPTION}" />`,
    '<meta name="author" content="Oscar Li" />',
    '<link rel="author" href="https://oscarhkli.com" />',
    `<link rel="canonical" href="${address}" />`,
    '<meta property="og:title" content="Mahjong101" />',
    `<meta property="og:description" content="${DESCRIPTION}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${address}" />`,
    `<meta property="og:image" content="${SITE}/opengraph-image.png" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:title" content="Mahjong101" />',
    `<meta name="twitter:description" content="${DESCRIPTION}" />`,
    `<meta name="twitter:image" content="${SITE}/twitter-image.png" />`,
    `<link rel="icon" href="${prefix}favicon.ico" sizes="any" />`,
    `<link rel="icon" type="image/png" href="${prefix}favicon-16x16.png" sizes="16x16" />`,
    `<link rel="icon" type="image/png" href="${prefix}favicon-32x32.png" sizes="32x32" />`,
    `<link rel="apple-touch-icon" href="${prefix}apple-touch-icon.png" />`,
  ];
}

const ICONS = ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png'];

describe('vite build', () => {
  let outDir = '';
  let server: PreviewServer | undefined;
  afterEach(async () => {
    await server?.close();
    vi.unstubAllEnvs();
    rmSync(outDir, { recursive: true, force: true });
  });

  it.each(cases)(
    'serves the calculator under BASE_PATH "$base"',
    async ({ base, prefix }) => {
      const assets = `${prefix}assets/`;
      outDir = mkdtempSync(join(tmpdir(), 'mc-build-'));
      execFileSync('node_modules/.bin/vite', ['build', '--outDir', outDir, '--logLevel', 'error'], {
        env: { ...process.env, BASE_PATH: base },
      });

      const calculator = readFileSync(join(outDir, 'index.html'), 'utf8');
      const script = /<script type="module" crossorigin src="([^"]+)"/.exec(calculator)?.[1] ?? '';

      expect(existsSync(join(outDir, 'calculator'))).toBe(false);
      expect(calculator).toContain('<html lang="en">');
      expect(calculator).toContain('id="root"');
      expect(script.startsWith(assets)).toBe(true);
      expect(existsSync(join(outDir, 'assets', script.slice(assets.length)))).toBe(true);

      const js = readFileSync(join(outDir, 'assets', script.slice(assets.length)), 'utf8');
      const images = ['icon', 'kofi'].map(name => [name, 'png']);
      const files = [...tileCodes.map(code => [code, 'svg']), ...images];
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
      expect(css, 'one theme only').not.toMatch(/prefers-color-scheme|light-dark\(/);
      expect(css).toContain('color-scheme:dark');
      FONTS.forEach(font => {
        const found = cssUrls.filter(
          url => url.startsWith(`${assets}${font}-`) && url.endsWith('.woff2')
        );
        expect(found, font).toHaveLength(1);
      });

      pages.forEach(({ file, title, address }) => {
        const html = readFileSync(join(outDir, file), 'utf8').replace(/\s+/g, ' ');
        expect(html).toContain(`src="${script}"`);
        const linked = [...html.matchAll(STYLESHEET)]
          .map(match => readFileSync(join(outDir, String(match[1]).slice(prefix.length)), 'utf8'))
          .join('');
        expect(linked, file).toContain('inter-latin-wght-normal');
        expect(linked, file).not.toContain('lxgw-wenkai');
        headTags(prefix, title, address).forEach(tag => {
          expect(html, file).toContain(tag);
        });
      });
      ICONS.forEach(icon => {
        expect(existsSync(join(outDir, icon)), icon).toBe(true);
      });
      const sitemap = readFileSync(join(outDir, 'sitemap-0.xml'), 'utf8');
      const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
      expect(addresses).toEqual([`${SITE}/`, `${SITE}/about`]);
      expect(readFileSync(join(outDir, 'sitemap.xml'), 'utf8')).toContain(
        '<loc>https://mahjong.oscarhkli.com/sitemap-0.xml</loc>'
      );
      expect(readFileSync(join(outDir, 'robots.txt'), 'utf8').split('\n')).toContain(
        'Sitemap: https://mahjong.oscarhkli.com/sitemap.xml'
      );

      vi.stubEnv('BASE_PATH', base);
      server = await preview({ build: { outDir }, preview: { port: 0 }, logLevel: 'error' });
      const site = server.resolvedUrls?.local[0] ?? '';
      for (const { path, status } of statuses) {
        const response = await fetch(new URL(path, site), { redirect: 'manual' });
        expect(response.status, path).toBe(status);
      }
    },
    30_000
  );
});
