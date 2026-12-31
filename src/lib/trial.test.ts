import { describe, expect, it } from 'vitest';
import { bestArgument, nextVerdictDate, verdictOf, type TrialArgument } from './trial';

const argument = (id: string, supports: number, created_at: string): TrialArgument =>
  ({ id, supports, created_at, user_id: 'u', side: 'pour', content: 'x', supported: false });

describe('trial', () => {
  it('announces the verdict', () => {
    expect(verdictOf(3, 1)).toContain('pour');
    expect(verdictOf(1, 3)).toContain('contre');
    expect(verdictOf(2, 2)).toContain('Partage');
    expect(verdictOf(0, 0)).toContain('classée');
  });
  it('picks the most supported argument, the oldest on a tie', () => {
    expect(bestArgument([argument('a', 1, '2027-01-02'), argument('b', 1, '2027-01-01')])?.id).toBe('b');
    expect(bestArgument([argument('a', 0, '2027-01-02')])).toBeNull();
  });
  it('gives at least two days of debate, until a Sunday evening', () => {
    for (let day = 1; day <= 14; day++) {
      const now = new Date(2027, 0, day, 21, 30);
      const date = nextVerdictDate(now);
      expect([date.getDay(), date.getHours()]).toEqual([0, 20]);
      const days = (date.getTime() - now.getTime()) / 86_400_000;
      expect(days).toBeGreaterThanOrEqual(2);
      expect(days).toBeLessThan(9);
    }
  });
});
