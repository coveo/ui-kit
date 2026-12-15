import {
  buildQuickview,
  type FoldedResult as InsightFoldedResult,
  type Quickview,
  type QuickviewState,
  type Result,
} from '@coveo/headless';
import {html} from 'lit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';
import '@/src/components/insight/atomic-insight-result-action/atomic-insight-result-action';
import {renderInAtomicInsightResult} from '@/vitest-utils/testing-helpers/fixtures/atomic/insight/atomic-insight-result-fixture';
import {buildFakeInsightEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/insight/engine';
import {buildFakeInsightResult} from '@/vitest-utils/testing-helpers/fixtures/headless/insight/result';
import type {AtomicInsightResultQuickviewAction} from './atomic-insight-result-quickview-action';
import './atomic-insight-result-quickview-action';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-insight-result-quickview-action', () => {
  let mockResult: Result;
  let mockFoldedResult: InsightFoldedResult;
  let mockQuickview: Quickview;
  const mockedEngine = buildFakeInsightEngine();

  const parts = (element: AtomicInsightResultQuickviewAction) => ({
    container: element?.shadowRoot!.querySelector('[part="result-action-container"]'),
    button: element?.shadowRoot!.querySelector('[part="result-action-button"]'),
    icon: element?.shadowRoot!.querySelector('[part="result-action-icon"]'),
  });

  const buildFakeInsightQuickview = ({
    state,
  }: {
    state?: Partial<QuickviewState>;
  } = {}) => {
    return {
      fetchResultContent: vi.fn(),
      next: vi.fn(),
      previous: vi.fn(),
      state: {
        isLoading: false,
        content: '',
        resultHasPreview: true,
        totalResults: 1,
        currentResult: 1,
        ...state,
      },
      subscribe: vi.fn((callback) => {
        callback();
        return vi.fn();
      }),
    } as unknown as Quickview;
  };

  beforeEach(() => {
    mockResult = buildFakeInsightResult({
      title: 'Test Result Title',
      clickUri: 'https://example.com/test',
      uri: 'https://example.com/test',
      uniqueId: 'test-unique-id',
    });

    mockFoldedResult = {
      result: mockResult,
      children: [],
    };

    mockQuickview = buildFakeInsightQuickview({
      state: {
        isLoading: false,
        content: '<html><body>Preview content</body></html>',
        resultHasPreview: true,
        totalResults: 3,
        currentResult: 1,
      },
    });
  });

  const renderComponent = async ({
    props = {},
    result = mockFoldedResult,
    quickviewState,
  }: {
    props?: Partial<{sandbox: string}>;
    result?: InsightFoldedResult;
    quickviewState?: Partial<QuickviewState>;
  } = {}) => {
    const finalQuickview = buildFakeInsightQuickview({
      state: {
        ...mockQuickview.state,
        ...quickviewState,
      },
    });

    vi.mocked(buildQuickview).mockReturnValue(finalQuickview);

    const {element, atomicResult, atomicInterface} =
      await renderInAtomicInsightResult<AtomicInsightResultQuickviewAction>({
        template: html`<atomic-insight-result-quickview-action
          sandbox=${props.sandbox || 'allow-popups allow-top-navigation allow-same-origin'}
        ></atomic-insight-result-quickview-action>`,
        selector: 'atomic-insight-result-quickview-action',
        result,
        bindings: (bindings) => {
          bindings.engine = mockedEngine;
          return bindings;
        },
      });

    await atomicInterface.updateComplete;
    await element?.updateComplete;

    return {
      element,
      atomicResult,
      atomicInterface,
      parts: parts(element),
    };
  };

  it('should initialize successfully', async () => {
    const {element} = await renderComponent();
    expect(element).toBeDefined();
    expect(element.quickview).toBeDefined();
  });

  it('should build quickview controller with correct engine and result', async () => {
    const {element} = await renderComponent();

    expect(buildQuickview).toHaveBeenCalledWith(element.bindings.engine, {
      options: {result: mockResult},
    });
    expect(element.quickview).toBeDefined();
  });

  it('should extract result from result context item with result property', async () => {
    const {element} = await renderComponent();

    expect(element.quickview).toBeDefined();
    expect(buildQuickview).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        options: expect.objectContaining({result: mockResult}),
      })
    );
  });

  it('should validate sandbox property contains allow-same-origin', async () => {
    const {element} = await renderComponent({
      props: {sandbox: 'allow-popups allow-top-navigation allow-same-origin'},
    });

    expect(element.sandbox).toContain('allow-same-origin');
  });

  it('should have default sandbox value', async () => {
    const {element} = await renderComponent();

    expect(element.sandbox).toBe('allow-popups allow-top-navigation allow-same-origin');
  });

  it('should accept custom sandbox value with allow-same-origin', async () => {
    const customSandbox = 'allow-same-origin allow-popups allow-scripts allow-forms';
    const {element} = await renderComponent({
      props: {sandbox: customSandbox},
    });

    expect(element.sandbox).toBe(customSandbox);
  });

  describe('when result has preview', () => {
    it('should render button', async () => {
      const {parts} = await renderComponent({
        quickviewState: {resultHasPreview: true},
      });

      expect(parts.button).toBeInTheDocument();
    });

    it('should render button with icon', async () => {
      const {element} = await renderComponent({
        quickviewState: {resultHasPreview: true},
      });

      const icon = element.shadowRoot!.querySelector('atomic-icon');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('when result does not have preview', () => {
    it('should not render button', async () => {
      const {parts} = await renderComponent({
        quickviewState: {resultHasPreview: false},
      });

      expect(parts.button).not.toBeInTheDocument();
    });
  });

  describe('when clicking button', () => {
    it('should stop event propagation', async () => {
      const {element} = await renderComponent({
        quickviewState: {resultHasPreview: true},
      });
      const stopPropagationSpy = vi.fn();

      element.onClick({stopPropagation: stopPropagationSpy});

      expect(stopPropagationSpy).toHaveBeenCalled();
    });

    it('should fetch result content when clicked', async () => {
      const {element} = await renderComponent({
        quickviewState: {resultHasPreview: true},
      });
      const fetchSpy = vi.spyOn(element.quickview, 'fetchResultContent');

      element.onClick();

      expect(fetchSpy).toHaveBeenCalledOnce();
    });
  });

  describe('when component updates', () => {
    it('should create quickview modal element if not present', async () => {
      const {element, atomicInterface} = await renderComponent({
        quickviewState: {resultHasPreview: true},
      });

      element.quickviewState = {
        ...element.quickviewState,
        content: '<html><body>Preview</body></html>',
      };
      await element.updateComplete;

      const modal = atomicInterface.querySelector('atomic-quickview-modal');
      expect(modal).toBeInTheDocument();
    });

    it('should reuse existing quickview modal element', async () => {
      const {element, atomicInterface} = await renderComponent({
        quickviewState: {resultHasPreview: true},
      });

      element.quickviewState = {
        ...element.quickviewState,
        content: '<html><body>Preview 1</body></html>',
      };
      await element.updateComplete;

      const firstModal = atomicInterface.querySelector('atomic-quickview-modal');

      element.quickviewState = {
        ...element.quickviewState,
        content: '<html><body>Preview 2</body></html>',
      };
      await element.updateComplete;

      const secondModal = atomicInterface.querySelector('atomic-quickview-modal');
      expect(firstModal).toBe(secondModal);
    });

    it('should set sandbox attribute on quickview modal', async () => {
      const customSandbox = 'allow-popups allow-top-navigation allow-same-origin allow-scripts';
      const {element, atomicInterface} = await renderComponent({
        props: {sandbox: customSandbox},
        quickviewState: {resultHasPreview: true},
      });

      element.quickviewState = {
        ...element.quickviewState,
        content: '<html><body>Preview</body></html>',
      };
      await element.updateComplete;

      const modal = atomicInterface.querySelector('atomic-quickview-modal');
      expect(modal?.getAttribute('sandbox')).toBe(customSandbox);
    });

    it('should update modal content when quickview state has content', async () => {
      const testContent = '<html><body>Preview content</body></html>';
      const {element, atomicInterface} = await renderComponent({
        quickviewState: {
          resultHasPreview: true,
          content: testContent,
        },
      });

      await element.updateComplete;

      const modal = atomicInterface.querySelector('atomic-quickview-modal');
      expect(modal).toBeInTheDocument();
    });
  });

  describe('in the shadow DOM', () => {
    it('should render the button in its shadow root and export its parts', async () => {
      const {element, parts} = await renderComponent();

      expect(element.querySelector('button')).toBeNull();
      expect(parts.button).not.toBeNull();
      expect(element.getAttribute('exportparts')).toBe(
        'result-action-container, result-action-button, result-action-icon'
      );
    });

    it('should let the item style the button part', async () => {
      addPageStyle('fixture-atomic-insight-result::part(result-action-button) { opacity: 0.5; }');
      const {parts} = await renderComponent();

      expect(getComputedStyle(parts.button!).opacity).toBe('0.5');
    });

    it('should keep the size of an icon button when it is the only action', async () => {
      const {parts} = await renderComponent();

      expect(parts.button!.getBoundingClientRect().width).toBeCloseTo(41.6, 1);
    });

    it('should keep the size that the result template gives the button part', async () => {
      const {element, parts} = await renderComponent();
      const style = document.createElement('style');
      style.textContent =
        'atomic-insight-result-quickview-action::part(result-action-button) { width: 40px; height: 40px; }';
      (element.getRootNode() as ShadowRoot).append(style);

      element.after(document.createElement('atomic-insight-result-action'));

      expect(parts.button!.getBoundingClientRect().width).toBe(40);
      expect(parts.button!.getBoundingClientRect().height).toBe(40);
    });

    it('should take the size of an atomic-insight-result-action in the same result', async () => {
      const {element, parts} = await renderComponent();

      element.after(document.createElement('atomic-insight-result-action'));

      expect(parts.button!.getBoundingClientRect().width).toBe(32);
      expect(parts.button!.getBoundingClientRect().height).toBe(32);
    });
  });
});
