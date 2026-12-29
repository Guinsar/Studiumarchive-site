import { describe, expect, it } from 'vitest';
import { libraryUrlForTag } from './tags';

const params = (url: string) => new URL(url, 'https://example.com').searchParams;

describe('libraryUrlForTag', () => {
  it('filtre par domaine et par niveau', () => {
    expect(params(libraryUrlForTag('Économie', 'domain')).get('domaine')).toBe('Économie');
    expect(params(libraryUrlForTag('Licence 1', 'level')).get('niveau')).toBe('Licence 1');
  });

  it('garde la recherche textuelle pour un mot-clé', () => {
    const p = params(libraryUrlForTag('contrats & marchés'));
    expect(p.get('search')).toBe('contrats & marchés');
    expect(p.has('domaine')).toBe(false);
  });
});
