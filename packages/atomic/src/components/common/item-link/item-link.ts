import {html, nothing} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {type RefOrCallback, ref} from 'lit/directives/ref.js';
import type {ItemTarget} from '@/src/components/common/layout/item-layout-utils';
import type {FunctionalComponentWithChildren} from '@/src/utils/functional-component-utils';
import {filterProtocol} from '@/src/utils/xss-utils.js';
import {bindAnalyticsToLink} from './bind-analytics-to-link';
export interface ItemLinkProps {
  href: string;
  className?: string;
  part?: string;
  title?: string;
  ariaLabel?: string;
  stopPropagation?: boolean;
  ref?: RefOrCallback;
  attributes?: Attr[];
  tabIndex?: number;
  target?: ItemTarget;
  rel?: string;
  onMouseOver?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSelect: () => void;
  onBeginDelayedSelect: () => void;
  onCancelPendingSelect: () => void;
  onInitializeLink?: (cleanupCallback: () => void) => void;
}

export const renderLinkWithItemAnalytics: FunctionalComponentWithChildren<ItemLinkProps> =
  ({props}) =>
  (children) => {
    const {
      href,
      className,
      part,
      title,
      ariaLabel,
      stopPropagation = true,
      ref: refCallback,
      attributes,
      tabIndex,
      target = '_self',
      rel,
      onMouseOver,
      onMouseLeave,
      onFocus,
      onBlur,
      onSelect,
      onBeginDelayedSelect,
      onCancelPendingSelect,
      onInitializeLink,
    } = props;

    return html`
      <a
        class=${ifDefined(className)}
        part=${ifDefined(part)}
        href=${filterProtocol(href)}
        target=${target}
        title=${ifDefined(title)}
        aria-label=${ifDefined(ariaLabel)}
        rel=${ifDefined(rel)}
        ${ref((el) => {
          if (!el) {
            return;
          }

          const cleanup = bindAnalyticsToLink(el as HTMLAnchorElement, {
            onSelect,
            onBeginDelayedSelect,
            onCancelPendingSelect,
            stopPropagation,
          });

          if (onInitializeLink) {
            onInitializeLink(cleanup);
          }

          if (attributes?.length) {
            [...attributes].forEach(({nodeName, nodeValue}) => {
              el.setAttribute(nodeName, nodeValue!);
            });
          }
        })}
        ${refCallback ? ref(refCallback) : nothing}
        tabindex=${ifDefined(tabIndex)}
        @mouseover=${onMouseOver}
        @mouseleave=${onMouseLeave}
        @focus=${onFocus}
        @blur=${onBlur}
      >
        ${children}
      </a>
    `;
  };

export interface ItemLinkClickOptions {
  newTab?: boolean;
}

export const clickItemLink = (
  anchor: HTMLAnchorElement | undefined,
  {newTab = false}: ItemLinkClickOptions = {}
) => {
  if (!anchor) {
    return;
  }

  if (!newTab) {
    anchor.click();
    return;
  }

  const previousTarget = anchor.getAttribute('target');
  anchor.setAttribute('target', '_blank');
  anchor.click();
  if (previousTarget === null) {
    anchor.removeAttribute('target');
  } else {
    anchor.setAttribute('target', previousTarget);
  }
};

/**
 * Whether a link's default slot holds only whitespace, such as the line breaks around an
 * `attributes` slot. A native slot then hides its fallback, so the link renders the fallback itself.
 */
export const isSlotOnlyWhitespace = (event: Event) => {
  const nodes = (event.target as HTMLSlotElement).assignedNodes();
  return (
    nodes.length > 0 &&
    nodes.every((node) => node.nodeType === Node.TEXT_NODE && !node.textContent?.trim())
  );
};
