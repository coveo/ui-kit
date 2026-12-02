import {buildNotifyTrigger, type NotifyTriggerState} from '@coveo/headless';
import {html, type TemplateResult} from 'lit';
import {describe, expect, it, vi} from 'vitest';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture';
import {buildFakeSearchEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/search/engine';
import {buildFakeNotifyTrigger} from '@/vitest-utils/testing-helpers/fixtures/headless/search/notify-trigger-controller';
import type {AtomicNotifications} from './atomic-notifications';
import './atomic-notifications';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-notifications', () => {
  const mockedEngine = buildFakeSearchEngine();
  let mockedNotifyTrigger: ReturnType<typeof buildNotifyTrigger>;

  const renderNotifications = async ({
    props = {},
    notifyTriggerState = {},
    children,
    engine = mockedEngine,
  }: {
    props?: Partial<AtomicNotifications>;
    children?: TemplateResult;
    engine?: typeof mockedEngine;
    notifyTriggerState?: Partial<NotifyTriggerState>;
  } = {}) => {
    mockedNotifyTrigger = buildFakeNotifyTrigger({state: notifyTriggerState});

    vi.mocked(buildNotifyTrigger).mockReturnValue(mockedNotifyTrigger);

    const {element} = await renderInAtomicSearchInterface<AtomicNotifications>({
      template: html`<atomic-notifications
        .headingLevel=${props.headingLevel ?? 0}
        .icon=${props.icon}
        >${children}</atomic-notifications
      >`,
      selector: 'atomic-notifications',
      bindings: (bindings) => {
        bindings.engine = engine;
        return bindings;
      },
    });

    return {
      element,
      parts: (el: AtomicNotifications) => ({
        notifications: el.shadowRoot?.querySelector('[part="notifications"]'),
        notification: el.shadowRoot?.querySelectorAll('[part="notification"]'),
        icon: el.shadowRoot?.querySelectorAll('[part="icon"]'),
        text: el.shadowRoot?.querySelectorAll('[part="text"]'),
      }),
    };
  };

  it('should render nothing when there are no notifications', async () => {
    const {element} = await renderNotifications({
      notifyTriggerState: {
        notifications: [],
      },
    });

    expect(element).toBeEmptyDOMElement();
  });

  describe('when there are notifications', () => {
    const notifications = ['First notification', 'Second notification'];
    it('should call buildNotifyTrigger with the engine', async () => {
      await renderNotifications({
        notifyTriggerState: {notifications},
      });

      expect(buildNotifyTrigger).toHaveBeenCalledExactlyOnceWith(mockedEngine);
    });

    it('should bind to the notify trigger controller', async () => {
      const buildNotifyTriggerMock = vi.mocked(buildNotifyTrigger);
      const {element} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      expect(element.notifyTrigger).toBe(buildNotifyTriggerMock.mock.results[0].value);
    });

    it('should render the notifications container', async () => {
      const {element, parts} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      expect(parts(element).notifications).toBeInTheDocument();
    });

    it('should render all notifications', async () => {
      const {element, parts} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      const notificationElements = parts(element).notification;
      expect(notificationElements).toHaveLength(2);
    });

    it('should render notification text correctly', async () => {
      const {element, parts} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      const textElements = parts(element).text;
      expect(textElements?.[0]).toHaveTextContent('First notification');
      expect(textElements?.[1]).toHaveTextContent('Second notification');
    });

    it('should render icons for each notification', async () => {
      const {element, parts} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      const iconElements = parts(element).icon;
      expect(iconElements).toHaveLength(2);
    });

    it('should render heading with sr-only class', async () => {
      const {element} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      const heading = element.shadowRoot?.querySelector('.sr-only');
      expect(heading).toBeInTheDocument();
      expect(heading).toHaveTextContent('Notifications');
    });

    it('should render heading at level 0 (div) by default', async () => {
      const {element} = await renderNotifications({
        notifyTriggerState: {notifications},
      });

      const div = element.shadowRoot?.querySelector('div.sr-only');
      expect(div).toBeInTheDocument();
    });

    it('should render heading at specified level', async () => {
      const {element} = await renderNotifications({
        props: {headingLevel: 4},
        notifyTriggerState: {notifications},
      });

      const heading = element.shadowRoot?.querySelector('h4.sr-only');
      expect(heading).toBeInTheDocument();
      expect(heading).toHaveTextContent('Notifications');
    });

    it('should use custom icon when provided', async () => {
      const customIcon = 'custom-icon.svg';
      const {element} = await renderNotifications({
        props: {icon: customIcon},
        notifyTriggerState: {notifications},
      });

      const iconElement = element.shadowRoot?.querySelector('atomic-icon');
      expect(iconElement).toHaveProperty('internalIcon', customIcon);
    });

    it('should draw a clone of an <svg slot="icon"> child in every notification icon', async () => {
      const {element, parts} = await renderNotifications({
        notifyTriggerState: {notifications},
        children: html`<svg slot="icon" data-testid="custom"></svg>`,
      });
      const source = element.querySelector('[data-testid="custom"]');
      const svgs = Array.from(parts(element).icon!).map((icon) =>
        icon.querySelector(':scope > svg')
      );

      expect(svgs).toHaveLength(notifications.length);
      for (const svg of svgs) {
        expect(svg).toHaveAttribute('data-testid', 'custom');
        expect(svg).not.toBe(source);
      }
    });

    it('should log a deprecation warning once when icon is a stringified SVG', async () => {
      const engine = buildFakeSearchEngine();
      await renderNotifications({
        props: {icon: '<svg>custom</svg>'},
        notifyTriggerState: {notifications},
        engine,
      });

      expect(engine.logger.warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('<svg slot="icon">')
      );
    });

    it('should not log a deprecation warning when icon is a URL', async () => {
      const engine = buildFakeSearchEngine();
      await renderNotifications({
        props: {icon: 'https://example.com/icon.svg'},
        notifyTriggerState: {notifications},
        engine,
      });

      expect(engine.logger.warn).not.toHaveBeenCalled();
    });
  });

  it('should have default headingLevel of 0', async () => {
    const {element} = await renderNotifications();
    expect(element.headingLevel).toBe(0);
  });

  it('should allow setting headingLevel', async () => {
    const {element} = await renderNotifications({
      props: {headingLevel: 3},
    });
    expect(element.headingLevel).toBe(3);
  });

  it('should allow setting icon', async () => {
    const icon = 'test-icon.svg';
    const {element} = await renderNotifications({
      props: {icon},
    });
    expect(element.icon).toBe(icon);
  });

  // TODO V4: KIT-5197 - Remove skip
  it.skip('should set error when headingLevel is invalid (negative)', async () => {
    const {element} = await renderNotifications();

    expect(element.error).toBeUndefined();

    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
    (element as any).headingLevel = -1;
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toMatch(/headingLevel/i);
  });

  // TODO V4: KIT-5197 - Remove skip
  it.skip('should set error when headingLevel is invalid (greater than 6)', async () => {
    const {element} = await renderNotifications();

    expect(element.error).toBeUndefined();

    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
    (element as any).headingLevel = 7;
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toMatch(/headingLevel/i);
  });

  // TODO V4: KIT-5197 - Remove this test
  it('should log validation warning when headingLevel is invalid (negative)', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const {element} = await renderNotifications({props: {headingLevel: 2}});

    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
    (element as any).headingLevel = -1;
    await element.updateComplete;

    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Prop validation failed for component atomic-notifications'),
      element
    );
    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('headingLevel'), element);

    consoleWarnSpy.mockRestore();
  });

  // TODO V4: KIT-5197 - Remove this test
  it('should log validation warning when headingLevel is invalid (greater than 6)', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const {element} = await renderNotifications({props: {headingLevel: 2}});

    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
    (element as any).headingLevel = 7;
    await element.updateComplete;

    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Prop validation failed for component atomic-notifications'),
      element
    );
    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('headingLevel'), element);

    consoleWarnSpy.mockRestore();
  });

  // TODO V4: KIT-5197 - Remove skip
  it.skip('should set error when valid headingLevel is updated to an invalid value', async () => {
    const {element} = await renderNotifications({props: {headingLevel: 3}});

    expect(element.error).toBeUndefined();

    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
    (element as any).headingLevel = 10;
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toMatch(/headingLevel/i);
  });
});
