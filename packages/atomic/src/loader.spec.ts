import {beforeEach, describe, expect, it, type Mock, onTestFinished, vi} from 'vitest';
import {registerAutoloader} from './autoloader/index.js';
import {warnOnStencilLoaderArguments} from './autoloader/stencil-deprecations.js';
import {defineCustomElements} from './loader';

vi.mock('./autoloader/index.js', () => ({registerAutoloader: vi.fn()}));
vi.mock('./autoloader/stencil-deprecations.js', {spy: true});
vi.mock('./versions.js', () => ({atomicVersion: '0.0.0', headlessVersion: '0.0.0'}));

describe('loader', () => {
  describe('#defineCustomElements', () => {
    let warn: Mock;

    beforeEach(() => {
      // The deprecation warning is logged once per logger, so each test gets a console of its own.
      warn = vi.fn();
      vi.stubGlobal('console', {...console, warn});
    });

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

    it('should not log a deprecation warning when called with a root or without arguments', async () => {
      await defineCustomElements(document.createElement('div'));
      await defineCustomElements(document);
      await defineCustomElements(null);
      await defineCustomElements();

      expect(warn).not.toHaveBeenCalled();
    });

    describe('when called with the Stencil loader arguments', () => {
      it.each([
        ['(window)', [window]],
        ['(window, options)', [window, {}]],
        ['(window, options, root)', [window, {}, document.createElement('div')]],
      ])('should log a deprecation warning once for %s', async (_, args) => {
        await defineCustomElements(...args);
        await defineCustomElements(...args);

        expect(warn).toHaveBeenCalledExactlyOnceWith(
          '[Deprecated] Calling `defineCustomElements` with the Stencil loader arguments (window, options, root) is deprecated and will be removed in Atomic v4. Pass the root as the only argument instead.'
        );
      });

      it('should watch the root passed as the third argument', async () => {
        const root = document.createElement('div');

        await defineCustomElements(window, {}, root);

        expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(root);
      });

      it('should watch the whole document when no root is passed', async () => {
        await defineCustomElements(window);

        expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(undefined);
      });

      it('should resolve when the deprecation warning fails', async () => {
        vi.mocked(warnOnStencilLoaderArguments).mockImplementationOnce(() => {
          throw new Error('warning failed');
        });

        await expect(defineCustomElements(window)).resolves.toBeUndefined();
        expect(registerAutoloader).toHaveBeenCalledExactlyOnceWith(undefined);
      });
    });
  });
});
