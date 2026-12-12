import type { HandError, PatternType } from '../scoring';
import type { Condition, MeldKind } from './calculator-state';

export interface Dictionary {
  readonly brand: string;
  readonly logoAlt: string;
  readonly language: string;
  readonly menu: {
    readonly toggle: string;
    readonly close: string;
  };
  readonly symbols: {
    readonly menu: string;
    readonly cross: string;
    readonly calculate: string;
    readonly clear: string;
  };
  readonly pages: {
    readonly about: string;
    readonly calculator: string;
  };
  readonly about: {
    readonly title: string;
    readonly paragraphs: readonly [string, ...string[]];
  };
  readonly footer: {
    readonly byline: string;
    readonly author: string;
    readonly authorLabel: string;
    readonly copyright: string;
    readonly donateLabel: string;
    readonly donateAlt: string;
  };
  readonly layout: {
    readonly hands: string;
    readonly exposedMelds: string;
    readonly bonusTiles: string;
    readonly clear: string;
    readonly calculate: string;
    readonly prevailingWind: string;
    readonly seatWind: string;
    readonly extraWinningConditions: string;
  };
  readonly conditions: Record<Condition, string>;
  readonly melds: Record<MeldKind, string>;
  readonly result: {
    readonly title: string;
    readonly totalFaans: string;
    readonly lose: string;
    readonly limitHand: string;
    readonly warning: string;
  };
  readonly patterns: Record<PatternType, string>;
  readonly errors: Record<HandError, string>;
}
