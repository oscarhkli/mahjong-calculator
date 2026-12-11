import { BONUS_TILES, SUIT_TILES, type BonusTile, type Tile } from '../scoring';

export type TileCode = Tile | BonusTile | 'BACK';

export const tileCodes: readonly TileCode[] = [
  ...Object.values(SUIT_TILES).flat(),
  ...BONUS_TILES,
  'BACK',
];

const files = import.meta.glob('./tiles/*.svg', { eager: true, query: '?url', import: 'default' });

export function tileUrl(code: TileCode): string {
  const url = files[`./tiles/${code}.svg`];
  if (typeof url !== 'string') {
    throw new Error(`No tile file for ${code}`);
  }
  return url;
}
