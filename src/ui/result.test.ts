import { describe, expect, it } from 'vitest';
import type { HandError, PatternType } from '../scoring';
import { describeResult, orderedMessages } from './result';

describe('describeResult', () => {
  it.each<{ name: string; types: PatternType[]; faans: number; rows: [PatternType, string][] }>([
    {
      name: 'a faan row shows its faans with a plus',
      types: ['COMMON_HAND', 'ALL_ONE_SUIT'],
      faans: 8,
      rows: [
        ['COMMON_HAND', '+1'],
        ['ALL_ONE_SUIT', '+7'],
      ],
    },
    {
      name: 'a zero-faan row shows no faans',
      types: ['FLOWER_HANDS', 'SELF_PICK_WITHOUT_EXTRA_FAAN'],
      faans: 3,
      rows: [
        ['FLOWER_HANDS', '+3'],
        ['SELF_PICK_WITHOUT_EXTRA_FAAN', ''],
      ],
    },
  ])('$name', ({ types, faans, rows }) => {
    const view = describeResult({ ok: true, winningHandTypes: types, faans });
    expect(view.rows).toEqual(rows.map(([type, faansText]) => ({ type, faans: faansText })));
    expect(view.trick).toBe(false);
    expect(view.limit).toBe(false);
  });

  it('a trick hand has its row without faans and the trick flag', () => {
    const view = describeResult({ ok: true, winningHandTypes: ['TRICK_HAND'], faans: -1 });
    expect(view.rows).toEqual([{ type: 'TRICK_HAND', faans: '' }]);
    expect(view.trick).toBe(true);
  });

  it('a limit hand has the limit flag', () => {
    const view = describeResult({
      ok: true,
      winningHandTypes: ['NINE_GATES'],
      faans: 10,
    });
    expect(view.limit).toBe(true);
    expect(view.trick).toBe(false);
  });
});

describe('orderedMessages', () => {
  it.each<{ errors: HandError[]; ordered: HandError[] }>([
    { errors: ['winByKong', 'incomplete'], ordered: ['incomplete', 'winByKong'] },
    {
      errors: ['winByDoubleKong', 'winByKong', 'incomplete'],
      ordered: ['incomplete', 'winByKong', 'winByDoubleKong'],
    },
    { errors: ['winByDoubleKong', 'incomplete'], ordered: ['incomplete', 'winByDoubleKong'] },
    { errors: [], ordered: [] },
  ])('$errors come out as $ordered', ({ errors, ordered }) => {
    expect(orderedMessages(errors)).toEqual(ordered);
  });
});
