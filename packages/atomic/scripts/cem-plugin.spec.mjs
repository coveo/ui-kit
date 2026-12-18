import {create, ts} from '@custom-elements-manifest/analyzer';
import {litPlugin} from '@custom-elements-manifest/analyzer/src/features/framework-plugins/lit/lit.js';
import {describe, expect, it} from 'vitest';
import {hideBindStateToControllerFieldsPlugin} from './cem-plugin.mjs';

const resultList = `
import {LitElement} from 'lit';
export class ResultList extends LitElement {
  @bindStateToController('resultsPerPage')
  @state()
  resultsPerPageState;
  resultsPerPage;
}
`;

const insightInterface = `
import {LitElement} from 'lit';
export class InsightInterface extends LitElement {
  @property({type: Number, attribute: 'results-per-page', reflect: true})
  resultsPerPage = 5;
}
`;

function analyze(files) {
  const modules = files.map(([path, source]) =>
    ts.createSourceFile(path, source, ts.ScriptTarget.ES2022, true)
  );
  const manifest = create({
    modules,
    plugins: [...litPlugin(), hideBindStateToControllerFieldsPlugin()],
  });
  const classNamed = (name) =>
    manifest.modules
      .flatMap((module) => module.declarations)
      .find((declaration) => declaration.name === name);
  return {classNamed};
}

const member = (declaration, name) =>
  declaration.members.find((candidate) => candidate.name === name);

describe('hideBindStateToControllerFieldsPlugin', () => {
  it.each([
    [
      'the binding module first',
      [
        ['result-list.ts', resultList],
        ['insight-interface.ts', insightInterface],
      ],
    ],
    [
      'the binding module last',
      [
        ['insight-interface.ts', insightInterface],
        ['result-list.ts', resultList],
      ],
    ],
  ])('hides bound fields only in the module that binds them, with %s', (_, files) => {
    const {classNamed} = analyze(files);

    const list = classNamed('ResultList');
    expect(member(list, 'resultsPerPageState').privacy).toBe('private');
    expect(member(list, 'resultsPerPage').privacy).toBe('private');

    const insight = classNamed('InsightInterface');
    expect(member(insight, 'resultsPerPage').privacy).toBeUndefined();
    expect(insight.attributes?.map(({name}) => name)).toContain('results-per-page');
  });
});
