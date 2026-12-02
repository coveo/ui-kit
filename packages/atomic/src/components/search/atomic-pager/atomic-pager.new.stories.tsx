import type {Meta, StoryObj as Story} from '@storybook/web-components-vite';
import {getStorybookHelpers} from '@wc-toolkit/storybook-helpers';
import {html} from 'lit';
import {within} from 'shadow-dom-testing-library';
import {testStatusMessageA11y} from '@/storybook-utils/a11y/status-message.js';
import {buildSearchResponseWithResults, MockSearchApi} from '@coveo/platform-mock-api/search';
import {parameters} from '@/storybook-utils/common/common-meta-parameters';
import {wrapInSearchInterface} from '@/storybook-utils/search/search-interface-wrapper';
import '@/src/components/search/atomic-pager/atomic-pager.js';
import '@/src/components/search/atomic-query-summary/atomic-query-summary.js';

const searchApiHarness = new MockSearchApi();

const {decorator, play} = wrapInSearchInterface();
const {events, args, argTypes, template} = getStorybookHelpers('atomic-pager', {
  excludeCategories: ['methods'],
});

const meta: Meta = {
  component: 'atomic-pager',
  title: 'Search/Pager',
  id: 'atomic-pager',

  render: (args) => template(args),
  decorators: [decorator],
  parameters: {
    ...parameters,
    msw: {handlers: [...searchApiHarness.handlers]},
    actions: {
      handles: events,
    },
  },
  args: {
    ...args,
  },
  argTypes,
  beforeEach: async () => {
    searchApiHarness.clearAll();
  },
  play,
};

export default meta;

export const Default: Story = {};

export const CustomIcon: Story = {
  name: 'With custom icons',
  args: {
    'previous-button-icon':
      'https://raw.githubusercontent.com/coveo/ui-kit/main/packages/atomic/src/images/arrow-top-rounded.svg',
    'next-button-icon':
      'https://raw.githubusercontent.com/coveo/ui-kit/main/packages/atomic/src/images/arrow-top-rounded.svg',
  },
};

export const WithACustomNumberOfPages: Story = {
  name: 'With a custom number of pages',
  args: {
    'number-of-pages': '10',
  },
};

export const A11yStatusMessage: Story = {
  name: 'A11y Status Message',
  tags: ['a11y', 'test', '!dev'],
  decorators: [(story) => html`<atomic-query-summary></atomic-query-summary>${story()}`],
  beforeEach: async () => {
    searchApiHarness.searchEndpoint.mockOnce(buildSearchResponseWithResults(120));
    searchApiHarness.searchEndpoint.mockOnce(buildSearchResponseWithResults(120));
  },
  play: async (context) => {
    await play(context);
    await testStatusMessageA11y(context, {
      triggerAction: async () => {
        const canvas = within(context.canvasElement);
        const nextButton = await canvas.findByShadowLabelText(/next/i);
        nextButton.click();
      },
      expectedText: 'Page 2 loaded',
      timeout: 5000,
    });
  },
};
