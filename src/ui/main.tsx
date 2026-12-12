import { createRoot } from 'react-dom/client';
import { App } from './app';
import './styles.css';

const root = document.getElementById('root');
if (root) {
  const page = root.dataset['page'] === 'about' ? 'about' : 'calculator';
  createRoot(root).render(<App page={page} />);
}
