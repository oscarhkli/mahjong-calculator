import { Calculator } from './calculator';
import { en } from './en';
import { Layout } from './layout';

export function App() {
  return (
    <Layout dictionary={en} year={new Date().getFullYear()} currentPage="calculator">
      <Calculator dictionary={en} />
    </Layout>
  );
}
