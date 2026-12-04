import '@/src/components/common/atomic-icon/atomic-icon';
import {html} from 'lit';
import type {FunctionalComponentNoProps} from '@/src/utils/functional-component-utils';
import MagnifyingGlassIcon from '../../../images/magnifying-glass.svg';

export const renderMagnifyingGlass: FunctionalComponentNoProps = () => {
  return html`
    <atomic-icon
      part="icon"
      .internalIcon=${MagnifyingGlassIcon}
      class="my-6 flex w-1/2 max-w-lg flex-col items-center"
    ></atomic-icon>
  `;
};
