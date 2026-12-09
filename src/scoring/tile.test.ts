import { describe, expect, expectTypeOf, it } from 'vitest';
import { rankOf, suitOf, type Tile } from './tile';

describe('Tile', () => {
  it('accepts only the 34 real tiles', () => {
    expectTypeOf<'D0'>().not.toExtend<Tile>();
    expectTypeOf<'D10'>().not.toExtend<Tile>();
    expectTypeOf<'F1'>().not.toExtend<Tile>();
    expectTypeOf<'D1' | 'EAST' | 'WHITE'>().toExtend<Tile>();
  });

  it.each([
    ['D1', 'DOT', 1],
    ['B9', 'BAMBOO', 9],
    ['C5', 'CHARACTER', 5],
    ['EAST', 'WIND', 1],
    ['NORTH', 'WIND', 4],
    ['RED', 'DRAGON', 1],
    ['WHITE', 'DRAGON', 3],
  ] as const)('puts %s in suit %s at rank %i', (tile, suit, rank) => {
    expect(suitOf(tile)).toBe(suit);
    expect(rankOf(tile)).toBe(rank);
  });
});
