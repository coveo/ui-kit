// @ts-ignore
import {createElement} from 'lwc';
import QuanticResultLabel from '../quanticResultLabel';

const selectors = {
  icon: 'lightning-icon',
  label: '.result-label__label',
};

function createTestComponent(result) {
  const element = createElement('c-quantic-result-label', {
    is: QuanticResultLabel,
  });
  element.result = result;
  document.body.appendChild(element);
  return element;
}

describe('c-quantic-result-label', () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  describe('when the result is a knowledge article', () => {
    it('should display the knowledge label and icon when the result has the #sfkbid and #sfkavid fields', () => {
      const element = createTestComponent({
        raw: {sfkbid: 'kA05G000000001', sfkavid: 'ka05G000000001'},
      });

      const icon = element.shadowRoot.querySelector(selectors.icon);
      const label = element.shadowRoot.querySelector(selectors.label);

      expect(icon.iconName).toBe('standard:knowledge');
      expect(label.textContent).toBe('Knowledge');
    });
  });

  describe('when the result has the #sfkbid field but not the #sfkavid field', () => {
    it('should display its object type label and icon', () => {
      const element = createTestComponent({
        raw: {sfkbid: 'kA05G000000001', objecttype: 'Attachment'},
      });

      const icon = element.shadowRoot.querySelector(selectors.icon);
      const label = element.shadowRoot.querySelector(selectors.label);

      expect(icon.iconName).toBe('standard:attachment');
      expect(label.textContent).toBe('Attachment');
    });
  });
});
