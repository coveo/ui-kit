/* oxlint-disable no-template-curly-in-string -- <> */
import {buildSearchEngine, type Raw, type Result} from '@coveo/headless';
import {describe, expect, it, vi} from 'vitest';
import type {Bindings} from '../components/search/atomic-search-interface/atomic-search-interface';
import {buildStringTemplateFromResult} from './result-utils';
import {buildTestSearchEngineConfiguration} from '@/vitest-utils/testing-helpers/fixtures/headless/sample-engine-configuration';

describe('buildStringTemplateFromResult', () => {
  const mockRaw = {source: 'the source'} as Raw;
  const mockResult = {
    title: 'foo',
    uri: 'http://uri.foo.com',
    raw: mockRaw,
  } as Result;
  const engine = buildSearchEngine({
    configuration: buildTestSearchEngineConfiguration(),
  });
  const bindings = {engine} as Bindings;

  it('should create string templates', () => {
    const templates = [
      {in: 'abc', out: 'abc'},
      {in: '${title}bar', out: 'foobar'},
      {in: '${raw.source}', out: 'the source'},
      {in: '${uri}/abc', out: 'http://uri.foo.com/abc'},
      {in: '${window.location.hostname}', out: 'localhost'},
    ];

    templates.forEach((template) =>
      expect(buildStringTemplateFromResult(template.in, mockResult, bindings)).toBe(template.out)
    );
  });

  it('should snip out objects that cannot be evaluated properly and log a warning', () => {
    const warnSpy = vi.spyOn(engine.logger, 'warn').mockImplementation(() => {});
    expect(buildStringTemplateFromResult('${title}/${raw.notafield}', mockResult, bindings)).toBe(
      'foo/'
    );
    expect(warnSpy).toHaveBeenCalled();
  });
});
