import type {CommerceCartItem} from '@/src/internal/context/commerce-context.js';

// ─── Commerce agent input ──────────────────────────────────────────────────

/** The request keys the session builds itself on every request. */
export type ClientOwnedRequestFields = {
  language: string;
  country: string;
  currency: string;
  /** Absent when `context.capture` is `false`, or when the navigator context has none. */
  clientId?: string;
  message: string | null;
  action: A2uiAction | InitializeAction | PageActionEnvelope | null;
  conversationSessionId?: string;
  conversationToken?: string;
  context: CommerceRequestContext;
  /**
   * Present only when the consumer supplies a `commerceContextProvider`.
   * Omitted entirely under the "absent" encoding so the router can distinguish
   * "no commerce context" from a present-but-empty context.
   */
  pinnedProducts?: string[];
  /** The session's `catalogId`. */
  a2uiRendererCapabilities: A2uiRendererCapabilities;
};

/**
 * The renderer's declaration of the catalogs it draws, in A2-UI v1.0's shape. `1.0` is the A2-UI
 * protocol version.
 */
type A2uiRendererCapabilities = {
  '1.0': {supportedCatalogIds: string[]};
};

/** The locale every request carries, read from the navigator context. */
export type RequestLocale = Pick<ClientOwnedRequestFields, 'language' | 'country' | 'currency'>;

/**
 * The fields that scope every request of a session. The public `createSession` sends
 * both ids; the private `createPrivateSession` sends whichever ids are set.
 */
export type RequestScopeFields = {
  agentConfigurationId?: string;
  trackingId?: string;
};

/** The request of the public `createSession`. */
export type CommerceRequestModel = ClientOwnedRequestFields & {
  agentConfigurationId: string;
  trackingId: string;
};

/** Any converse request, from the public or the private entry point. */
export type ConverseRequestModel = ClientOwnedRequestFields & RequestScopeFields;

interface CommerceRequestContext {
  /** `referrer` is `null` when `capture` is `false`. */
  view: {url: string | null; referrer: string | null};
  /** `userAgent` is `null` when `capture` is `false`. */
  user: Record<string, unknown>;
  /** Whether the producer may log the request for analytics. */
  capture: boolean;
  cart: CommerceCartItem[];
  /**
   * Present only under the "present" commerce-context encoding; omitted under
   * the "absent" encoding.
   */
  source?: string[];
  /**
   * Present only under the "present" commerce-context encoding; omitted under
   * the "absent" encoding.
   */
  custom?: Record<string, unknown>;
}

// ─── Action envelope ───────────────────────────────────────────────────────

export interface A2uiAction<TContext = unknown> {
  surfaceId: string | null;
  name: string;
  sourceComponentId: string;
  timestamp: string;
  context: TContext;
}

/** Opens the session. No component exists yet, so it names no surface or source component. */
export interface InitializeAction {
  name: 'initialize';
  timestamp: string;
  context: Record<string, never>;
}

/**
 * An action of `SessionShell` the app sends from its own pages (ADR-022), such as `productView`.
 * Like `initialize`, it names no surface or source component.
 */
export interface PageActionEnvelope {
  name: string;
  timestamp: string;
  context: unknown;
}
