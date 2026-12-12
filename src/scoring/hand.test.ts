import { describe, expect, expectTypeOf, it } from 'vitest';
import { handRows } from './fixture';
import {
  chowTiles,
  copiesInUse,
  isChowStart,
  validateHand,
  type BonusTile,
  type ChowStart,
  type HandRequest,
  type Wind,
} from './hand';
import { SUIT_TILES, type Tile } from './tile';

const BASE: HandRequest = {
  handTiles: ['D1', 'D2', 'D3', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'D5', 'D5'],
  bonusTiles: [],
  wind: { prevailing: 'EAST', seat: 'EAST' },
};

const FLAGS = {
  isSelfPick: false,
  isWinByLastCatch: false,
  isRobbingKong: false,
  isWinByKong: false,
  isWinByDoubleKong: false,
};

const ALL_BONUS = ['F1', 'F2', 'F3', 'F4', 'S1', 'S2', 'S3', 'S4'] as const satisfies BonusTile[];

const WINDS = ['EAST', 'SOUTH', 'WEST', 'NORTH'] as const satisfies Wind[];

const CHOW_SUITS = ['C', 'B', 'D'] as const;
const CHOW_RANKS = [1, 2, 3, 4, 5, 6, 7] as const;
const CHOW_STARTS = CHOW_SUITS.flatMap(suit => CHOW_RANKS.map(rank => `${suit}${rank}` as const));

describe('validateHand', () => {
  it('accepts every request in the java scorer test data', () => {
    for (const row of handRows) {
      expect(validateHand(row.request).ok, row.source).toBe(true);
    }
  });
});

describe('request fixture', () => {
  it('holds only tiles, bonus tiles, winds and chow starts of the request type', () => {
    const tiles: readonly string[] = Object.values(SUIT_TILES).flat();
    const bonus: readonly string[] = ALL_BONUS;
    const winds: readonly string[] = WINDS;
    const starts: readonly string[] = CHOW_STARTS;
    for (const { request } of handRows) {
      expect(request.handTiles.every(tile => tiles.includes(tile))).toBe(true);
      expect(request.bonusTiles.every(tile => bonus.includes(tile))).toBe(true);
      expect(winds).toContain(request.wind.prevailing);
      expect(winds).toContain(request.wind.seat);
      const { chows = [], pongs = [], kongs = [] } = request.exposedMelds ?? {};
      expect(chows.every(tile => starts.includes(tile))).toBe(true);
      expect([...pongs, ...kongs].every(tile => tiles.includes(tile))).toBe(true);
    }
  });
});

describe('hand types', () => {
  it('requires bonusTiles and wind', () => {
    expectTypeOf<{ handTiles: Tile[]; wind: HandRequest['wind'] }>().not.toExtend<HandRequest>();
    expectTypeOf<{ handTiles: Tile[]; bonusTiles: BonusTile[] }>().not.toExtend<HandRequest>();
    expectTypeOf<typeof BASE>().toExtend<HandRequest>();
  });

  it('keeps each union to its own members', () => {
    expectTypeOf<'C1'>().not.toExtend<Wind>();
    expectTypeOf<'RED'>().not.toExtend<Wind>();
    expectTypeOf<Wind>().toExtend<Tile>();
    expectTypeOf<Extract<BonusTile, Tile>>().toEqualTypeOf<never>();
    expectTypeOf<'C8'>().not.toExtend<ChowStart>();
    expectTypeOf<'B8'>().not.toExtend<ChowStart>();
    expectTypeOf<'D9'>().not.toExtend<ChowStart>();
    expectTypeOf<'EAST'>().not.toExtend<ChowStart>();
    expectTypeOf<'RED'>().not.toExtend<ChowStart>();
    expectTypeOf<ChowStart>().toExtend<Tile>();
    expectTypeOf<ChowStart>().toEqualTypeOf<(typeof CHOW_STARTS)[number]>();
  });
});

const withFlags = (flags: Partial<typeof FLAGS>): HandRequest => ({
  ...BASE,
  winningConditions: { ...FLAGS, ...flags },
});

const withKongs = (kongs: Tile[], flags: Partial<typeof FLAGS> = {}): HandRequest => ({
  ...withFlags(flags),
  handTiles: BASE.handTiles.slice(0, 14 - 3 * kongs.length),
  exposedMelds: { kongs },
});

const rejected = (errors: string[]) => ({ ok: false, errors });

describe('selfPickAndRobbingKong', () => {
  it('rejects Self Pick with Robbing Kong', () => {
    expect(validateHand(withFlags({ isSelfPick: true, isRobbingKong: true }))).toEqual(
      rejected(['selfPickAndRobbingKong'])
    );
  });

  it('accepts either alone', () => {
    expect(validateHand(withFlags({ isSelfPick: true })).ok).toBe(true);
    expect(validateHand(withFlags({ isRobbingKong: true })).ok).toBe(true);
  });
});

