import type {Result} from '@coveo/headless';
import type {InsightAnalyticsActionCreators} from '@coveo/headless/insight';
import {loadInsightAnalyticsActions} from '@coveo/headless/insight';
import {html, type TemplateResult} from 'lit';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {
  buildMockInsightFoldedResult,
  renderInAtomicInsightResult,
} from '@/vitest-utils/testing-helpers/fixtures/atomic/insight/atomic-insight-result-fixture';
import type {AtomicIcon} from '@/src/components/common/atomic-icon/atomic-icon';
import {buildFakeInsightEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/insight/engine';
import {mockConsole} from '@/vitest-utils/testing-helpers/testing-utils/mock-console';
import {
  Actions,
  type AtomicInsightResultAction,
  type InsightResultActionClickedEvent,
} from './atomic-insight-result-action';
import './atomic-insight-result-action';
import {
  gradientIconChild,
  paintedCenterColor,
} from '@/vitest-utils/testing-helpers/testing-utils/hidden-icon-source';

vi.mock('@coveo/headless/insight', {spy: true});

describe('atomic-insight-result-action', () => {
  const mockedEngine = buildFakeInsightEngine();
  const writeTextMock = vi.fn();

  beforeEach(() => {
    mockConsole();
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: writeTextMock},
      writable: true,
      configurable: true,
    });
    writeTextMock.mockClear();
  });

  const renderComponent = async (
    options: {
      result?: Result;
      icon?: string;
      tooltip?: string;
      tooltipOnClick?: string;
      action?: Actions | string;
      iconChild?: TemplateResult;
      engine?: typeof mockedEngine;
    } = {}
  ) => {
    const {icon = '', tooltip = 'Test Tooltip', tooltipOnClick = '', action = ''} = options;

    const mockFoldedResult = buildMockInsightFoldedResult({
      uniqueId: 'test-result-id',
      title: 'Test Result',
    });

    const effectiveResult = options.result ?? mockFoldedResult.result;
    mockFoldedResult.result = effectiveResult;

    const template = html`
      <atomic-insight-result-action
        icon=${icon}
        tooltip=${tooltip}
        tooltip-on-click=${tooltipOnClick}
        action=${action}
        >${options.iconChild}</atomic-insight-result-action
      >
    `;

    const {element} = await renderInAtomicInsightResult<AtomicInsightResultAction>({
      template,
      selector: 'atomic-insight-result-action',
      result: mockFoldedResult,
      bindings: (bindings) => {
        bindings.engine = options.engine ?? mockedEngine;
        return bindings;
      },
    });

    return {
      element,
      button: page.getByRole('button'),
      parts: {
        container: element.shadowRoot!.querySelector('[part="result-action-container"]'),
        button: element.shadowRoot!.querySelector('[part="result-action-button"]'),
        icon: element.shadowRoot!.querySelector('[part="result-action-icon"]'),
      },
    };
  };

  describe('when rendering (#render)', () => {
    it('should render all exposed parts', async () => {
      const {element} = await renderComponent();

      const expectedParts = [
        'result-action-container',
        'result-action-button',
        'result-action-icon',
      ];

      for (const part of expectedParts) {
        expect(
          element.shadowRoot!.querySelector(`[part="${part}"]`),
          `Part "${part}" should be in document`
        ).toBeInTheDocument();
      }
    });

    it('should display the tooltip as title', async () => {
      const {button} = await renderComponent({tooltip: 'My Tooltip'});
      await expect.element(button).toHaveAttribute('title', 'My Tooltip');
    });
  });

  it('should use custom icon when provided', async () => {
    const customIcon = 'https://example.com/custom.svg';
    const {element} = await renderComponent({
      icon: customIcon,
      action: Actions.CopyToClipboard,
    });
    const iconElement = element.shadowRoot!.querySelector('atomic-icon');

    expect((iconElement as AtomicIcon | null | undefined)?.internalIcon).toBe(customIcon);
  });

  describe('with an <svg slot="icon"> child', () => {
    const iconChild = html`<svg slot="icon" data-testid="custom"></svg>`;

    it('should draw a clone of the svg in the icon', async () => {
      const {element, parts} = await renderComponent({iconChild});
      const source = element.querySelector(':scope > [data-testid="custom"]');
      const svg = parts.icon!.querySelector(':scope > svg');

      expect(svg).toHaveAttribute('data-testid', 'custom');
      expect(svg).not.toBe(source);
    });

    it('should hide the svg itself', async () => {
      const {element} = await renderComponent({iconChild});

      expect(element.querySelector(':scope > [data-testid="custom"]')).not.toBeVisible();
    });

    it('should hide a focusable, labelled and inline-sized svg from view, focus and assistive technologies', async () => {
      const {element} = await renderComponent({iconChild: gradientIconChild});

      const source = element.querySelector<SVGSVGElement>(':scope > [data-testid="custom"]')!;
      const {width, height} = source.getBoundingClientRect();

      expect(source.assignedSlot).toBeNull();
      expect({width, height}).toEqual({width: 0, height: 0});
      source.focus();
      expect(document.activeElement).not.toBe(source);
    });

    it('should paint the gradients the svg defines in its copy', async () => {
      const {parts} = await renderComponent({iconChild: gradientIconChild});

      expect(await paintedCenterColor(parts.icon!)).toEqual({red: 255, green: 0, blue: 0});
    });

    it('should keep an svg appended after the first render when the rendered content changes', async () => {
      const {element} = await renderComponent();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('slot', 'icon');
      element.append(svg);
      await element.updateComplete;

      element.error = new Error('error');
      await element.updateComplete;

      expect(svg.parentNode).toBe(element);
    });
  });

  it('should log an error once when icon is a stringified SVG', async () => {
    const engine = buildFakeInsightEngine();
    await renderComponent({icon: '<svg>custom</svg>', engine});

    expect(engine.logger.error).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('<svg slot="icon">')
    );
  });

  it('should not log an error for the icon of the action', async () => {
    const engine = buildFakeInsightEngine();
    await renderComponent({action: Actions.CopyToClipboard, engine});

    expect(engine.logger.error).not.toHaveBeenCalled();
  });

  describe('when clicking the action button', () => {
    let mockAnalyticsActions: {
      [K in keyof InsightAnalyticsActionCreators]: ReturnType<typeof vi.fn>;
    };

    beforeEach(() => {
      mockAnalyticsActions = {
        logCopyToClipboard: vi.fn(),
        logCaseSendEmail: vi.fn(),
        logFeedItemTextPost: vi.fn(),
      } as typeof mockAnalyticsActions;
      vi.mocked(loadInsightAnalyticsActions).mockReturnValue(
        mockAnalyticsActions as unknown as InsightAnalyticsActionCreators
      );
    });

    it('should emit atomicInsightResultActionClicked event', async () => {
      const {element, button} = await renderComponent({
        action: Actions.CopyToClipboard,
      });

      const eventPromise = new Promise<CustomEvent<InsightResultActionClickedEvent>>((resolve) => {
        element.addEventListener(
          'atomicInsightResultActionClicked',
          (e) => resolve(e as CustomEvent<InsightResultActionClickedEvent>),
          {once: true}
        );
      });

      await button.click();

      const event = await eventPromise;
      expect(event.detail.action).toBe(Actions.CopyToClipboard);
      expect(event.detail.result).toBeDefined();
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      expect(event.cancelable).toBe(true);
    });

    it('should copy to clipboard when action is copyToClipboard', async () => {
      const {button} = await renderComponent({
        action: Actions.CopyToClipboard,
      });

      await button.click();

      expect(writeTextMock).toHaveBeenCalled();
    });

    it('should dispatch logCopyToClipboard analytics when action is copyToClipboard', async () => {
      const {button} = await renderComponent({
        action: Actions.CopyToClipboard,
      });

      await button.click();

      expect(mockAnalyticsActions.logCopyToClipboard).toHaveBeenCalled();
    });

    it('should dispatch logFeedItemTextPost analytics when action is postToFeed', async () => {
      const {button} = await renderComponent({action: Actions.PostToFeed});

      await button.click();

      expect(mockAnalyticsActions.logFeedItemTextPost).toHaveBeenCalled();
    });

    it('should dispatch logCaseSendEmail analytics when action is sendAsEmail', async () => {
      const {button} = await renderComponent({action: Actions.SendAsEmail});

      await button.click();

      expect(mockAnalyticsActions.logCaseSendEmail).toHaveBeenCalled();
    });

    it('should not emit event or dispatch analytics when result is unavailable', async () => {
      const {element, button} = await renderComponent({
        action: Actions.CopyToClipboard,
      });

      // Simulate result becoming unavailable after initial render
      Object.defineProperty(element, 'result', {get: () => null});

      const eventSpy = vi.fn();
      element.addEventListener('atomicInsightResultActionClicked', eventSpy);

      await button.click();

      expect(eventSpy).not.toHaveBeenCalled();
      expect(mockAnalyticsActions.logCopyToClipboard).not.toHaveBeenCalled();
    });
  });

  describe('when using tooltipOnClick', () => {
    it('should temporarily show tooltipOnClick after clicking', async () => {
      vi.useFakeTimers();

      const {element, button} = await renderComponent({
        tooltip: 'Copy',
        tooltipOnClick: 'Copied!',
        action: Actions.CopyToClipboard,
      });

      await button.click();

      const buttonEl = element.shadowRoot!.querySelector('button');
      expect(buttonEl?.getAttribute('title')).toBe('Copied!');

      await vi.advanceTimersByTimeAsync(1000);

      expect(buttonEl?.getAttribute('title')).toBe('Copy');

      vi.useRealTimers();
    });

    it('should not reset tooltip after disconnect', async () => {
      vi.useFakeTimers();

      const {element, button} = await renderComponent({
        tooltip: 'Copy',
        tooltipOnClick: 'Copied!',
        action: Actions.CopyToClipboard,
      });

      await button.click();

      const buttonEl = element.shadowRoot!.querySelector('button');
      expect(buttonEl?.getAttribute('title')).toBe('Copied!');

      element.disconnectedCallback();

      await vi.advanceTimersByTimeAsync(1000);

      expect(buttonEl?.getAttribute('title')).toBe('Copied!');

      vi.useRealTimers();
    });
  });

  it('should emit event when activated via keyboard', async () => {
    const {element} = await renderComponent({action: Actions.CopyToClipboard});

    const eventPromise = new Promise<CustomEvent<InsightResultActionClickedEvent>>((resolve) => {
      element.addEventListener(
        'atomicInsightResultActionClicked',
        (e) => resolve(e as CustomEvent<InsightResultActionClickedEvent>),
        {once: true}
      );
    });

    element.shadowRoot!.querySelector('button')!.focus();
    await userEvent.keyboard('{Enter}');

    const event = await eventPromise;
    expect(event.detail.action).toBe(Actions.CopyToClipboard);
    expect(event.detail.result).toBeDefined();
  });

  describe('in the shadow DOM', () => {
    it('should render the button in its shadow root and export its parts', async () => {
      const {element} = await renderComponent();

      expect(element.querySelector('button')).toBeNull();
      expect(element.getAttribute('exportparts')).toBe(
        'result-action-container, result-action-button, result-action-icon'
      );
    });

    it('should let the item style the button part', async () => {
      addPageStyle('fixture-atomic-insight-result::part(result-action-button) { opacity: 0.5; }');
      const {parts} = await renderComponent();

      expect(getComputedStyle(parts.button!).opacity).toBe('0.5');
    });

    it('should size the button with --atomic-insight-result-action-size', async () => {
      const {parts} = await renderComponent();
      expect(parts.button!.getBoundingClientRect().width).toBe(32);

      addPageStyle('fixture-atomic-insight-result { --atomic-insight-result-action-size: 40px; }');

      expect(parts.button!.getBoundingClientRect().width).toBe(40);
      expect(parts.button!.getBoundingClientRect().height).toBe(40);
    });
  });
});
