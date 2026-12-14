import {vi} from 'vitest';
import type {Mocked} from 'vitest';
import * as history from './history';
import {MAX_NUMBER_OF_HISTORY_ELEMENTS} from './history';
import type {WebStorage} from './storage';

describe('history', () => {
  let storageMock: Mocked<WebStorage>;
  let historyStore: history.HistoryStore;
  let data: history.HistoryElement;

  beforeEach(() => {
    let storageData: any;
    storageMock = {
      getItem: vi.fn((key) => storageData),
      setItem: vi.fn((key, data) => {
        storageData = data;
      }),
      removeItem: vi.fn(),
    };
    historyStore = new history.HistoryStore(storageMock);
    data = {
      name: 'name',
      value: 'value',
      time: new Date().toISOString(),
    };
  });

  it('should return the same an element after adding it to the history', async () => {
    await historyStore.addElementAsync(data);

    expect(storageMock.setItem).toHaveBeenCalledTimes(1);
    const [setKey, setData] = storageMock.setItem.mock.calls[0];

    expect(setKey).toBe(history.STORE_KEY);
    expect(setData).toMatch(/"value":"value"/);
    expect(setData).toMatch(/"time"/);
    expect(setData).toMatch(/"internalTime"/);
  });

  it('should trim query over > 75 char', async () => {
    data.value = '';
    let newValue = '';
    for (let i = 0; i < 100; i++) {
      newValue += i.toString();
    }
    data.name = 'Query';
    data.value = newValue;

    await historyStore.addElementAsync(data);

    expect(storageMock.setItem).toHaveBeenCalledTimes(1);
    const [setKey, setData] = storageMock.setItem.mock.calls[0];

    expect(setKey).toBe(history.STORE_KEY);
    expect(setData).toMatch(/"value":"01234[0-9]{70}"/);
  });

  it("should not trim elements over 75 char if it's not a query", async () => {
    data.value = '';
    let newValue = '';
    for (let i = 0; i < 100; i++) {
      newValue += i.toString();
    }
    data.name = 'Not A Query';
    data.value = newValue;

    await historyStore.addElementAsync(data);

    expect(storageMock.setItem).toHaveBeenCalledTimes(1);
    const [setKey, setData] = storageMock.setItem.mock.calls[0];

    expect(setKey).toBe(history.STORE_KEY);
    expect(setData).toMatch(/"value":"01234[0-9]{185}"/);
  });

  it('should not keep more then MAX_ELEMENTS', async () => {
    for (let i = 0; i < MAX_NUMBER_OF_HISTORY_ELEMENTS + 5; i++) {
      data.value = i.toString();
      await historyStore.addElementAsync(data);
    }
    const history = await historyStore.getHistoryAsync();
    expect(history.length).toBe(MAX_NUMBER_OF_HISTORY_ELEMENTS);
  });

  it('should be able to remove all internalTime', () => {
    const historyElements: history.HistoryElement[] = [];
    for (let i = 0; i < 5; i++) {
      historyElements.push({
        name: 'name' + i,
        value: 'value' + i,
        time: new Date().toISOString(),
        internalTime: new Date().getTime(),
      });
    }

    for (let elem of historyElements) {
      expect(elem).toHaveProperty('internalTime');
    }

    const stripedHistoryElements = historyStore['stripInternalTime'](historyElements);

    for (let elem of stripedHistoryElements) {
      expect(elem).not.toHaveProperty('internalTime');
    }
  });

  it('should strip empty query values when calling getHistoryAsync', async () => {
    data.name = 'Query';
    data.value = '';
    const historyElements: history.HistoryElement[] = [data];
    historyStore.setHistory(historyElements);

    const history = await historyStore.getHistoryAsync();
    expect(history[0].value).toBeUndefined();
  });

  it('should strip empty query from new element (addElementAsync)', async () => {
    data.name = 'Query';
    data.value = '';
    await historyStore.addElementAsync(data);

    const [_, setData] = storageMock.setItem.mock.calls[0];
    expect(setData).not.toMatch(/"value"/);
  });

  it('should remove item when cleared', () => {
    historyStore.clear();

    expect(storageMock.removeItem).toHaveBeenCalledWith(history.STORE_KEY);
  });

  it('should be able to set the history', () => {
    const historyElements: history.HistoryElement[] = [data];

    historyStore.setHistory(historyElements);

    expect(storageMock.setItem).toHaveBeenCalledWith(
      history.STORE_KEY,
      expect.stringContaining(JSON.stringify(historyElements))
    );
  });

  it('should reject consecutive duplicate values', async () => {
    await historyStore.addElementAsync(data);
    await historyStore.addElementAsync(data);

    expect(storageMock.setItem).toHaveBeenCalledTimes(1);
  });

  it('should accept consecutive values which are not duplicates', async () => {
    await historyStore.addElementAsync(data);
    data.value = 'something else';
    await historyStore.addElementAsync(data);

    expect(storageMock.setItem).toHaveBeenCalledTimes(2);
  });

  it('should keep every element when appends overlap on an async storage', async () => {
    let stored: string | null = null;
    const asyncStorage: WebStorage = {
      getItem: vi.fn(async () => stored),
      setItem: vi.fn(async (_key: string, value: string) => {
        await new Promise((resolve) => setTimeout(resolve, 0));
        stored = value;
      }),
      removeItem: vi.fn(),
    };
    const store = new history.HistoryStore(asyncStorage);

    await Promise.all([
      store.addElementAsync({name: 'Query', value: 'first', time: '1'}),
      store.addElementAsync({name: 'PageView', value: 'second', time: '2'}),
      store.addElementAsync({name: 'Query', value: 'third', time: '3'}),
    ]);

    const elements = await store.getHistoryAsync();
    expect(elements.map((element) => element.value)).toEqual(['third', 'second', 'first']);
  });

  it('should include an append still in progress when reading the history', async () => {
    let stored: string | null = null;
    const asyncStorage: WebStorage = {
      getItem: vi.fn(async () => stored),
      setItem: vi.fn(async (_key: string, value: string) => {
        await new Promise((resolve) => setTimeout(resolve, 0));
        stored = value;
      }),
      removeItem: vi.fn(),
    };
    const store = new history.HistoryStore(asyncStorage);

    void store.addElementAsync({name: 'PageView', value: 'pending', time: '1'});
    const elements = await store.getHistoryAsync();

    expect(elements.map((element) => element.value)).toEqual(['pending']);
  });

  describe('#getMostRecentElementAsync', () => {
    const createSlowStorage = (initial: history.HistoryElement[]): WebStorage => {
      let stored: string | null = JSON.stringify(initial);
      const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
      return {
        getItem: vi.fn(async () => stored),
        setItem: vi.fn(async (_key: string, value: string) => {
          await tick();
          stored = value;
        }),
        removeItem: vi.fn(async () => {
          await tick();
          stored = null;
        }),
      };
    };
    const older: history.HistoryElement = {
      name: 'Query',
      value: 'older',
      time: '0',
      internalTime: 1,
    };

    it('should return the element with the latest internal time', async () => {
      const store = new history.HistoryStore(
        createSlowStorage([older, {name: 'Query', value: 'newer', time: '1', internalTime: 2}])
      );

      expect((await store.getMostRecentElementAsync())?.value).toBe('newer');
    });

    it('should return an element whose append is still pending', async () => {
      const store = new history.HistoryStore(createSlowStorage([older]));

      void store.addElementAsync({name: 'Query', value: 'pending', time: '1'});

      expect((await store.getMostRecentElementAsync())?.value).toBe('pending');
    });

    it('should return null after a clear that is still pending', async () => {
      const store = new history.HistoryStore(createSlowStorage([older]));

      store.clear();

      expect(await store.getMostRecentElementAsync()).toBeNull();
    });

    it('should wait for a pending append and clear made through another HistoryStore', async () => {
      const storage = createSlowStorage([older]);
      const writer = new history.HistoryStore(storage);
      const reader = new history.HistoryStore(storage);

      void writer.addElementAsync({name: 'Query', value: 'pending', time: '1'});
      writer.clear();

      expect(await reader.getMostRecentElementAsync()).toBeNull();
    });

    it('should return null when the stored history is not an array', async () => {
      storageMock.setItem(history.STORE_KEY, '{"foo":"bar"}');

      expect(await historyStore.getMostRecentElementAsync()).toBeNull();
    });
  });

  describe('ordering of history operations', () => {
    type TestStorage = WebStorage & {stored: () => string[] | null};
    const before: history.HistoryElement = {name: 'Query', value: 'before', time: '0'};

    const createSyncStorage = (): TestStorage => {
      let value: string | null = JSON.stringify([before]);
      return {
        getItem: vi.fn(() => value),
        setItem: vi.fn((_key: string, data: string) => {
          value = data;
        }),
        removeItem: vi.fn(() => {
          value = null;
        }),
        stored: () =>
          value === null ? null : JSON.parse(value).map((e: history.HistoryElement) => e.value),
      };
    };

    const createAsyncStorage = (): TestStorage => {
      let value: string | null = JSON.stringify([before]);
      const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
      return {
        getItem: vi.fn(async () => {
          await tick();
          return value;
        }),
        setItem: vi.fn(async (_key: string, data: string) => {
          await tick();
          value = data;
        }),
        removeItem: vi.fn(async () => {
          await tick();
          value = null;
        }),
        stored: () =>
          value === null ? null : JSON.parse(value).map((e: history.HistoryElement) => e.value),
      };
    };

    const added: history.HistoryElement = {name: 'Query', value: 'added', time: '1'};
    const set: history.HistoryElement = {name: 'Query', value: 'set', time: '1'};

    const scenarios: {
      name: string;
      run: (store: history.HistoryStore, storage: TestStorage) => Promise<void>;
      expected: string[] | null;
    }[] = [
      {
        name: 'add then clear',
        run: async (store) => {
          void store.addElementAsync({...added});
          store.clear();
        },
        expected: null,
      },
      {
        name: 'clear then add',
        run: async (store) => {
          store.clear();
          await store.addElementAsync({...added});
        },
        expected: ['added'],
      },
      {
        name: 'set then clear',
        run: async (store) => {
          store.setHistory([set]);
          store.clear();
        },
        expected: null,
      },
      {
        name: 'clear then set',
        run: async (store) => {
          store.clear();
          store.setHistory([set]);
        },
        expected: ['set'],
      },
      {
        name: 'clear then read',
        run: async (store) => {
          store.clear();
        },
        expected: null,
      },
      {
        name: 'add then read',
        run: async (store) => {
          void store.addElementAsync({...added});
        },
        expected: ['added', 'before'],
      },
      {
        name: 'clear while an add is being written',
        run: async (store, storage) => {
          void store.addElementAsync({...added});
          await vi.waitFor(() => expect(storage.setItem).toHaveBeenCalled());
          store.clear();
        },
        expected: null,
      },
    ];

    it('should wait for an asynchronous removal before reading after a clear', async () => {
      let value: string | null = JSON.stringify([before]);
      const slowRemovalStorage: WebStorage = {
        getItem: vi.fn(async () => value),
        setItem: vi.fn(async (_key: string, data: string) => {
          value = data;
        }),
        removeItem: vi.fn(async () => {
          await new Promise((resolve) => setTimeout(resolve, 20));
          value = null;
        }),
      };
      const store = new history.HistoryStore(slowRemovalStorage);

      store.clear();

      expect(await store.getHistoryAsync()).toEqual([]);
      expect(value).toBeNull();
    });

    describe.each([
      {kind: 'synchronous', createStorage: createSyncStorage},
      {kind: 'asynchronous', createStorage: createAsyncStorage},
    ])('with $kind storage', ({createStorage}) => {
      it.each(scenarios)('$name', async ({run, expected}) => {
        const storage = createStorage();
        const store = new history.HistoryStore(storage);

        await run(store, storage);
        const read = await store.getHistoryAsync();

        expect(read.map((element) => element.value)).toEqual(expected ?? []);
        expect(storage.stored()).toEqual(expected);
      });

      it.each([
        {
          name: 'set',
          change: (store: history.HistoryStore) => store.setHistory([set]),
          stored: ['set'],
        },
        {name: 'clear', change: (store: history.HistoryStore) => store.clear(), stored: null},
      ])(
        'should read the history from before a $name called after the read',
        async ({change, stored}) => {
          const storage = createStorage();
          const store = new history.HistoryStore(storage);
          void store.addElementAsync({...added});

          const read = store.getHistoryAsync();
          change(store);

          expect((await read).map((element) => element.value)).toEqual(['added', 'before']);
          expect(await store.getHistoryAsync()).toHaveLength(stored ? 1 : 0);
          expect(storage.stored()).toEqual(stored);
        }
      );

      it('should keep every element added through separate adapters over the same storage', async () => {
        const storage = createStorage();
        const otherAdapter: WebStorage = {
          getItem: (key) => storage.getItem(key),
          setItem: (key, data) => storage.setItem(key, data),
          removeItem: (key) => storage.removeItem(key),
        };

        await Promise.all([
          new history.HistoryStore(storage).addElementAsync({
            name: 'Query',
            value: 'first',
            time: '1',
          }),
          new history.HistoryStore(otherAdapter).addElementAsync({
            name: 'Query',
            value: 'second',
            time: '2',
          }),
        ]);

        expect(storage.stored()).toEqual(['second', 'first', 'before']);
      });

      it('should time an element when it is added, not when its turn in the queue comes', async () => {
        vi.useFakeTimers({toFake: ['Date']});
        try {
          vi.setSystemTime(1000);
          const storage = createStorage();
          const store = new history.HistoryStore(storage);
          const element = {...added};
          const read = store.getHistoryAsync();
          const append = store.addElementAsync(element);
          vi.setSystemTime(999_999);
          await Promise.all([read, append]);

          const written = vi.mocked(storage.setItem).mock.lastCall?.[1] ?? '[]';
          expect(JSON.parse(written)[0]).toMatchObject({value: 'added', internalTime: 1000});
          expect(element).toEqual(added);
        } finally {
          vi.useRealTimers();
        }
      });

      it('should erase an element queued before a clear from another store over the same storage', async () => {
        const storage = createStorage();
        const store = new history.HistoryStore(storage);

        void store.addElementAsync({...added});
        new history.HistoryStore(storage).clear();

        expect(await store.getHistoryAsync()).toEqual([]);
        expect(storage.stored()).toBeNull();
      });

      it('should not drop an element added to an unrelated storage', async () => {
        const storage = createStorage();
        const store = new history.HistoryStore(storage);

        void store.addElementAsync({...added});
        new history.HistoryStore(createStorage()).clear();

        expect((await store.getHistoryAsync()).map((element) => element.value)).toEqual([
          'added',
          'before',
        ]);
      });
    });
  });

  it.each(['null', '{"foo":"bar"}'])(
    'should replace a stored history that is not an array (%s) when adding an element',
    async (storedValue) => {
      storageMock.setItem(history.STORE_KEY, storedValue);

      await historyStore.addElementAsync(data);

      const localHistory = await historyStore.getHistoryAsync();
      expect(localHistory).toStrictEqual([{name: data.name, value: data.value, time: data.time}]);
    }
  );

  it('should not throw when the content of localStorage is not an array', async () => {
    storageMock.setItem(history.STORE_KEY, '{"foo":"bar"}');
    let ex: any;
    try {
      const mostRecentElement = await historyStore.getMostRecentElementAsync();
      expect(mostRecentElement).toBeNull();
      const localHistory = await historyStore.getHistoryAsync();
      expect(localHistory).toStrictEqual([]);
    } catch (err) {
      ex = err;
    }
    expect(ex).toBeUndefined();
  });
});
