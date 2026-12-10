/**
 * The browser context of the experience, returned by the
 * {@link SessionConfig.navigatorContextProvider} the consumer supplies.
 *
 * @remarks
 * The session reads it before every request and sends it with the request. It never keeps it and
 * never serializes it.
 *
 * @group Context
 */
export interface NavigatorContext {
  /**
   * The unique identifier of the browser client in a Coveo-powered page, or an empty string when
   * there is none, such as before the shopper consents to analytics.
   *
   * @remarks
   * The session sends no `clientId` when {@link NavigatorContext.capture} is `false`.
   */
  clientId: string;

  /**
   * Whether the shopper consents to analytics. When `false`, the endpoint sends no analytics event
   * for the shopper's interactions; it still records the turn for usage, without the shopper's
   * identifiers.
   *
   * @remarks
   * - The session reads it before every request, so a change applies from the next one, including
   *   actions dispatched from a turn already shown.
   * - The session sends `false` whenever `clientId` is blank, whatever the value, since the
   *   endpoint rejects a request that captures without a client id. Otherwise it sends this value,
   *   or `true` when it is absent.
   * - When the value sent is `false`, the request carries no `clientId`, and a `null` `userAgent`
   *   and `referrer`. It still carries `location`, which the endpoint requires.
   */
  capture?: boolean;

  /**
   * The URL of the current page, or the request URL in server-side rendering.
   */
  location: string | null;

  /**
   * The referrer header of the page.
   */
  referrer: string | null;

  /**
   * The user agent string of the browser.
   */
  userAgent: string | null;

  /**
   * The language of the experience, such as `'en'`. Sent trimmed; a blank value fails the request
   * before it is sent.
   */
  language: string;

  /**
   * The country of the experience, such as `'US'`. Sent trimmed; a blank value fails the request
   * before it is sent.
   */
  country: string;

  /**
   * The currency of the experience, such as `'USD'`. Sent trimmed; a blank value fails the request
   * before it is sent.
   */
  currency: string;
}

/**
 * A synchronous function that returns the current {@link NavigatorContext}. The session calls it
 * before every request.
 *
 * @group Context
 */
export type NavigatorContextProvider = () => NavigatorContext;
