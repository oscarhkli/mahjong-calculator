import type { MeldKind } from './calculator-state';
import type { Dictionary } from './dictionary';
import { Switch } from './switch';

interface MeldBoxesProps {
  readonly dictionary: Dictionary;
  readonly meld: MeldKind | undefined;
  readonly onToggle: (meld: MeldKind) => void;
}

const KINDS: readonly MeldKind[] = ['chows', 'pongs', 'kongs'];

export function MeldBoxes({ dictionary, meld, onToggle }: MeldBoxesProps) {
  return (
    <div className="flex flex-wrap justify-center gap-4 space-x-4 p-4">
      {KINDS.map(kind => (
        <Switch
          key={kind}
          label={dictionary.melds[kind]}
          checked={meld === kind}
          onChange={() => {
            onToggle(kind);
          }}
        />
      ))}
    </div>
  );
}
