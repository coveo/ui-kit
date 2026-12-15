import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {normalizeReport} from './report.mjs';

describe('normalizeReport', () => {
  it('removes the declaration file position from footer messages', () => {
    assert.equal(
      normalizeReport(
        '// dist/definitions/searchPage/searchPageEvents.d.ts:231:5 - (ae-forgotten-export) The symbol "A" needs to be exported by the entry point index.d.ts\n'
      ),
      '// (ae-forgotten-export) The symbol "A" needs to be exported by the entry point index.d.ts\n'
    );
  });

  it('gives the same result when the declaration moves', () => {
    const at = (line) => `// dist/x.d.ts:${line}:5 - (ae-forgotten-export) The symbol "A"\n`;
    assert.equal(normalizeReport(at(231)), normalizeReport(at(12)));
  });

  it('keeps inline warnings and code unchanged', () => {
    const report =
      '    // Warning: (ae-forgotten-export) The symbol "B" needs to be exported\n    constructor(config?: B);\n';
    assert.equal(normalizeReport(report), report);
  });

  it('normalizes CRLF line endings', () => {
    assert.equal(normalizeReport('a\r\nb\r\n'), 'a\nb\n');
  });
});
