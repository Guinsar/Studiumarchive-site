import { expect, it } from 'vitest';
import { balanceAngle } from './balance';

it('leans towards the side with more votes', () => {
  expect(balanceAngle(0, 0)).toBe(0);
  expect(balanceAngle(3, 3)).toBe(0);
  expect(balanceAngle(5, 0)).toBe(-18);
  expect(balanceAngle(1, 3)).toBe(9);
});
