import ReactDOM from 'react-dom/client';
import App from './App.js';
import {loadSampleConfiguration} from './env.js';
import './index.css';

await loadSampleConfiguration();

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
