import './style.css';
import {initEngine} from './engine.js';

// Importing the app shell registers every custom element in the tree
// (<commerce-app> pulls in the pages, which pull in their components). It is
// imported once the engine exists, since every component builds its
// controllers from that engine.
initEngine().then(() => import('./components/commerce-app.js'));
