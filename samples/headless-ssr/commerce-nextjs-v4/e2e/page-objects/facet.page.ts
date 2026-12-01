import type {Page} from '@playwright/test';

export class FacetPageObject {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  get facetsSection() {
    return this.page.locator('.Facets');
  }

  get firstRegularFacetValue() {
    return this.page.getByLabel(/^(Select|Deselect) facet value/).first();
  }

  get breadcrumbs() {
    return this.page.locator('.Breadcrumbs');
  }
}
