import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {useConversations, useSession} from '../context/session.js';
import {usePageActions} from '../context/page-actions.js';
import {getSampleConfiguration} from '../env.js';
import {createConverseCatalog} from '../a2ui/components.js';
import {ProductPagesContext} from '../a2ui/product-link.js';
import {CoveredSurfacesContext, CoveringAddressContext} from '../a2ui/surface-controls.js';
import {ConverseA2UIStream} from '../a2ui/surfaces.js';
import {isBlocking, SessionRequestProvider, submitQuery} from '../a2ui/session-request.js';
import {LandingPage} from './LandingPage/LandingPage.js';
import {ConversationPage} from './ConversationPage/index.js';
import {ProductPage} from './ProductPage/ProductPage.js';
import {showsProductPage, useProductRoute} from './ProductPage/product-route.js';
import {createProductSnapshots} from './ProductPage/product-snapshots.js';
import {TopBar} from './TopBar/TopBar.js';
import {ConversationDrawer} from './ConversationDrawer/ConversationDrawer.js';

const catalog = createConverseCatalog({
  comparisonTable: {maxLinks: 5},
  productResearchCard: {maxLinks: 5},
});

/**
 * A single page: the landing page until the first prompt, then one conversation feed where each
 * turn shows the blocks the server produced, search blocks included. A product's link shows the
 * product's page in its place, with the conversation kept as it was behind it.
 */
export function AppShell() {
  const session = useSession();
  const {currentId, expired, start} = useConversations();
  const pageActions = usePageActions();
  const [snapshots] = useState(() =>
    createProductSnapshots({scope: getSampleConfiguration().organizationId})
  );
  const conversationRef = useRef<HTMLDivElement>(null);
  // The conversation's panel takes the focus until it moves on, rather than the prompt, whose
  // focus would open its suggestions.
  const focusConversation = useCallback(() => {
    const panel = conversationRef.current;
    if (!panel) {
      return;
    }
    panel.tabIndex = -1;
    panel.addEventListener('blur', () => panel.removeAttribute('tabindex'), {once: true});
    panel.focus({preventScroll: true});
  }, []);
  const {visit, pages, conversationHref, showConversation} = useProductRoute(snapshots, {
    focusConversation,
  });
  // Another conversation, opened from the drawer, shows in place of the product page.
  const shownConversationId = useRef(currentId);
  useEffect(() => {
    if (shownConversationId.current !== currentId) {
      shownConversationId.current = currentId;
      showConversation();
    }
  }, [currentId, showConversation]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerId = useId();
  const drawerToggleRef = useRef<HTMLButtonElement>(null);
  const closeDrawer = useCallback((returnFocus: boolean) => {
    setDrawerOpen(false);
    if (returnFocus) {
      drawerToggleRef.current?.focus();
    }
  }, []);

  const {turns, a2uiMessages, request, initialization} = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot
  );
  const locked = isBlocking(request);

  const isStreaming = useMemo(() => turns.some((turn) => turn.status === 'streaming'), [turns]);

  // A prompt from an expired conversation goes to a new one once it has opened, so that it gets
  // the session shell, and is listed while it answers.
  const [pendingPrompt, setPendingPrompt] = useState<string>();
  const opened = initialization !== undefined && initialization.status !== 'streaming';
  useEffect(() => {
    if (pendingPrompt === undefined || expired || !opened || request) return;
    setPendingPrompt(undefined);
    void submitQuery(session, pendingPrompt);
  }, [pendingPrompt, expired, opened, request, session]);

  const handleSubmit = useCallback(
    (prompt: string) => {
      if (!prompt.trim() || isBlocking(session.getSnapshot().request)) return;
      if (expired) {
        setPendingPrompt(prompt);
        start();
        return;
      }
      void submitQuery(session, prompt);
    },
    [session, expired, start]
  );

  return (
    <SessionRequestProvider value={session}>
      <ProductPagesContext.Provider value={pages}>
        <ConverseA2UIStream
          catalog={catalog}
          messages={a2uiMessages}
          onAction={session.dispatchAction}
        >
          <div className="view-shell">
            <TopBar
              drawerId={drawerId}
              drawerOpen={drawerOpen}
              onToggleDrawer={() => setDrawerOpen((open) => !open)}
              drawerToggleRef={drawerToggleRef}
              onCartChange={pageActions.updateCart}
              onOrderPlaced={pageActions.purchase}
            />
            <div className="view-body">
              {drawerOpen && (
                <ConversationDrawer
                  id={drawerId}
                  toggleRef={drawerToggleRef}
                  onClose={closeDrawer}
                />
              )}
              {/* Keyed by conversation, so another conversation starts with a fresh page. */}
              {/* Covered while a product page shows, so it keeps its scroll position. */}
              <div
                ref={conversationRef}
                className={`view-panel view-panel--active${visit ? ' view-panel--covered' : ''}`}
                key={currentId}
                inert={visit !== undefined}
              >
                <CoveredSurfacesContext.Provider value={visit !== undefined}>
                  <CoveringAddressContext.Provider value={showsProductPage}>
                    {turns.length === 0 ? (
                      <LandingPage onSubmit={handleSubmit} isStreaming={locked} />
                    ) : (
                      <ConversationPage
                        onSubmit={handleSubmit}
                        isStreaming={isStreaming}
                        promptDisabled={locked}
                        expired={expired}
                        turns={[...turns]}
                      />
                    )}
                  </CoveringAddressContext.Provider>
                </CoveredSurfacesContext.Provider>
              </div>
              {visit && (
                <div className="view-panel view-panel--active" key={`product-${visit.id}`}>
                  <ProductPage
                    visit={visit}
                    product={snapshots.find(visit.productId)}
                    conversationHref={conversationHref}
                    onShowConversation={showConversation}
                  />
                </div>
              )}
            </div>
          </div>
        </ConverseA2UIStream>
      </ProductPagesContext.Provider>
    </SessionRequestProvider>
  );
}
