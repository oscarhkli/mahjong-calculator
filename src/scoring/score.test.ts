import { describe, expect, it } from 'vitest';
import { handRows } from './fixture';
import { validateHand, type BonusTile, type HandRequest, type Wind } from './hand';
import type { PatternType } from './pattern';
import { flowerItems, handPatterns, scoreHand } from './score';
import type { Tile } from './tile';

const NO_FLAGS = {
  isSelfPick: false,
  isWinByLastCatch: false,
  isRobbingKong: false,
  isWinByKong: false,
  isWinByDoubleKong: false,
};

type Conditions = NonNullable<HandRequest['winningConditions']>;

const SELF_PICK = { ...NO_FLAGS, isSelfPick: true };

const types = (request: HandRequest): readonly PatternType[] | undefined => {
  const result = scoreHand(request);
  return result.ok ? result.winningHandTypes : undefined;
};

const request = (overrides: Partial<HandRequest>): HandRequest => ({
  handTiles: [],
  bonusTiles: [],
  wind: { prevailing: 'EAST', seat: 'EAST' },
  ...overrides,
});

const three = (...tiles: Tile[]): Tile[] => tiles.flatMap(tile => [tile, tile, tile]);

describe('scoreHand', () => {
  it.each(handRows.map(row => [row.source, row] as const))('scores %s', (_source, row) => {
    expect(scoreHand(row.request)).toEqual({ ok: true, ...row.expected });
  });

  it('returns the full validation errors for an invalid request', () => {
    const invalid = request({
      handTiles: [
        'C1',
        'C2',
        'C3',
        'C4',
        'C5',
        'C6',
        'C7',
        'C8',
        'C9',
        'D1',
        'D2',
        'D3',
        'B5',
        'B5',
      ],
      winningConditions: { ...SELF_PICK, isWinByLastCatch: true, isWinByKong: true },
    });
    const validation = validateHand(invalid);
    expect(validation).toEqual({ ok: false, errors: ['extrasConflict', 'winByKong'] });
    expect(scoreHand(invalid)).toEqual(validation);
  });
});

describe('hand patterns without a matching row', () => {
  it('gives MIXED_ONE_SUIT without MIXED_ORPHANS for honor Pongs and a middle-rank eye', () => {
    const split = {
      chows: [],
      pongs: ['EAST', 'SOUTH', 'WEST', 'RED'],
      kongs: [],
      eye: 'D5',
    } as const;
    expect(handPatterns(split)).toEqual(['ALL_IN_TRIPLETS', 'MIXED_ONE_SUIT']);
  });

  it('gives neither dragon pattern for 2 dragon Pongs and a numbered eye', () => {
    const hand = request({
      handTiles: [...three('RED', 'WHITE'), 'C1', 'C2', 'C3', 'B1', 'B2', 'B3', 'D5', 'D5'],
    });
    expect(types(hand)).toEqual(['WIN_FROM_WALL', 'ONE_DRAGON', 'ONE_DRAGON', 'NO_FLOWERS']);
  });
});

describe('flowerItems', () => {
  const SOUTH: Wind = 'SOUTH';
  const FLOWERS: BonusTile[] = ['F1', 'F2', 'F3', 'F4'];
  const SEASONS: BonusTile[] = ['S1', 'S2', 'S3', 'S4'];

  it.each<[string, BonusTile[], PatternType[]]>([
    [
      'a flower and a season both holding the seat number',
      ['F2', 'S2'],
      ['FLOWER_OF_OWN_WIND', 'FLOWER_OF_OWN_WIND'],
    ],
    ['one flower holding the seat number', ['F2'], ['FLOWER_OF_OWN_WIND']],
    ['a flower not holding the seat number', ['F1'], []],
    [
      'a full flower set and a season holding the seat number',
      [...FLOWERS, 'S2'],
      ['ALL_FLOWERS', 'FLOWER_OF_OWN_WIND'],
    ],
    [
      'a full season set and a flower holding the seat number',
      [...SEASONS, 'F2'],
      ['ALL_FLOWERS', 'FLOWER_OF_OWN_WIND'],
    ],
    ['a full flower set whose own number never counts', [...FLOWERS, 'S1'], ['ALL_FLOWERS']],
  ])('seat SOUTH: %s', (_name, tiles, expected) => {
    expect(flowerItems(tiles, SOUTH)).toEqual(expected);
  });
});

