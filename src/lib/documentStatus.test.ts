import { describe, expect, it } from 'vitest';
import { isPublished } from './documentStatus';

describe('isPublished', () => {
  it('ne montre que les travaux publiés', () => {
    expect(isPublished({ status: 'published' })).toBe(true);
    expect(isPublished({ status: 'pending' })).toBe(false);
    expect(isPublished({ status: 'rejected' })).toBe(false);
  });
  it("accepte une base où la colonne n'existe pas encore", () => {
    expect(isPublished({})).toBe(true);
  });
});
