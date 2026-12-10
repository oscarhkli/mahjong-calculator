export type PatternType =
  | 'TRICK_HAND'
  | 'CHICKEN_HAND'
  | 'SELF_PICK_WITHOUT_EXTRA_FAAN'
  | 'PREVAILING_WIND'
  | 'SEAT_WIND'
  | 'FLOWER_OF_OWN_WIND'
  | 'NO_FLOWERS'
  | 'SELF_PICK'
  | 'WIN_FROM_WALL'
  | 'WIN_BY_LAST_CATCH'
  | 'ROBBING_KONG'
  | 'WIN_BY_KONG'
  | 'COMMON_HAND'
  | 'MIXED_ORPHANS'
  | 'ONE_DRAGON'
  | 'ALL_FLOWERS'
  | 'FLOWER_HANDS'
  | 'ALL_IN_TRIPLETS'
  | 'MIXED_ONE_SUIT'
  | 'SMALL_DRAGON'
  | 'SMALL_WINDS'
  | 'GREAT_DRAGON'
  | 'ALL_ONE_SUIT'
  | 'GREAT_FLOWERS'
  | 'WIN_BY_DOUBLE_KONG'
  | 'SELF_TRIPLETS'
  | 'ALL_HONOR_TILES'
  | 'NINE_GATES'
  | 'ORPHANS'
  | 'GREAT_WINDS'
  | 'THIRTEEN_ORPHANS'
  | 'ALL_KONGS';

interface PatternInfo {
  readonly faans: number;
  readonly limitHand: boolean;
}

const plain = (faans: number): PatternInfo => ({ faans, limitHand: false });
const limit = (faans: number): PatternInfo => ({ faans, limitHand: true });

export const PATTERNS: Record<PatternType, PatternInfo> = {
  TRICK_HAND: plain(-1),
  CHICKEN_HAND: plain(0),
  SELF_PICK_WITHOUT_EXTRA_FAAN: plain(0),
  PREVAILING_WIND: plain(1),
  SEAT_WIND: plain(1),
  FLOWER_OF_OWN_WIND: plain(1),
  NO_FLOWERS: plain(1),
  SELF_PICK: plain(1),
  WIN_FROM_WALL: plain(1),
  WIN_BY_LAST_CATCH: plain(1),
  ROBBING_KONG: plain(1),
  WIN_BY_KONG: plain(1),
  COMMON_HAND: plain(1),
  MIXED_ORPHANS: plain(1),
  ONE_DRAGON: plain(1),
  ALL_FLOWERS: plain(2),
  FLOWER_HANDS: plain(3),
  ALL_IN_TRIPLETS: plain(3),
  MIXED_ONE_SUIT: plain(3),
  SMALL_DRAGON: plain(3),
  SMALL_WINDS: plain(3),
  GREAT_DRAGON: plain(5),
  ALL_ONE_SUIT: plain(7),
  GREAT_FLOWERS: plain(8),
  WIN_BY_DOUBLE_KONG: plain(8),
  SELF_TRIPLETS: plain(8),
  ALL_HONOR_TILES: limit(10),
  NINE_GATES: limit(10),
  ORPHANS: limit(10),
  GREAT_WINDS: limit(13),
  THIRTEEN_ORPHANS: limit(13),
  ALL_KONGS: limit(13),
};

const MAX_FAANS = 13;

const SELF_PICK_SWAP = { from: 'ALL_IN_TRIPLETS', to: 'SELF_TRIPLETS' } as const satisfies Record<
  'from' | 'to',
  PatternType
>;

const FLOWER_WINS = ['GREAT_FLOWERS', 'FLOWER_HANDS'] as const satisfies readonly PatternType[];

const NO_WIN_FROM_WALL = [
  'NINE_GATES',
  'THIRTEEN_ORPHANS',
] as const satisfies readonly PatternType[];

export function sumFaans(types: readonly PatternType[]): number {
  return types.reduce((sum, type) => sum + PATTERNS[type].faans, 0);
}

export function totalFaans(types: readonly PatternType[]): number {
  if (types.includes('TRICK_HAND')) {
    return PATTERNS.TRICK_HAND.faans;
  }
  return Math.min(sumFaans(types), MAX_FAANS);
}

export function hasLimitHand(types: readonly PatternType[]): boolean {
  return types.some(type => PATTERNS[type].limitHand);
}

export function swapForSelfPick(patterns: readonly PatternType[], applies: boolean): PatternType[] {
  if (!applies || !patterns.includes(SELF_PICK_SWAP.from)) {
    return [...patterns];
  }
  return [...patterns.filter(type => type !== SELF_PICK_SWAP.from), SELF_PICK_SWAP.to];
}

export function cleanUp(items: readonly PatternType[]): PatternType[] {
  if (items.length === 0) {
    return ['CHICKEN_HAND'];
  }
  const withoutWall = items.filter(type => type !== 'WIN_FROM_WALL');
  const onlyFlowerWins =
    items.length === 2 &&
    items.includes('WIN_FROM_WALL') &&
    FLOWER_WINS.some(type => items.includes(type));
  if (onlyFlowerWins || NO_WIN_FROM_WALL.some(type => items.includes(type))) {
    return withoutWall;
  }
  return [...items];
}
