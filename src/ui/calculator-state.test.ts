import { describe, expect, it } from 'vitest';
import type { BonusTile, Tile } from '../scoring';
import {
  calculatorReducer,
  initialState,
  type CalculatorAction,
  type CalculatorState,
} from './calculator-state';

const play = (actions: readonly CalculatorAction[]): CalculatorState =>
  actions.reduce(calculatorReducer, initialState);

const pick = (...tiles: (Tile | BonusTile)[]): CalculatorAction[] =>
  tiles.map(tile => ({ type: 'pick', tile }));

const FOURTEEN: Tile[] = [
  'C1',
  'C1',
  'C1',
  'C1',
  'C2',
  'C2',
  'C2',
  'C2',
  'C3',
  'C3',
  'C3',
  'C3',
  'C4',
  'C4',
];

const ALL_BONUS: BonusTile[] = ['F1', 'F2', 'F3', 'F4', 'S1', 'S2', 'S3', 'S4'];

describe('calculatorReducer', () => {
  it.each<{ name: string; actions: CalculatorAction[]; hand: Tile[]; bonus: BonusTile[] }>([
    { name: 'starts empty', actions: [], hand: [], bonus: [] },
    {
      name: 'a pick appends',
      actions: pick('C2', 'C1', 'C2'),
      hand: ['C2', 'C1', 'C2'],
      bonus: [],
    },
    {
      name: 'a bonus pick goes to the bonus tiles',
      actions: pick('F1', 'S4'),
      hand: [],
      bonus: ['F1', 'S4'],
    },
    {
      name: 'a fifth copy changes nothing',
      actions: pick('C1', 'C1', 'C1', 'C1', 'C1'),
      hand: ['C1', 'C1', 'C1', 'C1'],
      bonus: [],
    },
    {
      name: 'a fifteenth hand tile changes nothing',
      actions: pick(...FOURTEEN, 'C5'),
      hand: FOURTEEN,
      bonus: [],
    },
    {
      name: 'a second copy of a bonus tile changes nothing',
      actions: pick('F1', 'F1'),
      hand: [],
      bonus: ['F1'],
    },
    {
      name: 'bonus tiles do not count towards 14',
      actions: pick(...FOURTEEN, ...ALL_BONUS),
      hand: FOURTEEN,
      bonus: ALL_BONUS,
    },
    {
      name: 'removal takes a hand tile out by index',
      actions: [...pick('C1', 'C2', 'C3'), { type: 'removeHand', index: 1 }],
      hand: ['C1', 'C3'],
      bonus: [],
    },
    {
      name: 'removal takes a bonus tile out by index',
      actions: [...pick('F1', 'F2', 'F3'), { type: 'removeBonus', index: 0 }],
      hand: [],
      bonus: ['F2', 'F3'],
    },
    {
      name: 'a hand index past the end changes nothing',
      actions: [...pick('C1'), { type: 'removeHand', index: 1 }],
      hand: ['C1'],
      bonus: [],
    },
    {
      name: 'a negative hand index changes nothing',
      actions: [...pick('C1'), { type: 'removeHand', index: -1 }],
      hand: ['C1'],
      bonus: [],
    },
    {
      name: 'a bonus index past the end changes nothing',
      actions: [...pick('F1'), { type: 'removeBonus', index: 1 }],
      hand: [],
      bonus: ['F1'],
    },
    {
      name: 'a negative bonus index changes nothing',
      actions: [...pick('F1'), { type: 'removeBonus', index: -1 }],
      hand: [],
      bonus: ['F1'],
    },
    {
      name: 'Clear empties the hand and the bonus tiles',
      actions: [...pick('C1', 'F1'), { type: 'clear' }],
      hand: [],
      bonus: [],
    },
    {
      name: 'after Clear, a bonus tile and 4 copies of a tile can be picked again',
      actions: [
        ...pick('F1', 'C1', 'C1', 'C1', 'C1'),
        { type: 'clear' },
        ...pick('F1', 'C1', 'C1', 'C1', 'C1'),
      ],
      hand: ['C1', 'C1', 'C1', 'C1'],
      bonus: ['F1'],
    },
  ])('$name', ({ actions, hand, bonus }) => {
    expect(play(actions)).toEqual({ hand, bonus });
  });

  it('removing a copy frees its slot for another pick', () => {
    const state = play([
      ...pick('C1', 'C1', 'C1', 'C1'),
      { type: 'removeHand', index: 0 },
      ...pick('C1'),
    ]);
    expect(state.hand).toEqual(['C1', 'C1', 'C1', 'C1']);
  });
});
