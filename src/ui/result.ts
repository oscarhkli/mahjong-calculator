import {
  hasLimitHand,
  PATTERNS,
  type HandError,
  type PatternType,
  type ScoreResult,
} from '../scoring';

type Scored = Extract<ScoreResult, { readonly ok: true }>;

export interface ResultView {
  readonly rows: readonly { readonly type: PatternType; readonly faans: string }[];
  readonly trick: boolean;
  readonly limit: boolean;
}

const MESSAGE_RANK: Record<HandError, number> = {
  incomplete: 0,
  winByKong: 1,
  winByDoubleKong: 2,
  selfPickAndRobbingKong: 3,
  needsSelfPick: 4,
  extrasConflict: 5,
  tooManyTiles: 6,
  tileOverflow: 7,
  duplicateBonusTile: 8,
};

export function describeResult({ winningHandTypes }: Scored): ResultView {
  return {
    rows: winningHandTypes.map(type => ({
      type,
      faans: PATTERNS[type].faans > 0 ? `+${PATTERNS[type].faans}` : '',
    })),
    trick: winningHandTypes.includes('TRICK_HAND'),
    limit: hasLimitHand(winningHandTypes),
  };
}

export function orderedMessages(errors: readonly HandError[]): HandError[] {
  return [...errors].sort((a, b) => MESSAGE_RANK[a] - MESSAGE_RANK[b]);
}
