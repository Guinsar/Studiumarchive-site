import { expect, it } from 'vitest';
import { latest, salutation } from './salutation';

it('greets according to the hour', () => {
  expect([0, 4, 5, 17, 18, 23].map((hour) => salutation(new Date(2027, 0, 2, hour)))).toEqual(
    ['Bonsoir', 'Bonsoir', 'Bonjour', 'Bonjour', 'Bonsoir', 'Bonsoir']);
});
it('sorts the activity by real date', () => {
  const item = (id: string, at: string) => ({ id, at, kind: 'membre' as const, text: '', link: '' });
  const list = [item('a', '2027-01-01T10:00:00+00:00'), item('b', '2027-01-01T11:30:00+02:00'), item('c', '2027-01-02T00:00:00Z')];
  expect(latest(list, 2).map(({ id }) => id)).toEqual(['c', 'a']);
});
