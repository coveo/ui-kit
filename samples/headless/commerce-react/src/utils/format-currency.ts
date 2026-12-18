import {buildContext, type Context} from '@coveo/headless/commerce';
import {getEngine} from '../context/engine.js';

let contextController: Context | undefined;

export function formatCurrency(price: number) {
  contextController ??= buildContext(getEngine());

  return new Intl.NumberFormat(
    `${contextController.state.language}-${contextController.state.language}`,
    {
      style: 'currency',
      currency: contextController.state.currency,
    }
  ).format(price);
}
