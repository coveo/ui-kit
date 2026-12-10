import {html} from 'lit';
import {beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {renderHeading} from '@/src/components/common/heading';
import {renderFunctionFixture} from '@/vitest-utils/testing-helpers/fixture';
import {createTestI18n} from '@/vitest-utils/testing-helpers/i18n-utils';
import {type RenderCardHeaderProps, renderCardHeader} from './render-card-header';
import {renderConversationDebugHeader} from './render-conversation-debug-header';

vi.mock('@/src/components/common/heading', {spy: true});
vi.mock('./render-conversation-debug-header', {spy: true});

describe('#renderCardHeader', () => {
  let i18n: Awaited<ReturnType<typeof createTestI18n>>;

  beforeAll(async () => {
    i18n = await createTestI18n();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderComponent = async (overrides: Partial<RenderCardHeaderProps> = {}) => {
    const defaultProps: RenderCardHeaderProps = {
      i18n,
      ...overrides,
    };

    const element = await renderFunctionFixture(html`${renderCardHeader({props: defaultProps})}`);

    return {
      element,
      props: defaultProps,
      header: element.querySelector('[part="header"]'),
      headerIcon: element.querySelector('[part="header-icon"]'),
      headerLabel: element.querySelector('[part="header-label"]'),
    };
  };

  it('should render the header container', async () => {
    const {header} = await renderComponent();

    expect(header).toBeInTheDocument();
  });

  it('should call renderHeading with correct arguments', async () => {
    await renderComponent();

    expect(renderHeading).toHaveBeenCalledWith({
      props: expect.objectContaining({
        level: 0,
        part: 'header-label',
        class: 'text-primary inline-block rounded-md px-2.5 py-2 font-medium mr-auto shrink-0',
      }),
    });
  });

  it('should render the header label with generated answer title', async () => {
    const {headerLabel} = await renderComponent();

    expect(headerLabel?.textContent?.trim()).toBe(i18n.t('generated-answer-title'));
  });

  it('should render the sparkles header icon', async () => {
    const {headerIcon} = await renderComponent();

    expect(headerIcon).toBeInTheDocument();
    expect(headerIcon).toHaveProperty('internalIcon', 'assets://sparkles.svg');
  });

  it('should apply border bottom to the header', async () => {
    const {header} = await renderComponent();

    expect(header).toHaveClass('border-b', 'border-gray-200');
  });

  it('should not render a toggle', async () => {
    const {element} = await renderComponent();

    expect(element.querySelector('[part="toggle"]')).toBeNull();
  });

  describe('renderConversationDebugHeader', () => {
    it('should call renderConversationDebugHeader with conversationId when withDebug is true and conversationId is defined', async () => {
      await renderComponent({withDebug: true, conversationId: 'conv-123'});

      expect(renderConversationDebugHeader).toHaveBeenCalledWith({
        props: {i18n, conversationId: 'conv-123'},
      });
    });

    it('should not call renderConversationDebugHeader when withDebug is false', async () => {
      await renderComponent({withDebug: false, conversationId: 'conv-123'});

      expect(renderConversationDebugHeader).not.toHaveBeenCalled();
    });

    it('should not call renderConversationDebugHeader when conversationId is undefined', async () => {
      await renderComponent({withDebug: true, conversationId: undefined});

      expect(renderConversationDebugHeader).not.toHaveBeenCalled();
    });

    it('should not call renderConversationDebugHeader when both withDebug is false and conversationId is undefined', async () => {
      await renderComponent({withDebug: false, conversationId: undefined});

      expect(renderConversationDebugHeader).not.toHaveBeenCalled();
    });
  });
});
