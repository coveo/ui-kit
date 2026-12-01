import {buildNavigatorContext} from '@coveo/headless/ssr-commerce-next';
import type {Request} from 'express';

/**
 * Builds the navigator context of a request: the visitor's browser as Coveo sees it. The static
 * state carries it to the browser, so the hydrated engine reports the same visitor.
 *
 * `buildNavigatorContext()` reads the visitor's IP from the `x-forwarded-for` header, which only a
 * proxy in front of Express sets. When Express is reached directly, the request's own IP stands in.
 *
 * This sample passes no client ID, so it tracks no visitor and sends no analytics, on the server or
 * in the browser. To track a visitor who agreed to analytics, pass a client ID kept in the
 * `coveo_visitorId` cookie (`CLIENT_ID_COOKIE_NAME`): reuse a valid one or create one with
 * `randomUUID()`, and store it. For a visitor who did not agree, pass none and clear the cookie.
 * The Express example in the `buildNavigatorContext()` documentation shows these steps.
 */
export function getNavigatorContext(req: Request) {
  return buildNavigatorContext({
    headers: {...req.headers, 'x-forwarded-for': req.headers['x-forwarded-for'] ?? req.ip},
    location: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
  });
}
