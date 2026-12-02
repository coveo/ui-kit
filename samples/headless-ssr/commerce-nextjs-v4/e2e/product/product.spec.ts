import {expect, test} from '../fixtures';

test.describe('product page', () => {
  test('should open from a product of the listing and show its name', async ({page, search}) => {
    await page.goto('/toys');
    const product = search.productItems.first();
    const name = (await product.locator('.ProductName').textContent()) ?? '';

    await product.locator('.ProductLink').click();

    await page.waitForURL('**/products/**');
    await expect(page.getByRole('heading', {level: 2, name})).toBeVisible();
  });

  test.describe('when opened', () => {
    test.beforeEach(async ({page}) => {
      await page.goto('/products/SP00021_00001?name=Blue+Lagoon+Mat&price=1000');
    });

    test('should render the viewed together slot from the product static state', async ({
      recommendations,
    }) => {
      await expect(recommendations.products('viewedTogether').first()).toBeVisible();
    });

    test('should render the badges of the product', async ({page}) => {
      await expect(page.locator('.ProductBadge').first()).toBeVisible();
    });
  });
});
