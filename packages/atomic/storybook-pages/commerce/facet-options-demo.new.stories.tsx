import {getSampleCommerceEngineConfiguration} from '@coveo/headless/commerce';
import type {Meta, StoryObj as Story} from '@storybook/web-components-vite';
import {html} from 'lit';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {
  commerceFacetTransformer,
  MockCommerceApi,
  searchResponses,
} from '@coveo/platform-mock-api/commerce';
import {parameters} from '@/storybook-utils/common/common-meta-parameters.js';
import '@/src/components/commerce/atomic-commerce-breadbox/atomic-commerce-breadbox.js';
import '@/src/components/commerce/atomic-commerce-facet-display-mode/atomic-commerce-facet-display-mode.js';
import '@/src/components/commerce/atomic-commerce-facet-options/atomic-commerce-facet-options.js';
import '@/src/components/commerce/atomic-commerce-facets/atomic-commerce-facets.js';
import '@/src/components/commerce/atomic-commerce-interface/atomic-commerce-interface.js';
import '@/src/components/commerce/atomic-commerce-layout/atomic-commerce-layout.js';
import '@/src/components/commerce/atomic-commerce-product-list/atomic-commerce-product-list.js';
import '@/src/components/commerce/atomic-commerce-query-summary/atomic-commerce-query-summary.js';
import '@/src/components/commerce/atomic-commerce-refine-toggle/atomic-commerce-refine-toggle.js';
import '@/src/components/commerce/atomic-product-image/atomic-product-image.js';
import '@/src/components/commerce/atomic-product-link/atomic-product-link.js';
import '@/src/components/commerce/atomic-product-price/atomic-product-price.js';
import '@/src/components/commerce/atomic-product-section-emphasized/atomic-product-section-emphasized.js';
import '@/src/components/commerce/atomic-product-section-name/atomic-product-section-name.js';
import '@/src/components/commerce/atomic-product-section-visual/atomic-product-section-visual.js';
import '@/src/components/commerce/atomic-product-template/atomic-product-template.js';
import '@/src/components/common/atomic-layout-section/atomic-layout-section.js';
import '@/src/components/search/atomic-format-currency/atomic-format-currency.js';
import '@/src/components/search/atomic-format-number/atomic-format-number.js';
import '@/src/components/search/atomic-format-unit/atomic-format-unit.js';

const CUSTOM_FIELD = 'custom_numeric_field';

const customFacet = {
  type: 'numericalRange',
  facetId: CUSTOM_FIELD,
  field: CUSTOM_FIELD,
  displayName: 'Custom numeric field',
  values: [
    {state: 'idle', numberOfResults: 812, start: 0.5, end: 2, endInclusive: false},
    {state: 'idle', numberOfResults: 640, start: 2, end: 5, endInclusive: false},
    {state: 'idle', numberOfResults: 415, start: 5, end: 12.5, endInclusive: false},
    {state: 'idle', numberOfResults: 233, start: 12.5, end: 30, endInclusive: false},
    {state: 'idle', numberOfResults: 98, start: 30, end: 75, endInclusive: true},
  ],
  numberOfValues: 5,
  moreValuesAvailable: false,
  fromAutoSelect: false,
  interval: 'equiprobable',
  isFieldExpanded: false,
};

const mockCommerceApi = new MockCommerceApi();
mockCommerceApi.searchEndpoint.addRequestTransformer(commerceFacetTransformer);

const formats = {
  None: '',
  'Number, 2 decimals':
    '<atomic-format-number minimum-fraction-digits="2" maximum-fraction-digits="2"></atomic-format-number>',
  'Currency, store currency': '<atomic-format-currency></atomic-format-currency>',
  'Currency, CAD': '<atomic-format-currency currency="CAD"></atomic-format-currency>',
  'Currency, EUR': '<atomic-format-currency currency="EUR"></atomic-format-currency>',
  'Unit, kilogram': '<atomic-format-unit unit="kilogram"></atomic-format-unit>',
  'Unit, liter (long)':
    '<atomic-format-unit unit="liter" unit-display="long"></atomic-format-unit>',
  'Unit, centimeter': '<atomic-format-unit unit="centimeter"></atomic-format-unit>',
  'Unit, percent': '<atomic-format-unit unit="percent"></atomic-format-unit>',
  'Combined: store currency + links': `<atomic-format-currency></atomic-format-currency>
  <atomic-commerce-facet-display-mode mode="link"></atomic-commerce-facet-display-mode>`,
  'Combined: kilogram + links': `<atomic-format-unit unit="kilogram"></atomic-format-unit>
  <atomic-commerce-facet-display-mode mode="link"></atomic-commerce-facet-display-mode>`,
  'Combined: 2 decimals + links': `<atomic-format-number minimum-fraction-digits="2" maximum-fraction-digits="2"></atomic-format-number>
  <atomic-commerce-facet-display-mode mode="link"></atomic-commerce-facet-display-mode>`,
};

