import QuanticFacetValue from 'c/quanticFacetValue';
import {cleanup, buildCreateTestComponent, flushPromises} from 'c/testUtils';

const exampleItem = {
  value: 'Thread',
  numberOfResults: 7141,
  highlightedResult: 'Community',
};

const selectors = {
  facetValueContainer: '[data-testid="facet__value"]',
};

const createTestComponent = buildCreateTestComponent(
  QuanticFacetValue,
  'c-quantic-facet-value',
  {
    item: exampleItem,
    formattingFunction: () => 'Community',
  }
);

async function renderAndListenToSelectValue() {
  const element = createTestComponent();
  const selectValueHandler = jest.fn();
  element.addEventListener('quantic__selectvalue', selectValueHandler);
  await flushPromises();
  return {element, selectValueHandler};
}

describe('c-quantic-facet-value', () => {
  afterEach(() => {
    cleanup();
  });

  it('should dispatch the quantic__selectvalue event with the item and its caption when clicked', async () => {
    const {element, selectValueHandler} = await renderAndListenToSelectValue();

    element.shadowRoot.querySelector(selectors.facetValueContainer).click();

    expect(selectValueHandler).toHaveBeenCalledTimes(1);
    expect(selectValueHandler.mock.calls[0][0].detail).toEqual({
      item: exampleItem,
      value: 'Community',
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
        value: 'Community',
      });
    }
  );
});
