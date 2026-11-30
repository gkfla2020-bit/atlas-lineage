import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// @ts-expect-error plain .mjs helper without types
import { hiddenKiroPaths } from '../../scripts/lib/kiro-ignore.mjs';

describe('the .kiro folder must stay committed (Kiroween rule)', () => {
  it('the repository .gitignore hides no .kiro path', () => {
    const text = readFileSync(resolve(__dirname, '../../.gitignore'), 'utf8');
    expect(hiddenKiroPaths(text)).toEqual([]);
  });
  it('the guard notices the lines that would hide it', () => {
    expect(hiddenKiroPaths('.kiro/\n').length).toBeGreaterThan(0);
    expect(hiddenKiroPaths('.kiro\n').length).toBeGreaterThan(0);
    expect(hiddenKiroPaths('/.kiro/specs/\n')).toContain('.kiro/specs/');
    expect(hiddenKiroPaths('*.json\n')).toContain('.kiro/hooks/validate-lineage-json.json');
    expect(hiddenKiroPaths('node_modules/\n.next/\n')).toEqual([]);
  });
});