type Format = keyof typeof formats;

const SIZE_FIELD = 'cat_size';
const displayModes = ['checkbox', 'link', 'box'] as const;
type DisplayMode = (typeof displayModes)[number];

function optionsMarkup(field: string, child: string) {
  return `<atomic-commerce-facet-options field="${field}">
  ${child}
</atomic-commerce-facet-options>`;
}

function renderMarkup(format: Format, sizeDisplayMode: DisplayMode) {
  const elements = [];
  if (format !== 'None') {
    elements.push(optionsMarkup(CUSTOM_FIELD, formats[format]));
  }
  if (sizeDisplayMode !== 'checkbox') {
    elements.push(
      optionsMarkup(
        SIZE_FIELD,
        `<atomic-commerce-facet-display-mode mode="${sizeDisplayMode}"></atomic-commerce-facet-display-mode>`
      )
    );
  }
  return elements.join('\n');
}

const meta: Meta<{format: Format; sizeDisplayMode: DisplayMode}> = {
  title: 'Commerce/Demos/Facet options',
  id: 'commerce-facet-options-demo',
  parameters: {
    ...parameters,
    layout: 'fullscreen',
    msw: {handlers: [...mockCommerceApi.handlers]},
  },
  args: {format: 'None', sizeDisplayMode: 'checkbox'},
  argTypes: {
    format: {
      name: 'Custom numeric field options',
      control: {type: 'select'},
      options: Object.keys(formats),
    },
    sizeDisplayMode: {
      name: 'Size facet display mode',
      control: {type: 'inline-radio'},
      options: displayModes,
    },
  },
  beforeEach: () => {
    mockCommerceApi.searchEndpoint.mock((base) => {
      const response = structuredClone(searchResponses.richResponse) as unknown as typeof base & {
        facets: unknown[];
      };
      const facets = response.facets as {facetId: string}[];
      const first = [SIZE_FIELD, 'ec_price'].map((facetId) =>
        facets.find((facet) => facet.facetId === facetId)!
      );
      response.facets = [
        customFacet,
        ...first,
        ...facets.filter((facet) => !first.includes(facet)),
      ];
      return response;
    });
  },
  render: ({format, sizeDisplayMode}) => html`
    <style>
      .demo-markup {
        margin: 0;
        padding: 0.75rem 1rem;
        background: #1e1e2e;
        color: #cdd6f4;
        font:
          13px/1.5 ui-monospace,
          SFMono-Regular,
          Menlo,
          monospace;
        white-space: pre;
      }
    </style>
    <pre class="demo-markup">
${renderMarkup(format, sizeDisplayMode) || '<!-- no atomic-commerce-facet-options -->'}</pre>
    <atomic-commerce-interface
      type="search"
      language-assets-path="./lang"
      icon-assets-path="./assets"
      .analytics=${false}
    >
      ${unsafeHTML(renderMarkup(format, sizeDisplayMode))}
      <atomic-commerce-layout>
        <atomic-layout-section section="facets">
          <atomic-commerce-facets></atomic-commerce-facets>
        </atomic-layout-section>
        <atomic-layout-section section="main">
          <atomic-layout-section section="status">
            <atomic-commerce-breadbox></atomic-commerce-breadbox>
            <atomic-commerce-query-summary></atomic-commerce-query-summary>
            <atomic-commerce-refine-toggle></atomic-commerce-refine-toggle>
          </atomic-layout-section>
          <atomic-layout-section section="products">
            <atomic-commerce-product-list display="grid" density="compact" image-size="small">
              <atomic-product-template>
                <template>
                  <atomic-product-section-name>
                    <atomic-product-link class="font-bold"></atomic-product-link>
                  </atomic-product-section-name>
                  <atomic-product-section-visual>
                    <atomic-product-image field="ec_thumbnails"></atomic-product-image>
                  </atomic-product-section-visual>
                  <atomic-product-section-emphasized>
                    <atomic-product-price currency="USD"></atomic-product-price>
                  </atomic-product-section-emphasized>
                </template>
              </atomic-product-template>
            </atomic-commerce-product-list>
          </atomic-layout-section>
        </atomic-layout-section>
      </atomic-commerce-layout>
    </atomic-commerce-interface>
  `,
  play: async ({canvasElement}) => {
    await customElements.whenDefined('atomic-commerce-interface');
    const commerceInterface = canvasElement.querySelector('atomic-commerce-interface')!;
    await commerceInterface.initialize(getSampleCommerceEngineConfiguration());
    await commerceInterface.executeFirstRequest();
  },
};

export default meta;

export const Demo: Story = {
  name: 'Custom numeric facet',
};
