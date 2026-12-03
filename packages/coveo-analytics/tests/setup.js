// ESM namespaces are frozen, so the tests cannot spy on the exported `fetch`.
// Replace the module with one that exports a mock instead.
vi.mock('../src/client/fetch', () => import('./fetch'));

const documentMock = {
  referrer: 'http://somewhere.over/thereferrer',
  title: 'MAH PAGE',
  characterSet: 'UTF-8',
};

Object.keys(documentMock).forEach((key) =>
  Object.defineProperty(document, key, {value: documentMock[key]})
);
