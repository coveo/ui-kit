import type {WebStorage} from './storage';
import {getAvailableStorage} from './storage';

export const STORE_KEY: string = '__coveo.analytics.history';
export const MAX_NUMBER_OF_HISTORY_ELEMENTS: number = 20;
export const MIN_THRESHOLD_FOR_DUPLICATE_VALUE: number = 1000 * 60;
export const MAX_VALUE_SIZE = 75;

// Every history operation, whatever HistoryStore or storage adapter it comes from (such as the store
// CoveoAnalyticsClient.clear() creates), runs in this one queue, in call order.
let queue: Promise<unknown> = Promise.resolve();
let queuedOperations = 0;

// Storage calls can throw: Safari reports localStorage as available but throws when it's used.
const parseHistory = (elements: unknown): HistoryElement[] =>
  elements && typeof elements === 'string' ? (JSON.parse(elements) as HistoryElement[]) : [];

const enqueue = <T>(operation: () => Promise<T>): Promise<T> => {
  queuedOperations++;
  const run = queue.then(operation).finally(() => queuedOperations--);
  queue = run.catch(() => {});
  return run;
};

const serializeHistory = (history: HistoryElement[]) =>
  JSON.stringify(history.slice(0, MAX_NUMBER_OF_HISTORY_ELEMENTS));

export class HistoryStore {
  private store: WebStorage;
  constructor(store?: WebStorage) {
    this.store = store || getAvailableStorage();
  }

  /**
   * Adds an element to the history. Every history operation (`addElementAsync`, `setHistory`,
   * `clear` and `getHistoryAsync`) runs in call order, each one after the storage finished the
   * previous one, so overlapping calls don't drop elements, a clear erases every element added
   * before it, and a read returns the history as it is at its turn.
   */
  addElementAsync(elem: HistoryElement): Promise<void> {
    const timedElement = {...elem, internalTime: new Date().getTime()};
    return enqueue(() => this.appendElement(timedElement));
  }

  getHistoryAsync(): Promise<HistoryElement[]> {
    return enqueue(async () =>
      this.stripEmptyQueries(this.stripInternalTime(await this.getHistoryWithInternalTimeAsync()))
    );
  }

  /**
   * Runs a change right away when no other history operation is waiting, which keeps
   * `setHistory()` and `clear()` synchronous for synchronous storage; otherwise, runs it at its
   * turn in the queue. Later operations wait for it either way.
   */
  private change(call: () => void | Promise<void>) {
    if (queuedOperations) {
      void enqueue(() => this.callStorage(call));
    } else {
      const done = this.callStorage(call);
      void enqueue(() => done);
    }
  }

  private async callStorage(call: () => void | Promise<void>): Promise<void> {
    try {
      await call();
    } catch (e) {
      /* keep the history as it was */
    }
  }

  private async appendElement(elem: HistoryElement) {
    elem = this.cropQueryElement(this.stripEmptyQuery(elem));
    const storedHistory = await this.getHistoryWithInternalTimeAsync();
    const currentHistory = Array.isArray(storedHistory) ? storedHistory : [];
    if (this.isValidEntry(elem, currentHistory)) {
      const value = serializeHistory([elem].concat(currentHistory));
      await this.callStorage(() => this.store.setItem(STORE_KEY, value));
    }
  }

  private getHistoryWithInternalTime(): HistoryElement[] {
    try {
      return parseHistory(this.store.getItem(STORE_KEY));
    } catch (e) {
      return [];
    }
  }

  private async getHistoryWithInternalTimeAsync(): Promise<HistoryElement[]> {
    try {
      return parseHistory(await this.store.getItem(STORE_KEY));
    } catch (e) {
      return [];
    }
  }

  setHistory(history: HistoryElement[]) {
    const value = serializeHistory(history);
    this.change(() => this.store.setItem(STORE_KEY, value));
  }

  clear(): void {
    this.change(() => this.store.removeItem(STORE_KEY));
  }

  /**
   * Reads the most recent element synchronously, without waiting for pending history operations,
   * so it can miss an element being added or return one that a pending `clear()` erases.
   *
   * @deprecated Use `getMostRecentElementAsync()` instead.
   */
  getMostRecentElement(): HistoryElement | null {
    return this.mostRecentElement(this.getHistoryWithInternalTime());
  }

  /**
   * Returns the most recent element of the history, or `null` when it's empty, at its turn among
   * the other history operations, so it sees every element added and every `clear()` called
   * before it, from any `HistoryStore`.
   */
  getMostRecentElementAsync(): Promise<HistoryElement | null> {
    return enqueue(
      async () => this.mostRecentElement(await this.getHistoryWithInternalTimeAsync()) ?? null
    );
  }

  private mostRecentElement(currentHistory: HistoryElement[]): HistoryElement | null {
    if (Array.isArray(currentHistory)) {
      const sorted = [...currentHistory].sort((first: HistoryElement, second: HistoryElement) => {
        // Internal time might not be set for all history element (on upgrade).
        // Ensure to return the most recent element for which we have a value for internalTime.
        return (second.internalTime || 0) - (first.internalTime || 0);
      });
      return sorted[0];
    }
    return null;
  }

  private cropQueryElement(part: HistoryElement) {
    if (part.name && part.value && part.name.toLowerCase() === 'query') {
      part.value = part.value.slice(0, MAX_VALUE_SIZE);
    }

    return part;
  }

  private isValidEntry(elem: HistoryElement, currentHistory: HistoryElement[]): boolean {
    const lastEntry = this.mostRecentElement(currentHistory);

    if (lastEntry && lastEntry.value == elem.value) {
      return (
        (elem.internalTime || 0) - (lastEntry.internalTime || 0) > MIN_THRESHOLD_FOR_DUPLICATE_VALUE
      );
    }
    return true;
  }

  private stripInternalTime(history: HistoryElement[]): HistoryElement[] {
    if (Array.isArray(history)) {
      return history.map((part) => {
        const {name, time, value} = part;
        return {name, time, value};
      });
    }
    return [];
  }

  private stripEmptyQuery(part: HistoryElement) {
    const {name, time, value} = part;
    if (
      name &&
      typeof value === 'string' &&
      name.toLowerCase() === 'query' &&
      value.trim() === ''
    ) {
      return {name, time};
    }

    return part;
  }

  private stripEmptyQueries(history: HistoryElement[]): HistoryElement[] {
    return history.map((part) => this.stripEmptyQuery(part));
  }
}

export interface HistoryElement {
  name: string;
  value?: string;
  time: string;
  internalTime?: number;
}

export interface HistoryViewElement extends HistoryElement {
  title?: string;
}

export default HistoryStore;
