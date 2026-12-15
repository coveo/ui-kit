import {test, expect} from './fixture';

const testFieldsToInclude = 'foo,bar,baz';

test.describe('quantic recommendation list', () => {
  test.describe('when clicking a recommendation', () => {
    test('should log recommendation open analytics', async ({
      recommendationList,
    }) => {
      await recommendationList.captureRecommendationListClickEventWorkaround();

      const recommendationClickAnalyticsPromise =
        recommendationList.waitForRecommendationListClickEvent();

      const firstRecommendationLink =
        recommendationList.getRecommendationLinkByIndex(0);
      firstRecommendationLink.scrollIntoViewIfNeeded();
      await firstRecommendationLink.evaluate((el) =>
        el.setAttribute('href', '#')
      );
      await firstRecommendationLink.click();

      await recommendationClickAnalyticsPromise;
    });
  });

  test.describe('when getting new recommendations', () => {
    test.use({
      options: {
        fieldsToInclude: testFieldsToInclude,
      },
    });

    test('should perform a search request with the correct fieldsToInclude', async ({
      recommendationList,
      search,
    }) => {
      const expectedFieldsToInclude = testFieldsToInclude.split(',');
      const expectedRecommendationValue = 'Recommendation';
      const searchRequestPromise = search.waitForSearchRequest();
      await search.performRecommendationSearch();
      const requestBody = (await searchRequestPromise).postDataJSON();
      expect(requestBody?.fieldsToInclude).toBeDefined();
      expect(requestBody).toEqual(
        expect.objectContaining({
          fieldsToInclude: expect.arrayContaining(expectedFieldsToInclude),
          recommendation: expectedRecommendationValue,
        })
      );
      await expect(recommendationList.recommendationList).toBeVisible();
    });
  });

  // Checks that the carousel pages still work at API version 65.0. Comment
  // nodes from API version 60 never reach a named slot, so this test also
  // passes at the old version.
  test.describe('when the variant is carousel', () => {
    const recommendationsPerRow = 2;
    test.use({
      options: {
        variant: 'carousel',
        recommendationsPerRow,
      },
    });

    test('should display one page of recommendations and one indicator per page', async ({
      recommendationList,
    }) => {
      const items = recommendationList.carouselItems;
      await expect(items.first()).toBeAttached();
      const numberOfItems = await items.count();
      expect(numberOfItems).toBeGreaterThan(recommendationsPerRow);

      await expect(recommendationList.carouselIndicators).toHaveCount(
        Math.ceil(numberOfItems / recommendationsPerRow)
      );
      await Promise.all(
        Array.from({length: numberOfItems}, (_item, index) =>
          index < recommendationsPerRow
            ? expect(items.nth(index)).toBeVisible()
            : expect(items.nth(index)).toBeHidden()
        )
      );

      await recommendationList.carouselNextButton.click();

      await expect(items.nth(0)).toBeHidden();
      await expect(items.nth(recommendationsPerRow)).toBeVisible();
    });
  });
});
