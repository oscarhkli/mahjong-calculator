import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Result {
  winningHandTypes: string[];
  faans: number;
}

interface Hand {
  source: string;
  request: unknown;
  groupings?: unknown;
  java: Partial<Result> & { error?: string };
  expected: Result;
  reasons?: string[];
}

interface Pattern {
  type: string;
  name: string;
  faans: number;
  limitHand: boolean;
}

interface Grouping {
  source: string;
  candidates: unknown[];
}

const dir = join(import.meta.dirname, 'testdata');
const read = (name: string) => readFileSync(join(dir, name), 'utf8');

const REASONS = ['missed grouping', 'null eye', 'limit hand extras'];

const OVERRIDDEN = [
  'PREVAILING_WIND',
  'SEAT_WIND',
  'ONE_DRAGON',
  'NO_FLOWERS',
  'FLOWER_OF_OWN_WIND',
  'ALL_FLOWERS',
  'FLOWER_HANDS',
  'GREAT_FLOWERS',
];

const ADDED: Record<string, { java: Result | 'NullPointerException'; expected?: Result }> = {
  winds: {
    java: {
      winningHandTypes: ['WIN_FROM_WALL', 'PREVAILING_WIND', 'SEAT_WIND', 'NO_FLOWERS'],
      faans: 4,
    },
  },
  'one dragon': {
    java: { winningHandTypes: ['WIN_FROM_WALL', 'ONE_DRAGON', 'NO_FLOWERS'], faans: 3 },
  },
  'own flower': {
    java: {
      winningHandTypes: ['COMMON_HAND', 'WIN_FROM_WALL', 'FLOWER_OF_OWN_WIND'],
      faans: 3,
    },
  },
  'all flowers': {
    java: { winningHandTypes: ['COMMON_HAND', 'WIN_FROM_WALL', 'ALL_FLOWERS'], faans: 4 },
  },
  'flower hands': {
    java: { winningHandTypes: ['FLOWER_HANDS', 'SELF_PICK_WITHOUT_EXTRA_FAAN'], faans: 3 },
  },
  'great flowers': {
    java: { winningHandTypes: ['GREAT_FLOWERS', 'SELF_PICK_WITHOUT_EXTRA_FAAN'], faans: 8 },
  },
  'self pick': {
    java: {
      winningHandTypes: ['COMMON_HAND', 'WIN_FROM_WALL', 'NO_FLOWERS', 'SELF_PICK'],
      faans: 4,
    },
  },
  'self triplets': {
    java: {
      winningHandTypes: ['SELF_TRIPLETS', 'WIN_FROM_WALL', 'NO_FLOWERS', 'SELF_PICK'],
      faans: 11,
    },
  },
  'last catch': {
    java: {
      winningHandTypes: [
        'COMMON_HAND',
        'WIN_FROM_WALL',
        'NO_FLOWERS',
        'WIN_BY_LAST_CATCH',
        'SELF_PICK',
      ],
      faans: 5,
    },
  },
  'robbing kong': {
    java: {
      winningHandTypes: ['COMMON_HAND', 'WIN_FROM_WALL', 'NO_FLOWERS', 'ROBBING_KONG'],
      faans: 4,
    },
  },
  'win by kong': {
    java: { winningHandTypes: ['NO_FLOWERS', 'WIN_BY_KONG', 'SELF_PICK'], faans: 3 },
  },
  'double kong': {
    java: { winningHandTypes: ['NO_FLOWERS', 'WIN_BY_DOUBLE_KONG', 'SELF_PICK'], faans: 10 },
  },
  chicken: { java: { winningHandTypes: ['CHICKEN_HAND'], faans: 0 } },
  trick: { java: { winningHandTypes: ['TRICK_HAND'], faans: -1 } },
  'null eye': {
    java: 'NullPointerException',
    expected: { winningHandTypes: ['ALL_ONE_SUIT', 'WIN_FROM_WALL', 'NO_FLOWERS'], faans: 9 },
  },
  'missed all one suit': {
    java: { winningHandTypes: ['TRICK_HAND'], faans: -1 },
    expected: { winningHandTypes: ['ALL_ONE_SUIT', 'WIN_FROM_WALL', 'NO_FLOWERS'], faans: 9 },
  },
  'missed mixed one suit': {
    java: { winningHandTypes: ['TRICK_HAND'], faans: -1 },
    expected: { winningHandTypes: ['MIXED_ONE_SUIT', 'WIN_FROM_WALL', 'NO_FLOWERS'], faans: 5 },
  },
  'orphans with flower': {
    java: { winningHandTypes: ['ORPHANS', 'WIN_FROM_WALL', 'FLOWER_OF_OWN_WIND'], faans: 12 },
    expected: { winningHandTypes: ['ORPHANS', 'WIN_FROM_WALL'], faans: 11 },
  },
  'nine gates': {
    java: { winningHandTypes: ['NINE_GATES', 'NO_FLOWERS'], faans: 11 },
    expected: { winningHandTypes: ['NINE_GATES'], faans: 10 },
  },
};

