import { About } from './about';
import { Calculator } from './calculator';
import type { Dictionary } from './dictionary';
import { CATALOG, useLang } from './lang';
import { Layout } from './layout';

export function App({ page }: { readonly page: keyof Dictionary['pages'] }) {
  const [lang, setLang] = useLang();
  const dictionary = CATALOG[lang];
  const content =
    page === 'about' ? <About dictionary={dictionary} /> : <Calculator dictionary={dictionary} />;
  return (
    <Layout
      dictionary={dictionary}
      year={new Date().getFullYear()}
      currentPage={page}
      lang={lang}
      onLangChange={setLang}
    >
      {content}
    </Layout>
  );
}
