import type {NavigatorContext} from '@coveo/headless';

export const createMockNavigatorContextProvider = (): (() => NavigatorContext) => () => ({
  clientId: 'test-commerce-client',
  location: 'https://commerce.test.com',
  referrer: 'https://search.test.com',
  userAgent: 'Test Commerce Agent',
});