describe('needsSelfPick', () => {
  it.each(['isWinByLastCatch', 'isWinByKong', 'isWinByDoubleKong'] as const)(
    'rejects %s without Self Pick',
    flag => {
      const request =
        flag === 'isWinByLastCatch'
          ? withFlags({ [flag]: true })
          : withKongs(['EAST', 'SOUTH'], { [flag]: true });
      expect(validateHand(request)).toEqual(rejected(['needsSelfPick']));
    }
  );

  it.each(['isWinByLastCatch', 'isWinByKong', 'isWinByDoubleKong'] as const)(
    'accepts %s with Self Pick',
    flag => {
      expect(
        validateHand(withKongs(['EAST', 'SOUTH'], { isSelfPick: true, [flag]: true })).ok
      ).toBe(true);
    }
  );
});

describe('extrasConflict', () => {
  it.each([
    ['isWinByLastCatch', 'isWinByKong'],
    ['isWinByLastCatch', 'isWinByDoubleKong'],
    ['isWinByKong', 'isWinByDoubleKong'],
  ] as const)('rejects %s with %s', (first, second) => {
    const request = withKongs(['EAST', 'SOUTH'], {
      isSelfPick: true,
      [first]: true,
      [second]: true,
    });
    expect(validateHand(request)).toEqual(rejected(['extrasConflict']));
  });

  it('rejects all three together', () => {
    const request = withKongs(['EAST', 'SOUTH'], {
      isSelfPick: true,
      isWinByLastCatch: true,
      isWinByKong: true,
      isWinByDoubleKong: true,
    });
    expect(validateHand(request)).toEqual(rejected(['extrasConflict']));
  });
});

describe('winByKong', () => {
  it('rejects Win By Kong with no exposed Kong', () => {
    expect(validateHand(withKongs([], { isSelfPick: true, isWinByKong: true }))).toEqual(
      rejected(['winByKong'])
    );
  });

  it('accepts Win By Kong with one exposed Kong', () => {
    expect(validateHand(withKongs(['EAST'], { isSelfPick: true, isWinByKong: true })).ok).toBe(
      true
    );
  });
});

describe('winByDoubleKong', () => {
  it.each([[[]], [['EAST']]] as const)('rejects Win By Double Kong with kongs %j', kongs => {
    expect(
      validateHand(withKongs([...kongs], { isSelfPick: true, isWinByDoubleKong: true }))
    ).toEqual(rejected(['winByDoubleKong']));
  });

  it('accepts Win By Double Kong with two exposed Kongs', () => {
    expect(
      validateHand(withKongs(['EAST', 'SOUTH'], { isSelfPick: true, isWinByDoubleKong: true })).ok
    ).toBe(true);
  });
});

const FLAG_NAMES = [
  'isSelfPick',
  'isWinByLastCatch',
  'isRobbingKong',
  'isWinByKong',
  'isWinByDoubleKong',
] as const;

const FLAG_TABLE: [string, string[]][] = [
  ['00000', []],
  ['00001', ['needsSelfPick']],
  ['00010', ['needsSelfPick']],
  ['00011', ['needsSelfPick', 'extrasConflict']],
  ['00100', []],
  ['00101', ['needsSelfPick']],
  ['00110', ['needsSelfPick']],
  ['00111', ['needsSelfPick', 'extrasConflict']],
  ['01000', ['needsSelfPick']],
  ['01001', ['needsSelfPick', 'extrasConflict']],
  ['01010', ['needsSelfPick', 'extrasConflict']],
  ['01011', ['needsSelfPick', 'extrasConflict']],
  ['01100', ['needsSelfPick']],
  ['01101', ['needsSelfPick', 'extrasConflict']],
  ['01110', ['needsSelfPick', 'extrasConflict']],
  ['01111', ['needsSelfPick', 'extrasConflict']],
  ['10000', []],
  ['10001', []],
  ['10010', []],
  ['10011', ['extrasConflict']],
  ['10100', ['selfPickAndRobbingKong']],
  ['10101', ['selfPickAndRobbingKong']],
  ['10110', ['selfPickAndRobbingKong']],
  ['10111', ['selfPickAndRobbingKong', 'extrasConflict']],
  ['11000', []],
  ['11001', ['extrasConflict']],
  ['11010', ['extrasConflict']],
  ['11011', ['extrasConflict']],
  ['11100', ['selfPickAndRobbingKong']],
  ['11101', ['selfPickAndRobbingKong', 'extrasConflict']],
  ['11110', ['selfPickAndRobbingKong', 'extrasConflict']],
  ['11111', ['selfPickAndRobbingKong', 'extrasConflict']],
];

