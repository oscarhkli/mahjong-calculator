import { defineConfig } from 'vitest/config';

const base = process.env['BASE_PATH'];

export default defineConfig({
  base: base === undefined || base === '' ? '/' : base,
  build: { rolldownOptions: { input: ['index.html', 'calculator/index.html'] } },
  test: { include: ['src/**/*.test.{ts,tsx}', 'eslint-rules/**/*.test.js'] },
});
