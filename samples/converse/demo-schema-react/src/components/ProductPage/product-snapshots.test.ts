import {describe, expect, it} from 'vitest';
import {memoryStorage} from '../../test/memory-storage.js';
import {createProductSnapshots} from './product-snapshots.js';

const BOARD = {productId: 'board', name: 'Surfboard', price: 350};
const WAX = {productId: 'wax', name: 'Wax', price: 5};

describe('createProductSnapshots', () => {
  it('finds a kept product, in another page on the same storage too', () => {
    const storage = memoryStorage();
    createProductSnapshots({storage: () => storage}).keep(BOARD);

    const otherPage = createProductSnapshots({storage: () => storage});

    expect(otherPage.find('board')).toEqual(BOARD);
    expect(otherPage.find('wax')).toBeUndefined();
  });

  it('keeps the latest of a product, and drops the oldest products past the cap', () => {
    const storage = memoryStorage();
    const snapshots = createProductSnapshots({storage: () => storage, max: 2});

    snapshots.keep(BOARD);
    snapshots.keep(WAX);
    snapshots.keep({...BOARD, price: 300});
    snapshots.keep({productId: 'leash'});

    expect(snapshots.find('board')).toEqual({...BOARD, price: 300});
    expect(snapshots.find('leash')).toEqual({productId: 'leash'});
    expect(snapshots.find('wax')).toBeUndefined();
  });

  it('keeps what an earlier link showed of a product that a later link leaves out, as a cart line its brand', () => {
    const snapshots = createProductSnapshots({storage: () => memoryStorage()});

    snapshots.keep({...BOARD, brand: 'Wavecraft', description: 'Light.'});
    snapshots.keep({productId: 'board', name: 'Surfboard', price: 320});

    expect(snapshots.find('board')).toEqual({
      ...BOARD,
      brand: 'Wavecraft',
      description: 'Light.',
      price: 320,
    });
  });

  it('drops what a later link shows the product no longer has', () => {
    const snapshots = createProductSnapshots({storage: () => memoryStorage()});

    snapshots.keep({...BOARD, price: 300, originalPrice: 350});
    snapshots.keep({...BOARD, price: 350, originalPrice: undefined});

    expect(snapshots.find('board')).toEqual({...BOARD, price: 350});
  });

  it('keeps the products of each scope apart', () => {
    const storage = memoryStorage();
    createProductSnapshots({scope: 'org-a', storage: () => storage}).keep(BOARD);

    expect(createProductSnapshots({scope: 'org-b', storage: () => storage}).find('board')).toBe(
      undefined
    );
    expect(createProductSnapshots({scope: 'org-a', storage: () => storage}).find('board')).toEqual(
      BOARD
    );
  });

  it("keeps the page's products in memory when storage is unavailable or full", () => {
    const unavailable = createProductSnapshots({
      storage: () => {
        throw new DOMException('Denied', 'SecurityError');
      },
    });
    const full = createProductSnapshots({storage: () => memoryStorage(0)});

    unavailable.keep(BOARD);
    full.keep(WAX);

    expect(unavailable.find('board')).toEqual(BOARD);
    expect(full.find('wax')).toEqual(WAX);
  });

  it('reads the products kept in memory, over those storage still holds, once storage is full', () => {
    const storage = memoryStorage(JSON.stringify([WAX, BOARD]).length);
    const snapshots = createProductSnapshots({storage: () => storage});
    snapshots.keep(BOARD);
    snapshots.keep(WAX);

    snapshots.keep({...BOARD, name: 'Surfboard Pro'});
    snapshots.keep({productId: 'leash'});
    snapshots.keep({productId: 'fin'});

    expect(snapshots.find('board')).toEqual({...BOARD, name: 'Surfboard Pro'});
    expect(snapshots.find('leash')).toEqual({productId: 'leash'});
    expect(snapshots.find('wax')).toEqual(WAX);
  });

  it('ignores what it cannot read as products', () => {
    const storage = memoryStorage();
    storage.setItem('demo-opened-products', '[{"productId":"board"},{"name":"No id"},null]');
    storage.setItem('broken:demo-opened-products', '{not json');

    expect(createProductSnapshots({storage: () => storage}).find('board')).toEqual({
      productId: 'board',
    });
    expect(
      createProductSnapshots({scope: 'broken', storage: () => storage}).find('board')
    ).toBeUndefined();
  });
});