describe('win flags with two exposed Kongs', () => {
  it.each(FLAG_TABLE)(
    'flags %s (self pick, last catch, robbing, kong, double kong)',
    (bits, errors) => {
      const flags = Object.fromEntries(FLAG_NAMES.map((name, i) => [name, bits[i] === '1']));
      const result = validateHand(withKongs(['EAST', 'SOUTH'], flags));
      expect(result.ok ? [] : result.errors).toEqual(errors);
    }
  );
});

const SPARE: Tile[] = ['RED', 'WHITE', 'GREEN'];

const withCount = (tiles: number, bonus: number): HandRequest => ({
  ...BASE,
  handTiles: [...BASE.handTiles, ...SPARE].slice(0, tiles),
  bonusTiles: ALL_BONUS.slice(0, bonus),
});

describe('tooManyTiles', () => {
  it.each([
    [15, 0],
    [15, 6],
    [15, 7],
    [15, 8],
    [16, 0],
    [16, 7],
  ])('rejects %i tiles with %i bonus tiles', (tiles, bonus) => {
    expect(validateHand(withCount(tiles, bonus))).toEqual(rejected(['tooManyTiles']));
  });

  it('counts each exposed meld as three tiles', () => {
    const request = {
      ...BASE,
      handTiles: BASE.handTiles.slice(0, 12),
      exposedMelds: { pongs: ['EAST' as const] },
    };
    expect(validateHand(request)).toEqual(rejected(['tooManyTiles']));
  });

  it.each([0, 7, 8])('accepts 14 tiles with %i bonus tiles', bonus => {
    expect(validateHand(withCount(14, bonus)).ok).toBe(true);
  });
});

describe('incomplete', () => {
  it.each([
    [13, 0],
    [13, 6],
    [0, 6],
  ])('rejects %i tiles with %i bonus tiles', (tiles, bonus) => {
    expect(validateHand(withCount(tiles, bonus))).toEqual(rejected(['incomplete']));
  });

  it.each([13, 3, 0])('accepts %i tiles with 7 bonus tiles', tiles => {
    expect(validateHand(withCount(tiles, 7)).ok).toBe(true);
  });
});

const PLAIN = [
  'C1',
  'C2',
  'C3',
  'C4',
  'C5',
  'C6',
  'B2',
  'B3',
  'B4',
  'B5',
  'B6',
  'B7',
  'RED',
  'RED',
] as const;

const withMelds = (
  melds: NonNullable<HandRequest['exposedMelds']>,
  extra: Tile[] = []
): HandRequest => {
  const count =
    (melds.chows?.length ?? 0) + (melds.pongs?.length ?? 0) + (melds.kongs?.length ?? 0);
  return { ...BASE, handTiles: [...extra, ...PLAIN].slice(0, 14 - 3 * count), exposedMelds: melds };
};

const withCopiesOfD1 = (copies: number): HandRequest => ({
  ...BASE,
  handTiles: [...Array<Tile>(copies).fill('D1'), ...BASE.handTiles.slice(copies)],
});

describe('tileOverflow', () => {
  it('rejects five copies in the hand', () => {
    expect(validateHand(withCopiesOfD1(5))).toEqual(rejected(['tileOverflow']));
  });

  it('rejects a Chow tile and a Kong', () => {
    expect(validateHand(withMelds({ chows: ['D1'], kongs: ['D2'] }))).toEqual(
      rejected(['tileOverflow'])
    );
  });

  it('rejects a Pong and two copies in the hand', () => {
    expect(validateHand(withMelds({ pongs: ['C1'] }, ['C1']))).toEqual(rejected(['tileOverflow']));
  });

  it('rejects a Pong and two Chows through the same tile', () => {
    expect(validateHand(withMelds({ chows: ['D1', 'D3'], pongs: ['D3'] }))).toEqual(
      rejected(['tileOverflow'])
    );
  });

  it('accepts exactly four copies by each route', () => {
    expect(validateHand(withMelds({ chows: ['D1'], pongs: ['D2'] })).ok).toBe(true);
    expect(validateHand(withMelds({ kongs: ['D2'] })).ok).toBe(true);
    expect(validateHand(withMelds({ pongs: ['C1'] })).ok).toBe(true);
    expect(validateHand(withMelds({ chows: ['D1', 'D3'], pongs: ['D5'] })).ok).toBe(true);
    expect(validateHand(withCopiesOfD1(4)).ok).toBe(true);
  });
});

describe('duplicateBonusTile', () => {
  it('rejects a bonus tile twice', () => {
    const request = { ...BASE, bonusTiles: ['F1' as const, 'S2' as const, 'F1' as const] };
    expect(validateHand(request)).toEqual(rejected(['duplicateBonusTile']));
  });

  it('accepts all eight bonus tiles once', () => {
    expect(validateHand(withCount(14, 8)).ok).toBe(true);
  });
});

