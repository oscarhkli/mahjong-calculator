import { chowTiles, type Hand, type Tile } from '../scoring';
import type { MeldKind } from './calculator-state';
import { TileImage } from './tile-button';

interface ExposedMeldsProps {
  readonly melds: Hand['exposedMelds'];
  readonly onRemove: (meld: MeldKind, index: number) => void;
}

export function ExposedMelds({ melds, onRemove }: ExposedMeldsProps) {
  const shown: readonly (readonly [MeldKind, number, readonly Tile[]])[] = [
    ...melds.chows.map((start, index) => ['chows', index, chowTiles(start)] as const),
    ...melds.pongs.map((tile, index) => ['pongs', index, [tile, tile, tile]] as const),
    ...melds.kongs.map((tile, index) => ['kongs', index, [tile, tile, tile, tile]] as const),
  ];
  return (
    <div>
      {shown.map(([kind, index, tiles]) => (
        <button
          key={`${kind}${index}`}
          type="button"
          onClick={() => {
            onRemove(kind, index);
          }}
        >
          {tiles.map((tile, position) => (
            <TileImage key={position} code={tile} />
          ))}
        </button>
      ))}
    </div>
  );
}
