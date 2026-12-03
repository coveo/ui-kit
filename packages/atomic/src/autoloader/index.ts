import elementMap from '@/src/components/lazy-index.js';

// Looks where `discover` looks: in the root, in the content of its templates and in the shadow roots of its custom elements.
const hasAtomicComponents = (root: ShadowRoot | DocumentFragment): boolean =>
  [...root.querySelectorAll('*')].some((element) => {
    const tagName = element.tagName.toLowerCase();
    if (tagName in elementMap) {
      return true;
    }
    if (element instanceof HTMLTemplateElement) {
      return hasAtomicComponents(element.content);
    }
    return tagName.includes('-') && !!element.shadowRoot && hasAtomicComponents(element.shadowRoot);
  });

// Every autoloader of the page skips the Stencil shadow roots registered with their own autoloader.
const registeredRoots = new WeakSet<Element | ShadowRoot | DocumentFragment>();

export function registerAutoloader(
  roots?: (Element | ShadowRoot | DocumentFragment)[] | Element | ShadowRoot | DocumentFragment
) {
  if (typeof window === 'undefined') {
    return;
  }

  roots ??= [document.documentElement];
  roots = Array.isArray(roots) ? roots : [roots];
  for (const root of roots) {
    registeredRoots.add(root);
  }

  // Track visited nodes to prevent infinite recursion
  const visitedNodes = new WeakSet<Element | ShadowRoot | DocumentFragment>();

  /**
   * Surfaces a component registration failure that would otherwise be silent.
   * Registration relies on dynamic imports, which can fail for reasons unrelated
   * to the browser (CDN transient failures, corporate proxies, CSP rules, ad
   * blockers). Without this, a missing component leaves no diagnostic behind.
   */
  const reportRegistrationError = (tagName: string, error: unknown) => {
    console.error(
      `[Atomic] Failed to register the "${tagName}" component. The component will not be displayed. This can happen when its code fails to load (e.g. network error, CDN issue, content security policy, proxy, or ad blocker).`,
      error
    );
  };
  /**
   * Observes a stencil element for hydration and discovers its shadowRoot when hydrated.
   */
  const observeStencilElementHydration = (atomicElement: Element) => {
    const attributeObserver = new MutationObserver(async () => {
      if (
        atomicElement.classList.contains('hydrated') &&
        'shadowRoot' in atomicElement &&
        atomicElement.shadowRoot &&
        !visitedNodes.has(atomicElement.shadowRoot)
      ) {
        attributeObserver.disconnect();
        if (registeredRoots.has(atomicElement.shadowRoot)) {
          return;
        }
        try {
          await discover(atomicElement.shadowRoot);
        } catch (error) {
          reportRegistrationError(atomicElement.tagName.toLowerCase(), error);
        }
        observer.observe(atomicElement.shadowRoot, {
          subtree: true,
          childList: true,
        });
        const {shadowRoot} = atomicElement;
        if (hasAtomicComponents(shadowRoot)) {
          await import('./stencil-deprecations.js')
            .then(({warnOnHydratedShadowRoot}) => {
              // Stencil adds `hydrated` before it resolves `componentOnReady()`, so a page can register the root just
              // after this callback starts.
              if (!registeredRoots.has(shadowRoot)) {
                warnOnHydratedShadowRoot(atomicElement);
              }
            })
            .catch(() => {});
        }
      }
    });

    attributeObserver.observe(atomicElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
  };

  /**
   * Checks a node for undefined elements and attempts to register them.
   */
  const discover = async (root: Element | ShadowRoot | DocumentFragment) => {
    visitedNodes.add(root);

    const rootTagName = root instanceof Element ? root.tagName.toLowerCase() : '';
    const rootIsCustomElement = rootTagName?.includes('-');
    const allCustomElements = [...root.querySelectorAll('*')].filter((el) =>
      el.tagName.toLowerCase().includes('-')
    );

    // If the root element is an undefined Atomic component, add it to the list
    if (
      rootIsCustomElement &&
      root instanceof Element &&
      !customElements.get(rootTagName) &&
      !allCustomElements.includes(root)
    ) {
      allCustomElements.push(root);
    }
    if (rootIsCustomElement) {
      //TODO: This part should not be necessary: instead, if component-a uses component-b, component-a should be responsible for loading component-b
      if ('shadowRoot' in root && root.shadowRoot && !visitedNodes.has(root.shadowRoot)) {
        await discover(root.shadowRoot);
        observer.observe(root.shadowRoot, {subtree: true, childList: true});
      }
    }

    const childTemplates = root.querySelectorAll('template');
    //This is necessary to load the components that are inside the templates
    for (const template of childTemplates) {
      if (visitedNodes.has(template.content)) {
        continue;
      }
      await discover(template.content);
      observer.observe(template.content, {subtree: true, childList: true});
    }

    const litRegistrationPromises = [];
    for (const atomicElement of allCustomElements) {
      const tagName = atomicElement.tagName.toLowerCase();
      if (tagName in elementMap && !customElements.get(tagName)) {
        // The element uses Lit already, we don't need to jam the lazy loader in the Shadow DOM.
        litRegistrationPromises.push(register(tagName));
        continue;
      }
      if (
        'shadowRoot' in atomicElement &&
        atomicElement.shadowRoot &&
        !visitedNodes.has(atomicElement.shadowRoot)
      ) {
        await discover(atomicElement);
        continue;
      }
      if (atomicElement.classList.contains('hydrated')) {
        // The element is already hydrated, if there's no shadowRoot, it's a light DOM element, no need to jam the lazy loader in the Shadow DOM.
        continue;
      }
      observeStencilElementHydration(atomicElement);
    }
    await Promise.allSettled(litRegistrationPromises);
    customElements.upgrade(root);
  };

  /**
   * Registers an element by tag name.
   */
  const register = async (tagName: string) => {
    // If the element is already defined, there's nothing more to do
    if (customElements.get(tagName)) {
      return;
    }

    try {
      await elementMap[tagName]?.();
    } catch (error) {
      reportRegistrationError(tagName, error);
    }
  };

  const observer = new MutationObserver(async (mutations) => {
    for (const {addedNodes} of mutations) {
      for (const node of addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          try {
            await discover(node as Element);
          } catch (error) {
            reportRegistrationError((node as Element).tagName.toLowerCase(), error);
          }
        }
      }
    }
  });

  const initializeDiscovery = () => {
    for (const root of roots) {
      discover(root).catch((error) => {
        const tagName = root instanceof Element ? root.tagName.toLowerCase() : 'root';
        reportRegistrationError(tagName, error);
      });
      observer.observe(root, {
        subtree: true,
        childList: true,
      });
    }
  };

  // https://developer.mozilla.org/en-US/docs/Web/API/Document/DOMContentLoaded_event#checking_whether_loading_is_already_complete
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeDiscovery);
  } else {
    initializeDiscovery();
  }
}
