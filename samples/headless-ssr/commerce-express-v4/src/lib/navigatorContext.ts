import {buildNavigatorContext} from '@coveo/headless/ssr-commerce-next';
import type {Request} from 'express';

/**
 * Builds the navigator context of a request: the visitor's browser as Coveo sees it. The static
 * state carries it to the browser, so the hydrated engine reports the same visitor.
 *
 * This sample passes no client ID, so it tracks no visitor: the engine sends no analytics, on the
 * server or in the browser. To track a visitor who agreed to analytics, pass their client ID, kept
 * in the `coveo_visitorId` cookie (`CLIENT_ID_COOKIE_NAME`), as `clientId`. See
 * https://docs.coveo.com/en/3348/.
 */
export function getNavigatorContext(req: Request) {
  return buildNavigatorContext({
    headers: req.headers,
    location: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
  });
}
