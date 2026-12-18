import ReactDOM from 'react-dom/client';
import App from './App.js';
import {initEngine} from './context/engine.js';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root')!);
initEngine().then(() => root.render(<App />));
