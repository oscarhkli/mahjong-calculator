import {
  BONUS_TILES,
  scoreHand,
  SUIT_TILES,
  type BonusTile,
  type HandError,
  type ScoreResult,
  type Tile,
  type Win,
  type Wind,
} from '../scoring';

export type Condition = Exclude<Win, 'discard'>;

export interface CalculatorState {
  readonly hand: readonly Tile[];
  readonly bonus: readonly BonusTile[];
  readonly prevailingWind: Wind;
  readonly seatWind: Wind;
  readonly win: Win;
  readonly result: Extract<ScoreResult, { readonly ok: true }> | undefined;
  readonly messages: readonly HandError[];
}

export type CalculatorAction =
  | { readonly type: 'pick'; readonly tile: Tile | BonusTile }
  | { readonly type: 'removeHand'; readonly index: number }
  | { readonly type: 'removeBonus'; readonly index: number }
  | { readonly type: 'turnWind'; readonly wind: 'prevailing' | 'seat' }
  | { readonly type: 'toggle'; readonly condition: Condition }
  | { readonly type: 'calculate' }
  | { readonly type: 'clear' };

export const initialState: CalculatorState = {
  hand: [],
  bonus: [],
  prevailingWind: 'EAST',
  seatWind: 'EAST',
  win: 'discard',
  result: undefined,
  messages: [],
};

export const MAX_HAND = 14;
const MAX_COPIES = 4;

const isBonus = (tile: Tile | BonusTile): tile is BonusTile =>
  BONUS_TILES.some(bonus => bonus === tile);

const EXTRA_WINS: readonly Win[] = ['lastCatch', 'byKong', 'byDoubleKong'];

const SELF_PICKED: readonly Win[] = ['selfPick', ...EXTRA_WINS];

const without = <T>(tiles: readonly T[], index: number): readonly T[] =>
  tiles.filter((_, i) => i !== index);

function pickTile(state: CalculatorState, tile: Tile | BonusTile): CalculatorState {
  if (isBonus(tile)) {
    return state.bonus.includes(tile)
      ? state
      : { ...state, bonus: [...state.bonus, tile], result: undefined };
  }
  const copies = state.hand.filter(held => held === tile).length;
  if (state.hand.length >= MAX_HAND || copies >= MAX_COPIES) {
    return state;
  }
  return { ...state, hand: [...state.hand, tile], result: undefined };
}

export function isConditionOn(win: Win, condition: Condition): boolean {
  return condition === 'selfPick' ? SELF_PICKED.includes(win) : win === condition;
}

export function isConditionDisabled(win: Win, condition: Condition): boolean {
  if (condition === 'selfPick') {
    return win === 'robbingKong';
  }
  if (condition === 'robbingKong') {
    return win !== 'discard' && win !== 'robbingKong';
  }
  return win === 'robbingKong' || (EXTRA_WINS.includes(win) && win !== condition);
}

function toggleCondition(win: Win, condition: Condition): Win {
  if (isConditionDisabled(win, condition)) {
    return win;
  }
  if (condition === 'selfPick') {
    return win === 'discard' ? 'selfPick' : 'discard';
  }
  if (condition === 'robbingKong') {
    return win === 'robbingKong' ? 'discard' : 'robbingKong';
  }
  return win === condition ? 'selfPick' : condition;
}

function removeHandTile(state: CalculatorState, index: number): CalculatorState {
  return state.hand[index] === undefined
    ? state
    : { ...state, hand: without(state.hand, index), result: undefined };
}

function removeBonusTile(state: CalculatorState, index: number): CalculatorState {
  return state.bonus[index] === undefined
    ? state
    : { ...state, bonus: without(state.bonus, index), result: undefined };
}

function turned(wind: Wind): Wind {
  const winds = SUIT_TILES.WIND;
  return winds[(winds.indexOf(wind) + 1) % winds.length] ?? wind;
}

function turnWind(state: CalculatorState, wind: 'prevailing' | 'seat'): CalculatorState {
  return wind === 'seat'
    ? { ...state, seatWind: turned(state.seatWind) }
    : { ...state, prevailingWind: turned(state.prevailingWind) };
}

function calculate(state: CalculatorState): CalculatorState {
  const scored = scoreHand({
    handTiles: [...state.hand],
    bonusTiles: [...state.bonus],
    wind: { prevailing: state.prevailingWind, seat: state.seatWind },
    winningConditions: {
      isSelfPick: isConditionOn(state.win, 'selfPick'),
      isWinByLastCatch: isConditionOn(state.win, 'lastCatch'),
      isRobbingKong: isConditionOn(state.win, 'robbingKong'),
      isWinByKong: isConditionOn(state.win, 'byKong'),
      isWinByDoubleKong: isConditionOn(state.win, 'byDoubleKong'),
    },
  });
  return scored.ok
    ? { ...state, result: scored, messages: [] }
    : { ...state, result: undefined, messages: scored.errors };
}

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction
): CalculatorState {
  switch (action.type) {
    case 'pick':
      return pickTile(state, action.tile);
    case 'removeHand':
      return removeHandTile(state, action.index);
    case 'removeBonus':
      return removeBonusTile(state, action.index);
    case 'turnWind':
      return turnWind(state, action.wind);
    case 'toggle':
      return { ...state, win: toggleCondition(state.win, action.condition) };
    case 'calculate':
      return calculate(state);
    case 'clear':
      return {
        ...initialState,
        prevailingWind: state.prevailingWind,
        seatWind: state.seatWind,
        win: state.win,
      };
  }
}
