import { useEffect, useId, useReducer } from 'react';
import { BONUS_TILES, SUIT_TILES, type BonusTile, type Tile } from '../scoring';
import { calculatorReducer, initialState, isUsedUp, openSlots } from './calculator-state';
import { Conditions } from './conditions';
import type { Dictionary } from './dictionary';
import { ExposedMelds } from './exposed-melds';
import { MeldBoxes } from './meld-boxes';
import { orderedMessages } from './result';
import { ResultTable } from './result-table';
import { TileButton, TileImage } from './tile-button';
import { WindButton } from './wind-button';

interface CalculatorProps {
  readonly dictionary: Dictionary;
}

const PALETTE_ROWS: readonly (readonly (Tile | BonusTile)[])[] = [
  SUIT_TILES.CHARACTER,
  SUIT_TILES.BAMBOO,
  SUIT_TILES.DOT,
  [...SUIT_TILES.WIND, ...SUIT_TILES.DRAGON],
  BONUS_TILES,
];

const ACTION_BUTTON =
  'm-2 flex h-10 items-center rounded-lg bg-slate-500 px-4 text-2xl leading-none text-white transition-colors hover:bg-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 active:bg-slate-600';

export function Calculator({ dictionary }: CalculatorProps) {
  const [state, dispatch] = useReducer(calculatorReducer, initialState);
  const messagesId = useId();
  const emptySlots = Array.from({ length: openSlots(state) }, (_, i) => i);

  useEffect(() => {
    if (state.result !== undefined) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    }
  }, [state.result]);

  return (
    <div className="p-4">
      <h2 className="text-white">{dictionary.layout.hands}</h2>
      <div className="mb-5 flex w-full flex-wrap items-center justify-center rounded-lg bg-slate-300/10 shadow-md">
        {state.hand.map((tile, index) => (
          <TileButton
            dictionary={dictionary}
            key={index}
            code={tile}
            use="remove"
            onClick={() => {
              dispatch({ type: 'removeHand', index });
            }}
          />
        ))}
        {emptySlots.map(slot => (
          <TileImage key={slot} code="BACK" />
        ))}
      </div>
      <h2 className="text-white">{dictionary.layout.exposedMelds}</h2>
      <ExposedMelds
        dictionary={dictionary}
        melds={state.melds}
        onRemove={(meld, index) => {
          dispatch({ type: 'removeMeld', meld, index });
        }}
      />
      <h2 className="text-white">{dictionary.layout.bonusTiles}</h2>
      <div className="mb-5 flex min-h-[24px] w-full flex-nowrap justify-center overflow-x-auto rounded-lg bg-slate-300/10 shadow-md">
        {state.bonus.map((tile, index) => (
          <TileButton
            dictionary={dictionary}
            key={tile}
            code={tile}
            use="remove"
            onClick={() => {
              dispatch({ type: 'removeBonus', index });
            }}
          />
        ))}
      </div>
      <div className="min-h-[76px] w-full rounded-lg bg-slate-300/10 shadow-md">
        {PALETTE_ROWS.map(row => (
          <div key={row.join()} className="flex w-full flex-nowrap justify-center">
            {row.map(tile => {
              const use = isUsedUp(state, tile) ? 'usedUp' : 'pick';
              return (
                <TileButton
                  dictionary={dictionary}
                  key={tile}
                  code={tile}
                  use={use}
                  onClick={() => {
                    dispatch({ type: 'pick', tile });
                  }}
                />
              );
            })}
          </div>
        ))}
        <MeldBoxes
          dictionary={dictionary}
          meld={state.meld}
          onToggle={meld => {
            dispatch({ type: 'toggleMeld', meld });
          }}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-4">
        <WindButton
          caption={dictionary.layout.prevailingWind}
          wind={state.prevailingWind}
          onClick={() => {
            dispatch({ type: 'turnWind', wind: 'prevailing' });
          }}
        />
        <WindButton
          caption={dictionary.layout.seatWind}
          wind={state.seatWind}
          onClick={() => {
            dispatch({ type: 'turnWind', wind: 'seat' });
          }}
        />
      </div>
      <Conditions
        dictionary={dictionary}
        win={state.win}
        onToggle={condition => {
          dispatch({ type: 'toggle', condition });
        }}
      />
      <div id={messagesId} aria-live="polite" className="m-1 flex justify-center">
        {state.messages.length > 0 && (
          <div className="m-1 w-auto rounded-lg bg-slate-500 p-4 text-center text-sm font-bold text-white shadow-md">
            {orderedMessages(state.messages).map(code => {
              const text = dictionary.errors[code];
              return (
                <p key={code}>
                  <span aria-hidden="true">{dictionary.result.warning}</span> {text}
                </p>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex flex-wrap justify-center">
        <button
          type="button"
          className={ACTION_BUTTON}
          aria-label={dictionary.layout.calculate}
          aria-describedby={messagesId}
          onClick={() => {
            dispatch({ type: 'calculate' });
          }}
        >
          {dictionary.symbols.calculate}
        </button>
        <button
          type="button"
          className={ACTION_BUTTON}
          aria-label={dictionary.layout.clear}
          onClick={() => {
            dispatch({ type: 'clear' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          {dictionary.symbols.clear}
        </button>
      </div>
      {state.result !== undefined && <ResultTable dictionary={dictionary} result={state.result} />}
    </div>
  );
}
