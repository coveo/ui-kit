import {css, LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';
import {ItemSectionMixin} from '@/src/mixins/item-section-mixin';

/**
 * This section is meant to render child products, available when using the <atomic-product-children> component.
 *
 * Behavior:
 * * Shows children at the bottom of the product, indented and wrapped in a border.
 * * Sizes the child products of `atomic-product-children` through its `--atomic-product-child-*` custom properties.
 */
@customElement('atomic-product-section-children')
export class AtomicProductSectionChildren extends ItemSectionMixin(
  LitElement,
  css`
    @reference '../../../utils/tailwind.global.tw.css';
    @reference '../../common/template-system/sections/sections.css';
    atomic-product-section-children {
      @apply section-children;
      &.with-sections {
        &.image-icon,
        &.image-none {
          --atomic-product-child-width: 2rem;
          --atomic-product-child-height: 2rem;
        }
        &.display-grid {
          &.image-large,
          &.image-small {
            --atomic-product-child-aspect-ratio: 1 / 1;
            --atomic-product-child-height: auto;
            --atomic-product-child-width: calc(1 / 6 * 100%);
          }
          @media not all and (width >= theme(--breakpoint-desktop)) {
            &.image-small {
              --atomic-product-child-max-width: 4.75rem;
            }
          }
        }

        &.display-list {
          @media (width >= theme(--breakpoint-desktop)) {
            &.image-large.density-comfortable,
            &.image-large.density-normal {
              --atomic-product-child-width: 6.75rem;
              --atomic-product-child-height: 6.75rem;
            }
            &.image-small,
            &.image-large.density-compact {
              --atomic-product-child-width: 2rem;
              --atomic-product-child-height: 2rem;
            }
          }
          @media not all and (width >= theme(--breakpoint-desktop)) {
            &.image-large {
              --atomic-product-child-aspect-ratio: 1 / 1;
              --atomic-product-child-height: auto;
              --atomic-product-child-width: calc(1 / 6 * 100%);
            }
            &.image-small {
              --atomic-product-child-width: 2rem;
              --atomic-product-child-height: 2rem;
            }
          }
        }
      }
    }
  `
) {}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-product-section-children': AtomicProductSectionChildren;
  }
}
