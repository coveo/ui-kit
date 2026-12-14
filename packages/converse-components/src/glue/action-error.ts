import {html} from 'lit';

/** Says that an action failed, with the reason the session reports. Part: `action-error`. */
export const actionErrorTemplate = (message: string) =>
  html`<p role="alert" data-part="action-error">This action could not be completed: ${message}</p>`;
