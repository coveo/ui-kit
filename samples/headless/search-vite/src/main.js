import './style.css';
import {initEngine} from './engine.js';

// Importing the app shell registers every custom element in the tree. It is
// imported once the engine exists, since every component builds its
// controllers from that engine.
initEngine().then(() => import('./components/search-app.js'));
