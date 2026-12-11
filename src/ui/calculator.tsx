import { useReducer } from 'react';
import { BONUS_TILES, SUIT_TILES, type BonusTile, type Tile } from '../scoring';
import { calculatorReducer, initialState, MAX_HAND } from './calculator-state';
import type { Dictionary } from './dictionary';
import { TileButton, TileImage } from './tile-button';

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
  const emptySlots = Array.from({ length: MAX_HAND - state.hand.length }, (_, i) => i);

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
      <button
        type="button"
        onClick={() => {
          dispatch({ type: 'clear' });
        }}
      >
        {dictionary.layout.clear}
      </button>
    </>
  );
}
