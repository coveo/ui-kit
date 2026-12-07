import type {Page} from '@playwright/test';

export class SearchPageObject {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  get searchBox() {
    return this.page.getByRole('combobox', {name: 'Search'});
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

  /** Answers query suggestion requests with no suggestions, while instant products still match. */
  async removeQuerySuggestions() {
    await this.page.route(/\/commerce\/v2\/search\/querySuggest/, async (route) =>
      route.fulfill({response: await route.fetch(), json: {completions: []}})
    );
  }
}
