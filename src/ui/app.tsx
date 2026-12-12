import { About } from './about';
import { Calculator } from './calculator';
import type { Dictionary } from './dictionary';
import { en } from './en';
import { Layout } from './layout';

export function App({ page }: { readonly page: keyof Dictionary['pages'] }) {
  const content = page === 'about' ? <About dictionary={en} /> : <Calculator dictionary={en} />;
  return (
    <Layout dictionary={en} year={new Date().getFullYear()} currentPage={page}>
      {content}
    </Layout>
  );
}
