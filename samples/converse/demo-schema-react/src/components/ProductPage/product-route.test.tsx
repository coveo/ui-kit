import {act, renderHook} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {memoryStorage} from '../../test/memory-storage.js';
import {useProductRoute} from './product-route.js';
import {createProductSnapshots} from './product-snapshots.js';

const BOARD = {productId: 'board', name: 'Surfboard'};
const FIN = {productId: 'fin', name: 'Fin'};

function renderRoute(options?: Parameters<typeof useProductRoute>[1]) {
  const snapshots = createProductSnapshots({storage: () => memoryStorage()});
  return {snapshots, ...renderHook(() => useProductRoute(snapshots, options))};
}

const added: HTMLElement[] = [];
afterEach(() => {
  added.splice(0).forEach((element) => element.remove());
});

/** A button with the focus, such as a product's link or a row of the conversation drawer. */
function focusedButton() {
  const button = document.createElement('button');
  document.body.append(button);
  added.push(button);
  button.focus();
  return button;
}

function popTo(path: string) {
  act(() => {
    window.history.replaceState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

describe('useProductRoute', () => {
  it('shows the product page the address names, and the conversation otherwise', () => {
    window.history.replaceState(null, '', '/?product=board');
    expect(renderRoute().result.current.visit).toMatchObject({productId: 'board'});

    window.history.replaceState(null, '', '/?other=1');
    const {result} = renderRoute();
    expect(result.current.visit).toBeUndefined();
    expect(result.current.pages.href('board')).toBe('http://localhost:3000/?other=1&product=board');
    expect(result.current.conversationHref).toBe('http://localhost:3000/?other=1');
  });

  it("opens a product's page as a new history entry, keeping the product, and the conversation the same way", () => {
    const {result, snapshots} = renderRoute();
    const entries = window.history.length;

    act(() => result.current.pages.open(BOARD));

    expect(window.location.search).toBe('?product=board');
    expect(window.history.length).toBe(entries + 1);
    expect(result.current.visit).toMatchObject({productId: 'board'});
    expect(snapshots.find('board')).toEqual(BOARD);

    act(() => result.current.showConversation());

    expect(window.location.search).toBe('');
    expect(window.history.length).toBe(entries + 2);
    expect(result.current.visit).toBeUndefined();
  });

  it("gives the conversation's new entry the history state it had as a product page opened", () => {
    const search = {converseSearch: {surfaceId: 'search', snapshot: {query: 'surf'}}};
    window.history.replaceState(search, '', '/');
    const {result} = renderRoute();

    act(() => result.current.pages.open(BOARD));
    act(() => result.current.pages.open(FIN));
    act(() => result.current.showConversation());

    expect(window.location.search).toBe('');
    expect(window.history.state).toEqual(search);
  });

  it('does nothing when the page shown is opened again', () => {
    const {result} = renderRoute();
    act(() => result.current.pages.open(BOARD));
    const visit = result.current.visit;
    const entries = window.history.length;

    act(() => result.current.pages.open(BOARD));

    expect(result.current.visit).toBe(visit);
    expect(window.history.length).toBe(entries);
  });

  it('follows Back and Forward, each move a new visit', () => {
    const {result} = renderRoute();
    act(() => result.current.pages.open(BOARD));
    const first = result.current.visit;

    popTo('/');
    expect(result.current.visit).toBeUndefined();
    popTo('/?product=board');

    expect(result.current.visit).toMatchObject({productId: 'board'});
    expect(result.current.visit?.id).not.toBe(first?.id);
  });

  it('returns the focus to the element that had it as a product page replaced the conversation', () => {
    const {result} = renderRoute();
    const link = focusedButton();

    act(() => result.current.pages.open(BOARD));
    link.blur();
    act(() => result.current.showConversation());
    expect(document.activeElement).toBe(link);

    act(() => result.current.pages.open(BOARD));
    focusedButton();
    act(() => result.current.pages.open(FIN));
    (document.activeElement as HTMLElement).blur();
    popTo('/');
    expect(document.activeElement).toBe(link);
  });

  it('focuses the conversation when that element is gone, and leaves the focus where another element took it', () => {
    const focusConversation = vi.fn();
    window.history.replaceState(null, '', '/?product=board');
    const {result} = renderRoute({focusConversation});

    act(() => result.current.showConversation());
    expect(focusConversation).toHaveBeenCalledTimes(1);

    const link = focusedButton();
    act(() => result.current.pages.open(BOARD));
    link.remove();
    act(() => result.current.showConversation());
    expect(focusConversation).toHaveBeenCalledTimes(2);

    focusedButton();
    act(() => result.current.pages.open(BOARD));
    const drawerRow = focusedButton();
    act(() => result.current.showConversation());
    expect(document.activeElement).toBe(drawerRow);
    expect(focusConversation).toHaveBeenCalledTimes(2);
  });
});
