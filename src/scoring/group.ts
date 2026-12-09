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
  entries.map((entry, i) =>
    i >= at && i < at + span ? { ...entry, count: entry.count - times } : entry
  );

const sets = (entries: readonly Entry[], suited: boolean, from = 0, pongAllowed = true): Sets[] => {
  const i = entries.findIndex((entry, k) => k >= from && entry.count > 0);
  const entry = entries[i];
  if (entry === undefined) {
    return [{ chows: [], pongs: [] }];
  }
  const pongs =
    (pongAllowed || i > from) && entry.count >= 3
      ? sets(remove(entries, i, 1, 3), suited, i, false).map(rest => ({
          chows: rest.chows,
          pongs: [entry.tile, ...rest.pongs],
        }))
      : [];
  const chows =
    suited && (entries[i + 1]?.count ?? 0) > 0 && (entries[i + 2]?.count ?? 0) > 0
      ? sets(remove(entries, i, 3, 1), suited, i, false).map(rest => ({
          chows: [entry.tile, ...rest.chows],
          pongs: rest.pongs,
        }))
      : [];
  return [...pongs, ...chows];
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
  const withEye = (rest: Entry[], eye?: Tile): Grouping[] =>
    sets(rest, suited).map(split =>
      eye === undefined ? { ...split, kongs: [] } : { ...split, kongs: [], eye }
    );
  return [
    ...withEye(entries),
    ...entries.flatMap((entry, i) =>
      entry.count >= 2 ? withEye(remove(entries, i, 1, 2), entry.tile) : []
    ),
  ];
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
          const eye = hand.eye ?? split.eye;
          const merged = {
            chows: [...hand.chows, ...own(exposed.chows), ...split.chows],
            pongs: [...hand.pongs, ...own(exposed.pongs), ...split.pongs],
            kongs: [...hand.kongs, ...own(exposed.kongs), ...split.kongs],
          };
          return eye === undefined ? merged : { ...merged, eye };
        })
    );
  }
  return hands;
};
