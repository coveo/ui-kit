import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {
  GroupedRelatedDocumentList,
  groupRelatedDocuments,
  OTHER_GROUP_LABEL,
} from './GroupedRelatedDocumentList.js';

const documents = [
  {title: 'Install A', metadata: {document_type: 'Installation guide'}},
  {title: 'Manual A', metadata: {document_type: 'User manual'}},
  {title: 'Untyped', metadata: {language: 'en'}},
  {title: 'Install B', metadata: {document_type: 'Installation guide'}},
  {title: 'Array type', metadata: {document_type: ['User manual']}},
];

describe('groupRelatedDocuments', () => {
  it('groups by document_type in first-appearance order, with Other last', () => {
    expect(
      groupRelatedDocuments(documents).map((group) => [
        group.label,
        group.documents.map((document) => document.title),
      ])
    ).toEqual([
      ['Installation guide', ['Install A', 'Install B']],
      ['User manual', ['Manual A']],
      [OTHER_GROUP_LABEL, ['Untyped', 'Array type']],
    ]);
  });

  it('has no Other group when every document has a type', () => {
    expect(groupRelatedDocuments(documents.slice(0, 2)).map((group) => group.label)).toEqual([
      'Installation guide',
      'User manual',
    ]);
  });
});

describe('GroupedRelatedDocumentList', () => {
  it('renders collapsed groups with counts and no rows', () => {
    const {container} = render(<GroupedRelatedDocumentList documents={documents} />);
    expect(screen.getByText('Installation guide').nextSibling?.textContent).toBe('2');
    expect(container.querySelectorAll('[data-related-document]')).toHaveLength(0);
  });

  it('renders a group rows once it opens', () => {
    const {container} = render(<GroupedRelatedDocumentList documents={documents} />);
    const group = container.querySelector('details')!;
    group.open = true;
    fireEvent(group, new Event('toggle'));
    expect(container.querySelectorAll('[data-related-document]')).toHaveLength(2);
    expect(screen.getByText('Install B')).toBeTruthy();
  });
});
