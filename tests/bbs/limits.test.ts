import { describe, expect, it } from 'vitest';
import { addressKey, createAdmission, DEFAULT_LIMITS, REFUSAL_LINE, type Limits } from '@/backend/bbs/limits';

const limits = (overrides: Partial<Limits> = {}): Limits => ({
  ...DEFAULT_LIMITS,
  ...overrides,
});

describe('BBS address keys', () => {
  it('keeps IPv4 exact and folds mapped IPv6 into the same key', () => {
    expect(addressKey('192.0.2.4')).toBe('v4:192.0.2.4');
    expect(addressKey('::ffff:192.0.2.4')).toBe('v4:192.0.2.4');
  });

  it('groups native IPv6 by /64 without retaining the host suffix', () => {
    expect(addressKey('2001:db8:1234:5678::1')).toBe(addressKey('2001:db8:1234:5678:abcd::2'));
    expect(addressKey('2001:db8:1234:5678::1')).not.toBe(addressKey('2001:db8:1234:5679::1'));
  });
});

describe('BBS admission table', () => {
  it('enforces global and concurrent per-address limits and releases idempotently', () => {
    const admission = createAdmission(limits({ maxConnections: 2, perAddress: 1 }));
    const first = admission.admit('192.0.2.1');
    expect(first.ok).toBe(true);
    expect(admission.admit('192.0.2.1')).toEqual({ ok: false });
    const second = admission.admit('192.0.2.2');
    expect(second.ok).toBe(true);
    expect(admission.admit('192.0.2.3')).toEqual({ ok: false });
    if (first.ok) {
      first.release();
      first.release();
    }
    expect(admission.stats().active).toBe(1);
    expect(admission.admit('192.0.2.3').ok).toBe(true);
    if (second.ok) second.release();
  });

  it('uses a sliding minute and removes an idle entry after its window expires', () => {
    let at = 0;
    const admission = createAdmission(limits({ perAddress: 5, perAddressPerMinute: 2 }), () => at);
    const first = admission.admit('198.51.100.8');
    if (first.ok) first.release();
    at = 30_000;
    const second = admission.admit('198.51.100.8');
    if (second.ok) second.release();
    expect(admission.admit('198.51.100.8')).toEqual({ ok: false });
    at = 60_001;
    const third = admission.admit('198.51.100.8');
    expect(third.ok).toBe(true);
    if (third.ok) third.release();
    at = 120_002;
    expect(admission.stats().tracked).toBe(0);
  });

  it('keeps the table fixed and evicts the oldest inactive entry', () => {
    let at = 0;
    const admission = createAdmission(limits({ tableSize: 2, maxConnections: 2 }), () => at);
    const first = admission.admit('203.0.113.1');
    if (first.ok) first.release();
    at = 1;
    const second = admission.admit('203.0.113.2');
    if (second.ok) second.release();
    at = 2;
    const third = admission.admit('203.0.113.3');
    expect(third.ok).toBe(true);
    expect(admission.stats().tracked).toBe(2);
  });

  it('exposes only numeric statistics and one fixed refusal line', () => {
    const admission = createAdmission(limits());
    expect(admission.stats()).toEqual({ active: 0, tracked: 0 });
    expect(Object.keys(admission.stats())).toEqual(['active', 'tracked']);
    expect(REFUSAL_LINE).toBe('Too many sessions. Try again later.\r\n');
  });
});
