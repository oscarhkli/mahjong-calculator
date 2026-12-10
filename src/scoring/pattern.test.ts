import { describe, expect, it } from 'vitest';
import { patternRows } from './fixture';
import {
  PATTERNS,
  cleanUp,
  sumFaans,
  swapForSelfPick,
  totalFaans,
  type PatternType,
} from './pattern';

describe('PATTERNS', () => {
  it('equals patterns.json type by type', () => {
    const rows = patternRows.map(row => [row.type, { faans: row.faans, limitHand: row.limitHand }]);
    expect(PATTERNS).toEqual(Object.fromEntries(rows));
  });
});

describe('totalFaans', () => {
  it.each<[string, PatternType[], number]>([
    ['sums the faans', ['COMMON_HAND', 'WIN_FROM_WALL', 'NO_FLOWERS'], 3],
    ['caps at 13', ['GREAT_WINDS', 'SELF_PICK', 'WIN_FROM_WALL'], 13],
    ['stays at 13 exactly', ['THIRTEEN_ORPHANS'], 13],
    ['keeps 12 below the cap', ['ORPHANS', 'WIN_FROM_WALL', 'FLOWER_OF_OWN_WIND'], 12],
    ['scores chicken as 0', ['CHICKEN_HAND'], 0],
    ['makes a trick hand -1', ['TRICK_HAND'], -1],
  ])('%s', (_name, types, faans) => {
    expect(totalFaans(types)).toBe(faans);
  });

  it('does not cap the sum used to compare splits', () => {
    expect(sumFaans(['GREAT_WINDS', 'SELF_PICK', 'WIN_FROM_WALL'])).toBe(15);
  });
});

describe('swapForSelfPick', () => {
  it.each<[string, PatternType[], boolean, PatternType[]]>([
    [
      'moves SELF_TRIPLETS to the end',
      ['ALL_IN_TRIPLETS', 'MIXED_ONE_SUIT'],
      true,
      ['MIXED_ONE_SUIT', 'SELF_TRIPLETS'],
    ],
    [
      'keeps ALL_IN_TRIPLETS when the swap does not apply',
      ['ALL_IN_TRIPLETS'],
      false,
      ['ALL_IN_TRIPLETS'],
    ],
    [
      'keeps MIXED_ORPHANS',
      ['ALL_IN_TRIPLETS', 'MIXED_ORPHANS'],
      true,
      ['MIXED_ORPHANS', 'SELF_TRIPLETS'],
    ],
    ['leaves other hands alone', ['COMMON_HAND'], true, ['COMMON_HAND']],
  ])('%s', (_name, patterns, applies, expected) => {
    expect(swapForSelfPick(patterns, applies)).toEqual(expected);
  });
});

describe('cleanUp', () => {
  it.each<[string, PatternType[], PatternType[]]>([
    ['adds CHICKEN_HAND to an empty list', [], ['CHICKEN_HAND']],
    [
      'drops WIN_FROM_WALL beside FLOWER_HANDS alone',
      ['WIN_FROM_WALL', 'FLOWER_HANDS'],
      ['FLOWER_HANDS'],
    ],
    [
      'drops WIN_FROM_WALL beside GREAT_FLOWERS alone',
      ['WIN_FROM_WALL', 'GREAT_FLOWERS'],
      ['GREAT_FLOWERS'],
    ],
    [
      'keeps WIN_FROM_WALL when other items exist',
      ['COMMON_HAND', 'WIN_FROM_WALL', 'FLOWER_HANDS'],
      ['COMMON_HAND', 'WIN_FROM_WALL', 'FLOWER_HANDS'],
    ],
    ['drops WIN_FROM_WALL for NINE_GATES', ['NINE_GATES', 'WIN_FROM_WALL'], ['NINE_GATES']],
    [
      'drops WIN_FROM_WALL for THIRTEEN_ORPHANS',
      ['THIRTEEN_ORPHANS', 'WIN_FROM_WALL'],
      ['THIRTEEN_ORPHANS'],
    ],
    ['keeps other lists', ['COMMON_HAND', 'WIN_FROM_WALL'], ['COMMON_HAND', 'WIN_FROM_WALL']],
  ])('%s', (_name, items, expected) => {
    expect(cleanUp(items)).toEqual(expected);
  });
});
