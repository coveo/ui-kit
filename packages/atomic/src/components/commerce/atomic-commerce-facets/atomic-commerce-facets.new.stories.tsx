import type {Meta, StoryObj as Story} from '@storybook/web-components-vite';
import {getStorybookHelpers} from '@wc-toolkit/storybook-helpers';
import {
  executeFirstRequestHook,
  wrapInCommerceInterface,
} from '@/storybook-utils/commerce/commerce-interface-wrapper';
import {parameters} from '@/storybook-utils/common/common-meta-parameters';
import '@/src/components/commerce/atomic-commerce-facets/atomic-commerce-facets.js';
import '@/src/components/commerce/atomic-commerce-facet-options/atomic-commerce-facet-options.js';
import '@/src/components/search/atomic-format-currency/atomic-format-currency.js';
import {html} from 'lit';
import {
  commerceFacetTransformer,
  commercePaginationTransformer,
  createFacetSearchTransformer,
  MockCommerceApi,
  searchResponses,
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
commerceApiHarness.facetSearchEndpoint.addRequestTransformer(
  createFacetSearchTransformer(searchResponses.richResponse)
);

const {decorator, play} = wrapInCommerceInterface({
  skipFirstRequest: true,
});
const {events, args, argTypes, template} = getStorybookHelpers('atomic-commerce-facets', {
  excludeCategories: ['methods'],
});

const meta: Meta = {
  component: 'atomic-commerce-facets',
  title: 'Commerce/Facets',
  id: 'atomic-commerce-facets',
  render: (args) => template(args),
  decorators: [decorator],
  parameters: {
    ...parameters,
    msw: {handlers: [...commerceApiHarness.handlers]},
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

export const Default: Story = {
  play: async (context) => {
    await play(context);
    await executeFirstRequestHook(context);
  },
};

export const LoadingState: Story = {
  name: 'During loading',
  play: async (context) => {
    await play(context);
  },
};

export const WithFacetOptions: Story = {
  name: 'With facet options',
  render: (args) => html`
    <atomic-commerce-facet-options field="ec_rating">
      <atomic-format-currency></atomic-format-currency>
    </atomic-commerce-facet-options>
    ${template(args)}
  `,
  play: async (context) => {
    await play(context);
    await executeFirstRequestHook(context);
  },
};
