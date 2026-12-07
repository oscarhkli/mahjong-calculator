import { defineConfig } from 'vite';

const base = process.env.BASE_PATH;

export default defineConfig({
  base: base === undefined || base === '' ? '/' : base,
  build: { rolldownOptions: { input: ['index.html', 'calculator/index.html'] } },
});
