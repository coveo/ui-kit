import {expect, test} from './fixtures';
import {cartLink, productList} from './utils';

test.describe('cart page', () => {
  test('starts empty', async ({page}) => {
    await page.goto('/cart');

    await expect(page.getByText('Cart is empty')).toBeVisible();
    await expect(cartLink(page)).toHaveText('Cart');
  });

  test('shows the popular bought products', async ({page}) => {
    await page.goto('/cart');

    await expect(
      page.getByRole('region', {name: 'Popular bought products'}).getByRole('listitem').first()
    ).toContainText('Chino khakis');
  });

  test.describe('after adding a product from a listing page', () => {
    test.beforeEach(async ({page}) => {
      await page.goto('/listings/surf-accessories');
      await productList(page)
        .getByRole('listitem')
        .filter({hasText: 'Blue Lagoon Mat'})
        .getByRole('button', {name: 'Add one to cart'})
        .click();
      await expect(cartLink(page)).toHaveText('Cart (1)');
    });

    test('lists the product in the cart', async ({page}) => {
      await cartLink(page).click();

      const items = page.getByRole('list', {name: 'Cart items'}).getByRole('listitem');
      await expect(items).toHaveCount(1);
      await expect(items).toContainText('Blue Lagoon Mat');
      await expect(items).toContainText('Quantity: 1');
      await expect(page.getByText('Total: $1,000.00')).toBeVisible();
    });

    test('changes the quantity and the total from the cart', async ({page}) => {
      await page.goto('/cart');
      const item = page.getByRole('list', {name: 'Cart items'}).getByRole('listitem');

      await item.getByRole('button', {name: 'Add one to cart'}).click();
      await expect(item).toContainText('Quantity: 2');
      await expect(page.getByText('Total: $2,000.00')).toBeVisible();
      await expect(cartLink(page)).toHaveText('Cart (2)');

      await item.getByRole('button', {name: 'Remove one from cart'}).click();
      await expect(item).toContainText('Quantity: 1');
      await expect(cartLink(page)).toHaveText('Cart (1)');
    });

    test('empties the cart when its last unit is removed', async ({page}) => {
      await page.goto('/cart');

      await page.getByRole('button', {name: 'Remove one from cart'}).click();

      await expect(page.getByText('Cart is empty')).toBeVisible();
      await expect(cartLink(page)).toHaveText('Cart');
    });

    test('keeps the cart across page loads', async ({page}) => {
      await page.goto('/cart');
      await page.reload();

      await expect(page.getByRole('list', {name: 'Cart items'})).toContainText('Blue Lagoon Mat');
    });

    test('empties the cart once the purchase is complete', async ({page}) => {
      await page.goto('/cart');

      await page.getByRole('button', {name: 'Purchase'}).click();

      await expect(page.getByText('Cart is empty')).toBeVisible();
      await expect(cartLink(page)).toHaveText('Cart');
      await page.reload();
      await expect(page.getByText('Cart is empty')).toBeVisible();
    });
  });
});

test.describe('product page', () => {
  test('opens from the product list', async ({page}) => {
    await page.goto('/listings/surf-accessories');

    await productList(page).getByRole('button', {name: 'Blue Lagoon Mat', exact: true}).click();

    await expect(page).toHaveURL(/\/products\/SP00021_00001\?name=Blue\+Lagoon\+Mat&price=1000$/);
    await expect(page.getByRole('heading', {name: 'Blue Lagoon Mat'})).toBeVisible();
    await expect(page.getByText('Price: $1,000.00')).toBeVisible();
  });

  test('adds and removes units of the product', async ({page}) => {
    await page.goto('/products/SP00021_00001?name=Blue+Lagoon+Mat&price=1000');

    await page.getByRole('button', {name: 'Add one to cart'}).click();
    await expect(page.getByText('In cart: 1')).toBeVisible();

    await page.getByRole('button', {name: 'Add one to cart'}).click();
    await expect(page.getByText('In cart: 2')).toBeVisible();
    await expect(page.getByText('Total cost: $2,000.00')).toBeVisible();

    await page.getByRole('button', {name: 'Remove one from cart'}).click();
    await expect(page.getByText('In cart: 1')).toBeVisible();
    await expect(cartLink(page)).toHaveText('Cart (1)');
  });
});
