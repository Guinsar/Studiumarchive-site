import { expect, it } from 'vitest';
import { backupFileName } from './backup';
import { crc32 } from './zip';

it('computes the standard checksum', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
});
it('gives safe file names', () => {
  expect(backupFileName("L'État : rôle & régulation ?", 'abcdef0123456')).toBe('L-Etat-role-regulation_abcdef01.pdf');
  expect(backupFileName('???', '12345678-9')).toBe('travail_12345678.pdf');
  expect(backupFileName('../../x', '12345678')).toBe('x_12345678.pdf');
});
