import { describe, expect, it } from 'vitest';
import type { BonusTile, ChowStart, HandError, PatternType, Tile, Wind, Win } from '../scoring';
import {
  calculatorReducer,
  initialState,
  isConditionDisabled,
  isUsedUp,
  openSlots,
  type Condition,
  type MeldKind,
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
    { name: 'a checkbox hides the result', actions: [toggle('selfPick')], hidden: true },
    { name: 'a seat wind turn hides the result', actions: [turn('seat')], hidden: true },
    {
      name: 'a prevailing wind turn hides the result',
      actions: [turn('prevailing')],
      hidden: true,
    },
    {
      name: 'a disabled checkbox keeps the result',
      actions: [toggle('selfPick'), calculate, toggle('robbingKong')],
      hidden: false,
    },
  ])('$name', ({ actions, hidden }) => {
    const state = actions.reduce(calculatorReducer, scored());
    expect(state.result === undefined).toBe(hidden);
  });

  it('Calculate after a change scores the new inputs', () => {
    const state = [toggle('selfPick'), turn('seat'), calculate].reduce(calculatorReducer, scored());
    expect(typesOf(state)).toContain('SELF_PICK');
  });

  it.each<{ name: string; actions: CalculatorAction[] }>([
    { name: 'a pick', actions: pick('C2') },
    { name: 'a removal', actions: [{ type: 'removeHand', index: 0 }] },
    { name: 'a checkbox', actions: [toggle('selfPick')] },
    { name: 'a wind turn', actions: [turn('seat')] },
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

const toggleMeld = (meld: MeldKind): CalculatorAction => ({ type: 'toggleMeld', meld });
const removeMeld = (meld: MeldKind, index: number): CalculatorAction => ({
  type: 'removeMeld',
  meld,
  index,
});
const meldPick = (meld: MeldKind, ...tiles: Tile[]): CalculatorAction[] => [
  toggleMeld(meld),
  ...pick(...tiles),
  toggleMeld(meld),
];

interface Melds {
  chows: ChowStart[];
  pongs: Tile[];
  kongs: Tile[];
}

const melds = (placed: Partial<Melds>): Melds => ({ chows: [], pongs: [], kongs: [], ...placed });

const ELEVEN: Tile[] = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'B1', 'B2'];

describe('exposed melds', () => {
  it.each<{
    name: string;
    actions: CalculatorAction[];
    melds: Partial<Melds>;
    hand: Tile[];
    refused?: true;
  }>([
    {
      name: 'a Chow, a Pong and a Kong go to their own lists, in the order picked',
      actions: [
        ...meldPick('chows', 'C1', 'B4'),
        ...meldPick('pongs', 'D2'),
        ...meldPick('kongs', 'EAST'),
      ],
      melds: { chows: ['C1', 'B4'], pongs: ['D2'], kongs: ['EAST'] },
      hand: [],
    },
    {
      name: 'two Pongs keep the order picked',
      actions: meldPick('pongs', 'D3', 'D2'),
      melds: { pongs: ['D3', 'D2'] },
      hand: [],
    },
    {
      name: 'a second box replaces the first',
      actions: [toggleMeld('chows'), toggleMeld('pongs'), ...pick('B1')],
      melds: { pongs: ['B1'] },
      hand: [],
    },
    {
      name: 'a Chow on rank 8, rank 9, a wind or a dragon is refused',
      actions: meldPick('chows', 'C8', 'B9', 'EAST', 'RED'),
      melds: {},
      hand: [],
      refused: true,
    },
    {
      name: 'a Chow with a tile at 3 copies in the hand is accepted',
      actions: [...pick('C2', 'C2', 'C2'), ...meldPick('chows', 'C1')],
      melds: { chows: ['C1'] },
      hand: ['C2', 'C2', 'C2'],
    },
    {
      name: 'a Chow with a tile at 4 copies in the hand is refused',
      actions: [...pick('C2', 'C2', 'C2', 'C2'), ...meldPick('chows', 'C1')],
      melds: {},
      hand: ['C2', 'C2', 'C2', 'C2'],
    },
    {
      name: 'a Chow with a tile at 3 copies in a Pong is accepted',
      actions: [...meldPick('pongs', 'C2'), ...meldPick('chows', 'C1')],
      melds: { pongs: ['C2'], chows: ['C1'] },
      hand: [],
    },
    {
      name: 'a Chow with a tile at 4 copies across a Pong and the hand is refused',
      actions: [...meldPick('pongs', 'C2'), ...pick('C2'), ...meldPick('chows', 'C1')],
      melds: { pongs: ['C2'] },
      hand: ['C2'],
    },
    {
      name: 'a Chow with a tile at 4 copies in a Kong is refused',
      actions: [...meldPick('kongs', 'C2'), ...meldPick('chows', 'C1')],
      melds: { kongs: ['C2'] },
      hand: [],
    },
    {
      name: 'a Chow with a tile at 4 copies across other Chows is refused',
      actions: meldPick('chows', 'C1', 'C1', 'C2', 'C2', 'C1'),
      melds: { chows: ['C1', 'C1', 'C2', 'C2'] },
      hand: [],
    },
    {
      name: 'a Pong with 1 copy in the hand is accepted',
      actions: [...pick('C1'), ...meldPick('pongs', 'C1')],
      melds: { pongs: ['C1'] },
      hand: ['C1'],
    },
    {
      name: 'a Pong with 2 copies in the hand is refused',
      actions: [...pick('C1', 'C1'), ...meldPick('pongs', 'C1')],
      melds: {},
      hand: ['C1', 'C1'],
      refused: true,
    },
    {
      name: 'a Pong with 1 copy in a Chow is accepted',
      actions: [...meldPick('chows', 'C1'), ...meldPick('pongs', 'C1')],
      melds: { chows: ['C1'], pongs: ['C1'] },
      hand: [],
    },
    {
      name: 'a Pong with 2 copies in two Chows is refused',
      actions: [...meldPick('chows', 'C1', 'C1'), ...meldPick('pongs', 'C1')],
      melds: { chows: ['C1', 'C1'] },
      hand: [],
    },
    {
      name: 'a Pong with another Pong of the tile is refused',
      actions: meldPick('pongs', 'C1', 'C1'),
      melds: { pongs: ['C1'] },
      hand: [],
    },
    {
      name: 'a Kong with no copy in use is accepted',
      actions: meldPick('kongs', 'C1'),
      melds: { kongs: ['C1'] },
      hand: [],
    },
    {
      name: 'a Kong with 1 copy in the hand is refused',
      actions: [...pick('C1'), ...meldPick('kongs', 'C1')],
      melds: {},
      hand: ['C1'],
      refused: true,
    },
    {
      name: 'a Kong with 1 copy in a Chow is refused',
      actions: [...meldPick('chows', 'C1'), ...meldPick('kongs', 'C1')],
      melds: { chows: ['C1'] },
      hand: [],
    },
    {
      name: '11 hand tiles and a Chow are accepted',
      actions: [...pick(...ELEVEN), ...meldPick('chows', 'D1')],
      melds: { chows: ['D1'] },
      hand: ELEVEN,
    },
    {
      name: '12 hand tiles and a Chow are refused',
      actions: [...pick(...ELEVEN, 'B3'), ...meldPick('chows', 'D1')],
      melds: {},
      hand: [...ELEVEN, 'B3'],
      refused: true,
    },
    {
      name: '11 hand tiles and a Kong are accepted, because a Kong takes 3 slots',
      actions: [...pick(...ELEVEN), ...meldPick('kongs', 'D1')],
      melds: { kongs: ['D1'] },
      hand: ELEVEN,
    },
    {
      name: '12 hand tiles and a Pong are refused',
      actions: [...pick(...ELEVEN, 'B3'), ...meldPick('pongs', 'D1')],
      melds: {},
      hand: [...ELEVEN, 'B3'],
    },
    {
      name: '14 hand tiles refuse a hand pick',
      actions: pick(...FOURTEEN, 'D1'),
      melds: {},
      hand: FOURTEEN,
    },
    {
      name: 'a Pong and 9 hand tiles (12 slots) refuse a Chow',
      actions: [
        ...meldPick('pongs', 'EAST'),
        ...pick('C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'),
        ...meldPick('chows', 'D1'),
      ],
      melds: { pongs: ['EAST'] },
      hand: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'],
    },
    {
      name: 'a Pong and 8 hand tiles (11 slots) accept a Chow',
      actions: [
        ...meldPick('pongs', 'EAST'),
        ...pick('C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'),
        ...meldPick('chows', 'D1'),
      ],
      melds: { pongs: ['EAST'], chows: ['D1'] },
      hand: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'],
    },
    {
      name: 'a hand pick with a Pong and 11 hand tiles (14 slots) is refused',
      actions: [...meldPick('pongs', 'EAST'), ...pick(...ELEVEN, 'B3')],
      melds: { pongs: ['EAST'] },
      hand: ELEVEN,
    },
    {
      name: 'removing a Pong, with a Kong picked first, leaves the Chow and the Kong',
      actions: [
        ...meldPick('kongs', 'EAST'),
        ...meldPick('chows', 'C1'),
        ...meldPick('pongs', 'B1'),
        removeMeld('pongs', 0),
      ],
      melds: { chows: ['C1'], kongs: ['EAST'] },
      hand: [],
    },
    {
      name: 'a removal index past the end changes nothing',
      actions: [...meldPick('pongs', 'B1'), removeMeld('pongs', 1)],
      melds: { pongs: ['B1'] },
      hand: [],
      refused: true,
    },
    {
      name: 'a negative removal index changes nothing',
      actions: [...meldPick('pongs', 'B1'), removeMeld('pongs', -1)],
      melds: { pongs: ['B1'] },
      hand: [],
    },
    {
      name: 'removing a meld adds no tile to the hand',
      actions: [...meldPick('kongs', 'B1'), removeMeld('kongs', 0)],
      melds: {},
      hand: [],
    },
    {
      name: 'Clear empties the melds',
      actions: [...meldPick('chows', 'C1'), ...meldPick('pongs', 'B1'), { type: 'clear' }],
      melds: {},
      hand: [],
    },
  ])('$name', ({ actions, melds: expected, hand, refused }) => {
    const state = play(actions);
    expect({ melds: state.melds, hand: state.hand }).toEqual({ melds: melds(expected), hand });
    const at = actions.findLastIndex(({ type }) => type === 'pick' || type === 'removeMeld');
    const last = actions[at];
    if (refused && last) {
      const before = play(actions.slice(0, at));
      expect(calculatorReducer(before, last)).toBe(before);
    }
  });

  it.each<{ name: string; presses: MeldKind[]; box: MeldKind | undefined }>([
    { name: 'one click turns a box on', presses: ['chows'], box: 'chows' },
    { name: 'a second click turns it off', presses: ['chows', 'chows'], box: undefined },
    { name: 'another box replaces it', presses: ['chows', 'pongs'], box: 'pongs' },
    { name: 'three boxes leave the last', presses: ['chows', 'pongs', 'kongs'], box: 'kongs' },
  ])('$name', ({ presses, box }) => {
    expect(play(presses.map(toggleMeld)).meld).toBe(box);
  });

  it('a bonus tile with a box on still goes to the bonus tiles', () => {
    const state = play([toggleMeld('pongs'), ...pick('F1')]);
    expect({ bonus: state.bonus, melds: state.melds }).toEqual({
      bonus: ['F1'],
      melds: melds({}),
    });
  });

  it('Clear keeps the box on', () => {
    expect(play([toggleMeld('kongs'), { type: 'clear' }]).meld).toBe('kongs');
  });

  it.each<{ name: string; actions: CalculatorAction[]; slots: number }>([
    { name: 'starts with 14 open slots', actions: [], slots: 14 },
    { name: 'a hand tile takes 1', actions: pick('C1'), slots: 13 },
    { name: 'a Chow takes 3', actions: meldPick('chows', 'C1'), slots: 11 },
    { name: 'a Pong takes 3', actions: meldPick('pongs', 'C1'), slots: 11 },
    { name: 'a Kong takes 3', actions: meldPick('kongs', 'C1'), slots: 11 },
    {
      name: 'a Kong, a Chow and a Pong take 9',
      actions: [
        ...meldPick('kongs', 'EAST'),
        ...meldPick('chows', 'C1'),
        ...meldPick('pongs', 'B1'),
      ],
      slots: 5,
    },
    {
      name: 'removing the Pong frees 3',
      actions: [
        ...meldPick('kongs', 'EAST'),
        ...meldPick('chows', 'C1'),
        ...meldPick('pongs', 'B1'),
        removeMeld('pongs', 0),
      ],
      slots: 8,
    },
  ])('open slots: $name', ({ actions, slots }) => {
    expect(openSlots(play(actions))).toBe(slots);
  });
});

describe('exposed melds and the result', () => {
  const FLOWER_HAND = pick('F1', 'F2', 'F3', 'F4', 'S1', 'S2', 'S3');
  const KONG_HAND = [
    ...meldPick('kongs', 'B1'),
    ...pick('B2', 'B2', 'B2', 'B3', 'B3', 'B3', 'B8', 'B8', 'B9', 'B9', 'B9'),
  ];

  it('Calculate scores a hand with a Kong and shows no message', () => {
    const state = play([...KONG_HAND, toggle('byKong'), calculate]);
    expect(state.result?.winningHandTypes).toEqual([
      'ALL_IN_TRIPLETS',
      'ALL_ONE_SUIT',
      'NO_FLOWERS',
      'WIN_BY_KONG',
      'SELF_PICK',
    ]);
    expect(state.messages).toEqual([]);
  });

  it('Win by Kong with no Kong still shows its message', () => {
    const state = play([
      ...pick(...ELEVEN),
      ...meldPick('pongs', 'EAST'),
      toggle('byKong'),
      calculate,
    ]);
    expect(state.result).toBeUndefined();
    expect(state.messages).toEqual(['winByKong']);
  });

  it('an accepted meld pick hides the result', () => {
    const scored = play([...FLOWER_HAND, calculate]);
    expect(scored.result).toBeDefined();
    expect(play([...FLOWER_HAND, calculate, ...meldPick('chows', 'C1')]).result).toBeUndefined();
  });

  it('a hand pick hides a flower hand result', () => {
    const scored = play([...FLOWER_HAND, calculate]);
    expect(scored.result).toBeDefined();
    expect(calculatorReducer(scored, { type: 'pick', tile: 'C1' }).result).toBeUndefined();
  });

  it('a meld removal hides the result', () => {
    const scored = play([...KONG_HAND, calculate]);
    expect(scored.result).toBeDefined();
    expect(calculatorReducer(scored, removeMeld('kongs', 0)).result).toBeUndefined();
  });

  it('Clear hides the result', () => {
    expect(play([...KONG_HAND, calculate, { type: 'clear' }]).result).toBeUndefined();
  });

  it('a box toggle keeps the result', () => {
    const scored = play([...KONG_HAND, calculate]);
    expect(calculatorReducer(scored, toggleMeld('chows')).result).toBe(scored.result);
  });

  it('a refused meld pick returns the same state, result kept', () => {
    const scored = play([...KONG_HAND, calculate, toggleMeld('chows')]);
    expect(calculatorReducer(scored, { type: 'pick', tile: 'C1' })).toBe(scored);
    expect(scored.result).toBeDefined();
  });

  it('a bad meld removal index returns the same state, result kept', () => {
    const scored = play([...KONG_HAND, calculate]);
    expect(calculatorReducer(scored, removeMeld('kongs', 1))).toBe(scored);
  });
});

describe('isUsedUp', () => {
  it.each<{ name: string; actions: CalculatorAction[]; tile: Tile | BonusTile; used: boolean }>([
    {
      name: '3 copies leave a tile free',
      actions: pick('C1', 'C1', 'C1'),
      tile: 'C1',
      used: false,
    },
    {
      name: '4 copies use a tile up',
      actions: pick('C1', 'C1', 'C1', 'C1'),
      tile: 'C1',
      used: true,
    },
    {
      name: 'the copies in a Pong count',
      actions: [...meldPick('pongs', 'C1'), ...pick('C1')],
      tile: 'C1',
      used: true,
    },
    {
      name: 'the copy in a Chow counts',
      actions: [...pick('C2', 'C2', 'C2'), ...meldPick('chows', 'C1')],
      tile: 'C2',
      used: true,
    },
    { name: 'a picked bonus tile is used up', actions: pick('F1'), tile: 'F1', used: true },
    { name: 'another bonus tile stays free', actions: pick('F1'), tile: 'F2', used: false },
  ])('$name', ({ actions, tile, used }) => {
    expect(isUsedUp(play(actions), tile)).toBe(used);
  });
});
