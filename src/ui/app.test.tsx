import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PatternType } from '../scoring';
import { App } from './app';
import { en } from './en';
import { Layout } from './layout';
import { ResultTable } from './result-table';

const COMMON_HAND = 'D1 D2 D3 B2 B3 B4 C1 C2 C3 C4 C5 C6 D5 D5';
const PAGE_HEIGHT = 900;

const scrollTo = vi.fn();
const hidePopover = vi.fn();
let wideScreen = Object.assign(new EventTarget(), { matches: false });

function click(name: string, position = 0) {
  const button = screen.getAllByRole('button', { name }).at(position);
  if (button === undefined) {
    throw new Error(`No button ${name}`);
  }
  fireEvent.click(button);
}

function pick(tiles: string) {
  for (const code of tiles.split(' ')) {
    click(code, -1);
  }
}

const toggle = (name: string) => {
  fireEvent.click(screen.getByRole('checkbox', { name }));
};

const checkbox = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name });

const images = (name: string) => screen.queryAllByRole('img', { name });

describe('App', () => {
  beforeEach(() => {
    wideScreen = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal('matchMedia', () => wideScreen);
    vi.stubGlobal('scrollTo', scrollTo);
    HTMLElement.prototype.hidePopover = hidePopover;
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(PAGE_HEIGHT);
    render(<App page="calculator" />);
  });

  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    { row: 'hand', tiles: 'C1 C2', removed: 'C2', kept: 'C1' },
    { row: 'bonus row', tiles: 'F1 F2', removed: 'F2', kept: 'F1' },
  ])('takes only the clicked tile out of the $row', ({ tiles, removed, kept }) => {
    pick(tiles);
    click(removed);
    expect(images(removed)).toHaveLength(1);
    expect(images(kept)).toHaveLength(2);
  });

  it.each([
    { meld: 'Chow', first: 'C1C2C3', second: 'C4C5C6' },
    { meld: 'Pong', first: 'C1C1C1', second: 'C4C4C4' },
    { meld: 'Kong', first: 'C1C1C1C1', second: 'C4C4C4C4' },
  ])('exposes each $meld and removes only the clicked one', ({ meld, first, second }) => {
    toggle(meld);
    pick('C1 C4');
    click(second);
    expect(screen.queryByRole('button', { name: second })).toBeNull();
    expect(screen.getByRole('button', { name: first })).toBeDefined();
    expect(images('BACK')).toHaveLength(11);
  });

  it('picks single tiles again after the meld box is cleared', () => {
    toggle('Pong');
    toggle('Pong');
    pick('C1');
    expect(checkbox('Pong').checked).toBe(false);
    expect(images('BACK')).toHaveLength(13);
  });

  it.each([
    { turned: 'Prevailing Wind', other: 'Seat Wind' },
    { turned: 'Seat Wind', other: 'Prevailing Wind' },
  ])('turns only the $turned', ({ turned, other }) => {
    click(`${turned}EAST`);
    expect(screen.getByRole('button', { name: `${turned}SOUTH` })).toBeDefined();
    expect(screen.getByRole('button', { name: `${other}EAST` })).toBeDefined();
  });

  it('disables Self-Pick while Robbing Kong is on', () => {
    toggle('Robbing Kong');
    expect(checkbox('Robbing Kong').checked).toBe(true);
    expect(checkbox('Self-Pick').disabled).toBe(true);
    toggle('Robbing Kong');
    expect(checkbox('Self-Pick').disabled).toBe(false);
  });

  it('dims only the tile with no copy left', () => {
    pick('C1 C1 C1 C1 C2');
    const look = (name: string) =>
      screen.getAllByRole('button', { name }).at(-1)?.classList.contains('opacity-25');
    expect(look('C1')).toBe(true);
    expect(look('C2')).toBe(false);
  });

  it('describes Calculate with the error and does not scroll', () => {
    pick('C1');
    click('Calculate');
    const id = screen.getByRole('button', { name: 'Calculate' }).getAttribute('aria-describedby');
    expect(document.getElementById(id ?? '')?.textContent).toContain("The hand isn't completed.");
    expect(screen.queryByRole('heading', { name: 'Result' })).toBeNull();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls down to a new result, and Clear empties the hand and scrolls up', () => {
    pick(COMMON_HAND);
    click('Calculate');
    expect(screen.getByRole('heading', { name: 'Result' })).toBeDefined();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: PAGE_HEIGHT, behavior: 'smooth' });
    click('Clear');
    expect(screen.queryByRole('heading', { name: 'Result' })).toBeNull();
    expect(images('BACK')).toHaveLength(14);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });
  });

  it.each([
    {
      row: 'hand',
      picks: () => {
        pick('C1');
      },
      button: 'C1',
      mark: '⌫',
    },
    {
      row: 'bonus row',
      picks: () => {
        pick('F1');
      },
      button: 'F1',
      mark: '⌫',
    },
    {
      row: 'exposed meld',
      picks: () => {
        toggle('Pong');
        pick('C1');
      },
      button: 'C1C1C1',
      mark: '⌫⌫⌫',
    },
    { row: 'menu close button', picks: () => undefined, button: 'Close Menu', mark: '✕' },
  ])('marks the $row with $mark', ({ picks, button, mark }) => {
    picks();
    expect(screen.getAllByRole('button', { name: button, hidden: true })[0]?.textContent).toBe(
      mark
    );
  });

  it.each([
    { name: 'closes the menu when the screen becomes wide', matches: true, closed: 1 },
    { name: 'leaves the menu when the screen becomes narrow', matches: false, closed: 0 },
  ])('$name', ({ matches, closed }) => {
    wideScreen.matches = matches;
    wideScreen.dispatchEvent(new Event('change'));
    expect(hidePopover).toHaveBeenCalledTimes(closed);
  });
});

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

