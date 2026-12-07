import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  type MockInstance,
  onTestFinished,
  vi,
} from 'vitest';
import {registerAutoloader} from './index';
import {warnOnHydratedShadowRoot} from './stencil-deprecations';

vi.mock('./stencil-deprecations', {spy: true});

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
    'x-failing-component': async () => {
      throw failingComponentError;
    },
  },
}));

describe('autoloader', () => {
  beforeAll(async () => {
    vi.stubGlobal('customElements', mockCustomElements);
    vi.useFakeTimers();
    // The autoloader imports its deprecation warnings on demand; loading them first keeps that import fast.
    await import('./stencil-deprecations');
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

    it('should handle components in shadow roots with hydration', async () => {
      const el = await setupComponent(() => document.createElement('test-component'));

      el.attachShadow({mode: 'open'});
      await waitForNextTick();

      el.shadowRoot!.innerHTML = '<x-test-component></x-test-component>';
      el.classList.add('hydrated');
      await waitForNextTick();

      const childElement = el?.querySelector('x-test-component') as HTMLElement;
      expect(childElement).toBeDefined();
      expect(customElements.get('x-test-component')).toBeDefined();
    });

    it('should upgrade custom elements on root', async () => {
      const upgradeSpy = vi.spyOn(customElements, 'upgrade');

      await setupComponent(() => document.createElement('div'));
      expect(upgradeSpy).toHaveBeenCalled();
    });

    describe('when a custom element has a shadow root', () => {
      let warn: Mock;

      beforeEach(() => {
        // The deprecation warning is logged once per logger, so each test gets a console of its own.
        warn = vi.fn();
        vi.stubGlobal('console', {...console, warn});
      });

      const hydrate = async (element: HTMLElement, shadowContent: string) => {
        element.attachShadow({mode: 'open'}).innerHTML = shadowContent;
        element.classList.add('hydrated');
        await waitForNextTick();
      };

      // The warning comes after an import, so a warning from an earlier test can land here: count only this tag.
      const warningsAboutStencilElement = async () => {
        await import('./stencil-deprecations');
        await waitForNextTick();
        return warn.mock.calls.filter(([message]) => String(message).includes('`stencil-element`'));
      };

      it('should log a deprecation warning once when the elements get the hydrated class and their shadow roots have Atomic components', async () => {
        const first = await setupComponent(() => document.createElement('stencil-element'));
        const second = document.createElement('stencil-element');
        document.body.appendChild(second);
        await waitForNextTick();

        await hydrate(first, '<x-test-component></x-test-component>');
        await hydrate(second, '<x-test-component></x-test-component>');
        await vi.waitFor(() =>
          expect(warn).toHaveBeenCalledWith(expect.stringContaining('`stencil-element`'))
        );

        expect(await warningsAboutStencilElement()).toEqual([
          [
            "[Deprecated] Loading the Atomic components in the shadow root of `stencil-element` when it gets the `hydrated` class is deprecated and will be removed in Atomic v4. Register the element's shadow root with `defineCustomElements(shadowRoot)` in its `componentWillLoad()` or `componentDidLoad()` instead.",
          ],
        ]);
      });

      it('should log a deprecation warning when the Atomic components of the shadow root are inside a template', async () => {
        const element = await setupComponent(() => document.createElement('stencil-element'));

        await hydrate(element, '<template><x-test-component></x-test-component></template>');
        await vi.waitFor(() =>
          expect(warn).toHaveBeenCalledWith(expect.stringContaining('`stencil-element`'))
        );

        expect(await warningsAboutStencilElement()).toHaveLength(1);
      });

      it('should log a deprecation warning when the Atomic components are in the shadow root of a nested custom element', async () => {
        const element = await setupComponent(() => document.createElement('stencil-element'));
        const shadowRoot = element.attachShadow({mode: 'open'});
        shadowRoot.innerHTML = '<nested-custom-element></nested-custom-element>';
        shadowRoot.querySelector('nested-custom-element')!.attachShadow({mode: 'open'}).innerHTML =
          '<x-test-component></x-test-component>';

        element.classList.add('hydrated');
        await waitForNextTick();
        await vi.waitFor(() =>
          expect(warn).toHaveBeenCalledWith(expect.stringContaining('`stencil-element`'))
        );

        expect(await warningsAboutStencilElement()).toHaveLength(1);
      });

      it('should not log a deprecation warning when the shadow root is registered as soon as the element has loaded', async () => {
        const element = await setupComponent(() => document.createElement('stencil-element'));
        const shadowRoot = element.attachShadow({mode: 'open'});
        shadowRoot.innerHTML = '<x-test-component></x-test-component>';

        // Like `await element.componentOnReady()`: Stencil resolves it right after it adds `hydrated`.
        element.classList.add('hydrated');
        await Promise.resolve();
        registerAutoloader(shadowRoot);
        await waitForNextTick();

        expect(await warningsAboutStencilElement()).toEqual([]);
      });

      it('should not log a deprecation warning when the shadow root was registered before the element gets the hydrated class', async () => {
        const element = await setupComponent(() => document.createElement('stencil-element'));
        const shadowRoot = element.attachShadow({mode: 'open'});
        shadowRoot.innerHTML = '<x-test-component></x-test-component>';
        registerAutoloader(shadowRoot);
        await waitForNextTick();

        element.classList.add('hydrated');
        await waitForNextTick();

        expect(customElements.get('x-test-component')).toBe(XTestComponent);
        expect(await warningsAboutStencilElement()).toEqual([]);
      });

      it('should not log a deprecation warning when the element gets the hydrated class and its shadow root has no Atomic component', async () => {
        const element = await setupComponent(() => document.createElement('stencil-element'));

        await hydrate(element, '<div></div>');

        expect(await warningsAboutStencilElement()).toEqual([]);
      });

      it('should not log a deprecation warning when the shadow root exists before the autoloader runs', async () => {
        await setupComponent(() => {
          const element = document.createElement('stencil-element');
          element.attachShadow({mode: 'open'}).innerHTML = '<x-test-component></x-test-component>';
          return element;
        });

        expect(await warningsAboutStencilElement()).toEqual([]);
      });

      it('should not leave an unhandled rejection when the deprecation warning fails', async () => {
        vi.mocked(warnOnHydratedShadowRoot).mockImplementationOnce(() => {
          throw new Error('warning failed');
        });
        const unhandledRejection = vi.fn();
        window.addEventListener('unhandledrejection', unhandledRejection);
        onTestFinished(() => window.removeEventListener('unhandledrejection', unhandledRejection));
        // A rejection is reported in a task of its own, after the promise jobs.
        const nextTask = () =>
          new Promise<void>((resolve) => {
            const channel = new MessageChannel();
            channel.port1.onmessage = () => resolve();
            channel.port2.postMessage(undefined);
          });

        const element = await setupComponent(() =>
          document.createElement('stencil-element-without-warnings')
        );
        await hydrate(element, '<x-test-component></x-test-component>');
        await vi.waitFor(() => expect(warnOnHydratedShadowRoot).toHaveBeenCalled());
        await nextTask();
        await nextTask();

        expect(unhandledRejection).not.toHaveBeenCalled();
      });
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
