import {html, nothing} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {type RefOrCallback, ref} from 'lit/directives/ref.js';
import {multiClassMap} from '@/src/directives/multi-class-map';
import type {FunctionalComponent} from '@/src/utils/functional-component-utils';
import {createRipple} from '../../utils/ripple-utils';
import {
  type ButtonStyle,
  getClassNameForButtonStyle,
  getRippleColorForButtonStyle,
} from './button-style';

export interface RadioButtonProps {
  groupName: string;
  onChecked?(): void;
  onFocus?(): void;
  style?: ButtonStyle;
  key?: string | number;
  checked?: boolean;
  class?: string;
  text?: string;
  part?: string;
  ariaLabel?: string;
  ariaRoleDescription?: string;
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false';
  ref?: RefOrCallback;
}

export const renderRadioButton: FunctionalComponent<RadioButtonProps> = ({props}) => {
  const classNames = {
    'btn-radio': true,
    selected: Boolean(props.checked),
    ...(props.class && {[props.class]: true}),
    ...(props.style && {[getClassNameForButtonStyle(props.style)]: true}),
  };

  const onMouseDown = async (e: MouseEvent) => {
    if (props.style) {
      const rippleColor = getRippleColorForButtonStyle(props.style);
      await createRipple(e, {color: rippleColor});
    }
  };

  const onChange = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    if (input.checked && props.onChecked) {
      props.onChecked();
    }
  };

  const radioButtonRef = props.ref ? ref(props.ref) : nothing;

  return html`
    <input
      type="radio"
      name=${props.groupName}
      class=${multiClassMap(classNames)}
      value=${ifDefined(props.text)}
      part=${ifDefined(props.part)}
      aria-label=${ifDefined(props.ariaLabel ?? props.text)}
      aria-current=${ifDefined(props.ariaCurrent)}
      aria-roledescription=${ifDefined(props.ariaRoleDescription)}
      .checked=${Boolean(props.checked)}
      ?checked=${Boolean(props.checked)}
      .key=${props.key}
      @focus=${props.onFocus}
      @change=${onChange}
      @mousedown=${onMouseDown}
      ${radioButtonRef}
    />
  `;
};
