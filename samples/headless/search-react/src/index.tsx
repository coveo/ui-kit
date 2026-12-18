import {createRoot} from 'react-dom/client';
import App from './App';
import {buildEngine} from './engine';
import './index.css';

const container = document.getElementById('root')!;
const root = createRoot(container);
buildEngine().then((engine) => root.render(<App engine={engine} />));
