import {act, renderHook} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {memoryStorage} from '../../test/memory-storage.js';
import {useProductRoute} from './product-route.js';
import {createProductSnapshots} from './product-snapshots.js';

const BOARD = {productId: 'board', name: 'Surfboard'};

function renderRoute() {
  const snapshots = createProductSnapshots({storage: () => memoryStorage()});
  return {snapshots, ...renderHook(() => useProductRoute(snapshots))};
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
});
