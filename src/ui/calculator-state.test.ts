import { describe, expect, it } from 'vitest';
import type { BonusTile, HandError, PatternType, Tile, Wind, Win } from '../scoring';
import {
  calculatorReducer,
  initialState,
  isConditionDisabled,
  type Condition,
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

const COMMON_HAND: Tile[] = [
  'D1',
  'D2',
  'D3',
  'B2',
  'B3',
  'B4',
  'C1',
  'C2',
  'C3',
  'C4',
  'C5',
  'C6',
  'D5',
  'D5',
];

const toggle = (condition: Condition): CalculatorAction => ({ type: 'toggle', condition });
const turn = (wind: 'prevailing' | 'seat'): CalculatorAction => ({ type: 'turnWind', wind });
const calculate: CalculatorAction = { type: 'calculate' };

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
    const state = play(actions);
    expect({ hand: state.hand, bonus: state.bonus }).toEqual({ hand, bonus });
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

describe('winds', () => {
  it.each<{ turns: number; wind: Wind }>([
    { turns: 0, wind: 'EAST' },
    { turns: 1, wind: 'SOUTH' },
    { turns: 2, wind: 'WEST' },
    { turns: 3, wind: 'NORTH' },
    { turns: 4, wind: 'EAST' },
  ])('turned $turns times, a wind is $wind', ({ turns, wind }) => {
    const turned = Array.from({ length: turns }, () => turn('seat'));
    expect(play(turned).seatWind).toBe(wind);
    expect(play(turned.map(() => turn('prevailing'))).prevailingWind).toBe(wind);
  });

  it('turning one wind leaves the other', () => {
    const state = play([turn('prevailing')]);
    expect(state.prevailingWind).toBe('SOUTH');
    expect(state.seatWind).toBe('EAST');
  });
});

describe('winning conditions', () => {
  it.each<{ name: string; start: Condition[]; press: Condition; win: Win }>([
    { name: 'Self-Pick turns on', start: [], press: 'selfPick', win: 'selfPick' },
    { name: 'Self-Pick turns off', start: ['selfPick'], press: 'selfPick', win: 'discard' },
    { name: 'Robbing Kong turns on', start: [], press: 'robbingKong', win: 'robbingKong' },
    {
      name: 'Robbing Kong turns off and leaves Self-Pick off',
      start: ['robbingKong'],
      press: 'robbingKong',
      win: 'discard',
    },
    {
      name: 'Robbing Kong is disabled while Self-Pick is on',
      start: ['selfPick'],
      press: 'robbingKong',
      win: 'selfPick',
    },
    {
      name: 'Self-Pick is disabled while Robbing Kong is on',
      start: ['robbingKong'],
      press: 'selfPick',
      win: 'robbingKong',
    },
    {
      name: 'Last Catch turns Self-Pick on',
      start: [],
      press: 'lastCatch',
      win: 'lastCatch',
    },
    { name: 'Kong turns Self-Pick on', start: [], press: 'byKong', win: 'byKong' },
    {
      name: 'Double Kong replaces Self-Pick',
      start: ['selfPick'],
      press: 'byDoubleKong',
      win: 'byDoubleKong',
    },
    {
      name: 'turning Kong off leaves Self-Pick on',
      start: ['byKong'],
      press: 'byKong',
      win: 'selfPick',
    },
    {
      name: 'turning Self-Pick off turns Last Catch off',
      start: ['lastCatch'],
      press: 'selfPick',
      win: 'discard',
    },
    {
      name: 'Double Kong is disabled while Kong is on',
      start: ['byKong'],
      press: 'byDoubleKong',
      win: 'byKong',
    },
    {
      name: 'Kong is disabled while Last Catch is on',
      start: ['lastCatch'],
      press: 'byKong',
      win: 'lastCatch',
    },
    {
      name: 'Last Catch is disabled while Robbing Kong is on',
      start: ['robbingKong'],
      press: 'lastCatch',
      win: 'robbingKong',
    },
    {
      name: 'Robbing Kong is disabled while Double Kong is on',
      start: ['byDoubleKong'],
      press: 'robbingKong',
      win: 'byDoubleKong',
    },
  ])('$name', ({ start, press, win }) => {
    expect(play([...start.map(toggle), toggle(press)]).win).toBe(win);
  });

  it.each<{ win: Win; disabled: Condition[] }>([
    { win: 'discard', disabled: [] },
    { win: 'selfPick', disabled: ['robbingKong'] },
    { win: 'robbingKong', disabled: ['selfPick', 'lastCatch', 'byKong', 'byDoubleKong'] },
    { win: 'lastCatch', disabled: ['robbingKong', 'byKong', 'byDoubleKong'] },
    { win: 'byKong', disabled: ['robbingKong', 'lastCatch', 'byDoubleKong'] },
    { win: 'byDoubleKong', disabled: ['robbingKong', 'lastCatch', 'byKong'] },
  ])('with win $win, the disabled boxes are $disabled', ({ win, disabled }) => {
    const all: Condition[] = ['selfPick', 'lastCatch', 'robbingKong', 'byKong', 'byDoubleKong'];
    expect(all.filter(condition => isConditionDisabled(win, condition))).toEqual(
      all.filter(condition => disabled.includes(condition))
    );
  });
});

describe('Calculate', () => {
  const scored = (...extra: CalculatorAction[]) =>
    play([...pick(...COMMON_HAND), ...extra, calculate]);
  const typesOf = (state: CalculatorState): readonly PatternType[] | undefined =>
    state.result?.winningHandTypes;

  it('scores a complete hand and shows no message', () => {
    const state = scored();
    expect(typesOf(state)).toEqual(['COMMON_HAND', 'WIN_FROM_WALL', 'NO_FLOWERS']);
    expect(state.messages).toEqual([]);
  });

  it.each<{ name: string; press: Condition; type: PatternType }>([
    { name: 'Last Catch', press: 'lastCatch', type: 'WIN_BY_LAST_CATCH' },
    { name: 'Robbing Kong', press: 'robbingKong', type: 'ROBBING_KONG' },
  ])('$name scores its own pattern', ({ press, type }) => {
    expect(typesOf(scored(toggle(press)))).toContain(type);
  });

  it('Double Kong without a Kong is refused with its message', () => {
    const state = scored(toggle('byDoubleKong'));
    expect(state.result).toBeUndefined();
    expect(state.messages).toEqual(['winByDoubleKong']);
  });

  it('an incomplete hand shows the message and no result', () => {
    const state = play([...pick('C1'), calculate]);
    expect(state.result).toBeUndefined();
    expect(state.messages).toEqual(['incomplete']);
  });

  it('twice stores a new result object with the same content', () => {
    const first = scored();
    const second = calculatorReducer(first, calculate);
    expect(second.result).not.toBe(first.result);
    expect(second.result).toEqual(first.result);
  });

  it('with an error while a result shows, hides the result and shows the message', () => {
    const state = calculatorReducer(calculatorReducer(scored(), toggle('byKong')), calculate);
    expect(state.result).toBeUndefined();
    expect(state.messages).toEqual(['winByKong']);
  });

  it('a success after an error clears the messages', () => {
    const failed = play([...pick('C1'), calculate]);
    const rest = COMMON_HAND.filter((_, i) => i !== COMMON_HAND.indexOf('C1'));
    const state = [...pick(...rest), calculate].reduce(calculatorReducer, failed);
    expect(typesOf(state)).toContain('COMMON_HAND');
    expect(state.messages).toEqual([]);
  });

  it.each<{ name: string; actions: CalculatorAction[]; hidden: boolean }>([
    {
      name: 'a hand removal hides the result',
      actions: [{ type: 'removeHand', index: 0 }],
      hidden: true,
    },
    { name: 'a bonus pick hides the result', actions: pick('F1'), hidden: true },
    {
      name: 'a bonus removal hides the result',
      actions: [...pick('F1'), calculate, { type: 'removeBonus', index: 0 }],
      hidden: true,
    },
    { name: 'a fifteenth tile keeps the result', actions: pick('C9'), hidden: false },
    {
      name: 'a second copy of a bonus tile keeps the result',
      actions: [...pick('F1'), calculate, ...pick('F1')],
      hidden: false,
    },
    {
      name: 'a hand removal past the end keeps the result',
      actions: [{ type: 'removeHand', index: 14 }],
      hidden: false,
    },
    {
      name: 'a bonus removal past the end keeps the result',
      actions: [{ type: 'removeBonus', index: 0 }],
      hidden: false,
    },
    {
      name: 'a wind turn keeps the result',
      actions: [turn('seat'), turn('prevailing')],
      hidden: false,
    },
    { name: 'a checkbox keeps the result', actions: [toggle('selfPick')], hidden: false },
  ])('$name', ({ actions, hidden }) => {
    const state = actions.reduce(calculatorReducer, scored());
    expect(state.result === undefined).toBe(hidden);
  });

  it('a checkbox or wind change shows the old result until Calculate', () => {
    const changed = [toggle('selfPick'), turn('seat')].reduce(calculatorReducer, scored());
    expect(typesOf(changed)).not.toContain('SELF_PICK');
    expect(typesOf(calculatorReducer(changed, calculate))).toContain('SELF_PICK');
  });

  it.each<{ name: string; actions: CalculatorAction[] }>([
    { name: 'a pick', actions: pick('C2') },
    { name: 'a removal', actions: [{ type: 'removeHand', index: 0 }] },
    { name: 'a checkbox', actions: [toggle('selfPick')] },
  ])('$name keeps the messages', ({ actions }) => {
    const failed = play([...pick('C1'), calculate]);
    const state = actions.reduce(calculatorReducer, failed);
    expect(state.messages).toEqual<HandError[]>(['incomplete']);
  });
});

describe('Clear', () => {
  it('empties tiles, result and messages, and keeps winds and the win', () => {
    const state = play([
      ...pick(...COMMON_HAND),
      turn('seat'),
      toggle('selfPick'),
      calculate,
      { type: 'clear' },
    ]);
    expect(state).toEqual({
      ...initialState,
      seatWind: 'SOUTH',
      win: 'selfPick',
    });
    expect(play([...pick('C1'), calculate, { type: 'clear' }]).messages).toEqual([]);
  });
});
