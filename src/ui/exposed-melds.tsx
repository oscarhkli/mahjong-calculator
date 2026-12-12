import { chowTiles, type Hand, type Tile } from '../scoring';
import type { MeldKind } from './calculator-state';
import { TrashIcon } from './icons';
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
    <div className="mb-5 flex min-h-[24px] w-full flex-wrap justify-center space-x-2 overflow-x-auto rounded-lg bg-slate-300/10 shadow-md">
      {shown.map(([kind, index, tiles]) => (
        <button
          key={`${kind}${index}`}
          type="button"
          className="m-1 flex cursor-pointer items-center rounded-lg bg-slate-300/30 p-1 shadow-md"
          aria-label={tiles.join('')}
          onClick={() => {
            onRemove(kind, index);
          }}
        >
          {tiles.map((tile, position) => (
            <span key={position} className="group relative">
              <TileImage code={tile} />
              <TrashIcon className="pointer-events-none absolute top-1/2 left-1/2 hidden h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-black group-hover:block" />
            </span>
          ))}
        </button>
      ))}
    </div>
  );
}
