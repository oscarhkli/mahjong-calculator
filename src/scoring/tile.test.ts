import { describe, expect, expectTypeOf, it } from 'vitest';
import { rankOf, suitOf, type Tile } from './tile';

const TILES = [
  ['EAST', 'WIND', 1],
  ['SOUTH', 'WIND', 2],
  ['WEST', 'WIND', 3],
  ['NORTH', 'WIND', 4],
  ['RED', 'DRAGON', 1],
  ['GREEN', 'DRAGON', 2],
  ['WHITE', 'DRAGON', 3],
  ['C1', 'CHARACTER', 1],
  ['C2', 'CHARACTER', 2],
  ['C3', 'CHARACTER', 3],
  ['C4', 'CHARACTER', 4],
  ['C5', 'CHARACTER', 5],
  ['C6', 'CHARACTER', 6],
  ['C7', 'CHARACTER', 7],
  ['C8', 'CHARACTER', 8],
  ['C9', 'CHARACTER', 9],
  ['B1', 'BAMBOO', 1],
  ['B2', 'BAMBOO', 2],
  ['B3', 'BAMBOO', 3],
  ['B4', 'BAMBOO', 4],
  ['B5', 'BAMBOO', 5],
  ['B6', 'BAMBOO', 6],
  ['B7', 'BAMBOO', 7],
  ['B8', 'BAMBOO', 8],
  ['B9', 'BAMBOO', 9],
  ['D1', 'DOT', 1],
  ['D2', 'DOT', 2],
  ['D3', 'DOT', 3],
  ['D4', 'DOT', 4],
  ['D5', 'DOT', 5],
  ['D6', 'DOT', 6],
  ['D7', 'DOT', 7],
  ['D8', 'DOT', 8],
  ['D9', 'DOT', 9],
] as const;

describe('Tile', () => {
  it('accepts only the 34 real tiles', () => {
    expectTypeOf<'D0'>().not.toExtend<Tile>();
    expectTypeOf<'D10'>().not.toExtend<Tile>();
    expectTypeOf<'F1'>().not.toExtend<Tile>();
    expectTypeOf<'D1' | 'EAST' | 'WHITE'>().toExtend<Tile>();
  });

  it('lists 34 distinct tiles', () => {
    expect(new Set(TILES.map(([tile]) => tile)).size).toBe(34);
  });

  it.each(TILES)('puts %s in suit %s at rank %i', (tile, suit, rank) => {
    expect(suitOf(tile)).toBe(suit);
    expect(rankOf(tile)).toBe(rank);
  });
});
