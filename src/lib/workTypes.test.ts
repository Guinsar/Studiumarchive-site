import { describe, expect, it } from 'vitest';
import { apaCitation, bibtexEntry } from './citations';
import { WORK_TYPES, isCitable } from './workTypes';

describe('work types', () => {
  it('only lets theses and memoirs be cited', () => {
    expect(WORK_TYPES.filter((work_type) => isCitable({ work_type }))).toEqual(['Mémoire', 'Thèse']);
    expect(isCitable({ work_type: null })).toBe(false);
    expect(isCitable({})).toBe(false);
  });
  it('names the kind of work in the citation', () => {
    const doc = { id: 'abcdefghij', title: 'Le juge', authorName: 'Awa Koné', year: 2026, institution: 'UFHB', work_type: 'Mémoire', level: 'Master' };
    expect(apaCitation(doc)).toBe('Awa Koné (2026). Le juge [Mémoire, UFHB]. StudiumArchive.');
    expect(bibtexEntry(doc)).toContain('@mastersthesis{abcdefgh');
    expect(bibtexEntry({ ...doc, work_type: 'Thèse' })).toContain('@phdthesis{');
  });
});
