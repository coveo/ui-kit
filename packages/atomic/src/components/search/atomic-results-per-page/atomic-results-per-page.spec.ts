import {buildResultsPerPage, buildSearchStatus} from '@coveo/headless';
import {html} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture.js';
import {buildFakeSearchEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/search/engine';
import {buildFakeResultsPerPage} from '@/vitest-utils/testing-helpers/fixtures/headless/search/results-per-page-controller';
import {buildFakeSearchStatus} from '@/vitest-utils/testing-helpers/fixtures/headless/search/search-status-controller';
import type {AtomicResultsPerPage} from './atomic-results-per-page';
import './atomic-results-per-page';

vi.mock('@coveo/headless', {spy: true});
vi.mock('@/src/mixins/bindings-mixin', () => ({
  InitializeBindingsMixin: vi.fn().mockImplementation((superClass) => {
    return class extends superClass {
      // oxlint-disable-next-line no-useless-constructor -- <mocking the mixin for testing>
      constructor(...args: unknown[]) {
        super(...args);
      }
    };
  }),
}));

describe('atomic-results-per-page', () => {
  const mockedEngine = buildFakeSearchEngine();
  beforeEach(async () => {
    console.error = vi.fn();
  });

  const renderResultsPerPage = async ({
    props = {},
  }: {
    props?: {
      choicesDisplayed?: string;
      initialChoice?: number;
    };
  } = {}) => {
    vi.mocked(buildSearchStatus).mockReturnValue(buildFakeSearchStatus());
    vi.mocked(buildResultsPerPage).mockReturnValue(
      buildFakeResultsPerPage({
        numberOfResults: props.initialChoice ?? 10,
      })
    );

    const {element} = await renderInAtomicSearchInterface<AtomicResultsPerPage>({
      template: html`<atomic-results-per-page
        choices-displayed=${ifDefined(props.choicesDisplayed)}
        initial-choice=${ifDefined(props.initialChoice)}
      ></atomic-results-per-page>`,
      selector: 'atomic-results-per-page',
      bindings: (bindings) => {
        bindings.engine = mockedEngine;
        return bindings;
      },
    });

    return {
      element,
      get buttons() {
        return Array.from(element.shadowRoot?.querySelectorAll('button') ?? []);
      },
      parts: (element: AtomicResultsPerPage) => {
        const qs = (part: string) => element?.shadowRoot?.querySelector(`[part="${part}"]`);
        return {
          buttons: qs('buttons'),
        };
      },
    };
  };

  it('should render the buttons container as a labelled group', async () => {
    const {element, parts} = await renderResultsPerPage({});

    expect(parts(element).buttons).toBeDefined();
    expect(parts(element).buttons?.getAttribute('role')).toBe('group');
    expect(parts(element).buttons?.getAttribute('aria-label')).toBe('Results per page');
  });

  it('should not render radio inputs or a fieldset', async () => {
    const {element} = await renderResultsPerPage();

    expect(element.shadowRoot?.querySelector('input')).toBeNull();
    expect(element.shadowRoot?.querySelector('fieldset')).toBeNull();
  });

  it('should render default choices as buttons', async () => {
    const {buttons} = await renderResultsPerPage();

    expect(buttons).toHaveLength(4);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['10', '25', '50', '100']);
  });

  it('should build search status controller', async () => {
    const {element} = await renderResultsPerPage();

    expect(buildSearchStatus).toHaveBeenCalledWith(element.bindings.engine);
    expect(element.searchStatus).toBeDefined();
  });

  it('should build results per page controller', async () => {
    const {element} = await renderResultsPerPage();

    expect(buildResultsPerPage).toHaveBeenCalledWith(element.bindings.engine, {
      initialState: {numberOfResults: 10},
    });
    expect(element.resultPerPage).toBeDefined();
  });

  it('should render custom choices as buttons with correct text', async () => {
    const choicesDisplayed = '5,15,30';
    const initialChoice = 5;
    const {buttons} = await renderResultsPerPage({
      props: {
        choicesDisplayed,
        initialChoice,
      },
    });

    expect(buttons).toHaveLength(3);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['5', '15', '30']);
  });

  it('should set aria-current="true" on the initial choice only', async () => {
    const {buttons} = await renderResultsPerPage({
      props: {
        choicesDisplayed: '10,25,50',
        initialChoice: 25,
      },
    });

    expect(buttons.map((button) => button.getAttribute('aria-current'))).toEqual([
      'false',
      'true',
      'false',
    ]);
  });

  it('should render buttons with correct part attributes', async () => {
    const {buttons} = await renderResultsPerPage({
      props: {
        choicesDisplayed: '10,25',
        initialChoice: 25,
      },
    });

    expect(buttons[0].getAttribute('part')).toBe('button');
    expect(buttons[1].getAttribute('part')).toBe('button active-button');
  });

  describe('when search has error', () => {
    it('should not render when search status has error', async () => {
      const {element} = await renderResultsPerPage();

      // Update the bound state to simulate error condition
      // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- test mock assignment
      (element as any).searchStatusState = {
        hasError: true,
        hasResults: false,
        isLoading: false,
        firstSearchExecuted: true,
      };
      element.isAppLoaded = true;

      // Trigger re-render
      element.requestUpdate();
      await element.updateComplete;

      expect(element.shadowRoot?.textContent?.trim()).toBe('');
    });
  });

  describe('when no results available', () => {
    it('should not render when search has no results', async () => {
      const {element} = await renderResultsPerPage();

      // Update the bound state to simulate no results condition
      // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- test mock assignment
      (element as any).searchStatusState = {
        hasError: false,
        hasResults: false,
        isLoading: false,
        firstSearchExecuted: true,
      };
      element.isAppLoaded = true;

      // Trigger re-render
      element.requestUpdate();
      await element.updateComplete;

      expect(element.shadowRoot?.textContent?.trim()).toBe('');
    });
  });
});