describe('win items without a matching row', () => {
  const allKongs = (winningConditions: Conditions): HandRequest =>
    request({
      handTiles: ['RED', 'RED'],
      exposedMelds: { kongs: ['EAST', 'SOUTH', 'WEST', 'NORTH'] },
      winningConditions,
    });

  it.each([
    ['byKong', { ...SELF_PICK, isWinByKong: true }],
    ['byDoubleKong', { ...SELF_PICK, isWinByDoubleKong: true }],
  ])('ALL_KONGS won %s skips the kong win item', (_name, flags) => {
    expect(types(allKongs(flags))).toEqual(['ALL_KONGS', 'SELF_PICK_WITHOUT_EXTRA_FAAN']);
  });

  const greatWinds = (winningConditions: Conditions): HandRequest =>
    request({
      handTiles: [...three('SOUTH', 'WEST', 'NORTH'), 'RED', 'RED'],
      exposedMelds: { kongs: ['EAST'] },
      winningConditions,
    });

  it.each<[string, Conditions, PatternType[]]>([
    ['selfPick', SELF_PICK, ['GREAT_WINDS', 'SELF_PICK_WITHOUT_EXTRA_FAAN']],
    [
      'lastCatch',
      { ...SELF_PICK, isWinByLastCatch: true },
      ['GREAT_WINDS', 'WIN_BY_LAST_CATCH', 'SELF_PICK_WITHOUT_EXTRA_FAAN'],
    ],
    [
      'byKong',
      { ...SELF_PICK, isWinByKong: true },
      ['GREAT_WINDS', 'WIN_BY_KONG', 'SELF_PICK_WITHOUT_EXTRA_FAAN'],
    ],
  ])('a limit hand won by %s gets no extra faan', (_name, flags, expected) => {
    expect(types(greatWinds(flags))).toEqual(expected);
  });

  it('a self-picked THIRTEEN_ORPHANS gets no extra faan', () => {
    const orphans = request({
      handTiles: [
        'C1',
        'C9',
        'B1',
        'B9',
        'D1',
        'D9',
        'EAST',
        'SOUTH',
        'WEST',
        'NORTH',
        'RED',
        'GREEN',
        'WHITE',
        'C1',
      ],
      winningConditions: SELF_PICK,
    });
    expect(types(orphans)).toEqual(['THIRTEEN_ORPHANS', 'SELF_PICK_WITHOUT_EXTRA_FAAN']);
  });
});

describe('self triplets swap without a matching row', () => {
  const NOT_EAST = { prevailing: 'SOUTH', seat: 'SOUTH' } as const;

  it('an exposed all-Pongs hand won by selfPick keeps ALL_IN_TRIPLETS', () => {
    const hand = request({
      handTiles: [...three('C5', 'B5', 'D5'), 'EAST', 'EAST'],
      exposedMelds: { pongs: ['C1'] },
      winningConditions: SELF_PICK,
    });
    expect(types(hand)).toEqual(['ALL_IN_TRIPLETS', 'NO_FLOWERS', 'SELF_PICK']);
  });

  it('a concealed MIXED_ORPHANS hand won by selfPick keeps MIXED_ORPHANS', () => {
    const hand = request({
      handTiles: [...three('C1', 'C9', 'B1', 'EAST'), 'D9', 'D9'],
      wind: NOT_EAST,
      winningConditions: SELF_PICK,
    });
    expect(types(hand)).toEqual([
      'MIXED_ORPHANS',
      'SELF_TRIPLETS',
      'WIN_FROM_WALL',
      'NO_FLOWERS',
      'SELF_PICK',
    ]);
  });

  it('a concealed all-Pongs hand won by lastCatch becomes SELF_TRIPLETS', () => {
    const hand = request({
      handTiles: [...three('C5', 'C7', 'B5', 'D5'), 'D2', 'D2'],
      winningConditions: { ...SELF_PICK, isWinByLastCatch: true },
    });
    expect(types(hand)).toEqual([
      'SELF_TRIPLETS',
      'WIN_FROM_WALL',
      'NO_FLOWERS',
      'WIN_BY_LAST_CATCH',
      'SELF_PICK',
    ]);
  });
});

describe('best split', () => {
  it('compares splits before capping, so the higher split wins at 13', () => {
    const sevenFlowers: BonusTile[] = ['F1', 'F2', 'F3', 'F4', 'S1', 'S2', 'S3'];
    const hand = request({
      handTiles: [...three('C1', 'C2', 'C3'), 'C4', 'C5', 'C6', 'C7', 'C7'],
      bonusTiles: sevenFlowers,
      winningConditions: { ...SELF_PICK, isWinByLastCatch: true },
    });
    expect(scoreHand(hand)).toEqual({
      ok: true,
      winningHandTypes: [
        'COMMON_HAND',
        'ALL_ONE_SUIT',
        'WIN_FROM_WALL',
        'FLOWER_HANDS',
        'WIN_BY_LAST_CATCH',
        'SELF_PICK',
      ],
      faans: 13,
    });
  });

  it('scores a flowers-only win when no split is complete', () => {
    const hand = request({
      handTiles: [
        'C1',
        'C3',
        'C5',
        'C7',
        'C9',
        'B1',
        'B3',
        'B5',
        'B7',
        'B9',
        'D1',
        'D3',
        'D5',
        'D7',
      ],
      bonusTiles: ['F1', 'F2', 'F3', 'F4', 'S1', 'S2', 'S3'],
    });
    expect(scoreHand(hand)).toEqual({
      ok: true,
      winningHandTypes: ['FLOWER_HANDS', 'SELF_PICK_WITHOUT_EXTRA_FAAN'],
      faans: 3,
    });
  });

  it('scores TRICK_HAND when no split is complete and fewer than 7 flowers', () => {
    const hand = request({
      handTiles: [
        'C1',
        'C3',
        'C5',
        'C7',
        'C9',
        'B1',
        'B3',
        'B5',
        'B7',
        'B9',
        'D1',
        'D3',
        'D5',
        'D7',
      ],
    });
    expect(scoreHand(hand)).toEqual({ ok: true, winningHandTypes: ['TRICK_HAND'], faans: -1 });
  });
});
