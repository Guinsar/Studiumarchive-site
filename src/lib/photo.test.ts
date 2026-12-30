import { expect, it } from 'vitest';
import { safePhoto } from './photo';

it('only shows photos stored in the profile', () => {
  expect(safePhoto('data:image/jpeg;base64,AAAA')).toBe('data:image/jpeg;base64,AAAA');
  for (const bad of [null, undefined, '', 'https://example.com/a.jpg', 'data:image/svg+xml;base64,AAAA']) expect(safePhoto(bad)).toBeUndefined();
});
