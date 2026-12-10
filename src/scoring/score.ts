import { groupHand, type Grouping } from './group';
import {
  validateHand,
  type BonusTile,
  type Hand,
  type HandError,
  type HandRequest,
  type Win,
  type Wind,
} from './hand';
import {
  cleanUp,
  hasLimitHand,
  sumFaans,
  swapForSelfPick,
  totalFaans,
  type PatternType,
} from './pattern';
import { rankOf, SUIT_TILES, SUITS, suitOf, type Tile } from './tile';

export type ScoreResult =
  | { readonly ok: false; readonly errors: readonly HandError[] }
  | {
      readonly ok: true;
      readonly winningHandTypes: readonly PatternType[];
      readonly faans: number;
    };

type CompleteSplit = Grouping & { readonly eye: Tile };

const NO_MELDS: Grouping = { chows: [], pongs: [], kongs: [] };

const SELF_PICKED: readonly Win[] = ['selfPick', 'lastCatch', 'byKong', 'byDoubleKong'];

const KONG_WINS: readonly Win[] = ['byKong', 'byDoubleKong'];

const WIN_EVENTS: Record<Win, readonly PatternType[]> = {
  discard: [],
  selfPick: [],
  robbingKong: ['ROBBING_KONG'],
  lastCatch: ['WIN_BY_LAST_CATCH'],
  byKong: ['WIN_BY_KONG'],
  byDoubleKong: ['WIN_BY_DOUBLE_KONG'],
};

const ALL_TILES: readonly Tile[] = SUITS.flatMap(suit => [...SUIT_TILES[suit]]);

const isHonor = (tile: Tile): boolean => suitOf(tile) === 'WIND' || suitOf(tile) === 'DRAGON';

const isNumbered = (tile: Tile): boolean => !isHonor(tile);

const isTerminal = (tile: Tile): boolean =>
  isNumbered(tile) && (rankOf(tile) === 1 || rankOf(tile) === 9);

const isTerminalOrHonor = (tile: Tile): boolean => isHonor(tile) || isTerminal(tile);

const countOf = (tiles: readonly Tile[], wanted: Tile): number =>
  tiles.filter(tile => tile === wanted).length;

const pongsOf = (split: Grouping): Tile[] => [...split.pongs, ...split.kongs];

const isConcealed = (hand: Hand): boolean =>
  hand.exposedMelds.chows.length +
    hand.exposedMelds.pongs.length +
    hand.exposedMelds.kongs.length ===
  0;

export function scoreHand(request: HandRequest): ScoreResult {
  const checked = validateHand(request);
  if (!checked.ok) {
    return checked;
  }
  const winningHandTypes = typesOf(checked.hand);
  return { ok: true, winningHandTypes, faans: totalFaans(winningHandTypes) };
}

function typesOf(hand: Hand): PatternType[] {
  const special = specialHand(hand);
  if (special !== undefined) {
    return itemsFor(hand, NO_MELDS, [special]);
  }
  const candidates = groupHand(hand.handTiles, hand.exposedMelds)
    .filter(isComplete)
    .map(split => itemsFor(hand, split, handPatterns(split)));
  return bestOf(candidates) ?? withoutSplit(hand);
}

function withoutSplit(hand: Hand): PatternType[] {
  if (hand.bonusTiles.length >= 7) {
    return itemsFor(hand, NO_MELDS, []);
  }
  return ['TRICK_HAND'];
}

function bestOf(candidates: readonly PatternType[][]): PatternType[] | undefined {
  return candidates.reduce<PatternType[] | undefined>((top, candidate) => {
    if (top === undefined || sumFaans(candidate) > sumFaans(top)) {
      return candidate;
    }
    return top;
  }, undefined);
}

function isComplete(split: Grouping): split is CompleteSplit {
  return (
    split.eye !== undefined && split.chows.length + split.pongs.length + split.kongs.length === 4
  );
}

function itemsFor(hand: Hand, split: Grouping, patterns: readonly PatternType[]): PatternType[] {
  const concealedSelfPick = isConcealed(hand) && SELF_PICKED.includes(hand.win);
  const swapped = swapForSelfPick(patterns, concealedSelfPick);
  const cleaned = cleanUp([...swapped, ...bonusItems(hand, split, patterns)]);
  return [...cleaned, ...winItems(hand, patterns, cleaned)];
}

export function specialHand(hand: Hand): PatternType | undefined {
  if (isAllKongs(hand)) {
    return 'ALL_KONGS';
  }
  if (isThirteenOrphans(hand.handTiles)) {
    return 'THIRTEEN_ORPHANS';
  }
  if (isNineGates(hand)) {
    return 'NINE_GATES';
  }
  return undefined;
}

function isAllKongs(hand: Hand): boolean {
  const [first, second] = hand.handTiles;
  return hand.exposedMelds.kongs.length === 4 && hand.handTiles.length === 2 && first === second;
}

function isThirteenOrphans(tiles: readonly Tile[]): boolean {
  const counts = ALL_TILES.filter(isTerminalOrHonor).map(tile => countOf(tiles, tile));
  return counts.filter(n => n === 1).length === 12 && counts.filter(n => n === 2).length === 1;
}

function isNineGates(hand: Hand): boolean {
  const first = hand.handTiles[0];
  if (first === undefined || !isConcealed(hand) || !isNumbered(first)) {
    return false;
  }
  const suited = hand.handTiles.every(tile => suitOf(tile) === suitOf(first));
  const counts = SUIT_TILES[suitOf(first)].map((tile: Tile) => countOf(hand.handTiles, tile));
  const enough = counts.every((n, i) => n >= (i === 0 || i === 8 ? 3 : 1));
  return suited && hand.handTiles.length === 14 && enough;
}

