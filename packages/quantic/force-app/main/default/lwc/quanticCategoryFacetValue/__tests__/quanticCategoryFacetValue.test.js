import QuanticCategoryFacetValue from 'c/quanticCategoryFacetValue';
import {cleanup, buildCreateTestComponent, flushPromises} from 'c/testUtils';

const exampleItem = {
  value: 'Paris',
  numberOfResults: 12,
  path: ['USA', 'Texas', 'Paris'],
};

const selectors = {
  facetValueContainer: '[data-testid="facet__value-container"]',
};

const createTestComponent = buildCreateTestComponent(
  QuanticCategoryFacetValue,
  'c-quantic-category-facet-value',
  {
    item: exampleItem,
    formattingFunction: () => 'Paris, Texas',
  }
);

async function renderAndListenToSelectValue() {
  const element = createTestComponent();
  const selectValueHandler = jest.fn();
  element.addEventListener('quantic__selectvalue', selectValueHandler);
  await flushPromises();
  return {element, selectValueHandler};
}

describe('c-quantic-category-facet-value', () => {
  afterEach(() => {
    cleanup();
  });

  it('should dispatch the quantic__selectvalue event with the item and its caption when clicked', async () => {
    const {element, selectValueHandler} = await renderAndListenToSelectValue();

    element.shadowRoot.querySelector(selectors.facetValueContainer).click();

    expect(selectValueHandler).toHaveBeenCalledTimes(1);
    expect(selectValueHandler.mock.calls[0][0].detail).toEqual({
      item: exampleItem,
      value: 'Paris, Texas',
    });
  });

  it.each(['Enter', 'Space'])(
    'should dispatch the quantic__selectvalue event with the item and its caption when the %s key is pressed',
    async (code) => {
      const {element, selectValueHandler} =
        await renderAndListenToSelectValue();

      element.shadowRoot
        .querySelector(selectors.facetValueContainer)
        .dispatchEvent(new KeyboardEvent('keydown', {code}));

      expect(selectValueHandler).toHaveBeenCalledTimes(1);
      expect(selectValueHandler.mock.calls[0][0].detail).toEqual({
        item: exampleItem,
        value: 'Paris, Texas',
      });
    }
  );
});
