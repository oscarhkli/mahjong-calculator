import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const basePath = process.env['BASE_PATH'] ?? '';
const base = basePath.endsWith('/') ? basePath : `${basePath}/`;

export default defineConfig({
  base,
  plugins: [tailwindcss()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: ['index.html'] },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'eslint-rules/**/*.test.js'],
    testTimeout: 30000,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/testdata/**', 'src/ui/main.tsx'],
      reporter: [['text', { skipFull: false }], 'json-summary', 'json', 'lcov'],
    },
  },
});
