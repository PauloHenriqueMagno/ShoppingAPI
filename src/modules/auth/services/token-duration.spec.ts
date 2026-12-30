import { expiresAtFromNow } from './token-duration';

describe('expiresAtFromNow', () => {
  it('adds day and hour durations', () => {
    const now = new Date('2026-12-30T00:00:00.000Z');

    expect(expiresAtFromNow('7d', now).toISOString()).toBe('2027-01-06T00:00:00.000Z');
    expect(expiresAtFromNow('24h', now).toISOString()).toBe('2026-12-31T00:00:00.000Z');
  });
});
