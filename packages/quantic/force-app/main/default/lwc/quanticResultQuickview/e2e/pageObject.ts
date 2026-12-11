import type {Locator, Page, Request} from '@playwright/test';
import {isUaClickEvent} from '../../../../../../playwright/utils/requests';

export class ResultQuickviewObject {
  constructor(public page: Page) {
    this.page = page;
  }

  get quickviewButton(): Locator {
    return this.page.getByRole('button', {name: 'Open'});
  }

  get quickviewContent(): Locator {
    return this.page
      .locator('c-quantic-quickview-content iframe')
      .contentFrame()
      .locator('div');
  }

  get quickviewFooter(): Locator {
    return this.page.locator('slot[name="footer"]');
  }

  get quickviewFooterContent(): Locator {
    return this.page.locator('c-quantic-result-quickview div[slot="footer"]');
  }

  get quickviewDialog(): Locator {
    // Not getByRole: on the search example page, the quickview is outside a
    // result list, so the modal a11y handler sets aria-hidden on its branch.
    return this.page.locator('c-quantic-result-quickview section[role="dialog"]');
  }

  get closeButton(): Locator {
    return this.page.getByTestId('quickview-modal__close-button');
  }

  get headerResultLink(): Locator {
    return this.quickviewDialog.locator('c-quantic-result-link a');
  }

  get backdrop(): Locator {
    return this.page.locator('c-quantic-result-quickview .slds-backdrop_open');
  }

  async receivedEvents(): Promise<Array<string>> {
    return this.page.locator('.event__received').allTextContents();
  }

  async waitForQuickviewClickEvent(): Promise<Request> {
    return this.page.waitForRequest((request) => {
      if (isUaClickEvent(request)) {
        const requestBody = request.postDataJSON?.();
        const clickEvent = JSON.parse(requestBody?.clickEvent);
        return clickEvent?.actionCause === 'documentQuickview';
      }
      return false;
    });
  }
}
