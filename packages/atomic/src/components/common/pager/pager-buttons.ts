import '@/src/components/common/atomic-icon/atomic-icon';
import type {i18n} from 'i18next';
import {html} from 'lit';
import {when} from 'lit/directives/when.js';
import type {
  FunctionalComponent,
  FunctionalComponentWithChildren,
} from '@/src/utils/functional-component-utils';
import {type ButtonProps, renderButton} from '../button';

interface PagerNavigationButtonProps extends Omit<ButtonProps, 'style' | 'part' | 'class'> {
  icon?: string;
  /**
   * The name of the host slot to render inside the icon, whose `<svg>` replaces `icon`.
   */
  iconSlot?: string;
  i18n: i18n;
}

export const renderPagerPreviousButton: FunctionalComponent<PagerNavigationButtonProps> = ({
  props,
}) => {
  return renderButton({
    props: {
      ...props,
      ariaLabel: props.i18n.t('previous'),
      style: 'outline-primary',
      part: 'previous-button',
      class: 'flex min-h-10 min-w-10 items-center justify-center p-1',
    },
  })(
    html`<atomic-icon
      .internalIcon=${props.icon}
      part="previous-button-icon"
      class="w-5 align-middle"
      >${when(props.iconSlot, (name) => html`<slot name=${name}></slot>`)}</atomic-icon
    >`
  );
};

export const renderPagerNextButton: FunctionalComponent<PagerNavigationButtonProps> = ({props}) => {
  return renderButton({
    props: {
      ...props,
      ariaLabel: props.i18n.t('next'),
      style: 'outline-primary',
      part: 'next-button',
      class: 'flex min-h-10 min-w-10 items-center justify-center p-1',
    },
  })(
    html`<atomic-icon .internalIcon=${props.icon} part="next-button-icon" class="w-5 align-middle"
      >${when(props.iconSlot, (name) => html`<slot name=${name}></slot>`)}</atomic-icon
    >`
  );
};

interface PagerPageButtonProps {
  page: number;
  isSelected: boolean;
  text: string;
  ariaLabel?: string;
  onChecked?(): void;
}

export const renderPagerPageButton: FunctionalComponent<PagerPageButtonProps> = ({props}) => {
  return renderButton({
    props: {
      style: 'outline-neutral',
      ariaLabel: props.ariaLabel ?? props.text,
      ariaCurrent: props.isSelected ? 'page' : 'false',
      class: `btn-page focus-visible:bg-neutral-light min-h-10 min-w-10 p-1${props.isSelected ? ' selected' : ''}`,
      part: `page-button${props.isSelected ? ' active-page-button' : ''}`,
      onClick: props.onChecked,
    },
  })(html`${props.text}`);
};

interface PagerPageButtonsProps {
  i18n: i18n;
}

export const renderPageButtons: FunctionalComponentWithChildren<PagerPageButtonsProps> =
  () => (children) => {
    return html`<div part="page-buttons" class="contents">${children}</div>`;
  };
