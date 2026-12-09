import QuanticSortOption from 'c/quanticSortOption';
import {warnDeprecationOnce} from 'c/quanticUtils';
// @ts-ignore
import {createElement} from 'lwc';

jest.mock('c/quanticUtils', () => ({warnDeprecationOnce: jest.fn()}));

const exampleOption = {
  label: 'Date descending',
  criterion: {by: 'date', order: 'descending'},
};

function createTestComponent(options) {
  const element = createElement('c-quantic-sort-option', {
    is: QuanticSortOption,
  });
  for (const [key, value] of Object.entries(options)) {
    element[key] = value;
  }
  document.body.appendChild(element);
  return element;
}

describe('c-quantic-sort-option', () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it('should warn that the value property is deprecated when it is set', () => {
    createTestComponent({...exampleOption, value: 'Date descending'});

    expect(warnDeprecationOnce).toHaveBeenCalledTimes(1);
    expect(warnDeprecationOnce).toHaveBeenCalledWith(
      'c-quantic-sort-option.value',
      expect.stringContaining('The "value" property of c-quantic-sort-option')
    );
  });

  it('should not warn when the value property is not set', () => {
    createTestComponent(exampleOption);

    expect(warnDeprecationOnce).not.toHaveBeenCalled();
  });
});
