import type {Page} from '@playwright/test';

export class SearchPageObject {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  get searchBox() {
    return this.page.getByRole('searchbox', {name: 'Search'});
  }

  get searchButton() {
    return this.page.getByRole('button', {name: 'Search', exact: true});
  }

  get suggestions() {
    return this.page.getByRole('listbox').getByRole('option');
  }

  get instantProducts() {
    return this.page.locator('.InstantProduct');
  }

  get productList() {
    return this.page.getByLabel('Product List');
  }

  get productItems() {
    return this.productList.getByRole('listitem');
  }

  get resultSummary() {
    return this.page.locator('.Summary');
  }
}
