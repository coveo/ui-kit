import {html} from 'lit';
import type {FunctionalComponent} from '@/src/utils/functional-component-utils';
import {renderButton} from '../button';

interface ChoicesProps {
  label: string;
  pageSize: number;
  choices: number[];
  lang: string;
  scrollToTopEvent: () => void;
  setItemSize: (size: number) => void;
  focusOnFirstResultAfterNextSearch: () => Promise<void> | undefined;
  focusOnNextNewResult: () => void;
}

export const renderChoices: FunctionalComponent<ChoicesProps> = ({props}) => {
  const {
    label,
    pageSize,
    choices,
    lang,
    scrollToTopEvent,
    setItemSize,
    focusOnFirstResultAfterNextSearch,
    focusOnNextNewResult,
  } = props;

  const selectChoice = (choice: number) => {
    if (choice === pageSize) {
      return;
    }
    if (choice < pageSize) {
      focusOnFirstResultAfterNextSearch()?.then(() => scrollToTopEvent());
    } else {
      focusOnNextNewResult();
    }
    setItemSize(choice);
  };

  return html`
    <div part="buttons" role="group" aria-label=${label} class="flex flex-wrap gap-2">
      ${choices.map((choice) => {
        const isSelected = pageSize === choice;
        return renderButton({
          props: {
            style: 'outline-neutral',
            type: 'button',
            ariaCurrent: isSelected ? 'true' : 'false',
            class: `btn-page focus-visible:bg-neutral-light${isSelected ? ' selected' : ''}`,
            part: isSelected ? 'button active-button' : 'button',
            onClick: () => selectChoice(choice),
          },
        })(html`${choice.toLocaleString(lang)}`);
      })}
    </div>
  `;
};
