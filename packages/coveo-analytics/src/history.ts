import type {WebStorage} from './storage';
import {CookieAndLocalStorage, CookieStorage, getAvailableStorage} from './storage';

export const STORE_KEY: string = '__coveo.analytics.history';
export const MAX_NUMBER_OF_HISTORY_ELEMENTS: number = 20;
export const MIN_THRESHOLD_FOR_DUPLICATE_VALUE: number = 1000 * 60;
export const MAX_VALUE_SIZE = 75;

// One queue per storage backend, so every HistoryStore over the same backend (such as the one
// CoveoAnalyticsClient.clear() creates) appends and clears in order, and unrelated backends don't wait
// on each other.
const queues = new WeakMap<object, Promise<void>>();

// Cookie wrappers are created per call but read and write the same cookies, so they share a queue.
const queueKey = (storage: WebStorage): object =>
  storage instanceof CookieStorage || storage instanceof CookieAndLocalStorage
    ? storage.constructor
    : storage;

const serializeHistory = (history: HistoryElement[]) =>
  JSON.stringify(history.slice(0, MAX_NUMBER_OF_HISTORY_ELEMENTS));

export class HistoryStore {
  private store: WebStorage;
  constructor(store?: WebStorage) {
    this.store = store || getAvailableStorage();
  }

  /**
   * Adds an element to the history. Every change to the history (`addElementAsync`, `setHistory`,
   * `clear`) and every `getHistoryAsync` read on the same storage runs in a single queue, in call
   * order, each one after the storage finished the previous one, so overlapping calls don't drop
   * elements and a clear erases every element added before it.
   */
  addElementAsync(elem: HistoryElement): Promise<void> {
    return this.enqueue(() => this.appendElement(elem));
  }

  getHistoryAsync(): Promise<HistoryElement[]> {
    return this.enqueue(async () => {
      const history = await this.getHistoryWithInternalTimeAsync();
      return this.stripEmptyQueries(this.stripInternalTime(history));
    });
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const key = queueKey(this.store);
    const run = (queues.get(key) ?? Promise.resolve()).then(task);
    queues.set(
      key,
      run.then(
        () => {},
        () => {}
      )
    );
    return run;
  }

  /**
   * Applies a change right away, for synchronous readers such as `getMostRecentElement`, then again
   * in the queue once that first call and every earlier queued call have finished, so the stored
   * history always ends up matching the call order, with synchronous and asynchronous storage alike.
   */
  private applyNowAndQueue(change: () => void | Promise<void>) {
    const appliedNow = this.callStorage(change);
    void this.enqueue(async () => {
      await appliedNow;
      await this.callStorage(change);
    });
  }

  // Storage calls can throw or reject, for example when Safari reports localStorage as available
  // but throws when it's used; the history then stays as it was.
  private async callStorage(call: () => void | Promise<void>): Promise<void> {
    try {
      await call();
    } catch (e) {
      /* keep the history as it was */
    }
  }

  private async appendElement(elem: HistoryElement) {
    elem.internalTime = new Date().getTime();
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
      const elements = this.store.getItem(STORE_KEY);
      if (elements && typeof elements === 'string') {
        return JSON.parse(elements) as HistoryElement[];
      } else {
        return [];
      }
    } catch (e) {
      // When using the Storage APIs (localStorage/sessionStorage)
      // Safari says that those APIs are available but throws when making
      // a call to them.
      return [];
    }
  }

  private async getHistoryWithInternalTimeAsync(): Promise<HistoryElement[]> {
    try {
      const elements = await this.store.getItem(STORE_KEY);
      if (elements) {
        return JSON.parse(elements) as HistoryElement[];
      } else {
        return [];
      }
    } catch (e) {
      // When using the Storage APIs (localStorage/sessionStorage)
      // Safari says that those APIs are available but throws when making
      // a call to them.
      return [];
    }
  }

  setHistory(history: HistoryElement[]) {
    const value = serializeHistory(history);
    this.applyNowAndQueue(() => this.store.setItem(STORE_KEY, value));
  }

  clear(): void {
    this.applyNowAndQueue(() => this.store.removeItem(STORE_KEY));
  }

  getMostRecentElement(): HistoryElement | null {
    return this.mostRecentElement(this.getHistoryWithInternalTime());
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
