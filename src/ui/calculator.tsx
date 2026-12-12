import { useEffect, useId, useReducer } from 'react';
import { BONUS_TILES, SUIT_TILES, type BonusTile, type Tile } from '../scoring';
import { calculatorReducer, initialState, openSlots } from './calculator-state';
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
    <>
      <h2>{dictionary.layout.hands}</h2>
      <div>
        {state.hand.map((tile, index) => (
          <TileButton
            key={index}
            code={tile}
            onClick={() => {
              dispatch({ type: 'removeHand', index });
            }}
          />
        ))}
        {emptySlots.map(slot => (
          <TileImage key={slot} code="BACK" />
        ))}
      </div>
      <ExposedMelds
        melds={state.melds}
        onRemove={(meld, index) => {
          dispatch({ type: 'removeMeld', meld, index });
        }}
      />
      <h2>{dictionary.layout.bonusTiles}</h2>
      <div>
        {state.bonus.map((tile, index) => (
          <TileButton
            key={tile}
            code={tile}
            onClick={() => {
              dispatch({ type: 'removeBonus', index });
            }}
          />
        ))}
      </div>
      <MeldBoxes
        dictionary={dictionary}
        meld={state.meld}
        onToggle={meld => {
          dispatch({ type: 'toggleMeld', meld });
        }}
      />
      {PALETTE_ROWS.map(row => (
        <div key={row.join()}>
          {row.map(tile => (
            <TileButton
              key={tile}
              code={tile}
              onClick={() => {
                dispatch({ type: 'pick', tile });
              }}
            />
          ))}
        </div>
      ))}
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
      <Conditions
        dictionary={dictionary}
        win={state.win}
        onToggle={condition => {
          dispatch({ type: 'toggle', condition });
        }}
      />
      <div id={messagesId} aria-live="polite">
        {orderedMessages(state.messages).map(code => (
          <p key={code}>
            <span aria-hidden="true">{dictionary.result.warning}</span> {dictionary.errors[code]}
          </p>
        ))}
      </div>
      <button
        type="button"
        aria-describedby={messagesId}
        onClick={() => {
          dispatch({ type: 'calculate' });
        }}
      >
        {dictionary.layout.calculate}
      </button>
      <button
        type="button"
        onClick={() => {
          dispatch({ type: 'clear' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        {dictionary.layout.clear}
      </button>
      {state.result !== undefined && <ResultTable dictionary={dictionary} result={state.result} />}
    </>
  );
}
