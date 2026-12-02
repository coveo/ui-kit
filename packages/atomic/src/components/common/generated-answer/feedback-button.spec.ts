import {html} from 'lit';
import {describe, expect, it, vi} from 'vitest';
import type {AtomicIcon} from '@/src/components/common/atomic-icon/atomic-icon';
import {renderFunctionFixture} from '@/vitest-utils/testing-helpers/fixture';
import Thumbs from '../../../images/thumbs.svg';
import {type FeedbackButtonProps, renderFeedbackButton} from './feedback-button';

describe('#renderFeedbackButton', () => {
  const renderComponent = async (props: Partial<FeedbackButtonProps> = {}) => {
    const element = await renderFunctionFixture(
      html`${renderFeedbackButton({
        props: {
          title: props.title ?? 'Test title',
          variant: props.variant ?? 'like',
          active: props.active ?? false,
          onClick: props.onClick ?? vi.fn(),
        },
      })}`
    );

    return element.querySelector('button') as HTMLButtonElement;
  };

  it('should render a button in the document', async () => {
    const button = await renderComponent({});
    expect(button).toBeInTheDocument();
  });

  it('should render a button with the correct title', async () => {
    const button = await renderComponent({title: 'This answer was helpful'});
    expect(button.getAttribute('title')).toBe('This answer was helpful');
  });

  it('should render a button with the correct part attribute', async () => {
    const button = await renderComponent({});
    expect(button.getAttribute('part')).toBe('feedback-button');
  });

  it('should render a button with the "like" variant class', async () => {
    const button = await renderComponent({variant: 'like'});
    expect(button).toHaveClass('like');
  });

  it('should render a button with the "dislike" variant class', async () => {
    const button = await renderComponent({variant: 'dislike'});
    expect(button).toHaveClass('dislike');
  });

  it('should render a button with the "active" class when active is true', async () => {
    const button = await renderComponent({active: true});
    expect(button).toHaveClass('active');
  });

  it('should not render a button with the "active" class when active is false', async () => {
    const button = await renderComponent({active: false});
    expect(button).not.toHaveClass('active');
  });

  it('should render a button with aria-pressed="true" when active is true', async () => {
    const button = await renderComponent({active: true});
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('should render a button with aria-pressed="false" when active is false', async () => {
    const button = await renderComponent({active: false});
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('should render an atomic-icon inside the button', async () => {
    const button = await renderComponent({});
    const icon = button.querySelector('atomic-icon');
    expect((icon as AtomicIcon | null | undefined)?.internalIcon).toBe(Thumbs);
  });

  it('should call onClick when the button is clicked', async () => {
    const onClick = vi.fn();
    const button = await renderComponent({onClick});

    button.click();

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('should not keep neutral text class when like button is active', async () => {
    const button = await renderComponent({variant: 'like', active: true});

    expect(button).toHaveClass('text-success');
    expect(button).not.toHaveClass('text-neutral-dark');
  });

  it('should name the button with aria-label rather than relying on title alone', async () => {
    const button = await renderComponent({title: 'This answer was helpful'});

    expect(button).toHaveAttribute('aria-label', 'This answer was helpful');
  });

  it('should hide the decorative icon from assistive technology', async () => {
    const button = await renderComponent({});

    expect(button.querySelector('atomic-icon')).toHaveAttribute('aria-hidden', 'true');
  });

  it('should not keep neutral text class when dislike button is active', async () => {
    const button = await renderComponent({variant: 'dislike', active: true});

    expect(button).toHaveClass('text-error');
    expect(button).not.toHaveClass('text-neutral-dark');
  });
});
