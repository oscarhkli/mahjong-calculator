import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PatternType } from '../scoring';
import { App } from './app';
import { en } from './en';
import { ResultTable } from './result-table';

describe('App', () => {
  it('first renders 14 empty slots and named actions', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html.match(/alt="BACK"/g)).toHaveLength(14);
    expect(html).toContain('aria-label="Calculate"');
    expect(html).toContain('aria-label="Clear"');
  });
});

describe('ResultTable', () => {
  it.each<{ name: string; type: PatternType; shown: string[]; hidden: string[] }>([
    {
      name: 'totals the faans',
      type: 'COMMON_HAND',
      shown: ['Total Faans', '>3</td>'],
      hidden: ['(Limit Hand)', 'You lose'],
    },
    {
      name: 'says a trick hand loses, with no total',
      type: 'TRICK_HAND',
      shown: ['You lose'],
      hidden: ['Total Faans', '>3</td>'],
    },
    {
      name: 'marks a limit hand',
      type: 'THIRTEEN_ORPHANS',
      shown: ['Total Faans', '(Limit Hand)'],
      hidden: ['You lose'],
    },
  ])('$name', ({ type, shown, hidden }) => {
    const result = { ok: true, winningHandTypes: [type], faans: 3 } as const;
    const html = renderToStaticMarkup(<ResultTable dictionary={en} result={result} />);
    for (const text of shown) {
      expect(html).toContain(text);
    }
    for (const text of hidden) {
      expect(html).not.toContain(text);
    }
  });
});
