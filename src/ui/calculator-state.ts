import {
  BONUS_TILES,
  chowTiles,
  copiesInUse,
  isChowStart,
  scoreHand,
  SUIT_TILES,
  type BonusTile,
  type Hand,
  type HandError,
  type ScoreResult,
  type Tile,
  type Win,
  type Wind,
} from '../scoring';

export type Condition = Exclude<Win, 'discard'>;
export type MeldKind = keyof Hand['exposedMelds'];

export interface CalculatorState {
  readonly hand: readonly Tile[];
  readonly bonus: readonly BonusTile[];
  readonly melds: Hand['exposedMelds'];
  readonly meld: MeldKind | undefined;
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
  | { readonly type: 'toggleMeld'; readonly meld: MeldKind }
  | { readonly type: 'removeMeld'; readonly meld: MeldKind; readonly index: number }
  | { readonly type: 'turnWind'; readonly wind: 'prevailing' | 'seat' }
  | { readonly type: 'toggle'; readonly condition: Condition }
  | { readonly type: 'calculate' }
  | { readonly type: 'clear' };

export const initialState: CalculatorState = {
  hand: [],
  bonus: [],
  melds: { chows: [], pongs: [], kongs: [] },
  meld: undefined,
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

export const openSlots = ({ hand, melds }: CalculatorState): number =>
  MAX_HAND - hand.length - 3 * (melds.chows.length + melds.pongs.length + melds.kongs.length);

export function isUsedUp(state: CalculatorState, tile: Tile | BonusTile): boolean {
  if (isBonus(tile)) {
    return state.bonus.includes(tile);
  }
  const copies = copiesInUse(state.hand, state.melds).get(tile) ?? 0;
  return copies >= MAX_COPIES;
}

function fits(state: CalculatorState, added: readonly Tile[], slots: number): boolean {
  const copies = copiesInUse([...state.hand, ...added], state.melds);
  return slots <= openSlots(state) && [...copies.values()].every(count => count <= MAX_COPIES);
}

function pickTile(state: CalculatorState, tile: Tile | BonusTile): CalculatorState {
  return isBonus(tile) ? pickBonus(state, tile) : pickSuited(state, tile);
}

function pickBonus(state: CalculatorState, tile: BonusTile): CalculatorState {
  return state.bonus.includes(tile) ? state : { ...state, bonus: [...state.bonus, tile] };
}

function pickSuited(state: CalculatorState, tile: Tile): CalculatorState {
  const { chows, pongs, kongs } = state.melds;
  switch (state.meld) {
    case 'chows':
      return isChowStart(tile) && fits(state, chowTiles(tile), 3)
        ? withMelds(state, { chows: [...chows, tile] })
        : state;
    case 'pongs':
      return fits(state, [tile, tile, tile], 3)
        ? withMelds(state, { pongs: [...pongs, tile] })
        : state;
    case 'kongs':
      return fits(state, [tile, tile, tile, tile], 3)
        ? withMelds(state, { kongs: [...kongs, tile] })
        : state;
    case undefined:
      return fits(state, [tile], 1) ? { ...state, hand: [...state.hand, tile] } : state;
  }
}

function withMelds(
  state: CalculatorState,
  changed: Partial<Hand['exposedMelds']>
): CalculatorState {
  return { ...state, melds: { ...state.melds, ...changed } };
}

function removeMeld(state: CalculatorState, kind: MeldKind, index: number): CalculatorState {
  return state.melds[kind][index] === undefined
    ? state
    : withMelds(state, { [kind]: without(state.melds[kind], index) });
}

function toggleMeld(state: CalculatorState, meld: MeldKind): CalculatorState {
  return { ...state, meld: state.meld === meld ? undefined : meld };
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
  return state.hand[index] === undefined ? state : { ...state, hand: without(state.hand, index) };
}

function removeBonusTile(state: CalculatorState, index: number): CalculatorState {
  return state.bonus[index] === undefined
    ? state
    : { ...state, bonus: without(state.bonus, index) };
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
    exposedMelds: state.melds,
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

const SCORED_INPUTS = ['hand', 'bonus', 'melds', 'prevailingWind', 'seatWind', 'win'] as const;

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction
): CalculatorState {
  const next = applyAction(state, action);
  return SCORED_INPUTS.some(input => next[input] !== state[input])
    ? { ...next, result: undefined }
    : next;
}

function applyAction(state: CalculatorState, action: CalculatorAction): CalculatorState {
  switch (action.type) {
    case 'pick':
      return pickTile(state, action.tile);
    case 'removeHand':
      return removeHandTile(state, action.index);
    case 'removeBonus':
      return removeBonusTile(state, action.index);
    case 'toggleMeld':
      return toggleMeld(state, action.meld);
    case 'removeMeld':
      return removeMeld(state, action.meld, action.index);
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
        meld: state.meld,
      };
  }
}
