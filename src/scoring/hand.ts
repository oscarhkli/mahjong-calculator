import { rankOf, SUIT_TILES, suitOf, type Suit, type Tile } from './tile';

export type Wind = (typeof SUIT_TILES.WIND)[number];
export const BONUS_TILES = ['F1', 'F2', 'F3', 'F4', 'S1', 'S2', 'S3', 'S4'] as const;
export type BonusTile = (typeof BONUS_TILES)[number];
export type ChowStart = `${'C' | 'B' | 'D'}${1 | 2 | 3 | 4 | 5 | 6 | 7}`;

export type Win = 'discard' | 'selfPick' | 'robbingKong' | 'lastCatch' | 'byKong' | 'byDoubleKong';

export type HandError =
  | 'selfPickAndRobbingKong'
  | 'needsSelfPick'
  | 'extrasConflict'
  | 'winByKong'
  | 'winByDoubleKong'
  | 'tooManyTiles'
  | 'incomplete'
  | 'tileOverflow'
  | 'duplicateBonusTile';

interface ExposedMelds {
  readonly chows?: readonly ChowStart[];
  readonly pongs?: readonly Tile[];
  readonly kongs?: readonly Tile[];
}

interface WinningConditions {
  readonly isSelfPick: boolean;
  readonly isWinByLastCatch: boolean;
  readonly isRobbingKong: boolean;
  readonly isWinByKong: boolean;
  readonly isWinByDoubleKong: boolean;
}

export interface HandRequest {
  readonly handTiles: Tile[];
  readonly bonusTiles: BonusTile[];
  readonly wind: { readonly prevailing: Wind; readonly seat: Wind };
  readonly exposedMelds?: ExposedMelds;
  readonly winningConditions?: WinningConditions;
}

export interface Hand {
  readonly handTiles: readonly Tile[];
  readonly bonusTiles: readonly BonusTile[];
  readonly wind: { readonly prevailing: Wind; readonly seat: Wind };
  readonly exposedMelds: {
    readonly chows: readonly ChowStart[];
    readonly pongs: readonly Tile[];
    readonly kongs: readonly Tile[];
  };
  readonly win: Win;
}

export type ValidationResult =
  | { readonly ok: true; readonly hand: Hand }
  | { readonly ok: false; readonly errors: readonly HandError[] };

const NO_FLAGS: WinningConditions = {
  isSelfPick: false,
  isWinByLastCatch: false,
  isRobbingKong: false,
  isWinByKong: false,
  isWinByDoubleKong: false,
};

interface Facts {
  readonly flags: WinningConditions;
  readonly melds: Hand['exposedMelds'];
  readonly handTiles: readonly Tile[];
  readonly bonusTiles: readonly BonusTile[];
}

const CHOW_SUITS: readonly Suit[] = ['CHARACTER', 'BAMBOO', 'DOT'];

export const isChowStart = (tile: Tile): tile is ChowStart =>
  CHOW_SUITS.includes(suitOf(tile)) && rankOf(tile) <= 7;

export function chowTiles(start: ChowStart): readonly [Tile, Tile, Tile] {
  const rank = rankOf(start);
  const [first, second, third] = SUIT_TILES[suitOf(start)].slice(rank - 1, rank + 2);
  if (first === undefined || second === undefined || third === undefined) {
    throw new Error(`No Chow starts at ${start}`);
  }
  return [first, second, third];
}

export function copiesInUse(
  handTiles: readonly Tile[],
  melds: Hand['exposedMelds']
): ReadonlyMap<Tile, number> {
  const copies = new Map<Tile, number>();
  const add = (tile: Tile, count: number) => copies.set(tile, (copies.get(tile) ?? 0) + count);
  handTiles.forEach(tile => add(tile, 1));
  melds.pongs.forEach(tile => add(tile, 3));
  melds.kongs.forEach(tile => add(tile, 4));
  melds.chows.forEach(start => chowTiles(start).forEach(tile => add(tile, 1)));
  return copies;
}

const tilesOf = ({ handTiles, melds }: Facts): number =>
  handTiles.length + 3 * (melds.chows.length + melds.pongs.length + melds.kongs.length);

const GUARDS: readonly (readonly [HandError, (facts: Facts) => boolean])[] = [
  ['selfPickAndRobbingKong', ({ flags }) => flags.isSelfPick && flags.isRobbingKong],
  [
    'needsSelfPick',
    ({ flags }) =>
      !flags.isSelfPick && (flags.isWinByLastCatch || flags.isWinByKong || flags.isWinByDoubleKong),
  ],
  [
    'extrasConflict',
    ({ flags }) =>
      [flags.isWinByLastCatch, flags.isWinByKong, flags.isWinByDoubleKong].filter(Boolean).length >
      1,
  ],
  ['winByKong', ({ flags, melds }) => flags.isWinByKong && melds.kongs.length < 1],
  ['winByDoubleKong', ({ flags, melds }) => flags.isWinByDoubleKong && melds.kongs.length < 2],
  ['tooManyTiles', facts => tilesOf(facts) > 14],
  ['incomplete', facts => tilesOf(facts) < 14 && facts.bonusTiles.length < 7],
  [
    'tileOverflow',
    ({ handTiles, melds }) => [...copiesInUse(handTiles, melds).values()].some(count => count > 4),
  ],
  ['duplicateBonusTile', ({ bonusTiles }) => new Set(bonusTiles).size < bonusTiles.length],
];

function winOf(flags: WinningConditions): Win {
  if (flags.isRobbingKong) {
    return 'robbingKong';
  }
  if (!flags.isSelfPick) {
    return 'discard';
  }
  if (flags.isWinByLastCatch) {
    return 'lastCatch';
  }
  if (flags.isWinByKong) {
    return 'byKong';
  }
  return flags.isWinByDoubleKong ? 'byDoubleKong' : 'selfPick';
}

export function validateHand(request: HandRequest): ValidationResult {
  const facts: Facts = {
    flags: request.winningConditions ?? NO_FLAGS,
    melds: {
      chows: request.exposedMelds?.chows ?? [],
      pongs: request.exposedMelds?.pongs ?? [],
      kongs: request.exposedMelds?.kongs ?? [],
    },
    handTiles: request.handTiles,
    bonusTiles: request.bonusTiles,
  };
  const errors = GUARDS.filter(([, fails]) => fails(facts)).map(([code]) => code);
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    hand: {
      handTiles: request.handTiles,
      bonusTiles: request.bonusTiles,
      wind: request.wind,
      exposedMelds: facts.melds,
      win: winOf(facts.flags),
    },
  };
}
