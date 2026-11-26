import './styles/tokens.css';
import './styles/app.css';
import { AppUI } from './ui/AppUI';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app mount node');
}

new AppUI(root);
