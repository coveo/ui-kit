import {expect, test} from './fixture';

test.describe('atomic-commerce-products-per-page', () => {
  test.beforeEach(async ({productsPerPage}) => {
    await productsPerPage.load();
    await productsPerPage.hydrated.waitFor();
  });

  test('should display the correct number of choices', async ({productsPerPage}) => {
    await expect(productsPerPage.choice(10)).toBeVisible();
    await expect(productsPerPage.choice(25)).toBeVisible();
    await expect(productsPerPage.choice(50)).toBeVisible();
    await expect(productsPerPage.choice(100)).toBeVisible();
  });

  test('should not render radio buttons', async ({productsPerPage, page}) => {
    await expect(productsPerPage.group).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
  });

  test('should mark the initial choice as current', async ({productsPerPage}) => {
    await expect(productsPerPage.choice(10)).toHaveAttribute('aria-current', 'true');
    await expect(productsPerPage.choice(25)).toHaveAttribute('aria-current', 'false');
  });

  test('should update the number of products per page when a choice is clicked', async ({
    productsPerPage,
  }) => {
    await productsPerPage.choice(25).click();
    await expect(productsPerPage.choice(25)).toHaveAttribute('aria-current', 'true');
    await expect(productsPerPage.choice(10)).toHaveAttribute('aria-current', 'false');
  });

  test('should not change the choice when a button only receives focus', async ({
    productsPerPage,
  }) => {
    await productsPerPage.choice(25).focus();
    await expect(productsPerPage.choice(10)).toHaveAttribute('aria-current', 'true');
  });

  test('should update the number of products per page when a choice is activated with the keyboard', async ({
    productsPerPage,
  }) => {
    await productsPerPage.choice(50).focus();
    await productsPerPage.choice(50).press('Enter');
    await expect(productsPerPage.choice(50)).toHaveAttribute('aria-current', 'true');
  });

  test('should restore the initial choice and leave it out of the URL when going back', async ({
    productsPerPage,
    page,
  }) => {
    await expect(page).not.toHaveURL(/perPage=/);
    const perPage25Response = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' && response.request().postDataJSON()?.perPage === 25
    );
    await productsPerPage.choice(25).click();
    await expect(page).toHaveURL(/#perPage=25$/);
    // Going back before the perPage=25 search settles lets its stale response overwrite the restored page size.
    await (await perPage25Response).finished();
    await expect(productsPerPage.choice(25)).toHaveAttribute('aria-current', 'true');

    await page.goBack();

    await expect(productsPerPage.choice(10)).toHaveAttribute('aria-current', 'true');
    await expect(page).not.toHaveURL(/perPage=/);
  });
});
