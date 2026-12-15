import {afterAll, beforeAll, beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';
import {registerAutoloader} from './index';

const mockCustomElementsRegistry = new Map<string, CustomElementConstructor>();

const mockCustomElements = {
  define: vi.fn((name: string, constructorFn: CustomElementConstructor) => {
    mockCustomElementsRegistry.set(name, constructorFn);
  }),
  get: vi.fn((name: string) => mockCustomElementsRegistry.get(name)),
  whenDefined: vi.fn((name: string) => {
    const constructorFn = mockCustomElementsRegistry.get(name);
    return constructorFn ? Promise.resolve(constructorFn) : new Promise(() => {});
  }),
  upgrade: vi.fn(),
};

class XTestComponent extends HTMLElement {}
class XTestComponentInside extends HTMLElement {}
class XTestComponentInShadowRoot extends HTMLElement {}
class XTestComponentInLateShadowRoot extends HTMLElement {}

const failingComponentError = new Error('chunk load failed');

vi.mock('@/src/components/lazy-index.js', () => ({
  __esModule: true,
  default: {
    'x-test-component': async () => {
      customElements.define('x-test-component', XTestComponent);
    },
    'x-test-component-inside': async () => {
      customElements.define('x-test-component-inside', XTestComponentInside);
    },
    'x-test-component-in-shadow-root': async () => {
      customElements.define('x-test-component-in-shadow-root', XTestComponentInShadowRoot);
    },
    'x-test-component-in-late-shadow-root': async () => {
      customElements.define('x-test-component-in-late-shadow-root', XTestComponentInLateShadowRoot);
    },
    'x-failing-component': async () => {
      throw failingComponentError;
    },
  },
}));

describe('autoloader', () => {
  beforeAll(() => {
    vi.stubGlobal('customElements', mockCustomElements);
    vi.useFakeTimers();
  });

  afterAll(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('#registerAutoloader', () => {
    const waitForNextTick = () => vi.runAllTimersAsync();

    const setupComponent = async (elementFactory: () => HTMLElement) => {
      const element = elementFactory();
      document.body.appendChild(element);
      registerAutoloader();
      await waitForNextTick();
      return element;
    };

    beforeEach(() => {
      mockCustomElementsRegistry.clear();
      document.body.innerHTML = '';
    });

    it('should register components when added to DOM', async () => {
      await setupComponent(() => document.createElement('x-test-component'));
      expect(customElements.get('x-test-component')).toBeDefined();
    });

    it('should discover components in template content', async () => {
      const template = document.createElement('template');
      template.innerHTML = '<x-test-component></x-test-component>';
      await setupComponent(() => template);
      expect(customElements.get('x-test-component')).toBeDefined();
    });

    it('should discover nested components', async () => {
      await setupComponent(() => {
        const container = document.createElement('div');
        container.innerHTML = `
          <div>
            <x-test-component></x-test-component>
            <template>
              <x-test-component-inside></x-test-component-inside>
            </template>
          </div>
        `;
        return container;
      });

      expect(customElements.get('x-test-component')).toBeDefined();
      expect(customElements.get('x-test-component-inside')).toBeDefined();
    });

    it('should register components when dynamically added to DOM', async () => {
      registerAutoloader();

      const element = document.createElement('div');
      element.innerHTML = '<x-test-component></x-test-component>';

      document.body.appendChild(element);
      await waitForNextTick();

      expect(customElements.get('x-test-component')).toBeDefined();
    });

    it('should handle components inside templates within shadow DOM', async () => {
      await setupComponent(() => {
        const element = document.createElement('x-test-component');
        element.attachShadow({mode: 'open'});
        const template = document.createElement('template');
        template.innerHTML = '<x-test-component-inside>test</x-test-component-inside>';

        element.shadowRoot!.appendChild(template);
        return element;
      });

      expect(customElements.get('x-test-component-inside')).toBeDefined();
    });

    it('should register components added to a shadow root passed as the root', async () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadowRoot = host.attachShadow({mode: 'open'});
      registerAutoloader(shadowRoot);
      await waitForNextTick();

      shadowRoot.innerHTML = '<x-test-component-in-shadow-root></x-test-component-in-shadow-root>';
      await waitForNextTick();

      expect(customElements.get('x-test-component-in-shadow-root')).toBeDefined();
    });

    it('should not look into a shadow root attached after the scan, even once its host gets the hydrated class', async () => {
      const host = await setupComponent(() => document.createElement('late-shadow-host'));

      host.attachShadow({mode: 'open'}).innerHTML =
        '<x-test-component-in-late-shadow-root></x-test-component-in-late-shadow-root>';
      host.classList.add('hydrated');
      await waitForNextTick();

      expect(customElements.get('x-test-component-in-late-shadow-root')).toBeUndefined();
    });

    it('should upgrade custom elements on root', async () => {
      const upgradeSpy = vi.spyOn(customElements, 'upgrade');

      await setupComponent(() => document.createElement('div'));
      expect(upgradeSpy).toHaveBeenCalled();
    });

    describe('when a component fails to register', () => {
      let consoleErrorSpy: MockInstance<typeof console.error>;

      beforeEach(() => {
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      });

      it('should log an error mentioning the failing tag name', async () => {
        await setupComponent(() => document.createElement('x-failing-component'));

        expect(consoleErrorSpy).toHaveBeenCalledWith(
          expect.stringContaining('x-failing-component'),
          failingComponentError
        );
      });

      it('should not throw', async () => {
        await expect(
          setupComponent(() => document.createElement('x-failing-component'))
        ).resolves.toBeDefined();
      });

      it('should still register the other components in the same batch', async () => {
        await setupComponent(() => {
          const container = document.createElement('div');
          container.innerHTML = `
            <x-failing-component></x-failing-component>
            <x-test-component></x-test-component>
          `;
          return container;
        });

        expect(customElements.get('x-test-component')).toBeDefined();
      });
    });

    it('should not log an error when a component registers successfully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await setupComponent(() => document.createElement('x-test-component'));

      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });
});
