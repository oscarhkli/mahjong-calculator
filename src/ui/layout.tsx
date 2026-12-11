import type { ReactNode } from 'react';
import type { Dictionary } from './dictionary';
import icon from './icon.png';

const LOGO_SIZE = 32;

const PAGES = [
  { name: 'calculator', href: `${import.meta.env.BASE_URL}calculator/` },
] as const satisfies readonly {
  readonly name: keyof Dictionary['pages'];
  readonly href: string;
}[];

interface LayoutProps {
  readonly dictionary: Dictionary;
  readonly year: number;
  readonly children: ReactNode;
}

interface DictionaryProps {
  readonly dictionary: Dictionary;
}

export function Layout({ dictionary, year, children }: LayoutProps) {
  return (
    <>
      <Header dictionary={dictionary} />
      <main>{children}</main>
      <Footer dictionary={dictionary} year={year} />
    </>
  );
}

function Logo({ dictionary }: DictionaryProps) {
  return (
    <p>
      <img src={icon} alt={dictionary.logoAlt} width={LOGO_SIZE} height={LOGO_SIZE} />
      {dictionary.brand}
    </p>
  );
}

function Header({ dictionary }: DictionaryProps) {
  return (
    <header>
      <Logo dictionary={dictionary} />
      <nav>
        {PAGES.map(({ name, href }) => (
          <a key={name} href={href}>
            {dictionary.pages[name]}
          </a>
        ))}
      </nav>
    </header>
  );
}

function Footer({ dictionary, year }: DictionaryProps & { readonly year: number }) {
  const { byline, author, authorLabel, copyright } = dictionary.footer;
  return (
    <footer>
      <Logo dictionary={dictionary} />
      <p>
        {byline}&nbsp;
        <a href="https://oscarhkli.com" target="_blank" rel="noreferrer" aria-label={authorLabel}>
          {author}
        </a>
      </p>
      <p>{copyright.replace('{year}', String(year))}</p>
    </footer>
  );
}
