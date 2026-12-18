import {defineCustomElements} from '@coveo/atomic/loader';
import '@coveo/atomic/themes/coveo.css';
import {buildEngine} from './engine.js';

// Cart page: recommendations scoped to the cart view, so the engine reports the
// shopper as being on the cart step rather than browsing a listing. Like the home
// page, the standalone search box and the recommendations are initialized
// independently so a slow interface never blocks the other from rendering.
defineCustomElements();

const enginePromise = buildEngine('https://sports.barca.group/cart');

// Standalone search box: it only redirects, so it is not executed here.
customElements.whenDefined('atomic-commerce-interface').then(async () => {
  document.querySelector('atomic-commerce-interface')?.initializeWithEngine(await enginePromise);
});

customElements.whenDefined('atomic-commerce-recommendation-interface').then(async () => {
  const engine = await enginePromise;
  for (const recommendationInterface of document.querySelectorAll(
    'atomic-commerce-recommendation-interface'
  )) {
    recommendationInterface.initializeWithEngine(engine);
  }
});
