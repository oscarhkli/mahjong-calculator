export const SUIT_TILES = {
  WIND: ['EAST', 'SOUTH', 'WEST', 'NORTH'],
  DRAGON: ['RED', 'GREEN', 'WHITE'],
  CHARACTER: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'],
  BAMBOO: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'],
  DOT: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'],
} as const;

export type Suit = keyof typeof SUIT_TILES;
export type Tile = (typeof SUIT_TILES)[Suit][number];

export const SUITS = [
  'WIND',
  'DRAGON',
  'CHARACTER',
  'BAMBOO',
  'DOT',
] as const satisfies readonly Suit[];

const SUIT_OF = {
  EAST: 'WIND',
  SOUTH: 'WIND',
  WEST: 'WIND',
  NORTH: 'WIND',
  RED: 'DRAGON',
  GREEN: 'DRAGON',
  WHITE: 'DRAGON',
  C1: 'CHARACTER',
  C2: 'CHARACTER',
  C3: 'CHARACTER',
  C4: 'CHARACTER',
  C5: 'CHARACTER',
  C6: 'CHARACTER',
  C7: 'CHARACTER',
  C8: 'CHARACTER',
  C9: 'CHARACTER',
  B1: 'BAMBOO',
  B2: 'BAMBOO',
  B3: 'BAMBOO',
  B4: 'BAMBOO',
  B5: 'BAMBOO',
  B6: 'BAMBOO',
  B7: 'BAMBOO',
  B8: 'BAMBOO',
  B9: 'BAMBOO',
  D1: 'DOT',
  D2: 'DOT',
  D3: 'DOT',
  D4: 'DOT',
  D5: 'DOT',
  D6: 'DOT',
  D7: 'DOT',
  D8: 'DOT',
  D9: 'DOT',
} satisfies Record<Tile, Suit>;

export const suitOf = (tile: Tile): Suit => SUIT_OF[tile];

export const rankOf = (tile: Tile): number => {
  const siblings: readonly Tile[] = SUIT_TILES[suitOf(tile)];
  return siblings.indexOf(tile) + 1;
};
