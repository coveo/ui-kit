import type {Meta, StoryObj as Story} from '@storybook/web-components-vite';
import {getStorybookHelpers} from '@wc-toolkit/storybook-helpers';
import {testButtonGroupA11y} from '@/storybook-utils/a11y/button-group.js';
import {wrapInCommerceInterface} from '@/storybook-utils/commerce/commerce-interface-wrapper';
import {parameters} from '@/storybook-utils/common/common-meta-parameters';
import '@/src/components/commerce/atomic-commerce-products-per-page/atomic-commerce-products-per-page.js';
import {
  commerceFacetTransformer,
  commercePaginationTransformer,
  MockCommerceApi,
} from '@coveo/platform-mock-api/commerce';

const commerceApiHarness = new MockCommerceApi();
commerceApiHarness.searchEndpoint.addRequestTransformer(
  commerceFacetTransformer,
  commercePaginationTransformer
);
commerceApiHarness.productListingEndpoint.addRequestTransformer(
  commerceFacetTransformer,
  commercePaginationTransformer
);

const {decorator, play} = wrapInCommerceInterface();
const {events, args, argTypes, template} = getStorybookHelpers(
  'atomic-commerce-products-per-page',
  {excludeCategories: ['methods']}
);

const meta: Meta = {
  component: 'atomic-commerce-products-per-page',
  title: 'Commerce/Products Per Page',
  id: 'atomic-commerce-products-per-page',
  render: (args) => template(args),
  decorators: [decorator],
  parameters: {
    ...parameters,
    msw: {
      handlers: [...commerceApiHarness.handlers],
    },
    actions: {
      handles: events,
    },
  },
  args,
  argTypes,
  play,
  beforeEach: () => {
    commerceApiHarness.clearAll();
  },
};

export default meta;

export const Default: Story = {};

export const WithCustomChoicesDisplayed: Story = {
  name: 'With custom choices displayed',
  args: {
    'choices-displayed': '2,5,10,25',
    'initial-choice': '2',
  },
};

export const A11yButtonGroup: Story = {
  name: 'A11y Button Group',
  tags: ['a11y', 'test', '!dev'],
  play: async (context) => {
    await play(context);
    await testButtonGroupA11y(context);
  },
};
