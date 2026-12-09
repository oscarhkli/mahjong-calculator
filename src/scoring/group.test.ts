import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { groupHand, splitSuit, type Grouping } from './group';
import { rankOf, SUIT_TILES, SUITS, suitOf, type Suit, type Tile } from './tile';

type Melds = Pick<Grouping, 'chows' | 'pongs' | 'kongs'>;

const NO_MELDS: Melds = { chows: [], pongs: [], kongs: [] };

const TABLE: [string, Tile[], Partial<Melds>, Grouping[]][] = [
  ['pairs in two suits', ['D1', 'D1', 'B2', 'B2'], {}, []],
  ['one suit that fails to split', ['D1', 'D2', 'B1', 'B1'], {}, []],
  [
    'no eye leaves eye null',
    ['D1', 'D2', 'D3'],
    {},
    [{ chows: ['D1'], pongs: [], kongs: [], eye: null }],
  ],
  ['four equal honors', ['SOUTH', 'SOUTH', 'SOUTH', 'SOUTH'], {}, []],
  [
    'three equal honors are a Pong',
    ['SOUTH', 'SOUTH', 'SOUTH'],
    {},
    [{ chows: [], pongs: ['SOUTH'], kongs: [], eye: null }],
  ],
  [
    'two equal honors are the eye',
    ['SOUTH', 'SOUTH'],
    {},
    [{ chows: [], pongs: [], kongs: [], eye: 'SOUTH' }],
  ],
  ['three winds in a row', ['EAST', 'SOUTH', 'WEST'], {}, []],
  ['a lone honor beside a pair', ['EAST', 'SOUTH', 'SOUTH'], {}, []],
  [
    'exposed melds join the suit they belong to',
    ['D2', 'D3', 'D4', 'B5', 'B5'],
    { chows: ['D1', 'B4'], pongs: ['B1'], kongs: ['WEST'] },
    [
      {
        chows: ['B4', 'D1', 'D2'],
        pongs: ['B1'],
        kongs: ['WEST'],
        eye: 'B5',
      },
    ],
  ],
  [
    'an exposed Kong counts as one set',
    ['D1', 'D2', 'D3', 'D9', 'D9'],
    { kongs: ['D4'] },
    [{ chows: ['D1'], pongs: [], kongs: ['D4'], eye: 'D9' }],
  ],
  ['no tiles and no melds', [], {}, [{ chows: [], pongs: [], kongs: [], eye: null }]],
];

const dir = join(import.meta.dirname, 'testdata');
const read = (name: string): unknown => JSON.parse(readFileSync(join(dir, name), 'utf8'));

describe('groupHand', () => {
  it.each(TABLE)('%s', (_name, tiles, melds, expected) => {
    expect(groupHand(tiles, { ...NO_MELDS, ...melds })).toStrictEqual(expected);
  });

  it('gives each split once when one suit has several', () => {
    const tiles: Tile[] = ['D1', 'D1', 'D1', 'D2', 'D2', 'D2', 'D3', 'D3', 'D3', 'D9', 'D9'];
    expect(groupHand(tiles, NO_MELDS)).toStrictEqual([
      { chows: [], pongs: ['D1', 'D2', 'D3'], kongs: [], eye: 'D9' },
      { chows: ['D1', 'D1', 'D1'], pongs: [], kongs: [], eye: 'D9' },
    ]);
  });
});

type Rank = number;
interface Key {
  chows: Rank[];
  pongs: Rank[];
  eye: Rank | null;
}

const NUMBERED = SUIT_TILES.DOT;
const keyOf = (split: Grouping): string => {
  const key: Key = { chows: split.chows.map(rankOf), pongs: split.pongs.map(rankOf), eye: null };
  if (split.eye !== null) {
    key.eye = rankOf(split.eye);
  }
  return JSON.stringify(key);
};

const SLOTS = [
  ...Array.from({ length: 7 }, (_, at) => ({ kind: 'chows' as const, at, span: 3, size: 1 })),
  ...Array.from({ length: 9 }, (_, at) => ({ kind: 'pongs' as const, at, span: 1, size: 3 })),
];

const bruteForce = (): Map<string, Set<string>> => {
  const found = new Map<string, Set<string>>();
  const counts = Array.from({ length: 9 }, () => 0);
  const picked = { chows: [] as number[], pongs: [] as number[] };
  const fits = () => counts.every(c => c <= 4) && counts.reduce((a, b) => a + b, 0) <= 14;
  const shift = (at: number, span: number, by: number) => {
    for (let k = at; k < at + span; k++) {
      counts[k]! += by;
    }
  };
  const record = () => {
    for (const eye of [null, ...Array.from({ length: 9 }, (_, i) => i)]) {
      if (eye !== null) {
        shift(eye, 1, 2);
      }
      if (fits()) {
        const key: Key = { ...picked, eye: null };
        if (eye !== null) {
          key.eye = eye + 1;
        }
        const vector = counts.join('');
        let keys = found.get(vector);
        if (keys === undefined) {
          keys = new Set();
          found.set(vector, keys);
        }
        keys.add(JSON.stringify(key));
      }
      if (eye !== null) {
        shift(eye, 1, -2);
      }
    }
  };
  const choose = (slot: number): void => {
    const next = SLOTS[slot];
    if (next === undefined) {
      record();
      return;
    }
    let taken = 0;
    while (fits() && taken <= 4) {
      choose(slot + 1);
      shift(next.at, next.span, next.size);
      picked[next.kind].push(next.at + 1);
      taken++;
    }
    for (; taken > 0; taken--) {
      shift(next.at, next.span, -next.size);
      picked[next.kind].pop();
    }
  };
  choose(0);
  return found;
};

