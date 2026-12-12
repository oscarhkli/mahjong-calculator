import type { Wind } from '../scoring';
import { TileImage } from './tile-button';

interface WindButtonProps {
  readonly caption: string;
  readonly wind: Wind;
  readonly onClick: () => void;
}

export function WindButton({ caption, wind, onClick }: WindButtonProps) {
  return (
    <button
      type="button"
      className="group m-2 flex w-[110px] cursor-pointer flex-col items-center justify-center"
      aria-label={[caption, wind].join('')}
      onClick={onClick}
    >
      <span className="text-center text-sm text-white">{caption}</span>
      <span className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-slate-500 shadow-md transition-colors group-hover:bg-slate-400 group-active:bg-slate-600 [&_img]:m-0 [&_img]:h-auto [&_img]:w-[30px]">
        <TileImage code={wind} />
      </span>
    </button>
  );
}
