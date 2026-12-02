import type {CoreEngine} from '@coveo/headless';
import type {AnyBindings} from '../components/common/interface/bindings';
// oxlint-disable-next-line @typescript-eslint/ban-ts-comment -- Import from a generated file that might be missing before build.
//@ts-ignore - Import from a generated file, _might_ be missing if the build hasn't been run yet, but this file is only used at runtime, so it should be fine.
import {ATOMIC_CUSTOM_ELEMENT_TAGS} from './custom-element-tags.js';
import {buildCustomEvent} from './event-utils';
import {enqueueOrDispatchInitializationEvent} from './init-queue';

/**
 * Retrieves `Bindings` or `CommerceBindings` on a configured parent interface.
 * When no parent interface is found, the lookup runs again one task later, so that a wrapper can render the slot that
 * places the element in an interface.
 * @param event - The element on which to dispatch the event, which must be the child of a configured Atomic container element.
 * @returns A promise that resolves upon initialization of the parent container element, and rejects otherwise.
 */
export function fetchBindings<SpecificBindings extends AnyBindings>(element: Element) {
  return new Promise<SpecificBindings>((resolve, reject) => {
    const event = buildCustomEvent<InitializeEventHandler>(
      initializeEventName,
      (bindings: unknown) => resolve(bindings as SpecificBindings)
    );
    const parent = findInterfaceParent(element);
    if (parent) {
      enqueueOrDispatchInitializationEvent(parent, event, element);
      return;
    }
    setTimeout(() => {
      const lateParent = findInterfaceParent(element);
      if (!lateParent) {
        reject(new MissingInterfaceParentError(element.nodeName.toLowerCase()));
        return;
      }
      enqueueOrDispatchInitializationEvent(lateParent, event, element);
    });
  });
}
/**
 * Finds the closest Atomic interface element, starting with the element itself and walking up the composed tree.
 * A slotted node's parent is its assigned slot, and a shadow root's parent is its host.
 *
 * @param element The element to start from.
 * @returns The interface element, or `null` when there is none.
 */
export function findInterfaceParent(element: Element): Element | null {
  const selector = initializableElements.join(', ');
  let node: Node | null = element;
  while (node) {
    if (node instanceof Element && node.matches(selector)) {
      return node;
    }
    node = getComposedParent(node);
  }
  return null;
}

function getComposedParent(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) {
    return node.assignedSlot;
  }
  if (node instanceof ShadowRoot) {
    return node.host;
  }
  return node.parentNode;
}

export type InitializeEventHandler = (bindings: AnyBindings) => void;
export class MissingInterfaceParentError extends Error {
  constructor(elementName: string) {
    super(
      `The "${elementName}" element must be the child of the following elements: ${initializableElements.join(
        ', '
      )}`
    );
  }
}
const initializableElements = [
  'atomic-recs-interface',
  'atomic-search-interface',
  'atomic-commerce-interface',
  'atomic-commerce-recommendation-interface',
  'atomic-relevance-inspector',
  'atomic-insight-interface',
  'atomic-external',
];
export const initializeEventName = 'atomic/initializeComponent';

export type AtomicInterface = HTMLElement & {
  engine?: CoreEngine;
  bindings?: AnyBindings;
};

const undefinedChildWarningDelay = 5000;
const reportedUndefinedTags = new Set<string>();

/**
 * Waits for all Atomic custom element children to be defined.
 * This ensures that all vanilla (non-framework) Atomic components have been
 * registered with the custom elements registry before proceeding.
 *
 * When a child is still undefined 5 seconds later, logs a warning that shows how to register its
 * tag, once per tag and page, and keeps waiting.
 *
 * @param host - The host element to scan for Atomic children
 * @param logger - The logger of the interface's engine, so that its log level applies to the warning
 */
export async function waitForAtomicChildrenToBeDefined(
  host: Element,
  logger: Pick<CoreEngine['logger'], 'warn'>
): Promise<void> {
  const tags = new Set(
    Array.from(host.querySelectorAll('*'), (el) => el.tagName.toLowerCase()).filter((tag) =>
      ATOMIC_CUSTOM_ELEMENT_TAGS.has(tag)
    )
  );
  const warningTimeout = setTimeout(
    () => warnAboutUndefinedTags(host, tags, logger),
    undefinedChildWarningDelay
  );
  await Promise.all(Array.from(tags, (tag) => customElements.whenDefined(tag)));
  clearTimeout(warningTimeout);
}

function warnAboutUndefinedTags(
  host: Element,
  tags: Set<string>,
  logger: Pick<CoreEngine['logger'], 'warn'>
) {
  for (const tag of tags) {
    if (customElements.get(tag) || reportedUndefinedTags.has(tag)) {
      continue;
    }
    reportedUndefinedTags.add(tag);
    logger.warn(undefinedTagMessage(host.tagName.toLowerCase(), tag));
  }
}

function undefinedTagMessage(interfaceTag: string, tag: string) {
  const className = tag
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return [
    `${interfaceTag}: initialization is still waiting for <${tag}> to be defined.`,
    "If this tag doesn't come from an Atomic React or Atomic Angular component, register it:",
    `  import {${className}} from '@coveo/atomic/components/${tag}';`,
    `  customElements.get('${tag}') ?? customElements.define('${tag}', ${className});`,
    'If you load Atomic from the CDN or call defineCustomElements(), Atomic registers this tag itself: check that its code loaded (network, content security policy, ad blocker).',
  ].join('\n');
}
