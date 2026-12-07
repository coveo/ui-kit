import {Locator, Page, expect} from '@playwright/test';

/**
 * The insight interface loads its static-resource bundle and calls Apex to get
 * its Headless configuration before it sets `is-initialized`. On a slow scratch
 * org this takes longer than the default 5 s expect timeout.
 */
const INSIGHT_INITIALIZATION_TIMEOUT_MS = 15_000;

export class InsightSetupObject {
  constructor(private page: Page) {
    this.page = page;
  }

  get initializationInput(): Locator {
    return this.page.locator(
      'c-quantic-insight-interface input[type="hidden"]'
    );
  }

  async waitForInsightInterfaceInitialization(): Promise<void> {
    await this.initializationInput.waitFor({state: 'attached'});
    await expect(this.initializationInput).toHaveAttribute(
      'is-initialized',
      'true',
      {timeout: INSIGHT_INITIALIZATION_TIMEOUT_MS}
    );
  }
}
