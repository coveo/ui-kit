import type {Page} from '@playwright/test';
import {BasePageObject} from '@/playwright-utils/lit-base-page-object';

export class AtomicResultsPerPagePageObject extends BasePageObject {
  constructor(page: Page) {
    super(page, 'atomic-results-per-page');
  }

  get group() {
    return this.page.getByRole('group', {name: 'Results per page'});
  }

  choice(value: number) {
    return this.group.getByRole('button', {name: value.toString(), exact: true});
  }
}
