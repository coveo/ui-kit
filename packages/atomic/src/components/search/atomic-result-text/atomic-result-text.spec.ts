import type {SearchEngine} from '@coveo/headless';
import {buildFakeSearchEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/search/engine';
import type {Result} from '@coveo/headless';
import type {i18n} from 'i18next';
import {html} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {renderInAtomicResult} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-result-fixture';
import {buildFakeResult} from '@/vitest-utils/testing-helpers/fixtures/headless/search/result';
import {createTestI18n} from '@/vitest-utils/testing-helpers/i18n-utils';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';
import {AtomicResultText} from './atomic-result-text';
import './atomic-result-text';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-result-text', () => {
  let i18n: i18n;
  let mockResult: Result;

  const locators = {
    getText: (element: AtomicResultText) => element?.shadowRoot?.querySelector('atomic-text'),
    getHighlights: (element: AtomicResultText) =>
      element?.shadowRoot?.querySelectorAll('b[part="highlight"]') ?? [],
  };

  const assertTextContent = (text: Element | null, expectedContent: string) => {
    expect(text).toBeDefined();
    expect(text?.shadowRoot).toBeDefined();
    expect(text?.shadowRoot?.textContent).toBeDefined();
    expect(text?.shadowRoot?.textContent).toContain(expectedContent);
  };

  beforeEach(async () => {
    console.error = vi.fn();

    i18n = await createTestI18n();
    i18n.addResourceBundle(
      'en',
      'translation',
      {
        'no-field-value': 'No value for field',
        'default-text': 'Default text content',
      },
      true
    );

    mockResult = buildFakeResult({
      title: 'Test Result Name',
      raw: {
        author: 'Test Author',
        custom_field: 'Custom Field Value',
        empty_field: '',
        null_field: null,
        urihash: '',
      },
    });
  });

  const renderComponent = async (
    options: {
      field?: string;
      default?: string;
      disableHighlight?: boolean;
      result?: Result | null;
      engine?: SearchEngine;
    } = {}
  ) => {
    const resultToUse = 'result' in options ? options.result : mockResult;
    const {element, atomicInterface} = await renderInAtomicResult<AtomicResultText>({
      template: html`<atomic-result-text
        field=${ifDefined(options.field)}
        default=${ifDefined(options.default)}
        ?no-highlight=${options.disableHighlight ?? false}
      ></atomic-result-text>`,
      selector: 'atomic-result-text',
      result: resultToUse === null ? undefined : resultToUse,
      bindings: (bindings) => {
        if (options.engine) {
          bindings.engine = options.engine;
        }
        bindings.i18n = i18n;
        bindings.store = {
          ...bindings.store,
          onChange: vi.fn(),
          state: {
            ...bindings.store?.state,
            loadingFlags: [],
          },
        };
        return bindings;
      },
    });

    await atomicInterface.updateComplete;
    await element?.updateComplete;

    return element;
  };

  it('should be defined', () => {
    const el = document.createElement('atomic-result-text');
    expect(el).toBeInstanceOf(AtomicResultText);
  });

  it('should set error when #field is empty', async () => {
    const element = await renderComponent({field: 'author'});

    expect(element.error).toBeUndefined();

    element.field = '';
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toMatch(/field/i);
  });

  it('should set error when valid #field is updated to an empty value', async () => {
    const element = await renderComponent({field: 'author'});

    expect(element.error).toBeUndefined();

    element.field = '';
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toMatch(/field/i);
  });

  it.each<{
    prop: 'disableHighlight';
    invalidValue: string;
  }>([
    {
      prop: 'disableHighlight',
      invalidValue: 'not-a-boolean',
    },
  ])('should set error when #$prop is invalid', async ({prop, invalidValue}) => {
    const element = await renderComponent({field: 'author'});

    expect(element.error).toBeUndefined();

    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
    (element as any)[prop] = invalidValue;
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toMatch(new RegExp(prop, 'i'));
  });

  it.each<{
    prop: 'disableHighlight';
    validValue: boolean;
    invalidValue: string;
  }>([
    {
      prop: 'disableHighlight',
      validValue: false,
      invalidValue: 'not-a-boolean',
    },
  ])(
    'should set error when valid #$prop is updated to an invalid value',
    async ({prop, validValue, invalidValue}) => {
      const element = await renderComponent({
        field: 'author',
        [prop]: validValue,
      });

      expect(element.error).toBeUndefined();

      // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
      (element as any)[prop] = invalidValue;
      await element.updateComplete;

      expect(element.error).toBeDefined();
      expect(element.error.message).toMatch(new RegExp(prop, 'i'));
    }
  );

  it('should render nothing when default props are used', async () => {
    const element = await renderComponent();
    const text = locators.getText(element);
    expect(element).toBeDefined();
    expect(text).toBeNull();
    expect(element.shadowRoot?.textContent?.trim()).toBe('');
  });

  describe('when field has no value', () => {
    it.each([
      {field: 'empty_field', description: '#field is empty string'},
      {field: 'null_field', description: '#field is null'},
      {field: 'nonexistent_field', description: '#field does not exist'},
    ])('should render default value when $description', async ({field}) => {
      const element = await renderComponent({
        field,
        default: 'default-text',
      });

      const text = locators.getText(element);
      assertTextContent(text, 'Default text content');
    });

    it('should render nothing when no #default is provided', async () => {
      const element = await renderComponent({
        field: 'nonexistent_field',
        default: '',
      });

      const text = locators.getText(element);

      expect(text).toBeNull();
      expect(element).toBeDefined();
      expect(element.shadowRoot?.textContent?.trim()).toBe('');
    });
  });

  describe('when result is not available', () => {
    it.each([
      {result: null, description: '#result is null'},
      {result: undefined, description: '#result is undefined'},
    ])('should render nothing when $description', async ({result}) => {
      const element = await renderComponent({
        field: 'author',
        result: result as unknown as Result,
      });

      expect(locators.getText(element)).toBeNull();
      expect(element.shadowRoot?.textContent?.trim()).toBe('');
    });
  });

  describe('when #disableHighlight is false', () => {
    it.each([
      {
        field: 'title',
        value: 'Test Result Name',
        highlightKey: 'titleHighlights',
      },
      {
        field: 'excerpt',
        value: 'This is an excerpt with highlights',
        highlightKey: 'excerptHighlights',
      },
      {
        field: 'firstSentences',
        value: 'This is the first sentence.',
        highlightKey: 'firstSentencesHighlights',
      },
      {
        field: 'printableUri',
        value: 'https://example.com/test',
        highlightKey: 'printableUriHighlights',
      },
    ])(
      'should render highlights for #$field field with highlight keywords',
      async ({field, value, highlightKey}) => {
        const resultWithHighlights = buildFakeResult({
          [field === 'printableUri' ? 'printableUri' : field]: value,
          [highlightKey]: [
            {
              offset: 5,
              length: 6,
            },
          ],
        });

        const element = await renderComponent({
          field,
          result: resultWithHighlights,
        });

        const text = locators.getText(element);
        expect(text).toBeNull();
        expect(locators.getHighlights(element)).toHaveLength(1);
        expect(locators.getHighlights(element)[0].textContent).toBe(value.slice(5, 11));
      }
    );

    it('should render highlights for #summary field with highlight keywords', async () => {
      const resultWithHighlights = buildFakeResult({
        raw: {
          summary: 'This is a summary of the result',
        },
        summaryHighlights: [
          {
            offset: 10,
            length: 7,
          },
        ],
      });

      const element = await renderComponent({
        field: 'summary',
        result: resultWithHighlights,
      });

      const text = locators.getText(element);
      expect(text).toBeNull();
      expect(locators.getHighlights(element)).toHaveLength(1);
      expect(locators.getHighlights(element)[0].textContent).toBe('summary');
    });

    it('should render plain text when #field is not supported for highlighting', async () => {
      const element = await renderComponent({
        field: 'author',
      });

      const text = locators.getText(element);
      assertTextContent(text, 'Test Author');
    });

    it.each([
      {
        description: 'no highlight keywords are available',
        highlights: [],
      },
      {
        description: 'highlight keywords are null',
        highlights: null as unknown as [],
      },
    ])('should render plain text when $description', async ({highlights}) => {
      const resultWithoutHighlights = buildFakeResult({
        title: 'Test Result Name',
        titleHighlights: highlights,
      });

      const element = await renderComponent({
        field: 'title',
        result: resultWithoutHighlights,
      });

      const text = locators.getText(element);
      assertTextContent(text, 'Test Result Name');
    });
  });

  describe('when #disableHighlight is true', () => {
    it.each([
      {
        field: 'title',
        value: 'Test Result Name',
        highlightKey: 'titleHighlights',
      },
      {
        field: 'excerpt',
        value: 'This is an excerpt with highlights',
        highlightKey: 'excerptHighlights',
      },
    ])('should render plain text for #$field field', async ({field, value, highlightKey}) => {
      const resultWithHighlights = buildFakeResult({
        [field]: value,
        [highlightKey]: [
          {
            offset: 5,
            length: 6,
          },
        ],
      });

      const element = await renderComponent({
        field,
        disableHighlight: true,
        result: resultWithHighlights,
      });

      const text = locators.getText(element);
      assertTextContent(text, value);
    });
  });

  describe('in the shadow DOM', () => {
    it('should render the value in its shadow root, not in the light DOM', async () => {
      const element = await renderComponent({field: 'author'});

      expect(element.shadowRoot).not.toBeNull();
      expect(element.querySelector('atomic-text')).toBeNull();
      assertTextContent(locators.getText(element), 'Test Author');
    });

    it('should export the highlight part', async () => {
      const element = await renderComponent({field: 'author'});

      expect(element.getAttribute('exportparts')).toBe('highlight');
    });

    it('should let the item style the highlight part', async () => {
      addPageStyle('atomic-result::part(highlight) { color: rgb(255, 0, 0); }');
      const element = await renderComponent({
        field: 'title',
        result: buildFakeResult({
          title: 'Test Result Name',
          titleHighlights: [{offset: 5, length: 6}],
        }),
      });

      const [highlight] = locators.getHighlights(element);
      expect(getComputedStyle(highlight).color).toBe('rgb(255, 0, 0)');
    });

    it('should stay inline and inherit the font of its parent', async () => {
      const element = await renderComponent({field: 'author'});
      ((element.getRootNode() as ShadowRoot).host as HTMLElement).style.fontSize = '27px';

      expect(getComputedStyle(element).display).toBe('inline');
      expect(getComputedStyle(element).fontSize).toBe('27px');
    });
  });
});
