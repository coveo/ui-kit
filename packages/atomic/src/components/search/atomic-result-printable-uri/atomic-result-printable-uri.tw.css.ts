import {css} from 'lit';

const styles = css`
  :host {
    max-width: 100%;
    word-break: break-word;
  }

  a,
  button {
    color: var(--atomic-primary);
  }

  a:hover,
  a:focus-visible,
  button:hover,
  button:focus-visible {
    text-decoration: underline;
    color: var(--atomic-primary);
  }

  a:focus,
  button:focus {
    outline: none;
  }

  a:visited {
    color: var(--atomic-visited);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
  }

  li {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    white-space: nowrap;
  }

  li:last-child {
    white-space: normal;
  }

  li:last-child::after {
    content: none;
  }

  li a {
    display: inline-block;
    vertical-align: middle;
    max-width: 100%;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  li .result-printable-uri-separator {
    display: inline-block;
    margin: 0 0.5rem;
    vertical-align: middle;
    width: 0.75rem;
    height: 0.75rem;
    color: var(--atomic-neutral-dark);
  }
`;

export default styles;