const texts = (page: Document, selector: string) =>
  [...page.querySelectorAll(selector)].map(element => element.textContent);

const choose = (lang: string) => {
  fireEvent.change(screen.getByRole('combobox'), { target: { value: lang } });
};

const heading = (name: string) => screen.queryByRole('heading', { name });

describe('Language', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => new EventTarget());
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('switches to Chinese and back at once, keeping the picked tiles', () => {
    render(<App page="calculator" />);
    pick('C1');
    expect(screen.getByRole('combobox', { name: 'Language' })).toBeDefined();
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual([
      'English',
      '中文',
    ]);
    choose('zh');
    expect(screen.getByRole('combobox', { name: '語言' })).toBeDefined();
    expect(heading('手牌')).not.toBeNull();
    expect(images('C1')).toHaveLength(2);
    expect(document.documentElement.lang).toBe('zh');
    choose('en');
    expect(heading('Hands')).not.toBeNull();
    expect(images('C1')).toHaveLength(2);
    expect(document.documentElement.lang).toBe('en');
  });

  it('saves only a choice, and starts in the saved language', () => {
    render(<App page="calculator" />);
    expect(localStorage).toHaveLength(0);
    choose('zh');
    cleanup();
    render(<App page="calculator" />);
    expect(heading('手牌')).not.toBeNull();
  });

  it('still changes the language when the browser blocks storage', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    render(<App page="calculator" />);
    choose('zh');
    expect(heading('手牌')).not.toBeNull();
    expect(read).toHaveBeenCalled();
    expect(write).toHaveBeenCalled();
  });
});

describe('About page', () => {
  const page = parse(renderToStaticMarkup(<App page="about" />));

  it('shows its heading and four paragraphs', () => {
    expect(texts(page, 'main h1')).toEqual(['About Mahjong101']);
    expect(texts(page, 'main p')).toEqual([
      'When friends gather in Hong Kong, there’s one classic activity that always stands out – playing Mahjong. It’s a timeless favourite.',
      'But let’s be honest: the Hong Kong Mahjong scoring system can be daunting. With over 15 types of winning hands and more than 10 scoring rules, it’s a challenge to keep everything straight. Usually, there’s that one friend who knows it all. But what if they’re not around?',
      'No need to worry or feel awkward – Mahjong101 is here to help. It calculates faans for you in seconds. Simply input your hand, exposed melds, and game conditions, and Mahjong101 will deliver an accurate score with a detailed breakdown.',
      'Master the faan system and enjoy stress-free Mahjong with Mahjong101!',
    ]);
  });

  it('lets the text be selected', () => {
    expect(page.querySelector('main .select-text h1')).not.toBeNull();
    expect(page.querySelectorAll('main .select-text p')).toHaveLength(4);
  });

  it('lists About before Score Calculator in the nav', () => {
    expect(texts(page, 'header > div > nav a')).toEqual(['About', 'Score Calculator']);
  });

  it('highlights only the About link, in the nav bar and in the menu', () => {
    expect(texts(page, 'header nav a.bg-slate-400')).toEqual(['About', 'About']);
  });
});

describe('Footer', () => {
  const page = parse(
    renderToStaticMarkup(
      <Layout
        dictionary={en}
        year={2026}
        currentPage="calculator"
        lang="en"
        onLangChange={() => undefined}
      >
        {null}
      </Layout>
    )
  );

  it('links to Ko-fi in a new tab with a button image served by this site', () => {
    const link = page.querySelector('footer a[href="https://ko-fi.com/Q5Q219FE1Z"]');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('aria-label')).toBe('Support me at ko-fi.com');
    const image = link?.querySelector('img');
    expect(image?.getAttribute('alt')).toBe('Buy Me a Coffee at ko-fi.com');
    expect(image?.getAttribute('src')).toContain('kofi');
    expect(image?.getAttribute('src')).not.toContain('ko-fi.com');
  });
});

describe('ResultTable', () => {
  it.each<{ name: string; type: PatternType; shown: string[]; hidden: string[] }>([
    {
      name: 'totals the faans',
      type: 'COMMON_HAND',
      shown: ['Total Faans', '>3</td>'],
      hidden: ['(Limit Hand)', 'You lose'],
    },
    {
      name: 'says a trick hand loses, with no total',
      type: 'TRICK_HAND',
      shown: ['You lose'],
      hidden: ['Total Faans', '>3</td>'],
    },
    {
      name: 'marks a limit hand',
      type: 'THIRTEEN_ORPHANS',
      shown: ['Total Faans', '(Limit Hand)'],
      hidden: ['You lose'],
    },
  ])('$name', ({ type, shown, hidden }) => {
    const result = { ok: true, winningHandTypes: [type], faans: 3 } as const;
    const html = renderToStaticMarkup(<ResultTable dictionary={en} result={result} />);
    for (const text of shown) {
      expect(html).toContain(text);
    }
    for (const text of hidden) {
      expect(html).not.toContain(text);
    }
  });
});
