import type { Dictionary } from './dictionary';
import { tileUrl, type TileCode } from './tiles';

const TILE_WIDTH = 40;
const TILE_HEIGHT = 50;

interface TileImageProps {
  readonly code: TileCode;
}

interface TileButtonProps extends TileImageProps {
  readonly use: 'remove' | 'pick' | 'usedUp';
  readonly dictionary: Dictionary;
  readonly onClick: () => void;
}

export function TileImage({ code }: TileImageProps) {
  return (
    <img
      src={tileUrl(code)}
      alt={code}
      width={TILE_WIDTH}
      height={TILE_HEIGHT}
      className="pointer-events-none m-[2px] h-[44px] w-[35px] transition-all duration-300 ease-in-out group-hover:brightness-90 sm:h-[52px] sm:w-[41px] md:h-[57px] md:w-[45px]"
    />
  );
}

export function TileButton({ code, use, dictionary, onClick }: TileButtonProps) {
  const dimmed = use === 'usedUp' ? 'opacity-25 grayscale-75' : '';
  return (
    <button
      type="button"
      className={`group relative shrink-0 cursor-pointer ${dimmed}`}
      onClick={onClick}
    >
      <TileImage code={code} />
      {use === 'remove' && <RemoveMark dictionary={dictionary} />}
    </button>
  );
}

export function RemoveMark({ dictionary }: { readonly dictionary: Dictionary }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 text-2xl leading-none text-black group-hover:block"
    >
      {dictionary.symbols.clear}
    </span>
  );
}
