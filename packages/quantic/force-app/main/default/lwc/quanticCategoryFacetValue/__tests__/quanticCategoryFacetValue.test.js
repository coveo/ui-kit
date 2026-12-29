import QuanticCategoryFacetValue from 'c/quanticCategoryFacetValue';
import {warnDeprecationOnce} from 'c/quanticUtils';
import {cleanup, buildCreateTestComponent, flushPromises} from 'c/testUtils';

jest.mock('c/quanticUtils', () => ({
  ...jest.requireActual('c/quanticUtils'),
  warnDeprecationOnce: jest.fn(),
}));

const exampleItem = {
  value: 'Thread',
  numberOfResults: 7141,
  state: 'idle',
  path: ['Thread'],
  children: [],
  isLeafValue: true,
};
const exampleCaption = 'Community';

const selectors = {
  facetValueContainer: '.facet__value-container',
};

const createTestComponent = buildCreateTestComponent(
  QuanticCategoryFacetValue,
  'c-quantic-category-facet-value',
  {
    item: exampleItem,
    formattingFunction: () => exampleCaption,
  }
);

async function renderAndListenToSelectValue(readDetail = () => {}) {
  const element = createTestComponent();
  const selectValueHandler = jest.fn((evt) => readDetail(evt.detail));
  element.addEventListener('quantic__selectvalue', selectValueHandler);
  await flushPromises();
  return {element, selectValueHandler};
}

function click(element) {
  element.shadowRoot.querySelector(selectors.facetValueContainer).click();
}

describe('c-quantic-category-facet-value', () => {
  afterEach(() => {
    cleanup();
  });

  it('should dispatch the quantic__selectvalue event with the item and the caption when clicked', async () => {
    const {element, selectValueHandler} = await renderAndListenToSelectValue();

    click(element);

    expect(selectValueHandler).toHaveBeenCalledTimes(1);
    expect(selectValueHandler.mock.calls[0][0].detail).toEqual({
      item: exampleItem,
      value: exampleCaption,
    });
  });

  it.each(['Enter', 'Space'])(
    'should dispatch the quantic__selectvalue event with the item and the caption when the %s key is pressed',
    async (code) => {
      const {element, selectValueHandler} =
        await renderAndListenToSelectValue();

      element.shadowRoot
        .querySelector(selectors.facetValueContainer)
        .dispatchEvent(new KeyboardEvent('keydown', {code}));

      expect(selectValueHandler).toHaveBeenCalledTimes(1);
      expect(selectValueHandler.mock.calls[0][0].detail).toEqual({
        item: exampleItem,
        value: exampleCaption,
      });
    }
  );

  it('should warn that detail.value is deprecated when a listener reads it', async () => {
    const {element} = await renderAndListenToSelectValue(
      (detail) => detail.value
    );

    click(element);

    expect(warnDeprecationOnce).toHaveBeenCalledTimes(1);
    expect(warnDeprecationOnce).toHaveBeenCalledWith(
      'c-quantic-category-facet-value.quantic__selectvalue.value',
      expect.stringContaining('detail.item')
    );
  });

  it('should not warn when a listener reads only detail.item', async () => {
    const {element} = await renderAndListenToSelectValue(
      (detail) => detail.item
    );

    click(element);

    expect(warnDeprecationOnce).not.toHaveBeenCalled();
  });
});
