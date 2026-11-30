import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { createAdmission, DEFAULT_LIMITS, type Admission } from '@/backend/bbs/limits';

const isAccepted = (admission: Admission): admission is Extract<Admission, { ok: true }> => admission.ok;

describe('BBS admission properties', () => {
  it('P2: active never exceeds global or per-address caps and returns to zero after close', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            op: fc.constantFrom<'connect' | 'close'>('connect', 'close'),
            address: fc.integer({ min: 1, max: 8 }),
          }),
          { minLength: 1, maxLength: 200 },
        ),
        (steps) => {
          const maxConnections = 5;
          const perAddress = 2;
          const controller = createAdmission({
            ...DEFAULT_LIMITS,
            maxConnections,
            perAddress,
            perAddressPerMinute: 1_000,
            tableSize: 64,
          }, () => 0);
          const open = new Map<number, Extract<Admission, { ok: true }>[]>();

          for (const step of steps) {
            const handles = open.get(step.address) ?? [];
            if (step.op === 'connect') {
              const result = controller.admit(`192.0.2.${step.address}`);
              if (isAccepted(result)) handles.push(result);
            } else {
              handles.pop()?.release();
            }
            open.set(step.address, handles);
            expect(controller.stats().active).toBeLessThanOrEqual(maxConnections);
            expect(handles.length).toBeLessThanOrEqual(perAddress);
          }

          for (const handles of open.values()) for (const handle of handles) handle.release();
          expect(controller.stats().active).toBe(0);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('P3: no arrival sequence admits more than the per-address cap in a sliding minute', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 70_000 }), { minLength: 1, maxLength: 120 }), (deltas) => {
        const cap = 5;
        let now = 0;
        const admitted: number[] = [];
        const controller = createAdmission({
          ...DEFAULT_LIMITS,
          maxConnections: 1_000,
          perAddress: 1_000,
          perAddressPerMinute: cap,
          tableSize: 16,
        }, () => now);

        for (const delta of deltas) {
          now += delta;
          const insideWindow = admitted.filter((time) => time > now - 60_000);
          const result = controller.admit('2001:db8:1234:5678::1');
          expect(result.ok).toBe(insideWindow.length < cap);
          if (isAccepted(result)) {
            admitted.push(now);
            result.release();
          }
          expect(admitted.filter((time) => time > now - 60_000).length).toBeLessThanOrEqual(cap);
        }
      }),
      { numRuns: 200 },
    );
  });
});
