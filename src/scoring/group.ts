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

const startsChow = (entries: readonly Entry[], i: number): boolean => {
  const nextCount = entries[i + 1]?.count ?? 0;
  const afterNextCount = entries[i + 2]?.count ?? 0;
  return nextCount > 0 && afterNextCount > 0;
};

const withPong = (entries: readonly Entry[], suited: boolean, i: number, tile: Tile): Sets[] =>
  sets(remove(entries, i, 1, 3), suited, i, false).map(rest => ({
    chows: rest.chows,
    pongs: [tile, ...rest.pongs],
  }));

const withChow = (entries: readonly Entry[], suited: boolean, i: number, tile: Tile): Sets[] =>
  sets(remove(entries, i, 3, 1), suited, i, false).map(rest => ({
    chows: [tile, ...rest.chows],
    pongs: rest.pongs,
  }));

const sets = (entries: readonly Entry[], suited: boolean, from = 0, pongAllowed = true): Sets[] => {
  const i = entries.findIndex((entry, k) => k >= from && entry.count > 0);
  const entry = entries[i];
  if (entry === undefined) {
    return [{ chows: [], pongs: [] }];
  }
  const canPong = (pongAllowed || i > from) && entry.count >= 3;
  const canChow = suited && startsChow(entries, i);
  return [
    ...(canPong ? withPong(entries, suited, i, entry.tile) : []),
    ...(canChow ? withChow(entries, suited, i, entry.tile) : []),
  ];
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

const canJoin = (hand: Grouping, split: Grouping): boolean =>
  hand.eye === undefined || split.eye === undefined;

const mergeSuit = (hand: Grouping, split: Grouping, own: Melds): Grouping => {
  const grouping = {
    chows: [...hand.chows, ...own.chows, ...split.chows],
    pongs: [...hand.pongs, ...own.pongs, ...split.pongs],
    kongs: [...hand.kongs, ...own.kongs, ...split.kongs],
  };
  const eye = hand.eye ?? split.eye;
  if (eye === undefined) {
    return grouping;
  }
  return { ...grouping, eye };
};

export const groupHand = (handTiles: readonly Tile[], exposed: Melds): Grouping[] => {
  let hands: Grouping[] = [{ chows: [], pongs: [], kongs: [] }];
  for (const suit of SUITS) {
    const own = (list: readonly Tile[]) => list.filter(tile => suitOf(tile) === suit);
    const ownMelds = {
      chows: own(exposed.chows),
      pongs: own(exposed.pongs),
      kongs: own(exposed.kongs),
    };
    const splits = splitSuit(handTiles.filter(tile => suitOf(tile) === suit));
    hands = hands.flatMap(hand =>
      splits.filter(split => canJoin(hand, split)).map(split => mergeSuit(hand, split, ownMelds))
    );
  }
  return hands;
};
