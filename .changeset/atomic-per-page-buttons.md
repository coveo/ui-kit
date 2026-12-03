---
'@coveo/atomic': major
---

`atomic-results-per-page` and `atomic-commerce-products-per-page` now render their choices as buttons in a labelled group, with `aria-current="true"` on the current choice, instead of radio inputs. Choosing a page size loads new results and moves focus, which a radio input must not do on its own (WCAG 3.2.2 On Input). Each choice is now its own Tab stop, and arrow keys no longer move between choices. The parts and the `atomic/scrollToTop` event are unchanged; replace any `:checked` or `[type="radio"]` selector with `::part(active-button)`.

See the upgrade guide, "Results-per-page and products-per-page choices".
