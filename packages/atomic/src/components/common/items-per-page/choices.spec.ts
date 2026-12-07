import {html} from 'lit';
import {userEvent} from 'storybook/test';
import {describe, expect, it, vi} from 'vitest';
import {renderFunctionFixture} from '@/vitest-utils/testing-helpers/fixture';
import {renderChoices} from './choices';

describe('#renderChoices', () => {
  const renderComponent = async (overrides = {}) => {
    const element = await renderFunctionFixture(
      html`${renderChoices({
        props: {
          label: 'Items per page',
          pageSize: 10,
          choices: [5, 10, 25, 50],
          lang: 'en',
          scrollToTopEvent: () => ({}),
          setItemSize: () => {},
          focusOnFirstResultAfterNextSearch: () => Promise.resolve(),
          focusOnNextNewResult: () => {},
          ...overrides,
        },
      })}`
    );

    const buttons = Array.from(element.querySelectorAll('button'));
    return {
      container: element.querySelector('div[part="buttons"]'),
      buttons,
      getButtonByText: (text: string) =>
        buttons.find((button) => button.textContent?.trim() === text),
    };
  };

  it('should render a container with part "buttons"', async () => {
    const {container} = await renderComponent();

    expect(container).toHaveAttribute('part', 'buttons');
  });

  it('should render a group with the correct aria-label', async () => {
    const {container} = await renderComponent({
      label: 'Custom label',
    });

    expect(container).toHaveAttribute('role', 'group');
    expect(container).toHaveAttribute('aria-label', 'Custom label');
  });

  it('should not render any radio input', async () => {
    const {container} = await renderComponent();

    expect(container?.querySelector('input')).toBeNull();
  });

  it('should render one button per choice', async () => {
    const {buttons} = await renderComponent({
      choices: [10, 20, 30],
    });

    expect(buttons).toHaveLength(3);
  });

  it('should render buttons of type "button"', async () => {
    const {buttons} = await renderComponent();

    buttons.forEach((button) => {
      expect(button).toHaveAttribute('type', 'button');
    });
  });

  it('should render each choice as the button text', async () => {
    const {getButtonByText} = await renderComponent({
      choices: [5, 10, 25],
    });

    expect(getButtonByText('5')).toBeInTheDocument();
    expect(getButtonByText('10')).toBeInTheDocument();
    expect(getButtonByText('25')).toBeInTheDocument();
  });

  it('should set aria-current="true" on the current choice only', async () => {
    const {getButtonByText} = await renderComponent({
      pageSize: 25,
      choices: [5, 10, 25, 50],
    });

    expect(getButtonByText('25')).toHaveAttribute('aria-current', 'true');
    expect(getButtonByText('10')).toHaveAttribute('aria-current', 'false');
    expect(getButtonByText('50')).toHaveAttribute('aria-current', 'false');
  });

  it('should render active button with correct part attribute', async () => {
    const {getButtonByText} = await renderComponent({
      pageSize: 10,
      choices: [5, 10, 25],
    });

    expect(getButtonByText('10')).toHaveAttribute('part', 'button active-button');
  });

  it('should render non-active buttons with correct part attribute', async () => {
    const {getButtonByText} = await renderComponent({
      pageSize: 10,
      choices: [5, 10, 25],
    });

    expect(getButtonByText('5')).toHaveAttribute('part', 'button');
  });

  it('should call setItemSize when a button is clicked', async () => {
    const setItemSize = vi.fn();
    const {getButtonByText} = await renderComponent({
      setItemSize,
      choices: [5, 10, 25],
    });

    await userEvent.click(getButtonByText('25')!);

    expect(setItemSize).toHaveBeenCalledWith(25);
  });

  it('should call setItemSize when a button is activated with the keyboard', async () => {
    const setItemSize = vi.fn();
    const {getButtonByText} = await renderComponent({
      setItemSize,
      choices: [5, 10, 25],
    });

    getButtonByText('25')!.focus();
    await userEvent.keyboard('{Enter}');

    expect(setItemSize).toHaveBeenCalledWith(25);
  });

  it('should not call setItemSize when a button only receives focus', async () => {
    const setItemSize = vi.fn();
    const {getButtonByText} = await renderComponent({
      setItemSize,
      choices: [5, 10, 25],
    });

    getButtonByText('25')!.focus();

    expect(setItemSize).not.toHaveBeenCalled();
  });

  it('should call focusOnFirstResultAfterNextSearch and scrollToTopEvent when selecting smaller page size', async () => {
    const scrollToTopEvent = vi.fn();
    const focusOnFirstResultAfterNextSearch = vi.fn().mockResolvedValue(undefined);

    const {getButtonByText} = await renderComponent({
      pageSize: 25,
      choices: [5, 10, 25, 50],
      scrollToTopEvent,
      focusOnFirstResultAfterNextSearch,
    });

    await userEvent.click(getButtonByText('5')!);

    expect(focusOnFirstResultAfterNextSearch).toHaveBeenCalled();
    expect(scrollToTopEvent).toHaveBeenCalled();
  });

  it('should call focusOnNextNewResult when selecting larger page size', async () => {
    const focusOnNextNewResult = vi.fn();

    const {getButtonByText} = await renderComponent({
      pageSize: 10,
      choices: [5, 10, 25, 50],
      focusOnNextNewResult,
    });

    await userEvent.click(getButtonByText('50')!);

    expect(focusOnNextNewResult).toHaveBeenCalled();
  });

  it('should do nothing when the current choice is clicked', async () => {
    const focusOnFirstResultAfterNextSearch = vi.fn();
    const focusOnNextNewResult = vi.fn();
    const scrollToTopEvent = vi.fn();
    const setItemSize = vi.fn();

    const {getButtonByText} = await renderComponent({
      pageSize: 10,
      choices: [5, 10, 25],
      focusOnFirstResultAfterNextSearch,
      focusOnNextNewResult,
      scrollToTopEvent,
      setItemSize,
    });

    await userEvent.click(getButtonByText('10')!);

    expect(focusOnFirstResultAfterNextSearch).not.toHaveBeenCalled();
    expect(focusOnNextNewResult).not.toHaveBeenCalled();
    expect(scrollToTopEvent).not.toHaveBeenCalled();
    expect(setItemSize).not.toHaveBeenCalled();
  });

  it('should handle different locales for number formatting', async () => {
    const {getButtonByText} = await renderComponent({
      choices: [1000, 5000],
      lang: 'de-DE',
    });

    expect(getButtonByText('1.000')).toBeInTheDocument();
    expect(getButtonByText('5.000')).toBeInTheDocument();
  });
});
