/** In-memory limits for one function instance (spec 03, Requirement 4). Reserved concurrency bounds the total. */
export class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();
  constructor(private readonly max: number, private readonly windowMs = 60_000) {}

  /** Returns 0 when allowed (and records the hit), else the seconds to wait. */
  check(key: string, now: number): number {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return Math.max(1, Math.ceil((recent[0]! + this.windowMs - now) / 1000));
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (v.every((t) => now - t >= this.windowMs)) this.hits.delete(k);
    return 0;
  }
}

/** Daily token budget, reset at 00:00 UTC. */
export class DailyTokenBudget {
  private day = '';
  private used = 0;
  constructor(private readonly limit: number) {}
  private roll(now: number) {
    const d = new Date(now).toISOString().slice(0, 10);
    if (d !== this.day) { this.day = d; this.used = 0; }
  }
  available(now: number): boolean { this.roll(now); return this.used < this.limit; }
  add(tokens: number, now: number): void { this.roll(now); this.used += tokens; }
}
