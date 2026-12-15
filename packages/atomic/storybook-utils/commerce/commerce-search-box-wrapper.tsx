import '@/src/components/commerce/atomic-commerce-search-box/atomic-commerce-search-box.js';
import {spreadProps} from '@open-wc/lit-helpers';
import type {Decorator} from '@storybook/web-components-vite';
import type {TemplateResult} from 'lit';
import {html} from 'lit';

export const wrapInCommerceSearchBox = (
  extra?: TemplateResult,
  includeCodeRoot: boolean = true
): {
  decorator: Decorator;
} => ({
  decorator: (story) => html`
    <div>
      <div style="min-width: 600px;">
        <atomic-commerce-search-box suggestion-timeout="5000">
          ${extra}
          <div ${spreadProps(includeCodeRoot ? {id: 'code-root'} : {})}>${story()}</div>
        </atomic-commerce-search-box>
      </div>
    </div>
  `,
});
