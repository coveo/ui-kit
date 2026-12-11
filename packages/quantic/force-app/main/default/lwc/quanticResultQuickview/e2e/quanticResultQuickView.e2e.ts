import {testSearch, testInsight, expect} from './fixture';
import {useCaseTestCases} from '../../../../../../playwright/utils/useCase';

const fixtures = {
  search: testSearch as typeof testSearch,
  insight: testInsight as typeof testInsight,
};

useCaseTestCases.forEach((useCase) => {
  let test = fixtures[useCase.value];
  test.describe(`quantic result quickview ${useCase.label}`, () => {
    test.describe('when clicked', () => {
      test('should open container with content', async ({
        resultQuickview,
        search,
      }) => {
        await search.mockQuickviewResponse(
          '<html><body><div>dewalt 20v cordless drill</div></body></html>'
        );

        const quickViewButton = resultQuickview.quickviewButton;

        await expect(quickViewButton).toBeVisible();
        await expect(quickViewButton).not.toBeDisabled();
        await expect(await resultQuickview.receivedEvents()).toContain(
          'quantic__haspreview'
        );

        const htmlResponsePromise = search.waitForQuickviewResponse();
        const uaRequest = resultQuickview.waitForQuickviewClickEvent();
        await quickViewButton.click();
        await htmlResponsePromise;
        await uaRequest;

        const quickviewContent = resultQuickview.quickviewContent;
        await expect(quickviewContent).toContainText(
          'dewalt 20v cordless drill'
        );
        await expect(resultQuickview.quickviewFooter).toBeVisible();
      });
    });

    // From LWC API version 60, lwc:if blocks and slots render empty comment
    // nodes instead of empty text nodes around their content. The quickview
    // walks the slotted nodes to set data-id and to find focusable elements.
    test.describe('when the quickview is open', () => {
      test.beforeEach(async ({resultQuickview, search}) => {
        await search.mockQuickviewResponse(
          '<html><body><div>dewalt 20v cordless drill</div></body></html>'
        );
        await expect(resultQuickview.quickviewButton).not.toBeDisabled();
        const htmlResponsePromise = search.waitForQuickviewResponse();
        await resultQuickview.quickviewButton.click();
        await htmlResponsePromise;
        await expect(resultQuickview.quickviewDialog).toBeVisible();
      });

      test('should set the result id on the slotted footer content', async ({
        resultQuickview,
      }) => {
        await expect(resultQuickview.quickviewFooterContent).toHaveAttribute(
          'data-id',
          /.+/
        );
      });

      test('should move the focus to the result link when pressing Shift+Tab on the close button', async ({
        resultQuickview,
        page,
      }) => {
        const pageErrors: Error[] = [];
        page.on('pageerror', (error) => pageErrors.push(error));

        await resultQuickview.closeButton.focus();
        await page.keyboard.press('Shift+Tab');

        await expect(resultQuickview.headerResultLink).toBeFocused();
        await expect(resultQuickview.quickviewDialog).toBeVisible();
        expect(pageErrors).toEqual([]);
      });

      test('should move the focus back to the close button when the focus reaches the backdrop', async ({
        resultQuickview,
      }) => {
        await resultQuickview.backdrop.focus();

        await expect(resultQuickview.closeButton).toBeFocused();
      });
    });

    test.describe('with a custom preview size defined', () => {
      test.use({
        options: {
          maximumPreviewSize: 420,
        },
      });

      test('should request the preview size on the api call', async ({
        resultQuickview,
        search,
      }) => {
        await search.mockQuickviewResponse(
          '<html><body><div>makita 20v cordless drill</div></body></html>'
        );
        const quickViewButton = resultQuickview.quickviewButton;
        const htmlResponsePromise = search.waitForQuickviewResponse();
        await quickViewButton.click();
        const response = await htmlResponsePromise;

        expect(response.url()).toContain('requestedOutputSize=420');
      });
    });
  });
});
