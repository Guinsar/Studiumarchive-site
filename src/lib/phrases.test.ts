import { describe, expect, it } from 'vitest';
import { ADAGES, PHRASES, pickIndex } from './phrases';

describe('phrases', () => {
  it('never repeats the previous phrase and stays in range', () => {
    for (let previous = 0; previous < 4; previous++)
      for (const r of [0, 0.3, 0.6, 0.999]) {
        const index = pickIndex(4, previous, () => r);
        expect(index).not.toBe(previous);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(4);
      }
  });
  it('can reach every phrase, and survives a stale saved index', () => {
    expect(new Set([0, 0.26, 0.51, 0.76].map((r) => pickIndex(4, null, () => r))).size).toBe(4);
    expect(pickIndex(3, 9, () => 0.999)).toBe(2);
  });
  it('has no duplicates', () => {
    for (const list of [...Object.values(PHRASES), ADAGES.map((a) => a.latin)]) expect(new Set(list).size).toBe(list.length);
  });
});