describe('accepted hand', () => {
  it.each([
    ['discard', withKongs([])],
    ['selfPick', withKongs([], { isSelfPick: true })],
    ['robbingKong', withKongs([], { isRobbingKong: true })],
    ['lastCatch', withKongs([], { isSelfPick: true, isWinByLastCatch: true })],
    ['byKong', withKongs(['EAST'], { isSelfPick: true, isWinByKong: true })],
    ['byDoubleKong', withKongs(['EAST', 'SOUTH'], { isSelfPick: true, isWinByDoubleKong: true })],
  ] as const)('maps the flags to win %s', (win, request) => {
    const result = validateHand(request);
    expect(result.ok && result.hand.win).toBe(win);
  });

  it('fills missing melds and conditions with empty values', () => {
    expect(validateHand(BASE)).toEqual({
      ok: true,
      hand: {
        handTiles: BASE.handTiles,
        bonusTiles: [],
        wind: { prevailing: 'EAST', seat: 'EAST' },
        exposedMelds: { chows: [], pongs: [], kongs: [] },
        win: 'discard',
      },
    });
  });

  it('keeps the melds it was given and fills the rest', () => {
    const result = validateHand(withMelds({ pongs: ['C1'] }));
    expect(result.ok && result.hand.exposedMelds).toEqual({ chows: [], pongs: ['C1'], kongs: [] });
  });

  it('carries the tiles, bonus tiles and winds through', () => {
    const request: HandRequest = {
      ...withCount(14, 2),
      wind: { prevailing: 'SOUTH', seat: 'NORTH' },
    };
    const result = validateHand(request);
    expect(result.ok && result.hand).toMatchObject({
      handTiles: request.handTiles,
      bonusTiles: ['F1', 'F2'],
      wind: { prevailing: 'SOUTH', seat: 'NORTH' },
    });
  });

  it('has no hand when the request is rejected', () => {
    expect(validateHand(withCount(15, 0))).not.toHaveProperty('hand');
  });
});

describe('validateHand purity', () => {
  it('returns every error it finds', () => {
    const request: HandRequest = {
      ...withCount(15, 0),
      winningConditions: { ...FLAGS, isSelfPick: true, isRobbingKong: true },
    };
    expect(validateHand(request)).toEqual(rejected(['selfPickAndRobbingKong', 'tooManyTiles']));
  });

  it('gives the same result twice and leaves a frozen request unchanged', () => {
    const request = Object.freeze({
      ...withKongs(['EAST'], { isSelfPick: true, isWinByKong: true }),
      exposedMelds: Object.freeze({ kongs: Object.freeze(['EAST' as const]) }),
    });
    const before = structuredClone(request);
    expect(validateHand(request)).toEqual(validateHand(request));
    expect(request).toEqual(before);
  });
});

describe('isChowStart', () => {
  it.each<{ tile: Tile; start: boolean }>([
    { tile: 'C1', start: true },
    { tile: 'C7', start: true },
    { tile: 'C8', start: false },
    { tile: 'C9', start: false },
    { tile: 'B1', start: true },
    { tile: 'B7', start: true },
    { tile: 'B8', start: false },
    { tile: 'B9', start: false },
    { tile: 'D1', start: true },
    { tile: 'D7', start: true },
    { tile: 'D8', start: false },
    { tile: 'D9', start: false },
    { tile: 'EAST', start: false },
    { tile: 'NORTH', start: false },
    { tile: 'RED', start: false },
    { tile: 'WHITE', start: false },
  ])('$tile is a Chow start: $start', ({ tile, start }) => {
    expect(isChowStart(tile)).toBe(start);
  });
});

describe('chowTiles', () => {
  it.each<{ start: ChowStart; tiles: [Tile, Tile, Tile] }>([
    { start: 'C1', tiles: ['C1', 'C2', 'C3'] },
    { start: 'C7', tiles: ['C7', 'C8', 'C9'] },
    { start: 'B4', tiles: ['B4', 'B5', 'B6'] },
    { start: 'D2', tiles: ['D2', 'D3', 'D4'] },
  ])('$start holds $tiles', ({ start, tiles }) => {
    expect(chowTiles(start)).toEqual(tiles);
  });
});

describe('copiesInUse', () => {
  it('counts a hand tile once, a Chow tile once, a Pong 3 and a Kong 4', () => {
    const copies = copiesInUse(['C1', 'C1'], { chows: ['C1'], pongs: ['B1'], kongs: ['D1'] });
    expect(Object.fromEntries(copies)).toEqual({ C1: 3, C2: 1, C3: 1, B1: 3, D1: 4 });
  });
});
