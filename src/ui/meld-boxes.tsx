import type { MeldKind } from './calculator-state';
import type { Dictionary } from './dictionary';

interface MeldBoxesProps {
  readonly dictionary: Dictionary;
  readonly meld: MeldKind | undefined;
  readonly onToggle: (meld: MeldKind) => void;
}

const KINDS: readonly MeldKind[] = ['chows', 'pongs', 'kongs'];

export function MeldBoxes({ dictionary, meld, onToggle }: MeldBoxesProps) {
  return (
    <div>
      {KINDS.map(kind => (
        <label key={kind}>
          <input
            type="checkbox"
            checked={meld === kind}
            onChange={() => {
              onToggle(kind);
            }}
          />
          {dictionary.melds[kind]}
        </label>
      ))}
    </div>
  );
}
