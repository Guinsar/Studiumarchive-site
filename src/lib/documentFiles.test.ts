import { describe, expect, it } from 'vitest';
import { getDocumentStoragePath } from './documentFiles';

describe('document file paths', () => {
  it('keeps safe storage object paths', () => {
    expect(getDocumentStoragePath('user-id/document.pdf')).toBe('user-id/document.pdf');
  });

  it('extracts the object path from a legacy public URL', () => {
    expect(getDocumentStoragePath('https://example.com/storage/v1/object/public/documents/user-id/document.pdf?token=old')).toBe('user-id/document.pdf');
  });

  it('rejects external links and traversal paths', () => {
    expect(getDocumentStoragePath('https://example.com/private/document.pdf')).toBeNull();
    expect(getDocumentStoragePath('user-id/../other.pdf')).toBeNull();
  });
});
