import {html, LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  fetchBindings,
  MissingInterfaceParentError,
  waitForAtomicChildrenToBeDefined,
} from './initialization-common-utils';
import '@/src/components/search/atomic-search-interface/atomic-search-interface.js';

@customElement('test-late-slot-wrapper')
// oxlint-disable-next-line @typescript-eslint/no-unused-vars -- <used as an element>
class TestLateSlotWrapper extends LitElement {
  public render() {
    return html`<atomic-external><slot></slot></atomic-external>`;
  }
}

describe('fetchBindings', () => {
  it('should rejects when the component is not the children of a search interface element', async () => {
    const element = document.createElement('my-component');
    await expect(fetchBindings(element)).rejects.toEqual(
      new MissingInterfaceParentError('my-component')
    );
  });

  it("resolves the bindings when it's a children of a configured search interface element", async () => {
    const searchInterface = document.createElement('atomic-search-interface');
    document.body.appendChild(searchInterface);

    await searchInterface.initialize({
      accessToken: '123456789',
      organizationId: 'myorg',
    });

    const element = document.createElement('my-component');
    searchInterface.appendChild(element);
    const bindings = await fetchBindings(element);
    expect(bindings).toMatchObject({
      interfaceElement: searchInterface,
      i18n: searchInterface.i18n,
      store: expect.anything(),
      engine: searchInterface.engine,
    });
  });

  it('should not reject when the component is slotted into an interface inside another shadow root', async () => {
    const host = document.createElement('div');
    host.attachShadow({mode: 'open'}).innerHTML =
      '<atomic-search-interface><slot></slot></atomic-search-interface>';
    const element = document.createElement('my-component');
    host.appendChild(element);
    document.body.appendChild(host);

    const onRejected = vi.fn();

    fetchBindings(element).catch(onRejected);
    await new Promise((resolve) => setTimeout(resolve));
    await Promise.resolve();

    expect(onRejected).not.toHaveBeenCalled();
    host.remove();
  });

  it('should not reject when a wrapper renders the interface slot after the component connects', async () => {
    const wrapper = document.createElement('test-late-slot-wrapper');
    const element = document.createElement('my-component');
    wrapper.appendChild(element);
    document.body.appendChild(wrapper);
    const onRejected = vi.fn();

    fetchBindings(element).catch(onRejected);
    await new Promise((resolve) => setTimeout(resolve));
    await Promise.resolve();

    expect(onRejected).not.toHaveBeenCalled();
    wrapper.remove();
  });
});

describe('#waitForAtomicChildrenToBeDefined', () => {
  const buildLogger = () => ({warn: vi.fn()});
  let logger: ReturnType<typeof buildLogger>;

  beforeEach(() => {
    vi.useFakeTimers();
    logger = buildLogger();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const waitForChildren = (interfaceTag: string, children: string, interfaceLogger = logger) => {
    const host = document.createElement(interfaceTag);
    host.innerHTML = children;
    const onDefined = vi.fn();
    waitForAtomicChildrenToBeDefined(host, interfaceLogger).then(onDefined);
    return onDefined;
  };

  it('should warn about each child tag still undefined after 5 seconds', async () => {
    waitForChildren(
      'atomic-search-interface',
      '<atomic-relevance-inspector></atomic-relevance-inspector><atomic-did-you-mean></atomic-did-you-mean><div><atomic-numeric-facet></atomic-numeric-facet></div>'
    );

    await vi.advanceTimersByTimeAsync(4999);
    expect(logger.warn).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(logger.warn).toHaveBeenCalledTimes(2);
    expect(logger.warn).toHaveBeenCalledWith(
      [
        'atomic-search-interface: initialization is still waiting for <atomic-did-you-mean> to be defined.',
        "If this tag doesn't come from an Atomic React or Atomic Angular component, register it:",
        "  import {AtomicDidYouMean} from '@coveo/atomic/components/atomic-did-you-mean';",
        "  customElements.get('atomic-did-you-mean') ?? customElements.define('atomic-did-you-mean', AtomicDidYouMean);",
        'If you load Atomic from the CDN or call defineCustomElements(), Atomic registers this tag itself: check that its code loaded (network, content security policy, ad blocker).',
      ].join('\n')
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('waiting for <atomic-numeric-facet>')
    );
  });

  it('should warn once per tag, whatever the number of interfaces waiting on it', async () => {
    const otherLogger = buildLogger();
    waitForChildren('atomic-search-interface', '<atomic-result-list></atomic-result-list>');
    waitForChildren(
      'atomic-insight-interface',
      '<atomic-result-list></atomic-result-list>',
      otherLogger
    );

    await vi.advanceTimersByTimeAsync(5000);

    expect(logger.warn).toHaveBeenCalledOnce();
    expect(otherLogger.warn).not.toHaveBeenCalled();
  });

  it('should not warn when the children are defined within 5 seconds', async () => {
    const onDefined = waitForChildren(
      'atomic-search-interface',
      '<atomic-sort-dropdown></atomic-sort-dropdown>'
    );

    await vi.advanceTimersByTimeAsync(4000);
    customElements.define('atomic-sort-dropdown', class extends HTMLElement {});
    await vi.advanceTimersByTimeAsync(0);

    expect(onDefined).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(1000);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should keep waiting after the warning, until the tag is defined', async () => {
    const onDefined = waitForChildren(
      'atomic-search-interface',
      '<atomic-breadbox></atomic-breadbox>'
    );

    await vi.advanceTimersByTimeAsync(5000);
    expect(onDefined).not.toHaveBeenCalled();

    customElements.define('atomic-breadbox', class extends HTMLElement {});
    await vi.advanceTimersByTimeAsync(0);
    expect(onDefined).toHaveBeenCalledOnce();
  });

  it('should not warn about tags inside a template', async () => {
    waitForChildren(
      'atomic-search-interface',
      '<atomic-facet></atomic-facet><template><atomic-pager></atomic-pager></template>'
    );

    await vi.advanceTimersByTimeAsync(5000);

    expect(logger.warn).toHaveBeenCalledOnce();
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('waiting for <atomic-facet>'));
  });
});
