import {expect, test} from './fixture';

test.describe('atomic-result-date', () => {
  test('should render the date field with default format', async ({resultDate}) => {
    await resultDate.load({args: {field: 'date'}});
    await resultDate.hydrated.first().waitFor();

    await expect(resultDate.dateContent.first()).toHaveText(/\d+/);
  });

  test('should render the date field with custom format', async ({resultDate}) => {
    await resultDate.load({args: {field: 'date', format: 'YYYY-MM-DD'}});
    await resultDate.hydrated.first().waitFor();

    await expect(resultDate.dateContent.first()).toHaveText(/\d{4}-\d{2}-\d{2}/);
  });
});