export function handPatterns(split: CompleteSplit): PatternType[] {
  const pongs = pongsOf(split);
  const winds = pongs.filter(tile => suitOf(tile) === 'WIND').length;
  const dragons = pongs.filter(tile => suitOf(tile) === 'DRAGON').length;
  if (winds === 4) {
    return ['GREAT_WINDS'];
  }
  if (winds + dragons === 4 && isHonor(split.eye)) {
    return ['ALL_HONOR_TILES'];
  }
  if (pongs.length === 4 && [...pongs, split.eye].every(isTerminal)) {
    return ['ORPHANS'];
  }
  return [
    ...(split.chows.length === 4 ? (['COMMON_HAND'] as const) : []),
    ...pongPatterns(split),
    ...honorPatterns(split, winds, dragons),
    ...suitPatterns(split),
  ];
}

function pongPatterns(split: CompleteSplit): PatternType[] {
  const pongs = pongsOf(split);
  if (pongs.length !== 4) {
    return [];
  }
  if ([...pongs, split.eye].every(isTerminalOrHonor)) {
    return ['ALL_IN_TRIPLETS', 'MIXED_ORPHANS'];
  }
  return ['ALL_IN_TRIPLETS'];
}

function honorPatterns(split: CompleteSplit, winds: number, dragons: number): PatternType[] {
  const patterns: PatternType[] = [];
  if (winds === 3 && suitOf(split.eye) === 'WIND') {
    patterns.push('SMALL_WINDS');
  }
  if (dragons === 3) {
    patterns.push('GREAT_DRAGON');
  }
  if (dragons === 2 && suitOf(split.eye) === 'DRAGON') {
    patterns.push('SMALL_DRAGON');
  }
  return patterns;
}

function suitPatterns(split: CompleteSplit): PatternType[] {
  const groups = [...split.chows, ...pongsOf(split), split.eye];
  const numberedSuits = new Set(groups.filter(isNumbered).map(suitOf));
  if (numberedSuits.size !== 1) {
    return [];
  }
  return [groups.some(isHonor) ? 'MIXED_ONE_SUIT' : 'ALL_ONE_SUIT'];
}

export function bonusItems(
  hand: Hand,
  split: Grouping,
  patterns: readonly PatternType[]
): PatternType[] {
  const items: PatternType[] = [
    ...(isConcealed(hand) ? (['WIN_FROM_WALL'] as const) : []),
    ...windItems(hand, split),
    ...pongsOf(split)
      .filter(tile => suitOf(tile) === 'DRAGON')
      .map((): PatternType => 'ONE_DRAGON'),
    ...flowerItems(hand.bonusTiles, hand.wind.seat),
  ];
  if (hasLimitHand(patterns)) {
    return items.filter(type => type === 'WIN_FROM_WALL');
  }
  return items;
}

function windItems(hand: Hand, split: Grouping): PatternType[] {
  const pongs = pongsOf(split);
  const items: PatternType[] = [];
  if (pongs.includes(hand.wind.prevailing)) {
    items.push('PREVAILING_WIND');
  }
  if (pongs.includes(hand.wind.seat)) {
    items.push('SEAT_WIND');
  }
  return items;
}

export function flowerItems(bonusTiles: readonly BonusTile[], seat: Wind): PatternType[] {
  if (bonusTiles.length === 0) {
    return ['NO_FLOWERS'];
  }
  if (bonusTiles.length === 8) {
    return ['GREAT_FLOWERS'];
  }
  if (bonusTiles.length === 7) {
    return ['FLOWER_HANDS'];
  }
  const seatNumber = SUIT_TILES.WIND.indexOf(seat) + 1;
  const kinds = ['F', 'S'].map(prefix => ({
    complete: bonusTiles.filter(tile => tile.startsWith(prefix)).length === 4,
    holdsSeat: bonusTiles.some(tile => tile === `${prefix}${seatNumber}`),
  }));
  const own = kinds
    .filter(kind => kind.holdsSeat && !kind.complete)
    .map((): PatternType => 'FLOWER_OF_OWN_WIND');
  if (kinds.some(kind => kind.complete)) {
    return ['ALL_FLOWERS', ...own];
  }
  return own;
}

export function winItems(
  hand: Hand,
  patterns: readonly PatternType[],
  items: readonly PatternType[]
): PatternType[] {
  const flowersOnly =
    patterns.length === 0 && (items.includes('GREAT_FLOWERS') || items.includes('FLOWER_HANDS'));
  const plainItem = hasLimitHand(patterns) || flowersOnly;
  return [...winEvent(hand.win, patterns), ...pickItem(hand.win, patterns, flowersOnly, plainItem)];
}

function winEvent(win: Win, patterns: readonly PatternType[]): readonly PatternType[] {
  if (KONG_WINS.includes(win) && patterns.includes('ALL_KONGS')) {
    return [];
  }
  return WIN_EVENTS[win];
}

function pickItem(
  win: Win,
  patterns: readonly PatternType[],
  flowersOnly: boolean,
  plainItem: boolean
): PatternType[] {
  if (SELF_PICKED.includes(win)) {
    return [plainItem ? 'SELF_PICK_WITHOUT_EXTRA_FAAN' : 'SELF_PICK'];
  }
  if (patterns.includes('THIRTEEN_ORPHANS') || flowersOnly) {
    return ['SELF_PICK_WITHOUT_EXTRA_FAAN'];
  }
  return [];
}
