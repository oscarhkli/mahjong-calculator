import { SUIT_TILES, SUITS, suitOf, type Suit, type Tile } from './tile';

export interface Grouping {
  readonly chows: readonly Tile[];
  readonly pongs: readonly Tile[];
  readonly kongs: readonly Tile[];
  readonly eye?: Tile;
}

type Melds = Pick<Grouping, 'chows' | 'pongs' | 'kongs'>;

const NUMBERED: readonly Suit[] = ['CHARACTER', 'BAMBOO', 'DOT'];

interface Entry {
  readonly tile: Tile;
  readonly count: number;
}

type Sets = Pick<Grouping, 'chows' | 'pongs'>;

const remove = (entries: readonly Entry[], at: number, span: number, times: number): Entry[] =>
  entries.map((entry, i) => {
    const inSpan = i >= at && i < at + span;
    if (inSpan) {
      return { ...entry, count: entry.count - times };
    }
    return entry;
  });

const has = (entries: readonly Entry[], i: number): boolean => {
  const entry = entries[i];
  return entry !== undefined && entry.count > 0;
};

const sets = (entries: readonly Entry[], suited: boolean, from = 0, pongAllowed = true): Sets[] => {
  const i = entries.findIndex((entry, k) => k >= from && entry.count > 0);
  const entry = entries[i];
  if (entry === undefined) {
    return [{ chows: [], pongs: [] }];
  }
  const result: Sets[] = [];
  if ((pongAllowed || i > from) && entry.count >= 3) {
    for (const rest of sets(remove(entries, i, 1, 3), suited, i, false)) {
      result.push({ chows: rest.chows, pongs: [entry.tile, ...rest.pongs] });
    }
  }
  if (suited && has(entries, i + 1) && has(entries, i + 2)) {
    for (const rest of sets(remove(entries, i, 3, 1), suited, i, false)) {
      result.push({ chows: [entry.tile, ...rest.chows], pongs: rest.pongs });
    }
  }
  return result;
};

export const splitSuit = (tiles: readonly Tile[]): Grouping[] => {
  const first = tiles[0];
  if (first === undefined) {
    return [{ chows: [], pongs: [], kongs: [] }];
  }
  const suit = suitOf(first);
  const suited = NUMBERED.includes(suit);
  const entries = SUIT_TILES[suit].map((tile: Tile) => ({
    tile,
    count: tiles.filter(t => t === tile).length,
  }));
  const result: Grouping[] = sets(entries, suited).map(split => ({ ...split, kongs: [] }));
  for (const [i, entry] of entries.entries()) {
    if (entry.count >= 2) {
      for (const split of sets(remove(entries, i, 1, 2), suited)) {
        result.push({ ...split, kongs: [], eye: entry.tile });
      }
    }
  }
  return result;
};

export const groupHand = (handTiles: readonly Tile[], exposed: Melds): Grouping[] => {
  let hands: Grouping[] = [{ chows: [], pongs: [], kongs: [] }];
  for (const suit of SUITS) {
    const own = (list: readonly Tile[]) => list.filter(tile => suitOf(tile) === suit);
    const splits = splitSuit(handTiles.filter(tile => suitOf(tile) === suit));
    hands = hands.flatMap(hand =>
      splits
        .filter(split => hand.eye === undefined || split.eye === undefined)
        .map(split => {
          const grouping = {
            chows: [...hand.chows, ...own(exposed.chows), ...split.chows],
            pongs: [...hand.pongs, ...own(exposed.pongs), ...split.pongs],
            kongs: [...hand.kongs, ...own(exposed.kongs), ...split.kongs],
          };
          if (hand.eye !== undefined) {
            return { ...grouping, eye: hand.eye };
          }
          if (split.eye !== undefined) {
            return { ...grouping, eye: split.eye };
          }
          return grouping;
        })
    );
  }
  return hands;
};
