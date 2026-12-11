import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tileCodes, tileUrl } from './tiles';

const files = readdirSync(new URL('./tiles/', import.meta.url)).map(name =>
  name.replace('.svg', '')
);

describe('tile files', () => {
  it('has 43 codes: 34 tiles, 8 bonus tiles and the back', () => {
    expect(tileCodes).toHaveLength(43);
  });

  it('has a file for every code and no extra file', () => {
    expect([...tileCodes].sort()).toEqual(files.sort());
  });

  it.each(tileCodes)('gives %s a url to its own svg', code => {
    expect(tileUrl(code)).toMatch(new RegExp(`/${code}\\.svg$`));
  });

  it('throws an error naming a code it has no file for', () => {
    expect(() => {
      Reflect.apply(tileUrl, undefined, ['NOPE']);
    }).toThrow('NOPE');
  });
});
