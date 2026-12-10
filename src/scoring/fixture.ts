import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { HandRequest } from './hand';
import type { Suit, Tile } from './tile';

export interface Melds {
  chows?: readonly Tile[];
  pongs?: readonly Tile[];
  kongs?: readonly Tile[];
}

export interface Candidate extends Melds {
  eye: Tile | null;
  unused: Tile[];
}

export interface Result {
  winningHandTypes: string[];
  faans: number;
}

interface HandRow {
  source: string;
  request: HandRequest;
  groupings?: Record<Suit, Candidate[]>;
  java: Partial<Result> & { error?: string };
  expected: Result;
  reasons?: string[];
}

interface Pattern {
  type: string;
  name: string;
  faans: number;
  limitHand: boolean;
}

interface GroupingRow {
  source: string;
  setType: Suit;
  tiles: Tile[];
  exposedMelds: Melds;
  candidates: Candidate[];
}

const parse = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, 'testdata', name), 'utf8'));

export const handRows = parse('hands.json') as HandRow[];
export const groupingRows = parse('groupings.json') as GroupingRow[];
export const patternRows = parse('patterns.json') as Pattern[];
