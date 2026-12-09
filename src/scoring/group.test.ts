import { describe, expect, it } from 'vitest';
import { groupingRows, handRows, type Melds } from './fixture';
import { groupHand, splitSuit, type Grouping } from './group';
import { rankOf, SUIT_TILES, SUITS, suitOf, type Suit, type Tile } from './tile';

const NO_MELDS = { chows: [], pongs: [], kongs: [] };

const TABLE: [string, Tile[], Melds, Grouping[]][] = [
  ['pairs in two suits', ['D1', 'D1', 'B2', 'B2'], {}, []],
  ['one suit that fails to split', ['D1', 'D2', 'B1', 'B1'], {}, []],
  ['no eye leaves eye absent', ['D1', 'D2', 'D3'], {}, [{ chows: ['D1'], pongs: [], kongs: [] }]],
  ['four equal honors', ['SOUTH', 'SOUTH', 'SOUTH', 'SOUTH'], {}, []],
  [
    'three equal honors are a Pong',
    ['SOUTH', 'SOUTH', 'SOUTH'],
    {},
    [{ chows: [], pongs: ['SOUTH'], kongs: [] }],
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
  ['no tiles and no melds', [], {}, [{ chows: [], pongs: [], kongs: [] }]],
];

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
  kongs: Rank[];
  eye: Rank | null;
}

const NUMBERED = SUIT_TILES.DOT;
const keyOf = (split: Grouping): string => {
  const eye = split.eye === undefined ? null : rankOf(split.eye);
  return JSON.stringify({
    chows: split.chows.map(rankOf),
    pongs: split.pongs.map(rankOf),
    kongs: split.kongs.map(rankOf),
    eye,
  } satisfies Key);
};

const SLOTS = [
  ...Array.from({ length: 7 }, (_, at) => ({ kind: 'chows' as const, at, span: 3, size: 1 })),
  ...Array.from({ length: 9 }, (_, at) => ({ kind: 'pongs' as const, at, span: 1, size: 3 })),
];

const bruteForce = (): Map<string, Set<string>> => {
  const found = new Map<string, Set<string>>();
  const counts = Array.from({ length: 9 }, () => 0);
  const picked: Record<'chows' | 'pongs', number[]> = { chows: [], pongs: [] };
  const fits = () => counts.every(c => c <= 4) && counts.reduce((a, b) => a + b, 0) <= 14;
  const shift = (at: number, span: number, by: number) => {
    for (let k = at; k < at + span; k++) {
      const current = counts[k] ?? 0;
      counts[k] = current + by;
    }
  };
  const record = () => {
    for (const eye of [null, ...Array.from({ length: 9 }, (_, i) => i)]) {
      if (eye !== null) {
        shift(eye, 1, 2);
      }
      if (fits()) {
        const rank = eye === null ? null : eye + 1;
        const key: Key = { ...picked, kongs: [], eye: rank };
        const vector = counts.join('');
        const keys = found.get(vector) ?? new Set<string>();
        found.set(vector, keys.add(JSON.stringify(key)));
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
  NUMBERED.flatMap((tile, i) => Array.from({ length: Number(vector[i]) }, () => tile));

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
      const wanted = expected.get(vector) ?? new Set<string>();
      const want = [...wanted].sort();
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
    const tiles: Tile[] = [
      'D6',
      'D6',
      'D6',
      'D7',
      'D7',
      'D7',
      'D8',
      'D8',
      'D8',
      'D8',
      'D9',
      'D9',
      'D9',
      'D9',
    ];
    expect(splitSuit(tiles)).toHaveLength(1);
  });
});

const normal = ({
  chows = [],
  pongs = [],
  kongs = [],
  eye = null,
}: Melds & { eye?: Tile | null }) => ({
  chows: [...chows].sort(),
  pongs: [...pongs].sort(),
  kongs: [...kongs].sort(),
  eye,
});

const suitSplits = (suit: Suit, tiles: Tile[], melds: Melds) => {
  const own = (list: readonly Tile[] = []) => list.filter(tile => suitOf(tile) === suit);
  return splitSuit(tiles.filter(tile => suitOf(tile) === suit)).map(split => {
    const eye = split.eye ?? null;
    return normal({
      chows: [...own(melds.chows), ...split.chows],
      pongs: [...own(melds.pongs), ...split.pongs],
      kongs: [...own(melds.kongs), ...split.kongs],
      eye,
    });
  });
};

describe('splitSuit against the Java fixtures', () => {
  it('contains every Java candidate that has no unused tile', () => {
    let checked = 0;
    const rows = groupingRows;
    for (const row of rows) {
      for (const candidate of row.candidates.filter(c => c.unused.length === 0)) {
        expect(suitSplits(row.setType, row.tiles, row.exposedMelds)).toContainEqual(
          normal(candidate)
        );
        checked++;
      }
    }
    const hands = handRows;
    for (const hand of hands) {
      for (const suit of SUITS) {
        const candidates = hand.groupings?.[suit] ?? [];
        const exposed = hand.request.exposedMelds ?? {};
        for (const candidate of candidates.filter(c => c.unused.length === 0)) {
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
