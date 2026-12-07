import {expect, test} from './fixtures.js';

test('should render a generated answer for a submitted question', async ({page}) => {
  await page.goto('/');

  const searchBox = page.getByRole('searchbox');
  await expect(searchBox).toBeVisible();

  await searchBox.fill('how to resolve netflix connection with tivo');
  await page.getByRole('button', {name: 'Search'}).click();

  await expect(page.getByRole('main')).toContainText(
    'Resolving Netflix Connection Issues with TiVo'
  );
});
