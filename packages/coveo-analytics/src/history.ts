import type {WebStorage} from './storage';
import {getAvailableStorage} from './storage';

export const STORE_KEY: string = '__coveo.analytics.history';
export const MAX_NUMBER_OF_HISTORY_ELEMENTS: number = 20;
export const MIN_THRESHOLD_FOR_DUPLICATE_VALUE: number = 1000 * 60;
export const MAX_VALUE_SIZE = 75;

// Shared by every HistoryStore, since they all read and write the same STORE_KEY:
// CoveoAnalyticsClient.clear() and Headless use separate instances over the same storage.
let pendingWrite: Promise<void> = Promise.resolve();
let clearCount = 0;

export class HistoryStore {
  private store: WebStorage;
  constructor(store?: WebStorage) {
    this.store = store || getAvailableStorage();
  }

  /**
   * Adds an element to the history. Calls run one after the other, each one reading the history
   * the previous one wrote, so overlapping calls don't drop elements. An element still waiting
   * when `clear()` is called is dropped with the rest of the history.
   */
  addElementAsync(elem: HistoryElement): Promise<void> {
    const clearCountWhenAdded = clearCount;
    const write = pendingWrite.then(() => this.appendElement(elem, clearCountWhenAdded));
    pendingWrite = write.catch(() => {});
    return write;
  }

  async getHistoryAsync(): Promise<HistoryElement[]> {
    await pendingWrite;
    const history = await this.getHistoryWithInternalTimeAsync();
    return this.stripEmptyQueries(this.stripInternalTime(history));
  }

  private async appendElement(elem: HistoryElement, clearCountWhenAdded: number) {
    elem.internalTime = new Date().getTime();
    elem = this.cropQueryElement(this.stripEmptyQuery(elem));
    const storedHistory = await this.getHistoryWithInternalTimeAsync();
    const currentHistory = Array.isArray(storedHistory) ? storedHistory : [];
    if (clearCountWhenAdded === clearCount && this.isValidEntry(elem, currentHistory)) {
      await this.writeHistory([elem].concat(currentHistory));
    }
  }

  private async writeHistory(history: HistoryElement[]) {
    try {
      await this.store.setItem(
        STORE_KEY,
        JSON.stringify(history.slice(0, MAX_NUMBER_OF_HISTORY_ELEMENTS))
      );
    } catch (e) {
      /* refer to this.getHistoryWithInternalTimeAsync() */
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
    try {
      this.store.setItem(
        STORE_KEY,
        JSON.stringify(history.slice(0, MAX_NUMBER_OF_HISTORY_ELEMENTS))
      );
    } catch (e) {
      /* refer to this.getHistoryAsync() */
    }
  }

  clear() {
    clearCount++;
    try {
      this.store.removeItem(STORE_KEY);
    } catch (e) {
      /* refer to this.getHistoryAsync() */
    }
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
