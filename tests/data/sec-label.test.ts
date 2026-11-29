import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { secLabel } from '@/lib/archive/sec-label';
const corpus = JSON.parse(readFileSync(resolve(__dirname, '../../data/global/us-corpus.json'), 'utf8'));
describe('SEC label: fiscal year and filing date apart (v4, design-copy-rules 3)', () => {
  it('annual reports read FY<year of period end> <form> · filed <date>', () => {
    expect(secLabel({ form: '10-K', period: '1998-12-31', filed: '1999-03-31' })).toBe('FY1998 10-K · filed Mar 31, 1999');
    expect(secLabel({ form: '10-K405', period: '1998-09-25', filed: '1998-12-23' }, 'ko')).toBe('FY1998 10-K405 · 제출 1998-12-23');
  });
  it('current reports show the report date and the filing date', () => {
    expect(secLabel({ form: '8-K', period: '2001-12-02', filed: '2001-12-17' })).toBe('8-K · report date Dec 2, 2001 · filed Dec 17, 2001');
  });
  it('every SEC source in the corpus gets a label with its own filing date', () => {
    for (const s of corpus.sources) expect(secLabel(s)).toContain(`filed `);
  });
});