const tilesOf = (vector: string): Tile[] =>
  Array.from(vector, Number).flatMap((count, i) =>
    Array.from({ length: count }, () => NUMBERED[i]!)
  );

const everyVector = function* (): Generator<string> {
  const walk = function* (prefix: string, left: number): Generator<string> {
    if (prefix.length === 9) {
      yield prefix;
      return;
    }
    for (let n = 0; n <= Math.min(4, left); n++) {
      yield* walk(prefix + String(n), left - n);
    }
  };
  yield* walk('', 14);
};

describe('splitSuit against brute force over every numbered-suit count vector', () => {
  it('returns the same splits, once each, and 21,743 groupable vectors', () => {
    const expected = bruteForce();
    let groupable = 0;
    const mismatches: string[] = [];
    for (const vector of everyVector()) {
      const splits = splitSuit(tilesOf(vector)).map(keyOf);
      const keys = expected.get(vector);
      let want: string[] = [];
      if (keys !== undefined) {
        want = [...keys].sort();
      }
      if (splits.length !== new Set(splits).size) {
        mismatches.push(`${vector} duplicates`);
      }
      if (JSON.stringify([...splits].sort()) !== JSON.stringify(want)) {
        mismatches.push(`${vector} differs`);
      }
      if (splits.length > 0) {
        groupable++;
      }
    }
    expect(mismatches.slice(0, 5)).toEqual([]);
    expect(groupable).toBe(21743);
    expect(expected.size).toBe(21743);
    expect(expected.delete('000000000')).toBe(true);
    expect(expected.size).toBe(21742);
  });

  it('finds the single split of D666 777 8888 9999 that Java misses', () => {
    const tiles: Tile[] = Array.from('66677788889999', rank => `D${rank}` as Tile);
    expect(splitSuit(tiles)).toHaveLength(1);
  });
});

interface Candidate extends Melds {
  eye: Tile | null;
  unused: Tile[];
}

const normal = (split: Melds & { eye: Tile | null }) => ({
  chows: [...split.chows].sort(),
  pongs: [...split.pongs].sort(),
  kongs: [...split.kongs].sort(),
  eye: split.eye,
});

const suitSplits = (suit: Suit, tiles: Tile[], melds: Melds) => {
  const own = (list: readonly Tile[]) => list.filter(tile => suitOf(tile) === suit);
  return splitSuit(tiles.filter(tile => suitOf(tile) === suit)).map(split =>
    normal({
      chows: [...own(melds.chows), ...split.chows],
      pongs: [...own(melds.pongs), ...split.pongs],
      kongs: [...own(melds.kongs), ...split.kongs],
      eye: split.eye,
    })
  );
};

const listOrEmpty = (list: readonly Tile[] | undefined): readonly Tile[] => {
  if (list === undefined) {
    return [];
  }
  return list;
};

const completeMelds = (melds: Partial<Melds> | undefined): Melds => {
  if (melds === undefined) {
    return NO_MELDS;
  }
  return {
    chows: listOrEmpty(melds.chows),
    pongs: listOrEmpty(melds.pongs),
    kongs: listOrEmpty(melds.kongs),
  };
};

describe('splitSuit against the Java fixtures', () => {
  it('contains every Java candidate that has no unused tile', () => {
    let checked = 0;
    const rows = read('groupings.json') as {
      setType: Suit;
      tiles: Tile[];
      exposedMelds: Melds;
      candidates: Candidate[];
    }[];
    for (const row of rows) {
      for (const candidate of row.candidates.filter(c => c.unused.length === 0)) {
        expect(suitSplits(row.setType, row.tiles, row.exposedMelds)).toContainEqual(
          normal(candidate)
        );
        checked++;
      }
    }
    const hands = read('hands.json') as {
      request: { handTiles: Tile[]; exposedMelds: Partial<Melds> | undefined };
      groupings: Record<Suit, Candidate[]> | undefined;
    }[];
    for (const hand of hands) {
      const groupings = hand.groupings;
      if (groupings === undefined) {
        continue;
      }
      const exposed = completeMelds(hand.request.exposedMelds);
      for (const suit of SUITS) {
        for (const candidate of groupings[suit].filter(c => c.unused.length === 0)) {
          expect(suitSplits(suit, hand.request.handTiles, exposed)).toContainEqual(
            normal(candidate)
          );
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(400);
  });
});
