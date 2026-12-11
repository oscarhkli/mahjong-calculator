export interface Dictionary {
  readonly brand: string;
  readonly logoAlt: string;
  readonly pages: {
    readonly calculator: string;
  };
  readonly footer: {
    readonly byline: string;
    readonly author: string;
    readonly authorLabel: string;
    readonly copyright: string;
  };
  readonly layout: {
    readonly hands: string;
    readonly bonusTiles: string;
    readonly clear: string;
  };
}
