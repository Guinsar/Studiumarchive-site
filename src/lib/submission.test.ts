import { describe, expect, it } from 'vitest';
import { describeSubmissionError } from './submission';

describe('describeSubmissionError', () => {
  it('explique les refus courants', () => {
    expect(describeSubmissionError(new Error('mime type text/plain is not supported'))).toContain('PDF valide');
    expect(describeSubmissionError(new Error('The object exceeded the maximum allowed size'))).toContain('20 Mo');
    expect(describeSubmissionError(new TypeError('Failed to fetch'))).toContain('réseau');
  });

  it('donne le détail des erreurs inattendues', () => {
    expect(describeSubmissionError({ code: '42501', message: 'permission denied' })).toContain('42501 - permission denied');
  });
});
