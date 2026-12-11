import type { Wind } from '../scoring';
import { TileImage } from './tile-button';

interface WindButtonProps {
  readonly caption: string;
  readonly wind: Wind;
  readonly onClick: () => void;
}

export function WindButton({ caption, wind, onClick }: WindButtonProps) {
  return (
    <button type="button" onClick={onClick}>
      <span>{caption}</span>
      <TileImage code={wind} />
    </button>
  );
}
