import { describe, expect, it } from 'vitest';
import { pickLang } from './lang';

describe('pickLang', () => {
  it.each([
    { saved: 'en', browser: 'zh-HK', lang: 'en' },
    { saved: 'zh', browser: 'en-GB', lang: 'zh' },
    { saved: 'fr', browser: 'zh-HK', lang: 'en' },
    { saved: '', browser: 'zh-HK', lang: 'en' },
    { saved: null, browser: 'zh', lang: 'zh' },
    { saved: null, browser: 'zh-HK', lang: 'zh' },
    { saved: null, browser: 'en-US', lang: 'en' },
    { saved: null, browser: 'ja', lang: 'en' },
  ])('gives $lang for saved $saved and browser $browser', ({ saved, browser, lang }) => {
    expect(pickLang(saved, browser)).toBe(lang);
  });
});
