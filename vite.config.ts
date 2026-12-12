import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const basePath = process.env['BASE_PATH'] ?? '';
const base = basePath.endsWith('/') ? basePath : `${basePath}/`;

export default defineConfig({
  base,
  appType: 'mpa',
  plugins: [tailwindcss()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: ['index.html', 'about.html'] },
  },
  test: {
    testTimeout: 30000,
    projects: [
      {
        extends: true,
        test: { name: 'node', include: ['src/**/*.test.ts', 'eslint-rules/**/*.test.js'] },
      },
      {
        extends: true,
        test: { name: 'dom', include: ['src/**/*.test.tsx'], environment: 'jsdom' },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/testdata/**', 'src/ui/main.tsx'],
      reporter: [['text', { skipFull: false }], 'json-summary', 'json', 'lcov'],
      thresholds: { lines: 95, statements: 95, functions: 95, branches: 95 },
    },
  },
});
