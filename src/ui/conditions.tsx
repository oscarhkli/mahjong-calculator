import { isConditionDisabled, isConditionOn, type Condition } from './calculator-state';
import type { Dictionary } from './dictionary';
import type { Win } from '../scoring';

interface ConditionsProps {
  readonly dictionary: Dictionary;
  readonly win: Win;
  readonly onToggle: (condition: Condition) => void;
}

const CONDITIONS: readonly Condition[] = [
  'selfPick',
  'lastCatch',
  'robbingKong',
  'byKong',
  'byDoubleKong',
];

export function Conditions({ dictionary, win, onToggle }: ConditionsProps) {
  return (
    <>
      <h2>{dictionary.layout.extraWinningConditions}</h2>
      <div>
        {CONDITIONS.map(condition => (
          <label key={condition}>
            <input
              type="checkbox"
              checked={isConditionOn(win, condition)}
              disabled={isConditionDisabled(win, condition)}
              onChange={() => {
                onToggle(condition);
              }}
            />
            {dictionary.conditions[condition]}
          </label>
        ))}
      </div>
    </>
  );
}
