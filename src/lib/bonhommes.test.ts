import { describe, expect, it } from 'vitest';
import { actionSuivante, regardVers } from './bonhommes';

describe('bonhommes', () => {
  it('keeps the gaze within reach', () => {
    for (const [dx, dy] of [[0, 0], [5, 5], [900, -400], [-3000, 10]]) {
      const { x, y } = regardVers(dx, dy);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.0001);
      expect(Math.sign(x)).toBe(Math.sign(dx));
    }
  });
  it('does not repeat the same action', () => {
    for (const r of [0, 0.5, 0.99]) expect(actionSuivante(['salut', 'saut', 'lire'], 'saut', () => r)).not.toBe('saut');
    expect(actionSuivante(['lire'], 'lire', () => 0)).toBe('lire');
  });
});
