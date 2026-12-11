import { tileUrl, type TileCode } from './tiles';

const TILE_WIDTH = 40;
const TILE_HEIGHT = 50;

interface TileImageProps {
  readonly code: TileCode;
}

interface TileButtonProps extends TileImageProps {
  readonly onClick: () => void;
}

export function TileImage({ code }: TileImageProps) {
  return <img src={tileUrl(code)} alt={code} width={TILE_WIDTH} height={TILE_HEIGHT} />;
}

export function TileButton({ code, onClick }: TileButtonProps) {
  return (
    <button type="button" onClick={onClick}>
      <TileImage code={code} />
    </button>
  );
}
