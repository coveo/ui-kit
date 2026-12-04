import {html} from 'lit';
import {describe, expect, it} from 'vitest';
import {renderFunctionFixture} from '@/vitest-utils/testing-helpers/fixture';
import {renderAnswerPlaceholder} from './render-answer-placeholder';

describe('#renderAnswerPlaceholder', () => {
  const renderComponent = async () => {
    const element = await renderFunctionFixture(html`${renderAnswerPlaceholder()}`);
    const placeholder = element.querySelector('.answer-placeholder');
    return {placeholder, lines: placeholder?.querySelectorAll('.bg-neutral') ?? []};
  };

  it('should render a pulsing placeholder', async () => {
    const {placeholder} = await renderComponent();

    expect(placeholder).toBeInTheDocument();
    expect(placeholder).toHaveClass('animate-pulse');
  });

  it('should hide the placeholder from assistive technologies', async () => {
    const {placeholder} = await renderComponent();

    expect(placeholder).toHaveAttribute('aria-hidden', 'true');
  });

  it('should render the skeleton lines', async () => {
    const {lines} = await renderComponent();

    expect(lines).toHaveLength(4);
  });
});
