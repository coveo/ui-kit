import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {
  findUndeclaredSideEffects,
  findUnusedSideEffectsPatterns,
  listBuiltModules,
  moduleSideEffects,
  sideEffectsPatternToRegExp,
} from './side-effects.mjs';

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));

describe('side-effects', () => {
  it('should list every module with a side effect in the sideEffects field of package.json', () => {
    expect(
      findUndeclaredSideEffects(packageRoot),
      'These modules have a side effect when they load, but no pattern in the `sideEffects` field of package.json matches their built path, so bundlers drop them whenever nothing uses their exports. Add a pattern that matches each path'
    ).toEqual([]);
  }, 30_000);

  it('should only keep sideEffects patterns that match a module with a side effect', () => {
    expect(
      findUnusedSideEffectsPatterns(packageRoot),
      'These patterns in the `sideEffects` field of package.json match no module with a side effect. Remove them, or fix the path if the module moved'
    ).toEqual([]);
  }, 30_000);

  describe('#moduleSideEffects', () => {
    it('should detect a class decorated with @customElement', () => {
      const code = "@customElement('atomic-x')\nexport class AtomicX extends LitElement {}";

      expect(moduleSideEffects('a.ts', code)).toEqual(['@customElement']);
    });

    it('should detect customElements.define', () => {
      const code = "customElements.define('atomic-x', AtomicX);";

      expect(moduleSideEffects('a.ts', code)).toEqual(['customElements.define']);
    });

    it('should detect dayjs.extend', () => {
      const code = "import dayjs from 'dayjs';\ndayjs.extend(utc);";

      expect(moduleSideEffects('a.ts', code)).toEqual(['dayjs.extend']);
    });

    it('should detect a context root attached in a top-level block', () => {
      const code =
        "if (typeof window !== 'undefined') {\n  const root = new ContextRoot();\n  root.attach(document.body);\n}";

      expect(moduleSideEffects('a.ts', code)).toEqual(['attach']);
    });

    it('should detect writes to the properties of window, globalThis, self and document', () => {
      const code = [
        'window.CoveoAtomic = {};',
        'globalThis.x = 1;',
        "self['y'] = 2;",
        "document.title = 'z';",
      ].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual([
        'window write',
        'globalThis write',
        'self write',
        'document write',
      ]);
    });

    it('should detect compound assignments to globals', () => {
      const code = ['window.count += 1;', 'globalThis.registry ??= [];'].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual(['window write', 'globalThis write']);
    });

    it('should ignore code that only runs when a function or method is called', () => {
      const code = [
        "export function register() { customElements.define('atomic-x', AtomicX); }",
        'export const load = () => { window.x = 1; };',
        'export class Y { connectedCallback() { dayjs.extend(utc); } }',
      ].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual([]);
    });

    it('should detect effects in a static block', () => {
      const code = 'export class X {\n  static { window.x = 1; }\n}';

      expect(moduleSideEffects('a.ts', code)).toEqual(['window write']);
    });

    it('should detect effects in a static field initializer', () => {
      const code =
        "export class X {\n  static registered = customElements.define('atomic-x', X);\n}";

      expect(moduleSideEffects('a.ts', code)).toEqual(['customElements.define']);
    });

    it('should detect effects in a decorator', () => {
      const code = [
        '@register((globalThis.registry = []))',
        'export class X {',
        '  @property(dayjs.extend(utc)) value = 1;',
        '}',
      ].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual(['globalThis write', 'dayjs.extend']);
    });

    it('should detect effects in a computed member name', () => {
      const code = 'export class X {\n  static [dayjs.extend(utc)] = 1;\n}';

      expect(moduleSideEffects('a.ts', code)).toEqual(['dayjs.extend']);
    });

    it('should detect effects that run when a class expression is defined', () => {
      const code = 'export const Y = class {\n  static { document.title = "y"; }\n};';

      expect(moduleSideEffects('a.ts', code)).toEqual(['document write']);
    });

    it('should detect effects in an immediately invoked function', () => {
      const code = [
        '(() => { window.a = 1; })();',
        'const b = (function () { dayjs.extend(utc); return 1; })();',
      ].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual(['window write', 'dayjs.extend']);
    });

    it('should ignore class members that only run on instances or calls', () => {
      const code = [
        'export class X {',
        '  count = window.innerWidth;',
        '  label = (window.label = "x");',
        '  static create() { window.x = 1; }',
        '}',
      ].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual([]);
    });

    it('should ignore declarations and reads of globals', () => {
      const code = [
        "import {html} from 'lit';",
        'export const bindings = createContext(Symbol("bindings"));',
        'const width = window.innerWidth;',
      ].join('\n');

      expect(moduleSideEffects('a.ts', code)).toEqual([]);
    });
  });

  describe('#listBuiltModules', () => {
    it('should count a per-component entry point as a module with a side effect', () => {
      const root = mkdtempSync(join(tmpdir(), 'atomic-side-effects-'));
      try {
        mkdirSync(join(root, 'src/entry-points'), {recursive: true});
        writeFileSync(
          join(root, 'src/entry-points/atomic-x.ts'),
          "export {AtomicX} from '../components/search/atomic-x/atomic-x.js';"
        );

        expect(listBuiltModules(root)).toEqual([
          {builtPath: 'dist/esm/entry-points/atomic-x.js', effects: ['component entry point']},
        ]);
      } finally {
        rmSync(root, {recursive: true, force: true});
      }
    });
  });

  describe('#sideEffectsPatternToRegExp', () => {
    it('should match a single folder level for *', () => {
      const regExp = sideEffectsPatternToRegExp('./dist/esm/components/*/atomic-*/atomic-*.js');

      expect(regExp.test('dist/esm/components/search/atomic-facet/atomic-facet.js')).toBe(true);
      expect(regExp.test('dist/esm/components/common/facets/atomic-x/atomic-x.js')).toBe(false);
      expect(regExp.test('dist/esm/components/common/context/bindings-context.js')).toBe(false);
    });

    it('should match any number of folders for **', () => {
      const regExp = sideEffectsPatternToRegExp('./dist/**/*.css');

      expect(regExp.test('dist/themes/coveo.css')).toBe(true);
      expect(regExp.test('dist/a/b/c.css')).toBe(true);
      expect(regExp.test('dist/themes/coveo.js')).toBe(false);
    });

    it('should match the dots of a path literally', () => {
      expect(sideEffectsPatternToRegExp('./dist/esm/cdn.js').test('dist/esm/cdnxjs')).toBe(false);
    });
  });
});
