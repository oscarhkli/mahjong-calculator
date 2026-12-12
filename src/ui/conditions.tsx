import { isConditionDisabled, isConditionOn, type Condition } from './calculator-state';
import type { Dictionary } from './dictionary';
import type { Win } from '../scoring';
import { Switch } from './switch';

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
      <h2 className="text-white">{dictionary.layout.extraWinningConditions}</h2>
      <div className="flex min-h-[76px] w-full flex-wrap justify-center space-x-2 overflow-x-auto rounded-lg bg-slate-300/10 shadow-md">
        <div className="flex flex-row flex-wrap justify-center gap-4 space-x-4 p-4">
          {CONDITIONS.map(condition => (
            <Switch
              key={condition}
              label={dictionary.conditions[condition]}
              checked={isConditionOn(win, condition)}
              disabled={isConditionDisabled(win, condition)}
              onChange={() => {
                onToggle(condition);
              }}
            />
          ))}
        </div>
      </div>
    </>
  );
}
