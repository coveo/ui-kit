import {expect, test} from './fixture';

test.describe('atomic-results-per-page', () => {
  test.beforeEach(async ({resultsPerPage}) => {
    await resultsPerPage.load();
    await resultsPerPage.hydrated.waitFor();
  });

  test('should render the choices as buttons in a labelled group', async ({
    resultsPerPage,
    page,
  }) => {
    await expect(resultsPerPage.group).toBeVisible();
    await expect(resultsPerPage.group.getByRole('button')).toHaveCount(4);
    await expect(page.getByRole('radio')).toHaveCount(0);
  });

  test('should mark the initial choice as current', async ({resultsPerPage}) => {
    await expect(resultsPerPage.choice(10)).toHaveAttribute('aria-current', 'true');
    await expect(resultsPerPage.choice(25)).toHaveAttribute('aria-current', 'false');
  });

  test('should change the current choice when a choice is clicked', async ({resultsPerPage}) => {
    await resultsPerPage.choice(25).click();
    await expect(resultsPerPage.choice(25)).toHaveAttribute('aria-current', 'true');
    await expect(resultsPerPage.choice(10)).toHaveAttribute('aria-current', 'false');
  });

  test('should not change the current choice when a choice only receives focus', async ({
    resultsPerPage,
  }) => {
    await resultsPerPage.choice(25).focus();
    await expect(resultsPerPage.choice(10)).toHaveAttribute('aria-current', 'true');
  });

  test('should move focus to the next choice with Tab', async ({resultsPerPage}) => {
    await resultsPerPage.choice(10).focus();
    await resultsPerPage.choice(10).press('Tab');
    await expect(resultsPerPage.choice(25)).toBeFocused();
    await expect(resultsPerPage.choice(10)).toHaveAttribute('aria-current', 'true');
  });

  test('should change the current choice when a choice is activated with Enter', async ({
    resultsPerPage,
  }) => {
    await resultsPerPage.choice(50).press('Enter');
    await expect(resultsPerPage.choice(50)).toHaveAttribute('aria-current', 'true');
  });
});
