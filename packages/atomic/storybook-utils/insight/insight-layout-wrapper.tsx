import '@/src/components/insight/atomic-insight-layout/atomic-insight-layout.js';
import '@/src/components/insight/atomic-insight-refine-modal/atomic-insight-refine-modal.js';
import '@/src/components/common/atomic-layout-section/atomic-layout-section.js';
import '@/src/components/search/atomic-quickview-modal/atomic-quickview-modal.js';
import {spreadProps} from '@open-wc/lit-helpers';
import type {Decorator} from '@storybook/web-components-vite';
import {html} from 'lit';

export const wrapInInsightLayout = (
  includeCodeRoot: boolean = true
): {
  decorator: Decorator;
} => ({
  decorator: (story) => html`
    <atomic-insight-layout>
      <atomic-insight-refine-modal></atomic-insight-refine-modal>
      <atomic-layout-section section="main">
        <atomic-layout-section section="horizontal">
          <atomic-layout-section
            section="results"
            ${spreadProps(includeCodeRoot ? {id: 'code-root'} : {})}
          >
            ${story()}
          </atomic-layout-section>
        </atomic-layout-section>
      </atomic-layout-section>
    </atomic-insight-layout>
    <atomic-quickview-modal></atomic-quickview-modal>
  `,
});
