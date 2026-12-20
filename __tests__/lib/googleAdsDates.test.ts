import { describe, it, expect, vi } from 'vitest';
import { reportingDates } from '@/lib/analytics/google-ads';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));

describe('Google Ads reporting periods', () => {
  it('uses the account date, not the server date, and excludes the partial day', () => {
    expect(reportingDates(new Date('2026-12-19T23:30:00Z'), 'Europe/Madrid')).toEqual({
      previousStart: '2026-10-21', currentStartKey: '2026-11-20', end: '2026-12-19',
    });
  });
  it('uses calendar days across daylight saving and the year boundary', () => {
    for (const date of ['2026-03-30', '2026-10-26', '2027-01-01']) {
      const now = new Date(date + 'T12:00:00Z');
      const {previousStart, currentStartKey, end} = reportingDates(now, 'Europe/Madrid');
      expect(Date.parse(currentStartKey) - Date.parse(previousStart)).toBe(30 * 86400000);
      expect(Date.parse(end) - Date.parse(currentStartKey)).toBe(29 * 86400000);
      expect(Date.parse(date) - Date.parse(end)).toBe(86400000);
    }
  });
});