const hands = JSON.parse(read('hands.json')) as Hand[];
const groupings = JSON.parse(read('groupings.json')) as Grouping[];
const patterns = JSON.parse(read('patterns.json')) as Pattern[];
const limitHands = new Set(patterns.filter(p => p.limitHand).map(p => p.type));

const differs = (hand: Hand) =>
  hand.java.error !== undefined ||
  hand.java.faans !== hand.expected.faans ||
  hand.java.winningHandTypes?.join() !== hand.expected.winningHandTypes.join();

const isLimit = (types: string[] | undefined) => (types ?? []).some(t => limitHands.has(t));

describe('expected results exported from the Java scorer', () => {
  it('has 88 hands with source, request, java and expected', () => {
    expect(hands).toHaveLength(88);
    for (const hand of hands) {
      expect(Object.keys(hand)).toEqual(
        expect.arrayContaining(['source', 'request', 'java', 'expected'])
      );
    }
  });

  it('records groupings exactly when java has no error, and one null eye error', () => {
    for (const hand of hands) {
      const keys = Object.keys(hand.java).sort();
      expect(keys).toEqual(
        hand.java.error === undefined ? ['faans', 'winningHandTypes'] : ['error']
      );
      expect(hand.groupings !== undefined, hand.source).toBe(hand.java.error === undefined);
    }
    const errors = hands.filter(hand => hand.java.error !== undefined);
    expect(errors.map(hand => [hand.source, hand.java.error])).toEqual([
      ['added: null eye', 'NullPointerException'],
    ]);
  });

  it('always has winningHandTypes and faans in expected', () => {
    for (const hand of hands) {
      expect(Object.keys(hand.expected).sort(), hand.source).toEqual(['faans', 'winningHandTypes']);
    }
  });

  it('names a known reason exactly when expected differs from java', () => {
    for (const hand of hands) {
      const reasons = hand.reasons ?? [];
      expect(reasons.length > 0, hand.source).toBe(differs(hand));
      for (const reason of reasons) {
        expect(REASONS, hand.source).toContain(reason);
      }
      expect(reasons.includes('null eye'), hand.source).toBe(hand.java.error !== undefined);
      if (reasons.includes('missed grouping')) {
        expect(hand.java.winningHandTypes, hand.source).toEqual(['TRICK_HAND']);
      }
      if (reasons.includes('limit hand extras')) {
        expect(isLimit(hand.java.winningHandTypes), hand.source).toBe(true);
      }
    }
  });

  it('adds no wind, dragon or flower item to a limit hand', () => {
    expect(limitHands.size).toBe(6);
    for (const hand of hands.filter(h => isLimit(h.expected.winningHandTypes))) {
      expect(
        hand.expected.winningHandTypes.filter(t => OVERRIDDEN.includes(t)),
        hand.source
      ).toEqual([]);
    }
  });

  it.each(Object.entries(ADDED))('scores added: %s as the plan table says', (name, row) => {
    const hand = hands.find(h => h.source === `added: ${name}`);
    expect(hand).toBeDefined();
    const java = row.java === 'NullPointerException' ? { error: row.java } : row.java;
    expect(hand!.java).toEqual(java);
    expect(hand!.expected).toEqual(row.expected ?? row.java);
  });

  it('drops the flower hand from the nine gates component hand', () => {
    const hand = hands.find(h => h.source === 'MahjongApiComponentTest#4');
    expect(hand?.java).toEqual({ winningHandTypes: ['NINE_GATES', 'FLOWER_HANDS'], faans: 13 });
    expect(hand?.expected).toEqual({ winningHandTypes: ['NINE_GATES'], faans: 10 });
    expect(hand?.reasons).toEqual(['limit hand extras']);
  });

  it('lists 32 unique patterns, and expected uses every one and no other', () => {
    const types = patterns.map(p => p.type);
    expect(new Set(types).size).toBe(32);
    expect(types).toHaveLength(32);
    const seen = new Set(hands.flatMap(hand => hand.expected.winningHandTypes));
    expect([...seen].sort()).toEqual([...types].sort());
  });

  it('has 24 grouping rows, each with candidates', () => {
    expect(groupings).toHaveLength(24);
    for (const row of groupings) {
      expect(row.candidates.length, row.source).toBeGreaterThan(0);
    }
  });
});
