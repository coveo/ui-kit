import {expect, test} from './fixtures.js';

test('renders the generated answer to a submitted question', async ({page}) => {
  await page.goto('/');
  await page.getByRole('textbox').fill('how to resolve netflix connection with tivo');
  await page.getByRole('button', {name: 'Submit'}).click();

  await expect(page.getByText('Resolving Netflix Connection Issues with TiVo')).toBeVisible();
});
