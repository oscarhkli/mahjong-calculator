import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { Dictionary } from './dictionary';
import icon from './icon.png';
import kofi from './kofi.png';
import { LANG_LABELS, LANGS, type Lang } from './lang';

const LOGO_SIZE = 32;
const WIDE_SCREEN = '(min-width: 768px)';
const LINK = 'transition-all duration-300 ease-in-out hover:bg-slate-600 hover:text-slate-50';

const PAGES = [
  { name: 'about', href: `${import.meta.env.BASE_URL}about` },
  { name: 'calculator', href: import.meta.env.BASE_URL },
] as const satisfies readonly {
  readonly name: keyof Dictionary['pages'];
  readonly href: string;
}[];

interface LayoutProps {
  readonly dictionary: Dictionary;
  readonly year: number;
  readonly currentPage: keyof Dictionary['pages'];
  readonly lang: Lang;
  readonly onLangChange: (lang: Lang) => void;
  readonly children: ReactNode;
}

interface DictionaryProps {
  readonly dictionary: Dictionary;
}

interface LanguageProps extends DictionaryProps {
  readonly lang: Lang;
  readonly onLangChange: (lang: Lang) => void;
}

interface HeaderProps extends DictionaryProps {
  readonly currentPage: keyof Dictionary['pages'];
}

export function Layout({
  dictionary,
  year,
  currentPage,
  lang,
  onLangChange,
  children,
}: LayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-500 antialiased select-none">
      <Header dictionary={dictionary} currentPage={currentPage} />
      <main className="flex grow justify-center bg-[#305430] p-1">
        <div className="w-full sm:max-w-full md:max-w-[768px]">{children}</div>
      </main>
      <Footer dictionary={dictionary} year={year} lang={lang} onLangChange={onLangChange} />
    </div>
  );
}

function Logo({ dictionary }: DictionaryProps) {
  return (
    <p className="flex items-center font-brand text-lg leading-none text-white">
      <img src={icon} alt={dictionary.logoAlt} width={LOGO_SIZE} height={LOGO_SIZE} />
      &nbsp;{dictionary.brand}
    </p>
  );
}

function Header({ dictionary, currentPage }: HeaderProps) {
  return (
    <header className="flex w-full items-center bg-slate-500 p-4 text-white">
      <Logo dictionary={dictionary} />
      <div className="ml-auto flex items-center">
        <nav className="hidden md:flex">
          <PageLinks dictionary={dictionary} currentPage={currentPage} className="p-1 px-3" />
        </nav>
        <Menu dictionary={dictionary} currentPage={currentPage} />
      </div>
    </header>
  );
}

function Menu({ dictionary, currentPage }: HeaderProps) {
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wide = window.matchMedia(WIDE_SCREEN);
    const closeWhenWide = () => {
      const popover = menu.current;
      if (wide.matches && popover) {
        popover.hidePopover();
      }
    };
    wide.addEventListener('change', closeWhenWide);
    return () => {
      wide.removeEventListener('change', closeWhenWide);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className="h-10 w-10 text-2xl leading-none hover:brightness-90 md:hidden"
        popoverTarget={menuId}
        aria-label={dictionary.menu.toggle}
      >
        {dictionary.symbols.menu}
      </button>
      <div
        ref={menu}
        id={menuId}
        popover="auto"
        className="h-full w-full border-0 bg-slate-500/95 text-white"
      >
        <div className="h-1/6" />
        <button
          type="button"
          className="absolute top-4 right-4 h-10 w-10 text-2xl leading-none text-white hover:brightness-90"
          popoverTarget={menuId}
          popoverTargetAction="hide"
          aria-label={dictionary.menu.close}
        >
          {dictionary.symbols.cross}
        </button>
        <nav className="flex flex-col p-5">
          <PageLinks dictionary={dictionary} currentPage={currentPage} className="h-10 p-2" />
        </nav>
      </div>
    </>
  );
}

function PageLinks({
  dictionary,
  currentPage,
  className,
}: HeaderProps & { readonly className: string }) {
  return PAGES.map(({ name, href }) => {
    const highlight = Object.is(name, currentPage) ? 'bg-slate-400 text-slate-50' : '';
    return (
      <a key={name} href={href} className={`${LINK} ${className} ${highlight}`}>
        {dictionary.pages[name]}
      </a>
    );
  });
}

function Footer({
  dictionary,
  year,
  lang,
  onLangChange,
}: LanguageProps & { readonly year: number }) {
  const { byline, author, authorLabel, copyright, donateLabel, donateAlt } = dictionary.footer;
  return (
    <footer className="mt-auto flex min-h-[100px] w-full flex-wrap items-center bg-slate-500 p-4 font-inter text-sm text-white">
      <div className="mb-2">
        <Logo dictionary={dictionary} />
      </div>
      <div className="ml-auto flex items-center space-x-2">
        <a
          href="https://ko-fi.com/Q5Q219FE1Z"
          target="_blank"
          rel="noreferrer"
          aria-label={donateLabel}
          className="w-[145px] transition-all duration-300 ease-in-out hover:brightness-90"
        >
          <img src={kofi} alt={donateAlt} width={145} height={36} />
        </a>
        <div className="min-w-24 px-1">
          <p>
            {byline}&nbsp;
            <a
              href="https://oscarhkli.com"
              target="_blank"
              rel="noreferrer"
              aria-label={authorLabel}
              className="font-bold text-white underline transition-all duration-300 ease-in-out hover:brightness-75"
            >
              {author}
            </a>
          </p>
          <p className="text-xs">{copyright.replace('{year}', String(year))}</p>
        </div>
        <LanguageSelect dictionary={dictionary} lang={lang} onLangChange={onLangChange} />
      </div>
    </footer>
  );
}

function LanguageSelect({ dictionary, lang, onLangChange }: LanguageProps) {
  return (
    <select
      aria-label={dictionary.language}
      value={lang}
      onChange={event => {
        const chosen = LANGS.find(option => option === event.target.value);
        if (chosen) {
          onLangChange(chosen);
        }
      }}
      className="cursor-pointer rounded-lg border border-slate-200 bg-slate-400 p-1 text-white hover:brightness-90"
    >
      {LANGS.map(option => (
        <option key={option} value={option}>
          {LANG_LABELS[option]}
        </option>
      ))}
    </select>
  );
}
