export const SUIT_TILES = {
  WIND: ['EAST', 'SOUTH', 'WEST', 'NORTH'],
  DRAGON: ['RED', 'GREEN', 'WHITE'],
  CHARACTER: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'],
  BAMBOO: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'],
  DOT: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'],
} as const;

export type Suit = keyof typeof SUIT_TILES;
export type Tile = (typeof SUIT_TILES)[Suit][number];

export const SUITS = Object.keys(SUIT_TILES) as Suit[];

const SUIT_OF = Object.fromEntries(
  SUITS.flatMap(suit => SUIT_TILES[suit].map(tile => [tile, suit] as const))
) as Record<Tile, Suit>;

export const suitOf = (tile: Tile): Suit => SUIT_OF[tile];

export const rankOf = (tile: Tile): number =>
  (SUIT_TILES[suitOf(tile)] as readonly Tile[]).indexOf(tile) + 1;
