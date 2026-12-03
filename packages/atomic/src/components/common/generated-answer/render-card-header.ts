import type {i18n} from 'i18next';
import {html, nothing} from 'lit';
import type {FunctionalComponent} from '@/src/utils/functional-component-utils';
import '@/src/components/common/atomic-icon/atomic-icon';
import {renderHeading} from '@/src/components/common/heading';
import {renderConversationDebugHeader} from './render-conversation-debug-header';

export interface RenderCardHeaderProps {
  i18n: i18n;
  withDebug?: boolean;
  conversationId?: string;
}

/**
 * Renders the card header for the generated answer.
 */
export const renderCardHeader: FunctionalComponent<RenderCardHeaderProps> = ({props}) => {
  const {i18n, withDebug, conversationId} = props;

  return html` <div part="header" class="flex border-b border-gray-200 px-6 py-3">
    <div class="flex items-center flex-wrap grow">
      <atomic-icon
        part="header-icon"
        class="text-primary h-4 w-4 fill-current"
        .internalIcon=${'assets://sparkles.svg'}
      >
      </atomic-icon>
      ${renderHeading({
        props: {
          level: 0,
          part: 'header-label',
          class: 'text-primary inline-block rounded-md px-2.5 py-2 font-medium mr-auto shrink-0',
        },
      })(html`${i18n.t('generated-answer-title')}`)}
      ${
        withDebug && conversationId
          ? renderConversationDebugHeader({props: {i18n, conversationId}})
          : nothing
      }
    </div>
  </div>`;
};
