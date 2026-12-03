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
    it('should display the knowledge label and icon when the result only has the #sfkbid field', () => {
      const element = createTestComponent({raw: {sfkbid: 'kA05G000000001'}});

      const icon = element.shadowRoot.querySelector(selectors.icon);
      const label = element.shadowRoot.querySelector(selectors.label);

      expect(icon.iconName).toBe('standard:knowledge');
      expect(label.textContent).toBe('Knowledge');
    });

    it('should display the knowledge label and icon when the result only has the #sfknowledgearticleid field', () => {
      const element = createTestComponent({
        raw: {sfknowledgearticleid: 'kA05G000000001'},
      });

      const icon = element.shadowRoot.querySelector(selectors.icon);
      const label = element.shadowRoot.querySelector(selectors.label);

      expect(icon.iconName).toBe('standard:knowledge');
      expect(label.textContent).toBe('Knowledge');
    });
  });
});
