import {
  getSampleInsightEngineConfiguration,
  InsightEngineConfiguration,
} from '@coveo/headless/insight';
import {Decorator, StoryContext} from '@storybook/web-components-vite';
import {html} from 'lit';
import {spreadProps} from '@open-wc/lit-helpers';
import {isTestMode} from '@/storybook-utils/common/is-test-mode';
import type {AtomicInsightInterface} from '@/src/components/insight/atomic-insight-interface/atomic-insight-interface.js';
import '@/src/components/insight/atomic-insight-interface/atomic-insight-interface.js';
import {fetchSampleAccessToken} from '@/storybook-utils/common/sample-access-token';

export const wrapInInsightInterface = (
  config?: Partial<InsightEngineConfiguration>,
  skipFirstSearch = false,
  includeCodeRoot: boolean = true,
  analytics = isTestMode()
): {
  decorator: Decorator;
  play: (context: StoryContext) => Promise<void>;
} => ({
  decorator: (story) => html`
    <style data-styles>
      atomic-insight-interface:not([widget='false']),
      atomic-insight-layout:not([widget='false']) {
        width: 500px;
        min-height: 1000px;
        margin-left: auto;
        margin-right: auto;
        box-shadow: 0px 3px 24px 0px #0000001a;
      }
    </style>
    <atomic-insight-interface
      ${spreadProps(includeCodeRoot ? {id: 'code-root'} : {})}
      .analytics=${analytics}
    >
      ${story()}
    </atomic-insight-interface>
  `,
  play: async ({canvasElement, step}) => {
    await customElements.whenDefined('atomic-insight-interface');
    const insightInterface = canvasElement.querySelector<AtomicInsightInterface>(
      'atomic-insight-interface'
    );
    await step('Render the Insight Interface', async () => {
      await insightInterface!.initialize({
        ...getSampleInsightEngineConfiguration(),
        accessToken: await fetchSampleAccessToken(),
        ...config,
      });
    });
    if (skipFirstSearch) {
      return;
    }
    await step('Execute the first search', async () => {
      await insightInterface!.executeFirstSearch();
    });
  },
});
