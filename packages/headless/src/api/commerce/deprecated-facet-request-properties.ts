import type {Logger} from 'pino';
import {type PreprocessRequest, unwrapPreprocessRequest} from '../preprocess-request.js';
import type {CommerceApiMethod} from './commerce-metadata.js';

type JsonObject = Record<string, unknown>;

type Warning = 'retrieveCount' | 'facetSearchField';

const warningMessages: Record<Warning, string> = {
  retrieveCount:
    '[Deprecated] A `preprocessRequest` hook sends a hierarchical commerce facet whose `retrieveCount` differs from its `numberOfValues` under a selected value. In June 2027, the Commerce API stops reading `retrieveCount` and returns `numberOfValues` child values instead. Set `retrieveCount` and `numberOfValues` to the count you want.',
  facetSearchField:
    '[Deprecated] A `preprocessRequest` hook removes `field` from a commerce facet value search. In June 2027, the Commerce API stops accepting `facetId` alone. Keep `field` in the request.',
};

const facetSearchMethod = 'facet' satisfies CommerceApiMethod;
const methodsWithFacets = new Set<string>([
  'search',
  'listing',
  facetSearchMethod,
] satisfies CommerceApiMethod[]);

const loggedWarningsByHook = new WeakMap<PreprocessRequest, Set<Warning>>();

/**
 * Wraps a `preprocessRequest` hook so that the engine logs a deprecation warning when the hook changes a commerce request
 * in a way that returns different results once the Commerce API removes its legacy facet request properties: a
 * hierarchical facet whose `retrieveCount` differs from `numberOfValues` under a selected value, or a facet value
 * search without `field`. The Commerce API flags the same two cases in its usage tracking.
 *
 * Each warning is logged once per integrator hook, so once per engine definition when server-side rendering builds an
 * engine and a Headless wrapper for each request. A Headless wrapper that calls no integrator hook is returned as is.
 */
export function warnOnDeprecatedFacetRequestProperties(
  preprocessRequest: PreprocessRequest,
  logger: Logger
): PreprocessRequest {
  const integratorHook = unwrapPreprocessRequest(preprocessRequest);
  if (!integratorHook) {
    return preprocessRequest;
  }

  const loggedWarnings = getLoggedWarnings(integratorHook);

  return async (request, clientOrigin, metadata) => {
    const method = metadata?.method;
    const hasFacets =
      clientOrigin === 'commerceApiFetch' && !!method && methodsWithFacets.has(method);
    const bodyBeforeHook = request.body;

    const processedRequest = await preprocessRequest(request, clientOrigin, metadata);

    if (hasFacets) {
      // A failed check must never replace the request that the hook returned.
      try {
        const bodyAfterHook = {...request, ...processedRequest}.body;
        for (const warning of findWarnings(
          bodyBeforeHook,
          bodyAfterHook,
          method === facetSearchMethod
        )) {
          if (!loggedWarnings.has(warning)) {
            loggedWarnings.add(warning);
            logger.warn(warningMessages[warning]);
          }
        }
      } catch (error) {
        logger.debug(error, 'Could not check the facets of a preprocessed commerce request.');
      }
    }

    return processedRequest;
  };
}

function getLoggedWarnings(integratorHook: PreprocessRequest): Set<Warning> {
  let loggedWarnings = loggedWarningsByHook.get(integratorHook);
  if (!loggedWarnings) {
    loggedWarnings = new Set();
    loggedWarningsByHook.set(integratorHook, loggedWarnings);
  }

  return loggedWarnings;
}

function findWarnings(
  bodyBeforeHook: unknown,
  bodyAfterHook: unknown,
  isFacetSearch: boolean
): Warning[] {
  if (bodyBeforeHook === bodyAfterHook) {
    return [];
  }

  const sent = parse(bodyBeforeHook);
  const processed = parse(bodyAfterHook);
  if (!sent || !processed) {
    return [];
  }

  const warnings: Warning[] = [];
  const sentFacets = toObjects(sent.facets);
  const hookCreatesCountMismatch = toObjects(processed.facets).some(
    (facet) => hasCountMismatch(facet) && !hasCountMismatch(findSentFacet(sentFacets, facet))
  );
  if (hookCreatesCountMismatch) {
    warnings.push('retrieveCount');
  }

  if (isFacetSearch && hasField(sent) && !hasField(processed)) {
    warnings.push('facetSearchField');
  }

  return warnings;
}

/**
 * Under a selected value, the Commerce API counts the child values with the selected value's `retrieveCount`, then the
 * facet's, ahead of `numberOfValues`.
 */
function hasCountMismatch(facet: JsonObject | undefined): boolean {
  if (facet?.type !== 'hierarchical') {
    return false;
  }

  const selectedValue = findSelectedValue(toObjects(facet.values));
  if (!selectedValue) {
    return false;
  }

  const retrieveCount = selectedValue.retrieveCount ?? facet.retrieveCount;
  return retrieveCount !== undefined && retrieveCount !== facet.numberOfValues;
}

function findSelectedValue(values: JsonObject[]): JsonObject | undefined {
  for (const value of values) {
    const selectedValue =
      value.state === 'selected' ? value : findSelectedValue(toObjects(value.children));
    if (selectedValue) {
      return selectedValue;
    }
  }

  return undefined;
}

function hasField(body: JsonObject): boolean {
  return typeof body.field === 'string' && body.field.trim() !== '';
}

function findSentFacet(sentFacets: JsonObject[], facet: JsonObject) {
  return (
    sentFacets.find((sent) => sent.field !== undefined && sent.field === facet.field) ??
    sentFacets.find((sent) => sent.facetId !== undefined && sent.facetId === facet.facetId)
  );
}

function parse(body: unknown): JsonObject | undefined {
  if (typeof body !== 'string') {
    return undefined;
  }

  try {
    const parsed: unknown = JSON.parse(body);
    return isObject(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function toObjects(value: unknown): JsonObject[] {
  return Array.isArray(value) ? value.filter(isObject) : [];
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
