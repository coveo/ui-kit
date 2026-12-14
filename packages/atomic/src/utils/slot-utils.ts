import type {LightDOMWithSlots} from '@/src/mixins/slots-for-no-shadow-dom-mixin';

function hasLightDOMSlotContent(element: HTMLElement): element is HTMLElement & LightDOMWithSlots {
  return (
    'slotContent' in element &&
    typeof (element as HTMLElement & LightDOMWithSlots).slotContent === 'object'
  );
}

export function getNamedSlotContent(host: HTMLElement, slotName: string): Element[] {
  if (hasLightDOMSlotContent(host)) {
    const targetLightDomSlotContent = host.slotContent[slotName];

    return (
      targetLightDomSlotContent?.filter(
        (node: ChildNode): node is Element => node instanceof Element
      ) || []
    );
  }

  const children = Array.from(host.children);
  return children.filter((child) => child.getAttribute('slot') === slotName);
}

export function getDefaultSlotContent(host: HTMLElement): Element[] {
  const children = Array.from(host.children);
  return children.filter(
    (child) => !child.hasAttribute('slot') || child.getAttribute('slot') === ''
  );
}

function getFlatTreeParent(element: Element): Element | null {
  if (element.assignedSlot) {
    return element.assignedSlot;
  }
  if (element.parentElement) {
    return element.parentElement;
  }
  const parentNode = element.parentNode;
  return parentNode instanceof ShadowRoot ? parentNode.host : null;
}

/**
 * Like `Element.closest`, but walks up the flat tree: from a slotted element to its slot, and
 * from a shadow root to its host.
 */
export function closestInFlatTree<T extends Element = Element>(
  element: Element,
  selector: string
): T | null {
  let current: Element | null = element;
  while (current) {
    if (current.matches(selector)) {
      return current as T;
    }
    current = getFlatTreeParent(current);
  }
  return null;
}

/**
 * The descendants of `root`, in order, with each `<slot>` replaced by the elements assigned to it
 * and their descendants, or by its fallback content when nothing is assigned to it. Without slots,
 * this is the same as `root.querySelectorAll('*')`.
 */
export function getFlatTreeDescendants(root: Element): Element[] {
  return Array.from(root.children).flatMap((child) => {
    if (!(child instanceof HTMLSlotElement)) {
      return [child, ...getFlatTreeDescendants(child)];
    }
    const assigned = child.assignedElements({flatten: true});
    if (!assigned.length) {
      return getFlatTreeDescendants(child);
    }
    return assigned.flatMap((element) => [element, ...getFlatTreeDescendants(element)]);
  });
}
