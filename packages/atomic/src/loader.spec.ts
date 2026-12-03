import {describe, expect, it, onTestFinished, vi} from 'vitest';
import {registerAutoloader} from './autoloader/index.js';
import {defineCustomElements} from './loader';

vi.mock('./autoloader/index.js', () => ({registerAutoloader: vi.fn()}));
vi.mock('./versions.js', () => ({atomicVersion: '0.0.0', headlessVersion: '0.0.0'}));

describe('loader', () => {
  describe('#defineCustomElements', () => {
    it('should watch the whole document when called without arguments', async () => {
      await defineCustomElements();

      expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(undefined);
    });

    it.each([
      ['an element', () => document.createElement('div')],
      ['a shadow root', () => document.createElement('div').attachShadow({mode: 'open'})],
      ['a document fragment', () => document.createDocumentFragment()],
    ])('should watch the root when its only argument is %s', async (_, buildRoot) => {
      const root = buildRoot();

      await defineCustomElements(root);

      expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(root);
    });

    it('should watch the whole document when its only argument is the document', async () => {
      await defineCustomElements(document);

      expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(document.documentElement);
    });

    it('should watch the whole document when its only argument is null', async () => {
      await defineCustomElements(null);

      expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(undefined);
    });

    it('should watch the root when it comes from another frame', async () => {
      const frame = document.createElement('iframe');
      document.body.appendChild(frame);
      onTestFinished(() => frame.remove());
      const root = frame.contentDocument!.createElement('div');

      await defineCustomElements(root);

      expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(root);
    });
  });
});
