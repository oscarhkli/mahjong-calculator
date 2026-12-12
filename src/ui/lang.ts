import { useEffect, useState } from 'react';
import type { Dictionary } from './dictionary';
import { en } from './en';
import { zh } from './zh';

export type Lang = 'en' | 'zh';

export const LANGS: readonly Lang[] = ['en', 'zh'];

export const LANG_LABELS: Record<Lang, string> = { en: 'English', zh: '中文' };

export const CATALOG: Record<Lang, Dictionary> = { en, zh };

const STORAGE_KEY = 'mahjong101.lang';

export function useLang(): readonly [Lang, (lang: Lang) => void] {
  const [lang, setLang] = useState(() => pickLang(readSaved(), navigator.language));

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === 'zh') {
      void import('./zh-font.css');
    }
  }, [lang]);

  const choose = (next: Lang) => {
    setLang(next);
    save(next);
  };
  return [lang, choose];
}

export function pickLang(saved: string | null, browser: string): Lang {
  if (saved !== null) {
    return LANGS.find(lang => lang === saved) ?? 'en';
  }
  return browser.startsWith('zh') ? 'zh' : 'en';
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function save(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    return;
  }
}
