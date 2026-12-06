import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { App } from './app';

it('renders the placeholder heading', () => {
  expect(renderToString(<App />)).toContain('Mahjong Calculator');
});
