import { BONUS_TILES, type BonusTile, type Tile } from '../scoring';

export interface CalculatorState {
  readonly hand: readonly Tile[];
  readonly bonus: readonly BonusTile[];
}

export type CalculatorAction =
  | { readonly type: 'pick'; readonly tile: Tile | BonusTile }
  | { readonly type: 'removeHand'; readonly index: number }
  | { readonly type: 'removeBonus'; readonly index: number }
  | { readonly type: 'clear' };

export const initialState: CalculatorState = { hand: [], bonus: [] };

export const MAX_HAND = 14;
const MAX_COPIES = 4;

const isBonus = (tile: Tile | BonusTile): tile is BonusTile =>
  BONUS_TILES.some(bonus => bonus === tile);

const without = <T>(tiles: readonly T[], index: number): readonly T[] =>
  tiles.filter((_, i) => i !== index);

function pickTile(state: CalculatorState, tile: Tile | BonusTile): CalculatorState {
  if (isBonus(tile)) {
    return state.bonus.includes(tile) ? state : { ...state, bonus: [...state.bonus, tile] };
  }
  const copies = state.hand.filter(held => held === tile).length;
  if (state.hand.length >= MAX_HAND || copies >= MAX_COPIES) {
    return state;
  }
  return { ...state, hand: [...state.hand, tile] };
}

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction
): CalculatorState {
  switch (action.type) {
    case 'pick':
      return pickTile(state, action.tile);
    case 'removeHand':
      return { ...state, hand: without(state.hand, action.index) };
    case 'removeBonus':
      return { ...state, bonus: without(state.bonus, action.index) };
    case 'clear':
      return initialState;
  }
}
